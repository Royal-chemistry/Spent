  /* ================= the account: what Settings shows, and the forms for getting in and out ================= */
  Object.assign(ICONS, {
    key: '<circle cx="8.2" cy="15.8" r="4.2"/><path d="m11.2 12.8 8.3-8.3M15.8 8.2l2.7 2.7"/>',
    out: '<path d="M13.5 4.5H7A1.5 1.5 0 0 0 5.5 6v12A1.5 1.5 0 0 0 7 19.5h6.5"/><path d="M10.5 12H20M16.5 8.5 20 12l-3.5 3.5"/>',
    devices: '<rect x="3" y="5" width="12" height="9.5" rx="1.6"/><path d="M6 18.5h6"/><rect x="16.5" y="9" width="5" height="10" rx="1.4"/>',
  });
  const ACCT_PITCH = "The same planner and money on your phone, tablet and laptop. Everything is encrypted on this device before it's saved, so only you can read it.";
  const acctBtns = () => `<span class="lf-tools"><button type="button" class="btn small" data-act="account" data-k="in">Sign in</button><button type="button" class="btn small primary" data-act="account" data-k="up">Create an account</button></span>`;
  const acctOffer = () => `<div class="set-line acct-offer"><span>Use Kaizen on all your devices<small>${ACCT_PITCH}</small></span>${acctBtns()}</div>`;
  const syncDot = () => `<span class="sync-dot" data-s="${notKept() ? "nostore" : cloud.status}"></span><span class="sync-text">${esc(syncText())}</span>`;

  function accountHTML() {
    if (window.claude?.use) return `<h3>Account</h3><p class="hint">${cloud.col ? "Here on claude.ai your data is saved to your Claude account, so there's nothing to set up. " : ""}An ID and a password are for the Kaizen website, to have the same data on all your devices.</p>`;
    if (!canSignIn()) return "";
    if (!acct.me) return `<h3>Account</h3>${acctOffer()}`;
    const row = (k, ic, title, note) => `<button type="button" class="data-row" data-act="account" data-k="${k}"><span class="data-ico">${svg(ic)}</span><span class="data-txt"><b>${title}</b><small>${note}</small></span><span class="data-go">${svg("right")}</span></button>`;
    return `<h3>Account</h3>
      <div class="data-card">
        <div class="data-row acct-me"><span class="data-ico">${svg("person")}</span><span class="data-txt"><b>${esc(acct.me.id)}</b><small class="sync-line">${syncDot()}</small></span></div>
        ${row("pass", "key", "Change password", "Your other devices get signed out.")}
        ${row("code", "shield", "Get a new recovery code", "The way back in if you forget your password.")}
        ${row("out", "out", "Sign out", "Takes your data off this device. It stays in your account.")}
        ${row("all", "devices", "Sign out on all devices", "For a lost phone, or a computer you forgot about.")}
        ${row("delete", "trash", "Delete account", "Removes your ID and everything saved in your account.")}
      </div>`;
  }
  /* The same, short, on the planner's Me page. */
  function accountCard() {
    if (!canSignIn()) return "";
    return `<section class="lf-card" id="life-account"><header class="lf-ch"><h2>Account</h2></header>${acct.me
      ? `<div class="set-line acct-offer"><span>${esc(acct.me.id)}<small class="sync-text">${esc(syncText())}</small></span><span class="lf-tools"><button type="button" class="btn small" data-act="account" data-k="open">Account settings</button></span></div>`
      : acctOffer()}</section>`;
  }
  function openAccount() { settingsSheet("set-account"); }
  const accountDo = (k) => ({ in: signInSheet, up: signUpSheet, open: openAccount, pass: passwordSheet, code: newCodeSheet, out: signOutSheet, all: () => signOutSheet(true), delete: deleteSheet })[k]?.();

  /* ---------- the parts of the forms ---------- */
  const PASS_NOTE = "At least 10 characters. A few random words work well.", ID_NOTE = "3 or more letters or numbers. It doesn't have to be your name or your email.";
  const idField = (v = "", note = "") => `<label class="field"><span class="lab">ID</span><input class="input" id="a-id" name="username" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" maxlength="60" value="${esc(v)}"${note ? ' aria-describedby="h-a-id"' : ""}>${note ? `<span class="hint" id="h-a-id">${note}</span>` : ""}</label>`;
  const passField = (id, label, note = "", focus = false) => `<div class="field"><label class="lab" for="${id}">${label}</label><span class="pass-in"><input class="input" type="password" id="${id}" name="${note ? "new-" : ""}password" autocomplete="${note ? "new" : "current"}-password" autocapitalize="none" autocorrect="off" spellcheck="false" maxlength="200"${note ? ` aria-describedby="h-${id}"` : ""}${focus ? " autofocus" : ""}><button type="button" class="icon-btn" data-act="sheet" data-k="eye:${id}" aria-pressed="false" aria-label="Show password">${svg("eye")}</button></span>${note ? `<span class="hint" id="h-${id}">${note}</span>` : ""}</div>`;
  const whoseField = () => `<input class="sr" type="text" name="username" autocomplete="username" value="${esc(acct.me.id)}" readonly tabindex="-1" aria-hidden="true">`; // tells a password manager which one this is
  const linkTo = (k, label) => `<button type="button" class="linkish" data-act="sheet" data-k="to:${k}">${label}</button>`;
  /* Something of their own is already on this device: it can join the account, or make way for it. */
  function ownData() {
    const s = state.settings, bare = emptyState(s.currency, s.skin, s.mode, s); bare.life.set.look = lifeOf().set.look;
    return !state.sample && JSON.stringify(docsOf(state)) !== JSON.stringify(docsOf(bare));
  }
  const hereField = () => (ownData() ? `<fieldset class="field acct-here"><legend class="lab">What's already on this device</legend>
      <label class="check"><input type="radio" name="a-here" value="add" checked><span>Add it to my account<small>Nothing gets lost.</small></span></label>
      <label class="check"><input type="radio" name="a-here" value="drop"><span>Replace it with what's in my account<small>What's here now is removed from this device.</small></span></label></fieldset>` : "");
  const keepHere = () => $("#sheet-card input[name=a-here]:checked")?.value === "add";

  /* Long beats complicated. What's refused is what gets guessed first: well-known passwords, runs of keys, and the ID itself. */
  const GUESSED = /passw[o0]rd|qwerty|asdfgh|zxcvbn|1q2w3e4r|iloveyou|welcome|letmein|admin|login|kaizen|monkey|dragon|football|cricket|sunshine|princess|superman|batman|secret|india|abcd?e?f?g?|0?1234?5?6?7?8?9?0?|9?8?7?6?54321|(19|20)\d\d/g;
  function weakPass(p, id) {
    if ([...p].length < 10) return "Your password needs at least 10 characters. A few random words work well.";
    const low = p.toLowerCase(), name = id.split("@")[0], left = (name.length > 2 ? low.replaceAll(name, "") : low).replace(GUESSED, "").replace(/[^\p{L}\p{N}]/gu, "");
    return new Set(low).size < 5 || left.length < 5 ? "That one is easy to guess. A few random words are better." : "";
  }
  function whyNot(r, wrong = "") {
    if (r.error === "wait") return `Too many tries. Wait ${r.wait > 5400 ? plural(Math.ceil(r.wait / 3600), "hour") : plural(Math.ceil(r.wait / 60), "minute")} and try again.`;
    return {
      wrong, taken: "Someone already uses that ID. Pick another one.", offline: "Can't reach your account. Check your internet connection and try again.",
      full: "There's no room for new accounts right now. Try again another day.", "signed-out": "This device has been signed out. Sign in again first.",
    }[r.error] || "Something went wrong. Try again in a minute.";
  }
  /* A form that waits for an answer: the button says what's going on, and `run` gives back what went wrong, if anything. */
  function loginForm({ title, body, button, busy, danger = false, run }) {
    openSheet({
      title, body: `${body}<p class="err" id="e-login" role="alert" hidden></p>`,
      foot: `<button type="button" class="btn" data-sheet-close>Cancel</button><button type="submit" class="btn ${danger ? "danger" : "primary"}">${button}</button>`,
      onAct(k, el) {
        const [what, v] = k.split(":");
        if (what === "to") { const id = val("a-id"); ({ in: signInSheet, up: signUpSheet, recover: recoverSheet })[v](v === "up" ? undefined : id); return; }
        const box = document.getElementById(v), show = box.type === "password";
        box.type = show ? "text" : "password"; el.setAttribute("aria-pressed", String(show)); el.innerHTML = svg(show ? "eye-off" : "eye");
      },
      onMount(card) {
        card.addEventListener("input", (e) => {
          showErr("e-login", "");
          if (e.target.id !== "a-new") return;
          const p = e.target.value, long = [...p].length, weak = weakPass(p, cleanId(val("a-id") || acct.me?.id)), h = $("#h-a-new");
          h.textContent = long < 10 ? PASS_NOTE : weak || (long < 16 ? "Good password. Longer is even better." : "Strong password.");
          h.dataset.s = long < 10 ? "" : weak ? "bad" : "good";
        });
      },
      onSubmit() {
        const btn = $("#sheet-foot [type=submit]"); if (btn.disabled) return false;
        for (const x of $$("#sheet-body .pass-in input")) x.type = "password"; // so a password manager offers to save it
        const h = $("#h-a-new"); if (h) { h.textContent = PASS_NOTE; h.dataset.s = ""; } // what's wrong is said once, below
        btn.disabled = true; btn.textContent = busy; showErr("e-login", "");
        run().catch((e) => { console.error(e); return whyNot({}); }).then((msg) => {
          if (!btn.isConnected) { if (msg) toast(msg); return; } // the form was closed in the meantime
          btn.disabled = false; btn.textContent = button;
          if (msg) showErr("e-login", msg);
        });
        return false;
      },
    });
  }

  /* ---------- the forms ---------- */
  function signInSheet(id = "") {
    loginForm({
      title: "Sign in", button: "Sign in", busy: "Signing in…",
      body: `${idField(id)}${passField("a-pass", "Password", "", !!id)}<p class="acct-links">${linkTo("recover", "Forgot your password?")}${linkTo("up", "Create an account")}</p>${hereField()}
        <p class="hint">On a shared computer, sign out when you're done. That takes your data off it.</p>`,
      async run() {
        const who = cleanId(val("a-id")), pass = $("#a-pass").value;
        if (!who || !pass) return "Type your ID and your password.";
        const r = await signIn(who, pass, keepHere());
        if (r.error) return whyNot(r, "That ID and password don't go together. Check both and try again.");
        closeSheet(); toast(cloud.status === "synced" ? `Signed in as ${who}` : "Signed in. Your data comes in as soon as your account can be reached.");
      },
    });
  }
  function signUpSheet() {
    loginForm({
      title: "Create an account", button: "Create account", busy: "Creating your account…",
      body: `<p class="sheet-intro">${ACCT_PITCH}</p>${idField("", ID_NOTE)}${passField("a-new", "Password", PASS_NOTE)}
        <p class="hint">${state.sample ? "The example is cleared, so you start with your own days and money." : "What's on this device goes into your account."}</p>
        <p class="acct-links">${linkTo("in", "I already have an account")}</p>`,
      async run() {
        const id = cleanId(val("a-id")), pass = $("#a-new").value;
        if (!okId(id)) return "Pick an ID with 3 to 60 letters or numbers. Dots, dashes and @ are fine too.";
        const weak = weakPass(pass, id); if (weak) return weak;
        const r = await signUp(id, pass);
        if (r.error) return whyNot(r);
        codeSheet(r.code, "Your account is ready.");
      },
    });
  }
  function recoverSheet(id = "") {
    loginForm({
      title: "Forgot your password?", button: "Set new password", busy: "Checking…",
      body: `<p class="sheet-intro">Use the recovery code you saved when you made your account, and pick a new password.</p>${idField(id)}
        <label class="field"><span class="lab">Recovery code</span><input class="input rc-in" id="a-rc" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" maxlength="40" placeholder="XXXXX-XXXXX-XXXXX-XXXXX-XXXXX"></label>
        ${passField("a-new", "New password", PASS_NOTE)}${hereField()}
        <p class="hint">Your other devices get signed out. Without your password or this code nobody can open your data, so there's no other way to reset it.</p>`,
      async run() {
        const who = cleanId(val("a-id")), code = val("a-rc"), pass = $("#a-new").value;
        if (!who) return "Type your ID.";
        if (cleanCode(code).length !== 25) return "A recovery code has 25 letters and numbers. Check that none are missing.";
        const weak = weakPass(pass, who); if (weak) return weak;
        const r = await recover(who, code, pass, keepHere());
        if (r.error) return whyNot(r, "That ID and recovery code don't go together. Check both and try again.");
        codeSheet(r.code, "You're signed in with your new password. The old recovery code no longer works, so here's a new one.");
      },
    });
  }
  /* Shown once. Closing it without saving the code brings up a way back to it. */
  function codeSheet(code, first) {
    let done = false;
    openSheet({
      title: "Save your recovery code",
      body: `<p class="sheet-intro">${first} If you ever forget your password, this code is the only way back to your data. Nobody can look it up for you, so keep it in a password manager or on paper.</p>
        <output class="rc" aria-label="Recovery code">${code}</output>
        <div class="row-btns"><button type="button" class="btn small" data-act="sheet" data-k="copy">${svg("copy")}Copy</button><button type="button" class="btn small" data-act="sheet" data-k="file">${svg("download")}Download</button></div>
        <label class="check"><input type="checkbox" id="a-saved"><span>I've saved it somewhere safe</span></label><p class="err" id="e-login" role="alert" hidden></p>`,
      foot: `<button type="submit" class="btn primary">Done</button>`,
      onAct(k) {
        if (k === "file") saveFile("kaizen-recovery-code.txt", `Kaizen recovery code\r\n\r\n${code}\r\n\r\nWith this code and your ID you can set a new password. Keep it somewhere safe, and don't share it.\r\n`, "text/plain");
        else navigator.clipboard.writeText(code).then(() => toast("Copied"), () => toast("Copying isn't allowed here. Select the code instead."));
      },
      onSubmit() { done = $("#a-saved").checked; if (!done) { showErr("e-login", "Save the code first, then tick the box."); return false; } },
      onClose() { if (!done) toast("Your recovery code isn't saved yet.", { action: { label: "Show it", run: () => codeSheet(code, first) } }); },
    });
  }
  function passwordSheet() {
    loginForm({
      title: "Change password", button: "Change password", busy: "Changing…",
      body: `${whoseField()}${passField("a-pass", "Password now")}${passField("a-new", "New password", PASS_NOTE)}<p class="hint">Your other devices get signed out and need the new one.</p>`,
      async run() {
        const pass = $("#a-new").value, weak = weakPass(pass, acct.me.id); if (weak) return weak;
        const r = await changeLogin($("#a-pass").value, pass);
        if (r.error) return whyNot(r, "That's not the password you use now.");
        closeSheet(); toast("Password changed");
      },
    });
  }
  function newCodeSheet() {
    loginForm({
      title: "Get a new recovery code", button: "Get a new code", busy: "Making a code…",
      body: `<p class="sheet-intro">The code you have now stops working.</p>${whoseField()}${passField("a-pass", "Password")}`,
      async run() {
        const r = await changeLogin($("#a-pass").value);
        if (r.error) return whyNot(r, "That's not your password.");
        codeSheet(r.code, "Here's your new code.");
      },
    });
  }
  function signOutSheet(all = false) {
    let warned = false;
    loginForm({
      title: all ? "Sign out on all devices" : "Sign out", button: "Sign out", busy: "Signing out…",
      body: `<p class="sheet-intro">${all ? "Every device gets signed out, this one too. Your data leaves each of them the next time Kaizen opens there, and stays in your account." : "Your data is taken off this device and stays in your account."}</p>
        ${all ? "" : `<label class="check"><input type="checkbox" id="a-copy"><span>Keep a copy on this device<small>Only if nobody else uses it.</small></span></label>`}`,
      async run() {
        const copy = !!$("#a-copy")?.checked;
        if (unsynced) { await syncAccount(true); if (unsynced) await syncAccount(true); }
        if (unsynced && !copy && !warned) { warned = true; return "Your last changes aren't in your account yet. Try again when you're online, or sign out once more to lose them."; }
        const r = await signOut({ everywhere: all, copy });
        if (r.error) return whyNot(r);
      },
    });
  }
  function deleteSheet() {
    loginForm({
      title: "Delete account", button: "Delete account", busy: "Deleting…", danger: true,
      body: `<p class="sheet-intro">This removes your ID and everything saved in your account, for good. Devices that are signed in keep the copy they have.</p>${whoseField()}${passField("a-pass", "Password")}`,
      async run() {
        const r = await deleteLogin($("#a-pass").value);
        if (r.error) return whyNot(r, "That's not your password.");
        closeSheet(); render(); toast("Account deleted. Your data is still on this device.");
      },
    });
  }
