  /* ================= select many, fix all like this ================= */
  ui.selMode = false;
  ui.sel = new Set();
  let selLast = "";

  function selBarHTML() {
    const n = ui.sel.size, shown = activityList().length;
    return `<div class="selbar-in" role="toolbar" aria-label="Selected entries">
      <span class="sel-count" aria-live="polite"><b>${n}</b> selected</span>
      <button type="button" class="btn small" data-act="sel-all">${n && n >= shown ? "Clear" : `Select all ${shown}`}</button>
      <span class="spacer"></span>
      <button type="button" class="btn small" data-act="sel-edit"${n ? "" : " disabled"}>${svg("edit")}Edit</button>
      <button type="button" class="btn small danger" data-act="sel-del"${n ? "" : " disabled"}>${svg("trash")}Delete</button>
      <button type="button" class="btn small primary" data-act="sel-done">Done</button>
    </div>`;
  }
  function renderSelBar() {
    let bar = $("#selbar");
    const on = ui.selMode && ui.view === "activity";
    if (!on) { if (bar) bar.remove(); document.body.classList.remove("selecting"); return; }
    if (!bar) { bar = document.createElement("div"); bar.id = "selbar"; bar.className = "selbar"; document.body.appendChild(bar); }
    bar.innerHTML = selBarHTML();
    document.body.classList.add("selecting");
  }
  function setSelMode(on) {
    ui.selMode = on; ui.sel.clear(); selLast = "";
    if (on && ui.actView === "calendar") ui.actView = "list";
    renderActivity();
  }
  function selEntries() { return state.entries.filter((e) => ui.sel.has(e.id)); }

  function bulkSheet() {
    const list = selEntries(); if (!list.length) return;
    const kinds = new Set(list.map((e) => TYPES[e.type].cat).filter(Boolean));
    const catOpts = [["", "Keep as they are"], ...state.categories.filter((c) => kinds.has(c.kind)).map((c) => [c.id, kinds.size > 1 ? `${c.name} (${c.kind === "income" ? "income" : "spending"})` : c.name])];
    const live = state.accounts.filter((a) => !a.archived);
    openSheet({
      title: `Edit ${plural(list.length, "entry", "entries")}`,
      body: `<p class="sheet-intro">Change only what you pick. Everything left on “Keep” stays as it is.</p>
        ${kinds.size ? `<label class="field"><span class="lab">Category</span>${select("b-cat", catOpts, "")}</label>` : ""}
        <div class="grid2">
          <label class="field"><span class="lab">Account</span>${select("b-acct", [["", "Keep as they are"], ...acctOptions(live)], "")}</label>
          <label class="field"><span class="lab">Paid with or received by</span>${select("b-method", [["", "Keep as they are"], ...methodChoices()], "")}</label>
        </div>
        <label class="field"><span class="lab">Add tags</span><input class="input" id="b-tags" maxlength="120" placeholder="e.g. goa-trip" autocomplete="off"></label>
        <label class="field"><span class="lab">Remove tags</span><input class="input" id="b-untag" maxlength="120" placeholder="e.g. work" autocomplete="off"></label>
        ${list.some((e) => e.type === "transfer") ? `<p class="hint">Transfers don't have a category or payment method, so those changes skip them.</p>` : ""}`,
      foot: FOOT_ADD("Apply changes"),
      onSubmit() {
        const cat = val("b-cat"), acct = val("b-acct"), method = val("b-method"), add = cleanTags(val("b-tags")), drop = cleanTags(val("b-untag"));
        if (!cat && !acct && !method && !add.length && !drop.length) { closeSheet(); return; }
        const kind = cat ? state.categories.find((c) => c.id === cat)?.kind : "";
        const plan = (e) => {
          const x = { ...e, tags: [...(e.tags || [])] };
          if (cat && TYPES[e.type].cat === kind) x.category = cat;
          if (acct && !(e.type === "transfer" && e.to === acct)) x.account = acct;
          if (method && e.type !== "transfer") x.method = method;
          if (add.length || drop.length) x.tags = cleanTags([...x.tags.filter((t) => !drop.includes(t)), ...add]);
          return x;
        };
        const updates = selEntries().map((e) => [e, plan(e)]).filter(([e, x]) => JSON.stringify(e) !== JSON.stringify(x));
        if (!updates.length) { toast("Nothing needed changing"); return; }
        withUndo(() => { for (const [e, x] of updates) Object.assign(e, x); }, `${plural(updates.length, "entry", "entries")} updated`);
        ui.sel.clear(); renderSelBar();
      },
    });
  }
  function bulkDelete() {
    const ids = new Set(ui.sel); if (!ids.size) return;
    withUndo(() => {
      state.entries = state.entries.filter((x) => !ids.has(x.id));
      for (const r of state.recurring) for (const [k, v] of Object.entries(r.paid)) if (ids.has(v)) delete r.paid[k];
    }, `${plural(ids.size, "entry", "entries")} deleted`);
    ui.sel.clear(); renderSelBar();
  }

  /* After a category is changed on one entry, offer to change the others with the same name. */
  function offerFixAll(e, oldCat) {
    const kind = TYPES[e.type].cat, name = e.title.trim().toLowerCase();
    if (!kind || !name || oldCat === e.category) return false;
    const others = state.entries.filter((x) => x.id !== e.id && TYPES[x.type].cat === kind && x.title.trim().toLowerCase() === name && x.category !== e.category);
    if (!others.length) return false;
    const to = catById(e.category, kind).name;
    toast(`Saved. ${plural(others.length, `other “${e.title}” entry`, `other “${e.title}” entries`)} ${others.length === 1 ? "isn't" : "aren't"} in ${to}`, {
      action: { label: `Move ${others.length === 1 ? "it" : `all ${others.length}`}`, run: () => withUndo(() => { const ids = new Set(others.map((x) => x.id)); for (const x of state.entries) if (ids.has(x.id)) x.category = e.category; }, `${plural(others.length, "entry", "entries")} moved to ${to}`) },
    });
    return true;
  }

  document.addEventListener("click", (ev) => {
    const el = ev.target.closest("[data-act]"); if (!el) return;
    switch (el.dataset.act) {
      case "sel-mode": setSelMode(!ui.selMode); break;
      case "sel-done": setSelMode(false); break;
      case "sel-toggle": {
        const id = el.dataset.id;
        const order = $$("#act-list [data-act=sel-toggle]").map((b) => b.dataset.id);
        if (ev.shiftKey && selLast && order.includes(selLast)) {
          const [a, b] = [order.indexOf(selLast), order.indexOf(id)].sort((x, y) => x - y);
          for (const x of order.slice(a, b + 1)) ui.sel.add(x);
        } else if (ui.sel.has(id)) ui.sel.delete(id); else ui.sel.add(id);
        selLast = id;
        const pick = ui.sel.has(id);
        for (const b of $$("#act-list [data-act=sel-toggle]")) { const on = ui.sel.has(b.dataset.id); b.classList.toggle("picked", on); b.setAttribute("aria-pressed", String(on)); }
        renderSelBar();
        if (!pick && !ui.sel.size) selLast = "";
        break;
      }
      case "sel-all": {
        const all = activityList().map((e) => e.id);
        if (ui.sel.size >= all.length) ui.sel.clear(); else all.forEach((x) => ui.sel.add(x));
        renderActList(); renderSelBar();
        break;
      }
      case "sel-edit": bulkSheet(); break;
      case "sel-del": bulkDelete(); break;
      default: break;
    }
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && ui.selMode && $("#sheet").hidden && !menuEl) setSelMode(false); });
