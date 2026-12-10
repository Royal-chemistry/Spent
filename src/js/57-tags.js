  /* ================= tags ================= */
  /* Tags are short labels like #goa-trip that cut across categories: a trip, a project, a wedding. */
  function cleanTags(v) {
    const list = Array.isArray(v) ? v : String(v || "").split(/[\s,;]+/);
    const out = [];
    for (const raw of list) {
      const t = String(raw || "").toLowerCase().replace(/^#+/, "").replace(/[^\p{L}\p{N}_-]+/gu, "").slice(0, 24);
      if (t && !out.includes(t)) out.push(t);
      if (out.length >= 6) break;
    }
    return out;
  }
  const tagText = (tags) => (tags || []).map((t) => "#" + t).join(" ");
  /* Every tag in use, most recently used first. */
  function allTags() {
    const last = new Map();
    for (const e of state.entries) for (const t of e.tags || []) if (!last.has(t) || last.get(t) < e.date) last.set(t, e.date);
    return [...last.entries()].sort((a, b) => (a[1] < b[1] ? 1 : a[1] > b[1] ? -1 : 0)).map(([t]) => t);
  }
  /* Spending per tag for a list of entries, biggest first. */
  function tagTotals(list) {
    const m = new Map();
    for (const e of list) {
      const s = spendOf(e);
      if (!s) continue;
      for (const t of e.tags || []) { const x = m.get(t) || { id: t, total: 0, count: 0 }; x.total += s; x.count++; m.set(t, x); }
    }
    return [...m.values()].map((x) => ({ ...x, total: round2(x.total) })).filter((x) => x.total > 0).sort((a, b) => b.total - a.total);
  }
  function tagsField(value) {
    const sugg = allTags().slice(0, 8);
    return `<div class="field"><label class="lab" for="f-tags">Tags <span class="opt-lab">(optional)</span></label><input class="input" id="f-tags" maxlength="120" placeholder="e.g. goa-trip, work" value="${esc(value)}" autocomplete="off" aria-describedby="tags-hint">
      ${sugg.length ? `<div class="tag-sugg" role="group" aria-label="Your tags">${sugg.map((t) => `<button type="button" class="chip small" data-act="sheet" data-k="tag:${esc(t)}" aria-pressed="${cleanTags(value).includes(t)}">#${esc(t)}</button>`).join("")}</div>` : ""}
      <p class="hint" id="tags-hint">Group entries across categories, like a trip or a project. Separate tags with commas.</p></div>`;
  }
  function addTagToField(t) {
    const el = $("#f-tags"); if (!el) return;
    const now = cleanTags(el.value);
    el.value = (now.includes(t) ? now.filter((x) => x !== t) : [...now, t]).join(", ");
    el.focus();
    paintTagSugg();
  }
  function paintTagSugg() {
    const now = cleanTags($("#f-tags")?.value);
    for (const b of document.querySelectorAll(".tag-sugg [data-k]")) b.setAttribute("aria-pressed", String(now.includes(b.dataset.k.slice(4))));
  }
  document.addEventListener("input", (e) => { if (e.target.id === "f-tags") paintTagSugg(); });
  function tagChips(list) {
    const tags = tagTotals(list).slice(0, 6).map((x) => x.id).filter((t) => t !== ui.actTag);
    if (!tags.length) return "";
    return `<span class="chip-sep" aria-hidden="true"></span>${tags.map((t) => `<button type="button" class="chip" data-act="act-tag" data-k="${esc(t)}" aria-pressed="${ui.actTag === t}">#${esc(t)}</button>`).join("")}`;
  }
  function tagCard(list, p) {
    const tt = tagTotals(list);
    const body = tt.length
      ? hbarList(tt.slice(0, 8), tt.reduce((a, x) => a + x.total, 0), (x) => "#" + x.id, () => "var(--accent)", (x) => `data-act="go-tag" data-k="${esc(x.id)}"`)
      : `<p class="hint">Nothing tagged this ${PERIOD_WORD[p]}. Add a tag like <b>#goa-trip</b> to entries, or type it in quick add, to see what a trip or project cost in total.</p>`;
    return `<section class="card"><div class="card-head"><h3>By tag</h3><p>What each trip, project or event cost. Tap one to see its entries.</p></div>${body}</section>`;
  }
  document.addEventListener("click", (e) => {
    const el = e.target.closest("[data-act]"); if (!el) return;
    if (el.dataset.act === "act-tag") { ui.actTag = ui.actTag === el.dataset.k ? "" : el.dataset.k; renderActivity(); }
    else if (el.dataset.act === "go-tag") { showActivity({ period: ui.view === "insights" ? ui.insPeriod : "month" }); ui.actTag = el.dataset.k; renderActivity(); }
  });
