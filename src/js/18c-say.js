  /* ================= one sentence about a day, sorted into the widgets ================= */
  /* "Took zinc, read 20 pages, call Mom": what's done is logged or ticked, and what isn't becomes a task for today. The words are only read on
     this device. Everything the brain dump understands still works; these rules come first because they belong to a widget on Today. */
  const SAID = /^(?:(?:and|then|also|plus|so|ok|okay|just|already|finally|today|this morning|this afternoon|this evening|tonight|yesterday|last night)\b[\s,]*)*(?:(?:i|we)\s+(?:(?:have|had|did|just|also|already|finally)\s+)*|(?:i|we)'ve\s+(?:(?:just|also|already|finally)\s+)*)?/i;
  const DID = /^(?:got up|ate|had|cooked|made|baked|cleaned|tidied|washed|vacuumed|swept|walked|ran|jogged|swam|cycled|biked|hiked|stretched|meditated|prayed|journal(?:l)?ed|wrote|studied|practi[sc]ed|worked|finished|completed|did|done|sent|booked|ordered|submitted|posted|published|filmed|edited|uploaded|shipped|launched|fixed|repaired|reached|contacted|started|began|went|attended|joined|visited|cancelled|canceled|renewed|watered|fed|took|read|called|phoned|rang|texted|emailed|messaged|spoke|talked|met|saw|planned|prepared|prepped|applied|signed|delivered|picked|dropped|collected|returned|updated|reviewed|replied|answered|organi[sz]ed|sorted|built|designed|learned|learnt|listened|watched|played|kept|skipped|tried|helped|paid|bought)\b/i;
  const DONE_END = /[\s,:-]+(?:is |was )?(?:done|finished|completed|sorted|✓|✔|✅)\s*[.!]*$/i;
  /* Words with their endings off, so "watered the plants" finds "Water plants". */
  const IRREGULAR = { ate: "eat", eaten: "eat", ran: "run", went: "go", gone: "go", did: "do", done: "do", made: "make", took: "take", wrote: "write", read: "read", met: "meet", saw: "see", woke: "wake", got: "get", had: "have", sent: "send", paid: "pay", bought: "buy", began: "start", swam: "swim", swept: "sweep", fed: "feed", spoke: "speak", rang: "call", phoned: "call", kept: "keep", built: "build", learnt: "learn", tidied: "tidy", tidy: "tidy", veggies: "vegetable", veg: "vegetable", eggs: "egg", clients: "client", gym: "workout", exercise: "workout", exercised: "workout", trained: "workout", training: "workout" };
  const SMALL = new Set("a an the my our his her their some any of to at on in for with and or is was be it this that today yesterday morning afternoon evening night just also already again quick short daily every day days some new fine more home up out".split(" "));
  const stem = (w) => IRREGULAR[w] || (w.length > 4 ? w.replace(/(?:([bdgklmnprt])\1)?(?:ing|ed)$/, "$1").replace(/ies$|ied$/, "y").replace(/(?<=[a-z]{3})e?s$/, (m, i, s) => (/(?:ss|us|is)$/.test(s) ? m : "")).replace(/(?<=[a-z]{3})e$/, "") : w.replace(/(?<=[a-z]{3})s$/, ""));
  const wordsOf = (s) => [...new Set(String(s).toLowerCase().replace(/\bwork(?:ed|ing)?[\s-]?outs?\b/g, "workout").replace(/[^\p{L}\p{N} ]/gu, " ").split(/\s+/).filter((w) => w && !SMALL.has(w)).map(stem))];
  /* The thing on the plan (or a step of a goal) that someone says they did. It has to share its main words, not just one of many. */
  function findDone(said, day) {
    const a = wordsOf(said); if (!a.length) return null;
    const plan = dayPlan(day), seen = new Set(plan.map((x) => x.id)), t = todayISO();
    const list = [...plan.map((x) => ({ k: "tick", id: x.id, title: x.it.title, done: x.done })), ...lifeOf().items.filter((x) => !seen.has(x.id) && !x.rep && x.kind === "todo" && x.date > day && !dayLog(x.date).t?.[x.id]).map((x) => ({ k: "tick", id: x.id, title: x.title })), ...lifeOf().goals.filter((g) => g.year >= Number(t.slice(0, 4))).flatMap((g) => (g.steps || []).filter((s) => !s.done).map((s) => ({ k: "step", id: g.id, step: s.id, title: s.title })))];
    let best = null;
    for (const x of list) {
      const b = wordsOf(x.title), hit = a.filter((w) => b.includes(w)).length, much = hit / Math.max(1, Math.min(a.length, b.length));
      const ok = hit >= 2 ? much >= .6 : hit === 1 && (a.length === 1 || b.length === 1) && !/^(?:do|go|get|make|take|finish|start|work|have)$/.test(a.find((w) => b.includes(w)));
      const score = hit + much - b.length / 50 - (x.done ? .5 : 0);
      if (ok && (!best || score > best.score)) best = { ...x, score };
    }
    return best && { k: best.k, id: best.id, ...(best.step ? { step: best.step } : {}), title: best.title, date: day, area: "" };
  }
  /* Every supplement named: from someone's own list first, then the common ones. */
  function findSupps(s) {
    const out = [], own = lifeOf().supps, esc1 = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    let rest = s.replace(/\bvit\b\.?\s*(?=[a-ek]\b|[a-ek]-?\d)/gi, "vitamin ").replace(/\b(d3|b12|b6|k2)\b/gi, (m, x, i, all) => (/vitamin[\s-]*$/i.test(all.slice(0, i)) ? m : `vitamin ${m}`));
    for (const x of [...own].sort((a, b) => b.name.length - a.name.length)) { const re = new RegExp(`(?<![\\p{L}\\d])${x.name.split(/[\s-]+/).map(esc1).join("[\\s-]*")}(?![\\p{L}\\d])`, "iu"), m = rest.match(re); if (m) { out.push({ at: m.index, id: x.id, name: x.name }); rest = rest.replace(re, (y) => " ".repeat(y.length)); } }
    SUPP_RE.forEach((re, i) => {
      const m = rest.match(re); if (!m) return;
      const k = suppKey(SUPPS[i]), have = own.find((x) => { const y = suppKey(x.name); return y.includes(k) || k.includes(y); });
      rest = rest.replace(re, (y) => " ".repeat(y.length));
      if (!have || !out.some((x) => x.id === have.id)) out.push({ at: m.index, id: have?.id || "", name: have?.name || SUPPS[i] });
    });
    return { list: out.sort((a, b) => a.at - b.at), rest: rest.replace(/\s+/g, " ").trim() };
  }
  const suppSaid = (x, date) => ({ k: "log", what: "supp", log: { sp: x.id }, name: x.name, date, title: `Took ${x.name}`, area: "body" });
  const EXERCISE = /\b(?:squats?|push[\s-]?ups?|press[\s-]?ups?|pull[\s-]?ups?|chin[\s-]?ups?|sit[\s-]?ups?|crunches|burpees|lunges?|planks?|dips|deadlifts?|bench(?:\s+press)?|(?:shoulder|leg|chest|overhead)\s+press|rows?|curls?|jumping jacks|mountain climbers|bridges?|calf raises|leg raises)\b/i;
  /* "squats 3x12 40kg", "bench press 3 sets of 8 at 60 kg", "did 20 push-ups" */
  function readSets(s) {
    const kg = Number(s.match(/(\d{1,3}(?:\.\d+)?)\s*(?:kg|kgs|kilos?)\b/i)?.[1] || 0), plain = s.replace(/(?:\b(?:at|with)\s+|@\s*|[x×]\s*)?\d{1,3}(?:\.\d+)?\s*(?:kg|kgs|kilos?)\b/i, " ").replace(/^did\s+/i, "").replace(/\s+/g, " ").trim();
    let m = plain.match(/\b(\d{1,2})\s*(?:x|×|\*|sets?\s+of|sets?\s*[x×]?)\s*(\d{1,3})(?:\s*(?:reps?|times))?(\s*(?:s|sec(?:ond)?s?|min(?:ute)?s?)\b)?/i), sets = 1, reps = 0, unit = "reps";
    if (m) { sets = Number(m[1]); reps = Number(m[2]); if (m[3]) unit = /^\s*m/i.test(m[3]) ? "min" : "sec"; }
    else if ((m = plain.match(/^(\d{1,3})\s+(?=\S)/)) && EXERCISE.test(plain) && /^did\b/i.test(s)) reps = Number(m[1]);
    else return null;
    const name = tidyTitle(plain.replace(m[0], " ").replace(/\b(?:of|for|reps?|sets?)\b/gi, " "));
    if (!name || !reps || sets > 30 || !/\p{L}{3}/u.test(name) || (!EXERCISE.test(name) && !lifeOf().plans.some((p) => p.ex.some((x) => byName(x.name, name))) && !kg)) return null;
    return { name: name.slice(0, 50), sets, reps, kg, unit };
  }
  /* The names after "called" or "met": people on the list, family words, or names with a capital. Anything else, like "the bank", isn't a person. */
  function readPeople(s) {
    const out = [];
    for (const raw of s.replace(/\s+(?:about|for|to|at|on|in|from|regarding|again|today|yesterday|after|before|over)\b.*$/i, "").replace(/[.!]+$/, "").split(/\s*(?:,|&|\+|\band\b)\s*/i)) {
      const n = raw.replace(/^(?:my|our)\s+/i, "").trim(); if (!n) continue;
      const p = findPerson(n), kin = kinName(n);
      if (p) out.push({ id: p.id, name: p.name }); else if (kin) out.push({ id: "", name: kin, rel: kin === "Best friend" ? "Friend" : "Family" });
      else if (/^\p{Lu}[\p{L}'’.-]*(?:\s+\p{Lu}[\p{L}'’.-]*){0,2}$/u.test(n) && !/^(?:The|A|An|It|He|She|They)\b/.test(n)) out.push({ id: "", name: n, rel: "" });
      else return [];
    }
    return out;
  }
  const TOUCHED = [["c", /^(?:(?:video[\s-]?|face\s?time\s?|phone\s)?called|rang|phoned|face\s?timed|spoke\s+(?:to|with)|talked\s+(?:to|with)|had\s+a\s+call\s+with)\s+/i], ["t", /^(?:texted|messaged|whatsapp(?:e|')?d|dm'?e?d|pinged|wrote\s+to|emailed)\s+/i], ["s", /^(?:saw|met(?:\s+up)?(?:\s+with)?|visited|hung\s+out\s+with|caught\s+up\s+with|spent\s+time\s+with|had\s+(?:lunch|dinner|breakfast|brunch|coffee|tea|drinks)\s+with|went\s+out\s+with)\s+/i]];
  const bookBits = (s) => { const m = s.replace(/[.!]+$/, "").replace(/^["“'‘]|["”'’]$/g, "").match(/^(.+?)(?:["”'’]?\s+by\s+(.+))?$/i); const cap = (x) => (x && x === x.toLowerCase() ? x.replace(/(^|\s)(\p{L})/gu, (y) => y.toUpperCase()) : x || ""); return { title: cap(m[1].replace(/^(?:the book|a book called)\s+/i, "").trim()), author: cap((m[2] || "").trim()) }; };
  const bookSaid = (s) => { if (/^(?:my|the|this|that)\s+book$/i.test(s) || !s) return {}; const b = bookBits(s), have = findBook(b.title); return have ? { book: have.id, name: have.title } : { book: "", name: b.title, author: b.author }; };

  /* One clause becomes a list: usually one thing, sometimes a few ("took zinc and magnesium"). */
  function sayClause(raw, before) {
    const text = String(raw).replace(/\s+/g, " ").trim(), w = readWhen(text), t = todayISO(), date = w.past && w.date ? w.date : t, s = text.replace(SAID, "").replace(DONE_END, "").replace(/\s*\b(?:today|yesterday|last night|this (?:morning|afternoon|evening)|tonight|just now)\b[.!]*$/i, "").trim();
    const past = !w.rep && !(w.date > t), low = s.toLowerCase(), done = DID.test(s) || DONE_END.test(text);
    let m;
    if (past && s) {
      // Supplements
      if (/^(?:took|taken|had|popped)\b/.test(low) || DONE_END.test(text) || before === "supp") {
        const said = s.replace(/^(?:took|taken|had|popped)\s+/i, "");
        if (/^(?:all\s+)?(?:(?:of\s+)?my\s+|the\s+)?(?:daily\s+|morning\s+|evening\s+)?(?:vitamins|supplements|supps|pills|meds|tablets|medicine|medication)$/i.test(said) && lifeOf().supps.length) { const own = ownOf(lifeOf().supps), list = own.length ? own : lifeOf().supps; return [{ k: "log", what: "supps", ids: list.map((x) => x.id), date, title: `${plural(list.length, "supplement")} taken`, area: "body" }]; }
        const f = findSupps(said), left = f.rest.replace(DOSE_RE, " ").replace(/\b(?:and|my|the|some|a|an|with|food|water|lunch|dinner|breakfast|tablets?|capsules?|pills?|drops?|scoops?|of|\d+)\b|[,&+]/gi, " ").trim();
        if (f.list.length && (!left || /^(?:took|taken|popped)\b/.test(low))) return f.list.map((x) => suppSaid(x, date));
      }
      // Reading and books
      if ((m = s.match(/^(?:read|finished|did)\s+(\d{1,4})\s*(?:more\s+)?(?:pages?|pgs?|pp?)\b(?:\s+(?:of|in|from)\s+(.+))?$/i)) && !w.time) return [{ k: "log", what: "read", log: { rd: Number(m[1]) }, ...(m[2] ? bookSaid(m[2]) : {}), date, title: `Read ${plural(Number(m[1]), "page")}`, area: "growth" }];
      if ((m = s.match(/^(?:read|reading|i'?m|am|now|got|up)?\s*(?:up\s+)?(?:to|till|until|on|at)?\s*page\s+(\d{1,5})(?:\s+(?:of|in)\s+(.+))?$/i))) return [{ k: "log", what: "page", page: Number(m[1]), ...(m[2] ? bookSaid(m[2]) : {}), date, title: `On page ${m[1]}`, area: "growth" }];
      if ((m = s.match(/^(?:finished|completed)\s+(?:reading\s+)?(.+)$/i)) && (/^(?:my|the|this|that)\s+book$/i.test(m[1]) ? bookNow() : findBook(bookBits(m[1]).title))) { const b = /^(?:my|the|this|that)\s+book$/i.test(m[1]) ? bookNow() : findBook(bookBits(m[1]).title); return [{ k: "book", what: "done", book: b.id, date, title: `Finished ${b.title}`, area: "growth" }]; }
      if ((m = s.match(/^(?:(?:started|began|start)\s+reading|new book:?|now reading:?|currently reading:?|reading)\s+(?!\d)(.+)$/i) || s.match(/^(?:started|began)\s+(.+\s+by\s+\p{Lu}.+)$/u)) && !/^(?:every|more|for|list|time)\b/i.test(m[1])) { const b = bookSaid(m[1]); if (b.name) return [{ k: "book", what: "new", ...b, date, title: `Reading ${b.name}`, area: "growth" }]; }
      // People
      for (const [how, re] of TOUCHED) if (re.test(s)) { const list = readPeople(s.replace(re, "")); if (list.length) return list.map((p) => ({ k: "log", what: "person", who: p, how, date, title: `${TOUCH[how]} ${p.name}`, area: "mind" })); }
      // Workouts
      const set = readSets(s); if (set) return [{ k: "log", what: "set", set, date, title: `${set.name} ${set.sets > 1 ? `${set.sets} × ` : ""}${set.reps}${set.unit === "reps" ? "" : ` ${set.unit}`}${set.kg ? `, ${kgText(set.kg)}` : ""}`, area: "body" }];
      if (!w.time && (/^(?:worked\s+out|exercised|trained|hit the gym|went to (?:the )?gym|did (?:my |a |the |some )?(?:daily )?(?:quick )?(?:work\s?out|exercise|training)|(?:finished|completed) (?:my |the |a )?(?:work\s?out|training))\b/i.test(s) || (DONE_END.test(text) && /^(?:my |the )?(?:daily )?(?:work\s?out|gym|training|exercise)$/i.test(s)))) return [{ k: "log", what: "gym", date, title: "Workout done", area: "body" }];
    }
    const one = readClause(text);
    if (!one) return [];
    // Up in time also ticks the habit of getting up (not in Kaizen, where a habit is only ever ticked by hand)
    if (!isKaizen() && one.k === "log" && one.what === "sleep" && one.log.up) { const h = dayPlan(one.date).find((x) => /^(?:wake|get) up\b/i.test(x.it.title) && !x.done && (!x.time || minsOf(one.log.up) <= minsOf(x.time) + 20)); return h ? [one, { k: "tick", id: h.id, title: h.it.title, date: one.date, area: "" }] : [one]; }
    if (past && done && ["todo", "event", "note", "food", "habit"].includes(one.k) && !/^(?:note|idea|thought)\b\s*[:-]/i.test(text)) {
      const hit = findDone(s, date); if (hit) return [hit];
      if (one.k === "todo" || (one.k === "event" && !w.time)) return [{ ...one, k: "todo", title: tidyTitle(s) || one.title, date, noDate: false, did: true }];
    }
    return [one];
  }
  function readSay(text) {
    const out = []; let before = "";
    for (const c of splitSay(text)) { const list = sayClause(c, before); before = list[0]?.what === "supp" ? "supp" : ""; out.push(...list); }
    // A to-do without a day is for today. In Kaizen it goes to the lightest day of the week, as it always has
    if (isKaizen()) return spreadOut(out);
    const t = todayISO();
    for (const x of out) if (x.noDate) { x.date = t; delete x.noDate; }
    return out;
  }
  /* The clauses, also cut before "and called…" or "and took…", which only a sentence about a day has. */
  const AND_DID = /\s+(?:and then|and also|and|then|also)\s+(?:i\s+)?(?=(?:took|called|rang|phoned|texted|messaged|emailed|saw|met|visited|spoke|talked|finished|completed|started|walked|ran|jogged|cycled|swam|ate|cooked|cleaned|tidied|washed|meditated|prayed|worked|did|went|sent|studied|practi[sc]ed|wrote|made|watered|posted|filmed|edited|stretched)\b)/i;
  const splitSay = (text) => splitDump(text).flatMap((c) => c.split(AND_DID)).map((x) => x.trim()).filter(Boolean);
