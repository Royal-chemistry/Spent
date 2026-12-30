  /* ================= sheets ================= */
  let sheetSubmit = null, sheetDelete = null, sheetAct = null, sheetClose = null, sheetBack = null, lastFocus = null;
  /* Listeners a sheet adds to the shared form. They're removed when the sheet closes or another opens,
     so an earlier sheet can never react to a later one. */
  let sheetListeners = [];
  function dropSheetListeners() { const card = $("#sheet-card"); for (const [t, f, o] of sheetListeners) card.removeEventListener(t, f, o); sheetListeners = []; }
  function openSheet({ title, body, foot, onSubmit = null, onDelete = null, onMount = null, onAct = null, onClose = null }) {
    closeMenu();
    $("#sheet-card > .set-nav")?.remove();
    if ($("#sheet").hidden) lastFocus = document.activeElement;
    $("#sheet-title").textContent = title;
    $("#sheet-body").innerHTML = body;
    $("#sheet-foot").innerHTML = foot || "";
    $("#sheet-foot").hidden = !foot;
    sheetSubmit = onSubmit; sheetDelete = onDelete; sheetAct = onAct; sheetClose = onClose;
    $("#scrim").hidden = false; $("#sheet").hidden = false;
    restBand();
    syncInert();
    document.body.classList.add("locked");
    $("#sheet-body").scrollTop = 0;
    dropSheetListeners();
    const card = $("#sheet-card");
    const scope = { addEventListener: (t, f, o) => { card.addEventListener(t, f, o); sheetListeners.push([t, f, o]); }, querySelector: (q) => card.querySelector(q), querySelectorAll: (q) => card.querySelectorAll(q) };
    if (onMount) onMount(scope);
    setTimeout(() => {
      if ($("#sheet-body").contains(document.activeElement)) return; // someone was quicker, and may be typing a password by now
      const f = $("#sheet-card [autofocus]") || $("#sheet-body input, #sheet-body select, #sheet-body button"); f?.focus({ preventScroll: true });
    }, 40);
  }
  function closeSheet() {
    if ($("#sheet").hidden) return;
    if (sheetBack) { const after = sheetClose, back = sheetBack; sheetClose = sheetBack = null; after?.(); back(); return; } // it was opened from Settings
    $("#sheet").hidden = true; $("#scrim").hidden = true;
    syncInert();
    document.body.classList.remove("locked");
    setTimeout(() => { // it fades away before it's emptied
      if (!$("#sheet").hidden) return;
      $("#sheet-card > .set-nav")?.remove();
      $("#sheet-body").innerHTML = ""; $("#sheet-foot").innerHTML = "";
      restBand();
    }, reduced ? 0 : 240);
    const after = sheetClose;
    sheetSubmit = sheetDelete = sheetAct = sheetClose = null;
    dropSheetListeners();
    if (lastFocus && document.contains(lastFocus)) lastFocus.focus({ preventScroll: true });
    after?.();
  }
  function showErr(id, msg) { const el = document.getElementById(id); if (!el) return; el.textContent = msg; el.hidden = !msg; }
  const val = (id) => (document.getElementById(id)?.value ?? "").trim();
  const stop = (id) => { document.getElementById(id)?.focus(); return false; };
  function parseSigned(v) { const n = parseAmount(v); return /^\s*[-−(]/.test(String(v ?? "")) ? -n : n; }
  const FOOT_ADD = (label) => `<button type="button" class="btn" data-sheet-close>Cancel</button><button type="submit" class="btn primary">${label}</button>`;
  const FOOT_EDIT = (del = `${svg("trash")}Delete`) => `<button type="button" class="btn danger" data-sheet-del>${del}</button><span class="spacer"></span><button type="button" class="btn" data-sheet-close>Cancel</button><button type="submit" class="btn primary">Save</button>`;

  function categoryPicker(sel, kind) {
    return `<fieldset class="field"><legend class="lab">Category</legend><div class="catpick">${state.categories.filter((c) => c.kind === kind).map((c) => `<label><input type="radio" name="category" value="${esc(c.id)}"${c.id === sel ? " checked" : ""}><span class="opt"><span class="ico" style="--c:${c.color}">${svg(c.icon)}</span>${esc(c.name)}</span></label>`).join("")}</div><p class="hint cat-hint" id="cat-hint" hidden></p></fieldset>`;
  }
  const select = (id, list, sel, extra = "") => `<span class="select-wrap full"><select id="${esc(id)}" class="select"${extra}>${opts(list, sel)}</select>${svg("down")}</span>`;
  const acctOptions = (pool) => pool.map((a) => [a.id, a.type === "goal" ? `${a.name} (goal)` : a.name]);

  /* ---------- an entry of any type ---------- */
  function entryForm(item = null, preset = {}) {
    const d = item
      ? { type: item.type, amount: String(item.cur ? item.orig : item.amount), title: item.title, category: item.category, date: item.date, account: item.account, to: item.to, person: item.person, note: item.note, method: item.method, due: item.due, cur: item.cur || "", rate: item.cur ? String(item.rate) : "", tags: (item.tags || []).join(", ") }
      : { type: TYPES[preset.type] ? preset.type : "expense", amount: preset.amount ? String(preset.amount) : "", cur: preset.cur && preset.cur !== state.settings.currency ? preset.cur : "", rate: preset.cur && state.settings.rates?.[preset.cur] ? String(state.settings.rates[preset.cur]) : "", title: preset.title || "", category: preset.category || "", date: preset.date || todayISO(), account: preset.account || "", to: preset.to || "", person: preset.person || "", note: "", method: preset.method || "", due: "", tags: cleanTags(preset.tags).join(", "), split: !!(preset.split || preset.splitWith), splitWith: (preset.splitWith || "").trim() };
    let methodTouched = !!(item || preset.method), catTouched = !!(item || preset.category), catTimer = 0, quickTitle = "";
    const pool = () => state.accounts.filter((a) => !a.archived || a.id === d.account || a.id === d.to);
    const fix = () => { // keep the draft valid for its type
      const T = TYPES[d.type], list = pool();
      if (!list.some((a) => a.id === d.account)) d.account = (list.find((a) => a.id === ui.lastAccount) || list.find((a) => a.type !== "goal" && a.id !== d.to) || list[0] || {}).id || "";
      if (T.cat && !state.categories.some((c) => c.id === d.category && c.kind === T.cat)) {
        d.category = (state.categories.find((c) => c.id === ui.lastCat[T.cat] && c.kind === T.cat) || state.categories.find((c) => c.kind === T.cat)).id;
      }
      if (d.type === "transfer" && (d.to === d.account || !list.some((a) => a.id === d.to))) d.to = (list.find((a) => a.id !== d.account) || {}).id || "";
      if (d.type !== "transfer" && (!methodTouched || !METHODS[d.method])) d.method = methodFor(acctById(d.account)?.type, state.settings.currency);
    };
    const read = () => { // pull what's been typed back into the draft
      const get = (id, key) => { const el = document.getElementById(id); if (el) d[key] = el.value; };
      get("f-amount", "amount"); get("f-title", "title"); get("f-date", "date"); get("f-note", "note"); get("f-account", "account"); get("f-to", "to"); get("f-person", "person"); get("f-method", "method"); get("f-due", "due"); get("f-rate", "rate"); get("f-tags", "tags"); get("f-split-with", "splitWith");
      const sp = document.getElementById("f-split"); if (sp) d.split = sp.checked;
      const cs = document.getElementById("f-cur"); if (cs) d.cur = cs.value === state.settings.currency ? "" : cs.value;
      const c = $("#sheet-card input[name=category]:checked");
      if (c) d.category = c.value;
    };
    const body = () => {
      const T = TYPES[d.type], list = acctOptions(pool());
      return `
        ${item ? `<p class="hint again">Happened again? <button type="button" class="linkish" data-act="again" data-id="${esc(item.id)}">Add a copy dated today</button></p>` : ""}
        ${item ? "" : `<div class="field"><div class="quick-in"><label class="quick-field"><span class="sr">Type the entry</span>${svg("spark")}<input id="f-quick" maxlength="160" placeholder="Or type it: “Lent ₹500 to Sam yesterday”" autocomplete="off" aria-describedby="e-quick"></label><button type="button" class="btn" data-act="sheet" data-k="fill">Fill in</button></div><p class="hint" id="e-quick"></p></div>`}
        <div class="field"><div class="typepick" role="group" aria-label="Type of entry">${Object.entries(TYPES).map(([k, x]) => `<button type="button" class="chip" data-act="sheet" data-k="${k}" aria-pressed="${d.type === k}">${x.label}</button>`).join("")}</div><p class="hint">${TYPE_HINT[d.type]}</p></div>
        <div class="field"><div class="amount-row"><label class="amount-field" for="f-amount"><span class="sym" id="f-sym">${esc(symbolFor(d.cur || state.settings.currency))}</span><input id="f-amount" inputmode="decimal" autocomplete="off" placeholder="0" value="${esc(d.amount)}" aria-label="Amount" aria-describedby="e-amount fx-out"${item ? "" : " autofocus"}></label>
          <span class="select-wrap cur-pick"><select id="f-cur" class="select" aria-label="Currency of this amount">${opts(CURRENCIES.map((c) => [c, c]), d.cur || state.settings.currency)}</select>${svg("down")}</span></div>
          <div class="fx" id="fx-row"${d.cur ? "" : " hidden"}><label class="fx-rate"><span>1 <b id="fx-code">${esc(d.cur || "")}</b> =</span><input class="input" id="f-rate" inputmode="decimal" value="${esc(d.rate)}" placeholder="Rate" aria-label="Exchange rate" aria-describedby="e-rate"><span>${esc(state.settings.currency)}</span></label><span class="fx-out" id="fx-out" aria-live="polite">${esc(fxText(d))}</span></div>
          <p class="err" id="e-rate" hidden></p><p class="err" id="e-amount" hidden></p></div>
        ${!item && d.type === "expense" ? splitBox(d) : ""}
        ${T.person ? `<label class="field"><span class="lab">${T.person}</span><input class="input" id="f-person" maxlength="40" list="people-list" placeholder="Their name" value="${esc(d.person)}" autocomplete="off" aria-describedby="e-person"><datalist id="people-list">${people().map((p) => `<option value="${esc(p.name)}"></option>`).join("")}</datalist><span class="err" id="e-person" hidden></span></label>` : ""}
        <label class="field"><span class="lab">${d.type === "transfer" ? "Label" : "What for?"} <span class="opt-lab">(optional)</span></span><input class="input" id="f-title" maxlength="80" placeholder="${TYPE_EG[d.type]}" value="${esc(d.title)}" autocomplete="off"></label>
        ${T.cat ? categoryPicker(d.category, T.cat) : ""}
        <div class="grid2">
          <label class="field"><span class="lab">${T.verb}</span>${select("f-account", list, d.account)}</label>
          ${d.type === "transfer" ? `<label class="field"><span class="lab">To</span>${select("f-to", list, d.to, ' aria-describedby="e-to"')}<span class="err" id="e-to" hidden></span></label>` : `<label class="field"><span class="lab">${IN_TYPES.has(d.type) ? "Received by" : "Paid with"}</span>${select("f-method", methodChoices(), d.method)}</label>`}
          <label class="field"><span class="lab">Date</span><input class="input" type="date" id="f-date" value="${esc(d.date)}" aria-describedby="e-date"><span class="err" id="e-date" hidden></span></label>
          ${d.type === "lent" || d.type === "borrowed" ? `<label class="field"><span class="lab">${d.type === "lent" ? "They'll pay back by" : "You'll pay back by"} <span class="opt-lab">(optional)</span></span><input class="input" type="date" id="f-due" value="${esc(d.due)}" aria-describedby="e-due"><span class="err" id="e-due" hidden></span></label>` : ""}
          <label class="field"><span class="lab">Note <span class="opt-lab">(optional)</span></span><input class="input" id="f-note" maxlength="140" value="${esc(d.note)}" autocomplete="off"></label>
        </div>
        ${tagsField(d.tags)}
        ${item?.recurringId && state.recurring.some((r) => r.id === item.recurringId) ? `<p class="hint">This entry belongs to a recurring item. Deleting it marks that cycle as not done.</p>` : ""}`;
    };
    fix();
    openSheet({
      title: item ? "Edit entry" : "Add entry",
      body: body(),
      foot: item ? FOOT_EDIT() : FOOT_ADD("Add entry"),
      onAct(k) {
        if (k === "fill") {
          const text = val("f-quick");
          read();
          const q = parseQuick(text);
          if (!text || (!q.amount && !q.title && !q.person)) { const h = $("#e-quick"); if (h) h.textContent = "Type something like “Spent ₹250 on food today” first."; $("#f-quick")?.focus(); return; }
          Object.assign(d, { type: q.type, date: q.date });
          if (q.amount) d.amount = String(q.amount);
          if (q.title || (quickTitle && d.title === quickTitle)) d.title = q.title || ""; // a second fill replaces what the first one wrote
          quickTitle = q.title || "";
          if (q.category) { d.category = q.category; catTouched = true; }
          if (q.account) d.account = q.account;
          if (q.to) d.to = q.to;
          if (q.person) d.person = q.person;
          if (q.method) { d.method = q.method; methodTouched = true; }
          if (q.tags?.length) d.tags = cleanTags([...cleanTags(d.tags), ...q.tags]).join(", ");
          if (q.splitWith && q.type === "expense") { d.split = true; d.splitWith = splitNames(q.splitWith).join(", "); }
          fix();
          $("#sheet-body").innerHTML = body();
          $("#f-quick").value = text;
          $("#e-quick").textContent = `Filled in: ${quickSummary(q) || TYPES[q.type].label}. Check it, then add.`;
          $("#f-amount")?.focus();
          return;
        }
        if (k.startsWith("tag:")) { addTagToField(k.slice(4)); return; }
        if (!TYPES[k]) return;
        read(); d.type = k; fix();
        $("#sheet-body").innerHTML = body();
        $(`#sheet-body [data-k="${k}"]`)?.focus();
      },
      onSubmit() {
        read();
        const T = TYPES[d.type], person = d.person.trim();
        const orig = parseAmount(d.amount), rate = d.cur ? parseRate(d.rate) : 0;
        const amount = d.cur ? round2(orig * rate) : orig;
        showErr("e-rate", !d.cur || rate > 0 ? "" : `Enter the rate you got: how many ${state.settings.currency} one ${d.cur} cost.`);
        if (d.cur && !(rate > 0)) return stop("f-rate");
        const toOk = d.type !== "transfer" || (d.to && d.to !== d.account);
        showErr("e-amount", amount > 0 ? "" : "Enter an amount above zero.");
        showErr("e-person", !T.person || person ? "" : "Add the person's name.");
        showErr("e-date", isDate(d.date) ? "" : "Choose a date.");
        showErr("e-to", toOk ? "" : state.accounts.length < 2 ? "Add a second account in Wallet first." : "Choose a different account to move the money into.");
        if (!(amount > 0)) return stop("f-amount");
        if (T.person && !person) return stop("f-person");
        if (!toOk) return stop("f-to");
        if (!isDate(d.date)) return stop("f-date");
        const hasDue = d.type === "lent" || d.type === "borrowed";
        const dueOk = !hasDue || !d.due || (isDate(d.due) && d.due >= d.date);
        showErr("e-due", dueOk ? "" : "Pick a date on or after the day of the entry.");
        if (!dueOk) return stop("f-due");
        const data = {
          type: d.type, title: d.title.trim(), amount, category: T.cat ? d.category : "", date: d.date, account: d.account, to: d.type === "transfer" ? d.to : "",
          person: T.person ? person : "", note: d.note.trim(), method: d.type === "transfer" ? "" : METHODS[d.method] ? d.method : "other", due: hasDue && d.due ? d.due : "",
          cur: d.cur || "", orig: d.cur ? orig : 0, rate: d.cur ? rate : 0, tags: cleanTags(d.tags),
        };
        if (d.cur) state.settings.rates = { ...(state.settings.rates || {}), [d.cur]: rate };
        if (T.cat) ui.lastCat[T.cat] = d.category;
        ui.lastAccount = d.account;
        savePrefs();
        if (!item && d.type === "expense" && d.split) {
          const names = splitNames(d.splitWith);
          showErr("e-split", names.length ? "" : "Add who you split it with, or untick Split this bill.");
          if (!names.length) return stop("f-split-with");
          const parts = splitEntries(data, names);
          if (parts.some((x) => !(x.amount > 0))) { showErr("e-split", "That amount is too small to split this many ways."); return stop("f-amount"); }
          withUndo(() => { state.entries.push(...parts); }, `${entryTitle(data)} split ${names.length + 1} ways. ${names.length === 1 ? `${names[0]} owes` : "Each person owes"} you ${money(parts[1].amount)}`);
          return;
        }
        const m = monthOf(d.date), before = budgetStatus(m);
        let msg;
        if (item) {
          const e = state.entries.find((x) => x.id === item.id), oldCat = e?.category;
          if (e) Object.assign(e, data);
          commit(); msg = "Saved";
          if (e && offerFixAll(e, oldCat)) return;
        } else {
          const nid = uid();
          state.entries.push({ id: nid, ...data, recurringId: null });
          markFresh(nid);
          commit();
          msg = m === monthOf(todayISO()) ? `${entryTitle(data)} added` : `${entryTitle(data)} added to ${fMonth(m)}`;
        }
        const crossed = state.settings.alerts ? crossedLevels(before, budgetStatus(m)).sort((a, b) => b.level - a.level) : [];
        toast(crossed.length ? `${msg}. ${levelText(crossed[0])}` : msg);
      },
      onDelete: item ? () => { closeSheet(); deleteEntry(item.id); } : null,
      onMount(card) {
        // Pick the category from what's typed, until the person picks one themselves
        card.addEventListener("input", (e) => {
          if (e.target.id !== "f-title" || catTouched || !TYPES[d.type].cat) return;
          clearTimeout(catTimer);
          catTimer = setTimeout(() => {
            const g = guessCategory(e.target.value, TYPES[d.type].cat), hint = $("#cat-hint");
            if (!g) { if (hint) hint.hidden = true; return; }
            const radio = $(`#sheet-card input[name=category][value="${CSS.escape(g.id)}"]`);
            if (radio && !radio.checked) radio.checked = true;
            if (hint) { hint.textContent = g.from === "history" ? "Picked from your past entries. Tap another to change it." : "Picked from the words you typed. Tap another to change it."; hint.hidden = false; }
          }, 220);
        });
        card.addEventListener("keydown", (e) => {
          if (e.target.id === "f-quick" && e.key === "Enter") { e.preventDefault(); sheetAct?.("fill"); }
          if (e.target.id === "f-amount" && e.key === "Enter" && amountHasWords(e.target.value)) { e.preventDefault(); amountToQuick(); }
        });
        // "120 coffee" typed straight into the amount: read it like the quick box does
        const amountToQuick = () => { const a = $("#f-amount"), qb = $("#f-quick"); if (!a || !qb || !amountHasWords(a.value)) return; qb.value = a.value.trim(); a.value = ""; sheetAct?.("fill"); };
        card.addEventListener("focusout", (e) => { if (e.target.id === "f-amount" && amountHasWords(e.target.value)) amountToQuick(); });
        const fx = () => { read(); const out = $("#fx-out"); if (out) out.textContent = fxText(d); const so = $("#split-out"); if (so) so.textContent = splitText(d); };
        card.addEventListener("input", (e) => { if (e.target.id === "f-amount" || e.target.id === "f-rate" || e.target.id === "f-split-with") fx(); });
        card.addEventListener("change", (e) => {
          if (e.target.id !== "f-split") return;
          const box = $("#split-in"); if (box) box.hidden = !e.target.checked;
          if (e.target.checked) $("#f-split-with")?.focus(); else showErr("e-split", "");
        });
        card.addEventListener("change", (e) => {
          if (e.target.id !== "f-cur") return;
          read();
          const row = $("#fx-row"); if (row) row.hidden = !d.cur;
          $("#f-sym").textContent = symbolFor(d.cur || state.settings.currency);
          if (d.cur) { $("#fx-code").textContent = d.cur; const known = state.settings.rates?.[d.cur]; if (known && !$("#f-rate").value) $("#f-rate").value = String(known); $("#f-rate").focus(); }
          fx();
        });
        card.addEventListener("change", (e) => {
          if (e.target.name === "category") { catTouched = true; const hint = $("#cat-hint"); if (hint) hint.hidden = true; }
          if (e.target.id === "f-method") methodTouched = true;
          if (e.target.id === "f-account" && !methodTouched && $("#f-method")) $("#f-method").value = methodFor(acctById(e.target.value)?.type, state.settings.currency);
        });
      },
    });
  }
  function deleteEntry(id) {
    const e = state.entries.find((x) => x.id === id); if (!e) return;
    const go = () => withUndo(() => {
      state.entries = state.entries.filter((x) => x.id !== id);
      for (const r of state.recurring) for (const [k, v] of Object.entries(r.paid)) if (v === id) delete r.paid[k];
    }, `${entryTitle(e)} deleted`);
    const row = document.querySelector(`#main .item[data-id="${CSS.escape(id)}"]`);
    if (!row || matchMedia("(prefers-reduced-motion: reduce)").matches) return go();
    row.classList.add("leaving"); // slide the row out, then remove it
    setTimeout(go, 180);
  }

  /* ---------- recurring ---------- */
  function recurringForm(item = null, preset = {}) {
    const d = item
      ? { kind: item.kind, name: item.name, amount: String(item.amount), category: item.category, frequency: item.frequency, start: item.start, end: item.end, variable: item.variable, auto: item.auto, account: item.account, to: item.to, note: item.note, active: item.active !== false, method: item.method }
      : { kind: "expense", name: "", amount: "", category: "", frequency: "monthly", start: todayISO(), end: "", variable: false, auto: false, account: "", to: "", note: "", active: true, method: "", ...preset };
    const pool = () => state.accounts.filter((a) => !a.archived || a.id === d.account || a.id === d.to);
    const fix = () => {
      const list = pool();
      if (!list.some((a) => a.id === d.account)) d.account = (list.find((a) => a.type === "bank") || list.find((a) => a.type !== "goal") || list[0] || {}).id || "";
      if (d.kind !== "transfer" && !state.categories.some((c) => c.id === d.category && c.kind === d.kind)) {
        d.category = (state.categories.find((c) => c.id === (d.kind === "income" ? "salary" : "bills") && c.kind === d.kind) || state.categories.find((c) => c.kind === d.kind)).id;
      }
      if (d.kind === "transfer" && (d.to === d.account || !list.some((a) => a.id === d.to))) d.to = (list.find((a) => a.id !== d.account && a.type === "goal") || list.find((a) => a.id !== d.account) || {}).id || "";
    };
    const read = () => {
      const get = (id, key) => { const el = document.getElementById(id); if (el) d[key] = el.type === "checkbox" ? el.checked : el.value; };
      get("r-name", "name"); get("r-amount", "amount"); get("r-category", "category"); get("r-frequency", "frequency"); get("r-start", "start"); get("r-end", "end");
      get("r-account", "account"); get("r-method", "method"); get("r-to", "to"); get("r-variable", "variable"); get("r-auto", "auto"); get("r-note", "note"); get("r-active", "active");
    };
    const TEXT = {
      expense: { eg: "e.g. Rent", acct: "Usually paid from", auto: "Add it by itself on the due date, like a subscription that charges your card" },
      income: { eg: "e.g. Salary", acct: "Usually received in", auto: "Add it by itself on the day it arrives" },
      transfer: { eg: "e.g. Holiday savings", acct: "From", auto: "Move it by itself on the due date, like a standing order" },
    };
    const body = () => {
      const X = TEXT[d.kind], list = acctOptions(pool());
      return `
        <div class="field"><div class="seg" role="group" aria-label="Kind of recurring item">${Object.entries(RKIND).map(([k, x]) => `<button type="button" data-act="sheet" data-k="${k}" aria-pressed="${d.kind === k}">${x.label}</button>`).join("")}</div></div>
        <label class="field"><span class="lab">Name</span><input class="input" id="r-name" maxlength="60" placeholder="${X.eg}" value="${esc(d.name)}" autocomplete="off"${item ? "" : " autofocus"} aria-describedby="e-name"><span class="err" id="e-name" hidden></span></label>
        <div class="grid2">
          <label class="field"><span class="lab">Amount</span><input class="input" id="r-amount" inputmode="decimal" placeholder="0" value="${esc(d.amount)}" autocomplete="off" aria-describedby="e-ramount"><span class="err" id="e-ramount" hidden></span></label>
          <label class="field"><span class="lab">How often</span>${select("r-frequency", Object.entries(FREQ).map(([k, f]) => [k, f.label]), d.frequency)}</label>
          <label class="field"><span class="lab">First due on</span><input class="input" type="date" id="r-start" value="${esc(d.start)}" aria-describedby="e-start h-start"><span class="hint" id="h-start">Later dates follow from this one.</span><span class="err" id="e-start" hidden></span></label>
          <label class="field"><span class="lab">Ends on <span class="opt-lab">(optional)</span></span><input class="input" type="date" id="r-end" value="${esc(d.end)}" aria-describedby="e-end h-end"><span class="hint" id="h-end">For loans and instalments.</span><span class="err" id="e-end" hidden></span></label>
          ${d.kind === "transfer" ? "" : `<label class="field"><span class="lab">Category</span>${select("r-category", state.categories.filter((c) => c.kind === d.kind).map((c) => [c.id, c.name]), d.category)}</label>`}
          <label class="field"><span class="lab">${X.acct}</span>${select("r-account", list, d.account)}</label>
          ${d.kind === "transfer" ? "" : `<label class="field"><span class="lab">${d.kind === "income" ? "Received by" : "Paid with"}</span>${select("r-method", methodChoices(), METHODS[d.method] ? d.method : methodFor(acctById(d.account)?.type, state.settings.currency))}</label>`}
          ${d.kind === "transfer" ? `<label class="field"><span class="lab">To</span>${select("r-to", list, d.to, ' aria-describedby="e-rto"')}<span class="err" id="e-rto" hidden></span></label>` : ""}
        </div>
        <label class="check"><input type="checkbox" id="r-variable"${d.variable ? " checked" : ""}><span>The amount changes each time, like an electricity bill</span></label>
        <label class="check"><input type="checkbox" id="r-auto"${d.auto ? " checked" : ""}><span>${X.auto}</span></label>
        <label class="field"><span class="lab">Note <span class="opt-lab">(optional)</span></span><input class="input" id="r-note" maxlength="140" value="${esc(d.note)}" autocomplete="off"></label>
        ${item ? `<label class="check"><input type="checkbox" id="r-active"${d.active ? " checked" : ""}><span>Active (untick to pause reminders)</span></label>` : ""}`;
    };
    fix();
    openSheet({
      title: item ? `Edit ${item.name}` : "Add recurring",
      body: body(),
      foot: item ? FOOT_EDIT() : FOOT_ADD("Add recurring"),
      onAct(k) {
        if (!RKIND[k]) return;
        read(); d.kind = k; fix();
        $("#sheet-body").innerHTML = body();
        $(`#sheet-body [data-k="${k}"]`)?.focus();
      },
      onSubmit() {
        read();
        const name = d.name.trim(), amount = parseAmount(d.amount);
        const endOk = !d.end || (isDate(d.end) && isDate(d.start) && d.end >= d.start);
        const toOk = d.kind !== "transfer" || (d.to && d.to !== d.account);
        showErr("e-name", name ? "" : "Give it a name, like Rent.");
        showErr("e-ramount", amount > 0 ? "" : "Enter an amount above zero.");
        showErr("e-start", isDate(d.start) ? "" : "Choose the first due date.");
        showErr("e-end", endOk ? "" : "The end date has to be on or after the first due date.");
        showErr("e-rto", toOk ? "" : state.accounts.length < 2 ? "Add a second account in Wallet first." : "Choose a different account to move the money into.");
        if (!name) return stop("r-name");
        if (!(amount > 0)) return stop("r-amount");
        if (!isDate(d.start)) return stop("r-start");
        if (!endOk) return stop("r-end");
        if (!toOk) return stop("r-to");
        const data = {
          kind: d.kind, name, amount, category: d.kind === "transfer" ? "" : d.category, frequency: FREQ[d.frequency] ? d.frequency : "monthly",
          start: d.start, day: item && item.start === d.start ? item.day : Number(d.start.slice(8)), end: d.end || "",
          variable: !!d.variable, auto: !!d.auto, account: d.account, to: d.kind === "transfer" ? d.to : "", note: d.note.trim(),
          method: d.kind === "transfer" ? "" : METHODS[d.method] ? d.method : methodFor(acctById(d.account)?.type, state.settings.currency),
        };
        if (item) {
          const r = state.recurring.find((x) => x.id === item.id);
          if (r) Object.assign(r, data, { active: !!d.active });
          commit(); toast("Saved");
        } else {
          state.recurring.push({ id: uid(), ...data, active: true, paid: {} });
          commit(); toast(`${name} added`);
        }
        runAuto();
      },
      onDelete: item ? () => { closeSheet(); deleteRecurring(item.id); } : null,
    });
  }
  function deleteRecurring(id) {
    const r = state.recurring.find((x) => x.id === id); if (!r) return;
    withUndo(() => { state.recurring = state.recurring.filter((x) => x.id !== id); }, `${r.name} deleted. Its past entries stay in your activity`);
  }
  function toggleRecurring(id) {
    const r = state.recurring.find((x) => x.id === id); if (!r) return;
    r.active = r.active === false;
    commit();
    toast(`${r.name} ${r.active ? "resumed" : "paused"}`);
  }
  function payForm(r, st = cycleStatus(r, todayISO())) {
    if (!st) return;
    const K = RKIND[r.kind], monthly = !FREQ[r.frequency].days;
    const pool = state.accounts.filter((a) => !a.archived || a.id === r.account);
    openSheet({
      title: `${K.action} ${r.name}`,
      body: `<p class="sheet-intro">${monthly ? `For ${esc(fMonth(st.key))}, due` : "Due"} ${esc(fDateLong(st.due))}.${r.kind === "transfer" ? ` Moves into ${esc(acctName(r.to))}.` : ""}${r.variable ? " This amount varies, so check it matches." : ""}</p>
        <div class="field"><label class="amount-field" for="p-amount"><span class="sym">${esc(curSymbol())}</span><input id="p-amount" inputmode="decimal" autocomplete="off" value="${esc(String(r.amount))}" aria-label="Amount" aria-describedby="e-pamount"></label><p class="err" id="e-pamount" hidden></p></div>
        <div class="grid2">
          <label class="field"><span class="lab">${r.kind === "income" ? "Received on" : r.kind === "transfer" ? "Moved on" : "Paid on"}</span><input class="input" type="date" id="p-date" value="${esc(todayISO())}"></label>
          <label class="field"><span class="lab">${r.kind === "income" ? "Received in" : r.kind === "transfer" ? "From" : "Paid from"}</span>${select("p-account", acctOptions(pool.filter((a) => a.id !== r.to)), r.account)}</label>
        </div>`,
      foot: `<button type="button" class="btn" data-act="sheet" data-k="skip">${svg("skip")}Skip this one</button><span class="spacer"></span><button type="button" class="btn" data-sheet-close>Cancel</button><button type="submit" class="btn primary">${svg("check")}Mark ${K.done}</button>`,
      onAct(k) {
        if (k !== "skip") return;
        closeSheet();
        withUndo(() => { const rr = state.recurring.find((x) => x.id === r.id); if (rr) rr.paid[st.key] = "skipped"; }, `Skipped ${r.name} for ${monthly ? fMonth(st.key) : fDate(st.due)}`);
      },
      onSubmit() {
        const amount = parseAmount(val("p-amount"));
        showErr("e-pamount", amount > 0 ? "" : "Enter an amount above zero.");
        if (!(amount > 0)) return stop("p-amount");
        const date = isDate(val("p-date")) ? val("p-date") : todayISO();
        const account = val("p-account") || r.account;
        withUndo(() => {
          const id = uid();
          state.entries.push(entryFromRecurring(r, id, date, amount, account));
          const rr = state.recurring.find((x) => x.id === r.id);
          if (rr) rr.paid[st.key] = id;
        }, `${r.name} ${K.done} and added to your activity`);
      },
    });
  }
  function historySheet(r) {
    const entries = state.entries.filter((e) => e.recurringId === r.id).sort(byNewest);
    openSheet({
      title: `${r.name}: history`,
      body: entries.length
        ? `<div class="lines">${entries.map((e) => `<div class="line"><span>${esc(fDateLong(e.date))} · ${esc(acctName(e.account))}</span><span class="v">${esc(money(e.amount))}</span></div>`).join("")}<div class="line total"><span>Total</span><span class="v">${esc(money(sum(entries.map((e) => e.amount))))}</span></div></div>`
        : `<p class="sheet-intro">Nothing recorded yet. Each time you mark this ${RKIND[r.kind].done}, it shows up here.</p>`,
      foot: `<button type="button" class="btn primary" data-sheet-close>Done</button>`,
    });
  }

  /* ---------- accounts and goals ---------- */
  function accountForm(item = null, goal = false) {
    const isGoal = item ? item.type === "goal" : goal;
    const bal = item ? balances().get(item.id) || 0 : 0;
    const used = item ? state.entries.filter((e) => e.account === item.id || e.to === item.id).length : 0;
    const usedRec = item ? state.recurring.filter((r) => r.account === item.id || r.to === item.id).length : 0;
    const v = item || { name: "", type: isGoal ? "goal" : "bank", opening: 0, target: 0, deadline: "", archived: false };
    const keep = used + usedRec > 0;
    openSheet({
      title: item ? `Edit ${item.name}` : isGoal ? "Add goal" : "Add account",
      body: `
        ${item ? `<p class="sheet-intro">${isGoal ? "Saved so far" : "Balance now"}: <b>${esc(balText(item, bal))}</b> · ${plural(used, "entry", "entries")}${used ? ` · <button type="button" class="linkish" data-act="acct-activity" data-id="${esc(item.id)}">See its activity</button>` : ""}</p>` : ""}
        <label class="field"><span class="lab">Name</span><input class="input" id="a-name" maxlength="32" placeholder="${isGoal ? "e.g. New laptop" : "e.g. Main account"}" value="${esc(v.name)}" autocomplete="off"${item ? "" : " autofocus"} aria-describedby="e-aname"><span class="err" id="e-aname" hidden></span></label>
        <div class="grid2">
          ${isGoal
            ? `<label class="field"><span class="lab">Target</span><input class="input" id="a-target" inputmode="decimal" placeholder="0" value="${v.target ? esc(String(v.target)) : ""}" autocomplete="off" aria-describedby="e-atarget"><span class="err" id="e-atarget" hidden></span></label>
               <label class="field"><span class="lab">Target date <span class="opt-lab">(optional)</span></span><input class="input" type="date" id="a-deadline" value="${esc(v.deadline)}"></label>`
            : `<label class="field"><span class="lab">Type</span>${select("a-type", Object.entries(ACCT).filter(([k]) => k !== "goal").map(([k, a]) => [k, a.label]), v.type)}</label>`}
          ${item ? `<label class="field"><span class="lab">${isGoal ? "Saved now" : "Current balance"}</span><input class="input" id="a-current" inputmode="decimal" value="${esc(String(round2(bal)))}" autocomplete="off" aria-describedby="h-current"><span class="hint" id="h-current">${isGoal ? "What's in it today. Spent adjusts the starting amount to match." : "What it holds today, from your bank app or statement. Spent adjusts the starting balance to match. For a card you owe on, use a minus sign."}</span></label>` : ""}
          <label class="field"><span class="lab">${isGoal ? "Already saved" : "Starting balance"}</span><input class="input" id="a-opening" inputmode="decimal" placeholder="0" value="${v.opening ? esc(String(v.opening)) : ""}" autocomplete="off" aria-describedby="h-opening"><span class="hint" id="h-opening">${isGoal ? "What you had put aside before tracking it here." : "What it held before your first entry here. For money you owe on a card, enter it with a minus sign."}</span></label>
        </div>
        ${isGoal ? "" : `<div class="grid2" id="a-card"${v.type === "card" ? "" : " hidden"}>
          <label class="field"><span class="lab">Interest % a year <span class="opt-lab">(optional)</span></span><input class="input" id="a-apr" inputmode="decimal" placeholder="e.g. 36" value="${v.apr ? esc(String(v.apr)) : ""}" autocomplete="off"><span class="hint">Used for your debt-free date.</span></label>
          <label class="field"><span class="lab">You pay each month <span class="opt-lab">(optional)</span></span><input class="input" id="a-pay" inputmode="decimal" placeholder="All of it" value="${v.pay ? esc(String(v.pay)) : ""}" autocomplete="off"><span class="hint">Leave it empty if you clear the card every month.</span></label>
        </div>`}
        ${item && keep ? `<p class="hint">${v.archived ? "This account is archived." : "This one has history, so it can be archived but not deleted."} Archived accounts are hidden from pickers and still count in your totals.</p>` : ""}`,
      foot: item ? FOOT_EDIT(keep ? `${svg("archive")}${v.archived ? "Restore" : "Archive"}` : `${svg("trash")}Delete`) : FOOT_ADD(isGoal ? "Add goal" : "Add account"),
      onMount() { $("#a-type")?.addEventListener("change", (e) => { $("#a-card").hidden = e.target.value !== "card"; }); },
      onSubmit() {
        const name = val("a-name"), target = isGoal ? parseAmount(val("a-target")) : 0;
        showErr("e-aname", name ? "" : "Give it a name.");
        showErr("e-atarget", !isGoal || target > 0 ? "" : "Enter the amount you're aiming for.");
        if (!name) return stop("a-name");
        if (isGoal && !(target > 0)) return stop("a-target");
        const data = { name: name.slice(0, 32), type: isGoal ? "goal" : ACCT[val("a-type")] ? val("a-type") : "bank", opening: parseSigned(val("a-opening")), target, deadline: isGoal && isDate(val("a-deadline")) ? val("a-deadline") : "" };
        /* A changed current balance wins: the starting balance shifts so today's balance comes out as entered. */
        if (item && $("#a-current") && val("a-current") !== "") { const want = parseSigned(val("a-current")); if (Number.isFinite(want) && Math.abs(want - bal) > 0.004) data.opening = round2((item.opening || 0) + (want - bal)); }
        if (data.type === "card") Object.assign(data, { apr: Math.max(0, Math.min(100, Number(val("a-apr").replace(",", ".")) || 0)), pay: parseAmount(val("a-pay")) });
        if (item) {
          const a = state.accounts.find((x) => x.id === item.id);
          if (a) Object.assign(a, data);
          commit(); toast("Saved");
        } else {
          const nGoals = state.accounts.filter((a) => a.type === "goal").length;
          state.accounts.push(newAccount((isGoal ? "g" : "a") + uid(), data.name, data.type, data.opening, { target, deadline: data.deadline, color: isGoal ? GOAL_COLORS[nGoals % GOAL_COLORS.length] : "", ...(data.type === "card" ? { apr: data.apr, pay: data.pay } : {}) }));
          commit(); toast(`${data.name} added`);
        }
      },
      onDelete: item ? () => {
        closeSheet();
        if (keep) {
          const a = state.accounts.find((x) => x.id === item.id); if (!a) return;
          a.archived = !a.archived;
          commit(); toast(`${a.name} ${a.archived ? "archived" : "restored"}`);
        } else {
          withUndo(() => { state.accounts = state.accounts.filter((x) => x.id !== item.id); }, `${item.name} deleted`);
        }
      } : null,
    });
  }

  /* ---------- budgets ---------- */
  function budgetSheet() {
    const cats = state.categories.filter((c) => c.kind === "expense");
    const spent = new Map(catTotals(entriesIn(monthOf(todayISO()))).map((c) => [c.id, c.total]));
    openSheet({
      title: "Budgets",
      body: `<p class="sheet-intro">Set a limit for the whole month, for single categories, or both. Leave a box empty for no limit.</p>
        <label class="bfield total"><span class="min0"><b>Whole month</b><small>Everything you spend</small></span><input class="input" id="b-total" inputmode="decimal" placeholder="No limit" value="${state.settings.budget ? esc(String(state.settings.budget)) : ""}" autocomplete="off"></label>
        <div class="bopts">
          <label class="check"><input type="checkbox" id="b-alerts"${state.settings.alerts ? " checked" : ""}><span>Warn me when a budget reaches 50%, 80% and 100%</span></label>
          <label class="check"><input type="checkbox" id="b-carry"${state.settings.carry ? " checked" : ""}><span>Carry unused budget into the next month<small>Only last month's leftover is added, so it doesn't pile up.</small></span></label>
        </div>
        <div class="bfields">${cats.map((c) => `<label class="bfield"><span class="bname"><span class="ico" style="--c:${c.color}">${svg(c.icon)}</span><span class="min0"><b>${esc(c.name)}</b><small>${spent.get(c.id) ? `${esc(W(spent.get(c.id)))} spent this month` : "Nothing spent this month"}</small></span></span><input class="input" id="b-${esc(c.id)}" data-budget="${esc(c.id)}" inputmode="decimal" placeholder="No limit" value="${c.budget ? esc(String(c.budget)) : ""}" autocomplete="off" aria-label="${esc(c.name)} budget"></label>`).join("")}</div>`,
      foot: FOOT_ADD("Save budgets"),
      onSubmit() {
        state.settings.budget = parseAmount(val("b-total"));
        state.settings.alerts = !!$("#b-alerts")?.checked;
        state.settings.carry = !!$("#b-carry")?.checked;
        for (const el of $$("#sheet-body [data-budget]")) { const c = state.categories.find((x) => x.id === el.dataset.budget); if (c) c.budget = parseAmount(el.value); }
        commit(); toast("Budgets saved");
      },
    });
  }

  /* ---------- appearance: lives inside Settings ---------- */
  /* The three themes, each as a small drawing of its Today. They show the same planner and money, so changing over is only a matter of looks. */
  const UI_NOTES = { kaizen: "The original, in colours you pick", lifeos: "Dark dashboard with warm orange", crm: "Clean business dashboard" };
  const artBox = (x, y, w, h, r, fill = "card", more = "") => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="var(--s-${fill})"${more}/>`;
  const artLines = (x, y, w, n, gap) => Array.from({ length: n }, (_, i) => artBox(x, y + i * gap, w - (i % 3) * 3, 2.6, 1.3, "fg2", ' opacity=".55"')).join("");
  const UI_ART = {
    kaizen: () => `${artBox(8, 15, 27, 9, 4.5, "fg")}${artLines(12, 31, 17, 4, 10)}${[0, 1, 2, 3, 4].map((i) => (i === 2 ? artBox(70, 9, 11, 15, 5.5, "fg") : `<circle cx="${51.5 + i * 12}" cy="16.5" r="2.6" fill="var(--s-fg2)" opacity=".6"/>`)).join("")}
      ${artBox(43, 30, 65, 61, 6)}${[0, 1, 2, 3].map((i) => `<circle cx="51" cy="${40 + i * 13.6}" r="1.8" fill="var(--s-accent)"/>${artBox(56, 38.7 + i * 13.6, 30 - i * 3, 2.6, 1.3, "fg")}<circle cx="100" cy="${40 + i * 13.6}" r="3.4" fill="none" stroke="var(--s-fg2)" stroke-width="1.1"/>`).join("")}
      ${artBox(114, 9, 39, 45, 6)}<circle cx="133.5" cy="23" r="7.5" fill="var(--s-accent)"/>${artBox(119, 38, 29, 8, 4, "bg")}${artBox(114, 60, 39, 31, 6)}<circle cx="133.5" cy="75.5" r="9" fill="none" stroke="var(--s-fg2)" stroke-width="2" stroke-dasharray=".2 3.55" stroke-linecap="round"/>`,
    lifeos: () => `${artBox(7, 9, 24, 50, 6)}${artBox(10, 13, 18, 7, 3.5, "accent", ' opacity=".28"')}${artLines(12.5, 26, 13, 3, 9)}
      ${artBox(37, 9, 74, 37, 7)}${artBox(43, 16, 42, 5, 2.5, "fg")}${artBox(43, 28, 62, 11, 5.5, "bg")}<circle cx="99.5" cy="33.5" r="3.7" fill="var(--s-accent)"/>${artLines(48, 32.2, 22, 1, 1)}
      ${artBox(117, 9, 36, 37, 7)}<circle cx="135" cy="27.5" r="11" fill="none" stroke="var(--s-fg2)" stroke-width="4" opacity=".25"/><circle cx="135" cy="27.5" r="11" fill="none" stroke="var(--s-accent)" stroke-width="4" stroke-linecap="round" pathLength="100" stroke-dasharray="68 200" transform="rotate(-90 135 27.5)"/>
      ${[37, 77, 117].map((x, i) => `${artBox(x, 52, 36, 39, 7)}<circle cx="${x + 8}" cy="60.5" r="3" fill="var(--s-accent)" opacity="${i ? .55 : 1}"/>${artLines(x + 6, 69, 23, 3, 6.5)}`).join("")}`,
    crm: () => `${artBox(0, 0, 31, 100, 0)}${artBox(6, 7, 8, 8, 2.4, "accent")}${artLines(17, 9.6, 9, 1, 1)}${artBox(4, 22, 23, 7, 2, "accent", ' opacity=".16"')}${artLines(9, 24.2, 13, 7, 9)}${artBox(31, 0, 129, 12, 0)}${artBox(37, 3, 42, 6, 2, "bg")}${artBox(141, 3, 13, 6, 2, "accent")}
      ${artBox(37, 18, 44, 4.6, 2.3, "fg")}${[0, 1, 2, 3].map((i) => `${artBox(37 + i * 29.7, 28, 27, 23, 3)}${artBox(41 + i * 29.7, 33, 10, 5, 1.6, "fg")}${[5, 8, 6, 11].map((h, k) => artBox(53 + i * 29.7 + k * 2.1, 47 - h, 1.4, h, .5, "accent", k < 3 ? ' opacity=".4"' : "")).join("")}`).join("")}
      ${artBox(37, 56, 76, 37, 3)}${[0, 1, 2].map((i) => `${artBox(42, 62 + i * 10.5, 5, 5, 1.4, "fg2", ' opacity=".4"')}${artBox(51, 63.2 + i * 10.5, 28 - i * 4, 2.6, 1.3, "fg")}${artBox(97, 62.2 + i * 10.5, 11, 4.6, 1.6, "accent", ' opacity=".28"')}`).join("")}${artBox(118, 56, 38, 37, 3)}${artLines(123, 63, 26, 4, 7.2)}`,
  };
  function appearanceHTML() {
    const s = state.settings, seg = setMode(), mode = effMode(), plain = (m) => (m === "system" ? (matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark") : m);
    const themes = Object.entries(THEMES).map(([id, name]) => {
      const c = SKINS.find((k) => k.id === (id !== "kaizen" ? id : lifeOf().set.look === "app" ? s.skin : "magenta"))[plain(id === "kaizen" ? s.mode : s.uim[id])];
      return `<button type="button" class="ui-card" data-act="sheet" data-k="ui:${id}" aria-pressed="${s.ui === id}"><svg class="ui-art" viewBox="0 0 160 100" aria-hidden="true" style="--s-bg:${c[0]};--s-card:${c[2]};--s-fg:${c[4]};--s-fg2:${c[5]};--s-accent:${c[7]}"><rect width="160" height="100" fill="var(--s-bg)"/>${UI_ART[id]()}</svg><span class="ui-txt"><b>${name}</b><small>${UI_NOTES[id]}</small>${s.ui === id ? `<span class="ui-on" aria-hidden="true">${svg("check")}</span>` : ""}</span></button>`;
    }).join("");
    const colours = () => `<p class="lab">Colours</p><div class="skins" role="group" aria-label="Colours">${SKINS.filter((k) => !k.whole).sort((a, b) => (b.id === "mist") - (a.id === "mist")).map((k) => {
        const c = k[mode], glow = k.glow?.[mode];
        return `<button type="button" class="skin${k.glass ? " glass" : ""}" data-act="sheet" data-k="skin:${k.id}" aria-pressed="${s.skin === k.id}" aria-label="${esc(`${k.name} colours. ${k.note}`)}" style="${glow ? `--s-glow:${glow[0]};--s-glow-2:${glow[1]};` : ""}--s-bg:${c[0]};--s-card:${c[2]};--s-fg:${c[4]};--s-fg2:${c[5]};--s-accent:${c[7]};--s-ink:${c[9]};--s-font:${esc(k.display)}">
          <span class="skin-demo"><span class="skin-num">Aa</span><span class="skin-btn">Add</span></span>
          ${k.duo ? `<span class="skin-duo" aria-hidden="true"><i style="background:${k.duo[0]}"></i><i style="background:${k.duo[1]}"></i></span>` : `<span class="skin-bars" aria-hidden="true"><i></i><i></i><i></i></span>`}
          <span class="skin-name"><span>${esc(k.name)}${k.id === "mist" ? `<em class="skin-def">Default</em>` : ""}</span>${s.skin === k.id ? `<span class="skin-tick">${svg("check")}</span>` : ""}</span><span class="skin-note">${esc(k.note)}</span></button>`;
      }).join("")}</div>
      <div class="set-line"><span>Planner colours<small>The colours above are for the whole app. The planner can also stay magenta.</small></span><div class="seg" role="group" aria-label="Planner colours">${[["app", "Same"], ["pink", "Magenta"]].map(([k, l]) => `<button type="button" data-act="sheet" data-k="planner:${k}" aria-pressed="${lifeOf().set.look === k}">${l}</button>`).join("")}</div></div>`;
    const top = isKaizen() ? `<div class="set-line"><span>Scenery and music<small>${s.scene.on ? "The film on top" : "The film on top is off"}${inClaude ? "." : ", and the song that's playing."}</small></span><button type="button" class="btn small" data-act="top">${svg("image")}Change</button></div>`
      : inClaude ? "" : `<div class="set-line"><span>Music<small>Show the song that's playing on top.</small></span><button type="button" class="btn small" data-act="top">${svg("music")}Change</button></div>`;
    return `<h3>Appearance</h3>
      <p class="lab" id="ui-lab">Theme</p>
      <div class="uis" role="group" aria-labelledby="ui-lab">${themes}</div>
      <p class="hint">All three show the same planner and money. Only the look changes, and your choice is kept.</p>
      <div class="seg mode-seg" role="group" aria-label="Mode in ${THEMES[s.ui]}">${Object.entries(MODES).map(([k, [l, ic]]) => `<button type="button" data-act="sheet" data-k="mode:${k}" aria-pressed="${seg === k}">${svg(ic)}${l}</button>`).join("")}</div>
      ${isKaizen() ? colours() : ""}${top}`;
  }

  /* ---------- settings ---------- */
  /* It can open at one of its sections, and with some of the planner's rows folded out. */
  function settingsSheet(at = "", rows = []) {
    lf.open = new Set(rows);
    const s = state.settings;
    const nb = state.categories.filter((c) => c.budget > 0).length;
    openSheet({
      title: "Settings",
      body: `
        <section class="set-group" id="set-appearance">${appearanceHTML()}</section>
        ${accountHTML() ? `<section class="set-group" id="set-account">${accountHTML()}</section>` : ""}
        <section class="set-group" id="set-planner">${plannerHTML()}</section>
        <section class="set-group" id="set-money"><h3>Money</h3>
          <label class="field"><span class="lab">Currency</span>${select("set-currency", CURRENCIES.map((c) => [c, `${c} · ${currencyName(c)}`]), s.currency, ' aria-describedby="h-currency"')}<span class="hint" id="h-currency">Totals are in this currency. Changing it doesn't convert amounts you've already entered. For a one-off in another currency, pick it next to the amount when you add the entry.</span></label>
          <div class="set-line"><span>Budgets<small>${s.budget ? `${esc(W(s.budget))} a month` : "No monthly budget"}${nb ? ` · ${plural(nb, "category budget")}` : ""}</small></span><button type="button" class="btn small" data-act="budgets">Edit budgets</button></div></section>
        <section class="set-group" id="set-cats"><h3>Categories</h3>
          <p class="lab">Spending</p><div class="cat-list" id="set-cats-expense"></div>
          <p class="lab">Income</p><div class="cat-list" id="set-cats-income"></div>
          <div class="add-cat"><input class="input" id="set-newcat" maxlength="28" placeholder="New category name" autocomplete="off" aria-label="New category name" aria-describedby="e-newcat"><span class="select-wrap"><select id="set-newkind" class="select" aria-label="Kind of category"><option value="expense">Spending</option><option value="income">Income</option></select>${svg("down")}</span><button type="button" class="btn" data-act="add-cat">${svg("plus")}Add</button></div><p class="err" id="e-newcat" hidden></p></section>
        <section class="set-group" id="set-remind-group">${remindHTML()}</section>
        <section class="set-group" id="set-ai-group">${aiSetHTML()}</section>
        <section class="set-group" id="set-data"><h3>Your data</h3>
          <p class="sync-line">${syncDot()}</p>
          <p class="hint">${cloud.col ? "Only you can see what you save here." : acct.me ? "It's encrypted before it leaves this device, so only you can read it." : "Data saved in this browser stays on this device. Clearing your browser data erases it, so download a backup now and then."}</p>
          ${dataCardsHTML()}
          <div id="data-confirm"></div>
          <div><button type="button" class="btn danger" data-act="erase">${svg("trash")}${state.sample ? "Clear sample data" : "Erase everything"}</button></div>
        </section>
        <section class="set-group" id="set-about">${aboutHTML()}</section>`,
      foot: `<button type="submit" class="btn primary">Done</button>`,
      onAct(k) {
        const [what, v] = k.split(":");
        if (setLook[what]) smooth(() => {
          setLook[what](v);
          const box = $("#set-appearance"); if (!box) return;
          box.innerHTML = appearanceHTML();
          $(`[data-k="${k}"]`, box).focus({ preventScroll: true });
        });
      },
      onMount(card) {
        renderSetCats();
        mountSetNav(card);
        $("#set-currency", card).addEventListener("change", (e) => { state.settings.currency = e.target.value; commit(); });
        $("#set-newcat", card).addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); addCategory(); } });
        $("#set-restore", card).addEventListener("change", (e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) readBackup(f); });
        card.addEventListener("change", (e) => { if (e.target.id === "set-remind") enableReminders(e.target.checked); else if (e.target.id === "set-ai") { state.settings.ai = e.target.checked; commit(); toast(e.target.checked ? "Ask Claude is on" : "Ask Claude is off"); } });
        if (at) setJump(at, false);
        ($(".set-part[open] summary", card) || $('.ui-card[aria-pressed="true"]', card))?.setAttribute("autofocus", "");
      },
    });
  }
  const FIXED_CATS = ["other", "other-in"];
  function renderSetCats() {
    for (const kind of ["expense", "income"]) {
      const el = $("#set-cats-" + kind); if (!el) return;
      el.innerHTML = state.categories.filter((c) => c.kind === kind).map((c) => FIXED_CATS.includes(c.id)
        ? `<span class="cat-chip fixed"><i style="background:${c.color}"></i>${esc(c.name)}</span>`
        : `<span class="cat-chip"><i style="background:${c.color}"></i>${esc(c.name)}<button type="button" data-act="del-cat" data-cat="${esc(c.id)}" aria-label="Remove ${esc(c.name)}">${svg("x")}</button></span>`).join("");
    }
  }
  function addCategory() {
    const name = val("set-newcat"), kind = val("set-newkind") === "income" ? "income" : "expense";
    if (!name) { showErr("e-newcat", "Type a name for the category."); return; }
    if (state.categories.some((c) => c.kind === kind && c.name.toLowerCase() === name.toLowerCase())) { showErr("e-newcat", "You already have a category with that name."); return; }
    showErr("e-newcat", "");
    const custom = state.categories.filter((c) => !DEFAULT_CATS.some((d) => d[0] === c.id)).length;
    const cat = { id: "c" + uid(), name: name.slice(0, 28), color: CUSTOM_COLORS[custom % CUSTOM_COLORS.length], icon: kind === "income" ? "coins" : "other", kind, budget: 0 };
    const at = state.categories.findIndex((c) => c.id === (kind === "income" ? "other-in" : "other"));
    state.categories.splice(at < 0 ? state.categories.length : at, 0, cat);
    commit();
    $("#set-newcat").value = "";
    renderSetCats();
    toast(`${cat.name} added`);
  }
  function removeCategory(id) {
    const c = state.categories.find((x) => x.id === id); if (!c || FIXED_CATS.includes(id)) return;
    const other = c.kind === "income" ? "other-in" : "other";
    const used = state.entries.filter((e) => e.category === id).length + state.recurring.filter((r) => r.category === id).length;
    withUndo(() => {
      state.categories = state.categories.filter((x) => x.id !== id);
      for (const e of state.entries) if (e.category === id) e.category = other;
      for (const r of state.recurring) if (r.category === id) r.category = other;
    }, used ? `${c.name} removed. ${plural(used, "item")} moved to ${catById(other).name}` : `${c.name} removed`);
    renderSetCats();
  }
  function confirmBox(html, yesLabel, onYes) {
    const box = $("#data-confirm"); if (!box) return;
    box.innerHTML = `<div class="confirm"><p>${html}</p><div class="row-btns"><button type="button" class="btn small primary" id="cf-yes">${esc(yesLabel)}</button><button type="button" class="btn small" id="cf-no">Cancel</button></div></div>`;
    $("#cf-yes").onclick = () => { box.innerHTML = ""; onYes(); };
    $("#cf-no").onclick = () => { box.innerHTML = ""; };
    $("#cf-no").focus();
  }
  function startFresh(msg) {
    withUndo(() => { const own = starterKit(state.sample ? ownLife(state.life) : cleanLife()); own.set.look = state.life.set.look; state = { ...emptyState(state.settings.currency, state.settings.skin, state.settings.mode, state.sample ? state.settings : null, state.settings), life: own }; }, msg);
    ui.bannerHidden = false;
  }
  function readBackup(file) {
    const reader = new FileReader();
    reader.onload = () => {
      let data = null;
      try { data = JSON.parse(String(reader.result)); } catch { data = null; }
      const next = data && (Array.isArray(data.entries) || Array.isArray(data.expenses) || Array.isArray(data.recurring)) ? normalize(data) : null;
      if (next && !(data.settings?.look >= 3)) Object.assign(next.settings, cleanUI(state.settings)); // a backup from before the themes leaves the one in use alone
      if (!next) { confirmBox("That file isn't a Kaizen backup. Choose a .json file you downloaded from Kaizen.", "OK", () => {}); return; }
      confirmBox(`Replace everything here with this backup? It has <b>${plural(next.entries.length, "entry", "entries")}</b>, <b>${plural(next.accounts.length, "account")}</b> and <b>${plural(next.recurring.length, "recurring item")}</b>.`, "Replace my data", () => {
        withUndo(() => { state = next; state.sample = false; }, "Backup restored");
        closeSheet();
      });
    };
    reader.onerror = () => confirmBox("That file couldn't be read. Try downloading the backup again.", "OK", () => {});
    reader.readAsText(file);
  }
  const csvCell = (v, text) => { let s = String(v ?? ""); if (text && /^[=+\-@\t\r]/.test(s)) s = "'" + s; return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  function toCSV(entries = state.entries) {
    const rows = [["Date", "Type", "Description", "Category", "Amount", "Currency", "Account", "To account", "Method", "Person", "Pay back by", "Note", "Recurring", "Original amount", "Original currency", "Rate", "Tags"].join(",")];
    const list = [...entries].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
    for (const e of list) {
      rows.push([
        e.date, TYPES[e.type].label, csvCell(entryTitle(e), true), csvCell(e.category ? catById(e.category).name : "", true), e.amount.toFixed(2), state.settings.currency,
        csvCell(acctName(e.account), true), csvCell(e.to ? acctName(e.to) : "", true), METHODS[e.method] || "", csvCell(e.person, true), e.due || "", csvCell(e.note, true), e.recurringId ? "Yes" : "",
        e.cur ? e.orig.toFixed(2) : "", e.cur || "", e.cur ? e.rate : "", csvCell((e.tags || []).join(" "), true),
      ].join(","));
    }
    return rows.join("\r\n");
  }
