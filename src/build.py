"""Joins the source parts into the two pages that ship:

  spent.html  the page as published on claude.ai (a fragment: the host adds the document shell)
  index.html  the same app as a complete document, for GitHub Pages or any static host
"""
import pathlib

src = pathlib.Path(__file__).resolve().parent
root = src.parent
read = lambda p: (src / p).read_text()

css = read('css/base.css') + read('css/v2.css') + read('css/v3.css') + read('css/life.css')
js = ''.join(read(f'js/{f.name}') for f in sorted((src / 'js').glob('*.js')))
style = '<style>\n' + css + '</style>\n'
themes = '<script>\n' + read('themes.js') + '</script>\n'
import os
test_hook = '  window.__spentTest = { parseQuick, guessCategory, findInsights, healthScore, forecastMonth, budgetStatus, readClause, readDump, splitDump, readWhen, readNote, cleanLife, lifeDocs, lifeFromDocs, mergeLife, ownLife, dayPlan, dayStats, streaks, cycleInfo, fallsOn, repText, whenText, icsFile, readIcs, forCalendar, putFromCalendar, readHealth, zipEntries, remindNow, lifeSoon, fromClaude, sortPrompt, lifeContext, getState: () => state, setLife: (l) => { state.life = cleanLife(l); } };\n' if os.environ.get('SPENT_TEST') else ''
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
        "%3Cpath d='M43 22c-2-4-6-6-11-6-6 0-11 3-11 8 0 12 23 5 23 17 0 5-5 8-12 8-6 0-10-3-12-7' fill='none' stroke='%23F4F7FB' stroke-width='7' stroke-linecap='round'/%3E"
        "%3C/svg%3E\">\n")
PWA = ('<link rel="manifest" href="manifest.webmanifest">\n<meta name="theme-color" content="#090D14">\n'
       '<link rel="apple-touch-icon" href="icons/apple-touch-icon.png">\n<meta name="mobile-web-app-capable" content="yes">\n'
       '<meta name="apple-mobile-web-app-capable" content="yes">\n<meta name="apple-mobile-web-app-title" content="Spent">\n'
       '<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">\n')
document = (
    '<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n'
    '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n'
    + read('head.html') + ICON + PWA + RESET + style + themes
    + '</head>\n<body>\n' + app + '</body>\n</html>\n'
)

for name, page in (('spent.html', fragment), ('index.html', document)):
    (root / name).write_text(page)
    print(f'{name} {len(page):,} bytes')

# Offline support for the standalone site: a service worker whose cache name changes with every build, and the manifest
import hashlib, json
version = hashlib.sha1(document.encode()).hexdigest()[:10]
(root / 'sw.js').write_text(read('sw.js').replace('__HASH__', version))
shot = lambda f, w, h, form, label: {'src': f'assets/screens/{f}', 'sizes': f'{w}x{h}', 'type': 'image/jpeg', 'form_factor': form, 'label': label}
manifest = {
    'id': './', 'name': 'Spent', 'short_name': 'Spent',
    'description': 'A free, private money tracker. Track spending, income, bills, budgets and goals on your own device, with no account, no ads and no tracking.',
    'lang': 'en', 'dir': 'ltr', 'start_url': './', 'scope': './',
    'display': 'standalone', 'display_override': ['standalone', 'minimal-ui'],
    'background_color': '#090D14', 'theme_color': '#090D14',
    'categories': ['finance', 'productivity', 'utilities'],
    'prefer_related_applications': False,
    'icons': [
        {'src': 'icons/icon-192.png', 'sizes': '192x192', 'type': 'image/png', 'purpose': 'any'},
        {'src': 'icons/icon-512.png', 'sizes': '512x512', 'type': 'image/png', 'purpose': 'any'},
        {'src': 'icons/maskable-512.png', 'sizes': '512x512', 'type': 'image/png', 'purpose': 'maskable'},
    ],
    'shortcuts': [
        {'name': 'Add entry', 'short_name': 'Add', 'description': 'Add an expense, income or transfer', 'url': './#add', 'icons': [{'src': 'icons/icon-192.png', 'sizes': '192x192', 'type': 'image/png'}]},
        {'name': 'Life planner', 'short_name': 'Life', 'description': 'Your day, habits and goals', 'url': './#life', 'icons': [{'src': 'icons/icon-192.png', 'sizes': '192x192', 'type': 'image/png'}]},
        {'name': 'Activity', 'description': 'Everything you spent and received', 'url': './#activity', 'icons': [{'src': 'icons/icon-192.png', 'sizes': '192x192', 'type': 'image/png'}]},
        {'name': 'Insights', 'description': 'Where your money goes', 'url': './#insights', 'icons': [{'src': 'icons/icon-192.png', 'sizes': '192x192', 'type': 'image/png'}]},
    ],
    'screenshots': [
        shot('wide-home.jpg', 1280, 800, 'wide', 'Home: this month at a glance'),
        shot('wide-insights.jpg', 1280, 800, 'wide', 'Insights: where your money goes'),
        shot('wide-life.jpg', 1280, 800, 'wide', 'Life: your day, habits and goals'),
        shot('narrow-home.jpg', 780, 1688, 'narrow', 'Home on a phone'),
        shot('narrow-activity.jpg', 780, 1688, 'narrow', 'Activity on a phone'),
        shot('narrow-life.jpg', 780, 1688, 'narrow', 'Life on a phone'),
        shot('narrow-settings.jpg', 780, 1688, 'narrow', 'Themes, dark and light'),
    ],
}
(root / 'manifest.webmanifest').write_text(json.dumps(manifest, indent=2) + '\n')
print(f'sw.js version {version}, manifest.webmanifest')
