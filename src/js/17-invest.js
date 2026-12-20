  /* ================= investments: what you hold, what you put in and what it's worth ================= */
  const INV_TYPES = {
    mf: { label: "Mutual fund / SIP", color: "#B45309" },
    stock: { label: "Stocks", color: "#1D4ED8" },
    fd: { label: "Fixed deposit", color: "#0F766E" },
    rd: { label: "Recurring deposit", color: "#0E7490" },
    ppf: { label: "PPF / EPF / NPS", color: "#7C3AED" },
    gold: { label: "Gold", color: "#CA8A04" },
    crypto: { label: "Crypto", color: "#DB2777" },
    other: { label: "Other", color: "#52525B" },
  };
  /* Deposits with a fixed rate can work out their own value; everything else is updated by hand. */
  const INV_AUTO = new Set(["fd", "rd"]);

  function cleanHolding(h) {
    if (!h || typeof h !== "object") return null;
    const name = String(h.name || "").trim().slice(0, 60);
    if (!name) return null;
    const num = (v, max = 1e12) => Math.max(0, Math.min(max, round2(v)));
    const type = INV_TYPES[h.type] ? h.type : "other";
    const log = Array.isArray(h.log) ? h.log.filter((x) => x && isDate(x.d) && Number(x.a) > 0).slice(-240).map((x) => ({ d: x.d, a: num(x.a) })) : [];
    return {
      id: typeof h.id === "string" && h.id ? h.id.slice(0, 40) : uid(), name, type,
      invested: num(h.invested), value: num(h.value), monthly: num(h.monthly),
      day: Math.max(0, Math.min(31, Math.round(Number(h.day) || 0))),
      start: isDate(h.start) ? h.start : "", maturity: isDate(h.maturity) ? h.maturity : "",
      rate: Math.max(0, Math.min(100, Number(h.rate) || 0)),
      auto: INV_AUTO.has(type) && !!h.auto && Number(h.rate) > 0 && isDate(h.start),
      note: String(h.note || "").slice(0, 140), log,
    };
  }
  /* A loan, optionally taken against one of the holdings (a loan against an FD or against mutual funds). */
  function cleanLoan(l) {
    if (!l || typeof l !== "object") return null;
    const name = String(l.name || "").trim().slice(0, 60);
    if (!name) return null;
    const num = (v) => Math.max(0, Math.min(1e12, round2(v)));
    const log = Array.isArray(l.log) ? l.log.filter((x) => x && isDate(x.d) && Number(x.a) > 0).slice(-240).map((x) => ({ d: x.d, a: num(x.a), i: num(x.i) })) : [];
    return {
      id: typeof l.id === "string" && l.id ? l.id.slice(0, 40) : uid(), name, lender: String(l.lender || "").trim().slice(0, 40),
      against: typeof l.against === "string" ? l.against.slice(0, 40) : "",
      amount: num(l.amount), outstanding: num(l.outstanding), rate: Math.max(0, Math.min(100, Number(l.rate) || 0)), emi: num(l.emi),
      day: Math.max(0, Math.min(31, Math.round(Number(l.day) || 0))), start: isDate(l.start) ? l.start : "", end: isDate(l.end) ? l.end : "",
      note: String(l.note || "").slice(0, 140), log,
    };
  }
  function cleanInvest(v) {
    const out = { holdings: [], loans: [] };
    if (v && Array.isArray(v.holdings)) {
      const seen = new Set();
      for (const h of v.holdings.slice(0, 200)) { const c = cleanHolding(h); if (c && !seen.has(c.id)) { seen.add(c.id); out.holdings.push(c); } }
    }
    if (v && Array.isArray(v.loans)) {
      const seen = new Set(), ids = new Set(out.holdings.map((h) => h.id));
      for (const l of v.loans.slice(0, 100)) { const c = cleanLoan(l); if (c && !seen.has(c.id)) { seen.add(c.id); if (!ids.has(c.against)) c.against = ""; out.loans.push(c); } }
    }
    return out;
  }
  const loansOf = () => investOf().loans || (investOf().loans = []);
  /* What a month of interest costs at the loan's rate. */
  const loanInterest = (l) => round2((l.outstanding * l.rate) / 1200);
  const investOf = () => state.settings.invest || (state.settings.invest = cleanInvest());

  /* Whole months from one date to another, counting the month you start in. */
  const monthsFrom = (a, b) => { const [y1, m1] = a.split("-").map(Number), [y2, m2] = b.split("-").map(Number); return (y2 - y1) * 12 + (m2 - m1) + 1; };
  /* Value with quarterly compounding, the usual for Indian bank deposits. */
  const grow = (p, rate, years) => p * Math.pow(1 + rate / 400, 4 * Math.max(0, years));

  /* What a holding has had put in and what it's worth today. Auto deposits work it out from the rate. */
  function holdingNow(h, today = todayISO()) {
    if (!h.auto) return { invested: h.invested, value: h.value };
    const end = h.maturity && h.maturity < today ? h.maturity : today;
    if (end < h.start) return { invested: h.type === "fd" ? h.invested : 0, value: h.type === "fd" ? h.invested : 0 };
    if (h.type === "fd") return { invested: h.invested, value: round2(grow(h.invested, h.rate, daysBetween(h.start, end) / 365)) };
    const n = Math.max(0, monthsFrom(h.start, end)), m = h.monthly;
    let v = 0;
    for (let k = 0; k < n; k++) v += grow(m, h.rate, (n - k) / 12);
    return { invested: round2(m * n), value: round2(v) };
  }
  /* The next date a monthly contribution is due, if the holding has one. */
  function nextSip(h, today = todayISO()) {
    if (!(h.monthly > 0) || !h.day || (h.maturity && h.maturity < today)) return "";
    const m = monthOf(today);
    const paid = h.log.some((x) => monthOf(x.d) === m);
    const thisMonth = dayInMonth(m, h.day);
    return !paid && thisMonth >= addDays(today, -5) ? thisMonth : dayInMonth(addMonths(m, 1), h.day);
  }
  function portfolio(today = todayISO()) {
    const rows = investOf().holdings.map((h) => ({ h, ...holdingNow(h, today) }));
    const invested = sum(rows.map((r) => r.invested)), value = sum(rows.map((r) => r.value));
    const monthly = sum(investOf().holdings.filter((h) => h.monthly > 0 && !(h.maturity && h.maturity < today)).map((h) => h.monthly));
    const byType = {};
    for (const r of rows) byType[r.h.type] = round2((byType[r.h.type] || 0) + r.value);
    const owed = sum(loansOf().map((l) => l.outstanding));
    return { rows, invested, value, gain: round2(value - invested), pct: invested > 0 ? (value - invested) / invested : 0, monthly, byType, owed, net: round2(value - owed) };
  }
