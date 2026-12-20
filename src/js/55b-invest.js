  /* ================= invest: holdings, SIPs and deposits, with Claude to talk them through ================= */
  Object.assign(ICONS, {
    spark2: '<path d="M12 3.5c.6 3.9 2.6 5.9 6.5 6.5-3.9.6-5.9 2.6-6.5 6.5-.6-3.9-2.6-5.9-6.5-6.5 3.9-.6 5.9-2.6 6.5-6.5z"/><path d="M18.5 15.5c.3 1.6 1.1 2.4 2.5 2.6-1.4.3-2.2 1.1-2.5 2.6-.3-1.5-1.1-2.3-2.5-2.6 1.4-.2 2.2-1 2.5-2.6z"/>',
    send: '<path d="M4 12 20 4l-5 16-3.5-6.5z"/><path d="m11.5 13.5 4-4"/>',
  });
  const pctText = (p) => `${p >= 0 ? "+" : "−"}${Math.abs(p * 100).toFixed(1)}%`;

  /* ---------- the page ---------- */
  function renderInvest() {
    const t = todayISO(), pf = portfolio(t), list = pf.rows;
    const keep = $("#ai-input")?.value || "";
    const due = list.map((r) => ({ ...r, next: nextSip(r.h, t) })).filter((r) => r.next).sort((a, b) => (a.next < b.next ? -1 : 1));
    const maturing = list.filter((r) => r.h.maturity && r.h.maturity >= t && daysBetween(t, r.h.maturity) <= 90).sort((a, b) => (a.h.maturity < b.h.maturity ? -1 : 1));
    const plan = planFor(monthOf(t)), planInv = plan.amounts.invest;

    const holdingRow = (r) => {
      const h = r.h, T = INV_TYPES[h.type], g = round2(r.value - r.invested), gp = r.invested > 0 ? g / r.invested : 0;
      const bits = [T.label];
      if (h.monthly > 0) bits.push(`${W(h.monthly)} a month${h.day ? ` on the ${ordinal(h.day)}` : ""}`);
      if (h.rate > 0) bits.push(`${h.rate}%`);
      if (h.maturity) bits.push(`${h.maturity < t ? "Matured" : "Matures"} ${fDate(h.maturity)}`);
      return `<div class="inv-row" style="--c:${T.color}">
        <button type="button" class="inv-main" data-act="inv-edit" data-id="${esc(h.id)}"><span class="ico" style="--c:${T.color}">${svg("trend")}</span>
          <span class="min0"><b>${esc(h.name)}</b><small>${esc(bits.join(" · "))}</small></span></button>
        <span class="inv-nums"><b>${esc(W(r.value))}</b><small class="${g > 0 ? "good" : g < 0 ? "bad" : ""}">${r.invested > 0 ? `${g >= 0 ? "+" : "−"}${esc(W(Math.abs(g)))} (${esc(pctText(gp))})` : "–"}</small></span>
        <span class="inv-btns">${h.monthly > 0 && !h.auto ? `<button type="button" class="btn small" data-act="inv-log" data-id="${esc(h.id)}">Log SIP</button>` : ""}${h.auto ? `<span class="pill paused" data-tip="Worked out from the rate">Auto</span>` : `<button type="button" class="btn small" data-act="inv-value" data-id="${esc(h.id)}">Update value</button>`}</span></div>`;
    };
    const alloc = Object.entries(pf.byType).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);
    const allocBar = pf.value > 0 ? `<div class="plan-bar" role="img" aria-label="${esc(`Allocation: ${alloc.map(([k, v]) => `${INV_TYPES[k].label} ${Math.round((v / pf.value) * 100)}%`).join(", ")}`)}">${alloc.map(([k, v]) => `<i style="--c:${INV_TYPES[k].color};flex:${v}"><span>${Math.round((v / pf.value) * 100)}%</span></i>`).join("")}</div>
      <div class="legend plan-key" aria-hidden="true">${alloc.map(([k, v]) => `<span><i style="background:${INV_TYPES[k].color}"></i>${esc(INV_TYPES[k].label)} ${esc(W(v))}</span>`).join("")}</div>` : "";

    const body = !list.length
      ? `<div class="empty"><h3>Track your investments</h3><p>Add your SIPs, stocks, fixed and recurring deposits, PPF, gold or anything else. Spent shows what you've put in, what it's worth, what's due and what's maturing, and Claude can talk it through with you.</p><button type="button" class="btn primary" data-act="inv-add">${svg("plus")}Add an investment</button></div>`
      : `<div class="insights plan">
        <section class="card span2"><div class="card-head split"><div><h3>Holdings</h3><p>Tap one to edit it. Log each SIP as it goes out, and update values from your app or statement now and then.</p></div><button type="button" class="btn small" data-act="inv-add">${svg("plus")}Add</button></div>
          ${allocBar}<div class="inv-list">${list.map(holdingRow).join("")}</div></section>
        <section class="card span2"><div class="card-head"><h3>Coming up</h3><p>SIPs due and deposits maturing in the next three months.</p></div>
          ${due.length || maturing.length ? `<ul class="inv-up">${due.slice(0, 6).map((r) => `<li><span><b>${esc(r.h.name)}</b><small>SIP ${esc(fDate(r.next))}${r.next <= t ? " · due" : ""}</small></span><b>${esc(W(r.h.monthly))}</b></li>`).join("")}${maturing.map((r) => `<li><span><b>${esc(r.h.name)}</b><small>Matures ${esc(fDate(r.h.maturity))}</small></span><b>${esc(W(r.value))}</b></li>`).join("")}</ul>` : `<p class="hint">Nothing due soon.</p>`}
          ${planInv > 0 ? `<p class="hint">Your plan puts ${esc(W(planInv))} a month into investing. Your regular contributions add up to ${esc(W(pf.monthly))}${pf.monthly + 1 < planInv ? `, ${esc(W(planInv - pf.monthly))} short` : ""}.</p>` : ""}</section>
      </div>`;

    $("#view-invest").innerHTML = `<div class="wrap view-body">
      <header class="view-head"><div><p class="eyebrow">Invest</p><h1 class="large-title">Your investments</h1><p class="view-sub">What you've put in, what it's worth and what's next. Ask Claude to look over it with you.</p></div></header>
      ${list.length ? `<div class="kpis">
        ${kpi("Current value", W(pf.value), `${plural(list.length, "holding")}`)}
        ${kpi("Invested", W(pf.invested), "Total put in")}
        ${kpi("Gain", `${pf.gain < 0 ? "−" : ""}${W(Math.abs(pf.gain))}`, pf.invested > 0 ? pctText(pf.pct) + " overall" : "–", pf.gain > 0 ? "good" : pf.gain < 0 ? "bad" : "")}
        ${kpi("Every month", W(pf.monthly), "SIPs and deposits")}
      </div>` : ""}
      ${body}
      ${aiCard()}
    </div>`;
    const inp = $("#ai-input"); if (inp && keep) inp.value = keep;
    const log = $("#ai-log"); if (log) log.scrollTop = log.scrollHeight;
  }
  const ordinal = (n) => n + (n % 10 === 1 && n !== 11 ? "st" : n % 10 === 2 && n !== 12 ? "nd" : n % 10 === 3 && n !== 13 ? "rd" : "th");

  /* ---------- adding and editing a holding ---------- */
  function holdingForm(h = null) {
    const d = h || { name: "", type: "mf", invested: 0, value: 0, monthly: 0, day: 0, start: "", maturity: "", rate: 0, auto: false, note: "" };
    const num = (v) => (v ? esc(String(v)) : "");
    const inp = (id, label, v, ph, extra = "") => `<label class="field"><span class="lab">${label}</span><input class="input" id="${id}" value="${v}" placeholder="${esc(ph)}" autocomplete="off"${extra}></label>`;
    openSheet({
      title: h ? "Edit investment" : "Add an investment",
      body: `<label class="field"><span class="lab">Name</span><input class="input" id="iv-name" value="${esc(d.name)}" placeholder="e.g. Parag Parikh Flexi Cap SIP" autocomplete="off" autofocus><span class="err" id="e-iv-name" hidden></span></label>
        <label class="field"><span class="lab">Type</span>${select("iv-type", Object.entries(INV_TYPES).map(([k, x]) => [k, x.label]), d.type)}</label>
        <div class="grid2">${inp("iv-invested", "Invested so far", num(d.invested), "e.g. 24000", ' inputmode="decimal"')}${inp("iv-value", "Current value", num(d.value), "Leave empty if same", ' inputmode="decimal"')}</div>
        <div class="grid2">${inp("iv-monthly", "Monthly amount <span class=\"opt-lab\">(SIP or RD)</span>", num(d.monthly), "e.g. 2000", ' inputmode="decimal"')}${inp("iv-day", "Day of month", num(d.day), "e.g. 5", ' inputmode="numeric"')}</div>
        <div class="grid2">${inp("iv-start", "Started", esc(d.start), "", ' type="date"')}${inp("iv-maturity", "Matures <span class=\"opt-lab\">(optional)</span>", esc(d.maturity), "", ' type="date"')}</div>
        ${inp("iv-rate", "Interest rate % a year <span class=\"opt-lab\">(deposits)</span>", num(d.rate), "e.g. 7.1", ' inputmode="decimal"')}
        <label class="check"><input type="checkbox" id="iv-auto"${d.auto ? " checked" : ""}><span>Work out the value from the rate <small>For fixed and recurring deposits with a start date and rate. Compounded quarterly.</small></span></label>
        ${inp("iv-note", "Note <span class=\"opt-lab\">(optional)</span>", esc(d.note), "e.g. Folio 1234, goal: house")}
        <span class="err" id="e-iv" hidden></span>`,
      foot: h ? FOOT_EDIT() : FOOT_ADD("Add"),
      onDelete: h ? () => { withUndo(() => { investOf().holdings = investOf().holdings.filter((x) => x.id !== h.id); }, `${h.name} removed`); closeSheet(); } : null,
      onSubmit() {
        const name = val("iv-name");
        if (!name) { showErr("e-iv-name", "Give it a name."); return stop("iv-name"); }
        const amt = (id) => { const r = val(id); return r ? parseAmount(r) : 0; };
        const invested = amt("iv-invested"), value = val("iv-value") ? amt("iv-value") : invested;
        const c = cleanHolding({ ...(h || {}), id: h ? h.id : uid(), name, type: val("iv-type"), invested, value, monthly: amt("iv-monthly"), day: val("iv-day"), start: val("iv-start"), maturity: val("iv-maturity"), rate: Number(val("iv-rate").replace(",", ".")) || 0, auto: $("#iv-auto").checked, note: val("iv-note"), log: h ? h.log : [] });
        if ($("#iv-auto").checked && !c.auto) { showErr("e-iv", "Working out the value needs a deposit type, a start date and a rate."); return false; }
        const all = investOf().holdings;
        if (h) all[all.findIndex((x) => x.id === h.id)] = c; else all.push(c);
        commit(); toast(h ? "Saved" : `${c.name} added`);
      },
    });
  }
  /* Logging a contribution adds it to what's invested and what it's worth, and can also record it as a transfer so the Plan counts it. */
  function logSheet(h) {
    const inv = state.accounts.filter((a) => a.type === "invest" && !a.archived), from = state.accounts.filter((a) => !a.archived && a.type !== "invest" && a.type !== "goal");
    openSheet({
      title: `Log ${h.name}`,
      body: `<div class="grid2"><label class="field"><span class="lab">Amount</span><input class="input" id="lg-amt" inputmode="decimal" value="${esc(String(h.monthly || ""))}" autocomplete="off" autofocus><span class="err" id="e-lg" hidden></span></label>
        <label class="field"><span class="lab">Date</span><input class="input" id="lg-date" type="date" value="${todayISO()}"></label></div>
        ${inv.length && from.length ? `<label class="check"><input type="checkbox" id="lg-entry" checked><span>Also add it as a transfer to ${esc(inv[0].name)} <small>So your Plan counts it as invested.</small></span></label>
        <label class="field"><span class="lab">Paid from</span>${select("lg-from", acctOptions(from), (from.find((a) => a.id === ui.lastAccount) || from[0]).id)}</label>` : `<p class="hint">Add an Investments account in Wallet to have SIPs counted as invested in your Plan.</p>`}`,
      foot: FOOT_ADD("Log it"),
      onSubmit() {
        const a = parseAmount(val("lg-amt")), date = isDate(val("lg-date")) ? val("lg-date") : todayISO();
        if (!(a > 0)) { showErr("e-lg", "Enter an amount."); return stop("lg-amt"); }
        const x = investOf().holdings.find((v) => v.id === h.id); if (!x) return;
        withUndo(() => {
          x.invested = round2(x.invested + a); x.value = round2(x.value + a); x.log.push({ d: date, a });
          if ($("#lg-entry")?.checked) state.entries.push({ id: uid(), type: "transfer", title: `${x.name} SIP`, amount: a, category: "", date, account: val("lg-from"), to: inv[0].id, person: "", note: "", method: "", due: "", cur: "", orig: 0, rate: 0, tags: ["invest"], recurringId: null });
        }, `${W(a)} logged to ${x.name}`);
      },
    });
  }
  function valueSheet(h) {
    openSheet({
      title: `Value of ${h.name}`,
      body: `<label class="field"><span class="lab">Current value</span><input class="input" id="vl" inputmode="decimal" value="${esc(String(h.value || ""))}" autocomplete="off" autofocus><span class="hint">From your fund app, demat account or statement. Invested so far: ${esc(W(h.invested))}.</span><span class="err" id="e-vl" hidden></span></label>`,
      foot: FOOT_ADD("Save"),
      onSubmit() {
        const v = parseAmount(val("vl"));
        if (!(v >= 0) || val("vl") === "") { showErr("e-vl", "Enter the value."); return stop("vl"); }
        const x = investOf().holdings.find((y) => y.id === h.id); if (!x) return;
        withUndo(() => { x.value = round2(v); }, "Value updated");
      },
    });
  }

  /* ---------- Claude ----------
     On claude.ai the page can ask Claude directly. Anywhere else it uses the person's own Anthropic API key, which is
     kept in this browser only: never in backups, never synced. Nothing is sent until the person asks a question. */
  const AI_KEY = "spent.ai";
  const AI_MODELS = [["claude-sonnet-5-5", "Claude Sonnet 5.5 (balanced)"], ["claude-haiku-5-5", "Claude Haiku 5.5 (cheapest)"], ["claude-opus-5-5", "Claude Opus 5.5 (most capable)"]];
  const aiConf = () => { try { const v = JSON.parse(localStorage.getItem(AI_KEY) || "{}"); return { key: typeof v.key === "string" ? v.key : "", model: AI_MODELS.some(([m]) => m === v.model) ? v.model : AI_MODELS[0][0] }; } catch { return { key: "", model: AI_MODELS[0][0] }; } };
  /* On claude.ai the page asks Claude through the viewer's own plan, with no API key or credit needed. */
  let hostSample = null;
  if (window.claude && typeof window.claude.use === "function") window.claude.use("sample").then((s) => { if (s) { hostSample = s; if (ui.view === "invest") render(); } }).catch(() => {});
  const hostAI = () => !!hostSample;
  const aiReady = () => hostAI() || !!aiConf().key;
  const ai = { chat: [], busy: false };
  const AI_STARTERS = ["Review my portfolio", "How much should I invest each month?", "Am I diversified enough?", "What should I do with deposits maturing soon?"];

  function aiCard() {
    const msgs = ai.chat.map((m) => `<div class="ai-msg ${m.role === "user" ? "me" : "bot"}${m.err ? " err" : ""}">${m.role === "user" ? esc(m.text) : mdLite(m.text)}</div>`).join("");
    return `<section class="card ai-card"><div class="card-head split"><div><h3><span class="ai-mark">${svg("spark2")}</span>Ask Claude</h3><p>${aiReady() ? "Claude sees a summary of your investments, plan and recent months, only when you send a question." : "Connect Claude with your own Anthropic API key to get answers about your money."}</p></div>
        <span class="ai-tools">${ai.chat.length ? `<button type="button" class="btn small" data-act="ai-clear">Clear</button>` : ""}${hostAI() ? "" : `<button type="button" class="icon-btn sm" data-act="ai-settings" aria-label="Claude settings">${svg("gear")}</button>`}</span></div>
      ${aiReady() ? `${msgs ? `<div class="ai-log" id="ai-log" aria-live="polite">${msgs}${ai.busy ? `<div class="ai-msg bot typing">Thinking…</div>` : ""}</div>` : `<div class="ai-starters">${AI_STARTERS.map((s) => `<button type="button" class="chip" data-act="ai-ask" data-q="${esc(s)}">${esc(s)}</button>`).join("")}</div>`}
        <form class="ai-form" id="ai-form"><input class="input" id="ai-input" placeholder="Ask about your investments, savings or plan" autocomplete="off" maxlength="600" aria-label="Question for Claude"${ai.busy ? " disabled" : ""}><button type="submit" class="btn primary" aria-label="Send"${ai.busy ? " disabled" : ""}>${svg("send")}</button></form>
        <p class="hint">General guidance from an AI, not financial advice. Check anything important with a licensed advisor.</p>`
        : `<button type="button" class="btn primary" data-act="ai-settings">${svg("spark2")}Connect Claude</button>`}
    </section>`;
  }
  /* Escapes first, then allows **bold** and simple lists, so nothing in a reply can become markup. */
  function mdLite(s) {
    const lines = esc(s).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").split(/\n/);
    let out = "", inList = false;
    for (const l of lines) {
      const m = l.match(/^\s*(?:[-*•]|\d+[.)])\s+(.*)/);
      if (m) { if (!inList) { out += "<ul>"; inList = true; } out += `<li>${m[1]}</li>`; continue; }
      if (inList) { out += "</ul>"; inList = false; }
      if (l.trim()) out += `<p>${l.replace(/^#+\s*/, "")}</p>`;
    }
    return out + (inList ? "</ul>" : "");
  }

  /* A compact picture of the person's money for Claude: no names of people, no notes about them. */
  function aiContext() {
    const t = todayISO(), cur = state.settings.currency, pf = portfolio(t), m = monthOf(t);
    const f = (n) => `${Math.round(n).toLocaleString("en-IN")}`;
    const lines = [`Today: ${t}. Currency: ${cur}.`, "", "INVESTMENTS"];
    if (!pf.rows.length) lines.push("None recorded yet.");
    for (const r of pf.rows) {
      const h = r.h;
      lines.push(`- ${h.name} [${INV_TYPES[h.type].label}]: invested ${f(r.invested)}, value ${f(r.value)} (${r.invested > 0 ? pctText((r.value - r.invested) / r.invested) : "n/a"})${h.monthly ? `, ${f(h.monthly)}/month${h.day ? ` on day ${h.day}` : ""}` : ""}${h.rate ? `, ${h.rate}% p.a.` : ""}${h.start ? `, started ${h.start}` : ""}${h.maturity ? `, matures ${h.maturity}` : ""}`);
    }
    lines.push(`Total: invested ${f(pf.invested)}, value ${f(pf.value)}, regular contributions ${f(pf.monthly)}/month.`);
    const plan = planFor(m);
    lines.push("", "MONEY PLAN", `Monthly take-home used: ${f(plan.income.amount)}. Split needs/wants/save/invest: ${BUCKET_IDS.map((b) => plan.split[b] + "%").join(" / ")}.`);
    for (let i = 1; i <= 3; i++) {
      const mm = addMonths(m, -i), a = planActuals(mm);
      if (a.income || a.need || a.want) lines.push(`${mm}: income ${f(a.income)}, needs ${f(a.need)}, wants ${f(a.want)}, saved ${f(a.save)}, invested ${f(a.invest)}`);
    }
    const a0 = planActuals(m); lines.push(`${m} so far: income ${f(a0.income)}, needs ${f(a0.need)}, wants ${f(a0.want)}, saved ${f(a0.save)}, invested ${f(a0.invest)}`);
    const bal = balances(), liq = liquidity(bal);
    const cushion = sum(state.accounts.filter((x) => x.type === "savings" || x.type === "goal").map((x) => Math.max(0, bal.get(x.id) || 0)));
    lines.push("", "OTHER", `Savings and goal accounts: ${f(cushion)}. Owed on credit cards: ${f(liq.cardOwed || 0)}.`);
    const goals = state.accounts.filter((x) => x.type === "goal" && !x.archived);
    if (goals.length) lines.push("Goals: " + goals.map((g) => `${g.name} ${f(bal.get(g.id) || 0)} of ${f(g.target)}${g.deadline ? ` by ${g.deadline}` : ""}`).join("; "));
    return lines.join("\n");
  }
  const AI_SYSTEM = "You are Claude, built into Spent, a personal money tracker. Help the user understand and organise their own savings, spending and investments using the data provided. Be concrete and use their numbers. Keep answers short: a few short paragraphs or a brief list, plain text, **bold** sparingly. Give general, educational guidance and explain the reasoning and trade-offs; you are not a licensed financial advisor, so don't tell them to buy or sell specific securities and say when something needs a professional. Don't invent figures that aren't in the data; say what's missing instead.";

  async function askClaude(q) {
    q = String(q || "").trim().slice(0, 600);
    if (!q || ai.busy) return;
    ai.chat.push({ role: "user", text: q }); ai.busy = true; render();
    try {
      const ctx = `Here is my financial data from Spent:\n\n${aiContext()}`;
      const history = ai.chat.filter((m) => !m.err).slice(-10);
      let text;
      if (hostAI()) {
        const messages = history.map((m) => ({ role: m.role, content: m.text }));
        messages[0] = { role: "user", content: `${AI_SYSTEM}\n\n${ctx}\n\n${messages[0].content}` };
        try { text = (await hostSample(messages, { modelTier: "default", cache: false })).text; }
        catch (err) { throw new Error(err?.code === "not_granted" ? "Claude wasn't allowed for this page. Allow it when asked, then try again." : err?.code === "rate_limited" ? "You've reached your Claude usage limit for now. Try again later." : err?.message || "Claude couldn't answer."); }
      } else {
        const { key, model } = aiConf();
        const messages = history.map((m) => ({ role: m.role, content: m.text }));
        messages[0] = { role: "user", content: `${ctx}\n\n${messages[0].content}` };
        const res = await fetch("https://api.anthropic.com/v1/messages", {
          method: "POST",
          headers: { "content-type": "application/json", "x-api-key": key, "anthropic-version": "2023-06-01", "anthropic-dangerous-direct-browser-access": "true" },
          body: JSON.stringify({ model, max_tokens: 1200, system: AI_SYSTEM, messages }),
        });
        const j = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(res.status === 401 ? "That API key wasn't accepted. Check it in Claude settings." : res.status === 429 ? "Too many requests, or your Anthropic credit has run out. Try again in a moment." : j?.error?.message || `Claude couldn't answer (error ${res.status}).`);
        text = (j.content || []).filter((c) => c.type === "text").map((c) => c.text).join("\n");
      }
      ai.chat.push({ role: "assistant", text: String(text || "No answer came back.").trim() });
    } catch (e) {
      ai.chat.push({ role: "assistant", err: true, text: e?.message && !/fetch/i.test(e.message) ? e.message : "Couldn't reach Claude. Check your connection and try again." });
    } finally {
      ai.busy = false;
      if (ui.view === "invest") render();
      setTimeout(() => $("#ai-input")?.focus({ preventScroll: true }), 30);
    }
  }
  function aiSettings() {
    const c = aiConf();
    openSheet({
      title: "Connect Claude",
      body: `<p class="sheet-intro">Spent uses your own Anthropic API key to ask Claude. The key is saved in this browser only. It isn't in backups or exports, and isn't synced. Usage is billed to your Anthropic account, usually a fraction of a rupee per question.</p>
        <label class="field"><span class="lab">API key</span><input class="input" id="ai-key" type="password" value="${esc(c.key)}" placeholder="sk-ant-…" autocomplete="off" spellcheck="false"><span class="hint">Create one at console.anthropic.com under API keys.</span><span class="err" id="e-ai-key" hidden></span></label>
        <label class="field"><span class="lab">Model</span>${select("ai-model", AI_MODELS, c.model)}</label>
        <p class="hint">When you send a question, Spent sends Claude a summary: your holdings, plan, monthly totals by bucket, savings, card dues and goals. Entry titles, notes and people's names aren't sent.</p>`,
      foot: c.key ? FOOT_EDIT(`${svg("trash")}Remove key`) : FOOT_ADD("Connect"),
      onDelete: c.key ? () => { try { localStorage.removeItem(AI_KEY); } catch { /* ignore */ } closeSheet(); render(); toast("Key removed from this browser"); } : null,
      onSubmit() {
        const key = val("ai-key");
        if (!/^sk-ant-[\w-]{20,}$/.test(key)) { showErr("e-ai-key", "That doesn't look like an Anthropic API key. It starts with sk-ant-."); return stop("ai-key"); }
        try { localStorage.setItem(AI_KEY, JSON.stringify({ key, model: val("ai-model") })); } catch { showErr("e-ai-key", "This browser isn't letting Spent save the key."); return false; }
        render(); toast("Claude connected");
      },
    });
  }

  document.addEventListener("click", (e) => {
    const el = e.target.closest("[data-act]"); if (!el) return;
    const h = () => investOf().holdings.find((x) => x.id === el.dataset.id);
    switch (el.dataset.act) {
      case "inv-add": holdingForm(); break;
      case "inv-edit": { const x = h(); if (x) holdingForm(x); break; }
      case "inv-log": { const x = h(); if (x) logSheet(x); break; }
      case "inv-value": { const x = h(); if (x) valueSheet(x); break; }
      case "ai-settings": aiSettings(); break;
      case "ai-ask": askClaude(el.dataset.q); break;
      case "ai-clear": ai.chat = []; render(); break;
    }
  });
  document.addEventListener("submit", (e) => {
    if (e.target.id !== "ai-form") return;
    e.preventDefault();
    const inp = $("#ai-input"), q = inp?.value.trim();
    if (!q) { inp?.focus(); return; }
    inp.value = "";
    askClaude(q);
  });
