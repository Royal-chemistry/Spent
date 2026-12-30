  /* ================= invest: holdings, SIPs and deposits, with Claude to talk them through ================= */
  Object.assign(ICONS, {
    spark2: '<path d="M12 3.5c.6 3.9 2.6 5.9 6.5 6.5-3.9.6-5.9 2.6-6.5 6.5-.6-3.9-2.6-5.9-6.5-6.5 3.9-.6 5.9-2.6 6.5-6.5z"/><path d="M18.5 15.5c.3 1.6 1.1 2.4 2.5 2.6-1.4.3-2.2 1.1-2.5 2.6-.3-1.5-1.1-2.3-2.5-2.6 1.4-.2 2.2-1 2.5-2.6z"/>',
    send: '<path d="M4 12 20 4l-5 16-3.5-6.5z"/><path d="m11.5 13.5 4-4"/>',
  });
  const pctText = (p) => `${p >= 0 ? "+" : "−"}${Math.abs(p * 100).toFixed(1)}%`;

  /* ---------- the page ---------- */
  function renderInvest() {
    const t = todayISO(), pf = portfolio(t), list = pf.rows;
    const keep = $("#ai-input")?.value || "";
    const due = list.map((r) => ({ ...r, next: nextSip(r.h, t) })).filter((r) => r.next).sort((a, b) => (a.next < b.next ? -1 : 1));
    const maturing = list.filter((r) => r.h.maturity && r.h.maturity >= t && daysBetween(t, r.h.maturity) <= 90).sort((a, b) => (a.h.maturity < b.h.maturity ? -1 : 1));
    const plan = planFor(monthOf(t)), planInv = plan.amounts.invest;

    const holdingRow = (r) => {
      const h = r.h, T = INV_TYPES[h.type], g = round2(r.value - r.invested), gp = r.invested > 0 ? g / r.invested : 0;
      const bits = [T.label];
      if (h.monthly > 0) bits.push(`${W(h.monthly)} a month${h.day ? ` on the ${ordinal(h.day)}` : ""}`);
      if (h.rate > 0) bits.push(`${h.rate}%`);
      if (h.maturity) bits.push(`${h.maturity < t ? "Matured" : "Matures"} ${fDate(h.maturity)}`);
      if (loansOf().some((l) => l.against === h.id && l.outstanding > 0)) bits.push("Pledged for a loan");
      const goal = h.goal && state.accounts.find((a) => a.id === h.goal && a.type === "goal");
      if (goal) bits.push(`For ${goal.name}`);
      return `<div class="inv-row" style="--c:${T.color}">
        <button type="button" class="inv-main" data-act="inv-edit" data-id="${esc(h.id)}"><span class="ico" style="--c:${T.color}">${svg("trend")}</span>
          <span class="min0"><b>${esc(h.name)}</b><small>${esc(bits.join(" · "))}</small></span></button>
        <span class="inv-nums"><b>${esc(W(r.value))}</b><small class="${g > 0 ? "good" : g < 0 ? "bad" : ""}">${r.invested > 0 ? `${g >= 0 ? "+" : "−"}${esc(W(Math.abs(g)))} (${esc(pctText(gp))})` : "–"}</small></span>
        <span class="inv-btns">${h.monthly > 0 && !h.auto ? `<button type="button" class="btn small" data-act="inv-log" data-id="${esc(h.id)}">Log SIP</button>` : ""}${h.auto ? `<span class="pill paused" data-tip="Worked out from the rate">Auto</span>` : `<button type="button" class="btn small" data-act="inv-value" data-id="${esc(h.id)}">Update value</button>`}</span></div>`;
    };
    const alloc = Object.entries(pf.byType).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);
    const allocBar = pf.value > 0 ? `<div class="plan-bar" role="img" aria-label="${esc(`Allocation: ${alloc.map(([k, v]) => `${INV_TYPES[k].label} ${Math.round((v / pf.value) * 100)}%`).join(", ")}`)}">${alloc.map(([k, v]) => `<i style="--c:${INV_TYPES[k].color};flex:${v}"><span>${Math.round((v / pf.value) * 100)}%</span></i>`).join("")}</div>
      <div class="legend plan-key" aria-hidden="true">${alloc.map(([k, v]) => `<span><i style="background:${INV_TYPES[k].color}"></i>${esc(INV_TYPES[k].label)} ${esc(W(v))}</span>`).join("")}</div>` : "";

    const body = !list.length
      ? `<div class="empty"><h3 aria-level="2">Track your investments</h3><p>Add your SIPs, stocks, fixed and recurring deposits, PPF, gold or anything else. Kaizen shows what you've put in, what it's worth, what's due and what's maturing, and Claude can talk it through with you.</p><button type="button" class="btn primary" data-act="inv-add">${svg("plus")}Add an investment</button></div>`
      : `<div class="insights plan">
        <section class="card span2"><div class="card-head split"><div><h2>Holdings</h2><p>Tap one to edit it. Log each SIP as it goes out, and update values from your app or statement now and then.</p></div><button type="button" class="btn small" data-act="inv-add">${svg("plus")}Add</button></div>
          ${allocBar}<div class="inv-list">${list.map(holdingRow).join("")}</div></section>
        <section class="card span2"><div class="card-head"><h2>Coming up</h2><p>SIPs due and deposits maturing in the next three months.</p></div>
          ${due.length || maturing.length ? `<ul class="inv-up">${due.slice(0, 6).map((r) => `<li><span><b>${esc(r.h.name)}</b><small>SIP ${esc(fDate(r.next))}${r.next <= t ? " · due" : ""}</small></span><b>${esc(W(r.h.monthly))}</b></li>`).join("")}${maturing.map((r) => `<li><span><b>${esc(r.h.name)}</b><small>Matures ${esc(fDate(r.h.maturity))}</small></span><b>${esc(W(r.value))}</b></li>`).join("")}</ul>` : `<p class="hint">Nothing due soon.</p>`}
          ${planInv > 0 ? (() => { const g = sipGap(monthOf(t), plan); return `<p class="hint">Your plan puts ${esc(W(g.target))} a month into investing. Your SIPs and deposits add up to ${esc(W(g.setUp))}${g.gap >= 1 ? `, ${esc(W(g.gap))} short` : ""}. <a class="linkish" href="#plan">See the plan</a></p>`; })() : ""}</section>
      </div>`;

    paint($("#view-invest"), `<div class="wrap view-body">
      <header class="view-head"><div><p class="eyebrow">Invest</p><h1 class="large-title">Your investments</h1><p class="view-sub">What you've put in, what it's worth and what's next. Ask Claude to look over it with you.</p></div></header>
      ${list.length ? `<div class="kpis">
        ${kpi("Current value", W(pf.value), pf.owed > 0 ? `${W(pf.net)} after ${W(pf.owed)} of loans` : `${plural(list.length, "holding")}`)}
        ${kpi("Invested", W(pf.invested), "Total put in")}
        ${kpi("Gain", `${pf.gain < 0 ? "−" : ""}${W(Math.abs(pf.gain))}`, pf.invested > 0 ? pctText(pf.pct) + " overall" : "–", pf.gain > 0 ? "good" : pf.gain < 0 ? "bad" : "")}
        ${kpi("Every month", W(pf.monthly), "SIPs and deposits")}
      </div>` : ""}
      ${body}
      ${loansCard(pf, t)}
      ${aiCard()}
    </div>`);
    const inp = $("#ai-input"); if (inp && keep) inp.value = keep;
    const log = $("#ai-log"); if (log) log.scrollTop = log.scrollHeight;
  }
  function loansCard(pf, t) {
    const loans = loansOf(), byId = new Map(pf.rows.map((r) => [r.h.id, r]));
    const row = (l) => {
      const r = byId.get(l.against), ltv = r && r.value > 0 ? l.outstanding / r.value : null;
      const bits = [l.lender || "Loan"];
      if (r) bits.push(`Against ${r.h.name}`);
      if (l.rate) bits.push(`${l.rate}%`);
      if (l.emi) bits.push(`${W(l.emi)} a month${l.day ? ` on the ${ordinal(l.day)}` : ""}`);
      const sch = l.outstanding > 0 && l.emi > 0 ? loanSchedule(l) : null;
      if (sch && sch.ok) bits.push(`Paid off by ${fMonth(sch.ends)}`, `${W(sch.interest)} interest to go`);
      else if (sch) bits.push("The payment only covers interest");
      else if (l.end) bits.push(`Ends ${fDate(l.end)}`);
      const paid = l.amount > 0 ? Math.max(0, Math.min(100, ((l.amount - l.outstanding) / l.amount) * 100)) : 0;
      return `<div class="inv-row loan" style="--c:#BE123C">
        <button type="button" class="inv-main" data-act="loan-edit" data-id="${esc(l.id)}"><span class="ico" style="--c:#BE123C">${svg("coins")}</span>
          <span class="min0"><b>${esc(l.name)}</b><small>${esc(bits.join(" · "))}</small>${l.amount > 0 ? `<span class="meter good" role="img" aria-label="${esc(`${Math.round(paid)}% repaid`)}"><i style="width:${paid}%"></i></span>` : ""}</span></button>
        <span class="inv-nums"><b>${esc(W(l.outstanding))}</b><small class="${ltv !== null && ltv > 0.75 ? "bad" : ""}">${ltv !== null ? `${Math.round(ltv * 100)}% of ${esc(W(r.value))} pledged` : l.rate ? `≈ ${esc(W(loanInterest(l)))} interest a month` : "Still to repay"}</small></span>
        <span class="inv-btns">${sch && sch.ok && l.rate > 0 ? `<button type="button" class="btn small" data-act="loan-compare" data-id="${esc(l.id)}">Prepay or invest?</button>` : ""}${l.outstanding > 0 ? `<button type="button" class="btn small" data-act="loan-pay" data-id="${esc(l.id)}">Log payment</button>` : `<span class="pill ok">Closed</span>`}</span></div>`;
    };
    return `<section class="card loans-card"><div class="card-head split"><div><h2>Loans</h2><p>${loans.length ? `${esc(W(pf.owed))} still to repay. A loan against an FD or mutual funds keeps them invested while you borrow.` : "Track a loan against your FD or mutual funds, or any other loan, and what's left to repay."}</p></div><button type="button" class="btn small" data-act="loan-add">${svg("plus")}Add loan</button></div>
      ${loans.length ? `<div class="inv-list">${loans.map(row).join("")}</div>` : ""}</section>`;
  }
  function loanForm(l = null) {
    const d = l || { name: "", lender: "", against: "", amount: 0, outstanding: 0, rate: 0, emi: 0, day: 0, start: todayISO(), end: "", note: "" };
    const pledgeable = investOf().holdings.filter((h) => h.type === "fd" || h.type === "mf" || h.id === d.against);
    const num = (v) => (v ? esc(String(v)) : "");
    const inp = (id, label, v, ph, extra = "") => `<label class="field"><span class="lab">${label}</span><input class="input" id="${id}" value="${v}" placeholder="${esc(ph)}" autocomplete="off"${extra}></label>`;
    openSheet({
      title: l ? "Edit loan" : "Add a loan",
      body: `${l ? `<p class="sheet-intro">Still to repay: <b>${esc(W(l.outstanding))}</b>${l.outstanding > 0 ? ` · <button type="button" class="linkish" data-act="loan-pay" data-id="${esc(l.id)}">Log a payment</button>` : ""}</p>` : ""}<label class="field"><span class="lab">Name</span><input class="input" id="ln-name" value="${esc(d.name)}" placeholder="e.g. Loan against FD" autocomplete="off" autofocus><span class="err" id="e-ln-name" hidden></span></label>
        <label class="field"><span class="lab">Taken against</span>${select("ln-against", [["", "Nothing (not secured by an investment)"], ...pledgeable.map((h) => [h.id, `${h.name} (${INV_TYPES[h.type].label})`])], d.against)}<span class="hint">${pledgeable.length ? "Pick the FD or mutual fund pledged for this loan." : "Add your FD or mutual funds on the Invest page to link a loan to them."}</span></label>
        <div class="grid2">${inp("ln-lender", "Lender", esc(d.lender), "e.g. SBI")}${inp("ln-rate", "Interest % a year", num(d.rate), "e.g. 7.45", ' inputmode="decimal"')}</div>
        <div class="grid2">${inp("ln-amount", "Amount borrowed", num(d.amount), "e.g. 40000", ' inputmode="decimal"')}${inp("ln-out", "Still to repay", num(d.outstanding), "Leave empty if same", ' inputmode="decimal"')}</div>
        <div class="grid2">${inp("ln-emi", "Monthly payment <span class=\"opt-lab\">(optional)</span>", num(d.emi), "EMI or interest", ' inputmode="decimal"')}${inp("ln-day", "Day of month", num(d.day), "e.g. 10", ' inputmode="numeric"')}</div>
        <div class="grid2">${inp("ln-start", "Taken on", esc(d.start), "", ' type="date"')}${inp("ln-end", "Ends <span class=\"opt-lab\">(optional)</span>", esc(d.end), "", ' type="date"')}</div>
        ${inp("ln-note", "Note <span class=\"opt-lab\">(optional)</span>", esc(d.note), "e.g. Overdraft against FD, interest only")}`,
      foot: l ? FOOT_EDIT() : FOOT_ADD("Add"),
      onDelete: l ? () => { withUndo(() => { investOf().loans = loansOf().filter((x) => x.id !== l.id); }, `${l.name} removed`); closeSheet(); } : null,
      onSubmit() {
        const name = val("ln-name");
        if (!name) { showErr("e-ln-name", "Give it a name."); return stop("ln-name"); }
        const amt = (id) => { const r = val(id); return r ? parseAmount(r) : 0; };
        const amount = amt("ln-amount"), outstanding = val("ln-out") ? amt("ln-out") : amount;
        const c = cleanLoan({ ...(l || {}), id: l ? l.id : uid(), name, lender: val("ln-lender"), against: val("ln-against"), amount, outstanding, rate: Number(val("ln-rate").replace(",", ".")) || 0, emi: amt("ln-emi"), day: val("ln-day"), start: val("ln-start"), end: val("ln-end"), note: val("ln-note"), log: l ? l.log : [] });
        const all = loansOf();
        if (l) all[all.findIndex((x) => x.id === l.id)] = c; else all.push(c);
        commit(); toast(l ? "Saved" : `${c.name} added`);
      },
    });
  }
  /* A payment splits into interest (worked out from the rate, editable) and the rest, which lowers what's still owed. */
  function loanPaySheet(l) {
    const intr = loanInterest(l);
    openSheet({
      title: `Payment on ${l.name}`,
      body: `<div class="grid2"><label class="field"><span class="lab">Amount paid</span><input class="input" id="lp-amt" inputmode="decimal" value="${esc(String(l.emi || ""))}" autocomplete="off" autofocus><span class="err" id="e-lp" hidden></span></label>
        <label class="field"><span class="lab">Date</span><input class="input" id="lp-date" type="date" value="${todayISO()}"></label></div>
        <label class="field"><span class="lab">Of which interest</span><input class="input" id="lp-int" inputmode="decimal" value="${intr ? esc(String(intr)) : "0"}" autocomplete="off"><span class="hint">About ${esc(W(intr))} a month at ${l.rate}% on ${esc(W(l.outstanding))}. The rest lowers what you owe.</span></label>`,
      foot: FOOT_ADD("Log it"),
      onSubmit() {
        const a = parseAmount(val("lp-amt")), i = Math.max(0, parseAmount(val("lp-int")) || 0), date = isDate(val("lp-date")) ? val("lp-date") : todayISO();
        if (!(a > 0)) { showErr("e-lp", "Enter the amount paid."); return stop("lp-amt"); }
        if (i > a) { showErr("e-lp", "Interest can't be more than the payment."); return stop("lp-int"); }
        const x = loansOf().find((v) => v.id === l.id); if (!x) return;
        withUndo(() => { x.outstanding = round2(Math.max(0, x.outstanding - (a - i))); x.log.push({ d: date, a, i }); }, x.outstanding - (a - i) <= 0 ? `${x.name} repaid` : `${W(a)} logged. ${W(Math.max(0, x.outstanding - (a - i)))} left`);
      },
    });
  }
  /* Prepay the loan now or put the same money in a SIP: the interest saved and months cut, against what the SIP grows to. */
  function loanCompareSheet(l) {
    const ret = planOf().ret, def = Math.min(l.outstanding, 10000);
    const result = () => {
      const a = parseAmount(val("lc-amt")), rr = Number(val("lc-ret").replace(",", "."));
      const out = $("#lc-out"); if (!out) return;
      if (!(a > 0)) { out.innerHTML = `<p class="hint">Enter an amount to compare.</p>`; return; }
      if (!(rr >= 0 && rr <= 30)) { out.innerHTML = `<p class="hint">Use a yearly return from 0 to 30%.</p>`; return; }
      const c = prepayVsInvest(l, Math.min(a, l.outstanding), rr);
      if (!c) { out.innerHTML = `<p class="hint">This loan's payment doesn't cover its interest, so there's no payoff date to compare against.</p>`; return; }
      const when = fMonth(c.base.ends);
      const verdict = Math.abs(c.diff) < Math.max(100, c.amount * 0.01)
        ? `It's close: both come out about the same by ${when}.`
        : c.diff > 0 ? `Prepaying comes out about ${W(c.diff)} ahead by ${when}.` : `Investing comes out about ${W(-c.diff)} ahead by ${when}, if the ${rr}% return holds.`;
      out.innerHTML = `<div class="lc-grid">
          <div class="plan-card" style="--c:#BE123C"><b>Prepay ${esc(W(c.amount))}</b><span class="plan-note">Saves ${esc(W(c.saved))} in interest. The loan ends ${esc(fMonth(c.pre.ends))}${c.freed > 0 ? `, ${esc(plural(c.freed, "month"))} sooner` : ""}.</span><span class="plan-note">Investing the payments it no longer needs grows to about <b>${esc(W(c.prepayPath))}</b> by ${esc(when)}.</span></div>
          <div class="plan-card" style="--c:#B45309"><b>Invest ${esc(W(c.amount))}</b><span class="plan-note">The loan ends ${esc(when)} as planned, with ${esc(W(c.base.interest))} of interest.</span><span class="plan-note">At ${esc(String(rr))}% a year the SIP grows to about <b>${esc(W(c.investPath))}</b> by then.</span></div>
        </div>
        <p class="plan-note ${c.diff > 0 ? "good" : ""}"><b>${esc(verdict)}</b></p>
        <p class="hint">Prepaying is a sure ${esc(String(l.rate))}% return; an investment's return can be higher or lower. This keeps the same EMI and ignores tax, prepayment charges and emergency savings. General guidance, not financial advice.</p>`;
    };
    openSheet({
      title: `Prepay ${l.name} or invest?`,
      body: `<p class="sheet-intro">${esc(`${W(l.outstanding)} left at ${l.rate}%, paying ${W(l.emi)} a month.`)}</p>
        <div class="grid2"><label class="field"><span class="lab">Amount to put in now</span><input class="input" id="lc-amt" inputmode="decimal" autocomplete="off" value="${esc(String(def))}" autofocus></label>
        <label class="field"><span class="lab">Return if invested <span class="opt-lab">(% a year)</span></span><input class="input" id="lc-ret" inputmode="decimal" autocomplete="off" value="${esc(String(ret))}"></label></div>
        <div id="lc-out" aria-live="polite"></div>`,
      foot: `<button type="button" class="btn primary" data-sheet-close>Done</button>`,
      onMount(card) { card.addEventListener("input", result); result(); },
    });
  }
  const ordinal = (n) => n + (n % 10 === 1 && n !== 11 ? "st" : n % 10 === 2 && n !== 12 ? "nd" : n % 10 === 3 && n !== 13 ? "rd" : "th");

  /* ---------- adding and editing a holding ---------- */
  function holdingForm(h = null) {
    const d = h || { name: "", type: "mf", invested: 0, value: 0, monthly: 0, day: 0, start: "", maturity: "", rate: 0, auto: false, note: "", goal: "" };
    const goalOpts = state.accounts.filter((a) => a.type === "goal" && (!a.archived || a.id === d.goal)).map((a) => [a.id, a.name]);
    const num = (v) => (v ? esc(String(v)) : "");
    const inp = (id, label, v, ph, extra = "") => `<label class="field"><span class="lab">${label}</span><input class="input" id="${id}" value="${v}" placeholder="${esc(ph)}" autocomplete="off"${extra}></label>`;
    openSheet({
      title: h ? "Edit investment" : "Add an investment",
      body: `<label class="field"><span class="lab">Name</span><input class="input" id="iv-name" value="${esc(d.name)}" placeholder="e.g. Parag Parikh Flexi Cap SIP" autocomplete="off" autofocus><span class="err" id="e-iv-name" hidden></span></label>
        <label class="field"><span class="lab">Type</span>${select("iv-type", Object.entries(INV_TYPES).map(([k, x]) => [k, x.label]), d.type)}</label>
        <div class="grid2">${inp("iv-invested", "Invested so far", num(d.invested), "e.g. 24000", ' inputmode="decimal"')}${inp("iv-value", "Current value", num(d.value), "Leave empty if same", ' inputmode="decimal"')}</div>
        <div class="grid2">${inp("iv-monthly", "Monthly amount <span class=\"opt-lab\">(SIP or RD)</span>", num(d.monthly), "e.g. 2000", ' inputmode="decimal"')}${inp("iv-day", "Day of month", num(d.day), "e.g. 5", ' inputmode="numeric"')}</div>
        <div class="grid2">${inp("iv-start", "Started", esc(d.start), "", ' type="date"')}${inp("iv-maturity", "Matures <span class=\"opt-lab\">(optional)</span>", esc(d.maturity), "", ' type="date"')}</div>
        ${inp("iv-rate", "Interest rate % a year <span class=\"opt-lab\">(deposits)</span>", num(d.rate), "e.g. 7.1", ' inputmode="decimal"')}
        <label class="check"><input type="checkbox" id="iv-auto"${d.auto ? " checked" : ""}><span>Work out the value from the rate <small>For fixed and recurring deposits with a start date and rate. Compounded quarterly.</small></span></label>
        ${goalOpts.length ? `<label class="field"><span class="lab">Saving for <span class="opt-lab">(optional)</span></span>${select("iv-goal", [["", "No particular goal"], ...goalOpts], goalOpts.some(([id]) => id === d.goal) ? d.goal : "")}<span class="hint">Linked SIPs count towards the goal's projection on the Budgets page.</span></label>` : ""}
        ${inp("iv-note", "Note <span class=\"opt-lab\">(optional)</span>", esc(d.note), "e.g. Folio 1234, goal: house")}
        <span class="err" id="e-iv" hidden></span>`,
      foot: h ? FOOT_EDIT() : FOOT_ADD("Add"),
      onDelete: h ? () => { withUndo(() => { investOf().holdings = investOf().holdings.filter((x) => x.id !== h.id); }, `${h.name} removed`); closeSheet(); } : null,
      onSubmit() {
        const name = val("iv-name");
        if (!name) { showErr("e-iv-name", "Give it a name."); return stop("iv-name"); }
        const amt = (id) => { const r = val(id); return r ? parseAmount(r) : 0; };
        const invested = amt("iv-invested"), value = val("iv-value") ? amt("iv-value") : invested;
        const c = cleanHolding({ ...(h || {}), id: h ? h.id : uid(), name, type: val("iv-type"), invested, value, monthly: amt("iv-monthly"), day: val("iv-day"), start: val("iv-start"), maturity: val("iv-maturity"), rate: Number(val("iv-rate").replace(",", ".")) || 0, auto: $("#iv-auto").checked, note: val("iv-note"), goal: $("#iv-goal") ? val("iv-goal") : d.goal || "", log: h ? h.log : [] });
        if ($("#iv-auto").checked && !c.auto) { showErr("e-iv", "Working out the value needs a deposit type, a start date and a rate."); return false; }
        const all = investOf().holdings;
        if (h) all[all.findIndex((x) => x.id === h.id)] = c; else all.push(c);
        commit(); toast(h ? "Saved" : `${c.name} added`);
      },
    });
  }
  /* Logging a contribution adds it to what's invested and what it's worth, and can also record it as a transfer so the Plan counts it. */
  function logSheet(h) {
    const inv = state.accounts.filter((a) => a.type === "invest" && !a.archived), from = state.accounts.filter((a) => !a.archived && a.type !== "invest" && a.type !== "goal");
    openSheet({
      title: `Log ${h.name}`,
      body: `<div class="grid2"><label class="field"><span class="lab">Amount</span><input class="input" id="lg-amt" inputmode="decimal" value="${esc(String(h.monthly || ""))}" autocomplete="off" autofocus><span class="err" id="e-lg" hidden></span></label>
        <label class="field"><span class="lab">Date</span><input class="input" id="lg-date" type="date" value="${todayISO()}"></label></div>
        ${inv.length && from.length ? `<label class="check"><input type="checkbox" id="lg-entry" checked><span>Also add it as a transfer to ${esc(inv[0].name)} <small>So your money plan counts it as invested.</small></span></label>
        <label class="field"><span class="lab">Paid from</span>${select("lg-from", acctOptions(from), (from.find((a) => a.id === ui.lastAccount) || from[0]).id)}</label>` : `<p class="hint">Add an Investments account in Wallet to have SIPs counted as invested in your money plan.</p>`}`,
      foot: FOOT_ADD("Log it"),
      onSubmit() {
        const a = parseAmount(val("lg-amt")), date = isDate(val("lg-date")) ? val("lg-date") : todayISO();
        if (!(a > 0)) { showErr("e-lg", "Enter an amount."); return stop("lg-amt"); }
        const x = investOf().holdings.find((v) => v.id === h.id); if (!x) return;
        withUndo(() => {
          x.invested = round2(x.invested + a); x.value = round2(x.value + a); x.log.push({ d: date, a });
          if ($("#lg-entry")?.checked) state.entries.push({ id: uid(), type: "transfer", title: `${x.name} SIP`, amount: a, category: "", date, account: val("lg-from"), to: inv[0].id, person: "", note: "", method: "", due: "", cur: "", orig: 0, rate: 0, tags: ["invest"], recurringId: null });
        }, `${W(a)} logged to ${x.name}`);
      },
    });
  }
  function valueSheet(h) {
    openSheet({
      title: `Value of ${h.name}`,
      body: `<label class="field"><span class="lab">Current value</span><input class="input" id="vl" inputmode="decimal" value="${esc(String(h.value || ""))}" autocomplete="off" autofocus><span class="hint">From your fund app, demat account or statement. Invested so far: ${esc(W(h.invested))}.</span><span class="err" id="e-vl" hidden></span></label>`,
      foot: FOOT_ADD("Save"),
      onSubmit() {
        const v = parseAmount(val("vl"));
        if (!(v >= 0) || val("vl") === "") { showErr("e-vl", "Enter the value."); return stop("vl"); }
        const x = investOf().holdings.find((y) => y.id === h.id); if (!x) return;
        withUndo(() => { x.value = round2(v); }, "Value updated");
      },
    });
  }

  /* ---------- Claude ----------
     Off until turned on in Settings. On claude.ai the page asks Claude through the viewer's own plan and answers here.
     Anywhere else it opens a Claude chat with the question and a summary copied, so it's still free on their plan.
     Nothing is sent or copied until the person asks a question. */
  let hostSample = null;
  if (window.claude && typeof window.claude.use === "function") window.claude.use("sample").then((s) => { if (s) { hostSample = s; if (ui.view === "invest") render(); } }).catch(() => {});
  const hostAI = () => !!hostSample;
  const ai = { chat: [], busy: false };
  const AI_STARTERS = ["Review my portfolio", "How much should I invest each month?", "Am I diversified enough?", "What should I do with deposits maturing soon?"];

  function aiCard() {
    if (!state.settings.ai) return "";
    const msgs = ai.chat.map((m) => `<div class="ai-msg ${m.role === "user" ? "me" : "bot"}${m.err ? " err" : ""}">${m.role === "user" ? esc(m.text) : mdLite(m.text)}</div>`).join("");
    return `<section class="card ai-card"><div class="card-head split"><div><h2><span class="ai-mark">${svg("spark2")}</span>Ask Claude</h2><p>${hostAI() ? "Claude sees a summary of your investments, plan and recent months, only when you send a question." : "Opens a Claude chat with your question and a summary of your investments, plan and recent months copied, ready to paste."}</p></div>
        <span class="ai-tools">${ai.chat.length ? `<button type="button" class="btn small" data-act="ai-clear">Clear</button>` : ""}</span></div>
      ${msgs ? `<div class="ai-log" id="ai-log" aria-live="polite">${msgs}${ai.busy ? `<div class="ai-msg bot typing">Thinking…</div>` : ""}</div>` : `<div class="ai-starters">${AI_STARTERS.map((s) => `<button type="button" class="chip" data-act="ai-ask" data-q="${esc(s)}">${esc(s)}</button>`).join("")}</div>`}
      <form class="ai-form" id="ai-form"><input class="input" id="ai-input" placeholder="Ask about your investments, savings or plan" autocomplete="off" maxlength="600" aria-label="Question for Claude"${ai.busy ? " disabled" : ""}><button type="submit" class="btn primary" aria-label="${hostAI() ? "Send" : "Ask in Claude"}"${ai.busy ? " disabled" : ""}>${svg("send")}</button></form>
      <p class="hint">General guidance from an AI, not financial advice. Check anything important with a licensed advisor.</p>
    </section>`;
  }
  /* Escapes first, then allows **bold** and simple lists, so nothing in a reply can become markup. */
  function mdLite(s) {
    const lines = esc(s).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").split(/\n/);
    let out = "", inList = false;
    for (const l of lines) {
      const m = l.match(/^\s*(?:[-*•]|\d+[.)])\s+(.*)/);
      if (m) { if (!inList) { out += "<ul>"; inList = true; } out += `<li>${m[1]}</li>`; continue; }
      if (inList) { out += "</ul>"; inList = false; }
      if (l.trim()) out += `<p>${l.replace(/^#+\s*/, "")}</p>`;
    }
    return out + (inList ? "</ul>" : "");
  }

  /* A compact picture of the person's money for Claude: no names of people, no notes about them. */
  function aiContext() {
    const t = todayISO(), cur = state.settings.currency, pf = portfolio(t), m = monthOf(t);
    const f = (n) => `${Math.round(n).toLocaleString("en-IN")}`;
    const lines = [`Today: ${t}. Currency: ${cur}.`, "", "INVESTMENTS"];
    if (!pf.rows.length) lines.push("None recorded yet.");
    for (const r of pf.rows) {
      const h = r.h;
      lines.push(`- ${h.name} [${INV_TYPES[h.type].label}]: invested ${f(r.invested)}, value ${f(r.value)} (${r.invested > 0 ? pctText((r.value - r.invested) / r.invested) : "n/a"})${h.monthly ? `, ${f(h.monthly)}/month${h.day ? ` on day ${h.day}` : ""}` : ""}${h.rate ? `, ${h.rate}% p.a.` : ""}${h.start ? `, started ${h.start}` : ""}${h.maturity ? `, matures ${h.maturity}` : ""}`);
    }
    lines.push(`Total: invested ${f(pf.invested)}, value ${f(pf.value)}, regular contributions ${f(pf.monthly)}/month.`);
    if (loansOf().length) {
      lines.push("", "LOANS");
      for (const l of loansOf()) { const h = investOf().holdings.find((x) => x.id === l.against); lines.push(`- ${l.name}${l.lender ? ` (${l.lender})` : ""}: borrowed ${f(l.amount)}, outstanding ${f(l.outstanding)}${l.rate ? `, ${l.rate}% p.a.` : ""}${l.emi ? `, pays ${f(l.emi)}/month` : ""}${h ? `, secured against ${h.name}` : ""}${l.end ? `, ends ${l.end}` : ""}`); }
    }
    const plan = planFor(m);
    lines.push("", "MONEY PLAN", `Monthly take-home used: ${f(plan.income.amount)}. Split needs/wants/save/invest: ${BUCKET_IDS.map((b) => plan.split[b] + "%").join(" / ")}.`);
    for (let i = 1; i <= 3; i++) {
      const mm = addMonths(m, -i), a = planActuals(mm);
      if (a.income || a.need || a.want) lines.push(`${mm}: income ${f(a.income)}, needs ${f(a.need)}, wants ${f(a.want)}, saved ${f(a.save)}, invested ${f(a.invest)}`);
    }
    const a0 = planActuals(m); lines.push(`${m} so far: income ${f(a0.income)}, needs ${f(a0.need)}, wants ${f(a0.want)}, saved ${f(a0.save)}, invested ${f(a0.invest)}`);
    const bal = balances(), liq = liquidity(bal);
    const cushion = sum(state.accounts.filter((x) => x.type === "savings" || x.type === "goal").map((x) => Math.max(0, bal.get(x.id) || 0)));
    lines.push("", "OTHER", `Savings and goal accounts: ${f(cushion)}. Owed on credit cards: ${f(liq.cardOwed || 0)}.`);
    const goals = state.accounts.filter((x) => x.type === "goal" && !x.archived);
    if (goals.length) lines.push("Goals: " + goals.map((g) => `${g.name} ${f(bal.get(g.id) || 0)} of ${f(g.target)}${g.deadline ? ` by ${g.deadline}` : ""}`).join("; "));
    return lines.join("\n");
  }
  const AI_SYSTEM = "You are Claude, built into Kaizen, a personal money tracker. Help the user understand and organise their own savings, spending and investments using the data provided. Be concrete and use their numbers. Keep answers short: a few short paragraphs or a brief list, plain text, **bold** sparingly. Give general, educational guidance and explain the reasoning and trade-offs; you are not a licensed financial advisor, so don't tell them to buy or sell specific securities and say when something needs a professional. Don't invent figures that aren't in the data; say what's missing instead.";

  /* Away from claude.ai: copy the question with the summary and open a new Claude chat to paste it into. */
  async function askInClaude(q) {
    openInClaude(`${AI_SYSTEM.replace("built into Kaizen", "helping with Kaizen")}\n\nHere is my financial data from Kaizen:\n\n${aiContext()}\n\nMy question: ${q}`);
  }
  async function openInClaude(prompt) {
    let copied = false;
    try { await navigator.clipboard.writeText(prompt); copied = true; } catch { /* not allowed here */ }
    const w = window.open(copied ? "https://claude.ai/new" : "https://claude.ai/new?q=" + encodeURIComponent(prompt), "_blank", "noopener");
    if (!w && !copied) { toast("Your browser blocked the Claude tab. Allow pop-ups for this site and try again."); return; }
    toast(copied ? "Copied. Paste it into the Claude chat (Ctrl V) and send." : "Opened in Claude");
  }
  async function askClaude(q) {
    q = String(q || "").trim().slice(0, 600);
    if (!q || ai.busy) return;
    if (!hostAI()) { askInClaude(q); return; }
    ai.chat.push({ role: "user", text: q }); ai.busy = true; render();
    try {
      const ctx = `Here is my financial data from Kaizen:\n\n${aiContext()}`;
      const messages = ai.chat.filter((m) => !m.err).slice(-10).map((m) => ({ role: m.role, content: m.text }));
      messages[0] = { role: "user", content: `${AI_SYSTEM}\n\n${ctx}\n\n${messages[0].content}` };
      let text;
      try { text = (await hostSample(messages, { modelTier: "default", cache: false })).text; }
      catch (err) { throw new Error(err?.code === "not_granted" ? "Claude wasn't allowed for this page. Allow it when asked, then try again." : err?.code === "rate_limited" ? "You've reached your Claude usage limit for now. Try again later." : err?.message || "Claude couldn't answer."); }
      ai.chat.push({ role: "assistant", text: String(text || "No answer came back.").trim() });
    } catch (e) {
      ai.chat.push({ role: "assistant", err: true, text: e?.message || "Couldn't reach Claude. Try again." });
    } finally {
      ai.busy = false;
      if (ui.view === "invest") render();
      setTimeout(() => $("#ai-input")?.focus({ preventScroll: true }), 30);
    }
  }
  /* The Settings section that turns Ask Claude on or off. */
  function aiSetHTML() {
    return `<h3>Claude</h3><label class="check"><input type="checkbox" id="set-ai"${state.settings.ai ? " checked" : ""}><span>Ask Claude<small>About your money on the Invest page, and your goals and habits in the planner. ${hostAI() ? "Answers here using your Claude plan." : "Opens a Claude chat with your question and a summary copied, free on your Claude plan."} Nothing is sent until you ask. Not financial advice.</small></span></label>`;
  }

  document.addEventListener("click", (e) => {
    const el = e.target.closest("[data-act]"); if (!el) return;
    const h = () => investOf().holdings.find((x) => x.id === el.dataset.id);
    switch (el.dataset.act) {
      case "inv-add": holdingForm(); break;
      case "inv-edit": { const x = h(); if (x) holdingForm(x); break; }
      case "inv-log": { const x = h(); if (x) logSheet(x); break; }
      case "inv-value": { const x = h(); if (x) valueSheet(x); break; }
      case "loan-add": loanForm(); break;
      case "loan-edit": { const x = loansOf().find((v) => v.id === el.dataset.id); if (x) loanForm(x); break; }
      case "loan-compare": { const x = loansOf().find((v) => v.id === el.dataset.id); if (x) loanCompareSheet(x); break; }
      case "loan-pay": { const x = loansOf().find((v) => v.id === el.dataset.id); if (x) loanPaySheet(x); break; }
      case "ai-ask": askClaude(el.dataset.q); break;
      case "ai-clear": ai.chat = []; render(); break;
    }
  });
  document.addEventListener("submit", (e) => {
    if (e.target.id !== "ai-form") return;
    e.preventDefault();
    const inp = $("#ai-input"), q = inp?.value.trim();
    if (!q) { inp?.focus(); return; }
    if (hostAI()) inp.value = "";
    askClaude(q);
  });
