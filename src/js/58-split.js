  /* ================= split a bill ================= */
  /* You paid the whole bill. Your share counts as spending; everyone else's share is money they owe you,
     recorded as a "Lent" entry each, so it shows under People and can be settled later. */
  function splitNames(v) {
    const out = [];
    for (const n of String(v || "").split(/,|\band\b|&|\+/i)) {
      const t = n.trim().replace(/\s+/g, " ").slice(0, 40);
      if (t && !out.some((x) => x.toLowerCase() === t.toLowerCase())) out.push(t);
    }
    return out.slice(0, 20);
  }
  /* Equal shares in cents, with any odd cent going to you. */
  function splitShares(total, n) {
    const cents = Math.round(total * 100), each = Math.floor(cents / (n + 1));
    return { mine: (cents - each * n) / 100, each: each / 100 };
  }
  function splitBox(d) {
    return `<div class="field split">
      <label class="check"><input type="checkbox" id="f-split"${d.split ? " checked" : ""}><span>Split this bill<small>You paid the whole amount. Your share counts as spending, and everyone else's share goes down as money they owe you.</small></span></label>
      <div class="split-in" id="split-in"${d.split ? "" : " hidden"}>
        <label class="field"><span class="lab">Split equally with</span><input class="input" id="f-split-with" maxlength="200" list="split-people" placeholder="e.g. Sam, Priya" value="${esc(d.splitWith || "")}" autocomplete="off" aria-describedby="e-split split-out"><datalist id="split-people">${people().map((p) => `<option value="${esc(p.name)}"></option>`).join("")}</datalist></label>
        <p class="err" id="e-split" hidden></p>
        <p class="split-out" id="split-out" aria-live="polite">${esc(splitText(d))}</p>
      </div></div>`;
  }
  function splitText(d) {
    const names = splitNames(d.splitWith), total = parseAmount(d.amount);
    if (!names.length) return "Add the names of the people you shared it with, separated by commas.";
    if (!(total > 0)) return `Split ${names.length + 1} ways. Enter the amount to see each share.`;
    const cur = d.cur || state.settings.currency, f = (v) => (d.cur ? fmtCur(v, cur) : money(v));
    const { mine, each } = splitShares(total, names.length);
    return `${names.length + 1} ways: your share is ${f(mine)}, and ${names.length === 1 ? `${names[0]} owes you` : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]} each owe you`} ${f(each)}.`;
  }
  /* Turns one checked-and-valid expense into your share plus one Lent entry per person. */
  function splitEntries(data, names) {
    const base = data.cur ? data.orig : data.amount;
    const s = splitShares(base, names.length);
    const part = (v) => (data.cur ? { amount: round2(v * data.rate), orig: v } : { amount: v });
    const label = data.title || catById(data.category, "expense").name;
    const note = `Split ${names.length + 1} ways${data.note ? ` · ${data.note}` : ""}`.slice(0, 140);
    const mine = { id: uid(), ...data, ...part(s.mine), note, recurringId: null };
    const theirs = names.map((person) => ({
      id: uid(), ...data, ...part(s.each), type: "lent", category: "", person, title: label, note: `Their share of ${label}`.slice(0, 140), recurringId: null, due: "",
    }));
    return [mine, ...theirs];
  }
