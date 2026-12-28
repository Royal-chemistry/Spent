  /* ================= life planner: the page ================= */
  /* Three columns: the menu, your day, and the brain dump with the day's rings. On phones they stack into one. */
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
    flame: '<path d="M12.4 3.5c.3 3.6 4.4 5.2 4.4 10a4.8 4.8 0 0 1-9.6 0c0-2.2 1-3.4 2.1-4.6.3 1.5 1 2.2 1.9 2.4-.6-3 .4-5.6 1.2-7.8z"/>',
  });
  const LIFE_TABS = [["today", "Today", "sun"], ["week", "My week", "calendar"], ["notes", "Notes", "note"], ["coaches", "Coaches", "coach"], ["goals", "Goals", "target"], ["me", "Me", "person"]];
  const CARD_ORDER = ["sleep", "water", "supps", "food", "read", "cycle"];
  const lifeHref = (k) => "#life" + (k === "today" ? "" : "/" + k);
  /* The app's one menu: down the left on a laptop, along the bottom on a phone. The whole money tracker is one item in it. */
  const MENU = LIFE_TABS.map(([k, l, ic]) => [lifeHref(k), "life/" + k, l, ic]);
  MENU.splice(2, 0, ["#home", "money", "Money", "coins"]);
  const menuLinks = MENU.map(([href, k, l, ic]) => `<a href="${href}" data-view="${k}"><i data-icon="${ic}"></i><span>${l}</span></a>`).join("");
  $("#menu").innerHTML = `<a class="lf-logo" href="#life"></a><div class="lf-menu">${menuLinks}</div>`;
  $("#life-tabs").innerHTML = menuLinks;
  const paintMenu = () => paint($(".lf-logo"), `${esc(lifeOf().set.name || "Kaizen")} <i>Planner</i>`);
  const lf = { tab: "", day: todayISO(), metric: "all", pct: {}, draft: "", heard: "", voice: "idle", daily: false, open: new Set() };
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
  function goalNow(g, bal) { const a = g.acct && acctById(g.acct); return a ? { now: Math.max(0, bal.get(a.id) || 0), target: a.target || g.target } : { now: g.now, target: g.target }; }
  function goalPct(g, bal = balances()) { const v = goalNow(g, bal); return g.done ? 100 : v.target ? pctOf(v.now, v.target) : 0; }
  const areaGoals = (y, a) => lifeOf().goals.filter((g) => g.year === y && (!a || g.area === a));
  const goalsPct = (list, bal = balances()) => (list.length ? Math.round(sum(list.map((g) => goalPct(g, bal))) / list.length) : 0);

  const lifeHead = (title, text, tools = "") => `<header class="lf-head"><div><h1>${title}</h1>${text ? `<p>${text}</p>` : ""}</div>${tools ? `<div class="lf-tools">${tools}</div>` : ""}</header>`;

  /* ---------- Today: week strip and what's next ---------- */
  function weekStrip(d) {
    const from = weekStart(d), t = todayISO();
    return `<div class="lf-week" role="group" aria-label="Choose a day"><button type="button" class="lf-arrow" data-act="life-go" data-d="${addDays(d, -7)}" aria-label="Week before">${svg("left")}</button>
      ${Array.from({ length: 7 }, (_, i) => { const x = addDays(from, i), n = dayPlan(x).length; return `<button type="button" class="lf-wd${x === t ? " today" : ""}" data-act="life-go" data-d="${x}" aria-pressed="${x === d}" aria-label="${esc(`${df({ weekday: "long", day: "numeric", month: "long" }).format(parseISO(x))}${x === t ? ", today" : ""}, ${n ? plural(n, "thing") + " planned" : "nothing planned"}`)}"><span>${DAY_SHORT[parseISO(x).getDay()]}</span><b>${Number(x.slice(8))}</b><i class="${n ? "has" : ""}"></i></button>`; }).join("")}
      <button type="button" class="lf-arrow" data-act="life-go" data-d="${addDays(d, 7)}" aria-label="Week after">${svg("right")}</button></div>`;
  }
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

  /* ---------- Today: the timeline ---------- */
  function itemMeta(x) {
    const it = x.it;
    return [x.late && `Left over from ${fDay(x.day)}`, it.mins && minsText(it.mins), it.note || (it.area && areaById(it.area).name), it.src === "google" && "Google Calendar"].filter(Boolean).join(" · ");
  }
  function dayRow(x, d) {
    const it = x.it, meta = itemMeta(x);
    return `<li class="lf-item${x.done ? " done" : ""}"><span class="lf-time">${x.time ? fTime(x.time) : ""}</span>${areaDot(it.area)}<button type="button" class="lf-what" data-act="life-edit" data-id="${esc(it.id)}" data-d="${d}"><b>${esc(it.title)}</b>${meta ? `<small>${esc(meta)}</small>` : ""}</button><button type="button" class="lf-tick" role="checkbox" aria-checked="${x.done}" data-act="life-tick" data-id="${esc(it.id)}" data-d="${d}" aria-label="${esc(it.title)}">${svg("check")}</button></li>`;
  }
  const billRow = (r) => `<li class="lf-item"><span class="lf-time"></span><i class="lf-dot a-money" aria-hidden="true"></i><a class="lf-what" href="#recurring"><b>${esc(r.name)}</b><small>${r.kind === "income" ? "Money coming in" : "Due"} · ${esc(money(r.amount))} · from Money</small></a><span class="lf-go" aria-hidden="true">${svg("right")}</span></li>`;
  function dayCard(d) {
    const plan = dayPlan(d), bills = dayBills(d), t = todayISO();
    const groups = [["m", "Morning"], ["a", "Afternoon"], ["e", "Evening"], ["", "Any time"]].map(([p, l]) => { const rows = plan.filter((x) => x.part === p).map((x) => dayRow(x, d)).join("") + (p ? "" : bills.map(billRow).join("")); return rows ? `<h3>${l}</h3><ul>${rows}</ul>` : ""; }).join("");
    return `<section class="lf-card lf-day" aria-label="The plan for ${esc(fDay(d))}"><header class="lf-ch"><h2>${d === t ? "Your day" : `Your ${df({ weekday: "long" }).format(parseISO(d))}`}</h2><span class="lf-tools"><button type="button" class="lf-round" data-act="life-add" data-d="${d}" aria-label="Add to this day" data-tip="Add">${svg("plus")}</button><button type="button" class="lf-round" data-act="life-shift" data-d="${d}" aria-label="Move or edit things" aria-haspopup="menu" data-tip="Move or edit">${svg("shift")}</button></span></header>
      ${groups || `<p class="lf-none">Nothing planned${d === t ? " yet. Tell me what's on your mind, or tap + to add something." : "."}</p>`}</section>`;
  }

  /* ---------- Today: money ---------- */
  /* The same numbers as Money › Overview, next to the day they belong to. */
  function moneyCard(d) {
    const t = todayISO(), now = d === t, list = state.entries.filter((e) => e.date === d), day = totals(list), n = list.filter((e) => e.type === "expense").length;
    if (d > t) return "";
    const m = monthOf(t), S = safeToSpend(t), budget = S.cap, spent = S.spent, up = upcoming(), next = now && (up.find((x) => x.r.kind !== "income") || up[0]);
    if (now && !state.entries.length && !budget && !next) return `<section class="lf-card lf-gbar"><p><b>Your money, too</b><span>Add what you spend, and what's left for each day shows up here.</span></p><button type="button" class="btn small primary" data-act="add-entry" data-d="${d}">Add</button></section>`;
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
    return `<section class="lf-card lf-money" aria-label="Money ${now ? "today" : `on ${esc(fDay(d))}`}"><header class="lf-ch"><h2>${now ? "Money today" : `Money on ${df({ weekday: "long" }).format(parseISO(d))}`}</h2><span class="lf-tools"><button type="button" class="lf-round" data-act="add-entry" data-d="${d}" aria-label="Add a money entry" data-tip="Add">${svg("plus")}</button><a class="lf-round" href="#home" aria-label="Open Money" data-tip="Open Money">${svg("right")}</a></span></header><div class="lf-mt">${tiles.join("")}</div>${bar}</section>`;
  }

  /* ---------- Today: goals bar and energy and focus ---------- */
  function goalsBar() {
    const y = goalsYear(), list = areaGoals(y);
    if (!list.length) return `<section class="lf-card lf-gbar"><p><b>What do you want from ${y}?</b><span>Write it all down once. It becomes goals, habits and dates you can edit.</span></p><button type="button" class="btn small primary" data-act="life-brief">Tell me</button></section>`;
    const n = goalsPct(list);
    return `<a class="lf-card lf-gbar" href="#life/goals"><p><b>${y} goals</b><span>${list.filter((g) => goalPct(g) >= 100).length} of ${list.length} done</span></p>${lifeBar("goals", n, `${y} goals`)}<strong>${n}%</strong></a>`;
  }
  const slotNow = () => Math.max(0, Math.min(MIND_SLOTS - 1, Math.floor((new Date().getHours() - 6) / 2)));
  const slotText = (i) => `${fTime(clock(6 + i * 2))} to ${fTime(clock(8 + i * 2))}`;
  function mindCard(d) {
    const log = dayLog(d);
    const chart = (k, name) => {
      const a = log[k] || Array(MIND_SLOTS).fill(0), set = a.filter(Boolean), avg = set.length ? (sum(set) / set.length).toFixed(1) : "";
      return `<div class="lf-mind m-${k}"><p><b>${name}</b><span>${avg ? `${avg} of 5 on average` : "Tap a block to log it"}</span></p><div class="lf-blocks" role="group" aria-label="${name} through the day">${a.map((v, i) => `<div class="lf-colm${d === todayISO() && i === slotNow() ? " now" : ""}" role="slider" tabindex="0" aria-label="${name}, ${slotText(i)}" aria-valuemin="0" aria-valuemax="${MIND_MAX}" aria-valuenow="${v}" aria-valuetext="${v ? `${v} of 5` : "Not logged"}" data-act="life-mind" data-id="${k}" data-k="${i}" data-d="${d}">${Array.from({ length: MIND_MAX }, (_, j) => `<i data-v="${MIND_MAX - j}" class="${v >= MIND_MAX - j ? "on" : ""}"></i>`).join("")}<span>${fTime(clock(6 + i * 2)).replace(/:00| [ap]m/g, "")}</span></div>`).join("")}</div></div>`;
    };
    const both = (log.en || log.fo) && Array.from({ length: MIND_SLOTS }, (_, i) => (log.en?.[i] || 0) + (log.fo?.[i] || 0)), top = both ? both.indexOf(Math.max(...both)) : -1;
    return `<section class="lf-card" aria-label="Energy and focus"><header class="lf-ch"><h2>${d === todayISO() ? "My mind today" : "My mind"}</h2>${top >= 0 ? `<span class="lf-note">Best time: ${slotText(top)}</span>` : ""}</header><div class="lf-minds">${chart("en", "Energy")}${chart("fo", "Focus")}</div></section>`;
  }

  /* ---------- Today: routine cards ---------- */
  const cardHead = (k, icon, ring) => `<header class="lf-rh"><span class="lf-ico">${svg(icon)}</span><h3>${LIFE_CARDS[k]}</h3>${ring}<button type="button" class="lf-dotsb" data-act="life-card" data-k="${k}" aria-label="${LIFE_CARDS[k]} options" aria-haspopup="menu">${svg("more")}</button></header>`;
  const stepper = (k, what, by = "") => `<span class="lf-step"><button type="button" class="lf-round" data-hold="${k}" data-by="-1" aria-label="Less ${what}${by}">−</button><button type="button" class="lf-round plus" data-hold="${k}" data-by="1" aria-label="More ${what}${by}">+</button></span>`;
  const checkRow = (act, id, on, title, sub) => `<li><button type="button" class="lf-check" role="checkbox" aria-checked="${on}" data-act="${act}" data-id="${esc(id)}"><span class="lf-tick" aria-hidden="true">${svg("check")}</span><span><b>${esc(title)}</b>${sub ? `<small>${esc(sub)}</small>` : ""}</span></button></li>`;
  const ROUTINE = {
    sleep(d) {
      const l = lifeOf(), log = dayLog(d), s = sleepScore(log.sl || 0), lo = l.set.sleepMin, hi = l.set.sleepMax;
      return `${cardHead("sleep", "moon", pctRing("sleep", s.pct, "Sleep"))}
        <div class="lf-row"><p class="lf-big" data-live>${log.sl ? fHours(log.sl).replace(" h", "") : "0:00"}<small>h</small><em>${s.text}</em></p>${stepper("sleep", "sleep", ", 15 minutes")}</div>
        <p class="lf-sub">Goal ${lo} to ${hi} hours a night</p>
        <div class="lf-times"><label>In bed<input type="time" id="life-bed" data-d="${d}" value="${log.bed || ""}"></label><label>Up at<input type="time" id="life-up" data-d="${d}" value="${log.up || ""}"></label></div>
        <ul class="lf-tips">${l.sleepNotes.map((n) => `<li><button type="button" data-act="life-rule" data-k="sleepNotes" data-id="${esc(n.id)}">${esc(n.title)}</button></li>`).join("")}<li><button type="button" class="add" data-act="life-rule" data-k="sleepNotes">${svg("plus")}Sleep note</button></li></ul>`;
    },
    water(d) {
      const l = lifeOf(), n = dayLog(d).w || 0, g = cupsGoal(), p = pctOf(n, g);
      return `<span class="lf-fill" data-live aria-hidden="true" ${glide("fill", p)}><i></i></span>${cardHead("water", "drop", pctRing("water", p, "Water"))}
        <div class="lf-row"><p class="lf-big" data-live>${n}<small>of ${plural(g, "glass", "glasses")}</small><em>${litres(n * l.set.cup).replace(" L", "")} of ${litres(l.set.water)}</em></p>${stepper("water", "water")}</div>
        <div class="lf-cups" data-live role="group" aria-label="Glasses">${Array.from({ length: Math.min(12, Math.max(g, n)) }, (_, i) => `<button type="button" data-act="life-cup" data-k="${i + 1}" class="${i < n ? "on" : ""}" aria-label="${plural(i + 1, "glass", "glasses")}" aria-pressed="${i < n}">${svg("glass")}</button>`).join("")}</div>`;
    },
    supps(d) {
      const l = lifeOf(), log = dayLog(d), done = l.supps.filter((s) => log.sp?.[s.id]).length;
      return `${cardHead("supps", "pill", pctRing("supps", pctOf(done, l.supps.length), "Supplements"))}
        ${l.supps.length ? `<ul class="lf-checks">${l.supps.map((s) => checkRow("life-supp", s.id, !!log.sp?.[s.id], s.name, [s.dose, SUPP_WHEN[s.when]].filter(Boolean).join(" · "))).join("")}</ul>` : `<p class="lf-none">Add what you take and tick it off each day.</p>`}
        <div class="lf-links"><button type="button" data-act="life-supp-add">${svg("plus")}Add one</button><button type="button" data-act="life-doctor">${svg("file")}Add from my doctor's note</button></div>`;
    },
    food(d) {
      const l = lifeOf(), log = dayLog(d), done = l.foods.filter((s) => log.fd?.[s.id]).length;
      return `${cardHead("food", "leaf", pctRing("food", pctOf(done, l.foods.length), "Food notes"))}
        ${l.foods.length ? `<ul class="lf-checks">${l.foods.map((s) => checkRow("life-food", s.id, !!log.fd?.[s.id], s.title, "")).join("")}</ul>` : `<p class="lf-none">Small rules that help, like “veggies with lunch”.</p>`}
        <p class="lf-sub">Water target: ${litres(l.set.water)} a day</p>
        <div class="lf-links"><button type="button" data-act="life-rule" data-k="foods">${svg("plus")}Food note</button><button type="button" data-act="settings" data-k="targets">Change targets</button></div>`;
    },
    read(d) {
      const l = lifeOf(), n = dayLog(d).rd || 0, g = l.set.read;
      return `${cardHead("read", "education", pctRing("read", pctOf(n, g), "Reading"))}
        <div class="lf-row"><p class="lf-big" data-live>${n}<small>of ${plural(g, "page")}</small><em>${n >= g ? "Goal reached" : `${plural(g - n, "page")} to go`}</em></p>${stepper("read", "pages")}</div>
        ${l.set.book ? `<p class="lf-sub">Reading “${esc(l.set.book)}”</p>` : ""}<p class="lf-sub quiet">Hold + to count up faster</p>`;
    },
    cycle(d) {
      const l = lifeOf(), c = cycleInfo(d), on = l.cycle.starts.includes(d);
      const strip = c.last ? `<div class="lf-cyc" aria-hidden="true">${Array.from({ length: c.len }, (_, i) => `<i class="${i < l.cycle.days ? "p" : ""}${i + 1 === c.day ? " now" : ""}"></i>`).join("")}</div>` : "";
      return `${cardHead("cycle", "cycle", pctRing("cycle", c.last ? c.pct : 0, "Cycle"))}
        ${c.last ? `<p class="lf-big">Day ${c.day}<small>of about ${c.len}</small></p>${strip}<p class="lf-sub">${c.left > 0 ? `Next period around ${fDate(c.next)}, in ${plural(c.left, "day")}` : c.left === 0 ? "Next period expected around today" : `Expected ${plural(-c.left, "day")} ago`}</p>` : `<p class="lf-none">Log the first day of a period to see where you are and when the next one is likely.</p>`}
        <div class="lf-links">${d <= todayISO() ? `<button type="button" data-act="life-period" data-d="${d}">${svg(on ? "undo" : "plus")}${on ? "Remove this start" : d === todayISO() ? "Period started today" : `Started on ${fDate(d)}`}</button>` : ""}<button type="button" data-act="life-cycle">Dates</button></div>
        <p class="lf-fine">An estimate from the dates you log. Not for birth control or medical decisions.</p>`;
    },
  };
  const cardsShown = () => { const o = lifeOf().set.order; return [...o, ...CARD_ORDER.filter((k) => !o.includes(k))].filter(cardOn); };
  function routineCards(d) {
    const off = CARD_ORDER.filter((k) => !cardOn(k));
    return `<section class="lf-routines" aria-label="Daily routines"><h2 class="sr">Daily routines</h2>${cardsShown().map((k) => `<section class="lf-card lf-r r-${k}" id="lf-${k}" aria-label="${LIFE_CARDS[k]}">${ROUTINE[k](d)}</section>`).join("")}
      ${off.length ? `<p class="lf-more">${off.map((k) => `<button type="button" class="chip" data-act="life-show" data-k="${k}">${svg("plus")}${LIFE_CARDS[k]}</button>`).join("")}</p>` : ""}</section>`;
  }

  /* ---------- the right column: brain dump and rings ---------- */
  const DUMP_IDEAS = ["dentist Tue 4pm", "spent 250 on lunch", "slept 7 hours", "mom's birthday Dec 20", "pilates every Mon Wed 8am", "buy milk and call the bank"];
  const DUMP_HINT = "Say it all in one go. Days, times, repeats and money are picked out for you.";
  function dumpCard() {
    const talk = canTalk();
    return `<section class="lf-card lf-dump" aria-label="Tell me your day" data-voice="${lf.voice}">
      ${talk ? `<button type="button" class="lf-orb" data-act="life-talk" aria-label="${lf.voice === "idle" ? "Talk instead of typing" : "Stop listening"}"><i></i></button>` : `<span class="lf-orb" aria-hidden="true"><i></i></span>`}
      <div class="lf-dt"><h2>Tell me your day</h2><button type="button" class="linkish" data-act="life-help">What can I say?</button></div>
      <form class="lf-say" id="life-form" autocomplete="off"><label class="sr" for="life-text">Tell me your day</label><textarea id="life-text" rows="1" maxlength="6000" placeholder="Or type it here" aria-describedby="life-heard" enterkeyhint="send">${esc(lf.draft)}</textarea>${sendBtn()}</form>
      <p class="lf-heard" id="life-heard" aria-live="polite">${esc(lf.heard || DUMP_HINT)}</p>
      <div class="lf-ideas" aria-label="Examples">${DUMP_IDEAS.map((s) => `<button type="button" class="chip small" data-act="life-idea" data-k="${esc(s)}">${esc(s)}</button>`).join("")}</div></section>`;
  }
  /* The round button sends what's typed; with nothing typed it's the microphone. */
  function sendBtn() {
    const live = lf.voice !== "idle", mic = canTalk() && !lf.draft.trim();
    return live ? `<button type="button" class="lf-send live" data-act="life-talk" aria-label="Stop listening">${svg("pause")}</button>` : mic ? `<button type="button" class="lf-send" data-act="life-talk" aria-label="Talk">${svg("mic")}</button>` : `<button type="submit" class="lf-send" aria-label="Send">${svg("send")}</button>`;
  }
  function dotRings(rows) {
    const R = [52, 41, 30], N = [44, 34, 24];
    return rows.map((r, i) => { const on = r.pct ? Math.max(1, Math.round((r.pct / 100) * N[i])) : 0; return Array.from({ length: N[i] }, (_, k) => { const a = (k / N[i]) * 2 * Math.PI - Math.PI / 2; return `<circle cx="${(60 + R[i] * Math.cos(a)).toFixed(1)}" cy="${(60 + R[i] * Math.sin(a)).toFixed(1)}" r="2.2" class="k${i}${k < on ? " on" : ""}"/>`; }).join(""); }).join("");
  }
  function ringsCard(d) {
    const s = dayStats(d), run = streaks().all;
    const rows = [{ name: "Day plan", pct: s.plan.pct, text: s.plan.total ? `${s.plan.done} of ${s.plan.total} done` : "Nothing planned" }, { name: "Water", pct: s.water.pct, text: `${s.water.now} of ${plural(s.water.goal, "glass", "glasses")}` }, { name: "Habits", pct: s.habits.pct, text: s.habits.total ? `${s.habits.done} of ${s.habits.total} done` : "None yet" }];
    return `<section class="lf-card lf-rings" id="lf-rings" aria-label="Day rings"><h2 class="sr">Day rings</h2><svg viewBox="0 0 120 120" role="img" aria-label="${s.all}% of ${d === todayISO() ? "today" : esc(fDay(d))} done">${dotRings(rows)}<text x="60" y="60">${s.all}%</text></svg>
      <dl>${rows.map((r, i) => `<div><dt><i class="k${i}" aria-hidden="true"></i>${r.name}</dt><dd>${r.text} · <b>${r.pct}%</b></dd></div>`).join("")}</dl>
      ${run.now > 1 ? `<a class="lf-streak" href="#life/me">${svg("flame")}${run.now}-day streak</a>` : ""}</section>`;
  }

  /* ---------- My week ---------- */
  function weekEvent(x, d) {
    return `<li><button type="button" class="lf-ev a-${x.it.area || "none"}${x.done ? " done" : ""}" data-act="life-edit" data-id="${esc(x.id)}" data-d="${d}">${x.time ? `<time>${fTime(x.time)}</time>` : ""}<span>${esc(x.it.title)}</span></button></li>`;
  }
  function weekView() {
    const from = weekStart(lf.day), to = addDays(from, 6), t = todayISO(), daily = lifeOf().items.filter((x) => x.rep?.f === "day" && x.rep.n === 1 && x.date <= to && !(x.rep.until && x.rep.until < from)).sort((a, b) => (a.time || "99").localeCompare(b.time || "99"));
    const col = (d) => {
      const list = dayPlan(d).filter((x) => lf.daily || !(x.it.rep?.f === "day" && x.it.rep.n === 1)), bills = dayBills(d);
      return `<section class="lf-col${d === t ? " today" : ""}" aria-label="${esc(fDay(d))}"><h2><span>${DAY_SHORT[parseISO(d).getDay()]}</span><b>${Number(d.slice(8))}</b></h2><ul>${list.map((x) => weekEvent(x, d)).join("")}${bills.map((r) => `<li><a class="lf-ev a-money due" href="#recurring"><time>${r.kind === "income" ? "In" : "Due"}</time><span>${esc(r.name)}</span></a></li>`).join("")}</ul><button type="button" class="lf-addb" data-act="life-add" data-d="${d}" aria-label="Add to ${esc(fDay(d))}">${svg("plus")}</button></section>`;
    };
    const days = Array.from({ length: 7 }, (_, i) => addDays(from, i)), past = days.filter((d) => d <= t).map((d) => dayStats(d)), slept = past.map((s) => s.sleep).filter(Boolean);
    const tools = `<button type="button" class="lf-round" data-act="life-go" data-d="${addDays(lf.day, -7)}" aria-label="Week before">${svg("left")}</button>${from !== weekStart(t) ? `<button type="button" class="btn small" data-act="life-go" data-d="${t}">This week</button>` : ""}<button type="button" class="lf-round" data-act="life-go" data-d="${addDays(lf.day, 7)}" aria-label="Week after">${svg("right")}</button>`;
    return `${lifeHead("My week", `${fDate(from)} to ${fDate(to)}`, tools)}
      ${daily.length ? `<div class="lf-card lf-every"><p><b>Every day</b>${daily.map((x) => `<button type="button" class="chip small" data-act="life-edit" data-id="${esc(x.id)}" data-d="${lf.day}">${areaDot(x.area)}${x.time ? `${fTime(x.time)} ` : ""}${esc(x.title)}</button>`).join("")}</p><button type="button" class="linkish" data-act="life-daily" aria-pressed="${lf.daily}">${lf.daily ? "Hide in each day" : "Show in each day"}</button></div>` : ""}
      <div class="lf-cal">${days.map(col).join("")}</div>
      ${past.length ? `<dl class="lf-card lf-sofar"><div><dt>Plan done</dt><dd>${sum(past.map((s) => s.plan.done))} of ${sum(past.map((s) => s.plan.total))}</dd></div><div><dt>Average sleep</dt><dd>${slept.length ? fHours(sum(slept) / slept.length) : "Not logged"}</dd></div><div><dt>Average water</dt><dd>${Math.round(sum(past.map((s) => s.water.pct)) / past.length)}%</dd></div><div><dt>Pages read</dt><dd>${sum(past.map((s) => s.read))}</dd></div></dl>` : ""}`;
  }

  /* ---------- Notes ---------- */
  function notesView() {
    const l = lifeOf(), list = [...l.notes].sort((a, b) => b.date.localeCompare(a.date));
    return `${lifeHead("Notes", "Thoughts, ideas and anything that isn't a plan yet", `<button type="button" class="btn small primary" data-act="life-note">${svg("plus")}Note</button>`)}
      ${list.length ? `<ul class="lf-notes">${list.map((n) => `<li class="lf-card"><button type="button" data-act="life-note" data-id="${esc(n.id)}"><span>${esc(n.text)}</span><small>${areaDot(n.area)}${esc(relDay(n.date))}${n.area ? ` · ${areaById(n.area).name}` : ""}</small></button></li>`).join("")}</ul>` : `<div class="empty"><h3>No notes yet</h3><p>Start a line with “note:” or “idea:” in the brain dump and it lands here.</p></div>`}`;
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
      if (l.supps.length && days.length >= 3) { const p = Math.round(avgOf(days.map((x) => pctOf(l.supps.filter((s) => x.log.sp?.[s.id]).length, l.supps.length)))); out.push(`You took ${p}% of your supplements over the last ${plural(days.length, "logged day")}.`); }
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
    const l = lifeOf(), s = l.set, shown = cardsShown(), order = [...shown, ...CARD_ORDER.filter((k) => !cardOn(k))], t = todayISO();
    const part = (k, title, note, body, buttons = "") => `<details class="set-part" data-part="${k}"${lf.open.has(k) ? " open" : ""}><summary><span>${title}<small>${esc(note)}</small></span>${svg("down")}</summary><div>${body}${buttons ? `<div class="row-btns">${buttons}</div>` : ""}</div></details>`;
    const num = (id, label, v, unit, extra = "") => `<label class="field"><span class="lab">${label}</span><span class="lf-num"><input class="input" id="${id}" type="number" inputmode="decimal" value="${v}" ${extra}><span>${unit}</span></span></label>`;
    const move = (k, by, word, on) => `<button type="button" class="icon-btn sm" data-act="life-order" data-k="${k}" data-by="${by}" aria-label="Move ${LIFE_CARDS[k]} ${word}"${on ? "" : " disabled"}>${svg(word)}</button>`;
    const rows = (list, none) => (list.length ? `<ul class="lf-rows">${list.join("")}</ul>` : `<p class="lf-none">${none}</p>`);
    const row = (act, x, title, note, lead = "") => `<li><button type="button" data-act="${act}" data-id="${esc(x.id)}">${lead}<span><b>${esc(title)}</b>${note ? `<small>${esc(note)}</small>` : ""}</span>${svg("right")}</button></li>`;
    const add = (act, label) => `<button type="button" class="btn small" data-act="${act}">${svg("plus")}${label}</button>`;
    const reps = l.items.filter((x) => x.rep && !(x.rep.until && x.rep.until < t)).sort((a, b) => (a.time || "99").localeCompare(b.time || "99"));
    return `<h3>Planner</h3>
      <div class="set-line"><span>Clock</span><div class="seg" role="group" aria-label="Clock">${[["24", "16:00"], ["12", "4 pm"]].map(([k, x]) => `<button type="button" data-act="life-clock" data-k="${k}" aria-pressed="${s.h12 === (k === "12")}">${x}</button>`).join("")}</div></div>
      ${part("cards", "Cards on Today", `${shown.length} of ${CARD_ORDER.length} shown`, `<ul class="lf-order">${order.map((k, i) => `<li><label class="check"><input type="checkbox" data-life-card="${k}"${cardOn(k) ? " checked" : ""}><span>${LIFE_CARDS[k]}</span></label><span class="lf-tools">${move(k, -1, "up", i && cardOn(k))}${move(k, 1, "down", cardOn(k) && i < shown.length - 1)}</span></li>`).join("")}</ul>`)}
      ${part("targets", "Targets", `Sleep ${s.sleepMin} to ${s.sleepMax} hours, water ${s.water / 1000} litres, ${plural(s.read, "page")}`, `<div class="lf-nums">
        ${num("ls-sleepMin", "Sleep, at least", s.sleepMin, "hours", 'min="3" max="12" step="0.5"')}${num("ls-sleepMax", "Sleep, at most", s.sleepMax, "hours", 'min="3" max="14" step="0.5"')}
        ${num("ls-water", "Water a day", s.water / 1000, "litres", 'min="0.25" max="8" step="0.05"')}${num("ls-cup", "One glass", s.cup, "ml", 'min="50" max="2000" step="10"')}
        ${num("ls-read", "Reading a day", s.read, "pages", 'min="1" max="1000"')}<label class="field"><span class="lab">Book</span><input class="input" id="ls-book" maxlength="60" value="${esc(s.book)}" placeholder="What you're reading"></label></div>`)}
      ${part("reps", "Repeating", reps.length ? `${reps.length} habits and plans` : "Habits and plans that come back", rows(reps.map((x) => row("life-edit", x, x.title, [repText(x.rep, x.date), x.time && fTime(x.time)].filter(Boolean).join(" · "), areaDot(x.area))), "Nothing repeats yet. Try “pilates every Mon Wed 8am”."), add(`life-add" data-k="habit`, "Habit"))}
      ${part("supps", "Supplements", l.supps.length ? `${l.supps.length} on your list` : "None yet", rows(l.supps.map((x) => row("life-supp-add", x, x.name, [x.dose, SUPP_WHEN[x.when]].filter(Boolean).join(" · "))), "None yet."), `${add("life-supp-add", "Supplement")}<button type="button" class="btn small" data-act="life-doctor">${svg("file")}Doctor's note</button>`)}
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
  function goalRow(g, bal) {
    const v = goalNow(g, bal), n = goalPct(g, bal), cash = g.unit === "money", show = (x) => (cash ? W(x) : x.toLocaleString(LOCALE));
    const sub = v.target ? `${show(v.now)} of ${show(v.target)}${cash ? "" : ` ${g.unit}`}${g.acct ? " · from your savings goal" : ""}` : g.done ? "Done" : "Tick it when it's done";
    return `<li class="lf-goal${n >= 100 ? " done" : ""}">${v.target ? pctRing("g-" + g.id, n, g.title) : `<button type="button" class="lf-tick big" role="checkbox" aria-checked="${g.done}" data-act="life-goal-done" data-id="${esc(g.id)}" aria-label="${esc(g.title)}">${svg("check")}</button>`}<button type="button" class="lf-what" data-act="life-goal" data-id="${esc(g.id)}"><b>${esc(g.title)}</b><small>${esc([sub, g.due && `by ${fDateLong(g.due)}`].filter(Boolean).join(" · "))}</small></button>${v.target && !g.acct && !cash ? `<button type="button" class="lf-round" data-act="life-goal-plus" data-id="${esc(g.id)}" aria-label="Add 1 to ${esc(g.title)}">+</button>` : ""}</li>`;
  }
  function goalsView() {
    const y = goalsYear(), l = lifeOf(), bal = balances(), list = areaGoals(y), years = [...new Set([y, lifeYear(), lifeYear() - 1, ...l.goals.map((g) => g.year)])].sort();
    return `${lifeHead(`${y} goals`, list.length ? `${goalsPct(list, bal)}% of the way there` : "", `${years.length > 1 ? `<span class="select-wrap"><select class="select" id="life-year" aria-label="Year">${opts(years.map((x) => [String(x), String(x)]), String(y))}</select>${svg("down")}</span>` : ""}<button type="button" class="btn small primary" data-act="life-goal">${svg("plus")}Goal</button>`)}
      <section class="lf-card lf-briefc"><p><b>Tell me everything you want from ${y}</b><span>Write it like a message to a friend. It's sorted into goals, habits and dates, and you check it before anything is saved.</span></p><button type="button" class="btn primary" data-act="life-brief">${svg("spark2")}${l.set.brief ? "Edit my brief" : "Write my brief"}</button></section>
      <section class="lf-card lf-wheelc"><header class="lf-ch"><h2>Life wheel</h2><span class="lf-note">How each part feels right now, out of 10</span></header><div class="lf-wheelg">${lifeWheel()}<div class="lf-rates">${AREAS.map((a) => `<label>${areaDot(a.id)}<span>${a.name}</span><input type="range" class="a-${a.id}" style="--v:${l.set.wheel[a.id]}" min="0" max="10" step="1" value="${l.set.wheel[a.id]}" data-wheel="${a.id}" aria-label="${a.name}, out of 10"><output>${l.set.wheel[a.id] || "–"}</output></label>`).join("")}</div></div></section>
      ${AREAS.map((a) => { const g = areaGoals(y, a.id); return `<section class="lf-card"><header class="lf-ch"><h2><span class="lf-ico a-${a.id}">${svg(a.icon)}</span>${a.name}</h2><span class="lf-tools">${g.length ? `<span class="lf-note">${goalsPct(g, bal)}%</span>` : ""}<button type="button" class="lf-round" data-act="life-goal" data-k="${a.id}" aria-label="Add a ${a.name.toLowerCase()} goal">${svg("plus")}</button></span></header>${g.length ? `<ul class="lf-goals">${g.map((x) => goalRow(x, bal)).join("")}</ul>` : `<p class="lf-none">No ${a.name.toLowerCase()} goals for ${y} yet.</p>`}</section>`; }).join("")}`;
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
  const LIFE_VIEW = { week: weekView, notes: notesView, coaches: coachesView, goals: goalsView, me: meView };
  function renderLife() {
    const el = $("#view-life"), tab = lifeTab(), narrow = lfNarrow.matches, d = lf.day;
    if (lf.tab !== tab) { lf.tab = tab; lf.answer = null; window.scrollTo(0, 0); }
    const today = [weekStrip(d), nowNext(d), narrow ? dumpCard() : "", dayCard(d), narrow ? ringsCard(d) : "", moneyCard(d), goalsBar(), d > todayISO() ? `<p class="lf-later">Sleep, water and your other routines can be logged when the day comes. <button type="button" class="linkish" data-act="life-go" data-d="${todayISO()}">Back to today</button></p>` : mindCard(d) + routineCards(d)].join("");
    keepFocus(el, () => {
      paint(el, `<div class="lf wrap" data-tab="${tab}" style="--tw:${lifeOf().set.h12 ? 64 : 46}px"><div class="lf-main">${tab === "today" ? `<h1 class="sr">${d === todayISO() ? "Today" : "Your day"}, ${esc(df({ weekday: "long", day: "numeric", month: "long" }).format(parseISO(d)))}</h1>${today}` : (narrow && tab === "week" ? dumpCard() : "") + LIFE_VIEW[tab]()}</div>${narrow ? "" : `<div class="lf-side" style="--side-h: ${lf.sideH || 0}px;">${dumpCard()}${ringsCard(d)}</div>`}</div>`);
      growBox();
    });
    if (!narrow) sideSize.observe($(".lf-side"));
    const bars = $$("[data-p]", el).filter((x) => x.style.getPropertyValue("--p") !== x.dataset.p);
    if (bars.length) { void el.offsetWidth; bars.forEach((x) => x.style.setProperty("--p", x.dataset.p)); }
  }
  /* The typing box grows with the text, where the browser doesn't do that by itself. */
  const selfGrow = !!window.CSS?.supports?.("field-sizing", "content");
  function growBox() { const t = selfGrow ? null : $("#life-text"); if (t) { t.style.height = "auto"; t.style.height = Math.min(220, t.scrollHeight) + "px"; } }
  /* The right column's height is noted, so it can scroll into view on a short screen. */
  const sideSize = new ResizeObserver((e) => { for (const { target: t } of e) if (t.offsetHeight) { lf.sideH = t.offsetHeight; t.style.setProperty("--side-h", lf.sideH + "px"); } });
  /* One card's numbers, updated in place while + or − is held down. */
  function patchCard(k) {
    const swap = (cur, html) => { if (!cur) return; const box = document.createElement("template"); box.innerHTML = html; const next = $$("[data-live]", box.content); $$("[data-live]", cur).forEach((o, i) => { const n = next[i]; if (!n) return; o.innerHTML = n.innerHTML; if (n.dataset.p) { o.dataset.p = n.dataset.p; o.style.setProperty("--p", n.dataset.p); } if (n.hasAttribute("aria-label")) o.setAttribute("aria-label", n.getAttribute("aria-label")); }); };
    swap($("#lf-" + k), ROUTINE[k](lf.day));
  }
