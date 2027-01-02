# the bars of the garden mode on a phone (gg/gg_daumen.js, shell/css/daumen.css; docs/features/auf-dem-handy.md, rule 20). Falko, 2.1.2027, 11:04: „Die Buttons am Handy sind nämlich sehr klein …“
#   hoch   375 × 664 and 320 × 548 points, held upright with Safari's bars: what one taps is at least 44 points high and wide, nothing sticks out, nothing lies on a button; every tile of
#          „Mehr“ opens what it says; the library opens, folds and lays a garden; back and forward
#   quer   812 × 265 and 667 × 331 points, held across: no bar over the whole width, the same buttons, the windows come from the side, a card is in sight when the library opens
#   voll   the button for the full screen: there when the browser can do it, it tells how it stands, and the garden fills the screen
#   fenster  every window of a tool is a sheet: from below when the phone is held upright, from the side when it is held across; its cross is large and free, the garden stands above it
# (a tablet and a laptop keep their bar: planer_zeigen, planer_pruefer)
#   bash viz3/planer/bauen.sh viz3/dist/planer && bash tools/browser_lock.sh python3 viz3/test/run.py --serve planer_daumen:hoch
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
from planer_seite_hilfe import Mensch
TEILE = lib.parts(['hoch', 'quer', 'voll', 'fenster']); OUT = lib.out('planer_daumen'); ck = lib.Checks('planer_daumen'); errs = []; W = f'http://localhost:{sys.argv[1]}/'
# what one can tap now: too small (a finger's breadth round its middle is its own), out of the picture, or with something else lying on it
ENG = """() => { const L = [], B = innerWidth, H = innerHeight, sieht = e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.opacity !== '0' && r.bottom > 1 && r.right > 1 && r.top < H - 1 && r.left < B - 1; },
    rollt = e => { for (let p = e.parentElement; p && p.id !== 'p-3d'; p = p.parentElement) { const s = getComputedStyle(p); if (/auto|scroll/.test(s.overflowX + s.overflowY) && (p.scrollWidth > p.clientWidth + 1 || p.scrollHeight > p.clientHeight + 1)) return p; } return null; };
  for (const e of document.querySelectorAll('#ggtop button, #gghebel button, #ggbib button, #ggbib input, #ggpop button, #ggpop summary, #ggeig button, #ggzeit button, #gpankunft button')) { if (!sieht(e)) continue;
    const r = (e.type === 'search' ? e.closest('label') : e).getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2, p = rollt(e), t = document.elementFromPoint(Math.min(B - 1, Math.max(0, x)), Math.min(H - 1, Math.max(0, y))), wort = (e.getAttribute('aria-label') || e.innerText || '').trim().slice(0, 26), q = p && p.getBoundingClientRect();
    if (q && (x < q.left || x > q.right || y < q.top || y > q.bottom)) continue; // (rolled out of its list: nobody sees it)
    if (Math.min(r.width, r.height) < 43.5 && ![[0, -21], [0, 21], [-21, 0], [21, 0]].every(([a, b]) => { const t = document.elementFromPoint(x + a, y + b); return t && e.contains(t); }) && !e.matches('.gg-arten-n, .gg-stim-b, summary, .gb-chips .sw, .gg-hc button, .gb-mehr')) L.push('klein: ' + wort + ' ' + Math.round(r.width) + ' × ' + Math.round(r.height));
    if (!p && (r.left < -1 || r.right > B + 1 || r.top < -1 || r.bottom > H + 1)) L.push('ragt hinaus: ' + wort);
    if (t && y > 2 && y < H - 2 && x > 2 && x < B - 2 && !e.contains(t) && !t.contains(e) && !(p && (p.contains(t) || t.closest('header, h4, .gg-popx')))) L.push('verdeckt: ' + wort + ' von ' + ((t.closest('[id]') || {}).id || t.className)); }
  return L.slice(0, 8); }"""
def auf(b, teil, w, h, sonst=''):
    M = Mensch(b, teil, ck, errs, OUT, W, True, device_scale_factor=1); M.ctx.route('**/*', lambda r: r.continue_() if 'localhost' in r.request.url or r.request.url.startswith(('data:', 'blob:')) else r.abort())
    if sonst: M.ctx.add_init_script(sonst)
    M.pg.set_viewport_size({'width': w, 'height': h}); M.pg.goto(W + 'planer/garten.html?beispiel=eben&gg&novoegel', wait_until='commit'); ck(f'{teil}: the garden is there', M.bis("window.PAV_LOADED && window.GG && GG.on", 300)); M.ruhe(1500)
    M.bis("(e => !!e && !e.hidden && e.getClientRects().length > 0)(document.getElementById('gpankunft'))", 30); sauber(M, 'ankunft'); M.E("window.ANKUNFT && ANKUNFT.zu && ANKUNFT.zu(); 0"); M.ruhe(500); return M
def tipp(M, s, ms=500):
    """A finger, where the thing is (the frame loop hardly runs on the machines of GitHub: nobody waits for two pictures alike)."""
    r = M.E(f"(e => {{ if (!e) return null; if (e.closest('#ggpop,#ggbib,#ggeig,#ggzeit')) e.scrollIntoView({{ block: 'nearest', inline: 'nearest' }}); const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2, r.width]; }})([...document.querySelectorAll({json.dumps(s)})].find(e => e.getClientRects().length))")
    if not r or not r[2]: ck(f'there is {s}', False); return
    M.pg.touchscreen.tap(r[0], r[1]); M.ruhe(ms)
def sauber(M, was): M.E("(t => { if (t) t.hidden = true; })(document.getElementById('toast')); 0"); L = M.E(f'({ENG})()'); ck(f'{M.teil}: {was}: large enough, in the picture, nothing on it', not L, L); M.bild(was.replace(' ', '_'))
def mehr(M):
    """„Mehr“, and what its tiles open."""
    tipp(M, '#gghebel [data-gd=mehr]'); ck(f'{M.teil}: „Mehr“ opens', M.bis("GG.fenster === 'mehr' && !document.querySelector('#ggpop').hidden", 20)); sauber(M, 'mehr')
    T = [('[data-gg=listen]', "GG.fenster === 'listen'", '#ggpop .gg-popx', 'plan und kosten'), ('[data-gg=hinweise]', "GG.fenster === 'hinweise'", '#ggpop .gg-popx', ''), ('[data-knopf=jahreszeit]', "(e => !!e && e.getClientRects().length > 0)(document.querySelector('#ggzeit'))", '#ggzeit [data-zu]', 'licht'), ('[data-hilfe]', 'GGZEIG.offen', '#gpzeig .gz-zu', ''), ('[data-w=sonne]', "(e => !!e && e.getClientRects().length > 0)(document.querySelector('.gg-sonne-pan'))", '.gg-sonne-pan .gg-kopf-x', '')]
    for s, da, zu, name in T:
        if not M.E("GG.fenster === 'mehr'"): tipp(M, '#gghebel [data-gd=mehr]')
        tipp(M, '#ggpop ' + s); ck(f'{M.teil}: „Mehr“ → {s}', M.bis(da, 20)); name and sauber(M, name)
        tipp(M, zu); ck(f'{M.teil}: … and its cross closes it', M.bis(f'!({da})', 20))
    tipp(M, '#gghebel [data-gd=mehr]'); tipp(M, '#ggpop [data-nur]'); ck(f'{M.teil}: „Nur der Garten“: the bars are gone', M.bis("document.body.dataset.ggnur === '1'", 20)); M.E('GGNUR.setze(false); 0'); M.ruhe(400)
def bibliothek(M):
    tipp(M, '#gghebel [data-gd=bibliothek]', 1200); ck(f'{M.teil}: the library opens', M.bis("GG.bibliothek.offen && !document.querySelector('#ggbib').classList.contains('zu')", 20)); sauber(M, 'bibliothek')
    for f in ('bauten', 'dinge', 'gaerten'): tipp(M, f'#ggbib [data-fach={f}]', 700); ck(f'{M.teil}: shelf „{f}“', M.bis(f"document.querySelector('#ggbib').dataset.fach === '{f}'", 20))
    tipp(M, '#ggbib [data-fach=bauten]', 700); sauber(M, 'bauten')
with lib.browser() as b:
    if 'hoch' in TEILE:
        M = auf(b, 'hoch', 375, 664); E = M.E; E("GG.ansicht('plan'); 0"); M.ruhe(900); sauber(M, 'plan')
        r = json.loads(E("JSON.stringify([...document.querySelectorAll('#gghebel button')].map(e => [e.innerText.trim(), Math.round(e.getBoundingClientRect().height)]))")); ck('hoch: below stand the views, the library and „Mehr“, each with its word', [q[0] for q in r] == ['Plan', 'Vogelblick', 'Zu Fuß', 'Bibliothek', 'Mehr'] and min(q[1] for q in r) >= 52, r)
        mehr(M); bibliothek(M)
        tipp(M, "#ggbib h5[data-gruppe='Sauna und Baden']", 900); tipp(M, '#ggbib .gg-card', 1500); ck('hoch: something in the hand, and the library has made room', M.bis("GG.armiert && document.querySelector('#ggbib').classList.contains('zu')", 20)); sauber(M, 'in der Hand')
        M.pg.touchscreen.tap(200, 380); ck('hoch: a tap sets it', M.bis("GBAU.state.items.length === 1", 20)); M.ruhe(900); E("GG.arm(null); GG.waehle('bau', GBAU.state.items[0].id); 0"); M.ruhe(900); sauber(M, 'gewählt'); E('GG.waehle(null); 0'); M.ruhe(400)
        t = M.pg.inner_text('#ggtop .gd-name'); ck('hoch: the name says what it costs', '€' in t, t); tipp(M, '#ggtop [data-gg=undo]'); ck('hoch: back', M.bis('GBAU.state.items.length === 0', 20)); tipp(M, '#ggtop [data-gg=redo]'); ck('hoch: … and forward', M.bis('GBAU.state.items.length === 1', 20))
        tipp(M, '#ggtop .gd-name'); ck('hoch: the name opens the drafts', M.bis("GG.fenster === 'entwplus'", 20)); sauber(M, 'entwürfe'); E('GG.zuFenster(); 0')
        tipp(M, '#gghebel [data-v=fuss]', 1500); M.bis("GAME.P.mode === 'walk' && !document.body.dataset.ggFlug", 40); M.ruhe(600); sauber(M, 'zu Fuß'); k = json.loads(E("JSON.stringify((r => [r.left, r.bottom, document.querySelector('#gghebel').getBoundingClientRect().top])(document.getElementById('joy').getBoundingClientRect()))")); ck('hoch: the circle to walk with stands above the bar', k[1] < k[2] and k[0] >= 8, k)
        M.pg.set_viewport_size({'width': 320, 'height': 548}); M.ruhe(900); E("GG.ansicht('plan'); 0"); M.ruhe(900); sauber(M, 'klein'); tipp(M, '#gghebel [data-gd=mehr]'); sauber(M, 'klein mehr'); E('GG.zuFenster(); 0'); M.ctx.close()
    if 'quer' in TEILE:
        M = auf(b, 'quer', 812, 265); E = M.E; E("GG.ansicht('plan'); 0"); M.ruhe(900); sauber(M, 'plan')
        r = json.loads(E("JSON.stringify([...document.querySelectorAll('#ggtop > *, #gghebel')].filter(e => e.getClientRects().length && !e.matches('.gg-sp')).map(e => Math.round(e.getBoundingClientRect().width)))")); ck('quer: no bar over the whole width', max(r) < 812 * 0.56, r)
        mehr(M); bibliothek(M); tipp(M, '#ggbib [data-fach=gaerten]', 900); k = json.loads(E("JSON.stringify((e => e && [e.getBoundingClientRect().top, innerHeight])([...document.querySelectorAll('#ggbib .gg-card')].find(e => e.getClientRects().length)))")); ck('quer: a card is in sight when the library opens', k and k[0] < k[1] - 24, k)
        tipp(M, '#ggbib [data-bib=zu]'); ck('quer: the cross folds it', M.bis("document.querySelector('#ggbib').classList.contains('zu')", 20)); M.pg.set_viewport_size({'width': 667, 'height': 331}); M.ruhe(900); sauber(M, 'kleiner'); tipp(M, '#gghebel [data-v=fuss]', 1500); M.bis("GAME.P.mode === 'walk' && !document.body.dataset.ggFlug", 40); M.ruhe(600); sauber(M, 'zu Fuß')
        k = json.loads(E("JSON.stringify(((a, h) => [a.right, h.left])(document.getElementById('joy').getBoundingClientRect(), document.querySelector('#gghebel').getBoundingClientRect()))")); ck('quer: the circle stands beside the bar, not under it', k[0] < k[1], k); M.ctx.close()
    if 'voll' in TEILE:
        M = auf(b, 'voll', 375, 664); E = M.E; da = E("VOLLBILD.art()"); ck('voll: there is a button for it', bool(da) and E("!!document.querySelector('#ggtop [data-gd=voll]')"), da)
        if da == 'api':
            tipp(M, '#ggtop [data-gd=voll]', 900); ck('voll: a tap fills the screen', M.bis('VOLLBILD.an()', 20)); ck('voll: … and the button says so', M.bis("document.querySelector('#ggtop [data-gd=voll]').getAttribute('aria-pressed') === 'true'", 20)); tipp(M, '#ggtop [data-gd=voll]', 900); ck('voll: another gives it back', M.bis("!VOLLBILD.an() && document.querySelector('#ggtop [data-gd=voll]').getAttribute('aria-pressed') === 'false'", 20))
        M.ctx.close()
    if 'fenster' in TEILE:
        M = auf(b, 'fenster', 375, 664); E = M.E; L = json.loads(E("JSON.stringify(GGORD && Object.entries(GGORD.WERKZEUG).flatMap(([id, w]) => w.still ? [] : w.teile || [id]))")) if E('!!window.GGORD') else ['vorher', 'luftbild', 'jahre', 'gaeste', 'messen', 'sonne', 'zonen', 'pfade', 'miteinander', 'essen', 'tiere', 'aufbau', 'bluete', 'arbeiten', 'ernte', 'wochenende', 'projekte', 'tagebuch', 'pflege', 'versorgung']
        for w, h, wie in ((375, 664, 'hoch'), (812, 265, 'quer')):
            M.pg.set_viewport_size({'width': w, 'height': h}); M.ruhe(800); krumm = {}
            for id in L:
                if id in ('entwurf', 'rundgang', 'verweilen', 'musik', 'tagebuch'): continue
                E(f"GG.ansichtNow() === 'vogel' || GG.ansicht('vogel'); GG.tue({json.dumps(id)}); 0"); M.ruhe(1300); M.bild(f'{wie}_{id}')
                r = json.loads(E("""JSON.stringify((k => { if (!k) return null; const r = k.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, t = document.elementFromPoint(x, y), f = k.closest('.gg-fenster,#p-3d>*').getBoundingClientRect(); return { kreuz: [Math.round(r.width), Math.round(r.height)], frei: k.contains(t), auf: t && ((t.closest('[id]') || {}).id || t.className), rand: [f.left, f.top, innerWidth - f.right, innerHeight - f.bottom].map(Math.round) }; })([...document.querySelectorAll('#p-3d .gg-kopf-x, #p-3d .gg-tb-x, #p-3d .gg-fenster:not([hidden]) header .gg-sq')].filter(e => e.getClientRects().length).pop()))"""))
                if r and (min(r['kreuz']) < 44 or not r['frei'] or min(r['rand']) < -1): krumm[id] = r
                E("GG.zuFenster(); for (let i = 0; i < 5 && GGFENSTER.offen().length; i++) GGFENSTER.esc(); for (const w of GG.gemeldet) if (w.offen && w.offen()) w.zu(); [...document.querySelectorAll('#ggwerk button')].forEach(b => b.click()); 0"); M.ruhe(400)
            ck(f'fenster {wie}: each has a large cross that is free, and stays in the picture', not krumm, json.dumps(krumm, ensure_ascii=False)[:1500])
        M.ctx.close()
ck('no errors', not errs, errs[:4]); ck.done()
