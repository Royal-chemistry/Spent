  /* ================= year in review ================= */
  ICONS.spark = ICONS.spark || '<path d="M12 3.5c.6 4.4 3.1 7 8.5 8.5-5.4 1.5-7.9 4.1-8.5 8.5-.6-4.4-3.1-7-8.5-8.5 5.4-1.5 7.9-4.1 8.5-8.5z"/>';
  /* Early in the year, the review is about the year that just ended. */
  const reviewYear = () => { const t = todayISO(); return Number(t.slice(5, 7)) <= 1 ? Number(t.slice(0, 4)) - 1 : Number(t.slice(0, 4)); };

  function yearStats(y) {
    const from = `${y}-01-01`, to = `${y}-12-31`, t = todayISO();
    const list = entriesBetween(from, to).filter((e) => e.date <= t);
    const { spent, income } = totals(list);
    const cats = catTotals(list);
    // Count from the first month with a few entries, so one stray old entry doesn't make January the "calmest" month
    const perMonth = new Map();
    for (const e of list) perMonth.set(monthOf(e.date), (perMonth.get(monthOf(e.date)) || 0) + 1);
    const start = [...perMonth.entries()].filter(([, c]) => c >= 3).map(([m]) => m).sort()[0] || `${y}-01`;
    const months = Array.from({ length: 12 }, (_, i) => `${y}-${pad(i + 1)}`).filter((m) => m <= monthOf(t) && m >= start)
      .map((m) => ({ m, spent: Math.max(0, totals(list.filter((e) => monthOf(e.date) === m)).spent) }));
    const active = months.filter((x) => x.spent > 0);
    const byMonth = [...active].sort((a, b) => b.spent - a.spent);
    const places = placeTotals(list);
    const fav = [...places].sort((a, b) => b.count - a.count || b.total - a.total)[0];
    const spends = list.filter((e) => e.type === "expense"), oneOff = spends.filter((e) => !e.recurringId);
    const biggest = (oneOff.length ? oneOff : spends).sort((a, b) => b.amount - a.amount)[0];
    const wd = Array(7).fill(0);
    for (const e of list) wd[parseISO(e.date).getDay()] += spendOf(e);
    const topWd = wd.indexOf(Math.max(...wd));
    // Days with no spending apart from recurring bills, from the first entry of the year to today
    const firstDay = list.filter((e) => e.date >= `${start}-01`).reduce((a, e) => (e.date < a ? e.date : a), to);
    const lastDay = t < to ? t : to;
    const spendDays = new Set(list.filter((e) => e.type === "expense" && !e.recurringId).map((e) => e.date));
    const span = firstDay <= lastDay ? daysBetween(firstDay, lastDay) + 1 : 0;
    const lent = list.filter((e) => e.type === "lent");
    return {
      y, list, spent: Math.max(0, spent), income, kept: income - Math.max(0, spent), cats, months, byMonth, fav, biggest, places,
      weekday: wd[topWd] > 0 ? ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][topWd] : "",
      noSpend: Math.max(0, span - spendDays.size), span,
      tag: tagTotals(list)[0], lentTotal: round2(sum(lent.map((e) => e.amount))), lentPeople: new Set(lent.map((e) => personKey(e.person))).size,
      days: new Set(list.map((e) => e.date)).size,
    };
  }

  function reviewSlides(s) {
    const S = [], pct = (a, b) => (b > 0 ? Math.round((a / b) * 100) : 0);
    S.push({ tone: "a", eyebrow: `Kaizen · ${s.y} in review`, big: String(s.y), line: "", intro: true });
    S.push({ tone: "b", eyebrow: "All year, you spent", big: W(s.spent), line: `Across ${plural(s.list.length, "entry", "entries")} on ${plural(s.days, "day")}. That's about ${W(s.spent / Math.max(1, s.months.length))} a month.` });
    if (s.income > 0) S.push({ tone: s.kept >= 0 ? "g" : "r", eyebrow: s.kept >= 0 ? "And you kept" : "You spent more than came in, by", big: W(Math.abs(s.kept)), line: s.kept >= 0 ? `${pct(s.kept, s.income)}% of the ${W(s.income)} that came in. ${pct(s.kept, s.income) >= 20 ? "That's a healthy share." : "Every bit kept counts."}` : `${W(s.income)} came in. Next year is a fresh start.` });
    if (s.cats.length) {
      const c = catById(s.cats[0].id);
      S.push({ tone: "c", color: c.color, eyebrow: "Where most of it went", big: c.name, line: `${W(s.cats[0].total)}, or ${pct(s.cats[0].total, s.spent)}% of your spending.`, list: s.cats.slice(1, 4).map((x) => [catById(x.id).name, W(x.total)]) });
    }
    if (s.byMonth.length >= 2) {
      const hi = s.byMonth[0], done = s.byMonth.filter((x) => x.m < monthOf(todayISO())), lo = done[done.length - 1];
      const calm = lo && done.length >= 2 && lo.m !== hi.m ? ` Your calmest full month was ${fMonthName(lo.m).replace(/\s*\d{4}$/, "")}, at ${W(lo.spent)}.` : "";
      S.push({ tone: "d", eyebrow: "Your biggest month", big: fMonthName(hi.m).replace(/\s*\d{4}$/, ""), line: `${W(hi.spent)} went out.${calm}`, bars: s.months.map((x) => ({ v: x.spent, on: x.m === hi.m, l: fMon(x.m).slice(0, 1) })) });
    }
    if (s.fav && s.fav.count >= 3) S.push({ tone: "e", eyebrow: "Your regular", big: s.fav.name, line: `${plural(s.fav.count, "time")} this year, ${W(s.fav.total)} in all. About ${W(s.fav.total / s.fav.count)} a visit.` });
    if (s.biggest) S.push({ tone: "b", eyebrow: "Your biggest single spend", big: W(s.biggest.amount), line: `${entryTitle(s.biggest)} on ${fDateLong(s.biggest.date)}.` });
    if (s.span >= 14) S.push({ tone: "g", eyebrow: "No-spend days", big: String(s.noSpend), line: `${pct(s.noSpend, s.span)}% of your days had no spending apart from bills.${s.weekday ? ` ${s.weekday} was your biggest spending day of the week.` : ""}` });
    if (s.tag) S.push({ tone: "c", eyebrow: "Your biggest tag", big: "#" + s.tag.id, line: `${W(s.tag.total)} across ${plural(s.tag.count, "entry", "entries")}.` });
    if (s.lentTotal > 0) S.push({ tone: "e", eyebrow: "You had people's backs", big: W(s.lentTotal), line: `Lent to ${plural(s.lentPeople, "person", "people")} this year.` });
    S.push({ tone: "a", eyebrow: "That's a wrap", big: `Here's to ${s.y + 1}`, line: "Thanks for tracking with Kaizen. The whole year is in Reports, and you can download it as a report from Settings.", outro: true });
    S[0].line = `Your year in money, in ${S.length - 1} screens. Tap or press → to go on.`;
    return S;
  }

  let yr = null;
  function yearReview(y = reviewYear()) {
    const s = yearStats(y);
    if (s.list.length < 10) { toast(`Add a few more entries for ${y} to unlock your year in review`); return; }
    closePalette(); closeMenu(); hideTip(); $("#yr")?.remove();
    yr = { i: 0, slides: reviewSlides(s), y, back: document.activeElement };
    const el = document.createElement("div");
    el.id = "yr";
    el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-label", `${y} in review`);
    el.innerHTML = `<div class="yr-bg" aria-hidden="true"><i></i><i></i><i></i></div>
      <div class="yr-top"><div class="yr-prog" aria-hidden="true">${yr.slides.map(() => "<span><b></b></span>").join("")}</div>
        <button type="button" class="yr-x" data-yr="close" aria-label="Close the year in review">${svg("x")}</button></div>
      <button type="button" class="yr-nav prev" data-yr="prev" aria-label="Previous"></button>
      <button type="button" class="yr-nav next" data-yr="next" aria-label="Next"></button>
      <div class="yr-stage" id="yr-stage" aria-live="polite"></div>`;
    document.body.appendChild(el);
    document.body.classList.add("locked");
    syncInert();
    el.addEventListener("click", (e) => {
      const b = e.target.closest("[data-yr]"); if (!b) return;
      const a = b.dataset.yr;
      if (a === "close") closeReview();
      else if (a === "prev") yrGo(-1);
      else if (a === "next") yrGo(1);
      else if (a === "insights") { closeReview(); ui.insPeriod = "year"; ui.anchor = `${y}-12-31` > todayISO() ? todayISO() : `${y}-12-31`; if (location.hash === "#insights") route(); else location.hash = "insights"; }
    });
    yrPaint();
    el.querySelector(".yr-x").focus();
  }
  function yrPaint() {
    const el = $("#yr"); if (!el) return;
    const sl = yr.slides[yr.i];
    el.dataset.tone = sl.tone;
    if (sl.color) el.style.setProperty("--yr-c", sl.color); else el.style.removeProperty("--yr-c");
    el.querySelectorAll(".yr-prog span").forEach((p, i) => { p.classList.toggle("done", i < yr.i); p.classList.toggle("on", i === yr.i); });
    const bars = sl.bars ? (() => { const max = Math.max(...sl.bars.map((b) => b.v), 1); return `<div class="yr-bars" aria-hidden="true">${sl.bars.map((b) => `<span class="${b.on ? "on" : ""}"><i style="height:${Math.max(3, (b.v / max) * 100)}%"></i><em>${esc(b.l)}</em></span>`).join("")}</div>`; })() : "";
    $("#yr-stage").innerHTML = `<div class="yr-slide${sl.intro ? " intro" : ""}">
      <p class="yr-eyebrow">${esc(sl.eyebrow)}</p>
      <h2 class="yr-big">${esc(sl.big)}</h2>
      <p class="yr-line">${esc(sl.line)}</p>
      ${sl.list ? `<ul class="yr-list">${sl.list.map(([n, v]) => `<li><span>${esc(n)}</span><b>${esc(v)}</b></li>`).join("")}</ul>` : ""}
      ${bars}
      ${sl.outro ? `<div class="yr-btns"><button type="button" class="btn primary" data-yr="insights">See ${yr.y} in Reports</button></div>` : ""}
      <p class="yr-count">${yr.i + 1} of ${yr.slides.length}</p>
    </div>`;
    el.querySelector(".yr-nav.prev").hidden = yr.i === 0;
  }
  function yrGo(d) {
    if (!yr) return;
    const n = yr.i + d;
    if (n < 0) return;
    if (n >= yr.slides.length) { closeReview(); return; }
    yr.i = n; yrPaint();
  }
  function closeReview() {
    if (!yr) return;
    const back = yr.back;
    fadeAway($("#yr")); yr = null;
    syncInert();
    if ($("#sheet").hidden) document.body.classList.remove("locked");
    if (back && document.contains(back)) back.focus({ preventScroll: true });
  }
  document.addEventListener("keydown", (e) => {
    if (!yr) return;
    e.stopImmediatePropagation(); // nothing behind the review reacts to keys while it's open
    if (e.key === "Escape") { e.preventDefault(); closeReview(); }
    else if (e.key === "ArrowRight" || (e.key === " " && !e.target.closest?.("button"))) { e.preventDefault(); yrGo(1); }
    else if (e.key === "ArrowLeft") { e.preventDefault(); yrGo(-1); }
    else if (e.key === "Tab") {
      const f = [...$("#yr").querySelectorAll("button")].filter((b) => !b.hidden && b.getClientRects().length);
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  }, true);
  document.addEventListener("click", (e) => { const b = e.target.closest("[data-act=year-review]"); if (b) yearReview(Number(b.dataset.k) || reviewYear()); });
