  /* ================= first-run welcome, remembered choices, fresh-entry highlight ================= */
  // Last account and categories used, kept on this device so the next entry starts where you left off.
  const PREFS_KEY = "spent.prefs";
  function savePrefs() {
    try { localStorage.setItem(PREFS_KEY, JSON.stringify({ lastAccount: ui.lastAccount, lastCat: ui.lastCat })); } catch {}
  }
  try {
    const p = JSON.parse(localStorage.getItem(PREFS_KEY) || "null");
    if (p && typeof p === "object") {
      if (typeof p.lastAccount === "string") ui.lastAccount = p.lastAccount;
      if (p.lastCat && typeof p.lastCat === "object") for (const [k, v] of Object.entries(p.lastCat)) if (typeof v === "string") ui.lastCat[k] = v;
    }
  } catch {}

  // "120 coffee" typed into the amount box: a number plus at least one word.
  function amountHasWords(v) { return /\d/.test(v) && /\p{L}{2,}/u.test(v); }

  // A just-added entry glows briefly in the list. var, not let: render() can run before this file does.
  var freshId = "", freshTimer = 0;
  function markFresh(id) {
    freshId = id;
    clearTimeout(freshTimer);
    freshTimer = setTimeout(() => { freshId = ""; document.querySelectorAll(".item.fresh").forEach((x) => x.classList.remove("fresh")); }, 2400);
  }

  // Shown once, on the very first visit. Skippable, and never again after that.
  const WELCOMED_KEY = "spent.welcomed";
  function welcomeSheet() {
    try { localStorage.setItem(WELCOMED_KEY, "1"); } catch {}
    const step = (n, icon, title, text, k, label) => `<li class="wel-step"><span class="wel-n" aria-hidden="true">${n}</span><span class="wel-ico" aria-hidden="true">${svg(icon)}</span><span class="min0"><b>${title}</b><span>${text}</span></span><button type="button" class="btn small" data-act="sheet" data-k="${k}">${label}</button></li>`;
    openSheet({
      title: "Welcome to Kaizen",
      body: `<p class="sheet-intro">A private money tracker with no bank logins, no ads and no tracking. Three things get you going:</p>
        <ol class="wel-steps">
          ${step(1, "plus", "Add what you spend", "Type “120 coffee” and Kaizen fills in the rest.", "w-add", "Add")}
          ${step(2, "chart", "Set a monthly budget", "See your pace every day and get a nudge before you go over.", "w-budget", "Set")}
          ${step(3, "upload", "Bring in a bank statement", "CSV, Excel or PDF. It's read here and never uploaded.", "w-import", "Import")}
        </ol>
        <p class="hint">The numbers you see now are an example. Clear them from the banner at the top whenever you're ready. Kaizen never asks for passwords, PINs or bank logins.</p>`,
      foot: `<button type="button" class="btn" data-sheet-close>Skip</button><button type="submit" class="btn primary">Add my first entry</button>`,
      onSubmit() { closeSheet(); entryForm(null, addPreset()); },
      onAct(k) {
        closeSheet();
        if (k === "w-add") entryForm(null, addPreset());
        else if (k === "w-budget") budgetSheet();
        else if (k === "w-import") importSheet();
      },
    });
  }
  (function maybeWelcome() {
    let seen = true;
    try { seen = !!localStorage.getItem(WELCOMED_KEY); } catch {}
    if (seen || saved || navigator.webdriver || location.hash === "#add") return;
    setTimeout(() => { if ($("#sheet").hidden) welcomeSheet(); }, 700);
  })();
