  /* ================= state + commit ================= */
  let state;
  const saved = readLocal();
  state = (saved && normalize(saved)) || sampleState();
  if (pristineSample(state)) state = sampleState(state.settings, state.life.set.look); // keep the chosen look, refresh the example to this month
  unsynced = !!(saved && saved._unsynced);
  acct.gen = saved?._base || "";

  const ui = {
    view: "life", anchor: todayISO(), insPeriod: "month",
    actQuery: "", actType: "all", actCat: "all", actAccount: "", actPerson: "", actPeriod: "month", actView: "list", actMethod: "", actSort: "new", actTag: "",
    recQuery: "", recFilter: "all", recSort: "due",
    bannerHidden: false, lastCat: {}, lastAccount: "",
  };

  Object.defineProperty(ui, "month", { get: () => monthOf(ui.anchor), set: (m) => { ui.anchor = dayInMonth(m, Number(ui.anchor.slice(8))); } });

  let commits = 0; // goes up with every change, so an old "Undo" can tell that something newer came after it
  function commit() {
    commits++;
    try { palLove(); } catch { /* the cat is optional */ }
    unsynced = true;
    writeLocal();
    applyTheme();
    render();
    queueSync();
    setSync(cloud.col || acct.me ? cloud.status : "local");
    syncReminders();
  }
  function withUndo(mutate, msg) {
    const snap = JSON.stringify(state);
    mutate();
    commit();
    toast(msg, { undo: () => { state = normalize(JSON.parse(snap)); commit(); toast("Restored"); } });
  }
  function runAuto() {
    const n = autoPost();
    if (!n) return;
    commit();
    toast(`${plural(n, "recurring entry", "recurring entries")} added automatically`);
  }

  const rootEl = document.documentElement;
  const isKaizen = () => state.settings.ui === "kaizen";
  /* In the Kaizen theme the planner starts out magenta. Picking colours changes the whole app, the planner too. */
  const shownSkin = () => (!isKaizen() ? state.settings.ui : ui.view === "life" && lifeOf().set.look !== "app" ? "magenta" : state.settings.skin);
  const setMode = () => (isKaizen() ? state.settings.mode : state.settings.uim[state.settings.ui]);
  const MODES = { light: ["Light", "sun"], dark: ["Dark", "moon"], night: ["Night", "night"], system: ["Match device", "device"] };
  const setLook = {
    ui: (id) => { state.settings.ui = id; commit(); },
    mode: (m) => { if (isKaizen()) state.settings.mode = m; else state.settings.uim[state.settings.ui] = m; commit(); },
    skin: (id) => { state.settings.skin = id; lifeOf().set.look = "app"; commit(); },
    planner: (look) => lifeDo((l) => { l.set.look = look; }),
  };
  /* A change of look fades from one to the other, in browsers that can do that. */
  let fade = null;
  function smooth(change) {
    if (reduced || document.hidden || !document.startViewTransition) { change(); return; }
    const f = fade = document.startViewTransition(change);
    f.ready.catch(() => {}); // another change came first: it goes straight to the end
    f.finished.finally(() => { if (fade === f) fade = null; });
  }
  /* While it fades, the browser shows pictures of the page, and a click hits neither the old nor the new one.
     So the first touch ends the fade, and the click goes to what's under it. */
  let early = false;
  document.addEventListener("pointerdown", () => { early = !!fade; fade?.skipTransition(); }, true);
  document.addEventListener("click", (e) => {
    if (!early || e.target !== rootEl) return;
    early = false;
    const el = document.elementFromPoint(e.clientX, e.clientY)?.closest("a, button, input, select, textarea, summary, label, [data-act]");
    el?.focus(); el?.click();
  }, true);
  /* Opens a page, then does something there once it's drawn. */
  function openPage(h, then) {
    if (location.hash === "#" + h) { route(); then(); return; }
    window.addEventListener("hashchange", then, { once: true });
    location.hash = h;
  }
  /* A pop-up that's taken out of the page fades first. */
  function fadeAway(el) {
    if (!el || reduced) { el?.remove(); return; }
    el.inert = true;
    el.animate({ opacity: 0 }, { duration: 140, easing: "ease-in", fill: "forwards" }).finished.finally(() => el.remove());
  }
  function applyTheme() {
    const mode = setMode(), skin = shownSkin();
    rootEl.setAttribute("data-ui", state.settings.ui);
    rootEl.setAttribute("data-skin", skin);
    rootEl.toggleAttribute("data-glass", !!SKINS.find((k) => k.id === skin)?.glass);
    rootEl.toggleAttribute("data-night", mode === "night"); // night is a warmer, dimmer dark
    if (mode === "night") rootEl.setAttribute("data-theme", "dark");
    else if (mode === "dark" || mode === "light") rootEl.setAttribute("data-theme", mode);
    else if (hostTheme) rootEl.setAttribute("data-theme", hostTheme);
    else rootEl.removeAttribute("data-theme");
    paintThemeColor();
    paintModeBtn();
  }
  function effMode() {
    if (rootEl.hasAttribute("data-night")) return "night";
    const t = rootEl.getAttribute("data-theme");
    if (t === "dark" || t === "light") return t;
    try { return matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark"; } catch { return "dark"; }
  }

