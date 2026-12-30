  /* ================= the scenery on top: the band ================= */
  Object.assign(ICONS, {
    music: '<path d="M9.5 17.5V6l10-2v11.5"/><circle cx="7" cy="17.5" r="2.5"/><circle cx="17" cy="15.5" r="2.5"/>',
    image: '<rect x="3.5" y="5" width="17" height="14" rx="2.5"/><path d="m4 16 4.5-4.5 3.8 3.8 2.7-2.7 5.5 4.9"/><circle cx="15" cy="9" r="1.3"/>',
  });
  function cleanScene(s) { return { on: s?.on !== false, every: [10, 60, 1440].includes(s?.every) ? s.every : 10, move: s?.move !== false }; }

  const band = { el: $("#scene"), pics: $(".scene-pics"), shown: "", skip: 0, song: null, seen: true };
  const moves = () => state.settings.scene.move && !reduced;

  /* The scenery belongs to the Kaizen theme. The song shows in all of them. */
  function paintBand() {
    const { el, pics } = band, on = state.settings.scene.on && isKaizen();
    el.hidden = !on && !band.song;
    el.toggleAttribute("data-bare", !on);
    if (!on) { [...pics.children].forEach(dropArt); band.shown = ""; return; }
    const pick = sceneNow();
    if (pick[0] !== band.shown) { band.shown = pick[0]; showArt(...pick); }
    else loadFilm(pics.lastElementChild);
    restBand();
  }
  function showArt(id, y, colors) {
    const art = document.createElement("div"), img = new Image(), old = [...band.pics.children];
    art.className = "scene-art"; art.dataset.id = id; art.style.cssText = `background: linear-gradient(${colors}); --y: ${y}%`;
    img.alt = ""; img.src = `assets/scenery/${id}.jpg`;
    art.append(img); band.pics.append(art);
    // The new one fades in over the old one once its picture has arrived. Without a connection there are only its colours.
    img.decode().then(() => art.classList.add("has-pic"), () => {}).then(() => {
      if (!old.length || reduced) { old.forEach(dropArt); return; }
      art.animate({ opacity: [0, 1] }, { duration: 1400, easing: "ease-in-out" }).finished.catch(() => {}).then(() => old.forEach(dropArt));
    });
    loadFilm(art);
  }
  function dropArt(art) { art.remove(); URL.revokeObjectURL(art.film); }
  /* The whole film is there before it starts, so it never stops to load. Its picture is up until then, and drifts slowly where a
     film can't play or shouldn't be downloaded. */
  async function loadFilm(art) {
    if (art.asked || !moves()) return;
    art.asked = true;
    try {
      if (navigator.connection?.saveData) throw new Error("saving data");
      const r = await fetch(`assets/scenery/${art.dataset.id}${matchMedia("(max-width: 700px)").matches ? "-s" : ""}.mp4`);
      if (!r.ok) throw new Error(r.status);
      const film = document.createElement("video");
      art.film = URL.createObjectURL(await r.blob());
      if (!art.isConnected) { dropArt(art); return; }
      Object.assign(film, { muted: true, loop: true, playsInline: true, disablePictureInPicture: true, disableRemotePlayback: true, src: art.film });
      art.append(film);
      await film.play().catch((e) => { film.remove(); throw e; });
      art.classList.add("plays"); restBand();
    } catch { art.classList.add("drifts"); }
  }
  /* It rests while nobody can see it, and while a pop-up is open. */
  function restBand() {
    const go = moves() && band.seen && !document.hidden && $("#sheet").hidden;
    band.el.toggleAttribute("data-still", !go);
    for (const f of $$(".plays video", band.pics)) if (go) f.play().catch(() => {}); else f.pause();
  }

  function sceneMenu(el) {
    const set = state.settings.scene;
    openMenu(el, [
      ...(set.on ? [{ icon: "skip", label: "Next view", run: () => { band.skip++; paintBand(); } }] : []),
      ...(set.on && !reduced ? [{ icon: set.move ? "pause" : "play", label: set.move ? "Keep it still" : "Let it move", run: () => { set.move = !set.move; commit(); } }] : []),
      { icon: "gear", label: "Scenery and music", run: () => topSheet() },
      ...(set.on ? [{ icon: "eye-off", label: "Hide the scenery", run: () => withUndo(() => { state.settings.scene.on = false; }, "Scenery hidden. It's under Settings, Appearance") }] : []),
    ]);
  }

  new IntersectionObserver((e) => { band.seen = e[e.length - 1].isIntersecting; band.el.toggleAttribute("data-away", !band.seen); restBand(); }).observe(band.el);
  document.addEventListener("visibilitychange", () => { if (document.hidden) restBand(); else paintBand(); });
  setInterval(() => { if (!document.hidden) paintBand(); }, 3e4);

