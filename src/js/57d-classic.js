  /* ================= the Kaizen theme's own Today and goals ================= */
  /* The first look of the planner, kept as it was: the week and the day in the middle, and what you tell it and the rings beside them.
     It shows the same planner as the other themes and saves through the same code. Workouts and people have a card here once there are some. */
  const CLASSIC = (() => {
  /* ---------- Today: week strip and the day ---------- */
  function weekStrip(d) {
    const from = weekStart(d), t = todayISO();
    return `<div class="lf-week" role="group" aria-label="Choose a day"><button type="button" class="lf-arrow" data-act="life-go" data-d="${addDays(d, -7)}" aria-label="Week before">${svg("left")}</button>
      ${Array.from({ length: 7 }, (_, i) => { const x = addDays(from, i), n = dayPlan(x).length; return `<button type="button" class="lf-wd${x === t ? " today" : ""}" data-act="life-go" data-d="${x}" aria-pressed="${x === d}" aria-label="${esc(`${df({ weekday: "long", day: "numeric", month: "long" }).format(parseISO(x))}${x === t ? ", today" : ""}, ${n ? plural(n, "thing") + " planned" : "nothing planned"}`)}"><span>${DAY_SHORT[parseISO(x).getDay()]}</span><b>${Number(x.slice(8))}</b><i class="${n ? "has" : ""}"></i></button>`; }).join("")}
      <button type="button" class="lf-arrow" data-act="life-go" data-d="${addDays(d, 7)}" aria-label="Week after">${svg("right")}</button></div>`;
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

  /* ---------- Today: money, goals and energy ---------- */
  function moneyCard(d) {
    const now = d === todayISO(), inner = d > todayISO() ? null : moneyParts(d);
    if (inner === null) return "";
    if (!inner) return `<section class="lf-card lf-gbar"><p><b>Your money, too</b><span>Add what you spend, and what's left for each day shows up here.</span></p><button type="button" class="btn small primary" data-act="add-entry" data-d="${d}">Add</button></section>`;
    return `<section class="lf-card lf-money" aria-label="Money ${now ? "today" : `on ${esc(fDay(d))}`}"><header class="lf-ch"><h2>${now ? "Money today" : `Money on ${df({ weekday: "long" }).format(parseISO(d))}`}</h2><span class="lf-tools"><button type="button" class="lf-round" data-act="add-entry" data-d="${d}" aria-label="Add a money entry" data-tip="Add">${svg("plus")}</button><a class="lf-round" href="#home" aria-label="Open Money" data-tip="Open Money">${svg("right")}</a></span></header>${inner}</section>`;
  }
  function goalsBar() {
    const y = goalsYear(), list = areaGoals(y);
    if (!list.length) return `<section class="lf-card lf-gbar"><p><b>What do you want from ${y}?</b><span>Write it all down once. It becomes goals, habits and dates you can edit.</span></p><button type="button" class="btn small primary" data-act="life-brief">Tell me</button></section>`;
    const n = goalsPct(list);
    return `<a class="lf-card lf-gbar" href="#life/goals"><p><b>${y} goals</b><span>${list.filter((g) => goalPct(g) >= 100).length} of ${list.length} done</span></p>${lifeBar("goals", n, `${y} goals`)}<strong>${n}%</strong></a>`;
  }
  function mindCard(d) {
    const { charts, best } = mindParts(d);
    return `<section class="lf-card" aria-label="Energy and focus"><header class="lf-ch"><h2>${d === todayISO() ? "My mind today" : "My mind"}</h2>${best ? `<span class="lf-note">${best}</span>` : ""}</header>${charts}</section>`;
  }

  /* ---------- Today: routine cards ---------- */
  const cardHead = (k, icon, ring) => `<header class="lf-rh"><span class="lf-ico">${svg(icon)}</span><h3>${LIFE_CARDS[k]}</h3>${ring}<button type="button" class="lf-dotsb" data-act="life-card" data-k="${k}" aria-label="${LIFE_CARDS[k]} options" aria-haspopup="menu">${svg("more")}</button></header>`;
  const stepper = (k, what, by = "") => `<span class="lf-step"><button type="button" class="lf-round" data-hold="${k}" data-by="-1" aria-label="Less ${what}${by}">−</button><button type="button" class="lf-round plus" data-hold="${k}" data-by="1" aria-label="More ${what}${by}">+</button></span>`;
  const checkRow = (act, id, on, title, sub) => `<li><button type="button" class="lf-check" role="checkbox" aria-checked="${on}" data-act="${act}" data-id="${esc(id)}"><span class="lf-tick" aria-hidden="true">${svg("check")}</span><span><b>${esc(title)}</b>${sub ? `<small>${esc(sub)}</small>` : ""}</span></button></li>`;
  const card = {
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
      const log = dayLog(d), supps = ownOf(lifeOf().supps), done = supps.filter((s) => log.sp?.[s.id]).length;
      return `${cardHead("supps", "pill", pctRing("supps", pctOf(done, supps.length), "Supplements"))}
        ${supps.length ? `<ul class="lf-checks">${supps.map((s) => checkRow("life-supp", s.id, !!log.sp?.[s.id], s.name, [s.dose, s.time ? fTime(s.time) : SUPP_WHEN[s.when]].filter(Boolean).join(" · "))).join("")}</ul>` : `<p class="lf-none">Add what you take and tick it off each day.</p>`}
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
      const n = dayLog(d).rd || 0, g = lifeOf().set.read, book = bookNow();
      return `${cardHead("read", "education", pctRing("read", pctOf(n, g), "Reading"))}
        <div class="lf-row"><p class="lf-big" data-live>${n}<small>of ${plural(g, "page")}</small><em>${n >= g ? "Goal reached" : `${plural(g - n, "page")} to go`}</em></p>${stepper("read", "pages")}</div>
        ${book && !book.demo ? `<p class="lf-sub">Reading “${esc(book.title)}”${book.pages ? `, ${bookPct(book)}%` : ""}</p>` : ""}<p class="lf-sub quiet">Hold + to count up faster</p>`;
    },
    cycle(d) {
      const l = lifeOf(), c = cycleInfo(d), on = l.cycle.starts.includes(d);
      const strip = c.last ? `<div class="lf-cyc" aria-hidden="true">${Array.from({ length: c.len }, (_, i) => `<i class="${i < l.cycle.days ? "p" : ""}${i + 1 === c.day ? " now" : ""}"></i>`).join("")}</div>` : "";
      return `${cardHead("cycle", "cycle", pctRing("cycle", c.last ? c.pct : 0, "Cycle"))}
        ${c.last ? `<p class="lf-big">Day ${c.day}<small>of about ${c.len}</small></p>${strip}<p class="lf-sub">${c.left > 0 ? `Next period around ${fDate(c.next)}, in ${plural(c.left, "day")}` : c.left === 0 ? "Next period expected around today" : `Expected ${plural(-c.left, "day")} ago`}</p>` : `<p class="lf-none">Log the first day of a period to see where you are and when the next one is likely.</p>`}
        <div class="lf-links">${d <= todayISO() ? `<button type="button" data-act="life-period" data-d="${d}">${svg(on ? "undo" : "plus")}${on ? "Remove this start" : d === todayISO() ? "Period started today" : `Started on ${fDate(d)}`}</button>` : ""}<button type="button" data-act="life-cycle">Dates</button></div>
        <p class="lf-fine">An estimate from the dates you log. Not for birth control or medical decisions.</p>`;
    },
    gym: (d) => ROUTINE.gym(d), people: (d) => ROUTINE.people(d),
  };
  /* The two newer ones have a card once there's something of someone's own in them, so the page stays as it was until then. */
  const NEW = { gym: "plans", people: "people" };
  const used = (k) => ownOf(lifeOf()[NEW[k]]).length > 0 || (k === "gym" && Object.values(lifeOf().days).some((x) => x.wo));
  const cards = () => ["sleep", "water", "supps", "food", "read", "cycle", ...Object.keys(NEW).filter(used)];
  function routineCards(d) {
    const more = cards().filter((k) => !cardOn(k)).map((k) => `<button type="button" class="chip" data-act="life-show" data-k="${k}">${svg("plus")}${LIFE_CARDS[k]}</button>`);
    return `<section class="lf-routines" aria-label="Daily routines"><h2 class="sr">Daily routines</h2>${cardsShown().map((k) => `<section class="lf-card lf-r r-${k}" id="lf-${k}" aria-label="${LIFE_CARDS[k]}">${card[k](d)}</section>`).join("")}
      ${more.length ? `<p class="lf-more">${more.join("")}</p>` : ""}</section>`;
  }

  /* ---------- the right column: the sentence and the rings ---------- */
  function dumpCard() {
    const talk = canTalk();
    return `<section class="lf-card lf-dump" aria-label="Tell me your day" data-voice="${lf.voice}">
      ${talk ? `<button type="button" class="lf-orb" data-act="life-talk" aria-label="${lf.voice === "idle" ? "Talk instead of typing" : "Stop listening"}"><i></i>${CAT_FACE}</button>` : `<span class="lf-orb" aria-hidden="true"><i></i>${CAT_FACE}</span>`}
      <div class="lf-dt"><h2>Tell me your day</h2><button type="button" class="linkish" data-act="life-help">What can I say?</button></div>
      <form class="lf-say" id="life-form" autocomplete="off"><label class="sr" for="life-text">Tell me your day</label><textarea id="life-text" rows="1" maxlength="6000" placeholder="Or type it here" aria-describedby="life-heard" enterkeyhint="send">${esc(lf.draft)}</textarea>${sendBtn()}</form>
      <p class="lf-heard" id="life-heard" aria-live="polite">${esc(dumpHint())}</p><p class="sr" id="life-told" role="status" data-own></p>
      <div class="os-said" id="life-said">${saidHTML()}</div></section>`;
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

  /* ---------- Goals, one part of life at a time ---------- */
  function goalRow(g, bal) {
    const v = goalNow(g, bal), n = goalPct(g, bal), cash = g.unit === "money", show = (x) => (cash ? W(x) : x.toLocaleString(LOCALE)), steps = goalSteps(g);
    const sub = v.target ? `${show(v.now)} of ${show(v.target)}${cash ? "" : ` ${g.unit}`}${g.acct ? " · from your savings goal" : ""}` : g.done ? "Done" : steps.length ? `${steps.filter((x) => x.done).length} of ${plural(steps.length, "step")}` : "Tick it when it's done";
    return `<li class="lf-goal${n >= 100 ? " done" : ""}">${v.target || steps.length ? pctRing("g-" + g.id, n, g.title) : `<button type="button" class="lf-tick big" role="checkbox" aria-checked="${g.done}" data-act="life-goal-done" data-id="${esc(g.id)}" aria-label="${esc(g.title)}">${svg("check")}</button>`}<button type="button" class="lf-what" data-act="life-goal" data-id="${esc(g.id)}"><b>${esc(g.title)}</b><small>${esc([sub, g.due && `by ${fDateLong(g.due)}`].filter(Boolean).join(" · "))}</small></button>${v.target && !g.acct && !cash ? `<button type="button" class="lf-round" data-act="life-goal-plus" data-id="${esc(g.id)}" aria-label="Add 1 to ${esc(g.title)}">+</button>` : ""}</li>${steps.length ? `<li class="lf-gsteps"><ul>${steps.map((x) => goalStep(g, x)).join("")}</ul></li>` : ""}`;
  }
  function goalsView() {
    const y = goalsYear(), l = lifeOf(), bal = balances(), list = areaGoals(y), years = [...new Set([y, lifeYear(), lifeYear() - 1, ...l.goals.map((g) => g.year)])].sort();
    return `${lifeHead(`${y} goals`, list.length ? `${goalsPct(list, bal)}% of the way there` : "", `${years.length > 1 ? `<span class="select-wrap"><select class="select" id="life-year" aria-label="Year">${opts(years.map((x) => [String(x), String(x)]), String(y))}</select>${svg("down")}</span>` : ""}<button type="button" class="btn small primary" data-act="life-goal">${svg("plus")}Goal</button>`)}
      <section class="lf-card lf-briefc"><p><b>Tell me everything you want from ${y}</b><span>Write it like a message to a friend. It's sorted into goals, habits and dates, and you check it before anything is saved.</span></p><button type="button" class="btn primary" data-act="life-brief">${svg("spark2")}${l.set.brief ? "Edit my brief" : "Write my brief"}</button></section>
      <section class="lf-card lf-wheelc"><header class="lf-ch"><h2>Life wheel</h2><span class="lf-note">How each part feels right now, out of 10</span></header><div class="lf-wheelg">${lifeWheel()}<div class="lf-rates">${AREAS.map((a) => `<label>${areaDot(a.id)}<span>${a.name}</span><input type="range" class="a-${a.id}" style="--v:${l.set.wheel[a.id]}" min="0" max="10" step="1" value="${l.set.wheel[a.id]}" data-wheel="${a.id}" aria-label="${a.name}, out of 10"><output>${l.set.wheel[a.id] || "–"}</output></label>`).join("")}</div></div></section>
      ${AREAS.map((a) => { const g = areaGoals(y, a.id); return `<section class="lf-card"><header class="lf-ch"><h2><span class="lf-ico a-${a.id}">${svg(a.icon)}</span>${a.name}</h2><span class="lf-tools">${g.length ? `<span class="lf-note">${goalsPct(g, bal)}%</span>` : ""}<button type="button" class="lf-round" data-act="life-goal" data-k="${a.id}" aria-label="Add a ${a.name.toLowerCase()} goal">${svg("plus")}</button></span></header>${g.length ? `<ul class="lf-goals">${g.map((x) => goalRow(x, bal)).join("")}</ul>` : `<p class="lf-none">No ${a.name.toLowerCase()} goals for ${y} yet.</p>`}</section>`; }).join("")}`;
  }

  /* ---------- the page ---------- */
  const VIEW = { ...LIFE_VIEW, goals: goalsView };
  function page(tab) {
    const narrow = lfNarrow.matches, d = lf.day, t = todayISO();
    const today = () => [weekStrip(d), nowNext(d), narrow ? dumpCard() : "", dayCard(d), narrow ? ringsCard(d) : "", moneyCard(d), goalsBar(), d > t ? `<p class="lf-later">Sleep, water and your other routines can be logged when the day comes. <button type="button" class="linkish" data-act="life-go" data-d="${t}">Back to today</button></p>` : mindCard(d) + routineCards(d)].join("");
    return `<div class="lf wrap" data-tab="${tab}" style="--tw:${lifeOf().set.h12 ? 64 : 46}px"><div class="lf-main">${tab === "today" ? `<h1 class="sr">${d === t ? "Today" : "Your day"}, ${esc(longDay(d))}</h1>${today()}` : (narrow && tab === "week" ? dumpCard() : "") + VIEW[tab]()}</div>${narrow ? "" : `<div class="lf-side" style="--side-h: ${sideH}px;">${dumpCard()}${ringsCard(d)}</div>`}</div>`;
  }
  /* The right column's height is noted, so it can scroll into view on a short screen. */
  let sideH = 0;
  const sideSize = new ResizeObserver((e) => { for (const { target: t } of e) if (t.offsetHeight) { sideH = t.offsetHeight; t.style.setProperty("--side-h", sideH + "px"); } });
  const watch = () => { const side = $(".lf-side"); if (side) sideSize.observe(side); };
  return { page, card, cards, watch, newer: (k) => !!NEW[k] };
  })();
