# natur-verweilen (Falko, 23.12.2026: „… in der Hängematte liegen, die Seele baumeln lassen, vielleicht im Buch blättern … Musik, die man ein- und
# ausschalten kann … Zeit in dem Garten zu verbringen“): one walks up to a hammock, lies down in it with E, comes to rest (the controls go, a small bar
# stays), it swings and dies away, a nudge sets it going, the eyes close and open, the wheel goes nearer; „Bis zum Abend“ runs the day to dusk while the
# fire and the lanterns come on one after the other; Esc gets one up and everything is as before. Pictures: out/natur_verweilen/*.jpg|png.
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9220 --serve natur_verweilen
#   … --serve natur_verweilen:matte      only one part: matte, buch, musik, hin, krone, abend, heute
import sys, os, time, json, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
ARG = sys.argv[2].split(',') if len(sys.argv) > 2 and sys.argv[2] else []
OUT = lib.out('natur_verweilen')
ck = lib.Checks('natur_verweilen')
W, H = 1180, 700

HELF = """window.NV = {
  // a thing alone in the garden, as gg/gg_einrichten.js sets it; its front looks to the compass direction `front`
  setz(d, x, y, front) { const m = GBINNEN.ding(d).mass, r1 = v => Math.round(v * 10) / 10;
    return GBAU.add('ding', r1(x), r1(y), { az: (((Math.round(front) + 90) % 360) + 360) % 360, o: { w: r1(Math.max(0.3, m[0] + 0.2)), d: r1(Math.max(0.3, m[2] + 0.2)), h: r1(Math.max(0.2, m[1])), moebel: [{ d, x: 0, y: 0, az: 90 }] } }); },
  zu: (x, y, tx, ty) => (Math.atan2(tx - x, ty - y) * 180) / Math.PI,
  // how far the nearest small thing of today stands (the young trees in the meadow, tables, tubs)
  dinge: () => GBBEST.dinge().map(d => d.r && d.r.c).filter(Boolean),
  // the freest spot of the lawn: far from buildings, trees, paths, the brook and the boundary
  frei() { const S = GPLAN.site(), R = GPLAN.RULES, b = S.boundary, D = NV.dinge(); let best = null, x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (const p of b) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
    for (let x = x0; x <= x1; x += 0.5) for (let y = y0; y <= y1; y += 0.5) { if (!R.inPoly(x, y, b)) continue;
      let d = R.edgeDist(x, y, b) - 0.5;
      for (const h of S.buildings) d = Math.min(d, R.inPoly(x, y, h.foot) ? -1 : R.edgeDist(x, y, h.foot));
      for (const t of S.trees) d = Math.min(d, Math.hypot(x - (t.x ?? t[0]), y - (t.y ?? t[1])) - 0.6);
      for (const c of D) d = Math.min(d, Math.hypot(x - c[0], y - c[1]) - 0.8);
      if (S.brook) d = Math.min(d, S.brook(x, y) - 2);
      if (!best || d > best[2]) best = [x, y, +d.toFixed(2)]; }
    return best; },
  // a spot a to b metres from a building of today, as far as possible from everything else; and which way leads away from the house
  bei(key, a, b) { const S = GPLAN.site(), R = GPLAN.RULES, H = S.buildings.find(q => q.key === key), c = H.foot.reduce((s, p) => [s[0] + p[0] / H.foot.length, s[1] + p[1] / H.foot.length], [0, 0]), D = NV.dinge(); let best = null;
    for (let x = c[0] - 14; x <= c[0] + 14; x += 0.5) for (let y = c[1] - 14; y <= c[1] + 14; y += 0.5) { if (!R.inPoly(x, y, S.boundary) || R.inPoly(x, y, H.foot)) continue;
      const e = R.edgeDist(x, y, H.foot); if (e < a || e > b) continue;
      let d = R.edgeDist(x, y, S.boundary) - 0.5;
      for (const h of S.buildings) if (h !== H) d = Math.min(d, R.inPoly(x, y, h.foot) ? -1 : R.edgeDist(x, y, h.foot));
      for (const t of S.trees) d = Math.min(d, Math.hypot(x - t[0], y - t[1]) - 0.6);
      // nothing small stands at the fire, on the bench two metres farther out, or between the two
      const l = Math.hypot(x - c[0], y - c[1]);
      for (const w of [0, 1, 2]) for (const q of D) d = Math.min(d, Math.hypot(x + (w * (x - c[0])) / l - q[0], y + (w * (y - c[1])) / l - q[1]) - 0.8);
      if (S.brook) d = Math.min(d, S.brook(x, y) - 2);
      if (!best || d > best.d) best = { x, y, d: +d.toFixed(2) }; }
    const n = Math.hypot(best.x - c[0], best.y - c[1]); return Object.assign(best, { ax: (best.x - c[0]) / n, ay: (best.y - c[1]) / n }); },
  // two trees of today with room for a hammock between them: the middle, which way they stand to each other, how far apart
  paar() { const S = GPLAN.site(), R = GPLAN.RULES, T = S.trees.filter(t => t[3] > 3 && t[2] > 1.2); let best = null;
    for (let i = 0; i < T.length; i++) for (let j = i + 1; j < T.length; j++) { const [a, b] = [T[i], T[j]], l = Math.hypot(a[0] - b[0], a[1] - b[1]); if (l < 4.2 || l > 11) continue;
      const x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2; if (!R.inPoly(x, y, S.boundary) || S.buildings.some(h => R.inPoly(x, y, h.foot) || R.edgeDist(x, y, h.foot) < 2) || (S.brook && S.brook(x, y) < 8)) continue;
      // … no third crown over it: in the thicket by the brook one would lie in the middle of the leaves
      if (S.trees.some(t => t !== a && t !== b && Math.hypot(t[0] - x, t[1] - y) - t[2] < 1.5)) continue;
      const w = Math.min(a[2], b[2]) * 2 - Math.abs(l - 5.5); if (!best || w > best.w) best = { x, y, l: +l.toFixed(2), w: +w.toFixed(2), az: NV.zu(a[0], a[1], b[0], b[1]), arten: [a[4], b[4]] }; }
    return best; },
  zeit(h) { CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + h * 60; DN.update(true); },
  progs: () => (GAME.R.info.programs || []).filter(p => !p.pavAnkunft).length, // (without what comes later on purpose, as lib.progs_liste counts)
  // the shader programs that came since merk(), each with the meshes drawn with it: wer() looks who uses which one now (called at every stop, for what one
  // rests with is put away again); the depth picture for a shadow belongs to nobody
  WER: new Map(), merk() { NV.P0 = new Set((GAME.R.info.programs || []).map(p => p.cacheKey)); },
  wer() { for (const S of [GAME.scene, GGBUCH.T && GGBUCH.T.g]) if (S) S.traverse(o => { for (const m of [].concat(o.material || [])) { const q = GAME.R.properties.get(m).programs; if (!q) continue;
      let n = o, name = ''; while (n && !name) { name = n.name; n = n.parent; }
      for (const k of q.keys()) { if (!NV.WER.has(k)) NV.WER.set(k, new Set()); NV.WER.get(k).add(name || m.name || m.type); } } }); },
  neu() { NV.wer(); return (GAME.R.info.programs || []).filter(p => !p.pavAnkunft && !NV.P0.has(p.cacheKey)).map(p => [p.name, ...[...(NV.WER.get(p.cacheKey) || [])].slice(0, 5)]); },
  // which controls can still be seen: children of the 3D panel with any opacity and size
  sichtbar: () => [...document.querySelectorAll('#p-3d > *')].filter(e => { const s = getComputedStyle(e), r = e.getBoundingClientRect(); return e.id !== 'stage' && !e.hidden && s.display !== 'none' && +s.opacity > 0.02 && s.visibility !== 'hidden' && r.width > 2 && r.height > 2; }).map(e => e.id || e.className),
  geh(x, y, tx, ty, pitch) { const P = GAME.P; P.x = x; P.y = y; P.feet = KERN.ground(x, y) || 0; P.yaw = NV.zu(x, y, tx, ty); P.body = P.yaw; P.pitch = pitch ?? -12; },
}; 0"""


def main():
    with lib.browser() as b:
        errs = []
        pg = lib.page(b, W, H, errs, tier=os.environ.get('TIER', 'mittel'))
        # the garden of today, the old garage on its slab (Falko, 23.12.2026: the big pavilion is only an idea to add)
        lib.boot(pg, port, '?gg&lage=echt&modus=garten&bauphase=0')
        E = pg.evaluate
        J = lambda js: json.loads(pg.evaluate('JSON.stringify(' + js + ')'))

        def steps(n=4, dt=0.05):
            for _ in range(n):
                E(f"GAME.step({dt})")

        def warte(cond, s=60):
            t0 = time.time()
            while time.time() - t0 < s:
                steps(2)
                if E(f"!!({cond})"):
                    return True
                time.sleep(0.3)
            return False

        def bild(name):
            E("GAME.shot()")
            lib.page_shot(pg, OUT, name)

        def teil(n):
            return not ARG or n in ARG

        try:
            E("localStorage.removeItem('pav-gbau-v1')")
            E("KERN.scenario('gartenbau').run()")
            steps(10)
            time.sleep(1.0)
            E(HELF)
            E("NV.zeit(15.6)")
            lib.settle_light(pg)
            E("for (const it of GBAU.state.items.slice()) GBAU.remove(it.id)")
            steps(4)
            C = J("NV.frei()")
            X, Y = C[0], C[1]
            print('the freest spot', C, flush=True)
            # a corner to stay in: the hammock and the radio on the lawn; before the wooden house a fire bowl, a bench that looks at it, two lanterns
            hm = E(f"NV.setz('haengematte', {X}, {Y + 1.2}, 200)")
            F = J("NV.bei('holzhaus', 3, 6)")
            print('before the wooden house', F, flush=True)
            at = lambda weg, quer: (F['x'] + F['ax'] * weg - F['ay'] * quer, F['y'] + F['ay'] * weg + F['ax'] * quer)
            fs = E(f"NV.setz('feuerschale', {F['x']}, {F['y']}, 180)")
            bx, by = at(2.05, 0.25)
            bk = E(f"NV.setz('bank', {bx}, {by}, NV.zu({bx}, {by}, {F['x']}, {F['y']}))")
            la = E("NV.setz('laterne', %f, %f, 180)" % at(1.2, 1.55))
            sl = E("NV.setz('sturmlaterne', %f, %f, 180)" % at(-0.7, -1.3))
            rd = E(f"NV.setz('radio', {X + 1.5}, {Y - 0.2}, 200)")
            ok = warte("GBAU.state.items.length >= 6 && GBAU.state.items.every(it => { const i = GGINNEN.info(it.id); return i && i.da === i.n; })", 90)
            ck('the hammock, bench, fire bowl and lanterns stand in the garden', ok, json.dumps(J("GBAU.state.items.map(i => [i.id, i.typ, (i.o.moebel || []).map(m => m.d)])")))
            E("GBAU.view('walk')")
            steps(6)
            p0 = E("NV.progs()")
            E("NV.merk()")

            # ---------------- the hammock in the afternoon ----------------
            if teil('matte') or teil('buch') or teil('musik'):
                w = J(f"(() => {{ const L = GB3D.LIVE.get({hm}), n = GBINNEN.nutzenR(L.B.innen.raum, L.B.innen.liste)[0], a = GB3D.toSite(L.r, n.x, n.y), s = GB3D.toSite(L.r, n.x, n.y + 1.0); return {{ a, s }}; }})()")
                E(f"NV.geh({w['s'][0]}, {w['s'][1]}, {w['a'][0]}, {w['a'][1]}, -14)")
                steps(10)
                t0 = time.time()
                E("GGMATTE.baue()")
                print('MATTE built in', J("GGMATTE.S"), flush=True)
                bild('matte_davor')
                lbl = E("PLAY.best ? PLAY.best.label() : null")
                pg.keyboard.press('e')
                steps(8, 0.1)
                bild('matte_hinein')
                steps(24, 0.1)
                st = J("GGVERWEILEN.stand()")
                ck('E lies down in the hammock, over its edge', bool(lbl) and 'Hinlegen' in str(lbl) and st['an'] and st['matte'] and st['matte']['k'] == 1, f"label {lbl} {json.dumps(st)}")
                steps(16, 0.1)
                time.sleep(1.2)
                st = J("GGVERWEILEN.stand()")
                si = J("NV.sichtbar()")
                ck('after three seconds only the small bar is left', st['ruht'] and set(si) <= {'vwleiste', 'vwzeile', 'loading'}, json.dumps(si))
                kn = J("[...document.querySelectorAll('#vwleiste button')].map(b => b.textContent.trim())")
                ck('the bar has what one needs', all(any(k in t for t in kn) for k in ('Bis zum', 'Augen', 'Aufstehen')), json.dumps(kn, ensure_ascii=False))
                bild('matte_nachmittag')
                lib.shot(pg, OUT, 'matte_blick')
                E("NV.wer()")
                print('LYING', json.dumps(J("({ calls: GAME.R.info.render.calls, tris: GAME.R.info.render.triangles, programs: NV.progs() })")), 'programs before', p0, flush=True)
                # the pendulum: a nudge, its period, dying away
                E("GGMATTE.Z.s.w = 0; GGMATTE.Z.s.v = 0; GGVERWEILEN.stups()")
                T = J("(() => { const S = GGMATTE.Z.s, z = []; let t = 0, a = S.w, m = 0; for (let i = 0; i < 700; i++) { GGMATTE.takt(0.01); t += 0.01; m = Math.max(m, Math.abs(S.w)); if (a < 0 && S.w >= 0) z.push(t); a = S.w; } return { T: (z.at(-1) - z[0]) / (z.length - 1), soll: GGMATTE.PEND.T, grad: m * 57.3, am: GGMATTE.weite() * 57.3 }; })()")
                ck('it swings with a real period and loses its swing', abs(T['T'] - T['soll']) < 0.06 and 4 < T['grad'] < 18 and T['am'] < T['grad'] * 0.9, json.dumps(T))
                E("GGVERWEILEN.stups()")
                steps(6, 0.05)
                bild('matte_schwingt')
                # looking down at oneself, up into the sky
                E("GAME.P.pitch = -24")
                steps(2)
                lib.shot(pg, OUT, 'matte_unten')
                E("GAME.P.pitch = 40; GAME.P.yaw += 25")
                steps(2)
                lib.shot(pg, OUT, 'matte_oben')
                E("GAME.P.pitch = 13; GAME.P.yaw -= 25")
                # nearer
                f0 = E("GAME.cam.fov")
                pg.mouse.move(W / 2, H / 2)
                pg.mouse.wheel(0, -700)
                steps(20)
                E("GAME.shot()")
                f1 = E("GAME.cam.fov")
                ck('the wheel goes nearer softly', f1 < f0 - 12, f"{f0:.1f} → {f1:.1f}")
                pg.mouse.wheel(0, 3000)
                steps(20)
                # eyes closed
                pg.keyboard.press('c')
                steps(4)
                ZU = "getComputedStyle(document.querySelector('#vwlider i')).transform"
                t0 = time.time()
                while time.time() - t0 < 12 and not ('0, 0)' in str(E(ZU)) or E(ZU) == 'none'):
                    time.sleep(0.2)
                zu = E(ZU)
                bild('matte_augen_zu')
                ck('closed eyes', E("GGVERWEILEN.stand().zu") and ('0, 0)' in str(zu) or zu == 'none'), str(zu))
                pg.keyboard.press('c')
                steps(4)
                time.sleep(1.4)
                ck('… and open again', E("!GGVERWEILEN.stand().zu && document.getElementById('vwlider').hidden"))

            # ---------------- the garden book, lying there ----------------
            if teil('buch'):
                E("GAME.P.pitch = 13")
                pg.keyboard.press('b')
                steps(16, 0.1)
                time.sleep(0.4)
                steps(10)
                q = J("GGBUCH.stand()")
                ck('B takes the garden book up: held before one’s eyes, left and right pages', q['offen'] and q['auf'] == 1 and q['held'] and q['n'] >= 12 and q['n'] % 2 == 0, json.dumps(q))
                inh = J("GGBUCH.S.seiten.map(s => s.titel || s.name || s.art)")
                ck('the trees that stand here and the poems are in it', any('baum' in t or t in ('Weide', 'Schwarzerle') for t in inh) and 'Mondnacht' in inh, json.dumps(inh, ensure_ascii=False)[:400])
                bild('buch_titel')
                pg.keyboard.press('ArrowRight')
                steps(4, 0.1)
                k = E("GGBUCH.S.w ? GGBUCH.S.w.p : null")
                bild('buch_blaettert')
                steps(5, 0.1)
                bild('buch_faellt')
                steps(12, 0.1)
                ck('the arrow key turns a page over', k is not None and 0.05 < k < 0.95 and E("GGBUCH.S.i") == 1, f"on its way {k}, now {E('GGBUCH.S.i')}")
                steps(8)
                bild('buch_tag')
                wo = lambda x, y: J(f"(() => {{ const g = GGBUCH.T.g; GGBUCH.stelle(); g.updateWorldMatrix(true, false); const v = g.localToWorld(GAME.cam.position.clone().set({x}, {y}, 0.02)).project(GAME.cam), r = GAME.R.domElement.getBoundingClientRect(); return [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height]; }})()")
                pg.mouse.click(*wo(0.11, 0.03))
                steps(16, 0.1)
                i2 = E("GGBUCH.S.i")
                a, z = wo(0.12, -0.03), wo(-0.1, -0.03)
                yaw = E("GAME.P.yaw")
                pg.mouse.move(*a)
                pg.mouse.down()
                for f in (0.25, 0.5, 0.75):
                    pg.mouse.move(a[0] + (z[0] - a[0]) * f, a[1])
                    steps(3)
                hz = E("GGBUCH.S.w ? GGBUCH.S.w.p : null")
                pg.mouse.move(*z)
                steps(4)
                pg.mouse.up()
                steps(14, 0.1)
                i3 = E("GGBUCH.S.i")
                ck('a click on the right page turns it, dragging takes a page along', i2 == 2 and hz is not None and 0.2 < hz < 0.98 and i3 == 3 and abs(E("GAME.P.yaw") - yaw) < 0.01, json.dumps([i2, hz, i3]))
                pg.mouse.click(*wo(-0.11, 0.03))
                steps(16, 0.1)
                ck('… and a click on the left one turns back', E("GGBUCH.S.i") == 2)
                # looking up from it
                E("GAME.P.pitch += 24")
                steps(3)
                lib.shot(pg, OUT, 'buch_aufblick')
                E("GAME.P.pitch -= 24")
                # in the evening, by candlelight
                t1 = E("CLOCK.t")
                E("NV.zeit(22.1)")
                lib.settle_light(pg)
                steps(20, 0.1)
                ck('in the evening a light falls on the pages', E("GGBUCH.S.kerze") and E("GGBUCH.offen"))
                la = J("(() => { const g = GAME.scene.children.find(c => c.userData && c.userData.ding === 'laterne-haken'); if (!g) return null; g.updateMatrixWorld(true); const v = g.localToWorld(GAME.cam.position.clone().set(0.11, 0.86, 0)), d = v.distanceTo(GAME.cam.position), n = v.project(GAME.cam); return { x: +n.x.toFixed(2), y: +n.y.toFixed(2), z: +n.z.toFixed(3), d: +d.toFixed(2) }; })()")
                ck('… from a lantern one sees: on its hook beside the book, lit', E("GGBUCH.stand().laterne") == 'an' and la and 0.5 < abs(la['x']) < 0.98 and abs(la['y']) < 0.8 and la['d'] < 1.7, json.dumps([E("GGBUCH.stand().laterne"), la]))
                bild('buch_kerze')
                E("NV.wer()")
                print('READING', json.dumps(J("({ calls: GAME.R.info.render.calls, programs: NV.progs(), bilder: GGBUCH.TEX.size, ms: GGBUCH.S.ms, malMs: GGBUCH.S.malMs, hell: GGBUCH.S.hell })")), 'programs before', p0, flush=True)
                E(f"CLOCK.t = {t1}; DN.update(true)")
                pg.keyboard.press('Escape')
                steps(12, 0.1)
                ck('Esc puts the book away – one still lies there', E("!GGBUCH.offen && !GGBUCH.S.offen && GGBUCH.TEX.size === 0 && !!PLAY.seat && !GGBUCH.stand().held"))
                lib.settle_light(pg)

            # ---------------- music ----------------
            if teil('musik'):
                pg.keyboard.press('m')
                ok = warte("GGMUSIK.S.toene >= 6", 45)
                m = J("({ an: GGMUSIK.an, s: GGMUSIK.S.id, toene: GGMUSIK.S.toene, stuecke: GGMUSIK.S.stuecke, ctx: GAME.audio && GAME.audio.raw && GAME.audio.raw() ? GAME.audio.raw().ctx.state : null, q: GGMUSIK.S.q, knopf: document.querySelector('#vwleiste [data-vw=musik]') && document.querySelector('#vwleiste [data-vw=musik]').getAttribute('aria-pressed') })")
                ck('M switches the music on: tones are worked out and handed over', ok and m['an'] and m['knopf'] == 'true', json.dumps(m))
                ck('it comes from the radio that stands beside the hammock', bool(m['q']) and m['q']['art'] == 'radio' and m['q']['d'] < 5, json.dumps(m['q']))
                bild('matte_musik')
                pg.keyboard.press('n')
                steps(4)
                s2 = E("GGMUSIK.S.id")
                pg.keyboard.press('m')
                steps(4)
                ck('N another mood, M off again', s2 != m['s'] and E("!GGMUSIK.an"), f"{m['s']} → {s2}")

            # ---------------- up again: everything as before ----------------
            if teil('matte'):
                pg.keyboard.press('Escape')
                steps(8)
                r = J(f"({{ sitzt: !!PLAY.seat, ruhe: document.body.dataset.ruhe, bar: document.getElementById('vwleiste').hidden, menu: HUD.open, da: GGINNEN.dinge({hm})[0].g.children.filter(c => c.isMesh).every(m => m.visible), eigen: GGINNEN.dinge({hm})[0].g.children.length }})")
                time.sleep(1.2)
                si = J("NV.sichtbar()")
                ck('Esc gets one up: the thing whole again, the controls back, no menu', not r['sitzt'] and not r['ruhe'] and r['bar'] and r['da'] and not r['menu'] and 'ggtop' in si, json.dumps([r, si]))

            # ---------------- one click from the bird's-eye view into the hammock ----------------
            if teil('hin') and E("!PLAY.seat"):
                E("GBAU.view('3d')")
                steps(12, 0.1)
                da = lib.werkzeug(pg, 'verweilen')  # (it stands in the window „Werkzeuge“: natur-ordnung)
                flog = E("GGANSICHT.fliegt")
                ok = warte("GGVERWEILEN.an", 40)
                steps(30, 0.1)
                st = J("GGVERWEILEN.stand()")
                ck('„Verweilen“ leads from the bird’s-eye view into the hammock', da and ok and bool(st['matte']), json.dumps([da, flog, st]))
                E("PLAY.stand()")
                steps(6)

            # ---------------- a hammock between two trees of today: one looks into the crowns ----------------
            if teil('krone'):
                B = J("NV.paar()")
                print('two trees', json.dumps(B), flush=True)
                if B:
                    if E("!!PLAY.seat"):
                        E("PLAY.stand()")
                        steps(4)
                    kr = E(f"NV.setz('haengematte', {B['x']}, {B['y']}, {B['az'] + 90})")
                    warte(f"(() => {{ const i = GGINNEN.info({kr}); return i && i.da === i.n; }})()", 40)
                    E("NV.zeit(14.2)")
                    lib.settle_light(pg)
                    # set between two trees it hangs on their trunks, the stand is gone
                    E("GGVBAUM.pruefe()")
                    h = J(f"({{ n: GGVBAUM.S.haengt, da: GGINNEN.dinge({kr})[0].g.children.filter(c => c.isMesh).map(m => [m.name || m.material.name, m.visible]) }})")
                    ck('set between two trees it hangs on their trunks, without its stand', h['n'] == 1 or B['l'] > 9.3, json.dumps([B, h]))
                    qx, qy = math.sin(math.radians(B['az'] + 90)), math.cos(math.radians(B['az'] + 90))
                    E(f"NV.geh({B['x'] + qx * 4.4}, {B['y'] + qy * 4.4}, {B['x']}, {B['y']}, -7)")
                    E("window.CAM3 && (CAM3.want = false)")
                    steps(16, 0.1)
                    lib.shot(pg, OUT, 'krone_aussen')
                    E("window.CAM3 && (CAM3.want = true)")
                    w = J(f"(() => {{ const L = GB3D.LIVE.get({kr}), n = GBINNEN.nutzenR(L.B.innen.raum, L.B.innen.liste)[0]; return {{ a: GB3D.toSite(L.r, n.x, n.y), s: GB3D.toSite(L.r, n.x, n.y + 1.0) }}; }})()")
                    E(f"NV.geh({w['s'][0]}, {w['s'][1]}, {w['a'][0]}, {w['a'][1]}, -14)")
                    steps(10)
                    pg.keyboard.press('e')
                    steps(45, 0.1)
                    st = J("GGVERWEILEN.stand()")
                    ck('between two trees one looks into their crowns', st['an'] and st['matte'] and st['matte']['krone'] and st['matte']['pitch'] >= 14, json.dumps([B, st]))
                    bild('krone_leiste')
                    lib.shot(pg, OUT, 'krone')
                    pg.keyboard.press('q')
                    steps(8)
                    E(f"GBAU.remove({kr})")
                    steps(4)

            # ---------------- the radio by hand ----------------
            if teil('musik') and E("!PLAY.seat"):
                r = J(f"(() => {{ const L = GB3D.LIVE.get({rd}); return GB3D.toSite(L.r, 0, 0.75); }})()")
                E(f"NV.geh({r[0]}, {r[1]}, {X + 1.5}, {Y - 0.2}, -38)")
                steps(24, 0.1)
                l1 = E("PLAY.best ? PLAY.best.label() : null")
                E("window.CAM3 && (CAM3.want = false); GAME.P.pitch = -52")
                steps(16, 0.1)
                lib.shot(pg, OUT, 'radio')
                E("window.CAM3 && (CAM3.want = true)")
                steps(4)
                pg.keyboard.press('e')
                steps(8, 0.1)
                an = E("GGMUSIK.an")
                l2 = E("PLAY.best ? PLAY.best.label() : null")
                pg.keyboard.press('e')
                steps(8, 0.1)
                ck('standing before the radio E switches it on and off', 'Radio' in str(l1) and an and 'aus' in str(l2) and E("!GGMUSIK.an"), json.dumps([l1, an, l2], ensure_ascii=False))

            # ---------------- the bench at the fire: till the evening ----------------
            if teil('abend'):
                if E("!!PLAY.seat"):
                    E("PLAY.stand()")
                    steps(6)
                E("NV.zeit(18.2)")
                lib.settle_light(pg)
                w = J(f"(() => {{ const L = GB3D.LIVE.get({bk}), n = GBINNEN.nutzenR(L.B.innen.raum, L.B.innen.liste)[0], a = GB3D.toSite(L.r, n.x, n.y), s = GB3D.toSite(L.r, n.x, n.y + 0.8); return {{ a, s }}; }})()")
                E(f"NV.geh({w['s'][0]}, {w['s'][1]}, {w['a'][0]}, {w['a'][1]}, -18)")
                steps(10)
                lbl = E("PLAY.best ? PLAY.best.label() : null")
                pg.keyboard.press('e')
                steps(45, 0.1)
                time.sleep(1.2)
                st = J("GGVERWEILEN.stand()")
                ck('E sits down on the bench and comes to rest', bool(lbl) and 'Hinsetzen' in str(lbl) and st['ruht'], f"label {lbl} {json.dumps(st)}")
                bild('bank_nachmittag')
                L0 = J("GGVERWEILEN.lichterHier().map(l => [l.key, l.art, +l.d.toFixed(1), l.an()])")
                ck('the fire and both lanterns are known', len([l for l in L0 if l[1] == 'feuer']) == 1 and len([l for l in L0 if l[1] == 'kerze']) >= 2, json.dumps(L0))
                pg.keyboard.press('t')
                a0 = J("GGVERWEILEN.stand().abend")
                ck('„Bis zum Abend“ takes 30 to 60 seconds', a0 and 30 <= a0['dauer'] <= 60 and a0['wohin'] == 'abend', json.dumps(a0))
                folge, ts, bilder = [], [], {0.45: 'abend_gold', 0.72: 'abend_daemmert'}
                t, last = 0, -1
                while t < 75 and E("!!GGVERWEILEN.R.abend"):
                    steps(5, 0.1)
                    t += 0.5
                    s = J("({ t: CLOCK.t, el: DN.sky(DN.jdOf(CLOCK.t)).sunEl, n: GGVERWEILEN.lichterHier().filter(l => l.an()).length })")
                    ts.append((t, round(s['t'], 1), round(s['el'], 1), s['n']))
                    if s['n'] != last:
                        folge.append((t, round(s['el'], 1), s['n']))
                        last = s['n']
                    for k in list(bilder):
                        if t >= a0['dauer'] * k:
                            bild(bilder.pop(k))
                e = J("({ el: DN.sky(DN.jdOf(CLOCK.t)).sunEl, hm: CLOCK.hm(), L: GGVERWEILEN.lichterHier().map(l => l.an()), stern: DN.S ? 0 : 0 })")
                ck('the evening is there: the sun 9° under the hills', -10.5 < e['el'] < -8, json.dumps(e) + f' after {t} s')
                ck('fire and lanterns came on one after the other', all(e['L']) and len(folge) >= 3, json.dumps(folge))
                ck('the way there never runs backwards and slows down at dusk', all(b[1] >= a[1] for a, b in zip(ts, ts[1:])) and (ts[len(ts) // 4][1] - ts[0][1]) > (ts[-1][1] - ts[-len(ts) // 4][1]), json.dumps(ts[:: max(1, len(ts) // 12)]))
                steps(30, 0.1)
                lib.settle_light(pg)
                steps(10, 0.1)
                bild('feuer_abend')
                E("NV.zeit(23.4)")
                lib.settle_light(pg)
                steps(20, 0.1)
                bild('feuer_nacht')
                lib.shot(pg, OUT, 'feuer_nacht_blick')
                E("GAME.P.pitch = 34")
                steps(3)
                lib.shot(pg, OUT, 'sterne')
                E("GAME.P.pitch = -4")
                steps(2)
                pg.keyboard.press('b')
                steps(18, 0.1)
                E("GGBUCH.gehe(1)")
                steps(14, 0.1)
                bild('buch_am_feuer')
                ck('the book by the fire at night', E("GGBUCH.offen && GGBUCH.S.kerze"))
                E("NV.wer()")
                pg.keyboard.press('b')
                steps(12, 0.1)
                pg.keyboard.press('q')
                steps(8)
                ck('Q gets one up', E("!PLAY.seat && !document.body.dataset.ruhe"))
                ck('… and the lantern goes with the reader', E("GGBUCH.stand().laterne === null && !GAME.scene.children.some(c => c.userData && c.userData.ding === 'laterne-haken')"))
            # (what a seat somewhere else shows has nothing to do with resting)
            p1, neu = E("NV.progs()"), J("NV.neu()")
            # ---------------- a seat of today: the same rest there ----------------
            if teil('heute'):
                # the scene „Feierabend im Garten“ in a garden without a plan: the bench of today, low sun, music
                E("for (const it of GBAU.state.items.slice()) GBAU.remove(it.id)")
                steps(4)
                z = J("(() => { const p = GGVERWEILEN.platz(); return p && { id: p.a.id, vor: p.vor }; })()")
                E("KERN.scenario('feierabend').run()")
                ok = warte("GGVERWEILEN.an", 40)
                lib.settle_light(pg)
                steps(50, 0.1)
                st = J("Object.assign(GGVERWEILEN.stand(), { el: DN.sky(DN.jdOf(CLOCK.t)).sunEl, musik: GGMUSIK.an })")
                time.sleep(2)  # (the controls fade in the page's own time, not in the game's)
                bild('feierabend')
                ck('„Feierabend im Garten“: on a bench of today, the sun low, a guitar', ok and bool(z) and str(z['id']).startswith('seat:garten:') and st['an'] and st['ruht'] and 3 < st['el'] < 10 and st['musik'], json.dumps([z, st]))
                E("GGMUSIK.schalte(false)")
                pg.keyboard.press('b')
                steps(18, 0.1)
                E("GGBUCH.gehe(2)")
                steps(12, 0.1)
                bild('feierabend_buch')
                pg.keyboard.press('b')
                steps(10, 0.1)
                pg.keyboard.press('q')
                steps(6)
            ok, rep = lib.check_gl(pg)
            ck('every shader program within 16 textures, none broken', ok, json.dumps({k: rep[k] for k in ('programs', 'maxFrag', 'bad', 'broken')})[:300])
            # Counted by the meshes that are drawn with them: from the hammock and by the fire one sees much of the garden for the first time (insects, plants,
            # flames), and their programs come in the same minutes. Those are listed for their makers; the limit is for what one rests with.
            MEIN = ('matte:', 'natur-verweilen', 'gginnen-puff')
            eigen = [n for n in neu if len(n) > 1 and all(w.startswith(MEIN) for w in n[1:])]
            print('NEW PROGRAMS', p0, '→', p1, json.dumps([n for n in neu if n not in eigen], ensure_ascii=False)[:1500], flush=True)
            ck('what one rests with needs three shader programs of its own at most: cloth, book, smoke', len(eigen) <= 3, json.dumps(eigen, ensure_ascii=False)[:600])
        except Exception as ex:
            import traceback
            traceback.print_exc()
            ck('the test ran to its end', False, repr(ex)[:300])
            try:
                bild('x_fehler')
            except Exception:
                pass
        ck.errors(errs, ignore=('Texture marked for update', 'Failed to load resource'))


main()
sys.exit(ck.done())
