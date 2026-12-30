  /* ================= the song that's playing =================
     YouTube Music and Apple Music don't tell websites what's playing. ListenBrainz and Last.fm do: a browser extension or
     an app sends them each song, and Kaizen reads the current one there by your user name. It's only shown, never saved. */
  function cleanMusic(m) {
    const from = m?.from === "fm" ? "fm" : "lb", user = String(m?.user ?? "").trim().slice(0, 64), key = /^[0-9a-f]{32}$/i.test(m?.key) ? m.key : "";
    return from === "fm" && !key ? { from, user: "", key: "" } : { from, user, key: from === "fm" ? key : "" };
  }
  const MUSIC = { lb: "ListenBrainz", fm: "Last.fm" };
  const SONG_ERR = {
    user: "There's no one with that name there. Check the spelling.", key: "Last.fm doesn't know that key. Copy it again from your API account page.",
    hidden: "That profile keeps its songs private. Turn that off in your Last.fm privacy settings.", busy: "That service isn't answering right now. Try again in a minute.",
  };
  /* The song now, or null when nothing's playing. Throws one of the reasons above. */
  async function songNow({ from, user, key }) {
    const url = from === "fm" ? `https://ws.audioscrobbler.com/2.0/?method=user.getrecenttracks&format=json&limit=1&user=${encodeURIComponent(user)}&api_key=${key}` : `https://api.listenbrainz.org/1/user/${encodeURIComponent(user)}/playing-now`;
    let r, d;
    try { r = await fetch(url, { credentials: "omit", referrerPolicy: "no-referrer", cache: "no-store", signal: AbortSignal.timeout(12000) }); d = await r.json(); } catch { throw new Error("busy"); }
    if (from === "fm") {
      if (d?.error) throw new Error({ 6: "user", 10: "key", 26: "key", 17: "hidden" }[d.error] || "busy");
      const t = [d?.recenttracks?.track].flat()[0];
      return t?.["@attr"]?.nowplaying === "true" ? tidySong(t.name, t.artist?.["#text"] || t.artist?.name, "") : null;
    }
    if (r.status === 404) throw new Error("user");
    if (!r.ok) throw new Error("busy");
    const m = d?.payload?.listens?.[0]?.track_metadata;
    return m ? tidySong(m.track_name, m.artist_name, m.additional_info?.music_service_name) : null;
  }
  const tidySong = (title, artist, app) => { const s = [title, artist, app].map((x) => (typeof x === "string" ? x.trim().slice(0, 200) : "")); return s[0] ? { title: s[0], artist: s[1], app: s[2] } : null; };

  /* Its cover comes from Apple's public music search. A wrong one is worse than none, so the title and an artist must match. */
  const covers = new Map();
  async function coverOf(s) {
    const plain = (x) => String(x ?? "").toLowerCase().normalize("NFKD").replace(/\p{M}/gu, "").replace(/\(.*?\)|\[.*?\]|\b(feat|ft)\b.*/g, " ").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
    const title = plain(s.title) || s.title, artist = plain(s.artist), id = `${title}|${artist}`;
    if (covers.has(id)) return covers.get(id);
    let cover = "";
    try {
      const r = await fetch(`https://itunes.apple.com/search?entity=song&limit=8&term=${encodeURIComponent(`${title} ${artist}`.slice(0, 180))}`, { credentials: "omit", referrerPolicy: "no-referrer", signal: AbortSignal.timeout(12000) });
      if (!r.ok) return "";
      const words = artist.split(" ").filter((w) => w.length > 2), hit = ((await r.json()).results || []).find((x) => { const t = plain(x?.trackName), a = plain(x?.artistName); return t && (t === title || t.startsWith(title + " ") || title.startsWith(t + " ")) && (!words.length || words.some((w) => a.split(" ").includes(w))); });
      if (/^https:\/\/[\w-]+\.mzstatic\.com\/[\w/.%-]+$/.test(hit?.artworkUrl100)) cover = hit.artworkUrl100.replace("/100x100", "/200x200");
    } catch { return ""; }
    covers.set(id, cover);
    return cover;
  }

  let songTimer = 0, songAsked = 0, songFor = "";
  function checkSong() { const m = JSON.stringify(state.settings.music); if (m !== songFor) { songFor = m; pollSong(); } }
  async function pollSong() {
    clearTimeout(songTimer);
    const m = state.settings.music;
    if (!m.user || inClaude) { showSong(null); return; }
    if (document.hidden) return; // asks again once you're back
    const ask = songAsked = Date.now(); let next = 20000;
    try {
      const s = await songNow(m);
      if (ask !== songAsked || m.user !== state.settings.music.user) return;
      if (s) s.cover = await coverOf(s);
      if (ask !== songAsked) return;
      showSong(s);
    } catch (e) { if (ask !== songAsked) return; next = e.message === "busy" ? 60000 : 300000; showSong(null); }
    songTimer = setTimeout(pollSong, next);
  }
  function showSong(s) {
    const same = JSON.stringify(s) === JSON.stringify(band.song); if (same) return;
    band.song = s;
    const el = $("#song"), img = $("img", el); el.hidden = !s;
    if (s) {
      const small = [s.artist, s.app].filter(Boolean).join(" · ");
      $("b", el).textContent = s.title; $("small", el).textContent = small; el.dataset.tip = [s.title, small].filter(Boolean).join(" · ");
      img.hidden = !s.cover; if (s.cover) img.src = s.cover; else img.removeAttribute("src");
      if (!reduced) el.animate([{ opacity: 0, transform: "translateY(8px)" }, { opacity: 1, transform: "none" }], { duration: 420, easing: "cubic-bezier(.2, .8, .2, 1)" });
    }
    paintBand();
  }
  $("#song img").addEventListener("error", (e) => { e.target.hidden = true; });
  document.addEventListener("visibilitychange", () => { if (!document.hidden && Date.now() - songAsked > 5000) pollSong(); });

  /* ---------- setting it all up ---------- */
  function topSheet(part = "") {
    const set = () => state.settings, pick = { music: !set().music.user && isIOS() ? "fm" : set().music.from }, note = { song: "" };
    const seg = (label, list, on) => `<div class="seg" role="group" aria-label="${label}">${list.map(([k, l]) => `<button type="button" data-act="sheet" data-k="${k}" aria-pressed="${k === on}">${l}</button>`).join("")}</div>`;
    const link = (href, text) => `<a href="${href}" target="_blank" rel="noopener">${text}</a>`;
    const scenery = () => { const s = set().scene; return `<h3>Scenery on top</h3>
      <div class="set-line"><span>Show it<small>Films of real places that fit the time of day.</small></span>${seg("Show it", [["scene:1", "On"], ["scene:0", "Off"]], "scene:" + (s.on ? 1 : 0))}</div>
      ${s.on ? `<div class="set-line"><span>Change it every</span>${seg("Change it every", [["every:10", "10 min"], ["every:60", "Hour"], ["every:1440", "Day"]], "every:" + s.every)}</div>
      ${reduced ? "" : `<div class="set-line"><span>Movement<small>Turn it off to save battery and data.</small></span>${seg("Movement", [["move:1", "On"], ["move:0", "Off"]], "move:" + (s.move ? 1 : 0))}</div>`}` : ""}`; };
    const webScrobbler = `${link("https://chrome.google.com/webstore/detail/hhinaapppaileiechjoiifaancjggfjm", "Chrome")}, ${link("https://microsoftedge.microsoft.com/addons/detail/web-scrobbler/obiekdelmkmlgnhddmmnpnfhngejbnnc", "Edge")} or ${link("https://addons.mozilla.org/firefox/addon/web-scrobbler/", "Firefox")}`;
    const steps = { lb: [
      `Make a free account at ${link("https://listenbrainz.org", "listenbrainz.org")}.`,
      `<b>In the browser:</b> add the Web Scrobbler extension to ${webScrobbler}. In its settings, under Accounts, sign in to ListenBrainz.<br><b>In the Windows or Android apps:</b> use ${link("https://github.com/kawaiiDango/pano-scrobbler#readme", "Pano Scrobbler")} the same way.`,
      `Type your ListenBrainz user name here, then play a song.`,
    ], fm: [
      `Make a free account at ${link("https://www.last.fm/join", "last.fm")}.`,
      `Get an app that tells Last.fm what Apple Music is playing, such as ${link("https://apps.apple.com/app/id6759501541", "FastScrobbler")} or ${link("https://apps.apple.com/app/id741599377", "QuietScrob")}, and sign in there.<br>Listening on a computer too? Add the Web Scrobbler extension to ${webScrobbler} and sign in to Last.fm in its settings.`,
      `Get a free key on ${link("https://www.last.fm/api/account/create", "Last.fm's API page")}. Any application name will do.`,
      `Type your Last.fm user name and the key here, then play a song.`,
    ] };
    const song = () => { const m = set().music, on = m.user && m.from === pick.music; return `<h3>The song that's playing</h3>
      <p class="hint">YouTube Music and Apple Music don't tell other websites what you're playing. A free service in between does.</p>
      <div>${seg("Service", [["music:lb", "Computer or Android"], ["music:fm", "iPhone or iPad"]], "music:" + pick.music)}</div>
      <ol class="top-steps">${steps[pick.music].map((x) => `<li>${x}</li>`).join("")}</ol>
      <div class="top-form"><label class="field"><span class="lab">${MUSIC[pick.music]} user name</span><input class="input" id="top-user" maxlength="64" autocomplete="off" autocapitalize="off" spellcheck="false" value="${esc(on ? m.user : "")}" aria-describedby="e-user"></label>
      ${pick.music === "fm" ? `<label class="field"><span class="lab">Last.fm key</span><input class="input" id="top-key" maxlength="32" autocomplete="off" autocapitalize="off" spellcheck="false" value="${esc(on ? m.key : "")}" placeholder="32 letters and numbers" aria-describedby="e-user"></label>` : ""}</div>
      <p class="err" id="e-user" hidden></p>${note.song ? `<p class="hint" data-s="good" role="status">${esc(note.song)}</p>` : ""}
      <div class="top-btns"><button type="button" class="btn primary" data-act="sheet" data-k="song">${on ? "Check again" : "Connect"}</button>${m.user ? `<button type="button" class="btn" data-act="sheet" data-k="song-off">Disconnect</button>` : ""}</div>
      <p class="hint">${MUSIC[pick.music]} shows what you play to anyone who knows your user name there.${pick.music === "fm" ? " YouTube Music's iPhone app doesn't share its song with anyone, so that one can't be shown." : ""}</p>`; };
    const draw = (focus) => { for (const [id, html] of [["top-scene", scenery], ["top-song", song]]) { const el = document.getElementById(id); if (el && html && !(id === "top-song" && inClaude)) el.innerHTML = html(); } if (focus) $(focus, $("#sheet-body"))?.focus({ preventScroll: true }); };
    const wait = (k, on) => { const b = $(`#sheet-body [data-k="${k}"]`); if (b) { b.disabled = on; if (on) b.textContent = "Checking…"; } };
    async function useSong() {
      const m = cleanMusic({ from: pick.music, user: val("top-user"), key: val("top-key") }); note.song = "";
      if (!val("top-user")) { showErr("e-user", "Type your user name."); stop("top-user"); return; }
      if (pick.music === "fm" && !m.key) { showErr("e-user", "The key is 32 letters and numbers. It's called API key on Last.fm's page."); stop("top-key"); return; }
      wait("song", true);
      let s = null, err = ""; try { s = await songNow(m); } catch (e) { err = SONG_ERR[e.message] ? e.message : "busy"; }
      if (!$("#top-user")) return;
      if (err) { const typed = ["top-user", "top-key"].map((id) => [id, $("#" + id)?.value]); draw(); for (const [id, v] of typed) if ($("#" + id)) $("#" + id).value = v; showErr("e-user", SONG_ERR[err]); stop(err === "key" ? "top-key" : "top-user"); return; }
      set().music = m; commit(); pollSong();
      note.song = s ? `Connected. Playing now: ${s.title}${s.artist ? ` by ${s.artist}` : ""}.` : "Connected. Nothing is playing right now. Press play, and it shows on top within half a minute."; draw('[data-k="song"]');
    }
    openSheet({
      title: isKaizen() ? "Scenery and music" : "Music",
      body: `${isKaizen() ? `<section class="set-group" id="top-scene">${scenery()}</section>` : ""}<section class="set-group" id="top-song">${inClaude ? `<h3>The song that's playing</h3><p class="hint">This works in Kaizen on the web, at royal-chemistry.github.io/Spent. Pages inside claude.ai can't reach other sites.</p>` : song()}</section>`,
      foot: `<button type="submit" class="btn primary">Done</button>`,
      onAct(k) {
        const [what, v] = k.split(":"), s = set().scene;
        if (what === "scene") { s.on = v === "1"; commit(); draw(`[data-k="${k}"]`); }
        else if (what === "every") { s.every = Number(v); commit(); draw(`[data-k="${k}"]`); }
        else if (what === "move") { s.move = v === "1"; commit(); draw(`[data-k="${k}"]`); }
        else if (what === "music") { pick.music = v; note.song = ""; draw(`[data-k="${k}"]`); }
        else if (k === "song") useSong();
        else if (k === "song-off") { set().music = cleanMusic(); commit(); note.song = ""; draw("#top-user"); toast("Music disconnected"); }
      },
      onMount(card) {
        card.addEventListener("keydown", (e) => { if (e.key !== "Enter" || !/^top-(user|key)$/.test(e.target.id)) return; e.preventDefault(); useSong(); });
        if (part === "song") setTimeout(() => { $("#top-song")?.scrollIntoView({ block: "start" }); $("#top-user")?.focus({ preventScroll: true }); }, 60);
      },
    });
  }
