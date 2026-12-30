  /* ================= life planner: forms and actions ================= */
  const itemById = (id) => lifeOf().items.find((x) => x.id === id);
  const areaSelect = (id, sel) => select(id, [["", "None"], ...AREAS.map((a) => [a.id, a.name])], sel);
  const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0];

  /* ---------- the sentence, and longer lists ---------- */
  const FOUND = {
    event: ["Your week", "calendar"], todo: ["Your week", "check"], habit: ["Your week", "repeat"], goal: ["Goals", "target"], note: ["Notes", "note"], supp: ["Routines", "pill"], food: ["Routines", "leaf"],
    sleepNote: ["Routines", "moon"], target: ["Routines", "sliders"], log: ["Logged", "check"], period: ["Logged", "cycle"], money: ["Spent", "wallet"], tick: ["Logged", "check"], step: ["Goals", "target"], book: ["Logged", "book"],
  };
  const FOUND_NAME = { event: "Event", todo: "To-do", habit: "Habit", goal: "Goal", note: "Note", supp: "Supplement", food: "Food note", sleepNote: "Sleep note", target: "Daily target", log: "Log", period: "Cycle", money: "Money entry", tick: "Done", step: "Goal step", book: "Book" };
  function foundMeta(x) {
    if (x.k === "goal") return [areaById(x.area).name, x.target && `${x.unit === "money" ? W(x.target) : `${x.target.toLocaleString(LOCALE)} ${x.unit}`}`, x.due ? `by ${fDateLong(x.due)}` : x.year].filter(Boolean).join(" · ");
    if (x.k === "supp") return [x.dose, SUPP_WHEN[x.when]].filter(Boolean).join(" · ");
    if (x.k === "money") return "Goes into your money entries";
    if (["log", "period", "tick", "step", "book"].includes(x.k)) return relDay(x.date);
    return x.rep || x.date ? whenText(x) : "";
  }
  /* One thing in a few words, for the chips under the sentence: an icon, what it is, and what happens to it. */
  const LOG_ICON = { sleep: "moon", water: "drop", mind: "sun", supp: "pill", supps: "pill", read: "book", page: "book", person: "people", set: "gym", gym: "gym" };
  function foundChip(x) {
    const day = x.date && x.date !== todayISO() ? relDay(x.date).toLowerCase() : "", w = x.what;
    if (x.k === "log") {
      const text = { supp: x.name, supps: plural((x.ids || []).length, "supplement"), read: plural(x.log?.rd || 0, "page"), page: `Page ${x.page}`, person: x.who?.name, set: x.set?.name, gym: "Workout" }[w] || x.title;
      const note = { supp: "taken", supps: "taken", read: `read${x.name ? ` of ${x.name}` : ""}`, page: x.name || bookNow()?.title || "reached", person: (TOUCH[x.how] || "").toLowerCase(), set: x.set && [`${x.set.sets > 1 ? `${x.set.sets} × ` : ""}${x.set.reps}${x.set.unit === "reps" ? "" : ` ${x.set.unit}`}`, kgText(x.set.kg)].filter(Boolean).join(", "), gym: "done" }[w] || "";
      return [LOG_ICON[w] || "check", text, [note, day].filter(Boolean).join(", ")];
    }
    if (x.k === "tick") return ["check", x.title, ["done", day].filter(Boolean).join(" ")];
    if (x.k === "step") return ["target", x.title, "goal step done"];
    if (x.k === "book") return ["book", x.what === "done" ? x.title.replace(/^Finished /, "") : x.name, x.what === "done" ? "finished" : "reading now"];
    if (KINDS[x.k]) return [FOUND[x.k][1], x.title, x.did ? ["done", day].filter(Boolean).join(" ") : x.k === "todo" && !x.time && (!x.date || x.date === todayISO()) ? "task for today" : whenText(x)];
    return [FOUND[x.k][1], x.title.length > 48 ? `${x.title.slice(0, 46)}…` : x.title, x.k === "money" ? "" : [FOUND_NAME[x.k].toLowerCase(), x.k === "supp" ? foundMeta(x) : ""].filter(Boolean).join(", ")];
  }
  function addFound(list, msg) {
    const at = slotNow();
    lifeDo((l) => {
      const has = (a, name) => a.some((x) => suppKey(x.name || x.title) === suppKey(name));
      for (const x of list) {
        if (KINDS[x.k]) { const it = cleanItem({ ...x, id: "", kind: x.k }); l.items.push(it); if (x.did) setTick(it.id, it.date, true); }
        else if (x.k === "tick") tickItem(itemById(x.id), x.date, true);
        else if (x.k === "step") { const s = l.goals.find((g) => g.id === x.id)?.steps?.find((y) => y.id === x.step); if (s) s.done = true; }
        else if (x.k === "book") { if (x.what === "done") finishBook(l.books.find((b) => b.id === x.book)); else openBook(x); }
        else if (x.k === "log" && LOG_NEW[x.what]) LOG_NEW[x.what](x);
        else if (x.k === "goal") l.goals.push(cleanGoal({ ...x, id: "" }));
        else if (x.k === "note") l.notes.unshift({ id: uid(), text: x.title.slice(0, 800), date: todayISO(), area: x.area || "" });
        else if (x.k === "supp") { const s = l.supps.find((y) => suppKey(y.name) === suppKey(x.title)); if (!s) l.supps.push({ id: uid(), name: x.title, dose: x.dose || "", when: x.when }); else { if (x.dose) s.dose = x.dose; if (x.when !== "any" && x.when !== s.when) { s.when = x.when; delete s.time; } mine(s); } }
        else if (x.k === "food" || x.k === "sleepNote") { const a = x.k === "food" ? l.foods : l.sleepNotes; if (!has(a, x.title)) a.push({ id: uid(), title: x.title }); }
        else if (x.k === "target") { Object.assign(l.set, x.set); l.set.sleepMax = Math.max(l.set.sleepMax, l.set.sleepMin); }
        else if (x.k === "period") { l.cycle.starts = [...new Set([...l.cycle.starts, x.date])].sort(); l.set.hide = l.set.hide.filter((k) => k !== "cycle"); }
        else if (x.k === "money") { const e = quickEntry(parseQuick(x.raw)); if (e) state.entries.push(e); }
        else if (x.k === "log") editDay(x.date, (log) => {
          const g = x.log;
          if (g.sl) log.sl = g.sl; if (g.up) log.up = g.up; if (g.bed) log.bed = g.bed;
          if ((g.up || g.bed) && log.up && log.bed && !list.some((y) => y.log?.sl && y.date === x.date)) log.sl = nightHours(log); // "went to bed at 11, woke up at 7"
          if (g.w) log.w = (log.w || 0) + g.w;
          for (const k of ["en", "fo"]) if (g[k] !== undefined) { log[k] = log[k] || Array(MIND_SLOTS).fill(0); log[k][at] = g[k]; }
        });
      }
    }, msg);
  }
  /* The same in one line, which is how Kaizen shows it while typing. */
  function foundLine(list) {
    if (!list.length) return "";
    if (list.length === 1) { const x = list[0], meta = foundMeta(x); return `${FOUND_NAME[x.k]}: ${x.title}${meta ? `, ${meta}` : ""}`; }
    const n = {}; for (const x of list) n[FOUND[x.k][0]] = (n[FOUND[x.k][0]] || 0) + 1;
    const say = { "Your week": (c) => `${c} for your week`, Goals: (c) => plural(c, "goal"), Notes: (c) => plural(c, "note"), Routines: (c) => plural(c, "routine"), Logged: (c) => `${c} to log`, Spent: (c) => plural(c, "money entry", "money entries") };
    return `${list.length} things: ${Object.entries(n).map(([k, c]) => say[k](c)).join(", ")}`;
  }
  /* A sentence goes straight into the widgets, and stays under the box as chips with a way back. A long list, or one with something
     missing, is shown first. Kaizen keeps its own way: one thing is added at once, more than one is shown first. */
  const SAY_MOST = 8;
  function lifeDump(text) {
    if (isKaizen()) { lifeDumpFirst(text); return; }
    const list = readSay(text), asks = list.filter((x) => x.k === "money" && !quickEntry(parseQuick(x.raw)));
    if (!list.length) { toast("I couldn't find anything in that. Try “dentist Tue 4pm”."); return; }
    if (list.length > SAY_MOST || text.length > 400 || (asks.length && list.length > 1)) { reviewSheet(list, { text }); return; }
    lf.draft = ""; lf.found = [];
    if (asks.length) { quickAdd(asks[0].raw); render(); return; } // needs an amount, a name or an account: the usual form asks for it
    lf.sorted = { list, text, before: JSON.stringify(state), at: commits + 1 };
    addFound(list);
    const told = $("#life-told"); if (told) told.textContent = `Sorted into your day: ${list.map((x) => foundChip(x).slice(1).filter(Boolean).join(" ")).join(", ")}`;
  }
  function lifeDumpFirst(text) {
    const list = readSay(text), one = list[0];
    if (!one) { toast("I couldn't find anything in that. Try “dentist Tue 4pm”."); return; }
    if (list.length > 1) { reviewSheet(list, { text }); return; }
    lf.draft = ""; lf.found = [];
    if (one.k === "money") { quickAdd(one.raw); render(); return; }
    const meta = foundMeta(one), l = lifeOf(), same = { supp: ownOf(l.supps), food: l.foods, sleepNote: l.sleepNotes }[one.k]?.some((x) => suppKey(x.name || x.title) === suppKey(one.title));
    addFound(list, `${one.title}${one.k === "log" || one.k === "book" ? " logged" : one.k === "tick" || one.k === "step" || one.did ? " ticked off" : same && !one.dose && (one.when || "any") === "any" ? " is already on your list" : ` ${same ? "updated" : "added"}${meta ? `: ${meta}` : ""}`}`);
  }
  function undoSaid() {
    const x = lf.sorted; if (!x || x.at !== commits) { lf.sorted = null; render(); return; }
    lf.sorted = null; state = normalize(JSON.parse(x.before)); commit();
    setDraft(x.text); $("#life-text")?.focus();
  }

  /* Everything found, to check before any of it is saved. */
  function reviewSheet(list, { text = "", by = "here", brief = "" } = {}) {
    list = list.map((x) => ({ ...x, on: true }));
    const row = (x, i) => {
      const meta = foundMeta(x), edit = KINDS[x.k] || x.k === "goal" || x.k === "note";
      const kinds = [["event", "Event"], ["todo", "To-do"], ["habit", "Habit"], ["goal", "Goal"], ["note", "Note"]];
      return `<li class="rv${x.on ? "" : " off"}"><input type="checkbox" data-rv-on="${i}" aria-label="Add ${esc(x.title)}"${x.on ? " checked" : ""}><details${x.open ? " open" : ""}><summary><span class="lf-ico a-${x.area || "none"}">${svg(FOUND[x.k][1])}</span><span class="min0"><b>${esc(x.title)}</b><small>${esc([FOUND_NAME[x.k], meta].filter(Boolean).join(" · "))}</small></span>${edit ? `<span class="rv-e">Edit</span>` : ""}</summary>
        ${edit ? `<div class="rv-f"><label class="field"><span class="lab">What</span><input class="input" data-rv="${i}" data-f="title" maxlength="90" value="${esc(x.title)}"></label><div class="grid2"><label class="field"><span class="lab">Kind</span><span class="select-wrap full"><select class="select" data-rv="${i}" data-f="k">${opts(kinds, x.k)}</select>${svg("down")}</span></label><label class="field"><span class="lab">Part of life</span><span class="select-wrap full"><select class="select" data-rv="${i}" data-f="area">${opts([["", "None"], ...AREAS.map((a) => [a.id, a.name])], x.area || "")}</select>${svg("down")}</span></label>${KINDS[x.k] ? `<label class="field"><span class="lab">Day</span><input class="input" type="date" data-rv="${i}" data-f="date" value="${x.date || ""}"></label><label class="field"><span class="lab">Time</span><input class="input" type="time" data-rv="${i}" data-f="time" value="${x.time || ""}"></label>` : ""}</div></div>` : ""}</details></li>`;
    };
    const paint = () => {
      const on = list.filter((x) => x.on).length, groups = [...new Set(list.map((x) => FOUND[x.k][0]))];
      $("#sheet-body").innerHTML = `<p class="sheet-intro">${by === "claude" ? "Claude sorted this from what you wrote." : "Sorted on this device from your words."} Check it, change anything, then add it.</p>
        ${groups.map((g) => `<section class="rv-g"><h3>${g}</h3><ul>${list.map((x, i) => (FOUND[x.k][0] === g ? row(x, i) : "")).join("")}</ul></section>`).join("")}
        ${by === "here" && text && hostAI() && state.settings.ai ? `<div class="set-line"><span>Not quite right?<small>Claude can sort it instead. Your text is sent to Claude, only when you tap this.</small></span><button type="button" class="btn small" data-act="sheet" data-k="claude">${svg("spark2")}Sort with Claude</button></div>` : ""}<p class="err" id="e-rv" hidden></p>`;
      const b = $("#rv-add"); b.textContent = on ? `Add ${plural(on, "thing")}` : "Nothing chosen"; b.disabled = !on;
    };
    openSheet({
      title: list.length === 1 ? "Is this right?" : `${list.length} things found`, body: "", foot: `<button type="button" class="btn" data-sheet-close>Back</button><button type="submit" class="btn primary" id="rv-add">Add</button>`,
      onMount(card) {
        paint();
        card.addEventListener("change", (e) => {
          const t = e.target;
          if (t.dataset.rvOn) { const x = list[t.dataset.rvOn]; x.open = false; x.on = t.checked; paint(); $(`[data-rv-on="${t.dataset.rvOn}"]`)?.focus(); return; }
          if (t.dataset.rv === undefined) return;
          const x = list[t.dataset.rv], f = t.dataset.f; x[f] = t.value; x.open = true;
          if (f === "k") { if (x.k === "habit" && !x.rep) x.rep = { f: "day", n: 1 }; if (KINDS[x.k] && !x.date) x.date = todayISO(); if (x.k !== "habit" && x.k !== "event") x.rep = null; if (x.k === "goal") Object.assign(x, goalParts(x.title), { year: goalsYear(), due: "", area: x.area || "growth" }); }
          if (f === "date" && x.rep?.f === "week" && isDate(x.date)) { if (x.rep.days.length === 1) x.rep.days = [parseISO(x.date).getDay()]; else while (!x.rep.days.includes(parseISO(x.date).getDay())) x.date = addDays(x.date, 1); }
          const at = [t.dataset.rv, f]; paint(); $(`[data-rv="${at[0]}"][data-f="${at[1]}"]`)?.focus();
        });
      },
      async onAct(k, el) {
        if (k !== "claude") return;
        el.disabled = true; el.textContent = "Sorting…";
        try { const next = await claudeSort(text, false); if ($("#rv-add")) reviewSheet(next, { text, by: "claude", brief }); }
        catch (e) { el.disabled = false; el.innerHTML = `${svg("spark2")}Sort with Claude`; showErr("e-rv", claudeErr(e)); }
      },
      onSubmit() {
        const pick = list.filter((x) => x.on && x.title.trim());
        if (!pick.length) return false;
        lf.draft = ""; lf.found = []; lf.sorted = null;
        closeSheet();
        if (brief) lifeOf().set.brief = brief;
        const asks = pick.filter((x) => x.k === "money" && !quickEntry(parseQuick(x.raw))), later = asks.slice(1).map((x) => x.said).join("\n");
        if (later) { lf.draft = later; lf.found = readSay(later); } // one form at a time: the others go back in the box
        const wait = later ? `${plural(asks.length - 1, "more money entry", "more money entries")} to finish ${asks.length > 2 ? "are" : "is"} back in the box` : "";
        if (asks.length < pick.length) addFound(pick, `${plural(pick.length - asks.length, "thing")} added${wait && `. ${wait}`}`); else { render(); if (wait) toast(wait); }
        if (!asks.length) return true;
        quickAdd(asks[0].raw); return false; // needs an amount in your currency, a name or an account: finish it in the usual form, which stays open
      },
    });
  }
  function helpSheet() {
    const list = [["Plans", ["dentist Tue 4pm", "lunch with Sam Saturday 1-2pm", "finish the deck by Friday"]], ["Things that repeat", ["pilates every Mon Wed 8am", "water the plants every 3 days", "rent on the 1st every month"]], ["Birthdays", ["mom's birthday Dec 20"]],
      ...(isKaizen() ? [["Log your day", ["slept 11pm to 6:30", "drank 2 glasses of water", "read 15 pages", "energy 4 focus 3"]]] : [["What you did", ["took zinc and magnesium", "read 20 pages", "squats 3x12 40kg", "called Mom", "slept 11pm to 6:30", "drank 2 glasses of water", "energy 4 focus 3"]], ["Books", ["started reading Deep Work by Cal Newport", "on page 120", "finished my book"]]]), ["Goals and targets", ["I want to learn Spanish in 2027", "drink 2 litres of water every day"]], ["Money", ["spent 250 on lunch"]], ["Notes", ["idea: film a morning routine"]]];
    openSheet({
      title: "What can I say?",
      body: `<p class="sheet-intro">Anything on your mind, in any order. Put several things in one go with commas or full stops, or just keep talking. Tap one to try it.</p>${list.map(([t, a]) => `<section class="rv-g"><h3>${t}</h3><div class="lf-ideas">${a.map((s) => `<button type="button" class="chip" data-act="sheet" data-k="${esc(s)}">${esc(s)}</button>`).join("")}</div></section>`).join("")}`,
      onAct(k) { closeSheet(); setDraft(k); $("#life-text")?.focus(); },
    });
  }
  function setDraft(text) {
    lf.draft = text; lf.found = text.trim() ? readSay(text) : [];
    const box = $("#life-text"); if (!box) return;
    box.value = text; growBox(); paintSaid();
    const b = $(".lf-send"); if (b) b.outerHTML = sendBtn();
  }

  /* ---------- one thing on the plan ---------- */
  function itemForm(item, day, preset = {}) {
    const x = item || { kind: preset.kind || "event", title: "", note: "", date: day, time: "", part: "", mins: 0, area: "", rep: preset.kind === "habit" ? { f: "day", n: 1 } : null };
    let kind = x.kind, rep = x.rep ? { ...x.rep, days: [...(x.rep.days || [parseISO(x.date).getDay()])] } : { f: "", n: 1, days: [parseISO(x.date).getDay()] };
    const moved = item && dayLog(day).m?.[item.id], t = todayISO(), mark = item ? gcalLink(item) : "";
    const units = { day: "days", week: "weeks", month: "months", year: "years" }, goals = lifeOf().goals.filter((g) => !g.done && g.year >= Number(t.slice(0, 4)) || g.id === x.goal), countable = (id) => !!goals.find((g) => g.id === id && g.target && !g.acct && g.unit !== "money");
    const repBody = () => `${rep.f === "week" ? `<div class="lf-pick" role="group" aria-label="Days of the week">${WEEK_ORDER.map((d) => `<button type="button" data-act="sheet" data-k="day:${d}" aria-pressed="${rep.days.includes(d)}">${DAY_SHORT[d]}</button>`).join("")}</div>` : ""}${rep.f ? `<div class="grid2"><label class="field"><span class="lab">Every</span><span class="lf-num"><input class="input" id="li-n" type="number" min="1" max="52" value="${rep.n || 1}"><span>${units[rep.f]}</span></span></label><label class="field"><span class="lab">Until <span class="opt-lab">(optional)</span></span><input class="input" type="date" id="li-until" value="${rep.until || ""}"></label></div>` : ""}`;
    openSheet({
      title: item ? "Edit" : "Add to your day",
      body: `<label class="field"><span class="lab">What</span><input class="input" id="li-title" maxlength="90" autofocus autocomplete="off" value="${esc(x.title)}" placeholder="Dentist"><p class="err" id="e-li" hidden></p></label>
        <div class="seg" role="group" aria-label="Kind" id="li-kind">${Object.entries(KINDS).map(([k, l]) => `<button type="button" data-act="sheet" data-k="kind:${k}" aria-pressed="${k === kind}">${l}</button>`).join("")}</div>
        <div class="grid2"><label class="field"><span class="lab">${item?.rep ? "Starts" : "Day"}</span><input class="input" type="date" id="li-date" value="${x.date}"></label><label class="field"><span class="lab">Time <span class="opt-lab">(optional)</span></span><input class="input" type="time" id="li-time" value="${x.time}"></label>
        <label class="field"><span class="lab">How long</span><span class="lf-num"><input class="input" id="li-mins" type="number" min="0" max="1440" step="5" value="${x.mins || ""}" placeholder="0"><span>min</span></span></label><label class="field"><span class="lab">If no time</span>${select("li-part", [["", "Any time"], ["m", "Morning"], ["a", "Afternoon"], ["e", "Evening"]], x.part)}</label></div>
        <label class="field"><span class="lab">Repeats</span>${select("li-rep", [["", "Doesn't repeat"], ["day", "By day"], ["week", "By week"], ["month", "By month"], ["year", "By year"]], rep.f)}</label><div class="lf-repb" id="li-repb">${repBody()}</div>
        <label class="field"><span class="lab">Part of life</span>${areaSelect("li-area", x.area)}</label>
        ${goals.length && (x.goal || !isKaizen()) ? `<label class="field"><span class="lab">Towards a goal <span class="opt-lab">(optional)</span></span>${select("li-goal", [["", "None"], ...goals.map((g) => [g.id, `${g.title} (${g.year})`])], x.goal || "")}</label><label class="check" id="li-cntw"${countable(x.goal) ? "" : " hidden"}><input type="checkbox" id="li-cnt"${x.cnt ? " checked" : ""}><span>Each time it's done adds 1 to the goal</span></label>` : ""}
        <label class="field"><span class="lab">Note <span class="opt-lab">(optional)</span></span><input class="input" id="li-note" maxlength="200" value="${esc(x.note)}"></label>
        ${item?.rep ? `<div class="lf-only"><p><b>Only on ${esc(fDay(day))}</b></p><label>Time<input type="time" class="input" id="li-only" value="${moved || x.time}"></label><button type="button" class="btn small" data-act="sheet" data-k="skip">Skip this one</button></div>` : ""}
        ${item && !item.rep && !dayLog(item.date).t?.[item.id] ? `<div class="lf-links"><button type="button" data-act="sheet" data-k="tomorrow">${svg("right")}Move to tomorrow</button></div>` : ""}
        ${mark ? `<div class="lf-links"><a href="${esc(mark)}" target="_blank" rel="noopener">${svg("calendar")}Add to Google Calendar</a></div>` : ""}<div id="data-confirm"></div>`,
      foot: item ? FOOT_EDIT() : FOOT_ADD("Add"),
      onMount(card) {
        card.addEventListener("change", (e) => {
          if (e.target.id === "li-rep") { rep.f = e.target.value; if (rep.f && kind === "todo") setKind("habit"); $("#li-repb").innerHTML = repBody(); }
          if (e.target.id === "li-goal") $("#li-cntw").hidden = !countable(e.target.value);
          if (e.target.id === "li-n") rep.n = lifeInt(e.target.value, 1, 52, 1);
          if (e.target.id === "li-until") rep.until = e.target.value;
          if (e.target.id === "li-date" && !item && isDate(e.target.value)) { rep.days = [parseISO(e.target.value).getDay()]; $("#li-repb").innerHTML = repBody(); }
        });
      },
      onAct(k, el) {
        const [a, v] = k.split(":");
        if (a === "kind") { setKind(v); if (v === "habit" && !rep.f) { rep.f = "day"; $("#li-rep").value = "day"; $("#li-repb").innerHTML = repBody(); } if (v === "todo" && rep.f) { rep.f = ""; $("#li-rep").value = ""; $("#li-repb").innerHTML = ""; } }
        if (a === "day") { const d = Number(v); rep.days = rep.days.includes(d) ? rep.days.filter((y) => y !== d) : [...rep.days, d]; el.setAttribute("aria-pressed", rep.days.includes(d)); }
        if (a === "skip") { closeSheet(); lifeDo(() => editDay(day, (log) => { (log.x ||= {})[item.id] = 1; }), `${item.title} skipped on ${fDay(day)}`); }
        if (a === "tomorrow") { const to = addDays(item.date < t ? t : item.date, 1); closeSheet(); lifeDo(() => { itemById(item.id).date = to; }, `${item.title} moved to ${relDay(to)}`); }
      },
      onDelete() {
        const gone = (all) => { closeSheet(); lifeDo((l) => { if (all) l.items = l.items.filter((y) => y.id !== item.id); else Object.assign(itemById(item.id).rep, { until: addDays(t, -1), off: 1 }); }, `${item.title} ${all ? "deleted" : "stopped"}`); };
        if (!item.rep || (item.rep.from || item.date) >= t) { gone(true); return; }
        const box = $("#data-confirm");
        box.innerHTML = `<div class="confirm"><p>Stop it from today and keep its history, or delete it completely?</p><div class="row-btns"><button type="button" class="btn small primary" id="li-stop">Stop from today</button><button type="button" class="btn small" id="li-gone">Delete it all</button></div></div>`;
        $("#li-stop").onclick = () => gone(false); $("#li-gone").onclick = () => gone(true); $("#li-stop").focus();
      },
      onSubmit() {
        const title = val("li-title"), date = val("li-date");
        if (!title) { showErr("e-li", "Give it a name."); return stop("li-title"); }
        if (!isDate(date)) { showErr("e-li", "Choose a day."); return stop("li-date"); }
        if (rep.f === "week" && !rep.days.length) { showErr("e-li", "Choose at least one day of the week."); return false; }
        const next = cleanItem({ ...x, id: item?.id, kind, title, date, time: val("li-time"), mins: val("li-mins") || 0, part: val("li-part"), area: val("li-area"), note: val("li-note"), goal: val("li-goal"), cnt: countable(val("li-goal")) && $("#li-cnt").checked, rep: rep.f ? { f: rep.f, n: rep.n, days: rep.days, until: rep.until } : null });
        const only = item?.rep && val("li-only"), shape = (y) => JSON.stringify([y.rep.f, y.rep.n, y.rep.days, y.date, y.time, y.part, y.mins]), over = (y) => !!y.rep.until && y.rep.until < t;
        if (next.rep && item?.rep?.from) next.rep.from = item.rep.from;
        if (next.rep && item?.rep?.off && next.rep.until === item.rep.until) next.rep.off = 1;
        lifeDo((l) => {
          const i = item ? l.items.findIndex((y) => y.id === item.id) : -1;
          let id = next.id;
          if (i < 0) l.items.push(next);
          else if (item.rep && next.rep && (item.rep.from || item.date) < t && !over(next) && (over(item) || shape(item) !== shape(next))) {
            // A changed schedule starts today, so past days still show what was planned then
            l.items[i] = { ...item, rep: { ...item.rep, until: over(item) ? item.rep.until : addDays(t, -1) } };
            id = uid(); l.items.push({ ...next, id, rep: { ...next.rep, from: t } });
            for (const x of Object.keys(l.days)) if (x >= t) for (const k of ["t", "x", "m"]) if (l.days[x][k]?.[item.id]) { l.days[x][k][id] = l.days[x][k][item.id]; delete l.days[x][k][item.id]; }
          } else l.items[i] = next;
          if (only && only !== (moved || x.time)) editDay(day, (log) => { log.m = { ...log.m, [id]: only }; if (only === next.time) delete log.m[id]; });
        }, item ? "Saved" : `${title} added`);
      },
    });
    function setKind(k) { kind = k; $$("#li-kind button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.k === "kind:" + k)); }
  }
  function toggleItem(id, d) {
    const it = itemById(id); if (!it) return;
    lifeDo(() => tickItem(it, d, !dayLog(it.rep ? d : it.date).t?.[id]));
  }
  function shiftMenu(el, d) {
    const t = todayISO(), n = nowMins(), rest = dayPlan(d).filter((x) => x.time && !x.done && (d !== t || minsOf(x.time) > n - 5)), open = dayPlan(d).filter((x) => !x.done && !x.it.rep);
    const move = (by) => () => lifeDo(() => { for (const x of rest) { const at = atMins(Math.max(0, Math.min(1435, minsOf(x.time) + by))); if (x.it.rep) editDay(d, (log) => { (log.m ||= {})[x.id] = at; }); else x.it.time = at; } }, `${plural(rest.length, "thing")} moved ${minsText(Math.abs(by))} ${by > 0 ? "later" : "earlier"}`);
    const items = [];
    if (rest.length) items.push({ label: "The rest 15 min later", icon: "clock", run: move(15) }, { label: "The rest 30 min later", icon: "clock", run: move(30) }, { label: "The rest 1 hour later", icon: "clock", run: move(60) }, { label: "The rest 30 min earlier", icon: "clock", run: move(-30) });
    if (open.length) items.push({ label: `Move ${open.length === 1 ? "what's left" : `${open.length} left`} to ${d === t ? "tomorrow" : "the next day"}`, icon: "right", run: () => lifeDo(() => { for (const x of open) x.it.date = addDays(d, 1); }, `${plural(open.length, "thing")} moved`) });
    items.push({ label: "Edit what repeats", icon: "sliders", run: () => settingsSheet("set-planner", ["reps"]) });
    openMenu(el, items);
  }

  /* ---------- goals, notes, supplements and small rules ---------- */
  function goalForm(g, area = "growth") {
    const x = g || { title: "", area, year: goalsYear(), target: 0, now: 0, unit: "", done: false, due: "", acct: "" };
    const linked = state.accounts.filter((a) => a.type === "goal" && !a.archived), steps = x.steps || [];
    openSheet({
      title: g ? "Edit goal" : "New goal",
      body: `<label class="field"><span class="lab">What do you want?</span><input class="input" id="lg-title" maxlength="90" autofocus autocomplete="off" value="${esc(x.title)}" placeholder="Read 24 books"><p class="err" id="e-lg" hidden></p></label>
        <div class="grid2"><label class="field"><span class="lab">Part of life</span>${select("lg-area", AREAS.map((a) => [a.id, a.name]), x.area)}</label><label class="field"><span class="lab">Year</span><input class="input" type="number" id="lg-year" min="2000" max="2100" value="${x.year}"></label>
        <label class="field"><span class="lab">Count to <span class="opt-lab">(optional)</span></span><input class="input" id="lg-target" inputmode="decimal" value="${x.target || ""}" placeholder="24"></label><label class="field"><span class="lab">Of what</span><input class="input" id="lg-unit" maxlength="16" value="${esc(x.unit)}" placeholder="books"></label>
        <label class="field"><span class="lab">So far</span><input class="input" id="lg-now" inputmode="decimal" value="${x.now || ""}" placeholder="0"></label><label class="field"><span class="lab">By <span class="opt-lab">(optional)</span></span><input class="input" type="date" id="lg-due" value="${x.due}"></label></div>
        ${linked.length ? `<label class="field"><span class="lab">Follow a savings goal</span>${select("lg-acct", [["", "No"], ...linked.map((a) => [a.id, a.name])], x.acct)}<span class="hint">Its balance becomes the progress here.</span></label>` : ""}
        ${steps.length || !isKaizen() ? `<label class="field"><span class="lab">Steps <span class="opt-lab">(optional, one on each line)</span></span><textarea class="input lf-area" id="lg-steps" rows="4" maxlength="4000" placeholder="${esc("Pick the first book\nRead 10 pages a day")}">${esc(steps.map((s) => s.title).join("\n"))}</textarea></label>` : ""}
        <label class="check"><input type="checkbox" id="lg-done"${x.done ? " checked" : ""}><span>Done</span></label>`,
      foot: g ? FOOT_EDIT() : FOOT_ADD("Add goal"),
      onDelete() { closeSheet(); lifeDo((l) => { l.goals = l.goals.filter((y) => y.id !== g.id); for (const it of l.items) if (it.goal === g.id) { delete it.goal; delete it.cnt; } }, "Goal deleted"); },
      onSubmit() {
        const title = val("lg-title"); if (!title) { showErr("e-lg", "Say what you want."); return stop("lg-title"); }
        const typed = parseAmount(val("lg-target")), guess = !g && !typed && !val("lg-unit") ? goalParts(title) : { target: typed, unit: val("lg-unit") };
        const next = cleanGoal({ id: g?.id, title, area: val("lg-area"), year: Number(val("lg-year")), target: guess.target, unit: guess.unit, now: parseAmount(val("lg-now")), due: val("lg-due"), acct: val("lg-acct"), done: $("#lg-done").checked, steps: sameSteps(val("lg-steps").split("\n").map((s) => s.trim()).filter(Boolean), steps) });
        lifeDo((l) => { const i = l.goals.findIndex((y) => y.id === g?.id); if (i < 0) l.goals.push(next); else l.goals[i] = next; }, g ? "Saved" : "Goal added");
      },
    });
  }
  function noteForm(n) {
    openSheet({
      title: n ? "Edit note" : "New note",
      body: `<label class="field"><span class="lab">Note</span><textarea class="input lf-area" id="ln-text" maxlength="800" rows="5" autofocus>${esc(n?.text || "")}</textarea><p class="err" id="e-ln" hidden></p></label><label class="field"><span class="lab">Part of life</span>${areaSelect("ln-area", n?.area || "")}</label>${n ? `<div class="lf-links"><button type="button" data-act="sheet" data-k="todo">${svg("check")}Make it a to-do</button></div>` : ""}`,
      foot: n ? FOOT_EDIT() : FOOT_ADD("Add note"),
      onAct(k) { if (k !== "todo") return; closeSheet(); const found = readClause(n.text), it = found && KINDS[found.k] ? { ...found, k: found.k } : { k: "todo", title: n.text.slice(0, 90), area: n.area, date: "" }; if (!it.date) spreadOut([Object.assign(it, { noDate: true })]); lifeDo((l) => { l.items.push(cleanItem({ ...it, id: "", kind: it.k })); l.notes = l.notes.filter((y) => y.id !== n.id); }, `Moved to ${relDay(it.date)}`); },
      onDelete() { closeSheet(); lifeDo((l) => { l.notes = l.notes.filter((y) => y.id !== n.id); }, "Note deleted"); },
      onSubmit() {
        const text = val("ln-text"); if (!text) { showErr("e-ln", "Write something first."); return stop("ln-text"); }
        lifeDo((l) => { const next = { id: n?.id || uid(), text, date: n?.date || todayISO(), area: val("ln-area") }, i = l.notes.findIndex((y) => y.id === n?.id); if (i < 0) l.notes.unshift(next); else l.notes[i] = next; }, n ? "Saved" : "Note added");
      },
    });
  }
  function suppForm(s) {
    openSheet({
      title: s ? "Edit supplement" : "Add a supplement",
      body: `<label class="field"><span class="lab">Name</span><input class="input" id="lp-name" maxlength="50" autofocus autocomplete="off" list="lp-list" value="${esc(s?.name || "")}" placeholder="Vitamin D"><datalist id="lp-list">${SUPPS.map((x) => `<option value="${esc(x)}">`).join("")}</datalist><p class="err" id="e-lp" hidden></p></label>
        <div class="grid2"><label class="field"><span class="lab">Amount <span class="opt-lab">(optional)</span></span><input class="input" id="lp-dose" maxlength="40" value="${esc(s?.dose || "")}" placeholder="As on the label"></label><label class="field"><span class="lab">When</span>${select("lp-when", Object.entries(SUPP_WHEN), s?.when || "any")}</label>
        ${s?.time || !isKaizen() ? `<label class="field"><span class="lab">Time <span class="opt-lab">(optional)</span></span><input class="input" type="time" id="lp-time" value="${s?.time || ""}"></label>` : ""}</div><p class="hint">Kaizen only keeps your list. It never suggests what or how much to take.</p>`,
      foot: s ? FOOT_EDIT() : FOOT_ADD("Add"),
      onDelete() { closeSheet(); lifeDo((l) => { l.supps = l.supps.filter((y) => y.id !== s.id); }, `${s.name} removed`); },
      onSubmit() {
        const name = val("lp-name"); if (!name) { showErr("e-lp", "What is it called?"); return stop("lp-name"); }
        lifeDo((l) => { const next = { id: s?.id || uid(), name: name.slice(0, 50), dose: val("lp-dose").slice(0, 40), when: val("lp-when"), ...(isTime(val("lp-time")) ? { time: val("lp-time") } : {}) }, i = l.supps.findIndex((y) => y.id === s?.id); if (i < 0) l.supps.push(next); else l.supps[i] = next; }, s ? "Saved" : `${name} added`);
      },
    });
  }
  function ruleForm(k, id) {
    const x = lifeOf()[k].find((y) => y.id === id), sleep = k === "sleepNotes";
    openSheet({
      title: `${x ? "Edit" : "New"} ${sleep ? "sleep" : "food"} note`,
      body: `<label class="field"><span class="lab">${sleep ? "What helps you sleep?" : "What do you want to remember?"}</span><input class="input" id="lr-title" maxlength="${sleep ? 80 : 60}" autofocus autocomplete="off" value="${esc(x?.title || "")}" placeholder="${sleep ? "No caffeine after 2pm" : "Veggies with lunch"}"><p class="err" id="e-lr" hidden></p></label>`,
      foot: x ? FOOT_EDIT() : FOOT_ADD("Add"),
      onDelete() { closeSheet(); lifeDo((l) => { l[k] = l[k].filter((y) => y.id !== id); }, "Removed"); },
      onSubmit() { const title = val("lr-title"); if (!title) { showErr("e-lr", "Write it first."); return stop("lr-title"); } lifeDo((l) => { const y = l[k].find((z) => z.id === id); if (y) y.title = title; else l[k].push({ id: uid(), title }); }, x ? "Saved" : "Added"); },
    });
  }
  /* Reads supplements out of a doctor's note. Names and amounts are copied, never worked out or suggested. */
  function doctorSheet() {
    let found = [];
    const paint = () => {
      const have = ownOf(lifeOf().supps), box = $("#ld-found"); if (!box) return;
      box.innerHTML = found.length ? `<ul class="rv-list">${found.map((x, i) => { const old = have.find((s) => suppKey(s.name) === suppKey(x.name)); return `<li class="rv"><label class="check"><input type="checkbox" data-ld="${i}"${old ? "" : " checked"}><span><b>${esc(x.name)}</b>${old ? " (already on your list)" : ""}<small>${esc([x.dose || "No amount found", SUPP_WHEN[x.when]].join(" · "))}</small><small>From: “${esc(x.line)}”</small></span></label></li>`; }).join("")}</ul>` : "";
      const b = $("#ld-add"), n = $$("[data-ld]:checked").length; b.disabled = !n; b.textContent = n ? `Add ${n}` : "Add";
    };
    const read = (text) => { found = readNote(text); showErr("e-ld", text.trim() && !found.length ? "I didn't recognise any supplements in that. You can add them by hand instead." : ""); paint(); };
    openSheet({
      title: "Add from my doctor's note",
      body: `<p class="sheet-intro">Paste the list, or choose a PDF or text file. It's read on this device and not kept. A photo can't be read here.</p>
        <label class="field"><span class="lab">What the note says</span><textarea class="input lf-area" id="ld-text" rows="5" autofocus placeholder="Vitamin D3 1000 IU, once a day after breakfast"></textarea></label>
        <label class="btn">${svg("upload")}Choose a file<input type="file" id="ld-file" accept=".pdf,.txt,.md,text/plain,application/pdf" class="sr"></label><p class="err" id="e-ld" hidden></p><div id="ld-found"></div>
        <p class="hint">Check each line against the note before you add it. Follow your doctor or pharmacist if anything differs.</p>`,
      foot: `<button type="button" class="btn" data-sheet-close>Cancel</button><button type="submit" class="btn primary" id="ld-add" disabled>Add</button>`,
      onMount(card) {
        card.addEventListener("input", (e) => { if (e.target.id === "ld-text") read(e.target.value); });
        card.addEventListener("change", async (e) => {
          if (e.target.dataset.ld) { const n = $$("[data-ld]:checked").length, b = $("#ld-add"); b.disabled = !n; b.textContent = n ? `Add ${n}` : "Add"; }
          if (e.target.id !== "ld-file") return;
          const f = e.target.files[0]; if (!f) return;
          showErr("e-ld", "");
          try { const text = /\.pdf$/i.test(f.name) || f.type === "application/pdf" ? (await pdfLines(await f.arrayBuffer())).map((l) => l.cells.map((c) => c.s).join(" ")).join("\n") : await f.text(); const box = $("#ld-text"); if (box) { box.value = text.slice(0, 20000); read(box.value); } }
          catch (err) { showErr("e-ld", err?.message === "pdf-locked" ? "That PDF has a password. Remove it first, or paste the text." : err?.message === "pdf-notext" ? "That PDF is a scan with no text in it. Type or paste the list instead." : "That file couldn't be read. Paste the text instead."); }
        });
      },
      onSubmit() {
        const pick = $$("[data-ld]:checked").map((c) => found[c.dataset.ld]); if (!pick.length) return false;
        lifeDo((l) => { for (const x of pick) { const s = l.supps.find((y) => suppKey(y.name) === suppKey(x.name)), next = { name: x.name, dose: x.dose.slice(0, 40), when: x.when }; if (s) { if (s.when !== next.when) delete s.time; Object.assign(mine(s), next); } else l.supps.push({ id: uid(), ...next }); } }, `${plural(pick.length, "supplement")} added`);
      },
    });
  }
  function cycleSheet() {
    const c = lifeOf().cycle;
    openSheet({
      title: "Cycle dates",
      body: `<label class="field"><span class="lab">Add a first day</span><input class="input" type="date" id="lc-date" max="${todayISO()}" value=""></label>
        ${c.starts.length ? `<ul class="lf-rows">${[...c.starts].reverse().map((d, i, a) => `<li class="static"><span><b>${esc(fDateLong(d))}</b><small>${a[i + 1] ? `${daysBetween(a[i + 1], d)} days after the one before` : "First one logged"}</small></span><label class="check"><input type="checkbox" data-lc="${d}"><span>Remove</span></label></li>`).join("")}</ul>` : ""}
        <div class="grid2"><label class="field"><span class="lab">Usual cycle</span><span class="lf-num"><input class="input" type="number" id="lc-len" min="18" max="60" value="${c.len}"><span>days</span></span></label><label class="field"><span class="lab">Usual period</span><span class="lf-num"><input class="input" type="number" id="lc-days" min="1" max="14" value="${c.days}"><span>days</span></span></label></div>
        <p class="hint">Once two or more starts are logged, the average gap between them is used instead of the usual cycle. Cycle dates are never included when you ask Claude something.</p>`,
      foot: FOOT_ADD("Save"),
      onSubmit() {
        const gone = $$("[data-lc]:checked").map((x) => x.dataset.lc), add = val("lc-date");
        lifeDo((l) => { l.cycle.starts = [...new Set([...l.cycle.starts.filter((d) => !gone.includes(d)), ...(isDate(add) && add <= todayISO() ? [add] : [])])].sort(); l.cycle.len = lifeInt(val("lc-len"), 18, 60, 28); l.cycle.days = lifeInt(val("lc-days"), 1, 14, 5); }, "Saved");
      },
    });
  }

  /* ---------- the brief: everything wanted from the year, turned into a plan ---------- */
  function briefSheet() {
    const y = goalsYear(), lp = lifeOf(), saved = lp.set.brief || "", tday = todayISO();
    const key = (s) => s.trim().toLowerCase().replace(/\s+/g, " "), had = saved.split("\n").map(key).filter(Boolean);
    // What's already planned for the year, however it was added: its goals and the habits still running
    const planned = [...lp.goals.filter((g) => g.year === y && !g.id.startsWith("eg-")).map((g) => g.title), ...lp.items.filter((x) => x.kind === "habit" && x.rep && !x.rep.off && !(x.rep.until && x.rep.until < tday) && !x.id.startsWith("eg-")).map((x) => x.title)];
    const seen = new Set(), extra = planned.filter((s) => { const k = key(s); if (!k || seen.has(k) || had.some((h) => h.includes(k))) return false; seen.add(k); return true; });
    const earlier = [saved.trim(), ...extra].filter(Boolean).join("\n"), old = new Set([...had, ...planned.map(key)]);
    const fresh = (text) => text.split("\n").filter((s) => key(s) && !old.has(key(s))).join("\n").trim(); // only lines not already added
    const noNew = () => (earlier ? "Type a new line under your earlier ones first." : "Write a few lines first.");
    const withClaude = () => (state.settings.ai
      ? `<span>Build it with Claude<small>${hostAI() ? "Claude reads your brief and plans goals, habits and dates. It's sent only when you tap this." : "Copies your brief with instructions and opens a free Claude chat. Then bring the answer back here."}</small></span><button type="button" class="btn" data-act="sheet" data-k="claude">${svg("spark2")}Use Claude</button>`
      : `<span>Claude can build it for you<small>Ask Claude is off in Settings. Sorting on this device works without it.</small></span><button type="button" class="btn" data-act="sheet" data-k="ai">Turn on Ask Claude</button>`);
    openSheet({
      title: `Your ${y} brief`,
      body: `<p class="sheet-intro">${earlier ? `Everything you've already added for ${y} is here. Type new lines underneath, and only the new ones get sorted and added.` : `Write everything you want from ${y}, however it comes out. One line per wish works best. Nothing is saved until you've checked the plan.`}</p>
        <label class="field"><span class="lab">What do you want?</span><textarea class="input lf-area" id="lb-text" rows="9" maxlength="6000" autofocus placeholder="${esc(`I want to run a 10k by May\nSleep 7 hours a night\nPilates every Mon Wed 8am\nSave 200000 for a trip\nLaunch my portfolio\nRead 24 books`)}">${esc(earlier ? `${earlier}\n` : "")}</textarea><p class="err" id="e-lb" hidden></p></label>
        <details class="lf-ask"><summary>Need a nudge? One question for each part of life</summary><ul>${[["Body", "How do you want to feel, and what would get you there?"], ["Mind", "What gives you calm, and who do you want more time with?"], ["Money", "What are you saving for, and by when?"], ["Work", "What do you want to have finished or launched?"], ["Growth", "What do you want to learn or read?"]].map(([a, q]) => `<li><b>${a}</b> ${q}</li>`).join("")}</ul></details>
        <div class="set-line" id="lb-ai">${withClaude()}</div>
        <div id="lb-back" hidden><label class="field"><span class="lab">Paste Claude's answer here</span><textarea class="input lf-area" id="lb-reply" rows="4"></textarea></label></div>`,
      foot: `<button type="button" class="btn" data-sheet-close>Cancel</button><button type="submit" class="btn primary">Sort it on this device</button>`,
      onMount(card) {
        const box = $("#lb-text"); if (box && earlier) { const end = box.value.length; box.setSelectionRange(end, end); requestAnimationFrame(() => { box.setSelectionRange(end, end); box.scrollTop = box.scrollHeight; }); }
        card.addEventListener("input", (e) => {
          if (e.target.id !== "lb-reply" || !e.target.value.trim()) return;
          const brief = val("lb-text"), list = fromClaude(e.target.value);
          if (list.length) reviewSheet(list, { by: "claude", brief }); else showErr("e-lb", "That doesn't look like Claude's plan. Copy the whole answer, including the brackets.");
        });
      },
      async onAct(k, el) {
        if (k === "ai") { claudeOn(); $("#lb-ai").innerHTML = withClaude(); return; }
        if (k !== "claude") return;
        const text = val("lb-text"), add = fresh(text); if (!add) { showErr("e-lb", noNew()); stop("lb-text"); return; }
        showErr("e-lb", "");
        if (!hostAI()) { openInClaude(sortPrompt(add, true)); $("#lb-back").hidden = false; return; }
        el.disabled = true; el.textContent = "Planning…";
        try { const list = await claudeSort(add, true); if ($("#lb-text")) reviewSheet(list, { by: "claude", brief: text }); }
        catch (e) { el.disabled = false; el.innerHTML = `${svg("spark2")}Use Claude`; showErr("e-lb", claudeErr(e)); }
      },
      onSubmit() {
        const text = val("lb-text"), add = fresh(text), list = add ? spreadOut(splitDump(add).map((c) => readClause(c, { brief: true })).filter(Boolean)) : [];
        if (!list.length) { showErr("e-lb", add ? "Write a few lines first." : noNew()); return stop("lb-text"); }
        reviewSheet(list, { brief: text }); return false;
      },
    });
  }
  function claudeOn() { state.settings.ai = true; commit(); toast("Ask Claude is on. You can turn it off in Settings."); }
  /* What Claude is asked for, and a careful reading of what comes back: every field is checked before it's shown. */
  function sortPrompt(text, brief) {
    const t = todayISO();
    return `${brief ? `Turn this person's wishes for ${goalsYear()} into a realistic personal plan: a few clear goals, the habits that lead to them, and dated first steps. Keep to what they wrote; don't add wishes of your own, and keep it light enough to actually do.` : "Sort this person's brain dump into their planner. Keep every item they mention, and don't add anything they didn't say."}
Today is ${df({ weekday: "long" }).format(parseISO(t))} ${t}. Dates are YYYY-MM-DD and times are 24-hour HH:MM. Use "" when there's no date or time.
Areas: body, mind, money, work, growth.
Reply with only JSON in this shape (leave a list empty if nothing fits):
{"goals":[{"title":"Read 24 books","area":"growth","target":24,"unit":"books","due":"${goalsYear()}-12-31"}],"habits":[{"title":"Pilates","area":"body","days":["mon","wed"],"time":"08:00","minutes":50}],"events":[{"title":"Dentist","area":"body","date":"${addDays(t, 3)}","time":"16:00","minutes":30}],"todos":[{"title":"Book flights","area":"growth","date":""}],"targets":{"sleepHours":7,"waterLitres":2,"pagesADay":20},"notes":["…"]}
Leave "targets" out unless they mention sleep, water or reading. For a money goal use "unit":"money". Titles under 60 characters. No medical, supplement or investment advice.

What they wrote:
${text}`;
  }
  function fromClaude(raw) {
    let j = raw;
    if (typeof raw === "string") { const a = raw.indexOf("{"), b = raw.lastIndexOf("}"); try { j = JSON.parse(raw.slice(a, b + 1)); } catch { return []; } }
    if (!j || typeof j !== "object") return [];
    const arr = (x) => (Array.isArray(x) ? x.slice(0, 40) : []), area = (x) => (AREA_IDS.includes(x?.area) ? x.area : ""), t = todayISO(), out = [];
    const base = (x) => ({ title: lifeText(x?.title, 90), area: area(x), time: isTime(x?.time) ? x.time : "", part: "", mins: lifeInt(x?.minutes, 0, 1440, 0), note: "" });
    for (const g of arr(j.goals)) { const c = cleanGoal({ title: g?.title, area: area(g) || "growth", target: Math.max(0, Number(g?.target) || 0), unit: g?.unit, due: g?.due, year: goalsYear() }); if (c) out.push({ k: "goal", ...c }); }
    for (const h of arr(j.habits)) { const days = [...new Set(arr(h?.days).map((d) => dayIdx(String(d))).filter((d) => d >= 0))], b = base(h); if (!b.title) continue; let date = t; if (days.length) while (!days.includes(parseISO(date).getDay())) date = addDays(date, 1); out.push({ k: "habit", ...b, date, rep: days.length && days.length < 7 ? { f: "week", n: 1, days } : { f: "day", n: 1 } }); }
    for (const [k, list] of [["event", j.events], ["todo", j.todos]]) for (const e of arr(list)) { const b = base(e); if (!b.title) continue; const date = isDate(e?.date) && e.date >= t ? e.date : ""; out.push({ k: k === "event" && !date ? "todo" : k, ...b, date, rep: null, noDate: !date }); }
    const g = j.targets || {}, h = Number(g.sleepHours), w = Number(g.waterLitres), p = Number(g.pagesADay);
    if (h >= 4 && h <= 12) out.push({ k: "target", set: { sleepMin: h }, title: `Sleep ${plural(h, "hour")} a night`, area: "body" });
    if (w >= .25 && w <= 8) out.push({ k: "target", set: { water: Math.round(w * 1000) }, title: `Drink ${litres(w * 1000)} of water a day`, area: "body" });
    if (p >= 1 && p <= 1000) out.push({ k: "target", set: { read: Math.round(p) }, title: `Read ${plural(Math.round(p), "page")} a day`, area: "growth" });
    for (const n of arr(j.notes)) { const s = lifeText(n, 400); if (s && s !== "…") out.push({ k: "note", title: s, area: "" }); }
    return spreadOut(out);
  }
  async function claudeSort(text, brief) {
    const list = fromClaude(await hostSample.json(sortPrompt(text, brief), { modelTier: brief ? "default" : "quick", cache: false }));
    if (!list.length) throw new Error("empty");
    return list;
  }
  const claudeErr = (e) => (e?.code === "not_granted" ? "Claude wasn't allowed for this page. You can still sort it on this device." : e?.code === "rate_limited" ? "You've reached your Claude usage limit for now. You can still sort it on this device." : "Claude couldn't sort that. Try again, or sort it on this device.");
  /* One area's last two weeks in words, for a question to Claude. Notes and cycle dates are left out. */
  function lifeContext(area) {
    const l = lifeOf(), t = todayISO(), bal = balances(), a = areaById(area), days = lastLogged(14), n = areaDone(area, 14), lines = [`Today: ${t}. Part of life: ${a.name}.`];
    const g = areaGoals(goalsYear(), area); if (g.length) lines.push(`${goalsYear()} goals: ` + g.map((x) => `${x.title} (${goalPct(x, bal)}%)`).join("; "));
    if (n.total) lines.push(`Planned things done in the last 14 days: ${n.done} of ${n.total}.`);
    const reps = l.items.filter((x) => x.area === area && x.rep); if (reps.length) lines.push("Repeating: " + reps.map((x) => `${x.title}, ${repText(x.rep, x.date)}${x.time ? ` at ${x.time}` : ""}`).join("; "));
    if (area === "body") lines.push(`Sleep goal ${l.set.sleepMin}-${l.set.sleepMax} h. Nights logged: ${days.filter((x) => x.log.sl).map((x) => x.log.sl.toFixed(1)).join(", ") || "none"}. Water goal ${litres(l.set.water)}, reached on average ${Math.round(avgOf(days.map((x) => x.s.water.pct)))}%.`);
    if (area === "mind") { const en = days.flatMap((x) => x.log.en || []).filter(Boolean), fo = days.flatMap((x) => x.log.fo || []).filter(Boolean); if (en.length || fo.length) lines.push(`Energy averages ${avgOf(en).toFixed(1)} of 5 and focus ${avgOf(fo).toFixed(1)} of 5.`); }
    if (area === "growth") lines.push(`Reading goal ${l.set.read} pages a day, averaging ${Math.round(avgOf(days.map((x) => x.log.rd || 0)))}.`);
    if (l.set.wheel[area]) lines.push(`I rate this part of life ${l.set.wheel[area]} out of 10 right now.`);
    return lines.join("\n");
  }
  async function askCoach(area) {
    if (area === "money") { openPage("invest", () => $("#ai-input")?.focus()); return; } // the money questions already live there
    const prompt = `You're a kind, practical coach for one part of someone's life. Using only the facts below, say what's going well in one sentence, name the one thing most worth changing, and give two small steps for this week. Under 120 words, plain text. Don't give medical advice or suggest supplements or doses; if something looks like a health problem, say to speak to a professional.\n\n${lifeContext(area)}`;
    if (!hostAI()) { openInClaude(prompt); return; }
    lf.answer = { area, busy: true, text: "" }; render();
    try { lf.answer = { area, text: String((await hostSample(prompt, { modelTier: "default", cache: false })).text || "").trim() }; }
    catch (e) { lf.answer = { area, text: e?.code === "not_granted" ? "Claude wasn't allowed for this page." : e?.code === "rate_limited" ? "You've reached your Claude usage limit for now. Try again later." : "Claude couldn't answer just now. Try again." }; }
    if (ui.view === "life") render();
  }

  /* ---------- hold + or − and it keeps counting, faster the longer it's held ---------- */
  const HOLD = {
    read: { get: (g) => g.rd || 0, put: (g, n) => { g.rd = n; }, by: (ms) => (ms > 3500 ? 5 : ms > 1800 ? 2 : 1), max: 5000 },
    water: { get: (g) => g.w || 0, put: (g, n) => { g.w = n; }, by: () => 1, max: 60 },
    sleep: { get: (g) => g.sl || 0, put: (g, n) => { g.sl = n; delete g.bed; }, by: () => .25, max: 20 },
  };
  const holding = { k: "", dir: 1, timer: 0, from: 0, moved: false, up: 0 };
  function holdStep(k, dir, ms = 0) {
    const H = HOLD[k];
    if (k === "read") readMore(dir * H.by(ms), lf.day);
    else editDay(lf.day, (log) => { H.put(log, Math.max(0, Math.min(H.max, H.get(log) + dir * H.by(ms)))); });
    patchCard(k);
  }
  function holdRun() { const ms = Date.now() - holding.from; holding.moved = true; holdStep(holding.k, holding.dir, ms); holding.timer = setTimeout(holdRun, holding.k === "read" ? Math.max(45, 170 - ms / 14) : 240); }
  function holdEnd(step) {
    if (!holding.k) return;
    clearTimeout(holding.timer);
    const { k, dir, moved } = holding; holding.k = "";
    if (!moved && step) holdStep(k, dir);
    if (moved || step) lifeDo(() => {});
  }
  document.addEventListener("pointerdown", (e) => {
    const b = e.target.closest?.("[data-hold]"); if (!b || e.button) return;
    Object.assign(holding, { k: b.dataset.hold, dir: Number(b.dataset.by), from: Date.now(), moved: false });
    holding.timer = setTimeout(holdRun, 380);
  });
  document.addEventListener("pointerup", (e) => { if (holding.k) holding.up = Date.now(); holdEnd(!!e.target.closest?.("[data-hold]")); });
  document.addEventListener("pointercancel", () => holdEnd(false));
  window.addEventListener("blur", () => holdEnd(false));

  /* ---------- taps, typing and changes ---------- */
  document.addEventListener("click", (e) => {
    const hold = e.target.closest("[data-hold]");
    if (hold) { if (!e.detail || Date.now() - holding.up > 700) { holdStep(hold.dataset.hold, Number(hold.dataset.by)); lifeDo(() => {}); } return; } // keyboard and screen readers; a real press was counted already
    const el = e.target.closest('[data-act^="life-"], [data-act^="os-"]'); if (!el) return;
    const { id, k, d = todayISO() } = el.dataset, l = lifeOf(), day = lf.day;
    const from = el.closest("#set-planner") && { rows: $$("#set-planner [open]").map((x) => x.dataset.part), top: $("#sheet-body").scrollTop };
    const tick = (map) => lifeDo(() => editDay(day, (log) => { log[map] = { ...log[map] }; if (log[map][id]) delete log[map][id]; else log[map][id] = 1; }));
    if (el.dataset.act.startsWith("os-")) osAct(el.dataset.act.slice(3), el, d);
    else switch (el.dataset.act.slice(5)) {
      case "go": lf.day = d; lf.sorted = null; render(); break;
      case "add": itemForm(null, d, { kind: k }); break;
      case "edit": { const x = itemById(id); if (x) itemForm(x, d); break; }
      case "tick": toggleItem(id, d); break;
      case "shift": shiftMenu(el, d); break;
      case "mind": { const v = Number(e.target.closest("i[data-v]")?.dataset.v); if (v) setMind(id, Number(k), v, d); break; }
      case "cup": { const n = Number(k), now = dayLog(day).w || 0; lifeDo(() => editDay(day, (log) => { log.w = n === now ? n - 1 : n; })); break; }
      case "supp": mine(l.supps.find((x) => x.id === id)); tick("sp"); break;
      case "food": tick("fd"); break;
      case "supp-add": suppForm(l.supps.find((x) => x.id === id)); break;
      case "doctor": doctorSheet(); break;
      case "rule": ruleForm(k, id); break;
      case "period": lifeDo((y) => { y.cycle.starts = y.cycle.starts.includes(d) ? y.cycle.starts.filter((x) => x !== d) : [...y.cycle.starts, d].sort(); }, l.cycle.starts.includes(d) ? "Removed" : "Period start logged"); break;
      case "cycle": cycleSheet(); break;
      case "card": { const own = isKaizen(), menu = own && k !== "cycle" && !CLASSIC.newer(k) ? [["Change targets", "sliders", planner("targets")]] : CARD_MENU[k] || []; openMenu(el, [...menu.map(([label, icon, run]) => ({ label, icon, run })), { label: own ? "Move up" : "Move earlier", icon: "up", run: () => moveCard(k, -1) }, { label: own ? "Move down" : "Move later", icon: "down", run: () => moveCard(k, 1) }, { label: `Hide this ${own ? "card" : "widget"}`, icon: "x", run: () => showCard(k, false) }]); break; }
      case "more": openMenu(el, menuNow().slice(BAR).map(([href, , label, icon]) => ({ label, icon, run: () => { location.hash = href; } }))); break;
      case "show": showCard(k, true); break;
      case "order": moveCard(k, Number(el.dataset.by)); break;
      case "help": helpSheet(); break;
      case "idea": setDraft(lf.draft.trim() ? `${lf.draft.trim().replace(/[,.]$/, "")}, ${k}` : k); $("#life-text")?.focus(); break;
      case "talk": talk(); break;
      case "daily": lf.daily = !lf.daily; render(); break;
      case "note": noteForm(l.notes.find((x) => x.id === id)); break;
      case "ask": askCoach(k); break;
      case "ai": claudeOn(); break;
      case "clock": lifeDo((y) => { y.set.h12 = k === "12"; }); break;
      case "goal": goalForm(l.goals.find((x) => x.id === id), k); break;
      case "goal-done": lifeDo(() => { const g = l.goals.find((x) => x.id === id); g.done = !g.done; }); break;
      case "goal-plus": lifeDo(() => { const g = l.goals.find((x) => x.id === id); g.now = round2(g.now + 1); }); break;
      case "brief": briefSheet(); break;
      case "metric": lf.metric = k; render(); break;
      default: lifeConnect(el.dataset.act.slice(5), el);
    }
    if (from && !$("#set-planner")) sheetBack = () => { settingsSheet("set-planner", from.rows); $("#sheet-body").scrollTop = from.top; }; // back to where it was opened
  });
  function setMind(k, i, v, d) { lifeDo(() => editDay(d, (log) => { const a = log[k] ? [...log[k]] : Array(MIND_SLOTS).fill(0); a[i] = v === a[i] ? 0 : v; log[k] = a; })); }
  function showCard(k, on) { lifeDo((l) => { l.set.hide = on ? l.set.hide.filter((x) => x !== k) : [...l.set.hide, k]; }, `${LIFE_CARDS[k]} ${on ? "shown" : "hidden"}`); }
  function moveCard(k, by) { const o = cardsShown(), i = o.indexOf(k), j = i + by; if (i < 0 || j < 0 || j >= o.length) return; [o[i], o[j]] = [o[j], o[i]]; lifeDo((l) => { l.set[orderKey()] = o; }); }
  const planner = (...rows) => () => settingsSheet("set-planner", rows);
  const CARD_MENU = {
    water: [["Change targets", "sliders", planner("targets")]], sleep: [["Change targets", "sliders", planner("targets")]], supps: [["Edit the list", "edit", planner("supps")]], food: [["Edit the list", "edit", planner("foods")]], gym: [["Edit sessions", "edit", planner("plans")]],
    read: [["Books", "book", planner("books")], ["Change targets", "sliders", planner("targets")]], people: [["Add someone", "plus", () => personForm()], ["Edit the list", "edit", planner("people")]], money: [["Open Money", "coins", () => { location.hash = "home"; }]], cycle: [["Cycle dates", "calendar", cycleSheet]],
  };
  document.addEventListener("submit", (e) => { if (e.target.id === "life-form") { e.preventDefault(); if (lf.voice !== "idle") stopTalking(true); else if (lf.draft.trim()) lifeDump(lf.draft); else $("#life-text").focus(); } });
  document.addEventListener("input", (e) => {
    const t = e.target;
    if (t.id === "life-text") {
      const was = !!lf.draft.trim(); lf.draft = t.value; lf.found = t.value.trim() ? readSay(t.value) : []; lf.sorted = null; growBox(); paintSaid();
      if (was !== !!lf.draft.trim()) $(".lf-send").outerHTML = sendBtn();
    } else if (t.dataset?.wheel) { t.style.setProperty("--v", t.value); t.nextElementSibling.textContent = t.value === "0" ? "–" : t.value; }
  });
  document.addEventListener("change", (e) => {
    const t = e.target;
    if (ui.view !== "life" && !t.closest("#set-planner")) return;
    if (t.id === "life-bed" || t.id === "life-up") { // redrawing now would jump back to the hour, so only the numbers change until the box is left
      editDay(t.dataset.d, (log) => { const k = t.id === "life-bed" ? "bed" : "up"; if (t.value) log[k] = t.value; else delete log[k]; if (log.bed && log.up) log.sl = nightHours(log); });
      patchCard("sleep"); t.dataset.typed = 1;
      if (state.sample) state.life.touched = true;
      unsynced = true; writeLocal(); queueSync();
    }
    else if (t.dataset.lifeCard) showCard(t.dataset.lifeCard, t.checked);
    else if (t.dataset.wheel) lifeDo((l) => { l.set.wheel[t.dataset.wheel] = Number(t.value); });
    else if (t.id === "life-year") lifeDo((l) => { l.set.year = Number(t.value); });
    else if (t.id.startsWith("ls-")) lifeDo((l) => {
      const k = t.id.slice(3), v = t.value.trim(), n = Number(v);
      if (k === "name") l.set[k] = v; else if (k === "book") nameBook(l, lifeText(v, 80)); else if (k === "water") l.set.water = Math.round(n * 1000) || l.set.water; else if (n > 0) l.set[k] = n;
      if (k === "sleepMin") l.set.sleepMax = Math.max(l.set.sleepMax, l.set.sleepMin);
      l.set = cleanLife({ set: l.set }).set;
    });
  });
  document.addEventListener("focusout", (e) => { if (e.target.dataset?.typed) { delete e.target.dataset.typed; setTimeout(() => { if (ui.view === "life") commit(); }); } });
  document.addEventListener("keydown", (e) => {
    const t = e.target;
    if (t.id === "life-text" && e.key === "Enter" && !e.shiftKey && !e.isComposing && matchMedia("(pointer: fine)").matches) { e.preventDefault(); t.form.requestSubmit(); return; }
    if (t.getAttribute?.("role") !== "slider" || !t.dataset.act?.startsWith("life-")) return;
    const v = Number(t.getAttribute("aria-valuenow")), by = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[e.key], to = e.key === "Home" ? 0 : e.key === "End" ? MIND_MAX : by ? Math.max(0, Math.min(MIND_MAX, v + by)) : /^[0-5]$/.test(e.key) ? Number(e.key) : -1;
    if (to < 0) return;
    e.preventDefault();
    if (to !== v) lifeDo(() => editDay(t.dataset.d, (log) => { const a = log[t.dataset.id] ? [...log[t.dataset.id]] : Array(MIND_SLOTS).fill(0); a[Number(t.dataset.k)] = to; log[t.dataset.id] = a; }));
  });
