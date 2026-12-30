  /* ================= what the widgets on Today count: the day, streaks, workouts, books, people and steps ================= */
  /* A habit on the plan that is the same thing as a widget: "Read 10 pages" is reading, "Daily workout" is the workout. */
  const READ_HABIT = /^(?:daily\s+)?reading\b|\bread(?:ing)?\b.*\b(?:pages?|book|minutes?|min)\b|^read(?:ing)?$/i, GYM_HABIT = /\b(?:work\s?outs?|work out|exercise|gym|training|strength)\b/i;
  const habitLike = (re, plan) => plan.find((x) => x.it.kind === "habit" && re.test(x.it.title));
  const ownOf = (a) => a.filter((x) => !x.demo);

  /* Everything that counts towards a day, each from 0 to 1: what's planned, each supplement and food note, and how far water, reading and the
     workout got. A widget whose habit is already on the plan isn't counted twice, and an example counts for nothing until it's used. */
  function dayUnits(d, plan, log) {
    const l = lifeOf(), out = plan.map((x) => (x.done ? 1 : 0));
    if (cardOn("supps")) for (const s of ownOf(l.supps)) out.push(log.sp?.[s.id] ? 1 : 0);
    if (cardOn("food")) for (const s of l.foods) out.push(log.fd?.[s.id] ? 1 : 0);
    if (cardOn("water")) out.push(Math.min(1, (log.w || 0) / cupsGoal()));
    if (cardOn("read") && !habitLike(READ_HABIT, plan)) out.push(Math.min(1, (log.rd || 0) / l.set.read));
    if (cardOn("gym") && !habitLike(GYM_HABIT, plan)) { const g = gymOn(d, log); if (log.wo || (g.plan && !g.plan.demo)) out.push(g.done ? 1 : g.pct / 100); }
    return out;
  }
  /* Days in a row up to today. Days it wasn't due are passed over, and today still has time. */
  function dayRun(due, ok) {
    const t = todayISO(); let n = 0;
    for (let i = 0; i < 500; i++) { const d = addDays(t, -i), x = due(d); if (x === null) break; if (!x) continue; if (ok(d)) n++; else if (i) break; }
    return n;
  }
  const habitRun = (it) => dayRun((d) => (d < (it.rep?.from || it.date) ? null : fallsOn(it, d) && !dayLog(d).x?.[it.id]), (d) => !!dayLog(d).t?.[it.id]);
  const suppRun = (s) => dayRun(() => true, (d) => !!dayLog(d).sp?.[s.id]);
  const runText = (n) => (n > 1 ? `${n} days in a row` : "");

  /* ---------- workouts ---------- */
  const byName = (a, b) => suppKey(a).replace(/e?s$/, "") === suppKey(b).replace(/e?s$/, "");
  function gymOn(d, log = dayLog(d), chosen = null) {
    const l = lifeOf(), wo = log.wo, wd = parseISO(d).getDay(), plan = (wo ? l.plans.find((p) => p.id === wo.p) : chosen || l.plans.find((p) => !p.demo && p.days.includes(wd)) || l.plans.find((p) => p.days.includes(wd))) || null;
    const did = new Map((wo?.ex || []).map((x) => [x.id, x])), rows = (plan?.ex || []).map((x) => ({ ...x, did: did.get(x.id)?.s || [] }));
    for (const x of wo?.ex || []) if (!rows.some((y) => y.id === x.id)) { const last = x.s[x.s.length - 1]; rows.push({ id: x.id, name: x.n, unit: x.u || "reps", sets: x.s.length, reps: last[0], kg: last[1], did: x.s, extra: true }); }
    const total = sum(rows.map((x) => x.sets)), n = sum(rows.map((x) => Math.min(x.sets, x.did.length))), done = !!wo?.done;
    return { plan, wo, rows, total, n, done, name: wo?.n || plan?.name || "", pct: done ? 100 : Math.min(99, pctOf(n, total)), full: rows.filter((x) => x.did.length >= x.sets).length };
  }
  function nextGym(d) { for (let i = 1; i <= 7; i++) { const x = addDays(d, i), wd = parseISO(x).getDay(), p = lifeOf().plans.find((y) => y.days.includes(wd)); if (p) return { d: x, p }; } return null; }
  /* The last time an exercise was done before a day, to have something to beat. */
  function lastSets(x, d) {
    const days = lifeOf().days; let at = "", s = null;
    for (const k in days) if (k < d && k > at) { const y = days[k].wo?.ex.find((z) => z.id === x.id || byName(z.n, x.name)); if (y) { at = k; s = y.s; } }
    return s ? { d: at, s } : null;
  }
  const kgText = (kg) => (kg ? `${kg.toLocaleString(LOCALE)} kg` : "");
  const repsText = (x) => `${x.sets} × ${x.reps}${x.unit === "reps" ? "" : ` ${x.unit}`}`;
  const setsText = (s, unit = "reps") => { const kg = [...new Set(s.map((v) => v[1]))]; return `${s.map((v) => v[0] + (kg.length > 1 && v[1] ? ` × ${kgText(v[1])}` : "")).join(", ")}${unit === "reps" ? "" : ` ${unit}`}${kg.length === 1 && kg[0] ? ` at ${kgText(kg[0])}` : ""}`; };

  /* ---------- books ---------- */
  const bookNow = () => { const open = lifeOf().books.filter((x) => !x.done); return open.find((x) => !x.demo) || open[0] || null; };
  const bookPct = (b) => (b.done ? 100 : pctOf(b.page, b.pages));
  const loose = (s) => suppKey(String(s).replace(/^(?:the|a|an)\s+/i, ""));
  const findBook = (title) => { const k = loose(title); return k.length > 2 ? lifeOf().books.find((b) => { const x = loose(b.title); return x === k || (k.length > 3 && x.includes(k)) || (x.length > 3 && k.includes(x)); }) : undefined; };

  /* ---------- people ---------- */
  const KIN = [["Mom", /^(?:mom|mum|mother|mommy|mummy|ma)$/i], ["Dad", /^(?:dad|father|daddy|papa)$/i], ["Brother", /^(?:brother|bro)$/i], ["Sister", /^(?:sister|sis)$/i], ["Wife", /^wife$/i], ["Husband", /^husband$/i], ["Partner", /^(?:partner|girlfriend|boyfriend|fianc[ée]e?)$/i], ["Grandma", /^(?:grandma|grandmother|granny|nana|nani|dadi)$/i], ["Grandpa", /^(?:grandpa|grandfather|granddad|nanu|dada)$/i], ["Aunt", /^(?:aunt|auntie|aunty)$/i], ["Uncle", /^uncle$/i], ["Cousin", /^cousin$/i], ["Son", /^son$/i], ["Daughter", /^daughter$/i], ["Parents", /^(?:parents|mom and dad|mum and dad)$/i], ["Best friend", /^(?:best friend|bestie)$/i]];
  const kinName = (s) => KIN.find(([, re]) => re.test(s))?.[0] || "";
  /* Someone on the list, by full name, first name or family word ("mum" is Mom). */
  function findPerson(s) {
    const k = s.trim().toLowerCase(), kin = kinName(k), all = lifeOf().people;
    return all.find((p) => p.name.toLowerCase() === k) || (kin && all.find((p) => kinName(p.name) === kin)) || all.find((p) => p.name.toLowerCase().split(" ")[0] === k) || null;
  }
  /* The last day each person was called, seen or texted. */
  function touches() {
    const out = new Map(), t = todayISO();
    for (const [d, v] of Object.entries(lifeOf().days)) if (v.pc && d <= t) for (const [id, how] of Object.entries(v.pc)) if (!out.has(id) || out.get(id).d < d) out.set(id, { d, how });
    return out;
  }
  function personNow(p, map = touches()) {
    const t = todayISO(), h = map.get(p.id), mine = !!h && h.d >= (p.last || ""), d = mine ? h.d : p.last, ago = d ? Math.max(0, daysBetween(d, t)) : -1;
    const did = mine ? [...h.how].map((k) => TOUCH[k]).join(", ").replace(/, (\w)/g, (m, c) => `, ${c.toLowerCase()}`) : "In touch";
    return { d, ago, today: ago === 0, due: !p.demo && p.every > 0 && (ago < 0 || ago >= p.every), text: ago < 0 ? "No contact logged yet" : `${did} ${ago === 0 ? "today" : ago === 1 ? "yesterday" : ago < 14 ? `${ago} days ago` : `on ${fDate(d)}`}` };
  }

  /* ---------- goals: steps, and habits that count towards a number ---------- */
  /* A goal's steps: its own, and to-dos on the plan that belong to it. */
  const goalSteps = (g) => [...lifeOf().items.filter((x) => x.goal === g.id && !x.rep && x.kind === "todo").sort((a, b) => a.date.localeCompare(b.date)).map((x) => ({ id: x.id, title: x.title, date: x.date, item: true, done: !!dayLog(x.date).t?.[x.id] })), ...(g.steps || [])];
  const goalHabits = (g) => lifeOf().items.filter((x) => x.goal === g.id && x.rep && !(x.rep.until && x.rep.until < todayISO()));
  /* How often the things that count towards a goal were ticked in its year. */
  function goalTicks(g) {
    const ids = lifeOf().items.filter((x) => x.goal === g.id && x.cnt).map((x) => x.id); let n = 0;
    if (ids.length) for (const [d, v] of Object.entries(lifeOf().days)) if (v.t && Number(d.slice(0, 4)) === g.year) for (const id of ids) if (v.t[id]) n++;
    return n;
  }
