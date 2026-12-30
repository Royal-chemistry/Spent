  /* ================= rendering ================= */
  const VIEWS = ["home", "activity", "recurring", "wallet", "plan", "invest", "insights", "life"];
  /* Puts a page on the screen. Whatever is there already and stays the same isn't touched, so only the changes are laid out
     and drawn again, and a bar moves on from where it was. Boxes marked data-own are filled by their own function. */
  function paint(el, html) {
    const box = document.createElement("template"), kinds = "input, select, textarea";
    box.innerHTML = html;
    const now = $$(kinds, box.content).map((x) => [x.value, x.checked]);
    match(el, box.content);
    const mine = (x) => { const o = x.closest("[data-own]"); return !o || o.contains(el); };
    $$(kinds, el).filter(mine).forEach((x, i) => { const [v, on] = now[i]; if (x.type !== "file" && x.value !== v) x.value = v; if (x.checked !== on) x.checked = on; });
  }
  const sameThing = (a, b) => a.nodeName === b.nodeName && a.id === b.id && ["id", "act", "tab"].every((k) => a.dataset?.[k] === b.dataset?.[k]);
  function match(a, b) {
    const A = [...a.childNodes], B = [...b.childNodes]; let i = 0, j = 0;
    while (i < A.length && i < B.length && A[i].isEqualNode(B[i])) i++;
    while (j < A.length - i && j < B.length - i && A[A.length - 1 - j].isEqualNode(B[B.length - 1 - j])) j++;
    const olds = A.slice(i, A.length - j), news = B.slice(i, B.length - j), next = A[A.length - j] || null;
    news.forEach((n, k) => {
      const o = olds[k];
      if (!o) { a.insertBefore(n, next); return; }
      if (!sameThing(o, n)) { o.replaceWith(n); return; }
      if (n.nodeType !== 1) { o.data = n.data; return; }
      for (const { name, value } of [...n.attributes]) if (o.getAttribute(name) !== value && name !== "open") o.setAttribute(name, value); // what someone folded out or in stays that way
      for (const { name } of [...o.attributes]) if (!n.hasAttribute(name) && name !== "open") o.removeAttribute(name);
      if (!("own" in n.dataset)) match(o, n);
    });
    olds.slice(news.length).forEach((o) => o.remove());
  }
  function render() {
    renderBanner();
    paintMenu();
    if (ui.view === "home") renderHome();
    else if (ui.view === "activity") renderActivity();
    else if (ui.view === "recurring") renderRecurring();
    else if (ui.view === "wallet") renderWallet();
    else if (ui.view === "plan") renderPlan();
    else if (ui.view === "invest") renderInvest();
    else if (ui.view === "life") renderLife();
    else renderInsights();
    renderSelBar();
    paintPlanner(); paintBand(); checkSong();
  }
  function renderBanner() {
    const el = $("#banner");
    if (!state.sample || ui.bannerHidden) { el.textContent = ""; return; }
    paint(el, `<div class="banner"><div class="wrap banner-in"><p><strong>You're looking at sample data.</strong> Explore as much as you like, then start fresh to ${ui.view === "life" ? "plan your own days" : "track your own money"}.</p><div class="banner-btns"><button type="button" class="btn small primary" data-act="start-fresh">Start fresh</button><button type="button" class="btn small" data-act="hide-banner">Keep exploring</button>${canSignIn() && !acct.me ? `<button type="button" class="btn small" data-act="account" data-k="in">Sign in</button>` : ""}</div></div></div>`);
  }
  const opts = (list, sel) => list.map(([v, l]) => `<option value="${esc(v)}"${v === sel ? " selected" : ""}>${esc(l)}</option>`).join("");
  const art = (c) => `<span class="art" aria-hidden="true">${svg(c.icon)}</span>`;
  const W = (n) => money(n, { whole: true });
  const signed = (n, o) => (n < 0 ? "−" + money(-n, o) : money(n, o));
  const kpi = (label, value, subText, tone = "") => `<div class="kpi ${tone}"><span class="kpi-label">${esc(label)}</span><span class="kpi-value">${esc(value)}</span><span class="kpi-sub">${esc(subText)}</span></div>`;
  function balText(a, b, o) {
    if (a.type === "card") return b < 0 ? `${money(-b, o)} owed` : b > 0 ? `${money(b, o)} in credit` : money(0);
    return signed(b, o);
  }

  function acctCard(a, b) {
    const T = ACCT[a.type] || ACCT.bank;
    return `<button type="button" class="poster acct lift" style="--c:${acctColor(a)}" data-act="edit-acct" data-id="${esc(a.id)}" aria-label="${esc(`${a.name}, ${T.label}, ${balText(a, b)}. Edit`)}">${art(T)}
      <span class="acct-top"><span class="mono">${esc(T.label)}</span>${svg(T.icon)}</span>
      <span class="acct-name">${esc(a.name)}</span><span class="acct-bal">${esc(balText(a, b))}</span></button>`;
  }
  function goalCard(a, b) {
    const pct = a.target > 0 ? Math.max(0, Math.min(100, (b / a.target) * 100)) : 0;
    const left = round2(a.target - b), t = todayISO();
    let note;
    if (left <= 0) note = "Reached. Nicely done.";
    else if (a.deadline && a.deadline < t) note = `${W(left)} to go. The date you set has passed.`;
    else if (a.deadline) {
      const perDay = left / Math.max(1, daysBetween(t, a.deadline));
      note = `${W(left / Math.max(1, monthDiff(monthOf(t), monthOf(a.deadline))))} a month, or ${money(perDay, { whole: perDay >= 10 })} a day, gets you there by ${fMonth(monthOf(a.deadline))}`;
    }
    else note = `${W(left)} to go. Add a target date to see what to put aside each month.`;
    return `<div class="goal"><button type="button" class="goal-main" data-act="edit-acct" data-id="${esc(a.id)}" aria-label="${esc(`${a.name}: ${W(b)} of ${W(a.target)} saved. Edit`)}">
      <span class="goal-head"><span class="ico" style="--c:${acctColor(a)}">${svg("target")}</span><span class="goal-name">${esc(a.name)}</span><span class="mono">${Math.round(pct)}%</span></span>
      <span class="goal-amt">${esc(W(b))} <small>of ${esc(W(a.target))}</small></span>
      <span class="meter${left <= 0 ? " good" : ""}"><i style="width:${pct}%"></i></span>
      <span class="goal-note">${esc(note)}</span></button>
      ${goalSlide(a, b)}
      <button type="button" class="btn small" data-act="fund" data-id="${esc(a.id)}">${svg("plus")}Add money</button></div>`;
  }

  function budgetAlerts(m) {
    if (!state.settings.alerts) return "";
    const fc = paceForecast(m);
    const list = budgetStatus(m).filter((b) => b.level >= 50 || fc.has(b.id)).sort((a, b) => b.pct - a.pct);
    if (!list.length) return "";
    const say = (b) => b.level >= 100 ? `over by ${W(b.spent - b.total)}` : fc.has(b.id) ? `on pace to go over by about ${W(fc.get(b.id) - b.total)}` : `${Math.floor(b.pct)}% used, ${W(b.total - b.spent)} left`;
    return `<div class="alerts" role="group" aria-label="Budget alerts">${list.map((b) => `<button type="button" class="alert-chip lvl-${fc.has(b.id) && b.level < 80 ? 80 : b.level}" data-act="${b.id ? "go-cat" : "budgets"}"${b.id ? ` data-cat="${esc(b.id)}"` : ""}>${svg(b.level >= 100 ? "alert" : "bell")}<span><b>${esc(b.name)}</b> ${esc(say(b))}</span></button>`).join("")}</div>`;
  }
  /* Category budgets still under their limit that would end the month over it at the pace so far.
     Plain arithmetic on this month's entries: recurring bills once, plus day-to-day spending so far ÷ days gone × days in the month. */
  function paceForecast(m) {
    const out = new Map(), t = todayISO();
    if (m !== monthOf(t)) return out;
    const day = Number(t.slice(8)), days = daysInMonth(m);
    if (day < 5 || day >= days) return out; // too early to tell, or the month is done
    const fixed = new Map(); // recurring bills land once a month, so they aren't projected forward
    for (const e of entriesIn(m)) if (e.type === "expense" && e.recurringId && e.category) fixed.set(e.category, (fixed.get(e.category) || 0) + e.amount);
    for (const b of budgetStatus(m)) {
      if (!b.id || b.level >= 100 || !(b.spent > 0)) continue;
      const f = Math.min(b.spent, fixed.get(b.id) || 0), end = f + ((b.spent - f) / day) * days;
      if (end > b.total * 1.05) out.set(b.id, end);
    }
    return out;
  }

  /* ---------- overview: what's safe to spend, then one calm card for everything else ---------- */
  function renderHome() {
    const el = $("#view-home"), open = new Set($$("details[open][data-k]", el).map((d) => d.dataset.k)), m = monthOf(todayISO()), S = safeToSpend();
    const cards = [billsCard(), budgetsCard(m), spendCard(m), goalsCard(state.accounts.filter((a) => a.type === "goal" && !a.archived), balances()), state.entries.length ? debtsCard() : "", brightCard()].filter(Boolean);
    if (cards.length % 2) cards.push(cards.pop().replace('class="card"', 'class="card mo-wide"')); // an odd one out takes the whole row
    paint(el, `<div class="wrap view-body mo">
      ${safeCard(S, open)}
      ${quickForm()}
      <div class="mo-grid">${startCard(S)}${S.mode === "bank" ? cashCard(open) : ""}${cards.join("")}${recentCard()}</div></div>`);
  }

  /* Previous, next and back-to-now for whichever period a view shows. */
  function periodNav(period) {
    const t = todayISO();
    const nextFrom = periodRange(period, stepAnchor(period, ui.anchor, 1)).from;
    const canNext = nextFrom <= `${addMonths(monthOf(t), 12)}-01`;
    const now = { day: "Today", week: "This week", month: "This month", year: "This year" }[period];
    const word = PERIOD_WORD[period];
    return `<div class="month-nav"><button type="button" class="icon-btn" data-act="period-prev" data-p="${period}" aria-label="Previous ${word}">${svg("left")}</button>${inPeriod(period, ui.anchor) ? "" : `<button type="button" class="btn small" data-act="period-now">${now}</button>`}<button type="button" class="icon-btn" data-act="period-next" data-p="${period}" aria-label="Next ${word}"${canNext ? "" : " disabled"}>${svg("right")}</button></div>`;
  }
  const methodChoices = () => Object.entries(METHODS).filter(([k]) => k !== "upi" || state.settings.currency === "INR" || state.entries.some((e) => e.method === "upi"));

  /* ---------- activity ---------- */
  function periodEntries(period) {
    if (period === "all") return state.entries;
    const r = periodRange(period, ui.anchor);
    return entriesBetween(r.from, r.to);
  }
  function activityList() {
    let list = periodEntries(ui.actPeriod);
    if (ui.actAccount) list = list.filter((e) => e.account === ui.actAccount || e.to === ui.actAccount);
    if (ui.actPerson) list = list.filter((e) => personKey(e.person) === ui.actPerson);
    if (ui.actMethod) list = list.filter((e) => e.method === ui.actMethod);
    const ty = ui.actType;
    if (ty === "expense") list = list.filter((e) => e.type === "expense" || e.type === "refund");
    else if (ty === "people") list = list.filter((e) => TYPES[e.type].person);
    else if (ty !== "all") list = list.filter((e) => e.type === ty);
    if (ui.actCat !== "all") list = list.filter((e) => e.category === ui.actCat);
    if (ui.actTag) list = list.filter((e) => e.tags?.includes(ui.actTag));
    const q = ui.actQuery.trim().toLowerCase();
    if (q) list = list.filter((e) => searchText(e).includes(q));
    return list;
  }
  function renderActivity() {
    const p = ui.actPeriod, all = p === "all", cal = ui.actView === "calendar" && p === "month";
    const cats = catTotals(periodEntries(p)).slice(0, 8).map((c) => c.id);
    if (ui.actCat !== "all" && !cats.includes(ui.actCat)) cats.unshift(ui.actCat);
    const tchip = (k, label) => `<button type="button" class="chip" data-act="act-type" data-k="${k}" aria-pressed="${ui.actType === k}">${label}</button>`;
    const cchip = (id) => { const c = catById(id); return `<button type="button" class="chip" data-act="act-cat" data-cat="${esc(id)}" aria-pressed="${ui.actCat === id}"><i style="background:${c.color}"></i>${esc(c.name)}</button>`; };
    const pinned = [];
    if (ui.actAccount) pinned.push(`<button type="button" class="chip" data-act="act-clear-acct" aria-pressed="true" aria-label="${esc(`Showing ${acctName(ui.actAccount)} only. Show every account`)}">${esc(acctName(ui.actAccount))}${svg("x")}</button>`);
    if (ui.actPerson) { const name = people().find((x) => x.key === ui.actPerson)?.name || ui.actPerson; pinned.push(`<button type="button" class="chip" data-act="act-clear-person" aria-pressed="true" aria-label="${esc(`Showing ${name} only. Show everyone`)}">${esc(name)}${svg("x")}</button>`); }
    if (ui.actTag) pinned.push(`<button type="button" class="chip" data-act="act-tag" data-k="${esc(ui.actTag)}" aria-pressed="true" aria-label="${esc(`Showing #${ui.actTag} only. Show every tag`)}">#${esc(ui.actTag)}${svg("x")}</button>`);
    const seg = (k, label, cur, act) => `<button type="button" data-act="${act}" data-k="${k}" aria-pressed="${cur === k}">${label}</button>`;
    const searchWhat = all ? "everything" : p === "month" ? fMonthName(monthOf(ui.anchor)) : `this ${PERIOD_WORD[p]}`;
    paint($("#view-activity"), `<div class="wrap view-body">
      <header class="view-head"><div><p class="eyebrow">Activity</p><h1 class="large-title">${esc(periodLabel(p, ui.anchor))}</h1><p class="view-sub" id="act-summary" data-own></p></div>${all ? "" : periodNav(p)}</header>
      <div class="toolbar">
        <label class="search"><span class="sr">Search entries</span>${svg("search")}<input id="act-search" type="search" placeholder="Search ${esc(searchWhat)}" value="${esc(ui.actQuery)}" autocomplete="off"></label>
        <button type="button" class="btn primary" data-act="add-entry">${svg("plus")}Add entry</button>
      </div>
      <div class="toolbar">
        <div class="seg" role="group" aria-label="Period">${Object.entries(PERIODS).map(([k, l]) => seg(k, l, p, "act-period")).join("")}</div>
        <div class="seg" role="group" aria-label="Show as">${seg("list", "List", cal ? "calendar" : "list", "act-view")}${seg("calendar", `${svg("calendar")}Calendar`, cal ? "calendar" : "list", "act-view")}</div>
        <label class="select-wrap"><span class="sr">Payment method</span><select id="act-method" class="select">${opts([["", "Every method"], ...methodChoices()], ui.actMethod)}</select>${svg("down")}</label>
        ${cal ? "" : `<button type="button" class="btn sel-btn" data-act="sel-mode" aria-pressed="${ui.selMode}">${svg("check")}${ui.selMode ? "Selecting" : "Select"}</button>`}
        ${cal ? "" : `<label class="select-wrap"><span class="sr">Sort entries</span><select id="act-sort" class="select">${opts([["new", "Newest first"], ["old", "Oldest first"], ["high", "Highest amount"], ["low", "Lowest amount"]], ui.actSort)}</select>${svg("down")}</label>`}
      </div>
      <div class="chips" role="group" aria-label="Filter entries">${pinned.join("")}${tchip("all", "All")}${tchip("expense", "Spending")}${tchip("income", "Income")}${tchip("transfer", "Transfers")}${tchip("people", "People")}${cats.length ? `<span class="chip-sep" aria-hidden="true"></span>${cats.map(cchip).join("")}` : ""}${tagChips(periodEntries(p))}</div>
      <div id="act-list" class="exp-list" data-own></div></div>`);
    renderActList();
    renderSelBar();
  }
  function itemRow(e, withDate) {
    const v = entryVisual(e), a = entryAmount(e);
    const sel = ui.selMode && ui.view === "activity", on = sel && ui.sel.has(e.id);
    return `<button type="button" class="item${sel ? " selectable" : ""}${on ? " picked" : ""}${e.id === freshId ? " fresh" : ""}" data-act="${sel ? "sel-toggle" : "edit-entry"}" data-id="${esc(e.id)}"${sel ? ` aria-pressed="${on}"` : ""}>${(() => { const b = brandOf(entryTitle(e), e.recurringId ? state.recurring.find((r) => r.id === e.recurringId)?.name : ""); return b ? `<span class="ico brand-ico${b.cls ? " " + b.cls : ""}" role="img" aria-label="${esc(b.name)}"${b.bg ? ` style="background:${b.bg} !important"` : ""}>${b.svg}` : `<span class="ico" style="--c:${v.color}">${svg(v.icon)}`; })()}${sel ? `<span class="tick" aria-hidden="true">${svg("check")}</span>` : ""}</span><span class="min0"><span class="item-title">${esc(entryTitle(e))}</span><span class="item-meta">${entryMeta(e, withDate)}</span></span><span class="item-amt ${a.cls}">${esc(a.text)}${e.cur ? `<small>${esc(fmtCur(e.orig, e.cur))}</small>` : ""}</span></button>`;
  }
  function renderActList() {
    const el = $("#act-list"); if (!el) return;
    const p = ui.actPeriod, all = p === "all";
    const found = activityList();
    const tt = totals(found);
    const bits = [];
    if (tt.spent > 0) bits.push(`<b>${esc(money(tt.spent))}</b> spent`);
    if (tt.income > 0) bits.push(`<b>${esc(money(tt.income))}</b> came in`);
    bits.push(plural(found.length, "entry", "entries"));
    $("#act-summary").innerHTML = found.length ? bits.join(" · ") : "";
    if (ui.actView === "calendar" && p === "month") { paint(el, calendarHTML(monthOf(ui.anchor), found)); return; }
    const filtered = ui.actType !== "all" || ui.actCat !== "all" || ui.actQuery.trim() || ui.actAccount || ui.actPerson || ui.actMethod || ui.actTag;
    const where = all ? "" : p === "day" ? ` on ${fDateLong(ui.anchor)}` : p === "month" ? ` in ${fMonthName(monthOf(ui.anchor))}` : ` this ${PERIOD_WORD[p]}`;
    if (!found.length && !filtered) {
      paint(el, `<div class="empty"><h3>${all ? "Nothing logged yet" : `Nothing logged${esc(where)}`}</h3><p>Add what you spend, earn, move or lend as you go, and it lands here grouped by day.</p><button type="button" class="btn primary" data-act="add-entry">${svg("plus")}Add entry</button></div>`);
      return;
    }
    if (!found.length) {
      paint(el, `<div class="empty"><h3>No matches</h3><p>Nothing${all ? " you've logged" : esc(where)} matches your search or filters.</p><button type="button" class="btn" data-act="clear-filters">Clear search and filters</button></div>`);
      return;
    }
    const CAP = 400;
    const more = found.length > CAP ? `<p class="hint list-note">Showing ${CAP} of ${found.length} entries. Search or filter to narrow them down.</p>` : "";
    if (ui.actSort === "high" || ui.actSort === "low") {
      const list = [...found].sort((a, b) => (ui.actSort === "high" ? b.amount - a.amount : a.amount - b.amount)).slice(0, CAP);
      paint(el, `<div class="list">${list.map((e) => itemRow(e, true)).join("")}</div>${more}`);
      return;
    }
    let list = [...found].sort(byNewest);
    if (ui.actSort === "old") list.reverse();
    list = list.slice(0, CAP);
    const groups = [];
    for (const e of list) { const g = groups[groups.length - 1]; if (g && g.date === e.date) g.items.push(e); else groups.push({ date: e.date, items: [e] }); }
    const longDates = p === "all" || p === "year";
    paint(el, groups.map((g) => {
      const d = totals(g.items);
      const right = [d.income > 0 ? "+" + money(d.income) : "", d.spent > 0 ? money(d.spent) : ""].filter(Boolean).join(" · ");
      const label = relDay(g.date) === fDate(g.date) ? (longDates ? fDateLong(g.date) : fDay(g.date)) : `${relDay(g.date)} · ${fDay(g.date)}`;
      return `<section class="day"><div class="day-head"><span>${esc(label)}</span><span>${esc(right)}</span></div><div class="list">${g.items.map((e) => itemRow(e, false)).join("")}</div></section>`;
    }).join("") + more);
  }
  /* A month as a calendar: what went out each day, with no-spend days marked. Recurring bills don't break a no-spend day. */
  function calendarHTML(m, found) {
    const days = daysInMonth(m), t = todayISO(), first = firstEntryDate();
    const lead = (parseISO(`${m}-01`).getDay() + 6) % 7;
    const spent = new Map(), count = new Map(), income = new Map(), disc = new Set();
    for (const e of found) {
      spent.set(e.date, (spent.get(e.date) || 0) + spendOf(e));
      if (e.type === "expense") count.set(e.date, (count.get(e.date) || 0) + 1);
      if (e.type === "income") income.set(e.date, (income.get(e.date) || 0) + e.amount);
    }
    for (const e of entriesIn(m)) if (e.type === "expense" && !e.recurringId) disc.add(e.date);
    const max = Math.max(0, ...spent.values());
    const monday = weekStart(t);
    const heads = Array.from({ length: 7 }, (_, i) => `<span class="cal-h" aria-hidden="true">${esc(DF.wd.format(parseISO(addDays(monday, i))))}</span>`).join("");
    let cells = "";
    for (let i = 0; i < lead; i++) cells += `<span class="cal-pad" aria-hidden="true"></span>`;
    for (let d = 1; d <= days; d++) {
      const date = `${m}-${pad(d)}`, sp = Math.max(0, round2(spent.get(date) || 0)), n = count.get(date) || 0, inc = income.get(date) || 0;
      const future = date > t, tracked = first && date >= first;
      const free = !future && tracked && !disc.has(date);
      const heat = max > 0 ? Math.round((sp / max) * 34) : 0;
      const label = `${fDay(date)}: ${sp > 0 ? `spent ${money(sp)} across ${plural(n, "entry", "entries")}` : future ? "still to come" : free ? "no spending" : "nothing spent"}${inc > 0 ? `, ${money(inc)} came in` : ""}`;
      cells += `<button type="button" class="cal-day${date === t ? " today" : ""}${future ? " future" : ""}${free ? " free" : ""}" style="--heat:${heat}%" data-act="cal-day" data-d="${date}" aria-label="${esc(label)}">
        <span class="cal-n">${d}</span>${sp > 0 ? `<span class="cal-amt">${esc(compact(sp))}</span>` : free ? `<span class="cal-free">${svg("check")}<span>No spend</span></span>` : ""}${inc > 0 ? `<span class="cal-in">+${esc(compact(inc))}</span>` : ""}</button>`;
    }
    const ns = noSpendStats(`${m}-01`, `${m}-${pad(days)}`);
    const streak = inPeriod("month", `${m}-01`) ? noSpendStreak() : 0;
    const stats = ns.counted ? `<div class="cal-stats"><span><b>${ns.count}</b> no-spend ${ns.count === 1 ? "day" : "days"} out of ${ns.counted}</span><span>Longest run <b>${plural(ns.longest, "day")}</b></span>${streak ? `<span>Current streak <b>${plural(streak, "day")}</b></span>` : ""}<span class="hint">Recurring bills don't count as spending here.</span></div>` : "";
    return `${stats}<div class="cal" role="group" aria-label="${esc(`${fMonth(m)} calendar. Pick a day to see its entries.`)}">${heads}${cells}</div>`;
  }

  /* ---------- recurring ---------- */
  /* Brand marks for well-known services, shown in place of the category icon. A gradient (yt-silver) belongs in body.html: inside a mark it goes missing once the first copy is on a hidden page */
  const BRAND_MARKS = [
    { re: /net\s?flix|\bnflx\b/i, name: "Netflix", svg: `<svg viewBox="0 0 24 24" aria-hidden="true"><path style="fill:#B1060F;stroke:none" d="M6.2 1.5h4.1v20.6c-1.4.05-2.8.17-4.1.35z"/><path style="fill:#B1060F;stroke:none" d="M13.7 1.5h4.1v21c-1.3-.2-2.7-.33-4.1-.4z"/><path style="fill:#E50914;stroke:none" d="M6.2 1.5h4.1l7.5 21c-1.3-.2-2.7-.33-4.1-.4z"/></svg>` },
    { re: /curvv/i, name: "Tata Curvv EV", svg: `<svg viewBox="0 0 24 24" aria-hidden="true"><path style="fill:#9A9DA3;stroke:none" d="M1.5 15.4v-2.2c0-.9.5-1.4 1.4-1.6L7 10.8l3.2-2.6c.5-.4 1.1-.6 1.8-.6h3.2c.9 0 1.7.3 2.3.9l3.5 3c.9.3 1.5 1 1.5 1.9v2c0 .4-.3.7-.7.7H2.2c-.4 0-.7-.3-.7-.7z"/><path style="fill:#2E3136;stroke:none" d="M8 10.9l2.8-2.1c.3-.2.7-.3 1.1-.3h2.9c.6 0 1.1.2 1.5.6l2.7 1.9z"/><path style="fill:#9A9DA3;stroke:none" d="M13.4 8.4h.6v2.6h-.6z"/><path style="fill:#E8EAED;stroke:none" d="M1.6 12.3h3.4v.6H1.6z"/><circle style="fill:#111;stroke:#000;stroke-width:.6" cx="6.2" cy="16" r="2.4"/><circle style="fill:#111;stroke:#000;stroke-width:.6" cx="17.9" cy="16" r="2.4"/><circle style="fill:#B8BBC0;stroke:none" cx="6.2" cy="16" r="1.1"/><circle style="fill:#B8BBC0;stroke:none" cx="17.9" cy="16" r="1.1"/></svg>` },
    { re: /apple\s?music/i, name: "Apple Music", cls: "lg-mark", svg: `<svg viewBox="0 0 24 24" aria-hidden="true" style="width:24px!important;height:24px!important"><g style="opacity:.82;fill:#FFFFFF;stroke:#FFFFFF;stroke-width:.4;stroke-linejoin:round"><path d="M8.6 6.4 18.8 4v2.5L8.6 8.9z"/><path d="M8.6 6.4h1.45v10.5H8.6zM17.35 4.4h1.45v10.2h-1.45z"/><ellipse cx="7.3" cy="16.9" rx="2.75" ry="2.15" transform="rotate(-22 7.3 16.9)"/><ellipse cx="16.1" cy="14.6" rx="2.75" ry="2.15" transform="rotate(-22 16.1 14.6)"/></g><g style="fill:rgba(250,35,59,.18);stroke:none"><ellipse cx="7.7" cy="17.7" rx="2.1" ry="1.15" transform="rotate(-22 7.7 17.7)"/><ellipse cx="16.5" cy="15.4" rx="2.1" ry="1.15" transform="rotate(-22 16.5 15.4)"/></g><g style="fill:none;stroke:#FFFFFF;stroke-linecap:round;stroke-width:.75"><path d="M9.2 6.75 18.3 4.6"/><path d="M8.95 8.4v6.6"/><path d="M5.2 16.6c.3-1 1.3-1.8 2.5-1.9"/><path d="M14 14.3c.3-1 1.3-1.8 2.5-1.9"/></g></svg>` },
    { re: /you\s?tube|\byt\s?(premium|music)\b/i, name: "YouTube", bg: "linear-gradient(180deg,#26272B,#0B0B0D)", svg: `<svg viewBox="0 0 24 24" aria-hidden="true" style="width:26px!important;height:26px!important"><path style="fill:url(#yt-silver);stroke:rgba(255,255,255,.55);stroke-width:.3" d="M22 8.2c-.2-1.5-1.1-2.5-2.6-2.7C17.3 5.2 14.7 5 12 5s-5.3.2-7.4.5C3.1 5.7 2.2 6.7 2 8.2 1.8 9.4 1.7 10.7 1.7 12s.1 2.6.3 3.8c.2 1.5 1.1 2.5 2.6 2.7 2.1.3 4.7.5 7.4.5s5.3-.2 7.4-.5c1.5-.2 2.4-1.2 2.6-2.7.2-1.2.3-2.5.3-3.8s-.1-2.6-.3-3.8z"/><path style="fill:#16171A;stroke:none" d="M10 8.9v6.2l5.3-3.1z"/></svg>` },
    { re: /\bairtel\b/i, name: "Airtel", bg: "linear-gradient(180deg,#F5222D,#D10000)", svg: `<svg viewBox="0 0 24 24" aria-hidden="true" style="width:24px!important;height:24px!important"><text x="12.3" y="17.8" text-anchor="middle" style="fill:#FFFFFF;stroke:none;font:800 20px Archivo,'Helvetica Neue',Arial,sans-serif;letter-spacing:0">a</text></svg>` },
  ];
  /* The brand for any of these texts (a name, a note), or nothing */
  const brandOf = (...texts) => { const s = texts.filter(Boolean).join(" "); return s ? BRAND_MARKS.find((b) => b.re.test(s)) || null : null; };
  function brandIco(...texts) {
    const b = brandOf(...texts);
    return b ? `<span class="ico brand-ico${b.cls ? " " + b.cls : ""}" role="img" aria-label="${esc(b.name)}"${b.bg ? ` style="background:${b.bg} !important"` : ""}>${b.svg}</span>` : "";
  }
  function recRows() { const t = todayISO(); return state.recurring.map((r) => ({ r, st: cycleStatus(r, t) })); }
  function renderRecurring() {
    const rows = recRows();
    const active = rows.filter((x) => x.r.active !== false);
    const overdue = active.filter((x) => x.st?.overdue), soon = active.filter((x) => x.st?.soon);
    const perMonth = (kind) => round2(active.filter((x) => x.r.kind === kind && x.st).reduce((n, x) => n + x.r.amount * FREQ[x.r.frequency].perMonth, 0));
    const out = perMonth("expense"), inc = perMonth("income");
    const paused = rows.length - active.length;
    const subs = subscriptions();
    const subsCard = subs.list.length ? `<section class="card subs" aria-label="Subscriptions">
        <div class="card-head split"><div><h2>Subscriptions</h2><p><b>${esc(W(subs.monthly))}</b> a month · ${esc(W(subs.yearly))} a year · ${plural(subs.list.length, "active subscription")}</p></div><button type="button" class="btn small" data-act="rec-filter" data-f="subs">Show only these</button></div>
        <div class="subs-list">${subs.list.map(({ r, st, monthly }) => `<button type="button" class="sub-chip" data-act="edit-rec" data-id="${esc(r.id)}"><span class="sub-name">${esc(r.name)}</span><span class="sub-amt">${esc(money(monthly))}<small>/mo</small></span><span class="sub-next">Next ${esc(fDate(st.due))}${r.frequency !== "monthly" ? ` · ${esc(FREQ[r.frequency].label.toLowerCase())}` : ""}</span></button>`).join("")}</div>
      </section>` : "";
    const seg = (k, label, n) => `<button type="button" data-act="rec-filter" data-f="${k}" aria-pressed="${ui.recFilter === k}">${esc(label)}<span class="count">${n}</span></button>`;
    paint($("#view-recurring"), `<div class="wrap view-body">
      <header class="view-head"><div><p class="eyebrow">Bills</p><h1 class="large-title">Bills and regulars</h1><p class="view-sub">Tick a bill when you've paid it and it lands in your activity. Your pay, savings and subscriptions live here too.</p></div>
        <button type="button" class="btn primary" data-act="add-rec">${svg("plus")}Add recurring</button></header>
      <div class="kpis">
        ${kpi("Going out each month", W(out), `${W(out * 12)} a year`)}
        ${kpi("Coming in each month", W(inc), inc > 0 ? (inc >= out ? `${W(inc - out)} left after bills` : `${W(out - inc)} less than your bills`) : "Add your salary to see it here")}
        ${kpi("Overdue", String(overdue.length), overdue.length ? W(sum(overdue.map((x) => x.r.amount))) : "Nothing late", overdue.length ? "bad" : "")}
        ${kpi("Due in 7 days", String(soon.length), soon.length ? W(sum(soon.map((x) => x.r.amount))) : "Nothing this week", soon.length ? "warn" : "")}
      </div>
      <div class="mo-grid mo">${subsCard ? billsCard(true) : billsCard(true).replace('class="card"', 'class="card mo-wide"')}${subsCard}</div>
      <div class="toolbar">
        <label class="search"><span class="sr">Search recurring items</span>${svg("search")}<input id="rec-search" type="search" placeholder="Search recurring" value="${esc(ui.recQuery)}" autocomplete="off"></label>
        <div class="seg" role="group" aria-label="Show">${seg("all", "All", rows.length)}${seg("overdue", "Overdue", overdue.length)}${seg("soon", "Due in 7 days", soon.length)}${seg("subs", "Subscriptions", subs.list.length)}${seg("paused", "Paused", paused)}</div>
        <label class="select-wrap"><span class="sr">Sort recurring items</span><select id="rec-sort" class="select">${opts([["due", "Next due"], ["amount", "Amount"], ["name", "Name"], ["status", "Status"]], ui.recSort)}</select>${svg("down")}</label>
      </div>
      <div id="rec-list" data-own></div></div>`);
    renderRecList();
  }
  function renderRecList() {
    const el = $("#rec-list"); if (!el) return;
    const all = recRows();
    if (!all.length) { paint(el, `<div class="empty"><h3>Nothing recurring yet</h3><p>Add rent, subscriptions, bills and your salary, and you'll see what's coming up.</p><button type="button" class="btn primary" data-act="add-rec">${svg("plus")}Add recurring</button></div>`); return; }
    let rows = all;
    const f = ui.recFilter;
    if (f === "paused") rows = rows.filter((x) => x.r.active === false);
    else if (f === "subs") rows = rows.filter((x) => isSubscription(x.r));
    else if (f !== "all") rows = rows.filter((x) => x.r.active !== false && x.st && (f === "overdue" ? x.st.overdue : x.st.soon));
    const q = ui.recQuery.trim().toLowerCase();
    if (q) rows = rows.filter((x) => `${x.r.name} ${x.r.category ? catById(x.r.category, x.r.kind).name : ""} ${RKIND[x.r.kind].label} ${x.r.note}`.toLowerCase().includes(q));
    const pausedLast = (a, b) => (a.r.active === false) - (b.r.active === false);
    const cmp = {
      due: (a, b) => pausedLast(a, b) || (a.st?.due || "9").localeCompare(b.st?.due || "9"),
      amount: (a, b) => b.r.amount - a.r.amount,
      name: (a, b) => a.r.name.localeCompare(b.r.name),
      status: (a, b) => pausedLast(a, b) || (a.st?.days ?? 1e9) - (b.st?.days ?? 1e9),
    }[ui.recSort] || (() => 0);
    rows = [...rows].sort(cmp);
    if (!rows.length) { paint(el, `<div class="empty"><h3>No matches</h3><p>Nothing recurring matches this view.</p><button type="button" class="btn" data-act="clear-rec-filters">Show all</button></div>`); return; }
    const head = `<div class="rrow head" role="row"><span role="columnheader">Name</span><span role="columnheader">Next due</span><span role="columnheader">How often</span><span role="columnheader">Account</span><span role="columnheader" class="num">Amount</span><span role="columnheader">Status</span><span role="columnheader"><span class="sr">Actions</span></span></div>`;
    paint(el, `<div class="rtable" role="table" aria-label="Recurring items">${head}${rows.map(({ r, st }) => {
      const K = RKIND[r.kind], on = r.active !== false, s = statusInfo(r, st);
      const c = r.kind === "transfer" ? { name: "Transfer", color: acctColor(acctById(r.to)), icon: "swap" } : catById(r.category, r.kind);
      const where = r.kind === "transfer" ? `${acctName(r.account)} to ${acctName(r.to)}` : acctName(r.account);
      const subBits = [r.kind === "income" ? `Income · ${c.name}` : c.name, r.variable ? "Varies" : "", r.auto ? "Adds itself" : "", r.end ? `Ends ${fDateLong(r.end)}` : "", r.note].filter(Boolean).map(esc).join(" · ");
      const mobile = [st ? `Due ${fDate(st.due)}` : "", FREQ[r.frequency].label, where].filter(Boolean).map(esc).join(" · ");
      const act = !on ? `<button type="button" class="btn small" data-act="toggle-rec" data-id="${esc(r.id)}">${svg("play")}Resume</button>` : st ? `<button type="button" class="btn small primary" data-act="pay" data-id="${esc(r.id)}">${svg("check")}${K.action}</button>` : "";
      return `<div class="rrow${on ? "" : " inactive"}" role="row">
        <div class="c-name" role="cell">${brandIco(r.name, r.note) || `<span class="ico" style="--c:${c.color}">${svg(c.icon)}</span>`}<div class="min0"><span class="rname">${esc(r.name)}</span><span class="rsub">${subBits}</span><span class="rsub m-only">${mobile}</span></div></div>
        <div class="c-due" role="cell">${st ? esc(fDateLong(st.due)) : "None"}</div>
        <div class="c-freq" role="cell">${esc(FREQ[r.frequency].label)}</div>
        <div class="c-method" role="cell">${esc(where)}</div>
        <div class="c-amt num${r.kind === "income" ? " in" : ""}" role="cell">${r.variable ? `<span class="rsub">about </span>` : ""}${r.kind === "income" ? "+" : ""}${esc(money(r.amount))}</div>
        <div class="c-status" role="cell"><span class="pill ${s.cls}">${esc(s.text)}</span></div>
        <div class="c-act" role="cell">${act}<button type="button" class="icon-btn sm" data-act="rec-menu" data-id="${esc(r.id)}" aria-label="More actions for ${esc(r.name)}" aria-haspopup="menu">${svg("more")}</button></div>
      </div>`;
    }).join("")}</div>`);
  }

  /* ---------- wallet: accounts, goals and people ---------- */
  function renderWallet() {
    const bal = balances(), ppl = people(), wo = worth(bal, ppl);
    const live = state.accounts.filter((a) => !a.archived);
    const accts = live.filter((a) => a.type !== "goal"), goals = live.filter((a) => a.type === "goal");
    const archived = state.accounts.filter((a) => a.archived);
    const targets = sum(goals.map((a) => a.target));
    const prow = (p) => {
      const tone = p.balance > 0 ? "in" : p.balance < 0 ? "warn" : "";
      const text = p.balance > 0 ? `Owes you ${money(p.balance)}` : p.balance < 0 ? `You owe ${money(-p.balance)}` : "Settled up";
      const initials = p.name.trim().split(/\s+/).slice(0, 2).map((w) => [...w][0]).join("").toUpperCase();
      const ds = debtStatus(p), dueText = ds ? debtText(ds) || `Due ${fDate(p.due)}` : "";
      return `<div class="prow"><button type="button" class="pmain" data-act="person" data-k="${esc(p.key)}" aria-label="${esc(`${p.name}. ${text}${dueText ? `. ${dueText}` : ""}. Show history`)}"><span class="avatar" aria-hidden="true">${esc(initials)}</span><span class="min0"><span class="item-title">${esc(p.name)}</span><span class="item-meta">${plural(p.count, "entry", "entries")} · last ${esc(fDate(p.last))}</span></span></button>${dueText ? `<span class="pill ${ds.overdue ? "overdue" : ds.soon ? "soon" : "paused"}">${esc(dueText)}</span>` : ""}<span class="p-bal ${tone}">${esc(text)}</span>${p.balance ? `<button type="button" class="btn small" data-act="settle" data-k="${esc(p.key)}">Settle up</button>` : ""}</div>`;
    };
    paint($("#view-wallet"), `<div class="wrap view-body">
      <header class="view-head"><div><p class="eyebrow">Wallet · All you have</p><h1 class="large-title">${esc(signed(wo.net))}</h1><p class="view-sub">Everything in your accounts and goals, plus what you're owed, minus what you owe.</p></div></header>
      <div class="kpis">
        ${kpi("In accounts and goals", W(wo.assets), `${plural(accts.length, "account")} and ${plural(goals.length, "goal")}`)}
        ${kpi("You owe", W(wo.debts + wo.owe), wo.debts + wo.owe > 0 ? [wo.debts > 0 ? `${W(wo.debts)} on cards and overdrafts` : "", wo.owe > 0 ? `${W(wo.owe)} to people` : ""].filter(Boolean).join(", ") + (loansOf().some((l) => l.outstanding > 0) ? ". Loans are counted on Invest" : "") : "Nothing. Nice.", wo.debts + wo.owe > 0 ? "warn" : "")}
        ${kpi("Owed to you", W(wo.owed), wo.owed > 0 ? `By ${plural(ppl.filter((p) => p.balance > 0).length, "person", "people")}` : "Nobody owes you", wo.owed > 0 ? "good" : "")}
        ${kpi("Saved in goals", W(wo.goals), targets > 0 ? `${Math.round((wo.goals / targets) * 100)}% of ${W(targets)} in targets` : "No goals yet")}
      </div>
      ${worthSection()}
      <section class="sec"><div class="sec-head"><div><h2>Accounts</h2><p>Where your money sits. Tap one to edit it or see its activity.</p></div><button type="button" class="btn" data-act="add-acct">${svg("plus")}Add account</button></div>
        ${accts.length ? `<div class="acct-grid">${accts.map((a) => acctCard(a, bal.get(a.id) || 0)).join("")}</div>` : `<div class="empty"><h3>No accounts</h3><p>Add the places you keep money: cash, a bank account, a card.</p><button type="button" class="btn primary" data-act="add-acct">${svg("plus")}Add account</button></div>`}</section>
      <section class="sec"><div class="sec-head"><div><h2>Goals</h2><p>Money you're putting aside for something. Add to a goal with a transfer.</p></div><button type="button" class="btn" data-act="add-goal">${svg("plus")}Add goal</button></div>
        ${goals.length ? `<div class="acct-grid">${goals.map((a) => goalCard(a, bal.get(a.id) || 0)).join("")}</div>` : `<div class="empty"><h3>Saving for something?</h3><p>Set a target, move money into it when you can, and watch it fill up.</p><button type="button" class="btn primary" data-act="add-goal">${svg("plus")}Add goal</button></div>`}</section>
      <section class="sec"><div class="sec-head"><div><h2>Debts</h2><p>Cards, loans and people you owe, and when you'd be free of them.</p></div><button type="button" class="btn" data-act="loan-add">${svg("plus")}Add a loan</button></div>
        ${debtsCard(true) || `<div class="empty"><h3>Debt-free</h3><p>You don't owe anyone anything. Add a loan or a card to see when you'd be done with it.</p></div>`}</section>
      <section class="sec"><div class="sec-head"><div><h2>People</h2><p>Money you've lent or borrowed. It stays out of your spending and income.</p></div><button type="button" class="btn" data-act="lend">${svg("plus")}Lent or borrowed</button></div>
        ${ppl.length ? `<div class="list">${ppl.map(prow).join("")}</div>` : `<div class="empty"><h3>Nobody owes anybody</h3><p>When you lend or borrow money, add it here and settle up later.</p><button type="button" class="btn" data-act="lend">${svg("plus")}Lend or borrow</button></div>`}</section>
      ${archived.length ? `<section class="sec"><div class="sec-head"><div><h2>Archived</h2><p>Hidden from pickers, still counted in your totals.</p></div></div><div class="list">${archived.map((a) => `<div class="prow"><span class="pmain static"><span class="ico" style="--c:${acctColor(a)}">${svg((ACCT[a.type] || ACCT.bank).icon)}</span><span class="min0"><span class="item-title">${esc(a.name)}</span><span class="item-meta">${esc((ACCT[a.type] || ACCT.bank).label)}</span></span></span><span class="p-bal">${esc(balText(a, bal.get(a.id) || 0))}</span><button type="button" class="btn small" data-act="restore-acct" data-id="${esc(a.id)}">Restore</button></div>`).join("")}</div></section>` : ""}
    </div>`);
  }

