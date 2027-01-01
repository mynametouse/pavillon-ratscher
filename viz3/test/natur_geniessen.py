# natur-geniessen (Falko, 24.12.2026: „… durch den garten gehen kann und alle dinge benutzen kann ohne dass ständig dies oder das ‚anfassen‘ stünde, sondern in
# dem ich einfach den garten und alles was darin ist nutzen und genießen kann ohne planung“). From the bird's-eye view a click on „Garten genießen“ leads down to
# the gate; nothing of the workplace is to be seen; a sign says what E does only close to a thing one looks at, used once it is a dot; bench, lantern,
# fire, barbecue, door, table, kitchen, pond are used; T makes it evening and night; Esc and L lead back to the same view, hour and draft.
# Pictures: out/natur_geniessen/*.png
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9312 --serve natur_geniessen
#   … --serve natur_geniessen:bilder     only pictures: a walk through a finished garden, by day, in the evening, at night
#   … --serve natur_geniessen:leicht     for a machine with little memory: without the real surroundings; every check is the same
import sys, os, time, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
ARG = [a for a in (sys.argv[2].split(',') if len(sys.argv) > 2 else []) if a]
RUNDE, LEICHT = 'bilder' in ARG, 'leicht' in ARG
BILDER = not LEICHT
OUT = lib.out('natur_geniessen')
ck = lib.Checks('natur_geniessen')
T0 = time.time()

HELF = r"""window.GT = {
  // a thing alone in the garden, as gg/gg_einrichten.js sets it; its front looks to the compass direction `front`
  setz(d, x, y, front) { const m = GBINNEN.ding(d).mass, r1 = v => Math.round(v * 10) / 10;
    return GBAU.add('ding', r1(x), r1(y), { az: (((Math.round(front) + 90) % 360) + 360) % 360, o: { w: r1(Math.max(0.3, m[0] + 0.2)), d: r1(Math.max(0.3, m[2] + 0.2)), h: r1(Math.max(0.2, m[1])), moebel: [{ d, x: 0, y: 0, az: 90 }] } }); },
  // the freest spot of the lawn: far from buildings, trees, what stands there today, the brook and the boundary
  frei() { const S = GPLAN.site(), R = GPLAN.RULES, b = S.boundary, D = GBBEST.dinge().map(d => d.r && d.r.c).filter(Boolean); let best = null, x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (const p of b) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
    for (let x = x0; x <= x1; x += 0.5) for (let y = y0; y <= y1; y += 0.5) { if (!R.inPoly(x, y, b)) continue;
      let d = R.edgeDist(x, y, b) - 0.5;
      for (const h of S.buildings) d = Math.min(d, R.inPoly(x, y, h.foot) ? -1 : R.edgeDist(x, y, h.foot));
      for (const t of S.trees) d = Math.min(d, Math.hypot(x - t[0], y - t[1]) - 0.6);
      for (const c of D) d = Math.min(d, Math.hypot(x - c[0], y - c[1]) - 0.8);
      if (S.brook) d = Math.min(d, S.brook(x, y) - 2);
      if (!best || d > best[2]) best = [x, y, +d.toFixed(2)]; }
    return best; },
  // what of the page can be seen: children of the 3D panel and of the stage with any opacity and size, and the words on them
  sicht: () => [...document.querySelectorAll('#p-3d > *, #stage > *')].filter(e => { const s = getComputedStyle(e), r = e.getBoundingClientRect(); return e.id !== 'stage' && e.tagName !== 'CANVAS' && !e.hidden && s.display !== 'none' && +s.opacity > 0.02 && s.visibility !== 'hidden' && r.width > 2 && r.height > 2; }).map(e => e.id || String(e.className)),
  worte: () => GT.sicht().map(k => (document.getElementById(k) || {}).innerText || '').join(' | '),
  // stands d metres before the use of thing id whose label fits re, the eyes on it (dreh: looking so many degrees past it)
  vor(id, re, d = 1.5, dreh = 0) { const P = GAME.P, R = new RegExp(re), q = GGNUTZEN.acts(id).map(k => KERN.acts().find(a => a.id === k)).filter(Boolean).concat(GT.eigen(id));
    const a = q.find(a => { const p = a.pos(); if (!p) return false; const m = [P.x, P.y, P.feet]; P.x = p[0]; P.y = p[1]; P.feet = KERN.ground(p[0], p[1]); const l = a.label(); [P.x, P.y, P.feet] = m; return l && R.test(l); }); if (!a) return null; return GT.stell(a.pos(), d, dreh, GB3D.LIVE.get(id)); },
  eigen(id) { const L = GB3D.LIVE.get(id), P = GAME.P, m = [P.x, P.y, P.feet]; P.x = L.it.x; P.y = L.it.y; const E = GGGENTUN.nah().filter(e => e.X.L === L); [P.x, P.y, P.feet] = m; return E; },
  stell(p, d, dreh = 0, L = null) { const P = GAME.P, frei = GGANSICHT.steht(), f = L ? (((L.it.az - 90) % 360) + 360) % 360 * Math.PI / 180 : 0; let b = null;
    for (let k = 0; k < 24 && !b; k++) { const a = f + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * Math.PI / 12, x = p[0] + Math.sin(a) * d, y = p[1] + Math.cos(a) * d; if (frei(x, y)) b = [x, y]; } if (!b) return null;
    P.x = b[0]; P.y = b[1]; P.feet = KERN.ground(b[0], b[1]) || 0; P.vz = 0; P.air = false; P.yaw = P.body = Math.atan2(p[0] - b[0], p[1] - b[1]) * 180 / Math.PI + dreh; P.pitch = -Math.atan2(1.6 - (p[2] - P.feet), d) * 180 / Math.PI * 0.85; return b; },
  lage: () => { const P = GAME.P; return { mode: P.mode, x: P.x, y: P.y, yaw: P.yaw, tgt: P.tgt.slice(), r: P.r, az: P.az, el: P.el, t: CLOCK.t, e0: DN.e0 }; },
  entwurf: () => JSON.stringify([GBAU.state, GPLAN.state.items, GBAU.ui.undo.length]),
}; 0"""


def main():
    with lib.browser() as b:
        errs = []
        pg = lib.page(b, 1280, 631, errs, tier=os.environ.get('TIER', 'schnell'))
        lib.garten(pg, port, '?gg&lage=echt&modus=garten' + ('&nogeo=1' if LEICHT else ''))
        E = pg.evaluate
        J = lambda js: json.loads(E('JSON.stringify(' + js + ')') or 'null')

        def steps(n=4, dt=0.05):
            E(f"(() => {{ for (let i = 0; i < {n}; i++) GAME.step({dt}); }})()")

        def raf(n=2):
            for _ in range(n):
                E("new Promise(r => requestAnimationFrame(() => r()))")

        def warte(cond, s=60):
            t0 = time.time()
            while time.time() - t0 < s:
                steps(2)
                if E(f"!!({cond})"):
                    return True
                raf(1)
                time.sleep(0.1)
            print('note not reached:', cond[:120], flush=True)
            return False

        def bild(name):
            lib.page_shot(pg, OUT, name)

        def sage(*a):
            print('     ', *a, round(time.time() - T0), 's', flush=True)

        # the sign after one has stood there for a moment (kommt: it has to come, a little longer then)
        # (what lies before one's eyes is judged with the camera of the last picture drawn: on a slow machine the steps of the clock alone would still judge the view from before)
        def wink(kommt=True):
            E("DIRTY.frame = true")
            raf(2)
            steps(10)
            for _ in range(10):
                raf(1)
                if not kommt or J("GGGENUSS.stand()")['wink']:
                    break
                steps(4)
            raf(1)
            return J("GGGENUSS.stand()")

        # a picture for the eye: what stands on the page has faded in
        def foto(name, s=0.5):
            raf(1)
            time.sleep(s)
            bild(name)

        # ---------------- only pictures: a finished garden ----------------
        def runde():
            E("GGFERTIG.zeige('abendgarten').then(r => { window.__f = 1; }).catch(e => { window.__f = 'x' + e; }); 0")
            warte("window.__f", 120)
            steps(10)
            lib.settle_light(pg)
            pg.click('#ggtop [data-genuss]')
            warte("!GGANSICHT.fliegt", 40)
            steps(30)
            foto('r01_ankunft', 2)
            A = J("(() => { const P = GAME.P, m = [P.x, P.y, P.feet], out = []; for (const a of KERN.acts()) { let p = null, l = null; try { p = typeof a.pos === 'function' ? a.pos() : a.pos; if (!p) continue; [P.x, P.y, P.feet] = [p[0], p[1], KERN.ground(p[0], p[1]) || 0]; l = a.label(); } catch (e) {} if (l) out.push([a.id, l, p]); } [P.x, P.y, P.feet] = m; return out; })()")
            sage('uses', len(A))

            def hin(teil, d=1.6, i=0, name=None, druck=None):
                L = [q for q in A if teil in q[1]]
                if len(L) <= i:
                    return sage('none', teil)
                E(f"GT.stell({json.dumps(L[i][2])}, {d}, 0, GB3D.LIVE.get(+(({json.dumps(L[i][0])}.match(/^gginnen:(\\d+)/) || [])[1])) || null)")
                a = wink()
                sage(teil, L[i][0], a)
                if name:
                    foto(name)
                if druck:
                    pg.keyboard.press('e')
                    steps(30)
                    foto(druck, 1.4)
                    if E("!!PLAY.seat"):
                        pg.keyboard.press('Escape')
                        steps(14)

            hin('Bank aus einem halben Stamm', 1.7, 0, 'r02_bank')
            hin('Holz einlegen', 1.9, 0, 'r03_feuer', 'r04_feuer_an')
            hin('Breiter Holzsessel', 1.5, 1, None, 'r05_sitzen')
            E("GGGENUSS.zeit('abend'); 0")
            steps(4)
            lib.settle_light(pg)
            steps(30)
            hin('Breiter Holzsessel', 1.5, 1, None, 'r06_sitzen_abend')
            hin('Laternen anzünden', 1.6, 0, 'r07_laternen', 'r08_laternen_an')
            hin('Bank am Bach', 1.6, 0, 'r09_bach', 'r10_bach_sitzen')
            E("GGGENUSS.zeit('nacht'); 0")
            steps(4)
            lib.settle_light(pg)
            steps(40)
            hin('Bauernstuhl', 1.7, 0, 'r11_tisch_nacht')
            e = J("GGGENUSS.eingang()")
            E(f"Object.assign(GAME.P, {{ x: {e['x']}, y: {e['y']}, yaw: {e['yaw']}, pitch: -3, feet: KERN.ground({e['x']}, {e['y']}) }})")
            steps(30)
            foto('r12_nacht')
            pg.keyboard.press('Escape')
            warte("!GGANSICHT.fliegt", 40)
            steps(8)
            foto('r13_zurueck', 1.2)
            E("MODUS.open(); 0")
            foto('r14_startseite', 1.2)

        try:
            if not E("!!(window.GG && GG.on)"):
                E("KERN.scenario('gartenbau').run()")
                warte("window.GG && GG.on")
            E(HELF)
            if RUNDE:
                runde()
                return
            E("GGGENUSS.vergiss(); GAME.setView3(false); for (const it of GBAU.state.items.slice()) GBAU.remove(it.id)")
            steps(4)
            X, Y, frei = J("GT.frei()")
            sage('the freest spot', X, Y, frei)
            D = {
                'bank': f"GT.setz('bank', {X}, {Y}, 180)",
                'laterne': f"GT.setz('laterne', {X + 1.6}, {Y - 0.2}, 180)",
                'feuer': f"GT.setz('feuerschale', {X - 4.2}, {Y - 3.8}, 180)",
                'tisch': f"GT.setz('tisch-rund', {X - 3}, {Y - 0.5}, 180)",
                'grill': f"GBAU.add('grill', {X + 4.2}, {Y - 2}, {{ az: 270 }})",
                'laube': f"GBAU.add('laube', {X - 0.5}, {Y + 5.5}, {{ az: 270 }})",
                'kueche': f"GBAU.add('hirnkueche', {X + 5}, {Y + 1.6}, {{ az: 0 }})",
                'teich': f"GBAU.add('teich-rund', {X - 6}, {Y + 2.4}, {{ az: 270 }})",
            }
            D = {k: E(v) for k, v in D.items()}
            ok = warte("GBAU.state.items.length === 8 && GBAU.state.items.filter(it => it.typ === 'ding').every(it => { const i = GGINNEN.info(it.id); return i && i.da === i.n; })", 90)
            ck('bench, lantern, fire bowl, table, barbecue, arbour, kitchen and pond stand in the draft', ok, json.dumps(D))
            E(f"GG.waehle('bau', {D['bank']}); GG.ansicht('vogel', {{ ganz: true, sofort: true }})")
            warte("!GGANSICHT.fliegt", 30)
            steps(8)
            raf(3)
            # (a tool still in the hand from the workshop: it must not hang before one's eyes)
            E("KERN.acts().find(a => a.id === 'take:ringschluessel').run(); 0")
            steps(2)
            HAND = "[PLAY.carry && PLAY.carry.id, PLAY.inv.sel, PLAY.inv.slots.filter(Boolean).length]"
            hand = J(HAND)
            vor, entw = J("GT.lage()"), E("GT.entwurf()")
            hebel = J("[...document.querySelectorAll('#ggtop .gg-ber')].map(b => b.textContent.trim())")
            ck('„Genießen“ is the third area of the bar on top, the tools are as many as before', hebel == ['Garten', 'Werkstatt', 'Genießen'] and E("!GG.werkzeugAn('geniessen')"), json.dumps(hebel, ensure_ascii=False))
            if BILDER:
                bild('vorher')

            # ---------------- in ----------------
            pg.click('#ggtop [data-genuss]')
            fl = E("GGANSICHT.fliegt")
            ok = warte("!GGANSICHT.fliegt", 40)
            steps(6)
            time.sleep(0.8)
            raf(3)
            s = J("({ an: GGGENUSS.an, m: GAME.P.mode, drin: GPLAN.RULES.inPoly(GAME.P.x, GAME.P.y, GPLAN.site().boundary), sel: GG.sel, arm: GG.armiert })")
            ck('one click leads down on foot into the garden, softly, nothing in the hand', fl and ok and s['an'] and s['m'] == 'walk' and s['drin'] and not s['sel'] and not s['arm'], json.dumps(s))
            h = J(HAND)
            ck('the hands are empty, the tool waits, what is chosen in the bar stays', hand[0] == 'ringschluessel' and h[0] is None and h[1:] == hand[1:], json.dumps([hand, h]))
            si, w = J("GT.sicht()"), E("GT.worte()")
            ck('nothing of the workplace is to be seen', set(si) <= {'gggwink', 'gggzeile', 'gggzurueck', 'loading'} and 'anfassen' not in w and 'Bibliothek' not in w, json.dumps([si, w], ensure_ascii=False))
            bild('ankunft')

            # ---------------- only close to a thing, only when one looks at it ----------------
            E(f"GT.vor({D['bank']}, 'Hinsetzen', 4.6)")
            fern = wink(False)
            E(f"GT.vor({D['bank']}, 'Hinsetzen', 1.7, 75)")
            vorbei = wink(False)
            E(f"GT.vor({D['bank']}, 'Hinsetzen', 1.7)")
            nah = wink()
            ck('a sign only close to the bench and looking at it', fern['wink'] == '' and vorbei['wink'] == '' and nah['wink'] == 'Hinsetzen', json.dumps([fern['wink'], vorbei['wink'], nah], ensure_ascii=False))
            # (it is set with the camera of the last picture drawn and then follows softly: give a slow machine these pictures)
            for _ in range(6):
                steps(5)
                raf(1)
            q = J("(() => { const r = document.querySelector('#gggwink').getBoundingClientRect(); return [r.left + 12, r.top + 12, innerWidth, innerHeight, document.querySelectorAll('#gggwink').length]; })()")
            ck('… at the thing, in the middle of the picture', 0.2 < q[0] / q[2] < 0.8 and 0.2 < q[1] / q[3] < 0.95, json.dumps(q))
            bild('bank')

            # ---------------- sitting ----------------
            pg.keyboard.press('e')
            steps(12)
            sitzt = J("({ sitz: !!PLAY.seat, wink: GGGENUSS.stand().wink })")
            steps(80)
            time.sleep(1.2)
            ruht = J("GGVERWEILEN.stand()")
            if BILDER:
                bild('sitzen')
            ck('E sits down, one comes to rest, no sign then', sitzt['sitz'] and ruht['ruht'] and not J("GGGENUSS.stand()")['wink'], json.dumps([sitzt, ruht]))
            pg.keyboard.press('Escape')
            steps(14)
            ck('Esc gets one up and one is still in the garden', E("!PLAY.seat && GGGENUSS.an && document.body.dataset.gggenuss === '1'"))

            # ---------------- light with a click, fire with one key, a door, the barbecue, the table ----------------
            E(f"GT.vor({D['laterne']}, 'Laterne', 1.4)")
            a = wink()
            pg.mouse.click(640, 300)
            steps(12)
            if BILDER:
                bild('laterne')
            ck('a click lights the lantern', 'Laterne' in a['wink'] and E(f"GGNUTZEN.lampen({D['laterne']}).some(l => l.an)"), json.dumps(a, ensure_ascii=False))
            E(f"GT.vor({D['feuer']}, 'Holz|Feuer', 1.7)")
            a = wink()
            pg.keyboard.press('e')
            steps(12)
            z = J("[...GGFEUER.Q.values()].map(q => [q.id, q.brennt])")
            t = E("(e => (e.hidden ? '' : e.className + ': ' + e.textContent))(document.getElementById('npcsub'))")
            ck('one key lights the fire, without a word of advice', a['wink'] == 'Feuer anzünden' and [D['feuer'], True] in z and not t.startswith('think'), json.dumps([a, z, t], ensure_ascii=False))
            if BILDER:
                bild('feuer')
            k = E(f"Object.keys(DOORS).find(k => k.startsWith('gbau:{D['laube']}'))")
            E(f"(() => {{ const d = DOORS['{k}']; GT.stell([d.pos[0], d.pos[1], d.z + 1], 1.5, 0, GB3D.LIVE.get({D['laube']})); }})()")
            a = wink()
            pg.keyboard.press('e')
            steps(30)
            if BILDER:
                bild('tuer')
            ck('the door of the arbour opens', 'öffnen' in a['wink'] and E(f"DOORS['{k}'].t > 0.9"), json.dumps([k, a], ensure_ascii=False))
            E(f"GT.vor({D['grill']}, 'Grill', 1.5)")
            a = wink()
            pg.keyboard.press('e')
            steps(12)
            if BILDER:
                bild('grill')
            ck('the barbecue, that could do nothing before, burns', a['wink'] == 'Grill anzünden' and E(f"[...GGFEUER.Q.values()].some(q => q.id === {D['grill']} && q.brennt)"), json.dumps(a, ensure_ascii=False))
            E(f"GT.vor({D['tisch']}, 'Tee', 1.3)")
            a = wink()
            pg.keyboard.press('e')
            ok = warte("[...GGGENTUN.GEDECKT.values()].some(Boolean)", 25)
            ck('tea on the table, for this walk', a['wink'] == 'Tee hinstellen' and ok, json.dumps(a, ensure_ascii=False))
            if BILDER:
                bild('tisch')

            E(f"GT.vor({D['kueche']}, 'Herd', 1.2)")
            a = wink()
            if BILDER:
                bild('kueche')
            pg.keyboard.press('e')
            steps(12)
            ck('the cooker of the outdoor kitchen burns', a['wink'] == 'Herd anmachen' and E(f"[...GGFEUER.Q.values()].some(q => q.id === {D['kueche']} && q.brennt)"), json.dumps(a, ensure_ascii=False))
            if BILDER:
                bild('kueche_an')
            # (the pond: from outside its edge, looking to its middle)
            E(f"GT.stell([{X - 6}, {Y + 2.4}, KERN.ground({X - 6}, {Y + 2.4})], 2.1, 0, GB3D.LIVE.get({D['teich']})); GAME.P.pitch = -38")
            a = wink()
            if BILDER:
                bild('teich')
            pg.keyboard.press('e')
            steps(20)
            sitz = E("!!PLAY.seat")
            if BILDER:
                foto('teich_sitzen', 1)
            pg.keyboard.press('Escape')
            steps(40)
            ck('feet in the pond, and up again', a['wink'] == 'Füße ins Wasser' and sitz and E("!PLAY.seat && GGGENUSS.an"), json.dumps(a, ensure_ascii=False))

            # ---------------- a word the first time, then a dot ----------------
            E(f"GT.vor({D['laterne']}, 'Laterne', 1.4)")
            a = wink()
            ck('used once it is only a dot, nothing about the grass around it', a['wink'] == '•', json.dumps([a, J("GGGENUSS.oft()")], ensure_ascii=False))

            # ---------------- evening and night ----------------
            t0 = E("CLOCK.t")
            pg.keyboard.press('t')
            steps(4)
            ab = J("({ z: GGGENUSS.S.zeit, t: CLOCK.t % 1440, el: DN.sky(DN.jdOf(CLOCK.t)).sunEl })")
            if BILDER:
                lib.settle_light(pg)
                bild('abend')
            pg.keyboard.press('t')
            steps(4)
            lib.settle_light(pg)
            steps(20)
            na = J("({ z: GGGENUSS.S.zeit, t: CLOCK.t % 1440, el: DN.sky(DN.jdOf(CLOCK.t)).sunEl, licht: GGABEND.an })")
            ck('T: evening, then night with the lights on', ab['z'] == 'abend' and 2 < ab['el'] < 12 and na['z'] == 'nacht' and na['el'] < -5 and na['licht'], json.dumps([t0, ab, na]))
            bild('nacht')

            # ---------------- T held and the wheel: a quarter of an hour a notch ----------------
            t0 = E("CLOCK.t % 1440")
            pg.mouse.move(640, 300)
            pg.keyboard.down('t')
            for _ in range(4):
                pg.mouse.wheel(0, 100)
            time.sleep(0.3)
            pg.keyboard.up('t')
            steps(12)
            t1 = E("CLOCK.t % 1440")
            ck('T held and the wheel: an hour earlier in four notches', abs((round(t0 / 15) * 15 - 60) - t1) < 3 and E("GGGENUSS.S.zeit") == 'hand', json.dumps([t0, t1]))

            # ---------------- the planner's keys are asleep ----------------
            for k in ('b', 'g', 'r', '1', 'Delete', 'Tab', 'Control+z'):
                pg.keyboard.press(k)
                steps(1)
            s = J("({ m: GAME.P.mode, an: GGGENUSS.an, arm: GG.armiert, pop: GG.fenster })")
            ck('the keys of the workplace do nothing here', s['m'] == 'walk' and s['an'] and not s['arm'] and not s['pop'], json.dumps(s))

            # ---------------- back ----------------
            pg.keyboard.press('Escape')
            warte("!GGANSICHT.fliegt", 40)
            steps(8)
            time.sleep(1.0)
            raf(3)
            nach = J("GT.lage()")
            gleich = nach['mode'] == vor['mode'] and all(abs(nach[k] - vor[k]) < 0.02 for k in ('r', 'az', 'el', 'e0')) and all(abs(a - b) < 0.02 for a, b in zip(nach['tgt'], vor['tgt'])) and abs(nach['t'] - vor['t']) < 3
            ck('Esc leads back to the same view and hour', gleich and not E("GGGENUSS.an"), json.dumps([vor, nach]))
            ck('the tool is in the hand again', J(HAND) == hand, json.dumps(J(HAND)))
            E("PLAY.clearInv(); 0")
            jetzt = E("GT.entwurf()")
            wo = next((i for i, (p, q) in enumerate(zip(jetzt, entw)) if p != q), min(len(jetzt), len(entw)))
            ck('the draft is as it was, to the last figure', jetzt == entw, '' if jetzt == entw else json.dumps([entw[max(0, wo - 60) : wo + 90], jetzt[max(0, wo - 60) : wo + 90]], ensure_ascii=False))
            ck('the bench is chosen again, tea and barbecue are gone', E(f"!!GG.sel && GG.sel.id === {D['bank']} && !GGGENTUN.GEDECKT.size && ![...GGFEUER.Q.keys()].some(k => String(k).startsWith('genuss'))"), json.dumps(J("GG.sel")))
            si = J("GT.sicht()")
            ck('the workplace is back', 'ggtop' in si and 'gghebel' in si and 'gggzurueck' not in si, json.dumps(si))

            # ---------------- on foot: L in, L out, at the same place ----------------
            E(f"GG.waehle(null); GGANSICHT.geh('fuss', {{ x: {X - 1}, y: {Y - 4}, yaw: 20, fokus: null, sofort: true }})")
            steps(8)
            raf(3)
            a = J("[GAME.P.x, GAME.P.y, GAME.P.yaw]")
            pg.keyboard.press('l')
            steps(8)
            b0 = J("[GAME.P.x, GAME.P.y, GAME.P.yaw, GGGENUSS.an]")
            E("GAME.P.x += 3; GAME.P.yaw += 50")
            steps(4)
            pg.keyboard.press('l')
            steps(6)
            c = J("[GAME.P.x, GAME.P.y, GAME.P.yaw, GGGENUSS.an, GAME.P.mode]")
            ck('L on foot: one stays where one is, and comes back there', b0[3] and all(abs(p - q) < 0.05 for p, q in zip(a, b0)) and not c[3] and c[4] == 'walk' and all(abs(p - q) < 0.05 for p, q in zip(a, c)), json.dumps([a, b0, c]))
            # … and there the planner's own word is back: that is its place (V65: a plate at what one looks at, gg/gg_zufuss.js – until then „… anfassen“ on the button of the action)
            E(f"GT.vor({D['bank']}, 'Hinsetzen', 3.4)")
            q = J(f"(i => {{ const v = new THREE.Vector3(i.x, (KERN.ground(i.x, i.y) || 0) + 0.45, -i.y).project(GAME.cam), r = document.querySelector('#stage canvas').getBoundingClientRect(); return [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height]; }})(GBAU.state.items.find(i => i.id === {D['bank']}))")
            pg.mouse.move(q[0] - 60, q[1] + 60)
            steps(3)
            pg.mouse.move(q[0], q[1])
            steps(14)
            w = E("(e => (e && !e.hidden ? e.innerText.replace(/\\s+/g, ' ') : ''))(document.querySelector('.gg-zf-tafel'))")
            ck('in the planner one can still take the bench: a click chooses it', 'wählen' in w, w)
            ck('no use failed on the way', not J("GGGENUSS.stand()")['fehl'], json.dumps(J("GGGENUSS.stand()")))
        finally:
            ck.errors(errs)
            ck.done()


main()
