  /* ================= the Emberwell CRM theme: the same day, laid out like a business dashboard ================= */
  /* Only the look: a greeting and the week on top, four of the day's own numbers, tasks as a table, then the same widgets. */
  function crmTop(d) {
    return `<header class="crm-head">${hello(d)}${dayWeek(d)}</header>
      <section class="lf-card lf-dump crm-say" aria-label="Your day" data-voice="${lf.voice}">${sayBox(`<span class="crm-lead" aria-hidden="true">${svg("edit")}</span>`)}</section>
      <div class="crm-kpis">${crmCards(d).join("")}</div>`;
  }
  function crmCards(d) {
    const t = todayISO(), s = dayStats(d), stats = statsByDay(), days = Array.from({ length: 7 }, (_, i) => addDays(d, i - 6)), plan = dayPlan(d), tasks = plan.filter((x) => x.it.kind !== "habit"), habits = plan.filter((x) => x.it.kind === "habit"), n = (a) => a.filter((x) => x.done).length;
    const pct = (x) => `${x}%`;
    /* The seven days up to this one. A day that hasn't come, or with nothing logged, is only a line. */
    const bars = (v, text = pct, top = 100) => { const all = days.map((x) => (x > t ? 0 : v(x))); top ||= Math.max(...all, 1); return `<span class="crm-bars" aria-hidden="true">${days.map((x, i) => `<i class="${all[i] ? "" : "no"}${x === d ? " now" : ""}" style="--v:${Math.round((all[i] / top) * 100)}" data-tip="${esc(`${fDay(x)}: ${x > t ? "not yet" : text(all[i])}`)}"></i>`).join("")}</span>`; };
    const kept = (habit) => (x) => { const a = dayPlan(x).filter((y) => (y.it.kind === "habit") === habit); return pctOf(n(a), a.length); };
    const card = (key, icon, label, big, note, chart, link) => `<${link ? `a href="${link}"` : "div"} class="lf-card crm-kpi" data-id="kpi-${key}"><header><span class="lf-ico">${svg(icon)}</span><h2>${label}</h2></header><p class="crm-num">${big}</p><p class="crm-note">${note}</p>${chart}</${link ? "a" : "div"}>`;
    const of = (list) => (list.length ? `<b>${n(list)}</b><small>of ${list.length}</small>` : `<b>0</b>`);
    const late = tasks.filter((x) => x.late).length, next = tasks.find((x) => !x.done), run = streaks().habits.now;
    const spent = (x) => Math.max(0, totals(state.entries.filter((e) => e.date === x)).spent), S = d === t ? safeToSpend(t) : null, safe = S && S.mode !== "none" && S.safe >= 0 && !(S.budgetLeft < 0 && S.cap > 0);
    return [
      card("day", "target", d === t ? "Done today" : "Done", `<span class="sr">${s.all}%</span><span aria-hidden="true">${bigPct(s.all)}</span>`, esc(dayTalk(s, d)), bars((x) => stats(x).all)),
      card("tasks", "check", "Tasks", of(tasks), !tasks.length ? "Add one below" : late ? `${late} left over from before` : next ? `Next: ${esc(next.it.title)}` : "All done", bars(kept(false))),
      card("habits", "repeat", "Habits", of(habits), !habits.length ? "Nothing repeats today" : run > 1 ? `${run} good days in a row` : n(habits) === habits.length ? "All kept" : `${plural(habits.length - n(habits), "habit")} to go`, bars(kept(true)), "#life/me"),
      card("money", "coins", safe ? "Safe to spend" : d === t ? "Spent today" : "Spent", safe ? `<b>${esc(money(S.daily))}</b><small>a day</small>` : `<b>${esc(W(spent(d)))}</b>`, safe ? (S.mode === "bank" && S.P.due ? "until payday" : `until ${fDate(S.end)}`) : S && S.cap > 0 ? `${esc(W(S.spent))} of ${esc(W(S.cap))} this month` : S ? `${esc(W(S.spent))} this month` : "", bars(spent, (x) => (x ? W(x) : "nothing spent"), 0), "#home"),
    ];
  }
  /* The year's goals as a table: what's next for each, and how far it is. */
  function wantTable() {
    const y = goalsYear(), list = areaGoals(y), bal = balances();
    if (!list.length) return noGoals(y);
    const row = (g) => {
      const v = goalNow(g, bal), n = goalPct(g, bal), cash = g.unit === "money", show = (x) => (cash ? W(x) : x.toLocaleString(LOCALE)), steps = goalSteps(g), next = steps.find((x) => !x.done);
      const sub = v.target ? `${show(v.now)} of ${show(v.target)}${cash ? "" : ` ${g.unit}`}` : steps.length ? `${steps.filter((x) => x.done).length} of ${plural(steps.length, "step")}` : g.done ? "Done" : "";
      return `<li class="crm-goal${n >= 100 ? " done" : ""}"><button type="button" class="lf-what" data-act="life-goal" data-id="${esc(g.id)}"><b>${esc(g.title)}</b>${sub ? `<small>${esc(sub)}</small>` : ""}</button>${areaTag(g.area)}<ul class="os-steps">${next ? goalStep(g, next) : `<li class="crm-any">${n >= 100 ? "Done" : steps.length ? "All steps done" : "No steps yet"}</li>`}</ul><span class="crm-prog">${lifeBar("gt-" + g.id, n, g.title)}<b>${n}%</b></span></li>`;
    };
    return `<section class="lf-card crm-want" aria-label="What you want from ${y}"><header class="lf-ch"><h2>What you want from ${y}</h2><span class="lf-tools"><span class="lf-note">${goalsPct(list, bal)}% of the way there</span><a class="btn small" href="#life/goals">All goals</a></span></header>
      <p class="crm-th" aria-hidden="true"><span>Goal</span><span>Part of life</span><span>Next step</span><span>Progress</span></p><ul class="crm-goals">${list.slice(0, 9).map(row).join("")}</ul></section>`;
  }
