# the show while a garden loads (planer/schau.js; docs/planer/tempo.md, „Der Ladebildschirm“), as somebody sees it who waits:
#   laptop   one's own plot rises as a model, the sentence of the scene stands below it and changes in time with the picture; a click in the grass makes a flower, pulling turns the plot;
#            when the garden is there the show goes, at once and without a trace; the next garden begins with the next scene and a greeting
#   handy    the sentence at the top, the photos below, nothing covers anything; the hints speak of fingers
#   ruhig    who wants no moving pictures sees the plan as before; a scene that fails does not keep the garden away
# (the model and the programme in numbers: unit/planer_schau.test.mjs)        bash viz3/planer/bauen.sh viz3/dist/planer && bash tools/browser_lock.sh python3 viz3/test/run.py --serve planer_schau:laptop
import json, os, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
from planer_seite_hilfe import Mensch
TEILE = lib.parts(['laptop', 'handy', 'ruhig'])
OUT = lib.out('planer_schau'); ck = lib.Checks('planer_schau'); errs = []; W = f'http://localhost:{sys.argv[1]}/'
# what one can read: the sentence that is to be seen, where it stands, what lies on it; the canvas and the strip of photos
SICHT = """() => { const L = [...document.querySelectorAll('.ls-karte p')].filter(p => +getComputedStyle(p).opacity > .9), k = document.querySelector('.ls-karte').getBoundingClientRect(), w = document.getElementById('lb-wahl'), v = w && w.getBoundingClientRect(), p = L[0], r = p && p.firstChild.getBoundingClientRect(), o = r && document.elementsFromPoint(r.left + r.width / 2, r.top + r.height / 2);
  return { satz: L.map(p => p.firstChild.innerText), wo: L.map(p => (p.querySelector('small') || {}).innerText || ''), passt: !p || (p.scrollWidth <= p.clientWidth + 1 && r.top >= k.top && [...p.children].every(e => e.getBoundingClientRect().bottom <= k.bottom)), karte: [k.left, k.top, k.right, k.bottom].map(Math.round), wahl: v && [v.left, v.top, v.right, v.bottom].map(Math.round), fenster: [innerWidth, innerHeight], leinwand: !!document.querySelector('#lb-schau.da') }; }"""
STAND = "SCHAU.stand()"
def auf(b, teil, wo, handy=False, mehr='&neu&schau', halten=True, **k):
    M = Mensch(b, teil, ck, errs, OUT, W, handy, **({'device_scale_factor': 1} if handy else {}), **k); M.tor = []; M.zu = halten
    def weg(r):
        u = r.request.url
        if not ('localhost' in u or u.startswith(('data:', 'blob:'))): return r.abort()
        if M.zu and '/planer/garten-' in u and u.split('?')[0].endswith('.js'): M.tor.append(r); return
        r.continue_()
    M.ctx.route('**/*', weg); M.pg.goto(W + f'planer/garten.html?beispiel={wo}{mehr}', wait_until='commit'); return M
def los(M):
    M.zu = False
    for r in M.tor: r.continue_()
    M.tor.clear()
def liest(M, satz, s=30): return M.bis(f"[...document.querySelectorAll('.ls-karte p')].some(p => +getComputedStyle(p).opacity > .9 && p.innerText.includes({json.dumps(satz)}))", s)
with lib.browser() as b:
    if 'laptop' in TEILE:
        M = auf(b, 'laptop', 'l-form'); E = M.E; ck('the show plays while the garden loads', M.bis("document.querySelector('#lb-schau.da')", 40)); ck('it begins with one\'s own plot', liest(M, 'Das ist dein Grundstück.', 5)); M.ruhe(700); M.bild('plan')
        ck('what stands there today rises', liest(M, 'Was heute schon dasteht', 12)); M.ruhe(1500); S = E(SICHT); print('  ', json.dumps(S, ensure_ascii=False), flush=True); M.bild('heute'); ck('one sentence at a time, whole, beside the photos', len(S['satz']) == 1 and S['passt'] and S['karte'][0] > S['wahl'][2] and S['karte'][3] <= S['fenster'][1], json.dumps(S, ensure_ascii=False))
        Z = E(STAND); print('  ', json.dumps(Z), flush=True); ck('it is drawn, many times a second or as often as the machine can', Z['bilder'] > 12 and Z['zeit'] > 3000, json.dumps(Z))
        # a click where the mole will come out later: a free place
        ck('the hand comes with an apple tree', liest(M, 'Ein Apfelbaum?', 12)); M.ruhe(2600); Z = E(STAND); M.bild('baum'); R = E("(() => { const r = document.getElementById('lb-schau').getBoundingClientRect(); return [r.left, r.top]; })()"); x, y = R[0] + Z['wo'][0], R[1] + Z['wo'][1]
        for dx in (0, 34, -30): M.pg.mouse.click(x + dx, y - abs(dx) / 3); M.ruhe(150)
        M.ruhe(700); Z2 = E(STAND); ck('a click in the grass makes a flower', Z2['blumen'] >= 2, json.dumps(Z2)); M.bild('blumen')
        M.pg.mouse.move(x, y); M.pg.mouse.down(); M.pg.mouse.move(x + 90, y, steps=6); M.pg.mouse.up(); M.ruhe(500); Z3 = E(STAND); ck('pulling turns the plot', abs(Z3['gedreht'] - Z2['gedreht']) > 0.25 and Z3['blumen'] == Z2['blumen'], json.dumps(Z3))
        ck('the next scene, the next sentence', liest(M, 'Ein Weg?', 12)); i = E("Math.floor(+localStorage.getItem('gp-schau-v1') || 0)")
        # the garden comes
        los(M); t0 = time.time(); ck('the garden is there', M.bis("window.PAV_LOADED && document.body.dataset.gg === '1'", 300)); print('   garden after', round(time.time() - t0), 's', flush=True); ck('the show has gone without a trace', M.bis("!document.getElementById('lb-schau') && !document.querySelector('.ls-karte') && document.getElementById('ladebild').hidden", 20)); M.ruhe(600); M.bild('garten')
        n = E("+localStorage.getItem('gp-schau-v1')"); ck('it remembers how far one has got', i == 0 and 2 <= n <= 7, f'{i} {n}')
        # … and once more: where one left off
        M.zu = True; M.E('window.__alt = 1'); M.pg.reload(wait_until='commit'); M.bis("!window.__alt && document.querySelector('#lb-schau.da')", 60); ck('who comes back is greeted', liest(M, 'Schön, dass du wieder da bist.', 6)); s = E("SCHAU_SZENEN[+localStorage.getItem('gp-schau-v1')].split(/[?:]/)[0]"); ck('and sees the next scene', liest(M, s, 14), s); M.ruhe(1500); M.bild('wieder'); los(M); M.ctx.close()
    if 'handy' in TEILE:
        M = auf(b, 'handy', 'schrebergarten', True); E = M.E; ck('the show plays on a phone', M.bis("document.querySelector('#lb-schau.da')", 60)); ck('the plot rises', liest(M, 'Was heute schon dasteht', 14)); M.ruhe(1300); S = E(SICHT); print('  ', json.dumps(S, ensure_ascii=False), flush=True); M.bild('heute')
        ck('the sentence at the top, the photos below, the model between them', S['passt'] and S['karte'][1] >= 0 and S['karte'][3] < S['fenster'][1] * .25 and S['wahl'][1] - S['karte'][3] > 220 and S['wahl'][3] <= S['fenster'][1], json.dumps(S, ensure_ascii=False)); ck('it speaks of fingers', 'Tipp ruhig' in S['wo'][0], json.dumps(S['wo'], ensure_ascii=False))
        # every sentence fits, each as long as it stands there
        eng = E("""() => { const K = document.querySelector('.ls-karte'), k = K.getBoundingClientRect(); return [...K.children].filter(p => { const L = [...p.children].map(e => e.getBoundingClientRect()); return Math.max(...L.map(r => r.bottom)) - Math.min(...L.map(r => r.top)) > k.height - 8 || L.some(r => r.width > k.width - 24); }).map(p => p.innerText); }"""); ck('every sentence has room', not eng, json.dumps(eng, ensure_ascii=False))
        ck('the tree is set down', liest(M, 'Ein Apfelbaum?', 12)); M.ruhe(2600); M.bild('baum'); Z = E(STAND); M.pg.touchscreen.tap(Z['wo'][0], Z['wo'][1] + E("document.getElementById('lb-schau').getBoundingClientRect().top")); M.ruhe(800); ck('a finger makes a flower as well', E(STAND)['blumen'] == 1); los(M); M.ctx.close()
    if 'ruhig' in TEILE:
        M = auf(b, 'ruhig', 'eben', mehr='&neu', reduced_motion='reduce'); ck('who wants no moving pictures sees the plan', M.bis("document.querySelector('#ladebild > img')", 40) and not M.E("!!document.getElementById('lb-schau')")); M.ruhe(800); M.bild('plan'); los(M); M.ctx.close()
        # the program of the show does not come: the garden comes all the same
        M = auf(b, 'ohne', 'eben', halten=False); M.ctx.route('**/lazy/schau-*.js', lambda r: r.abort()); M.pg.reload(wait_until='commit'); ck('without its program the garden opens all the same', M.bis("window.PAV_LOADED && document.body.dataset.gg === '1'", 300) and not M.E("!!document.querySelector('dialog[open]')")); M.ctx.close(); errs[:] = [e for e in errs if 'schau-' not in str(e)]
ck('no errors', not errs, errs[:4]); ck.done()
