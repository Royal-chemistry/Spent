  /* ================= safe to spend, the weeks ahead, bills to tick, goals, debts and highlights: the sums ================= */
  const SPENDABLE = new Set(["cash", "bank", "wallet"]), PUT_ASIDE = new Set(["goal", "savings", "invest"]);
  const inBank = (id) => SPENDABLE.has(acctById(id)?.type);
  /* What an entry does to the money you can spend: cash, bank and wallets. */
  function bankChange(e) {
    if (e.type === "transfer") return (inBank(e.to) ? e.amount : 0) - (inBank(e.account) ? e.amount : 0);
    return inBank(e.account) ? (isIn(e) ? e.amount : -e.amount) : 0;
  }
  /* What's still to be dealt with from a repeating item up to a date, late ones included. */
  function stillDue(r, end, t = todayISO()) {
    const st = r.active === false ? null : cycleStatus(r, t);
    return st && st.due <= end ? occurrencesBetween(r, st.due, end).filter((o) => !r.paid?.[o.key]) : [];
  }

  /* When tracking really began: the first entry in the first month with a few of them. One stray old bill doesn't count. */
  function trackedFrom() {
    const per = new Map();
    for (const e of state.entries) { const m = monthOf(e.date), x = per.get(m) || { n: 0, d: e.date }; x.n++; if (e.date < x.d) x.d = e.date; per.set(m, x); }
    const m = [...per.keys()].sort().find((k) => per.get(k).n >= 3);
    return m ? per.get(m).d : firstEntryDate();
  }

  /* ---------- payday ---------- */
  /* The next payday and where this pay period started. Small extras, like interest, don't count as a payday.
     Without regular pay it runs to the end of the month. */
  function payday(t = todayISO()) {
    const inc = state.recurring.filter((r) => r.kind === "income" && r.active !== false && FREQ[r.frequency].perMonth >= 0.5).map((r) => ({ r, monthly: r.amount * FREQ[r.frequency].perMonth }));
    const big = Math.max(0, ...inc.map((x) => x.monthly));
    let next = null, since = "", late = null;
    for (const { r } of inc.filter((x) => x.monthly >= big * 0.3)) {
      const due = occurrencesBetween(r, addDays(t, 1), addDays(t, 70))[0]?.due, st = cycleStatus(r, t);
      if (!due) continue;
      if (!next || due < next.due) next = { r, due };
      if (st && st.due <= t && (!late || r.amount > late.r.amount)) late = { r, st };
      const got = occurrencesBetween(r, addDays(t, -70), t).filter((o) => r.paid?.[o.key]).pop()?.due || "";
      if (got > since) since = got;
    }
    const m = monthOf(t), end = next ? addDays(next.due, -1) : dayInMonth(m, 31);
    return { r: next?.r || null, due: next?.due || "", end, days: daysBetween(t, end) + 1, since: since || `${m}-01`, late };
  }

  /* ---------- safe to spend ---------- */
  /* What has to go to a card by a date: its usual payment if it has one, otherwise everything on it. */
  function cardDue(a, owed, end, t) {
    const plan = state.recurring.filter((r) => r.active !== false && r.kind === "transfer" && r.to === a.id);
    if (plan.length) return Math.min(owed, sum(plan.flatMap((r) => stillDue(r, end, t).map(() => (r.variable ? owed : r.amount)))));
    if (!(a.pay > 0)) return owed;
    const paid = sum(state.entries.filter((e) => e.type === "transfer" && e.to === a.id && e.date <= t && daysBetween(e.date, t) < 25).map((e) => e.amount));
    return Math.min(owed, Math.max(0, a.pay - paid));
  }
  /* The next date a loan payment is due. One that's also among the bills is left to them. */
  function nextEmi(l, t = todayISO()) {
    if (!(l.emi > 0) || !l.day || !(l.outstanding > 0) || state.recurring.some((r) => r.active !== false && r.kind === "expense" && Math.abs(r.amount - l.emi) < 1)) return "";
    const m = monthOf(t), here = dayInMonth(m, l.day);
    return here >= addDays(t, -5) && !l.log.some((x) => monthOf(x.d) === m) ? here : dayInMonth(addMonths(m, 1), l.day);
  }
  /* Monthly contributions from Invest, unless a repeating transfer already covers investing. */
  const sipsDue = (end, t) => state.recurring.some((r) => r.active !== false && r.kind === "transfer" && acctById(r.to)?.type === "invest") ? []
    : investOf().holdings.map((h) => ({ h, due: nextSip(h, t) })).filter((x) => x.due && x.due <= end);

  /* What's in the bank, minus everything that has to come out of it before payday. If the monthly budget allows less
     than that, the budget wins. Every part is rounded first, so the parts always add up to the number shown. */
  function safeToSpend(t = todayISO()) {
    const P = payday(t), m = monthOf(t), bal = balances(), cap = state.settings.budget > 0 ? budgetFor(m).total : 0;
    const spent = Math.max(0, totals(entriesIn(m)).spent), ahead = state.entries.filter((e) => e.date > t && bankChange(e));
    const cash = round2(liquidity(bal).available - sum(ahead.map(bankChange)));
    const whole = (list) => Math.round(sum(list.map((x) => x.amount)));
    const S = { P, bank: Math.round(cash), bills: [], goals: [], debts: [], kept: 0, budgetLeft: round2(cap - spent), cap, spent, end: P.end, days: P.days };
    // Someone who only logs spending ends up below zero: that's a missing starting balance, not an empty bank
    const known = cash > 0 || state.accounts.some((a) => SPENDABLE.has(a.type) && a.opening);
    if (!known) {
      S.mode = cap > 0 ? "budget" : "none"; S.end = dayInMonth(m, 31); S.days = daysBetween(t, S.end) + 1;
      S.due = Math.round(billsIn(m, t).unpaid); S.safe = cap > 0 ? Math.round(cap) - Math.round(spent) - S.due : 0;
    } else {
      S.mode = "bank";
      for (const r of state.recurring) {
        if (r.kind === "income" || (r.kind === "transfer" && !(inBank(r.account) && PUT_ASIDE.has(acctById(r.to)?.type)))) continue;
        for (const o of stillDue(r, S.end, t)) S[r.kind === "expense" ? "bills" : "goals"].push({ name: r.name, amount: r.amount, due: o.due, pay: r.id });
      }
      for (const e of ahead) {
        const c = bankChange(e);
        if (c < 0 && e.date <= S.end) S[e.type === "expense" ? "bills" : e.type === "transfer" && PUT_ASIDE.has(acctById(e.to)?.type) ? "goals" : "debts"].push({ name: entryTitle(e), amount: -c, due: e.date });
      }
      for (const { h, due } of sipsDue(S.end, t)) S.goals.push({ name: h.name, amount: h.monthly, due });
      for (const a of state.accounts) {
        const owed = a.type === "card" ? round2(-(bal.get(a.id) || 0)) : 0, due = owed > 0 ? cardDue(a, owed, S.end, t) : 0;
        if (due > 0) S.debts.push({ name: a.name, amount: due, note: due < owed ? `of ${W(owed)} owed` : "Everything on it so far" });
      }
      for (const l of loansOf()) { const due = nextEmi(l, t); if (due && due <= S.end) S.debts.push({ name: l.name, amount: Math.min(l.emi, l.outstanding), due }); }
      for (const p of people()) if (p.balance < 0 && (!p.due || p.due <= S.end)) S.debts.push({ name: `Back to ${p.name}`, amount: -p.balance, due: p.due });
      for (const k of ["bills", "goals", "debts"]) S[k].sort((a, b) => (a.due || "9").localeCompare(b.due || "9"));
      const free = S.bank - whole(S.bills) - whole(S.goals) - whole(S.debts);
      if (cap > 0 && free > 0) {
        // What the budget leaves for the days until payday, a month at a time
        let room = 0;
        for (let mm = m; mm <= monthOf(S.end); mm = addMonths(mm, 1)) {
          const last = dayInMonth(mm, 31), from = mm === m ? t : `${mm}-01`, b = billsIn(mm, t);
          const left = mm === m ? cap - spent - b.unpaid : state.settings.budget - b.fixedMonth;
          room += (Math.max(0, left) / (daysBetween(from, last) + 1)) * (daysBetween(from, S.end < last ? S.end : last) + 1);
        }
        S.kept = Math.max(0, free - Math.round(room));
      }
      S.safe = free - S.kept;
    }
    S.sum = { bills: whole(S.bills), goals: whole(S.goals), debts: whole(S.debts) };
    const per = Math.max(0, S.safe) / S.days;
    S.daily = per >= 10 ? Math.floor(per) : Math.floor(per * 100) / 100;
    // Everyday spending since payday, against what there was for it
    const used = Math.max(0, sum(state.entries.filter((e) => e.date >= (S.mode === "bank" ? P.since : `${m}-01`) && e.date <= t && !e.recurringId).map(spendOf)));
    S.used = S.safe > 0 ? Math.round((used / (used + S.safe)) * 100) : 100;
    return S;
  }
  /* The kind of spending to go easy on: over its budget, heading over it, nearly used up, or well above your usual. */
  function easyOn(m = monthOf(todayISO())) {
    const fc = paceForecast(m), list = budgetStatus(m).filter((b) => b.id);
    const pick = (test, by) => list.filter(test).sort((a, b) => by(b) - by(a))[0];
    let b = pick((x) => x.level >= 100, (x) => x.spent - x.total);
    if (b) return { id: b.id, name: b.name, why: b.spent > b.total ? `it's ${W(b.spent - b.total)} over its budget` : "its budget is used up" };
    b = pick((x) => fc.has(x.id), (x) => fc.get(x.id) - x.total);
    if (b) return { id: b.id, name: b.name, why: `it's heading for ${W(fc.get(b.id) - b.total)} over its budget` };
    b = pick((x) => x.level >= 80, (x) => x.pct);
    if (b) return { id: b.id, name: b.name, why: `only ${W(b.total - b.spent)} of its budget is left` };
    const more = findInsights(m).find((x) => x.id.startsWith("cat-"));
    return more ? { id: more.id.slice(4), name: catById(more.id.slice(4)).name, why: "it's more than you usually spend by now" } : null;
  }

  /* ---------- cash flow: the money in the bank, day by day ---------- */
  /* What an ordinary day takes out of the bank, from the last eight weeks without the few biggest days. Bills have their own dates. */
  function usualDaily(t = todayISO()) {
    const first = trackedFrom(), n = first ? Math.min(56, daysBetween(first, t) + 1) : 0;
    if (n < 7) return 0;
    const from = addDays(t, 1 - n), days = new Map();
    for (const e of state.entries) if (e.date >= from && e.date <= t && !e.recurringId && (e.type === "expense" || e.type === "refund")) days.set(e.date, (days.get(e.date) || 0) - bankChange(e));
    const list = [...days.values(), ...Array(Math.max(0, n - days.size)).fill(0)].sort((a, b) => a - b).slice(0, Math.ceil(n * 0.95));
    return Math.max(0, round2(sum(list) / list.length));
  }
  /* The last two weeks as they happened and five weeks ahead: pay, bills, savings and payments on their dates, plus an
     ordinary day's spending. Money people owe you isn't counted, and neither is pay that's late. */
  function cashFlow(t = todayISO(), back = 14, ahead = 35) {
    const start = addDays(t, -back), end = addDays(t, ahead), bal = balances(), was = new Map(), will = new Map();
    const put = (d, name, amount) => { if (!amount || d > end) return; const k = d <= t ? addDays(t, 1) : d; will.set(k, [...(will.get(k) || []), { name, amount: round2(amount) }]); };
    let now = liquidity(bal).available;
    for (const e of state.entries) {
      const c = bankChange(e);
      if (!c) continue;
      if (e.date > t) { now -= c; put(e.date, entryTitle(e), c); } else if (e.date > start) was.set(e.date, (was.get(e.date) || 0) + c);
    }
    const owedOn = (id) => Math.max(0, -(bal.get(id) || 0)), planned = new Set();
    for (const r of state.recurring) {
      const toCard = r.kind === "transfer" && acctById(r.to)?.type === "card";
      if (toCard && r.active !== false) planned.add(r.to);
      for (const o of stillDue(r, end, t)) {
        const n = toCard && r.variable ? owedOn(r.to) : r.amount;
        if (r.kind === "income") { if (inBank(r.account) && o.due >= t) put(o.due, r.name, n); }
        else put(o.due, r.name, (r.kind === "transfer" && inBank(r.to) ? n : 0) - (inBank(r.account) ? n : 0));
      }
    }
    for (const a of state.accounts) {
      const owed = a.type === "card" && !planned.has(a.id) ? owedOn(a.id) : 0;
      if (!owed) continue;
      // Cards are usually paid on the same day each month
      const last = state.entries.reduce((d, e) => (e.type === "transfer" && e.to === a.id && e.date <= t && e.date > d ? e.date : d), "");
      put(last ? dayInMonth(addMonths(monthOf(last), 1), Number(last.slice(8))) : payday(t).end, `${a.name} payment`, -(a.pay > 0 ? Math.min(a.pay, owed) : owed));
    }
    for (const l of loansOf()) { const d = nextEmi(l, t); if (d) put(d, l.name, -Math.min(l.emi, l.outstanding)); }
    for (const { h, due } of sipsDue(end, t)) put(due, h.name, -h.monthly);
    for (const p of people()) if (p.balance < 0 && p.due) put(p.due, `Back to ${p.name}`, p.balance);

    const daily = usualDaily(t), pts = [{ d: t, v: round2(now), items: [] }];
    for (let d = t; d > start; d = addDays(d, -1)) pts.unshift({ d: addDays(d, -1), v: round2(pts[0].v - (was.get(d) || 0)), past: true, items: [] });
    for (let d = addDays(t, 1); d <= end; d = addDays(d, 1)) { const items = will.get(d) || []; pts.push({ d, v: round2(pts[pts.length - 1].v - daily + sum(items.map((x) => x.amount))), items }); }
    const next = pts.slice(back), low = next.reduce((a, p) => (p.v < a.v ? p : a));
    return { pts, back, now: round2(now), low, below: next.find((p) => p.v < 0) || null, daily };
  }

  /* ---------- bills to tick off ---------- */
  /* Bills still to pay, late ones first, and the ones dealt with this month. Near the end of a month it looks a week into the next. */
  function billList(t = todayISO()) {
    const first = monthOf(t) + "-01", last = dayInMonth(monthOf(t), 31), end = addDays(t, 7) > last ? addDays(t, 7) : last;
    const byId = new Map(state.entries.map((e) => [e.id, e])), todo = [], done = [];
    for (const r of state.recurring) {
      if (r.kind !== "expense") continue;
      for (const o of stillDue(r, end, t)) todo.push({ r, ...o, amount: r.amount });
      for (const o of occurrencesBetween(r, addDays(first, -100), end)) {
        const e = byId.get(r.paid?.[o.key]);
        if (r.paid?.[o.key] && (o.due >= first || e?.date >= first)) done.push({ r, ...o, amount: e ? e.amount : r.amount, on: e?.date || "", skipped: !e });
      }
    }
    const by = (a, b) => a.due.localeCompare(b.due) || a.r.name.localeCompare(b.r.name);
    return { todo: todo.sort(by), done: done.sort(by), left: round2(sum(todo.map((x) => x.amount))) };
  }

  /* ---------- goals ---------- */
  /* How fast a goal is filling: its repeating transfers, or the last three months' average, and the month it gets there. */
  function goalPace(a, b, extra = 0, t = todayISO()) {
    const m = monthOf(t), left = round2(a.target - b), recs = state.recurring.filter((r) => r.active !== false && r.kind === "transfer" && r.to === a.id && cycleStatus(r, t));
    let monthly = sum(recs.map((r) => r.amount * FREQ[r.frequency].perMonth));
    if (!recs.length) monthly = Math.max(0, sum(state.entries.filter((e) => e.type === "transfer" && e.date >= `${addMonths(m, -3)}-01` && e.date < `${m}-01`).map((e) => (e.to === a.id ? e.amount : e.account === a.id ? -e.amount : 0))) / 3);
    const n = monthly + extra > 0 ? Math.ceil(left / (monthly + extra) - 1e-9) : 0;
    const from = recs.some((r) => stillDue(r, dayInMonth(m, 31), t).length) ? 0 : 1; // whether this month's has still to go in
    return { left, monthly: round2(monthly), rec: recs.length === 1 ? recs[0] : null, recs: recs.length, n, when: n ? addMonths(m, n - 1 + from) : "" };
  }

  /* ---------- debts ---------- */
  function debtsOf(bal = balances()) {
    const out = [];
    for (const a of state.accounts) { const owed = a.type === "card" ? round2(-(bal.get(a.id) || 0)) : 0; if (owed > 0) out.push({ id: a.id, kind: "card", name: a.name, owed, apr: a.apr || 0, min: a.pay || 0 }); }
    for (const l of loansOf()) if (l.outstanding > 0) out.push({ id: l.id, kind: "loan", name: l.name, owed: l.outstanding, apr: l.rate, min: l.emi });
    for (const p of people()) if (p.balance < 0) out.push({ id: p.key, kind: "person", name: p.name, owed: -p.balance, apr: 0, min: 0, due: p.due });
    return out.sort((a, b) => b.owed - a.owed);
  }
  /* Month by month until it's all repaid: interest goes on, each debt gets its own payment, and the rest goes to the one
     with the highest interest. Null when the payment doesn't even cover the interest. */
  function payOff(list, pay, t = todayISO()) {
    const d = list.map((x) => ({ ...x })), left = () => d.reduce((n, x) => n + x.owed, 0);
    let interest = 0, n = 0;
    while (left() > 0.005) {
      const before = left();
      for (const x of d) { const i = (x.owed * x.apr) / 1200; x.owed += i; interest += i; }
      let pot = pay;
      const give = (x, most) => { const p = Math.min(x.owed, most, pot); x.owed -= p; pot -= p; };
      for (const x of d) give(x, x.min);
      for (const x of [...d].sort((a, b) => b.apr - a.apr || a.owed - b.owed)) give(x, Infinity);
      if (++n > 600 || left() >= before) return null;
    }
    return { n, interest: round2(interest), when: addMonths(monthOf(t), n) };
  }
  /* What goes to debts in a usual month: what was set, or the monthly payments, or the last three months' average. */
  function debtPay(list, t = todayISO()) {
    const owed = sum(list.map((x) => x.owed)), mins = sum(list.map((x) => Math.min(x.owed, x.min))), m = monthOf(t), from = `${addMonths(m, -3)}-01`;
    if (state.settings.debtPay > 0) return Math.min(owed, state.settings.debtPay);
    const cards = new Set(state.accounts.filter((a) => a.type === "card").map((a) => a.id));
    const paid = sum(state.entries.filter((e) => e.date >= from && e.date < `${m}-01` && ((e.type === "transfer" && cards.has(e.to)) || e.type === "repaid")).map((e) => e.amount)) / 3;
    return Math.min(owed, Math.max(mins, paid) || owed / 10);
  }

  /* ---------- moving a budget from one category to another ---------- */
  function cleanMoves(v) {
    const out = {};
    if (v && typeof v === "object") for (const m of Object.keys(v).filter(isMonth).sort().slice(-24)) {
      const x = {};
      if (v[m] && typeof v[m] === "object") for (const [id, n] of Object.entries(v[m]).slice(0, 200)) if (id.length <= 40 && Math.abs(Number(n)) >= 0.01 && Math.abs(Number(n)) < 1e12) x[id] = round2(n);
      if (Object.keys(x).length) out[m] = x;
    }
    return out;
  }

  /* ---------- highlights: the good news ---------- */
  function highlights(t = todayISO()) {
    const cur = monthOf(t), y = t.slice(0, 4), first = trackedFrom(), out = [];
    if (!first) return out;
    // Whole months only: not this one, and not the first if tracking started part-way through it
    const from = Number(first.slice(8)) > 7 ? addMonths(monthOf(first), 1) : monthOf(first);
    const months = Array.from({ length: 12 }, (_, i) => addMonths(cur, i - 12)).filter((m) => m >= from).map((m) => ({ m, ...totals(entriesIn(m)) }));
    const best = months.filter((x) => x.income > 0 && x.net > 0).sort((a, b) => b.net - a.net)[0];
    if (best) out.push({ id: "best", label: "Your best month", big: fMonth(best.m), line: `You kept ${W(best.net)}, or ${Math.round((best.net / best.income) * 100)}% of what came in.` });
    const aside = sum(Array.from({ length: Number(cur.slice(5)) }, (_, i) => planActuals(`${y}-${pad(i + 1)}`)).map((a) => a.save + a.invest));
    if (aside > 0) out.push({ id: "aside", label: `Put aside in ${y}`, big: W(aside), line: "Moved into your savings, goals and investments." });
    const last = addMonths(cur, -1), before = [2, 3, 4].map((i) => addMonths(cur, -i)).filter((m) => m >= from);
    if (last >= from && before.length) {
      const now = new Map(catTotals(entriesIn(last)).map((c) => [c.id, c.total])), was = new Map();
      for (const m of before) for (const c of catTotals(entriesIn(m))) was.set(c.id, (was.get(c.id) || 0) + c.total / before.length);
      const drop = [...was].map(([id, v]) => ({ id, less: v - (now.get(id) || 0), v })).filter((x) => x.less >= x.v * 0.15).sort((a, b) => b.less - a.less)[0];
      if (drop && drop.less >= Math.max(1, totals(entriesIn(last)).spent * 0.02)) out.push({ id: "less", label: `Less on ${catById(drop.id).name.toLowerCase()}`, big: W(drop.less), line: `Saved in ${fMonthName(last)}, compared with your usual month.` });
    }
    const run = noSpendStats(first > `${y}-01-01` ? first : `${y}-01-01`, t).longest;
    if (run >= 2 && run <= 14) out.push({ id: "run", label: `Longest no-spend run in ${y}`, big: plural(run, "day"), line: "Days in a row with nothing spent apart from bills." });
    return out;
  }
