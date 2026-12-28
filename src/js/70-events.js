  /* ================= routing and events ================= */
  function route() {
    let h = location.hash.slice(1);
    if (h === "life/edit") { history.replaceState(null, "", "#life"); setTimeout(() => settingsSheet("set-planner")); } // this was a page once, and is in Settings now
    if (h === "expenses") h = "activity"; // links from the first version
    if (h === "add") h = "home"; // the Add entry shortcut opens over Money
    h = h.split("/")[0]; // the planner has pages of its own, like #life/week
    const v = VIEWS.includes(h) ? h : "life"; // it's the main page, with the money tracker inside it
    closeMenu(); hideTip();
    const other = v !== ui.view || (v === "life" && lifeTab() !== lf.tab);
    const first = !$(".view:not([hidden])")?.firstChild;
    showPage(v);
    if (other && !first && !reduced) $("#view-" + v).animate({ opacity: [0, 1], transform: ["translateY(7px)", "none"] }, { duration: 260, easing: "cubic-bezier(.2, .8, .2, 1)" });
  }
  function showPage(v) {
    const changed = v !== ui.view;
    ui.view = v;
    if (changed) applyTheme(); // the planner can wear its own colours
    for (const id of VIEWS) $("#view-" + id).hidden = id !== v;
    // The menu marks the page that's open, or Money on any of the pages inside it
    const inLife = v === "life", at = inLife ? "life/" + lifeTab() : v;
    $("#money-tabs").hidden = inLife;
    $$("[data-view]").forEach((a) => { const k = a.dataset.view, on = k === at ? "page" : k === "money" && !inLife ? "true" : ""; if (on) a.setAttribute("aria-current", on); else a.removeAttribute("aria-current"); });
    const add = $("#add-btn"), label = inLife ? "Add" : "Add entry";
    $("span", add).textContent = label; add.setAttribute("aria-label", label);
    render();
    onScroll();
    if (changed) window.scrollTo(0, 0);
  }
  const topbar = $("#topbar");
  function onScroll() { topbar.classList.toggle("scrolled", window.scrollY > 8 || ui.view !== "home"); }
  window.addEventListener("scroll", () => { onScroll(); hideTip(); if (menuEl) closeMenu(); }, { passive: true });
  window.addEventListener("hashchange", route);
  window.addEventListener("resize", () => { hideTip(); closeMenu(); });
  document.addEventListener("visibilitychange", () => { if (!document.hidden && $("#sheet").hidden) { render(); catchUp(); checkReminders(); } });
  const setTopH = () => rootEl.style.setProperty("--top-h", topbar.offsetHeight + "px");
  try { new ResizeObserver(setTopH).observe(topbar); } catch { window.addEventListener("resize", setTopH); }
  setTopH();

  function setMonth(m) { ui.month = m; render(); }
  function showActivity({ account = "", person = "", cat = "all", month = "", method = "", period = "month" } = {}) {
    Object.assign(ui, { actAccount: account, actPerson: person, actCat: cat, actMethod: method, actTag: "", actType: "all", actQuery: "", actView: "list", actPeriod: account || person ? "all" : period });
    if (month) ui.month = month;
    if (location.hash === "#activity") route(); else location.hash = "activity";
  }
  /* What a new entry should start as, given what the person is looking at. */
  function addPreset() {
    const p = {}, cur = monthOf(todayISO());
    if (ui.view === "activity") {
      if (ui.actPeriod !== "all" && !inPeriod(ui.actPeriod, ui.anchor)) p.date = periodRange(ui.actPeriod, ui.anchor).from;
      if (ui.actMethod) p.method = ui.actMethod;
      if (ui.actType === "people") p.type = "lent"; else if (ui.actType !== "all") p.type = ui.actType;
      if (ui.actCat !== "all") p.category = ui.actCat;
      if (ui.actAccount) p.account = ui.actAccount;
      if (ui.actTag) p.tags = [ui.actTag];
      if (ui.actPerson) { p.type = "lent"; p.person = people().find((x) => x.key === ui.actPerson)?.name || ""; }
    } else if (ui.view === "insights" && !inPeriod(ui.insPeriod, ui.anchor)) p.date = periodRange(ui.insPeriod, ui.anchor).from;
    return p;
  }

  document.addEventListener("click", (e) => {
    if (e.target.closest("[data-sheet-close]")) { closeSheet(); return; }
    if (e.target.closest("[data-sheet-del]")) { sheetDelete?.(); return; }
    const el = e.target.closest("[data-act]");
    if (!el) return;
    const id = el.dataset.id, k = el.dataset.k;
    const rec = () => state.recurring.find((r) => r.id === id);
    const acct = () => state.accounts.find((a) => a.id === id);
    switch (el.dataset.act) {
      case "sheet": sheetAct?.(k, el); break;
      case "add-entry":
        if (el.id === "add-btn" && ui.view === "life") {
          const t = todayISO(), d = lifeTab() === "today" ? lf.day : t; // the day you're looking at
          openMenu(el, [
            { label: "Something for my day", icon: "calendar", run: () => itemForm(null, d) },
            { label: "Money spent or received", icon: "coins", run: () => entryForm(null, { date: d < t ? d : t }) },
          ]);
        } else entryForm(null, el.dataset.d ? { date: el.dataset.d } : addPreset());
        break;
      case "go-day": ui.anchor = el.dataset.d; showActivity({ period: "day" }); break;
      case "edit-entry": { const x = state.entries.find((v) => v.id === id); if (x) entryForm(x); break; }
      case "add-rec": recurringForm(); break;
      case "edit-rec": { const r = rec(); if (r) recurringForm(r); break; }
      case "pay": { const r = rec(); if (r) payForm(r); break; }
      case "toggle-rec": toggleRecurring(id); break;
      case "rec-menu": {
        const r = rec(); if (!r) break;
        openMenu(el, [
          { label: "History", icon: "clock", run: () => historySheet(r) },
          { label: "Edit", icon: "edit", run: () => recurringForm(r) },
          { label: r.active === false ? "Resume" : "Pause", icon: r.active === false ? "play" : "pause", run: () => toggleRecurring(r.id) },
          { label: "Delete", icon: "trash", danger: true, run: () => deleteRecurring(r.id) },
        ]);
        break;
      }
      case "settings": if (k) settingsSheet("set-planner", [k]); else settingsSheet(); break;
      case "account": accountDo(k); break;
      case "scene-menu": sceneMenu(el); break;
      case "top": topSheet(k); break;
      case "budgets": budgetSheet(); break;
      case "go-home": location.hash = "home"; break;
      case "edit-plan": planSheet(); break;
      case "plan-suggested": withUndo(() => { planOf().split = null; }, "Using the suggested split"); break;
      case "plan-budget": { const pl = planFor(monthOf(todayISO())), n = Math.round(pl.amounts.need + pl.amounts.want); if (n > 0) withUndo(() => { state.settings.budget = n; }, `Monthly budget set to ${W(n)}`); break; }
      case "add-acct": accountForm(null, false); break;
      case "add-goal": accountForm(null, true); break;
      case "edit-acct": { const a = acct(); if (a) accountForm(a); break; }
      case "fund": entryForm(null, { type: "transfer", to: id }); break;
      case "acct-activity": closeSheet(); showActivity({ account: id }); break;
      case "restore-acct": { const a = acct(); if (a) { a.archived = false; commit(); toast(`${a.name} restored`); } break; }
      case "person": showActivity({ person: k }); break;
      case "settle": {
        const p = people().find((x) => x.key === k);
        if (p && p.balance) entryForm(null, { type: p.balance > 0 ? "collected" : "repaid", person: p.name, amount: Math.abs(p.balance) });
        break;
      }
      case "lend": entryForm(null, { type: "lent" }); break;
      case "import": importSheet(); break;
      case "install": installApp(); break;
      case "export-menu": {
        const what = periodLabel(ui.insPeriod, ui.anchor);
        openMenu(el, [
          { label: `PDF report for ${what}`, icon: "download", run: () => runExport("pdf") },
          { label: `Excel workbook for ${what}`, icon: "download", run: () => runExport("xlsx") },
          { label: `CSV of entries for ${what}`, icon: "download", run: () => runExport("csv") },
        ]);
        break;
      }
      case "go-insights": if (location.hash === "#insights") route(); else location.hash = "insights"; break;
      case "go-health": ui.insPeriod = "month"; ui.anchor = todayISO(); openPage("insights", () => $(".health")?.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" })); break;
      case "go-subs": ui.recFilter = "subs"; ui.recQuery = ""; if (location.hash === "#recurring") route(); else location.hash = "recurring"; break;
      case "go-calendar": ui.actPeriod = "month"; ui.actView = "calendar"; ui.anchor = todayISO(); if (location.hash === "#activity") route(); else location.hash = "activity"; break;
      case "start-fresh": startFresh(ui.view === "life" ? "Sample data cleared. Anything you planned yourself stays" : "Sample data cleared. Add your first entry when you're ready"); break;
      case "hide-banner": ui.bannerHidden = true; renderBanner(); break;
      case "month-prev": setMonth(addMonths(ui.month, -1)); break;
      case "month-next": setMonth(addMonths(ui.month, 1)); break;
      case "month-now": setMonth(monthOf(todayISO())); break;
      case "act-type": ui.actType = k; if (k !== "all" && k !== "expense") ui.actCat = "all"; renderActivity(); break;
      case "act-cat": ui.actCat = ui.actCat === el.dataset.cat ? "all" : el.dataset.cat; if (ui.actCat !== "all" && ui.actType !== "expense") ui.actType = "all"; renderActivity(); break;
      case "act-period": ui.actPeriod = PERIODS[k] ? k : "month"; renderActivity(); break;
      case "act-view": ui.actView = k === "calendar" ? "calendar" : "list"; if (ui.actView === "calendar") ui.actPeriod = "month"; renderActivity(); break;
      case "cal-day": ui.anchor = el.dataset.d; ui.actPeriod = "day"; ui.actView = "list"; renderActivity(); break;
      case "ins-period": ui.insPeriod = ["week", "month", "year"].includes(k) ? k : "month"; renderInsights(); break;
      case "period-prev": case "period-next": ui.anchor = stepAnchor(el.dataset.p, ui.anchor, el.dataset.act === "period-next" ? 1 : -1); render(); break;
      case "period-now": ui.anchor = todayISO(); render(); break;
      case "go-method": showActivity({ method: k, period: ui.view === "insights" ? ui.insPeriod : "month" }); break;
      case "act-clear-acct": ui.actAccount = ""; renderActivity(); break;
      case "act-clear-person": ui.actPerson = ""; renderActivity(); break;
      case "clear-filters": Object.assign(ui, { actType: "all", actCat: "all", actQuery: "", actAccount: "", actPerson: "", actMethod: "", actTag: "" }); renderActivity(); break;
      case "rec-filter": ui.recFilter = el.dataset.f; renderRecurring(); break;
      case "clear-rec-filters": ui.recFilter = "all"; ui.recQuery = ""; renderRecurring(); break;
      case "go-cat": showActivity({ cat: el.dataset.cat, month: ui.view === "home" ? monthOf(todayISO()) : "", period: ui.view === "insights" ? ui.insPeriod : "month" }); break;
      case "add-cat": addCategory(); break;
      case "del-cat": removeCategory(el.dataset.cat); break;
      case "export-csv": saveFile(`kaizen-entries-${stamp()}.csv`, toCSV(), "text/csv"); break;
      case "backup": saveFile(`kaizen-backup-${stamp()}.json`, JSON.stringify({ app: "Kaizen", exported: new Date().toISOString(), ...state }, null, 2), "application/json"); break;
      case "erase": confirmBox(state.sample ? "Clear the sample data and start with an empty tracker?" : `Erase every entry, account and recurring item${acct.me ? ", here and on your other devices" : ""}? You can undo this for a few seconds afterwards.`, state.sample ? "Clear sample data" : "Erase everything", () => { startFresh(state.sample ? "Sample data cleared" : "Everything erased"); closeSheet(); }); break;
      default: break;
    }
  });
  $("#scrim").addEventListener("click", closeSheet);
  $("#sheet-card").addEventListener("submit", (e) => {
    e.preventDefault();
    if (sheetSubmit) { if (sheetSubmit() === false) return; }
    closeSheet();
  });
  document.addEventListener("submit", (e) => {
    if (e.target.id !== "quick-form") return;
    e.preventDefault();
    const input = $("#quick-input"), text = input.value.trim();
    if (!text) { input.focus(); return; }
    if (quickAdd(text) && matchMedia("(pointer: fine)").matches) $("#quick-input")?.focus({ preventScroll: true }); // ready for the next one
  });
  document.addEventListener("input", (e) => {
    if (e.target.id === "quick-input") {
      const q = parseQuick(e.target.value), out = $("#quick-preview");
      if (out) out.textContent = !e.target.value.trim() ? QUICK_HELP : q.amount ? `${quickSummary(q)}${TYPES[q.type].person && !q.person ? ". Add who it's with." : ""}` : "Add an amount, like ₹250.";
    }
    if (e.target.id === "act-search") { ui.actQuery = e.target.value; renderActList(); }
    else if (e.target.id === "rec-search") { ui.recQuery = e.target.value; renderRecList(); }
  });
  document.addEventListener("change", (e) => {
    if (e.target.id === "act-sort") { ui.actSort = e.target.value; renderActList(); }
    else if (e.target.id === "act-method") { ui.actMethod = e.target.value; renderActivity(); }
    else if (e.target.id === "rec-sort") { ui.recSort = e.target.value; renderRecList(); }
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") { if (menuEl) { closeMenu(); return; } if (!$("#sheet").hidden) { closeSheet(); return; } }
    if (!$("#sheet").hidden) {
      if (e.key === "Tab") {
        const f = $$("#sheet-card button, #sheet-card input, #sheet-card select, #sheet-card textarea").filter((x) => !x.disabled && x.getClientRects().length && !(x.type === "radio" && !x.checked));
        if (!f.length) return;
        const first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
      return;
    }
    if (e.metaKey || e.ctrlKey || e.altKey || e.target.closest?.("input, textarea, select, [contenteditable]")) return;
    if (e.key === "n" || e.key === "N") { e.preventDefault(); $("#add-btn").click(); }
    else if (e.key === "/") { const s = $(".view:not([hidden]) input[type=search]"); if (s) { e.preventDefault(); s.focus(); } }
  });
  // A button's hint stays away once it's pressed, until the pointer leaves. A finger's hint, on a chart, stays until the next tap or scroll.
  let pressed = null;
  document.addEventListener("pointerdown", (e) => { const t = e.target.closest?.("[data-tip]"); pressed = t?.matches("button, a") ? t : null; if (pressed || !t) hideTip(); });
  document.addEventListener("pointerover", (e) => { const t = e.target.closest?.("[data-tip]"); if (t && t !== pressed) showTip(t); });
  document.addEventListener("pointerout", (e) => { const t = e.target.closest?.("[data-tip]"); if (t && !t.contains(e.relatedTarget)) { if (e.pointerType !== "touch") hideTip(); pressed = null; } });
  document.addEventListener("focusin", (e) => { const t = e.target.closest?.("[data-tip]"); if (t && t !== pressed) showTip(t); else hideTip(); });

  /* ================= start ================= */
  $$("[data-icon]").forEach((el) => { const s = svg(el.dataset.icon); if (el.tagName === "I") el.outerHTML = s; else el.innerHTML = s; });
  applyTheme();
  paintHideBtn();
  route();
  setSync("local");
  if (acct.gen) initLogin().then(runAuto); else { runAuto(); initLogin(); }
  initCloud();
  syncReminders().then(checkReminders);
