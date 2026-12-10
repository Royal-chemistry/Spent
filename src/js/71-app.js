  /* ================= app details: About, the browser bar colour and the Add entry shortcut ================= */
  Object.assign(ICONS, {
    shield: '<path d="M12 3.5 19 6v5.5c0 4.4-3 7.6-7 9-4-1.4-7-4.6-7-9V6z"/><path d="m9 12 2.2 2.2L15.5 10"/>',
    help: '<circle cx="12" cy="12" r="8.5"/><path d="M9.6 9.4a2.5 2.5 0 1 1 3.6 2.3c-.8.4-1.2 1-1.2 1.8v.4"/><path d="M12 16.8v.2"/>',
    external: '<path d="M14 4.5h5.5V10M19.5 4.5 11 13"/><path d="M18 14v4.5a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 4 18.5v-11A1.5 1.5 0 0 1 5.5 6H10"/>',
  });
  const SITE = "https://royal-chemistry.github.io/Spent/";
  function aboutHTML() {
    const link = (href, ic, title, note) => `<a class="data-row" href="${href}" target="_blank" rel="noopener"><span class="data-ico">${svg(ic)}</span><span class="data-txt"><b>${title}</b><small>${note}</small></span><span class="data-go">${svg("external")}<span class="sr">(opens in a new tab)</span></span></a>`;
    return `<h3>About</h3>
      <div class="data-card">
        ${link(SITE + "privacy.html", "shield", "Privacy policy", "Your records stay on your device. No account, no ads, no tracking.")}
        ${link("https://github.com/Royal-chemistry/Spent/issues", "help", "Help and feedback", "Report a problem or suggest an idea.")}
      </div>`;
  }

  /* The browser and phone status bar take the colour of the theme in use. */
  function paintThemeColor() {
    const m = document.querySelector('meta[name="theme-color"]'); if (!m) return;
    const k = SKINS.find((s) => s.id === state.settings.skin) || SKINS[0];
    const c = k[effMode()]?.[0]; if (c) m.setAttribute("content", c);
  }
  paintThemeColor();

  /* The installed app's "Add entry" shortcut opens on #add. */
  function openFromHash() {
    if (location.hash !== "#add") return;
    history.replaceState(null, "", location.pathname + location.search + "#home");
    route();
    entryForm(null, addPreset());
  }
  window.addEventListener("hashchange", openFromHash);
  openFromHash();

  /* While a sheet, quick search or the year review is open, the page behind it can't be reached by keyboard or screen reader. */
  function syncInert() {
    const open = !$("#sheet").hidden || !!$("#palette") || !!$("#yr");
    for (const sel of ["#topbar", "#main", ".tabbar"]) $(sel)?.toggleAttribute("inert", open);
  }
