# Kaizen

**A free, private money tracker that runs entirely in your browser.** Log what you spend, earn, move, lend and borrow, keep on top of bills and subscriptions, save towards goals, and see where the money goes. There's no sign-up and no server: your entries stay on your device.

<p><a href="https://royal-chemistry.github.io/Spent/"><img src="assets/open-app.svg" alt="Open Kaizen" width="232" height="56"></a></p>

Use it at **[royal-chemistry.github.io/Spent](https://royal-chemistry.github.io/Spent/)**, or open `index.html` on your own computer. On first load it shows sample data so you can look around; choose **Start fresh** to begin your own.

Kaizen was called Spent until December 2026. The web address, this repository, `spent.html` and the names your data is saved under still use the old name, so nothing you saved is lost.

## What it does

Kaizen has two parts, and two buttons at the top switch between them. **Money** holds everything you spend, earn, owe and save. **Life** is a planner for your days, habits and goals.

### Money

- **Home** shows what you've spent this month against your budget and what's left per day, today's spending, money available now, total savings, budget alerts, what's due next (bills and money owed), your accounts, insights, a six-month in-and-out chart, top expenses, recent entries, categories and goals.
- **Activity** lists everything by day, week, month, year or all time, with search and filters for type, category, payment method, account and person. A calendar view marks no-spend days and streaks.
- **Recurring** covers bills, income and transfers, from weekly to yearly. Each can have an end date, be skipped once, or add itself on its due date. A subscriptions summary shows what they cost a month and a year.
- **Wallet** shows accounts with running balances, savings goals with what to put aside each month and day, money lent and borrowed with pay-back dates and a Settle up button, and your net worth.
- **Plan** suggests how to split your monthly take-home between needs, wants, saving and investing, worked out from your own numbers: how much your essentials cost, how many months your savings would cover, and whether you owe money. Each reason is shown. Pick the suggested split, a preset (50/30/20, Saver, Investor) or your own, choose which categories count as needs, and see each month planned against actual, with the last six months and how many kept to plan. Money moved into savings, goal and investment accounts counts as saved or invested. It also checks the Invest share of your plan against the SIPs and deposits you've set up and shows the gap each month, and projects each savings goal: where what's in it and the SIPs linked to it get you by its date at an assumed return you can change, and how much more a month it would take. A Next 30 days card lays the bills, EMIs, SIPs and income that are set up over your cash and bank balance, and shows the lowest point and how much is safe to spend.
- **Invest** tracks SIPs, stocks, fixed and recurring deposits, PPF, gold and anything else: what you've put in, what it's worth, the gain, allocation by type, SIPs due and deposits maturing. Log each SIP as it goes out (it can also be recorded as a transfer so the Plan counts it), update values by hand, or let fixed and recurring deposits work out their value from the rate. Link a SIP or deposit to a savings goal to count it towards that goal. Loans with a monthly payment show when they'll be paid off and the interest still to pay, and **Prepay or invest?** compares putting a sum towards the loan now with putting it in a SIP.
- **Insights** for a week, a month or a year: spending by day or month, by category and by payment method, budgets, and money in against money out. "What stands out" flags a forecast for the month, categories running ahead of usual, unusually large purchases, small purchases that add up, subscription costs and comparisons with earlier months. Each says how it was worked out.
- **Every kind of entry** from one form: expense, income, transfer, refund, lent, borrowed, got back and paid back. Each records how it was paid (UPI, debit or credit card, cash, bank transfer or wallet) as well as which account it came from.
- **Quick add**: type an entry the way you'd say it, like "Spent ₹250 on lunch with Sam yesterday via UPI", and Kaizen fills in the amount, date, category, method, account and people.
- **Automatic categories**, learned from your own past entries first and common words and brands second. A category you pick always wins.
- **Budgets** for the whole month and for single categories, with alerts at 50%, 80% and 100%, and an option to carry last month's unused budget forward.
- **Money health score** out of 100 from five parts (savings rate, budget discipline, spending consistency, debt and emergency savings), with tips and every formula shown. It isn't a credit score.
- **Import** transactions from your bank's CSV, Excel or PDF statement, or pasted rows. Kaizen finds the columns, cleans up bank descriptions (a UPI narration becomes "Swiggy"), picks categories, skips duplicates and shows a preview first.
- **Reports** for a recent week, month or year as PDF or Excel, a CSV of every entry, and JSON backup and restore, all in Settings › Your data.
- **Other currencies**: enter a one-off amount in another currency with the rate you got; totals stay in your own currency and the original is kept.
- **39 currencies** and your own categories.

### Life

- **Tell me your day**: type or say everything on your mind in one go, like "dentist Tue 4pm, pilates every Mon Wed 8am, mom's birthday Dec 20, slept 7 hours". Kaizen sorts it into your week, routines, goals and notes on your device, and shows you what it found before saving more than one thing.
- **Today**: a week strip, what's on now and next, your day in morning, afternoon and evening, your goals, energy and focus through the day, and cards for sleep, water, supplements, food notes, reading and cycle. Hold + to count faster. Bills due that day show up too.
- **My week** lays everything out from Monday to Sunday. **Notes** keeps what isn't a plan yet. **Coaches** say what stands out in each part of your life, worked out on your device from what you've logged.
- **Goals**: a life wheel for Body, Mind, Money, Work and Growth, with goals under each. A goal can follow one of your savings goals. Write a brief of everything you want from the year and it's turned into goals, habits and dates to check.
- **Me**: streaks, up to six months of history, reminders and connections. Plans go to any calendar as an .ics file or a Google Calendar link, and come in from an .ics file or Google's export. On claude.ai it can read and add to Google Calendar directly. Sleep, water and cycle dates can be brought in from an iPhone's Apple Health export.
- **Edit** picks the colours (magenta, or the same as the rest of Kaizen), the clock, the cards and their order, and your targets.

### In both

- **Ask Claude**, off until you turn it on in Settings: questions about your investments, savings and plan on the Invest page, and about each part of your life in the planner, answered from a summary of your own numbers. On the public site it copies your question with the summary and opens a Claude chat to paste it into; on claude.ai it answers on the page, using your own Claude plan. General guidance, not financial or medical advice.
- **Reminders** for bills and repayments that are due and for what's next in your day, as notifications on the public site or the installed app.
- **Works offline and installs as an app** from the public site.
- **Eleven themes** (Cinema, Cupertino, Aurora, Ultraviolet, Ember, Ledger, Terminal, Sakura, Graphite, Mist and Magenta), each in dark and light, or matching your device. Mist puts frosted, see-through surfaces over a grainy blue haze.
- **Quick search** (`Ctrl K`, or `Cmd K` on a Mac) finds pages, actions and entries in either part.

Keyboard: `N` adds an entry, `/` jumps to search.

## Your data and privacy

- Everything is saved in your browser's local storage, on the device you're using. There's no account to sign up for, and nothing is sent anywhere unless you use Ask Claude, voice or a calendar connection.
- Clearing your browser data erases it, so download a backup from Settings now and then.
- Imported files are read on your device only. Kaizen never asks for bank logins, UPI PINs or passwords.
- Insights, automatic categories and the health score are calculated from your own entries on your device.
- Ask Claude is off until you turn it on. Only when you ask is a summary used (holdings, plan, monthly totals by bucket, savings, card dues and goals, or one part of your life in the planner); money entries, notes, the people you lend to or borrow from, and cycle dates aren't included. On the public site you paste it into Claude yourself.
- Voice on the public site uses your browser's own speech recognition, which may send the sound to the browser's maker (Google for Chrome, Apple for Safari). Kaizen keeps only the words.
- Everything typed or imported is checked and limited in length before it's saved, and shown as plain text.
- The [privacy policy](https://royal-chemistry.github.io/Spent/privacy.html) lists the outside services the app uses and what they can see. It's linked from Settings › About.

## What it doesn't do

- No bank connection: transactions come in by hand, by quick add or by importing your bank's CSV, Excel or PDF statement. Password-locked PDFs and scanned statements can't be read.
- No sign-in or sync between devices on the public site. Back up and restore to move your data.
- Reminders show when Kaizen is open, or on some phones while the installed app is closed. There's no server to send them otherwise, so put plans in your calendar for reminders you can count on.
- A website can't read Apple Health or a calendar by itself. On the public site both come in from files you choose; only the copy on claude.ai can connect to Google Calendar directly.
- The planner isn't medical advice, and cycle dates are estimates, not for birth control.
- PDF reports write amounts as "INR 1,234.00", because the built-in PDF font has no ₹ sign or Indian scripts.
- No receipt scanning and no shared household accounts.

## Run it

It's a single static page with no dependencies to install.

- **Locally:** open `index.html` in a browser.
- **GitHub Pages:** in the repository's Settings, open Pages, choose "Deploy from a branch", and pick `main` and `/ (root)`.

Fonts load from Google Fonts; without a connection the app falls back to system fonts and still works.

## Change it

The page is built from the parts in `src/`:

| Path | What's in it |
| --- | --- |
| `src/themes.js` | The eleven themes: ten colours per mode plus type and shape settings, and translucent surfaces for glass themes |
| `src/css/` | Styles |
| `src/body.html`, `src/head.html` | Page markup |
| `src/js/` | The app, joined in file-name order: helpers, data model, periods and budgets, smart features, sample data, storage, screens, insights, planner, forms, import, reports, reminders, events |
| `src/sw.js` | The service worker that makes the public site work offline and shows reminders |
| `icons/` | App icons for installing Kaizen |
| `assets/screens/` | Screenshots shown when installing the app |
| `privacy.html` | The privacy policy, linked from Settings › About |
| `src/build.py` | Joins the parts |

After editing, rebuild both pages:

```bash
python3 src/build.py
```

That writes `index.html` (the complete page for any static host), `sw.js` and `manifest.webmanifest` (offline support and installing), and `spent.html` (the same app as a fragment for publishing on claude.ai, where it can also save to the viewer's own Claude account).

The import and report tools load SheetJS, jsPDF and PDF.js from cdnjs the first time they're used.

## Design

The look takes its cue from streaming home screens (a billboard and rows of poster cards) and from Apple's large-title lists. It isn't made by or connected with Netflix or Apple.
