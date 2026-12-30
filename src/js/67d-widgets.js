  /* ================= the widgets: supplements, books, workouts, people and goal steps ================= */
  /* ---------- what one tap or a few words log ---------- */
  const setTick = (id, d, on) => editDay(d, (log) => { log.t = { ...log.t }; if (on) log.t[id] = 1; else delete log.t[id]; });
  /* "Call Mom" on the plan is the same thing as calling Mom, so ticking one also marks the other. Kaizen doesn't show the examples, so it leaves them alone. */
  const REACH = [["c", /^(?:video[\s-]?call|face\s?time|call|phone|ring|speak\s+(?:to|with)|talk\s+(?:to|with))\s+/i], ["t", /^(?:text|message|whatsapp|email|write\s+to)\s+/i], ["s", /^(?:meet(?:\s+up)?(?:\s+with)?|see|visit|catch\s+up\s+with|hang\s+out\s+with|(?:breakfast|brunch|lunch|dinner|coffee|tea|drinks)\s+with)\s+/i]];
  function reachOf(title) {
    for (const [how, re] of REACH) if (re.test(title)) { const p = findPerson(title.replace(re, "").replace(/^(?:my|our)\s+/i, "").replace(/\s+(?:about|for|at|on|in|from|regarding|again|today|tonight|tomorrow)\b.*$/i, "")); if (p && !(p.demo && isKaizen())) return { id: p.id, how }; }
    return null;
  }
  function tickItem(it, d, on, link = true) {
    if (!it) return;
    if (!it.rep && it.date !== d && d === todayISO()) it.date = d; // something left over, or done early, is finished today
    const day = it.rep ? d : it.date, who = link && day <= todayISO() && reachOf(it.title);
    setTick(it.id, day, on);
    if (who) touchPerson(who.id, who.how, day, on, false);
  }
  function touchPerson(id, how, d, on, link = true) {
    const p = lifeOf().people.find((x) => x.id === id); if (!p) return;
    mine(p);
    editDay(d, (log) => { const s = new Set(log.pc?.[id] || ""); if (on) s.add(how); else s.delete(how); log.pc = { ...log.pc, [id]: [...s].join("") }; });
    const same = link && dayPlan(d).find((x) => { const r = x.done !== on && reachOf(x.it.title); return r && r.id === id && r.how === how; });
    if (same) tickItem(same.it, d, on, false);
  }
  function takeSupp(id, name, d) {
    const l = lifeOf(); let s = l.supps.find((x) => x.id === id) || l.supps.find((x) => name && suppKey(x.name) === suppKey(name));
    if (!s && !name) return;
    if (!s) l.supps.push(s = { id: uid(), name: lifeText(name, 50), dose: "", when: "any" });
    mine(s); editDay(d, (log) => { log.sp = { ...log.sp, [s.id]: 1 }; });
  }

  /* ---------- books ---------- */
  /* Pages count for the day and move the book on. A reading habit on the plan ticks itself once its pages are read, except in Kaizen. */
  function readMore(n, d, book = bookNow()) {
    let was = 0, now = 0;
    editDay(d, (log) => { was = log.rd || 0; now = log.rd = Math.max(0, Math.min(5000, was + n)); });
    if (book && now !== was && !(book.demo && isKaizen())) { book.page = Math.max(0, Math.min(book.pages || 20000, book.page + now - was)); mine(book); }
    const h = !isKaizen() && habitLike(READ_HABIT, dayPlan(d)); if (!h || /\b(?:min|mins|minutes?|hours?)\b/i.test(h.it.title)) return;
    const need = Number(h.it.title.match(/(\d+)\s*(?:(?:-|–|to)\s*\d+\s*)?pages?\b/i)?.[1]) || lifeOf().set.read;
    if ((was >= need) !== (now >= need) && h.done !== (now >= need)) setTick(h.id, d, now >= need);
  }
  /* A page number: what's new since the last one counts as read today, except the very first, which is only where the book was. */
  function setPage(book, page, d, count = book.page > 0) {
    const to = Math.max(0, Math.min(book.pages || 20000, page)), by = to - book.page;
    if (by > 0 && count) readMore(by, d, book); else { book.page = to; mine(book); }
  }
  function finishBook(b, d = todayISO()) { if (!b) return; mine(b); b.done = d; if (b.pages) b.page = b.pages; }
  function openBook({ book, name, author = "" }) {
    const l = lifeOf(), b = l.books.find((x) => x.id === book) || { id: uid(), title: lifeText(name, 80), author: lifeText(author, 60), pages: 0, page: 0, quote: "", done: "" };
    mine(b).done = "";
    l.books = [b, ...l.books.filter((x) => x !== b && !x.demo)];
    return b;
  }
  /* The one line for a book in Kaizen's settings: a new title is a new book, unless a title is all there was. */
  function nameBook(l, title) {
    const b = l.books.find((x) => !x.done && !x.demo), plain = b && !b.author && !b.pages && !b.page;
    if (b && b.title === title) return;
    if (plain && title) b.title = title; else if (plain) l.books = l.books.filter((x) => x !== b); else if (title) openBook({ name: title });
  }
  const saidBook = (x) => (x.book ? lifeOf().books.find((b) => b.id === x.book) : x.name ? findBook(x.name) || openBook(x) : bookNow());

  /* ---------- workouts ---------- */
  function logSet(d, x, set, plan = gymOn(d).plan) {
    editDay(d, (log) => {
      const wo = log.wo = log.wo ? { ...log.wo, ex: [...log.wo.ex] } : { ...(plan ? { p: plan.id } : {}), n: plan?.name || "Workout", ex: [] }, i = wo.ex.findIndex((y) => y.id === x.id);
      if (i < 0) wo.ex.push({ id: x.id, n: x.name, ...(x.unit && x.unit !== "reps" ? { u: x.unit } : {}), s: [set] }); else wo.ex[i] = { ...wo.ex[i], s: [...wo.ex[i].s, set] };
    });
    if (plan) mine(plan);
    const g = gymOn(d); if (g.plan?.ex.length && !g.done && g.rows.every((y) => y.did.length >= y.sets)) finishGym(d, true);
  }
  function dropSet(d, id, i) { editDay(d, (log) => { log.wo = { ...log.wo, ex: log.wo.ex.map((x) => (x.id === id ? { ...x, s: x.s.filter((_, j) => j !== i) } : x)).filter((x) => x.s.length) }; }); }
  function finishGym(d, on, plan = gymOn(d).plan) {
    editDay(d, (log) => { log.wo = { ...(log.wo || { ...(plan ? { p: plan.id } : {}), n: plan?.name || "Workout", ex: [] }) }; if (on) log.wo.done = 1; else delete log.wo.done; });
    if (plan && on) mine(plan);
    const h = habitLike(GYM_HABIT, dayPlan(d)); if (h && h.done !== on) setTick(h.id, d, on);
  }

  /* What typed words log, by the widget they belong to. */
  const LOG_NEW = {
    supp: (x) => takeSupp(x.log.sp, x.name, x.date),
    supps: (x) => x.ids.forEach((id) => takeSupp(id, "", x.date)),
    read: (x) => readMore(x.log.rd, x.date, saidBook(x)),
    page: (x) => { const b = saidBook(x); if (b) setPage(b, x.page, x.date); },
    person: (x) => { let p = lifeOf().people.find((y) => y.id === x.who.id) || findPerson(x.who.name); if (!p) lifeOf().people.push(p = { id: uid(), name: x.who.name, rel: x.who.rel || "", every: 0, last: "" }); touchPerson(p.id, x.how, x.date, true); },
    set: ({ set: s, date }) => { const g = gymOn(date), x = g.rows.find((y) => byName(y.name, s.name)) || { id: uid(), name: s.name, unit: s.unit }; for (let i = 0; i < s.sets; i++) logSet(date, x, [s.reps, s.kg], g.plan); },
    gym: (x) => finishGym(x.date, true),
  };

  /* ---------- taps on the widgets ---------- */
  function osAct(k, el, d) {
    const { id, by } = el.dataset, key = el.dataset.k, l = lifeOf(), day = lf.day, t = todayISO(), book = l.books.find((x) => x.id === id);
    if (k === "undo") undoSaid();
    if (k === "water") lifeDo(() => editDay(day, (log) => { log.w = Math.min(60, (log.w || 0) + Number(by)); }));
    if (k === "read") lifeDo(() => readMore(Number(by), day));
    if (k === "book") bookForm(book);
    if (k === "bookdone") lifeDo(() => finishBook(book, day), `${book.title} finished`);
    if (k === "page") pageSheet(book, day);
    if (k === "touch") { const on = !(dayLog(d).pc?.[id] || "").includes(key); lifeDo(() => touchPerson(id, key, d, on)); }
    if (k === "person") personForm(l.people.find((x) => x.id === id));
    if (k === "clear") lifeDo((y) => { y[key] = ownOf(y[key]); }, "Examples removed");
    if (k === "plan") planForm(l.plans.find((x) => x.id === id));
    if (k === "pick") openMenu(el, [...l.plans.map((p) => ({ label: p.name, icon: "gym", run: () => gymSheet(d, "", p) })), { label: "New session", icon: "plus", run: () => planForm() }]);
    if (k === "gym") gymSheet(d, id);
    if (k === "set") { const g = gymOn(d), x = g.rows.find((y) => y.id === id); if (x.did.length >= x.sets) gymSheet(d, id); else lifeDo(() => logSet(d, x, nextSet(x, d), g.plan)); }
    if (k === "step") lifeDo(() => {
      const it = itemById(key); // a step is its own, or a to-do on the plan
      if (it) { const on = !dayLog(it.date).t?.[it.id]; tickItem(it, on ? t : it.date, on); }
      else { const s = l.goals.find((g) => g.id === id).steps.find((x) => x.id === key); s.done = !s.done; }
    });
  }
  /* A set starts from the one before it, then the same set last time, then the target. */
  const nextSet = (x, d) => { const last = lastSets(x, d)?.s; return x.did.length ? x.did[x.did.length - 1] : last ? last[0] : [x.reps, x.kg || 0]; };

  function gymSheet(d, exId = "", chosen = null) {
    let open = "", reps = "", kg = "", add = "";
    const now = () => gymOn(d, dayLog(d), chosen), todo = (g) => g.rows.find((x) => x.did.length < x.sets);
    const go = (id) => { const x = now().rows.find((y) => y.id === id); open = x ? id : ""; if (x) { const s = nextSet(x, d); reps = s[0]; kg = s[1] || ""; } };
    const unit = (x) => (x.unit === "reps" ? "Reps" : x.unit === "sec" ? "Seconds" : "Minutes");
    const row = (x) => {
      const on = x.id === open, last = on && lastSets(x, d), n = x.did.length;
      return `<li class="gs${on ? " open" : ""}${n >= x.sets ? " done" : ""}" data-id="${esc(x.id)}"><button type="button" class="gs-h" data-act="sheet" data-k="open:${esc(x.id)}" aria-expanded="${on}"><span class="lf-tick" aria-hidden="true">${svg("check")}</span><span class="min0"><b>${esc(x.name)}</b><small>${esc([repsText(x), kgText(x.kg)].filter(Boolean).join(" · "))}</small></span><span class="os-n">${n} of ${x.sets}</span></button>
        ${on ? `<div class="gs-b">${n ? `<div class="gs-sets" role="group" aria-label="Sets done">${x.did.map((s, i) => `<button type="button" class="chip small" data-act="sheet" data-k="drop:${i}" aria-label="Remove set ${i + 1}, ${esc(setsText([s], x.unit))}">${esc(`${s[0]}${s[1] ? ` × ${kgText(s[1])}` : x.unit === "reps" ? "" : ` ${x.unit}`}`)}${svg("x")}</button>`).join("")}</div>` : ""}
          ${last ? `<p class="hint">Last time, ${esc(fDate(last.d))}: ${esc(setsText(last.s, x.unit))}</p>` : ""}
          <div class="gs-in"><label class="field"><span class="lab">${unit(x)}</span><input class="input" id="gs-reps" type="number" inputmode="numeric" min="1" max="2000" value="${reps}"></label><label class="field"><span class="lab">Weight</span><span class="lf-num"><input class="input" id="gs-kg" type="number" inputmode="decimal" min="0" max="1000" step="0.5" value="${kg}" placeholder="0"><span>kg</span></span></label><button type="submit" class="btn primary" data-id="${esc(x.id)}">${svg("plus")}Set ${n + 1}</button></div></div>` : ""}</li>`;
    };
    const draw = () => {
      const g = now(); if (!$("#sheet-body")) return;
      paint($("#sheet-body"), `<p class="sheet-intro">${g.done ? "Finished. You can still change the sets." : g.rows.length ? `${g.full} of ${plural(g.rows.length, "exercise")} done${g.total > g.n ? `, ${plural(g.total - g.n, "set")} to go` : ""}.` : "Add what you did, one exercise at a time."}</p>${g.rows.length ? lifeBar("gs", g.pct, "Workout") : ""}
        <ul class="gs-list">${g.rows.map(row).join("")}</ul>
        <div class="gs-add"><label class="sr" for="gs-new">Add an exercise</label><input class="input" id="gs-new" maxlength="50" list="gx-list" autocomplete="off" placeholder="Add an exercise" value="${esc(add)}"><button type="button" class="btn" data-act="sheet" data-k="add">${svg("plus")}Add</button></div>${exerciseList()}`);
      $$("#sheet-body [data-p]").forEach((x) => { void x.offsetWidth; x.style.setProperty("--p", x.dataset.p); });
      paint($("#sheet-foot"), `${g.plan ? `<button type="button" class="btn" data-act="sheet" data-k="edit">Edit session</button>` : ""}<span class="spacer"></span><button type="button" class="btn${g.done ? "" : " primary"}" data-act="sheet" data-k="finish">${g.done ? "Not finished after all" : "Finish workout"}</button>`);
    };
    const log = () => {
      const g = now(), x = g.rows.find((y) => y.id === open), n = lifeInt(reps, 1, 2000, 0); if (!x) return;
      if (!n) { $("#gs-reps")?.focus(); return; }
      lifeDo(() => logSet(d, x, [n, lifeNum(kg, 1000)], g.plan));
      const after = now(), y = after.rows.find((z) => z.id === open);
      if (y.did.length === y.sets && todo(after)) { go(todo(after).id); draw(); $(`.gs.open .gs-h`)?.scrollIntoView({ block: "nearest", behavior: reduced ? "auto" : "smooth" }); } else { go(open); draw(); }
      if (after.done && !g.done) { closeSheet(); toast(`${after.name} finished`); }
    };
    const addNew = () => { const name = lifeText(add, 50), g = now(); if (!name) { $("#gs-new").focus(); return; } const have = g.rows.find((x) => byName(x.name, name)), x = have || { id: uid(), name, unit: "reps" }; add = ""; if (!have) lifeDo(() => logSet(d, x, [10, 0], g.plan)); go(x.id); draw(); $("#gs-reps")?.focus(); };
    openSheet({
      title: now().name || "Workout", body: "", foot: `<span></span>`,
      onMount(card) {
        go(exId || todo(now())?.id || now().rows[0]?.id || ""); draw();
        card.addEventListener("input", (e) => { const v = e.target.value; if (e.target.id === "gs-reps") reps = v; if (e.target.id === "gs-kg") kg = v; if (e.target.id === "gs-new") add = v; });
      },
      onAct(k) {
        const i = k.indexOf(":"), a = i < 0 ? k : k.slice(0, i), v = k.slice(i + 1);
        if (a === "open") { go(open === v ? "" : v); draw(); }
        if (a === "drop") { lifeDo(() => dropSet(d, open, Number(v))); go(open); draw(); }
        if (a === "add") addNew();
        if (a === "edit") { const p = now().plan; closeSheet(); planForm(p); }
        if (a === "finish") { const g = now(); lifeDo(() => finishGym(d, !g.done, g.plan)); if (g.done) draw(); else { closeSheet(); toast(`${g.name || "Workout"} finished`); } }
      },
      onSubmit() { if (document.activeElement?.id === "gs-new") addNew(); else log(); return false; },
    });
  }

  /* ---------- forms ---------- */
  const EXERCISES = ["Squats", "Push-ups", "Pull-ups", "Lunges", "Plank", "Glute bridges", "Crunches", "Burpees", "Deadlift", "Bench press", "Overhead press", "Rows", "Biceps curls", "Leg press", "Calf raises", "Jumping jacks", "Mountain climbers", "Brisk walk", "Run", "Cycling", "Stretch"];
  const exerciseList = () => `<datalist id="gx-list">${EXERCISES.map((x) => `<option value="${x}">`).join("")}</datalist>`;
  const daysText = (days) => (!days.length ? "No set days" : days.length === 7 ? "Every day" : days.join() === "1,2,3,4,5" ? "Weekdays" : days.join() === "0,6" ? "Weekends" : WEEK_ORDER.filter((d) => days.includes(d)).map((d) => DAY_SHORT[d]).join(", "));
  const everyText = (n) => (n === 1 ? "every day" : n === 7 ? "every week" : n === 30 ? "every month" : n % 7 === 0 ? `every ${n / 7} weeks` : `every ${n} days`);
  function planForm(p) {
    const blank = () => ({ id: uid(), name: "", sets: 3, reps: 10, kg: 0, unit: "reps" });
    let days = [...(p?.days || [])], ex = p?.ex.length ? p.ex.map((x) => ({ ...x })) : [blank()];
    const num = (i, f, v, label, max) => `<label class="gx-n"><span>${label}</span><input class="input" type="number" inputmode="decimal" min="${f === "kg" ? 0 : 1}" max="${max}"${f === "kg" ? ' step="0.5" placeholder="0"' : ""} data-gx="${f}" data-i="${i}" id="gx-${f}-${i}" value="${v || ""}"></label>`;
    const rows = () => ex.map((x, i) => `<li><div class="gx-t"><label class="sr" for="gx-name-${i}">Exercise ${i + 1}</label><input class="input" id="gx-name-${i}" data-gx="name" data-i="${i}" maxlength="50" list="gx-list" autocomplete="off" placeholder="Exercise" value="${esc(x.name)}"><button type="button" class="icon-btn" data-act="sheet" data-k="del:${i}" aria-label="Remove ${esc(x.name || `exercise ${i + 1}`)}">${svg("x")}</button></div>
      <div class="gx-r">${num(i, "sets", x.sets, "Sets", 30)}${num(i, "reps", x.reps, "Each", 2000)}<label class="gx-n"><span>Count</span><span class="select-wrap full"><select class="select" data-gx="unit" data-i="${i}" id="gx-unit-${i}">${opts([["reps", "Reps"], ["sec", "Seconds"], ["min", "Minutes"]], x.unit)}</select>${svg("down")}</span></label>${num(i, "kg", x.kg, "Kg", 1000)}</div></li>`).join("");
    openSheet({
      title: p ? "Edit session" : "New session",
      body: `<label class="field"><span class="lab">Name</span><input class="input" id="gp-name" maxlength="40" autofocus autocomplete="off" value="${esc(p?.name || "")}" placeholder="Upper body"><p class="err" id="e-gp" hidden></p></label>
        <div class="field"><span class="lab">Days</span><div class="lf-pick" role="group" aria-label="Days">${WEEK_ORDER.map((d) => `<button type="button" data-act="sheet" data-k="day:${d}" aria-pressed="${days.includes(d)}">${DAY_SHORT[d]}</button>`).join("")}</div></div>
        <div class="field"><span class="lab">Exercises</span><ul class="gx" id="gp-ex">${rows()}</ul><div class="lf-links"><button type="button" data-act="sheet" data-k="more">${svg("plus")}Add an exercise</button></div></div>${exerciseList()}`,
      foot: p ? FOOT_EDIT() : FOOT_ADD("Add session"),
      onMount(card) { card.addEventListener("input", (e) => { const { gx, i } = e.target.dataset; if (gx) ex[i][gx] = e.target.value; }); },
      onAct(k, el) {
        const [a, v] = k.split(":");
        if (a === "day") { const d = Number(v); days = days.includes(d) ? days.filter((x) => x !== d) : [...days, d]; el.setAttribute("aria-pressed", days.includes(d)); }
        if (a === "del") ex.splice(Number(v), 1);
        if (a === "more") ex.push(blank());
        if (a !== "day") { paint($("#gp-ex"), rows()); if (a === "more") $(`#gx-name-${ex.length - 1}`).focus(); }
      },
      onDelete() { closeSheet(); lifeDo((l) => { l.plans = l.plans.filter((x) => x.id !== p.id); }, `${p.name} deleted`); },
      onSubmit() {
        const name = val("gp-name"); if (!name) { showErr("e-gp", "What is it called?"); return stop("gp-name"); }
        const next = cleanPlanned({ id: p?.id, name, days, ex: ex.filter((x) => String(x.name).trim()) });
        // A session made here takes the place of the example ones
        lifeDo((l) => { const i = l.plans.findIndex((x) => x.id === p?.id); if (i < 0) l.plans = [...ownOf(l.plans), next]; else l.plans[i] = next; }, p ? "Saved" : `${name} added`);
      },
    });
  }
  function personForm(p) {
    const every = p?.every || 0, choices = [...new Set([0, 1, 3, 7, 14, 30, 90, every])].sort((a, b) => a - b);
    openSheet({
      title: p ? "Edit person" : "Add someone",
      body: `<label class="field"><span class="lab">Name</span><input class="input" id="pf-name" maxlength="40" autofocus autocomplete="off" value="${esc(p?.name || "")}" placeholder="Mom"><p class="err" id="e-pf" hidden></p></label>
        <div class="grid2"><label class="field"><span class="lab">Who they are <span class="opt-lab">(optional)</span></span><input class="input" id="pf-rel" maxlength="30" autocomplete="off" list="pf-list" value="${esc(p?.rel || "")}" placeholder="Family"><datalist id="pf-list">${["Family", "Friend", "Partner", "Work", "Client", "Neighbour"].map((x) => `<option value="${x}">`).join("")}</datalist></label>
        <label class="field"><span class="lab">Get in touch</span>${select("pf-every", choices.map((n) => [String(n), n ? everyText(n).replace(/^e/, "E") : "No reminder"]), String(every))}</label></div>
        <label class="field"><span class="lab">Last in touch <span class="opt-lab">(if you know)</span></span><input class="input" type="date" id="pf-last" max="${todayISO()}" value="${p?.last || ""}"></label><p class="hint">Calls, meetings and texts you log are added to this by themselves.</p>`,
      foot: p ? FOOT_EDIT() : FOOT_ADD("Add"),
      onDelete() { closeSheet(); lifeDo((l) => { l.people = l.people.filter((x) => x.id !== p.id); }, `${p.name} removed`); },
      onSubmit() {
        const name = val("pf-name"); if (!name) { showErr("e-pf", "Who is it?"); return stop("pf-name"); }
        const next = { id: p?.id || uid(), name, rel: val("pf-rel"), every: Number(val("pf-every")), last: val("pf-last") > todayISO() ? todayISO() : val("pf-last") };
        lifeDo((l) => { const i = l.people.findIndex((x) => x.id === p?.id); if (i < 0) l.people.push(next); else l.people[i] = next; }, p ? "Saved" : `${name} added`);
      },
    });
  }
  function bookForm(b) {
    openSheet({
      title: b ? "Edit book" : "New book",
      body: `<label class="field"><span class="lab">Title</span><input class="input" id="bk-title" maxlength="80" autofocus autocomplete="off" value="${esc(b?.title || "")}" placeholder="Atomic Habits"><p class="err" id="e-bk" hidden></p></label>
        <label class="field"><span class="lab">Author <span class="opt-lab">(optional)</span></span><input class="input" id="bk-author" maxlength="60" autocomplete="off" value="${esc(b?.author || "")}"></label>
        <div class="grid2"><label class="field"><span class="lab">Pages in all</span><input class="input" id="bk-pages" type="number" inputmode="numeric" min="0" max="20000" value="${b?.pages || ""}" placeholder="320"></label><label class="field"><span class="lab">You're on page</span><input class="input" id="bk-page" type="number" inputmode="numeric" min="0" max="20000" value="${b?.page || ""}" placeholder="0"></label></div>
        <label class="field"><span class="lab">A line you like <span class="opt-lab">(optional)</span></span><textarea class="input lf-area" id="bk-quote" rows="2" maxlength="280">${esc(b?.quote || "")}</textarea></label>
        ${b ? `<label class="check"><input type="checkbox" id="bk-done"${b.done ? " checked" : ""}><span>Finished${b.done ? ` on ${fDate(b.done)}` : ""}</span></label>` : ""}`,
      foot: b ? FOOT_EDIT() : FOOT_ADD("Add book"),
      onDelete() { closeSheet(); lifeDo((l) => { l.books = l.books.filter((x) => x.id !== b.id); }, `${b.title} removed`); },
      onSubmit() {
        const title = val("bk-title"); if (!title) { showErr("e-bk", "What is it called?"); return stop("bk-title"); }
        const pages = lifeInt(val("bk-pages"), 0, 20000, 0), done = b && $("#bk-done").checked, next = { id: b?.id || uid(), title, author: val("bk-author"), pages, page: Math.min(pages || 20000, lifeInt(val("bk-page"), 0, 20000, 0)), quote: lifeText(val("bk-quote"), 280), done: done ? b.done || todayISO() : "" };
        lifeDo((l) => { const i = l.books.findIndex((x) => x.id === b?.id); if (i < 0) l.books = [next, ...ownOf(l.books)]; else l.books[i] = next; }, b ? "Saved" : `${title} added`);
      },
    });
  }
  function pageSheet(b, d) {
    openSheet({
      title: b.title,
      body: `<label class="field"><span class="lab">You're on page${b.pages ? ` <span class="opt-lab">(of ${b.pages})</span>` : ""}</span><input class="input" id="pg-n" type="number" inputmode="numeric" min="0" max="${b.pages || 20000}" autofocus value="${b.page || ""}" placeholder="0"></label><label class="check"><input type="checkbox" id="pg-count"${b.page ? " checked" : ""}><span>Count the new pages as read ${d === todayISO() ? "today" : `on ${esc(fDay(d))}`}</span></label>`,
      foot: FOOT_ADD("Save"),
      onSubmit() { const n = lifeInt(val("pg-n"), 0, 20000, -1), count = $("#pg-count").checked; if (n < 0) return stop("pg-n"); lifeDo(() => setPage(b, n, d, count)); },
    });
  }
  /* The steps of a goal come back from the form as lines. A step that's still there keeps its tick, also when only its words changed. */
  function sameSteps(titles, steps) {
    const left = new Set(steps), take = (s) => (s && left.delete(s) ? s : null), out = titles.map((t) => take(steps.find((s) => s.title === t && left.has(s))));
    return titles.map((title, i) => { const s = out[i] || (titles.length === steps.length && take(steps[i])); return s ? { ...s, title } : { id: uid(), title, done: false }; });
  }

  /* ---------- adding a task or a step right in its card ---------- */
  function addTask() {
    const text = lf.task.trim(), d = lf.day; if (!text) { $("#os-new").focus(); return; }
    // "Dentist Tue 4pm" lands on its day; anything else is a task for the day on screen
    const c = readClause(text), known = c && (c.k === "todo" || c.k === "event") && (c.time || (c.date && !c.noDate)), it = cleanItem({ ...(known ? c : { title: text }), id: "", kind: known && c.k === "event" ? "event" : "todo", rep: null, date: known && c.date && !c.noDate ? c.date : d, time: lf.taskAt || (known ? c.time : "") });
    lf.task = lf.taskAt = "";
    lifeDo((l) => { l.items.push(it); });
    if (document.activeElement?.id === "os-at") $("#os-new").focus({ preventScroll: true }); // ready for the next one
    if (it.date !== d) toast(`${it.title} added to ${fDay(it.date)}`);
  }
  document.addEventListener("submit", (e) => {
    const f = e.target;
    if (f.id === "os-add") { e.preventDefault(); addTask(); }
    if (f.classList.contains("os-addstep")) { e.preventDefault(); const { id } = f.dataset, title = lifeText(lf.step[id], 90); if (!title) return; lf.step[id] = ""; lifeDo((l) => { const g = l.goals.find((x) => x.id === id); g.steps = [...(g.steps || []), { id: uid(), title, done: false }]; }); }
  });
  document.addEventListener("input", (e) => {
    const t = e.target;
    if (t.id === "os-new") lf.task = t.value;
    if (t.id === "os-at") lf.taskAt = t.value;
    if (t.id.startsWith("st-")) lf.step[t.form.dataset.id] = t.value;
  });
