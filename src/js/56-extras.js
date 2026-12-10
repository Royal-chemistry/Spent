  /* ================= extras: hide amounts, add again ================= */
  Object.assign(ICONS, {
    eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
    "eye-off": '<path d="M4 4l16 16"/><path d="M9.9 6A9.6 9.6 0 0 1 12 5.5c6 0 9.5 6.5 9.5 6.5a17 17 0 0 1-2.8 3.6M6.6 7.4C4 9.2 2.5 12 2.5 12S6 18.5 12 18.5c1.6 0 3-.4 4.2-1"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
    copy: '<rect x="8.5" y="8.5" width="12" height="12" rx="2"/><path d="M15.5 8.5V5.5a2 2 0 0 0-2-2h-8a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h3"/>',
  });

  function paintHideBtn() {
    const b = $("#hide-btn"); if (!b) return;
    b.innerHTML = svg(hideMoney ? "eye-off" : "eye");
    b.setAttribute("aria-pressed", String(hideMoney));
    b.setAttribute("aria-label", hideMoney ? "Show amounts" : "Hide amounts");
    b.dataset.tip = hideMoney ? "Show amounts (H)" : "Hide amounts (H)";
    rootEl.toggleAttribute("data-hide", hideMoney);
  }
  function toggleHide() {
    hideMoney = !hideMoney;
    try { localStorage.setItem("spent.hide", hideMoney ? "1" : "0"); } catch { /* storage blocked: lasts until reload */ }
    paintHideBtn(); hideTip(); render();
    toast(hideMoney ? "Amounts hidden on this device" : "Amounts shown");
  }

  /* A new entry that copies an old one, dated today. */
  function againPreset(e) {
    return { type: e.type, amount: e.cur ? e.orig : e.amount, cur: e.cur || "", title: e.title, category: e.category, account: e.account, to: e.to, person: e.person, method: e.method, tags: e.tags, date: todayISO() };
  }

  document.addEventListener("click", (e) => {
    const el = e.target.closest("[data-act]"); if (!el) return;
    switch (el.dataset.act) {
      case "toggle-hide": toggleHide(); break;
      case "again": { const x = state.entries.find((v) => v.id === el.dataset.id); if (x) entryForm(null, againPreset(x)); break; }
      default: break;
    }
  });
  document.addEventListener("keydown", (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || !$("#sheet").hidden || e.target.closest?.("input, textarea, select, [contenteditable]")) return;
    if (e.key === "h" || e.key === "H") { e.preventDefault(); toggleHide(); }
  });
