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
    try { R.shadowMap.needsUpdate = true; GAME.shot(); } finally { R.renderBufferDirect = rbd; } return { calls: I[0], tris: I[1], shCalls: I[2], shTris: I[3], programs: R.info.programs.filter(p => !p.pavAnkunft).length }; },
  // what the show itself adds, in the very same view: counted with its group and without
  kosten() { const g = GGLAST.S.B.group, a = LT.zaehl(); g.visible = false; const b = LT.zaehl(); g.visible = true; return { calls: a.calls - b.calls, tris: a.tris - b.tris, shCalls: a.shCalls - b.shCalls, shTris: a.shTris - b.shTris, programs: a.programs, ganz: a.calls }; },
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

    def page(name):
        """the page; where the machine holds that back, the garden alone"""
        if not lib.page_shot(pg, OUT, name):
            lib.shot(pg, OUT, name)

    def bild(name, t, art='page', hold=16):
        """the film at t seconds, the weather settled, the camera where it wants to be"""
        E(f"GGLAST.S.pause = false; GGLAST.zu({t} - {hold} * 0.02); 0")
        E("window.WETTER && WETTER.snap && WETTER.snap(); GGLAST.zu(GGLAST.S.t); 0")
        # (the camera goes on its slow way while the film stands)
        for _ in range(hold):
            E("GAME.step(0.02)")
        E("GGLAST.S.pause = true; 0")
        if E("!!(window.SCHATTEN && SCHATTEN.settle)"):
            E("SCHATTEN.settle(); 0")
        raf()
        if art == 'page':
            page(name)
        else:
            lib.shot(pg, OUT, name)
        st = J("GGLAST.stand()")
        E("GGLAST.S.pause = false; 0")
        return st

    def lauf(name, t):
        """the film as one sees it, step by step to t seconds, its own camera; then a picture"""
        t0 = time.time()
        while time.time() - t0 < 150 and E("GGLAST.S.an ? GGLAST.S.t : 1e9") < t:
            E("for (let i = 0; i < 8; i++) GAME.step(0.025); 0")
        if E("!!(window.SCHATTEN && SCHATTEN.settle)"):
            E("SCHATTEN.settle(); 0")
        raf()
        page(name)
        return J("GGLAST.stand()")

    def teil(name, f):
        """one part of the test: a fault in it is a failed check with a picture, and the next part runs all the same"""
        try:
            f()
        except Exception as ex:
            ck(name + ' ran to its end', False, repr(ex)[:600])
            try:
                lib.shot(pg, OUT, 'z_fehler_' + name)
                E("window.GGLAST && GGLAST.ende(); 0")
            except Exception:
                pass

    def raeume():
        """the plan empty again"""
        E("GGLAST.ende(); for (const it of GBAU.state.items.slice()) GBAU.remove(it.id); 0")
        steps(3)

    def nahe(id_, daz=30, el=14, k=2.35):
        """the view before thing id_, a little to the side – the film's own camera starts from there"""
        E(f"""(() => {{ const it = GBAU.state.items.find(q => q.id === {id_}), B = GBAU.built(it), g = KERN.ground(it.x, it.y) || 0;
          GAME.orbit(GBREGELN.frontDeg(it) + {daz}, {el}, Math.max(7, Math.max(B.o.w, B.o.d + B.foot.ver) * {k}), [it.x, it.y, g + 1.3]); }})(); 0""")
        steps(2)

    # (the free place of garten_aufbau: its front looks east, no tree before it)
    ZX, ZY, AZ = 4, -30, 180
    Z = {}

    def anfang():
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
    def planen():
        i = Z['i'] = E(f"GBAU.add('laube', {ZX}, {ZY}, {{ az: {AZ} }})")
        steps(6)
        time.sleep(0.6)
        steps(4)
        W = J(f"GBAU.warnings.filter(w => w.id === {i} && w.k === 'last')")
        ck('the adviser says in one sentence that it does not hold', len(W) == 1 and W[0]['lvl'] == 'hint' and 'Schnee' in W[0]['text'], json.dumps(W, ensure_ascii=False)[:400])
        E(f"GG.ansicht('vogel'); GG.waehle('bau', {i})")
        steps(16)
        raf(3)
        # (natur-zusammen: one line like the other sections until it is clicked, red where something is weak; the adviser's sentence stands in it and not a second time above it)
        SEC = "(() => { const e = document.querySelector('#ggeig section[data-teil=last]'); return e ? { t: e.innerText.replace(/\\s+/g, ' '), k: !!e.querySelector('[data-last=\"start\"]'), oben: [...document.querySelectorAll('#ggeig .gb-warns li')].some(l => l.textContent.includes('so nicht')) } : null; })()"
        sec = J(SEC)
        ck('the properties: „Schnee und Sturm“ in one line, and how many places are weak', bool(sec) and 'Schnee und Sturm' in sec['t'] and 'schwache Stelle' in sec['t'] and not sec['oben'], json.dumps(sec, ensure_ascii=False))
        lib.page_shot(pg, OUT, 'a_eigenschaften_zeile')
        click('#ggeig section[data-teil=last] summary')
        steps(4)
        raf(3)
        sec = J(SEC)
        ck('… a click opens it: what is weak in one sentence, the button „Härtetest“', bool(sec) and sec['k'] and '49 cm Schnee' in sec['t'] and 'Böen ab' in sec['t'] and 'Härtetest' in sec['t'], json.dumps(sec, ensure_ascii=False))
        # (what strengthening costs is worked out a moment later)
        lib.until(pg, "document.querySelector('#ggeig [data-last=\"stark\"]')", 25)
        sec = J("(() => { const e = document.querySelector('#ggeig .gg-last-ein'); return e ? e.innerText.replace(/\\s+/g, ' ') : ''; })()")
        ck('… and what strengthening it costs', '€' in sec, sec)
        nahe(i)
        lib.page_shot(pg, OUT, 'a_eigenschaften')
        Z['k0'] = J("LT.zaehl()")
        Z['v0'] = J("({ wx: WETTER.state().preset, sel: GG.sel, mode: GAME.P.mode })")

    # ---- the film, started with the mouse
    def film():
        i, k0 = Z['i'], Z['k0']
        click('#ggeig [data-last="start"]')
        steps(4)
        st = J("GGLAST.stand()")
        ck('it starts: the stand-ins are there, the building rests', bool(st) and st['ph'] == 'schnee' and J(f"LT.bau({i})") == {'eigen': 0, 'da': True, 'tuer': False}, json.dumps([st, J(f"LT.bau({i})")]))
        s1 = lauf('b_schnee_halb', 4.6)
        s2 = lauf('c_schnee_voll', 8.7)
        txt = E("document.querySelector('#gglast .gg-last-inhalt').innerText")
        ck('the snow grows to the height the place asks for', 0.15 < s1['s'] < 0.85 and s2['s'] > 0.97 and '49 cm' in txt, json.dumps([s1['s'], s2['s'], txt], ensure_ascii=False))
        k1 = J("LT.kosten()")
        ck('the ground is white too', J("WETTER.state().snowCover") > 0.9)
        s3 = lauf('d_holz', 12.8)
        k2 = J("LT.kosten()")
        txt = E("document.querySelector('#gglast').innerText")
        ck('one looks into the timber: larger than life, said how much, the weak places marked', s3['holz'] and ('-fach' in txt or 'in echt' in txt) and 'Dachschub' in txt, txt.replace('\n', ' ')[:300])
        s4 = lauf('e_sturm_1', 16 + 6.2)
        s5 = lauf('f_sturm_2', 16 + 10.5)
        ck('the storm: the second gust, then the full one – it slides off its stones', s4['v'] > 0.7 and s5['v'] > 0.95 and s5['los'] > 0.3 and s5['s'] == 0, json.dumps([s4, s5])[:420])
        k3 = J("LT.kosten()")
        n = J(f"LT.netz({i})")
        ck('what the show itself costs stays small', max(k['calls'] for k in (k1, k2, k3)) < 40 and n['punkte'] < 60000 and k3['programs'] - k0['programs'] <= 2, json.dumps({'vorher': k0, 'schnee': k1, 'holz': k2, 'sturm': k3, 'netz': n}))
        lauf('g_ergebnis', 32.5)
        lib.until(pg, "GGLAST.S.PL", 40)
        txt = E("document.querySelector('#gglast .gg-last-inhalt').innerText")
        ck('the verdict names the weak places and what cures them for how much', 'Hält nicht' in txt and 'Firstbalken' in txt and 'Windanker' in txt and '€' in txt and 'kein Standsicherheitsnachweis' in txt, txt.replace('\n', ' ')[:700])

    # ---- one click: stronger, tested again
    def staerker():
        i = Z['i']
        if not E("!!GGLAST.S.an"):
            E(f"GGLAST.start({i}); 0")
            lib.until(pg, "GGLAST.S.PL", 40)
            bild('g_ergebnis', 31.5, hold=30)
        click('#gglast [data-l="alles"]')
        steps(4)
        o = J(f"GBAU.state.items.find(q => q.id === {i}).o.stark || null")
        st = J("GGLAST.stand()")
        ck('„Alles verstärken“: in the plan at once, and the test runs again', bool(o) and 'f' in o and 'a' in o and st and st['ph'] == 'schnee' and st['art'] == 'kurz' and st['stufe'] == 0, json.dumps([o, st]))
        s7 = lauf('h_neu', 1.7)
        ck('what is new glows and carries its name', s7['neu'] > 0.9 and 'neu' in E("document.querySelector('#gglast .gg-last-marken').innerText"), json.dumps(s7))
        lauf('h_verstaerkt_holz', 5.6)
        s8 = lauf('i_verstaerkt_sturm', 7 + 10.5)
        ck('it stands in the full gust', s8['v'] > 0.95 and s8['los'] == 0, json.dumps(s8))
        lib.until(pg, "GGLAST.S.PL", 40)
        lauf('j_haelt', 26)
        txt = E("document.querySelector('#gglast .gg-last-inhalt').innerText")
        ck('a satisfied sentence with the reserve, before and after in one line', 'Hält.' in txt and 'Reserve' in txt and 'Vorher' in txt and 'Jetzt' in txt, txt.replace('\n', ' ')[:500])

    # ---- the end: everything as it was
    def ende():
        i, v0 = Z['i'], Z['v0']
        click('#gglast [data-l="zu"]')
        steps(6)
        v1 = J("({ wx: WETTER.state().preset, sel: GG.sel, mode: GAME.P.mode })")
        B1 = J(f"LT.bau({i})")
        ck('at the end the building, its door, the weather, the choice and the view are back', B1['eigen'] > 3 and not B1['da'] and B1['tuer'] and v1 == v0 and J("WETTER.state().snowCover") < 0.05 and not E("!!document.getElementById('gglast')"), json.dumps([v0, v1, B1]))
        time.sleep(0.5)
        steps(4)
        ck('the adviser is quiet now', J(f"GBAU.warnings.filter(w => w.id === {i} && w.k === 'last').length") == 0)
        nahe(i, 34, 12, 2.0)
        lib.shot(pg, OUT, 'k_verstaerkt_nah')
        E("GBAU.undo(); 0")
        steps(4)
        ck('„Rückgängig“ takes the strengthening back', not J(f"GBAU.state.items.find(q => q.id === {i}).o.stark || null"))

    # ---- others: a shed, a roof on posts, a glass house, a wood store, a pergola
    def anderer(typ, o, name):
        i = E(f"GBAU.add('{typ}', {ZX}, {ZY}, {{ az: {AZ}, o: {json.dumps(o)} }})")
        steps(5)
        nahe(i, 32, 15, 2.5)
        E(f"GGLAST.start({i}); 0")
        # (the view flies there first)
        steps(44)
        bild('m_' + name + '_schnee', 8.6, hold=50)
        if typ != 'schuppen':
            bild('n_' + name + '_holz', 12.5, hold=40)
        q = bild('o_' + name + '_sturm', 16 + 10.5, hold=50)
        ck(name + ': the whole film without a fault', bool(q) and q['ph'] == 'sturm' and q['stufe'] == 2, json.dumps(q))
        E("GGLAST.ende(); 0")
        steps(2)
        P = J(f"(() => {{ const it = GBAU.state.items.find(q => q.id === {i}), P = GBLASTHILF.plan(it.typ, it.o); for (const [k, v] of Object.entries(P.patch)) GBAU.setOpt({i}, k, v); return {{ L: P.L.map(e => e.name), st: P.nach.stufe }}; }})()")
        steps(4)
        nahe(i, 32, 12, 2.1)
        lib.shot(pg, OUT, 'p_' + name + '_verstaerkt')
        ck(name + ': strengthened it holds', P['st'] == 0, json.dumps(P, ensure_ascii=False))

    # ---- one's own from the kit: a room on stilts, a tower of two decks – the kit's own answer, the same film
    def eigener(art):
        i = E(f"GBAU.add('frei', {ZX}, {ZY}, {{ az: {AZ}, o: {{ teile: GBFREIBSP.baue('{art}') }} }})")
        steps(5)
        nahe(i, 32, 15, 2.5)
        # (the kit works it out a moment after it was first asked)
        ck(art + ': the kit has its answer', lib.until(pg, f"GGLAST.pruefe({i})", 30))
        E(f"GGLAST.start({i}); 0")
        steps(44)
        a = bild('q_' + art + '_schnee', 8.6, hold=50)
        txt = E("document.querySelector('#gglast .gg-last-inhalt').innerText")
        bild('r_' + art + '_holz', 12.5, hold=40)
        b = bild('s_' + art + '_ergebnis', 34, hold=60)
        res = E("document.querySelector('#gglast .gg-last-inhalt').innerText")
        ck(art + ': snow, timber, storm, a verdict in the kit\'s own words', a['s'] > 0.97 and 'auf dem Bau' in txt and b['ph'] == 'ergebnis' and 'Hält' in res and 'ausgelastet' in res, res.replace('\n', ' ')[:300])
        E("GGLAST.ende(); 0")
        steps(2)

    # ---- leaving the mode in the middle of it leaves nothing behind
    def mittendrin():
        i = E(f"GBAU.add('laube', {ZX}, {ZY}, {{ az: {AZ} }})")
        steps(4)
        E(f"GGLAST.start({i}); 0")
        steps(6)
        E("GG.beenden ? GG.beenden() : GBAU.exit(); 0")
        steps(6)
        ck('leaving the mode ends it', not E("!!document.getElementById('gglast')") and not E("!!GGLAST.S.an") and J("WETTER.state().preset") == Z.get('v0', {}).get('wx'), '')

    try:
        lib.boot(pg, port, '?gg&lage=echt&bauphase=0&wetter=heiter')
        teil('anfang', anfang)
        teil('planen', planen)
        teil('film', film)
        teil('staerker', staerker)
        teil('ende', ende)
        for typ, o, name in [('schuppen', {}, 'schuppen'), ('sitzpavillon', {}, 'pavillon'), ('gewaechshaus', {'w': 3.2, 'd': 4.4}, 'glashaus'), ('holzlager', {}, 'holzlager'), ('pergola', {}, 'pergola')]:
            teil('raeumen_' + name, raeume)
            teil(name, lambda: anderer(typ, o, name))
        for art in ('stelzenhaus', 'turm'):
            teil('raeumen_' + art, raeume)
            teil(art, lambda: eigener(art))
        teil('raeumen', raeume)
        teil('mittendrin', mittendrin)
        ok, r = lib.check_gl(pg)
        ck('no broken program, at most 16 textures', ok, json.dumps({k: r[k] for k in ('programs', 'maxFrag', 'maxVert', 'broken')}))
        if MISS:
            print('note clicks by script:', MISS[:4], flush=True)
    except Exception as ex:
        ck('ran to the end', False, repr(ex)[:600])
    ck.errors(errs)
    ck.done()
