# the first moment in a garden (planer/laden_wahl.js, src/grund/pruefer/ankunft.js; docs/planer/tempo.md), as somebody sees it who opens one for the first time:
#   laptop   while it loads the plan of the plot stands beside the gardens to begin with, one is marked; then no window before the garden, a card below it offers the marked one, one click
#            and it lies there; opened again nothing greets any more
#   handy    the photos below the plan, none marked: the card offers what suits the plot best, the library stays out of the way; „Etwas stimmt nicht“ leads to what stands there today
# (who has begun by himself is not interrupted: planer_pruefer.py)
#   bash viz3/planer/bauen.sh viz3/dist/planer && bash tools/browser_lock.sh python3 viz3/test/run.py --serve planer_ankunft:laptop
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
from planer_seite_hilfe import Mensch
TEILE = lib.parts(['laptop', 'handy'])
OUT = lib.out('planer_ankunft'); ck = lib.Checks('planer_ankunft'); errs = []; W = f'http://localhost:{sys.argv[1]}/'
# where the border and its plan stand in the drawing, and what covers it
PLAN = """() => { const K = document.getElementById('ladebild').querySelector(':scope > img').getBoundingClientRect(), w = document.getElementById('lb-wahl').getBoundingClientRect(), u = document.querySelector('.lb-unten').getBoundingClientRect();
  return { bild: [K.left, K.top, K.right, K.bottom].map(Math.round), wahl: [w.left, w.top, w.right, w.bottom].map(Math.round), unten: [u.left, u.top, u.right, u.bottom].map(Math.round), fenster: [innerWidth, innerHeight], zahl: document.querySelectorAll('#lb-wahl button').length, fotos: Math.round(Math.max(...[...document.querySelectorAll('#lb-wahl button')].map(b => b.getBoundingClientRect().bottom))) }; }"""
# the card: all of it in the window and on top, and no button of the planner under it
KARTE = """() => { const k = document.getElementById('gpankunft'), r = k.getBoundingClientRect(), da = [], unter = new Set();
  for (let i = 0; i <= 12; i++) for (let j = 0; j <= 6; j++) { const x = r.left + 3 + (r.width - 6) * i / 12, y = r.top + 3 + (r.height - 6) * j / 6, L = document.elementsFromPoint(x, y); da.push(k.contains(L[0]) || (i % 12 === 0 && j % 6 === 0));
    for (const e of L) if (!k.contains(e)) { const b = e.closest('button,a,input,[role=button]'); if (b && getComputedStyle(b).visibility !== 'hidden') unter.add((b.id || b.className || b.innerText).toString().slice(0, 40)); } }
  return { drin: r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight, oben: da.every(Boolean), unter: [...unter], rect: [r.left, r.top, r.right, r.bottom].map(Math.round) }; }"""
def auf(b, teil, wo, handy=False):
    M = Mensch(b, teil, ck, errs, OUT, W, handy, **({'device_scale_factor': 1} if handy else {})); M.ctx.route('**/*', lambda r: r.continue_() if 'localhost' in r.request.url or r.request.url.startswith(('data:', 'blob:')) else r.abort())
    M.pg.goto(W + 'planer/garten.html?beispiel=' + wo, wait_until='commit'); return M
def steht(M): return M.bis("window.PAV_LOADED && document.body.dataset.gg === '1' && window.ANKUNFT && window.ENTEIN", 300)
def liegt(M, was='ENTEIN.stand.gezeigt'): return M.bis(f"{was} && !ENTEIN.stand.wird && !GGIDEEN.laeuft && GBAU.state.items.length > 8", 480)
with lib.browser() as b:
    if 'laptop' in TEILE:
        M = auf(b, 'laptop', 'eben'); E = M.E; M.pg.wait_for_selector('#lb-wahl button'); M.ruhe(600); P = E(PLAN); print('  ', json.dumps(P), flush=True); M.bild('laedt')
        ck('while it loads there is something to choose from, in the place of the library', P['zahl'] == 15 and P['wahl'][0] == 12 and P['wahl'][2] == 332 and P['wahl'][3] <= P['fenster'][1], json.dumps(P))
        ck('… and the sentence about the loading stands beside it', P['unten'][0] > P['wahl'][2], json.dumps(P))
        M.tipp('#lb-wahl [data-id=rosengarten]'); ck('one click marks a garden', M.bis("PLANER_WAHL === 'rosengarten' && document.querySelector('#lb-wahl [data-id=rosengarten]').getAttribute('aria-pressed') === 'true' && document.querySelector('#lb-wahl p').innerText === 'Rosengarten ist vorgemerkt.'", 60)); M.bild('vorgemerkt')
        ck('the garden is there', steht(M)); ck('and a card below it, no window before it', M.bis('ANKUNFT.offen', 60) and not E('!!GGNEU.offen')); M.ruhe(1200); M.bild('da'); K = E(KARTE)
        ck('the card is in the window, on top, and lies on no button', K['drin'] and K['oben'] and not K['unter'], json.dumps(K)); t = M.pg.inner_text('#gpankunft'); ck('it offers what was marked', 'Rosengarten zeigen' in t and 'wie er heute ist' in t or 'heute aus' in t and 'Rosengarten zeigen' in t, t)
        M.tipp('#gpankunft [data-an=vorschlag]'); ck('one click, and it lies there', liegt(M, "ENTEIN.stand.gezeigt === 'rosengarten'"), str(E('ENTEIN.stand.gezeigt'))); ck('the card has gone', not E('ANKUNFT.offen')); M.ruhe(2500); M.bild('liegt')
        M.E('window.__alt = 1'); M.pg.reload(wait_until='commit'); M.bis("!window.__alt && document.getElementById('ladebild')", 60); M.ruhe(1500); ck('opened again there is nothing to choose while it loads', not E("!!document.getElementById('lb-wahl')"))
        steht(M); M.ruhe(6000); ck('… and nothing greets', not E('ANKUNFT.offen || !!GGNEU.offen')); M.ctx.close()
    if 'handy' in TEILE:
        M = auf(b, 'handy', 'hang', True); E = M.E; M.pg.wait_for_selector('#lb-wahl button'); M.ruhe(600); P = E(PLAN); print('  ', json.dumps(P), flush=True); M.bild('laedt')
        ck('on a phone the photos stand below the plan, and the bar below the photos', P['wahl'][0] == 0 and P['wahl'][2] == P['fenster'][0] and P['bild'][3] <= P['wahl'][1] + 24 and P['fotos'] <= P['unten'][1], json.dumps(P))
        ck('the garden is there', steht(M)); ck('and the card', M.bis('ANKUNFT.offen', 60) and not E('!!GGNEU.offen')); M.ruhe(1200); M.bild('da'); K = E(KARTE)
        ck('the card is in the window, on top, and lies on no button', K['drin'] and K['oben'] and not K['unter'], json.dumps(K)); t = M.pg.inner_text('#gpankunft'); ck('it speaks of fingers and offers a suggestion', 'Zeig mir einen Vorschlag' in t and 'Finger' in t, t)
        M.tipp('#gpankunft [data-an=heute]'); ck('what is wrong is put right among the things of today', M.bis("!ANKUNFT.offen && !document.getElementById('ggbib').classList.contains('zu') && document.getElementById('ggbib').dataset.fach === 'heute'", 30)); M.ruhe(900); M.bild('heute')
        M.tipp('#ggbib [data-bib=zu]'); M.ruhe(400); E('ANKUNFT.zeige(); 0'); M.tipp('#gpankunft [data-an=vorschlag]'); M.ruhe(400); ck('while it rises the library stays out of the way', E("document.getElementById('ggbib').classList.contains('zu')"))
        ck('the suggestion lies there', liegt(M), str(E('ENTEIN.stand.gezeigt'))); ck('it is the first of the shelf', E('ENTEIN.stand.gezeigt === ENTEIN.stand.plaetze[0]')); M.ruhe(2500); M.bild('liegt'); M.ctx.close()
ck('no errors', not errs, errs[:4]); ck.done()
