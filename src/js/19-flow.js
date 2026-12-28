  /* ================= the next 30 days: bills, EMIs, SIPs and income, and what's safe to spend ================= */
  const FLOW_DAYS = 30;
  const LIQUID = new Set(["cash", "bank", "wallet"]);
  /* Everything known to come in or go out of cash, bank and wallet accounts from today. Recurring items not yet
     handled, including bills that are late, plus SIPs and loan payments from Invest that aren't already a recurring item. */
  function cashFlow(today = todayISO()) {
    const to = addDays(today, FLOW_DAYS - 1), items = [];
    const liquid = (id) => LIQUID.has(acctById(id)?.type);
    const recur = state.recurring.filter((r) => r.active !== false);
    for (const r of recur) {
      const st = cycleStatus(r, today), seen = new Set();
      const occs = occurrencesBetween(r, today, to).filter((o) => !r.paid?.[o.key]);
      // A late bill still has to be paid, so it counts today; late income isn't counted until it arrives.
      if (st && st.due < today && r.kind !== "income") occs.unshift({ key: st.key, due: st.due });
      for (const o of occs) {
        if (seen.has(o.key)) continue; seen.add(o.key);
        let sign = 0;
        if (r.kind === "income") sign = 1;
        else if (r.kind === "expense") sign = -1;
        else if (r.kind === "transfer") sign = liquid(r.account) === liquid(r.to) ? 0 : liquid(r.account) ? -1 : 1;
        if (sign) items.push({ date: o.due < today ? today : o.due, late: o.due < today, name: r.name, amount: round2(sign * r.amount), kind: r.kind === "income" ? "income" : "bill" });
      }
    }
    /* A SIP or EMI that is also set up as a recurring item, same amount within a couple of days, is counted once. */
    const dup = (amount, day) => recur.some((r) => Math.abs(r.amount - amount) < 0.5 && Math.abs((r.day || 0) - day) <= 2);
    const monthsAhead = [monthOf(today), addMonths(monthOf(today), 1)];
    for (const h of investOf().holdings) {
      if (!(h.monthly > 0) || !h.day || dup(h.monthly, h.day)) continue;
      for (const m of monthsAhead) {
        const d = dayInMonth(m, h.day);
        if (d < today || d > to || !sipActiveIn(h, m) || h.log.some((x) => monthOf(x.d) === m)) continue;
        items.push({ date: d, name: h.name, amount: -h.monthly, kind: "sip" });
      }
    }
    for (const l of loansOf()) {
      if (!(l.emi > 0) || !l.day || !(l.outstanding > 0) || dup(l.emi, l.day)) continue;
      for (const m of monthsAhead) {
        const d = dayInMonth(m, l.day);
        if (d < today || d > to || (l.end && d > l.end) || l.log.some((x) => monthOf(x.d) === m)) continue;
        items.push({ date: d, name: l.name, amount: -Math.min(l.emi, l.outstanding + loanInterest(l)), kind: "emi" });
      }
    }
    items.sort((a, b) => a.date.localeCompare(b.date) || b.amount - a.amount);

    const liq = liquidity();
    // Card dues count as owed unless a payment to the card is already on the list.
    const cardPaid = recur.some((r) => r.kind === "transfer" && acctById(r.to)?.type === "card");
    const start = liq.available;
    const days = [];
    let bal = start, i = 0, low = { bal: start, date: today };
    for (let k = 0; k < FLOW_DAYS; k++) {
      const d = addDays(today, k);
      while (i < items.length && items[i].date === d) { bal = round2(bal + items[i].amount); i++; }
      days.push({ date: d, bal });
      if (bal < low.bal) low = { bal, date: d };
    }
    const nextIncome = items.find((x) => x.amount > 0 && x.kind === "income" && !x.late)?.date || "";
    // Whatever is spent now lowers every later balance, so the lowest point is what can be spent without running short.
    const owedCards = cardPaid ? 0 : liq.cardOwed;
    const safe = round2(Math.max(0, low.bal - owedCards));
    const spanDays = FLOW_DAYS;
    return { today, to, start, items, days, low, end: bal, nextIncome, safe, perDay: round2(safe / spanDays), spanDays, owedCards,
      out: round2(-sum(items.filter((x) => x.amount < 0).map((x) => x.amount))), in: round2(sum(items.filter((x) => x.amount > 0).map((x) => x.amount))) };
  }
