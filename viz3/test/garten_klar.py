# Garten gestalten, clear and light menus (docs/features/garten-klar.md; Falko, 15.12.2026: „super einfach und effizient zu steuern und
# übersichtlich … auch in der Menüführung ohne überladen zu wirken“). Two parts:
#   garten_klar:bilder   the survey – pictures of the whole workplace on tier „mittel“ at 1280 × 760 and 1536 × 864 (the empty workplace,
#                        every shelf, the properties of a house, a lean-to, a fence, a pond, a plant, a building, a small thing and a
#                        tree of today, the pavilion, every view, the small windows) and a count of what is on screen at once
#                        (buttons, fields, lines of text, words, the panels' area) → out/garten_klar/zaehlung.json
#   garten_klar          the checks – an upper bound of what is visible, every function still reachable, fold-outs remember, the „?“ of
#                        every view, the panels cover no more of the picture than before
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
    pg = lib.page(b, 1280, 760, errs, tier='mittel')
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

    def ansicht(v):
        E(f"GG.ansicht('{v}')"); settle(6)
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
        lib.boot(pg, port, '?gg')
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
                shelves = J("GG.regale.map(r => [r.id, r.name])")
                for i, (rid, rname) in enumerate(shelves):
                    if W != 1280 and rid not in ('bauten', 'pflanzen', 'bestand'): continue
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
                                 ('pavillon', "GG.waehle('pavillon', 'pavillon')")):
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
                for k in J("[...document.querySelectorAll('#ggtop [data-knopf]')].map(b => b.dataset.knopf)"):
                    druck(f'#ggtop [data-knopf={k}]')
                    bild(f'{g}_05_leiste_{k}')
                    druck(f'#ggtop [data-knopf={k}]')
                    pg.keyboard.press('Escape'); settle(2)
                ansicht('plan')
                for k in J("[...document.querySelectorAll('#ggwerk [data-w]')].map(b => b.dataset.w)"):
                    druck(f'#ggwerk [data-w={k}]')
                    bild(f'{g}_06_werkzeug_{k}')
                    druck(f'#ggwerk [data-w={k}]')
                    pg.keyboard.press('Escape'); settle(2)
            json.dump(ZAEHL, open(os.path.join(OUT, 'zaehlung.json'), 'w'), ensure_ascii=False, indent=1)
            ck('the survey ran through; pictures missed: ' + str(len(miss)), True, str(miss))
        ck.errors(errs)
    except Exception as e:
        ck('the test ran through', False, repr(e)[:400])
        try:
            json.dump(ZAEHL, open(os.path.join(OUT, 'zaehlung.json'), 'w'), ensure_ascii=False, indent=1)
            bild('99_fehler', False)
        except Exception:
            pass
    ck.done()
