# the show while a garden loads (planer/schau.js; docs/planer/tempo.md, „Der Ladebildschirm“), as somebody sees it who waits, and the film on the first page:
#   laptop   a garden out of the map: its aerial photo comes, a light runs round the border, house and trees are counted; then the planner itself, a picture and a sentence for each chapter, beside
#            what one could begin with. When the garden is there the show goes, at once and without a trace; the next garden begins with the next chapter, a greeting – and the film
#   handy    375 x 812: the sentence at the top, the photos of the choice below, the picture between them, nothing covers anything; the hints speak of fingers. Who comes back (375 x 664, what
#            Safari leaves of it): the upright film as wide as the phone, in a frame, with a word on it that it is one, and below it how far one's own garden has come: what the bar shows
#   quer     the same phones held across: the film at the left as high as the window, the words, the choice and the bar beside it; turned while it loads, everything finds its new place
#   ohne     no photo (an invented garden) and a slow net: the plan of one's plot, then the pictures; the film is not even asked for
#   ruhig    who wants no moving pictures: pictures that take turns (on a phone the word on them says so); without the program of the show the garden comes all the same
#   film     „Film ansehen“ on the first page, only where there is a film: the window, Esc, a click beside it; on a phone it lies on nothing
# (the plot and the clock of the chapters in numbers: unit/planer_schau.test.mjs)        bash viz3/planer/bauen.sh viz3/dist/planer && bash tools/browser_lock.sh python3 viz3/test/run.py --serve planer_schau:laptop
import json, os, re, sys, time
from urllib.parse import parse_qs, urlsplit
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
from planer_karte_muster import png
from planer_seite_hilfe import Mensch
TEILE = lib.parts(['laptop', 'handy', 'quer', 'ohne', 'ruhig', 'film'])
OUT = lib.out('planer_schau'); ck = lib.Checks('planer_schau'); errs = []; W = f'http://localhost:{sys.argv[1]}/'
KAPITEL, HOCH = (re.findall(r"\['(\w+)', *([\d.]+)\]", re.search(r'const %s = \{(.*?)\n\};' % n, open(os.path.join(lib.ROOT, 'viz3/planer/schau_kapitel.js'), encoding='utf8').read(), re.S).group(1)) for n in ('KAPITEL', 'HOCH')) # [(id, second it begins)] of the wide film and of the upright one
# what one can read and see: the sentence, where it stands, what lies on what
SICHT = """() => { const kasten = e => { const r = e && e.getBoundingClientRect(); return r && r.width ? [r.left, r.top, r.right, r.bottom].map(Math.round) : null; }, q = s => document.querySelector(s),
  L = [...document.querySelectorAll('.ls-karte p')].filter(p => +getComputedStyle(p).opacity > .9), k = q('.ls-karte').getBoundingClientRect(), p = L[0], B = [...document.querySelectorAll('.ls-buehne :is(img,video)')].filter(i => +getComputedStyle(i).opacity > .9).pop(), F = [innerWidth, innerHeight],
  zu = [...document.querySelectorAll('#lb-wahl button')].filter(b => { const r = b.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2; return x > 0 && y > 0 && x < F[0] && y < F[1] && r.top > 60 && !b.contains(document.elementFromPoint(x, y)); }).length;
  return { satz: L.map(p => p.firstChild.innerText), wo: L.map(p => (p.querySelector('small') || {}).innerText || ''), passt: !p || [...p.children].every(e => { const r = e.getBoundingClientRect(); return r.top >= k.top - 1 && r.bottom <= k.bottom + 1 && r.width <= k.width; }), karte: kasten(q('.ls-karte')), unten: kasten(q('.lb-unten')), wahl: kasten(q('#lb-wahl')), buehne: kasten(q('.ls-buehne')), bild: B ? B.dataset.k || B.tagName : '', quelle: (q('.ls-quelle') || {}).innerText || '', quellewo: kasten(q('.ls-quelle')), zugedeckt: zu, fenster: F, marke: (q('.ls-marke') || {}).innerText || '', markewo: kasten(q('.ls-marke')), stand: (q('.ls-stand') || {}).innerText || '', standwo: kasten(q('.ls-stand')), balken: new DOMMatrix(getComputedStyle(q('.lb-balken i')).transform).a }; }"""
frei = lambda a, b: not (a and b) or a[2] <= b[0] or b[2] <= a[0] or a[3] <= b[1] or b[3] <= a[1] # two boxes that do not touch
RESTE = "document.querySelectorAll('.ls-karte, .ls-buehne, .ls-schleier, .ls-quelle, .ls-stand, #lb-platz, .ls-hand, .ls-quer').length"
def luft(url):
    """a made-up aerial photo of any size: meadows, a field, a grey way, dark woods (one colour alone would count as no photo)"""
    q = parse_qs(urlsplit(url).query); b, h = (min(1600, int(q[n][0])) for n in ('WIDTH', 'HEIGHT')); T = [(104, 128, 74), (92, 118, 66), (128, 136, 86), (58, 82, 46), (112, 134, 78), (146, 142, 132)]; g = max(1, b // 16)
    Z = [b''.join(bytes(T[(i * 5 + j * 3 + i * j) % 5] if i != 11 else T[5]) * g for i in range(b // g + 1))[:b * 3] for j in range(16)]
    return png(b, h, [Z[min(15, j * 16 // h)] for j in range(h)])
def auf(b, teil, wo, handy=False, mehr='&neu&schau', halten='tor', netz='{ effectiveType: "4g", downlink: 20, saveData: false }', karte=False, wieder=False, **k):
    """halten: 'tor' the program of the garden waits at the gate until los(M) lets it in, 'leer' an empty one comes in its place (the page goes on waiting, but nothing computes)"""
    M = Mensch(b, teil, ck, errs, OUT, W, handy, bypass_csp=karte, **{**({'viewport': {'width': 375, 'height': 812}, 'device_scale_factor': 1} if handy else {}), **k}); M.tor, M.halten, M.geholt = [], halten, [] # (the rule of the test server lets no page ask anybody else)
    M.ctx.add_init_script(f"Object.defineProperty(navigator, 'connection', {{ get: () => ({netz}), configurable: true }});")
    if wieder: M.ctx.add_init_script(f"try {{ localStorage.setItem('gp-beispiel-{wo}-ankunft-v1', '1'); localStorage.setItem('gp-schau-v1', '{wieder}'); }} catch (e) {{}}") # (somebody who was here before)
    def weg(r):
        u = r.request.url
        if 'REQUEST=GetMap' in u and karte: return r.fulfill(status=200, body=luft(u), content_type='image/png', headers={'Access-Control-Allow-Origin': '*'})
        if not ('localhost' in u or u.startswith(('data:', 'blob:'))): return r.abort()
        if '/planer/schau/' in u: M.geholt.append(u.split('/schau/')[1].split('?')[0])
        if '/planer/garten-' in u and u.split('?')[0].endswith('.js'):
            if M.halten == 'leer': return r.fulfill(status=200, body='window.__leer = 1;', content_type='text/javascript')
            if M.halten == 'tor': M.tor.append(r); return
        r.continue_()
    M.ctx.route('**/*', weg)
    if karte: # a garden of the shelf, as the map makes one (an invented one has no photo)
        M.pg.goto(W + 'planer/', wait_until='load'); M.bis('window.PLANER_ABLAGE'); wo = M.E("""async wo => { const p = await (await fetch(`beispiele/${wo}.json`)).json(); Object.assign(p, { id: 'schauprobe', name: 'Garten am Park', quellen: [{ was: 'Grundstück', von: 'Probe', lizenz: 'frei', stand: '2026-12-31', link: '' }] }); return (await PLANER_ABLAGE.schreib(p)).id || p.id; }""", wo)
    M.wo = W + f"planer/garten.html?{'g' if karte else 'beispiel'}={wo}{mehr}"; M.pg.goto(M.wo, wait_until='commit'); return M
def los(M):
    M.halten = ''
    for r in M.tor: r.continue_()
    M.tor.clear()
def nochmal(M, halten): M.halten = halten; M.geholt.clear(); M.E('window.__alt = 1'); M.pg.reload(wait_until='commit'); return M.bis("!window.__alt && document.querySelector('.ls-karte p')", 60)
def liest(M, satz, s=30): return M.bis(f"[...document.querySelectorAll('.ls-karte p')].some(p => +getComputedStyle(p).opacity > .9 && p.innerText.includes({json.dumps(satz)}))", s)
def stand(M, wie=''): Z = M.E('SCHAU.stand()'); print('  ', M.teil, wie, json.dumps(Z), flush=True); return Z
def sieht(M, wie): S = M.E(SICHT); print('  ', M.teil, wie, json.dumps(S, ensure_ascii=False), flush=True); return S
def ordnung(M, wie, S, handy=False):
    ck(f'{M.teil} {wie}: one sentence at a time, and it has room', len(S['satz']) == 1 and S['passt'], json.dumps(S, ensure_ascii=False)); ck(f'{M.teil} {wie}: no button is covered', S['zugedeckt'] == 0)
    ck(f'{M.teil} {wie}: whose photo it is stands on nothing else', all(frei(S['quellewo'], S[n]) for n in ('buehne', 'wahl', 'karte' if handy else 'unten')), json.dumps(S, ensure_ascii=False))
    ck(f'{M.teil} {wie}: the picture lies on nothing', S['buehne'] and frei(S['buehne'], S['wahl']) and frei(S['buehne'], S['karte' if handy else 'unten']) and S['buehne'][0] >= 0 and S['buehne'][2] <= S['fenster'][0], json.dumps(S, ensure_ascii=False))
def passt(M, wie): eng = M.E("""() => { const K = document.querySelector('.ls-karte'), k = K.getBoundingClientRect(); return [...K.children].filter(p => { const L = [...p.children].map(e => e.getBoundingClientRect()); return Math.max(...L.map(r => r.bottom)) - Math.min(...L.map(r => r.top)) > k.height - 4 || L.some(r => r.width > k.width - 24); }).map(p => p.innerText); }"""); ck(f'{M.teil} {wie}: every sentence has room', not eng, json.dumps(eng, ensure_ascii=False))
def einfilm(M, wie, S, film=True):
    """somebody who sees it for the first time knows: this is a film, and my garden is still on its way"""
    ck(f'{M.teil} {wie}: on the picture stands that it is a film', S['marke'].startswith('Film ohne Ton' if film else 'Ein paar Bilder') and S['markewo'] and S['markewo'][0] > S['buehne'][0] and S['markewo'][2] < S['buehne'][2] and S['markewo'][1] > S['buehne'][1], json.dumps([S['marke'], S['markewo'], S['buehne']]))
    z = re.search(r'(\d+)', S['stand']); ck(f'{M.teil} {wie}: and by the bar how far one\'s own garden has come, the number the bar shows', S['stand'].startswith('Dein Garten lädt noch') and z and abs(int(z.group(1)) - 100 * S['balken']) <= 2.5, json.dumps([S['stand'], S['balken'], S['standwo']]))
def laeuft(M): return M.bis("(async () => (await SCHAU.stand()).film === 'film' && document.querySelector('.ls-marke').innerText.startsWith('Film'))()", 30)
with lib.browser() as b:
    if 'laptop' in TEILE:
        M = auf(b, 'laptop', 'eben', karte=True); E = M.E; ck('it begins with one\'s own plot', M.bis("document.querySelector('.ls-karte p')", 40) and liest(M, 'Das ist dein Grundstück.', 8)); ck('the photo of the ground has come, and it says whose it is', M.bis("document.querySelector('.ls-quelle')", 15)); M.ruhe(1500); M.bild('licht')
        M.ruhe(2600); Z = stand(M, 'plot'); S = sieht(M, 'plot'); M.bild('erkannt'); ck('house and trees light up in the photo, drawn beside the page', Z['art'] == 'foto' and (Z['licht'] or {}).get('bilder', 0) > 12 and S['quelle'].startswith('Luftbild'), json.dumps([Z, S['quelle']], ensure_ascii=False)); ck('nothing covers the choice', S['zugedeckt'] == 0 and S['wahl']); ck('a laptop has no second line by the bar', not S['stand'])
        ck('then the planner itself: a whole garden with one click', liest(M, 'Ein Klick, und ein ganzer Garten liegt da.', 12)); M.ruhe(900); S = sieht(M, 'gaerten'); M.bild('gaerten'); ordnung(M, 'gaerten', S); ck('the picture of this chapter', S['bild'] == 'gaerten' and not S['marke'] and not stand(M)['aufrecht'], S['bild']); ck('the film waits for the program of the garden', 'schau.mp4' not in M.geholt, M.geholt)
        ck('the next chapter, its sentence and its picture', liest(M, 'Ein Baum steht im Weg?', 15)); M.ruhe(900); S = sieht(M, 'baum'); M.bild('baum'); ordnung(M, 'baum', S); ck('they belong together', S['bild'] == 'baum' and stand(M)['kapitel'] == 'baum', S['bild'])
        M.tipp('#lb-wahl button', 1); M.ruhe(400); ck('one can choose meanwhile', E("document.querySelectorAll('#lb-wahl button[aria-pressed=true]').length") == 1)
        # the garden comes
        E("new MutationObserver((_, o) => { const l = document.getElementById('ladebild'); if (l.classList.contains('fertig')) { window.__weich = getComputedStyle(l).transitionDuration; o.disconnect(); } }).observe(document.getElementById('ladebild'), { attributes: true })")
        los(M); t0 = time.time(); ck('the garden is there', M.bis("window.PAV_LOADED && document.body.dataset.gg === '1'", 300)); print('   garden after', round(time.time() - t0), 's', flush=True); ck('the show has gone without a trace', M.bis(f"document.getElementById('ladebild').hidden && !{RESTE}", 20)); ck('softly, in less than half a second', E('window.__weich') == '0.36s', E('window.__weich')); M.ruhe(600); M.bild('garten')
        n, zahl = E("+localStorage.getItem('gp-schau-v1')"), len(KAPITEL); ck('it remembers how far one has got', zahl >= 8 and zahl <= n < 2 * zahl, [n, zahl])
        # … and once more: where one left off, this time with the film
        kann = E("document.createElement('video').canPlayType('video/mp4; codecs=\"avc1.4d401f\"')"); film = E("!!window.PLANER_SCHAUFILM"); print('   film there:', film, ' this browser can play it:', repr(kann), flush=True)
        ck('who comes back is greeted', nochmal(M, 'leer') and liest(M, 'Schön, dass du wieder da bist.', 8)); ck('the stage opens', M.bis("document.querySelector('.ls-buehne') && +getComputedStyle(document.querySelector('.ls-buehne')).opacity > .95", 20)); Z = stand(M, 'again'); ck('and it begins with the next chapter', Z['kapitel'] == KAPITEL[n % zahl][0], [Z['kapitel'], KAPITEL[n % zahl]])
        if film:
            for _ in range(40):
                if 'schau.mp4' in M.geholt: break
                M.ruhe(250)
            ck('the film is asked for, once', M.geholt.count('schau.mp4') == 1, M.geholt)
            if kann:
                ck('and plays, silent', M.bis("(async () => (await SCHAU.stand()).film === 'film')()", 20) and E("(() => { const v = document.querySelector('.ls-buehne video'); return v && v.muted && !v.paused && !v.controls; })()")); M.ruhe(1500); S = sieht(M, 'film'); Z = stand(M, 'film'); M.bild('film'); ordnung(M, 'film', S)
                t = Z['sek']; M.ruhe(2000); Z = stand(M, 'film'); ck('the film runs on', Z['sek'] is not None and abs(((Z['sek'] - t) % 60) - 2) < 1.2, [t, Z['sek']])
            else: ck('a browser that cannot play it shows the pictures', stand(M)['film'] == 'bilder')
        M.ctx.close()
    if 'handy' in TEILE:
        M = auf(b, 'handy', 'eben', True, karte=True, halten='leer'); ck('handy: it begins with one\'s own plot', M.bis("document.querySelector('.ls-karte p')", 60) and liest(M, 'Das ist dein Grundstück.', 8)); M.bis("document.querySelector('.ls-quelle')", 15); M.ruhe(4000); S = sieht(M, 'plot'); M.bild('erkannt')
        ck('the sentence at the top, the photos below, the plot between them', S['passt'] and S['karte'][1] >= 0 and S['karte'][3] < S['fenster'][1] * .25 and S['wahl'][1] - S['karte'][3] > 380 and S['wahl'][3] <= S['fenster'][1] and S['zugedeckt'] == 0, json.dumps(S, ensure_ascii=False))
        ck('then the planner itself', liest(M, 'So kommt ein ganzer Garten auf dein Grundstück.', 12)); M.ruhe(900); S = sieht(M, 'gaerten'); M.bild('gaerten'); ordnung(M, 'gaerten', S, True); ck('no word of a left side, one taps', 'Links' not in S['wo'][0] and 'Tippe' in S['wo'][0], S['wo'])
        ck('a way is drawn with the finger', liest(M, 'Einen Weg zeichnest du mit dem Finger', 20)); M.ruhe(600); S = sieht(M, 'weg'); M.bild('weg')
        passt(M, 'all'); Z = stand(M, 'handy'); ck('it is the upright film, and the wide one is not even asked for', Z['aufrecht'] and 'schau.mp4' not in M.geholt and not any(q.endswith('.webp') and '/' not in q for q in M.geholt), M.geholt)
        kann = M.E("document.createElement('video').canPlayType('video/mp4; codecs=\"avc1.64001f\"')")
        if kann: ck('the film plays', laeuft(M)); M.ruhe(900); S = sieht(M, 'film'); ck('the whole of it once', M.geholt.count('hoch.mp4') == 1, M.geholt)
        einfilm(M, 'first visit', S, bool(kann)); M.bild('film'); M.ctx.close()
        # somebody who was here before, in the window Safari leaves: no choice, the film as wide as the phone
        for b_, h_ in ((375, 664), (320, 548)):
            M = auf(b, f'wieder{b_}', 'eben', True, mehr='&schau', halten='leer', wieder=7, viewport={'width': b_, 'height': h_}); ck(f'{M.teil}: greeted, and told what comes', M.bis("document.querySelector('.ls-karte p')", 40) and liest(M, 'Schön, dass du wieder da bist.', 8)); M.bild('anfang')
            ck(f'{M.teil}: then a garden', liest(M, 'So kommt ein ganzer Garten auf dein Grundstück.', 15)); kann and laeuft(M); M.ruhe(900); S = sieht(M, 'film'); M.bild('film'); ordnung(M, 'film', S, True); einfilm(M, 'again', S, bool(kann)); passt(M, 'again'); q = S['buehne']
            ck(f'{M.teil}: the film is as wide as the phone' + (' and 468 points high' if b_ == 375 else ''), q[2] - q[0] == b_ - 24 and (q[3] - q[1] == 468 if b_ == 375 else q[3] - q[1] > 350) and frei(q, S['unten']), json.dumps(q)); M.ctx.close()
    if 'quer' in TEILE:
        for b_, h_, neu in ((812, 354, True), (812, 265, True), (667, 331, True), (667, 331, False), (812, 265, False)):
            M = auf(b, f'quer{b_}x{h_}' + ('' if neu else 'wieder'), 'eben', True, mehr='&neu&schau' if neu else '&schau', halten='leer', wieder=0 if neu else 7, viewport={'width': b_, 'height': h_}); da = M.bis("document.querySelector('.ls-karte p')", 40); M.ruhe(2600); S = sieht(M, 'plot'); M.bild('plot'); ck(f'{M.teil}: the plot, and beside it the words', da and S['karte'][0] > b_ * .22 and S['karte'][1] >= 0 and frei(S['karte'], S['unten']) and frei(S['karte'], S['wahl']) and S['passt'], json.dumps(S, ensure_ascii=False))
            ck(f'{M.teil}: then a garden', liest(M, 'So kommt ein ganzer Garten auf dein Grundstück.', 15)); laeuft(M); M.ruhe(900); S = sieht(M, 'film'); M.bild('film'); ordnung(M, 'film', S, True); einfilm(M, 'film', S, S['bild'] == 'VIDEO'); passt(M, 'film'); q = S['buehne']
            ck(f'{M.teil}: the film is as high as the window, at the left', q[1] == 10 and q[3] == h_ - 10 and q[0] == 10 and q[2] < b_ * .45, json.dumps(q)); ck(f'{M.teil}: everything in the window', all(k is None or (k[0] >= 0 and k[1] >= 0 and k[2] <= b_ and k[3] <= h_) for k in (S['karte'], S['unten'], S['wahl'], S['quellewo'])), json.dumps(S, ensure_ascii=False)); ck(f'{M.teil}: the choice is there' if neu else f'{M.teil}: no choice', bool(S['wahl']) == neu)
            if neu: M.tipp('#lb-wahl button', 1); M.ruhe(300); ck(f'{M.teil}: one can choose meanwhile', M.E("document.querySelectorAll('#lb-wahl button[aria-pressed=true]').length") == 1)
            M.ctx.close()
        # turned while it loads: from upright to across and back
        M = auf(b, 'gedreht', 'eben', True, halten='leer', karte=True, viewport={'width': 375, 'height': 664}); M.bis("document.querySelector('.ls-karte p')", 60); M.ruhe(1500); M.pg.set_viewport_size({'width': 812, 'height': 354}); M.ruhe(700); S = sieht(M, 'plot'); M.bild('plot'); ck('gedreht: the plot goes along', S['karte'][0] > 230 and M.E("(r => [r.width, r.height])(document.getElementById('lb-platz').getBoundingClientRect())") == [812, 354]); ck('gedreht: a garden', liest(M, 'So kommt ein ganzer Garten', 15)); laeuft(M); M.ruhe(900)
        S = sieht(M, 'across'); M.bild('across'); ordnung(M, 'across', S, True); einfilm(M, 'across', S, S['bild'] == 'VIDEO'); M.pg.set_viewport_size({'width': 375, 'height': 664}); M.ruhe(700); S = sieht(M, 'upright'); M.bild('upright'); ordnung(M, 'upright', S, True); q = S['buehne']; ck('gedreht: upright again, as wide as the phone', q[2] - q[0] == 351 and q[1] > S['karte'][3], json.dumps(q)); M.ctx.close()
    if 'ohne' in TEILE:
        M = auf(b, 'ohne', 'l-form', netz='{ effectiveType: "3g", downlink: 1.2, saveData: true }', halten='leer'); ck('ohne: it begins with one\'s own plot', M.bis("document.querySelector('.ls-karte p')", 40) and liest(M, 'Das ist dein Grundstück.', 8)); M.ruhe(4500); Z = stand(M, 'plot'); M.bild('plan'); ck('no photo: the light runs over the plan', Z['art'] == 'plan' and (Z['licht'] or {}).get('bilder', 0) > 12 and not M.E("!!document.querySelector('.ls-quelle')"), json.dumps(Z))
        ck('then the pictures', liest(M, 'Ein Klick, und ein ganzer Garten liegt da.', 12)); M.ruhe(4000); S = sieht(M, 'gaerten'); M.bild('gaerten'); ordnung(M, 'gaerten', S); ck('over a slow net nobody is sent a film', stand(M)['film'] == 'bilder' and 'schau.mp4' not in M.geholt, M.geholt); M.ctx.close()
        # … in English, what the worker writes into its picture as well
        M = auf(b, 'englisch', 'l-form', mehr='&neu&schau&sprache=en', halten='leer'); ck('in English', M.bis("document.querySelector('.ls-karte p')", 40) and liest(M, 'This is your plot.', 8)); M.ruhe(3800); M.bild('plan'); Z = stand(M, 'plot'); ck('the numbers too', Z['licht']['worte'] == ['your plot', '2 buildings', '3 trees, 1 shrub'], Z['licht']['worte']); L = M.E("[...document.querySelectorAll('.ls-karte p')].map(p => p.innerText).join(' ')"); ck('no German sentence among them', not re.search(r'\b(der|die|das|dein|und|ein|mit|von|ist)\b', L), L[:300]); M.ctx.close()
    if 'ruhig' in TEILE:
        M = auf(b, 'ruhig', 'hang', halten='leer', reduced_motion='reduce'); ck('ruhig: one\'s own plot', M.bis("document.querySelector('.ls-karte p')", 40)); M.ruhe(1500); M.bild('plan'); ck('then pictures that take turns', M.bis("[...document.querySelectorAll('.ls-buehne img')].some(i => +getComputedStyle(i).opacity > .9)", 20)); M.ruhe(300); S = sieht(M, 'gaerten'); M.bild('gaerten'); ordnung(M, 'gaerten', S)
        ck('nothing moves, no film', stand(M)['film'] == 'bilder' and 'schau.mp4' not in M.geholt and M.E("[...document.querySelectorAll('.ls-karte p, .ls-buehne, .ls-buehne img, .ls-schleier')].every(e => getComputedStyle(e).animationName.split(', ').every(n => n === 'ls-da' || n === 'ls-raus') && getComputedStyle(e).animationDuration.split(', ').every(d => parseFloat(d) < .01))"), M.geholt); M.ctx.close()
        M = auf(b, 'ruhighandy', 'eben', True, mehr='&schau', halten='leer', wieder=7, viewport={'width': 375, 'height': 664}, reduced_motion='reduce'); ck('on a phone as well', M.bis("[...document.querySelectorAll('.ls-buehne img')].some(i => +getComputedStyle(i).opacity > .9)", 30)); M.ruhe(300); S = sieht(M, 'bilder'); M.bild('bilder'); einfilm(M, 'pictures', S, False); ck('ruhighandy: the upright pictures', S['bild'] in [q[0] for q in HOCH] and stand(M)['aufrecht'] and not any(q.endswith('.mp4') for q in M.geholt), [S['bild'], M.geholt]); M.ctx.close()
        # the program of the show does not come: the garden comes all the same
        M = auf(b, 'stumm', 'eben', halten=''); M.ctx.route('**/lazy/schau-*.js', lambda r: r.abort()); M.pg.reload(wait_until='commit'); ck('without its program the garden opens all the same', M.bis("window.PAV_LOADED && document.body.dataset.gg === '1'", 300) and not M.E("!!document.querySelector('dialog[open]')")); ck('… and nothing of the show is left', M.bis(f"document.getElementById('ladebild').hidden && !{RESTE}", 20)); M.ctx.close(); errs[:] = [e for e in errs if 'schau-' not in str(e)]
    if 'film' in TEILE:
        KNOPF = "[data-tu=film]"; DA = "window.PLANER_FILM = { datei: 'schau/schau.mp4', klein: 'schau/schau.mp4?klein', dauer: 134, poster: 'schau/licht.webp', untertitel: [['de', 'Deutsch', 'schau/probe.vtt']] };"; VTT = 'WEBVTT\n\n00:00.000 --> 00:20.000\nDein Garten in 3D\n'
        def seite(teil, handy=False, film=DA):
            M = Mensch(b, teil, ck, errs, OUT, W, handy, **({'viewport': {'width': 375, 'height': 812}, 'device_scale_factor': 1} if handy else {})); M.geholt = []
            M.ctx.add_init_script(film)
            def weg(r):
                u = r.request.url; M.geholt.append(u)
                if u.split('?')[0].endswith('probe.vtt'): return r.fulfill(status=200, body=VTT, content_type='text/vtt')
                if u.endswith('/ganz.mp4'): return r.fulfill(status=200, body=b'x' * 400000, content_type='video/mp4')  # (a server that hands out whole files only, as Cloudflare's does)
                if u.endswith('/teile.mp4'): return r.fulfill(status=206, body=b'xx', content_type='video/mp4', headers={'Content-Range': 'bytes 0-1/400000'})
                r.continue_() if 'localhost' in u or u.startswith(('data:', 'blob:')) else r.abort()
            M.ctx.route('**/*', weg); M.pg.goto(W + 'planer/', wait_until='load'); M.pg.wait_for_selector('.gp-held, .gp-reihe'); M.ruhe(900); return M
        # what lies at the middle of the button, and what it lies on
        LAGE = """() => { const k = document.querySelector('[data-tu=film]'), r = k.getBoundingClientRect(), e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2), B = document.querySelector('.gp-held').getBoundingClientRect(); return { text: k.innerText.replace(/\\s+/g, ' ').trim(), oben: k.contains(e), hoch: Math.round(r.height), imBild: r.left >= B.left && r.right <= B.right && r.top >= B.top && r.bottom <= B.bottom, auf: [...document.querySelectorAll('.gp-held :is(button, input, h2, p)')].filter(q => q !== k).filter(q => { const s = q.getBoundingClientRect(); return s.width && s.left < r.right && r.left < s.right && s.top < r.bottom && r.top < s.bottom; }).map(q => q.innerText || q.placeholder) }; }"""
        FENSTER = """() => { const d = document.querySelector('dialog[open]'), v = d && d.querySelector('video'), r = v && v.getBoundingClientRect(), q = d && d.getBoundingClientRect(); return d && { titel: d.getAttribute('aria-label'), video: r && [r.left, r.top, r.right, r.bottom].map(Math.round), fenster: [q.left, q.top, q.right, q.bottom].map(Math.round), steuer: v.controls, spuren: v.textTracks.length, quelle: v.getAttribute('src'), an: document.activeElement === v, pause: v.paused, schirm: [innerWidth, innerHeight] }; }"""
        M = seite('ohnefilm', film='window.PLANER_FILM = false;'); ck('film: a site without a film has no button for it', not M.E("!!document.querySelector('[data-tu=film]')") and M.E("!!document.querySelector('.gp-held')")); M.ctx.close()
        for teil, handy in (('kino', False), ('kinohandy', True)):
            M = seite(teil, handy); L = M.E(LAGE); print('  ', teil, json.dumps(L, ensure_ascii=False), flush=True); M.bild('seite'); ck(f'{teil}: „Film ansehen“ in the picture, with its length, large enough for a finger, on nothing else', L['text'] == 'Film ansehen 2:14' and L['oben'] and L['hoch'] >= 44 and L['imBild'] and not L['auf'], json.dumps(L, ensure_ascii=False))
            ck(f'{teil}: nothing of the film is fetched before', not any('schau.mp4' in u for u in M.geholt)); M.tipp(KNOPF); ck(f'{teil}: the window opens', M.bis("document.querySelector('dialog[open] video')", 10)); M.ruhe(1800); F = M.E(FENSTER); print('  ', teil, json.dumps(F, ensure_ascii=False), flush=True); M.bild('film')
            ck(f'{teil}: the film with its keys, its subtitles to choose, whole on the screen', F['steuer'] and F['spuren'] == 1 and F['an'] and F['fenster'][0] >= 0 and F['fenster'][1] >= 0 and F['fenster'][2] <= F['schirm'][0] and F['fenster'][3] <= F['schirm'][1] and abs((F['video'][2] - F['video'][0]) / max(1, F['video'][3] - F['video'][1]) - 16 / 9) < .03, json.dumps(F))
            ck(f'{teil}: ' + ('the small copy on a phone' if handy else 'the large one on a laptop'), F['quelle'] == ('schau/schau.mp4?klein' if handy else 'schau/schau.mp4'), F['quelle'])
            if handy: M.pg.touchscreen.tap(187, 20)
            else: M.pg.keyboard.press('Escape')
            ck(f'{teil}: ' + ('a tap beside it' if handy else 'Esc') + ' closes it', M.bis("!document.querySelector('dialog')", 8)); ck(f'{teil}: one is back at the button', M.E("document.activeElement && document.activeElement.dataset.tu === 'film'")); M.ctx.close()
        # Safari plays a film only from a server that hands out parts of it: from one that does not, the whole film is fetched first
        APFEL = "Object.defineProperty(navigator, 'vendor', { get: () => 'Apple Computer, Inc.' }); { const an = URL.createObjectURL, weg = URL.revokeObjectURL; URL.createObjectURL = b => ((window.GANZ = b.size), an.call(URL, b)); URL.revokeObjectURL = u => ((window.WEG = u), weg.call(URL, u)); }"
        for art in ('ganz', 'teile'):
            M = seite('safari' + art, film=APFEL + f"window.PLANER_FILM = {{ datei: 'schau/{art}.mp4', dauer: 134 }};"); M.tipp(KNOPF); da = M.bis("(document.querySelector('dialog[open] video') || document.body).getAttribute('src')", 10); q = M.E("(document.querySelector('dialog[open] video') || document.body).getAttribute('src')")
            ck(f'Safari, {art}: ' + ('played from what was fetched' if art == 'ganz' else 'played straight from the server'), da and (q.startswith('blob:') if art == 'ganz' else q == 'schau/teile.mp4'), q)
            if art == 'ganz':
                ck('… all of it', M.E("window.GANZ") == 400000, M.E("window.GANZ")); M.pg.keyboard.press('Escape'); ck('… and given back when the window closes', M.bis("!document.querySelector('dialog')", 8) and M.E("window.WEG") == q, M.E("window.WEG"))
            M.ctx.close()
        # … and for somebody who has gardens: a line beside „Was alles geht“
        M = seite('regal'); M.E("async () => { const p = await (await fetch('beispiele/eben.json')).json(); await PLANER_ABLAGE.schreib({ ...p, id: 'schauprobe' }); }"); M.pg.reload(wait_until='load'); ck('regal: the film stands in the line above the examples', M.bis("document.querySelector('.gp-links [data-tu=film]')", 15)); M.ruhe(700); M.bild('seite'); t = M.E("document.querySelector('.gp-links [data-tu=film]').innerText"); ck('regal: with its length', t == 'Film ansehen (2:14)', t); M.ctx.close()
ck('no errors', not errs, errs[:4]); ck.done()
