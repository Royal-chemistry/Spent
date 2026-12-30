  /* ================= life planner: its data, and turning plain words into plans ================= */
  /* Everything here is worked out on this device from the words themselves. Nothing is sent anywhere. */
  const AREAS = [
    { id: "body", name: "Body", icon: "health", words: "gym pilates yoga run running jog walk walking workout swim swimming dentist doctor physio sleep water vitamin vitamins supplements eat meal meals breakfast lunch dinner cook protein weight marathon 10k 5k stretch steps hike cycling football cricket tennis badminton health healthy medicine checkup haircut veggies fruit kg fit" },
    { id: "mind", name: "Mind", icon: "heart", words: "meditate meditation journal journaling therapy therapist breathe breathing rest relax gratitude grateful mindfulness mom mom's mum mum's dad dad's mother father sister brother friend friends family birthday anniversary party phone screen wind church pray prayer hobby paint music calm stress" },
    { id: "money", name: "Money", icon: "coins", words: "pay bill bills rent save saving savings invest investment sip budget bank tax taxes insurance emi loan salary invoice money debt fund refund emergency" },
    { id: "work", name: "Work", icon: "briefcase", words: "work meeting client clients project deck report email emails standup office presentation deadline interview launch film reel reels video edit post content shoot proposal team boss ship review promotion job portfolio business" },
    { id: "growth", name: "Growth", icon: "education", words: "read reading book books learn study course class lecture exam homework language spanish french guitar piano practice practise write writing skill podcast certificate degree pages travel visit" },
  ];
  const AREA_IDS = AREAS.map((a) => a.id);
  const areaById = (id) => AREAS.find((a) => a.id === id) || { id: "", name: "Anything else", icon: "other" };
  const AREA_INDEX = new Map(AREAS.flatMap((a) => a.words.split(" ").map((w) => [w, a.id])));
  function guessArea(text) {
    const hits = {};
    for (const w of String(text).toLowerCase().replace(/[^\p{L}\p{N}' ]/gu, " ").split(/\s+/)) { const a = AREA_INDEX.get(w); if (a) hits[a] = (hits[a] || 0) + 1; }
    return Object.entries(hits).sort((a, b) => b[1] - a[1])[0]?.[0] || "";
  }

  /* ---------- cleaning up anything loaded from storage, a backup or the cloud ---------- */
  const isTime = (t) => typeof t === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(t);
  const KINDS = { event: "Event", todo: "To-do", habit: "Habit" };
  const SUPP_WHEN = { morning: "Morning", food: "With food", lunch: "With lunch", evening: "Evening", bed: "Before bed", any: "Any time" };
  const MIND_SLOTS = 8, MIND_MAX = 5; // energy and focus: eight two-hour blocks from 6 am, each 1 to 5
  const LIFE_CARDS = { water: "Water", supps: "Supplements", gym: "Workout", read: "Reading", people: "People", money: "Money today", sleep: "Sleep", food: "Food notes", mind: "Energy and focus", cycle: "Cycle" };
  const TOUCH = { c: "Called", s: "Saw", t: "Texted" }; // how you were in touch with someone on a day
  const EX_UNIT = { reps: "reps", sec: "sec", min: "min" };
  const lifeInt = (v, lo, hi, d) => { const n = Math.round(Number(v)); return Number.isFinite(n) && n >= lo && n <= hi ? n : d; };
  const lifeText = (v, n) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, n);
  const lifeYear = () => { const t = todayISO(); return Number(t.slice(0, 4)) + (Number(t.slice(5, 7)) >= 10 ? 1 : 0); };
  function cleanRep(r) {
    if (!r || !["day", "week", "month", "year"].includes(r.f)) return null;
    const out = { f: r.f, n: lifeInt(r.n, 1, 52, 1) };
    if (r.f === "week") { out.days = [...new Set((Array.isArray(r.days) ? r.days : []).map(Number).filter((d) => d >= 0 && d <= 6))].sort(); if (!out.days.length) return null; }
    if (isDate(r.until)) out.until = r.until;
    if (isDate(r.from)) out.from = r.from; // a schedule changed part-way: the old one ends the day before this
    if (r.off) out.off = 1; // stopped by the person, so a calendar can't start it again
    return out;
  }
  function cleanItem(x) {
    const title = lifeText(x?.title, 90);
    if (!title) return null;
    const rep = cleanRep(x.rep);
    return {
      id: typeof x.id === "string" && x.id ? x.id.slice(0, 60) : uid(), kind: KINDS[x.kind] ? x.kind : "todo", title, note: lifeText(x.note, 200),
      date: isDate(x.date) ? x.date : todayISO(), time: isTime(x.time) ? x.time : "", part: ["m", "a", "e"].includes(x.part) ? x.part : "", mins: lifeInt(x.mins, 0, 1440, 0),
      area: AREA_IDS.includes(x.area) ? x.area : "", rep, src: x.src === "google" || x.src === "ics" ? x.src : "", gid: lifeText(x.gid, 200), ...(x.gat ? { gat: lifeText(x.gat, 12) } : {}),
      ...(x.goal ? { goal: lifeText(x.goal, 60) } : {}), ...(x.goal && x.cnt ? { cnt: 1 } : {}), // a step towards a goal; with cnt, every tick adds one to the goal's number
    };
  }
  /* A list where everything has an id of its own, so two devices can be joined thing by thing. */
  function lifeList(a, n, f) { const seen = new Set(); return (Array.isArray(a) ? a : []).slice(0, n).map(f).filter((x) => x && !seen.has(x.id) && seen.add(x.id)); }
  const lifeId = (x) => String(x?.id || uid()).slice(0, 60);
  const lifeNum = (v, hi) => { const n = Math.round(Number(v) * 100) / 100; return n > 0 && n <= hi ? n : 0; };
  const demo = (x) => (x.demo ? { demo: 1 } : {}); // an example that came with the app, until someone uses or changes it
  function cleanGoal(g) {
    const title = lifeText(g?.title, 90);
    if (!title) return null;
    const steps = lifeList(g.steps, 60, (x) => { const t = lifeText(x?.title, 90); return t ? { id: lifeId(x), title: t, done: !!x.done } : null; });
    return {
      id: typeof g.id === "string" && g.id ? g.id.slice(0, 60) : uid(), title, area: AREA_IDS.includes(g.area) ? g.area : "growth", year: lifeInt(g.year, 2000, 2100, lifeYear()),
      target: Math.max(0, Math.min(1e12, round2(g.target))), now: Math.max(0, Math.min(1e12, round2(g.now))), unit: lifeText(g.unit, 16), done: !!g.done, due: isDate(g.due) ? g.due : "", acct: typeof g.acct === "string" ? g.acct.slice(0, 40) : "", ...(steps.length ? { steps } : {}),
    };
  }
  /* A workout: the days it's on and what's in it. What was done on a day is a copy in that day's log, so changing the plan later leaves the past alone. */
  function cleanPlanned(p) {
    const name = lifeText(p?.name, 40);
    if (!name) return null;
    const ex = lifeList(p.ex, 40, (x) => { const n = lifeText(x?.name, 50); return n ? { id: lifeId(x), name: n, sets: lifeInt(x.sets, 1, 30, 3), reps: lifeInt(x.reps, 1, 2000, 10), kg: lifeNum(x.kg, 1000), unit: EX_UNIT[x.unit] ? x.unit : "reps" } : null; });
    return { id: lifeId(p), name, days: [...new Set((Array.isArray(p.days) ? p.days : []).map(Number).filter((d) => d >= 0 && d <= 6))].sort(), ex, ...demo(p) };
  }
  function cleanWorkout(w) {
    if (!w || typeof w !== "object") return null;
    const ex = lifeList(w.ex, 60, (x) => { const n = lifeText(x?.n, 50), s = (Array.isArray(x?.s) ? x.s : []).slice(0, 60).map((v) => [lifeInt(v?.[0], 0, 2000, 0), lifeNum(v?.[1], 1000)]).filter((v) => v[0]); return n && s.length ? { id: lifeId(x), n, ...(x.u === "sec" || x.u === "min" ? { u: x.u } : {}), s } : null; });
    return ex.length || w.done ? { ...(w.p ? { p: lifeText(w.p, 60) } : {}), n: lifeText(w.n, 40) || "Workout", ex, ...(w.done ? { done: 1 } : {}) } : null;
  }
  function cleanDay(d) {
    const out = {};
    if (!d || typeof d !== "object") return out;
    const sl = Number(d.sl); if (sl > 0 && sl <= 24) out.sl = Math.round(sl * 12) / 12;
    if (isTime(d.up)) out.up = d.up;
    if (isTime(d.bed)) out.bed = d.bed;
    const w = lifeInt(d.w, 1, 60, 0); if (w) out.w = w;
    const rd = lifeInt(d.rd, 1, 5000, 0); if (rd) out.rd = rd;
    for (const k of ["t", "x", "sp", "fd"]) if (d[k] && typeof d[k] === "object") { const o = {}; for (const id of Object.keys(d[k]).slice(0, 200)) if (d[k][id]) o[id.slice(0, 60)] = 1; if (Object.keys(o).length) out[k] = o; }
    if (d.m && typeof d.m === "object") { const o = {}; for (const [id, t] of Object.entries(d.m).slice(0, 100)) if (isTime(t)) o[id.slice(0, 60)] = t; if (Object.keys(o).length) out.m = o; }
    for (const k of ["en", "fo"]) if (Array.isArray(d[k])) { const a = Array.from({ length: MIND_SLOTS }, (_, i) => lifeInt(d[k][i], 0, MIND_MAX, 0)); if (a.some(Boolean)) out[k] = a; }
    if (d.pc && typeof d.pc === "object") { const o = {}; for (const [id, v] of Object.entries(d.pc).slice(0, 200)) { const how = Object.keys(TOUCH).filter((k) => String(v).includes(k)).join(""); if (how) o[id.slice(0, 60)] = how; } if (Object.keys(o).length) out.pc = o; }
    const wo = cleanWorkout(d.wo); if (wo) out.wo = wo;
    if (d.pd) out.pd = 1;
    if (d.eg) out.eg = 1;
    return out;
  }
  function cleanLife(l) {
    l = l && typeof l === "object" ? l : {};
    const s = l.set || {}, list = lifeList;
    const named = (max) => (x) => { const t = lifeText(x?.title, max); return t ? { id: String(x.id || uid()).slice(0, 60), title: t } : null; };
    const min = Math.min(12, Math.max(3, Number(s.sleepMin) || 7));
    const out = {
      set: {
        name: lifeText(s.name, 24), sleepMin: min, sleepMax: Math.min(14, Math.max(min, Number(s.sleepMax) || Math.max(9, min))), cup: lifeInt(s.cup, 50, 2000, 250), water: lifeInt(s.water, 250, 8000, 1500),
        read: lifeInt(s.read, 1, 1000, 20), book: lifeText(s.book, 60), remind: !!s.remind, lead: lifeInt(s.lead, 0, 120, 10), h12: !!s.h12, look: s.look === "app" ? "app" : "pink", year: lifeInt(s.year, 2000, 2100, 0),
        hide: Array.isArray(s.hide) ? s.hide.filter((k) => LIFE_CARDS[k]) : ["cycle"], ...Object.fromEntries(["order", "wide"].map((o) => [o, Array.isArray(s[o]) ? s[o].filter((k, i, a) => LIFE_CARDS[k] && a.indexOf(k) === i) : []])), // the cards' order in the Kaizen theme, and in the other two
        wheel: Object.fromEntries(AREA_IDS.map((a) => [a, lifeInt(s.wheel?.[a], 0, 10, 0)])), brief: String(s.brief ?? "").trim().slice(0, 6000), gcal: isDate(s.gcal) ? s.gcal : "", ...(s.kit ? { kit: 1 } : {}),
      },
      items: list(l.items, 20000, cleanItem), goals: list(l.goals, 1000, cleanGoal),
      notes: list(l.notes, 5000, (n) => { const text = String(n?.text ?? "").trim().slice(0, 800); return text ? { id: String(n.id || uid()).slice(0, 60), text, date: isDate(n.date) ? n.date : todayISO(), area: AREA_IDS.includes(n.area) ? n.area : "" } : null; }),
      supps: list(l.supps, 100, (x) => { const name = lifeText(x?.name, 50); return name ? { id: String(x.id || uid()).slice(0, 60), name, dose: lifeText(x.dose, 40), when: SUPP_WHEN[x.when] ? x.when : "any", ...(isTime(x.time) ? { time: x.time } : {}), ...demo(x) } : null; }),
      foods: list(l.foods, 100, named(60)), sleepNotes: list(l.sleepNotes, 100, named(80)),
      books: list(l.books, 500, (x) => { const title = lifeText(x?.title, 80), pages = lifeInt(x?.pages, 1, 20000, 0); return title ? { id: lifeId(x), title, author: lifeText(x.author, 60), pages, page: Math.min(pages || 20000, lifeInt(x.page, 0, 20000, 0)), quote: lifeText(x.quote, 280), done: isDate(x.done) ? x.done : "", ...demo(x) } : null; }),
      plans: list(l.plans, 50, cleanPlanned),
      people: list(l.people, 300, (x) => { const name = lifeText(x?.name, 40); return name ? { id: lifeId(x), name, rel: lifeText(x.rel, 30), every: lifeInt(x.every, 0, 365, 0), last: isDate(x.last) ? x.last : "", ...demo(x) } : null; }),
      cycle: { starts: [...new Set((Array.isArray(l.cycle?.starts) ? l.cycle.starts : []).filter(isDate))].sort().slice(-400), len: lifeInt(l.cycle?.len, 18, 60, 28), days: lifeInt(l.cycle?.days, 1, 14, 5) },
      days: {},
    };
    // The book used to be only a name in the settings
    if (out.set.book && !out.books.length) out.books.push({ id: "book-1", title: out.set.book, author: "", pages: 0, page: 0, quote: "", done: "" });
    out.set.book = "";
    if (isDate(l.eg)) out.eg = l.eg; // the day the example was made
    if (l.touched) out.touched = true;
    for (const k of Object.keys(l.days && typeof l.days === "object" ? l.days : {}).filter(isDate).sort()) { const d = cleanDay(l.days[k]); if (Object.keys(d).length) out.days[k] = d; }
    return out;
  }

  const LIFE_LISTS = ["items", "goals", "notes", "supps", "foods", "sleepNotes", "books", "plans", "people"], LIFE_MAPS = ["t", "x", "m", "sp", "fd", "pc"];
  /* Something to start from in the parts nobody has filled yet. Each one says it's an example, counts for nothing until it's used, and can be edited or removed. */
  function starterKit(l) {
    if (l.set.kit || l.eg) return l;
    l.set.kit = 1;
    const ex = (id, name, sets, reps, unit = "reps") => ({ id: `kit-${id}`, name, sets, reps, kg: 0, unit });
    if (!l.supps.length) l.supps = [["d3", "Vitamin D3", "morning", "08:00"], ["omega", "Omega-3", "lunch", "13:00"], ["zinc", "Zinc", "evening", "20:00"], ["mag", "Magnesium", "bed", "22:00"]].map(([id, name, when, time]) => ({ id: `kit-${id}`, name, dose: "", when, time, demo: 1 }));
    if (!l.plans.length) l.plans = [
      { id: "kit-full", name: "Full body", days: [1, 3, 5], ex: [ex("squat", "Squats", 3, 12), ex("push", "Push-ups", 3, 10), ex("bridge", "Glute bridges", 3, 12), ex("lunge", "Reverse lunges", 3, 10), ex("plank", "Plank", 3, 30, "sec")], demo: 1 },
      { id: "kit-core", name: "Core and cardio", days: [2, 4], ex: [ex("jack", "Jumping jacks", 3, 30), ex("climb", "Mountain climbers", 3, 20), ex("crunch", "Crunches", 3, 15), ex("walk", "Brisk walk", 1, 15, "min")], demo: 1 },
      { id: "kit-easy", name: "Stretch and walk", days: [0, 6], ex: [ex("stretch", "Full-body stretch", 1, 10, "min"), ex("long", "Easy walk", 1, 30, "min")], demo: 1 },
    ];
    if (!l.books.length) l.books = [{ id: "kit-book", title: "Atomic Habits", author: "James Clear", pages: 320, page: 0, quote: "You do not rise to the level of your goals. You fall to the level of your systems.", done: "", demo: 1 }];
    if (!l.people.length) l.people = [["mom", "Mom", "Family", 3], ["friend", "Best friend", "Friend", 7]].map(([id, name, rel, every]) => ({ id: `kit-${id}`, name, rel, every, last: "", demo: 1 }));
    return l;
  }

  /* In the cloud: one document for goals, notes, settings and anything that repeats, and one per month for the rest. */
  function lifeDocs(l) {
    const { days, items, notes, touched, ...rest } = l, out = {};
    const month = (m) => (out["l" + m] ||= { month: m, days: {}, items: [], notes: [] });
    for (const [d, v] of Object.entries(days)) month(monthOf(d)).days[d] = v;
    for (const it of items) if (!it.rep) month(monthOf(it.date)).items.push(it);
    for (const n of notes) month(monthOf(n.date)).notes.push(n);
    for (const k of ["books", "plans", "people"]) if (!rest[k].length) delete rest[k];
    // Nothing is saved for someone who only has the examples; taking one away is worth saving
    const shape = (x) => JSON.stringify([x.set, x.supps, x.books || [], x.plans || [], x.people || []]), bare = [cleanLife(), starterKit(cleanLife())].some((x) => shape(x) === shape(rest));
    if (Object.keys(out).length || items.length || rest.goals.length || rest.foods.length || rest.sleepNotes.length || rest.cycle.starts.length || !bare) out.life = { ...rest, items: items.filter((x) => x.rep) };
    return out;
  }
  function lifeFromDocs(docs) {
    const l = { ...(docs.life || {}), days: {}, items: [...(Array.isArray(docs.life?.items) ? docs.life.items : [])], notes: [] };
    for (const [k, d] of Object.entries(docs)) if (/^l\d{4}-\d{2}$/.test(k)) { Object.assign(l.days, d.days); for (const a of ["items", "notes"]) if (Array.isArray(d[a])) l[a].push(...d[a]); }
    return l;
  }
  /* Two copies of the planner become one: nothing in either is lost, and this device wins where both changed. */
  function mergeLife(remote, local) {
    const out = JSON.parse(JSON.stringify(local));
    for (const k of LIFE_LISTS) {
      // Examples from the app give way to anything someone made themselves, on either device
      const own = (a) => a.some((x) => !x.demo), drop = (a, b) => (own(b) ? a.filter((x) => !x.demo) : a), there = drop(remote[k], out[k]);
      out[k] = drop(out[k], remote[k]);
      const have = new Set(out[k].map((x) => x.id));
      for (const x of there) if (!have.has(x.id)) out[k].push(x);
    }
    for (const [d, v] of Object.entries(remote.days)) {
      const mine = out.days[d] || {};
      out.days[d] = { ...v, ...mine };
      for (const k of LIFE_MAPS) if (v[k] || mine[k]) out.days[d][k] = { ...v[k], ...mine[k] };
    }
    out.cycle.starts = [...remote.cycle.starts, ...out.cycle.starts];
    // Settings nobody changed on this device don't replace the ones chosen on the other
    const plain = cleanLife(), same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
    for (const k of Object.keys(plain.set)) if (same(out.set[k], plain.set[k])) out.set[k] = remote.set[k];
    if (remote.set.kit) out.set.kit = 1;
    for (const k of ["len", "days"]) if (out.cycle[k] === plain.cycle[k]) out.cycle[k] = remote.cycle[k];
    return out;
  }
  /* What's left when the example is cleared: only things the person added or changed themselves. */
  function ownLife(l) {
    const eg = sampleLife([], l.eg), own = (a) => a.filter((x) => !x.id.startsWith("eg-")), out = { ...l, touched: false, eg: "", days: {}, cycle: { ...l.cycle, starts: l.cycle.starts.filter((d) => !eg.cycle.starts.includes(d)) } };
    for (const k of LIFE_LISTS) out[k] = own(l[k]);
    for (const [d, v] of Object.entries(l.days)) {
      const e = eg.days[d];
      if (!v.eg || !e) { if (!v.eg) out.days[d] = v; continue; }
      const mine = {};
      for (const k of ["w", "rd"]) if ((v[k] || 0) > (e[k] || 0)) mine[k] = v[k] - (e[k] || 0);
      for (const k of ["sl", "up", "bed"]) if (v[k] !== e[k]) mine[k] = v[k];
      for (const k of ["en", "fo"]) if (v[k]) mine[k] = v[k].map((n, i) => (n === e[k]?.[i] ? 0 : n));
      for (const k of LIFE_MAPS) if (v[k]) mine[k] = Object.fromEntries(Object.entries(v[k]).filter(([id]) => !id.startsWith("eg-")));
      if (v.wo && JSON.stringify(v.wo) !== JSON.stringify(e.wo)) mine.wo = v.wo;
      out.days[d] = mine;
    }
    out.set = { ...l.set, kit: 0, wheel: Object.fromEntries(AREA_IDS.map((a) => [a, l.set.wheel[a] === eg.set.wheel[a] ? 0 : l.set.wheel[a]])) };
    return cleanLife(out);
  }

  /* ---------- which things fall on a day ---------- */
  const lifeOf = () => state.life || (state.life = cleanLife());
  const dayLog = (d) => lifeOf().days[d] || {};
  function fallsOn(it, d) {
    if (d < it.date) return false;
    const r = it.rep;
    if (!r) return d === it.date;
    if ((r.until && d > r.until) || (r.from && d < r.from)) return false;
    if (r.f === "day") return r.n === 1 || daysBetween(it.date, d) % r.n === 0;
    if (r.f === "week") return r.days.includes(parseISO(d).getDay()) && (r.n === 1 || (daysBetween(weekStart(it.date), weekStart(d)) / 7) % r.n === 0);
    const gap = monthDiff(monthOf(it.date), monthOf(d)), every = r.f === "year" ? 12 * r.n : r.n;
    return gap % every === 0 && d === dayInMonth(monthOf(d), Number(it.date.slice(8)));
  }
  const partOf = (x) => (x.time ? (x.time < "12:00" ? "m" : x.time < "17:00" ? "a" : "e") : x.part);
  /* A day's plan in order. To-dos left over from the last two weeks come along to today until they're ticked or moved. */
  function dayPlan(d, items = lifeOf().items) {
    const log = dayLog(d), t = todayISO(), out = [];
    for (const it of items) {
      const left = d === t && it.kind === "todo" && !it.rep && it.date < t && it.date >= addDays(t, -14) && !dayLog(it.date).t?.[it.id];
      if (!left && (!fallsOn(it, d) || log.x?.[it.id])) continue;
      const time = left ? "" : log.m?.[it.id] || it.time;
      out.push({ it, id: it.id, day: left ? it.date : d, time, part: partOf({ time, part: left ? "" : it.part }), done: !left && !!log.t?.[it.id], late: left });
    }
    const slot = (x) => x.time || { m: "11:59", a: "16:59", e: "23:59" }[x.part] || "99";
    return out.sort((a, b) => (slot(a) < slot(b) ? -1 : slot(a) > slot(b) ? 1 : a.it.title.localeCompare(b.it.title)));
  }
  /* Bills, income and transfers from the money pages that fall due on a day and haven't been dealt with. */
  const dayBills = (d) => state.recurring.filter((r) => r.active !== false).flatMap((r) => occurrencesBetween(r, d, d).filter((o) => !r.paid?.[o.key]).map(() => r));

  /* ---------- how a day went ---------- */
  const pctOf = (n, d) => (d > 0 ? Math.max(0, Math.min(100, Math.round((n / d) * 100))) : 0);
  const cupsGoal = () => Math.max(1, Math.round(lifeOf().set.water / lifeOf().set.cup));
  function sleepScore(h) {
    const { sleepMin: lo, sleepMax: hi } = lifeOf().set, p = pctOf(h, lo);
    return { pct: p, text: !h ? "Not logged yet" : h > hi ? "Longer than your range" : p >= 100 ? "Right on target" : p >= 90 ? "Nearly there" : p >= 60 ? "Getting there" : "A short night" };
  }
  const cardOn = (k) => !lifeOf().set.hide.includes(k);
  function dayStats(d, items) {
    const l = lifeOf(), log = dayLog(d), plan = dayPlan(d, items), done = plan.filter((x) => x.done).length;
    const parts = [];
    if (cardOn("sleep")) parts.push((log.sl || 0) >= l.set.sleepMin);
    if (cardOn("read")) parts.push((log.rd || 0) >= l.set.read);
    const supps = ownOf(l.supps);
    if (cardOn("supps") && supps.length) parts.push(supps.every((s) => log.sp?.[s.id]));
    if (cardOn("food") && l.foods.length) parts.push(l.foods.every((s) => log.fd?.[s.id]));
    for (const x of plan) if (x.it.kind === "habit") parts.push(x.done);
    const kept = parts.filter(Boolean).length, habits = { done: kept, total: parts.length, pct: pctOf(kept, parts.length) };
    const water = { now: log.w || 0, goal: cupsGoal(), pct: pctOf(log.w || 0, cupsGoal()) };
    const planS = { done, total: plan.length, pct: pctOf(done, plan.length) };
    // The whole day: everything due, each worth the same. It only says 100 when nothing is left. Kaizen's own number is the average of its three rings
    const units = dayUnits(d, plan, log), full = units.filter((x) => x >= 1).length;
    const rings = [planS.total ? planS.pct : null, cardOn("water") ? water.pct : null, habits.total ? habits.pct : null].filter((x) => x !== null);
    const all = isKaizen() ? (rings.length ? Math.round(sum(rings) / rings.length) : 0) : !units.length ? 0 : full === units.length ? 100 : Math.min(99, Math.round((sum(units) / units.length) * 100));
    return { plan: planS, water, habits, sleep: log.sl || 0, read: log.rd || 0, units: { done: full, total: units.length }, all, any: Object.keys(log).some((k) => k !== "eg" && k !== "x" && k !== "m") };
  }
  /* For going through many days: everything is sorted by its day once, so each day only looks at its own. */
  function statsByDay() {
    const t = todayISO(), rep = [], on = {};
    for (const it of lifeOf().items) it.rep ? rep.push(it) : (on[it.date] ||= []).push(it);
    return (d) => dayStats(d, d === t ? undefined : rep.concat(on[d] || []));
  }
  /* The habits a streak can be kept on, and whether a day kept it. */
  const STREAKS = {
    all: { label: "Whole day", what: "60% or more of the day done", ok: (s) => s.all >= 60 },
    sleep: { label: "Sleep", what: "Slept your lower goal or more", ok: (s) => s.sleep >= lifeOf().set.sleepMin },
    water: { label: "Water", what: "Reached your water goal", ok: (s) => s.water.pct >= 100 },
    read: { label: "Reading", what: "Reached your page goal", ok: (s) => s.read >= lifeOf().set.read },
    habits: { label: "Habits", what: "Most of your habits done", ok: (s) => s.habits.pct >= 70 },
  };
  const firstLogged = () => Object.keys(lifeOf().days).find((d) => Object.keys(lifeOf().days[d]).some((k) => k !== "eg")) || "";
  function streaks() {
    const t = todayISO(), first = firstLogged(), stats = statsByDay(), out = {};
    for (const k of Object.keys(STREAKS)) out[k] = { now: 0, best: 0, run: 0 };
    if (!first) return out;
    const from = first < addDays(t, -730) ? addDays(t, -730) : first, days = daysBetween(from, t);
    for (let i = 0; i <= days; i++) {
      const d = addDays(from, i), s = stats(d);
      for (const [k, S] of Object.entries(STREAKS)) {
        const o = out[k];
        if (S.ok(s)) { o.run++; o.best = Math.max(o.best, o.run); } else if (d !== t) o.run = 0; // today still has time
        if (d === t) o.now = o.run;
      }
    }
    return out;
  }
  /* Cycle dates are an estimate from the starts logged: the average gap between them, or the length set by hand. */
  function cycleInfo(d = todayISO()) {
    const c = lifeOf().cycle, starts = c.starts.filter((x) => x <= d);
    const gaps = starts.slice(1).map((x, i) => daysBetween(starts[i], x)).filter((g) => g >= 18 && g <= 60).slice(-6);
    const len = gaps.length ? Math.round(sum(gaps) / gaps.length) : c.len, last = starts[starts.length - 1];
    if (!last) return { len, last: "", from: gaps.length };
    const day = daysBetween(last, d) + 1, next = addDays(last, len);
    return { len, last, day, next, left: daysBetween(d, next), period: day <= c.days, pct: Math.min(100, Math.round((day / len) * 100)), from: gaps.length };
  }

  /* ---------- plain words: when ---------- */
  const DAY_RE = "(?:sun(?:day)?s?|mon(?:day)?s?|tue(?:s(?:day)?)?s?|wed(?:nesday)?s?|thu(?:rs?(?:day)?)?s?|fri(?:day)?s?|sat(?:urday)?s?)";
  const DAY_LIST = `${DAY_RE}(?:(?:\\s*(?:,|&|\\/|\\+|and)\\s*(?:and\\s+)?|\\s+)${DAY_RE})*`;
  const NUM_WORDS = { a: 1, an: 1, once: 1, one: 1, twice: 2, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };
  const numOf = (w) => NUM_WORDS[String(w).toLowerCase()] ?? Number(w);
  const dayIdx = (w) => WEEKDAYS.indexOf(w.toLowerCase().slice(0, 3));
  const MON_RE = "(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)";
  const monthNo = (w) => MONTHS.indexOf(w.slice(0, 3).toLowerCase()) + 1;
  const PER_WEEK = { 1: [1], 2: [2, 4], 3: [1, 3, 5], 4: [1, 2, 4, 5], 5: [1, 2, 3, 4, 5], 6: [1, 2, 3, 4, 5, 6] };
  const clock = (h, m = 0) => `${pad(((h % 24) + 24) % 24)}:${pad(m)}`;
  const minsOf = (t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
  const nightHours = (log) => ((minsOf(log.up) - minsOf(log.bed) + 1440) % 1440) / 60;
  const atMins = (n) => clock(Math.floor(n / 60), ((n % 60) + 60) % 60);

  /* The first date in some words, always looking ahead. Returns where it was found so it can be lifted out of the title. */
  function findDate(s, t = todayISO()) {
    const PRE = "(?:\\b(?:on|by|before|due|due on|due by|starting|from|for)\\s+)?(?:\\bthe\\s+)?", y = Number(t.slice(0, 4)), wd = parseISO(t).getDay();
    const find = (re, fn) => { const m = s.match(new RegExp(re, "i")); if (!m) return null; const r = fn(m); if (!r) return null; const x = typeof r === "string" ? { date: r } : r; if (/^\s*before\b/i.test(m[0]) && !x.loose && x.date > t) x.date = addDays(x.date, -1); return { at: m.index, len: m[0].length, by: /^\s*(by|before|due)\b/i.test(m[0]), ...x }; };
    const ahead = (mo, d, year) => { if (d < 1 || d > 31) return null; let x = dayInMonth(`${year || y}-${pad(mo)}`, d); if (!year && x < t) x = dayInMonth(`${y + 1}-${pad(mo)}`, d); return x; };
    const nextDay = (i, word) => { let n = (i - wd + 7) % 7; if (/next/i.test(word || "") && n + ((wd + 6) % 7) < 7) n += 7; return { date: addDays(t, n), wdToday: n === 0 }; };
    return find(`${PRE}\\bday after tomorrow\\b`, () => addDays(t, 2))
      || find(`${PRE}\\b(?:tomorrow|tmrw|tmr)\\b`, () => addDays(t, 1))
      || find("\\blast night\\b", () => ({ date: t, past: true }))
      || find("\\byesterday\\b", () => ({ date: addDays(t, -1), past: true }))
      || find("\\btonight\\b", () => ({ date: t, part: "e" }))
      || find("\\bthis (morning|afternoon|evening)\\b", (m) => ({ date: t, part: /morn/i.test(m[1]) ? "m" : /after/i.test(m[1]) ? "a" : "e" }))
      || find(`${PRE}\\btoday\\b`, () => t)
      || find("\\b(?:on|by|before|for) (christmas eve|christmas(?: day)?|new year'?s? eve|new year'?s?(?: day)?|valentine'?s?(?: day)?|halloween)\\b", (m) => { const k = m[1].toLowerCase(); return /christmas eve/.test(k) ? ahead(12, 24) : /christmas/.test(k) ? ahead(12, 25) : /eve/.test(k) ? ahead(12, 31) : /year/.test(k) ? ahead(1, 1) : /val/.test(k) ? ahead(2, 14) : ahead(10, 31); })
      || find("\\bin (\\d{1,3}|an?|two|three|four|five|six|seven|ten) (day|week|month)s?\\b", (m) => { const n = numOf(m[1]); return /day/i.test(m[2]) ? addDays(t, n) : /week/i.test(m[2]) ? addDays(t, 7 * n) : dayInMonth(addMonths(monthOf(t), n), Number(t.slice(8))); })
      || find(`${PRE}\\b(?:this |next )?weekend\\b`, (m) => { const n = (6 - wd + 7) % 7; return addDays(t, n + (/next/i.test(m[0]) ? 7 : 0)); })
      || find(`${PRE}\\bnext week\\b`, () => addDays(weekStart(t), 7))
      || find(`${PRE}\\bnext month\\b`, () => `${addMonths(monthOf(t), 1)}-01`)
      || find(`${PRE}\\bend of (?:the |this )?(week|month|year)\\b`, (m) => (/week/i.test(m[1]) ? addDays(weekStart(t), wd === 6 || wd === 0 ? 6 : 4) : /month/i.test(m[1]) ? dayInMonth(monthOf(t), 31) : { date: `${y}-12-31`, loose: true }))
      || find(`${PRE}\\b(\\d{4})-(\\d{2})-(\\d{2})\\b`, (m) => dayInMonth(`${m[1]}-${m[2]}`, Number(m[3])))
      || find(`${PRE}\\b(\\d{1,2})(?:st|nd|rd|th)? (?:of )?${MON_RE}\\b(?:,? (\\d{4})\\b)?`, (m) => ahead(monthNo(m[2]), Number(m[1]), Number(m[3])))
      || find(`${PRE}\\b${MON_RE} (\\d{1,2})(?:st|nd|rd|th)?\\b(?!:)(?:,? (\\d{4})\\b)?`, (m) => ahead(monthNo(m[1]), Number(m[2]), Number(m[3])))
      || find(`${PRE}\\b(\\d{1,2})[/.](\\d{1,2})[/.](\\d{2,4})\\b|${PRE}\\b(\\d{1,2})/(\\d{1,2})\\b`, (m) => { const us = /^en-us$/i.test(LOCALE), a = Number(m[1] || m[4]), b = Number(m[2] || m[5]); let yy = Number(m[3]) || 0; if (yy && yy < 100) yy += 2000; const [d, mo] = us ? [b, a] : [a, b]; return mo >= 1 && mo <= 12 ? ahead(mo, d, yy) : null; })
      || find(`(?:\\b(?:on|by|before|due|this|next|coming|from|starting) )*\\b(${DAY_RE})\\b(?!')`, (m) => {
        // "sun", "sat", "wed" and "mon" are also ordinary words, so on their own they need a capital, a small word before them or something like a time after
        if (/^(Sun|Sat|Wed|Mon)$/.test(m[1]) && m.index > 1 && !/ /.test(m[0].trim()) && /^\s+[A-Z][a-z]/.test(s.slice(m.index + m[0].length))) return null;
        if (/^(sun|sat|wed|mon)$/i.test(m[1]) && m[1] === m[1].toLowerCase() && !/ /.test(m[0].trim()) && !/^\s*(?:$|[,.;]|at\b|\d|morning|afternoon|evening|night)/i.test(s.slice(m.index + m[0].length))) return null;
        return nextDay(dayIdx(m[1]), m[0]);
      })
      || find(`(?:\\bon |\\bby )?\\bthe (\\d{1,2})(?:st|nd|rd|th)\\b|\\b(?:on|by) (\\d{1,2})(?:st|nd|rd|th)\\b|\\b(\\d{1,2})(?:st|nd|rd|th)(?=\\s*(?:$|,|at\\b|\\d))`, (m) => { const d = Number(m[1] || m[2] || m[3]); let x = dayInMonth(monthOf(t), d); if (x < t) x = dayInMonth(addMonths(monthOf(t), 1), d); return x; })
      || find(`\\b(?:in|by|before|until|till) ${MON_RE}\\b(?: (\\d{4})\\b)?`, (m) => ({ date: /^before/i.test(m[0]) ? addDays(`${ahead(monthNo(m[1]), 31, Number(m[2])).slice(0, 7)}-01`, -1) : ahead(monthNo(m[1]), 31, Number(m[2])), loose: true }))
      || find("\\b(?:in|by|for|during|by the end of|before) (20\\d\\d)\\b", (m) => ({ date: `${m[1] - (/^before/i.test(m[0]) ? 1 : 0)}-12-31`, loose: true }))
      || find("\\bthis year\\b|\\bby the end of the year\\b", () => ({ date: `${y}-12-31`, loose: true }))
      || find("\\bnext year\\b", () => ({ date: `${y + 1}-12-31`, loose: true }));
  }

  function readWhen(text, t = todayISO()) {
    let s = ` ${String(text).replace(/\b([ap])\.\s?m\.?(?=\W|$)/gi, "$1m").replace(/\s+/g, " ").trim()} `;
    const w = { date: "", time: "", mins: 0, rep: null, part: "", by: false, loose: false, past: false };
    let tail = 0;
    const cut = (at, len) => { s = `${s.slice(0, at)} ${s.slice(at + len)}`; const n = s.slice(at).match(/^\s*(\d{1,2})\s*$/); if (n && n[1] >= 1 && n[1] <= 12) tail = Number(n[1]); };
    const take = (re, fn) => { const m = s.match(re); if (!m || fn(m) === false) return false; cut(m.index, m[0].length); return true; };
    const part = (p) => { w.part = /morn/i.test(p) ? "m" : /noon/i.test(p) ? "a" : "e"; };
    const listed = (str) => [...new Set((str.match(new RegExp(DAY_RE, "gi")) || []).map(dayIdx))];
    const until = () => take(/\b(?:until|till|til|through)\s+(?!\d{1,2}(?::\d\d)?\s*(?:am|pm)?\s*$)(.+)$/i, (m) => { const d = findDate(` ${/^(on|by)\b/i.test(m[1]) ? "" : "by "}${m[1]}`, t); if (!d) return false; w.until = d.date; });

    // How often
    let monthDay = 0;
    // "Mon to Fri" repeats when it says every, has a time or is the working week; "Fri to Sun" on its own is more likely a trip
    take(new RegExp(`\\b(every\\s+|from\\s+)?(${DAY_RE})\\s*(?:-|–|—|to|through|thru)\\s*(${DAY_RE})(?=\\W|$)`, "i"), (m) => { const a = dayIdx(m[2]), n = (dayIdx(m[3]) - a + 7) % 7; if (!n || !(/every/i.test(m[1] || "") || /\d\s*(?:am|pm)\b|\d[:.]\d\d\b/i.test(s) || (a === 1 && n === 4))) return false; w.rep = { f: "week", days: Array.from({ length: n + 1 }, (_, i) => (a + i) % 7) }; })
      || take(/\b(?:every|each)\s+(\d{1,2}|two|three|four|five|six|other|second|alternate)\s+(day|week|month|year)s?\b|\balternate days\b/i, (m) => { w.rep = { f: (m[2] || "day").toLowerCase(), n: !m[1] || /other|second|alternate/i.test(m[1]) ? 2 : numOf(m[1]) }; })
      || take(new RegExp(`\\b(?:every|each)\\s+(?:other|second|alternate)\\s+(${DAY_LIST})(?=\\W|$)`, "i"), (m) => { w.rep = { f: "week", n: 2, days: listed(m[1]) }; })
      || take(/\b(?:fortnightly|bi-?weekly|quarterly)\b/i, (m) => { w.rep = /quarter/i.test(m[0]) ? { f: "month", n: 3 } : { f: "week", n: 2 }; })
      || take(/\b(?:every|each)\s+(?:(?:\d{1,2}|two|three|four|few)\s+)?hours?\b/i, (m) => { w.rep = { f: "day" }; w.often = m[0]; })
      || take(/\b(once|twice|[1-6]|one|two|three|four|five|six)\s*(?:x|times?)?\s*(?:a|per|every|each)\s+week\b/i, (m) => { w.rep = { f: "week", days: PER_WEEK[numOf(m[1])] }; })
      || take(new RegExp(`\\b(?:every|each)\\s+(${DAY_LIST})(?=\\W|$)`, "i"), (m) => { w.rep = { f: "week", days: listed(m[1]) }; })
      || take(new RegExp(`\\b(?:on\\s+)?((?:sun|mon|tues|wednes|thurs|fri|satur)days(?:(?:\\s*(?:,|&|and)\\s*|\\s+)${DAY_RE})*)(?=\\W|$)`, "i"), (m) => { w.rep = { f: "week", days: listed(m[1]) }; })
      || take(/\b(?:every|each)\s*(?:single\s+)?day\b|\bdaily\b|\b(?:a|per) day\b/i, () => { w.rep = { f: "day" }; })
      || take(/\b(?:every|each)\s+(morning|afternoon|evening|night)\b|\bnightly\b|\ba (night)\b/i, (m) => { w.rep = { f: "day" }; part(m[1] || "night"); })
      || take(/\b(?:every|each|on)\s+weekdays?\b|\bweekdays\b/i, () => { w.rep = { f: "week", days: [1, 2, 3, 4, 5] }; })
      || take(/\b(?:every|each|on)\s+weekends?\b|\bweekends\b/i, () => { w.rep = { f: "week", days: [0, 6] }; })
      || take(/\b(?:on\s+)?(?:the\s+)?(\d{1,2})(?:st|nd|rd|th)\s+(?:of\s+)?(?:every|each)\s+month\b|\b(?:every|each)\s+month\s+on\s+(?:the\s+)?(\d{1,2})(?:st|nd|rd|th)?\b|\b(?:every|each)\s+(\d{1,2})(?:st|nd|rd|th)\b/i, (m) => { monthDay = Number(m[1] || m[2] || m[3]); w.rep = { f: "month" }; })
      || take(/\b(?:every|each|once a)\s+(week|month|year)\b|\b(week|month|year)ly\b|\bannually\b/i, (m) => { w.rep = { f: (m[1] || m[2] || "year").toLowerCase() }; });
    until();
    // Two or more days named together repeat every week: "yoga Mon, Wed and Fri"
    if (!w.rep) take(new RegExp(`\\b(?:on\\s+)?(${DAY_RE}(?:(?:\\s*(?:,|&|\\/|\\+|and)\\s*(?:and\\s+)?|\\s+)${DAY_RE})+)(?=\\W|$)`, "i"), (m) => { w.rep = { f: "week", days: listed(m[1]) }; });

    // "in 2 hours" is a moment from now, but "run 10k in 50 minutes" is a time to beat
    if (!/\b(?:run|swim|cycle|walk|row)\b.*\d\s?k(?:m|ms)?\b/i.test(s)) take(/\bin\s+(?:(half an hour)|(an hour and a half)|(\d{1,3}(?:\.5)?|an?|one|two|three|four|five|six)\s*(hours?|hrs?|h|minutes?|mins?)\b)/i, (m) => {
      const at = new Date(Date.now() + 6e4 * (m[1] ? 30 : m[2] ? 90 : numOf(m[3]) * (/^h/i.test(m[4]) ? 60 : 1)));
      w.date = iso(at); w.time = clock(at.getHours(), at.getMinutes());
    });
    // Which day
    const d = w.date ? null : findDate(s, t);
    if (d) { Object.assign(w, { date: d.date, by: d.by, loose: !!d.loose, past: !!d.past, wdToday: !!d.wdToday }); if (d.part) w.part = d.part; cut(d.at, d.len); }

    // What time
    const U = "(?!\\s*(?:min|hour|hr|h\\b|day|week|month|year|page|glass|cup|lit|l\\b|ml|mg|km|kg|k\\b|people|time|x\\b|st\\b|nd\\b|rd\\b|th\\b|%|\\.\\d))";
    const near = (m) => (/\b(?:in the|this|at)?\s*(evening|night)\b|\btonight\b/i.test(s) ? "e" : /\bafternoon\b/i.test(s) ? "a" : /\bmorning\b/i.test(s) ? "m" : w.part || (/\b(dinner|supper|drinks|party|movie|bed|bedtime|sleep|wind down|phone away)\b/i.test(s) ? "e" : /\b(wake|woke|get up|alarm|breakfast|sunrise)\b/i.test(s) ? "m" : /\blunch\b/i.test(s) ? "a" : ""));
    const to24 = (h, mer, p, lead) => { h = Number(h); if (h > 24) return -1; if (mer) return h > 12 ? h : (h % 12) + (/^p/i.test(mer) ? 12 : 0); if (h > 12 || h === 0 || lead) return h % 24; if (p === "m") return h; if (p) return h === 12 ? 12 : h + 12; return h < 7 ? h + 12 : h; };
    const set = (h, m) => { if (h < 0 || h > 24 || m > 59) return false; w.time = clock(h, m); };
    if (/\bby\s+(?:\d{1,2}(?:[:.]\d\d)?\s*(?:am|pm)\b|\d{1,2}:\d\d|noon\b|midday\b|midnight\b|half past|quarter)/i.test(s)) w.by = true;
    w.time || take(/\b(from\s+|between\s+|at\s+)?(\d{1,2})(?:[:.](\d\d))?\s*(am|pm)?\s*(?:-|–|—|to|until|till|and)\s*(\d{1,2})(?:[:.](\d\d))?\s*(am|pm)?(?=[\s,.]|$)/i, (m) => {
      const plain = (w.date || w.rep || /\bslept\b/i.test(s)) && Number(m[2]) <= 12 && Number(m[5]) <= 12 && m[2] !== m[5] && !new RegExp(`^${U.slice(3, -1)}`, "i").test(s.slice(m.index + m[0].length));
      if (!(m[4] || m[7] || /from|between/i.test(m[1] || "") || (m[3] && m[6]) || plain)) return false;
      if (Number(m[2]) > 24 || Number(m[5]) > 24) return false;
      // A time without am or pm goes by the other one: "11pm to 6:30" ends the next morning, and "9 to 11pm" starts in the evening
      const bare = (h, mer) => !mer && Number(h) <= 12 && !/^0/.test(h), at = (h, min) => (Number(h) % 12) * 60 + Number(min || 0);
      let a, b;
      if (bare(m[2], m[4]) && m[7]) { b = to24(m[5], m[7]) * 60 + Number(m[6] || 0); a = at(m[2], m[3]); while (a + 720 < b) a += 720; if (a >= b) a -= 720; }
      else { a = to24(m[2], m[4], near(), /^0/.test(m[2])) * 60 + Number(m[3] || 0); if (bare(m[5], m[7])) { b = at(m[5], m[6]); while (b <= a) b += 720; } else { b = to24(m[5], m[7], "", /^0/.test(m[5])) * 60 + Number(m[6] || 0); if (b <= a) b += 1440; } }
      w.time = atMins(a); w.mins = Math.min(1440, b - a); w.end = atMins(b); w.range = true;
    })
      || take(/\b(?:(?:at|by|around|@)\s*)?(half|quarter) (past|to) (\d{1,2})\s*(am|pm)?\b/i, (m) => { const h = to24(m[3], m[4], near()), q = /half/i.test(m[1]) ? 30 : 15; return set(/to/i.test(m[2]) ? h - 1 : h, /to/i.test(m[2]) ? 60 - q : q); })
      || take(/\b(?:(?:at|by|around|from)\s+|@\s*)?(\d{1,2}):(\d\d)\s*(am|pm)?(?=[\s,.]|$)/i, (m) => set(to24(m[1], m[3], near(), /^0/.test(m[1])), Number(m[2])))
      || take(/\b(?:(?:at|by|around|from)\s+|@\s*)?(\d{1,2})(?:\.(\d\d))?\s*(am|pm)(?=[\s,.]|$)/i, (m) => set(to24(m[1], m[3]), Number(m[2] || 0)))
      || take(new RegExp(`(?:\\b(?:at|around)\\s+|@\\s*)(\\d{1,2})(?:\\.(\\d\\d))?(?:\\s*o'?clock)?(?=[\\s,.]|$)${U}`, "i"), (m) => set(to24(m[1], "", near()), Number(m[2] || 0)))
      || take(/\b(\d{1,2})\s*o'?clock\b/i, (m) => set(to24(m[1], "", near()), 0))
      || take(/\b(?:at\s+)?(noon|midday|midnight)\b/i, (m) => set(/night/i.test(m[1]) ? 0 : 12, 0))
      || (tail && take(/\s(\d{1,2})\s*$/, (m) => (Number(m[1]) === tail ? set(to24(m[1], "", near()), 0) : false)));
    // How long
    if (!w.mins) {
      take(/\b(?:for\s+)?(?:an hour and a half|one and a half hours?|half an hour|an hour)\b/i, (m) => { w.mins = /half an hour/i.test(m[0]) ? 30 : /half/i.test(m[0]) ? 90 : 60; })
        || take(/\b(?:for\s+)?(\d+(?:\.\d+)?|two|three|four)\s*(?:hours?|hrs?|h)\b(?:\s*(?:and\s+)?(\d{1,2})\s*(?:minutes?|mins?|m)?\b)?/i, (m) => { w.mins = Math.min(1440, Math.round(numOf(m[1]) * 60 + Number(m[2] || 0))); })
        || take(/\b(?:for\s+)?(\d{1,3})[\s-]*(?:minutes?|mins?)\b/i, (m) => { w.mins = Number(m[1]); });
    }
    // Part of the day: lifted out when it only says when ("in the evening"), kept when it names the thing ("morning walk")
    take(/\b(?:in the|at|this)\s+(morning|afternoon|evening|night)\b|\b(morning|afternoon|evening|night)\s*$/i, (m) => { part(m[1] || m[2]); });
    if (!w.part) { const m = s.match(/^\s*(?:the\s+)?(morning|afternoon|evening|night)\b/i); if (m) part(m[1]); }

    // Where a repeat starts
    if (w.rep) {
      const r = w.rep; r.n = r.n || 1;
      if (r.f === "month" && monthDay) { let x = dayInMonth(monthOf(t), monthDay); if (x < t) x = dayInMonth(addMonths(monthOf(t), 1), monthDay); w.date = x; }
      if (!w.date) w.date = t;
      if (r.f === "week") { if (!r.days) r.days = [parseISO(w.date).getDay()]; while (!r.days.includes(parseISO(w.date).getDay())) w.date = addDays(w.date, 1); }
      if (w.until) r.until = w.until;
    }
    const nowT = clock(new Date().getHours(), new Date().getMinutes());
    if (!w.rep && w.wdToday && w.time && w.time <= nowT) w.date = addDays(w.date, 7);
    if (!w.rep && !w.date && w.time) w.date = w.time > nowT || w.past ? t : addDays(t, 1);
    w.rest = s.replace(/\s+/g, " ").trim();
    return w;
  }

  /* ---------- plain words: what ---------- */
  const VERBS = "call|text|email|message|book|buy|get|finish|send|pay|clean|go|read|write|plan|meet|pick|start|take|make|order|schedule|submit|prepare|prep|wash|cook|visit|check|remind|drink|sleep|meditate|return|renew|cancel|fix|post|film|edit|study|practise|practice|learn|save|spent|paid|lent|borrowed|slept|drank|journal|water|collect|drop|print|sign|update|review|reply";
  const LEAD = /^(?:(?:and|then|also|plus|so|ok|okay|um|uh|well|oh|please|maybe|just)\b[\s,]*|(?:i|we)(?:'ve| have)?(?: also)? (?:got|have|need|want|has|must|should|had|would like|'d like)(?: got)?(?: to)?\s+|i'(?:d like|ve got|m going)(?: to)?\s+|(?:i|we)'ll\s+|(?:need|want|have|got|going) to\s+|remember to\s+|remind me to\s+|don'?t forget(?: to)?\s+|there(?:'s| is)(?: an?)?\s+|my goal is(?: to)?\s+|goal\s*[:\-]\s*|to-?do\s*[:\-]\s*|note\s*[:\-]\s*|idea\s*[:\-]\s*)/i;
  const TRAIL = /\s*(?:\b(?:at|on|by|for|the|and|then|from|to|in|every|each|with|a|an|of|is|due)|[,.;:\-–—!])\s*$/i;
  function tidyTitle(s) {
    s = s.replace(/^[\s,.;:\-–—]+/, "");
    for (let i = 0; i < 4 && LEAD.test(s); i++) s = s.replace(LEAD, "");
    s = s.replace(/^(?:on|at|by|the|a|an|is|for)\s+/i, "");
    for (let i = 0; i < 5 && TRAIL.test(s); i++) s = s.replace(TRAIL, "");
    s = s.replace(/\s+([,.;])/g, "$1").replace(/\s+/g, " ").trim();
    return s ? s[0].toUpperCase() + s.slice(1) : "";
  }
  const APPOINT = /\b(dentist|doctor|physio|appointment|meeting|interview|flight|train|party|wedding|concert|exam|birthday|anniversary|lunch with|dinner with|coffee with|brunch|catch.?up|reservation|movie|match|class|lecture|webinar|standup|shift|date night|haircut|check.?up|call with|(?:is|are) (?:visiting|coming|arriving)|arrives)\b/i;
  const SUPPS = ["Vitamin A", "Vitamin B12", "Vitamin B6", "Vitamin B complex", "Vitamin C", "Vitamin D3", "Vitamin D", "Vitamin E", "Vitamin K2", "Vitamin K", "Omega-3", "Fish oil", "Magnesium", "Iron", "Zinc", "Calcium", "Folic acid", "Folate", "Probiotic", "Multivitamin", "Biotin", "Collagen", "Creatine", "Ashwagandha", "Turmeric", "Curcumin", "Melatonin", "Iodine", "Selenium", "Potassium", "CoQ10", "Electrolytes", "Psyllium", "Whey protein"];
  const suppKey = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
  const SUPP_RE = SUPPS.map((x) => new RegExp(`\\b${suppKey(x.replace(/[- ]/g, "")).replace(/^(vitamin|fish|folic|whey|omega)(?=.)/, "$1[\\s-]*").replace(/(b)(\d+|complex)$|([dk])(\d)$/, (m, a, n, c, d) => `${a || c}[\\s-]*${n || d}`)}s?\\b${x === "Iron" ? "(?!\\s+(?:the|my|his|her|out|man|shirts?|clothes|dress|uniform|pants|trousers|board)\\b)" : ""}`, "i"));
  function findSupp(s) {
    const k = s.replace(/\bvit\b\.?\s*(?=[a-ek]\b|[a-ek]-?\d)/gi, "vitamin ").replace(/\bb[- ]?complex\b/i, "vitamin b complex").replace(/\bvitamin\s+vitamin\b/i, "vitamin");
    return SUPPS[SUPP_RE.findIndex((re) => re.test(k))] || (/\bb[- ]?12\b/i.test(s) ? "Vitamin B12" : /\bd[- ]?3\b/i.test(s) ? "Vitamin D3" : "");
  }
  const suppWhen = (s) => (/\b(bed|hs|h\.s\.|before sleep(?:ing)?|night|nocte)\b/i.test(s) ? "bed" : /\blunch\b|\bafternoon\b/i.test(s) ? "lunch" : /\b(dinner|evening)\b/i.test(s) ? "evening" : /\b(morning|breakfast|empty stomach|am\b)/i.test(s) ? "morning" : /\b(food|meal|meals|p\.?c\.?|after eating)\b/i.test(s) ? "food" : "any");
  const NOT_THIS = /\b(?:stop|avoid|discontinue|don'?t|do not|never|no more|without|allerg(?:y|ic))\b/i;
  const OTHER_DRINK = /\b(?:wine|beer|milk|juice|tea|coffee|soda|cola|coke|lemonade|smoothie|shake|lassi|buttermilk|kombucha|whisky|whiskey|vodka|gin|rum|champagne|cocktails?)\b/;
  /* Which number is the money? "bought 2 books" only counts things, and "bought 2 books for 500" has a price. Gives back the words
     with every other number taken out, ready for the money reader, or nothing when no number is an amount. */
  const NOT_MONEY = /^(?:days?|nights?|weeks?|months?|years?|hours?|hrs?|h|min(?:ute)?s?|pages?|steps|kms?|kgs?|g|mg|ml|l|lit(?:re|er)s?|glass(?:es)?|cups?|calories|kcal|points|times|people|percent)$/i;
  const AFTER_SUM = /^(?:on|for|to|from|at|in|by|with|as|back|today|yesterday|last|this|via|using|cash|and|or|each|total|only|online|the|a|an|my|his|her|our|their)$/i;
  function moneyText(text, rest, verb) {
    const nums = [...rest.matchAll(/((?:₹|\$|€|£|\b(?:rs\.?|inr|usd|eur|gbp))\s?)?(\d[\d,]*(?:\.\d+)?)(\s?(?:k|lakhs?|lacs?)\b)?(\s?(?:₹|€|£|(?:rs|rupees?|dollars?|euros?|pounds?|bucks|quid|inr|usd|eur|gbp)\b))?(?:\s+(?:more|new|old|extra|other)\b)*(?:\s+(\p{L}+))?/giu)].filter((x) => x[1] || !/[\p{L}\d.:/-]/u.test(rest[x.index - 1] || " "));
    const score = ([, sign, n, big, word, next = ""]) => {
      if (sign || word) return 3;
      if (NOT_MONEY.test(next)) return 0;
      if (big || !next || AFTER_SUM.test(next)) return 2;
      const many = /[^s]s$/i.test(next), sum = parseFloat(n.replace(/,/g, ""));
      return /spent|earned|got paid/.test(verb) ? 1 : verb === "paid" ? (many && sum < 10 ? 0 : 1) : many || sum < 100 ? 0 : 1;
    };
    const best = nums.reduce((a, x) => (score(x) > (a ? score(a) : 0) ? x : a), null);
    if (!best) return "";
    let out = rest;
    for (const x of [...nums].reverse()) if (x !== best) out = out.slice(0, x.index) + out.slice(x.index).replace(x[2], "");
    const q = parseQuick(text);
    return `${out.replace(/\s+/g, " ").trim()}${q.dateSaid ? ` on ${q.date}` : ""}`;
  }
  const DOSE_RE = /\b(\d[\d,]*(?:\.\d+)?)\s?(mg|mcg|µg|ug|iu|i\.u\.|g|gm|ml|drops?|caps?(?:ules?)?|tab(?:let)?s?|softgels?|sachets?|scoops?|spoons?|teaspoons?|units?)\b/i;

  /* One clause becomes one thing: an event, a to-do, a habit, a goal, a note, a log, money, and so on. */
  function readClause(raw, o = {}) {
    const text = String(raw).replace(/\s+/g, " ").trim(), low = text.toLowerCase(), t = todayISO();
    if (!text) return null;
    const w = readWhen(text, t), day = w.past || !w.date ? w.date || t : w.date;
    let m;

    // Things that already happened go in the log
    const wish = /\b(get|need|want|should|goal|aim|target|try|must)\b/.test(low);
    if ((m = low.match(/^sleep\s+(?:for\s+)?(\d{1,2}(?:\.5)?)\s*(?:h|hours?|hrs?)\b/)) || (wish && (m = low.match(/\b(\d{1,2}(?:\.5)?)\s*(?:h|hours?|hrs?)\s+(?:of\s+)?sleep\b/)))) if (Number(m[1]) >= 4 && Number(m[1]) <= 12) return { k: "target", set: { sleepMin: Number(m[1]) }, title: `Sleep ${plural(Number(m[1]), "hour")} a night`, area: "body" };
    if ((m = low.match(/\bslept\b|\bhours? (?:of )?sleep\b|\bwent to (?:bed|sleep)\b|\bwoke\b/)) && !w.rep) {
      const log = {}, d = /yesterday/.test(low) ? addDays(t, -1) : t;
      const hm = low.match(/\b(\d{1,2})(?:[:.](\d{1,2}))?\s*(?:h|hrs?|hours?)?\s*(?:and\s+)?(a half|\d{1,2}\s*(?:m|min|minutes?))?\b/);
      const bed = low.match(/(?:bed|sleep|slept) (?:at|around|by) (\d{1,2})(?::(\d\d))?\s*(am|pm)?/), up = low.match(/(?:woke(?: up)?|up) (?:at|around|by) (\d{1,2})(?::(\d\d))?\s*(am|pm)?/);
      if (w.range && /\bslept\b/.test(low)) { let a = minsOf(w.time), b = minsOf(w.end); if (!/\d\s*(?:am|pm)\b|afternoon|\bnap\b/.test(low)) { if (a >= 720 && a < 1080) a -= 720; if (a >= 360 && a < 720) a += 720; if (b >= 720) b -= 720; } log.bed = atMins(a); log.up = atMins(b); log.sl = nightHours(log); }
      else {
        if (bed) { const h = Number(bed[1]) % 12; log.bed = clock(bed[3] ? h + (bed[3] === "pm" ? 12 : 0) : h >= 6 ? h + 12 : h, Number(bed[2] || 0)); }
        if (up) log.up = clock((Number(up[1]) % 12) + (up[3] === "pm" ? 12 : 0), Number(up[2] || 0));
        if (log.bed && log.up) log.sl = nightHours(log);
        else if (hm && /slept|sleep/.test(low) && !bed && !up) { const frac = hm[2] ? (/\d[:]\d/.test(hm[0]) || hm[2].length === 2 ? Number(hm[2]) / 60 : Number(`0.${hm[2]}`)) : /half/.test(hm[3] || "") ? .5 : hm[3] ? parseInt(hm[3], 10) / 60 : 0; log.sl = Number(hm[1]) + frac; }
      }
      if (log.sl > 0 && log.sl <= 20 || log.up || log.bed) return { k: "log", what: "sleep", log, date: log.bed && !log.up && !log.sl ? t : d, title: log.sl ? `Slept ${fHours(log.sl)}` : log.up ? `Woke at ${log.up}` : `In bed at ${log.bed}`, area: "body" };
    }
    if ((m = low.match(/(?:\b(?:drank|drunk|had)\s+|^)(\d+(?:\.\d+)?|an?|one|two|three|four|five|six|seven|eight|half)\s*(?:more\s+)?(glass(?:es)?|cups?|bottles?|lit(?:re|er)s?|l|ml)\b(?:\s+of)?(\s+water)?/)) && (m[3] || (/^(?:i )?(?:drank|drunk|had)/.test(low) && /glass|water/.test(low) && !/\bof$/.test(m[0]) && !OTHER_DRINK.test(low))) && !w.rep) {
      const n = m[1] === "half" ? .5 : numOf(m[1]), ml = /^l/.test(m[2]) ? n * 1000 : /ml/.test(m[2]) ? n : /bottle/.test(m[2]) ? n * 500 : n * lifeOf().set.cup;
      return { k: "log", what: "water", log: { w: Math.max(1, Math.round(ml / lifeOf().set.cup)) }, date: day, title: `Drank ${plural(Math.max(1, Math.round(ml / lifeOf().set.cup)), "glass", "glasses")} of water`, area: "body" };
    }
    if ((m = low.match(/\bread\s+(\d{1,4})\s+pages?\b/)) && !w.rep && !/\b(want|need|goal|will|must|should)\b/.test(low) && !w.time && day <= t) return { k: "log", what: "read", log: { rd: Number(m[1]) }, date: day, title: `Read ${plural(Number(m[1]), "page")}`, area: "growth" };
    if ((m = low.match(/\b(energy|focus)\b\s*(?:is|was|at|:|=)?\s*(?:about\s*)?([0-5])(?:\s*(?:\/|out of)\s*5)?(?=[\s,.]|$)/)) || (m = low.match(/^(?:i'?m |i am |i feel |feeling |so |very |really )*(exhausted|tired|drained|sleepy|energetic|energi[sz]ed|focused|distracted|unfocused|foggy)\b[.! ]*(?:today|now|this (?:morning|afternoon|evening))?[.!]?$/))) {
      const focus = /focus|distract|fog/.test(m[1]), v = m[2] !== undefined ? Number(m[2]) : /exhaust|drain/.test(m[1]) ? 1 : /tired|sleepy|distract|unfocus|fog/.test(m[1]) ? 2 : 4;
      const second = low.match(/\bfocus\b\s*(?:is|was|at|:|=)?\s*([0-5])/), log = focus && m[2] === undefined || m[1] === "focus" ? { fo: v } : { en: v };
      if (m[1] === "energy" && second) log.fo = Number(second[1]);
      return { k: "log", what: "mind", log, date: t, title: [log.en !== undefined && `Energy ${log.en} of 5`, log.fo !== undefined && `Focus ${log.fo} of 5`].filter(Boolean).join(", "), area: "mind" };
    }
    // "My period started", but not a trial, notice or exam period
    if (/(?:^|\bmy )periods?\b(?!\s*\d).*\b(?:start(?:s|ed)?|came|began|today|yesterday)\b|\b(?:started|got|on) (?:my |the )?periods?\b/.test(low) && !(w.date > t)) return { k: "period", date: day > t ? t : day, title: "Period started", area: "body" };
    const supp = findSupp(text);
    if (supp && /\b(took|taken|had)\b/.test(low) && !w.rep) { const s = lifeOf().supps.find((x) => suppKey(x.name).includes(suppKey(supp)) || suppKey(supp).includes(suppKey(x.name))); if (s) return { k: "log", what: "supp", log: { sp: s.id }, date: day > t ? t : day, title: `Took ${s.name}`, area: "body" }; }

    // Daily targets for the routine cards
    if (w.rep?.f === "day" || /\bgoal\b|\btarget\b/.test(low)) {
      if ((m = low.match(/\b(\d+(?:\.\d+)?)\s*(lit(?:re|er)s?|l|ml|glass(?:es)?|cups?)\b/)) && /water|drink|glass/.test(low)) { const n = Number(m[1]), ml = /^l/.test(m[2]) ? n * 1000 : /ml/.test(m[2]) ? n : n * lifeOf().set.cup; return { k: "target", set: { water: Math.round(ml) }, title: `Drink ${litres(ml)} of water a day`, area: "body" }; }
      if ((m = low.match(/\bread\s+(\d{1,3})\s+pages?\b/))) return { k: "target", set: { read: Number(m[1]) }, title: `Read ${plural(Number(m[1]), "page")} a day`, area: "growth" };
      if ((m = low.match(/\bsleep\s+(?:for\s+)?(\d{1,2}(?:\.5)?)\s*(?:h|hours?|hrs?)?\b/)) && Number(m[1]) >= 4 && Number(m[1]) <= 12) return { k: "target", set: { sleepMin: Number(m[1]) }, title: `Sleep ${plural(Number(m[1]), "hour")} a night`, area: "body" };
    }
    if (supp && !NOT_THIS.test(low) && (w.rep || DOSE_RE.test(text) || /\btake\b/.test(low) || suppWhen(low) !== "any") && !w.time && !/\b(?:buy|get|order|pick up|research|read)\b/.test(low)) return { k: "supp", title: supp, dose: [(text.match(DOSE_RE) || [""])[0], w.rep?.f === "week" ? "once a week" : ""].filter(Boolean).join(", "), when: suppWhen(low), area: "body" };

    // Rules of thumb belong on the sleep and food cards
    if (/^(?:no|avoid|less|stop|limit|cut|never|don'?t)\b.*\b(caffeine|coffee|tea|screens?|phone|alcohol|naps?)\b/i.test(text) && !w.rep) return { k: "sleepNote", title: tidyRule(text), area: "body" };
    if (/\b(veg|veggies|vegetables|protein|fruits?|salad|sugar|fib(?:re|er)|greens|junk)\b/i.test(text) && /\b(with|at|for|no|less|more|eat|add|avoid|every)\b/i.test(text) && !/\b(buy|get|order|pick)\b/i.test(text) && !w.time) return { k: "food", title: tidyRule(text.replace(/\bevery ?day\b|\bdaily\b/i, "")), area: "body" };

    // Money you've already spent or received becomes a normal money entry
    if (!w.rep && !o.brief && (m = low.match(/\b(spent|paid|bought|earned|received|got paid|lent|borrowed)\b/))) { const raw = moneyText(text, w.rest, m[1]), q = raw && parseQuick(raw); if (q?.amount > 0) return { k: "money", raw, said: text, title: quickSummary(q), area: "money", date: q.date }; }
    // Anything else that's already done, like "bought 2 books" or "had a glass of wine", is a note
    if (!w.rep && !(w.date > t) && (/^(?:(?:i|we)(?:'ve| have)? )?(?:just |already )?(?:had|drank|ate|bought|received|borrowed|lent|spent|earned)\b(?! to\b)/.test(low) || (supp && !w.date && NOT_THIS.test(low)))) return { k: "note", title: text[0].toUpperCase() + text.slice(1), area: guessArea(text) };

    let title = tidyTitle(w.rest) || tidyTitle(text);
    if (!title) return null;
    const area = guessArea(text);
    if (/\b(birthday|anniversary)\b/i.test(low) && w.date && !w.time && !w.rep && !/\b(party|gift|present|card|cake|dinner|lunch|buy|plan|order|call)\b/i.test(low)) w.rep = { f: "year", n: 1 };

    // Goals: things wanted, not things due
    const wants = /\b(goal|i want|i'd like|we want|wish|dream|aim|someday|one day|resolution)\b/i.test(text) || (w.loose && !w.time);
    const big = /^(?:learn|lose \d|gain \d|save [^a-z]*\d|save (?:up|for|an?)\b|become|master|launch|run (?:a|an|my) |read \d+ books|travel to|move to|quit|get fit|get a (?:promotion|job|degree)|pay off|grow|build)\b/i.test(title);
    if (!w.time && !w.rep && (wants || (big && (!w.date || w.loose || daysBetween(t, w.date) > 21)) || (o.brief && !(w.date && !w.loose && daysBetween(t, w.date) <= 21)))) return { k: "goal", ...goalParts(title), area: area || "growth", due: w.loose || w.date ? w.date : "", year: w.date ? Number(w.date.slice(0, 4)) : lifeOf().set.year || lifeYear() };
    if (/^(?:note|idea|thought)\b\s*[:\-]/i.test(text) || /^(?:i feel|i'm feeling|feeling|i think|i noticed|i realised|i realized|today was|grateful|thankful)\b/i.test(text) || (!w.date && !w.time && !w.rep && text.split(" ").length > 16) || ((!w.date || w.date === t) && !w.time && !w.rep && /^(?!(?:call|buy|check|see|find|make|read|write)\b).{2,}\b(?:is|was|were|are|felt|went)\b/i.test(text))) { const said = text.replace(/^(?:note|idea|thought)\b\s*[:\-]\s*/i, ""); return { k: "note", title: said[0].toUpperCase() + said.slice(1), area }; }
    const base = { title, date: w.date, time: w.time, part: w.part, mins: w.mins, rep: w.rep, area, note: w.often ? w.often[0].toUpperCase() + w.often.slice(1) : "" };
    if (w.rep) return { k: APPOINT.test(text) || area === "money" || w.rep.f === "year" ? "event" : "habit", ...base };
    if (w.time || (w.date && APPOINT.test(text) && !new RegExp(`^(?:${VERBS})\\b`, "i").test(title))) return { k: w.by ? "todo" : "event", ...base };
    return { k: "todo", ...base, noDate: !w.date };
  }
  const tidyRule = (s) => { s = s.replace(/^(?:i should|i need to|i want to|try to|eat)\s+/i, "").replace(/\s+/g, " ").replace(/[.!,]+$/, "").trim(); return s ? s[0].toUpperCase() + s.slice(1) : ""; };
  const fHours = (h) => { const m = Math.round(h * 60); return `${Math.floor(m / 60)}:${pad(m % 60)} h`; };
  const litres = (ml) => `${(ml / 1000).toLocaleString(LOCALE, { maximumFractionDigits: 2 })} L`;
  /* "Read 24 books" has something to count; "learn to swim" is done or not done. */
  function goalParts(title) {
    const m = title.match(/(₹|\$|€|£|rs\.?\s?|inr\s?)?\b(\d[\d,]*(?:\.\d+)?)\s?(k|lakhs?|lacs?)?\b\s*([\p{L}]+)?/iu);
    if (!m || /\b(?:5|10|21|42)\s?k\b/i.test(m[0]) || /^20\d\d$/.test(m[2])) return { title, target: 0, unit: "" };
    const n = parseFloat(m[2].replace(/,/g, "")) * (m[3] ? (/^k/i.test(m[3]) ? 1e3 : 1e5) : 1);
    const cash = !!m[1] || /\b(save|savings|invest|earn|pay off|debt|fund)\b/i.test(title);
    return n > 1 ? { title, target: round2(n), unit: cash ? "money" : (m[4] || "").toLowerCase().slice(0, 16) } : { title, target: 0, unit: "" };
  }

  /* A whole dump is cut into clauses: at line ends, full stops and commas, and before "and call…" but not "milk and eggs". */
  function splitDump(text) {
    const out = [], verb = new RegExp(`\\s+(?:and then|then|after that|and after that)\\s+|\\s+(?:and|also|plus|and also)\\s+(?:to\\s+)?(?=(?:(?:i|we) (?:need|have|want|should|must)|${VERBS})\\b)|\\s+(?=(?:i|we) (?:also )?(?:need|want|should|must|have) to\\b)`, "i");
    const empty = (p) => !tidyTitle(readWhen(p).rest.replace(/^\s*(?:i|we)\b/i, ""));
    const onlyWhen = (p) => { const w = readWhen(p); return (w.date || w.time || w.rep || w.mins || w.part) && !tidyTitle(w.rest.replace(new RegExp(`\\b(?:and|or|${DAY_RE})\\b`, "gi"), " ")); };
    const has = (p) => new RegExp(`\\b(?:${VERBS})\\b`, "i").test(p);
    const lines = String(text || "").slice(0, 6000).replace(/\b([ap])\.\s?m\.?(?=\W|$)/gi, "$1m").replace(/\b(dr|mr|mrs|ms|st)\.\s/gi, "$1 ").split("\n");
    let head = "", under = 0; // a day on a line of its own, like "Tuesday:", covers the lines below it
    for (const raw of lines) {
      let line = raw.replace(/^\s*(?:[-*•·]|\d{1,2}[.)])\s+/, "").trim();
      if (!line) { if (under) head = ""; continue; }
      const day = line.match(/^([^:]{3,40}):?$/) || line.match(/^([^:]{3,40}):\s+(?=\S)/) || line.match(new RegExp(`^(\\S+)\\s+[-–—]\\s+(?!${DAY_RE}\\b)(?=\\S)`, "i")), alone = day && day[0] === line;
      const says = day && findDate(` ${day[1]} `) && onlyWhen(day[1]) && !readWhen(day[1]).time ? day[1] : "";
      if (says && alone) { head = says; under = 0; continue; }
      if (says) line = line.slice(day[0].length);
      under++;
      const clean = line.replace(/([.!?])\s+/g, "$1\u0001").split("\u0001");
      for (const sentence of clean) {
        const parts = [];
        for (const p of sentence.replace(/[.;]+$/, "").split(/,(?!\d{3}\b)\s*|;\s*/)) {
          if (!p.trim()) continue;
          const prev = parts[parts.length - 1];
          if (prev && onlyWhen(p)) parts[parts.length - 1] = `${prev} ${p}`;
          else if (prev && onlyWhen(prev)) parts[parts.length - 1] = `${prev} ${p}`;
          else if (prev && /\b(buy|get|order|groceries|shopping|pack|pick up)\b/i.test(prev) && !has(p) && p.trim().split(/\s+/).length <= 4 && !readWhen(p).date && !readWhen(p).time) parts[parts.length - 1] = `${prev}, ${p.trim()}`;
          else parts.push(p.trim());
        }
        let lead = says || head, paid = false;
        for (const p of parts) {
          const pieces = [];
          for (const q of p.split(verb)) { const last = pieces.length - 1; if (last >= 0 && empty(pieces[last])) pieces[last] += ` ${q}`; else pieces.push(q); }
          for (const q of pieces) for (const c of splitSpeech(q)) {
            // "Tomorrow gym 7am, dentist 4pm": a day said first covers what follows it. "Spent 1200 on shoes, 300 on lunch" is two amounts
            const d = findDate(` ${c} `), w = readWhen(c);
            if (d && !w.rep && !tidyTitle(c.slice(0, Math.max(0, d.at - 1)).replace(/\b(?:i|we)\b\s*$/i, ""))) lead = c.slice(Math.max(0, d.at - 1), Math.max(0, d.at - 1 + d.len)).trim();
            const spent = paid && /^\D{0,3}\d[\d,.]*\s*(?:on|for)\b/i.test(c);
            paid = spent || /\b(?:spent|paid)\b/i.test(c);
            out.push(spent ? `spent ${c}` : !d && !w.rep && lead && !/\b(?:slept|woke|drank|spent|paid|energy|focus)\b/i.test(c) ? `${lead} ${c}` : c);
          }
        }
      }
    }
    return out.map((x) => x.trim()).filter((x) => x.length > 1).slice(0, 500);
  }
  /* Speech has no commas, so a long run of words is also cut after a time or date when a new thing clearly starts. */
  function splitSpeech(s) {
    const words = s.split(" ");
    if (words.length < 4) return [s];
    const out = []; let cur = [];
    const isVerb = (w) => new RegExp(`^(?:${VERBS})$`, "i").test(w), link = /^(?:with|at|for|to|in|on|about|and|from|until|till|by|the|a|an|my|of|or|every|each|this|that|next|after|before|mr|mrs|dr)$/i;
    const when = new RegExp(`^(?:${DAY_RE}|${MON_RE}|\\d.*|am|pm|today|tonight|tomorrow|noon|midnight|morning|afternoon|evening|night|minutes?|mins?|hours?|weekend|week|month|year|daily|weekly|monthly|o'?clock)$`, "i");
    for (const [i, w] of words.entries()) {
      const prev = cur[cur.length - 1] || "", said = cur.slice(-14).join(" "); // a few words at a time, so a long ramble stays quick
      // "pilates … 8am dentist Tuesday 4pm": the first thing has its time and the rest has its own
      if (cur.length >= 2 && !when.test(w) && !link.test(w) && !link.test(prev)) {
        const r = readWhen(said), rest = (r.time || (r.date && /\d/.test(said))) && tidyTitle(r.rest) && readWhen(words.slice(i, i + 14).join(" "));
        if (rest && (rest.date || rest.time || rest.rep) && tidyTitle(rest.rest)) { out.push(cur.join(" ")); cur = [w]; continue; }
      }
      if (cur.length >= 2 && isVerb(w) && !link.test(prev) && !/^(?:to|and|need|want|have|must|should|will)$/i.test(prev)) {
        const r = readWhen(said);
        if ((r.date || r.time || r.rep) && tidyTitle(r.rest) || cur.some((x, i) => isVerb(x) && i < cur.length - 1)) { out.push(cur.join(" ")); cur = []; }
      }
      cur.push(w);
    }
    out.push(cur.join(" "));
    return out;
  }
  /* To-dos nobody gave a day go to the lightest of the next seven days, so a dump spreads itself over the week. */
  function spreadOut(list) {
    const t = todayISO(), late = new Date().getHours() >= 18, load = new Map();
    for (let i = late ? 1 : 0; i < 7; i++) { const d = addDays(t, i); load.set(d, dayPlan(d).length + list.filter((x) => x.date === d).length); }
    for (const x of list) if (x.noDate) { const d = [...load.entries()].reduce((a, b, i) => (b[1] + i * .75 < a[1] + a[2] * .75 ? [...b, i] : a), [t, Infinity, 0]); x.date = d[0]; load.set(d[0], d[1] + 1); }
    return list;
  }
  const readDump = (text, o = {}) => spreadOut(splitDump(text).map((c) => readClause(c, o)).filter(Boolean));

  /* When something happens, in words. */
  const DAY_SHORT = Array.from({ length: 7 }, (_, i) => df({ weekday: "short" }).format(new Date(2023, 0, 1 + i)));
  function repText(r, date) {
    if (!r) return "";
    const n = r.n || 1, end = r.until ? ` until ${fDate(r.until)}` : "";
    if (r.f === "day") return (n === 1 ? "Every day" : `Every ${n} days`) + end;
    if (r.f === "week") { const d = r.days.join(); return (n > 1 ? `Every ${n} weeks on ` : d === "1,2,3,4,5" ? "" : "Every ") + (d === "1,2,3,4,5" ? (n > 1 ? "weekdays" : "Weekdays") : d === "0,1,2,3,4,5,6" ? "day" : [...r.days].sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7)).map((x) => DAY_SHORT[x]).join(", ")) + end; }
    if (r.f === "month") return (n === 1 ? "Every month" : `Every ${n} months`) + ` on day ${Number(date.slice(8))}${end}`;
    return (n === 1 ? "Every year" : `Every ${n} years`) + ` on ${fDate(date)}${end}`;
  }
  const fTime = (t) => (!t ? "" : lifeOf().set.h12 ? `${Number(t.slice(0, 2)) % 12 || 12}${t.slice(3) === "00" ? "" : ":" + t.slice(3)} ${t < "12:00" ? "am" : "pm"}` : t);
  const PART_WORD = { m: "Morning", a: "Afternoon", e: "Evening" };
  function whenText(x) {
    const at = x.time ? fTime(x.time) : PART_WORD[x.part] || "";
    return [x.rep ? repText(x.rep, x.date) : x.date ? `${relDay(x.date) === fDate(x.date) ? fDay(x.date) : relDay(x.date)}` : "", at, x.mins ? minsText(x.mins) : ""].filter(Boolean).join(" · ");
  }
  const minsText = (m) => (m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ""}`);

  /* ---------- a doctor's note: reads names, amounts and times exactly as written ---------- */
  function readNote(text) {
    const out = [], seen = new Set();
    const lines = String(text || "").slice(0, 20000).replace(/([a-z]{4,}|\d|\))\.\s+(?=[A-Z])/g, "$1\n").split(/\n|;|,\s+(?=[A-Z])|(?:,\s*|\s+)(?:(?:and|but)\s+)?(?=(?:stop|avoid|discontinue|don'?t|do not)\b)/i);
    for (const raw of lines) {
      const line = raw.split(/\b(?:instead of|rather than)\b/i)[0], name = findSupp(line);
      if (!name || seen.has(name) || NOT_THIS.test(line)) continue; // "stop taking iron" isn't something to add
      seen.add(name);
      const dose = (line.match(DOSE_RE) || [""])[0].replace(/\s+/g, " ");
      const often = /\b(twice|bd|b\.d\.|bid|2x|two times)\b/i.test(line) ? "twice a day" : /\b(thrice|tds|tid|three times|3x)\b/i.test(line) ? "three times a day" : /\b(weekly|once a week)\b/i.test(line) ? "once a week" : "";
      out.push({ name, dose: [dose, often].filter(Boolean).join(", "), when: suppWhen(line), line: lifeText(line, 120) });
    }
    return out;
  }

  /* ---------- the example day shown until someone starts their own ---------- */
  function sampleLife(goalIds = [], t = todayISO()) {
    const rng = mulberry32(Number(t.replace(/-/g, ""))), wd = parseISO(t).getDay(), first = addDays(t, -70); let n = 0;
    const id = () => `eg-${++n}`, it = (kind, title, area, time, mins, rep, date = first, note = "") => ({ id: id(), kind, title, area, time, mins, rep, date, note });
    const every = { f: "day", n: 1 }, on = (...days) => ({ f: "week", n: 1, days });
    const items = [
      it("habit", "Breakfast + water", "body", "08:00", 20, every), it("habit", "Vitamins", "body", "08:30", 5, every), it("event", "Deep work", "work", "09:30", 90, on(1, 2, 3, 4, 5, wd)),
      it("habit", "Pilates", "body", "14:00", 50, on(...new Set([wd, (wd + 2) % 7, (wd + 5) % 7]))), it("todo", "Film 1 reel", "work", "16:00", 30, null, t), it("habit", "Phone away, wind down", "mind", "21:30", 30, every),
      it("event", "Dentist", "body", "16:00", 45, null, addDays(t, 1 + ((9 - wd) % 7))), it("event", "Mom's birthday", "mind", "", 0, { f: "year", n: 1 }, addDays(t, 9)), it("todo", "Send the invoice", "money", "", 0, null, addDays(t, 1)),
      it("event", "Team catch-up", "work", "10:00", 30, on(1)), it("todo", "Book flights", "growth", "", 0, null, addDays(t, 3)), it("event", "Dinner with Sam", "mind", "19:30", 120, null, addDays(t, 4)),
    ];
    const supps = [{ id: id(), name: "Vitamin D3", dose: "", when: "morning", time: "08:00" }, { id: id(), name: "Omega-3", dose: "", when: "lunch", time: "13:00" }, { id: id(), name: "Magnesium", dose: "", when: "evening", time: "21:30" }, { id: id(), name: "Zinc", dose: "", when: "evening", time: "20:00" }];
    const ex = (name, sets, reps, kg = 0, unit = "reps") => ({ id: id(), name, sets, reps, kg, unit });
    const plans = [
      { id: id(), name: "Push day", days: on(wd, (wd + 3) % 7).days, ex: [ex("Bench press", 3, 10, 40), ex("Shoulder press", 3, 10, 14), ex("Push-ups", 3, 12), ex("Triceps dips", 3, 10), ex("Plank", 2, 45, 0, "sec")] },
      { id: id(), name: "Legs and core", days: [(wd + 1) % 7, (wd + 5) % 7], ex: [ex("Squats", 4, 8, 50), ex("Romanian deadlift", 3, 10, 40), ex("Lunges", 3, 10, 12), ex("Crunches", 3, 15)] },
      { id: id(), name: "Easy cardio", days: [(wd + 2) % 7], ex: [ex("Brisk walk", 1, 30, 0, "min"), ex("Stretch", 1, 10, 0, "min")] },
    ];
    const people = [{ id: id(), name: "Mom", rel: "Family", every: 3 }, { id: id(), name: "Sam", rel: "Best friend", every: 7 }, { id: id(), name: "Dad", rel: "Family", every: 7 }, { id: id(), name: "Priya", rel: "Work", every: 14 }];
    const books = [{ id: id(), title: "Atomic Habits", author: "James Clear", pages: 320, page: 132, quote: "You do not rise to the level of your goals. You fall to the level of your systems." }, { id: id(), title: "Deep Work", author: "Cal Newport", pages: 304, page: 304, done: addDays(t, -12) }];
    const foods = [{ id: id(), title: "Veggies with lunch" }, { id: id(), title: "Protein at breakfast" }];
    const y = lifeYear(), steps = (...a) => a.map(([title, done]) => ({ id: id(), title, done: !!done })), goal = (area, title, target = 0, now = 0, unit = "", extra = {}) => ({ id: id(), area, title, target, now, unit, year: y, ...extra });
    const goals = [
      goal("body", "Run 300 km", 300, 48, "km", { steps: steps(["Buy proper shoes", 1], ["Run 5k without stopping", 1], ["Enter a 10k race"]) }), goal("body", "Sleep 7 hours most nights"), goal("mind", "Meditate 100 times", 100, 22, "times"), goal("mind", "A phone-free hour every evening", 0, 0, "", { done: true }),
      ...goalIds.map((g) => goal("money", g.name, g.target, 0, "money", { acct: g.id })), goal("work", "Post 100 reels", 100, 31, "reels"), goal("work", "Launch my portfolio", 0, 0, "", { steps: steps(["Pick the best six projects", 1], ["Write the case studies", 1], ["Design the pages"], ["Put it online"]) }), goal("growth", "Read 24 books", 24, 7, "books"), goal("growth", "Learn basic Spanish", 0, 0, "", { steps: steps(["Finish the first course", 1], ["Hold a 10-minute chat"], ["Watch a film without subtitles"]) }),
    ];
    const days = {}, near = (a, b) => a + rng() * (b - a);
    for (let i = 69; i >= 1; i--) {
      const d = addDays(t, -i), good = rng() < .78 || i < 5, dw = parseISO(d).getDay(), ticks = {};
      for (const x of items) if (fallsOn(x, d) && rng() < (good ? .85 : .4)) ticks[x.id] = 1;
      days[d] = { eg: 1, sl: near(good ? 6.6 : 4.8, good ? 8.4 : 6.8), up: dw === 0 || dw === 6 ? "08:15" : "06:45", w: Math.round(near(good ? 4 : 1, 7)), rd: Math.round(near(good ? 12 : 0, 28)), t: ticks, sp: Object.fromEntries(supps.filter(() => rng() < (good ? .92 : .5)).map((s) => [s.id, 1])), fd: Object.fromEntries(foods.filter(() => rng() < (good ? .85 : .4)).map((s) => [s.id, 1])) };
    }
    days[addDays(t, -2)].pc = { [people[1].id]: "t" }; days[addDays(t, -5)].pc = { [people[2].id]: "c" }; days[addDays(t, -9)].pc = { [people[3].id]: "s" };
    const sets = (x, n) => ({ id: x.id, n: x.name, s: Array.from({ length: n }, () => [x.reps, x.kg]) });
    days[t] = { eg: 1, sl: 6.5, up: "07:00", w: 4, rd: 15, pc: { [people[0].id]: "c" }, wo: { p: plans[0].id, n: plans[0].name, ex: [sets(plans[0].ex[0], 3), sets(plans[0].ex[1], 2)] }, t: { [items[0].id]: 1, [items[1].id]: 1 }, sp: { [supps[0].id]: 1, [supps[1].id]: 1 }, fd: { [foods[1].id]: 1 }, en: [2, 3, 4, 4, 3, 0, 0, 0], fo: [1, 3, 5, 4, 2, 0, 0, 0] };
    return cleanLife({
      eg: t, set: { hide: [], wheel: { body: 7, mind: 5, money: 6, work: 8, growth: 4 } }, items, goals, supps, foods, days, books, plans, people,
      sleepNotes: [{ id: id(), title: "No caffeine after 2pm" }, { id: id(), title: "Phone out of the bedroom" }],
      notes: [{ id: id(), text: "Reel idea: a day in my week, filmed in one take", date: addDays(t, -1), area: "work" }, { id: id(), text: "Felt calmer on the days I walked before work", date: addDays(t, -3), area: "mind" }],
      cycle: { starts: [addDays(t, -67), addDays(t, -39), addDays(t, -11)], len: 28, days: 5 },
    });
  }
