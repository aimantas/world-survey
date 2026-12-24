#!/usr/bin/env python3
"""Builds geography.aimantas.com (World Survey) into dist/ from an explicit allowlist.

    python3 build.py          # build and check dist/
    python3 serve.py --dist   # preview the build at http://127.0.0.1:4462/

Only the page, its modules, the built data, the assets the code references and the three.js files it imports
are copied. Plans, tools, test pages, screenshots and caches never ship. Three Node generators then write the
pre-rendered pages into dist/, in this order, each in every language of src/i18n/locales.js (English at the
root, the others under dist/de/, dist/es/, dist/pt/, dist/fr/ and dist/lt/; tools/i18n/README.md is the contract):

    tools/encyclopedia/build.mjs   /countries/ (195 countries, 5 regions, 24 subregions, index), the search index
                                   of the static pages (/assets/find/<code>.json) and the first sitemap
    tools/reference/build.mjs      /lists/, /compare/ and the hubs /languages/, /currencies/, /organisations/
                                   (skipped while that generator is not in the tree)
    tools/seo/build.mjs            a shell per game route, lesson and atlas page and the site map page, then
                                   once for the site: the final sitemap, robots.txt, llms.txt, the manifest
                                   and the IndexNow key file
    tools/entitymap/build.mjs      entitymap.json, its shards under /entitymap/ and entitymap.html: what the
                                   site knows, entity by entity, quoted from the English pages built above
                                   (EntityMap v1.0; one set of files for the whole site, not one per language)

The build fails on private markers, missing referenced files, a generator that exits non-zero, a blown size
budget or a folder past the limits of Workers static assets (20,000 files, 25 MiB a file). Set
AIMANTAS_PRIVATE_MARKERS to a file (one name per line) to check private names too.
"""
import os
import re
import shutil
import subprocess
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
DIST = HERE / 'dist'

# app/: help and privacy pages for the iPhone app (App Store support and privacy policy URLs). The English pair
# is copied with the rest of TOP; the same two pages in each language are app/<code>/… in the source and
# <code>/app/… in dist/ (APP_PAGES below), where the language is the first part of an address as everywhere.
# privacy/: the site's own privacy page, written and built the same way.
TOP = ['index.html', 'styles.css', 'robots.txt', '404.html', 'app/index.html', 'app/privacy/index.html', 'privacy/index.html']
# (source folder, page inside it): app/<code>/privacy/index.html becomes <code>/app/privacy/index.html.
OWN_PAGES = [('app', 'index.html'), ('app', 'privacy/index.html'), ('privacy', 'index.html')]
# data/names.json: country, capital, region and language names in the other languages (tools/i18n/names.mjs).
# The game fetches it for every language but English; without it it shows English names without a word.
DATA = ['data/countries.json', 'data/world.json', 'data/names.json', 'data/LICENSE-world-atlas.txt']
ASSET_GLOBS = ['assets/icons/*.png', 'assets/icon.svg', 'assets/globe-preview.webp', 'assets/og.png', 'assets/og/*.png', 'assets/encyclopedia.css', 'assets/find.js', 'assets/analytics.js', 'assets/fonts/*.woff2', 'assets/fonts/OFL-*.txt', 'assets/flags/*.svg', 'assets/flags/LICENSE.txt', 'assets/relief-[248]k.webp', 'assets/elevation-18k-*.png']
VENDOR = ['vendor/three/three.module.min.js', 'vendor/three/LICENSE', 'vendor/topojson/topojson-client.min.js', 'vendor/topojson/LICENSE']
SKIP_SRC = re.compile(r'(^|/)_shots/|\.test\.js$')

# The one outside host the site loads: the analytics script, named only in assets/analytics.js (and the CSP header).
ANALYTICS_SCRIPT = ''  # set to your analytics script URL if you turn analytics on
GENERIC_MARKERS = r'/Users/|@gmail\.com|127\.0\.0\.1|localhost:'
BUDGET_INITIAL = 6.5 * 1024 * 1024  # the game's own payload: excludes the 8k relief, the zoom detail tiles, flags and the pre-rendered pages
# The languages of the site, read from the one list everything else reads (src/i18n/locales.js). English is
# the default and has no folder; each of the others is a copy of every pre-rendered page under /<code>/.
_locales = (HERE / 'src' / 'i18n' / 'locales.js').read_text()
LOCALES = re.findall(r"'([a-z]{2})'", re.search(r'export const LOCALES = \[([^\]]*)\]', _locales).group(1))
DEFAULT_LOCALE = re.search(r"export const DEFAULT_LOCALE = '([a-z]{2})'", _locales).group(1)
PREFIXES = [l for l in LOCALES if l != DEFAULT_LOCALE]
# Folders of pre-rendered pages and on-demand images: outside the game's first-load budget. The language
# folders hold nothing but pre-rendered pages.
OFF_BUDGET = {'regions', 'find', 'flags', 'icons', 'og', 'countries', 'lists', 'compare', 'languages', 'currencies', 'organisations', 'learn', 'atlas', 'play', 'higher-or-lower', 'entitymap', *PREFIXES}
# The EntityMap files at the root are read by crawlers, never by the game: outside its first-load budget too.
OFF_BUDGET_FILES = {'entitymap.json', 'entitymap.html', 'entitymap.css'}
# Reference pages (tools/reference): linked from the country pages, present only once that generator has run.
REFERENCE_SECTIONS = ('/lists/', '/compare/', '/languages/', '/currencies/', '/organisations/')
# Static sections whose pages may be cached for an hour, in every language.
CACHED_SECTIONS = ('countries', 'lists', 'compare', 'languages', 'currencies', 'organisations')
# Workers static assets: at most 20,000 files, none over 25 MiB.
MAX_FILES = 20000
MAX_FILE_BYTES = 25 * 1024 * 1024

HEADERS = """/*
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=()
  Content-Security-Policy: default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'; connect-src 'self'; font-src 'self'; worker-src 'self' blob:; frame-ancestors 'none'; base-uri 'self'

/
  Cache-Control: no-cache

/index.html
  Cache-Control: no-cache

/src/*
  Cache-Control: public, max-age=0, must-revalidate

/styles.css
  Cache-Control: public, max-age=0, must-revalidate

/data/*
  Cache-Control: public, max-age=3600, must-revalidate

/assets/flags/*
  Cache-Control: public, max-age=604800

/assets/fonts/*
  Cache-Control: public, max-age=2592000

/assets/icons/*
  Cache-Control: public, max-age=604800

/assets/og/*
  Cache-Control: public, max-age=86400

/assets/find/*
  Cache-Control: public, max-age=604800

/assets/relief-*
  Cache-Control: public, max-age=604800

/assets/elevation-*
  Cache-Control: public, max-age=604800

/assets/coast-*
  Cache-Control: public, max-age=604800

/sw.js
  Cache-Control: no-cache

/vendor/*
  Cache-Control: public, max-age=2592000

/countries/*
  Cache-Control: public, max-age=3600, must-revalidate

/lists/*
  Cache-Control: public, max-age=3600, must-revalidate

/compare/*
  Cache-Control: public, max-age=3600, must-revalidate

/languages/*
  Cache-Control: public, max-age=3600, must-revalidate

/currencies/*
  Cache-Control: public, max-age=3600, must-revalidate

/organisations/*
  Cache-Control: public, max-age=3600, must-revalidate

/entitymap.json
  Content-Type: application/json; charset=utf-8
  Access-Control-Allow-Origin: *
  Cache-Control: public, max-age=3600, must-revalidate

/entitymap/*
  Content-Type: application/json; charset=utf-8
  Access-Control-Allow-Origin: *
  Cache-Control: public, max-age=3600, must-revalidate

/entitymap.html
  Cache-Control: public, max-age=3600, must-revalidate
"""
# Workers static assets answer an address that ends in .html with a redirect to the address without it
# (html_handling: auto-trailing-slash in wrangler.jsonc), and EntityMap v1.0 fixes the address of its page as
# /entitymap.html. This rewrite serves the page there with a 200; tools/entitymap/check-live.mjs confirms it
# on the live site.
REDIRECTS = """# The EntityMap page keeps the address its standard gives it (see build.py).
/entitymap.html /entitymap 200
"""

# The same rules for each language: its home shell is never cached, its static pages for an hour.
HEADERS += ''.join(
    f'\n/{l}/\n  Cache-Control: no-cache\n' + ''.join(f'\n/{l}/{sec}/*\n  Cache-Control: public, max-age=3600, must-revalidate\n' for sec in CACHED_SECTIONS)
    for l in PREFIXES)


def fail(msg):
    print(f'BUILD FAILED: {msg}')
    sys.exit(1)


def copy(rel):
    src = HERE / rel
    if not src.exists():
        fail(f'missing {rel}')
    dst = DIST / rel
    dst.parent.mkdir(parents=True, exist_ok=True)
    shutil.copy2(src, dst)
    return dst


def generate(name, script):
    """Run a Node page generator on dist/. A non-zero exit fails the build; its warnings are passed on.
    The generators write every language themselves (the two slow ones in one process per language)."""
    r = subprocess.run(['node', str(script), str(DIST)], cwd=HERE, capture_output=True, text=True)
    if r.returncode != 0:
        fail(f'{name} build failed:\n{r.stdout[-1500:]}\n{r.stderr[-1500:]}')
    for line in r.stderr.strip().splitlines():
        print(f'  {name}: {line}')
    print(r.stdout.strip().splitlines()[-1] if r.stdout.strip() else f'{name} built')


def three_addons(js_files):
    """Follow three/addons imports (and their relative imports) from the shipped modules."""
    need, queue = set(), []
    pat = re.compile(r"""(?:import|export)[^'"]*?from\s*['"]([^'"]+)['"]|import\(\s*['"]([^'"]+)['"]\s*\)""")
    for f in js_files:
        for m in pat.finditer(f.read_text()):
            spec = m.group(1) or m.group(2)
            if spec.startswith('three/addons/'):
                queue.append(HERE / 'vendor/three/addons' / spec[len('three/addons/'):])
    while queue:
        p = queue.pop().resolve()
        if p in need:
            continue
        if not p.exists():
            fail(f'addon not vendored: {p.relative_to(HERE)}')
        need.add(p)
        for m in pat.finditer(p.read_text()):
            spec = m.group(1) or m.group(2)
            if spec.startswith('.'):
                queue.append((p.parent / spec))
            elif spec.startswith('three/addons/'):
                queue.append(HERE / 'vendor/three/addons' / spec[len('three/addons/'):])
    return sorted(need)


def main():
    if DIST.exists():
        shutil.rmtree(DIST)
    DIST.mkdir()

    # Only the publisher's build includes the AdMob declaration.
    if (HERE / 'app-ads.txt').is_file():
        copy('app-ads.txt')

    for rel in TOP + DATA + VENDOR:
        if (HERE / rel).exists() or rel not in ('robots.txt', '404.html'):
            copy(rel)

    src_files = [p for p in (HERE / 'src').rglob('*.js') if not SKIP_SRC.search(p.relative_to(HERE).as_posix())]
    for p in src_files:
        copy(p.relative_to(HERE).as_posix())
    for p in three_addons(src_files):
        copy(p.relative_to(HERE).as_posix())

    for pattern in ASSET_GLOBS:
        for p in sorted(HERE.glob(pattern)):
            copy(p.relative_to(HERE).as_posix())

    # Raster assets: ship only the ones the globe code names.
    code = '\n'.join(p.read_text() for p in src_files)
    for p in sorted((HERE / 'assets').glob('*')):
        if p.suffix in ('.webp', '.png', '.jpg') and p.name not in ('og.png',) and p.name in code:
            copy(p.relative_to(HERE).as_posix())

    # The direction contract and other build notes stay in source, not in the public page.
    idx = DIST / 'index.html'
    idx.write_text(re.sub(r'<!--.*?-->\n?', '', idx.read_text(), flags=re.S))

    # Encyclopedia: static, pre-rendered country pages plus sitemap.xml.
    gen = HERE / 'tools' / 'encyclopedia' / 'build.mjs'
    if gen.exists():
        generate('encyclopedia', gen)

    # Reference pages: /lists/, /compare/ and the language, currency and organisation hubs, which the country
    # pages link to. The generator copies its own stylesheet and script into dist/assets/.
    ref = HERE / 'tools' / 'reference' / 'build.mjs'
    if ref.exists():
        generate('reference', ref)

    # Licence notices inside the public data files (ODbL for the world-countries database).
    import json
    odbl = 'https://opendatacommons.org/licenses/odbl/1-0/'
    cj = DIST / 'data' / 'countries.json'
    table = json.loads(cj.read_text())
    # The game's fact cards print the official languages too: apply the same dated corrections the pages use
    # (tools/facts/language-corrections.json), so Austria reads German in the game as it does on its page.
    fixes = {x['iso3']: x for x in json.loads((HERE / 'tools/facts/language-corrections.json').read_text())['corrections']}
    for c in table['countries']:
        fix = fixes.get(c['iso3'])
        if fix and c.get('languages') == fix['was']:
            c['languages'] = [l['name'] for l in fix['languages']]
    table = {'licence': f'Country facts derived from world-countries (mledoze), available under the Open Database License 1.0 ({odbl}); figures from the World Bank under CC BY 4.0. Every source and licence is listed in sources.', **table}
    cj.write_text(json.dumps(table, ensure_ascii=False, separators=(',', ':')))
    wj = DIST / 'data' / 'world.json'
    topo = json.loads(wj.read_text())
    topo['licence'] = f'Geometry: Natural Earth 1:50m (public domain) via world-atlas (ISC, see /data/LICENSE-world-atlas.txt). Country names from world-countries under the Open Database License 1.0 ({odbl}).'
    wj.write_text(json.dumps(topo, ensure_ascii=False, separators=(',', ':')))

    (DIST / '_headers').write_text(HEADERS)
    if (HERE / 'tools' / 'entitymap' / 'build.mjs').exists():
        (DIST / '_redirects').write_text(REDIRECTS)
    robots = 'User-agent: *\nAllow: /\n'
    extra = DIST / 'robots-sitemap.txt'
    if extra.exists():
        robots += '\n' + extra.read_text().strip() + '\n'
        extra.unlink()
    elif (DIST / 'sitemap.xml').exists():
        robots += '\nSitemap: https://geography.aimantas.com/sitemap.xml\n'
    (DIST / 'robots.txt').write_text(robots)

    # The pages written by hand (the iPhone app's two and the privacy page) in each language, as their
    # translators wrote them. Copied here, once the generators have made the language folders; the seo step
    # below gives all six versions their hreflang set and the language picker, and lists them in the sitemaps.
    for l in PREFIXES:
        for folder, rel in OWN_PAGES:
            page = HERE / folder / l / rel
            if not page.exists():
                fail(f'{folder}/{l}/{rel} is missing: the hand-written pages exist in every language of the site')
            to = DIST / l / folder / rel
            to.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(page, to)

    # SEO: one pre-rendered HTML per route, lesson and atlas page, the final sitemap, robots, llms.txt, manifest
    # and the IndexNow key file. It runs last so the sitemap and llms.txt can list everything built above.
    seo = HERE / 'tools' / 'seo' / 'build.mjs'
    if seo.exists():
        generate('seo', seo)

    # EntityMap: the entities the site covers, each with passages quoted from the English pages just built.
    # After the seo step, which writes the shells it quotes and the sitemap, robots and llms lines that name it.
    entitymap = HERE / 'tools' / 'entitymap' / 'build.mjs'
    if entitymap.exists():
        generate('entitymap', entitymap)

    # Service worker: the offline copy of the game. Last of all, so its version covers the final files.
    # Every page without a robots tag (all but /review/, /medals/ and the 404 page, which say noindex) states
    # that it may be indexed, with large image previews and full snippets allowed. "index, follow" alone is
    # the default; the max-* values are what this tag adds. Read back by tools/seo/verify.mjs.
    robots = '<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1">'
    tagged = 0
    for p in DIST.rglob('*.html'):
        html = p.read_text()
        if '<meta name="robots"' in html:
            continue
        m = re.search(r'<meta name="viewport"[^>]*>\n?', html) or re.search(r'<meta charset="[^"]*">\n?', html)
        if not m:
            fail(f'{p.relative_to(DIST)}: no viewport or charset meta to put the robots tag after')
        end = m.end() if m.group(0).endswith('\n') else m.end()
        html = html[:end] + ('' if m.group(0).endswith('\n') else '\n') + robots + '\n' + html[end:]
        p.write_text(html)
        tagged += 1
    print(f'robots: {tagged} pages tagged "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1"')

    sw = HERE / 'tools' / 'sw' / 'build.mjs'
    if sw.exists():
        generate('sw', sw)

    check()


def check():
    markers = GENERIC_MARKERS
    extra = os.environ.get('AIMANTAS_PRIVATE_MARKERS')
    if extra and Path(extra).exists():
        names = [re.escape(l.strip()) for l in Path(extra).read_text().splitlines() if l.strip()]
        if names:
            markers += '|' + '|'.join(names)
    rx = re.compile(markers, re.I)
    problems = []
    for p in DIST.rglob('*'):
        if p.is_file() and p.suffix in ('.html', '.js', '.css', '.json', '.txt', '.svg') and 'vendor' not in p.parts:
            analytics = p.relative_to(DIST).as_posix() == 'assets/analytics.js'
            for i, line in enumerate(p.read_text(errors='ignore').splitlines(), 1):
                m = rx.search(line.replace(ANALYTICS_SCRIPT, '') if analytics else line)
                if m:
                    problems.append(f'{p.relative_to(DIST)}:{i}: {m.group(0)}')
    if problems:
        fail('private markers found:\n  ' + '\n  '.join(problems[:20]))

    # Every local file the page and modules name must exist in dist/. Links to the reference pages are held
    # back until those pages are part of the build, and counted so their absence is not silent.
    reference_built = (DIST / 'lists' / 'index.html').exists()
    unbuilt = set()
    refs = set()
    for p in list(DIST.rglob('*.html')) + list(DIST.rglob('*.css')) + list((DIST / 'src').rglob('*.js')):
        text = p.read_text()
        for m in re.finditer(r"""(?:src|href)=["']([^"'#:]+)["']|url\(([^)"':]+)\)|['"`]((?:assets|data|vendor)/[^'"`$]+\.[a-z0-9]+)['"`]""", text):
            ref = (m.group(1) or m.group(2) or m.group(3)).strip()
            if '${' in ref or ref.startswith('%23') or ref == '…':
                continue  # template placeholders, in-SVG fragment ids and the "…" of a comment, not files
            if ref.startswith('/') and not ref.startswith('//'):
                path = ref.split('?')[0]
                # /de/lists/… is the reference page /lists/… in German: the same rule in every language.
                parts = path.split('/')
                bare = '/' + '/'.join(parts[2:]) if len(parts) > 2 and parts[1] in PREFIXES else path
                if not reference_built and bare.startswith(REFERENCE_SECTIONS):
                    unbuilt.add(path)
                    continue
                target = DIST / path.lstrip('/')
                refs.add((target / 'index.html' if path.endswith('/') else target).resolve())
            elif ref and not ref.startswith(('http', 'data', '#', 'mailto')):
                base = DIST if p.suffix != '.css' or p.parent == DIST else p.parent
                refs.add((base / ref).resolve())
    missing = [str(r.relative_to(DIST.resolve())) for r in refs if not r.exists() and str(DIST.resolve()) in str(r)]
    if missing:
        fail('referenced files missing from dist:\n  ' + '\n  '.join(sorted(missing)))
    if unbuilt:
        print(f'WARNING: {len(unbuilt)} pages under /lists/, /compare/ and the hubs are linked but not in dist/ '
              '(the reference generator, tools/reference/build.mjs, did not run); those links would be dead if this were deployed')

    # Every language is a full set of pages: a language folder that is missing or thin is a failed build.
    # The hand-written pages (app/, privacy/) are among them, in every language.
    pages_en = sum(1 for p in DIST.rglob('index.html') if p.relative_to(DIST).parts[0] not in PREFIXES)
    for l in PREFIXES:
        n = sum(1 for p in (DIST / l).rglob('index.html')) if (DIST / l).exists() else 0
        if n != pages_en:
            fail(f'dist/{l}/ has {n} pages, English has {pages_en}: every language must hold the same pages')

    sizes = [(p.stat().st_size, p) for p in DIST.rglob('*') if p.is_file()]
    biggest = max(sizes)
    if len(sizes) > MAX_FILES:
        fail(f'{len(sizes)} files in dist/, over the {MAX_FILES} of Workers static assets')
    if biggest[0] > MAX_FILE_BYTES:
        fail(f'{biggest[1].relative_to(DIST)} is {biggest[0] / 1048576:.1f} MiB, over the 25 MiB a file of Workers static assets')

    total = sum(p.stat().st_size for p in DIST.rglob('*') if p.is_file())
    initial = sum(p.stat().st_size for p in DIST.rglob('*') if p.is_file() and not OFF_BUDGET & set(p.relative_to(DIST).parts) and p.name not in OFF_BUDGET_FILES and '8k' not in p.name and not p.name.startswith('elevation-18k-') and p.suffix not in ('.xml', '.txt') and p.name != 'og.png')
    if initial > BUDGET_INITIAL:
        fail(f'initial payload {initial / 1e6:.2f} MB over the {BUDGET_INITIAL / 1e6:.1f} MB budget')
    files = len(sizes)
    per_language = ', '.join(f'{l} {sum(1 for p in (DIST / l).rglob("*") if p.is_file())}' for l in PREFIXES)
    print(f'dist/ ok: {files} files, {total / 1e6:.2f} MB total, {initial / 1e6:.2f} MB before on-demand assets; '
          f'{pages_en} pages in each of {len(LOCALES)} languages ({per_language} files in the language folders); '
          f'Workers limits: {files} of {MAX_FILES} files ({MAX_FILES - files} to spare), largest file '
          f'{biggest[1].relative_to(DIST)} {biggest[0] / 1048576:.1f} MiB of 25')


if __name__ == '__main__':
    main()
