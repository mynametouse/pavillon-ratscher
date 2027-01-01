# Garten gestalten, clear and light menus (docs/features/garten-klar.md; Falko, 15.12.2026: „super einfach und effizient zu steuern und
# übersichtlich … auch in der Menüführung ohne überladen zu wirken“). Two parts:
#   garten_klar:bilder   the survey – pictures of the whole workplace on tier „mittel“ at 1280 × 760 and 1536 × 864 (the empty workplace,
#                        every shelf, the properties of a house, a lean-to, a fence, a pond, a plant, a building, a small thing and a
#                        tree of today, the pavilion, every view, the small windows) and a count of what is on screen at once
#                        (buttons, fields, lines of text, words, the panels' area) → out/garten_klar/zaehlung.json
#   garten_klar          the checks – an upper bound of what is visible, every function still reachable, fold-outs remember, the „?“ of
#                        every view, the panels cover no more of the picture than before
#   natur-ordnung (23.12.2026; Falko, 22.12.: „versuche aber das Spiel nicht zu überladen“; with V23 two hundred cards, nine buttons and a dozen sections come): the
#   bounds are tighter than before – eight shelves in one row, the groups of a long one as tiles that are all in sight, one window „Werkzeuge“ for the buttons and
#   tools of the modules, the folded sections of the properties two beside each other. What was reachable stays reachable; the ways changed are named below.
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9082 --serve garten_klar
import sys, os, time, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
MODE = sys.argv[2] if len(sys.argv) > 2 else ''
OUT = lib.out('garten_klar')
ck = lib.Checks('garten_klar' + ('_' + MODE if MODE else ''))

# what is on screen: an element counts when it is laid out, not hidden, and its box – cut by the window and by every scrolling or clipping
# ancestor – still shows most of it (what one must scroll to is not „on screen at once“)
HELP = r"""window.KL = {
  box(e) {
    if (!e || !e.isConnected) return null;
    if (e.checkVisibility && !e.checkVisibility({ checkVisibilityCSS: true, checkOpacity: true })) return null;
    const r = e.getBoundingClientRect();
    let x0 = Math.max(0, r.left), y0 = Math.max(0, r.top), x1 = Math.min(innerWidth, r.right), y1 = Math.min(innerHeight, r.bottom);
    for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) {
      const cs = getComputedStyle(p);
      if (cs.overflowX === 'visible' && cs.overflowY === 'visible') continue;
      const q = p.getBoundingClientRect();
      x0 = Math.max(x0, q.left); y0 = Math.max(y0, q.top); x1 = Math.min(x1, q.right); y1 = Math.min(y1, q.bottom);
    }
    return x1 - x0 > 1 && y1 - y0 > 1 ? [x0, y0, x1, y1] : null;
  },
  sicht(e) { const b = this.box(e); if (!b) return false; const r = e.getBoundingClientRect(); return b[3] - b[1] >= Math.min(r.height * 0.6, 10) && b[2] - b[0] >= Math.min(r.width * 0.6, 10); },
  name(e) { return (e.getAttribute('aria-label') || e.textContent.trim().replace(/\s+/g, ' ') || e.getAttribute('title') || e.value || e.placeholder || e.tagName).slice(0, 38); },
  // the panels of the workplace: every visible element whose id begins with „gg“ and that is not inside another one
  teile() { return [...document.querySelectorAll('[id^=gg]')].filter(e => !e.parentElement.closest('[id^=gg]') && this.box(e)); },
  zaehl(e) {
    const b = this.box(e); if (!b) return null;
    const kn = [...e.querySelectorAll('button, summary, a[href], [role=tab]')].filter(q => this.sicht(q)),
      fe = [...e.querySelectorAll('input, select, textarea')].filter(q => this.sicht(q)),
      ys = []; let w = 0;
    const tw = document.createTreeWalker(e, NodeFilter.SHOW_TEXT);
    for (let n = tw.nextNode(); n; n = tw.nextNode()) {
      const t = n.nodeValue.trim(); if (!t || !n.parentElement || /^(SCRIPT|STYLE|OPTION)$/.test(n.parentElement.tagName)) continue;
      const pb = this.box(n.parentElement); if (!pb) continue;
      const rg = document.createRange(); rg.selectNodeContents(n); let seen = false;
      for (const r of rg.getClientRects()) { const c = (r.top + r.bottom) / 2; if (r.width < 1 || c < pb[1] || c > pb[3] || r.left > pb[2] || r.right < pb[0]) continue; ys.push(c); seen = true; }
      if (seen) w += t.split(/\s+/).length;
    }
    ys.sort((a, c) => a - c); let z = 0, last = -1e9; for (const y of ys) { if (y - last > 5) z++; last = y; }
    const sc = [...e.querySelectorAll('*'), e].filter(q => q.scrollHeight > q.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(q).overflowY)).map(q => Math.round(q.scrollHeight / Math.max(1, q.clientHeight) * 100) / 100);
    return { b: b.map(Math.round), flaeche: Math.round((b[2] - b[0]) * (b[3] - b[1])), knoepfe: kn.length, felder: fe.length, zeilen: z, woerter: w, rollt: sc.length ? Math.max(...sc) : 1, was: kn.map(q => this.name(q)) };
  },
  alles() {
    const o = {}, st = document.getElementById('stage').getBoundingClientRect(); let k = 0, f = 0, z = 0, w = 0, a = 0;
    for (const e of this.teile()) { const c = this.zaehl(e); if (!c) continue; o[e.id] = c; k += c.knoepfe; f += c.felder; z += c.zeilen; w += c.woerter; a += c.flaeche; }
    return { fenster: [innerWidth, innerHeight], summe: { knoepfe: k, felder: f, bedien: k + f, zeilen: z, woerter: w, anteil: Math.round(a / (st.width * st.height) * 1000) / 10 }, teile: o };
  },
  kurz() { const A = this.alles(); return Object.assign({}, A.summe, { je: Object.fromEntries(Object.entries(A.teile).map(([k, c]) => [k, [c.knoepfe + c.felder, c.zeilen, c.woerter, c.rollt]])) }); },
}"""

with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1280, 760, errs, tier='mittel' if MODE == 'bilder' else 'schnell')
    E = pg.evaluate
    J = lambda js: json.loads(pg.evaluate('JSON.stringify(' + js + ')'))
    miss = []
    ZAEHL = {}

    def steps(n=4, dt=0.05):
        for _ in range(n):
            E(f"GAME.step({dt})")

    def raf(n=2):
        for _ in range(n):
            E("new Promise(r => requestAnimationFrame(() => r()))")

    def settle(n=4):
        steps(n); raf()

    def bild(name, zaehl=True):
        """one scene: the count of what is on screen (always) and a picture of the page (when the machine gives one)"""
        steps(3); time.sleep(0.15); steps(2); raf()
        if zaehl:
            ZAEHL[name] = J("KL.alles()")
            print('zaehl', name, json.dumps(J("KL.kurz()"), ensure_ascii=False), flush=True)
        if len(miss) >= 6: return
        try:
            E("GAME.shot()")
            pg.screenshot(path=os.path.join(OUT, name + '.png'), timeout=30000); print('shot', name, flush=True)
        except Exception as e:
            miss.append(name); print('note no picture', name, repr(e)[:100], flush=True)

    def druck(sel):
        try:
            pg.click(sel, timeout=15000)
        except Exception as e:
            print('note pressed through the DOM', sel, repr(e)[:90], flush=True)
            E(f"document.querySelector({json.dumps(sel)}).click()")
        settle(3)

    def zu():
        """close what a button of the survey opened (a window of a module, a tool's panel) – and the game's menu, should Esc have opened it"""
        E("(() => { if (window.GGPROJEKTE && GGPROJEKTE.zu) try { GGPROJEKTE.zu(); } catch (e) {} if (window.GGSONNE && GGSONNE.zeitMenu) GGSONNE.zeitMenu(false); if (HUD.open) HUD.setMenu(false); })()")
        settle(2)

    def ansicht(v):
        E(f"GG.ansicht('{v}')"); settle(6)
        for _ in range(40):
            if not E("!!(window.GGANSICHT && GGANSICHT.fliegt)"): break
            settle(2)

    def lande():
        """the flight between the views ends (gg/gg_ansicht.js)"""
        settle(6)
        for _ in range(40):
            if not E("!!(window.GGANSICHT && GGANSICHT.fliegt)"): break
            settle(2)

    def start():
        E("localStorage.removeItem('pav-gbau-v1'); localStorage.removeItem('pav-site'); localStorage.removeItem('pav-gplan-v1')")
        E(HELP)
        E("KERN.scenario('gartenbau').run()")
        steps(10); time.sleep(1.0); steps(4); raf()

    def szenen(g):
        """the things of the survey: a house, a lean-to at the wooden house, a fence, a pond, a plant; returns their ids"""
        o = J("""(() => { const f = GPLAN.site().buildings.filter(b => b.key === 'holzhaus')[0].foot, a = f[0], b = f[1], cx = f.reduce((s, p) => s + p[0], 0) / f.length, cy = f.reduce((s, p) => s + p[1], 0) / f.length;
          let n = [b[1] - a[1], -(b[0] - a[0])]; const l = Math.hypot(n[0], n[1]); n = [n[0] / l, n[1] / l]; const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; if ((m[0] - cx) * n[0] + (m[1] - cy) * n[1] < 0) n = [-n[0], -n[1]];
          const R = { haus: GBAU.add('laube', 1.4, -15.6, {}), anbau: GBAU.add('anbau-vordach', m[0] + n[0] * 1.2, m[1] + n[1] * 1.2, {}), zaun: GBAU.add('zaun', -6, -24, {}), teich: GBAU.add('teich', 7, -26, {}), bank: GBAU.add('gartenbank', -3, -12, {}) };
          const db = GPLAN.data && GPLAN.data.db, p = db && db.list.find(q => q.schicht === 'baum'); R.pflanze = p ? GPLAN.add(p.id, 9.5, -31) : -1; R.baum = (window.GGBEST ? GGBEST.baeume() : []).map(q => q.idx)[0]; GBAU.select(0); GPLAN.select(-1); return R; })()""")
        settle(8); time.sleep(0.6); settle(3)
        return o

    try:
        lib.garten(pg, port, '?gg')
        start()
        pg.wait_for_function("GPLAN.ready", timeout=120000)
        settle(4)
        ck('the workplace is on', E("GG.on && document.body.dataset.gg === '1'"))

        if MODE == 'bilder':
            for (W, H) in ((1280, 760), (1536, 864)):
                g = f'{W}'
                if W != 1280:
                    pg.set_viewport_size({'width': W, 'height': H}); settle(6)
                    E("GBAU.clear && GBAU.clear(); GPLAN.plannedClear && GPLAN.plannedClear(); GG.waehle(null); GG.arm(null); GG.bibliothek.zeige('bauten')"); settle(4)
                    ansicht('vogel'); E("GG.ansicht('vogel', { ganz: true })"); settle(6)
                # ---- the empty workplace
                bild(f'{g}_01_leer')
                # ---- every shelf (as it opens: scrolled to the top)
                shelves = J("GGORD.FACH.map(f => [f.id, f.name])")
                for i, (rid, rname) in enumerate(shelves):
                    if W != 1280 and rid not in ('bauten', 'pflanzen', 'heute'): continue
                    E(f"GG.bibliothek.zeige('{rid}')"); settle(3)
                    n = J("[document.querySelectorAll('#ggbib .gg-card').length, [...document.querySelectorAll('#ggbib .gg-card')].filter(c => KL.sicht(c)).length, document.querySelectorAll('#ggbib .gg-liste h5').length]")
                    print('regal', rid, rname, 'cards', n[0], 'on screen', n[1], 'groups', n[2], flush=True)
                    ZAEHL.setdefault('regale_' + g, {})[rid] = {'name': rname, 'karten': n[0], 'sichtbar': n[1], 'gruppen': n[2]}
                    bild(f'{g}_02_regal_{i:02d}_{rid}')
                E("GG.bibliothek.zeige('bauten')"); settle(2)
                # ---- the properties of every kind of thing, in the plan (where things are set and moved)
                S = szenen(g)
                print('szenen', json.dumps(S), flush=True)
                ansicht('plan'); E("GG.ansicht('plan', { ganz: true })"); settle(5)
                for name, js in (('haus', f"GG.waehle('bau', {S['haus']})"), ('anbau', f"GG.waehle('bau', {S['anbau']})"), ('zaun', f"GG.waehle('bau', {S['zaun']})"),
                                 ('teich', f"GG.waehle('bau', {S['teich']})"), ('bank', f"GG.waehle('bau', {S['bank']})"), ('pflanze', f"GG.waehle('pflanze', {S['pflanze']})"),
                                 ('gebaeude_heute', "GG.waehle('bestand', 'bungalow')"), ('kleines_heute', "GG.waehle('heute', 'bank')"), ('baum_heute', f"GG.waehle('baum', {S['baum']})"),
                                 ('pavillon', "GAME.setPhase(GAME.PHASES.length - 1); GG.waehle('pavillon', 'pavillon')")):
                    if W != 1280 and name not in ('haus', 'pavillon', 'gebaeude_heute', 'pflanze'): continue
                    E(js); settle(5); time.sleep(0.5); settle(3)
                    sec = J("[...document.querySelectorAll('#ggeig section[data-teil]')].map(s => [s.dataset.teil, Math.round(s.getBoundingClientRect().height)])")
                    print('eig', name, json.dumps(sec), 'panel', J("(e => [e.clientHeight, e.scrollHeight])(document.getElementById('ggeig'))"), flush=True)
                    ZAEHL.setdefault('eig_' + g, {})[name] = {'teile': sec, 'hoehe': J("(e => [e.clientHeight, e.scrollHeight])(document.getElementById('ggeig'))")}
                    bild(f'{g}_03_eig_{name}')
                    if name == 'haus':
                        # everything a house's properties hold when every fold-out is open
                        E("document.querySelectorAll('#ggeig details').forEach(d => { d.open = true; })"); settle(2)
                        ZAEHL['eig_' + g][name]['offen'] = J("(e => [e.clientHeight, e.scrollHeight, e.querySelectorAll('button, input, select, summary').length])(document.getElementById('ggeig'))")
                        bild(f'{g}_03_eig_{name}_offen')
                        E("document.querySelectorAll('#ggeig details').forEach(d => { d.open = false; })"); settle(2)
                E("GG.waehle(null); GAME.setPhase(0)"); settle(3)
                if W != 1280: continue
                # ---- every view with a house chosen, and with something armed
                for v in ('plan', 'vogel', 'fuss'):
                    E(f"GG.waehle('bau', {S['haus']})"); ansicht(v)
                    bild(f'{g}_04_{v}_auswahl')
                    E("GG.waehle(null); GG.arm('bau', 'gartenbank')"); settle(4)
                    bild(f'{g}_04_{v}_gewaehlt_zum_setzen')
                    E("GG.arm(null)"); settle(2)
                ansicht('vogel'); E("GG.ansicht('vogel', { ganz: true })"); settle(5)
                # ---- the small windows of the bar, the tools
                for k in ('hinweise', 'listen', 'entwplus'):
                    druck(f'#ggtop [data-gg={k}]')
                    bild(f'{g}_05_fenster_{k}')
                    druck(f'#ggtop [data-gg={k}]')
                # (natur-ordnung: the modules' buttons and tools stand in the window „Werkzeuge“)
                druck('#ggtop [data-gg=werkzeuge]'); bild(f'{g}_05_fenster_werkzeuge'); druck('#ggtop [data-gg=werkzeuge]')
                druck('#ggtop [data-knopf=jahreszeit]'); bild(f'{g}_05_leiste_jahreszeit'); zu()
                ansicht('plan')
                for k in J("GG.funktionen().filter(f => GGORD.WERKZEUG[f.id] || GGORD.REITER[f.id]).map(f => f.id)"):
                    E(f"GG.tue('{k}')"); settle(3)
                    bild(f'{g}_06_werkzeug_{k}')
                    E(f"GG.werkzeugAn('{k}') && GG.tue('{k}')"); settle(2)
                    zu()
            json.dump(ZAEHL, open(os.path.join(OUT, 'zaehlung.json'), 'w'), ensure_ascii=False, indent=1)
            ck('the survey ran through; pictures missed: ' + str(len(miss)), True, str(miss))
        else:
            # ================= the checks =================
            # what was measured before this change (Actions run 49663543664, 1280 × 760, tier „mittel“): the frame's own panels
            VOR = {'leer_flaeche': 60288 + 180000 + 7696 + 16848, 'leer_zeilen_bib': 13, 'haus_eig_flaeche': 210912, 'haus_eig_bedien': 28, 'haus_eig_hoehe': [674, 1052],
                   'pflanze_eig_zeilen': 22}
            EIGEN = ('ggtop', 'ggbib', 'ggeig', 'ggwerk', 'gghin', 'gghebel', 'ggpop')
            eigen = lambda A: {k: v for k, v in A['teile'].items() if k in EIGEN}
            flaeche = lambda A: sum(v['flaeche'] for v in eigen(A).values())
            bedien = lambda A: sum(v['knoepfe'] + v['felder'] for v in eigen(A).values())

            # ---- A: the empty workplace
            A = J("KL.alles()")
            top = J("(e => ({ sw: e.scrollWidth, cw: e.clientWidth, kl: e.className, ende: KL.sicht(e.querySelector('[data-gg=ende]')), was: [...e.querySelectorAll('button')].filter(b => KL.sicht(b)).map(b => b.dataset.gg || b.dataset.knopf || b.dataset.bereich || ('entw' + b.dataset.entw)) }))(document.getElementById('ggtop'))")
            # (natur-ordnung: only the drafts that hold something; season and clock are one button; the modules' buttons stand in „Werkzeuge“ – checked under C)
            # (V43: the proposals; V44: the three areas instead of a title)
            SOLL_TOP = ['menu', 'garten', 'werkstatt', 'geniessen', 'entwA', 'entwplus', 'vorschlaege', 'undo', 'redo', 'jahreszeit', 'werkzeuge', 'kosten', 'hinweise', 'listen', 'ende']
            ck('the bar fits at 1280 px: nothing is cut off, „Beenden“ is in sight, it holds what one always needs and no more',
               top['sw'] <= top['cw'] + 1 and top['ende'] and sorted(top['was']) == sorted(SOLL_TOP) and not any(c in top['kl'].split() for c in ('e4', 'e5')), json.dumps(top))
            n0 = bedien(A)
            # (V43 and V44: the proposals and the three areas; the button „Garten genießen“ at the lever is gone)
            # (V56: a shorter head shows two cards more, and pictures are what one comes for: the cards in sight are counted for themselves – it was 40 with six of them)
            nk = J("[...document.querySelectorAll('#ggbib .gg-card')].filter(c => KL.sicht(c)).length")
            # (V66: one more, „Nur der Garten“ – Falko, 30.12.2026, 21:53)
            # (V69: and one, „Bild“ beside the search – Falko, 1.1.2027, 1:27: a thing out of a picture of Pinterest)
            ck('at start no more than 36 controls beside the cards in the frame\'s own panels (bar, library, tools, lever)',
               n0 - nk <= 36, f"{n0} with {nk} cards {json.dumps({k: v['knoepfe'] + v['felder'] for k, v in eigen(A).items()})}")
            kopf = J("(() => { const a = document.querySelector('#ggbib .gg-bh').getBoundingClientRect(), c = document.querySelector('#ggbib .gg-card').getBoundingClientRect(); return Math.round(c.top - a.top); })()")
            ck('the library\'s head is lighter: the first card begins higher than before (267 px under the search field\'s top; 4 cards in sight before)',
               kopf <= 245 and nk >= 4 and A['teile']['ggbib']['zeilen'] <= VOR['leer_zeilen_bib'] + 2, f"first card {kopf} px down, {nk} cards in sight, {A['teile']['ggbib']['zeilen']} lines of text")
            # (natur-ordnung: in the Vogelblick the library reaches the lower edge, 74 px more for its cards – and the quick bar of eight things, 518 × 70 px in the
            # middle of the picture, is gone beside it; both count)
            sb = J("(e => e && !e.hidden && e.getClientRects().length ? e.offsetWidth * e.offsetHeight : 0)(document.querySelector('#gggriff .gg-griff-schnell'))")
            ck('the panels cover no more of the picture than before (empty workplace, the quick bar counted)', flaeche(A) + sb <= VOR['leer_flaeche'] + 518 * 70 and sb == 0, f"{flaeche(A)} + {sb} px² (before {VOR['leer_flaeche']} + {518 * 70}) {json.dumps({k: v['flaeche'] for k, v in eigen(A).items()})}")
            note = J("(e => e ? [e.textContent, Math.round(e.getBoundingClientRect().height)] : null)(document.querySelector('#ggbib :is(.gg-note,.gg-wort)'))")
            ck('an empty plan: one short line says how to begin', note and 'Karte' in note[0] and note[1] <= 50, json.dumps(note, ensure_ascii=False))
            bild('k01_leer')

            # ---- B: a house chosen in the plan – the few things on top, the rest one line each, nothing to scroll
            S = szenen('')
            ansicht('plan'); E("GG.ansicht('plan', { ganz: true })"); settle(5)
            E(f"GG.waehle('bau', {S['haus']})"); settle(5); time.sleep(0.5); settle(3)
            B = J("KL.alles()")
            eg = J("(e => ({ ch: e.clientHeight, sh: e.scrollHeight, teile: [...e.querySelectorAll('section[data-teil]')].map(s => [s.dataset.teil, Math.round(s.getBoundingClientRect().height), s.children.length === 1 && s.firstElementChild.matches('details.gg-falt'), s.children.length === 1 && s.firstElementChild.matches('details.gg-falt') && s.firstElementChild.open]) }))(document.getElementById('ggeig'))")
            ck('a house\'s properties need no scrolling at 1280 × 760 (before: 1052 px of content in a panel of 674)', eg['sh'] <= eg['ch'] + 2, json.dumps(eg))
            ck('fewer controls on screen at once in the properties (28 before), and the panel is no larger',
               B['teile']['ggeig']['knoepfe'] + B['teile']['ggeig']['felder'] <= 27 and B['teile']['ggeig']['flaeche'] <= VOR['haus_eig_flaeche'],
               f"{B['teile']['ggeig']['knoepfe'] + B['teile']['ggeig']['felder']} controls, {B['teile']['ggeig']['flaeche']} px² (before {VOR['haus_eig_flaeche']}) {json.dumps(B['teile']['ggeig']['was'], ensure_ascii=False)}")
            falt = {t[0]: t[2:] for t in eg['teile']}
            ck('„Stil“ and „Einrichtung“ are one line each, closed; the thing\'s own section, size and turning stand open; other modules\' sections are as they were',
               falt.get('stile') == [True, False] and falt.get('innen') == [True, False] and falt.get('bau') == [False, False] and falt.get('bau-rest') == [False, False] and falt.get('projekt') == [True, False], json.dumps(falt))
            zeilen = J("[...document.querySelectorAll('#ggeig details.gg-falt > summary')].map(s => s.textContent.trim())")
            ck('the lines say what is set: „Stil wie im Katalog“, „Einrichtung Gemütlich · n Dinge“, „Mehr einstellen“',
               any(z.startswith('Stil') and 'wie im Katalog' in z for z in zeilen) and any(z.startswith('Einrichtung') and 'Dinge' in z for z in zeilen) and 'Mehr einstellen' in zeilen, json.dumps(zeilen, ensure_ascii=False))
            bild('k02_haus')

            # ---- C: every function of before is still there – in sight, or one click away behind its line
            # how many closed fold-outs stand before a control (0: it is in the panel as it is; −1: not there at all; −3: there but not laid out)
            REACH = """(sel => { const e = document.querySelector(sel); if (!e) return -1; let n = 0;
              for (let d = e.closest('details'); d; d = d.parentElement ? d.parentElement.closest('details') : null) { if (e.tagName === 'SUMMARY' && e.parentElement === d) continue; if (!d.open) n++; }
              return n === 0 && !e.getClientRects().length ? -3 : n; })"""
            HAUS = {'[data-eig=zu]': 0, '[data-gb=dup]': 0, '[data-gb=del]': 0, '[data-gb=zoom]': 0, '[data-gr]': 0, '[data-rot]': 0, '[data-tog=regen]': 0, '[data-tog=innen]': 0, '.gb-cost': 0,
                    '[data-stil]': 1, '[data-stil-var]': 1, '[data-alter]': 1, '[data-num=w]': 1, '[data-set=dach]': 1, '[data-set=wand]': 1, '[data-set=farbe]': 1, '[data-set=tuer]': 1,
                    '[data-set=fenster]': 1, '[data-set=fund]': 1, '[data-satz]': 1, '[data-in=ein]': 1, '[data-proj="j+"]': 1, '[data-stand]': 1, '[data-aufbau=auf]': 0}
            r = {q: E(REACH + f"({json.dumps('#ggeig ' + q)})") for q in HAUS}
            ck('a house: every control of before is in the panel – in sight or behind one line (style, age, variants, sets and „Einrichten“: one click more; the numbers, roof, door, windows, foundation as before behind „Mehr einstellen“)',
               all(0 <= r[q] <= HAUS[q] for q in HAUS), json.dumps(r))
            rest = {'#ggtop [data-gg=menu]': 0, '#ggtop [data-gg=undo]': 0, '#ggtop [data-gg=redo]': 0, '#ggtop [data-gg=kosten]': 0, '#ggtop [data-gg=hinweise]': 0, '#ggtop [data-gg=listen]': 0,
                    '#ggtop [data-gg=ende]': 0, '#ggtop [data-gg=entwplus]': 0, '#ggtop [data-entw=A]': 0, '#ggtop [data-knopf=jahreszeit]': 0, '#ggtop [data-gg=werkzeuge]': 0,
                    '#ggbib input': 0, '#ggbib [data-bib=zu]': 0, '#gghebel [data-v=plan]': 0, '#gghebel [data-v=vogel]': 0, '#gghebel [data-v=fuss]': 0, '#gghebel [data-hilfe]': 0}
            for f in J("GGORD.FACH.map(f => f.id)"):
                rest[f'#ggbib .gg-regale [data-fach={f}]'] = 0
            r2 = {q: (0 if E(f"KL.sicht(document.querySelector({json.dumps(q)}))") else -1) for q in rest}
            ck('bar, library and lever: every button in sight, all eight shelves, and the „?“', all(v == 0 for v in r2.values()), json.dumps({k: v for k, v in r2.items() if v != 0}))
            # natur-ordnung: the buttons and tools that stood in the bar and in a row under the picture (Projekte, Jahre, Vorher | Nachher, Messen, Sonnenkarte, Platz-Finder,
            # Luftbild …) are one click away in the window „Werkzeuge“, each with a sign, its name and one sentence – none is lost, whoever hands one in
            # (v26-praxis: ten tools; the parts of one stand under its sign as small buttons, their sentence where one points at them)
            druck('#ggtop [data-gg=werkzeuge]')
            wz = J("""(() => { const p = document.getElementById('ggpop'), r = p.getBoundingClientRect(); return { da: !p.hidden && p.dataset.k === 'werkzeuge', rollt: p.scrollHeight > p.clientHeight + 2, unter: r.top >= 60 && r.right <= innerWidth && r.bottom <= innerHeight,
              was: [...p.querySelectorAll('[data-w], [data-knopf]')].filter(b => KL.sicht(b)).map(b => { const g = b.closest('.gg-wzg') || b, q = s => (b.querySelector(s) || { textContent: '' }).textContent; return [b.dataset.w || b.dataset.knopf, q('b') || b.textContent, q('small') || b.title, !!g.querySelector('svg path, svg rect, svg circle')]; }) }; })()""")
            bild('k02b_werkzeuge')
            ids = [w[0] for w in wz['was']]
            # („Genießen“ stands in the bar on top)
            alle = J("GG.funktionen().filter(f => f.id !== 'geniessen' && (GGORD.WERKZEUG[f.id] || GGORD.REITER[f.id])).map(f => f.id)")
            ck('„Werkzeuge“ opens under its button without scrolling: every tool and window of the modules, each with a sign, a name and a sentence',
               wz['da'] and not wz['rollt'] and wz['unter'] and all(k in ids for k in ('messen', 'sonne', 'zonen', 'luftbild', 'vorher', 'jahre', 'projekte')) and all(k in ids for k in alle) and all(w[1] and w[2] and w[3] for w in wz['was']),
               json.dumps(wz, ensure_ascii=False))
            pg.keyboard.press('Escape'); settle(2)
            ck('Esc closes it, the house stays chosen', E("document.getElementById('ggpop').hidden && !!GG.sel"))
            # looking at the chosen thing from another view is the lever's job (the buttons „Ansehen“, „Hingehen“, „Im Plan“ were its doubles)
            druck('#gghebel [data-v=vogel]'); lande()
            t = J("GAME.P.tgt")
            ck('with the house chosen the lever\'s „Vogelblick“ looks at it (what „Ansehen“ did)', abs(t[0] - 1.4) < 0.8 and abs(t[1] + 15.6) < 0.8 and E("GG.ansichtNow()") == 'vogel', str(t))
            druck('#gghebel [data-v=fuss]'); lande()
            w = J("[GG.ansichtNow(), GAME.P.mode, Math.hypot(GAME.P.x - 1.4, GAME.P.y + 15.6)]")
            ck('and „Zu Fuß“ stands before it (what „Hingehen“ did)', w[0] == 'fuss' and w[1] == 'walk' and 1.5 < w[2] < 10, str(w))
            druck('#gghebel [data-v=plan]'); lande()
            ck('no double of the lever in the properties any more', E("document.querySelectorAll('#ggeig [data-eigv]').length") == 0)
            # the other kinds of things: their controls as before
            E(f"GG.waehle('pflanze', {S['pflanze']})"); settle(5)
            pf = {q: E(REACH + f"({json.dumps('#ggeig ' + q)})") for q in ('[data-pf=del]', '[data-pf="y+"]', '[data-pf="y-"]', '.gb-facts', '[data-eig=zu]')}
            ck('a plant: delete, planting year, facts in sight', all(v == 0 for v in pf.values()), json.dumps(pf))
            E("GG.waehle('bestand', 'bungalow')"); settle(5)
            bs = {q: E(REACH + f"({json.dumps('#ggeig ' + q)})") for q in ('[data-best=stil]', '[data-gbest=zieh]', '[data-gbest=weg]', '[data-gbest=ers]', '[data-umbau=farbe]', '[data-umbau=dach]', '[data-eig=zu]')}
            ck('a building of today: „Einrichten“, move, take down, replace, repaint, re-roof in sight', all(v == 0 for v in bs.values()), json.dumps(bs))
            E("GAME.setPhase(GAME.PHASES.length - 1); GG.waehle('pavillon', 'pavillon')"); settle(5)
            pv = {q: E(REACH + f"({json.dumps('#ggeig ' + q)})") for q in ('[data-pav=ph]', '[data-pav=var]', '[data-pav=go]')}
            ck('the pavilion: phases and variant as before', all(v == 0 for v in pv.values()), json.dumps(pv))
            E("GG.waehle(null); GAME.setPhase(0)"); settle(5)

            # ---- D: fold-outs remember – from thing to thing and for the next visit
            E(f"GG.waehle('bau', {S['haus']})"); settle(5)
            druck('#ggeig section[data-teil=stile] summary')
            o1 = J("[document.querySelector('#ggeig section[data-teil=stile] details').open, KL.sicht(document.querySelector('#ggeig [data-stil=schwedenrot]')), GG.falt.offen('eig:stile')]")
            ck('a click on the line „Stil“ opens it: the nine styles are in sight', o1 == [True, True, True], str(o1))
            druck('#ggeig [data-stil=schwedenrot]'); settle(4)
            o2 = J("[document.querySelector('#ggeig section[data-teil=stile] details').open, document.querySelector('#ggeig section[data-teil=stile] summary').textContent, (it => GBKAT.opts(it.typ, it.o).farbe)(GBAU.state.items.find(q => q.id === " + str(S['haus']) + "))]")
            ck('a style chosen: the fold-out stays open, its line names the style, the house is red', o2[0] is True and 'Schwedenrot' in o2[1] and o2[2] == 'rot', json.dumps(o2, ensure_ascii=False))
            h2 = E("GBAU.add('sauna', -5, -30, {})"); settle(4)
            E(f"GG.waehle('bau', {h2})"); settle(5)
            o3 = J("[document.querySelector('#ggeig section[data-teil=stile] details').open, document.querySelector('#ggeig section[data-teil=innen] details').open, document.querySelector('#ggeig .gg-mehr').open]")
            ck('another building chosen: „Stil“ is still open, „Einrichtung“ and „Mehr einstellen“ still closed', o3 == [True, False, False], str(o3))
            druck('#ggeig .gg-mehr > summary')
            druck('#ggeig section[data-teil=stile] summary')
            E(f"GG.waehle('bau', {S['haus']})"); settle(5)
            o4 = J("[document.querySelector('#ggeig section[data-teil=stile] details').open, document.querySelector('#ggeig .gg-mehr').open, document.querySelector('#ggeig [data-num=w]').getClientRects().length > 0]")
            sv = J("SAVE.get('pav-gg-klar-v1')")
            ck('closed and opened by hand, then the first house again: „Stil“ closed, „Mehr einstellen“ open – and kept for the next visit',
               o4 == [False, True, True] and sv and sv.get('v') == 1 and sv['f'].get('eig:stile') is False and sv['f'].get('eig:mehr') is True, json.dumps([o4, sv]))
            druck('#ggeig .gg-mehr > summary'); settle(2)
            # „Einrichtung“ the furnishing test's way: opened, a set chosen with a click, taken back with Strg+Z – it stays open
            INNEN = "(d => [d.open, d.querySelector('[data-in=ein]').getClientRects().length > 0, GG.falt.offen('eig:innen'), d.querySelector('summary').textContent])(document.querySelector('#ggeig section[data-teil=innen] details'))"
            druck('#ggeig section[data-teil=innen] summary')
            i1 = J(INNEN)
            druck('#ggeig [data-satz=schlicht]'); settle(6)
            i2 = J(INNEN)
            pg.keyboard.press('Control+z'); settle(6)
            i3 = J(INNEN)
            ck('„Einrichtung“ opened, a set chosen and taken back with Strg+Z: it stays open, „Einrichten“ can be clicked, the line follows the set',
               i1[:3] == [True, True, True] and i2[:3] == [True, True, True] and 'Schlicht' in i2[3] and i3[:3] == [True, True, True] and 'Gemütlich' in i3[3], json.dumps([i1, i2, i3], ensure_ascii=False))
            druck('#ggeig section[data-teil=innen] summary'); settle(2)
            ck('and closed again by a click on its line', J(INNEN)[0] is False and E("GG.falt.offen('eig:innen')") is False)

            # ---- E: the „?“ of every view – on demand, over the lever, gone with Esc
            hl = {}
            for v in ('plan', 'vogel', 'fuss'):
                E("GG.waehle(null); GG.arm(null)"); ansicht(v)
                if v == 'fuss':
                    E("document.exitPointerLock && document.exitPointerLock()"); settle(2)
                druck('#gghebel [data-hilfe]')
                hl[v] = J("""(() => { const p = document.getElementById('ggpop'), r = p.getBoundingClientRect(), b = document.getElementById('ggbib').getBoundingClientRect(), h = document.getElementById('gghebel').getBoundingClientRect();
                  return { da: !p.hidden && p.dataset.k === 'hilfe', titel: (p.querySelector('h4') || {}).textContent || '', was: [...p.querySelectorAll('dt')].map(d => d.textContent), frei: r.left >= b.right - 1 && r.bottom <= h.top + 1 && r.top >= 60 && r.right <= innerWidth,
                    rollt: p.scrollHeight > p.clientHeight + 2, an: document.querySelector('#gghebel [data-hilfe]').getAttribute('aria-pressed'), tasten: p.querySelectorAll('.gg-key').length }; })()""")
                if v == 'plan': bild('k03_hilfe_plan')
                if v == 'fuss': bild('k04_hilfe_fuss')
                pg.keyboard.press('Escape'); settle(2)
                hl[v]['zu'] = E("document.getElementById('ggpop').hidden && GG.on && !HUD.open")
            name = {'plan': 'Plan', 'vogel': 'Vogelblick', 'fuss': 'Zu Fuß'}
            ck('the „?“ at the lever opens a small window over it for the view shown: its name, how to set, move, undo, change the view, see the cost, save – nothing to scroll; Esc closes it',
               all(h['da'] and name[v] in h['titel'] and all(k in h['was'] for k in ('Setzen', 'Umstellen' if v == 'fuss' else 'Verschieben', 'Rückgängig', 'Ansicht', 'Kosten, Listen', 'Speichern')) and h['frei'] and not h['rollt'] and h['an'] == 'true' and h['tasten'] >= 6 and h['zu'] and 6 <= len(h['was']) <= 12 for v, h in hl.items()),
               json.dumps(hl, ensure_ascii=False))
            ck('each view has its own lines: turning and the cut-out in the plan, the look in the Vogelblick, walking and staking on foot',
               'Drehen' in hl['plan']['was'] and 'Ausschnitt' in hl['plan']['was'] and 'Blick' in hl['vogel']['was'] and 'Abstecken' in hl['vogel']['was'] and 'Gehen' in hl['fuss']['was'] and 'Drehen' not in hl['fuss']['was'] and 'Gehen' not in hl['plan']['was'],
               json.dumps({v: h['was'] for v, h in hl.items()}, ensure_ascii=False))
            ansicht('plan')
            pg.keyboard.press('?'); settle(2)
            k1 = E("!document.getElementById('ggpop').hidden && document.getElementById('ggpop').dataset.k === 'hilfe'")
            E("GG.hilfe.zeile({ id: 'setzen', order: 10, ansicht: ['plan'], was: 'Setzen', wie: 'Probe: so setzt ein Modul seine eigene Zeile.' }); GG.hilfe.zeile({ id: 'probe', order: 12, ansicht: ['vogel'], was: 'Probe', wie: 'nur im Vogelblick' })"); settle(2)
            k2 = J("[[...document.querySelectorAll('#ggpop dd')].map(d => d.textContent).filter(t => t.startsWith('Probe')).length, [...document.querySelectorAll('#ggpop dt')].filter(d => d.textContent === 'Setzen').length, [...document.querySelectorAll('#ggpop dt')].filter(d => d.textContent === 'Probe').length]")
            pg.keyboard.press('?'); settle(2)
            k3 = E("document.getElementById('ggpop').hidden")
            ck('the key „?“ opens and closes it; a module gives its own line for a gesture it owns (same id: replaced; another view: not shown here)', k1 and k2 == [1, 1, 0] and k3, f'{k1} {k2} {k3}')

            # ---- F: the bar at other widths – never cut off; what goes first is the least needed
            E(f"GG.waehle('bau', {S['haus']})"); settle(4)
            fit = {}
            for (W, H) in ((1720, 900), (1536, 864), (1366, 768), (1280, 760), (1100, 700)):
                pg.set_viewport_size({'width': W, 'height': H}); settle(4); raf(3)
                fit[W] = J("(e => ({ sw: e.scrollWidth, cw: e.clientWidth, kl: [...e.classList].join(' '), ende: KL.sicht(e.querySelector('[data-gg=ende]')), listen: KL.sicht(e.querySelector('[data-gg=listen]')), kosten: KL.sicht(e.querySelector('[data-gg=kosten]')), titel: KL.sicht(e.querySelector('.gg-bereiche')), uhr: KL.sicht(e.querySelector('.gg-zeit')) }))(document.getElementById('ggtop'))")
            pg.set_viewport_size({'width': 1280, 'height': 760}); settle(4); raf(3)
            ck('at 1720, 1536, 1366, 1280 and 1100 px the bar is never cut off: „Beenden“, „Plan & Listen“ and the cost are always in sight; on a wide screen nothing is left out, at 1280 the clock is still there',
               all(f['sw'] <= f['cw'] + 1 and f['ende'] and f['listen'] and f['kosten'] for f in fit.values()) and fit[1720]['titel'] and not any(c in fit[1720]['kl'].split() for c in ('e1', 'e2', 'e3', 'e4', 'e5')) and fit[1280]['uhr'], json.dumps(fit))

            druck('#ggtop [data-knopf=jahreszeit]')
            uhr = J("[KL.sicht(document.querySelector('#ggzeit [data-uhr]')), document.querySelectorAll('#ggzeit [data-zeit]').length, document.querySelectorAll('#ggzeit [data-stunde]').length]")
            # (natur-aussen, 23.12.2026: „Nacht“ has come as the fourth hour)
            ck('time and light have one place: the season\'s menu also leads to the exact clock (its button says the time)', uhr == [True, 4, 4], str(uhr))
            zu()
            # ---- G: a long hint of a module stays one line inside the free part of the picture (it ran under the properties)
            E("GG.hinweis('Bungalow: ziehen verschiebt (Plan und Vogelblick) · Pfeiltasten 10 cm · R dreht um 15° · Entf reißt ab · alles nur in diesem Entwurf und noch viel mehr Text, der nicht passt')"); settle(3)
            hn = J("(() => { const h = document.getElementById('gghin').getBoundingClientRect(), e = document.getElementById('ggeig').getBoundingClientRect(), b = document.getElementById('ggbib').getBoundingClientRect(); return [Math.round(h.left), Math.round(h.right), Math.round(b.right), Math.round(e.left), Math.round(h.height), document.querySelector('#gghin .gg-hin-t').title.length]; })()")
            # (V64: the calm windows give it two lines before the „…“)
            ck('a long hint is cut with „…“ between library and properties, two lines at most, the whole text on hover', hn[0] >= hn[2] and hn[1] <= hn[3] and hn[4] <= 54 and hn[5] > 100, str(hn))
            bild('k05_hinweis_lang')
            E("GG.hinweis(null)"); settle(2)
            C = J("KL.alles()")
            # (luftbild, 22.12.2026: the plan's row of tools has one more, „Luftbild“ – a chip of about 72 × 26 px)
            ck('with a house chosen the panels cover no more of the picture than before (and one tool more)', flaeche(C) <= VOR['haus_eig_flaeche'] + VOR['leer_flaeche'] + 1900, f"{flaeche(C)} px² (before {VOR['haus_eig_flaeche'] + VOR['leer_flaeche']})")
            # ---- H: the library – a long shelf shows its groups as tiles, all of them in sight; one opens at a time and leads back
            # (natur-ordnung, 23.12.2026: until then the first group stood open and the headings of the others below it – at 1280 × 631 out of sight, 1.500 px down)
            E("GG.waehle(null); GG.arm(null); GG.ansicht('vogel')"); settle(3); lande()
            druck('#ggbib .gg-regale [data-fach=bauten]')
            GR = "[...document.querySelectorAll('#ggbib .gg-liste h5')].map(h => [h.textContent, h.dataset.n || '', h.classList.contains('zu'), h.classList.contains('gg-gr'), KL.sicht(h), !!h.querySelector('.gg-gb img, .gg-gb svg')])"
            SICHT = "[...document.querySelectorAll('#ggbib .gg-card')].filter(c => KL.sicht(c)).length"
            ALLE = "document.querySelectorAll('#ggbib .gg-card').length"
            ROLLT = "(l => l.scrollHeight - l.clientHeight)(document.querySelector('#ggbib .gg-liste'))"
            g0 = J(GR); a0 = E(ALLE)
            GRUPPEN = ['Häuser', 'Anbauten', 'Sauna und Baden', 'Offene Bauten', 'Selbst bauen']  # (v26-menue: the two glass houses stand with the houses)
            ck('Bauten: five groups, each a tile with a picture, its name alone as text and the number of its cards; all in sight, nothing to scroll',
               [g[0] for g in g0] == GRUPPEN and sum(int(g[1]) for g in g0) == a0 and a0 >= 25 and all(g[2] and g[3] and g[4] and g[5] for g in g0) and E(ROLLT) <= 2, f"{json.dumps(g0, ensure_ascii=False)} {E(ROLLT)}")
            bild('k05b_regal_bauten')
            druck('#ggbib h5[data-gruppe="Häuser"]')
            g1 = J(GR)
            haus = J("GGORD.ordne(['Häuser', 'Glashäuser'].flatMap(g => GBKAT.TYPEN.filter(T => T.gruppe === g)).map(T => { const e = { regal: 'bauten', id: T.id, art: 'bau', name: T.name, typ: T }; e.platz = GGORD.platz(e); return e; }), '')[0].karten.map(e => e.name)")
            k1 = J("[!document.querySelector('#ggbib h5[data-gruppe=\"Häuser\"] + .gg-grid').hidden, GG.bibliothek.gruppe, [...document.querySelectorAll('#ggbib .gg-card')].filter(c => KL.sicht(c)).map(c => c.querySelector('b').textContent)]")
            ck('a click on „Häuser“ opens it: its cards in sight, the other tiles step back (all cards stay in the page)',
               not g1[0][2] and g1[0][4] and not any(g[4] for g in g1[1:]) and k1[0] and k1[1] == 'Häuser' and len(k1[2]) >= 4 and k1[2] == haus[:len(k1[2])] and E(ALLE) == a0, json.dumps([g1, k1], ensure_ascii=False))
            druck('#ggbib .gg-regale [data-fach=wege]'); druck('#ggbib .gg-regale [data-fach=bauten]')
            ck('another shelf and back: „Häuser“ still open', J(GR)[0][2] is False)
            druck('#ggbib h5[data-gruppe="Häuser"]')
            ck('a click on its heading leads back to all groups', all(g[2] and g[4] for g in J(GR)))
            druck('#ggbib h5[data-gruppe="Anbauten"]'); druck('#ggbib .gg-regale [data-fach=bauten]')
            ck('… and so does a second click on the shelf', all(g[2] and g[4] for g in J(GR)))
            druck('#ggbib .gg-regale [data-fach=wege]')
            gw = J(GR)
            dop = J("[...document.querySelectorAll('#ggbib [data-arten]')].map(a => a.textContent)")
            # (v26-menue: one card per kind of thing, its variants on it – four groups instead of nine)
            ck('Wege: ways and places, beds and meadows, water, borders – four groups, all in sight; what comes in several kinds is one card that says how many',
               [g[0] for g in gw] == ['Wege und Plätze', 'Beete und Wiesen', 'Teich und Bach', 'Zaun, Hecke, Mauer'] and all(g[4] for g in gw) and E(ROLLT) <= 2 and len(dop) >= 10 and all(d.endswith(' Arten') for d in dop), f"{json.dumps(gw, ensure_ascii=False)} {len(dop)} {E(ROLLT)}")
            E("GG.bibliothek.zeige('einrichtung')"); settle(3)
            ge = J(GR)
            ck('„Einrichtung“ (more than 100 things) is „Dinge“, the switch on „Drinnen“: its kinds are the tiles – each once, every one in sight without scrolling',
               E("GG.bibliothek.fachId === 'dinge' && document.querySelector('#ggbib [data-ort=drinnen]').classList.contains('on')") and 6 <= len(ge) <= 8 and len(set(g[0] for g in ge)) == len(ge) and ge[0][0] == 'Sitzen und Tische' and all(g[2] and g[4] for g in ge) and 40 <= E(ALLE) <= 90 and E(ROLLT) <= 2
               and E("document.querySelectorAll('#ggbib [data-ikat]').length") == 0, f"{json.dumps(ge, ensure_ascii=False)} all {E(ALLE)} {E(ROLLT)}")
            bild('k06_regal_einrichtung')
            druck('#ggbib [data-ort=draussen]')
            gd = J(GR)
            ck('„Draußen“: what stands in the garden, the same way', 6 <= len(gd) <= 8 and all(k in [g[0] for g in gd] for k in ('Sitzen und Tische', 'Licht', 'Feuer und Küche', 'Für Tiere', 'Spiel und Spaß')) and all(g[2] and g[4] for g in gd) and E(ROLLT) <= 2, f"{json.dumps(gd, ensure_ascii=False)} {E(ROLLT)}")
            bild('k06b_regal_draussen')
            E("GG.bibliothek.zeige('bestand')"); settle(3)
            gb = J(GR)
            ck('Heute: the buildings, „Kleines von heute“, „Bäume von heute“ – one tile each with its number',
               # v27-menue: the trees first (Falko wants the garden of today put right; the kinds to set are one card in their group), then what was there; the
               # neighbours and what was put right only when there is something
               [g[0] for g in gb][:4] == ['Bäume von heute', 'Gebäude', 'Grenze und Zäune', 'Kleines von heute'] and all(g[0] in ('Nachbarn', 'Richtiggestellt') for g in gb[4:])
               and all(g[2] and g[4] for g in gb) and all(int(g[1]) >= 3 for g in gb[:2] + gb[3:4]) and int(gb[2][1]) == 2 and E(ALLE) >= 20, f"{json.dumps(gb, ensure_ascii=False)} of {E(ALLE)}")
            druck('#ggbib h5[data-gruppe="Kleines von heute"]')
            KLEIN = '#ggbib h5[data-gruppe="Kleines von heute"] + .gg-grid'
            ck('a click on the tile shows the small things of today', J(GR)[3][2] is False and E(SICHT) >= 4 and E(f"(g => !g.hidden && g.querySelector('.gg-card').getClientRects().length > 0)(document.querySelector('{KLEIN}'))"))
            druck('#ggbib h5[data-gruppe="Kleines von heute"]')
            bild('k07_regal_bestand')
            E("GG.bibliothek.zeige('pflanzen')"); settle(3)
            gp = J(GR); np_ = E(ALLE)
            druck('#ggbib h5[data-gruppe="Gemüse"]')
            gem = E("document.querySelectorAll('#ggbib h5[data-gruppe=\"Gemüse\"] + .gg-grid .gg-card').length")
            ck('Pflanzen: all of them in the page, grouped by what they are for, every group in sight; a tile opens one (the row of layers above said the same a second time)',
               np_ >= 49 and len(gp) >= 7 and all(k in [g[0] for g in gp] for k in ('Obstbäume', 'Beeren und Nüsse', 'Gemüse', 'Kräuter', 'Blumen', 'Bäume')) and all(g[2] and g[4] for g in gp)
               and gem == E("GPLAN.data.db.list.filter(p => GGORD.pflanze(p) === 'gemuese').length") and E(SICHT) >= 4, f"{json.dumps(gp, ensure_ascii=False)} {np_} → {gem}")
            druck('#ggbib h5[data-gruppe="Gemüse"]')
            pg.keyboard.press('b'); raf()
            pg.keyboard.type('sauna'); settle(2)
            gs = J(GR)
            ck('the search is not folded: what is found stands open under its shelf\'s name', len(gs) >= 2 and not any(g[2] or g[3] for g in gs) and E(SICHT) >= 2, json.dumps(gs, ensure_ascii=False))
            E("document.activeElement && document.activeElement.blur(); GG.bibliothek.zeige('bauten')"); settle(2)
            ansicht('plan'); settle(3)
            # ---- I: a plant – warnings as before, the hints for planting one line
            E(f"GG.waehle('pflanze', {S['pflanze']})"); settle(5)
            D = J("KL.alles()")
            pr = J("(() => { const d = document.querySelector('#ggeig details.gg-rat'), e = document.getElementById('ggeig'); return { rat: d ? [d.open, d.querySelector('summary').textContent, d.querySelectorAll('li').length] : null, warn: [...e.querySelectorAll('.gb-warns > li.lv-warn')].filter(l => KL.sicht(l)).length, hint: [...e.querySelectorAll('.gb-warns > li.lv-hint')].filter(l => KL.sicht(l)).length, alle: e.querySelectorAll('.gb-warns > li').length }; })()")
            ck('a tree of the plan: its warning is in sight, its hints for planting are one line („n Hinweise zum Pflanzen“) – fewer lines of text than before (22)',
               pr['rat'] and pr['rat'][0] is False and 'Hinweise zum Pflanzen' in pr['rat'][1] and pr['rat'][2] >= 2 and pr['hint'] == 0 and pr['warn'] + pr['rat'][2] == pr['alle'] and D['teile']['ggeig']['zeilen'] < VOR['pflanze_eig_zeilen'],
               f"{json.dumps(pr, ensure_ascii=False)} lines {D['teile']['ggeig']['zeilen']}")
            druck('#ggeig details.gg-rat > summary')
            ck('a click shows them', E("document.querySelector('#ggeig details.gg-rat').open && KL.sicht(document.querySelector('#ggeig details.gg-rat li'))"))
            druck('#ggeig details.gg-rat > summary')
            bild('k08_pflanze')
            progs = E("(GAME.R.info.programs || []).length")
            print('note shader programs at the end', progs, flush=True)
        ck.errors(errs)
    except Exception as e:
        ck('the test ran through', False, repr(e)[:400])
        try:
            json.dump(ZAEHL, open(os.path.join(OUT, 'zaehlung.json'), 'w'), ensure_ascii=False, indent=1)
            bild('99_fehler', False)
        except Exception:
            pass
    ck.done()
