  /* ================= the money cards: safe to spend, cash flow, bills, budgets, goals, debts and highlights ================= */
  const minus = (n) => (n > 0 ? "−" + W(n) : W(0));
  const capital = (s) => s[0].toUpperCase() + s.slice(1);
  /* 1, 2 or 5 times a power of ten, so sliders move in round amounts. */
  function niceStep(x) { const p = 10 ** Math.floor(Math.log10(Math.max(x, 1))), f = x / p; return (f < 1.5 ? 1 : f < 3.5 ? 2 : f < 7.5 ? 5 : 10) * p; }
  const moHead = (title, href, linkText) => `<header class="mo-h"><h2>${esc(title)}</h2>${href ? `<a class="see-all" href="${href}">${esc(linkText)}${svg("right")}</a>` : ""}</header>`;
  const moBig = (n, text, tone = "") => `<p class="mo-big ${tone}"><b>${esc(n)}</b> <span>${esc(text)}</span></p>`;

  /* ---------- safe to spend ---------- */
  function safeCard(S, open) {
    const t = todayISO(), P = S.P, m = fMonthName(monthOf(t)), bank = S.mode === "bank", none = S.mode === "none", tip = S.safe > 0 ? easyOn() : null;
    const [lead, big] = none ? ["You've spent", W(S.spent)] : S.safe < 0 ? [bank ? "Short by" : "Over budget by", W(-S.safe)] : ["Safe to spend", W(S.safe)];
    const until = none ? `in ${m} so far` : bank && P.due ? `until payday, ${fDate(P.due)}` : `until ${fDate(S.end)}`;
    const say = none ? "" : S.safe > 0 ? `You can spend <b>${esc(money(S.daily))} a day</b>.${tip ? ` Go easy on ${esc(tip.name.toLowerCase())}: ${esc(tip.why)}.` : ""}`
      : S.safe < 0 ? (bank ? `That's how much more has to go out ${P.due ? "before payday" : `by ${esc(fDate(S.end))}`} than you have in the bank.` : `Spending and bills this month come to more than your budget.`)
      : S.kept > 0 ? (S.budgetLeft < 0 ? `You're ${esc(W(-S.budgetLeft))} over ${esc(m)}'s budget, so there's nothing left to spend.` : `The bills still to come take up the rest of ${esc(m)}'s budget.`)
      : bank ? "Everything in the bank is already spoken for." : "This month's budget is all used or spoken for.";
    const note = (text, act, label) => `<p class="safe-note"><span>${text}</span><button type="button" class="btn small" ${act}>${label}</button></p>`;
    const late = bank && P.late, notes = late
      ? note(`${esc(late.r.name)} ${late.st.days === 0 ? "is due today" : `was due ${esc(fDate(late.st.due))}`}. It counts once it's marked as received.`, `data-act="pay" data-id="${esc(late.r.id)}"`, "Mark received")
      : bank ? "" : note(none ? "Add what's in your bank to see what's safe to spend." : "This goes by your budget only. Add what's in your bank to make it exact.", 'data-act="bank-now"', "Add it");

    // The sum behind the number. Tap a line to see what's in it
    const li = (x, verb) => `<li><span class="min0">${esc(x.name)}${x.due || x.note ? `<small>${esc(x.note || capital(shortStatus({ days: daysBetween(t, x.due), overdue: x.due < t, due: x.due })))}</small>` : ""}</span><span>${esc(W(x.amount))}</span>${x.pay ? `<button type="button" class="btn small" data-act="pay" data-id="${esc(x.pay)}" aria-label="${esc(`${verb} ${x.name}`)}">${verb}</button>` : ""}</li>`;
    const line = (k, label, n, inner) => inner ? `<details data-k="${k}"${open.has(k) ? " open" : ""}><summary><span>${label}</span><b>${esc(n)}</b></summary>${inner}</details>` : `<div><span>${label}</span><b>${esc(n)}</b></div>`;
    const part = (k, label, verb) => line(k, label, minus(S.sum[k]), S[k].length ? `<ul>${S[k].map((x) => li(x, verb)).join("")}</ul>` : "");
    const bal = balances(), accts = state.accounts.filter((a) => SPENDABLE.has(a.type) && bal.get(a.id));
    const rows = bank ? [
      line("bank", "Bank", signed(S.bank, { whole: true }), `<ul>${accts.map((a) => `<li><span>${esc(a.name)}</span><span>${esc(signed(bal.get(a.id), { whole: true }))}</span></li>`).join("")}</ul><button type="button" class="linkish" data-act="bank-now">Not right? Update your balances</button>`),
      part("bills", "Bills", "Pay"), part("goals", "Goals", "Move"), part("debts", "Debts"),
      S.kept > 0 ? line("kept", "Kept back by your budget", minus(S.kept), `<p>Your budget for ${esc(m)} allows less than the bank does, so the rest stays where it is. <button type="button" class="linkish" data-act="budgets">Change your budget</button></p>`) : "",
    ] : [line("", `Budget for ${esc(m)}`, W(S.cap)), line("", "Spent so far", minus(Math.round(S.spent))), line("", "Bills to come", minus(S.due))];
    const total = S.safe < 0 ? "−" + W(-S.safe) : W(S.safe);
    return `<section class="safe" aria-label="Safe to spend">
      <div class="safe-main">
        <h1><span>${lead}</span> <b class="safe-n${S.safe < 0 && !none ? " bad" : ""}" style="--len:${Math.max(6, big.length)}">${esc(big)}</b></h1>
        <p class="safe-until">${esc(until)}</p>
        ${none ? "" : `<div class="safe-used"><span class="meter${S.used >= 100 ? " bad" : S.used >= 80 ? " warn" : ""}" aria-hidden="true"><i style="width:${S.used}%"></i></span><span>${S.used}% used${bank ? ` since ${esc(fDate(P.since))}` : ""}</span></div>`}
        ${say ? `<p class="safe-say">${say}</p>` : ""}
        ${notes}
      </div>
      ${none ? "" : `<div class="card safe-sum" role="group" aria-label="How it adds up">${rows.join("")}<div class="total"><span>${S.safe < 0 ? (bank ? "Short" : "Over") : "Safe to spend"}</span><b>${esc(total)}</b></div></div>`}
    </section>`;
  }
  /* What's still missing for these pages to be useful, for someone just starting. */
  function startCard(S) {
    const pay = !S.P.r, bills = !state.recurring.some((r) => r.kind === "expense");
    if (state.settings.noSteps || !(pay || bills)) return "";
    const step = (show, icon, title, text, act, label) => (show ? `<li><span class="ico" style="--c:#0E7490">${svg(icon)}</span><span class="min0"><b>${title}</b><small>${text}</small></span><button type="button" class="btn small" data-act="${act}">${label}</button></li>` : "");
    return `<section class="card mo-wide mo-start"><header class="mo-h"><h2>Make this page yours</h2><button type="button" class="linkish" data-act="hide-steps">Hide this</button></header><ul>
      ${step(pay, "coins", "When you get paid", "Everything here counts down to payday.", "add-pay", "Add your pay")}
      ${step(bills, "repeat", "Your bills", "Rent, phone, subscriptions. Tick each one off when it's paid.", "add-rec", "Add a bill")}
      ${step(!budgetStatus(monthOf(todayISO())).length, "plan", "A budget", "For the whole month, or just for eating out.", "budgets", "Set a budget")}
      ${step(!state.accounts.some((a) => a.type === "goal" && !a.archived), "target", "Something to save for", "See when you'll get there.", "add-goal", "Add a goal")}</ul></section>`;
  }

  /* ---------- cash flow ---------- */
  function cashChart(F) {
    const vals = F.pts.map((p) => p.v), hi = Math.max(0, ...vals), lo = Math.min(0, ...vals), { step } = niceScale(Math.max(hi, -lo)), n = F.pts.length;
    const top = Math.max(step, Math.ceil(hi / step - 1e-9) * step), bot = Math.floor(lo / step + 1e-9) * step;
    const X = (i) => +(((i + 0.5) / n) * 100).toFixed(2), Y = (v) => +(((v - bot) / (top - bot)) * 100).toFixed(2);
    const line = (from, to) => F.pts.slice(from, to + 1).map((p, i) => `${i ? "L" : "M"}${X(from + i)} ${100 - Y(p.v)}`).join("");
    let grid = "";
    for (let v = bot; v <= top + step / 2; v += step) grid += `<div class="gl${Math.abs(v) < step / 2 && bot < 0 ? " zero" : ""}" style="bottom:${Y(v)}%"><span>${esc(v < 0 ? "−" + compact(-v) : compact(v))}</span></div>`;
    const li = F.pts.indexOf(F.low), pay = payday().r?.name, dot = (i, cls, text) => `<span class="cf-dot ${cls}${Y(F.pts[i].v) < 24 ? " up" : ""}" style="left:${X(i)}%;bottom:${Y(F.pts[i].v)}%"><i></i>${text ? `<span>${text}</span>` : ""}</span>`;
    let named = -99; // where "Payday" was last written: again only where there's room, and before the line near the right edge
    const paydays = F.pts.map((p, i) => {
      if (!pay || !p.items.some((x) => x.amount > 0 && x.name === pay)) return "";
      const at = X(i), end = at > 75, room = at - named >= (end ? 50 : 26);
      if (room) named = at;
      return `<span class="cf-pay${end ? " end" : ""}" style="left:${at}%">${room ? "<span>Payday</span>" : ""}</span>`;
    }).join("");
    const tip = (p) => [fDay(p.d), `${W(p.v)}${p.v < 0 ? " short" : " in the bank"}`.replace("-", ""), ...p.items.map((x) => `${x.name} ${x.amount < 0 ? "−" : "+"}${W(Math.abs(x.amount))}`)].join(" · ");
    const marks = F.pts.map((p, i) => i === 0 || i === n - 1 || (i - F.back) % 7 === 0 ? `<span class="${i === F.back ? "on" : ""}" style="left:${X(i)}%">${i === F.back ? "Today" : esc(fDate(p.d))}</span>` : "").join("");
    return `<div class="vchart cf" role="img" aria-label="${esc(`Money in the bank from ${fDate(F.pts[0].d)} to ${fDate(F.pts[n - 1].d)}. Today it's ${W(F.now)}. The lowest day is ${fDay(F.low.d)}, with ${W(F.low.v)}.`)}"><div class="plot">${grid}
        <svg viewBox="0 0 100 100" preserveAspectRatio="none"><path class="cf-area" d="${line(0, n - 1)}L${X(n - 1)} ${100 - Y(0)}L${X(0)} ${100 - Y(0)}Z"/><path class="cf-was" d="${line(0, F.back)}"/><path class="cf-will" d="${line(F.back, n - 1)}"/></svg>
        ${paydays}
        ${li !== F.back ? dot(F.back, "now", "") : ""}${dot(li, F.low.v < 0 ? "low bad" : "low", "Lowest")}
        <div class="cols">${F.pts.map((p) => `<div class="col" data-tip="${esc(tip(p))}"></div>`).join("")}</div></div><div class="cf-x" aria-hidden="true">${marks}</div></div>`;
  }
  function cashCard(open) {
    const F = cashFlow(), coming = F.pts.filter((p) => p.items.length);
    if (!coming.length && !F.daily) return "";
    const same = F.low.d === todayISO(), rows = coming.map((p) => { const n = sum(p.items.map((x) => x.amount)); return `<tr><td>${esc(fDay(p.d))}</td><td>${p.items.map((x) => esc(x.name)).join(", ")}</td><td>${n > 0 ? "+" : "−"}${esc(W(Math.abs(n)))}</td><td>${esc(signed(p.v, { whole: true }))}</td></tr>`; }).join("");
    return `<section class="card mo-wide">${moHead("Cash flow")}
      ${F.below ? moBig(`Short on ${fDay(F.below.d)}`, `by about ${W(-F.below.v)}. Move a bill or add money before then.`, "bad") : same ? moBig(W(F.low.v), "today, your lowest day for the next five weeks") : moBig(W(F.low.v), `on ${fDay(F.low.d)}, your lowest day in the next five weeks`)}
      ${cashChart(F)}
      <p class="hint">Pay, bills, savings and card payments land on their dates${F.daily ? `, and everyday spending is counted at your usual ${esc(W(F.daily))} a day` : ""}. Money people owe you isn't counted.</p>
      ${rows ? `<details class="tbl wide cf-t" data-k="flow"${open.has("flow") ? " open" : ""}><summary>See what's coming up</summary><div class="tbl-scroll" tabindex="0" role="region" aria-label="What's coming up"><table><thead><tr><th>Day</th><th>What</th><th>In or out</th><th>In the bank after</th></tr></thead><tbody>${rows}</tbody></table></div></details>` : ""}</section>`;
  }

  /* ---------- bills: tick it, paid ---------- */
  function billsCard(full = false) {
    const t = todayISO(), L = billList(t), all = [...L.todo, ...L.done].sort((a, b) => a.due.localeCompare(b.due) || a.r.name.localeCompare(b.r.name));
    if (!all.length) return "";
    // On Overview, the one before the next bill to pay and the few after it
    const isDone = (x) => !L.todo.includes(x), next = all.findIndex((x) => !isDone(x)), from = full ? 0 : Math.max(0, Math.min((next < 0 ? all.length : next) - 1, all.length - 5)), show = full ? all : all.slice(from, from + 5);
    const li = (x) => {
      const done = isDone(x), days = daysBetween(t, x.due), late = !done && days < 0;
      return `<li class="${done ? "done" : ""}"><button type="button" class="tick" role="checkbox" aria-checked="${done}" data-act="tick-bill" data-id="${esc(x.r.id)}" data-key="${esc(x.key)}" aria-label="${esc(`${x.r.name}, ${W(x.amount)}, paid`)}">${svg("check")}</button>
        <button type="button" class="tick-what" data-act="edit-rec" data-id="${esc(x.r.id)}" aria-label="${esc(`Edit ${x.r.name}`)}"><b>${esc(x.r.name)}</b><small class="${late ? "bad" : ""}">${esc(done ? (x.skipped ? "Skipped" : `Paid ${relDay(x.on).toLowerCase().replace(/^\d.*/, () => fDate(x.on))}`) : capital(shortStatus({ days, overdue: late, due: x.due })))}</small></button><span class="tick-n">${!done && x.r.variable ? "about " : ""}${esc(W(x.amount))}</span></li>`;
    };
    return `<section class="card">${full ? moHead("This month") : moHead("Bills", "#recurring", "All bills")}
      ${L.todo.length ? moBig(W(L.left), `still to pay. ${L.done.length} of ${all.length} done.`) : moBig("All paid", `${plural(all.length, "bill")} done this month`, "good")}
      <ul class="ticks">${show.map(li).join("")}</ul></section>`;
  }
  /* Tick a bill and it's paid today. Tick it again to take that back. One whose amount changes asks for it first. */
  function tickBill(id, key) {
    const r = state.recurring.find((x) => x.id === id); if (!r) return;
    const was = r.paid[key], due = isMonth(key) ? dayInMonth(key, r.day) : key;
    // One that adds itself would only come straight back, so taking it off skips it this time
    const skip = r.auto && was && was !== "skipped" && due <= todayISO();
    if (was) withUndo(() => { if (skip) r.paid[key] = "skipped"; else delete r.paid[key]; state.entries = state.entries.filter((e) => e.id !== was); }, skip ? `${r.name} skipped this time` : `${r.name} is back on your list`);
    else if (r.variable) { payForm(r, { key, due }); return; }
    else withUndo(() => { const e = uid(); state.entries.push(entryFromRecurring(r, e, todayISO(), r.amount)); r.paid[key] = e; }, `${r.name} paid`);
    $(`.view:not([hidden]) .tick[data-id="${CSS.escape(id)}"][data-key="${CSS.escape(key)}"]`)?.focus({ preventScroll: true });
  }

  /* ---------- budgets, and moving money between them ---------- */
  function budgetsCard(m) {
    const all = budgetStatus(m), tot = all.find((b) => !b.id), cats = all.filter((b) => b.id).sort((a, b) => b.pct - a.pct);
    if (!all.length) return "";
    const left = tot ? tot.total - tot.spent : sum(cats.map((b) => b.total - b.spent));
    return `<section class="card">${moHead("Budgets", "#plan", "All budgets")}
      ${left >= 0 ? moBig(W(left), tot ? `left of ${W(tot.total)}` : "left to spend") : moBig(W(-left), "over budget", "bad")}
      ${cats.length ? `<ul class="mini-b">${cats.slice(0, 4).map((b) => { const n = b.total - b.spent, tone = b.level >= 100 ? "bad" : b.level >= 80 ? "warn" : ""; return `<li><button type="button" data-act="go-cat" data-cat="${esc(b.id)}"><span>${esc(b.name)}</span><span class="${tone}">${n < 0 ? `${esc(W(-n))} over` : `${esc(W(n))} left`}</span><span class="meter ${tone}" aria-hidden="true"><i style="width:${Math.min(100, b.pct)}%"></i></span></button></li>`; }).join("")}</ul>
      <button type="button" class="btn small" data-act="move-budget">${svg("swap")}Move money</button>` : `<button type="button" class="btn small" data-act="budgets">${svg("plus")}Add category budgets</button>`}</section>`;
  }
  function moveSheet(from = "") {
    const m = monthOf(todayISO()), st = new Map(budgetStatus(m).filter((b) => b.id).map((b) => [b.id, b])), left = (id) => { const b = st.get(id); return b ? round2(b.total - b.spent) : 0; };
    const have = [...st.values()].filter((b) => left(b.id) > 0).sort((a, b) => left(b.id) - left(a.id));
    if (!have.length) { budgetSheet(); toast(st.size ? "There's nothing left in your budgets to move" : "Set a budget for a category first"); return; }
    const cats = state.categories.filter((c) => c.kind === "expense"), tight = [...st.values()].sort((a, b) => b.pct - a.pct)[0];
    const first = have.some((b) => b.id === from) ? from : (have.find((b) => b.id !== tight.id) || have[0]).id, second = tight.id !== first ? tight.id : (cats.find((c) => c.id === "gifts" && c.id !== first) || cats.find((c) => c.id !== first)).id;
    const what = (id) => { const n = left(id); return st.has(id) ? (n < 0 ? `${W(-n)} over` : `${W(n)} left`) : "no budget yet"; };
    let always = false;
    const say = () => {
      const a = val("mv-from"), b = val("mv-to"), n = parseAmount(val("mv-n")), out = $("#mv-say");
      const now = (id, d) => { const x = catById(id), was = always ? x.budget || 0 : st.get(id)?.total || 0; return `<b>${esc(x.name)}</b> ${esc(W(was))} → ${esc(W(Math.max(0, was + d)))}`; };
      out.innerHTML = n > 0 && a !== b ? `${now(a, -n)}<br>${now(b, n)}` : "Your total stays the same. Only the split changes.";
    };
    const scope = () => `<div class="seg" role="group" aria-label="How long for">${[["once", `Just ${fMonthName(m)}`], ["always", "From now on"]].map(([k, l]) => `<button type="button" data-act="sheet" data-k="${k}" aria-pressed="${(k === "always") === always}">${esc(l)}</button>`).join("")}</div>`;
    openSheet({
      title: "Move money between budgets",
      body: `<div class="grid2"><label class="field"><span class="lab">From</span>${select("mv-from", have.map((b) => [b.id, `${b.name} · ${what(b.id)}`]), first)}</label>
        <label class="field"><span class="lab">To</span>${select("mv-to", cats.map((c) => [c.id, `${c.name} · ${what(c.id)}`]), second, ' aria-describedby="e-mvto"')}<span class="err" id="e-mvto" hidden></span></label></div>
        <div class="field"><label class="amount-field" for="mv-n"><span class="sym">${esc(curSymbol())}</span><input id="mv-n" inputmode="decimal" autocomplete="off" placeholder="0" aria-label="Amount to move" aria-describedby="e-mvn" autofocus></label><p class="err" id="e-mvn" hidden></p></div>
        <div class="field" id="mv-scope">${scope()}</div><p class="mv-say" id="mv-say" aria-live="polite"></p>`,
      foot: FOOT_ADD("Move it"),
      onMount(card) { card.addEventListener("input", say); card.addEventListener("change", say); say(); },
      onAct(k) { always = k === "always"; $("#mv-scope").innerHTML = scope(); $(`#mv-scope [data-k="${k}"]`).focus(); say(); },
      onSubmit() {
        const a = val("mv-from"), b = val("mv-to"), n = parseAmount(val("mv-n")), A = catById(a), B = catById(b), most = always ? A.budget || 0 : left(a);
        showErr("e-mvto", a === b ? "Choose a different category." : "");
        showErr("e-mvn", !(n > 0) ? "Enter an amount above zero." : n > most ? `${A.name} has ${W(most)} ${always ? "a month" : "left"} to move.` : "");
        if (a === b) return stop("mv-to");
        if (!(n > 0) || n > most) return stop("mv-n");
        withUndo(() => {
          if (always) { A.budget = round2(A.budget - n); B.budget = round2((B.budget || 0) + n); return; }
          const x = (state.settings.moves[m] ||= {});
          for (const [id, d] of [[a, -n], [b, n]]) { x[id] = round2((x[id] || 0) + d); if (!x[id]) delete x[id]; }
        }, `${W(n)} moved from ${A.name} to ${B.name}`);
      },
    });
  }

  /* ---------- spending ---------- */
  function spendCard(m) {
    const list = entriesIn(m), cats = catTotals(list), spent = Math.max(0, totals(list).spent), rest = cats.slice(5);
    if (!cats.length) return "";
    return `<section class="card">${moHead("Spending", "#insights", "Reports")}
      ${moBig(W(spent), `spent in ${fMonthName(m)}`)}
      <div class="mo-bars">${hbarList(cats.slice(0, 5), spent, (x) => catById(x.id).name, (x) => catById(x.id).color, (x) => `data-act="go-cat" data-cat="${esc(x.id)}"`)}</div>
      ${rest.length ? `<p class="hint">And ${esc(W(sum(rest.map((c) => c.total))))} on ${plural(rest.length, "other category", "other categories")}.</p>` : ""}</section>`;
  }

  /* ---------- sliders: a goal sooner, a debt gone sooner ---------- */
  const slideBox = (kind, id, r, s, act = "") => `<div class="slide"><label><span class="slide-l">${esc(s.label)}</span><input type="range" data-slide="${kind}" data-id="${esc(id)}" style="--at:${r.max > r.min ? ((r.value - r.min) / (r.max - r.min)) * 100 : 0}%" min="${r.min}" max="${r.max}" step="${r.step}" value="${r.value}" aria-valuetext="${esc(`${s.label}. ${s.head}`)}"></label><p class="slide-say"><b>${esc(s.head)}</b><span>${esc(s.note)}</span></p>${act}</div>`;
  function goalSay(a, b, extra) {
    const was = goalPace(a, b), g = goalPace(a, b, extra), sooner = was.n && extra ? was.n - g.n : 0, late = g.when && a.deadline ? monthDiff(monthOf(a.deadline), g.when) : 0;
    return {
      label: extra ? `Save ${W(extra)}${was.monthly ? " more" : ""} a month` : "Save a bit more",
      head: g.when ? `${a.name} by ${fMonth(g.when)}` : "When would you get there?",
      note: !g.when ? "Slide to pick an amount a month." : [sooner > 0 ? `${plural(sooner, "month")} sooner` : extra ? "" : `At ${W(was.monthly)} a month`, a.deadline ? (late > 0 ? `${plural(late, "month")} after your date` : "in time for your date") : ""].filter(Boolean).join(", "),
      total: round2(was.monthly + extra), rec: was.rec,
    };
  }
  function goalSlide(a, b) {
    const g = goalPace(a, b); if (!(g.left > 0)) return "";
    const most = Math.max(g.monthly, g.left / 3), step = niceStep(most / 20);
    return slideBox("goal", a.id, { min: 0, max: Math.ceil(most / step) * step, step, value: 0 }, goalSay(a, b, 0), `<button type="button" class="btn small" data-act="goal-more" data-id="${esc(a.id)}" hidden></button>`);
  }
  function goalsCard(goals, bal) {
    if (!goals.length) return "";
    const rows = goals.map((a) => { const b = bal.get(a.id) || 0; return { a, b, pct: a.target > 0 ? Math.max(0, Math.min(100, (b / a.target) * 100)) : 0 }; });
    const open = rows.filter((x) => x.pct < 100).sort((x, y) => (x.a.deadline || "9").localeCompare(y.a.deadline || "9") || y.pct - x.pct)[0];
    return `<section class="card">${moHead("Goals", "#wallet", "All goals")}
      ${moBig(W(sum(rows.map((x) => x.b))), `saved of ${W(sum(rows.map((x) => x.a.target)))}`)}
      <ul class="mini-b">${rows.slice(0, 4).map(({ a, b, pct }) => `<li><button type="button" data-act="fund" data-id="${esc(a.id)}" aria-label="${esc(`${a.name}, ${W(b)} of ${W(a.target)} saved. Add money`)}"><span>${esc(a.name)}</span><span>${Math.round(pct)}%</span><span class="meter good" aria-hidden="true"><i style="width:${pct}%"></i></span></button></li>`).join("")}</ul>
      ${open ? goalSlide(open.a, open.b) : ""}</section>`;
  }
  const debtSay = (list, pay) => {
    const r = payOff(list, pay), rate = list.some((x) => x.apr > 0);
    return { label: `Pay ${W(pay)} a month`, head: r ? `Debt-free by ${fMonth(r.when)}` : "This wouldn't clear it", note: r ? `${plural(r.n, "monthly payment")}${rate ? `, ${W(r.interest)} of it interest` : ""}` : "It's less than the interest. Slide it up until it starts to shrink." };
  };
  function debtsCard(full = false) {
    const list = debtsOf(), owed = sum(list.map((x) => x.owed)), ppl = people().filter((p) => p.balance > 0);
    if (!list.length && (full || !ppl.length)) return full ? "" : `<section class="card">${moHead("Debts", "#wallet", "Wallet")}${moBig("Debt-free", "You don't owe anyone anything.", "good")}</section>`;
    const intr = sum(list.map((x) => (x.owed * x.apr) / 1200)), pay = debtPay(list), max = Math.min(owed + intr, Math.max(pay * 3, owed / 12)), step = niceStep(max / 50), lo = Math.max(step, Math.ceil((intr * 1.05) / step) * step);
    const top = Math.max(lo, Math.ceil(max / step) * step), value = Math.min(top, Math.max(lo, Math.round(pay / step) * step));
    const kind = { card: "Card", loan: "Loan", person: "Borrowed" }, act = (x) => (x.kind === "card" ? `data-act="edit-acct" data-id="${esc(x.id)}"` : x.kind === "loan" ? `data-act="loan-edit" data-id="${esc(x.id)}"` : `data-act="settle" data-k="${esc(x.id)}"`);
    const li = (x) => `<li><button type="button" ${act(x)}><span class="min0">${esc(x.name)}<small>${esc([kind[x.kind], x.apr ? `${x.apr}% a year` : x.kind === "card" && full ? "Tap to add its interest" : "", x.due ? `due ${fDate(x.due)}` : ""].filter(Boolean).join(" · "))}</small></span><span>${esc(W(x.owed))}</span></button></li>`;
    return `<section class="card${full ? " mo-debts" : ""}">${full ? "" : moHead("Debts", "#wallet", "Wallet")}
      ${list.length ? `${moBig(W(owed), "left to pay back")}<ul class="mini-l">${list.slice(0, full ? 99 : 3).map(li).join("")}</ul>${slideBox("debt", "", { min: lo, max: top, step, value }, debtSay(list, Math.max(lo, pay)))}` : moBig("Debt-free", "You don't owe anyone anything.", "good")}
      ${!full && ppl.length ? `<ul class="mini-l in">${ppl.slice(0, 2).map((p) => `<li><button type="button" data-act="settle" data-k="${esc(p.key)}"><span class="min0">${esc(p.name)} owes you${p.due ? `<small>${esc(debtText(debtStatus(p)) || `Due ${fDate(p.due)}`)}</small>` : ""}</span><span>${esc(W(p.balance))}</span></button></li>`).join("")}</ul>` : ""}</section>`;
  }
  document.addEventListener("input", (e) => {
    const s = e.target.dataset?.slide; if (!s) return;
    const n = Number(e.target.value), a = acctById(e.target.dataset.id), x = s === "debt" ? debtSay(debtsOf(), n) : goalSay(a, balances().get(a.id) || 0, n), box = e.target.closest(".slide");
    $(".slide-l", box).textContent = x.label; $(".slide-say b", box).textContent = x.head; $(".slide-say span", box).textContent = x.note;
    e.target.setAttribute("aria-valuetext", `${x.label}. ${x.head}`);
    e.target.style.setProperty("--at", `${((n - e.target.min) / (e.target.max - e.target.min || 1)) * 100}%`);
    const b = $("button", box); if (b) { b.hidden = !n; b.textContent = x.rec ? `Make it ${W(x.total)} a month` : `Start saving ${W(x.total)} a month`; }
  });
  document.addEventListener("change", (e) => { // remembered without redrawing the page under the slider
    if (e.target.dataset?.slide !== "debt") return;
    state.settings.debtPay = Number(e.target.value); unsynced = true; writeLocal(); queueSync();
  });

  /* ---------- highlights and the latest entries ---------- */
  const brightList = (list) => `<ul class="bright">${list.map((x) => `<li><small>${esc(x.label)}</small><b>${esc(x.big)}</b><span>${esc(x.line)}</span></li>`).join("")}</ul>`;
  function brightCard() {
    const list = highlights(), y = reviewYear(), mo = Number(todayISO().slice(5, 7));
    const review = (mo === 12 || mo === 1) && state.entries.filter((e) => e.date.startsWith(String(y))).length >= 10;
    if (!list.length && !review) return "";
    const h = healthScore();
    return `<section class="card">${moHead("Highlights", "#insights", "Reports")}${brightList(list.slice(0, 3))}${h.score === null ? "" : `<button type="button" class="score-row" data-act="go-health">${scoreRing(h.score, 56)}<span class="min0"><b>Money health: ${esc(h.label.toLowerCase())}</b><small>${h.tips[0] ? `${esc(h.tips[0].name)} has the most room to improve` : "See how it's worked out"}</small></span></button>`}${review ? `<button type="button" class="btn small" data-act="year-review" data-k="${y}">${svg("spark")}Your ${y} in review</button>` : ""}</section>`;
  }
  /* On Reports: the highlights in a row, and this period's biggest spends. */
  function highlightsCard() {
    const list = highlights();
    return list.length ? `<section class="card mo-hi" aria-label="Highlights"><div class="card-head"><h2>Highlights</h2></div>${brightList(list)}</section>` : "";
  }
  function biggestCard(list, p) {
    const top = list.filter((e) => e.type === "expense").sort((a, b) => b.amount - a.amount).slice(0, 5);
    return top.length ? `<section class="card"><div class="card-head"><h3>Biggest spends</h3><p>The largest single amounts this ${PERIOD_WORD[p]}.</p></div><div class="mo-items">${top.map((e) => itemRow(e, true)).join("")}</div></section>` : "";
  }
  function recentCard() {
    const list = [...state.entries].filter((e) => e.date <= todayISO()).sort(byNewest).slice(0, 5);
    return list.length ? `<section class="card mo-wide">${moHead("Latest", "#activity", "All activity")}<div class="mo-items">${list.map((e) => itemRow(e, true)).join("")}</div></section>` : "";
  }

  /* ---------- what's in your accounts right now ---------- */
  function balanceSheet() {
    const bal = balances(), list = state.accounts.filter((a) => !a.archived && (SPENDABLE.has(a.type) || a.type === "card"));
    if (!list.length) { accountForm(); return; }
    openSheet({
      title: "What do you have right now?",
      body: `<p class="sheet-intro">Look at your bank app and your wallet, and type what's there today. Leave a box empty to keep it as it is. Kaizen never asks for a bank login.</p>
        <div class="bfields">${list.map((a, i) => { const b = bal.get(a.id) || 0, card = a.type === "card"; return `<label class="bfield"><span class="bname"><span class="ico" style="--c:${acctColor(a)}">${svg(ACCT[a.type].icon)}</span><span class="min0"><b>${esc(a.name)}</b><small>${card ? "What you owe on it" : `Kaizen has ${esc(signed(b))}`}</small></span></span><input class="input" id="bn-${esc(a.id)}" inputmode="decimal" placeholder="${esc(card && b <= 0 ? money(-b) : signed(b))}" autocomplete="off"${i ? "" : " autofocus"}></label>`; }).join("")}</div>`,
      foot: FOOT_ADD("Save"),
      onSubmit() {
        const typed = list.map((a) => [a, val("bn-" + a.id)]).filter(([, v]) => /\d/.test(v));
        if (!typed.length) return stop("bn-" + list[0].id);
        // The starting balance moves by the difference, so every entry stays as it is
        withUndo(() => { for (const [a, v] of typed) a.opening = round2((a.opening || 0) + (a.type === "card" ? -parseAmount(v) : parseSigned(v)) - (bal.get(a.id) || 0)); }, "Balances updated");
      },
    });
  }

  /* ---------- one tap from light to dark, from dark to night, and back to light ---------- */
  const nextMode = () => ({ light: "dark", dark: "night", night: "light" })[effMode()];
  function paintModeBtn() {
    const b = $("#mode-btn"), m = nextMode(), label = `Switch to ${m} mode`;
    b.innerHTML = svg(MODES[m][1]); b.setAttribute("aria-label", label); b.dataset.tip = label;
  }
  try { matchMedia("(prefers-color-scheme: light)").addEventListener("change", paintModeBtn); } catch { /* older browsers: it's right after the next tap */ }

  document.addEventListener("click", (e) => {
    const el = e.target.closest("[data-act]"); if (!el) return;
    switch (el.dataset.act) {
      case "tick-bill": tickBill(el.dataset.id, el.dataset.key); break;
      case "move-budget": moveSheet(el.dataset.cat); break;
      case "bank-now": balanceSheet(); break;
      case "add-pay": recurringForm(null, { kind: "income", name: "Salary", category: "salary" }); break;
      case "hide-steps": state.settings.noSteps = true; commit(); break;
      case "mode-toggle": hideTip(); smooth(() => setLook.mode(nextMode())); break;
      case "goal-more": {
        const a = acctById(el.dataset.id), extra = Number($("input", el.closest(".slide")).value), g = goalPace(a, balances().get(a.id) || 0), r = g.rec;
        if (r) withUndo(() => { r.amount = round2(r.amount + extra / FREQ[r.frequency].perMonth); }, `${r.name} is now ${W(round2(r.amount + extra / FREQ[r.frequency].perMonth))} ${FREQ[r.frequency].label.toLowerCase()}`);
        else recurringForm(null, { kind: "transfer", name: `${a.name} savings`.slice(0, 60), amount: String(round2(g.monthly + extra)), to: a.id, start: payday().due || `${addMonths(monthOf(todayISO()), 1)}-01` });
        break;
      }
      default: break;
    }
  });
