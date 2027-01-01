# natur-stimmung: the moods of the garden (`?gg&lage=echt`): the seven tiles at the top of „Jahreszeit und Licht“ clicked with the mouse –
# each sets day, hour and weather and shows what belongs to it (mist and dew in the morning, wet ground, puddles, drips and a rainbow after
# the rain, lamps, a fire and the panes of a planned house at dusk, snow that takes the light), a second click and „Zurück zu heute“ bring everything back; no page
# errors, no broken shader, at most two new programs, the cost against ?nostimmung's switch; „Beenden“ leaves nothing behind.
# Pictures: out/natur_stimmung/<mood>_{vogel,fuss}.jpg
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9311 --serve natur_stimmung      argument: tex=half (less memory)
import sys, os, time, json, base64
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
extra = sys.argv[2] if len(sys.argv) > 2 else ''
OUT = lib.out('natur_stimmung')
ck = lib.Checks('natur_stimmung')
GPU = """(() => { const pat = P => { if (!P) return; const g = P.prototype.getParameter; P.prototype.getParameter = function (p) {
  return p === 37446 ? 'ANGLE (Intel, Intel(R) UHD Graphics 620 Direct3D11 vs_5_0 ps_5_0, D3D11)' : g.call(this, p); }; };
  pat(window.WebGL2RenderingContext); pat(window.WebGLRenderingContext); })()"""
COUNT = """(() => { const R = GAME.R, I = [0, 0], f = R.renderBufferDirect;
  R.renderBufferDirect = function (c, s, g, m, o, gr) { if (s) { I[0]++; const n = g.index ? g.index.count : g.attributes.position ? g.attributes.position.count : 0;
    I[1] += Math.round((gr ? gr.count : n) / 3) * (o.isInstancedMesh ? o.count : 1); } return f.call(this, c, s, g, m, o, gr); };
  const t = []; try { for (let i = 0; i < 4; i++) { const a = performance.now(), gl = R.getContext(), px = new Uint8Array(4); I[0] = I[1] = 0; GAME.shot(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); t.push(performance.now() - a); } }
  finally { R.renderBufferDirect = f; } t.sort((a, b) => a - b); return { calls: I[0], tris: I[1], ms: Math.round(t[1]), programs: R.info.programs.filter(p => !p.pavAnkunft).length }; })()"""

with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1120, 660, errs, tier='mittel')
    pg.add_init_script(GPU)
    E = pg.evaluate
    J = lambda js: json.loads(E('JSON.stringify(' + js + ')'))

    def steps(n=5, dt=0.05):
        for _ in range(n): E(f"GAME.step({dt})")

    def ruhe(n=8):
        steps(n); lib.settle_light(pg, 40)
        E("window.SCHATTEN && SCHATTEN.settle && SCHATTEN.settle(); 0")

    def fuss(x, y, yaw, pitch=-3, fov=62):
        E(f"GGANSICHT.geh('fuss', {{ sofort: true, x: {x}, y: {y} }})"); steps(3)
        E("GAME.setView3 && GAME.setView3(false)")
        E(f"GAME.view({x}, {y}, KERN.ground({x}, {y}) + 1.65, {yaw}, {pitch}, {fov}); 0")

    def vogel():
        E("GGANSICHT.geh('vogel', { sofort: true, ganz: true })"); steps(3); E("GAME.orbit(250, 24, 50, [2, -4, 1])")

    def klick(sel):
        r = J(f"(() => {{ const e = document.querySelector('{sel}'); if (!e) return null; const r = e.getBoundingClientRect(); return r.width ? [r.left + r.width / 2, r.top + r.height / 2] : null; }})()")
        if not r: return False
        pg.mouse.click(r[0], r[1]); steps(3)
        return True

    def bild(name):
        try: lib.shot(pg, OUT, name)
        except Exception as e: print('note no picture', name, repr(e)[:120], flush=True)

    Z = lambda: J("({ mood: GGSTIMMUNG.cur, e0: DN.e0, t: Math.round(CLOCK.t), uhr: CLOCK.hm(), tag: DN.dateStr(), el: DN.state.sunEl, wx: WETTER.S.preset, s: STIMMUNG.state(), d: STIMDINGE.state(), l: STIMLAMPEN.state(), f: GGINNENFENSTER.S.an, bow: WXBOW(), snow: WETTER.S.snowC })".replace('WXBOW()', "WETTER.state().shower.u"))
    try:
        # (Falko, 23.12.2026: the garden of today with the old garage – the pavilion is only an idea: phase 0)
        lib.boot(pg, port, '?gg&lage=echt&modus=garten&bauphase=0' + ('&' + extra if extra else ''))
        steps(10)
        pg.wait_for_function("window.GPLAN && GPLAN.ready", timeout=120000)
        E("GBAU.addGroup('feierabend', -4.5, -26, 90); GBAU.add('badezuber', -6, -14, {})")
        # a winding gravel way drawn by hand (gg/gg_zeichnen.js): the puddles must follow it
        E("GGZEICHNEN.neu('weg-frei', [[-2, -24], [1, -21.5], [0, -18], [3, -15], [6.5, -13.5]], { belag: 'kies' }, { b: 1.4 }); 0")
        E("GG.waehle(null); GG.arm && GG.arm(null)")
        steps(10); time.sleep(1); steps(5)
        ck('the shared pieces took the lines: haze, wet, sky', J("[STIMMUNG.S.ok, STIMMUNG.S.himmel, STIMMUNG.aktiv()]") == [True, True, True])
        P0 = E("GAME.R.info.programs.filter(p => !p.pavAnkunft).length")
        v0 = J("({ e0: DN.e0, t: Math.round(CLOCK.t), wx: WETTER.S.preset, an: GARTEN.isOn('bungalow') })")

        # ---- the menu: its tiles
        klick('#ggtop [data-knopf=jahreszeit]')
        n = J("[...document.querySelectorAll('#ggzeit [data-stim]')].map(b => b.textContent.trim())")
        # (planer/schoenheit 8: summer noon and autumn are places on the two strips, gg/gg_jahrtag.js; the other five bring a weather or a light of their own)
        ck('the menu shows the moods the strips do not have', n == ['Nebel', 'Nach Regen', 'Abendlicht', 'Lampen', 'Schnee'], str(n))
        lib.page_shot(pg, OUT, 'menu')

        SOLL = {
            'nebel': lambda z: z['s']['nebel'] > 0.7 and z['s']['tau'] > 0.8 and 2 < z['el'] < 12,
            'mittag': lambda z: z['el'] > 55 and z['s']['nebel'] == 0 and z['s']['tau'] == 0,
            'regen': lambda z: z['s']['nass'] > 0.9 and z['d']['pfuetzen'] > 0 and z['d']['tropfen'] > 50 and z['bow'] > 0.2 and z['s']['lage']['frisch'] > 0.8,
            'abend': lambda z: 3 < z['el'] < 12 and z['s']['lage']['tief'] > 0.8,
            # (the windows of a planned house: a furnished one shines by the lamps in it since natur-innen, gg/gg_innen_fenster.js; a bare one by STIMLAMPEN)
            'lampen': lambda z: z['el'] < -4 and z['l']['an'] and (z['l']['scheiben'] > 0 or z['f'] > 0) and 'bungalow' in z['l']['meine'] and z['l']['feuer'] == 1,
            'herbst': lambda z: 'Oktober' in z['tag'] and not z['l']['an'],
            'schnee': lambda z: z['snow'] > 0.9 and z['s']['N'][1] > 0.9,
        }
        kosten = {}
        for k, soll in SOLL.items():
            if not E("!!document.querySelector('#ggzeit:not([hidden])')"): klick('#ggtop [data-knopf=jahreszeit]')
            klick(f'#ggzeit [data-stim={k}]') if k not in ('mittag', 'herbst') else E(f"GGSTIMMUNG.waehle('{k}')")
            E("GGSONNE.zeitMenu(false)")
            fuss(-3.5, -8.6, 200)
            ruhe(16)
            z = Z()
            ck(f'„{k}“: day, hour, weather and what belongs to it', z['mood'] == k and soll(z), json.dumps([z['uhr'], z['tag'], z['el'], z['wx'], z['s']['nebel'], z['s']['tau'], z['s']['nass'], z['d'].get('pfuetzen'), z['d'].get('tropfen'), z['bow'], z['l'], z['snow']], ensure_ascii=False))
            bild(k + '_fuss')
            if k == 'regen':
                LACHEN = "(() => { const L = STIMDINGE.S.lachen, W = GBAU.state.items.find(i => i.typ === 'weg-frei'), U = GBFORM.welt(W, GBFORM.umriss(W.o.f)), Q = L.filter(l => l.plan === W.id); return { alle: L.length, weg: Q.length, daneben: Q.filter(l => GBFORM.abstand(U, l.x, l.y) < l.r * 0.5).length, hoch: Q.map(l => +(l.z - KERN.ground(l.x, l.y)).toFixed(3)), geplant: L.filter(l => l.plan).length, tropfen: STIMDINGE.S.tropfen }; })()"
                q = J(LACHEN)
                ck('puddles lie on the winding gravel way, none beside it, none in the air', q['weg'] > 0 and q['daneben'] == 0 and all(-0.05 < h < 0.2 for h in q['hoch']), json.dumps(q))
                E("GGANSICHT.vorher(true); 0"); steps(14)
                q1 = J(LACHEN)
                E("GGANSICHT.vorher(false); 0"); steps(14)
                q2 = J(LACHEN)
                ck('„Vorher“: nothing planned drips or stands in puddles, and it all comes back', q1['geplant'] == 0 and q1['tropfen'] < q['tropfen'] and q2['weg'] == q['weg'] and q2['tropfen'] == q['tropfen'], json.dumps([q['tropfen'], q1, q2]))
            if k == 'schnee':
                q = J("(() => { for (const l of GB3D.LIVE.values()) { let m = null; l.group.traverse(o => { if (o.material && o.material.name === 'weg_kies') m = o.material; }); if (m) return [+m.emissive.r.toFixed(3), +m.emissive.b.toFixed(3)]; } return null; })()")
                ck('the snow lies on the planned gravel way as on the lawn', bool(q) and q[0] > 0.05, json.dumps(q))
            if k in ('nebel', 'regen', 'abend'):
                mit = J(COUNT)
                E("STIMMUNG.schalte(false); STIMDINGE.G.visible = false; 0"); steps(6)
                ohne = J(COUNT)
                E("STIMMUNG.schalte(true); 0"); steps(6)
                kosten[k] = [ohne, mit]
            vogel(); ruhe(6); bild(k + '_vogel')
        print('kosten [ohne, mit]', json.dumps(kosten), flush=True)
        for k, (o, m) in kosten.items():
            ck(f'„{k}“ costs at most 5 % more draw calls (or 30)', m['calls'] - o['calls'] <= max(30, 0.05 * o['calls']), json.dumps([o, m]))
        P1 = E("GAME.R.info.programs.filter(p => !p.pavAnkunft).length")
        ok, gl = lib.check_gl(pg)
        ck('no broken shader, at most 16 textures', ok, json.dumps([gl['maxFrag'], gl['maxVert'], gl['bad'], gl['broken']]))
        print('programme', P0, '→', P1, flush=True)
        # the shader programs only this work uses: those of its own things that nothing else in the scene draws with
        eigen = J("""(() => { const Q = m => { const q = GAME.R.properties.get(m); return q.programs ? [...q.programs.values()] : q.currentProgram ? [q.currentProgram] : []; },
          M = new Set(), A = new Set(), N = new Map();
          STIMDINGE.G.traverse(o => o.material && M.add(o.material)); for (const p of STIMLAMPEN.PANES) M.add(p.material);
          GAME.scene.traverse(o => { for (const m of o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []) if (!M.has(m)) for (const p of Q(m)) A.add(p.cacheKey); });
          for (const m of M) for (const p of Q(m)) if (!A.has(p.cacheKey)) N.set(p.cacheKey, m.type + ' ' + (m.name || ''));
          return [...N.values()]; })()""")
        ck('at most two shader programs of its own', len(eigen) <= 2, json.dumps(eigen))

        # ---- the same tile again: back; the season chips take the mood away
        klick('#ggtop [data-knopf=jahreszeit]')
        klick('#ggzeit [data-stim=schnee]')
        z = Z()
        ck('a second click brings back day, hour and weather', z['mood'] == '' and z['e0'] == v0['e0'] and abs(z['t'] - v0['t']) < 30 and z['wx'] == v0['wx'], json.dumps([z['e0'], z['t'], z['wx'], v0]))
        E("GGSTIMMUNG.waehle('lampen')"); steps(12)
        E("GGSONNE.jahreszeit('winter')"); steps(4)
        z = Z()
        ck('a season chosen after a mood takes its weather away', z['mood'] == '' and z['wx'] == v0['wx'] and 'Januar' in z['tag'], json.dumps([z['mood'], z['wx'], z['tag']]))
        # ---- a light set fast (Menü → Erleben) makes way for a mood and comes back
        E("GAME.setMode('dusk')"); steps(4)
        E("GGSTIMMUNG.waehle('abend')"); steps(8)
        a = J("[window.MODE_NOW, STIMMUNG.aktiv()]")
        E("GGSTIMMUNG.zurueck()"); steps(4)
        b2 = E("window.MODE_NOW")
        ck('a light set fast makes way for a mood and comes back after it', a == ['auto', True] and b2 == 'dusk', json.dumps([a, b2]))
        E("GAME.setMode('auto')"); steps(4)
        # ---- while the years are shown (gg/gg_jahre.js) the day is theirs: the mood's season and hour in the year one looks at
        if E("!!window.GGJAHRE"):
            E("GGJAHRE.zeige(true); GGJAHRE.zeit(10); 0"); steps(6)
            h0 = E("Math.round(CLOCK.t % 1440)")
            E("GGSTIMMUNG.waehle('abend')"); steps(8)
            j = J("({ an: GGJAHRE.an, mood: GGSTIMMUNG.cur, m: new Date((DN.e0 + Math.floor(CLOCK.t / 1440)) * 864e5).getUTCMonth() + 1, h: (CLOCK.t % 1440) / 60 })")
            E("GGSTIMMUNG.waehle('abend')"); steps(4)
            j2 = J("({ an: GGJAHRE.an, h: Math.round(CLOCK.t % 1440), wx: WETTER.S.preset })")
            ck('while the years are shown: the mood in the year one looks at, the years stay', j['an'] and j['mood'] == 'abend' and j['m'] == 7 and 19 < j['h'] < 21.5
               and j2['an'] and abs(j2['h'] - h0) < 30 and j2['wx'] == v0['wx'], json.dumps([h0, j, j2]))
            E("GGJAHRE.zeige(false); 0"); steps(6)
        E("GGSTIMMUNG.waehle('lampen')"); steps(12)
        # ---- the end of the mode: nothing left
        # (v25-erleben: the planner has a weather of its own to plan by, gg/gg_tageslicht.js – leaving it, the game's comes back)
        wx0 = E("window.GGTAGLICHT && GGTAGLICHT.S.vor ? GGTAGLICHT.S.vor.preset : WETTER.S.preset")
        E("GBAU.exit(); 0")
        steps(24)
        r = J("({ gg: GG.on, a: [...STIMMUNG.M].concat([...STIMMUNG.N]), f: STIMMUNG.state().farbe, g: STIMDINGE.G.visible, l: STIMLAMPEN.state(), an: GARTEN.isOn('bungalow'), wx: WETTER.S.preset, e0: DN.e0 })")
        if not r['gg']:
            ck('„Beenden“ leaves nothing: colours, mist, wet, things, lamps, weather, date', r['a'][0] == 0 and r['a'][4] == 0 and r['a'][5] == 0 and r['f']['a'] == [1, 1, 1, 1] and not r['g']
               and not r['l']['an'] and r['an'] == v0['an'] and r['wx'] == wx0 and r['e0'] == v0['e0'], json.dumps(r))
        else:
            ck('the mode can be ended', False, json.dumps(r)[:200])
        # the falling rain itself (wetter/wx_fall.js), to be looked at: faint thin streaks, none like a white stick before the eye; and the young trees in the snow
        for w, x, y, az in (('regen', -3.5, -8.6, 200), ('schnee', -1.2, -10.2, 285)):
            E(f"WETTER.preset('{w}'); WETTER.snap(); 0")
            fuss(x, y, az)
            ruhe(12)
            bild(w + '_faellt')
    except Exception as ex:
        ck('the run came to its end', False, repr(ex)[:400])
    ck.errors(errs, ignore=('Texture marked for update', 'Failed to load resource'))
sys.exit(ck.done())
