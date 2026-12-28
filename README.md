# Kaizen

**A free, private life planner with a money tracker inside, running entirely in your browser.** Plan your days, habits and goals by typing or saying them in plain words, and next to them log what you spend and earn, keep on top of bills, save towards goals and see where the money goes. You don't need an account: everything you enter stays on your device. Make one, and it's on all your devices, encrypted so that only you can read it.

<p><a href="https://royal-chemistry.github.io/Spent/"><img src="assets/open-app.svg" alt="Open Kaizen" width="232" height="56"></a></p>

Use it at **[royal-chemistry.github.io/Spent](https://royal-chemistry.github.io/Spent/)**, or open `index.html` on your own computer. On first load it shows sample data so you can look around; choose **Start fresh** to begin your own.

Kaizen was called Spent until December 2026. The web address, this repository, `spent.html` and the names your data is saved under still use the old name, so nothing you saved is lost.

## What it does

Kaizen opens on today. One menu, down the side on a laptop and along the bottom on a phone, holds the planner's pages and **Money**, where everything you spend, earn, owe and save has pages of its own.

### Life

- **Tell me your day**: type or say everything on your mind in one go, like "dentist Tue 4pm, pilates every Mon Wed 8am, mom's birthday Dec 20, slept 7 hours, spent 250 on lunch". Kaizen sorts it into your week, routines, goals, notes and money on your device, and shows you what it found before saving more than one thing.
- **Today**: a week strip, what's on now and next, your day in morning, afternoon and evening, your money (what's safe to spend, what that comes to a day and the next bill), your goals, energy and focus through the day, and cards for sleep, water, supplements, food notes, reading and cycle. Hold + to count faster. Bills due that day show up too.
- **My week** lays everything out from Monday to Sunday. **Notes** keeps what isn't a plan yet. **Coaches** say what stands out in each part of your life, worked out on your device from what you've logged.
- **Goals**: a life wheel for Body, Mind, Money, Work and Growth, with goals under each. A goal can follow one of your savings goals. Write a brief of everything you want from the year and it's turned into goals, habits and dates to check.
- **Me**: streaks, up to six months of history, reminders and connections. Plans go to any calendar as an .ics file or a Google Calendar link, and come in from an .ics file or Google's export. On claude.ai it can read and add to Google Calendar directly. Sleep, water and cycle dates can be brought in from an iPhone's Apple Health export.
- **Settings, Planner** picks the clock, the cards and their order, your targets, what repeats, supplements and notes. The colours (magenta, or the same theme as Money) are under Appearance.

### Money

- **Overview** opens on one number: what's **safe to spend** until payday. It's what's in your bank and cash, less the bills, savings, repayments and budget still to come out before then, and every line opens to show what's in it. Under it: what that comes to a day, and what to go easy on. Then cash flow, bills, budgets, spending, goals, debts, highlights and your latest entries, each a card with one big number.
- **Cash flow** draws the money in your bank over the next five weeks, from your pay, bills, savings, repayments and what you usually spend, and marks your lowest day before it comes.
- **Activity** lists everything by day, week, month, year or all time, with search and filters for type, category, payment method, account and person. A calendar view marks no-spend days and streaks.
- **Bills** is a checklist: tick one and it's paid and in your activity, tick it again to take that back. It covers income and transfers too, from weekly to yearly. Each can have an end date, be skipped once, or add itself on its due date. A subscriptions summary shows what they cost a month and a year.
- **Budgets** for the whole month and for single categories, with alerts at 50%, 80% and 100%. Move money from one to another, for this month or from now on, and carry last month's unused budget forward if you like.
- **Wallet** shows accounts with running balances, savings goals, debts, money lent and borrowed with pay-back dates and a Settle up button, and everything you have. Drag "Save a bit more" on a goal to see how much sooner you'd get there. Drag what you pay each month to see the month you'd be debt-free and what the interest would cost.
- **Your money plan**, on the Budgets page, suggests how to split your monthly take-home between needs, wants, saving and investing, worked out from your own numbers: how much your essentials cost, how many months your savings would cover, and whether you owe money. Each reason is shown. Pick the suggested split, a preset (50/30/20, Saver, Investor) or your own, choose which categories count as needs, and see each month planned against actual, with the last six months and how many kept to plan. Money moved into savings, goal and investment accounts counts as saved or invested. It also checks the Invest share of your plan against the SIPs and deposits you've set up and shows the gap each month, and projects each savings goal: where what's in it and the SIPs linked to it get you by its date at an assumed return you can change, and how much more a month it would take.
- **Invest** tracks SIPs, stocks, fixed and recurring deposits, PPF, gold and anything else: what you've put in, what it's worth, the gain, allocation by type, SIPs due and deposits maturing. Log each SIP as it goes out (it can also be recorded as a transfer so your money plan counts it), update values by hand, or let fixed and recurring deposits work out their value from the rate. Link a SIP or deposit to a savings goal to count it towards that goal. Loans with a monthly payment show when they'll be paid off and the interest still to pay, and **Prepay or invest?** compares putting a sum towards the loan now with putting it in a SIP.
- **Reports** for a week, a month or a year: your best month and other highlights, spending by day or month, by category and by payment method, budgets, and money in against money out. "What stands out" flags a forecast for the month, categories running ahead of usual, unusually large purchases, small purchases that add up, subscription costs and comparisons with earlier months. Each says how it was worked out.
- **Every kind of entry** from one form: expense, income, transfer, refund, lent, borrowed, got back and paid back. Each records how it was paid (UPI, debit or credit card, cash, bank transfer or wallet) as well as which account it came from.
- **Quick add**: type "coffee ₹135", or say it the long way, like "Spent ₹250 on lunch with Sam yesterday via UPI", and Kaizen fills in the amount, date, category, method, account and people.
- **Automatic categories**, learned from your own past entries first and common words and brands second. A category you pick always wins.
- **Money health score** out of 100 from five parts (what you keep, keeping to budgets, steady spending, what you owe and rainy-day savings), with tips and every formula shown. It isn't a credit score.
- **Import** transactions from your bank's CSV, Excel or PDF statement, or pasted rows. Kaizen finds the columns, cleans up bank descriptions (a UPI narration becomes "Swiggy"), picks categories, skips duplicates and shows a preview first.
- **Downloads**: a report for a recent week, month or year as PDF or Excel, a CSV of every entry, and JSON backup and restore, all in Settings › Your data.
- **Other currencies**: enter a one-off amount in another currency with the rate you got; totals stay in your own currency and the original is kept.
- **39 currencies** and your own categories.

### Across the app

- **Ask Claude**, off until you turn it on in Settings: questions about your investments, savings and plan on the Invest page, and about each part of your life in the planner, answered from a summary of your own numbers. On the public site it copies your question with the summary and opens a Claude chat to paste it into; on claude.ai it answers on the page, using your own Claude plan. General guidance, not financial or medical advice.
- **Reminders** for bills and repayments that are due and for what's next in your day, as notifications on the public site or the installed app.
- **Works offline and installs as an app** from the public site.
- **Fourteen themes** (Oat & Forest, Navy & Powder, Blush & Ink, Cinema, Cupertino, Aurora, Ultraviolet, Ember, Ledger, Terminal, Sakura, Graphite, Mist and Magenta). Pick one in Settings and the whole app changes, planner and money alike. Mist puts frosted, see-through surfaces over a grainy blue haze.
- **Dark, night or light** with one tap at the top of every page, or matching your device. Night is dimmer and warmer than dark, for late evenings.
- **Scenery on top** of every page: short films of real places, like a sunrise above the clouds, tea hills or the northern lights. They fit the time of day and change every ten minutes, hour or day. They can also stand still, or go away.
- **The song that's playing** in YouTube Music or Apple Music, with its cover, on the public site. It comes through a free ListenBrainz or Last.fm account and is only shown, never saved.
- **An account, if you want one**: an ID and a password on the public site, and the same planner and money on your phone, tablet and laptop. Changes made on two devices at once are joined, and it keeps working offline.
- **Quick search** (`Ctrl K`, or `Cmd K` on a Mac) finds pages, actions and entries.

Keyboard: `N` adds something to your day or your money, `/` jumps to search.

## Your data and privacy

- Everything is saved in your browser's local storage, on the device you're using. Nothing is sent anywhere unless you make an account, use Ask Claude, voice or a calendar connection, or connect your music.
- With an account, your data is encrypted on your device (AES-256) before it's sent. The key is locked with your password, stretched over 600,000 rounds, and with a recovery code. The server never gets your ID, your password, the code or anything you wrote in a form it could read, so nobody can look into your data, or reset a forgotten password.
- Signing in is limited to a few tries at a time. Signing out takes the data off the device, and one tap signs out all the others.
- The public site runs only its own code: its security policy refuses anything else, and the import and report tools have to match a known fingerprint.
- Clearing your browser data erases it, so download a backup from Settings now and then.
- Imported files are read on your device only. Kaizen never asks for bank logins, card numbers, UPI PINs or banking passwords.
- Safe to spend, cash flow, highlights, automatic categories and the health score are calculated from your own entries on your device.
- Ask Claude is off until you turn it on. Only when you ask is a summary used (holdings, plan, monthly totals by bucket, savings, card dues and goals, or one part of your life in the planner); money entries, notes, the people you lend to or borrow from, and cycle dates aren't included. On the public site you paste it into Claude yourself.
- Voice on the public site uses your browser's own speech recognition, which may send the sound to the browser's maker (Google for Chrome, Apple for Safari). Kaizen keeps only the words.
- Everything typed or imported is checked and limited in length before it's saved, and shown as plain text.
- The [privacy policy](https://royal-chemistry.github.io/Spent/privacy.html) lists the outside services the app uses and what they can see. It's linked from Settings › About.

## What it doesn't do

- No bank connection: what's in your bank is what you've entered, and transactions come in by hand, by quick add or by importing your bank's CSV, Excel or PDF statement. Password-locked PDFs and scanned statements can't be read.
- No password reset by email. If you forget your password, your recovery code is the only way back in, so keep it somewhere safe.
- Reminders show when Kaizen is open, or on some phones while the installed app is closed. There's no server to send them otherwise, so put plans in your calendar for reminders you can count on.
- A website can't read Apple Health or a calendar by itself. On the public site both come in from files you choose; only the copy on claude.ai can connect to Google Calendar directly.
- YouTube Music and Apple Music don't tell other websites what's playing, so ListenBrainz or Last.fm has to, helped by a browser extension or an app. YouTube Music's iPhone app shares its song with nobody, so that one can't be shown. Songs don't show on claude.ai, where pages can't reach other sites.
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
| `src/themes.js` | The fourteen themes: ten colours per mode plus type and shape settings, and translucent surfaces for glass themes |
| `src/css/` | Styles |
| `src/body.html`, `src/head.html` | Page markup |
| `src/js/` | The app, joined in file-name order: helpers, data model, periods and budgets, smart features, safe to spend and cash flow (`19-safe.js`), sample data, storage, signing in and keeping devices the same (`32-login.js`, `69b-account.js`), screens, money cards (`53-money-ui.js`), scenery (`58b-scene.js`, `58c-band.js`), the song that's playing (`58d-song.js`), reports, planner, forms, import, downloads, reminders, events |
| `src/sw.js` | The service worker that makes the public site work offline and shows reminders |
| `icons/` | App icons for installing Kaizen |
| `assets/screens/` | Screenshots shown when installing the app |
| `assets/scenery/` | The films on top, in two sizes, with a picture of each. Where they come from is in `credits.md` |
| `supabase/migrations/` | The database behind the login: its tables, and the eight functions that are the only way in |
| `privacy.html` | The privacy policy, linked from Settings › About |
| `src/build.py` | Joins the parts |

After editing, rebuild both pages:

```bash
python3 src/build.py
```

That writes `index.html` (the complete page for any static host), `sw.js` and `manifest.webmanifest` (offline support and installing), and `spent.html` (the same app as a fragment for publishing on claude.ai, where it can also save to the viewer's own Claude account).

Where people sign in is set by `SERVER` in `src/build.py`: the address and the public key of a Supabase project with the migration applied. Leave them empty and the login doesn't show at all.

The import and report tools load SheetJS, jsPDF and PDF.js from cdnjs the first time they're used.

## Design

The money pages keep to one big number a card, plain words and plenty of space. The lists take their cue from Apple's large titles, and the Cinema theme from streaming home screens. It isn't made by or connected with Apple or Netflix.
