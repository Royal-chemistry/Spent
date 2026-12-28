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
        <section class="card"><div class="card-head"><h2>Why this split</h2><p>${plan.custom ? `The suggested split would be ${esc(sugText)} for needs, wants, saving and investing.` : "How it was worked out."}</p></div>
          <ul class="plan-why">${sug.why.map((w) => `<li>${esc(w)}</li>`).join("")}</ul>
          ${plan.custom ? `<button type="button" class="btn small" data-act="plan-suggested">Use the suggested split</button>` : ""}
          <p class="hint">General guidance worked out from your entries on this device, not financial advice.</p></section>
        <section class="card"><div class="card-head"><h2>Last six months</h2><p>Where each month's income went. The dashed line is your saving and investing target.</p></div>
          <div class="ph" role="img" aria-label="${esc(`Share of income by bucket for the six months to ${fMonth(m)}`)}">${histBars}</div><div class="legend" aria-hidden="true">${PLAN_BUCKETS.map((b) => `<span><i style="background:${b.color}"></i>${esc(b.name)}</span>`).join("")}</div>
          <details class="tbl wide"><summary>Show month by month</summary><div class="tbl-scroll"><table><thead><tr><th>Month</th><th>Came in</th><th>Needs</th><th>Wants</th><th>Saved and invested</th><th></th></tr></thead><tbody>${rows}</tbody></table></div></details></section>
      </div>`;
    }
    paint($("#view-plan"), `<div class="wrap view-body">
      <header class="view-head"><div><p class="eyebrow">Budgets</p><h1 class="large-title">${esc(fMonth(m))}</h1><p class="view-sub">What you've given each kind of spending, and what's left of it.</p></div>
        <div class="head-tools">${periodNav("month")}</div></header>
      <section class="card mo-budgets"><div class="card-head split"><div><h2>Your budgets</h2><p>${isCur ? "Running low somewhere? Move money over from a budget with some to spare." : `How ${esc(fMonthName(m))} compares with the limits you set.`}</p></div><div class="head-tools">${isCur ? `<button type="button" class="btn small primary" data-act="move-budget">${svg("swap")}Move money</button>` : ""}<button type="button" class="btn small" data-act="budgets">Edit budgets</button></div></div>${isCur ? budgetAlerts(m) : ""}${budgetRows(m)}</section>
      <div class="sec-head mo-plan"><div><h2>Your money plan</h2><p>How much of what you earn to spend, save and invest, and how you're keeping to it.</p></div></div>
      <div class="kpis">
        ${kpi("Monthly take-home", inc.amount > 0 ? W(inc.amount) : "Not set", inc.how === "set" ? "Set in your plan" : inc.how === "avg" ? `Average of ${plural(inc.n, "month")}` : inc.how === "month" ? "This month's income" : "Add income or set it in the plan")}
        ${kpi("To spend", W(plan.amounts.need + plan.amounts.want), `${plan.split.need + plan.split.want}% on needs and wants`)}
        ${kpi("Saved and invested", putAway < 0 ? "−" + W(-putAway) : W(putAway), planAway > 0 ? `of ${W(planAway)} planned${rate !== null ? `, ${Math.round(rate * 100)}% of income` : ""}` : "Nothing planned", putAway >= planAway && planAway > 0 ? "good" : putAway < 0 ? "bad" : "")}
        ${kpi("Kept to plan", judged.length ? `${keptN} of ${judged.length}` : "–", judged.length ? `Finished months of the last six` : "Needs a month with income", judged.length && keptN === judged.length ? "good" : "")}
      </div>${body}</div>`);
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
        const split = {};
        for (const b of BUCKET_IDS) {
          const v = Number(val(`pl-${b}`) || 0);
          if (!(v >= 0 && v <= 100) || Math.round(v) !== v) { showErr("e-pl-split", "Use whole percentages from 0 to 100."); return stop(`pl-${b}`); }
          split[b] = v;
        }
        if (BUCKET_IDS.reduce((s, b) => s + split[b], 0) !== 100) { showErr("e-pl-split", "The four parts need to add up to 100%."); return stop("pl-need"); }
        const buckets = {};
        for (const el of $$("#sheet-body [data-cat]")) { const def = NEED_CATS.has(el.dataset.cat) ? "need" : "want"; if (el.value !== def) buckets[el.dataset.cat] = el.value; }
        state.settings.plan = cleanPlan({ income, split: useSuggested ? null : split, buckets });
        commit(); toast("Plan saved");
      },
    });
  }
