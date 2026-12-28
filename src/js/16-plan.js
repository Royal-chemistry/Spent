  /* ================= money plan: how income should be split, and how each month compares ================= */
  Object.assign(ICONS, {
    plan: '<path d="M11 4a8 8 0 1 0 9 9h-9z"/><path d="M14.5 3.6A8 8 0 0 1 20.4 9.5h-5.9z"/>',
  });
  /* Four places income can go. Spending falls into needs or wants by its category; money moved into savings, goal
     and investment accounts counts as saved or invested. */
  const PLAN_BUCKETS = [
    { id: "need", name: "Needs", color: "#1D4ED8", icon: "housing", what: "Rent, bills, groceries, transport, health and education" },
    { id: "want", name: "Wants", color: "#DB2777", icon: "shopping", what: "Eating out, shopping, fun, travel and the rest of your spending" },
    { id: "save", name: "Save", color: "#0F766E", icon: "vault", what: "Money moved into savings accounts and goals" },
    { id: "invest", name: "Invest", color: "#B45309", icon: "trend", what: "Money moved into investment accounts" },
  ];
  const BUCKET_IDS = PLAN_BUCKETS.map((b) => b.id);
  const NEED_CATS = new Set(["housing", "bills", "groceries", "transport", "health", "education"]);
  const PLAN_PRESETS = {
    classic: { name: "50/30/20", split: { need: 50, want: 30, save: 10, invest: 10 } },
    saver: { name: "Saver", split: { need: 45, want: 20, save: 25, invest: 10 } },
    investor: { name: "Investor", split: { need: 45, want: 20, save: 10, invest: 25 } },
  };

  /* The yearly return assumed for SIPs when projecting goals, unless the person sets their own. */
  const DEFAULT_RET = 10;
  const cleanRet = (v) => { const n = Number(v); return v !== "" && v !== null && Number.isFinite(n) && n >= 0 && n <= 30 ? Math.round(n * 10) / 10 : DEFAULT_RET; };
  /* Cleans the saved plan. `income` 0 means "work it out from my entries"; `split` null means "use the suggested split";
     `ret` is the yearly return assumed for goal projections. */
  function cleanPlan(p) {
    const out = { income: 0, split: null, buckets: {}, ret: DEFAULT_RET };
    if (!p || typeof p !== "object") return out;
    out.income = Math.max(0, Math.min(1e12, round2(p.income)));
    if (p.ret !== undefined) out.ret = cleanRet(p.ret);
    if (p.split && typeof p.split === "object") {
      const s = {};
      for (const b of BUCKET_IDS) { const v = Math.round(Number(p.split[b])); s[b] = v >= 0 && v <= 100 ? v : 0; }
      if (BUCKET_IDS.reduce((t, b) => t + s[b], 0) === 100) out.split = s;
    }
    if (p.buckets && typeof p.buckets === "object") {
      for (const [k, v] of Object.entries(p.buckets).slice(0, 200)) if (k && k.length <= 40 && BUCKET_IDS.includes(v)) out.buckets[k] = v;
    }
    return out;
  }
  const planOf = () => state.settings.plan || (state.settings.plan = cleanPlan());
  const bucketOf = (catId) => planOf().buckets[catId] || (NEED_CATS.has(catId) ? "need" : "want");
  const bucketById = (id) => PLAN_BUCKETS.find((b) => b.id === id);

  /* What actually went where in a month. Withdrawals from savings or investments count against them. */
  function planActuals(m) {
    const kind = new Map(state.accounts.map((a) => [a.id, a.type === "invest" ? "invest" : a.type === "savings" || a.type === "goal" ? "save" : ""]));
    const a = { need: 0, want: 0, save: 0, invest: 0, income: 0 };
    for (const e of entriesIn(m)) {
      if (e.type === "income") a.income += e.amount;
      else if (e.type === "expense" || e.type === "refund") a[bucketOf(e.category)] += spendOf(e);
      else if (e.type === "transfer") {
        const from = kind.get(e.account) || "", to = kind.get(e.to) || "";
        if (from === to) continue;
        if (to) a[to] += e.amount;
        if (from) a[from] -= e.amount;
      }
    }
    for (const k of Object.keys(a)) a[k] = round2(a[k]);
    return a;
  }

  /* The monthly take-home the plan works from: the amount set in the plan, or else recent income. */
  function planIncome(m) {
    const p = planOf();
    if (p.income > 0) return { amount: p.income, how: "set" };
    const prev = [1, 2, 3].map((i) => totals(entriesIn(addMonths(m, -i))).income).filter((x) => x > 0);
    if (prev.length) return { amount: round2(sum(prev) / prev.length), how: "avg", n: prev.length };
    const cur = totals(entriesIn(m)).income;
    if (cur > 0) return { amount: cur, how: "month" };
    return { amount: 0, how: "none" };
  }

  const to5 = (x) => Math.round(x / 5) * 5;
  /* A split worked out from the person's own numbers: how much their essentials take, how many months their savings
     would cover, and whether they owe money. Every step is explained in `why`. */
  function suggestSplit(income) {
    const why = [];
    const cur = monthOf(todayISO());
    const months = [1, 2, 3].map((i) => addMonths(cur, -i)).filter((mm) => entriesIn(mm).length);
    const acts = months.map(planActuals);
    const avgNeed = acts.length ? sum(acts.map((x) => Math.max(0, x.need))) / acts.length : 0;
    let need = 50;
    if (income > 0 && avgNeed > 0) {
      const share = avgNeed / income;
      if (share > 0.5) {
        need = Math.min(70, Math.ceil((share * 100) / 5) * 5);
        why.push(`Your essentials take about ${Math.round(share * 100)}% of your income, so needs get ${need}% instead of the usual 50%. Bringing them down over time frees money for the rest.`);
      } else why.push(`Your essentials take about ${Math.round(share * 100)}% of your income, within the usual 50% for needs.`);
    } else why.push("Needs start at 50% of take-home, a common rule of thumb. Log a few months of spending and this adjusts to your real costs.");

    const rest = 100 - need;
    const pool = rest >= 50 ? rest - 30 : Math.max(10, Math.min(20, rest - 15));
    const want = rest - pool;
    why.push(`${pool}% goes to saving and investing, and ${want}% is free for wants.`);

    const bal = balances();
    const cushion = sum(state.accounts.filter((a) => a.type === "savings" || a.type === "goal").map((a) => Math.max(0, bal.get(a.id) || 0)));
    const monthlyNeed = avgNeed || (income * need) / 100;
    const cover = monthlyNeed > 0 ? cushion / monthlyNeed : 0;
    let save;
    if (monthlyNeed <= 0) { save = to5(pool / 2); why.push("Saving and investing are split evenly until there's enough spending logged to size an emergency fund."); }
    else if (cover < 3) { save = to5(pool * 0.75); why.push(`Your savings cover ${cover.toFixed(1)} months of essentials. Most of it goes to savings until you have an emergency fund of about six months, around ${W(monthlyNeed * 6)}.`); }
    else if (cover < 6) { save = to5(pool / 2); why.push(`Your savings cover ${cover.toFixed(1)} months of essentials. Half goes to topping that up to six months, half to investing.`); }
    else { save = to5(pool * 0.25); why.push(`Your savings already cover ${Math.round(cover)} months of essentials, so most of it goes to investing for the long term.`); }
    save = Math.max(0, Math.min(pool, save));
    const invest = pool - save;

    const liq = liquidity(bal);
    const owe = liq.cardOwed + sum(people().filter((p) => p.balance < 0).map((p) => -p.balance));
    if (owe > 0) why.push(`You owe ${W(owe)} on cards and to people. Paying that off first usually beats investing, because card interest is higher than most returns.`);
    return { split: { need, want, save, invest }, why };
  }

  /* The plan for a month: income, the split in use and the amounts it gives each bucket. */
  function planFor(m) {
    const inc = planIncome(m), sug = suggestSplit(inc.amount), p = planOf();
    const split = p.split || sug.split;
    const amounts = {};
    for (const b of BUCKET_IDS) amounts[b] = round2((inc.amount * split[b]) / 100);
    return { income: inc, split, custom: !!p.split, suggested: sug, amounts };
  }
