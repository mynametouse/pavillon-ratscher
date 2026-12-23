# natur-last: „Härtetest“ – a planned building under snow and in the storm (gbau/gb_last*.js, gg/gg_last*.js), checks and pictures.
# Falko, 22.12.2026: „Schnee und Sturm – Deine Bauten im Härtetest: wo es sich biegt und was es verstärkt“.
#   - the adviser says in one sentence that an arbour does not hold; the properties have the line „Schnee und Sturm“ with its button
#   - the film, started with the real mouse: snow grows on the roof, one looks into the timber (it bends, colours), three gusts, the verdict
#   - what it costs: draw calls, triangles, milliseconds of a picture, shader programs; the building's own meshes rest and are back at the end
#   - „Alles verstärken“: in the plan, tested again, it holds, one line before and after; „Rückgängig“ takes it back
#   - a shed that slides, a roof on posts that sways, a glass house, a wood store: pictures of each
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9222 --serve natur_last
import sys, os, time, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
OUT = lib.out('natur_last')
ck = lib.Checks('natur_last')
HELP = r"""window.LT = {
  zaehl() { const R = GAME.R, rbd = R.renderBufferDirect, I = [0, 0, 0, 0]; R.renderBufferDirect = function (c, s, g, m, o, gr) { const n = g.index ? g.index.count : g.attributes.position ? g.attributes.position.count : 0; const k = s ? 0 : 2;
      I[k]++; I[k + 1] += Math.round(Math.min(n, g.drawRange.count) / 3) * (o.isInstancedMesh ? o.count : 1); return rbd.call(this, c, s, g, m, o, gr); };
    try { R.shadowMap.needsUpdate = true; GAME.shot(); } finally { R.renderBufferDirect = rbd; } return { calls: I[0], tris: I[1], shCalls: I[2], shTris: I[3], programs: R.info.programs.length }; },
  // the building's own meshes that show, the stand-ins, the doors
  bau(id) { const L = GB3D.LIVE.get(id); if (!L) return null; const s = L.group.children.find(c => c.name === 'gglast:' + id);
    return { eigen: L.group.children.filter(c => c !== s && c.isMesh && c.visible).length, da: !!s, tuer: L.doors.every(k => DOORS[k] && DOORS[k].group.visible) }; },
  // the highest and the lowest point of what stands for the roof's ridge, and how far the walls bulge
  netz(id) { const S = GGLAST.S.B; if (!S) return null; let P = 0; S.group.traverse(x => { if (x.isMesh) P += x.geometry.attributes.position.count; }); return { punkte: P, ...S.stat, f: S.U.f, bild: GGLAST3D.S.msBild }; },
}; 0"""

with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1280, 760, errs, tier='mittel')
    E = pg.evaluate
    J = lambda js: json.loads(pg.evaluate('JSON.stringify(' + js + ')'))

    def steps(n=4, dt=0.05):
        for _ in range(n):
            E(f"GAME.step({dt})")

    def raf(n=2):
        for _ in range(n):
            E("new Promise(r => requestAnimationFrame(() => r()))")

    MISS = []

    def click(sel):
        """a real click; where something lies over it, a click by script (counted)"""
        try:
            pg.click(sel, timeout=6000)
        except Exception as ex:
            MISS.append(sel + ' ' + repr(ex)[:120])
            E("document.querySelector(%s).click()" % json.dumps(sel))

    def bild(name, t, art='page', hold=16):
        """the film at t seconds, the weather settled, the camera where it wants to be"""
        E(f"GGLAST.S.pause = false; GGLAST.zu({t} - {hold} * 0.02); 0")
        E("window.WETTER && WETTER.snap && WETTER.snap(); 0")
        # (the camera goes on its slow way while the film stands)
        for _ in range(hold):
            E("GAME.step(0.02)")
        E("GGLAST.S.pause = true; 0")
        E("""(() => { const S = GGLAST.S; if (S.hand || P.mode !== 'orbit') return; })(); 0""")
        if E("!!(window.SCHATTEN && SCHATTEN.settle)"):
            E("SCHATTEN.settle(); 0")
        raf()
        if art == 'page':
            lib.page_shot(pg, OUT, name)
        else:
            lib.shot(pg, OUT, name)
        st = J("GGLAST.stand()")
        E("GGLAST.S.pause = false; 0")
        return st

    def nahe(id_, daz=30, el=14, k=2.35):
        """the view before thing id_, a little to the side – the film's own camera starts from there"""
        E(f"""(() => {{ const it = GBAU.state.items.find(q => q.id === {id_}), B = GBAU.built(it), g = KERN.ground(it.x, it.y) || 0;
          GAME.orbit(GBREGELN.frontDeg(it) + {daz}, {el}, Math.max(7, Math.max(B.o.w, B.o.d + B.foot.ver) * {k}), [it.x, it.y, g + 1.3]); }})(); 0""")
        steps(2)

    try:
        lib.boot(pg, port, '?gg&lage=echt&bauphase=0&wetter=heiter')
        E("localStorage.removeItem('pav-gbau-v1'); localStorage.removeItem('pav-site')")
        E(HELP)
        E("KERN.scenario('gartenbau').run()")
        steps(10)
        time.sleep(1.0)
        E("CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + 14.2 * 60; CLOCK.setRate && CLOCK.setRate('stop'); DN.update(true); 0")
        steps(6)
        lib.settle_light(pg)
        E("document.querySelectorAll('#toast').forEach(e => (e.style.visibility = 'hidden'))")
        # ---- the arbour: the adviser's sentence, the line in the properties
        ZX, ZY = 1.0, -21.0
        i = E(f"GBAU.add('laube', {ZX}, {ZY}, {{ az: 60 }})")
        steps(6)
        time.sleep(0.6)
        steps(4)
        W = J(f"GBAU.warnings.filter(w => w.id === {i} && w.k === 'last')")
        ck('the adviser says in one sentence that it does not hold', len(W) == 1 and W[0]['lvl'] == 'hint' and 'Schnee' in W[0]['text'], json.dumps(W, ensure_ascii=False)[:400])
        E(f"GG.ansicht('vogel'); GG.waehle('bau', {i})")
        steps(16)
        raf(3)
        sec = J("(() => { const e = document.querySelector('#ggeig .gg-last-ein'); return e ? { t: e.innerText.replace(/\\s+/g, ' '), k: !!e.querySelector('[data-last=\"start\"]') } : null; })()")
        ck('the properties: „Schnee und Sturm“, what is weak, the button „Härtetest“', bool(sec) and sec['k'] and 'schwache Stelle' in sec['t'], json.dumps(sec, ensure_ascii=False))
        # (what strengthening costs is worked out a moment later)
        lib.until(pg, "document.querySelector('#ggeig [data-last=\"stark\"]')", 25)
        sec = J("(() => { const e = document.querySelector('#ggeig .gg-last-ein'); return e ? e.innerText.replace(/\\s+/g, ' ') : ''; })()")
        ck('… and what strengthening it costs', '€' in sec, sec)
        nahe(i)
        lib.page_shot(pg, OUT, 'a_eigenschaften')
        k0 = J("LT.zaehl()")
        v0 = J("({ wx: WETTER.state().preset, sel: GG.sel, mode: P.mode })")
        # ---- the film, started with the mouse
        click('#ggeig [data-last="start"]')
        steps(4)
        st = J("GGLAST.stand()")
        ck('it starts: the stand-ins are there, the building rests', bool(st) and st['ph'] == 'schnee' and J(f"LT.bau({i})") == {'eigen': 0, 'da': True, 'tuer': False}, json.dumps([st, J(f"LT.bau({i})")]))
        nahe(i, 34, 15)
        s1 = bild('b_schnee_halb', 4.6)
        s2 = bild('c_schnee_voll', 8.6)
        ck('the snow grows to the height the place asks for', 0.15 < s1['s'] < 0.85 and s2['s'] > 0.97 and '49 cm' in E("document.querySelector('#gglast .gg-last-inhalt').innerText"), json.dumps([s1['s'], s2['s'], E("document.querySelector('#gglast .gg-last-inhalt').innerText")], ensure_ascii=False))
        k1 = J("LT.zaehl()")
        s3 = bild('d_holz', 12.5)
        k2 = J("LT.zaehl()")
        txt = E("document.querySelector('#gglast').innerText")
        ck('one looks into the timber: larger than life, said how much, the weak places marked', s3['holz'] and ('-fach' in txt or 'in echt' in txt) and 'Dachschub' in txt, txt.replace('\n', ' ')[:300])
        E("GGLAST.S.hand = false; 0")
        s4 = bild('e_sturm_1', 16 + 6.2)
        s5 = bild('f_sturm_2', 16 + 10.5, hold=40)
        ck('the storm: the second gust, then the full one – it slides off its stones', s4['v'] > 0.7 and s5['v'] > 0.95 and s5['los'] > 0.3 and s5['s'] == 0, json.dumps([s4, s5])[:420])
        k3 = J("LT.zaehl()")
        n = J(f"LT.netz({i})")
        ck('the cost while it is shown stays small', k1['calls'] - k0['calls'] < 45 and n['punkte'] < 90000 and k2['programs'] - k0['programs'] <= 4, json.dumps({'vorher': k0, 'schnee': k1, 'holz': k2, 'sturm': k3, 'netz': n}))
        lib.until(pg, "GGLAST.S.PL", 40)
        s6 = bild('g_ergebnis', 31.5, hold=30)
        txt = E("document.querySelector('#gglast .gg-last-inhalt').innerText")
        ck('the verdict names the weak places and what cures them for how much', 'Hält nicht' in txt and 'Firstbalken' in txt and 'Windanker' in txt and '€' in txt and 'kein Standsicherheitsnachweis' in txt, txt.replace('\n', ' ')[:700])
        # ---- one click: stronger, tested again
        click('#gglast [data-l="alles"]')
        steps(4)
        o = J(f"GBAU.state.items.find(q => q.id === {i}).o.stark || null")
        st = J("GGLAST.stand()")
        ck('„Alles verstärken“: in the plan at once, and the test runs again', bool(o) and 'f' in o and 'a' in o and st and st['ph'] == 'schnee' and st['art'] == 'kurz' and st['stufe'] == 0, json.dumps([o, st]))
        nahe(i, 34, 15)
        s7 = bild('h_verstaerkt_holz', 5.2)
        E("GGLAST.S.hand = false; 0")
        s8 = bild('i_verstaerkt_sturm', 6.5 + 10.5, hold=30)
        ck('it stands in the full gust', s8['v'] > 0.95 and s8['los'] == 0, json.dumps(s8))
        lib.until(pg, "GGLAST.S.PL", 40)
        s9 = bild('j_haelt', 22.5, hold=20)
        txt = E("document.querySelector('#gglast .gg-last-inhalt').innerText")
        ck('a satisfied sentence with the reserve, before and after in one line', 'Hält.' in txt and 'Reserve' in txt and 'Vorher' in txt and 'Jetzt' in txt, txt.replace('\n', ' ')[:500])
        # ---- the end: everything as it was
        click('#gglast [data-l="zu"]')
        steps(6)
        v1 = J("({ wx: WETTER.state().preset, sel: GG.sel, mode: P.mode })")
        B1 = J(f"LT.bau({i})")
        ck('at the end the building, its door, the weather, the choice and the view are back', B1['eigen'] > 3 and not B1['da'] and B1['tuer'] and v1 == v0 and not E("!!document.getElementById('gglast')"), json.dumps([v0, v1, B1]))
        time.sleep(0.5)
        steps(4)
        ck('the adviser is quiet now', J(f"GBAU.warnings.filter(w => w.id === {i} && w.k === 'last').length") == 0)
        nahe(i, 34, 12, 2.0)
        lib.shot(pg, OUT, 'k_verstaerkt_nah')
        E("GBAU.undo(); 0")
        steps(4)
        ck('„Rückgängig“ takes the strengthening back', not J(f"GBAU.state.items.find(q => q.id === {i}).o.stark || null"))
        E(f"GBAU.remove({i}); 0")
        # ---- others: a shed, a roof on posts, a glass house, a wood store, a green cube
        for typ, o, name in [('schuppen', {}, 'schuppen'), ('sitzpavillon', {}, 'pavillon'), ('gewaechshaus', {'w': 3.2, 'd': 4.4}, 'glashaus'), ('holzlager', {}, 'holzlager'), ('pergola', {}, 'pergola')]:
            i = E(f"GBAU.add('{typ}', {ZX}, {ZY}, {{ az: 60, o: {json.dumps(o)} }})")
            steps(5)
            nahe(i, 32, 15, 2.5)
            E(f"GGLAST.start({i}); 0")
            steps(3)
            nahe(i, 32, 15, 2.5)
            bild('m_' + name + '_schnee', 8.6)
            if typ != 'schuppen':
                bild('n_' + name + '_holz', 12.5)
            E("GGLAST.S.hand = false; 0")
            q = bild('o_' + name + '_sturm', 16 + 10.5, hold=36)
            ck(name + ': the whole film without a fault', bool(q) and q['ph'] == 'sturm' and q['stufe'] == 2, json.dumps(q))
            E("GGLAST.ende(); 0")
            steps(2)
            P = J(f"(() => {{ const it = GBAU.state.items.find(q => q.id === {i}), P = GBLASTHILF.plan(it.typ, it.o); for (const [k, v] of Object.entries(P.patch)) GBAU.setOpt({i}, k, v); return {{ L: P.L.map(e => e.name), st: P.nach.stufe }}; }})()")
            steps(4)
            nahe(i, 32, 12, 2.1)
            lib.shot(pg, OUT, 'p_' + name + '_verstaerkt')
            ck(name + ': strengthened it holds', P['st'] == 0, json.dumps(P, ensure_ascii=False))
            E(f"GBAU.remove({i}); 0")
            steps(2)
        # ---- leaving the mode in the middle of it leaves nothing behind
        i = E(f"GBAU.add('laube', {ZX}, {ZY}, {{ az: 60 }})")
        steps(4)
        E(f"GGLAST.start({i}); 0")
        steps(6)
        E("GG.beenden ? GG.beenden() : GBAU.exit(); 0")
        steps(6)
        ck('leaving the mode ends it', not E("!!document.getElementById('gglast')") and not E("!!GGLAST.S.an") and J("WETTER.state().preset") == v0['wx'], '')
        ok, r = lib.check_gl(pg)
        ck('no broken program, at most 16 textures', ok, json.dumps({k: r[k] for k in ('programs', 'maxFrag', 'maxVert', 'broken')}))
        if MISS:
            print('note clicks by script:', MISS[:4], flush=True)
    except Exception as ex:
        ck('ran to the end', False, repr(ex)[:600])
        try:
            lib.page_shot(pg, OUT, 'z_fehler')
        except Exception:
            pass
    ck.errors(errs)
    ck.done()
