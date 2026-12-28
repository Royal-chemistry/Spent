  /* ================= plan: a suggested split of income, and how each month kept to it ================= */
  function planBar(split, label) {
    return `<div class="plan-bar" role="img" aria-label="${esc(label)}">${PLAN_BUCKETS.map((b) => split[b.id] > 0 ? `<i style="--c:${b.color};flex:${split[b.id]}"><span>${split[b.id]}%</span></i>` : "").join("")}</div>
      <div class="legend plan-key" aria-hidden="true">${PLAN_BUCKETS.map((b) => `<span><i style="background:${b.color}"></i>${esc(b.name)} ${split[b.id]}%</span>`).join("")}</div>`;
  }
  function planBucketCard(b, plan, act, isCur) {
    const goal = plan.amounts[b.id], got = act[b.id], spendLike = b.id === "need" || b.id === "want";
    const pct = goal > 0 ? Math.max(0, Math.min(100, (got / goal) * 100)) : got > 0 ? 100 : 0;
    let note, tone = "";
    if (spendLike) {
      if (goal <= 0) note = got > 0 ? `${W(got)} spent with nothing planned` : "Nothing planned";
      else if (got > goal) { note = `Over by ${W(got - goal)}`; tone = "bad"; }
      else { note = `${W(goal - got)} left${isCur ? " this month" : ""}`; if (got / goal >= 0.85) tone = "warn"; }
    } else {
      if (got < 0) { note = `${W(-got)} taken out`; tone = "bad"; }
      else if (goal <= 0) note = got > 0 ? `${W(got)} put in` : "Nothing planned";
      else if (got >= goal) { note = "Target reached"; tone = "good"; }
      else note = isCur ? `${W(goal - got)} still to put in` : `Short by ${W(goal - got)}`;
    }
    return `<div class="plan-card" style="--c:${b.color}">
      <div class="plan-card-top"><span class="ico" style="--c:${b.color}">${svg(b.icon)}</span><span class="min0"><b>${esc(b.name)}</b><small>${esc(b.what)}</small></span><span class="plan-pct">${plan.split[b.id]}%</span></div>
      <div class="plan-amts"><span><small>Planned</small><b>${esc(W(goal))}</b></span><span><small>${spendLike ? "Spent" : "Put in"}</small><b>${esc(got < 0 ? "−" + W(-got) : W(got))}</b></span></div>
      <span class="meter ${tone}" role="img" aria-label="${esc(`${Math.round(pct)}% of the planned ${W(goal)}`)}"><i style="width:${pct}%"></i></span>
      <span class="plan-note ${tone}">${esc(note)}</span></div>`;
  }
  /* A month keeps to the plan when needs and wants stay within their share and savings plus investing reach theirs. */
  function planKept(plan, a) {
    const base = a.income > 0 ? a.income : plan.income.amount;
    if (!(base > 0)) return null;
    const amt = (b) => (base * plan.split[b]) / 100;
    return a.need + a.want <= amt("need") + amt("want") + 0.005 && a.save + a.invest >= amt("save") + amt("invest") - 0.005;
  }
  /* The Invest share of the plan against the SIPs and deposits actually set up in Invest, for the month shown. */
  function sipGapCard(plan, m, isCur) {
    const g = sipGap(m, plan), inv = bucketById("invest");
    const pct = g.target > 0 ? Math.max(0, Math.min(100, (g.setUp / g.target) * 100)) : g.setUp > 0 ? 100 : 0;
    let head, tone = "";
    if (g.target <= 0) head = g.setUp > 0 ? `Your plan puts nothing into investing, and your SIPs take ${W(g.setUp)} a month.` : "Your plan puts nothing into investing this month.";
    else if (!g.rows.length) { head = `Your plan puts ${W(g.target)} a month into investing, and no SIPs or deposits are set up yet.`; tone = "bad"; }
    else if (Math.abs(g.gap) < 1) { head = `Your SIPs and deposits match the ${W(g.target)} your plan puts into investing.`; tone = "good"; }
    else if (g.gap > 0) { head = `Your SIPs and deposits are ${W(g.gap)} a month short of the ${W(g.target)} your plan puts into investing.`; tone = g.setUp / g.target >= 0.85 ? "warn" : "bad"; }
    else { head = `Your SIPs and deposits are ${W(-g.gap)} a month more than the ${W(g.target)} your plan puts into investing.`; tone = "good"; }
    const list = g.rows.length ? `<ul class="inv-up">${g.rows.slice(0, 8).map((h) => `<li><span><b>${esc(h.name)}</b><small>${esc(INV_TYPES[h.type].label)}${h.day ? ` · on the ${esc(ordinal(h.day))}` : ""}</small></span><b>${esc(W(h.monthly))}</b></li>`).join("")}</ul>` : "";
    const logLine = g.setUp > 0 ? `<p class="hint">${isCur ? "So far this month you've" : `In ${esc(fMonthName(m))} you`} logged ${esc(W(g.logged))} of the ${esc(W(g.setUp))} set up.</p>` : "";
    return `<section class="card span2 sip-gap"><div class="card-head split"><div><h2>Plan vs your SIPs</h2><p>The ${plan.split.invest}% Invest share of your plan, against the monthly SIPs and deposits in Invest.</p></div><button type="button" class="btn small" data-act="inv-add">${svg("plus")}Add a SIP</button></div>
      <div class="plan-amts"><span><small>Plan says</small><b>${esc(W(g.target))}</b></span><span class="gap-mid"><small>Your SIPs and deposits</small><b>${esc(W(g.setUp))}</b></span><span><small>${g.gap > 0 ? "Gap" : "Over plan"}</small><b class="${tone === "good" ? "good" : g.gap >= 1 ? "bad" : ""}">${esc(W(Math.abs(g.gap)))}</b></span></div>
      <span class="meter ${tone}" style="--c:${inv.color}" role="img" aria-label="${esc(`${Math.round(pct)}% of the planned ${W(g.target)}`)}"><i style="width:${pct}%"></i></span>
      <p class="plan-note ${tone}">${esc(head)}</p>${list}${logLine}</section>`;
  }
  /* Each savings goal: where what's in it and the SIPs linked to it get it by its date, and what more a month it needs. */
  function goalsCard() {
    const goals = goalAccounts(), bal = balances(), ret = planOf().ret;
    const row = (p) => {
      const a = p.a, by = a.deadline ? fMonth(monthOf(a.deadline)) : "";
      let line, pill, tone = "", fill = p.target > 0 ? (p.now / p.target) * 100 : 0;
      if (p.status === "reached") { line = "Reached. Nicely done."; pill = `<span class="pill ok">Reached</span>`; tone = "good"; }
      else if (p.status === "nodate") { line = `${W(p.target - p.now)} to go. Add a target date to see where you're headed.`; pill = `<span class="pill paused">No date</span>`; }
      else if (p.status === "past" || p.status === "due") { line = `${W(p.target - p.now)} to go, and the date you set ${p.status === "past" ? "has passed" : "is this month"}.`; pill = `<span class="pill overdue">${p.status === "past" ? "Date passed" : "Due now"}</span>`; tone = "bad"; }
      else {
        fill = (p.projected / p.target) * 100;
        const pace = p.monthly > 0 ? `At ${W(p.monthly)} a month you'd have about ${W(p.projected)} by ${by}` : `With nothing going in each month you'd have about ${W(p.projected)} by ${by}`;
        if (p.status === "ok") { line = `${pace}, enough for the ${W(p.target)} target.`; pill = `<span class="pill ok">On track</span>`; tone = "good"; }
        else { line = `${pace}, ${W(p.short)} short. Put in about ${W(p.extra)} more a month to get there.`; pill = `<span class="pill soon">${esc(`${W(p.extra)} a month more`)}</span>`; tone = "warn"; }
      }
      const parts = [];
      if (p.cash > 0) parts.push(`${W(p.cash)} in the goal`);
      for (const s of p.sips) parts.push(`${s.h.name}${s.monthly > 0 ? ` ${W(s.monthly)} a month` : ""}`);
      if (p.transfers > 0) parts.push(`${W(p.transfers)} a month moved in`);
      return `<li class="proj"><button type="button" class="proj-main" data-act="edit-acct" data-id="${esc(a.id)}" aria-label="${esc(`${a.name}: ${line} Edit goal`)}">
        <span class="proj-top"><span class="ico" style="--c:${acctColor(a)}">${svg("target")}</span><span class="min0"><b>${esc(a.name)}</b><small>${esc(`${W(p.now)} of ${W(p.target)}${by ? ` · by ${by}` : ""}`)}</small></span>${pill}</span>
        <span class="meter ${tone}" role="img" aria-label="${esc(`${Math.round(Math.min(100, fill))}% of the target`)}"><i style="width:${Math.max(0, Math.min(100, fill))}%"></i></span>
        <span class="plan-note">${esc(line)}</span>${parts.length ? `<small class="proj-from">${esc(parts.join(" · "))}</small>` : ""}</button></li>`;
    };
    const unlinked = investOf().holdings.some((h) => h.monthly > 0 && !goals.some((a) => a.id === h.goal));
    return `<section class="card span2 goal-proj"><div class="card-head split"><div><h2>Your goals</h2><p>Where what's in each goal and the SIPs linked to it get you by its date, and what more a month it would take.</p></div><button type="button" class="btn small" data-act="add-goal">${svg("plus")}Add goal</button></div>
      ${goals.length ? `<ul class="proj-list">${goals.map((a) => row(goalProjection(a, bal))).join("")}</ul>` : `<p class="hint">Add a savings goal with a target and a date, then link SIPs to it in Invest to see where you're headed.</p>`}
      <p class="hint">Linked SIPs are assumed to grow ${esc(String(ret))}% a year (change it in Edit plan), deposits at their own rate, and money kept in a goal doesn't grow.${goals.length && unlinked ? " Link a SIP to a goal when you edit it in Invest." : ""} Estimates, not financial advice.</p></section>`;
  }
  /* The next 30 days: known bills, EMIs, SIPs and income laid over today's cash, the lowest point, and what's safe to spend. */
  function flowCard() {
    const f = cashFlow(), W0 = 600, H = 90;
    const vals = f.days.map((d) => d.bal), lo = Math.min(0, ...vals), hi = Math.max(...vals, 1);
    const x = (i) => (i / (f.days.length - 1)) * W0, y = (v) => H - 6 - ((v - lo) / (hi - lo || 1)) * (H - 12);
    const pts = f.days.map((d, i) => `${x(i).toFixed(1)},${y(d.bal).toFixed(1)}`).join(" ");
    const li = f.days.findIndex((d) => d.date === f.low.date);
    const zero = lo < 0 ? `<line x1="0" x2="${W0}" y1="${y(0).toFixed(1)}" y2="${y(0).toFixed(1)}" class="flow-zero"/>` : "";
    const chart = `<svg class="flow-chart" viewBox="0 0 ${W0} ${H}" preserveAspectRatio="none" role="img" aria-label="${esc(`Cash over the next ${FLOW_DAYS} days, lowest ${W(f.low.bal)} on ${fDate(f.low.date)}`)}">${zero}<polyline points="${pts}" fill="none" stroke-width="2.5" vector-effect="non-scaling-stroke"/><circle cx="${x(li).toFixed(1)}" cy="${y(f.low.bal).toFixed(1)}" r="4"/></svg>
      <div class="flow-axis" aria-hidden="true"><span>Today</span><span>${esc(fDate(f.to))}</span></div>`;
    const tone = f.low.bal < 0 ? "bad" : f.safe <= 0 ? "warn" : "good";
    const head = f.low.bal < 0
      ? `Your cash runs ${W(-f.low.bal)} short around ${fDate(f.low.date)} if nothing else comes in.`
      : `You can spend about ${W(f.safe)} over the next 30 days, roughly ${W(f.perDay)} a day, and still cover what's coming up.${f.nextIncome ? ` Your next income is due ${fDate(f.nextIncome)}.` : ""}`;
    const sign = (a) => (a > 0 ? "+" : "−") + W(Math.abs(a));
    const shown = f.items.slice(0, 12);
    const list = f.items.length ? `<ul class="inv-up flow-list">${shown.map((it) => `<li><span><b>${esc(it.name)}</b><small>${esc(fDate(it.date))}${it.late ? " · late" : ""}${it.kind === "sip" ? " · SIP" : it.kind === "emi" ? " · loan payment" : ""}</small></span><b class="${it.amount > 0 ? "good" : ""}">${esc(sign(it.amount))}</b></li>`).join("")}</ul>${f.items.length > shown.length ? `<p class="hint">And ${esc(plural(f.items.length - shown.length, "more item"))}.</p>` : ""}` : `<p class="hint">Nothing set up for the next 30 days. Add bills and income in Recurring, and SIPs and loans in Invest.</p>`;
    return `<section class="card span2 flow"><div class="card-head"><h2>Next 30 days</h2><p>Your cash, bank and wallet balance with the bills, EMIs, SIPs and income that are set up, to ${esc(fDate(f.to))}.</p></div>
      <div class="plan-amts"><span><small>Now</small><b>${esc(W(f.start))}</b></span><span class="gap-mid"><small>Lowest point</small><b class="${f.low.bal < 0 ? "bad" : ""}">${esc(f.low.bal < 0 ? "−" + W(-f.low.bal) : W(f.low.bal))}</b><small>${esc(fDate(f.low.date))}</small></span><span><small>Safe to spend</small><b class="${tone === "good" ? "good" : ""}">${esc(W(f.safe))}</b><small>${esc(`${W(f.perDay)} a day`)}</small></span></div>
      ${chart}<p class="plan-note ${tone}">${esc(head)}</p>${list}
      <p class="hint">${esc(`${W(f.out)} going out and ${W(f.in)} coming in.`)}${f.owedCards > 0 ? ` ${esc(W(f.owedCards))} owed on cards is kept aside.` : ""} Day-to-day spending isn't included, so the safe amount is what's left for it.</p></section>`;
  }
  function renderPlan() {
    const t = todayISO(), m = monthOf(ui.anchor), isCur = m === monthOf(t);
    const plan = planFor(m), act = planActuals(m), inc = plan.income;
    const months = Array.from({ length: 6 }, (_, i) => addMonths(m, i - 5));
    const hist = months.map((mm) => ({ m: mm, a: planActuals(mm) })).map((x) => ({ ...x, kept: planKept(plan, x.a) }));
    const judged = hist.filter((x) => x.kept !== null && x.m < monthOf(t));
    const keptN = judged.filter((x) => x.kept).length;
    const putAway = round2(act.save + act.invest), planAway = round2(plan.amounts.save + plan.amounts.invest);
    const rate = act.income > 0 ? putAway / act.income : null;
    const howIncome = inc.how === "set" ? "the take-home you set" : inc.how === "avg" ? `your average income over the last ${plural(inc.n, "month")}` : inc.how === "month" ? `what came in this month` : "";

    let body;
    if (inc.how === "none") {
      body = `<div class="empty"><h3>What's your monthly take-home?</h3><p>Enter what you earn after tax, or log your salary as income, and Kaizen suggests how much to spend on needs and wants and how much to save and invest. Then it tracks every month against that plan.</p><button type="button" class="btn primary" data-act="edit-plan">${svg("plan")}Set up your plan</button></div>`;
    } else {
      const sug = plan.suggested;
      const sugText = BUCKET_IDS.map((b) => sug.split[b]).join(" / ");
      const budgetNow = state.settings.budget || 0, spendPlan = Math.round(plan.amounts.need + plan.amounts.want);
      const budgetLine = Math.abs(budgetNow - spendPlan) >= 1 ? `<div class="plan-tip"><p>${budgetNow ? `Your monthly budget is ${esc(W(budgetNow))}. The plan allows ${esc(W(spendPlan))} for needs and wants.` : `You haven't set a monthly budget. The plan allows ${esc(W(spendPlan))} for needs and wants.`}</p><button type="button" class="btn small" data-act="plan-budget">Make ${esc(W(spendPlan))} my budget</button></div>` : "";
      const rows = hist.map(({ m: mm, a, kept }) => {
        const share = (v) => (a.income > 0 ? `${Math.round((v / a.income) * 100)}%` : "–");
        const state_ = kept === null ? `<span class="pill paused">No income</span>` : mm === monthOf(t) ? `<span class="pill ${kept ? "ok" : "soon"}">${kept ? "On track" : "So far off"}</span>` : `<span class="pill ${kept ? "ok" : "overdue"}">${kept ? "Kept to plan" : "Off plan"}</span>`;
        return `<tr><td>${esc(fMonth(mm))}</td><td>${esc(W(a.income))}</td><td>${share(a.need)}</td><td>${share(a.want)}</td><td>${share(a.save + a.invest)}</td><td>${state_}</td></tr>`;
      }).join("");
      const histBars = hist.map(({ m: mm, a }) => {
        const tot = a.income > 0 ? a.income : 0;
        const seg = (b) => { const v = Math.max(0, a[b]); return tot > 0 && v > 0 ? `<i style="--c:${bucketById(b).color};height:${Math.min(100, (v / tot) * 100)}%"></i>` : ""; };
        return `<div class="ph-col" data-tip="${esc(`${fMonth(mm)} · ${PLAN_BUCKETS.map((b) => `${b.name} ${tot > 0 ? Math.round((a[b.id] / tot) * 100) : 0}%`).join(" · ")}`)}"><div class="ph-stack"><b class="ph-t" style="bottom:${plan.split.save + plan.split.invest}%"></b>${seg("invest")}${seg("save")}${seg("want")}${seg("need")}</div><span>${esc(fMon(mm))}</span></div>`;
      }).join("");
      body = `<div class="insights plan">
        <section class="card span2"><div class="card-head split"><div><h2>Your split</h2><p>${plan.custom ? "The split you chose." : "Suggested from your own numbers. Change it any time."} Based on ${esc(W(inc.amount))} a month, ${esc(howIncome)}.</p></div><button type="button" class="btn small" data-act="edit-plan">${svg("edit")}Edit plan</button></div>
          ${planBar(plan.split, `Plan: ${PLAN_BUCKETS.map((b) => `${b.name} ${plan.split[b.id]}%`).join(", ")}`)}
          <div class="plan-grid">${PLAN_BUCKETS.map((b) => planBucketCard(b, plan, act, isCur)).join("")}</div>
          ${act.income > 0 && Math.abs(act.income - inc.amount) >= 1 && inc.how !== "month" ? `<p class="hint">${esc(W(act.income))} came in ${isCur ? "so far this month" : `in ${fMonthName(m)}`}. Planned amounts use ${esc(W(inc.amount))}.</p>` : ""}
          ${budgetLine}</section>
        ${sipGapCard(plan, m, isCur)}
        ${goalsCard()}
        <section class="card"><div class="card-head"><h2>Why this split</h2><p>${plan.custom ? `The suggested split would be ${esc(sugText)} for needs, wants, saving and investing.` : "How it was worked out."}</p></div>
          <ul class="plan-why">${sug.why.map((w) => `<li>${esc(w)}</li>`).join("")}</ul>
          ${plan.custom ? `<button type="button" class="btn small" data-act="plan-suggested">Use the suggested split</button>` : ""}
          <p class="hint">General guidance worked out from your entries on this device, not financial advice.</p></section>
        <section class="card"><div class="card-head"><h2>Last six months</h2><p>Where each month's income went. The dashed line is your saving and investing target.</p></div>
          <div class="ph" role="img" aria-label="${esc(`Share of income by bucket for the six months to ${fMonth(m)}`)}">${histBars}</div><div class="legend" aria-hidden="true">${PLAN_BUCKETS.map((b) => `<span><i style="background:${b.color}"></i>${esc(b.name)}</span>`).join("")}</div>
          <details class="tbl wide"><summary>Show month by month</summary><div class="tbl-scroll"><table><thead><tr><th>Month</th><th>Came in</th><th>Needs</th><th>Wants</th><th>Saved and invested</th><th></th></tr></thead><tbody>${rows}</tbody></table></div></details></section>
      </div>`;
    }
    $("#view-plan").innerHTML = `<div class="wrap view-body">
      <header class="view-head"><div><p class="eyebrow">Plan · ${esc(fMonth(m))}</p><h1 class="large-title">Your money plan</h1><p class="view-sub">How much of what you earn to spend, save and invest, and how you're keeping to it.</p></div>
        <div class="head-tools">${periodNav("month")}</div></header>
      <div class="kpis">
        ${kpi("Monthly take-home", inc.amount > 0 ? W(inc.amount) : "Not set", inc.how === "set" ? "Set in your plan" : inc.how === "avg" ? `Average of ${plural(inc.n, "month")}` : inc.how === "month" ? "This month's income" : "Add income or set it in the plan")}
        ${kpi("To spend", W(plan.amounts.need + plan.amounts.want), `${plan.split.need + plan.split.want}% on needs and wants`)}
        ${kpi("Saved and invested", putAway < 0 ? "−" + W(-putAway) : W(putAway), planAway > 0 ? `of ${W(planAway)} planned${rate !== null ? `, ${Math.round(rate * 100)}% of income` : ""}` : "Nothing planned", putAway >= planAway && planAway > 0 ? "good" : putAway < 0 ? "bad" : "")}
        ${kpi("Kept to plan", judged.length ? `${keptN} of ${judged.length}` : "–", judged.length ? `Finished months of the last six` : "Needs a month with income", judged.length && keptN === judged.length ? "good" : "")}
      </div>${body}<div class="insights plan flow-wrap">${flowCard()}</div></div>`;
  }

  /* ---------- editing the plan ---------- */
  function planSheet() {
    const p = planOf(), m = monthOf(todayISO());
    const auto = (() => { const saved = p.income; p.income = 0; const r = planIncome(m); p.income = saved; return r; })();
    const sug = suggestSplit(p.income || auto.amount).split;
    let useSuggested = !p.split;
    const start = p.split || sug;
    const cats = state.categories.filter((c) => c.kind === "expense");
    const presetBtn = (k, name, split) => `<button type="button" class="chip" data-act="sheet" data-k="preset:${k}" aria-pressed="false">${esc(name)}<small>${BUCKET_IDS.map((b) => split[b]).join("/")}</small></button>`;
    openSheet({
      title: "Your money plan",
      body: `<p class="sheet-intro">Set your monthly take-home and how to split it. Spending counts towards needs or wants by category; money moved into savings, goals and investment accounts counts as saved or invested.</p>
        <label class="field"><span class="lab">Monthly take-home <span class="opt-lab">(after tax)</span></span><input class="input" id="pl-income" inputmode="decimal" autocomplete="off" value="${p.income ? esc(String(p.income)) : ""}" placeholder="${auto.amount > 0 ? esc(`Leave empty to use ${W(auto.amount)}`) : "e.g. 50000"}" aria-describedby="pl-income-hint e-pl-income"><span class="hint" id="pl-income-hint">${auto.amount > 0 ? esc(`Empty uses ${auto.how === "avg" ? `your average income over the last ${plural(auto.n, "month")}` : "this month's income"}.`) : "Or leave it empty and log your salary as income."}</span><span class="err" id="e-pl-income" hidden></span></label>
        <label class="field"><span class="lab">Assumed yearly return on SIPs <span class="opt-lab">(for goal projections)</span></span><span class="pct-in"><input class="input" id="pl-ret" inputmode="decimal" autocomplete="off" value="${esc(String(p.ret ?? DEFAULT_RET))}" aria-describedby="e-pl-ret"><span>%</span></span><span class="err" id="e-pl-ret" hidden></span></label>
        <div class="field"><span class="lab">Start from</span><div class="typepick plan-presets" role="group" aria-label="Start from">${presetBtn("suggested", "Suggested", sug)}${Object.entries(PLAN_PRESETS).map(([k, x]) => presetBtn(k, x.name, x.split)).join("")}</div></div>
        <div class="plan-inputs">${PLAN_BUCKETS.map((b) => `<label class="field"><span class="lab"><i class="dot" style="background:${b.color}"></i>${esc(b.name)}</span><span class="pct-in"><input class="input" id="pl-${b.id}" data-split="${b.id}" inputmode="numeric" autocomplete="off" value="${start[b.id]}" aria-label="${esc(b.name)} percent"><span>%</span></span></label>`).join("")}</div>
        <p class="hint" id="pl-total" aria-live="polite"></p><span class="err" id="e-pl-split" hidden></span>
        <fieldset class="field"><legend class="lab">Which spending is a need?</legend><p class="hint">Choose where each category counts. Pick Save or Invest for a category you use for SIPs, deposits or similar.</p>
          <div class="bfields">${cats.map((c) => `<label class="bfield"><span class="bname"><span class="ico" style="--c:${c.color}">${svg(c.icon)}</span><span class="min0"><b>${esc(c.name)}</b></span></span>${select(`pl-cat-${c.id}`, PLAN_BUCKETS.map((b) => [b.id, b.name]), bucketOf(c.id), ` data-cat="${esc(c.id)}" aria-label="${esc(c.name)} counts as"`)}</label>`).join("")}</div></fieldset>`,
      foot: FOOT_ADD("Save plan"),
      onMount(card) {
        const total = () => {
          const n = BUCKET_IDS.reduce((s, b) => s + (Math.round(Number(val(`pl-${b}`))) || 0), 0);
          const el = $("#pl-total"); if (el) { el.textContent = n === 100 ? "Adds up to 100%." : `Adds up to ${n}%. Make it 100%.`; el.classList.toggle("bad", n !== 100); }
          $$("#sheet-body .plan-presets .chip").forEach((c) => c.setAttribute("aria-pressed", String(c.dataset.k === "preset:suggested" ? useSuggested : !useSuggested && BUCKET_IDS.every((b) => PLAN_PRESETS[c.dataset.k.slice(7)]?.split[b] === (Math.round(Number(val(`pl-${b}`))) || 0)))));
          return n;
        };
        card.addEventListener("input", (e) => { if (e.target.dataset?.split) { useSuggested = false; showErr("e-pl-split", ""); total(); } });
        total();
      },
      onAct(k) {
        if (!k.startsWith("preset:")) return;
        const id = k.slice(7), split = id === "suggested" ? sug : PLAN_PRESETS[id]?.split;
        if (!split) return;
        useSuggested = id === "suggested";
        for (const b of BUCKET_IDS) { const el = document.getElementById(`pl-${b}`); if (el) el.value = split[b]; }
        showErr("e-pl-split", "");
        const n = BUCKET_IDS.reduce((s, b) => s + split[b], 0);
        $("#pl-total").textContent = n === 100 ? "Adds up to 100%." : "";
        $$("#sheet-body .plan-presets .chip").forEach((c) => c.setAttribute("aria-pressed", String(c.dataset.k === k)));
      },
      onSubmit() {
        const raw = val("pl-income");
        const income = raw ? parseAmount(raw) : 0;
        if (raw && !(income > 0)) { showErr("e-pl-income", "Enter an amount, or leave it empty."); return stop("pl-income"); }
        const retRaw = val("pl-ret").replace(",", "."), ret = retRaw === "" ? DEFAULT_RET : Number(retRaw);
        if (!(ret >= 0 && ret <= 30)) { showErr("e-pl-ret", "Use a yearly return from 0 to 30%."); return stop("pl-ret"); }
        const split = {};
        for (const b of BUCKET_IDS) {
          const v = Number(val(`pl-${b}`) || 0);
          if (!(v >= 0 && v <= 100) || Math.round(v) !== v) { showErr("e-pl-split", "Use whole percentages from 0 to 100."); return stop(`pl-${b}`); }
          split[b] = v;
        }
        if (BUCKET_IDS.reduce((s, b) => s + split[b], 0) !== 100) { showErr("e-pl-split", "The four parts need to add up to 100%."); return stop("pl-need"); }
        const buckets = {};
        for (const el of $$("#sheet-body [data-cat]")) { const def = NEED_CATS.has(el.dataset.cat) ? "need" : "want"; if (el.value !== def) buckets[el.dataset.cat] = el.value; }
        state.settings.plan = cleanPlan({ income, split: useSuggested ? null : split, buckets, ret });
        commit(); toast("Plan saved");
      },
    });
  }
