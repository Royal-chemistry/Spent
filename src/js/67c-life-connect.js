  /* ================= life planner: voice, reminders, calendars and Apple Health ================= */

  /* ---------- voice ---------- */
  /* On claude.ai the page uses Claude's dictation. On Kaizen's own site it's the browser's speech recognition. */
  const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
  let dictation = null, hearing = null, sortAfter = false;
  const inClaude = !!(window.claude && typeof window.claude.use === "function");
  if (inClaude) window.claude.use("dictation").then((d) => {
    if (!d) return;
    dictation = d;
    d.onPartial(({ text }) => heard(text)); d.onFinal(({ text }) => { heard(text); lf.base = lf.draft; });
    d.onState(({ state: s, reason }) => { if (s === "idle") { if (lf.voice !== "idle") talkDone(reason === "error" ? "Voice stopped. Tap to try again." : ""); } else setVoice(s); });
    if (ui.view === "life") render();
  }).catch(() => { /* no dictation in this view */ });
  const canTalk = () => !!dictation || (!!SpeechRec && !inClaude && !inFrame && window.isSecureContext);
  const LISTENING = "Listening. Tap again when you're done.", FIRST_WORDS = "Listening. Your browser turns your voice into text and may use its own online service for that.";
  const joinWords = (a, b) => (a && b ? `${a.replace(/\s+$/, "")} ${b.trim()}` : (a || b).trimStart());
  function heard(text) { setDraft(joinWords(lf.base || "", text)); }
  function setVoice(v) {
    lf.voice = v;
    const box = $(".lf-dump"); if (!box) return;
    box.dataset.voice = v;
    $(".lf-orb", box).setAttribute("aria-label", v === "idle" ? "Talk instead of typing" : "Stop listening");
    $(".lf-send", box).outerHTML = sendBtn();
    if (v !== "idle" && !lf.draft.trim()) $("#life-heard").textContent = dictation ? LISTENING : FIRST_WORDS;
    else if (v === "idle") $("#life-heard").textContent = lf.heard || DUMP_HINT;
  }
  function talkDone(msg) {
    const sort = sortAfter; sortAfter = false; hearing = null;
    setVoice("idle");
    if (msg) toast(msg);
    if (sort && lf.draft.trim()) lifeDump(lf.draft);
  }
  const MIC_WHY = {
    "not-allowed": "The microphone is blocked for Kaizen. Allow it in your browser's site settings, or type instead.", "service-not-allowed": "Voice isn't available in this browser or installed app. Type instead, or open Kaizen in Safari or Chrome.",
    "audio-capture": "No microphone was found.", network: "Voice needs the internet in this browser. Type instead for now.", "language-not-supported": "This browser can't listen in your language yet.",
  };
  /* Tap to start, tap again to stop and sort what was said. */
  function talk() {
    if (lf.voice !== "idle") { stopTalking(true); return; }
    lf.base = lf.draft.trim();
    if (dictation) {
      setVoice("starting");
      dictation.start().catch((e) => talkDone(e?.code === "not_granted" ? "Voice is off for this page. You can still type." : e?.code === "dismissed" ? "" : "Voice couldn't start. You can still type."));
      return;
    }
    // Android repeats words when it listens without a break, so there it listens one phrase at a time and starts again
    const android = /android/i.test(navigator.userAgent), r = new SpeechRec();
    let got = false, why = "";
    hearing = r; r.lang = LOCALE; r.interimResults = true; r.continuous = !android;
    r.onstart = () => setVoice("listening");
    r.onresult = (e) => { got = true; heard([...e.results].map((x) => x[0].transcript.trim()).join(" ")); };
    r.onerror = (e) => { why = e.error; };
    r.onend = () => {
      if (hearing !== r) return;
      lf.base = lf.draft;
      if (android && got && !why && !sortAfter) { got = false; try { r.start(); return; } catch { /* stop here instead */ } }
      talkDone(MIC_WHY[why] || (!got && !lf.draft.trim() && !sortAfter ? "I didn't hear anything. Tap and try again." : ""));
    };
    setVoice("starting");
    try { r.start(); } catch { talkDone("Voice couldn't start. You can still type."); }
  }
  function stopTalking(sort) {
    sortAfter = sort;
    setVoice("finishing");
    if (dictation) dictation.stop().catch(() => {}).then(() => { if (lf.voice !== "idle") talkDone(""); });
    else hearing?.stop();
  }
  window.addEventListener("hashchange", () => { if (lf.voice !== "idle" && !location.hash.startsWith("#life")) stopTalking(false); });

  /* ---------- reminders, and keeping "now and next" right ---------- */
  const reminded = new Set();
  /* What in today's plan should be mentioned now: timed things a little before they start, and all-day ones from 9 in the morning. */
  function remindNow() {
    const l = lifeOf(), n = nowMins();
    if (!l.set.remind) return [];
    return dayPlan(todayISO()).filter((x) => !x.done && !x.late && !(state.sample && x.id.startsWith("eg-"))).flatMap((x) => {
      if (!x.time) return x.it.kind === "event" && n >= 540 ? [{ key: `life:${x.id}`, stamp: todayISO(), title: x.it.title, body: "Today" }] : [];
      const at = minsOf(x.time);
      if (n < at - l.set.lead || n > at + 5) return [];
      return [{ key: `life:${x.id}`, stamp: `${todayISO()} ${x.time}`, title: x.it.title, body: `${at > n ? `Starts ${untilText(at - n)}, at` : "Now,"} ${fTime(x.time)}${x.it.mins ? `, ${minsText(x.it.mins)}` : ""}${x.it.note ? `. ${x.it.note}` : ""}` }];
    });
  }
  async function lifeRemind() {
    const due = remindNow().filter((x) => !reminded.has(x.key + x.stamp));
    if (!due.length) return;
    due.forEach((x) => reminded.add(x.key + x.stamp));
    const sent = await readSent(), fresh = due.filter((x) => sent[x.key] !== x.stamp);
    const notify = canNotify() && Notification.permission === "granted", reg = notify && canWorker() ? await navigator.serviceWorker.getRegistration() : null;
    for (const x of fresh) {
      const o = { body: x.body, tag: x.key, icon: "icons/icon-192.png", badge: "icons/icon-192.png", data: { url: "./#life" } };
      if (!notify) toast(`${x.title}. ${x.body}`, { action: { label: "Open", run: () => { lf.day = todayISO(); location.hash = "life"; } } });
      else try { if (reg) await reg.showNotification(x.title, o); else new Notification(x.title, o); } catch { /* the browser refused this one */ }
      sent[x.key] = x.stamp;
    }
    for (const k of Object.keys(sent)) if (k.startsWith("life:") && sent[k] < todayISO()) delete sent[k];
    await writeSent(sent);
  }
  /* For phones that let an installed app check while it's closed: events in the coming week. */
  function lifeSoon() {
    if (!lifeOf().set.remind || state.sample) return [];
    return Array.from({ length: 7 }, (_, i) => addDays(todayISO(), i)).flatMap((d) => dayPlan(d).filter((x) => x.it.kind === "event" && !x.done).map((x) => ({ key: `life:${x.id}:${d}`, due: d, once: true, title: `${x.it.title}, ${fDay(d)}${x.time ? ` at ${fTime(x.time)}` : ""}`, body: x.it.note || "From your plan in Kaizen.", url: "./#life" })));
  }
  async function lifeRemindOn(on) {
    if (on && canNotify() && Notification.permission === "default") { try { await Notification.requestPermission(); } catch { /* shown on the page instead */ } }
    lifeDo((l) => { l.set.remind = on; });
    toast(!on ? "Plan reminders turned off" : canNotify() && Notification.permission === "granted" ? "Plan reminders are on" : "Plan reminders are on. They'll show on this page.");
    if (on) { lifeRemind(); remindWhenClosed(); }
  }
  let lifeToday = todayISO();
  setInterval(() => {
    const t = todayISO();
    if (t !== lifeToday) { if (lf.day === lifeToday) lf.day = t; lifeToday = t; if (ui.view === "life" && $("#sheet").hidden) render(); }
    lifeRemind();
    const now = ui.view === "life" && $(".lf-now"); if (!now) return;
    const box = document.createElement("template"); box.innerHTML = nowNext(lf.day);
    const next = box.content.firstElementChild; if (!next) return;
    const bar = $("[data-p]", next); if (bar) bar.style.setProperty("--p", bar.dataset.p);
    now.replaceWith(next);
  }, 20000);

  /* ---------- calendar links and files ---------- */
  const icsDay = (d) => d.replace(/-/g, ""), ICS_DAY = ["SU", "MO", "TU", "WE", "TH", "FR", "SA"];
  /* The first time something happens on or after a day. */
  function firstOn(it, from = todayISO()) {
    if (!it.rep) return it.date >= from ? it.date : "";
    let d = it.date > from ? it.date : from;
    for (let i = 0; i < 1500; i++, d = addDays(d, 1)) { if (it.rep.until && d > it.rep.until) return ""; if (fallsOn(it, d)) return d; }
    return "";
  }
  function icsRule(it) {
    const r = it.rep, dom = Number(it.date.slice(8));
    return `RRULE:FREQ=${{ day: "DAILY", week: "WEEKLY", month: "MONTHLY", year: "YEARLY" }[r.f]}${r.n > 1 ? `;INTERVAL=${r.n}` : ""}${r.until ? `;UNTIL=${icsDay(r.until)}${it.time ? "T235959" : ""}` : ""}${r.f === "week" ? `;WKST=MO;BYDAY=${WEEK_ORDER.filter((d) => r.days.includes(d)).map((d) => ICS_DAY[d]).join(",")}` : ""}${r.f === "month" && dom > 28 ? `;BYMONTHDAY=${Array.from({ length: dom - 27 }, (_, i) => 28 + i).join(",")};BYSETPOS=-1` : ""}`;
  }
  /* Start and end on a given day, as calendars write them. */
  function icsSpan(it, d, time = it.time) {
    if (!time) return [icsDay(d), icsDay(addDays(d, 1))];
    const end = minsOf(time) + (it.mins || 30);
    return [`${icsDay(d)}T${time.replace(":", "")}00`, `${icsDay(addDays(d, Math.floor(end / 1440)))}T${atMins(end % 1440).replace(":", "")}00`];
  }
  const icsStamp = (it, d, zone = "") => (it.time ? `${zone && `;TZID=${zone}`}:${icsDay(d)}T${it.time.replace(":", "")}00` : `;VALUE=DATE:${icsDay(d)}`);
  /* Days from now on when something that repeats was skipped ("x") or moved to another time ("m"). */
  const oddDays = (it, k) => (it.rep ? Object.entries(lifeOf().days).filter(([d, v]) => d >= todayISO() && v[k]?.[it.id] && (k === "x" || !v.x?.[it.id]) && fallsOn(it, d)) : []);
  /* What a calendar last said about something, in a few letters. While that hasn't changed, edits made here are kept. */
  function calMark(x) { let h = 7; for (const c of JSON.stringify([x.title, x.date, x.time, x.mins, x.note || "", x.rep ? [x.rep.f, x.rep.n, x.rep.days, x.rep.until] : 0])) h = (Math.imul(h, 31) + c.charCodeAt(0)) | 0; return (h >>> 0).toString(36); }
  function gcalLink(it) {
    const d = firstOn(it); if (!d) return "";
    const p = new URLSearchParams({ action: "TEMPLATE", text: it.title, dates: icsSpan(it, d).join("/") });
    if (it.note) p.set("details", it.note);
    if (it.rep) p.set("recur", icsRule(it));
    return "https://calendar.google.com/calendar/render?" + p;
  }
  /* Things worth having in a calendar: anything with a time, and all-day events, from today on. */
  const forCalendar = () => lifeOf().items.filter((it) => (it.time || it.kind === "event") && !it.src && firstOn(it) && !(!it.rep && dayLog(it.date).t?.[it.id]));
  function icsFile(items) {
    const txt = (s) => String(s).replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n"), out = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Kaizen//Planner//EN", "CALSCALE:GREGORIAN", "X-WR-CALNAME:Kaizen Planner"];
    const at = new Date().toISOString().replace(/[-:]|\.\d+/g, ""), lead = lifeOf().set.lead;
    const event = (it, d, time, extra) => {
      const [a, b] = icsSpan(it, d, time), v = time ? "" : ";VALUE=DATE";
      out.push("BEGIN:VEVENT", `UID:${it.id}@spent`, `DTSTAMP:${at}`, `DTSTART${v}:${a}`, `DTEND${v}:${b}`, `SUMMARY:${txt(it.title)}`, ...(it.note ? [`DESCRIPTION:${txt(it.note)}`] : []), ...extra, "BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${txt(it.title)}`, `TRIGGER:${time ? `-PT${lead}M` : "PT9H"}`, "END:VALARM", "END:VEVENT");
    };
    for (const it of items) {
      event(it, firstOn(it), it.time, it.rep ? [icsRule(it), ...oddDays(it, "x").map(([x]) => `EXDATE${icsStamp(it, x)}`)] : []);
      for (const [x, v] of oddDays(it, "m")) event(it, x, v.m[it.id], [`RECURRENCE-ID${icsStamp(it, x)}`]);
    }
    out.push("END:VCALENDAR");
    const enc = new TextEncoder(), fold = (l) => { let s = "", n = 0; for (const c of l) { const w = enc.encode(c).length; if (n + w > 74) { s += "\r\n "; n = 1; } s += c; n += w; } return s; }; // calendars want lines under 75 bytes
    return out.map(fold).join("\r\n") + "\r\n";
  }

  /* A moment written in another time zone, as a local date and time. */
  function icsWhen(raw, tz) {
    const m = String(raw).match(/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z)?)?/); if (!m) return null;
    const date = `${m[1]}-${m[2]}-${m[3]}`;
    if (!m[4]) return { date, time: "" };
    if (!m[7] && !tz) return { date, time: `${m[4]}:${m[5]}` };
    let at = Date.UTC(m[1], m[2] - 1, m[3], m[4], m[5]);
    if (!m[7]) try {
      const f = new Intl.DateTimeFormat("en-US", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric" });
      const off = (u) => { const p = Object.fromEntries(f.formatToParts(u).map((x) => [x.type, Number(x.value)])); return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - u; };
      const wall = at; at = wall - off(wall); at = wall - off(at);
    } catch { return { date, time: `${m[4]}:${m[5]}` }; } // a time zone name this browser doesn't know: keep the time as written
    const d = new Date(at);
    return { date: iso(d), time: clock(d.getHours(), d.getMinutes()), utc: at };
  }
  function readIcs(text) {
    const lines = text.replace(/\r?\n[ \t]/g, "").split(/\r?\n/), events = []; let cur = null, inner = 0;
    for (const line of lines) {
      const m = line.match(/^([\w-]+)((?:;[\w-]+=(?:"[^"]*"|[^;:]*))*):(.*)$/); if (!m) continue;
      const [, key, params, value] = m, K = key.toUpperCase();
      if (K === "BEGIN") { if (value === "VEVENT") cur = { ex: [] }; else if (cur) inner++; continue; }
      if (K === "END") { if (value === "VEVENT") { if (cur) events.push(cur); cur = null; inner = 0; } else if (cur && inner) inner--; continue; }
      if (!cur || inner) continue;
      const tz = (params.match(/TZID="?([^";:]+)/i) || [])[1] || "", plain = value.replace(/\\n/gi, " ").replace(/\\([,;\\])/g, "$1");
      if (K === "SUMMARY") cur.title = plain; else if (K === "LOCATION") cur.note = plain; else if (K === "UID") cur.uid = value; else if (K === "RRULE") cur.rule = value.toUpperCase(); else if (K === "STATUS") cur.status = value; else if (K === "DURATION") cur.dur = value;
      else if (K === "DTSTART") { cur.from = icsWhen(value, tz); cur.raw = value; } else if (K === "DTEND") cur.to = icsWhen(value, tz); else if (K === "EXDATE") cur.ex.push(...value.split(",").map((v) => icsWhen(v, tz)?.date)); else if (K === "RECURRENCE-ID") cur.moved = icsWhen(value, tz)?.date;
    }
    const t = todayISO(), out = [], left = [];
    for (const e of events) {
      if (!e.from || !lifeText(e.title, 90) || (/@spent$/.test(e.uid) && itemById(e.uid.slice(0, -6)))) continue; // nothing in it, or something of our own coming back
      const span = e.to ? (daysBetween(e.from.date, e.to.date) * 1440 + (e.from.time && e.to.time ? minsOf(e.to.time) - minsOf(e.from.time) : 0)) : (([, d, h, m] = (e.dur || "").match(/P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?)?/) || []) => (d || 0) * 1440 + (h || 0) * 60 + Number(m || 0))();
      const it = { kind: "event", title: lifeText(e.title, 90), note: lifeText(e.note, 200), date: e.from.date, time: e.from.time, mins: e.from.time ? Math.max(0, Math.min(1440, span)) : 0, area: guessArea(e.title), rep: null, src: "ics", gid: lifeText(e.moved ? `${e.uid}/${e.moved}` : e.uid, 200), ex: e.ex, moved: e.moved, uid: e.uid, off: /cancel/i.test(e.status || "") };
      if (e.rule) {
        const R = Object.fromEntries(e.rule.split(";").map((x) => x.split("="))), n = Number(R.INTERVAL) || 1, by = (R.BYDAY || "").split(",").filter(Boolean);
        const slip = daysBetween(`${e.raw.slice(0, 4)}-${e.raw.slice(4, 6)}-${e.raw.slice(6, 8)}`, it.date), days = by.filter((d) => ICS_DAY.includes(d)).map((d) => (ICS_DAY.indexOf(d) + slip + 7) % 7), dow = parseISO(it.date).getDay();
        const plain = !R.BYSETPOS && days.length === by.length;
        if (R.FREQ === "WEEKLY" && plain) it.rep = { f: "week", n, days: days.length ? days : [dow] };
        else if (R.FREQ === "DAILY" && plain) it.rep = days.length ? { f: "week", n: 1, days } : { f: "day", n };
        else if (R.FREQ === "MONTHLY" && !by.length && !R.BYSETPOS && (!R.BYMONTHDAY || Number(R.BYMONTHDAY) === Number(it.date.slice(8)))) it.rep = { f: "month", n };
        else if (R.FREQ === "YEARLY" && !by.length && !R.BYSETPOS) it.rep = { f: "year", n };
        if (!it.rep || n > 52) { left.push(it.title); continue; } // like "the second Tuesday": not something the planner can repeat yet
        if (R.UNTIL) it.rep.until = icsWhen(R.UNTIL, "")?.date;
        else if (R.COUNT) { let c = 0, d = it.date; const probe = cleanItem(it); for (let i = 0; i < 4000 && probe.rep; i++, d = addDays(d, 1)) if (fallsOn(probe, d) && ++c >= Number(R.COUNT)) { it.rep.until = d; break; } }
        if (it.rep.until && it.rep.until < t) continue;
      }
      const days = !it.time && !it.rep ? Math.round(span / 1440) : 0; // a trip or a holiday: one all-day thing for each day that's left
      if (days > 1) for (let i = Math.max(0, daysBetween(it.date, t)), n = 0; i < days && n < 30; i++, n++) { const d = addDays(it.date, i); out.push({ ...it, date: d, gid: `${it.gid}/${d}` }); }
      else if (it.rep || it.moved || it.date >= t) out.push(it);
    }
    return { items: out, left };
  }
  /* Adds or updates things from a calendar, matched by the calendar's own id, and never twice. */
  function putFromCalendar(l, list) {
    const t = todayISO(), here = new Map(l.items.filter((y) => y.gid).map((y) => [y.gid, y])), skip = (d, it) => { if (d >= (it.rep?.from || it.date)) editDay(d, (log) => { log.x = { ...log.x, [it.id]: 1 }; }); };
    for (const x of [...list].sort((a, b) => !!a.moved - !!b.moved)) { // a moved day can be listed before the event it belongs to
      const old = here.get(x.gid), parent = x.moved && here.get(x.uid);
      if (parent) skip(x.moved, parent);
      if (x.off) { if (old) { l.items.splice(l.items.indexOf(old), 1); here.delete(x.gid); } continue; }
      if (x.moved && x.date < t) continue;
      const it = cleanItem({ ...x, id: old?.id || uid(), area: old ? old.area : x.area });
      it.gat = calMark(it);
      const from = old?.rep ? old.rep.from : it.date < t ? t : ""; // what repeats starts here today, so past days don't fill up with things never ticked
      if (it.rep && from) it.rep.from = from;
      if (!old) l.items.push(it); else if (old.gat !== it.gat && !old.rep?.off) l.items[l.items.indexOf(old)] = it; else { for (const d of x.ex || []) if (d) skip(d, old); continue; }
      here.set(it.gid, it);
      for (const d of x.ex || []) if (d) skip(d, it);
    }
  }
  async function importCalendar(file) {
    let text = "";
    try {
      if (/\.zip$/i.test(file.name)) { for (const e of await zipEntries(file)) if (/\.ics$/i.test(e.name)) text += await new Response(await zipStream(file, e)).text() + "\n"; } else text = await file.text();
    } catch { text = ""; }
    if (!/BEGIN:VCALENDAR/i.test(text)) { toast("That isn't a calendar file. Choose a file that ends in .ics, or the zip Google gives you."); return; }
    const { items, left } = readIcs(text), show = items.filter((x) => !x.off).sort((a, b) => a.date.localeCompare(b.date)), old = show.filter((x) => lifeOf().items.some((y) => y.gid === x.gid)).length;
    if (!show.length) { toast(left.length ? "Nothing in that file could be added. Its repeats aren't supported yet." : "Nothing in that calendar is from today on."); return; }
    openSheet({
      title: `${plural(show.length, "event")} found`,
      body: `<p class="sheet-intro">Only what's from today on is added${old ? `. ${old} already here will be updated` : ""}. The file is read on this device.</p><ul class="lf-rows">${show.slice(0, 12).map((x) => `<li class="static"><span><b>${esc(x.title)}</b><small>${esc(whenText(x))}</small></span></li>`).join("")}</ul>${show.length > 12 ? `<p class="hint">And ${show.length - 12} more.</p>` : ""}${left.length ? `<p class="hint">Left out because of how they repeat: ${esc(left.slice(0, 5).join(", "))}${left.length > 5 ? ` and ${left.length - 5} more` : ""}.</p>` : ""}`,
      foot: FOOT_ADD(`Add ${show.length}`),
      onSubmit() { lifeDo((l) => putFromCalendar(l, items), `${plural(show.length, "event")} added`); },
    });
  }

  /* ---------- Google Calendar, live on claude.ai through the person's own connection ---------- */
  let gmcp = null; const GCAL = "Google Calendar";
  if (inClaude) window.claude.use("mcp").then((m) => { gmcp = m; if (m && ui.view === "life") render(); }).catch(() => { /* not in this view */ });
  const gcalWhy = (e) => ({
    server_not_connected: "Connect Google Calendar in your Claude settings first, under Connectors.", needs_reauth: "Google Calendar needs you to sign in again, in your Claude settings under Connectors.", selection_required: "Choose which Google Calendar to use, then try again.",
    not_granted: "Google Calendar isn't allowed for this page.", consent_required: "Google Calendar isn't allowed for this page yet. Try again and choose Allow.", approval_required: "That needs your approval. Try again and choose Allow.", blocked_by_policy: "Your organization doesn't allow this.", not_in_manifest: "This copy of Kaizen can't use Google Calendar.",
  }[e?.code] || "Google Calendar didn't answer. Try again in a moment.");
  async function gcalPull(el) {
    const from = weekStart(todayISO()), to = addDays(from, 42), events = []; let page = "";
    el.disabled = true; el.textContent = "Bringing them in…";
    try {
      do {
        const r = await gmcp.callTool(GCAL, "list_events", { startTime: `${from}T00:00:00`, endTime: `${to}T00:00:00`, pageSize: 250, orderBy: "startTime", ...(page ? { pageToken: page } : {}) }, { cache: { refresh: true } });
        events.push(...(Array.isArray(r.payload?.events) ? r.payload.events : [])); page = r.payload?.nextPageToken || "";
      } while (page && events.length < 1500);
    } catch (e) { toast(gcalWhy(e)); render(); return; }
    const own = lifeOf().items.filter((x) => x.gid && !x.src), found = [], sent = [];
    const when = (s) => { const d = new Date(s || ""); return isNaN(d) ? null : { date: iso(d), time: clock(d.getHours(), d.getMinutes()) }; };
    for (const e of events) {
      const title = lifeText(e?.summary, 90); if (!e?.id || e.status === "cancelled" || !title) continue;
      const allDay = !!e.start?.date, a = allDay ? { date: e.start.date, time: "" } : when(e.start?.dateTime), b = allDay ? { date: e.end?.date } : when(e.end?.dateTime);
      if (!a || !isDate(a.date)) continue;
      const mine = own.find((x) => e.id === x.gid || e.id.startsWith(x.gid + "_")), mins = !allDay && b ? Math.max(0, Math.min(1440, daysBetween(a.date, b.date) * 1440 + minsOf(b.time) - minsOf(a.time))) : 0;
      if (mine) { const v = { title, date: a.date, time: a.time, mins }; v.gat = calMark(v); if (!mine.rep && v.gat !== mine.gat) sent.push([mine.id, v]); continue; } // changed in Google since it was sent
      const n = allDay && isDate(b?.date) ? Math.max(1, daysBetween(a.date, b.date)) : 1;
      for (let i = Math.max(0, daysBetween(a.date, from)); i < n && addDays(a.date, i) < to; i++) found.push({ kind: "event", title, note: e.location || "", date: addDays(a.date, i), time: a.time, mins, area: guessArea(title), src: "google", gid: n > 1 ? `${e.id}/${i}` : e.id });
    }
    const keep = new Set(found.map((x) => x.gid));
    lifeDo((l) => {
      l.items = l.items.filter((x) => x.src !== "google" || keep.has(x.gid) || x.date < from || x.date >= to); // gone from Google, gone from here
      putFromCalendar(l, found);
      for (const [id, v] of sent) Object.assign(l.items.find((x) => x.id === id), v);
      l.set.gcal = todayISO();
    }, found.length ? `${plural(found.length, "event")} brought in from Google Calendar` : "No events in Google Calendar for the next six weeks");
  }
  function gcalSend() {
    // Something sent before is offered again when its name, day or time has changed here since
    const mark = (x) => calMark({ title: x.title, date: firstOn(x), time: x.time, mins: x.time ? x.mins || 30 : 0 });
    const list = forCalendar().filter((x) => !(state.sample && x.id.startsWith("eg-")) && (!x.gid || (!x.rep && x.gat && x.gat !== mark(x))));
    if (!list.length) { toast(state.sample ? "Add something of your own first. Example plans aren't sent." : "Everything with a time is already in Google Calendar."); return; }
    openSheet({
      title: "Send to Google Calendar",
      body: `<p class="sheet-intro">New things are added to your main Google Calendar with a reminder ${lifeOf().set.lead} minutes before.${list.some((x) => x.gid) ? " Things you've changed here are updated there." : ""}</p><ul class="rv-list">${list.map((x, i) => `<li class="rv"><label class="check"><input type="checkbox" data-gs="${i}" checked><span><b>${esc(x.title)}</b><small>${x.gid ? "Changed: " : ""}${esc(whenText({ ...x, date: firstOn(x) }))}</small></span></label></li>`).join("")}</ul>${list.some((x) => x.rep) ? `<p class="hint">If you later change or skip something that repeats, change it in Google Calendar too. That part isn't sent.</p>` : ""}<p class="err" id="e-gs" hidden></p>`,
      foot: `<button type="button" class="btn" data-sheet-close>Cancel</button><button type="submit" class="btn primary" id="gs-go">Send</button>`,
      onSubmit() {
        const pick = $$("[data-gs]:checked").map((c) => list[c.dataset.gs]), b = $("#gs-go"); if (!pick.length) return false;
        b.disabled = true;
        (async () => {
          const done = [], timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone; let why = "";
          const span = (d, x, time = x.time) => { const end = time ? minsOf(time) + (x.mins || 30) : 0; return { startTime: `${d}T${time || "00:00"}:00`, endTime: time ? `${addDays(d, Math.floor(end / 1440))}T${atMins(end % 1440)}:00` : `${addDays(d, 1)}T00:00:00`, ...(time ? {} : { allDay: true }), timeZone }; };
          for (const x of pick) {
            b.textContent = `Sending ${done.length + 1} of ${pick.length}…`;
            const d = firstOn(x), when = { summary: x.title, ...span(d, x) };
            try {
              let id = x.gid;
              if (id) await gmcp.callTool(GCAL, "update_event", { eventId: id, ...when });
              else {
                const r = await gmcp.callTool(GCAL, "create_event", { ...when, ...(x.note ? { description: esc(x.note) } : {}), ...(x.rep ? { recurrenceData: [icsRule(x), ...oddDays(x, "x").map(([k]) => `EXDATE${icsStamp(x, k, timeZone)}`)] } : {}), ...(x.time ? { overrideReminders: [{ method: "popup", minutes: lifeOf().set.lead }] } : {}) });
                id = String(r.payload?.id || r.payload?.event?.id || "");
              }
              done.push([x.id, id || `sent-${x.id}`, id ? mark(x) : ""]);
              // One day of a repeat that was moved to another time has an id made from the time it had
              if (id && !x.gid) for (const [k, v] of oddDays(x, "m")) await gmcp.callTool(GCAL, "update_event", { eventId: `${id}_${x.time ? new Date(`${k}T${x.time}:00`).toISOString().replace(/[-:]|\.\d+/g, "") : icsDay(k)}`, ...span(k, x, v.m[x.id]) });
            } catch (e) { why = gcalWhy(e); break; }
          }
          if (done.length) lifeDo((l) => { for (const [id, gid, gat] of done) { const it = l.items.find((x) => x.id === id); if (it) Object.assign(it, { gid, gat }); } });
          if (why && $("#e-gs")) { showErr("e-gs", `${done.length ? `${done.length} sent. ` : ""}${why}`); b.disabled = false; b.textContent = "Send"; if (done.length) { closeSheet(); toast(`${done.length} sent. ${why}`); } return; }
          closeSheet(); toast(`${plural(done.length, "plan")} sent to Google Calendar`);
        })();
        return false;
      },
    });
  }

  /* ---------- reading a zip here, without a library ---------- */
  async function zipEntries(file) {
    const tail = new DataView(await file.slice(Math.max(0, file.size - 65557)).arrayBuffer()), big = (v, o) => Number(v.getBigUint64(o, true));
    let i = tail.byteLength - 22; while (i >= 0 && tail.getUint32(i, true) !== 0x06054b50) i--;
    if (i < 0) throw new Error("zip");
    let size = tail.getUint32(i + 12, true), at = tail.getUint32(i + 16, true);
    if (at === 0xffffffff && i >= 20) { const v = new DataView(await file.slice(big(tail, i - 12), big(tail, i - 12) + 56).arrayBuffer()); size = big(v, 40); at = big(v, 48); } // very large files
    const cd = new DataView(await file.slice(at, at + size).arrayBuffer()), out = [], dec = new TextDecoder();
    for (let p = 0; p + 46 <= cd.byteLength && cd.getUint32(p, true) === 0x02014b50;) {
      const nl = cd.getUint16(p + 28, true), xl = cd.getUint16(p + 30, true), cl = cd.getUint16(p + 32, true), e = { name: dec.decode(new Uint8Array(cd.buffer, p + 46, nl)), method: cd.getUint16(p + 10, true), size: cd.getUint32(p + 20, true), full: cd.getUint32(p + 24, true), at: cd.getUint32(p + 42, true) };
      for (let x = p + 46 + nl; x + 4 <= p + 46 + nl + xl; x += 4 + cd.getUint16(x + 2, true)) if (cd.getUint16(x, true) === 1) { let q = x + 4; for (const k of ["full", "size", "at"]) if (e[k] === 0xffffffff) { e[k] = big(cd, q); q += 8; } }
      out.push(e); p += 46 + nl + xl + cl;
    }
    return out;
  }
  async function zipStream(file, e) {
    const h = new DataView(await file.slice(e.at, e.at + 30).arrayBuffer()), from = e.at + 30 + h.getUint16(26, true) + h.getUint16(28, true), raw = file.slice(from, from + e.size).stream();
    return e.method === 8 ? raw.pipeThrough(new DecompressionStream("deflate-raw")) : raw;
  }

  /* ---------- Apple Health: sleep, water and cycle dates out of the phone's own export ---------- */
  /* The export can be over a gigabyte, so it's read a piece at a time and only three kinds of record are looked at. */
  async function readHealth(file, tell) {
    let stream = file.stream(), total = file.size;
    if (/\.zip$/i.test(file.name) || file.type === "application/zip") {
      const e = (await zipEntries(file)).filter((x) => /\.xml$/i.test(x.name) && !/cda/i.test(x.name)).sort((a, b) => b.full - a.full)[0];
      if (!e) throw new Error("none");
      stream = await zipStream(file, e); total = e.full;
    }
    const from = addDays(todayISO(), -400), asleep = new Map(), inBed = new Map(), water = new Map(), flow = new Set(), dec = new TextDecoder(), WANT = /SleepAnalysis|DietaryWater|MenstrualFlow/;
    const attr = (s, k) => { const i = s.indexOf(` ${k}="`); return i < 0 ? "" : s.slice(i + k.length + 3, s.indexOf('"', i + k.length + 3)); };
    const ms = (s) => { const m = s.match(/^(\d{4})-(\d\d)-(\d\d) (\d\d):(\d\d):(\d\d) ([+-])(\d\d)(\d\d)/); return m ? Date.UTC(m[1], m[2] - 1, m[3], m[4], m[5], m[6]) - (m[7] === "-" ? -1 : 1) * (m[8] * 60 + Number(m[9])) * 6e4 : 0; };
    let rest = "", seen = 0, ok = false, told = 0;
    const line = (s) => {
      if (!WANT.test(s) || !s.includes("<Record ")) return;
      const type = attr(s, "type"), a = attr(s, "startDate"), b = attr(s, "endDate"), v = attr(s, "value"), day = b.slice(0, 10);
      if (!isDate(day) || day < from) return;
      if (/SleepAnalysis$/.test(type)) { const night = b.slice(11, 13) >= "18" ? addDays(day, 1) : day, map = /Asleep/.test(v) ? asleep : /InBed/.test(v) ? inBed : null; if (map) (map.get(night) || map.set(night, []).get(night)).push([ms(a), ms(b), a.slice(11, 16), b.slice(11, 16)]); }
      else if (/DietaryWater$/.test(type)) { const u = attr(s, "unit").toLowerCase(), n = Number(v) * (u === "l" ? 1000 : /fl_oz/.test(u) ? (/imp/.test(u) ? 28.41 : 29.57) : /cup/.test(u) ? 240 : 1); if (n > 0) water.set(a.slice(0, 10), (water.get(a.slice(0, 10)) || 0) + n); }
      else if (/MenstrualFlow$/.test(type) && !/None$/.test(v)) flow.add(a.slice(0, 10));
    };
    const reader = stream.getReader();
    for (;;) {
      const { done, value } = await reader.read();
      const text = rest + (done ? dec.decode() : dec.decode(value, { stream: true })), cut = done ? text.length : text.lastIndexOf("\n") + 1;
      ok ||= /<HealthData|<Record /.test(text);
      if (WANT.test(text)) for (const s of text.slice(0, cut).split("\n")) line(s);
      rest = text.slice(cut); if (done) break;
      seen += value.length; if (Date.now() - told > 250) { told = Date.now(); tell(total ? Math.min(99, Math.round((seen / total) * 100)) : 0); await new Promise((r) => setTimeout(r)); }
    }
    if (!ok) throw new Error("none");
    // A watch and a phone can both record the same night, so overlapping stretches count once
    const sleep = new Map();
    for (const night of new Set([...asleep.keys(), ...inBed.keys()])) {
      const list = (asleep.get(night) || inBed.get(night)).sort((x, y) => x[0] - y[0]), parts = []; let sum = 0, end = 0;
      for (const [a, b, bed, up] of list) {
        if (!parts.length || a - end > 72e5) parts.push({ ms: 0, bed, up }); // two hours awake: a nap, not the same sleep
        const p = parts[parts.length - 1]; if (b > end) { const ms = b - Math.max(a, end); sum += ms; p.ms += ms; p.up = up; end = b; }
      }
      const h = sum / 36e5, main = parts.reduce((x, y) => (y.ms > x.ms ? y : x)); if (h >= .5 && h <= 20) sleep.set(night, { sl: h, bed: main.bed, up: main.up }); // a nap adds its hours, and the times come from the longest sleep
    }
    const days = [...flow].sort(), starts = days.filter((d, i) => !i || daysBetween(days[i - 1], d) > 10);
    return { sleep, water, starts };
  }
  function healthSheet() {
    openSheet({
      title: "Import from Apple Health",
      body: `<ol class="lf-steps"><li>On your iPhone, open Health and tap your picture at the top.</li><li>Tap Export All Health Data and save the file.</li><li>Choose that zip file here.</li></ol>
        <p class="hint">It's read on this device and not uploaded. Only sleep, water and cycle dates from the last year are kept. A website can't read Apple Health by itself, so do this again whenever you want newer days.</p>
        <label class="btn primary" id="lh-pick">${svg("upload")}Choose the export<input type="file" id="lh-file" accept=".zip,.xml,application/zip,text/xml" class="sr"></label><p class="err" id="e-lh" hidden></p><div id="lh-out" aria-live="polite"></div>`,
      foot: `<button type="button" class="btn" data-sheet-close>Close</button><button type="submit" class="btn primary" id="lh-add" disabled>Add</button>`,
      onMount(card) {
        card.addEventListener("change", async (e) => {
          if (e.target.id !== "lh-file" || !e.target.files[0]) return;
          const out = $("#lh-out"), file = e.target.files[0]; showErr("e-lh", ""); healthFound = null; $("#lh-add").disabled = true;
          out.innerHTML = `<p class="lf-sub">Reading… <b id="lh-n">0%</b></p>`;
          try { healthFound = await readHealth(file, (n) => { const el = $("#lh-n"); if (el) el.textContent = `${n}%`; }); }
          catch (err) { out.innerHTML = ""; showErr("e-lh", typeof DecompressionStream === "undefined" ? "This browser can't open the zip. Unzip it first and choose export.xml." : "That doesn't look like an Apple Health export. Choose export.zip, or export.xml from inside it."); return; }
          if (!$("#lh-out")) return;
          const h = healthFound, row = (k, n, text) => `<li><label class="check"><input type="checkbox" data-lh="${k}"${n ? " checked" : " disabled"}><span>${text}</span></label></li>`;
          out.innerHTML = `<ul class="rv-list">${row("sleep", h.sleep.size, plural(h.sleep.size, "night") + " of sleep")}${row("water", h.water.size, plural(h.water.size, "day") + " of water")}${row("cycle", h.starts.length, plural(h.starts.length, "period start"))}</ul><p class="hint">Days you've already logged here keep your own numbers.</p>`;
          $("#lh-add").disabled = !(h.sleep.size + h.water.size + h.starts.length);
        });
      },
      onSubmit() {
        const h = healthFound, on = $$("[data-lh]:checked").map((c) => c.dataset.lh); if (!h || !on.length) return false;
        const put = (d, fill) => editDay(d, (log) => { if (log.eg) for (const k of Object.keys(log)) delete log[k]; fill(log); });
        lifeDo((l) => {
          if (on.includes("sleep")) for (const [d, v] of h.sleep) if (d <= todayISO()) put(d, (log) => { if (!log.sl) Object.assign(log, v); });
          if (on.includes("water")) for (const [d, ml] of h.water) put(d, (log) => { if (!log.w) log.w = Math.max(1, Math.round(ml / l.set.cup)); });
          if (on.includes("cycle")) { l.cycle.starts = [...new Set([...(state.sample ? [] : l.cycle.starts), ...h.starts])].sort(); l.set.hide = l.set.hide.filter((k) => k !== "cycle"); }
        }, "Added from Apple Health");
      },
    });
  }
  let healthFound = null;

  /* ---------- the connections on the Me page ---------- */
  function connectCard() {
    const l = lifeOf(), ok = canNotify() && Notification.permission === "granted", blocked = canNotify() && Notification.permission === "denied";
    const line = (title, text, tools) => `<div class="set-line lf-conn"><span>${title}<small>${text}</small></span><span class="lf-tools">${tools}</span></div>`;
    const file = (kind, label, accept) => `<label class="btn small">${svg("upload")}${label}<input type="file" class="sr" data-life-file="${kind}" accept="${accept}"></label>`;
    const topM = state.settings.music;
    const phone = !canWorker() ? "Open Kaizen from its own web address to install it." : standalone() ? "Installed on this device. It opens like an app and works without internet." : installPrompt ? "Opens like an app and works without internet." : isIOS() ? "In Safari, tap Share, then Add to Home Screen." : "Use your browser's Install or Add to Home Screen option.";
    return `<section class="lf-card" id="life-connect"><header class="lf-ch"><h2>Connections</h2></header>
      <div class="set-line lf-conn"><label class="check"><input type="checkbox" id="life-remind"${l.set.remind ? " checked" : ""}><span>Remind me before things in my plan<small>${blocked ? "Notifications are blocked for this site, so reminders show on this page only." : ok ? "Shows as a notification while Kaizen is open. For reminders when it's closed, put your plan in your calendar below." : "Shows while Kaizen is open. For reminders when it's closed, put your plan in your calendar below."}</small></span></label>${l.set.remind ? `<span class="select-wrap"><select class="select" id="life-lead" aria-label="How long before">${opts([["0", "On time"], ["5", "5 min before"], ["10", "10 min before"], ["15", "15 min before"], ["30", "30 min before"], ["60", "1 hour before"]], String(l.set.lead))}</select>${svg("down")}</span>` : ""}</div>
      ${gmcp ? line("Google Calendar", `${l.set.gcal ? `Last brought in ${relDay(l.set.gcal).toLowerCase()}. ` : ""}Brings in the next six weeks. If something changes in Google, bring it in again.`, `<button type="button" class="btn small" data-act="life-gpull">${svg("download")}Bring in events</button><button type="button" class="btn small" data-act="life-gsend">${svg("send")}Send my plan</button>`) : ""}
      ${line(gmcp ? "Calendar file" : "Google, Apple or Outlook calendar", inClaude ? "Add events from a calendar file (.ics), or the zip from Google Calendar's Import & export page." : "Download your plan and open the file in your calendar, or add events from a calendar's own export. Google Calendar has both under Settings, Import & export.", `${inClaude ? "" : `<button type="button" class="btn small" data-act="life-ics">${svg("download")}Download my plan</button>`}${file("ics", "Add a calendar file", ".ics,.zip,text/calendar")}`)}
      ${line("Apple Health", "Brings in sleep, water and cycle dates from your iPhone's health export.", `<button type="button" class="btn small" data-act="life-health">${svg("health")}Import</button>`)}
      ${line("Music", inClaude ? "Shows the song that's playing, in Kaizen on the web." : topM.user ? `Shows what's playing on top. It comes from ${esc(topM.user)} on ${MUSIC[topM.from]}.` : "Shows the song that's playing in YouTube Music or Apple Music.", inClaude ? "" : `<button type="button" class="btn small" data-act="top" data-k="song">${svg("music")}${topM.user ? "Change" : "Connect"}</button>`)}
      ${line("On your phone", phone, installPrompt && canWorker() && !standalone() ? `<button type="button" class="btn small" data-act="install">${svg("download")}Install</button>` : "")}</section>`;
  }
  function lifeConnect(act, el) {
    if (act === "ics") { const list = forCalendar(); if (list.length) saveFile("kaizen-planner.ics", icsFile(list), "text/calendar"); else toast("Nothing with a time is planned yet."); }
    else if (act === "gpull") gcalPull(el);
    else if (act === "gsend") gcalSend();
    else if (act === "health") healthSheet();
  }
  document.addEventListener("change", (e) => {
    const t = e.target;
    if (t.id === "life-remind") lifeRemindOn(t.checked);
    else if (t.id === "life-lead") lifeDo((l) => { l.set.lead = Number(t.value); });
    else if (t.dataset?.lifeFile && t.files[0]) { importCalendar(t.files[0]); t.value = ""; }
  });
