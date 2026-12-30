  /* ================= life planner: the page ================= */
  /* The menu, and the pages all themes share. Today is in 57c, and the Kaizen theme's own Today and goals are in 57d. */
  Object.assign(ICONS, {
    grid: '<rect x="4" y="4" width="6.6" height="6.6" rx="1.8"/><rect x="13.4" y="4" width="6.6" height="6.6" rx="1.8"/><rect x="4" y="13.4" width="6.6" height="6.6" rx="1.8"/><rect x="13.4" y="13.4" width="6.6" height="6.6" rx="1.8"/>',
    up: '<path d="m6 15 6-6 6 6"/>',
    mic: '<rect x="9" y="3.5" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v2.5"/>',
    drop: '<path d="M12 3.5c3.4 4.2 5.6 7.2 5.6 10a5.6 5.6 0 0 1-11.2 0c0-2.8 2.2-5.8 5.6-10z"/>',
    note: '<path d="M5.5 4h13v11l-5 5h-8z"/><path d="M13.5 20v-5h5M9 8.5h6M9 12h4"/>',
    coach: '<path d="M4 5.5h16V16h-8.5L7 20v-4H4z"/><path d="M8.5 9.5h7M8.5 12.5h4"/>',
    sliders: '<path d="M4 7.5h9M17 7.5h3M4 16.5h3M11 16.5h9"/><circle cx="15" cy="7.5" r="2"/><circle cx="9" cy="16.5" r="2"/>',
    shift: '<path d="M4 8h13M14 4.5 17.5 8 14 11.5M20 16H7M10 12.5 6.5 16 10 19.5"/>',
    glass: '<path d="M6 4h12l-1.6 16H7.6z"/><path d="M6.8 11.5c1.8-1 3.4 1 5.2 0s3.4-.9 5.2 0"/>',
    leaf: '<path d="M5 19c0-9 5-14 14.5-14.5C19.5 14 14.5 19 8 18"/><path d="M5 20.5c1.5-5 4.5-8.5 9-10.5"/>',
    pill: '<rect x="3" y="8.3" width="18" height="7.4" rx="3.7" transform="rotate(-38 12 12)"/><path d="m9.7 9 4.6 6"/>',
    cycle: '<circle cx="12" cy="12" r="8" stroke-dasharray="2.6 2.4"/><circle cx="12" cy="4" r="1.6" fill="currentColor"/>',
    people: '<circle cx="9" cy="8.2" r="3.4"/><path d="M2.8 19.5c.5-3.6 3-5.6 6.2-5.6s5.7 2 6.2 5.6"/><path d="M15.6 5.2a3.2 3.2 0 0 1 0 6.1M17.6 14.3c2.1.6 3.4 2.3 3.7 4.7"/>',
    gym: '<path d="M7.5 7v10M4.5 9v6M16.5 7v10M19.5 9v6M7.5 12h9M2.5 11v2M21.5 11v2"/>',
    book: '<path d="M5 5.2A2.2 2.2 0 0 1 7.2 3H19v15.5H7.2A2.2 2.2 0 0 0 5 20.7z"/><path d="M5 20.5A2.2 2.2 0 0 0 7.2 21H19v-2.5"/>',
    phone: '<path d="M6.2 3.8h2.9l1.5 4-2 1.5a11.5 11.5 0 0 0 6.1 6.1l1.5-2 4 1.5v2.9c0 1.2-1 2.2-2.2 2.1C10.8 19.4 4.6 13.2 4.1 6c-.1-1.2.9-2.2 2.1-2.2z"/>',
    chat: '<path d="M4 5.5h16v11h-8.5L7.5 20v-3.5H4z"/>',
    minus: '<path d="M6 12h12"/>',
    flame: '<path d="M12.4 3.5c.3 3.6 4.4 5.2 4.4 10a4.8 4.8 0 0 1-9.6 0c0-2.2 1-3.4 2.1-4.6.3 1.5 1 2.2 1.9 2.4-.6-3 .4-5.6 1.2-7.8z"/>',
  });
  const LIFE_TABS = [["today", "Today", "sun"], ["week", "My week", "calendar"], ["people", "People", "people"], ["goals", "Goals", "target"], ["notes", "Notes", "note"], ["coaches", "Coaches", "coach"], ["me", "Me", "person"]];
  const CARD_ORDER = ["water", "supps", "gym", "read", "people", "money", "sleep", "food", "mind", "cycle"];
  const lifeHref = (k) => "#life" + (k === "today" ? "" : "/" + k);
  /* The app's one menu: down the left on a laptop, along the bottom on a phone. The whole money tracker is one item in it. Kaizen has all
     seven in a row; the other themes keep the first five on a phone and the rest behind "More", and Emberwell's sidebar has the money pages too. */
  const PAGE = { money: ["#home", "money", "Money", "coins"], ...Object.fromEntries(LIFE_TABS.map(([k, l, ic]) => [k, [lifeHref(k), "life/" + k, l, ic]])) };
  const MONEY_PAGES = [["Overview", "home", "grid"], ["Activity", "activity", "list"], ["Bills", "recurring", "repeat"], ["Budgets", "plan", "plan"], ["Wallet", "wallet", "wallet"], ["Invest", "invest", "trend"], ["Reports", "insights", "chart"]].map(([l, v, ic]) => ["#" + v, v, l, ic]);
  const pages = (list) => list.split(" ").map((k) => PAGE[k]), BAR = 5;
  const menuNow = () => pages(isKaizen() ? "today week money notes coaches goals me" : "today week money people goals notes coaches me");
  let menuOf = "";
  function drawMenu() {
    const u = state.settings.ui; if (menuOf === u) return;
    menuOf = u;
    const link = ([href, k, l, ic]) => `<a href="${href}" data-view="${k}">${svg(ic)}<span>${l}</span></a>`, all = menuNow(), box = (list) => `<div class="lf-menu">${list.map(link).join("")}</div>`;
    $("#menu").innerHTML = `<a class="lf-logo" href="#life"></a>${u === "crm" ? [["Planner", pages("today week people goals notes")], ["Money", MONEY_PAGES], ["You", pages("coaches me")]].map(([name, list]) => `<div class="lf-group" role="group" aria-label="${name}"><p aria-hidden="true">${name}</p>${box(list)}</div>`).join("") : box(all)}`;
    $("#life-tabs").innerHTML = u === "kaizen" ? all.map(link).join("") : `${all.slice(0, BAR).map(link).join("")}<button type="button" id="more-tab" data-act="life-more" aria-haspopup="menu">${svg("more")}<span>More</span></button>`;
    markMenu();
  }
  /* The menu marks the page that's open, or Money on any of the pages inside it. */
  function markMenu() {
    const inLife = ui.view === "life", at = inLife ? "life/" + lifeTab() : ui.view, more = $("#more-tab");
    $$("[data-view]").forEach((a) => { const k = a.dataset.view, on = k === at ? "page" : k === "money" && !inLife ? "true" : ""; if (on) a.setAttribute("aria-current", on); else a.removeAttribute("aria-current"); });
    if (more) { if (menuNow().slice(BAR).some((x) => x[1] === at)) more.setAttribute("aria-current", "true"); else more.removeAttribute("aria-current"); }
  }
  function paintMenu() {
    drawMenu();
    const name = esc(lifeOf().set.name);
    paint($(".lf-logo"), state.settings.ui === "crm" ? `<span class="crm-mark" aria-hidden="true">K</span><span class="min0"><b>Kaizen</b><small>Life and money</small></span>` : `${name || "Kaizen"} <i>Planner</i>`);
  }
  const lf = { tab: "", day: todayISO(), metric: "all", pct: {}, draft: "", found: [], sorted: null, voice: "idle", task: "", taskAt: "", step: {}, daily: false, cal: "week", open: new Set() };
  const lfNarrow = matchMedia("(max-width: 900px)");
  lfNarrow.addEventListener?.("change", () => { if (ui.view === "life") render(); });
  const lifeTab = () => { const h = location.hash.slice(6); return LIFE_TABS.some((t) => t[0] === h) ? h : "today"; };

  /* Every change goes through here, so an example someone has touched is kept and undo always works. */
  function lifeDo(mutate, msg) {
    const run = () => { mutate(lifeOf()); if (state.sample) state.life.touched = true; };
    if (msg) withUndo(run, msg); else { run(); commit(); }
  }
  const editDay = (d, fn) => { const l = lifeOf(), log = l.days[d] || {}; fn(log); const c = cleanDay(log); if (Object.keys(c).length) l.days[d] = c; else delete l.days[d]; };

  /* ---------- small pieces ---------- */
  /* A level that glides from what was on screen to its new value: it's drawn at the old one and then moved. */
  const glide = (key, n) => { const was = lf.pct[key] ?? 0; lf.pct[key] = n; return `data-p="${n}" style="--p: ${was};"`; };
  const pctRing = (key, n, what) => `<svg class="lf-ring" data-live viewBox="0 0 48 48" role="img" aria-label="${esc(what)} ${n}%" ${glide(key, n)}><circle cx="24" cy="24" r="20" class="bg"/><circle cx="24" cy="24" r="20" class="fg" pathLength="100"/><text x="24" y="24">${n}%</text></svg>`;
  const lifeBar = (key, n, what) => `<span class="lf-bar" data-live role="img" aria-label="${esc(what)} ${n}%" ${glide(key, n)}><i></i></span>`;
  const areaDot = (a) => `<i class="lf-dot a-${a || "none"}" aria-hidden="true"></i>`;
  const goalsYear = () => lifeOf().set.year || lifeYear();
  /* A goal linked to a Kaizen savings goal follows that account's balance. */
  function goalNow(g, bal) { const a = g.acct && acctById(g.acct); return a ? { now: Math.max(0, bal.get(a.id) || 0), target: a.target || g.target } : { now: round2(g.now + goalTicks(g)), target: g.target }; }
  /* How far a goal is: what's counted, or how many of its steps are done. */
  function goalPct(g, bal = balances()) { const v = goalNow(g, bal); if (g.done) return 100; if (v.target) return pctOf(v.now, v.target); const s = goalSteps(g); return pctOf(s.filter((x) => x.done).length, s.length); }
  const areaGoals = (y, a) => lifeOf().goals.filter((g) => g.year === y && (!a || g.area === a));
  const goalsPct = (list, bal = balances()) => (list.length ? Math.round(sum(list.map((g) => goalPct(g, bal))) / list.length) : 0);

  const lifeHead = (title, text, tools = "") => `<header class="lf-head"><div><h1>${title}</h1>${text ? `<p>${text}</p>` : ""}</div>${tools ? `<div class="lf-tools">${tools}</div>` : ""}</header>`;

  /* ---------- Today: what's next ---------- */
  const nowMins = () => { const n = new Date(); return n.getHours() * 60 + n.getMinutes(); };
  const untilText = (m) => (m < 1 ? "starting now" : `in ${minsText(m)}`);
  function nowNext(d) {
    const t = todayISO(), plan = dayPlan(d).filter((x) => x.time && !x.done), n = nowMins();
    const show = (tag, x, pct, right) => `<div class="lf-now"><span class="lf-tag">${tag}</span><p><b>${fTime(x.time)}</b> · ${esc(x.it.title)}${x.it.mins ? `, ${minsText(x.it.mins).replaceAll(" ", "\u00a0")}` : ""}</p><span class="lf-left">${right}</span>${lifeBar("now", pct, tag === "Now" ? "Time gone" : "Time until it starts")}</div>`;
    if (d !== t) { const x = d > t ? plan[0] : null; return x ? show("First", x, 0, plural(plan.length, "timed thing")) : ""; }
    const cur = plan.filter((x) => minsOf(x.time) <= n && n < minsOf(x.time) + (x.it.mins || 30)).pop();
    if (cur) { const len = cur.it.mins || 30, gone = n - minsOf(cur.time); return show("Now", cur, pctOf(gone, len), `${minsText(len - gone)} left`); }
    const next = plan.find((x) => minsOf(x.time) > n);
    if (next) {
      const at = minsOf(next.time), before = dayPlan(d).filter((x) => x.time && minsOf(x.time) + (x.it.mins || 0) <= n).map((x) => minsOf(x.time) + x.it.mins);
      const from = Math.max(at - 240, ...before);
      return show("Next", next, pctOf(n - from, at - from), untilText(at - n));
    }
    return `<div class="lf-now done"><span class="lf-tag">Free</span><p>Nothing else with a time today.</p></div>`;
  }

  function itemMeta(x) {
    const it = x.it;
    return [x.late && `Left over from ${fDay(x.day)}`, it.mins && minsText(it.mins), it.note || (it.area && areaById(it.area).name), it.src === "google" && "Google Calendar"].filter(Boolean).join(" · ");
  }
  /* ---------- Today: money ---------- */
  /* The same numbers as Money › Overview, next to the day they belong to. */
  function moneyParts(d) {
    const t = todayISO(), now = d === t, list = state.entries.filter((e) => e.date === d), day = totals(list), n = list.filter((e) => e.type === "expense").length;
    const m = monthOf(t), S = safeToSpend(t), budget = S.cap, spent = S.spent, up = upcoming(), next = now && (up.find((x) => x.r.kind !== "income") || up[0]);
    if (now && !state.entries.length && !budget && !next) return "";
    const tile = (attrs, label, value, note) => `<button type="button" ${attrs}><span>${esc(label)}</span><b>${esc(value)}</b><small>${esc(note)}</small></button>`;
    const tiles = [tile(`data-act="go-day" data-d="${d}"`, now ? "Spent today" : "Spent", W(Math.max(0, day.spent)), n ? plural(n, "expense") : now ? "Nothing yet" : "No expenses")];
    let bar = "";
    if (now) {
      const until = S.mode === "bank" && S.P.due ? "until payday" : `until ${fDate(S.end)}`;
      if (S.mode === "none") tiles.push(tile('data-act="budgets"', "This month", W(spent), "Set a budget"));
      else if (S.budgetLeft < 0 && budget > 0) tiles.push(tile('data-act="budgets"', "Over budget", W(-S.budgetLeft), "this month"));
      else tiles.push(S.safe < 0 ? tile('data-act="go-home"', "Short by", W(-S.safe), until) : tile('data-act="go-home"', "Safe to spend", `${money(S.daily)} a day`, until));
      if (budget > 0) bar = `<div class="lf-mbar"><p><b>${esc(W(spent))}</b> of ${esc(W(budget))} spent in ${esc(fMonthName(m))}</p>${lifeBar("money", pctOf(spent, budget), `${fMonthName(m)} budget used`)}</div>`;
      if (next) tiles.push(tile(`data-act="pay" data-id="${esc(next.r.id)}"`, next.r.name, money(next.r.amount), shortStatus(next.st)));
    } else if (day.income > 0) tiles.push(tile(`data-act="go-day" data-d="${d}"`, "Came in", W(day.income), ""));
    return `<div class="lf-mt">${tiles.join("")}</div>${bar}`;
  }
  const moneyInner = (d) => `${cardHead("money", "coins")}${moneyParts(d) || `<p class="lf-none">Add what you spend, and what's left for each day shows up here.</p>`}<div class="lf-links"><button type="button" data-act="add-entry" data-d="${d}">${svg("plus")}Add an entry</button><a href="#home">${svg("coins")}Open Money</a></div>`;

  /* ---------- Today: energy and focus ---------- */
  const slotNow = () => Math.max(0, Math.min(MIND_SLOTS - 1, Math.floor((new Date().getHours() - 6) / 2)));
  const slotText = (i) => `${fTime(clock(6 + i * 2))} to ${fTime(clock(8 + i * 2))}`;
  function mindParts(d) {
    const log = dayLog(d);
    const chart = (k, name) => {
      const a = log[k] || Array(MIND_SLOTS).fill(0), set = a.filter(Boolean), avg = set.length ? (sum(set) / set.length).toFixed(1) : "";
      return `<div class="lf-mind m-${k}"><p><b>${name}</b><span>${avg ? `${avg} of 5 on average` : "Tap a block to log it"}</span></p><div class="lf-blocks" role="group" aria-label="${name} through the day">${a.map((v, i) => `<div class="lf-colm${d === todayISO() && i === slotNow() ? " now" : ""}" role="slider" tabindex="0" aria-label="${name}, ${slotText(i)}" aria-valuemin="0" aria-valuemax="${MIND_MAX}" aria-valuenow="${v}" aria-valuetext="${v ? `${v} of 5` : "Not logged"}" data-act="life-mind" data-id="${k}" data-k="${i}" data-d="${d}">${Array.from({ length: MIND_MAX }, (_, j) => `<i data-v="${MIND_MAX - j}" class="${v >= MIND_MAX - j ? "on" : ""}"></i>`).join("")}<span>${fTime(clock(6 + i * 2)).replace(/:00| [ap]m/g, "")}</span></div>`).join("")}</div></div>`;
    };
    const both = (log.en || log.fo) && Array.from({ length: MIND_SLOTS }, (_, i) => (log.en?.[i] || 0) + (log.fo?.[i] || 0)), top = both ? both.indexOf(Math.max(...both)) : -1;
    return { charts: `<div class="lf-minds">${chart("en", "Energy")}${chart("fo", "Focus")}</div>`, best: top >= 0 ? `Best time: ${slotText(top)}` : "" };
  }
  function mindInner(d) { const { charts, best } = mindParts(d); return `${cardHead("mind", "sun")}${charts}${best ? `<p class="lf-sub">${best}</p>` : ""}`; }

  /* ---------- the sentence: ideas, the cat that listens, and the round button ---------- */
  const DUMP_IDEAS = { kaizen: ["dentist Tue 4pm", "spent 250 on lunch", "slept 7 hours", "mom's birthday Dec 20", "pilates every Mon Wed 8am", "buy milk and call the bank"], lifeos: ["took zinc, read 20 pages, call Mom", "dentist Tue 4pm", "drank 2 glasses of water", "squats 3x12 40kg", "called Dad", "spent 250 on lunch"] };
  const DUMP_HINT = "Say it all in one go. Days, times, repeats and money are picked out for you.";
  /* A black cat with a blue-to-purple glow and white eyes sits on the orb. It blinks, looks around, and sends up hearts whenever something new is added. */
  const CAT_FACE = `<svg class="lf-cat apal" viewBox="0 0 100 100" aria-hidden="true"><defs><linearGradient id="pal-g" x1="0" x2="1"><stop offset="0" stop-color="#3C8CFF"/><stop offset="1" stop-color="#9B5FFF"/></linearGradient><filter id="pal-b" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="3.2"/></filter><filter id="pal-e" x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation="1.4"/></filter></defs><g class="head"><path d="M50.0 33.7 51.6 33.7 53.2 33.7 54.8 33.7 56.3 33.7 57.8 33.6 59.1 33.5 60.3 33.3 61.3 33.2 62.2 33.0 63.1 32.7 64.0 32.4 64.9 32.0 65.8 31.5 66.6 30.8 67.5 30.1 68.3 29.4 69.2 28.7 70.0 28.0 70.8 27.4 71.6 26.7 72.4 26.1 73.2 25.5 73.9 25.0 74.6 24.6 75.2 24.3 75.8 24.1 76.4 24.0 76.9 24.0 77.4 24.0 78.0 24.0 78.6 24.1 79.1 24.2 79.7 24.3 80.3 24.5 80.9 24.8 81.4 25.1 82.0 25.5 82.6 26.0 83.2 26.5 83.8 27.1 84.3 27.8 84.9 28.6 85.4 29.4 85.8 30.3 86.3 31.4 86.7 32.4 87.1 33.6 87.5 34.9 87.8 36.2 88.1 37.6 88.4 39.1 88.7 40.7 89.0 42.3 89.2 44.0 89.4 45.8 89.7 47.7 89.9 49.6 90.1 51.6 90.2 53.6 90.3 55.4 90.4 57.3 90.4 59.1 90.4 60.9 90.3 62.6 90.2 64.2 90.0 65.7 89.8 67.0 89.5 68.2 89.1 69.3 88.7 70.3 88.2 71.2 87.7 72.0 87.2 72.7 86.6 73.3 85.9 73.8 85.2 74.2 84.3 74.5 83.1 74.9 81.9 75.1 80.6 75.3 79.1 75.5 77.4 75.6 75.4 75.7 72.9 75.8 69.8 75.9 66.2 75.9 62.2 76.0 58.1 76.0 54.0 76.0 50.0 76.0 46.0 76.0 41.9 76.0 37.8 76.0 33.8 75.9 30.2 75.9 27.1 75.8 24.6 75.7 22.6 75.6 20.9 75.5 19.4 75.3 18.1 75.1 16.9 74.9 15.7 74.5 14.8 74.2 14.1 73.8 13.4 73.3 12.8 72.7 12.3 72.0 11.8 71.2 11.3 70.3 10.9 69.3 10.5 68.2 10.2 67.0 10.0 65.7 9.8 64.2 9.7 62.6 9.6 60.9 9.6 59.1 9.6 57.3 9.7 55.4 9.8 53.6 9.9 51.6 10.1 49.6 10.3 47.7 10.6 45.8 10.8 44.0 11.0 42.3 11.3 40.7 11.6 39.1 11.9 37.6 12.2 36.2 12.5 34.9 12.9 33.6 13.3 32.4 13.7 31.4 14.2 30.3 14.6 29.4 15.1 28.6 15.7 27.8 16.2 27.1 16.8 26.5 17.4 26.0 18.0 25.5 18.6 25.1 19.1 24.8 19.7 24.5 20.3 24.3 20.9 24.2 21.4 24.1 22.0 24.0 22.6 24.0 23.1 24.0 23.6 24.0 24.2 24.1 24.8 24.3 25.4 24.6 26.1 25.0 26.8 25.5 27.6 26.1 28.4 26.7 29.2 27.4 30.0 28.0 30.8 28.7 31.7 29.4 32.5 30.1 33.4 30.8 34.2 31.5 35.1 32.0 36.0 32.4 36.9 32.7 37.8 33.0 38.7 33.2 39.7 33.3 40.9 33.5 42.2 33.6 43.7 33.7 45.2 33.7 46.8 33.7 48.4 33.7Z" class="pal-glow" filter="url(#pal-b)"/><path d="M50.0 33.7 51.6 33.7 53.2 33.7 54.8 33.7 56.3 33.7 57.8 33.6 59.1 33.5 60.3 33.3 61.3 33.2 62.2 33.0 63.1 32.7 64.0 32.4 64.9 32.0 65.8 31.5 66.6 30.8 67.5 30.1 68.3 29.4 69.2 28.7 70.0 28.0 70.8 27.4 71.6 26.7 72.4 26.1 73.2 25.5 73.9 25.0 74.6 24.6 75.2 24.3 75.8 24.1 76.4 24.0 76.9 24.0 77.4 24.0 78.0 24.0 78.6 24.1 79.1 24.2 79.7 24.3 80.3 24.5 80.9 24.8 81.4 25.1 82.0 25.5 82.6 26.0 83.2 26.5 83.8 27.1 84.3 27.8 84.9 28.6 85.4 29.4 85.8 30.3 86.3 31.4 86.7 32.4 87.1 33.6 87.5 34.9 87.8 36.2 88.1 37.6 88.4 39.1 88.7 40.7 89.0 42.3 89.2 44.0 89.4 45.8 89.7 47.7 89.9 49.6 90.1 51.6 90.2 53.6 90.3 55.4 90.4 57.3 90.4 59.1 90.4 60.9 90.3 62.6 90.2 64.2 90.0 65.7 89.8 67.0 89.5 68.2 89.1 69.3 88.7 70.3 88.2 71.2 87.7 72.0 87.2 72.7 86.6 73.3 85.9 73.8 85.2 74.2 84.3 74.5 83.1 74.9 81.9 75.1 80.6 75.3 79.1 75.5 77.4 75.6 75.4 75.7 72.9 75.8 69.8 75.9 66.2 75.9 62.2 76.0 58.1 76.0 54.0 76.0 50.0 76.0 46.0 76.0 41.9 76.0 37.8 76.0 33.8 75.9 30.2 75.9 27.1 75.8 24.6 75.7 22.6 75.6 20.9 75.5 19.4 75.3 18.1 75.1 16.9 74.9 15.7 74.5 14.8 74.2 14.1 73.8 13.4 73.3 12.8 72.7 12.3 72.0 11.8 71.2 11.3 70.3 10.9 69.3 10.5 68.2 10.2 67.0 10.0 65.7 9.8 64.2 9.7 62.6 9.6 60.9 9.6 59.1 9.6 57.3 9.7 55.4 9.8 53.6 9.9 51.6 10.1 49.6 10.3 47.7 10.6 45.8 10.8 44.0 11.0 42.3 11.3 40.7 11.6 39.1 11.9 37.6 12.2 36.2 12.5 34.9 12.9 33.6 13.3 32.4 13.7 31.4 14.2 30.3 14.6 29.4 15.1 28.6 15.7 27.8 16.2 27.1 16.8 26.5 17.4 26.0 18.0 25.5 18.6 25.1 19.1 24.8 19.7 24.5 20.3 24.3 20.9 24.2 21.4 24.1 22.0 24.0 22.6 24.0 23.1 24.0 23.6 24.0 24.2 24.1 24.8 24.3 25.4 24.6 26.1 25.0 26.8 25.5 27.6 26.1 28.4 26.7 29.2 27.4 30.0 28.0 30.8 28.7 31.7 29.4 32.5 30.1 33.4 30.8 34.2 31.5 35.1 32.0 36.0 32.4 36.9 32.7 37.8 33.0 38.7 33.2 39.7 33.3 40.9 33.5 42.2 33.6 43.7 33.7 45.2 33.7 46.8 33.7 48.4 33.7Z" class="pal-rim"/><path d="M50.0 33.7 51.6 33.7 53.2 33.7 54.8 33.7 56.3 33.7 57.8 33.6 59.1 33.5 60.3 33.3 61.3 33.2 62.2 33.0 63.1 32.7 64.0 32.4 64.9 32.0 65.8 31.5 66.6 30.8 67.5 30.1 68.3 29.4 69.2 28.7 70.0 28.0 70.8 27.4 71.6 26.7 72.4 26.1 73.2 25.5 73.9 25.0 74.6 24.6 75.2 24.3 75.8 24.1 76.4 24.0 76.9 24.0 77.4 24.0 78.0 24.0 78.6 24.1 79.1 24.2 79.7 24.3 80.3 24.5 80.9 24.8 81.4 25.1 82.0 25.5 82.6 26.0 83.2 26.5 83.8 27.1 84.3 27.8 84.9 28.6 85.4 29.4 85.8 30.3 86.3 31.4 86.7 32.4 87.1 33.6 87.5 34.9 87.8 36.2 88.1 37.6 88.4 39.1 88.7 40.7 89.0 42.3 89.2 44.0 89.4 45.8 89.7 47.7 89.9 49.6 90.1 51.6 90.2 53.6 90.3 55.4 90.4 57.3 90.4 59.1 90.4 60.9 90.3 62.6 90.2 64.2 90.0 65.7 89.8 67.0 89.5 68.2 89.1 69.3 88.7 70.3 88.2 71.2 87.7 72.0 87.2 72.7 86.6 73.3 85.9 73.8 85.2 74.2 84.3 74.5 83.1 74.9 81.9 75.1 80.6 75.3 79.1 75.5 77.4 75.6 75.4 75.7 72.9 75.8 69.8 75.9 66.2 75.9 62.2 76.0 58.1 76.0 54.0 76.0 50.0 76.0 46.0 76.0 41.9 76.0 37.8 76.0 33.8 75.9 30.2 75.9 27.1 75.8 24.6 75.7 22.6 75.6 20.9 75.5 19.4 75.3 18.1 75.1 16.9 74.9 15.7 74.5 14.8 74.2 14.1 73.8 13.4 73.3 12.8 72.7 12.3 72.0 11.8 71.2 11.3 70.3 10.9 69.3 10.5 68.2 10.2 67.0 10.0 65.7 9.8 64.2 9.7 62.6 9.6 60.9 9.6 59.1 9.6 57.3 9.7 55.4 9.8 53.6 9.9 51.6 10.1 49.6 10.3 47.7 10.6 45.8 10.8 44.0 11.0 42.3 11.3 40.7 11.6 39.1 11.9 37.6 12.2 36.2 12.5 34.9 12.9 33.6 13.3 32.4 13.7 31.4 14.2 30.3 14.6 29.4 15.1 28.6 15.7 27.8 16.2 27.1 16.8 26.5 17.4 26.0 18.0 25.5 18.6 25.1 19.1 24.8 19.7 24.5 20.3 24.3 20.9 24.2 21.4 24.1 22.0 24.0 22.6 24.0 23.1 24.0 23.6 24.0 24.2 24.1 24.8 24.3 25.4 24.6 26.1 25.0 26.8 25.5 27.6 26.1 28.4 26.7 29.2 27.4 30.0 28.0 30.8 28.7 31.7 29.4 32.5 30.1 33.4 30.8 34.2 31.5 35.1 32.0 36.0 32.4 36.9 32.7 37.8 33.0 38.7 33.2 39.7 33.3 40.9 33.5 42.2 33.6 43.7 33.7 45.2 33.7 46.8 33.7 48.4 33.7Z" class="pal-body"/><g class="look"><g class="eye"><ellipse cx="39.8" cy="53.7" rx="5.2" ry="7" class="pal-eglow" filter="url(#pal-e)"/><ellipse cx="39.8" cy="53.7" rx="3.9" ry="5.7" class="pal-eye"/></g><g class="eye"><ellipse cx="60.2" cy="53.7" rx="5.2" ry="7" class="pal-eglow" filter="url(#pal-e)"/><ellipse cx="60.2" cy="53.7" rx="3.9" ry="5.7" class="pal-eye"/></g></g><path d="M35.4 54.5q4.4-5 8.8 0M55.8 54.5q4.4-5 8.8 0" class="pal-happy happy"/></g><g class="pal-love"><path d="M50 21.5c-1.8-2.8-6-2-6 1.2 0 3.2 6 6.3 6 6.3s6-3.1 6-6.3c0-3.2-4.2-4-6-1.2z"/><path d="M33 26c-1.4-2.1-4.6-1.5-4.6.9 0 2.4 4.6 4.8 4.6 4.8s4.6-2.4 4.6-4.8c0-2.4-3.2-3-4.6-.9z"/><path d="M67 26c-1.4-2.1-4.6-1.5-4.6.9 0 2.4 4.6 4.8 4.6 4.8s4.6-2.4 4.6-4.8c0-2.4-3.2-3-4.6-.9z"/></g><path d="M78 22c-1.8-2.8-6-2-6 1.2 0 3.2 6 6.3 6 6.3s6-3.1 6-6.3c0-3.2-4.2-4-6-1.2z" class="heart pal-heart"/></svg>`;
  /* Hearts float up from the cat whenever something new is added: an entry, a plan, a bill, an investment. */
  const palCount = () => { try { const l = state.life || {}; return state.entries.length + state.recurring.length + (state.settings.invest?.holdings?.length || 0) + (state.settings.invest?.loans?.length || 0) + Object.values(l).reduce((n, v) => n + (Array.isArray(v) ? v.length : v && typeof v === "object" ? Object.values(v).reduce((m, w) => m + (Array.isArray(w) ? w.length : 0), 0) : 0), 0); } catch { return 0; } };
  let palSeen = -1;
  function palLove() {
    const n = palCount(), grew = palSeen >= 0 && n > palSeen; palSeen = n;
    if (!grew) return;
    setTimeout(() => { for (const c of document.querySelectorAll(".lf-cat.apal")) { c.classList.remove("loved"); void c.getBoundingClientRect(); c.classList.add("loved"); setTimeout(() => c.classList.remove("loved"), 2600); } }, 60);
  }
  (() => {
    try { if (matchMedia("(prefers-reduced-motion: reduce)").matches) return; } catch { /* no matchMedia */ }
    const ACTS = ["look", "tilt", "ear", "wag", "look", "tilt-r", "purr"];
    let last = "";
    const act = () => {
      const cat = document.querySelector(".lf-dump .lf-cat");
      if (cat && !document.hidden) {
        let a; do a = ACTS[Math.floor(Math.random() * ACTS.length)]; while (a === last);
        last = a; cat.dataset.do = a;
        setTimeout(() => { if (cat.dataset.do === a) delete cat.dataset.do; }, 2200);
      }
      setTimeout(act, 3800 + Math.random() * 5200);
    };
    setTimeout(act, 2600);
  })();
  /* The round button sends what's typed; with nothing typed it's the microphone. */
  function sendBtn() {
    const live = lf.voice !== "idle", mic = canTalk() && !lf.draft.trim();
    return live ? `<button type="button" class="lf-send live" data-act="life-talk" aria-label="Stop listening">${svg("pause")}</button>` : mic ? `<button type="button" class="lf-send" data-act="life-talk" aria-label="Talk">${svg("mic")}</button>` : `<button type="submit" class="lf-send" aria-label="Send">${svg("send")}</button>`;
  }
  /* ---------- My week ---------- */
  function weekEvent(x, d) {
    return `<li><button type="button" class="lf-ev a-${x.it.area || "none"}${x.done ? " done" : ""}" data-act="life-edit" data-id="${esc(x.id)}" data-d="${d}">${x.time ? `<time>${fTime(x.time)}</time>` : ""}<span>${esc(x.it.title)}</span></button></li>`;
  }
  function weekView() {
    const month = lf.cal === "month", m = monthOf(lf.day), from = month ? weekStart(m + "-01") : weekStart(lf.day), to = month ? addDays(weekStart(dayInMonth(m, 31)), 6) : addDays(from, 6), t = todayISO(), daily = lifeOf().items.filter((x) => x.rep?.f === "day" && x.rep.n === 1 && x.date <= to && !(x.rep.until && x.rep.until < from)).sort((a, b) => (a.time || "99").localeCompare(b.time || "99"));
    const col = (d) => {
      const list = dayPlan(d).filter((x) => lf.daily || !(x.it.rep?.f === "day" && x.it.rep.n === 1)), bills = dayBills(d);
      return `<section class="lf-col${d === t ? " today" : ""}" aria-label="${esc(fDay(d))}"><h2><span>${DAY_SHORT[parseISO(d).getDay()]}</span><b>${Number(d.slice(8))}</b></h2><ul>${list.map((x) => weekEvent(x, d)).join("")}${bills.map((r) => `<li><a class="lf-ev a-money due" href="#recurring"><time>${r.kind === "income" ? "In" : "Due"}</time><span>${esc(r.name)}</span></a></li>`).join("")}</ul><button type="button" class="lf-addb" data-act="life-add" data-d="${d}" aria-label="Add to ${esc(fDay(d))}">${svg("plus")}</button></section>`;
    };
    const days = Array.from({ length: 7 }, (_, i) => addDays(from, i)), past = days.filter((d) => d <= t).map((d) => dayStats(d)), slept = past.map((s) => s.sleep).filter(Boolean);
    const step = (n) => (month ? dayInMonth(addMonths(m, n), 1) : addDays(lf.day, 7 * n)), here = month ? m === monthOf(t) : from === weekStart(t), unit = month ? "month" : "week";
    const tools = `<div class="seg" role="group" aria-label="Show a week or a month">${[["week", "Week"], ["month", "Month"]].map(([k, l]) => `<button type="button" data-act="life-cal" data-k="${k}" aria-pressed="${unit === k}">${l}</button>`).join("")}</div><button type="button" class="lf-round" data-act="life-go" data-d="${step(-1)}" aria-label="${month ? "Month" : "Week"} before">${svg("left")}</button>${here ? "" : `<button type="button" class="btn small" data-act="life-go" data-d="${t}">This ${unit}</button>`}<button type="button" class="lf-round" data-act="life-go" data-d="${step(1)}" aria-label="${month ? "Month" : "Week"} after">${svg("right")}</button>`;
    return `${lifeHead(month ? esc(fMonth(m)) : "My week", month ? "Tap a day to open its week" : `${fDate(from)} to ${fDate(to)}`, tools)}
      ${daily.length ? `<div class="lf-card lf-every"><p><b>Every day</b>${daily.map((x) => `<button type="button" class="chip small" data-act="life-edit" data-id="${esc(x.id)}" data-d="${lf.day}">${areaDot(x.area)}${x.time ? `${fTime(x.time)} ` : ""}${esc(x.title)}</button>`).join("")}</p><button type="button" class="linkish" data-act="life-daily" aria-pressed="${lf.daily}">${lf.daily ? "Hide in each day" : "Show in each day"}</button></div>` : ""}
      ${month ? monthGrid(m) : `<div class="lf-cal">${days.map(col).join("")}</div>`}
      ${past.length && !month ? `<dl class="lf-card lf-sofar"><div><dt>Plan done</dt><dd>${sum(past.map((s) => s.plan.done))} of ${sum(past.map((s) => s.plan.total))}</dd></div><div><dt>Average sleep</dt><dd>${slept.length ? fHours(sum(slept) / slept.length) : "Not logged"}</dd></div><div><dt>Average water</dt><dd>${Math.round(sum(past.map((s) => s.water.pct)) / past.length)}%</dd></div><div><dt>Pages read</dt><dd>${sum(past.map((s) => s.read))}</dd></div></dl>` : ""}`;
  }

  /* The whole month: every day with what's planned and what's due. A day opens its week. */
  function monthGrid(m) {
    const t = todayISO(), last = dayInMonth(m, 31), days = [];
    for (let d = weekStart(m + "-01"); d <= last || days.length % 7; d = addDays(d, 1)) days.push(d);
    const cell = (d) => {
      const list = dayPlan(d).filter((x) => lf.daily || !(x.it.rep?.f === "day" && x.it.rep.n === 1)), bills = dayBills(d);
      const evs = [...list.map((x) => weekEvent(x, d)), ...bills.map((r) => `<li><a class="lf-ev a-money due" href="#recurring"><time>${r.kind === "income" ? "In" : "Due"}</time><span>${esc(r.name)}</span></a></li>`)];
      const dots = [...list.map((x) => areaDot(x.it.area)), ...bills.map(() => areaDot("money"))].slice(0, 4).join("");
      const n = evs.length, label = `${fDay(d)}${d === t ? ", today" : ""}, ${n ? plural(n, "thing") : "nothing planned"}. Open its week`;
      return `<section class="lf-mc${monthOf(d) !== m ? " out" : ""}${d === t ? " today" : ""}" aria-label="${esc(fDay(d))}"><button type="button" class="lf-mn" data-act="life-cal" data-k="week" data-d="${d}" aria-label="${esc(label)}">${Number(d.slice(8))}</button>${n ? `<ul>${evs.slice(0, 3).join("")}</ul>` : ""}${n > 3 ? `<button type="button" class="lf-mmore" data-act="life-cal" data-k="week" data-d="${d}">${n - 3} more</button>` : ""}${dots ? `<span class="lf-mdots" aria-hidden="true">${dots}</span>` : ""}</section>`;
    };
    return `<div class="lf-month"><div class="lf-mh" aria-hidden="true">${days.slice(0, 7).map((d) => `<span>${DAY_SHORT[parseISO(d).getDay()]}</span>`).join("")}</div><div class="lf-mg">${days.map(cell).join("")}</div></div>`;
  }
  document.addEventListener("click", (e) => {
    const el = e.target.closest('[data-act="life-cal"]'); if (!el) return;
    lf.cal = el.dataset.k === "month" ? "month" : "week";
    if (el.dataset.d) lf.day = el.dataset.d;
    renderLife();
  });

  /* ---------- Notes ---------- */
  function notesView() {
    const l = lifeOf(), list = [...l.notes].sort((a, b) => b.date.localeCompare(a.date));
    return `${lifeHead("Notes", "Thoughts, ideas and anything that isn't a plan yet", `<button type="button" class="btn small primary" data-act="life-note">${svg("plus")}Note</button>`)}
      ${list.length ? `<ul class="lf-notes">${list.map((n) => `<li class="lf-card"><button type="button" data-act="life-note" data-id="${esc(n.id)}"><span>${esc(n.text)}</span><small>${areaDot(n.area)}${esc(relDay(n.date))}${n.area ? ` · ${areaById(n.area).name}` : ""}</small></button></li>`).join("")}</ul>` : `<div class="empty"><h3>No notes yet</h3><p>Start a line with “note:” or “idea:” in the box on Today and it lands here.</p></div>`}`;
  }

  /* ---------- Coaches: what your own logs say, one area at a time ---------- */
  function lastLogged(n = 7) { const t = todayISO(); return Array.from({ length: n }, (_, i) => addDays(t, -i)).filter((d) => lifeOf().days[d]).map((d) => ({ d, log: dayLog(d), s: dayStats(d) })); }
  const avgOf = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);
  function areaDone(area, n = 7) { const t = todayISO(); let done = 0, total = 0; for (let i = 0; i < n; i++) for (const x of dayPlan(addDays(t, -i))) if (x.it.area === area && !(i === 0 && !x.done)) { total++; if (x.done) done++; } return { done, total }; }
  const COACH = {
    body() {
      const l = lifeOf(), days = lastLogged(), sl = days.map((x) => x.log.sl).filter(Boolean), out = [], a = avgOf(sl), lo = l.set.sleepMin;
      if (sl.length >= 3) out.push(a >= lo ? `You slept ${fHours(a)} a night on average, inside your goal.` : `You slept ${fHours(a)} a night on average, ${minsText(Math.round((lo - a) * 60))} under your goal. Going to bed ${minsText(Math.max(15, Math.round(((lo - a) * 60) / 15) * 15))} earlier would close the gap.`);
      const w = days.map((x) => x.s.water.pct);
      if (w.length >= 3) out.push(avgOf(w) >= 90 ? "Water is on track most days." : `You reach ${Math.round(avgOf(w))}% of your water goal on average. A glass with each meal adds three.`);
      const own = ownOf(l.supps);
      if (own.length && days.length >= 3) { const p = Math.round(avgOf(days.map((x) => pctOf(own.filter((s) => x.log.sp?.[s.id]).length, own.length)))); out.push(`You took ${p}% of your supplements over the last ${plural(days.length, "logged day")}.`); }
      return out;
    },
    mind() {
      const days = lastLogged(14).filter((x) => x.log.en || x.log.fo), out = [];
      if (days.length) {
        const by = Array.from({ length: MIND_SLOTS }, (_, i) => avgOf(days.map((x) => ((x.log.en?.[i] || 0) + (x.log.fo?.[i] || 0)) / 2).filter(Boolean))), best = by.indexOf(Math.max(...by));
        out.push(`Your energy and focus peak around ${slotText(best)}. Keep that time for what matters most.`);
      } else out.push("Log your energy and focus on a few days and your best hours show up here.");
      return out;
    },
    money() {
      const b = budgetStatus(monthOf(todayISO())).find((x) => !x.id), t = todayISO(), soon = upcoming().filter((x) => x.r.kind !== "income" && x.st.due <= addDays(t, 7)), out = [];
      const h = healthScore();
      if (b) out.push(b.spent > b.total ? `You're ${W(b.spent - b.total)} over this month's budget.` : `${W(b.total - b.spent)} of this month's budget is left.`);
      if (soon.length) out.push(`${plural(soon.length, "bill")} due in the next week, ${W(sum(soon.map((x) => x.r.amount)))} in total.`);
      if (h.score !== null) out.push(`Your money health score is ${h.score} out of 100. ${h.tips[0] ? `${h.tips[0].name} has the most room to improve.` : ""}`);
      return out;
    },
    work() {
      const n = areaDone("work"), t = todayISO(), left = dayPlan(t).filter((x) => x.it.area === "work" && !x.done), out = [];
      if (n.total) out.push(`You finished ${n.done} of ${n.total} work things in the last week.`);
      if (left.length) out.push(`${plural(left.length, "thing")} left today. Start with “${left[0].it.title}”.`);
      return out;
    },
    growth() {
      const l = lifeOf(), days = lastLogged(), rd = days.map((x) => x.log.rd || 0), out = [];
      if (days.length >= 3) { const a = Math.round(avgOf(rd)); out.push(a >= l.set.read ? `You read ${a} pages a day on average, above your goal.` : `You read ${a} pages a day on average. ${plural(Math.max(1, l.set.read - a), "more page")} a day reaches your goal.`); }
      return out;
    },
  };
  function coachesView() {
    const y = goalsYear(), bal = balances();
    return `${lifeHead("Coaches", "One for each part of your life. What they say is worked out on this device from what you've logged, not written by AI.")}
      <div class="lf-coaches">${AREAS.map((a) => {
        const g = areaGoals(y, a.id), n = areaDone(a.id), lines = COACH[a.id](), next = g.filter((x) => goalPct(x, bal) < 100).sort((p, q) => goalPct(q, bal) - goalPct(p, bal))[0];
        if (next) lines.push(`Closest goal: “${next.title}”, ${goalPct(next, bal)}% done.`);
        const links = (a.id === "money" ? `<a href="#home">${svg("coins")}Open Money</a>` : "") + (state.settings.ai ? `<button type="button" data-act="life-ask" data-k="${a.id}">${svg("spark2")}Ask Claude about this</button>` : "");
        return `<section class="lf-card lf-coach"><header class="lf-rh"><span class="lf-ico a-${a.id}">${svg(a.icon)}</span><h2>${a.name}</h2>${pctRing("coach-" + a.id, n.total ? pctOf(n.done, n.total) : goalsPct(g, bal), n.total ? `${a.name} done this week` : `${a.name} goals`)}</header>${lines.length ? `<ul>${lines.map((s) => `<li>${esc(s)}</li>`).join("")}</ul>` : `<p class="lf-none">Nothing to go on yet. Log a few days and it fills in.</p>`}${links ? `<div class="lf-links">${links}</div>` : ""}${lf.answer?.area === a.id ? `<div class="lf-answer" aria-live="polite">${lf.answer.busy ? "Thinking…" : mdLite(lf.answer.text)}<small>Written by Claude</small></div>` : ""}</section>`;
      }).join("")}</div>
      ${state.settings.ai ? "" : `<div class="lf-card set-line"><span>Want to talk it over?<small>Ask Claude is off. When it's on, you can ask about each part of your life, and it only gets that part's numbers.</small></span><button type="button" class="btn small" data-act="life-ai">${svg("spark2")}Turn on Ask Claude</button></div>`}`;
  }

  /* ---------- Settings, Planner: what's on Today and what counts as done ---------- */
  function plannerHTML() {
    const l = lifeOf(), s = l.set, shown = cardsShown(), all = cardList(), order = [...shown, ...all.filter((k) => !cardOn(k))], t = todayISO();
    const part = (k, title, note, body, buttons = "") => `<details class="set-part" data-part="${k}"${lf.open.has(k) ? " open" : ""}><summary><span>${title}<small>${esc(note)}</small></span>${svg("down")}</summary><div>${body}${buttons ? `<div class="row-btns">${buttons}</div>` : ""}</div></details>`;
    const num = (id, label, v, unit, extra = "") => `<label class="field"><span class="lab">${label}</span><span class="lf-num"><input class="input" id="${id}" type="number" inputmode="decimal" value="${v}" ${extra}><span>${unit}</span></span></label>`;
    const move = (k, by, word, on) => `<button type="button" class="icon-btn sm" data-act="life-order" data-k="${k}" data-by="${by}" aria-label="Move ${LIFE_CARDS[k]} ${word}"${on ? "" : " disabled"}>${svg(word)}</button>`;
    const rows = (list, none) => (list.length ? `<ul class="lf-rows">${list.join("")}</ul>` : `<p class="lf-none">${none}</p>`);
    const row = (act, x, title, note, lead = "") => `<li><button type="button" data-act="${act}" data-id="${esc(x.id)}">${lead}<span><b>${esc(title)}</b>${note ? `<small>${esc(note)}</small>` : ""}</span>${svg("right")}</button></li>`;
    const add = (act, label) => `<button type="button" class="btn small" data-act="${act}">${svg("plus")}${label}</button>`;
    // Kaizen doesn't show the examples, and has the three newer lists once there's something in them
    const old = isKaizen(), [supps, plans, books, people] = [l.supps, l.plans, l.books, l.people].map((a) => (old ? ownOf(a) : a)), newer = (list, html) => (old && !list.length ? "" : html);
    const reps = l.items.filter((x) => x.rep && !(x.rep.until && x.rep.until < t)).sort((a, b) => (a.time || "99").localeCompare(b.time || "99"));
    return `<h3>Planner</h3>
      <div class="set-line"><span>Clock</span><div class="seg" role="group" aria-label="Clock">${[["24", "16:00"], ["12", "4 pm"]].map(([k, x]) => `<button type="button" data-act="life-clock" data-k="${k}" aria-pressed="${s.h12 === (k === "12")}">${x}</button>`).join("")}</div></div>
      ${part("cards", old ? "Cards on Today" : "Widgets on Today", `${shown.length} of ${all.length} shown`, `<ul class="lf-order">${order.map((k, i) => `<li><label class="check"><input type="checkbox" data-life-card="${k}"${cardOn(k) ? " checked" : ""}><span>${LIFE_CARDS[k]}</span></label><span class="lf-tools">${move(k, -1, "up", i && cardOn(k))}${move(k, 1, "down", cardOn(k) && i < shown.length - 1)}</span></li>`).join("")}</ul>`)}
      ${part("targets", "Targets", `Sleep ${s.sleepMin} to ${s.sleepMax} hours, water ${s.water / 1000} litres, ${plural(s.read, "page")}`, `<div class="lf-nums">
        ${num("ls-sleepMin", "Sleep, at least", s.sleepMin, "hours", 'min="3" max="12" step="0.5"')}${num("ls-sleepMax", "Sleep, at most", s.sleepMax, "hours", 'min="3" max="14" step="0.5"')}
        ${num("ls-water", "Water a day", s.water / 1000, "litres", 'min="0.25" max="8" step="0.05"')}${num("ls-cup", "One glass", s.cup, "ml", 'min="50" max="2000" step="10"')}
        ${num("ls-read", "Reading a day", s.read, "pages", 'min="1" max="1000"')}${old ? `<label class="field"><span class="lab">Book</span><input class="input" id="ls-book" maxlength="60" value="${esc(books.find((x) => !x.done)?.title || "")}" placeholder="What you're reading"></label>` : ""}</div>`)}
      ${part("reps", "Repeating", reps.length ? `${reps.length} habits and plans` : "Habits and plans that come back", rows(reps.map((x) => row("life-edit", x, x.title, [repText(x.rep, x.date), x.time && fTime(x.time)].filter(Boolean).join(" · "), areaDot(x.area))), "Nothing repeats yet. Try “pilates every Mon Wed 8am”."), add(`life-add" data-k="habit`, "Habit"))}
      ${part("supps", "Supplements", supps.length ? `${supps.length} on your list` : "None yet", rows(supps.map((x) => row("life-supp-add", x, x.name, [x.demo && "Example", x.dose, SUPP_WHEN[x.when], x.time && fTime(x.time)].filter(Boolean).join(" · "))), "None yet."), `${add("life-supp-add", "Supplement")}<button type="button" class="btn small" data-act="life-doctor">${svg("file")}Doctor's note</button>`)}
      ${newer(plans, part("plans", "Workouts", plans.length ? plural(plans.length, "session") : "None yet", rows(plans.map((x) => row("os-plan", x, x.name, [x.demo && "Example", daysText(x.days), plural(x.ex.length, "exercise")].filter(Boolean).join(" · "))), "None yet."), add("os-plan", "Session")))}
      ${newer(books, part("books", "Books", books.length ? `${books.filter((x) => x.done).length} finished, ${books.filter((x) => !x.done).length} to read` : "None yet", rows([...books].sort((a, b) => (a.done ? 1 : 0) - (b.done ? 1 : 0) || b.done.localeCompare(a.done)).map((x) => row("os-book", x, x.title, [x.demo && "Example", x.author, x.done ? `finished ${fDate(x.done)}` : x.pages && `${bookPct(x)}%`].filter(Boolean).join(" · "))), "None yet."), add("os-book", "Book")))}
      ${newer(people, part("people", "People", people.length ? plural(people.length, "person", "people") : "None yet", rows(people.map((x) => row("os-person", x, x.name, [x.demo && "Example", x.rel, x.every && everyText(x.every)].filter(Boolean).join(" · "))), "None yet."), add("os-person", "Person")))}
      ${[["foods", "Food notes", "Food note"], ["sleepNotes", "Sleep notes", "Sleep note"]].map(([k, title, one]) => part(k, title, l[k].length ? plural(l[k].length, "note") : "None yet", rows(l[k].map((x) => row(`life-rule" data-k="${k}`, x, x.title, "")), "None yet."), add(`life-rule" data-k="${k}`, one))).join("")}`;
  }
  const paintPlanner = () => { const el = $("#set-planner"); if (el) keepFocus(el, () => paint(el, plannerHTML())); };

  /* ---------- Goals: the life wheel and the year's list ---------- */
  function lifeWheel() {
    const w = lifeOf().set.wheel, C = 100, R = 84, step = (2 * Math.PI) / AREAS.length;
    const at = (r, a) => `${(C + r * Math.sin(a)).toFixed(1)} ${(C - r * Math.cos(a)).toFixed(1)}`;
    const slice = (r, i) => `M${C} ${C}L${at(r, i * step)}A${r} ${r} 0 0 1 ${at(r, (i + 1) * step)}Z`;
    return `<svg class="lf-wheel" viewBox="0 0 200 200" role="img" aria-label="Life wheel. ${AREAS.map((a) => `${a.name} ${w[a.id] ? `${w[a.id]} of 10` : "not rated"}`).join(", ")}">
      ${[.25, .5, .75, 1].map((f) => `<circle cx="${C}" cy="${C}" r="${R * f}" class="grid"/>`).join("")}
      ${AREAS.map((a, i) => `<path d="${slice(R * Math.max(.04, w[a.id] / 10), i)}" class="a-${a.id}" data-tip="${a.name}: ${w[a.id] ? `${w[a.id]} of 10` : "not rated yet"}"/>`).join("")}
      ${AREAS.map((a, i) => { const m = (i + .5) * step; return `<text x="${(C + 94 * Math.sin(m)).toFixed(1)}" y="${(C - 94 * Math.cos(m)).toFixed(1)}">${w[a.id] || "–"}</text>`; }).join("")}</svg>`;
  }
  function goalsView() {
    const y = goalsYear(), l = lifeOf(), bal = balances(), list = areaGoals(y), years = [...new Set([y, lifeYear(), lifeYear() - 1, ...l.goals.map((g) => g.year)])].sort(), full = list.filter((g) => goalPct(g, bal) >= 100).length;
    return `${lifeHead(`What you want from ${y}`, list.length ? `${goalsPct(list, bal)}% of the way there, ${full} of ${plural(list.length, "goal")} done` : "", `${years.length > 1 ? `<span class="select-wrap"><select class="select" id="life-year" aria-label="Year">${opts(years.map((x) => [String(x), String(x)]), String(y))}</select>${svg("down")}</span>` : ""}<button type="button" class="btn small primary" data-act="life-goal">${svg("plus")}Goal</button>`)}
      ${list.length ? `<div class="os-goals full">${list.map((g) => goalCard2(g, bal, true)).join("")}</div>` : ""}
      <section class="lf-card lf-briefc"><p><b>Tell me everything you want from ${y}</b><span>Write it like a message to a friend. It's sorted into goals, habits and dates, and you check it before anything is saved.</span></p><button type="button" class="btn${list.length ? "" : " primary"}" data-act="life-brief">${svg("spark2")}${l.set.brief ? "Edit my brief" : "Write my brief"}</button></section>
      <section class="lf-card lf-wheelc"><header class="lf-ch"><h2>Life wheel</h2><span class="lf-note">How each part feels right now, out of 10</span></header><div class="lf-wheelg">${lifeWheel()}<div class="lf-rates">${AREAS.map((a) => `<label>${areaDot(a.id)}<span>${a.name}</span><input type="range" class="a-${a.id}" style="--v:${l.set.wheel[a.id]}" min="0" max="10" step="1" value="${l.set.wheel[a.id]}" data-wheel="${a.id}" aria-label="${a.name}, out of 10"><output>${l.set.wheel[a.id] || "–"}</output></label>`).join("")}</div></div></section>`;
  }

  /* ---------- Me: streaks, history and connections ---------- */
  const METRIC = {
    all: { name: "Whole day", v: (s) => s.all, text: (s) => `${s.all}%` }, sleep: { name: "Sleep", v: (s) => pctOf(s.sleep, lifeOf().set.sleepMin), text: (s) => (s.sleep ? fHours(s.sleep) : "Not logged") },
    water: { name: "Water", v: (s) => s.water.pct, text: (s) => plural(s.water.now, "glass", "glasses") }, read: { name: "Reading", v: (s) => pctOf(s.read, lifeOf().set.read), text: (s) => plural(s.read, "page") }, habits: { name: "Habits", v: (s) => s.habits.pct, text: (s) => `${s.habits.pct}%` },
  };
  function historyCard() {
    const M = METRIC[lf.metric], t = todayISO(), weeks = lfNarrow.matches ? 15 : 26, from = weekStart(addDays(t, -7 * (weeks - 1))), stats = statsByDay(), cells = [], months = [];
    for (let w = 0; w < weeks; w++) {
      const mon = addDays(from, w * 7), m = monthOf(mon);
      months.push(w === 0 || monthOf(addDays(mon, -7)) !== m ? `<span style="grid-column:${w + 1}">${w > weeks - 2 ? "" : fMon(m)}</span>` : "");
      for (let i = 0; i < 7; i++) { const d = addDays(mon, i); if (d > t) { cells.push(`<i class="off"></i>`); continue; } const s = stats(d), v = s.any ? M.v(s) : 0; cells.push(`<i class="h${!v ? 0 : v < 25 ? 1 : v < 50 ? 2 : v < 80 ? 3 : 4}" data-tip="${esc(`${fDay(d)}: ${s.any ? M.text(s) : "nothing logged"}`)}"></i>`); }
    }
    const avg = (n) => { const list = Array.from({ length: n }, (_, i) => addDays(t, -i)).filter((d) => lifeOf().days[d]).map(stats); return list.length ? `${Math.round(avgOf(list.map(M.v)))}%` : "–"; };
    const rows = Object.values(METRIC).map((m) => { const c = (n) => { const list = Array.from({ length: n }, (_, i) => addDays(t, -i)).filter((d) => lifeOf().days[d]).map(stats); return list.length ? `${Math.round(avgOf(list.map(m.v)))}%` : "–"; }; return `<tr><td>${m.name}</td><td>${c(7)}</td><td>${c(30)}</td><td>${c(90)}</td></tr>`; }).join("");
    return `<section class="lf-card"><header class="lf-ch"><h2>History</h2><span class="lf-note">${M.name}: ${avg(7)} this week, ${avg(30)} over 30 days</span></header>
      <div class="chips lf-metrics" role="group" aria-label="What to show">${Object.entries(METRIC).map(([k, m]) => `<button type="button" class="chip small" data-act="life-metric" data-k="${k}" aria-pressed="${lf.metric === k}">${m.name}</button>`).join("")}</div>
      <div class="lf-heat" style="--w:${weeks}" role="img" aria-label="${M.name} for the last ${weeks} weeks, one square a day"><div class="lf-hm">${months.join("")}</div><div class="lf-hc">${cells.join("")}</div></div>
      <p class="lf-key" aria-hidden="true">Less<i class="h0"></i><i class="h1"></i><i class="h2"></i><i class="h3"></i><i class="h4"></i>More</p>
      <details class="tbl"><summary>Averages as a table</summary><div class="tbl-wrap"><table><thead><tr><th>Of your goal</th><th>7 days</th><th>30 days</th><th>90 days</th></tr></thead><tbody>${rows}</tbody></table></div></details></section>`;
  }
  function meView() {
    const l = lifeOf(), run = streaks();
    return `${lifeHead(l.set.name ? `Hi, ${esc(l.set.name)}` : "Me", "Your streaks, history and connections")}
      <section class="lf-card"><label class="field"><span class="lab">Your name</span><input class="input" id="ls-name" maxlength="24" autocomplete="given-name" value="${esc(l.set.name)}" placeholder="Shown on the planner"></label></section>
      <section class="lf-card"><header class="lf-ch"><h2>Streaks</h2><span class="lf-note">Days in a row</span></header><ul class="lf-streaks">${Object.entries(STREAKS).map(([k, S]) => `<li>${svg("flame")}<b>${run[k].now}</b><span>${S.label}<small>Best ${run[k].best} · ${S.what}</small></span></li>`).join("")}</ul></section>
      ${historyCard()}${accountCard()}${connectCard()}`;
  }

  /* ---------- drawing it ---------- */
  /* Redrawing keeps the button or box someone was on, and what they were typing. */
  function keepFocus(el, draw) {
    const a = document.activeElement, box = a?.id === "life-text" ? [a.selectionStart, a.selectionEnd] : null;
    const key = !a || a === document.body || !el.contains(a) ? "" : a.id ? `#${CSS.escape(a.id)}` : a.dataset.act ? `[data-act="${a.dataset.act}"]${["id", "k", "d", "by"].map((x) => (a.dataset[x] === undefined ? "" : `[data-${x}="${CSS.escape(a.dataset[x])}"]`)).join("")}` : a.getAttribute("href") ? `a[href="${a.getAttribute("href")}"]` : a.dataset.wheel ? `[data-wheel="${a.dataset.wheel}"]` : a.dataset.lifeCard ? `[data-life-card="${a.dataset.lifeCard}"]` : "";
    draw();
    if (key) { const f = $(key, el); f?.focus({ preventScroll: true }); if (box && f) f.setSelectionRange(box[0], box[1]); }
  }
  const LIFE_VIEW = { today: () => todayView(lf.day), week: weekView, people: peopleView, notes: notesView, coaches: coachesView, goals: goalsView, me: meView };
  function renderLife() {
    const el = $("#view-life"), tab = lifeTab(), old = isKaizen();
    if (lf.tab !== tab) { lf.tab = tab; lf.answer = null; lf.sorted = null; window.scrollTo(0, 0); }
    keepFocus(el, () => { paint(el, old ? CLASSIC.page(tab) : `<div class="lf dash wrap" data-tab="${tab}">${LIFE_VIEW[tab]()}</div>`); growBox(); });
    if (old) CLASSIC.watch();
    const bars = $$("[data-p]", el).filter((x) => x.style.getPropertyValue("--p") !== x.dataset.p);
    if (bars.length) { void el.offsetWidth; bars.forEach((x) => x.style.setProperty("--p", x.dataset.p)); }
    if (!old && tab === "today") rollPct();
  }
  /* The typing box grows with the text, where the browser doesn't do that by itself. */
  const selfGrow = !!window.CSS?.supports?.("field-sizing", "content");
  function growBox() { const t = selfGrow ? null : $("#life-text"); if (t) { t.style.height = "auto"; t.style.height = Math.min(220, t.scrollHeight) + "px"; } }
  /* One card's numbers, updated in place while + or − is held down. */
  function patchCard(k) {
    const swap = (cur, html) => { if (!cur) return; const box = document.createElement("template"); box.innerHTML = html; const next = $$("[data-live]", box.content); $$("[data-live]", cur).forEach((o, i) => { const n = next[i]; if (!n) return; o.innerHTML = n.innerHTML; if (n.dataset.p) { o.dataset.p = n.dataset.p; o.style.setProperty("--p", n.dataset.p); } if (n.hasAttribute("aria-label")) o.setAttribute("aria-label", n.getAttribute("aria-label")); }); };
    swap($("#lf-" + k), (isKaizen() ? CLASSIC.card : ROUTINE)[k](lf.day));
  }
