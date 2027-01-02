# „So geht's“ (src/grund/zeigen/, docs/planer/zeigen.md) as somebody uses it who sees the garden for the first time
#   laptop   the one hint on the first card (a small picture with a play sign), „?“, „Werkzeuge“ and the search all lead there; no clip is fetched before; each of the fourteen cards, and where „Ausprobieren“ leads; the keys; Esc
#   handy    the same on a phone, where the window fills the screen and the words are those for a finger
#   sparsam  somebody who wants nothing that moves, or saves data: pictures, and a key that starts the clip
#   englisch the window in English, no German word left
#   falko    the same window in his own garden: the clips come from …/planer/, „Film und Übungen“ stands beside the keys
#   bash viz3/planer/bauen.sh viz3/dist/planer && bash tools/browser_lock.sh python3 viz3/test/run.py --serve planer_zeigen:laptop
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
from planer_seite_hilfe import Mensch
TEILE = lib.parts(['laptop', 'handy', 'sparsam', 'englisch', 'falko'])
OUT = lib.out('planer_zeigen'); ck = lib.Checks('planer_zeigen'); errs = []; W = f'http://localhost:{sys.argv[1]}/'
j = lambda v: json.dumps(v, ensure_ascii=False)
FILM = os.path.exists(os.path.join(lib.ROOT, 'viz3/planer/schau/pflock/pflock.mp4'))
# the window: on top, all of it in the picture, what its card says, and whether all of a card is to be seen without scrolling
STAND = """() => { const w = document.querySelector('#gpzeig .gz-k'); if (!w || !GGZEIG.offen) return { offen: false }; const r = w.getBoundingClientRect(), k = w.querySelector('.gz-karte'), t = s => { const e = w.querySelector(s); return e ? e.innerText.trim() : ''; }, mitte = document.elementFromPoint(r.left + r.width / 2, r.top + 30);
  const los = w.querySelector('[data-zeig=los]'), L = los && los.getBoundingClientRect(), v = w.querySelector('video'), b = w.querySelector('.gz-bild img');
  return { offen: true, oben: w.contains(mitte), rect: [r.left, r.top, r.right, r.bottom].map(Math.round), id: GGZEIG.S.id, seite: GGZEIG.S.seite, zahl: w.querySelectorAll('.gz-liste button').length, wozu: t('h4'), wie: t('.gz-karte p'), haende: [...w.querySelectorAll('.gz-hand span')].map(e => e.innerText),
    los: L ? [Math.round(L.top), Math.round(L.bottom)] : null, bild: !!b && b.complete && b.naturalWidth > 0, video: v ? [!v.hidden, v.paused, Math.round(v.currentTime * 10) / 10, v.classList.contains('an'), (v.currentSrc || '').slice(0, 5)] : null, spiel: (e => !!e && !e.hidden)(w.querySelector('.gz-spiel')), rollt: !!k && k.scrollHeight > k.clientHeight + 1 }; }"""
# the line at the place itself, what the ring goes round, and the buttons the line lies on (on a phone there is no free place for it: there it may lie on the shelf)
DORT = """() => { const z = document.querySelector('.gz-zettel'), r = document.querySelector('.gz-ring'), unter = new Set(); if (!z) return null; const q = z.getBoundingClientRect(), k = r && !r.hidden ? r.getBoundingClientRect() : null, in1 = b => b.left >= -8 && b.top >= -8 && b.right <= innerWidth + 8 && b.bottom <= innerHeight + 8, auf = b => !(q.right <= b.left || q.left >= b.right || q.bottom <= b.top || q.top >= b.bottom);
  for (let i = 0; i <= 24; i++) for (let k = 0; k <= 4; k++) for (const e of document.elementsFromPoint(q.left + 2 + (q.width - 4) * i / 24, q.top + 2 + (q.height - 4) * k / 4)) { const b = !z.contains(e) && e.closest('button,a,input,[role=button],#ggpop'); if (b) unter.add((b.id || b.className || b.innerText).toString().slice(0, 40)); }
  return { text: z.querySelector('p').innerText, drin: in1(q), ring: k ? [k.left, k.top, k.width, k.height].map(Math.round) : null, ringDrin: !k || in1(k), deckt: !!k && auf(k), unter: [...unter] }; }"""
# what each „Ausprobieren“ has to have opened
HIN = {'umsehen': "GG.ansichtNow() === 'vogel'", 'gehen': "GG.ansichtNow() === 'fuss'", 'heute': "document.getElementById('ggbib').dataset.fach === 'heute' && !document.getElementById('ggbib').classList.contains('zu')", 'gaerten': "document.getElementById('ggbib').dataset.fach === 'gaerten' && !document.getElementById('ggbib').classList.contains('zu')", 'umstellen': "GBAU.state.items.length ? GG.ansichtNow() === 'vogel' : document.getElementById('ggbib').dataset.fach === 'dinge'",
       'setzen': "document.activeElement && !!document.activeElement.closest('#ggbib') && document.activeElement.tagName === 'INPUT'", 'zeichnen': "document.getElementById('ggbib').dataset.fach === 'wege' && !document.getElementById('ggbib').classList.contains('zu')",
       'bild': "GG.gemeldet.some(m => m.id === 'gpideen' && m.offen())", 'licht': "!!document.querySelector('#ggzeit') && document.querySelector('#ggzeit').getClientRects().length > 0", 'ernte': "GGFENSTER.offen().some(w => w.platz === 'unten')", 'bauen': "GBAU.state.items.length ? GG.ansichtNow() === 'vogel' : document.getElementById('ggbib').dataset.fach === 'bauten'",
       'plan': "!document.getElementById('ggpop').hidden && document.getElementById('ggpop').dataset.k === 'listen'", 'pfloecke': "!document.getElementById('ggpop').hidden && document.getElementById('ggpop').dataset.k === 'listen'", 'behalten': "!document.getElementById('ggpop').hidden && document.getElementById('ggpop').dataset.k === 'entwplus'"}


def auf(b, teil, wo, handy=False, frage='', **kw):
    M = Mensch(b, teil, ck, errs, OUT, W, handy, **({'device_scale_factor': 1} if handy else {}), **kw); M.ctx.route('**/*', lambda r: r.continue_() if 'localhost' in r.request.url or r.request.url.startswith(('data:', 'blob:')) else r.abort())
    M.geholt = []; M.pg.on('request', lambda r: '/zeigen/' in r.url and M.geholt.append(r.url.split('/zeigen/')[1])); M.pg.goto(W + 'planer/garten.html?beispiel=' + wo + frage, wait_until='commit'); return M
def steht(M): return M.bis("window.PAV_LOADED && document.body.dataset.gg === '1' && window.GGZEIG && window.GG && GG.on", 300)


def karten(M, handy, alle=True):
    """every card: what it says, its clip, where it leads"""
    E = M.E; IDS = E("[...document.querySelectorAll('#gpzeig .gz-liste button')].map(b => b.dataset.zeig.split(':')[1])"); ck(f'{M.teil}: fourteen cards', len(IDS) == 14, j(IDS)); H = 812 if handy else 631; schlecht, tot, dort = [], [], []
    for id in IDS:
        if not E('GGZEIG.offen'): E(f"GGZEIG.auf('{id}'); 0")
        M.tipp(f'#gpzeig [data-zeig="karte:{id}"]'); M.bis("(v => !v || v.classList.contains('an') || !v.canPlayType('video/mp4; codecs=\"avc1.640028\"'))(document.querySelector('#gpzeig video:not([hidden])'))", 12); M.ruhe(900 if handy else 400); S = E(STAND); M.bild('karte_' + id)
        if S['id'] != id or not S['wozu'] or not S['wie'] or not S['bild'] or S['rollt'] or not (0 < S['los'][0] and S['los'][1] <= H): schlecht.append([id, S])
        if handy and ('klick' in S['wie'].lower() or 'Maus' in S['wie']) and id != 'bauen': schlecht.append([id, 'speaks of a mouse', S['wie']])
        if not alle: continue
        M.tipp('#gpzeig [data-zeig="los"]'); da = M.bis(HIN[id], 20); M.ruhe(1500 if handy else 900); D = E(DORT); M.bild('dort_' + id)
        if not da or E('GGZEIG.offen'): tot.append(id)
        if not D or not D['drin'] or not D['ringDrin'] or D['deckt'] or (D['unter'] and not handy): dort.append([id, D])
        # (back to the bird's view with nothing open)
        E("(() => { GGZEIG.zettelWeg(); for (let i = 0; i < 6 && GGFENSTER.offen().length; i++) GGFENSTER.esc(); GG.ansicht('vogel'); })()"); M.ruhe(700)
    ck(f'{M.teil}: each has its picture, says what for and how, and its buttons are in sight without scrolling', not schlecht, j(schlecht)[:900])
    if alle: ck(f'{M.teil}: „Ausprobieren“ leads to the place', not tot, j(tot)); ck(f'{M.teil}: a line says what to do there, and covers neither what it speaks of nor a button', not dort, j(dort)[:900])


with lib.browser() as b:
    if 'laptop' in TEILE:
        M = auf(b, 'laptop', 'eben'); E = M.E; ck('the garden is there', steht(M)); M.bis('window.ANKUNFT && ANKUNFT.offen', 60); M.ruhe(1200); M.bild('ankunft')
        ck('before somebody asks there is the one picture on the first card, no clip', set(M.geholt) == {'umsehen.webp'}, j(M.geholt[:5])); M.tipp('#gpankunft [data-an=zeigen]'); ck('the first card has one hint, and it leads to „So geht’s“', M.bis('GGZEIG.offen', 20)); M.ruhe(1500); S = E(STAND); print('  ', j(S), flush=True); M.bild('fenster')
        ck('it lies on top and all of it in the window', S['oben'] and S['rect'][0] >= 0 and S['rect'][1] >= 0 and S['rect'][2] <= 1280 and S['rect'][3] <= 631, j(S['rect'])); ck('it begins with looking round', S['id'] == 'umsehen' and S['zahl'] == 14, j([S['id'], S['zahl']]))
        ck('only pictures and the one clip are fetched', sum(q.endswith('.mp4') for q in M.geholt) <= 1, j(M.geholt)); M.pg.keyboard.press('Escape'); M.ruhe(900); ck('Esc closes it, the first card is there again', not E('GGZEIG.offen') and E("ANKUNFT.offen && document.getElementById('gpankunft').style.visibility === ''"))
        M.tipp('#gpankunft [data-an=selbst]'); M.ruhe(600); M.tipp('#gghebel [data-hilfe]'); ck('„?“ opens it', M.bis('GGZEIG.offen', 20)); karten(M, False)
        # (the garden of this address is not on the shelf of „Meine Gärten“, so there is nothing to share: who asks is noted. The window itself: planer_teilen_3d.py)
        E("window.PLANER_TEILEN = () => (window.__geteilt = 1); GGZEIG.probiere('behalten'); 0"); M.ruhe(800); M.tipp('#ggpop [data-akt=teilen]'); ck('what the ring goes round is what the line speaks of: a click shares the garden', M.bis('window.__geteilt === 1', 10)); E("GGZEIG.zettelWeg(); GG.zuFenster(); 0"); M.ruhe(500)
        M.tipp('#gghebel [data-hilfe]'); M.bis('GGZEIG.offen', 20); M.tipp('#gpzeig [data-zeig="seite:tasten"]'); M.ruhe(500); T = E("[...document.querySelectorAll('#gpzeig dt')].map(e => e.innerText)"); M.bild('tasten'); ck('the keys and gestures of the view stand under the second heading', len(T) >= 5 and 'Verschieben' in T, j(T))
        M.pg.keyboard.press('Escape'); M.ruhe(300); M.pg.keyboard.press('?'); ck('the key ? opens it too', M.bis('GGZEIG.offen', 10)); M.pg.keyboard.press('Escape'); M.ruhe(300)
        M.tipp('#ggtop [data-gg=werkzeuge]'); M.ruhe(900); M.bild('werkzeuge'); M.tipp('#ggpop [data-akt=hilfe]'); ck('„Werkzeuge“ leads there', M.bis('GGZEIG.offen', 10)); M.pg.keyboard.press('Escape'); M.ctx.close()
    if 'handy' in TEILE:
        M = auf(b, 'handy', 'hang', True, viewport={'width': 375, 'height': 812}); E = M.E; ck('the garden is there', steht(M)); M.bis('window.ANKUNFT && ANKUNFT.offen', 60); M.ruhe(1200); M.bild('ankunft'); M.tipp('#gpankunft [data-an=zeigen]'); ck('the hint leads to „So geht’s“', M.bis('GGZEIG.offen', 20)); M.ruhe(1500)
        S = E(STAND); print('  ', j(S), flush=True); M.bis("!document.querySelector('#gpzeig .gz-k').getAnimations().length", 20); S = E(STAND); ck('it fills the screen', S['rect'][0] == 0 and S['rect'][1] == 0 and S['rect'][2] == 375, j(S['rect'])); karten(M, True)
        E('GGZEIG.auf(); 0'); M.tipp('#gpzeig [data-zeig="seite:tasten"]'); M.ruhe(500); M.bild('gesten'); ck('the gestures stand under the second heading', E("document.querySelectorAll('#gpzeig dt').length") >= 4); M.ctx.close()
    if 'sparsam' in TEILE:
        M = auf(b, 'sparsam', 'eben', reduced_motion='reduce'); E = M.E; ck('the garden is there', steht(M)); E("GGZEIG.auf('gaerten'); 0"); M.ruhe(1500); S = E(STAND); M.bild('ruhig')
        ck('who wants nothing that moves sees the picture and a key, no clip is fetched', S['bild'] and S['spiel'] and not any(q.endswith('.mp4') for q in M.geholt), j([S['spiel'], M.geholt])); M.tipp('#gpzeig [data-zeig="spiel"]'); M.ruhe(1500); ck('the key fetches it', 'gaerten.mp4' in M.geholt, j(M.geholt)); M.ctx.close()
    if 'englisch' in TEILE:
        M = auf(b, 'englisch', 'eben', frage='&sprache=en'); E = M.E; ck('the garden is there', steht(M)); E("GGZEIG.auf(); 0"); M.ruhe(1500); DE = []
        for id in E("[...document.querySelectorAll('#gpzeig .gz-liste button')].map(b => b.dataset.zeig.split(':')[1])"):
            M.tipp(f'#gpzeig [data-zeig="karte:{id}"]'); M.ruhe(350); t = M.pg.inner_text('#gpzeig .gz-karte'); DE += [[id, w] for w in (' der ', ' und ', ' dein', 'klicken', 'Garten ', ' den ', ' die ') if w in t]
        M.bild('fenster'); t = M.pg.inner_text('#gpzeig'); ck('the window speaks English', not DE and 'How it works' in t and 'Try it' in t, j([DE, t[:300]])); M.ctx.close()
    if 'falko' in TEILE:
        # (as the other tests open it: nothing greets a driver there)
        M = Mensch.__new__(Mensch); M.handy, M.teil, M.n, M.ck, M.errs, M.OUT, M.W, M.geholt = False, 'falko', 0, ck, errs, OUT, W, []; M.ctx = b.new_context(viewport={'width': 1280, 'height': 631}, locale='de-DE'); lib.preset(M.ctx); M.pg = M.ctx.new_page(); M.pg.set_default_timeout(150000); E = M.E = M.pg.evaluate
        M.pg.on('request', lambda r: '/zeigen/' in r.url and M.geholt.append(r.url)); M.pg.on('pageerror', lambda e: errs.append('PAGEERR falko ' + str(e)[:300])); lib.garten(M.pg, sys.argv[1], '?gg&nogeo=1', freeze=False); E("KERN.scenario('gartenbau').run(); 0"); ck('his garden is there', steht(M)); M.ruhe(2500)
        M.tipp('#gghebel [data-hilfe]'); ck('„?“ opens it', M.bis('GGZEIG.offen', 30)); M.ruhe(1500); S = E(STAND); print('  ', j(S), flush=True); M.bild('fenster'); ck('the pictures come from …/planer/zeigen/', S['bild'] and M.geholt and all('/planer/zeigen/' in q for q in M.geholt), j(M.geholt[:4]))
        ck('his own introduction is still one click away', E("!!document.querySelector('#gpzeig [data-zeig=einf]')")); karten(M, False); M.ctx.close()
ck('no errors', not [e for e in errs if FILM or 'schau/pflock' not in e], errs[:4]); ck.done()
