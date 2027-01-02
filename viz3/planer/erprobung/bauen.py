#!/usr/bin/env python3
"""bauen.py <folder>: one of the two websites of the planner, as it goes to Cloudflare Pages – the one of the product test (docs/planer/erprobung.md), or the public one (docs/planer/konten.md):
    <folder>/seite/           the site: welcome, help, privacy, imprint, sources, evaluation – planer/ (bauen.sh, unchanged but for one script and two links in each page) – the pictures,
                              models and sounds the planner asks for, out of viz3/dist, without anything of Falko's own garden
    <folder>/functions, wrangler.toml     the little services with their databases: the answers of the test, and the accounts, which both sites share
Needs viz3/dist (the website as a store of pictures) with viz3/dist/planer built. Name and address of who runs the test, the password and whether it is open stand in the database: Falko
sets them in the evaluation (…/auswertung). From the environment: ADRESSE https://….pages.dev · DB_ID, DINGE_ID, KONTEN_ID of the databases · FASSUNG which version this is
    SEITE=offen   the public site: without the test, its evaluation and its questions. The pages in seiten/ say for which site a passage is: <!--TEST--> … <!--/TEST-->, <!--OFFEN--> …
    VORSCHAU=ja   <folder>/seite is the folder gartenprobe/ of the present website instead: it borrows the pictures one floor up, keeps nothing and shows invented people (vorschau.js)
"""
import glob, hashlib, html, json, os, re, shutil, subprocess, sys, time
HIER = os.path.dirname(os.path.abspath(__file__)); PLANER = os.path.dirname(HIER); VIZ = os.path.dirname(PLANER); DIST = os.path.join(VIZ, 'dist')
projekt = os.path.abspath(sys.argv[1]); ziel = os.path.join(projekt, 'seite')
U = lambda n, d='': os.environ.get(n, '').strip() or d
OFFEN = U('SEITE') == 'offen'
NAME = U('NAME', 'mein-gartenplaner' if OFFEN else 'gartenprobe'); ADRESSE = U('ADRESSE', f'https://{NAME}.pages.dev').rstrip('/')
VORSCHAU = U('VORSCHAU') == 'ja'
# the day by which everything is deleted: the service keeps to the same one (dienst/schema.js)
ENDE = re.search(r"ENDE = '(\d{4})-(\d\d)-(\d\d)'", open(os.path.join(HIER, 'dienst', 'schema.js'), encoding='utf8').read())
LOESCHEN = f"{int(ENDE[3])}. {'Januar Februar März April Mai Juni Juli August September Oktober November Dezember'.split()[int(ENDE[2]) - 1]} {ENDE[1]}"
def ende(t): sys.exit('erprobung/bauen.py: ' + t)
def lies(p): return open(p, encoding='utf8').read()
def schreib(p, t):
    os.makedirs(os.path.dirname(p), exist_ok=True)
    with open(p, 'w', encoding='utf8') as f: f.write(t)
MARKE, EIGEN = (json.loads(lies(HIER + '/startseite/marke.json'))[k] for k in ('name', 'adresse'))  # (how the whole thing is called: every page of both websites, and the mails · the public site's own domain, once there is one)

# (../startseite/*.html have the same lines)
ZEICHEN = f'<link rel="icon" type="image/png" sizes="192x192" href="planer/symbol/icon-192.png">\n<link rel="apple-touch-icon" href="planer/symbol/icon-180.png">\n<meta name="apple-mobile-web-app-title" content="{MARKE}">'

# ---- what of the big website the planner uses (its program names these folders). Not: the village, the towns, the films, voices, anybody's name ----
ORDNER = 'basis bewuchs chars ferne film gaerten gartenplaner gbau grass hdri models modus nah natur sky snd tex tex2 tiere tree wetter'.split()
RAUS = [r'^bewuchs/(z/|garten\.)', r'^film/(?!idee_)', r'^snd/(voice|suhl89|radio|orte)', r'^chars/(hubert|ronald|tractor)', r'^modus/(?!planer\.)', r'^gartenplaner/(testdaten|waldgarten)']
NEUER_NAME = {'chars/player_sarah.json': 'chars/player_w.json', 'chars/player_christoph.json': 'chars/player_c.json'}

def bild(q, w, z):
    from PIL import Image
    b = Image.open(q).convert('RGB'); b.thumbnail((w, w)); b.save(z, quality=84)

def packe(von, nach, *wie):
    r = subprocess.run(['npx', '--yes', 'esbuild@0.24.0', von, '--bundle', '--format=esm', '--target=es2022', '--charset=utf8', '--log-level=warning', *wie, f'--outfile={nach}'], cwd=VIZ)
    if r.returncode: ende(os.path.basename(von) + ' does not build')

# what every page asks before anything else, once: which functions this visitor has, and who he is (konto/konto.js); without an answer the last one holds
ICH = """<script>window.SEITE_ICH=fetch('/api/ich').then(r=>r.ok?r.json():null).catch(()=>null).then(i=>{try{if(i&&i.an)localStorage.setItem('gp-ich',JSON.stringify(i.an));window.SEITE_FUNKTIONEN=i&&i.an?i.an:JSON.parse(localStorage.getItem('gp-ich'))||undefined}catch(e){}return i&&i.an?i:null})</script>"""

def vorschau(t, hoch, V):
    """the page of the preview: what stands in for the service comes before everything else"""
    if not VORSCHAU: return t
    if t.count('</head>') != 1: ende('a page without a head')
    return t.replace('</head>', f'<script src="{hoch}erprobung/vorschau.js?v={V}"></script><style>.vorschau-band{{position:fixed;left:50%;bottom:0;transform:translateX(-50%);z-index:60;margin:0;padding:3px 12px 4px;border-radius:9px 9px 0 0;background:#7a4a12;color:#fff;font:500 12px/1.35 "IBM Plex Sans",sans-serif;white-space:nowrap;pointer-events:none}}</style></head>')

def main():
    if not os.path.exists(os.path.join(DIST, 'planer', 'garten.html')): ende('viz3/dist/planer is not there: bash viz3/planer/bauen.sh viz3/dist/planer')
    shutil.rmtree(projekt, ignore_errors=True); os.makedirs(ziel)
    n = 0
    for o in ([] if VORSCHAU else ORDNER):
        for r, _, F in os.walk(os.path.join(DIST, o)):
            for f in F:
                p = os.path.relpath(os.path.join(r, f), DIST).replace(os.sep, '/')
                if any(re.search(m, p) for m in RAUS): continue
                q, p = os.path.join(DIST, p), NEUER_NAME.get(p, p)
                os.makedirs(os.path.dirname(os.path.join(ziel, p)), exist_ok=True)
                try: os.link(q, os.path.join(ziel, p))
                except OSError: shutil.copy2(q, os.path.join(ziel, p))
                n += 1
    # (what reads a picture in „Ideen“, grund/lazy/ideen.js: out of the folder of the voices only its runtime, none of the voices. Without it nothing in a picture is known – so it was until 1.1.2027)
    for f in ([] if VORSCHAU else ('ort-wasm-simd-threaded.wasm', 'ort-wasm-simd-threaded.mjs')):
        q = os.path.join(DIST, 'piper', f)
        if not os.path.exists(q): ende(f'viz3/dist/piper/{f} is missing: without it no picture is understood')
        os.makedirs(os.path.join(ziel, 'piper'), exist_ok=True); shutil.copy2(q, os.path.join(ziel, 'piper', f)); n += 1
    shutil.copytree(os.path.join(DIST, 'planer'), os.path.join(ziel, 'planer'))
    shutil.rmtree(os.path.join(ziel, 'planer', 'probe'), ignore_errors=True)  # (pages for our own tests)
    if os.path.exists(os.path.join(ziel, 'planer', 'frei.html')): os.remove(os.path.join(ziel, 'planer', 'frei.html'))  # (lets a browser in on GitHub only)
    bild(os.path.join(ziel, 'planer/beispiele/start/garten-abend.webp'), 1200, os.path.join(ziel, 'planer/beispiele/start/vorschau.jpg'))  # (the picture a messenger shows beside the link)

    # ---- the product film (planer/film.js), if it lies beside the planner's pages (or in the folder FILM). One file may have 25 MB here: then the small copy is the only one ----
    shutil.rmtree(os.path.join(ziel, 'planer', 'film'), ignore_errors=True); kino = False
    if re.search(r'^  da: true', lies(os.path.join(PLANER, 'film.js')), re.M) and not VORSCHAU:
        F = {os.path.basename(f): f for f in glob.glob(os.path.join(U('FILM', os.path.join(DIST, 'planer', 'film')), 'planer*')) if os.path.getsize(f) < 25 * 2 ** 20}
        for a, b in (('planer.mp4', 'planer-klein.mp4'), ('planer-klein.mp4', 'planer.mp4')):
            if b in F: F.setdefault(a, F[b])
        kino = 'planer.mp4' in F
        if kino: os.makedirs(os.path.join(ziel, 'planer', 'film')); [shutil.copy2(f, os.path.join(ziel, 'planer', 'film', n)) for n, f in F.items()]
        else: print('erprobung/bauen.py: no film here')

    # ---- our own programs ----
    os.makedirs(os.path.join(ziel, 'erprobung'))
    if VORSCHAU:
        shutil.copy2(os.path.join(HIER, 'vorschau.js'), os.path.join(ziel, 'erprobung')); shutil.copy2(os.path.join(HIER, 'beispiel.json'), os.path.join(ziel, 'erprobung'))
    for f in (['../konto/konto'] if OFFEN else ['../konto/konto', 'mitmachen', 'willkommen', 'auswertung']): packe(os.path.join(HIER, f + '.js'), f'{ziel}/erprobung/{os.path.basename(f)}.js', '--minify')
    V = hashlib.sha1(b''.join(open(p, 'rb').read() for p in sorted(glob.glob(ziel + '/erprobung/*.js*') + glob.glob(HIER + '/seiten/*.css')))).hexdigest()[:8]

    # ---- on a phone's home screen it has the name of this website ----
    p = os.path.join(ziel, 'planer', 'manifest.webmanifest'); schreib(p, json.dumps({**json.loads(lies(p)), 'name': MARKE, 'short_name': MARKE}, ensure_ascii=False, indent=2) + '\n')

    # ---- the planner's pages: our script, and the way to the imprint ----
    recht = '<a href="../datenschutz" target="_blank" rel="noopener">Datenschutz</a><a href="../impressum" target="_blank" rel="noopener">Impressum</a>'
    for f, s in (('index', 'start'), ('neu', 'neu'), ('garten', 'garten'), ('alles', 'alles')):
        p = os.path.join(ziel, 'planer', f + '.html'); t = lies(p)
        if t.count('</body>') != 1: ende(f'planer/{f}.html: no single </body>')
        dazu = '' if OFFEN else f'<script type="module" src="../erprobung/mitmachen.js?seite={s}&amp;v={V}"></script>'
        # (an account: on the shelf and in the garden; there the newest version is fetched before it opens, laden.js)
        if f in ('index', 'garten'):
            k = f'../erprobung/konto.js?seite={s}&v={V}'; dazu += f'<script type="module" src="{k.replace("&", "&amp;")}"></script>'
            vor = f"<script>window.PLANER_VORHER=id=>import(new URL('{k}',document.baseURI).href).then(m=>m.vorher(id))</script>" if f == 'garten' else ''
            if f == 'index' and not kino: vor = '<script>window.PLANER_FILM=false</script>'
            i = t.index('<script'); t = t[:i] + ICH + vor + '\n' + t[i:]
        a = '<meta name="apple-mobile-web-app-title" content="Gartenplaner">'
        if t.count(a) != 1: ende(f'planer/{f}.html: what is it called on a home screen?')
        t = t.replace(a, a.replace('Gartenplaner', MARKE))
        # (the page's own name: what it writes itself asks for it, grund/ablage/gaerten.js)
        if f != 'garten': t = t.replace('<title>', f'<script>window.PLANER_NAME={json.dumps(MARKE)}</script>\n<title>', 1).replace('<title>Gartenplaner für', f'<title>{MARKE}: Gartenplaner für').replace('· Gartenplaner</title>', f'· {MARKE}</title>')
        # (the page fills itself: ours is moved behind that)
        if f in ('index', 'alles'): dazu = f'<nav class="er-recht">{recht}<a href="../hilfe" target="_blank" rel="noopener">Hilfe</a><a href="../quellen" target="_blank" rel="noopener">Quellen</a></nav><style>.er-recht{{display:flex;flex-wrap:wrap;gap:4px 20px;max-width:1360px;margin:0 auto;padding:4px clamp(16px,3.6vw,48px) 90px;font:400 13px/1.6 "IBM Plex Sans",system-ui,sans-serif}}.er-recht a{{color:var(--muted,#5f635a);text-underline-offset:3px}}</style><script type="module">document.body.append(document.querySelector(".er-recht"))</script>' + dazu
        if f == 'neu':
            # (the address search serves all visitors of a website together once a second: ours take turns, karte/suche.js)
            t = t.replace('<header class="kopf">', "<script>window.PLANER_SUCHPLATZ = () => fetch('/api/platz').then(r => (r.ok ? r.json() : { warte: 0 })).then(j => j.warte)</script>\n<header class=\"kopf\">", 1)
            if 'PLANER_SUCHPLATZ' not in t: ende('planer/neu.html: no head any more')
            a = '<a class="marke" href="./">Gartenplaner</a>'
            if t.count(a) != 1: ende('planer/neu.html: no name in the head')
            t = t.replace(a, a.replace('Gartenplaner', MARKE)); a = '<ol class="schritte" id="schritte"></ol>'
            if t.count(a) != 1: ende('planer/neu.html: no place for the links')
            # (in the head, where nothing lies beneath; on a small screen one goes back to the first page for them)
            t = t.replace(a, a + f'<nav class="er-recht">{recht}</nav><style>.er-recht{{display:flex;gap:18px;margin-left:auto;font-size:13px;opacity:.8}}.er-recht+*{{margin-left:0!important}}.er-recht a{{color:inherit;text-underline-offset:3px}}@media (max-width:1020px){{.er-recht{{display:none}}}}</style>')
        if f == 'garten':
            a = 'data-gp-teilen'
            i = t.find(a)
            if i < 0: ende('planer/garten.html: the line „Garten teilen“ of the menu is gone')
            j = t.index('</a>', i) + 4
            t = t[:j] + '\n          <a class="mresume" href="#" role="button" data-gp-konto data-mclose hidden>Mein Konto</a>' + t[j:]
            # (privacy and imprint last and small, below „Hilfe“: among the things one does they were two of eleven equal buttons)
            i = t.find('data-go="hilfe"', j); j = t.find('</nav>', i) + 6
            if i < 0 or j < 6: ende('planer/garten.html: no „Hilfe“ in the menu any more')
            t = t[:j] + f'\n          <p class="er-recht">{recht}</p><style>.er-recht{{display:flex;justify-content:center;gap:8px;margin:2px 0 0;font:400 13px/1 var(--f-body,"IBM Plex Sans",system-ui,sans-serif)}}.er-recht a{{padding:15px 12px;color:var(--muted,#5b6157);text-underline-offset:3px}}</style>' + t[j:]
            for alt, neu in ({} if VORSCHAU else NEUER_NAME).items():
                alt, neu = alt.split('/')[1], neu.split('/')[1]
                if t.count(f'"{alt}"') < 1: ende(f'planer/garten.html does not name {alt} any more')
                t = t.replace(f'"{alt}"', f'"{neu}"')
        # (notes for ourselves, with words of Falko's in them, have no business on this website)
        t = ''.join(x if x.startswith('<script') else re.sub(r'<!--.*?-->', '', x, flags=re.S) for x in re.split(r'(<script\b.*?</script>)', t, flags=re.S))
        t = re.sub(r'<a [^>]*data-gp-zurueck[^>]*>.*?</a>\s*', '', t)  # (the way back to his own garden, hidden for everybody else)
        t = re.sub(r'<style\b[^>]*>.*?</style>', lambda m: re.sub(r'/\*.*?\*/', '', m.group(0), flags=re.S), t, flags=re.S)
        i = t.index('window.PAV_RAUM'); a = t.rindex('<script>', 0, i); e = t.index('</script>', i)
        t = t[:a] + re.sub(r'^\s*//.*\n', '', t[a:e], flags=re.M) + t[e:]
        if VORSCHAU and f == 'garten':
            # (what vorholen.js fetches ahead lies one floor higher, too)
            q = os.path.join(ziel, 'planer', 'vorrat.json'); hoeher = lambda u: '../' + u if u.startswith('../') else u
            schreib(q, json.dumps([[hoeher(v[0]), *v[1:]] if isinstance(v, list) else hoeher(v) for v in json.loads(lies(q))], indent=0))
            for alt, neu in (("ASSET_BASE='../'", "ASSET_BASE='../../'"), ("EZ_TREE_BASE='../tree/'", "EZ_TREE_BASE='../../tree/'")):
                if t.count(alt) != 1: ende(f'planer/garten.html: {alt} is not there once')
                t = t.replace(alt, neu)
        schreib(p, vorschau(t.replace('</body>', dazu + '</body>'), '../', V))

    # ---- imprint, privacy, sources ----
    # (who sends the mails to the testers: konto/dienst/briefe.js, if there is a key for it)
    POST = 'Die Bestätigung und die Einladung verschickt in seinem Auftrag die Brevo GmbH, Köpenicker Straße 126, 10179 Berlin. Sie bekommt dafür deine E-Mail-Adresse und den Text der E-Mail. Ihre Server stehen in Deutschland, Frankreich und Belgien. Brevo zählt dabei mit, wie oft E-Mails geöffnet und Links darin angeklickt werden. Abschalten lässt sich das dort nicht, ausgewertet wird es hier nicht.' if os.environ.get('BREVO_API_KEY') else 'Die Einladung geht über sein eigenes E-Mail-Postfach.'
    W = {'V': V, 'ZU_ALT': lies(os.path.join(HIER, '..', 'zu_alt.js')), 'POST': POST, 'NAME': MARKE, 'FILM': 'ja' if kino else '', 'ADRESSE': ADRESSE, 'LOESCHEN': LOESCHEN, 'STAND': time.strftime('%d.%m.%Y')}
    for p in glob.glob(HIER + '/seiten/*'):
        n0 = os.path.basename(p)
        if n0 in (('index.html', 'auswertung.html', 'auswertung.css') if OFFEN else ('bald.html',)): continue
        t = fuer_seite(lies(p))
        for k, v in W.items(): t = t.replace('{{' + k + '}}', v)
        if VORSCHAU and p.endswith('datenschutz.html'):
            a = 'Die Seite liegt bei Cloudflare, Inc., 101 Townsend Street, San Francisco, USA.'
            if t.count(a) != 1: ende('datenschutz.html: where does the site lie?')
            t = t.replace(a, 'Diese Vorschau liegt bei GitHub, Inc., San Francisco, USA. Der Test selbst wird so laufen: ' + a)
        if '{{' in t: ende(f'{p}: a place is left open: ' + t[t.index('{{'):][:40])
        # (the planner's sign on the tab and, kept on a phone, on its home screen. Two of them answer at any address: theirs begins at the root)
        if n0.endswith('.html'): t = t.replace('<title>', ZEICHEN.replace('"planer/', '"/planer/') + '\n<title>' if n0 in ('404.html', 'bald.html') else ZEICHEN + '\n<title>', 1)
        schreib(os.path.join(ziel, os.path.basename(p)), vorschau(t, '', V) if p.endswith('.html') else t)
    schreib(os.path.join(ziel, 'quellen.html'), quellen(V, kino))

    if VORSCHAU:
        G = [os.path.join(r, f) for r, _, F in os.walk(ziel) for f in F]
        print(f'erprobung, preview: {len(G)} files, {sum(map(os.path.getsize, G)) / 1e6:.0f} MB → {ziel}'); return

    # ---- what Cloudflare is to know ----
    # (the public site begins with a page of its own: docs/planer/startseite.md)
    if OFFEN: sys.path.insert(0, HIER + '/startseite'); import setzen; setzen.setze(ziel, ADRESSE)
    schreib(os.path.join(ziel, '_redirects'), '' if OFFEN else '\n'.join(f'/{v} /?von={v} 302' for v in ('freunde', 'verein', 'offen', 'probelauf')) + '\n')
    # (the runtime of the pictures is a module of its own, and a browser runs one only when it is called JavaScript)
    lang = '\n'.join(f'/{o}/*\n  Cache-Control: public, max-age=604800' for o in [*ORDNER, 'piper']) + '\n/piper/ort-wasm-simd-threaded.mjs\n  Content-Type: text/javascript; charset=utf-8'
    schreib(os.path.join(ziel, '_headers'), f"""/*
  X-Robots-Tag: noindex
  X-Content-Type-Options: nosniff
  X-Frame-Options: SAMEORIGIN
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), payment=()
{lang}
/planer/garten-*
  Cache-Control: public, max-age=31536000, immutable
/planer/lazy/*
  Cache-Control: public, max-age=31536000, immutable
/planer/schrift/*
  Cache-Control: public, max-age=604800
/planer/beispiele/*
  Cache-Control: public, max-age=604800
/start/*
  Cache-Control: public, max-age=604800
""")
    # (only these addresses are counted as work of the service, everything else is a plain file: free, and as many as one likes)
    # (the public site also asks whether it is open yet: konto/dienst/tor.js)
    schreib(os.path.join(ziel, '_routes.json'), json.dumps({'version': 1, 'include': ['/api/*', '/impressum', '/datenschutz'] + (['/', '/planer/', '/planer/index', '/planer/neu', '/planer/garten', '/planer/alles', '/hilfe', '/mittesten', '/video', '/los', '/los/*'] if OFFEN else []), 'exclude': []}))
    schreib(os.path.join(ziel, 'robots.txt'), 'User-agent: *\nDisallow: /\n')
    dienste(projekt)
    datenbank = lambda b, n, i: f'\n[[d1_databases]]\nbinding = "{b}"\ndatabase_name = "{n}"\ndatabase_id = "{U(i, "ortlich")}"\n'
    schreib(os.path.join(projekt, 'wrangler.toml'), f'name = "{NAME}"\npages_build_output_dir = "seite"\ncompatibility_date = "2026-12-01"\n\n[vars]\nSEITE = "{"offen" if OFFEN else "test"}"\nFASSUNG = "{U("FASSUNG")}"\n'
            + (f'ADRESSE = "{EIGEN}"\n' if OFFEN and EIGEN else '') + ('' if OFFEN else datenbank('DB', 'gartenprobe', 'DB_ID') + ('' if U('DINGE_ID') == 'ohne' else datenbank('DINGE', 'gartendinge', 'DINGE_ID'))) + datenbank('KONTEN', 'gartenkonten', 'KONTEN_ID'))
    G = [(os.path.getsize(p), p) for r, _, F in os.walk(ziel) for f in F for p in [os.path.join(r, f)]]
    gross = [p for s, p in G if s > 25 * 1024 * 1024]
    if gross or len(G) > 19500: ende(f'too big for Cloudflare Pages: {len(G)} files, {gross}')
    # nothing of the private garden may have come along
    for s, p in G:
        if re.search(r'ratscher|falko|klingenholz|schleusingen', os.path.relpath(p, ziel), re.I): ende('that belongs to the private garden: ' + os.path.relpath(p, ziel))
    print(f'erprobung: {len(G)} files, {sum(s for s, _ in G) / 1e6:.0f} MB ({n} of the website) → {ziel}')

def dienste(wohin):
    """the services, each in one file, as Cloudflare Pages wants them: <folder>/functions/… (tools/erprobung/laufzeit.sh uses the same)"""
    F = os.path.join(HIER, 'functions')
    for r, _, L in os.walk(F):
        for f in L:
            # (which of them answer on which site: weiche.js, tor.js)
            if f == '_middleware.js' and not OFFEN: continue
            packe(os.path.join(r, f), os.path.join(wohin, 'functions', os.path.relpath(os.path.join(r, f), F)))

def fuer_seite(t):
    """passages for the other site go, the marks of our own, too"""
    raus, drin = ('TEST', 'OFFEN') if OFFEN else ('OFFEN', 'TEST')
    t = re.sub(rf'[ \t]*<!--{raus}-->.*?<!--/{raus}-->\n?', '', t, flags=re.S)
    t = re.sub(rf'<!--/?{drin}-->', '', t)
    if re.search(r'<!--/?(TEST|OFFEN)-->', t): ende('a passage for one of the sites has no end')
    return t

def quellen(V, kino=False):
    """whose pictures, models, sounds and maps these are: the list of the big website without what only it uses, and every office the map asks (out of the program itself)"""
    h = lies(os.path.join(DIST, 'index.html')); a = h.index('<details class="credits">'); L = re.findall(r'<li>(.*?)</li>', h[a:h.index('</ul>', a)], re.S)
    weg = re.compile(r'Ratscher|Schleusingen|Suhl|Meiningen|Trusetal|Veßra|Werratal|Zombie|Grenzland|Zukünfte|Entdeckerbuch|Hubert|Läden|Busse|Toreinfahrten|Fernes Gelände|ETHOS|Kronenhöhenmodell|Luftbild Thüringen|Karte, Gebäudegrundrisse|Bach und Feldweg|voice/|Natürliche Stimmen|Spielfiguren Sarah|Dorfbewohner|Straßen \(feat')
    L = [l for l in L if not weg.search(html.unescape(re.sub(r'<[^>]+>', '', l)))]
    if len(L) < 30: ende(f'the list of sources has only {len(L)} entries')
    L.append('Gäste im Garten: Figuren der Microsoft Rocketbox Avatar Library, MIT-Lizenz, Copyright (c) 2020 Microsoft')
    lic = ''.join(re.findall(r'<details class="lic">.*?</details>', h, re.S))
    if 'Rocketbox' not in lic or 'd3-celestial' not in lic: ende('the licences that must come along are not in viz3/dist/index.html')
    js = "import { LUFTBILD } from './src/grund/karte/luftbild.js'; import { FLUR } from './src/grund/karte/flurstuecke.js'; import { LAND } from './src/grund/karte/laender.js'; const n = k => (LAND.name ? LAND.name(k) : '') || k; console.log(JSON.stringify(Object.keys(LUFTBILD.LAND).map(k => [n(k), LUFTBILD.LAND[k].von, LUFTBILD.LAND[k].lizenz, LUFTBILD.LAND[k].lizenzLink, FLUR.LAND[k] && FLUR.LAND[k].von, FLUR.LAND[k] && FLUR.LAND[k].lizenz])))"
    r = subprocess.run(['node', '--no-warnings', '--input-type=module', '-e', js], cwd=VIZ, capture_output=True, text=True)
    if r.returncode: ende('the offices of the states: ' + r.stderr[-300:])
    E = html.escape
    laender = ''.join(f'<tr><td>{E(k)}</td><td>{E(v)}</td><td><a href="{E(l)}">{E(z)}</a></td></tr>' for k, v, z, l, *_ in sorted(json.loads(r.stdout)))
    andere = [('Karte, Häuser, Straßen', '© GeoBasis-DE / BKG (Daten bearbeitet), basemap.de', 'CC BY 4.0', 'https://basemap.de'), ('Dächer in 3D', '© GeoBasis-DE / BKG (Daten verändert)', 'Testlizenz 3D-Beta', 'https://basemap.de/produkte-und-dienste/3d/'),
        ('Ortssuche, Bäume, Hecken, Wege, Schrebergärten', '© OpenStreetMap-Mitwirkende', 'ODbL 1.0', 'https://www.openstreetmap.org/copyright'), ('Gelände', '© Mapterhorn, offene Geländemodelle der Länder', 'je Land', 'https://mapterhorn.com/attribution'), ('Gelände, ersatzweise', 'Terrain Tiles (Mapzen, AWS), EU-DEM', 'siehe dort', 'https://github.com/tilezen/joerd/blob/master/docs/attribution.md'),
        ('Klima und Wetter', 'Open-Meteo.com (ERA5, Copernicus/ECMWF; Deutscher Wetterdienst)', 'CC BY 4.0', 'https://open-meteo.com/'), ('Klima der Wetterstationen', 'Deutscher Wetterdienst und NOAA GHCN-Daily, eigene Auswertung', 'frei', 'https://opendata.dwd.de'), ('Boden', 'SoilGrids 2.0, ISRIC – World Soil Information', 'CC BY 4.0', 'https://www.isric.org'), ('Bodenkarte', 'BÜK200, © BGR, Hannover, 2018', 'siehe dort', 'https://www.bgr.bund.de'),
        ('Schutzgebiete', 'Bundesamt für Naturschutz (Daten bearbeitet)', 'dl-de/by-2-0', 'https://www.bfn.de'), ('Hochwasser', 'WasserBLIcK/BfG und zuständige Behörden der Länder', 'siehe dort', 'https://geoportal.bafg.de'), ('Hochwasser', 'LUBW Landesanstalt für Umwelt Baden-Württemberg; Bayerisches Landesamt für Umwelt', 'siehe dort', 'https://www.lfu.bayern.de'),
        ('Bebauungspläne', 'Geoportal Berlin, Land Mecklenburg-Vorpommern, Land NRW, GL Berlin-Brandenburg, Freie und Hansestadt Hamburg', 'siehe dort', 'https://www.govdata.de'), ('Bildsuche bei „Ideen“', 'Openverse, Wikimedia Commons, Flickr; wer ein Bild gemacht hat, steht an jedem Bild', 'je Bild', 'https://openverse.org'), ('Bildsuche bei „Ideen“', 'Pixabay; wer ein Bild gemacht hat, steht an jedem Bild', 'Inhaltslizenz von Pixabay', 'https://pixabay.com/service/license-summary/'), ('Bildsuche bei „Ideen“', 'Pexels; wer ein Bild gemacht hat, steht an jedem Bild', 'Lizenz von Pexels', 'https://www.pexels.com/license/')]
    if kino: andere += [('Musik im Film', '„Felicity“ von Scott Buckley', 'CC BY 4.0', 'https://www.scottbuckley.com.au'), ('Stimme im Film', 'ElevenLabs', 'elevenlabs.io', 'https://elevenlabs.io')]
    prog = [('three.js', 'Copyright © 2010–2026 three.js authors', 'MIT', 'https://github.com/mrdoob/three.js'), ('ez-tree', 'Daniel Greenheck', 'MIT', 'https://github.com/dgreenheck/ez-tree'), ('meshoptimizer', 'Arseny Kapoulkine', 'MIT', 'https://github.com/zeux/meshoptimizer'), ('ONNX Runtime Web', 'Microsoft Corporation', 'MIT', 'https://github.com/microsoft/onnxruntime'), ('Basis Universal', 'Binomial LLC', 'Apache 2.0', 'https://github.com/BinomialLLC/basis_universal'),
        ('Schriften IBM Plex, Zen Kaku Gothic New', 'IBM Corp.; The Zen Project Authors', 'SIL Open Font License 1.1', 'planer/schrift/LIZENZ.txt'), ('Bilderkennung bei „Ideen“', 'Google, Microsoft und andere', 'Apache 2.0, MIT', 'planer/blick/LIZENZEN.txt')]
    tafel = lambda K, R: '<div class="tafel"><table><tr>' + ''.join(f'<th>{k}</th>' for k in K) + '</tr>' + R + '</table></div>'
    zeilen = lambda T: ''.join(f'<tr><td>{E(a)}</td><td>{E(b)}</td><td><a href="{E(l)}">{E(c)}</a></td></tr>' for a, b, c, l in T)
    # (html.unescape first: the list may carry its links already)
    liste = ''.join('<li>' + l + '</li>' for l in L)
    return f"""<!doctype html>
<html lang="de">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="robots" content="noindex,nofollow">
{ZEICHEN}
<title>Quellen und Lizenzen</title>
<link rel="stylesheet" href="planer/schrift/schrift.css">
<link rel="stylesheet" href="seite.css?v={V}">
<style>pre{{overflow-x:auto;white-space:pre-wrap;font-size:13px;line-height:1.45}} .viele li{{overflow-wrap:anywhere;font-size:15px}}</style>
</head>
<body class="schmal">
<header class="kopf"><a class="marke" href="./">{MARKE}</a></header>
<main>
  <h1>Quellen und Lizenzen</h1>
  <p>Der Planer steht auf offenen Daten und freier Arbeit vieler Leute. Welche Quelle in deinem Garten steckt, zeigt dort der Knopf „Quellen“ am unteren Rand.</p>
  <h2>Luftbilder und Grundstücksgrenzen</h2>
  {tafel(['Land', 'Wer', 'Lizenz'], laender)}
  <h2>Weitere Karten und Daten</h2>
  {tafel(['Was', 'Wer', 'Lizenz'], zeilen(andere))}
  <h2>Programme und Schriften</h2>
  {tafel(['Was', 'Wer', 'Lizenz'], zeilen(prog))}
  <h2>Bilder, Modelle und Klänge</h2>
  <ul class="viele">{liste}</ul>
  <h2>Lizenztexte</h2>
  {lic}
</main>
<footer class="unten"><a href="{'planer/' if OFFEN else './'}">{'Zum Planer' if OFFEN else 'Zum Test'}</a><a href="hilfe">Hilfe</a><a href="datenschutz">Datenschutz</a><a href="impressum">Impressum</a></footer>
</body>
</html>
"""
if sys.argv[2:] == ['dienste']: dienste(projekt)
else: main()
