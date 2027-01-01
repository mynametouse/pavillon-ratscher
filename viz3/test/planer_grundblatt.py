# the printed sheet „Das Grundstück“ (viz3/src/gg/gg_papier_grund.js, viz3/src/grund/karte/lage*.js) with the typefaces it is printed in, for 44 invented properties at once: every state, a slope, a
# row of houses, a colony of allotments, everything known, nothing known, abroad, ten at random. Nothing is cut off, no two words on a map lie on each other, and the layout takes the words
# for as wide as they are (it is worked out without a browser). How the sheet comes into the folder: planer_papier.py. The numbers on it: unit/planer_grundblatt.test.mjs
#   deutsch    as it is written
#   englisch   the same sheets in English, in a window opened by an English page: they fit too, no German word is left, and the page has not put into English once more what is English already
#   bash viz3/planer/bauen.sh viz3/dist/planer && python3 viz3/test/run.py --serve planer_grundblatt        one part only: planer_grundblatt:englisch
import sys, os, json, re, subprocess, urllib.request
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
port = sys.argv[1]
nur = lib.parts(['deutsch', 'englisch'])
OUT = lib.out('planer_grundblatt'); ck = lib.Checks('planer_grundblatt'); errs = []
HIER = os.path.dirname(os.path.abspath(__file__)); j = lambda v: json.dumps(v, ensure_ascii=False)
B = json.loads(subprocess.run(['node', '--no-warnings', os.path.join(HIER, 'unit', 'planer_grundblatt_hilfe.mjs')], capture_output=True, text=True, check=True).stdout)
# of every sheet: what sticks out of it, millimetres between the map and what comes under it, its words, and those on the map with their four corners
MISS = """() => [...document.querySelectorAll('.blatt.lage')].map(b => { const mm = v => v * 25.4 / 96, I = b.querySelector('.inhalt'), R = I.getBoundingClientRect(), s = b.querySelector('.gp-lage'), M = s.getBoundingClientRect(), V = s.viewBox.baseVal;
  const W = [...s.querySelectorAll('text')].map(t => { const g = parseFloat(t.getAttribute('font-size')), l = t.getComputedTextLength() / 2, m = s.getScreenCTM().inverse().multiply(t.getScreenCTM()), x = t.x.baseVal[0].value, y = t.y.baseVal[0].value, fett = t.getAttribute('font-weight') === '600',
    u = { start: [0, 2 * l], middle: [-l, l] }[t.getAttribute('text-anchor')] || [-l, l]; return { t: t.textContent, fett, em: 2 * l / g, k: [[u[0], -1], [u[1], -1], [u[1], 1], [u[0], 1]].map(([a, c]) => { const X = x + a, Y = y + c * 0.36 * g; return [m.a * X + m.c * Y + m.e, m.b * X + m.d * Y + m.f]; }) }; });
  const breit = [...I.querySelectorAll('h3,p,li,.gp-zw')].filter(e => e.scrollWidth > e.clientWidth + 1).map(e => e.textContent.slice(0, 40)), unten = b.querySelector('.gp-seit') ? mm(b.querySelector('.gp-zw').getBoundingClientRect().top - M.bottom) : 0;
  const auf = [...I.querySelectorAll('section')].flatMap(e => { const L = [...e.querySelectorAll('p,li')].map(q => q.getBoundingClientRect()); return L.length && Math.max(...L.map(q => q.bottom)) > R.bottom + 1 ? [e.textContent.slice(0, 40)] : []; });
  return { hoch: mm(I.scrollHeight - I.clientHeight), quer: mm(I.scrollWidth - I.clientWidth), mm: mm(M.width) / V.width, w: V.width, h: V.height, breit, auf, unten, text: I.innerText, W }; })"""

def ecken(P):  # the axes two turned boxes are parted by, if they are
    return [(P[1][1] - P[0][1], P[0][0] - P[1][0]), (P[2][1] - P[1][1], P[1][0] - P[2][0])]
def tief(A, C):  # millimetres two of them reach into each other
    t = 1e9
    for x, y in ecken(A) + ecken(C):
        l = (x * x + y * y) ** .5 or 1; a = [(p[0] * x + p[1] * y) / l for p in A]; c = [(p[0] * x + p[1] * y) / l for p in C]; t = min(t, min(max(a), max(c)) - max(min(a), min(c)))
    return t
DEUTSCH = re.compile(r'(?<![\w‘’\'-])(?:und|der|das|nicht|für|ist|sind|wird|auf|eine[nmrs]?|oder|keine?|zum|zur|noch|nur|wie|über|nach|bei|aus|vom|beim|heute|hier|wenn|Garten|Haus|Baum|Straße|Hecke|Mauer|Zaun|Boden|Abstand|Grenze|bis|ab|unter|Stunden|breit|hoch|Dez)(?![\w‘’\'-])')
# names stay as they are: of a law, an area, a plan, a garden
NAMEN = re.compile(r'[“„][^”“]*[”“]|\b[A-ZÄÖÜ][a-zäöü]*[A-ZÄÖÜ]\w*|§+[^,\n]*')

with lib.browser() as b:
    for sprache in nur:
        H = B[sprache]; ctx = b.new_context(viewport={'width': 900, 'height': 1200}, device_scale_factor=2); pg = ctx.new_page()
        if sprache == 'deutsch':
            pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e))); pg.goto(f'http://localhost:{port}/planer/schrift/schrift.css'); pg.set_content(H['html']); w = pg
        else:
            # (the start page with the tables of the 3D garden's page: its English without its 3D. Holding the program back with a route does not do: a window opened from such a page never gets its stylesheet)
            T = re.search(r'SPRACHE_TAFELN=(\[[^\]]*\])', urllib.request.urlopen(f'http://localhost:{port}/planer/garten.html').read().decode()).group(1)
            pg.add_init_script(f"Object.defineProperty(window, 'SPRACHE_TAFELN', {{ get: () => {T}, set() {{}} }})"); pg.goto(f'http://localhost:{port}/planer/index.html?sprache=en', wait_until='domcontentloaded')
            pg.wait_for_function('window.SPRACHE && SPRACHE.an', timeout=30000)
            with pg.expect_popup() as pi: pg.evaluate("h => { const w = window.open('', '_blank'); w.document.write(h); w.document.close(); }", H['html'].replace('href="/', f'href="http://localhost:{port}/'))
            w = pi.value; w.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e))); w.set_viewport_size({'width': 900, 'height': 1200})
        w.wait_for_function('document.fonts.size > 4', timeout=30000); w.evaluate("Promise.all(['400', '600'].map(g => document.fonts.load(g + ' 10pt \"IBM Plex Sans\"')).concat(document.fonts.load('700 10pt \"Zen Kaku Gothic New\"'))).then(() => document.fonts.ready).then(() => 0)")
        L = dict(zip(B['namen'], w.evaluate(MISS))); da = w.evaluate("[...document.fonts].filter(f => f.status === 'loaded').map(f => f.family.replace(/\"/g, '') + ' ' + f.weight)")
        ck(sprache + ': its typefaces are there', any('Plex Sans 400' in q for q in da) and any('Plex Sans 600' in q for q in da) and any(q.startswith('Zen Kaku') for q in da), j(da))
        ck(sprache + ': one sheet for every property, one millimetre of its map is one on the paper', len(L) == len(B['namen']) >= 40 and all(abs(q['mm'] - 1) < 0.01 for q in L.values()), j({k: q['mm'] for k, q in L.items() if abs(q['mm'] - 1) >= 0.01}))
        F = {k: [round(q['hoch'], 1), round(q['quer'], 1), q['breit'], q['auf']] for k, q in L.items() if q['hoch'] > 0.4 or q['quer'] > 0.4 or q['breit'] or q['auf']}
        ck(sprache + ': nothing is cut off or too wide for its column', not F, j(F))
        F = {k: round(q['unten'], 1) for k, q in L.items() if q['unten'] > 3.2}
        ck(sprache + ': the column beside the map is no longer than the map', not F, j(F))
        F = {k: [q['t'] for q in v['W'] if any(not (0.2 < x < v['w'] - 0.2 and 0.2 < y < v['h'] - 0.2) for x, y in q['k'])] for k, v in L.items()}; F = {k: v for k, v in F.items() if v}
        ck(sprache + ': every word on a map stands within it', not F, j(F))
        F = {k: [[a['t'], c['t'], round(tief(a['k'], c['k']), 2)] for i, a in enumerate(v['W']) for c in v['W'][i + 1:] if tief(a['k'], c['k']) > 0.15] for k, v in L.items()}; F = {k: v for k, v in F.items() if v}
        ck(sprache + ': no two of them lie on each other', not F, j(F))
        F = {q['t']: [round(q['em'], 2), round(H['breit'][k], 2)] for v in L.values() for q in v['W'] for k in [('fett ' if q['fett'] else '') + q['t']] if k in H['breit'] and len(q['t']) > 1 and not 0.93 < q['em'] / H['breit'][k] < 1.05}
        ck(sprache + ': the layout takes the words for as wide as they are', not F, j(F))
        if sprache == 'englisch':
            T = [d.evaluate("h => [...(h ? new DOMParser().parseFromString(h, 'text/html') : document).querySelectorAll('.lage .inhalt')].map(e => e.textContent)", h) for d, h in ((pg, H['html']), (w, ''))]; F = [[a[:80], c[:80]] for a, c in zip(*T) if a != c]
            ck('englisch: the page leaves the sheet as it was set, its head it puts into English', len(T[0]) == len(T[1]) == len(L) and not F and w.evaluate("[...document.querySelectorAll('.lage h2')].every(e => e.innerText.startsWith('The plot'))"), j(F[:3]))
            F = {k: DEUTSCH.findall(NAMEN.sub(' ', v['text'] + '\n' + '\n'.join(q['t'] for q in v['W']))) for k, v in L.items()}; F = {k: sorted(set(v)) for k, v in F.items() if v}
            ck('englisch: no German word is left', not F, j(F))
        for k in ('alles', 'verein', 'Beispiel hang', 'reihe', 'Land BY'):
            try: w.locator('.blatt.lage').nth(B['namen'].index(k)).screenshot(path=os.path.join(OUT, f'{sprache}-{k}.png'.replace(' ', '-').lower()), timeout=20000)
            except Exception as e: print('note no picture', k, repr(e)[:120], flush=True)
        if sprache == 'deutsch':
            # where the typefaces could not be loaded the browser takes another, here one a sixth wider: the words get smaller, the map does not
            w.add_style_tag(content="*{font-family:'DejaVu Sans',sans-serif!important}"); V = w.evaluate(MISS); w.evaluate('h => { (0, eval)(`(${h})`)(document); }', B['passe']); N = w.evaluate(MISS)
            F = [sum(q['hoch'] > 0.4 or bool(q['auf']) for q in X) for X in (V, N)]
            ck('in a wider typeface: what would stick out at the end of a sheet fits as well, and the maps stay true', F[0] > 3 and F[1] == 0 and all(abs(q['mm'] - 1) < 0.01 for q in N), j([F, [k for k, q in zip(B['namen'], N) if q['hoch'] > 0.4 or q['auf']]]))
        ctx.close()
ck.errors(errs); ck.done()
