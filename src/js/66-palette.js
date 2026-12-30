  /* ================= quick search (Ctrl+K) ================= */
  /* One box for everything: jump to a page, run an action, find an entry, or type a new one. */
  let pal = null;

  /* Opens Today with the cursor in the box. */
  function tellDay() { openPage("life", () => $("#life-text")?.focus()); }

  function palActions() {
    const go = (h) => () => { if (location.hash === "#" + h) route(); else location.hash = h; };
    const A = [
      { label: "Add an expense", icon: "plus", keys: "new add spend expense", run: () => entryForm(null, { type: "expense" }) },
      { label: "Add income", icon: "plus", keys: "new add salary income earn", run: () => entryForm(null, { type: "income" }) },
      { label: "Move money between accounts", icon: "swap", keys: "transfer move", run: () => entryForm(null, { type: "transfer" }) },
      { label: "Split a bill", icon: "person", keys: "split share friends dinner", run: () => entryForm(null, { type: "expense", split: true }) },
      { label: "Lend money to someone", icon: "person", keys: "lend lent loan owe", run: () => entryForm(null, { type: "lent" }) },
      { label: "Add a recurring bill or income", icon: "repeat", keys: "recurring bill subscription rent salary", run: () => recurringForm() },
      { label: "Add an account", icon: "wallet", keys: "account bank card cash wallet", run: () => accountForm(null, false) },
      { label: "Add a savings goal", icon: "target", keys: "goal save saving", run: () => accountForm(null, true) },
      { label: "Edit budgets", icon: "target", keys: "budget limit", run: () => budgetSheet() },
      { label: "Move money between budgets", icon: "swap", keys: "budget category transfer move cover", run: () => moveSheet() },
      { label: "Update what's in your bank", icon: "bank", keys: "balance bank account cash wallet safe to spend", run: () => balanceSheet() },
      ...["light", "dark", "night"].filter((m) => m !== effMode()).map((m) => ({ label: `Switch to ${m} mode`, icon: MODES[m][1], keys: `${m} mode theme look`, run: () => smooth(() => setLook.mode(m)) })),
      ...Object.entries(THEMES).filter(([id]) => id !== state.settings.ui).map(([id, name]) => ({ label: `Switch to the ${name} theme`, icon: "sliders", keys: `theme look design dashboard switch ${id} original orange emberwell`, run: () => smooth(() => setLook.ui(id)) })),
      { label: "Edit your money plan", icon: "plan", keys: "plan planner split invest save income salary needs wants 50/30/20", run: () => planSheet() },
      { label: "Add an investment", icon: "trend", keys: "invest investment sip mutual fund stock fd rd deposit ppf gold portfolio", run: () => holdingForm() },
      { label: "Add a loan", icon: "coins", keys: "loan borrow emi against fd mutual fund pledge overdraft", run: () => loanForm() },
      { label: "Ask Claude about my money", icon: "spark2", keys: "ai claude ask chat advice assistant", run: () => { if (!state.settings.ai) { settingsSheet(); return; } openPage("invest", () => $("#ai-input")?.focus()); } },
      { label: "Import or export in Settings", icon: "gear", keys: "import export csv excel pdf report statement bank upload download backup", run: () => openDataSettings() },
      { label: hideMoney ? "Show amounts" : "Hide amounts", icon: hideMoney ? "eye" : "eye-off", keys: "hide show privacy amounts blur", run: () => toggleHide() },
      ...(isKaizen() || !inClaude ? [{ label: isKaizen() ? "Scenery and music" : "Music", icon: isKaizen() ? "image" : "music", keys: `${isKaizen() ? "scenery landscape picture film video " : ""}song playing music youtube apple listenbrainz last.fm lastfm connect top banner`, run: () => topSheet() }] : []),
      { label: "Settings and themes", icon: "gear", keys: "settings theme dark light currency appearance", run: () => settingsSheet() },
      { label: "Planner cards, targets and habits", icon: "sliders", keys: "settings edit planner cards order clock sleep water reading repeating supplements doctor food notes", run: () => settingsSheet("set-planner") },
      { group: "Money", label: "Go to Overview", icon: "grid", keys: "money home overview safe to spend cash flow payday page", run: go("home") },
      { group: "Money", label: "Go to Activity", icon: "list", keys: "money activity entries page", run: go("activity") },
      { group: "Money", label: "Go to Bills", icon: "repeat", keys: "money recurring bills regulars subscriptions page", run: go("recurring") },
      { group: "Money", label: "Go to Wallet", icon: "wallet", keys: "money wallet accounts goals debts net worth people page", run: go("wallet") },
      { group: "Money", label: "Go to Budgets", icon: "plan", keys: "money budgets plan planner split invest save page", run: go("plan") },
      { group: "Money", label: "Go to Invest", icon: "trend", keys: "money invest investments portfolio sip page", run: go("invest") },
      { group: "Money", label: "Go to Reports", icon: "chart", keys: "money insights charts reports highlights page", run: go("insights") },
      { group: "Life", label: "Tell me your day", icon: "mic", keys: "life planner brain dump type voice sort week", run: tellDay },
      { group: "Life", label: "Add to my day", icon: "calendar", keys: "life planner event task todo habit appointment", run: () => itemForm(null, todayISO()) },
      { group: "Life", label: "Add a life goal", icon: "target", keys: "life planner goals year brief wheel", run: () => goalForm() },
      { group: "Life", label: "Go to Today", icon: "sun", keys: "life planner today day habits sleep water page", run: go("life") },
      { group: "Life", label: "Go to My week", icon: "calendar", keys: "life planner week calendar page", run: go("life/week") },
      { group: "Life", label: "Go to People", icon: "people", keys: "life planner people friends family contact called texted met page", run: go("life/people") },
      { group: "Life", label: "Go to Goals", icon: "target", keys: "life planner goals year steps want page", run: go("life/goals") },
    ];
    if (canSignIn()) A.splice(A.findIndex((x) => x.group), 0, ...(acct.me
      ? [{ label: "Account and signing out", icon: "person", keys: "account login id password sign out log out sync devices recovery", run: openAccount }]
      : [{ label: "Sign in", icon: "person", keys: "account login log in id password sync devices", run: () => signInSheet() }, { label: "Create an account", icon: "person", keys: "account sign up register login id password sync devices", run: signUpSheet }]));
    if (typeof yearReview === "function") A.splice(9, 0, { label: "Your year in review", icon: "spark", keys: "year review wrapped recap summary", run: () => yearReview() });
    return A;
  }
  const palHas = (hay, words) => words.every((w) => hay.includes(w));
  function palResults(q) {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean), out = [];
    const quick = q.trim() ? parseQuick(q) : null;
    if (quick && quick.amount > 0 && /\d/.test(q)) out.push({ group: "Add", label: `Add ${quickSummary(quick)}`, icon: "plus", run: () => quickAdd(q) });
    const acts = palActions().filter((a) => !words.length || palHas(`${a.label} ${a.keys}`.toLowerCase(), words));
    if (ui.view === "life") acts.sort((a, b) => (b.group === "Life") - (a.group === "Life")); // the part you're in comes first
    out.push(...acts.slice(0, words.length ? 6 : 8).map((a) => ({ group: "Actions", ...a })));
    if (!words.length) return out;
    const tags = allTags().filter((t) => palHas("#" + t, words.map((w) => w.replace(/^#/, "")))).slice(0, 3);
    for (const t of tags) out.push({ group: "Show", label: `Entries tagged #${t}`, icon: "list", run: () => { showActivity({ period: "all" }); ui.actTag = t; renderActivity(); } });
    for (const c of state.categories.filter((c) => palHas(c.name.toLowerCase(), words)).slice(0, 3)) out.push({ group: "Show", label: `${c.name} this month`, icon: c.icon, color: c.color, run: () => showActivity({ cat: c.id }) });
    for (const p of people().filter((p) => palHas(p.name.toLowerCase(), words)).slice(0, 3)) out.push({ group: "Show", label: `Everything with ${p.name}`, icon: "person", sub: p.balance ? (p.balance > 0 ? `Owes you ${money(p.balance)}` : `You owe ${money(-p.balance)}`) : "Settled", run: () => showActivity({ person: p.key }) });
    for (const a of state.accounts.filter((a) => palHas(a.name.toLowerCase(), words)).slice(0, 3)) out.push({ group: "Show", label: `${a.name} activity`, icon: ACCT[a.type].icon, run: () => showActivity({ account: a.id }) });
    const hits = state.entries.filter((e) => palHas(`${searchText(e)} ${e.amount}`, words.map((w) => w.toLowerCase()))).sort(byNewest).slice(0, 8);
    for (const e of hits) {
      const v = entryVisual(e), a = entryAmount(e);
      out.push({ group: "Entries", label: entryTitle(e), sub: `${fDate(e.date)} · ${TYPES[e.type].cat ? catById(e.category, TYPES[e.type].cat).name : TYPES[e.type].label}`, icon: v.icon, color: v.color, right: a.text, run: () => entryForm(e) });
    }
    return out;
  }
  function palRender() {
    const q = $("#pal-q").value, list = $("#pal-list");
    pal.items = palResults(q);
    pal.i = Math.min(pal.i, Math.max(0, pal.items.length - 1));
    if (!pal.items.length) { list.innerHTML = `<li class="pal-empty">Nothing matches “${esc(q)}”. Try a name, an amount or a #tag, or type a new entry like “Lunch 250”.</li>`; $("#pal-q").removeAttribute("aria-activedescendant"); return; }
    let group = "";
    list.innerHTML = pal.items.map((r, i) => {
      const head = r.group !== group ? `<li class="pal-group" role="presentation">${esc((group = r.group))}</li>` : "";
      return `${head}<li class="pal-opt" role="option" id="pal-o${i}" data-i="${i}" aria-selected="${i === pal.i}"><span class="pal-ico"${r.color ? ` style="--c:${r.color}"` : ""}>${svg(r.icon || "search")}</span><span class="min0"><span class="pal-label">${esc(r.label)}</span>${r.sub ? `<span class="pal-sub">${esc(r.sub)}</span>` : ""}</span>${r.right ? `<span class="pal-right">${esc(r.right)}</span>` : ""}</li>`;
    }).join("");
    $("#pal-q").setAttribute("aria-activedescendant", "pal-o" + pal.i);
  }
  function palMove(d) {
    if (!pal.items.length) return;
    pal.i = (pal.i + d + pal.items.length) % pal.items.length;
    for (const o of $$("#pal-list .pal-opt")) o.setAttribute("aria-selected", String(Number(o.dataset.i) === pal.i));
    $("#pal-q").setAttribute("aria-activedescendant", "pal-o" + pal.i);
    $(`#pal-o${pal.i}`)?.scrollIntoView({ block: "nearest" });
  }
  function palRun(i) { const r = pal?.items[i]; if (!r) return; closePalette(); r.run(); }
  function openPalette(prefill = "") {
    if (pal) { $("#pal-q").focus(); return; }
    closeMenu(); hideTip(); $("#palette")?.remove();
    pal = { i: 0, items: [], back: document.activeElement };
    const el = document.createElement("div");
    el.id = "palette";
    el.innerHTML = `<div class="pal-scrim" data-pal-close></div>
      <div class="pal" role="dialog" aria-modal="true" aria-label="Quick search">
        <div class="pal-in">${svg("search")}<input id="pal-q" type="text" role="combobox" aria-expanded="true" aria-controls="pal-list" aria-autocomplete="list" autocomplete="off" spellcheck="false" placeholder="Search, jump to a page, or type “Lunch 250”" value="${esc(prefill)}"><kbd>Esc</kbd></div>
        <ul class="pal-list" id="pal-list" role="listbox" aria-label="Results"></ul>
        <p class="pal-foot"><span><kbd>↑</kbd><kbd>↓</kbd> move</span><span><kbd>Enter</kbd> open</span><span><kbd>Esc</kbd> close</span></p>
      </div>`;
    document.body.appendChild(el);
    document.body.classList.add("locked");
    syncInert();
    const input = $("#pal-q");
    input.addEventListener("input", () => { pal.i = 0; palRender(); });
    input.addEventListener("keydown", (e) => {
      if (e.key === "ArrowDown") { e.preventDefault(); palMove(1); }
      else if (e.key === "ArrowUp") { e.preventDefault(); palMove(-1); }
      else if (e.key === "Enter") { e.preventDefault(); palRun(pal.i); }
      else if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); closePalette(true); }
      else if (e.key === "Tab") e.preventDefault();
    });
    el.addEventListener("click", (e) => {
      if (e.target.closest("[data-pal-close]")) { closePalette(true); return; }
      const o = e.target.closest(".pal-opt"); if (o) palRun(Number(o.dataset.i));
    });
    el.addEventListener("pointermove", (e) => {
      const o = e.target.closest(".pal-opt"); if (!o || Number(o.dataset.i) === pal.i) return;
      pal.i = Number(o.dataset.i);
      for (const x of $$("#pal-list .pal-opt")) x.setAttribute("aria-selected", String(x === o));
      input.setAttribute("aria-activedescendant", o.id);
    });
    palRender();
    input.focus(); input.select();
  }
  function closePalette(restore = false) {
    if (!pal) return;
    const back = pal.back;
    fadeAway($("#palette")); pal = null;
    syncInert();
    if ($("#sheet").hidden) document.body.classList.remove("locked");
    if (restore && back && document.contains(back)) back.focus({ preventScroll: true });
  }
  document.addEventListener("keydown", (e) => {
    if ((e.metaKey || e.ctrlKey) && !e.altKey && (e.key === "k" || e.key === "K")) {
      if (!$("#sheet").hidden) return;
      e.preventDefault();
      if (pal) closePalette(true); else openPalette();
    }
  });
  document.addEventListener("click", (e) => { if (e.target.closest("[data-act=palette]")) openPalette(); });
