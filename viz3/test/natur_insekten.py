# natur-insekten: the garden hums (tiere/insekten*.js) – Falko, 22.12.2026: „Vielleicht gibt es auch mal Bienen, vielleicht gibt es
# Bienengeräusche, Fliegen, vielleicht auch mal Mücken und so weiter“.
#   - a perennial bed on a warm July morning: bees, bumblebees, hoverflies and butterflies come, bees sit on the drawn blossoms
#   - nobody in January, in the rain, at night, in the plan view: no mesh drawn, no picture asked for
#   - two draw calls and two programs at the most, cheap to work out
#   - the nearest are heard: at most five voices, the wing beat of a bee in the spectrum; silent with the sound off
#   - seen for the first time: an entry in the discovery book with one sentence
#   - pictures: the studio (every kind large, sitting and in flight), a bee at a hand's breadth, the bed from two metres, the lawn
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9208 --serve natur_insekten
import sys, os, time, json, base64, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
OUT = lib.out('natur_insekten')
ck = lib.Checks('natur_insekten')

HELP = """window.NI = {
  tag(m, d, h, min = 0) { if (!DN.active) GAME.setMode('auto'); DN.e0 = Math.floor(Date.UTC(2026, m - 1, d) / 864e5) - Math.floor(CLOCK.t / 1440); CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + h * 60 + min; DN.update(true); },
  // the camera set by hand: at (x, y, z) looking at (a, b, c), site metres; the insects drawn again for it, one full picture
  bild(x, y, z, a, b, c, fov, q = 0.9) { const k = GAME.cam; k.near = 0.02; k.fov = fov; k.updateProjectionMatrix(); k.position.set(x, z, -y); k.up.set(0, 1, 0); k.lookAt(a, c, -b); k.updateMatrixWorld(true);
    if (window.VEG) VEG.update(k.position); INSEKTEN.debug.zeichne(); GAME.RENDER.composer.render(); const u = document.querySelector('#stage canvas').toDataURL('image/jpeg', q); k.near = 0.1; k.updateProjectionMatrix(); return u; },
  // the studio: a renderer of its own, a plain green, the sun from the left
  studio(art, teil = 0) { if (!NI.st) { const R = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); R.setSize(1280, 760); R.toneMapping = THREE.AgXToneMapping; R.toneMappingExposure = 1.22;
      const S = new THREE.Scene(); S.background = new THREE.Color(0x6f8550); const I = INSBILD.neu({ nah: 64, fern: 300 }); S.add(I.nah, I.fern); NI.st = { R, S, I, cam: new THREE.PerspectiveCamera(30, 1280 / 760, 0.005, 50) }; }
    const { R, S, I, cam } = NI.st, K = INSBILD.KIND, nm = a => { const l = Math.hypot(...a); return a.map(v => v / l); },
      kam = (p, z, f) => { cam.position.set(p[0], p[2], -p[1]); cam.fov = f; cam.updateProjectionMatrix(); cam.lookAt(z[0], z[2], -z[1]); cam.updateMatrixWorld(); };
    I.anfang(); I.U.uZ.value = 1.3;
    if (art === 'sitzt' || art === 'fliegt') { const luft = art === 'fliegt' ? 1 : 0, L = Object.keys(K);
      L.slice(teil * 9, teil * 9 + 9).forEach((k, i) => { const T0 = INSBILD.T[k], g = T0.wie ? INSBILD.T[T0.wie] : T0, fm = (T0.fl || g.fl)[0], an = 0.85, F = nm([Math.sin(an), -Math.cos(an), luft ? 0.25 : 0]), U = nm([-F[0] * F[2], -F[1] * F[2], 1 - F[2] * F[2]]);
        I.einer(((i % 3) - 1) * 1.6, 0, (1 - Math.floor(i / 3)) * 1.05, fm === 0 ? 0.55 : fm > 1.5 ? 0.85 : 1, F, U, fm === 0 ? (luft ? 0.5 : 0.18) : fm > 1.5 ? 0.25 : /schweb|fliege|gold/.test(k) ? 0.35 : 0, fm === 0 ? 0 : luft, K[k], 0.3, luft, k === 'leucht' ? 1 : -0.9); });
      kam([0, -9.2, 2.8], [0, 0, 0], 20); }
    else if (art === 'wahr') { const F = nm([0.7, -0.7, 0]), u = [0, 0, 1], e = [['biene', 0.013, 0, 0], ['biene', 0.013, 0, 1], ['erd', 0.019, 0, 0], ['erd', 0.019, 0, 1], ['acker', 0.017, 0, 1], ['schweb', 0.011, 0.35, 1], ['pfau', 0.02, 0.25, 0], ['zitrone', 0.021, 1.45, 0], ['blau', 0.012, 0.4, 0], ['weiss', 0.019, 0.8, 1]];
      e.forEach(([k, s, fl, l], i) => I.einer((i - 4.5) * 0.05, 0, 0.02 * (i % 2), s, F, u, fl, l, K[k], 0.3, l, 0)); kam([0, -0.55, 0.22], [0, 0, 0.01], 50); }
    I.U.uPx.value = 760 / (2 * Math.tan(cam.fov * Math.PI / 360)); I.ende(); R.render(S, cam); return R.domElement.toDataURL('image/jpeg', 0.92); },
  atlas() { return NI.st.I.bild.toDataURL('image/png'); },
  // a place on the lawn under the open sky, 4 … 9 m from a house, looking at it: [x, y, yaw]
  wiese() { const [cx, cy] = LAGE.C; let best = null; for (let r = 5; r < 22; r += 1.5) for (let a = 0; a < 6.28; a += 0.35) { const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r, k = BWKARTE.codeAt(x, y) & 31; if (k !== 18 && k !== 1) continue;
      const S = GPLAN.site().buildings.map(b => b.foot.reduce((m, p) => [m[0] + p[0] / 4, m[1] + p[1] / 4], [0, 0])), d = S.map(p => Math.hypot(p[0] - x, p[1] - y)), m = Math.min(...d); if (m < 5 || m > 9) continue; const p = S[d.indexOf(m)];
      if (!best || m < best[3]) best = [x, y, Math.atan2(p[0] - x, p[1] - y) * 57.2958, m]; } return best || [cx, cy - 8, 0]; },
  // draw calls of the two meshes in one frame
  zieht() { const R = GAME.R, f = R.renderBufferDirect; let n = 0; R.renderBufferDirect = function (c, s, g, m, o, gr) { if (/^insekten/.test(o.name)) n++; return f.apply(this, arguments); }; GAME.shot(); R.renderBufferDirect = f; return n; },
}"""


def speicher(name, url):
    kopf, daten = url.split(',', 1)
    open(os.path.join(OUT, name + ('.png' if 'png' in kopf else '.jpg')), 'wb').write(base64.b64decode(daten))
    print('shot', name, flush=True)


with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1280, 760, errs, tier='mittel')
    lib.boot(pg, port, '?gg&lage=echt')
    E = pg.evaluate
    J = lambda js: json.loads(E('JSON.stringify(' + js + ')'))
    E(HELP + '; 0')

    # ---- the studio: every kind large ----
    try:
        for teil in range(3):
            speicher(f'01_studio_sitzt_{teil}', E(f"NI.studio('sitzt', {teil})"))
            speicher(f'01_studio_fliegt_{teil}', E(f"NI.studio('fliegt', {teil})"))
        speicher('01_studio_wahr', E("NI.studio('wahr')"))
        speicher('00_atlas', E('NI.atlas()'))
        E('NI.st.R.dispose(); NI.st = null; 0')
    except Exception as e:
        ck('the studio pictures', False, repr(e)[:300])

    # ---- the garden mode, a perennial bed, a July morning ----
    E("void KERN.scenario('gartenbau').run()")
    for i in range(20):
        E('GAME.step(0.1)')
    E('NI.tag(7, 9, 10, 40)')
    lib.settle_light(pg)
    prog0 = E('GAME.R.info.programs.length')
    ort = J('LAGE.nach(4.2, -13.5)')
    E(f"NI.id = GBAU.add('stauden', {ort[0]}, {ort[1]}, {{ az: 90, o: {{ w: 4, d: 2 }} }}); 0")
    lib.until(pg, 'window.GBKARTEN && GBKARTEN.bereit', 60)
    # in front of the bed, a grown-up's eye, looking down at it
    E(f"GBAU.view && GBAU.view('walk'); GAME.setView3 && GAME.setView3(false); GAME.view({ort[0]}, {ort[1]} - 2.3, 1.62, 0, -24, 50); INSEKTEN.debug.neu(); 0")
    for i in range(30):
        E('GAME.step(0.1)')
        if i % 10 == 9: time.sleep(0.5)
    st = J('INSEKTEN.stand()')
    print('stand', json.dumps(st), flush=True)
    ck('no error in the module', not st['err'], st['err'])
    ck('blossoms found', st['orte'] > 20, f"{st['orte']} places")
    karten = J("INSEKTEN.debug.orte().filter(o => !o.wiese).reduce((a, o) => (a[o.art] = (a[o.art] || 0) + 1, a), {})")
    ck('blossoms read from the drawn bed', sum(karten.values()) > 10, json.dumps(karten))
    ck('bees and bumblebees at the bed', st['zahl'].get('biene', 0) >= 2 and st['zahl'].get('biene', 0) + st['zahl'].get('hummel', 0) >= 3, json.dumps(st['zahl']))
    # let them work for a while: bees sit down on the drawn blossoms
    sass, arten, kn = 0, set(), 0
    for i in range(60):
        E('GAME.step(0.2)')
        for t in J('INSEKTEN.debug.tiere()'):
            arten.add(t['id'])
            if t['st'] == 'sitz' and t['id'] in ('biene', 'hummel'):
                sass += 1
                kn = max(kn, t['d'])
    ck('they sit at their blossoms', sass > 5 and kn < 0.05, f'{sass} times, at most {kn} m off')
    print('kinds in 12 s:', sorted(arten), flush=True)
    ck('two draw calls at the most', E('NI.zieht()') <= 2, str(E('NI.zieht()')))
    prog1 = E('GAME.R.info.programs.length')
    print('programs', prog0, '->', prog1, flush=True)
    st = J('INSEKTEN.stand()')
    ck('cheap to work out', st['ms'] < 1.5, f"{st['ms']} ms a frame here (software, a busy machine)")

    lib.shot(pg, OUT, '10_beet_stehend')
    x0, y0 = ort
    speicher('11_beet_kniend', E(f'NI.bild({x0} + 0.3, {y0} - 1.75, 0.95, {x0}, {y0} - 0.4, 0.42, 42)'))
    # close to one that sits, one in the air
    def nah(name, f, d=0.17, fov=30):
        for i in range(80):
            q = J(f"INSEKTEN.debug.tiere().filter(t => {f})")
            if q: break
            E('GAME.step(0.05)')
        if not q:
            print('note nobody for', name, flush=True)
            return
        t = q[0]
        # the camera on the side the blossom looks to (nothing in between), a little above
        n = t['n'] or [0.5, -0.86, 0]
        if abs(n[2]) > 0.7 or t['st'] != 'sitz': n = [0.5, -0.86, 0]
        q = math.hypot(n[0], n[1]) or 1
        nx, ny = n[0] / q, n[1] / q
        nx, ny = nx * 0.87 - ny * 0.5, ny * 0.87 + nx * 0.5
        speicher(name, E(f"NI.bild({t['x']} + {nx * d}, {t['y']} + {ny * d}, {t['z']} + {d * 0.5}, {t['x']}, {t['y']}, {t['z']}, {fov})"))
    nah('20_biene_sitzt', "t.id === 'biene' && t.st === 'sitz'")
    nah('21_hummel_sitzt', "t.id === 'hummel' && t.st === 'sitz'")
    nah('22_biene_fliegt', "t.id === 'biene' && (t.st === 'zu' || t.st === 'pruef')")
    nah('23_schwebfliege', "t.id === 'schwebfliege' && t.st === 'steht'")
    E("INSEKTEN.debug.zwinge('pfauenauge', 2); INSEKTEN.debug.zwinge('zitronenfalter', 2); INSEKTEN.debug.zwinge('blaeuling', 2); INSEKTEN.debug.zwinge('fuchs_kl', 2); INSEKTEN.debug.zwinge('weissling', 2); 0")
    for i in range(40): E('GAME.step(0.1)')
    for id in ['pfauenauge', 'fuchs_kl', 'zitronenfalter', 'weissling', 'blaeuling']:
        nah('24_' + id, f"t.id === '{id}' && t.st === 'sitz'", 0.24, 32)
    nah('25_falter_fliegt', "t.st === 'flug'", 0.45, 34)
    speicher('26_beet_falter', E(f'NI.bild({x0} + 0.3, {y0} - 1.9, 1.15, {x0}, {y0} - 0.2, 0.5, 46)'))
    E("for (const k of ['pfauenauge', 'zitronenfalter', 'blaeuling', 'fuchs_kl', 'weissling']) INSEKTEN.debug.zwinge(k, null); 0")

    # ---- the sound ----
    E("GAME.setSound(true); 0")
    time.sleep(1.5)
    for i in range(30):
        E('GAME.step(0.1)')
        time.sleep(0.06)
    ton = J('INSTON.stand()')
    laeuft = E('GAME.audio.state()')
    print('sound', json.dumps(ton), laeuft, flush=True)
    if laeuft == 'running':
        mx = 0
        for i in range(40):
            E('GAME.step(0.05)')
            time.sleep(0.03)
            mx = max(mx, E('INSTON.stand().stimmen'))
        ck('the nearest are heard, five voices at the most', 1 <= mx <= 5, f'{mx} voices')
        E('GAME.setSound(false)')
        time.sleep(0.2)
        for i in range(4): E('GAME.step(0.05)')
        ck('silent with the sound off', E('INSTON.stand().stimmen') == 0, json.dumps(J('INSTON.stand()')))
    else:
        print('note no running audio here', flush=True)

    # ---- the discovery book ----
    ev = J("KERN.events().filter(e => e.name === 'tiere:entdeckt').map(e => [e.data.id, e.data.title, e.data.text])")
    print('book', json.dumps(ev, ensure_ascii=False), flush=True)
    ck('entered in the discovery book with a sentence', any(e[0] in ('biene', 'hummel') and len(e[2] or '') > 20 for e in ev), json.dumps(ev, ensure_ascii=False)[:300])

    # ---- the lawn of today: clover and daisies ----
    r = J('NI.wiese()')
    E(f"GAME.view({r[0]}, {r[1]}, 1.62, {r[2]}, -30, 55); INSEKTEN.debug.neu(); 0")
    for i in range(25): E('GAME.step(0.1)')
    st = J('INSEKTEN.stand()')
    print('lawn', json.dumps(st), flush=True)
    ck('clover in the lawn draws some too', st['zahl'].get('biene', 0) + st['zahl'].get('hummel', 0) >= 1, json.dumps(st['zahl']))
    lib.shot(pg, OUT, '30_rasen')
    ck('the houses are known', st['haeuser'] >= 2, str(st['haeuser']))
    # many of them round the houses for half a minute: nobody flies through a wall
    E("INSEKTEN.debug.zwinge('biene', 24); INSEKTEN.debug.zwinge('weissling', 8); INSEKTEN.debug.zwinge('hummel', 10); 0")
    drin = 0
    for i in range(60):
        E('GAME.step(0.5)')
        drin += E('INSEKTEN.debug.tiere().filter(t => t.imHaus).length')
    ck('nobody flies through a wall', drin == 0, f"{drin} of {E('INSEKTEN.debug.tiere().length') * 60} looks")
    E("for (const k of ['biene', 'weissling', 'hummel']) INSEKTEN.debug.zwinge(k, null); 0")

    # ---- when nobody flies ----
    def nichts(name):
        E('INSEKTEN.debug.neu(); 0')
        for i in range(12): E('GAME.step(0.1)')
        s = J('INSEKTEN.stand()')
        ck('nobody ' + name, not s['zahl'] and s['nah'] + s['fern'] == 0 and E('NI.zieht()') == 0, json.dumps(s['zahl']) + ' ' + json.dumps(s['lage']))
    E("INSEKTEN.debug.lage({ regen: 1.2 }); 0"); nichts('in the rain')
    E("INSEKTEN.debug.lage(null); NI.tag(1, 14, 12); 0"); nichts('in January')
    E("NI.tag(7, 9, 11); GAME.P.mode = 'top'; document.body.dataset.mode = 'top'; 0"); nichts('in the plan view')

    ok, gl = lib.check_gl(pg)
    ck('the programs stay within what a laptop allows', ok, json.dumps({k: gl[k] for k in ('programs', 'maxFrag', 'maxVert')}))
    ck.errors(errs)
ck.done()
