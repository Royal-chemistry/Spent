  /* ================= PDF bank statements ================= */
  /* The PDF is read on this device only. Its text is put back into rows from where each word sits
     on the page, then goes through the same preview as a CSV. Locked or scanned PDFs can't be read,
     and Kaizen says so instead of asking for the file's password. */
  const PDFJS = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/";
  LIBS.pdfjs = { url: PDFJS + "pdf.min.js", sri: "sha512-q+4liFwdPC/bNdhUpZx6aXDx/h77yEQtn4I1slHydcbZK34nLaR3cAeYSJshoxIOq3mjEf7xJE8YWIUHMn+oCQ==", get: () => window.pdfjsLib };
  /* The reader itself runs beside the page. It's fetched first so it can be checked too; claude.ai doesn't allow that, so there the browser loads it. */
  const pdfWorker = () => fetch(PDFJS + "pdf.worker.min.js", { integrity: "sha512-BbrZ76UNZq5BhH7LL7pn9A4TKQpQeNCHOo65/akfelcIBbcVvYWOFQKPXIrykE3qZxYjmDX573oa4Ywsc7rpTw==" })
    .then((r) => r.blob()).then((b) => URL.createObjectURL(b)).catch(() => PDFJS + "pdf.worker.min.js");
  const isPdf = (f) => /\.pdf$/i.test(f.name) || f.type === "application/pdf";
  const MONEY_RX = /^[-−+(]?\s*(?:[₹$€£¥]|rs\.?|inr|usd|eur|gbp|aud|cad)?\s*[-−]?\d[\d,.\s]*[.,]\d{2}\)?\s*[-−]?\s*(?:cr|dr)?\.?$/i;
  const HAS_MONEY = /\d[.,]\d{2}\b/; // a line with an amount in it is never the rest of a description
  const SKIP_RX = /^(opening|closing|previous|new|beginning|ending|available) balance|balance (brought|carried) forward|^b\/f$|^c\/f$|^total|^page \d|statement (period|date)/i;

  async function pdfLines(buf) {
    const lib = await loadLib("pdfjs");
    if (!lib.GlobalWorkerOptions.workerSrc) lib.GlobalWorkerOptions.workerSrc = await pdfWorker();
    let doc;
    try { doc = await lib.getDocument({ data: new Uint8Array(buf), isEvalSupported: false }).promise; }
    catch (e) { throw new Error(e && e.name === "PasswordException" ? "pdf-locked" : "pdf-bad"); }
    const lines = [];
    for (let p = 1; p <= Math.min(doc.numPages, 80); p++) {
      const items = (await (await doc.getPage(p)).getTextContent()).items
        .filter((it) => it.str && it.str.trim())
        .map((it) => ({ s: it.str.replace(/\s+/g, " ").trim(), x: it.transform[4], y: it.transform[5], w: it.width, h: Math.abs(it.transform[3]) || it.height || 8 }))
        .sort((a, b) => b.y - a.y || a.x - b.x);
      let cur = null;
      for (const it of items) {
        if (cur && Math.abs(cur.y - it.y) <= Math.max(2, Math.min(cur.h, it.h) * 0.5)) cur.items.push(it);
        else { cur = { y: it.y, h: it.h, page: p, items: [it] }; lines.push(cur); }
      }
    }
    if (!lines.length) throw new Error("pdf-notext");
    // Words close together on a line are one cell; a wider gap starts the next cell.
    for (const l of lines) {
      l.items.sort((a, b) => a.x - b.x);
      l.cells = [];
      for (const it of l.items) {
        const last = l.cells[l.cells.length - 1];
        if (last && it.x - last.x1 < Math.max(1.5, it.h * 0.6)) { last.s += (it.x - last.x1 > it.h * 0.12 ? " " : "") + it.s; last.x1 = Math.max(last.x1, it.x + it.w); }
        else l.cells.push({ s: it.s, x0: it.x, x1: it.x + it.w });
      }
    }
    return lines;
  }
  async function pdfRows(buf) {
    const lines = await pdfLines(buf);
    // Statements often leave the year off each line; take it from the rest of the document.
    const years = {}; for (const l of lines) for (const c of l.cells) for (const m of c.s.matchAll(/\b(20\d{2})\b/g)) years[m[1]] = (years[m[1]] || 0) + 1;
    const year = Object.entries(years).sort((a, b) => b[1] - a[1])[0]?.[0] || todayISO().slice(0, 4);
    const withYear = (s) => {
      s = String(s || "").trim();
      if (/^\d{1,2}[/.\-]\d{1,2}$/.test(s)) return `${s}${s.includes("/") ? "/" : s.includes(".") ? "." : "-"}${year}`;
      if (/^(\d{1,2}\s*[a-z]{3,9}|[a-z]{3,9}\s*\d{1,2})$/i.test(s)) return `${s} ${year}`;
      return s;
    };
    const isDate = (s) => !!(parseDateCell(withYear(s), "dmy") || parseDateCell(withYear(s), "mdy"));
    const rows = tableRows(lines, isDate, withYear);
    if (rows.length > 1) return rows;
    const loose = looseRows(lines, isDate, withYear);
    if (loose.length > 1) return loose;
    throw new Error("pdf-notable");
  }

  /* Statements with a heading row: each word goes in the column whose heading it sits under. */
  function tableRows(lines, isDate, withYear) {
    const isHead = (l) => {
      const hits = l.cells.filter((c) => c.s.length < 40 && (COLS.date.test(c.s) || COLS.desc.test(c.s) || COLS.debit.test(c.s) || COLS.credit.test(c.s) || COLS.amount.test(c.s) || /balance/i.test(c.s))).length;
      return l.cells.length >= 3 && hits >= 2 && l.cells.some((c) => COLS.date.test(c.s)) && !l.cells.some((c) => isDate(c.s));
    };
    let cols = null, header = null, prev = null;
    const out = [];
    for (let i = 0; i < lines.length; i++) {
      const l = lines[i];
      if (isHead(l)) {
        cols = l.cells.map((c) => ({ ...c }));
        // A heading that wraps onto a second line ("Withdrawal" over "Amount") joins up.
        const n = lines[i + 1];
        if (n && n.page === l.page && l.y - n.y < l.h * 1.7 && !n.cells.some((c) => isDate(c.s) || MONEY_RX.test(c.s))) {
          for (const c of n.cells) { const k = nearest(cols, c); if (k >= 0) cols[k].s += " " + c.s; }
          i++;
        }
        if (!header) header = cols.map((c) => c.s);
        prev = null; continue;
      }
      if (!cols) continue;
      const row = cols.map(() => "");
      for (const c of l.cells) { const k = nearest(cols, c); row[k] = row[k] ? `${row[k]} ${c.s}` : c.s; }
      const di = header.findIndex((h) => COLS.date.test(h) && !/value/i.test(h));
      const dateCell = row[di < 0 ? 0 : di];
      if (dateCell && isDate(dateCell)) {
        if (row.some((c) => SKIP_RX.test(c.trim())) && !row.some((c, k) => k !== di && MONEY_RX.test(c) && !/balance/i.test(header[k] || ""))) { prev = null; continue; }
        row[di < 0 ? 0 : di] = withYear(dateCell);
        out.push(row); prev = { row, l };
      } else if (prev && l.page === prev.l.page && prev.l.y - l.y < l.h * 2.6 && !row.some((c) => MONEY_RX.test(c) || HAS_MONEY.test(c) || SKIP_RX.test(c.trim()))) {
        // A description that runs onto the next line
        row.forEach((c, k) => { if (c) prev.row[k] = prev.row[k] ? `${prev.row[k]} ${c}` : c; });
        prev.l = l;
      } else prev = null;
    }
    return header ? [header, ...out] : [];
  }
  /* Which column a cell belongs to: the one it overlaps most, with each column reaching halfway to the next. */
  function nearest(cols, c) {
    let best = -1, bestScore = -Infinity;
    cols.forEach((col, k) => {
      const left = k ? (cols[k - 1].x1 + col.x0) / 2 : -Infinity, right = k < cols.length - 1 ? (col.x1 + cols[k + 1].x0) / 2 : Infinity;
      const overlap = Math.min(c.x1, right) - Math.max(c.x0, left);
      const score = overlap > 0 ? overlap : -Math.abs((c.x0 + c.x1) / 2 - (col.x0 + col.x1) / 2) - 1e4;
      if (score > bestScore) { bestScore = score; best = k; }
    });
    return best;
  }

  /* Statements without a heading row: a line that starts with a date and ends in amounts is a transaction. */
  function looseRows(lines, isDate, withYear) {
    const txns = [];
    let opening = null, prev = null;
    for (const l of lines) {
      const cells = l.cells.map((c) => c.s);
      const text = cells.join(" ");
      if (/(opening|beginning|previous) balance|balance brought forward/i.test(text)) { const m = cells.filter((c) => MONEY_RX.test(c)).pop(); if (m) opening = parseMoneyCell(m); prev = null; continue; }
      let start = 0, dateText = cells[0] || "";
      if (!isDate(dateText) && cells.length > 1 && isDate(`${cells[0]} ${cells[1]}`)) { dateText = `${cells[0]} ${cells[1]}`; start = 1; }
      const money = []; let end = cells.length;
      while (end > start + 1 && MONEY_RX.test(cells[end - 1])) money.unshift(cells[--end]);
      if (isDate(dateText) && money.length) {
        let d = start + 1; if (d < end && isDate(cells[d])) d++; // a second date is the value date
        const desc = cells.slice(d, end).join(" ");
        if (SKIP_RX.test(desc)) { prev = null; continue; }
        const t = { date: withYear(dateText), desc, amt: money.length > 1 ? money[money.length - 2] : money[0], bal: money.length > 1 ? parseMoneyCell(money[money.length - 1]) : null, l };
        txns.push(t); prev = t;
      } else if (prev && l.page === prev.l.page && prev.l.y - l.y < l.h * 2.6 && !HAS_MONEY.test(text) && !SKIP_RX.test(text)) { prev.desc += " " + text; prev.l = l; }
      else prev = null;
    }
    if (!txns.length) return [];
    // Which way money moved: the amount's own sign or Dr/Cr, or else the running balance going up or down.
    const signOf = (s) => /\bdr\.?$|^[-−(]|[-−]$/i.test(String(s).trim()) ? -1 : /\bcr\.?$/i.test(String(s).trim()) ? 1 : 0;
    const amt = (t) => Math.abs(parseMoneyCell(t.amt) || 0);
    const near = (a, b) => Math.abs(a - b) < 0.01;
    let up = 0, down = 0;
    for (let i = 1; i < txns.length; i++) {
      const a = txns[i - 1].bal, b = txns[i].bal; if (a == null || b == null) continue;
      if (near(Math.abs(b - a), amt(txns[i]))) up++;
      if (near(Math.abs(a - b), amt(txns[i - 1]))) down++;
    }
    const useBal = Math.max(up, down) >= Math.max(1, (txns.length - 1) * 0.6);
    const dirs = txns.map((t, i) => {
      const s = signOf(t.amt); if (s) return s;
      if (!useBal || t.bal == null) return 0;
      const before = up >= down ? (i ? txns[i - 1].bal : opening) : txns[i + 1]?.bal ?? opening;
      return before == null ? 0 : Math.sign(t.bal - before);
    });
    if (dirs.every((d) => d === 0)) return [["Date", "Description", "Amount"], ...txns.map((t) => [t.date, t.desc, t.amt])];
    return [["Date", "Description", "Money out", "Money in"], ...txns.map((t, i) => { const a = String(amt(t)); return [t.date, t.desc, dirs[i] > 0 ? "" : a, dirs[i] > 0 ? a : ""]; })];
  }
