  /* ================= top places, net worth over time ================= */
  /* Spending grouped by what it was for ("Swiggy", "Coffee"), using the most common spelling of each name. */
  function placeTotals(list) {
    const m = new Map();
    for (const e of list) {
      if (e.type !== "expense" || !e.title.trim() || e.recurringId) continue; // bills have their own page
      const k = e.title.trim().toLowerCase();
      const x = m.get(k) || { id: k, total: 0, count: 0, names: new Map(), cats: new Map() };
      x.total += e.amount; x.count++;
      x.names.set(e.title.trim(), (x.names.get(e.title.trim()) || 0) + 1);
      x.cats.set(e.category, (x.cats.get(e.category) || 0) + 1);
      m.set(k, x);
    }
    const top = (mp) => [...mp.entries()].sort((a, b) => b[1] - a[1])[0][0];
    return [...m.values()].map((x) => ({ id: x.id, total: round2(x.total), count: x.count, name: top(x.names), cat: top(x.cats) })).sort((a, b) => b.total - a.total);
  }
  function placesCard(list, p) {
    const pl = placeTotals(list);
    const body = pl.length
      ? `<div class="hbars">${pl.slice(0, 8).map((x) => {
          const max = pl[0].total, c = catById(x.cat, "expense");
          return `<button type="button" class="hbar" data-act="go-place" data-k="${esc(x.name)}" data-tip="${esc(`${x.name} · ${plural(x.count, "time")} · about ${W(x.total / x.count)} each`)}"><span class="hbar-name"><i style="background:${c.color}"></i>${esc(x.name)}</span><span class="hbar-track"><span class="hbar-fill" style="width:${(x.total / max) * 100}%"></span></span><span class="hbar-val">${esc(W(x.total))}<small>${x.count}×</small></span></button>`;
        }).join("")}</div>`
      : `<p class="hint">Give your expenses a name, like “Swiggy” or “Coffee”, to see where your money goes most.</p>`;
    return `<section class="card"><div class="card-head"><h3>Top places</h3><p>Where your money went most this ${PERIOD_WORD[p]}, and how often, leaving out recurring bills. Tap one to see every visit.</p></div>${body}</section>`;
  }

  /* Net worth at the end of each month, worked back from today's: income and refunds add to it, spending takes away,
     and moving money between accounts or to and from people doesn't change it. */
  function worthHistory(n = 12) {
    if (!state.entries.length) return [];
    const now = worth().net, cur = monthOf(todayISO());
    // Start from the first month with a few entries in it, so a stray old entry doesn't add months of flat bars
    const perMonth = new Map();
    for (const e of state.entries) perMonth.set(monthOf(e.date), (perMonth.get(monthOf(e.date)) || 0) + 1);
    const busy = [...perMonth.entries()].filter(([, c]) => c >= 3).map(([m]) => m).sort();
    const first = (busy[0] || cur) + "-01";
    const effect = (e) => (e.type === "income" || e.type === "refund" ? e.amount : e.type === "expense" ? -e.amount : 0);
    const out = [];
    for (let i = 0; i < n; i++) {
      const m = addMonths(cur, -i);
      if (m < monthOf(first)) break;
      const end = i === 0 ? "9999-12-31" : `${m}-${pad(daysInMonth(m))}`;
      let v = now;
      for (const e of state.entries) if (e.date > end) v -= effect(e);
      out.unshift({ m, v: round2(v) });
    }
    return out;
  }
  function worthSection() {
    const h = worthHistory();
    if (h.length < 2) return "";
    const first = h[0], last = h[h.length - 1], diff = round2(last.v - first.v);
    const neg = h.some((x) => x.v < 0);
    const chart = vchart({
      values: h.map((x) => Math.max(0, x.v)), labels: h.map((x) => fMon(x.m)), cls: "months",
      tips: h.map((x, i) => `${i === h.length - 1 ? "Now" : `End of ${fMonth(x.m)}`} · ${signed(x.v)}`), showLabel: () => true, emph: (i) => i === h.length - 1,
      aria: `Everything you have at the end of each month from ${fMonth(first.m)} to now. It went from ${signed(first.v)} to ${signed(last.v)}.`,
    });
    return `<section class="sec"><div class="sec-head"><div><h2>All you have, over time</h2><p>${diff >= 0 ? "Up" : "Down"} ${esc(W(Math.abs(diff)))} since the end of ${esc(fMonth(first.m))}. Income adds to it and spending takes away; moving money between your accounts doesn't change it.${neg ? " Months below zero show as empty bars." : ""}</p></div></div>
      <div class="card worth-card">${chart}</div></section>`;
  }
  document.addEventListener("click", (e) => {
    const el = e.target.closest("[data-act=go-place]"); if (!el) return;
    showActivity({ period: ui.view === "insights" ? ui.insPeriod : "month" });
    ui.actQuery = el.dataset.k; renderActivity();
  });
