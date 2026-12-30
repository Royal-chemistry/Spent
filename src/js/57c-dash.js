  /* ================= Today: one dashboard ================= */
  /* The sentence on top, how much of today is done, and a widget for each part of the day, in as many columns as fit. */
  const osCols = () => (osWide.matches ? 3 : osMid.matches ? 2 : 1);
  const osWide = matchMedia("(min-width: 1200px)"), osMid = matchMedia("(min-width: 621px)");
  for (const m of [osWide, osMid]) m.addEventListener?.("change", () => { if (ui.view === "life") render(); });
  const mine = (x) => { if (x) delete x.demo; return x; }; // an example somebody uses is theirs from then on
  const EG = `<span class="os-eg">Example</span>`;

  /* ---------- the sentence ---------- */
  const greeting = () => { const h = new Date().getHours(); return h >= 5 && h < 12 ? "Good morning" : h >= 12 && h < 17 ? "Good afternoon" : "Good evening"; };
  const longDay = (d) => df({ weekday: "long", day: "numeric", month: "long" }).format(parseISO(d));
  function hello(d) {
    const t = todayISO(), name = lifeOf().set.name, n = daysBetween(t, d);
    return `<div class="os-hi"><h1>${n ? esc(longDay(d)) : `${greeting()}${name ? `, ${esc(name)}` : ""}`}</h1><p>${n ? `${n === 1 ? "Tomorrow" : n === -1 ? "Yesterday" : n > 0 ? `In ${plural(n, "day")}` : `${plural(-n, "day")} ago`} <button type="button" class="linkish" data-act="life-go" data-d="${t}">Back to today</button>` : `${esc(longDay(d))}${name ? "" : ` <a class="linkish" href="#life/me">Add your name</a>`}`}</p></div>`;
  }
  const orb = () => (canTalk() ? `<button type="button" class="lf-orb" data-act="life-talk" aria-label="${lf.voice === "idle" ? "Talk instead of typing" : "Stop listening"}"><i></i>${CAT_FACE}</button>` : `<span class="lf-orb" aria-hidden="true"><i></i>${CAT_FACE}</span>`);
  const sayBox = (lead) => `<form class="lf-say" id="life-form" autocomplete="off">${lead}<label class="sr" for="life-text">Type your day in one sentence</label><textarea id="life-text" rows="1" maxlength="6000" placeholder="Type your day in one sentence" aria-describedby="life-heard" enterkeyhint="send">${esc(lf.draft)}</textarea>${sendBtn()}</form>
      <p class="lf-heard" id="life-heard" aria-live="polite"></p><p class="sr" id="life-told" role="status" data-own></p>
      <div class="os-said" id="life-said">${saidHTML()}</div>`;
  const heroCard = (d) => `<section class="os-hero lf-dump" aria-label="Your day" data-voice="${lf.voice}">${hello(d)}${sayBox(orb())}</section>`;
  /* What was typed as small chips: a preview while typing, then what was sorted where, with a way back. */
  const chip = (x, i, done) => { const [icon, text, note] = foundChip(x); return `<li class="os-chip${done ? " in" : ""}" style="--i:${i}">${svg(done ? "check" : icon)}<span>${esc(text)}${note ? ` <small>${esc(note)}</small>` : ""}</span></li>`; };
  function saidHTML() {
    const ideas = `<div class="lf-ideas" aria-label="Examples">${(DUMP_IDEAS[state.settings.ui] || DUMP_IDEAS.lifeos).map((s) => `<button type="button" class="chip small" data-act="life-idea" data-k="${esc(s)}">${esc(s)}</button>`).join("")}${isKaizen() ? "" : `<button type="button" class="linkish" data-act="life-help">What can I say?</button>`}</div>`;
    if (isKaizen()) return ideas;
    if (lf.draft.trim()) { const list = lf.found; return list.length ? `<ul class="os-chips" aria-label="What this becomes">${list.slice(0, 14).map((x, i) => chip(x, i)).join("")}${list.length > 14 ? `<li class="os-chip">${list.length - 14} more</li>` : ""}</ul>` : ""; }
    if (lf.sorted) return `<ul class="os-chips" aria-label="Sorted into your day">${lf.sorted.list.map((x, i) => chip(x, i, true)).join("")}</ul>${lf.sorted.at === commits ? `<button type="button" class="linkish" data-act="os-undo">Undo</button>` : ""}`;
    return ideas;
  }
  /* Kaizen says it in a line under the box, with a line of help there until then. */
  const dumpHint = () => (isKaizen() ? foundLine(lf.found) || DUMP_HINT : "");
  const paintSaid = () => { const el = $("#life-said"); if (el) { paint(el, saidHTML()); if (lf.voice === "idle" || (isKaizen() && lf.found.length)) $("#life-heard").textContent = dumpHint(); } };

  /* ---------- how much of the day is done ---------- */
  const RING = 2 * Math.PI * 66;
  const dayTalk = (s, d) => { const left = s.units.total - s.units.done; return d > todayISO() ? (s.plan.total ? `${plural(s.plan.total, "thing")} planned` : "Nothing planned yet") : !s.units.total ? "Add something to do and it counts here" : left ? `${s.units.done} of ${s.units.total} done` : "All done. Enjoy the rest of it."; };
  function dayWeek(d) {
    const t = todayISO(), from = weekStart(d), stats = statsByDay();
    const day = (x) => { const y = x > t ? null : stats(x), p = y ? y.all : 0, n = x > t ? dayPlan(x).length : 0; return `<button type="button" class="os-d${x === t ? " today" : ""}" data-act="life-go" data-d="${x}" aria-pressed="${x === d}" aria-label="${esc(`${longDay(x)}${x === t ? ", today" : ""}, ${y ? `${p}% done` : n ? `${plural(n, "thing")} planned` : "nothing planned"}`)}"><span>${DAY_SHORT[parseISO(x).getDay()].slice(0, 3)}</span><svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="17"/>${p ? `<circle class="fg" cx="20" cy="20" r="17" pathLength="100" stroke-dasharray="${p} 200"/>` : ""}<text x="20" y="20.5">${Number(x.slice(8))}</text></svg><i class="${n ? "has" : ""}"></i></button>`; };
    return `<div class="os-week" role="group" aria-label="Choose a day"><button type="button" class="lf-arrow" data-act="life-go" data-d="${addDays(d, -7)}" aria-label="Week before">${svg("left")}</button>${Array.from({ length: 7 }, (_, i) => day(addDays(from, i))).join("")}<button type="button" class="lf-arrow" data-act="life-go" data-d="${addDays(d, 7)}" aria-label="Week after">${svg("right")}</button></div>`;
  }
  const bigPct = (n) => `<b id="os-pct" data-own data-n="${n}">${lf.shown ?? 0}</b><small>%</small>`;
  function ringCard(d) {
    const s = dayStats(d), t = todayISO(), run = streaks().all.now;
    return `<section class="lf-card os-done${s.all >= 100 && d <= t ? " full" : ""}" id="os-done" aria-label="How much of the day is done">
      <div class="os-meter"><div class="os-dial" role="img" aria-label="${s.all}% of ${d === t ? "today" : esc(fDay(d))} done"><svg viewBox="0 0 150 150" aria-hidden="true"><defs><linearGradient id="os-g" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--accent-hi)"/><stop offset="1" stop-color="var(--accent)"/></linearGradient></defs><circle class="bg" cx="75" cy="75" r="66"/><circle class="fg" cx="75" cy="75" r="66" stroke-dasharray="${RING.toFixed(1)}" ${glide("done", s.all)}/></svg><p aria-hidden="true">${bigPct(s.all)}</p></div>
        <div class="os-sum"><h2>of ${d === t ? "today" : esc(df({ weekday: "long" }).format(parseISO(d)))} done</h2><p>${esc(dayTalk(s, d))}</p>${run > 1 ? `<a class="os-run" href="#life/me">${svg("flame")}${run}-day streak</a>` : ""}</div></div>
      ${dayWeek(d)}</section>`;
  }
  /* The big number runs up (or down) to where it now is. */
  function rollPct() {
    const el = $("#os-pct"); if (!el) return;
    const to = Number(el.dataset.n), from = lf.shown ?? 0; cancelAnimationFrame(lf.roll);
    if (from === to || reduced || document.hidden) { lf.shown = to; el.textContent = to; return; }
    const start = performance.now(), ms = Math.min(1100, 380 + Math.abs(to - from) * 12);
    const step = (now) => { const p = Math.min(1, (now - start) / ms), e = 1 - (1 - p) ** 3; lf.shown = Math.round(from + (to - from) * e); if (el.isConnected) el.textContent = lf.shown; if (p < 1) lf.roll = requestAnimationFrame(step); };
    lf.roll = requestAnimationFrame(step);
  }

  /* ---------- tasks and habits ---------- */
  const osHead = (icon, title, right = "", tools = "") => `<header class="lf-rh"><span class="lf-ico">${svg(icon)}</span><h2>${title}</h2><span class="os-n">${right}</span>${tools}</header>`;
  const dayWord = (d, word) => (d === todayISO() ? `Today's ${word}` : `${df({ weekday: "long" }).format(parseISO(d))}'s ${word}`);
  const tickBtn = (x, d) => `<button type="button" class="lf-tick" role="checkbox" aria-checked="${x.done}" data-act="life-tick" data-id="${esc(x.id)}" data-d="${d}" aria-label="${esc(x.it.title)}">${svg("check")}</button>`;
  function taskRow(x, d) {
    if (state.settings.ui === "crm") { const note = [x.late && `Left over from ${fDay(x.day)}`, x.it.mins && minsText(x.it.mins), x.it.note].filter(Boolean).join(" · "); return `<li class="os-row crm-row${x.done ? " done" : ""}">${tickBtn(x, d)}<button type="button" class="lf-what" data-act="life-edit" data-id="${esc(x.id)}" data-d="${d}"><b>${esc(x.it.title)}</b>${note ? `<small>${esc(note)}</small>` : ""}</button>${areaTag(x.it.area)}${x.time ? `<time>${fTime(x.time)}</time>` : `<span class="crm-any">Any time</span>`}</li>`; }
    const meta = itemMeta(x, true);
    return `<li class="os-row${x.done ? " done" : ""}">${tickBtn(x, d)}<button type="button" class="lf-what" data-act="life-edit" data-id="${esc(x.id)}" data-d="${d}"><b>${esc(x.it.title)}</b>${meta ? `<small>${esc(meta)}</small>` : ""}</button>${x.time ? `<time>${fTime(x.time)}</time>` : ""}</li>`;
  }
  const areaTag = (a) => `<span class="crm-tag a-${a || "none"}">${a ? esc(areaById(a).name) : "General"}</span>`;
  const billRow = (r) => `<li class="os-row"><span class="lf-ico a-money" aria-hidden="true">${svg("coins")}</span><a class="lf-what" href="#recurring"><b>${esc(r.name)}</b><small>${r.kind === "income" ? "Money coming in" : "Due"} · ${esc(money(r.amount))}</small></a><span class="lf-go" aria-hidden="true">${svg("right")}</span></li>`;
  function tasksCard(d) {
    const plan = dayPlan(d).filter((x) => x.it.kind !== "habit"), bills = dayBills(d), done = plan.filter((x) => x.done).length;
    const tools = `<button type="button" class="lf-dotsb" data-act="life-shift" data-d="${d}" aria-label="Move or edit things" aria-haspopup="menu">${svg("more")}</button>`;
    return `<section class="lf-card lf-r" id="os-tasks" aria-label="${esc(dayWord(d, "tasks"))}">${osHead("check", dayWord(d, "tasks"), plan.length ? `${done} of ${plan.length}` : "", tools)}${nowNext(d)}
      ${plan.length || bills.length ? `${state.settings.ui === "crm" ? `<p class="crm-th tasks" aria-hidden="true"><span></span><span>Task</span><span>Part of life</span><span>Time</span></p>` : ""}<ul class="os-list">${plan.map((x) => taskRow(x, d)).join("")}${bills.map(billRow).join("")}</ul>` : `<p class="lf-none">Nothing to do yet. Add the first thing below.</p>`}
      <form class="os-add" id="os-add" autocomplete="off"><label class="sr" for="os-new">Add a task</label><input id="os-new" maxlength="90" placeholder="Add a task" enterkeyhint="done" value="${esc(lf.task)}"><label class="sr" for="os-at">Time, if it has one</label><input type="time" id="os-at" value="${lf.taskAt}"><button type="submit" class="lf-round" aria-label="Add task">${svg("plus")}</button></form></section>`;
  }
  function habitsCard(d) {
    const plan = dayPlan(d).filter((x) => x.it.kind === "habit"), done = plan.filter((x) => x.done).length;
    if (!plan.length) return "";
    const row = (x) => { const n = d <= todayISO() ? habitRun(x.it) : 0; return `<li class="os-row${x.done ? " done" : ""}">${tickBtn(x, d)}<button type="button" class="lf-what" data-act="life-edit" data-id="${esc(x.id)}" data-d="${d}"><b>${esc(x.it.title)}</b>${x.time || x.it.mins ? `<small>${esc([x.time && fTime(x.time), x.it.mins && minsText(x.it.mins)].filter(Boolean).join(" · "))}</small>` : ""}</button>${n > 1 ? streakTag(n) : ""}</li>`; };
    return `<section class="lf-card lf-r" id="os-habits" aria-label="Habits">${osHead("repeat", "Habits", `${done} of ${plan.length}`, `<button type="button" class="lf-dotsb" data-act="life-add" data-k="habit" data-d="${d}" aria-label="Add a habit">${svg("plus")}</button>`)}<ul class="os-list">${plan.map(row).join("")}</ul></section>`;
  }
  const streakTag = (n) => `<span class="os-streak" aria-label="${n} days in a row" data-tip="${n} days in a row">${svg("flame")}${n}</span>`;

  /* ---------- the widgets you can hide and order ---------- */
  const cardHead = (k, icon, right = "") => osHead(icon, LIFE_CARDS[k], right, `<button type="button" class="lf-dotsb" data-act="life-card" data-k="${k}" aria-label="${LIFE_CARDS[k]} options" aria-haspopup="menu">${svg("more")}</button>`);
  const stepper = (k, what, by = "") => `<span class="lf-step"><button type="button" class="lf-round" data-hold="${k}" data-by="-1" aria-label="Less ${what}${by}">${svg("minus")}</button><button type="button" class="lf-round plus" data-hold="${k}" data-by="1" aria-label="More ${what}${by}">${svg("plus")}</button></span>`;
  const examples = (k, text) => `<p class="os-note">${text} <button type="button" class="linkish" data-act="os-clear" data-k="${k}">Remove</button></p>`;
  const face = (p) => `<span class="os-face" aria-hidden="true" style="--h:${[...p.name].reduce((n, c) => (n * 31 + c.codePointAt(0)) % 5, 7)}">${esc(p.name.split(/\s+/).slice(0, 2).map((w) => [...w][0]).join("").toUpperCase())}</span>`;
  const cover = (b) => `<span class="os-cover" aria-hidden="true" style="--h:${[...b.title].reduce((n, c) => (n * 31 + c.codePointAt(0)) % 4, 3)}"><b>${esc(b.title)}</b><i>${esc(b.author)}</i></span>`;
  function reachRow(p, map, d) {
    const s = personNow(p, map), did = dayLog(d).pc?.[p.id] || "";
    return `<li class="os-person${s.today ? " today" : s.due ? " due" : ""}">${face(p)}<button type="button" class="lf-what" data-act="os-person" data-id="${esc(p.id)}"><b>${esc(p.name)}</b><small>${esc(s.text)}</small></button><span class="os-reach" role="group" aria-label="${esc(p.name)}, ${d === todayISO() ? "today" : esc(fDay(d))}">${[["c", "phone"], ["s", "eye"], ["t", "chat"]].map(([k, icon]) => `<button type="button" class="lf-round" data-act="os-touch" data-id="${esc(p.id)}" data-k="${k}" data-d="${d}" aria-pressed="${did.includes(k)}" aria-label="${TOUCH[k]} ${esc(p.name)}" data-tip="${TOUCH[k]}">${svg(icon)}</button>`).join("")}</span></li>`;
  }
  /* Whoever is due first, then whoever it's been longest since. */
  function peopleByNeed(map) { return [...lifeOf().people].map((p) => [p, personNow(p, map)]).sort(([a, x], [b, y]) => y.due - x.due || (x.ago < 0 ? -1 : y.ago < 0 ? 1 : y.ago - x.ago) || a.name.localeCompare(b.name)).map(([p]) => p); }
  const ROUTINE = {
    water(d) {
      const l = lifeOf(), n = dayLog(d).w || 0, g = cupsGoal(), p = pctOf(n, g), cup = l.set.cup, by = (k) => `<button type="button" class="btn small" data-act="os-water" data-by="${k}">${svg("plus")}${cup * k} ml</button>`;
      return `<span class="lf-fill" data-live aria-hidden="true" ${glide("fill", p)}><i></i></span>${cardHead("water", "drop", `<span data-live>${p}%</span>`)}
        <div class="lf-row"><p class="lf-big" data-live>${litres(n * cup).replace(" L", "")}<small>of ${litres(l.set.water)}</small><em>${n >= g ? "Goal reached" : `${plural(g - n, "glass", "glasses")} to go`}</em></p>${stepper("water", "water, one glass")}</div>
        <div class="lf-cups" data-live role="group" aria-label="Glasses">${Array.from({ length: Math.min(12, Math.max(g, n)) }, (_, i) => `<button type="button" data-act="life-cup" data-k="${i + 1}" class="${i < n ? "on" : ""}" aria-label="${plural(i + 1, "glass", "glasses")}" aria-pressed="${i < n}">${svg("glass")}</button>`).join("")}</div>
        <div class="os-btns">${by(1)}${by(2)}</div>`;
    },
    supps(d) {
      const l = lifeOf(), log = dayLog(d), done = l.supps.filter((s) => log.sp?.[s.id]).length, order = (s) => s.time || { morning: "08:00", food: "12:00", lunch: "13:00", evening: "19:00", bed: "22:00" }[s.when] || "99", now = clock(new Date().getHours(), new Date().getMinutes());
      const row = (s) => { const on = !!log.sp?.[s.id], n = suppRun(s), late = d === todayISO() && !on && !s.demo && s.time && s.time < now; return `<li class="os-row${on ? " done" : ""}"><button type="button" class="lf-check" role="checkbox" aria-checked="${on}" data-act="life-supp" data-id="${esc(s.id)}"><span class="lf-tick" aria-hidden="true">${svg("check")}</span><span><b>${esc(s.name)}</b><small>${esc([s.dose, on ? "Taken" : SUPP_WHEN[s.when]].filter(Boolean).join(" · "))}</small></span></button>${n > 1 ? streakTag(n) : ""}${s.time ? `<time class="${late ? "late" : ""}">${fTime(s.time)}</time>` : ""}<button type="button" class="lf-dotsb" data-act="life-supp-add" data-id="${esc(s.id)}" aria-label="Edit ${esc(s.name)}">${svg("right")}</button></li>`; };
      return `${cardHead("supps", "pill", l.supps.length ? `${done} of ${l.supps.length}` : "")}
        ${l.supps.length ? `<ul class="os-list os-supps">${[...l.supps].sort((a, b) => (order(a) < order(b) ? -1 : order(a) > order(b) ? 1 : 0)).map(row).join("")}</ul>` : `<p class="lf-none">Add what you take and tick it off each day.</p>`}
        ${l.supps.some((s) => s.demo) ? examples("supps", "Examples to start from. Tick one to keep it.") : ""}
        <div class="lf-links"><button type="button" data-act="life-supp-add">${svg("plus")}Add one</button><button type="button" data-act="life-doctor">${svg("file")}From a doctor's note</button></div>`;
    },
    gym(d) {
      const g = gymOn(d), next = !g.plan && !g.wo && nextGym(d), t = todayISO(), any = lifeOf().plans.length;
      if (!g.rows.length) return `${cardHead("gym", "gym", g.done ? "Done" : "")}
        <p class="os-title"><b>${g.done ? esc(g.name) : any ? "Rest day" : "No workouts yet"}</b><small>${g.done ? "Logged. Add exercises to keep the details." : next ? `Next: ${esc(next.p.name)}, ${next.d === addDays(d, 1) ? (d === t ? "tomorrow" : "the day after") : df({ weekday: "long" }).format(parseISO(next.d))}` : "Make a session and it shows up on its days."}</small></p>
        <div class="os-btns">${any && d <= t ? `<button type="button" class="btn small" data-act="os-pick" data-d="${d}" aria-haspopup="menu">${svg("play")}${g.done ? "Add exercises" : "Work out anyway"}</button>` : `<button type="button" class="btn small primary" data-act="os-plan">${svg("plus")}New session</button>`}</div>`;
      const row = (x) => { const full = x.did.length >= x.sets; return `<li class="os-ex${full ? " done" : ""}"><button type="button" class="lf-what" data-act="os-gym" data-d="${d}" data-id="${esc(x.id)}"><b>${esc(x.name)}</b><small>${x.did.length ? esc(setsText(x.did, x.unit)) : esc([repsText(x), kgText(x.kg)].filter(Boolean).join(" · "))}</small></button><span class="os-dots" aria-hidden="true">${Array.from({ length: Math.min(8, Math.max(x.sets, x.did.length)) }, (_, i) => `<i class="${i < x.did.length ? "on" : ""}"></i>`).join("")}</span>${d <= t ? `<button type="button" class="lf-round" data-act="os-set" data-d="${d}" data-id="${esc(x.id)}" aria-label="Log a set of ${esc(x.name)}, ${x.did.length} of ${x.sets} done">${svg(full ? "check" : "plus")}</button>` : ""}</li>`; };
      return `${cardHead("gym", "gym", g.done ? "Done" : `${g.full} of ${g.rows.length}`)}
        <p class="os-title"><b>${esc(g.name)}${g.plan?.demo ? EG : ""}</b><small>${g.done ? "Finished. Well done." : g.n ? `${plural(g.total - g.n, "set")} to go` : `${plural(g.rows.length, "exercise")}, ${plural(g.total, "set")}`}</small></p>${lifeBar("gym", g.pct, "Workout")}
        <ul class="os-list">${g.rows.map(row).join("")}</ul>
        ${d <= t ? `<div class="os-btns"><button type="button" class="btn ${g.done ? "" : "primary"}" data-act="os-gym" data-d="${d}">${g.done ? "Open session" : g.n ? `${svg("play")}Continue` : `${svg("play")}Start`}</button></div>` : ""}`;
    },
    read(d) {
      const l = lifeOf(), n = dayLog(d).rd || 0, goal = l.set.read, b = bookNow(), p = b ? bookPct(b) : 0;
      return `${cardHead("read", "book", `<span data-live>${n} of ${plural(goal, "page")} today</span>`)}
        ${b ? `<div class="os-book">${cover(b)}<div><button type="button" class="lf-what" data-act="os-book" data-id="${esc(b.id)}"><b>${esc(b.title)}${b.demo ? EG : ""}</b><small>${esc(b.author || "Add the author")}</small></button><p class="os-pages" data-live>${b.pages ? `<strong>${p}%</strong> Page ${b.page} of ${b.pages}` : `Page ${b.page}`}</p>${b.pages ? lifeBar("book", p, "Book read") : `<button type="button" class="linkish" data-act="os-book" data-id="${esc(b.id)}">Add how many pages it has</button>`}</div></div>${b.quote ? `<blockquote class="os-quote">${esc(b.quote)}</blockquote>` : ""}` : `<p class="lf-none">Add the book you're reading to follow how far you are.</p>`}
        <div class="lf-row os-log"><span class="os-btns">${[5, 10].map((k) => `<button type="button" class="btn small" data-act="os-read" data-by="${k}">${svg("plus")}${k} pages</button>`).join("")}</span>${stepper("read", "pages")}</div>
        ${b?.demo ? examples("books", "An example book. Log a page or edit it to keep it.") : ""}
        <div class="lf-links">${b?.pages && b.page >= b.pages ? `<button type="button" data-act="os-bookdone" data-id="${esc(b.id)}">${svg("check")}Finish this book</button>` : b ? `<button type="button" data-act="os-page" data-id="${esc(b.id)}">${svg("edit")}Set the page</button>` : ""}<button type="button" data-act="os-book">${svg("plus")}New book</button></div>`;
    },
    people(d) {
      const map = touches(), list = peopleByNeed(map), t = todayISO(), n = list.filter((p) => personNow(p, map).today).length;
      return `${cardHead("people", "people", n ? `${n} today` : "")}
        ${list.length ? `<ul class="os-list">${list.slice(0, 4).map((p) => reachRow(p, map, d)).join("")}</ul>` : `<p class="lf-none">Add the people who matter and see when you last talked.</p>`}
        ${list.some((p) => p.demo) ? examples("people", "Examples to start from.") : ""}
        <div class="lf-links"><button type="button" data-act="os-person">${svg("plus")}Add someone</button>${list.length ? `<a href="#life/people">${svg("people")}Everyone</a>` : ""}</div>`;
    },
    money(d) { return moneyInner(d); },
    sleep(d) {
      const l = lifeOf(), log = dayLog(d), s = sleepScore(log.sl || 0);
      return `${cardHead("sleep", "moon", `<span data-live>${log.sl ? `${s.pct}%` : ""}</span>`)}
        <div class="lf-row"><p class="lf-big" data-live>${log.sl ? fHours(log.sl).replace(" h", "") : "0:00"}<small>h</small><em>${s.text}</em></p>${stepper("sleep", "sleep", ", 15 minutes")}</div>
        <div class="lf-times"><label>In bed<input type="time" id="life-bed" data-d="${d}" value="${log.bed || ""}"></label><label>Up at<input type="time" id="life-up" data-d="${d}" value="${log.up || ""}"></label></div>
        <p class="lf-sub">Goal ${l.set.sleepMin} to ${l.set.sleepMax} hours a night</p>
        <ul class="lf-tips">${l.sleepNotes.map((n) => `<li><button type="button" data-act="life-rule" data-k="sleepNotes" data-id="${esc(n.id)}">${esc(n.title)}</button></li>`).join("")}<li><button type="button" class="add" data-act="life-rule" data-k="sleepNotes">${svg("plus")}Sleep note</button></li></ul>`;
    },
    food(d) {
      const l = lifeOf(), log = dayLog(d), done = l.foods.filter((s) => log.fd?.[s.id]).length;
      return `${cardHead("food", "leaf", l.foods.length ? `${done} of ${l.foods.length}` : "")}
        ${l.foods.length ? `<ul class="os-list">${l.foods.map((s) => { const on = !!log.fd?.[s.id]; return `<li class="os-row${on ? " done" : ""}"><button type="button" class="lf-check" role="checkbox" aria-checked="${on}" data-act="life-food" data-id="${esc(s.id)}"><span class="lf-tick" aria-hidden="true">${svg("check")}</span><span><b>${esc(s.title)}</b></span></button></li>`; }).join("")}</ul>` : `<p class="lf-none">Small rules that help, like “veggies with lunch”.</p>`}
        <div class="lf-links"><button type="button" data-act="life-rule" data-k="foods">${svg("plus")}Food note</button></div>`;
    },
    mind(d) { return mindInner(d); },
    cycle(d) {
      const l = lifeOf(), c = cycleInfo(d), on = l.cycle.starts.includes(d);
      const strip = c.last ? `<div class="lf-cyc" aria-hidden="true">${Array.from({ length: c.len }, (_, i) => `<i class="${i < l.cycle.days ? "p" : ""}${i + 1 === c.day ? " now" : ""}"></i>`).join("")}</div>` : "";
      return `${cardHead("cycle", "cycle", c.last ? `${c.pct}%` : "")}
        ${c.last ? `<p class="lf-big">Day ${c.day}<small>of about ${c.len}</small></p>${strip}<p class="lf-sub">${c.left > 0 ? `Next period around ${fDate(c.next)}, in ${plural(c.left, "day")}` : c.left === 0 ? "Next period expected around today" : `Expected ${plural(-c.left, "day")} ago`}</p>` : `<p class="lf-none">Log the first day of a period to see where you are and when the next one is likely.</p>`}
        <div class="lf-links">${d <= todayISO() ? `<button type="button" data-act="life-period" data-d="${d}">${svg(on ? "undo" : "plus")}${on ? "Remove this start" : d === todayISO() ? "Period started today" : `Started on ${fDate(d)}`}</button>` : ""}<button type="button" data-act="life-cycle">Dates</button></div>
        <p class="lf-fine">An estimate from the dates you log. Not for birth control or medical decisions.</p>`;
    },
  };
  /* The widgets of the theme in use, in the order somebody gave them there. */
  const cardList = () => (isKaizen() ? CLASSIC.cards() : CARD_ORDER);
  const orderKey = () => (isKaizen() ? "order" : "wide");
  const cardsShown = () => { const all = cardList(), o = lifeOf().set[orderKey()].filter((k) => all.includes(k)); return [...o, ...all.filter((k) => !o.includes(k))].filter(cardOn); };

  /* ---------- laying the widgets out ---------- */
  /* Each widget goes under the shortest column, and the last few so that the columns end close together. That's worked out again only for
     another day, another width or another set of widgets, so nothing jumps to a different column while things are ticked and added. */
  function osColumns(d) {
    const l = lifeOf(), later = d > todayISO(), plan = dayPlan(d), habits = plan.filter((x) => x.it.kind === "habit").length, n = osCols();
    const size = { water: 236, supps: 128 + l.supps.length * 51 + (l.supps.some((s) => s.demo) ? 28 : 0), gym: 190 + gymOn(d).rows.length * 59, read: bookNow()?.demo ? 392 : 340, people: 118 + Math.min(4, l.people.length) * 60, money: 370, sleep: 292, food: 106 + Math.max(1, l.foods.length) * 46, mind: 366, cycle: 250 };
    const cards = [["tasks", 160 + (plan.length - habits) * 60, tasksCard], ["habits", habits ? 84 + habits * 59 : 0, habitsCard], ...cardsShown().filter((k) => !later || k === "gym").map((k) => [k, size[k], (x) => { const html = ROUTINE[k](x); return html ? `<section class="lf-card lf-r r-${k}" id="lf-${k}" aria-label="${LIFE_CARDS[k]}">${html}</section>` : ""; }])].filter((c) => c[1]);
    const table = state.settings.ui === "crm" && n > 1 && cards.shift(), key = [n, d, !!table, ...cards.map((c) => c[0])].join();
    if (lf.place?.key !== key) {
      const tall = Array.from({ length: n }, (_, i) => (table && n === 3 && i < 2 ? table[1] + 16 : 0)), at = {}, last = n > 1 ? cards.slice(-5) : [];
      for (const [k, h] of cards.slice(0, cards.length - last.length)) { const i = tall.indexOf(Math.min(...tall)); at[k] = i; tall[i] += h + 16; }
      // Every way to place the last ones: the one where the longest column is shortest
      let best = Infinity, pick = [];
      for (let w = 0; w < n ** last.length; w++) {
        const to = last.map((_, i) => Math.floor(w / n ** i) % n), t = [...tall]; last.forEach((c, i) => { t[to[i]] += c[1] + 16; });
        const high = Math.max(...t) + sum(t.map((x) => x * x)) / 1e8; if (high < best) { best = high; pick = to; }
      }
      last.forEach((c, i) => { at[c[0]] = pick[i]; });
      lf.place = { key, at };
    }
    const cols = (...list) => list.map((i) => `<div class="os-col" data-id="col-${i}">${cards.filter((c) => lf.place.at[c[0]] === i).map((c) => c[2](d)).join("")}</div>`).join("");
    if (table && n === 3) return `<div class="os-cols crm-cols"><div class="os-col">${table[2](d)}<div class="os-cols" style="--n:2">${cols(0, 1)}</div></div>${cols(2)}</div>`;
    return `${table ? table[2](d) : ""}<div class="os-cols" style="--n:${n}">${cols(...Array(n).keys())}</div>`;
  }
  function todayView(d) {
    const off = CARD_ORDER.filter((k) => !cardOn(k)), t = todayISO();
    return `${state.settings.ui === "crm" ? crmTop(d) : `<div class="os-top">${heroCard(d)}${ringCard(d)}</div>`}${osColumns(d)}
      ${d > t ? `<p class="lf-later">Water, supplements and the rest can be logged when the day comes. <button type="button" class="linkish" data-act="life-go" data-d="${t}">Back to today</button></p>` : off.length ? `<p class="lf-more"><span>Add a widget</span>${off.map((k) => `<button type="button" class="chip" data-act="life-show" data-k="${k}">${svg("plus")}${LIFE_CARDS[k]}</button>`).join("")}</p>` : ""}
      ${state.settings.ui === "crm" ? wantTable() : wantSection()}`;
  }

  /* ---------- what you want from the year ---------- */
  const goalStep = (g, s) => `<li class="${s.done ? "done" : ""}"><button type="button" class="lf-check" role="checkbox" aria-checked="${s.done}" data-act="os-step" data-id="${esc(g.id)}" data-k="${esc(s.id)}"><span class="lf-tick" aria-hidden="true">${svg("check")}</span><span><b>${esc(s.title)}</b>${s.item && !s.done ? `<small>${esc(relDay(s.date))}</small>` : ""}</span></button></li>`;
  function goalCard2(g, bal, full) {
    const v = goalNow(g, bal), n = goalPct(g, bal), cash = g.unit === "money", show = (x) => (cash ? W(x) : x.toLocaleString(LOCALE)), steps = goalSteps(g), open = steps.filter((s) => !s.done), habits = goalHabits(g);
    const list = full ? steps : [...open, ...steps.filter((s) => s.done)].slice(0, 3), more = steps.length - list.length;
    const sub = [v.target ? `${show(v.now)} of ${show(v.target)}${cash ? "" : ` ${g.unit}`}` : steps.length ? `${steps.length - open.length} of ${plural(steps.length, "step")}` : g.done ? "Done" : "", g.acct && "from your savings goal", g.due && `by ${fDateLong(g.due)}`].filter(Boolean).join(" · ");
    return `<article class="lf-card os-goal a-${g.area}${n >= 100 ? " full" : ""}" data-id="${esc(g.id)}"><header><span class="lf-ico a-${g.area}">${svg(areaById(g.area).icon)}</span><button type="button" class="lf-what" data-act="life-goal" data-id="${esc(g.id)}"><b>${esc(g.title)}</b>${sub ? `<small>${esc(sub)}</small>` : ""}</button><strong>${n}%</strong></header>${lifeBar((full ? "gf-" : "g-") + g.id, n, g.title)}
      ${list.length ? `<ul class="os-steps">${list.map((s) => goalStep(g, s)).join("")}</ul>` : ""}${more > 0 ? `<a class="os-more" href="#life/goals">${plural(more, "more step")}</a>` : ""}
      ${full && habits.length ? `<p class="os-feeds">${svg("repeat")}<span>${habits.map((h) => esc(h.title)).join(", ")}</span></p>` : ""}
      ${full ? `<form class="os-add os-addstep" data-id="${esc(g.id)}" autocomplete="off"><label class="sr" for="st-${esc(g.id)}">Add a step to ${esc(g.title)}</label><input id="st-${esc(g.id)}" maxlength="90" placeholder="Add a step" enterkeyhint="done" value="${esc(lf.step[g.id] || "")}"><button type="submit" class="lf-round" aria-label="Add step">${svg("plus")}</button></form>` : ""}
      ${v.target && !g.acct && !cash ? `<button type="button" class="btn small" data-act="life-goal-plus" data-id="${esc(g.id)}">${svg("plus")}1 ${esc(oneOf(g.unit))}</button>` : !v.target && !steps.length ? `<button type="button" class="btn small" data-act="life-goal-done" data-id="${esc(g.id)}">${svg(g.done ? "undo" : "check")}${g.done ? "Not done after all" : "Mark as done"}</button>` : ""}</article>`;
  }
  const oneOf = (unit) => (/ies$/.test(unit) ? unit.slice(0, -3) + "y" : /(?:ss|us|is)$/.test(unit) ? unit : unit.replace(/s$/, ""));
  const noGoals = (y) => `<section class="lf-card lf-gbar"><p><b>What do you want from ${y}?</b><span>Write it all down once. It becomes goals, habits and dates you can edit.</span></p><button type="button" class="btn small primary" data-act="life-brief">Tell me</button></section>`;
  function wantSection() {
    const y = goalsYear(), list = areaGoals(y), bal = balances();
    if (!list.length) return noGoals(y);
    return `<section class="os-want" aria-label="What you want from ${y}"><header class="lf-ch"><h2>What you want from ${y}</h2><span class="lf-tools"><span class="lf-note">${goalsPct(list, bal)}% of the way there</span><a class="btn small" href="#life/goals">All goals</a></span></header><div class="os-goals">${list.slice(0, 9).map((g) => goalCard2(g, bal)).join("")}</div></section>`;
  }

  /* ---------- People ---------- */
  function peopleView() {
    const map = touches(), list = peopleByNeed(map), t = todayISO(), due = list.filter((p) => personNow(p, map).due).length, n = list.filter((p) => personNow(p, map).today).length;
    const card = (p) => { const s = personNow(p, map), did = dayLog(t).pc?.[p.id] || ""; return `<article class="lf-card os-pcard${s.today ? " today" : s.due ? " due" : ""}" data-id="${esc(p.id)}"><header>${face(p)}<button type="button" class="lf-what" data-act="os-person" data-id="${esc(p.id)}"><b>${esc(p.name)}${p.demo ? EG : ""}</b><small>${esc([p.rel, p.every && everyText(p.every)].filter(Boolean).join(" · ") || "Tap to edit")}</small></button></header>
      <p class="os-last">${svg(s.today ? "check" : "clock")}<span>${esc(s.text)}${s.due ? `<small>Time to get in touch</small>` : ""}</span></p>
      <div class="os-touch" role="group" aria-label="${esc(p.name)} today">${[["c", "phone"], ["s", "eye"], ["t", "chat"]].map(([k, icon]) => `<button type="button" class="btn small" data-act="os-touch" data-id="${esc(p.id)}" data-k="${k}" data-d="${t}" aria-pressed="${did.includes(k)}">${svg(icon)}${TOUCH[k]}</button>`).join("")}</div></article>`; };
    return `${lifeHead("People", list.length ? [n ? `${n} in touch today` : "Nobody yet today", due && `${due} to reach out to`].filter(Boolean).join(", ") : "", `<button type="button" class="btn small primary" data-act="os-person">${svg("plus")}Person</button>`)}
      ${list.some((p) => p.demo) ? `<div class="lf-card os-egs">${examples("people", "These are examples. Edit them into your own people, or add new ones.")}</div>` : ""}
      ${list.length ? `<div class="os-pgrid">${list.map(card).join("")}</div>` : `<div class="empty"><h3>Who matters to you?</h3><p>Add a few people and see when you last called, saw or texted them.</p><button type="button" class="btn primary" data-act="os-person">${svg("plus")}Add someone</button></div>`}
      <p class="lf-note os-tip">On Today you can also type “called Mom” or “met Sam”.</p>`;
  }
