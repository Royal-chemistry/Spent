  /* ================= Settings: section tabs, and import and export all in one place ================= */
  Object.assign(ICONS, {
    moon: '<path d="M19.5 14.6A7.8 7.8 0 1 1 9.4 4.5a6.3 6.3 0 0 0 10.1 10.1z"/>',
    night: '<path d="M18.8 15.3A7.4 7.4 0 1 1 9.2 5.7a6 6 0 0 0 9.6 9.6z"/><path d="M16.4 3.4v3.8M14.5 5.3h3.8M20.6 8.4v2.4M19.4 9.6h2.4"/>',
    sun: '<circle cx="12" cy="12" r="3.8"/><path d="M12 2.8v2.1M12 19.1v2.1M2.8 12h2.1M19.1 12h2.1M5.5 5.5 7 7M17 17l1.5 1.5M5.5 18.5 7 17M17 7l1.5-1.5"/>',
    device: '<rect x="3" y="4.5" width="18" height="12" rx="2"/><path d="M8.5 20h7M12 16.5V20"/>',
    bank: '<path d="M3.5 9.5 12 4.5l8.5 5"/><path d="M5.5 10.5v6.5M9.8 10.5v6.5M14.2 10.5v6.5M18.5 10.5v6.5M3.5 20h17"/>',
    restore: '<path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3L4.5 8.9"/><path d="M4.5 4.5v4.4h4.4"/><path d="M12 8.2V12l2.6 1.6"/>',
    file: '<path d="M14 3.5H7.2a1.7 1.7 0 0 0-1.7 1.7v13.6a1.7 1.7 0 0 0 1.7 1.7h9.6a1.7 1.7 0 0 0 1.7-1.7V8z"/><path d="M14 3.5V8h4.5M9 12.5h6M9 16h6"/>',
  });

  /* Periods offered for a PDF report or an Excel workbook: this and last week, the last twelve months, and every year with entries. */
  function reportChoices() {
    const t = todayISO(), m = monthOf(t), y = Number(t.slice(0, 4));
    const first = state.entries.reduce((a, e) => (e.date && e.date < a ? e.date : a), t);
    const firstY = Math.max(Math.min(Number(first.slice(0, 4)), y - 1), y - 20);
    const out = [["week:0", "This week"], ["week:1", "Last week"]];
    for (let i = 0; i < 12; i++) { const mm = addMonths(m, -i); out.push([`month:${i}`, i === 0 ? `This month (${fMonth(mm)})` : i === 1 ? `Last month (${fMonth(mm)})` : fMonth(mm)]); }
    for (let yy = y; yy >= firstY; yy--) out.push([`year:${y - yy}`, yy === y ? `This year (${yy})` : yy === y - 1 ? `Last year (${yy})` : String(yy)]);
    return out;
  }
  function reportPick() {
    const [p, b] = (val("set-rep") || "month:0").split(":"), back = Number(b) || 0, t = todayISO();
    if (p === "week") return { p, anchor: addDays(t, -7 * back) };
    if (p === "year") return { p, anchor: back ? `${Number(t.slice(0, 4)) - back}-12-31` : t };
    return { p: "month", anchor: back ? `${addMonths(monthOf(t), -back)}-01` : t };
  }

  /* The "Your data" section: what comes in, and what goes out. */
  function dataCardsHTML() {
    const go = `<span class="data-go">${svg("right")}</span>`;
    const row = (ic, title, note) => `<span class="data-ico">${svg(ic)}</span><span class="data-txt"><b>${title}</b><small>${note}</small></span>`;
    return `
      <div class="data-card" role="group" aria-labelledby="dh-in">
        <p class="data-head" id="dh-in">Bring data in</p>
        <button type="button" class="data-row" data-act="import">${row("bank", "Import from your bank", "A CSV, Excel or PDF statement, or a file exported from Kaizen. You see what will be added first.")}${go}</button>
        <label class="data-row">${row("restore", "Restore a backup", "Replace everything here with a Kaizen backup file. You can undo it right after.")}${go}<input type="file" id="set-restore" class="sr" accept=".json,application/json"></label>
      </div>
      <div class="data-card" role="group" aria-labelledby="dh-out">
        <p class="data-head" id="dh-out">Take data out</p>
        <div class="data-row data-rep">${row("chart", "Report", "Spending, income, categories and budgets for any recent week, month or year.")}
          <div class="rep-ctl">${select("set-rep", reportChoices(), "month:0", ' aria-label="Report period"')}<button type="button" class="btn small" data-act="rep-pdf" aria-label="Download PDF report">${svg("download")}PDF</button><button type="button" class="btn small" data-act="rep-xlsx" aria-label="Download Excel workbook">${svg("download")}Excel</button></div>
        </div>
        <button type="button" class="data-row" data-act="export-csv">${row("file", "All entries as CSV", "Every entry, ready for any spreadsheet app.")}${go}</button>
        <button type="button" class="data-row" data-act="backup">${row("archive", "Download a backup", "Everything in one file, to keep safe or move to another device.")}${go}</button>
      </div>`;
  }

  /* Tabs under the Settings title that jump to each section and follow along as you scroll. */
  const SET_TABS = [["set-appearance", "Appearance"], ["set-account", "Account"], ["set-planner", "Planner"], ["set-money", "Money"], ["set-cats", "Categories"], ["set-data", "Data"]];
  let setJumpAt = 0;
  function mountSetNav(scope) {
    const card = $("#sheet-card"), body = $("#sheet-body");
    const nav = document.createElement("nav");
    nav.className = "set-nav"; nav.setAttribute("aria-label", "Settings sections");
    nav.innerHTML = SET_TABS.filter(([id]) => document.getElementById(id)).map(([id, l], i) => `<button type="button" data-jump="${id}"${i ? "" : ' aria-current="true"'}>${l}</button>`).join("");
    card.insertBefore(nav, body);
    nav.addEventListener("click", (e) => { const b = e.target.closest("[data-jump]"); if (b) setJump(b.dataset.jump, true); });
    let raf = 0;
    scope.addEventListener("scroll", (e) => { if (e.target !== body || raf) return; raf = requestAnimationFrame(() => { raf = 0; spySet(); }); }, true);
  }
  function setCurrent(id) {
    const nav = $("#sheet-card > .set-nav"); if (!nav) return;
    for (const b of nav.children) {
      if (b.dataset.jump !== id) { b.removeAttribute("aria-current"); continue; }
      b.setAttribute("aria-current", "true");
      const nr = nav.getBoundingClientRect(), br = b.getBoundingClientRect();
      if (br.left < nr.left || br.right > nr.right) nav.scrollLeft += br.left - nr.left - 16;
    }
  }
  function setJump(id, smooth) {
    const body = $("#sheet-body"), el = document.getElementById(id); if (!body || !el) return;
    const top = (el.offsetParent === body ? el.offsetTop : el.offsetTop - body.offsetTop) - 8; // offsets ignore the sheet's opening animation
    setCurrent(id); setJumpAt = Date.now();
    body.scrollTo({ top: Math.max(0, top), behavior: smooth && !reduced ? "smooth" : "auto" });
  }
  function spySet() {
    if (Date.now() - setJumpAt < 800) return; // a tab was just picked: keep it lit while the sheet scrolls there
    const body = $("#sheet-body"); if (!body) return;
    const bt = body.getBoundingClientRect().top;
    let cur = SET_TABS[0][0];
    if (body.scrollTop + body.clientHeight >= body.scrollHeight - 4) cur = SET_TABS[SET_TABS.length - 1][0];
    else for (const [id] of SET_TABS) { const el = document.getElementById(id); if (el && el.getBoundingClientRect().top - bt <= 56) cur = id; }
    setCurrent(cur);
  }

  /* Opens Settings at the import and export section. */
  function openDataSettings() {
    settingsSheet("set-data");
  }
  document.addEventListener("click", (e) => {
    const el = e.target.closest("[data-act=rep-pdf], [data-act=rep-xlsx]"); if (!el) return;
    const { p, anchor } = reportPick();
    runExport(el.dataset.act === "rep-pdf" ? "pdf" : "xlsx", p, anchor);
  });
