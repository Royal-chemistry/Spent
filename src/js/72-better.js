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
      body: `<p class="sheet-intro">A private planner for your days, habits and goals, with your money inside it. No bank logins, no ads and no tracking. Four things get you going:</p>
        <ol class="wel-steps">
          ${step(1, "sun", "Tell it your day", "Type “dentist Tue 4pm, slept 7 hours” and it's sorted for you.", "w-day", "Type")}
          ${step(2, "plus", "Add what you spend", "Type “120 coffee” and Kaizen fills in the rest.", "w-add", "Add")}
          ${step(3, "chart", "Set a monthly budget", "See what's left for each day and get a nudge before you go over.", "w-budget", "Set")}
          ${step(4, "upload", "Bring in a bank statement", "CSV, Excel or PDF. It's read here and never uploaded.", "w-import", "Import")}
        </ol>
        <p class="hint">What you see now is an example. Clear it from the banner at the top whenever you're ready. Kaizen never asks for a bank login, card number or PIN.</p>
        ${canSignIn() ? `<p class="acct-links"><button type="button" class="linkish" data-act="account" data-k="in">I already have an account</button></p>` : ""}`,
      foot: `<button type="button" class="btn" data-sheet-close>Skip</button><button type="submit" class="btn primary">Tell it my day</button>`,
      onSubmit() { closeSheet(); tellDay(); },
      onAct(k) {
        closeSheet();
        if (k === "w-day") tellDay();
        else if (k === "w-add") entryForm(null, addPreset());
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
