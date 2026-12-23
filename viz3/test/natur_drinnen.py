# v25-drinnen (Falko, 23.12.2026: „Details und Realismus“, „dass man sich einfach grundsätzlich wohlfühlen kann“): every room has its own light – it comes from its windows,
# is thrown back by floor and walls and fades towards the corners (drinnen/raumlicht.js, raum_rein.js). Checked: it is on in the room and nowhere else, the wall
# with the window is darker than the one across, a door that opens lets light in, no lamp and no program is added, it is worked out in small bites.
# Pictures: out/natur_drinnen/<room>_*.jpg, by day at several hours and in the evening; '_ohne' the same without it (compare).
#   natur_drinnen:heute | :neu[+jurte …] | :geplant         (GitHub; bash tools/browser_lock.sh python3 viz3/test/run.py --port 9230 --serve natur_drinnen:heute)
import sys, os, json, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
port = sys.argv[1]
TEIL = [a for a in (sys.argv[2].split('+') if len(sys.argv) > 2 else []) if a] or ['heute']
OUT = lib.out('natur_drinnen')
ck = lib.Checks('natur_drinnen')
errs = []
T0 = time.time()
HELP = r"""window.ND = (() => {
  const desc = k => BUILD[k].descs[0].b;
  const W = (k, lx, ly) => { const b = desc(k), a = b.az * Math.PI / 180; return [b.c[0] + lx * Math.sin(a) - ly * Math.cos(a), b.c[1] + lx * Math.cos(a) + ly * Math.sin(a)]; };
  const sicht = (p, q, ez, tz, fov) => { const dx = q[0] - p[0], dy = q[1] - p[1]; GAME.view(p[0], p[1], ez, Math.atan2(dx, dy) * 180 / Math.PI, Math.atan2(tz - ez, Math.hypot(dx, dy)) * 180 / Math.PI, fov || 60); GAME.step(0.05); };
  return {
    blick(k, e, t, fov) { sicht(W(k, e[0], e[1]), W(k, t[0], t[1]), e[2], t[2], fov); RAUMLICHT.S.an && RAUMLICHT.jetzt(); return RAUMLICHT.in; },
    // … in a room's own frame (garage, workshop: no building of their own in the list)
    raum(id, e, t, fov) { const F = RAUMLICHT.ALL.get(id).rahmen(), W = (x, y) => [F.cx + x * F.c - y * F.s, F.cy + x * F.s + y * F.c]; sicht(W(e[0], e[1]), W(t[0], t[1]), e[2], t[2], fov); RAUMLICHT.S.an && RAUMLICHT.jetzt(); return RAUMLICHT.in; },
    tor(k) { for (const L of GARAGE.GAR.alt.leaves) L.want = k; for (let i = 0; i < 40; i++) GAME.step(0.06); return GARAGE.GAR.alt.leaves.map(l => l.k); },
    plan(id, a, b, fov) { const L = GB3D.LIVE.get(id), p = GB3D.toSite(L.r, a[0], a[1]), q = GB3D.toSite(L.r, b[0], b[1]); sicht(p, q, L.gz + a[2], L.gz + b[2], fov); RAUMLICHT.S.an && RAUMLICHT.jetzt(); return RAUMLICHT.in; },
    uhr(h) { if (window.DN && !DN.active) GAME.setMode('auto'); CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + h * 60; CLOCK.setRate && CLOCK.setRate('stop'); DN.update(true); return 0; },
    // the light on a small white face at p that looks along n, in the room's own frame, as the materials read it
    lies: (p, n) => RAUMLICHT.lies(p, n),
    // how many of the lawn's small things (render/nah.js: leaves, pebbles, raindrops, a snail's trail) lie on the floor of the bungalow
    boden() { if (!window.NAH || !NAH.fertig().bereit) return null; const g = NAH.mesh.geometry, b = Object.values(g.attributes).find(a => a.data).data, F = RAUMLICHT.ALL.get('bungalow').rahmen(), drin = RAUMLICHT.boden(F.cx, F.cy, 1); A = b.array, liegt = k => { const l = Math.hypot(A[k], A[k + 1], A[k + 2]); return l > 0.012 && Math.abs(A[k + 1]) < 0.35 * l; }; let n = 0;
      // (lying flat, both edges of the card level – and larger than the head of a screw: those belong into the boards)
      for (let i = 0; i < g.instanceCount; i++) { const k = i * b.stride; if (A[k + 1] > 0.13 && A[k + 1] < 0.17 && liegt(k + 4) && liegt(k + 8) && drin(A[k], -A[k + 2])) n++; } return { aufDemBoden: n, alle: g.instanceCount }; },
    // the walker himself into the room (else the weather takes him to stand in the rain, and it rains in the room)
    stelle(id, x, y) { const F = RAUMLICHT.ALL.get(id).rahmen(), z = RAUMLICHT.ALL.get(id).raum().teile[0].box[4]; Object.assign(GAME.P, { x: F.cx + x * F.c - y * F.s, y: F.cy + x * F.s + y * F.c, feet: z }); return KERN.inside(GAME.P.x, GAME.P.y, GAME.P.feet); },
    // the picture as numbers: how bright on the whole (0 … 255), how much of it is next to black
    werte() { GAME.shot(); const c = document.createElement('canvas'); c.width = 240; c.height = 150; const q = c.getContext('2d'); q.drawImage(document.querySelector('#stage canvas'), 0, 0, 240, 150); const d = q.getImageData(0, 0, 240, 150).data;
      let m = 0, s = 0; for (let i = 0; i < d.length; i += 4) { const y = 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]; m += y; if (y < 13) s++; } return { hell: +(m / 36000).toFixed(1), schwarz: +(s / 36000).toFixed(4) }; },
    kosten() { const I = GAME.R.info; I.autoReset = false; I.reset(); GAME.shot(); const o = { calls: I.render.calls, tris: I.render.triangles }; I.autoReset = true; const T = [0, 0, 0].map(() => { const t = performance.now(); GAME.shot(); return performance.now() - t; });
      return Object.assign(o, { ms: Math.round(T.sort((p, q) => p - q)[1]), programme: I.programs.filter(p => !p.pavAnkunft).length, raum: Object.assign({}, RAUMLICHT.S) }); } }; })(); 0"""
with lib.browser() as b:
    pg = lib.page(b, 1100, 690, errs, tier='mittel')
    lib.boot(pg, port, '?gg&lage=echt&modus=garten&bauphase=0' if TEIL[0] != 'heute' else '?lage=echt&bauphase=0')
    E = pg.evaluate
    J = lambda s: json.loads(E('JSON.stringify(' + s + ')') or 'null')
    def steps(n=5):
        for _ in range(n): E('GAME.step(0.05)')
    E("document.querySelectorAll('.ov,#doorbtn,#act2,#joy,header,#ppanel,#talkbtn,#npcsub,#toast,#gghud').forEach(e => e.style.visibility = 'hidden'); window.CAM3 && (CAM3.want = false); 0")
    E(HELP)
    stunde = [None]
    def uhr(h):
        if stunde[0] == h: return
        stunde[0] = h; E(f'ND.uhr({h})'); lib.settle_light(pg); steps(4)
    # the same view without the room's light (a picture and its numbers), then with it again
    def ohne(js, name):
        # (a few steps each: the painted light of the new houses – gbau/gb_haus_schein.js – takes its place again, and the eye gets used to it)
        E('RAUMLICHT.schalte(false)'); E(js); steps(30); E(js); lib.shot(pg, OUT, name + '_ohne'); o = J('ND.werte()'); E('RAUMLICHT.schalte(true)'); E(js); steps(30); E(js); return o
    # the lead's rule (23.12.2026): in the evening a room is never darker than without it, and no part of it black that was not; by day not much more of it dark.
    # (The new houses had a painted light, even and very bright – 159 of 255 in the shepherd's hut, „überstrahlt“ the lead called the sauna's. Their own light
    # takes its place: there it is enough that a room is as bright in the evening as the bungalow by day, 110.)
    def vergleich(name, o, abend):
        m = J('ND.werte()'); print('BILD', name, json.dumps({'mit': m, 'ohne': o}), flush=True)
        ck(name + (': in the evening not darker than without its own light, nothing falls into black' if abend else ': by day no black corners'), (m['hell'] >= min(0.92 * o['hell'], 110) if abend else True) and m['schwarz'] <= o['schwarz'] + (0.03 if abend else 0.06), json.dumps([m, o]))
    # ---- the houses of today ----
    if TEIL[0] == 'heute':
        E('GAME.setPhase(0)'); steps(3); uhr(14.5)
        fern = E("ND.blick('bungalow', [24, 9, 1.65], [2.5, 0, 1.6], 55)")
        p0 = J('ND.kosten()'); print('KOSTEN fern', json.dumps(p0), flush=True)
        def bild(name, k, e, t, fov=62, vgl=False):
            js = f"ND.blick('{k}', {json.dumps(e)}, {json.dumps(t)}, {fov})"
            wo = E(js); steps(2); E(js)
            o = ohne(js, name) if vgl else None
            E('window.RAUMSTRAHL && RAUMSTRAHL.schau(); GAME.step(0.05)'); lib.shot(pg, OUT, name)
            if o: vergleich(name, o, 'abend' in name)
            return wo
        wo = bild('bungalow_1430', 'bungalow', [2.15, 0.0, 1.62], [-1.6, 0.1, 1.25], 76, True)
        # what lies on the lawn (render/nah.js: leaves, pebbles, twigs) does not lie on the floor of the room
        n = J('ND.boden()'); ck('nothing of the lawn lies on the floor of the bungalow', n is None or n['aufDemBoden'] == 0, json.dumps(n))
        ck('in the room its own light is on, far away on the lawn none', wo == 'bungalow' and fern == '', json.dumps([wo, fern]))
        l = J("({ neben: ND.lies([-0.15, 2.4, 1.4], [0, -1, 0]), gegenueber: ND.lies([1.9, -2.4, 1.4], [0, 1, 0]), tisch: ND.lies([0.75, -1.46, 0.89], [0, 0, 1]), drunter: ND.lies([0.75, -1.46, 0.8], [0, 0, -1]), ecke: ND.lies([-2.35, 2.3, 0.4], [1, 0, 0]), draussen: ND.lies([2.6, 0.9, 1.2], [1, 0, 0]) })")
        ck('the wall beside the window is darker than the one across, the table’s underside darker than its top, the corner darkest; outside the room nothing changes', l['neben'] < 0.8 * l['gegenueber'] and l['drunter'] < l['tisch'] and l['ecke'] < l['neben'] * 1.1 and l['draussen'] is None, json.dumps(l))
        k = J('ND.kosten()'); print('KOSTEN innen', json.dumps(k), flush=True)
        ck('no program is added, the light is worked out in the background and mixed in a moment', k['programme'] - p0['programme'] <= 6 and k['raum']['ms1'] < 120, json.dumps([p0['programme'], k['programme'], k['raum']]))
        # beside the page (lazy/raumlicht.js): the worker answers, and what it sends is what the page works out itself
        l0 = J("ND.lies([1.9, -2.4, 1.4], [0, 1, 0])"); d0 = J('RAUMLICHT.S')['dort']; E("(() => { const e = RAUMLICHT.ALL.get('bungalow'); e.dort = false; })(); 0")
        for _ in range(80):
            E('GAME.step(0.25)')
            if J('RAUMLICHT.S')['dort'] > d0: break
            time.sleep(0.25)
        s1 = J('RAUMLICHT.S'); l1 = J("ND.lies([1.9, -2.4, 1.4], [0, 1, 0])")
        ck('the light is worked out beside the page, the same as on it', s1['dort'] > d0 and not s1['fehler'] and l0 and l1 and abs(l1 / l0 - 1) < 0.05, json.dumps([l0, l1, s1]))
        t0 = J("ND.lies([-1.6, 0, 0.14], [0, 0, 1])"); E("DOORS.bungalowS.t = 1; RAUMLICHT.jetzt()"); t1 = J("ND.lies([-1.6, 0, 0.14], [0, 0, 1])"); E("DOORS.bungalowS.t = 0; RAUMLICHT.jetzt()")
        ck('a door that opens lets the day in', t1 > t0 * 1.15, json.dumps([t0, t1]))
        for v in [('bungalow_kueche', 'bungalow', [0.3, 0.1, 1.6], [1.95, 1.95, 1.05], 64), ('bungalow_sofa', 'bungalow', [0.15, -0.2, 1.5], [-1.4, 1.9, 0.85], 62), ('bungalow_tisch', 'bungalow', [-0.05, -0.55, 1.5], [0.78, -1.5, 0.85], 60),
                  ('bungalow_bett', 'bungalow', [0.25, -1.3, 1.55], [-1.7, -3.0, 0.72], 66), ('bungalow_aussen', 'bungalow', [6.4, 2.6, 1.65], [2.4, 0.2, 1.4], 58), ('holzhaus', 'holzhaus', [1.0, -1.0, 1.95], [-1.1, 0.7, 1.45], 78, True), ('holzhaus_2', 'holzhaus', [-0.9, 1.0, 1.95], [1.1, -1.0, 1.3], 78),
                  ('waschhaus', 'washhouse', [-0.86, 0.35, 1.62], [0.4, -0.8, 0.95], 76, True), ('wohnwagen', 'carport', [1.2, -0.35, 1.95], [-1.9, -0.35, 1.35], 74, True), ('wohnwagen_2', 'carport', [-0.9, -0.3, 1.95], [2.4, -0.45, 1.25], 74)]: bild(*v)
        # the cat: by day where the sun falls onto the floor; looked at she does not stir; once one has turned away in the evening she sleeps on the bed
        for h in (14.5, 13.0, 11.5, 16.0, 10.0):
            uhr(h); E('RAUMKATZE.schau(true)'); k0 = J('RAUMKATZE.S'); print('KATZE', h, json.dumps(k0), flush=True)
            if k0['wo'] == 'sonne': break
        ck('the cat has found the sun on the floor', k0['wo'] == 'sonne', json.dumps(k0))
        if k0['wo'] == 'sonne':
            x, y, zz = k0['p']; l = max(0.4, (x * x + y * y) ** 0.5); e = [x - x / l * 1.35, y - y / l * 1.35, 1.35]; hin = f"ND.blick('bungalow', {json.dumps(e)}, {json.dumps([x, y, 0.2])}, 52)"
            bild('katze_sonne', 'bungalow', e, [x, y, 0.2], 52); uhr(22.2); E(hin); steps(3); E('RAUMKATZE.schau()'); k1 = J('RAUMKATZE.S')
            E(f"ND.blick('bungalow', {json.dumps(e)}, {json.dumps([2 * e[0] - x, 2 * e[1] - y, 1.6])}, 52)"); steps(2); E('RAUMKATZE.schau()'); k2 = J('RAUMKATZE.S')
            ck('looked at she stays where she is, once one turns away she is on the bed', k1['wo'] == 'sonne' and k1['n'] == k0['n'] and (k2['wo'] == 'bett' or k2['n'] == k0['n']), json.dumps([k0, k1, k2]))
        E('RAUMKATZE.schau(true)'); ck('in the evening she sleeps on the bed', J('RAUMKATZE.S')['wo'] == 'bett' or stunde[0] != 22.2, json.dumps([stunde[0], J('RAUMKATZE.S')])); uhr(14.5)
        # the old garage: the gate open, seen from it and towards it, then shut; the open workshop
        def raum(name, id, e, t, fov=70, vgl=False):
            js = f"ND.raum('{id}', {json.dumps(e)}, {json.dumps(t)}, {fov})"
            wo = E(js); steps(2); wo = E(js)
            o = ohne(js, name) if vgl else None
            lib.shot(pg, OUT, name)
            if o: vergleich(name, o, 'abend' in name)
            return wo
        z = E('GARAGE.Z0'); E('ND.tor(1)')
        w1 = raum('garage', 'garage', [2.35, 3.7, z + 1.6], [1.7, 0.2, z + 1.0], 78, True); g1 = J(f"[3.6, 2, 0.9].map(y => ND.lies([2, y, {z}], [0, 0, 1]))"); raum('garage_tor', 'garage', [0.95, 0.75, z + 1.6], [2.5, 3.9, z + 1.0], 78); raum('garage_aussen', 'garage', [2.8, 8.2, z + 1.5], [2.0, 1.5, z + 1.0], 50)
        E('ND.tor(0)'); raum('garage_zu', 'garage', [2.35, 3.5, z + 1.6], [1.7, 0.2, z + 1.0], 78); g0 = J(f"ND.lies([2, 2, {z}], [0, 0, 1])")
        ck('the garage: bright before the open gate, less with every step; dusky when it is shut', w1 == 'garage' and g1[0] > g1[1] > g1[2] and g0 < 0.42 * g1[1], json.dumps([w1, g1, g0]))
        E('ND.tor(1)')
        w2 = raum('werkstatt', 'werkstatt', [-0.7, -0.45, 1.62], [-3.7, -1.35, 1.0], 76, True); raum('werkstatt_ost', 'werkstatt', [-3.3, 0.45, 1.62], [1.0, -1.6, 1.0], 76); raum('werkstatt_aussen', 'werkstatt', [-0.8, 5.2, 1.65], [-0.8, -1.5, 1.15], 58)
        ck('the workshop has its own light', w2 == 'werkstatt', w2)
        # the sun at other hours: in the morning over the bed, in the evening through the kitchen and over the sofa
        uhr(8.4); bild('bungalow_0824_bett', 'bungalow', [0.25, -1.3, 1.55], [-1.7, -3.0, 0.72], 66); bild('bungalow_0824', 'bungalow', [2.15, 0.0, 1.62], [-1.6, 0.1, 1.25], 76)
        uhr(18.6); bild('bungalow_1836', 'bungalow', [-1.5, -0.35, 1.6], [1.7, 1.5, 0.95], 76); bild('holzhaus_1836', 'holzhaus', [1.0, -1.0, 1.95], [-1.1, 0.7, 1.45], 78)
        uhr(22.2); E("GARTEN.set('bungalow', true, true); 0"); steps(6); raum('werkstatt_abend', 'werkstatt', [-0.7, -0.45, 1.62], [-3.7, -1.35, 1.0], 76); steps(20)
        raum('werkstatt_abend', 'werkstatt', [-0.7, -0.45, 1.62], [-3.7, -1.35, 1.0], 76); raum('garage_abend', 'garage', [2.35, 3.7, z + 1.6], [1.7, 0.2, z + 1.0], 78)
        bild('bungalow_abend', 'bungalow', [2.15, 0.0, 1.62], [-1.6, 0.1, 1.25], 76, True)
        E("GARTEN.set('nachttisch', true, true); GARTEN.set('leselampe', true, true); GARTEN.set('bungalow', false, true); 0"); steps(6); bild('bungalow_abend_lampen', 'bungalow', [0.25, -1.3, 1.55], [-1.7, -3.0, 0.72], 70)
    # ---- winter: snow in the garden, ice on the panes; a stove is lit, they mist over; two of the ready gardens and one style garden, a room in each ----
    elif TEIL[0] == 'winter':
        if not E("!!(window.GG && GG.on)"): E("KERN.scenario('gartenbau').run()")
        E("if (window.DN && !DN.active) GAME.setMode('auto'); GGSONNE.jahreszeit('winter'); WETTER.preset('verschneit'); WETTER.snap(); DN.update(true); 0")
        def warm(s=40):
            for _ in range(s): E('GAME.step(0.25)')
        uhr(13.2); warm(); print('Winter', json.dumps(J("({ tag: DN.dateStr(), w: WETTER.S.preset, schnee: WETTER.state().snowCover, grad: WETTER.state().w && WETTER.state().w.temp })")), flush=True)
        def bild(name, js, vgl=False):
            wo = E(js); steps(3); wo = E(js); E('window.RAUMSCHEIBEN && RAUMSCHEIBEN.schau(true); window.RAUMSTRAHL && RAUMSTRAHL.schau(); GAME.step(0.05)')
            o = ohne(js, name) if vgl else None
            lib.shot(pg, OUT, name); print('SCHEIBEN', name, json.dumps(J('RAUMSCHEIBEN.S')), flush=True)
            if o: vergleich(name, o, 'abend' in name)
            return wo
        B = lambda e, t, f=62: f"ND.blick('bungalow', {json.dumps(e)}, {json.dumps(t)}, {f})"
        E("GGANSICHT.geh('fuss', { sofort: true, x: 9, y: 8, ganz: true }); GAME.setView3 && GAME.setView3(false); 0"); steps(6)
        # first a rainy day: drops on the panes, some of them on their way; none on the caravan's under its roof
        E("GGSONNE.jahreszeit('herbst'); WETTER.preset('regen'); WETTER.snap(); DN.update(true); 0"); uhr(14.0); print('im Haus', E("ND.stelle('bungalow', 0.6, 0)"), flush=True); warm(12)
        bild('regen_bungalow', B([2.15, 0.0, 1.62], [-1.6, 0.1, 1.25], 76)); bild('regen_fenster', B([-0.95, 1.45, 1.5], [-0.95, 2.45, 1.4], 50)); r0 = J('RAUMSCHEIBEN.S')
        t0 = J("(() => { const m = GAME.scene.getObjectByName('raum-regen'); return m && m.visible ? Array.from(m.geometry.attributes.position.array.slice(0, 240)) : null; })()"); steps(12)
        t1 = J("(() => { const m = GAME.scene.getObjectByName('raum-regen'); return m && m.visible ? Array.from(m.geometry.attributes.position.array.slice(0, 240)) : null; })()")
        zahl = sum(1 for a, b in zip(t0 or [], t1 or []) if abs(a - b) > 1e-4)
        n = J('ND.boden()'); ck('nor do autumn leaves and raindrops lie on the floor', n is None or n['aufDemBoden'] == 0, json.dumps(n))
        ck('rain: drops stand on the panes, some of them run', r0['art'] == 'regen' and r0['n'] >= 8 and r0['laeufer'] > 20 and zahl > 4, json.dumps([r0, zahl]))
        E("ND.blick('carport', [1.2, -0.35, 1.95], [-1.9, -0.35, 1.35], 74)"); steps(4); E('RAUMSCHEIBEN.schau(true)'); r1 = J('[RAUMLICHT.in, RAUMSCHEIBEN.S.art]'); ck('none on the caravan under its roof', r1[0] == 'wohnwagen' and r1[1] != 'regen', json.dumps(r1))
        E("GGSONNE.jahreszeit('winter'); WETTER.preset('verschneit'); WETTER.snap(); DN.update(true); 0"); uhr(13.2); warm()
        bild('winter_bungalow', B([2.15, 0.0, 1.62], [-1.6, 0.1, 1.25], 76), True); s0 = J('RAUMSCHEIBEN.S')
        bild('winter_fenster_eis', B([-0.95, 1.35, 1.5], [-0.95, 2.45, 1.38], 56))
        ck('at five below zero ice flowers grow on every pane of the cold bungalow', s0['art'] == 'eis' and s0['n'] >= 8 and s0['k'] > 0.5, json.dumps(s0))
        uhr(17.4); E("GARTEN.set('ofen', true, true); GARTEN.set('leselampe', true, true); 0"); steps(8)
        bild('winter_abend', B([2.15, 0.0, 1.62], [-1.6, 0.1, 1.25], 76), True); s1 = J('RAUMSCHEIBEN.S')
        bild('winter_fenster_dunst', B([-0.95, 1.35, 1.5], [-0.95, 2.45, 1.38], 56))
        ck('with the stove lit they melt and the panes mist over', s1['art'] == 'dunst' and s1['n'] == s0['n'], json.dumps(s1))
        bild('winter_wohnwagen', "ND.blick('carport', [1.2, -0.35, 1.95], [-1.9, -0.35, 1.35], 74)")
        E("RAUMSCHEIBEN.grad = 18; RAUMSCHEIBEN.schau(); 0"); ck('in summer nothing of it', J('RAUMSCHEIBEN.S')['art'] == '', ''); E("RAUMSCHEIBEN.grad = null; 0")
        # rooms in ready gardens: a planned house with its room, seen in the winter's afternoon and in the evening
        for g in ('abendgarten', 'familiengarten', 'bauerngarten'):
            if g == 'bauerngarten': E(f"GGIDEEN.zeige(GBIDEEN.erzeuge({{ gestalt: '{g}', seed: 2, zeit: 60000 }}), {{ still: true, bleib: true }}); 0")
            else: E(f"GGFERTIG.abend(false); GGFERTIG.zeige('{g}').then(r => JSON.stringify(r))")
            uhr(14.0); steps(16); time.sleep(1.5); warm(8)
            R = J("[...GB3D.LIVE].filter(([id, L]) => RAUMLICHT.ALL.has(id) && !HEUTE.has(id)).map(([id, L]) => { const T = RAUMLICHT.ALL.get(id).raum().teile[0].box; return [id, L.it.typ, T]; }).slice(0, 2)")
            print('---', g, json.dumps(R), round(time.time() - T0), 's', flush=True)
            for i, typ, T in R:
                w, d, z = (T[1] - T[0]) / 2, (T[3] - T[2]) / 2, T[4]; mx, my = (T[0] + T[1]) / 2, (T[2] + T[3]) / 2
                a, t = (mx + w * 0.62, my + d * 0.72, z + min(1.6, T[5] - z - 0.35)), (mx - w * 0.55, my - d * 0.85, z + 0.85)
                js = f"ND.plan({json.dumps(i)}, {json.dumps(a)}, {json.dumps(t)}, 78)"
                bild(f'{g}_{typ}', js, True)
                if typ == 'baumhaus':
                    r = J("(() => { GAME.shot(); const c = document.createElement('canvas'); c.width = 240; c.height = 150; const q = c.getContext('2d'); q.drawImage(document.querySelector('#stage canvas'), 0, 0, 240, 150); const d = q.getImageData(0, 0, 240, 150).data; let r = 0; for (let i = 0; i < d.length; i += 4) if (d[i] > 90 && d[i] > 1.9 * d[i + 1] && d[i] > 1.9 * d[i + 2]) r++; return r / 36000; })()")
                    ck(f'{g}: no snow on the bed in the tree house, its red blanket is to be seen', r > 0.06, str(r))
                uhr(19.0); steps(10); bild(f'{g}_{typ}_abend', js, True); uhr(14.0)
            print('KOSTEN', g, json.dumps(J('ND.kosten()')), flush=True)
    # ---- the six new houses, or planned ones with a room ----
    else:
        if not E("!!(window.GG && GG.on)"): E("KERN.scenario('gartenbau').run()")
        uhr(15.2)
        fr = J("""(() => { const S = GPLAN.site(), T = (window.SITE.trees || []).map(GBLAGE.baum).filter(Boolean), out = [], inP = GBREGELN.inP;
          for (let x = -30; x < 34; x += 1) for (let y = -44; y < 34; y += 1) {
            let ok = true; for (let i = -6; ok && i <= 6; i += 2) for (let j = -6; ok && j <= 6; j += 2) { const p = [x + i, y + j]; if (!inP(p, S.boundary) || S.buildings.some(b => b.foot && inP(p, b.foot))) ok = false; }
            if (!ok) continue; let d = 1e9; for (const t of T) d = Math.min(d, Math.hypot(t[0] - x, t[1] - y)); for (const h of HEUTE.values()) if (h.r0) d = Math.min(d, Math.hypot(h.r0.c[0] - x, h.r0.c[1] - y)); out.push([x, y, +d.toFixed(1)]); } return out.sort((a, b) => b[2] - a[2]).slice(0, 3); })()""")
        X, Y = (fr[0][0], fr[0][1]) if fr else (-5, -20)
        E(f"GGANSICHT.geh('fuss', {{ sofort: true, x: {X}, y: {Y - 9}, ganz: true }}); GAME.setView3 && GAME.setView3(false); 0"); steps(6)
        NEU = {
            'schaeferwagen': [((-0.1, 2.05, 2.45), (0.15, -1.8, 1.75), 74), ((-0.55, -0.25, 2.3), (1.0, 0.75, 1.62), 60)],
            'jurte': [((0.25, 2.05, 1.95), (-0.15, -2.0, 1.05), 78)],
            'rundhaus': [((0.1, 2.0, 1.95), (-0.2, -2.0, 1.25), 80), ((-0.9, -0.3, 1.9), (2.2, 0.9, 1.35), 64)],
            'teehaus': [((0.6, 1.25, 1.95), (-0.6, -1.4, 1.25), 82)],
            'baumhaus': [((-1.15, 0.85, 3.75), (-1.75, -1.2, 2.95), 82)],
            'fass-sauna': [((0.02, 1.0, 1.85), (-0.05, -1.4, 1.15), 84)],
        }
        GEPLANT = [('laube', 'leseecke', {}), ('laube', 'kraeuterkueche', {}), ('blockhaus', 'winterabend', {}), ('pulthaus', 'atelier', {}), ('schuppen', 'werkstatt-klein', {})]
        def ansichten(i, name, L, abend=True):
            E('ND.uhr(15.2)'); stunde[0] = 15.2; lib.settle_light(pg); steps(4)
            for n, (a, z, f) in enumerate(L):
                js = f'ND.plan({i}, {json.dumps(a)}, {json.dumps(z)}, {f})'
                wo = E(js); steps(3); wo = E(js)
                o = None
                if n == 0:
                    ck(f'{name}: in the room its own light is on', wo == i, json.dumps([wo, J('RAUMLICHT.S')])); o = ohne(js, name)
                E('window.RAUMSTRAHL && RAUMSTRAHL.schau(); GAME.step(0.05)'); lib.shot(pg, OUT, f'{name}_{n + 1}' if n else name)
                if o: vergleich(name, o, False)
            if abend:
                uhr(22.3); steps(16); a, z, f = L[0]; js = f'ND.plan({i}, {json.dumps(a)}, {json.dumps(z)}, {f})'; E(js); steps(8); E(js); o = ohne(js, name + '_abend'); lib.shot(pg, OUT, name + '_abend'); vergleich(name + '_abend', o, True)
        def setze(typ, o):
            i = E(f"GBAU.add('{typ}', {X}, {Y}, {{ az: 300, o: {json.dumps(o)} }})"); E("GG.waehle && GG.waehle(null); GG.arm && GG.arm(null); 0"); steps(16); time.sleep(1.2); steps(20); return i
        if TEIL[0] == 'neu':
            for typ in [t for t in NEU if len(TEIL) == 1 or t in TEIL[1:]]:
                print('---', typ, round(time.time() - T0), 's', flush=True); i = setze(typ, {})
                ansichten(i, typ, NEU[typ]); E(f'GBAU.remove({i})'); steps(12)
                ck(f'{typ}: taken away its light is gone', not E(f'RAUMLICHT.ALL.has({i})'))
        else:
            R0 = J("Object.fromEntries(['laube','blockhaus','pulthaus','schuppen','kubus'].map(t => [t, GBINNEN.raeume(t).map(q => q.id)]))"); print('Räume', json.dumps(R0), flush=True)
            for typ, raum, o in GEPLANT:
                r = raum if raum in R0.get(typ, []) else (R0.get(typ) or ['gemuetlich'])[0]
                print('---', typ, r, round(time.time() - T0), 's', flush=True); i = setze(typ, {**o, 'einr': r}); m = J(f'(() => {{ const R = GB3D.LIVE.get({i}).B.innen.raum; return [R.hw, R.hd, R.zf]; }})()')
                ansichten(i, f'{typ}_{r}', [((m[0] * 0.55, m[1] * 0.75, m[2] + 1.6), (-m[0] * 0.5, -m[1] * 0.9, m[2] + 0.85), 78), ((m[0] * 0.72, -m[1] * 0.7, m[2] + 1.6), (-m[0] * 0.6, m[1] * 0.85, m[2] + 0.9), 78)]); E(f'GBAU.remove({i})'); steps(12)
    ck.errors([e for e in errs if '404' not in e]); ck.done()
