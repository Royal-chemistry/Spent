"""Joins the source parts into the two pages that ship:

  spent.html  the page as published on claude.ai (a fragment: the host adds the document shell)
  index.html  the same app as a complete document, for GitHub Pages or any static host
"""
import pathlib

src = pathlib.Path(__file__).resolve().parent
root = src.parent
read = lambda p: (src / p).read_text()

css = read('css/base.css') + read('css/v2.css') + read('css/v3.css') + read('css/money.css') + read('css/life.css') + read('css/scene.css') + read('css/dash.css') + read('css/hover.css')
js = ''.join(read(f'js/{f.name}') for f in sorted((src / 'js').glob('*.js')))
style = '<style>\n' + css + '</style>\n'
themes = '<script>\n' + read('themes.js') + '</script>\n'
import os
test_hook = '  window.__spentTest = { paint, SCENES, sceneNow, band, acct, cloud, syncAccount, merge3, weakPass, isUnsynced: () => unsynced, commit, withUndo, normalize, parseQuick, guessCategory, findInsights, healthScore, forecastMonth, budgetStatus, payday, safeToSpend, easyOn, usualDaily, cashFlow, billList, goalPace, debtsOf, payOff, debtPay, highlights, readClause, readDump, splitDump, readWhen, readNote, cleanLife, lifeDocs, lifeFromDocs, mergeLife, ownLife, dayPlan, dayStats, streaks, cycleInfo, fallsOn, repText, whenText, icsFile, readIcs, forCalendar, putFromCalendar, readHealth, zipEntries, remindNow, lifeSoon, fromClaude, sortPrompt, lifeContext, readSay, setLook, dayUnits, gymOn, personNow, goalPct, cleanUI, normalize, lf, getState: () => state, setLife: (l) => { state.life = cleanLife(l); } };\n' if os.environ.get('SPENT_TEST') else ''
app = read('body.html') + '\n<script>\n(() => {\n  "use strict";\n\n' + js + test_hook + '})();\n</script>\n'

fragment = read('head.html') + style + themes + app

# The small reset the claude.ai shell provides, so the standalone page behaves the same.
RESET = (
    '<style>\n'
    ':root { color-scheme: light; padding-top: env(safe-area-inset-top, 0px); padding-bottom: env(safe-area-inset-bottom, 0px); }\n'
    'body { margin: 0; font: 14px system-ui, sans-serif; }\n'
    'img { max-width: 100%; }\n'
    '[hidden] { display: none !important; }\n'
    '</style>\n'
)
ICON = ("<link rel=\"icon\" href=\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E"
        "%3CradialGradient id='g' cx='22%25' cy='18%25' r='95%25'%3E%3Cstop offset='0' stop-color='%236E93BE'/%3E%3Cstop offset='.55' stop-color='%231B2535'/%3E%3Cstop offset='1' stop-color='%232B2747'/%3E%3C/radialGradient%3E"
        "%3Crect width='64' height='64' rx='14' fill='url(%23g)'/%3E"
        "%3Cpath d='M22 16v33M42.5 16 22 35.5M29.5 28.5 43 49' fill='none' stroke='%23F4F7FB' stroke-width='7' stroke-linecap='round'/%3E"
        "%3C/svg%3E\">\n")
PWA = ('<link rel="manifest" href="manifest.webmanifest">\n<meta name="theme-color" content="#090D14">\n'
       '<link rel="apple-touch-icon" href="icons/apple-touch-icon.png">\n<meta name="mobile-web-app-capable" content="yes">\n'
       '<meta name="apple-mobile-web-app-capable" content="yes">\n<meta name="apple-mobile-web-app-title" content="Kaizen">\n'
       '<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">\n')
# Where people sign in on the website: a database that belongs to Kaizen (supabase/migrations). Neither value is a secret.
# The page on claude.ai leaves both empty: there, data goes to the person's Claude account.
SERVER = {'url': os.environ.get('SPENT_SERVER', 'https://ysjkyysdjslcvzmsjbgx.supabase.co/rest/v1'), 'key': 'sb_publishable_SmllIuhsN21BsEWSoqUNDA_mdWt2ATR'}
# What the website may run and load: its own two scripts, the file tools by their exact address, the fonts and the sign-in server.
# Anything else is refused, so text that somehow slipped in as code still couldn't run or send anything away.
import base64, hashlib, re
CDN = 'https://cdnjs.cloudflare.com/ajax/libs/'
def policy(page):
    own = [f"'sha256-{base64.b64encode(hashlib.sha256(s.encode()).digest()).decode()}'" for s in re.findall(r'<script>(.*?)</script>', page, re.S)]
    tools = [CDN + f for f in ('xlsx/0.18.5/xlsx.full.min.js', 'jspdf/2.5.1/jspdf.umd.min.js', 'pdf.js/3.11.174/pdf.min.js')]
    server = re.match(r'https?://[^/]+', SERVER['url'])
    rules = {
        'default-src': ["'none'"], 'script-src': own + tools, 'worker-src': ["'self'", 'blob:'], 'child-src': ["'self'", 'blob:'], 'frame-src': ["'none'"],
        'connect-src': [CDN + 'pdf.js/3.11.174/pdf.worker.min.js'] + ([server.group()] if server else [])
            + ["'self'", 'https://api.listenbrainz.org/1/user/', 'https://ws.audioscrobbler.com/2.0/', 'https://itunes.apple.com/search'], # the films on top, the song that's playing and its cover
        'style-src': ["'unsafe-inline'", 'https://fonts.googleapis.com'], 'font-src': ['https://fonts.gstatic.com'], 'img-src': ["'self'", 'data:', 'https://*.mzstatic.com'], 'media-src': ['blob:'],
        'manifest-src': ["'self'"], 'form-action': ["'none'"], 'base-uri': ["'none'"],
    }
    return '; '.join(' '.join([k, *v]) for k, v in rules.items())
document = (
    '<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n__POLICY__'
    '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n'
    + read('head.html') + ICON + PWA + RESET + style + themes
    + '</head>\n<body>\n' + app.replace('const SERVER = { url: "", key: "" };', 'const SERVER = ' + __import__('json').dumps(SERVER) + ';') + '</body>\n</html>\n'
)

document = document.replace('__POLICY__', f'<meta http-equiv="Content-Security-Policy" content="{policy(document)}">\n', 1)

for name, page in (('spent.html', fragment), ('index.html', document)):
    (root / name).write_text(page)
    print(f'{name} {len(page):,} bytes')

# Offline support for the standalone site: a service worker whose cache name changes with every build, and the manifest
import json
version = hashlib.sha1(document.encode()).hexdigest()[:10]
(root / 'sw.js').write_text(read('sw.js').replace('__HASH__', version))
shot = lambda f, w, h, form, label: {'src': f'assets/screens/{f}', 'sizes': f'{w}x{h}', 'type': 'image/jpeg', 'form_factor': form, 'label': label}
manifest = {
    'id': './', 'name': 'Kaizen', 'short_name': 'Kaizen',
    'description': 'A free, private life planner with a money tracker inside. Plan your days, habits and goals, and track spending, income, bills and budgets, on this device or on all your devices with an encrypted account. No ads and no tracking.',
    'lang': 'en', 'dir': 'ltr', 'start_url': './', 'scope': './',
    'display': 'standalone', 'display_override': ['standalone', 'minimal-ui'],
    'background_color': '#090D14', 'theme_color': '#090D14',
    'categories': ['productivity', 'lifestyle', 'finance'],
    'prefer_related_applications': False,
    'icons': [
        {'src': 'icons/icon-192.png', 'sizes': '192x192', 'type': 'image/png', 'purpose': 'any'},
        {'src': 'icons/icon-512.png', 'sizes': '512x512', 'type': 'image/png', 'purpose': 'any'},
        {'src': 'icons/maskable-512.png', 'sizes': '512x512', 'type': 'image/png', 'purpose': 'maskable'},
    ],
    'shortcuts': [
        {'name': 'Add entry', 'short_name': 'Add', 'description': 'Add an expense, income or transfer', 'url': './#add', 'icons': [{'src': 'icons/icon-192.png', 'sizes': '192x192', 'type': 'image/png'}]},
        {'name': 'My week', 'description': 'Everything planned from Monday to Sunday', 'url': './#life/week', 'icons': [{'src': 'icons/icon-192.png', 'sizes': '192x192', 'type': 'image/png'}]},
        {'name': 'Money', 'description': 'What is safe to spend until payday', 'url': './#home', 'icons': [{'src': 'icons/icon-192.png', 'sizes': '192x192', 'type': 'image/png'}]},
        {'name': 'Activity', 'description': 'Everything you spent and received', 'url': './#activity', 'icons': [{'src': 'icons/icon-192.png', 'sizes': '192x192', 'type': 'image/png'}]},
        {'name': 'Reports', 'description': 'Where your money goes', 'url': './#insights', 'icons': [{'src': 'icons/icon-192.png', 'sizes': '192x192', 'type': 'image/png'}]},
    ],
    'screenshots': [
        shot('wide-life.jpg', 1280, 800, 'wide', 'Today: your day in one sentence, and how much of it is done'),
        shot('wide-crm.jpg', 1280, 800, 'wide', 'The same day in the Emberwell CRM theme'),
        shot('wide-home.jpg', 1280, 800, 'wide', 'Money: what is safe to spend until payday'),
        shot('wide-insights.jpg', 1280, 800, 'wide', 'Reports: where your money goes'),
        shot('narrow-life.jpg', 780, 1688, 'narrow', 'Today on a phone'),
        shot('narrow-home.jpg', 780, 1688, 'narrow', 'Money on a phone'),
        shot('narrow-activity.jpg', 780, 1688, 'narrow', 'Activity on a phone'),
        shot('narrow-settings.jpg', 780, 1688, 'narrow', 'Three themes, dark and light'),
    ],
}
(root / 'manifest.webmanifest').write_text(json.dumps(manifest, indent=2) + '\n')
print(f'sw.js version {version}, manifest.webmanifest')
