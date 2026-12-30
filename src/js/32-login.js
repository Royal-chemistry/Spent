  /* ================= signing in: an ID and a password, and the same data on every device =================
     Nothing readable leaves this device. The password is worked here into two unrelated values: one proves to the server
     who you are, the other locks the key your data is encrypted with. The server gets only the first, and keeps a hash of it.
     Its side is in supabase/migrations. On claude.ai this stays off: data is saved to the Claude account there. */
  const SERVER = { url: "", key: "" }; // build.py fills these in for the website
  const canSignIn = () => !!(SERVER.url && window.crypto?.subtle && window.CompressionStream && window.indexedDB && !window.claude?.use && window.top === window);
  const acct = { me: null, base: {}, gen: "", names: new Map(), fresh: false, busy: null, again: false, timer: 0 };

  const utf8 = (s) => new TextEncoder().encode(s), hexOf = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
  const toB64 = (b) => { const a = new Uint8Array(b); let s = ""; for (let i = 0; i < a.length; i += 32768) s += String.fromCharCode(...a.subarray(i, i + 32768)); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); };
  const fromB64 = (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
  const randomBytes = (n) => crypto.getRandomValues(new Uint8Array(n));

  /* Several unrelated keys out of one secret, each for one job. None of them can be read back out of the browser. */
  async function keyring(secret, what) {
    const k = await crypto.subtle.importKey("raw", secret, "HKDF", false, ["deriveBits", "deriveKey"]);
    const job = (x) => ({ name: "HKDF", hash: "SHA-256", salt: new Uint8Array(32), info: utf8(`kaizen ${what} ${x}`) });
    return {
      proof: async () => hexOf(await crypto.subtle.deriveBits(job("proof"), k, 256)),
      lock: () => crypto.subtle.deriveKey(job("lock"), k, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]),
      names: () => crypto.subtle.deriveKey(job("names"), k, { name: "HMAC", hash: "SHA-256", length: 256 }, false, ["sign"]),
    };
  }
  /* 600,000 rounds make every guess slow, for anyone who ever got hold of the server's data. */
  async function fromPassword(id, pass) {
    const k = await crypto.subtle.importKey("raw", utf8(pass.normalize("NFKC")), "PBKDF2", false, ["deriveBits"]);
    return keyring(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: utf8("kaizen/v1/" + id), iterations: 600000 }, k, 256), "password");
  }
  const whoOf = async (id) => hexOf(await crypto.subtle.digest("SHA-256", utf8("kaizen/id/v1/" + id)));
  const cleanId = (v) => String(v || "").normalize("NFKC").trim().toLowerCase();
  const okId = (id) => /^[a-z0-9][a-z0-9._@+-]{2,59}$/.test(id);

  /* The recovery code: 25 letters and digits, without the ones that look alike. */
  const CODE_ABC = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
  const newCode = () => [...randomBytes(25)].map((b) => CODE_ABC[b & 31]).join("").replace(/.{5}(?=.)/g, "$&-");
  const cleanCode = (v) => String(v || "").toUpperCase().replace(/O/g, "0").replace(/[IL]/g, "1").replace(/[^0-9A-Z]/g, "");
  const fromCode = (code) => keyring(utf8(cleanCode(code)), "recovery");

  /* `label` says what a locked text is for, so one that's put in another place won't open. */
  async function lockUp(key, bytes, label) {
    const iv = randomBytes(12), body = await crypto.subtle.encrypt({ name: "AES-GCM", iv, additionalData: utf8(label) }, key, bytes);
    const out = new Uint8Array(12 + body.byteLength); out.set(iv); out.set(new Uint8Array(body), 12);
    return toB64(out);
  }
  async function unlock(key, text, label) {
    const a = fromB64(text);
    return new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv: a.subarray(0, 12), additionalData: utf8(label) }, key, a.subarray(12)));
  }
  const pipe = async (bytes, by) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(by)).arrayBuffer());
  async function dataKeys(raw) { const k = await keyring(raw, "data"); return { lock: await k.lock(), names: await k.names() }; }
  async function docId(name) {
    let id = acct.names.get(name);
    if (!id) acct.names.set(name, (id = toB64(await crypto.subtle.sign("HMAC", acct.me.names, utf8(name))).slice(0, 22)));
    return id;
  }
  /* The 2 in the label keeps out a page that was opened before people, books and workouts came: it would save the planner without them.
     It can't open these, so it leaves them alone and holds on to its own changes, which join the rest once it's reloaded. */
  const sealDoc = async (id, rev, name, text) => lockUp(acct.me.lock, await pipe(utf8(`{"name":${JSON.stringify(name)},"doc":${text}}`), new CompressionStream("gzip")), `2/${id}/${rev}`);
  const openDoc = async (id, d) => {
    const as = (label) => unlock(acct.me.lock, d.body, label), plain = await as(`2/${id}/${d.rev}`).catch(() => as(`${id}/${d.rev}`)); // saved before that
    return JSON.parse(new TextDecoder().decode(await pipe(plain, new DecompressionStream("gzip"))));
  };

  /* The keys are kept in the browser's own database, which lets code use a key but never read it. */
  const keep = (mode, run) => new Promise((yes, no) => {
    const open = indexedDB.open("kaizen", 1);
    open.onupgradeneeded = () => open.result.createObjectStore("login");
    open.onerror = () => no(open.error);
    open.onsuccess = () => {
      const db = open.result, tx = db.transaction("login", mode), q = run(tx.objectStore("login"));
      tx.oncomplete = () => { db.close(); yes(q?.result); };
      tx.onabort = tx.onerror = () => { db.close(); no(tx.error); };
    };
  });
  const kept = (k) => keep("readonly", (s) => s.get(k)).catch(() => undefined);
  const putAway = (k, v) => keep("readwrite", (s) => s.put(v, k)).catch(() => {}); // private windows may refuse: signed in until the tab closes
  const throwOut = (k) => keep("readwrite", (s) => s.delete(k)).catch(() => {});

  /* One question to the server. Whatever goes wrong comes back as { error }, "offline" when there was no answer. */
  async function ask(what, body) {
    try {
      const text = JSON.stringify(body); // a small one still goes out when the page is closed right after
      const r = await fetch(`${SERVER.url}/rpc/kaizen_${what}`, { method: "POST", headers: { "Content-Type": "application/json", apikey: SERVER.key }, body: text, keepalive: text.length < 60000, credentials: "omit", referrerPolicy: "no-referrer", cache: "no-store", signal: AbortSignal.timeout?.(30000) });
      return r.ok ? await r.json() : { error: r.status >= 500 || r.status === 429 ? "offline" : "bad" };
    } catch { return { error: "offline" }; }
  }

  /* Anything that could be a guess is put on record first and checked in a second request, so there's no way to guess without being counted. */
  const askAs = async (what, who, proof, body) => { const r = await ask("try", { who, proof }); return r.error ? r : ask(what, body); };
  /* An answer can get lost after the server did its part. Signing in shows whether it did. */
  const orSignIn = async (r, who, proof) => { if (r.error !== "offline") return r; const s = await askAs("signin", who, proof, { who, proof }); return s.error ? r : s; };

  /* ---------- in and out ---------- */
  const TAB_KEY = "kaizen.login"; // changes when someone signs in or out, so other open tabs start over
  const tellTabs = () => { try { localStorage.setItem(TAB_KEY, uid()); } catch { /* storage blocked */ } };
  window.addEventListener("storage", (e) => { if (e.key === TAB_KEY) location.reload(); });

  async function signUp(id, pass) {
    const raw = randomBytes(32), code = newCode(), p = await fromPassword(id, pass), c = await fromCode(code);
    const locked = await lockUp(await p.lock(), raw, "key"), rlocked = await lockUp(await c.lock(), raw, "key");
    const who = await whoOf(id), proof = await p.proof(), r = await orSignIn(await askAs("signup", who, proof, { who, proof, locked, code: await c.proof(), rlocked }), who, proof);
    if (r.error) return r;
    await enter(id, r.token, locked, raw);
    if (state.sample) state = ownState();
    acct.fresh = false; commit();
    await syncAccount(true); tellTabs();
    return { code };
  }
  /* `mine`: what's already on this device goes into the account too. Otherwise the account's data takes its place. */
  async function signIn(id, pass, mine) {
    const p = await fromPassword(id, pass), who = await whoOf(id), proof = await p.proof(), r = await askAs("signin", who, proof, { who, proof });
    if (r.error) return r;
    return comeIn(id, r.token, r.locked, await unlock(await p.lock(), r.locked, "key"), mine);
  }
  async function comeIn(id, token, locked, raw, mine) {
    const gen = acct.gen, own = state.sample ? ownLife(state.life) : null;
    await enter(id, token, locked, raw);
    // Signed out before with a copy left here, or with something unsaved: carry on from the last version both sides had
    const b = await kept("base");
    if (mine && !own && b && b.gen === gen && b.owner === (await docId("owner"))) Object.assign(acct, { base: b.docs, gen, fresh: false });
    unsynced = mine && !own;
    if (!unsynced) state = emptyState(state.settings.currency, state.settings.skin, state.settings.mode, null, state.settings);
    ui.bannerHidden = false;
    writeLocal();
    await syncAccount(true);
    applyTheme(); render();
    if (own?.touched) { state = normalize({ ...state, life: mergeLife(state.life, own) }); commit(); } // things added to the example come along
    tellTabs();
    return {};
  }
  async function enter(id, token, locked, raw) {
    const keys = await dataKeys(raw);
    Object.assign(acct, { me: { id, token, locked, ...keys }, names: new Map(), fresh: true, base: {}, gen: "" });
    await putAway("me", acct.me);
  }
  /* The example with someone's own look and additions, minus the example. */
  function ownState() { const life = starterKit(ownLife(state.life)); life.set.look = state.life.set.look; return { ...emptyState(state.settings.currency, state.settings.skin, state.settings.mode, state.settings), life }; }

  /* Forgot the password: the recovery code opens the key, and a new password and a new code lock it again. */
  async function recover(id, code, pass, mine) {
    const who = await whoOf(id), c = await fromCode(code), old = { who, code: await c.proof() }, r = await askAs("recover", who, old.code, old);
    if (r.error) return r;
    const raw = await unlock(await c.lock(), r.rlocked, "key"), fresh = newCode(), p = await fromPassword(id, pass), n = await fromCode(fresh);
    const locked = await lockUp(await p.lock(), raw, "key"), proof = await p.proof();
    const s = await orSignIn(await ask("recover", { ...old, new_proof: proof, new_locked: locked, new_code: await n.proof(), new_rlocked: await lockUp(await n.lock(), raw, "key") }), who, proof);
    if (s.error) return s;
    await comeIn(id, s.token, locked, raw, mine);
    return { code: fresh };
  }
  /* A new password (which signs out other devices) or a new recovery code. Both ask for the password in use. */
  async function changeLogin(pass, next) {
    const { id, token, locked } = acct.me, p = await fromPassword(id, pass);
    let raw; try { raw = await unlock(await p.lock(), locked, "key"); } catch { return { error: "wrong" }; }
    const body = { token, proof: await p.proof() }, out = {};
    if (next) { const n = await fromPassword(id, next); body.new_proof = await n.proof(); body.new_locked = await lockUp(await n.lock(), raw, "key"); }
    else { out.code = newCode(); const n = await fromCode(out.code); body.new_code = await n.proof(); body.new_rlocked = await lockUp(await n.lock(), raw, "key"); }
    const who = await whoOf(id); let r = await askAs("change", who, body.proof, body);
    if (next) r = await orSignIn(r, who, body.new_proof);
    if (r.error) return r;
    if (next) { Object.assign(acct.me, { token: r.token || token, locked: body.new_locked }); await putAway("me", acct.me); }
    return out;
  }
  async function deleteLogin(pass) {
    const { id, token } = acct.me, proof = await (await fromPassword(id, pass)).proof(), r = await askAs("delete", await whoOf(id), proof, { token, proof });
    if (r.error) return r;
    await forget(); tellTabs(); writeLocal(); setSync("local");
    return {};
  }
  async function forget(copy) {
    clearTimeout(acct.timer);
    Object.assign(acct, { me: null, base: {}, gen: copy ? acct.gen : "", names: new Map(), fresh: false, timer: 0 });
    await throwOut("me"); if (!copy) await throwOut("base");
  }
  /* Signing out also takes the data off this device, unless a copy is wanted. The page starts over, so nothing stays in memory either. */
  async function signOut({ everywhere = false, copy = false } = {}) {
    const r = await ask("signout", { token: acct.me.token, everywhere });
    if (everywhere && r.error) return r; // the other devices are still in
    await forget(copy);
    await leave(copy, copy ? "Signed out. A copy of your data stays on this device." : "Signed out. Your data is no longer on this device.");
    return {};
  }
  const NOTE_KEY = "kaizen.note";
  async function leave(copy, note) {
    if (!copy) {
      unsynced = false; state = sampleState({ ...state.settings, scene: null, music: null }, state.life.set.look);
      try { localStorage.removeItem(PREFS_KEY); await caches.delete(DATA_CACHE); } catch { /* storage blocked */ }
    }
    writeLocal();
    try { sessionStorage.setItem(NOTE_KEY, note); } catch { /* storage blocked */ }
    tellTabs();
    location.reload();
  }
  /* This sign-in is over. When it was ended on purpose, from another device, what the account has leaves this one.
     Otherwise, or when something here isn't in the account yet, everything stays where it is. */
  async function lapsed(me, ended) {
    const now = await kept("me");
    if (now && now.token !== me.token) { location.reload(); return; } // signed in again in another tab
    const go = ended && !unsynced;
    await forget(!go);
    if (go) { await leave(false, "You were signed out from another device. Sign in again to see your data."); return; }
    writeLocal(); tellTabs(); setSync("local"); render();
    toast(unsynced ? "You've been signed out, and your last changes are only on this device." : "You've been signed out. Sign in again to keep your devices the same.", { action: { label: "Sign in", run: () => signInSheet(me.id) } });
  }

  /* ---------- keeping devices the same ---------- */
  /* Both this device and another changed the same part. Changes to different things are all kept; where both changed the very same
     thing, this device's version stays, except right after signing in, when the account's does. A change always beats a deletion. */
  function merge3(was, mine, theirs) {
    const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
    if (same(mine, theirs) || same(mine, was)) return theirs;
    if (same(theirs, was) || theirs === undefined) return mine;
    if (mine === undefined) return theirs;
    const obj = (x) => x && typeof x === "object" && !Array.isArray(x), both = Array.isArray(mine) && Array.isArray(theirs);
    const named = (l) => Array.isArray(l) && l.every((x) => typeof x === "string" || (obj(x) && x.id !== undefined));
    if (named(mine) && named(theirs)) {
      const by = (l) => new Map((named(l) ? l : []).map((x) => [x.id ?? x, x])), [w, m, t] = [was, mine, theirs].map(by);
      return [...new Set([...m.keys(), ...t.keys()])].map((id) => merge3(w.get(id), m.get(id), t.get(id))).filter((x) => x !== undefined);
    }
    if (both && mine.length === theirs.length) return mine.map((x, i) => merge3(was?.[i], x, theirs[i]));
    if (obj(mine) && obj(theirs)) {
      const out = {};
      for (const k of new Set([...Object.keys(mine), ...Object.keys(theirs)])) { const v = merge3(was?.[k], mine[k], theirs[k]); if (v !== undefined) out[k] = v; }
      return out;
    }
    return acct.fresh ? theirs : mine;
  }
  const docsNow = () => (state.sample ? {} : docsOf(state));
  /* One of a set of documents, the way this version writes it. A setting that came with an update then never looks like a change. */
  const asNow = (docs, name) => { const s = docs[name] && stateFromDocs({ meta: docs.meta, life: docs.life, [name]: docs[name] }); return (s && docsOf(s)[name]) || docs[name]; };
  const changed = (docs) => [...new Set([...Object.keys(docs), ...Object.values(acct.base).map((b) => b.name)])]
    .map((name) => ({ name, was: acct.base[acct.names.get(name)], text: JSON.stringify(docs[name] || emptyDoc(name)) }))
    .filter((d) => (d.was ? d.was.text !== d.text : docs[d.name]));

  /* Someone's in the middle of something that points at what's here now: a form, or an Undo still on screen. */
  const midway = () => !$("#sheet").hidden || (!$("#toast").hidden && !!$("#toast-undo"));

  function queueAccount(ms = 1200) { clearTimeout(acct.timer); acct.timer = setTimeout(syncAccount, ms); }
  /* One at a time: asked for during another, a second one follows it. `now` brings news in even under an open form. */
  function syncAccount(now) {
    if (!acct.me) return Promise.resolve();
    if (acct.busy) { acct.again = true; return acct.busy; }
    clearTimeout(acct.timer); acct.timer = 0;
    return (acct.busy = exchange(now).finally(() => { acct.busy = null; if (acct.again && acct.me) queueAccount(); acct.again = false; }));
  }
  async function exchange(now) {
    const me = acct.me;
    try {
      for (let round = 0; round < 5; round++) {
        if (state.sample) { unsynced = false; acct.base = {}; } // the example never goes into an account: what's in there comes back
        if (!unsynced && !now && midway()) { queueAccount(3000); return; }
        const put = {}, sent = {};
        if (unsynced) {
          setSync("saving");
          const docs = docsNow();
          for (const name of [...Object.keys(docs), ...Object.values(acct.base).map((b) => b.name)]) await docId(name);
          for (const { name, was, text } of changed(docs)) {
            const id = acct.names.get(name), rev = was ? was.rev : 0;
            put[id] = { rev, body: await sealDoc(id, rev + 1, name, text) };
            sent[id] = { name, text };
          }
        }
        const r = await ask("sync", { token: me.token, have: Object.fromEntries(Object.entries(acct.base).map(([id, b]) => [id, b.rev])), put });
        const news = r.error ? [] : await Promise.all(Object.entries(r.docs).map(async ([id, d]) => ({ id, rev: d.rev, ...(await openDoc(id, d)) })));
        if (acct.me !== me) return; // signed out in the meantime
        if (r.error === "signed-out") { await lapsed(me, r.ended); return; }
        if (r.error) { setSync(SYNC_TEXT[r.error] ? r.error : "slow"); queueAccount(r.error === "full" ? 600000 : 30000); return; }
        const stored = Object.entries(r.saved);
        if (Object.keys(put).length && !stored.length && !news.length) throw new Error("nothing was saved");
        // From here on nothing waits until it's all in, so nothing typed meanwhile can get lost
        const before = { ...acct.base }, later = news.length > 0 && !now && midway();
        for (const [id, rev] of stored) acct.base[id] = { ...sent[id], rev };
        if (news.length && !later) {
          const docs = docsNow(), mine = { ...docs }; let was, theirs;
          for (const d of news) {
            if (d.rev < before[d.id]?.rev) unsynced = true; // the server went back in time: this device's version goes up again
            else if (!unsynced) docs[d.name] = d.doc;
            else {
              was ||= Object.fromEntries(Object.values(before).map((b) => [b.name, JSON.parse(b.text)]));
              theirs ||= { ...was, ...Object.fromEntries(news.map((n) => [n.name, n.doc])) };
              docs[d.name] = merge3(asNow(was, d.name), asNow(mine, d.name), asNow(theirs, d.name));
            }
            acct.base[d.id] = { name: d.name, rev: d.rev, text: JSON.stringify(d.doc) };
            acct.names.set(d.name, d.id);
          }
          const next = stateFromDocs(docs);
          if (next && JSON.stringify(next) !== JSON.stringify(state)) { state = next; applyTheme(); render(); syncReminders(); }
        }
        const any = stored.length || (news.length && !later) || !acct.gen;
        acct.fresh = false; unsynced = unsynced && changed(docsNow()).length > 0;
        if (any) { acct.gen = uid(); writeLocal(); await putAway("base", { owner: await docId("owner"), gen: acct.gen, docs: acct.base }); }
        if (later) { queueAccount(3000); break; }
        if (!unsynced) break;
      }
      setSync(unsynced ? "saving" : "synced");
      if (unsynced && !acct.timer) queueAccount();
    } catch (e) { // something that can't be opened or read: this device keeps its own copy
      console.error(e);
      if (acct.me === me) setSync("slow");
    }
  }
  /* Looks for changes from other devices once a minute while the app is in view, and when it's opened again (70-events.js). */
  setInterval(() => { if (acct.me && !document.hidden && !acct.timer) syncAccount(); }, 60000);
  document.addEventListener("visibilitychange", () => { if (document.hidden && acct.timer) syncAccount(); });
  window.addEventListener("online", () => syncAccount());
  /* Regulars that add themselves wait for news from other devices, so what one added or removed isn't added again. */
  const catchUp = () => (acct.me ? syncAccount().then(runAuto) : runAuto());

  async function initLogin() {
    if (!canSignIn()) return;
    try { const note = sessionStorage.getItem(NOTE_KEY); if (note) { sessionStorage.removeItem(NOTE_KEY); toast(note); } } catch { /* storage blocked */ }
    const me = await kept("me"), b = me && (await kept("base"));
    if (!me) return;
    // The last version both sides had only counts when it goes with the copy in this browser. If not, the two are joined and nothing is dropped
    const known = !!b && b.gen === acct.gen;
    Object.assign(acct, { me, base: known ? b.docs : {}, gen: known ? b.gen : "", fresh: !known });
    setSync("connecting");
    if (ui.view === "life") render();
    await syncAccount();
  }
