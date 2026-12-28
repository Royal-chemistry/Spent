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
      goal: typeof h.goal === "string" ? h.goal.slice(0, 40) : "",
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

  /* ---------- plan vs SIPs: is the Invest share of the plan actually set up? ---------- */
  /* Whether a holding takes a monthly amount in month m: started by then and not matured before the month began. */
  const sipActiveIn = (h, m) => h.monthly > 0 && !(h.start && monthOf(h.start) > m) && !(h.maturity && monthOf(h.maturity) < m);
  /* The Invest share of the plan for a month against the SIPs and deposits set up in Invest, and what was logged. */
  function sipGap(m, plan = planFor(m)) {
    const rows = investOf().holdings.filter((h) => sipActiveIn(h, m)).sort((a, b) => b.monthly - a.monthly);
    const setUp = round2(sum(rows.map((h) => h.monthly)));
    const logged = round2(sum(investOf().holdings.flatMap((h) => h.log.filter((x) => monthOf(x.d) === m).map((x) => x.a))));
    const target = round2(plan.amounts.invest);
    return { target, setUp, logged, gap: round2(target - setUp), rows };
  }

  /* ---------- goal projections: where today's SIPs get each goal, and what more it needs ---------- */
  /* A lump sum and a monthly amount after n months at a yearly rate, compounded monthly, paid at each month's end. */
  function futureValue(now, monthly, yearlyPct, n) {
    if (!(n > 0)) return now;
    const r = yearlyPct / 1200;
    if (!r) return now + monthly * n;
    const g = Math.pow(1 + r, n);
    return now * g + (monthly * (g - 1)) / r;
  }
  /* The monthly amount that grows to `amount` in n months at a yearly rate. */
  function monthlyFor(amount, yearlyPct, n) {
    if (!(amount > 0) || !(n > 0)) return 0;
    const r = yearlyPct / 1200;
    return r ? (amount * r) / (Math.pow(1 + r, n) - 1) : amount / n;
  }
  const goalSips = (goalId) => investOf().holdings.filter((h) => h.goal === goalId);
  /* Where a goal is headed: money already in it, linked SIPs and deposits, and regular transfers into it. Money in the
     goal account itself is assumed not to grow; a linked deposit grows at its own rate, any other SIP at the plan's return. */
  function goalProjection(a, bal = balances(), today = todayISO()) {
    const ret = planOf().ret, cur = monthOf(today);
    const cash = Math.max(0, bal.get(a.id) || 0);
    const sips = goalSips(a.id).map((h) => ({ h, value: holdingNow(h, today).value, monthly: sipActiveIn(h, cur) ? h.monthly : 0, rate: h.rate > 0 ? h.rate : ret }));
    const transfers = round2(sum(state.recurring.filter((r) => r.active !== false && r.kind === "transfer" && r.to === a.id && !(r.end && r.end < today)).map((r) => r.amount * (FREQ[r.frequency] || FREQ.monthly).perMonth)));
    const now = round2(cash + sum(sips.map((s) => s.value)));
    const monthly = round2(transfers + sum(sips.map((s) => s.monthly)));
    const out = { a, target: a.target, now, monthly, cash, transfers, sips, ret };
    if (now >= a.target) return { ...out, status: "reached" };
    if (!a.deadline) return { ...out, status: "nodate" };
    const n = monthDiff(cur, monthOf(a.deadline));
    if (n <= 0) return { ...out, n, status: a.deadline < today ? "past" : "due" };
    let projected = futureValue(cash, transfers, 0, n);
    for (const s of sips) {
      // A deposit that matures before the goal's date stops taking money then, and keeps growing at its rate.
      const k = s.h.maturity ? Math.max(0, Math.min(n, monthDiff(cur, monthOf(s.h.maturity)))) : n;
      projected += futureValue(futureValue(s.value, s.monthly, s.rate, k), 0, s.rate, n - k);
    }
    projected = round2(projected);
    const short = round2(a.target - projected);
    return { ...out, n, projected, short, extra: short > 0 ? round2(monthlyFor(short, ret, n)) : 0, status: short > 0 ? "short" : "ok" };
  }
  const goalAccounts = () => state.accounts.filter((a) => a.type === "goal" && !a.archived && a.target > 0);

  /* ---------- loan payoff: when a loan ends at its payment, and whether to prepay or invest ---------- */
  /* Month by month at the loan's rate: how many payments are left, the interest they carry and the month it ends.
     `extra` is a one-off prepayment made now. A payment that doesn't cover the interest never pays it off. */
  function loanSchedule(l, extra = 0, cur = monthOf(todayISO())) {
    let bal = Math.max(0, l.outstanding - extra);
    const r = l.rate / 1200, emi = l.emi, pays = [];
    if (bal <= 0) return { months: 0, interest: 0, ends: cur, ok: true, pays };
    if (!(emi > 0) || emi <= bal * r) return { months: Infinity, interest: Infinity, ends: "", ok: false, pays };
    let interest = 0;
    while (bal > 0.005 && pays.length < 1200) { const i = bal * r, pay = Math.min(emi, bal + i); interest += i; bal = bal + i - pay; pays.push(pay); }
    return { months: pays.length, interest: round2(interest), ends: addMonths(cur, pays.length), ok: true, pays };
  }
  /* Putting `amount` towards the loan now against putting it in a SIP at `ret`, both judged on the date the loan would
     have ended anyway. Prepaying saves interest and frees the payment sooner; those freed payments are then invested
     at the same return. */
  function prepayVsInvest(l, amount, ret) {
    const base = loanSchedule(l), pre = loanSchedule(l, amount);
    if (!base.ok || !pre.ok || !(amount > 0)) return null;
    const n = base.months, r = ret / 1200;
    // Each month, whatever the prepaid loan no longer takes goes into the SIP, and grows until the original end.
    let prepayPath = 0;
    for (let k = 0; k < n; k++) prepayPath += ((base.pays[k] || 0) - (pre.pays[k] || 0)) * Math.pow(1 + r, n - k - 1);
    return { base, pre, n, freed: n - pre.months, saved: round2(base.interest - pre.interest), investPath: round2(futureValue(amount, 0, ret, n)), prepayPath: round2(prepayPath), get diff() { return round2(this.prepayPath - this.investPath); }, amount, ret };
  }
