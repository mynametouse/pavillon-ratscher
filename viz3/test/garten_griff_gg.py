# feat/garten-griff with the workplace of the garden mode (gg/gg_rahmen.js, `?gg`): the frame's „hier setzen“ gives way to the preview's
# own action; a card of the library chosen in the Vogelblick stays there and is set under the pointer; the frame's one history takes a
# setting and a drag (three values) as one step each; Q, the digits of the quick bar and Esc come through GG.taste; the quick bar sits
# between the library and the right edge, above the lever, the frame's hint above it; on foot E sets where the preview stands, E on a
# planned thing takes it up and Esc puts it back (V65: pulled with the free mouse). Pictures in out/garten_griff_gg/.
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9077 --serve garten_griff_gg
import sys, os, time, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
OUT = lib.out('garten_griff_gg')
ck = lib.Checks('garten_griff_gg')
PITCH = 11.4

HELP = """window.TST = {
  mitte() { const r = document.querySelector('#stage canvas').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, r.width, r.height, r.left, r.top]; },
  pix(x, y, z) { const c = GAME.cam; c.updateMatrixWorld(); const v = new THREE.Vector3(x, z, -y).project(c), m = TST.mitte(); return [m[4] + (v.x + 1) / 2 * m[2], m[5] + (1 - v.y) / 2 * m[3], v.z]; },
  steh(x, y, yaw, pitch) { const P = GAME.P; P.x = x; P.y = y; P.feet = KERN.ground(x, y) || 0; P.yaw = yaw; P.body = yaw; P.pitch = pitch; P.vz = 0; GAME.setView3(false); },
  frei(x, y) { const s = GPLAN.site(); return GBREGELN.inP([x, y], s.boundary) && !s.buildings.some(b => GBREGELN.inP([x, y], b.foot)); },
  platz(typ) { const s = GPLAN.site(), B = GBBAU.build(typ, {}), R = GGGRIFFREIN; let best = null;
    for (let y = -40; y <= 34; y += 1) for (let x = -12; x <= 16; x += 1) { if (!TST.frei(x, y) || !TST.frei(x + 8, y) || !TST.frei(x + 4, y)) continue;
      if (![[0, 0], [1.5, 0], [-1.5, 0], [0, 1.5], [0, -1.5]].every(d => R.pruefe({ typ, x: x + d[0], y: y + d[1], az: 270, B }, [], s, { plants: [] }).lv === 0)) continue;
      const d = Math.hypot(x - 2, y + 18); if (!best || d < best.d) best = { x, y, d }; }
    return best; },
  box(id) { const e = document.getElementById(id) || document.querySelector(id); if (!e || e.hidden) return null; const r = e.getBoundingClientRect(); return r.width ? [r.left, r.top, r.right, r.bottom] : null; },
  items: () => GBAU.state.items.map(q => [q.id, q.typ, q.x, q.y, q.az]),
};"""

with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1280, 760, errs, tier='schnell')
    # camera flights of the views (gg/gg_ansicht.js) are theirs: here every change of view is a cut, so that the pictures are steady
    pg.emulate_media(reduced_motion='reduce')
    E = pg.evaluate
    J = lambda js: json.loads(pg.evaluate('JSON.stringify(' + js + ')'))

    def steps(n=4, dt=0.05):
        for _ in range(n):
            E(f"GAME.step({dt})")

    def page_shot(name):
        steps(2)
        if hasattr(lib, 'page_shot'):
            return lib.page_shot(pg, OUT, name)
        print('note no picture', name, '(lib.page_shot missing)', flush=True)

    def raf(n=2):
        # the frame draws its parts in the next animation frame
        for _ in range(n):
            E("new Promise(r => requestAnimationFrame(() => r()))")

    def fehler(name, e):
        import traceback
        traceback.print_exc()
        ck(f'the part „{name}“ ran through', False, repr(e)[:300])

    try:
        lib.garten(pg, port, '?modus=garten&gg=1')
        E(HELP)
        E("localStorage.removeItem('pav-gg-schnell-v1'); GGSCHNELL.S.l = null")
        for _ in range(20):
            steps(2)
            if E("!!(window.GG && GG.on)"):
                break
            time.sleep(0.5)
        st = J("({ gg: !!(window.GG && GG.on), an: GGGRIFF.an, acts: KERN.acts().map(a => a.id).filter(i => /^gg:/.test(i)), v: GG.ansichtNow() })")
        ck('with the workplace: the module runs, its action stands in for the frame\'s „hier setzen“',
           st['gg'] and st['an'] and 'gg:griff' in st['acts'] and 'gg:hier' not in st['acts'], json.dumps(st))
        mx, my, mw, mh, ml, mt = E("TST.mitte()")
        G0 = J("TST.platz('laube')") or {'x': 0, 'y': -15}
        x0, y0 = G0['x'], G0['y']
        print('a free place:', G0, flush=True)

        # ---------------------------------------------------------------- Vogelblick: a card stays in the Vogelblick and is set under the pointer
        try:
            g0 = E(f"KERN.ground({x0}, {y0}) || 0")
            E(f"GAME.orbit(118, 42, 26, [{x0}, {y0}, {g0} + 1])")
            steps(3)
            # (natur-ordnung: a house stands on the shelf „Bauten“ in the group „Häuser“; the garden mode opens on „Gärten“)
            lib.regal(pg, 'bauten', 'Häuser'); steps(2); raf()
            pg.click('#ggbib h5[data-gruppe="Häuser"] + .gg-grid .gg-card >> nth=0')
            steps(3)
            a = J("[GG.armiert, GG.ansichtNow()]")
            ck('a card chosen in the Vogelblick arms it and the Vogelblick stays', a[0] == {'art': 'bau', 'id': 'laube'} and a[1] == 'vogel', json.dumps(a))
            px = J(f"TST.pix({x0}, {y0}, {g0})")
            pg.mouse.move(px[0], px[1])
            steps(4)
            raf()
            g = J("({ an: GGGEIST.S.an, x: GGGEIST.S.x, y: GGGEIST.S.y, lv: GGGEIST.S.lv })")
            hin = J("[!document.getElementById('gghin').hidden, document.getElementById('gghin').textContent]")
            ck('its preview follows the pointer; the frame\'s hint line says how to set and turn it', g['an'] and abs(g['x'] - x0) < 0.2 and abs(g['y'] - y0) < 0.2 and hin[0] and 'Klick' in hin[1] and 'dreht' in hin[1], json.dumps([g, hin], ensure_ascii=False))
            # natur-ordnung (23.12.2026): beside the open library, which holds the same things, the quick bar is not drawn (its keys work); folded away it is
            bib, heb, hn = J("TST.box('ggbib')"), J("TST.box('gghebel')"), J("TST.box('gghin')")
            weg = E("(e => !e || e.hidden)(document.querySelector('#gggriff .gg-griff-schnell'))")
            ck('beside the open library no quick bar; the hint sits above the lever, nothing overlaps', weg and bib and heb and hn and hn[0] >= bib[2] - 1 and hn[3] <= heb[1] + 1, json.dumps([weg, bib, heb, hn]))
            pg.click('#ggbib [data-bib=zu]'); steps(3); raf()
            sb, heb, hn = J("TST.box('#gggriff .gg-griff-schnell')"), J("TST.box('gghebel')"), J("TST.box('gghin')")
            ck('the library folded away: the quick bar is there, above the lever, the hint above the bar', sb and heb and hn and sb[3] <= heb[1] + 1 and hn[3] <= sb[1] + 1, json.dumps([sb, heb, hn]))
            pg.click('#ggbib [data-bib=auf]'); steps(3); raf()
            pg.mouse.move(px[0], px[1]); steps(4); raf()
            lib.shot(pg, OUT, 'a_vogel')
            page_shot('a_vogel')
            n0 = len(J("TST.items()"))
            pg.mouse.click(px[0], px[1])
            steps(3)
            it = J("TST.items()")
            ck('a click sets it there; it stays armed', len(it) == n0 + 1 and it[-1][1] == 'laube' and abs(it[-1][2] - x0) < 0.2 and abs(it[-1][3] - y0) < 0.2 and J("GG.armiert") == {'art': 'bau', 'id': 'laube'}, json.dumps(it))
            pg.keyboard.press('q')
            steps(2)
            ck('Q (through the frame\'s keys) lets go of it', J("GG.armiert") is None and not E("GGGEIST.S.an"), json.dumps(J("GG.armiert")))
            pg.keyboard.press('Control+z')
            steps(3)
            ck('the frame\'s one undo takes the setting back', len(J("TST.items()")) == n0, json.dumps(J("TST.items()")))
            pg.keyboard.press('Control+y')
            steps(3)
            lid = J("TST.items()")[-1][0]
            # a drag in the Vogelblick: three values, one step of the frame's history
            E("GG.waehle(null)")
            steps(2)
            p0, p1 = J(f"TST.pix({x0}, {y0}, {g0} + 1.2)"), J(f"TST.pix({x0} + 3, {y0} - 2, {g0} + 1.2)")
            pg.mouse.move(p0[0], p0[1])
            steps(2)
            pg.mouse.down()
            pg.mouse.move(p1[0], p1[1], steps=6)
            steps(2)
            pg.mouse.up()
            steps(3)
            it = J(f"GBAU.state.items.find(q => q.id === {lid})")
            moved = abs(it['x'] - x0) > 1 or abs(it['y'] - y0) > 1
            pg.keyboard.press('Control+z')
            steps(3)
            back = J(f"GBAU.state.items.find(q => q.id === {lid})")
            ck('dragging a thing moves it; one Strg+Z of the frame brings it back – and only that (it is still there)',
               moved and back and abs(back['x'] - x0) < 0.2 and abs(back['y'] - y0) < 0.2, json.dumps([it, back]))
            pg.keyboard.press('2')
            steps(3)
            ck('the key 2 of the quick bar arms through the frame', J("GG.armiert") == {'art': 'bau', 'id': 'laube-veranda'}, json.dumps(J("GG.armiert")))
            pg.keyboard.press('2')
            steps(2)
            ck('and again lets go', J("GG.armiert") is None, '')
        except Exception as e:
            fehler('vogel', e)

        # ---------------------------------------------------------------- on foot: E sets at the preview, takes up, Esc puts back
        try:
            E("GG.ansicht('fuss')")
            steps(4)
            # 8 m east of the free place (checked free), looking west and down: the bench comes 3 m beside the summer house set before
            E(f"TST.steh({x0} + 8, {y0}, 270, -{PITCH})")
            pg.mouse.move(mx + 260, my + 40)
            E("GG.arm('bau', 'gartenbank')")
            steps(4)
            raf()
            g = J("({ an: GGGEIST.S.an, x: GGGEIST.S.x, y: GGGEIST.S.y, az: GGGEIST.S.az })")
            best = J("GAME.step(0.05).best")
            hin = J("[!document.getElementById('gghin').hidden, document.getElementById('gghin').textContent, !!document.querySelector('#gghin [data-hier]')]")
            ck('on foot armed: the preview stands ahead, the action says „… hier setzen“, the hint names the keys (no button that sets elsewhere)',
               g['an'] and best == 'Gartenbank hier setzen' and hin[0] and 'Mausrad' in hin[1] and 'anfassen' not in hin[1] and not hin[2], json.dumps([g, best, hin], ensure_ascii=False))
            lib.shot(pg, OUT, 'b_fuss')
            page_shot('b_fuss')
            n0 = len(J("TST.items()"))
            pg.keyboard.press('e')
            steps(3)
            raf()
            it = J("TST.items()")
            ck('E sets it where the preview stood', len(it) == n0 + 1 and it[-1][1] == 'gartenbank' and abs(it[-1][2] - g['x']) < 0.06 and abs(it[-1][3] - g['y']) < 0.06 and it[-1][4] == g['az'], json.dumps([it[-1], g]))
            pg.keyboard.press('q')
            steps(2)
            bank = it[-1][0]
            # V65: the pointer rests on the bench just set: it is offered; pulled it goes along, Esc puts it back (gg/gg_zufuss.js – until then E took it up)
            p = J(f"TST.pix({it[-1][2]}, {it[-1][3]}, (KERN.ground({it[-1][2]}, {it[-1][3]}) || 0) + 0.4)")
            pg.mouse.move(p[0] - 80, p[1] + 90)
            steps(3)
            pg.mouse.move(p[0], p[1])
            steps(12)
            fa = J("GGGRIFF.S.fass && GGGRIFF.S.fass.c")
            best = J("GAME.step(0.05).best")
            print('note: offered by the game meanwhile:', best, flush=True)
            pg.mouse.down()
            pg.mouse.move(p[0] - 70, p[1] + 4, steps=4)
            steps(4)
            h = J(f"[GGGRIFF.S.hand && GGGRIFF.S.hand.c, GB3D.LIVE.get({bank}).group.visible]")
            pg.keyboard.press('Escape')
            steps(10)
            pg.mouse.up()
            steps(3)
            h2 = J(f"[GGGRIFF.S.hand, GB3D.LIVE.get({bank}).group.visible, HUD.open]")
            ck('the bench pulled goes along, itself; Esc puts it back (no menu)', fa == {'art': 'bau', 'id': bank} and h == [{'art': 'bau', 'id': bank}, True] and h2 == [None, True, False], json.dumps([fa, best, h, h2], ensure_ascii=False))
            if E("HUD.open"):
                pg.keyboard.press('Escape')
                steps(2)
            sb = J("TST.box('#gggriff .gg-griff-schnell')")
            ck('on foot the quick bar is there too', bool(sb), json.dumps(sb))
            # a guild of the planner: set round the point one looks at, once
            ok = False
            for _ in range(40):
                if E("GPLAN.ready"):
                    ok = True
                    break
                E("GPLAN.loadData && GPLAN.loadData(); 0")
                time.sleep(0.5)
                steps(1)
            gid = J("GPLAN.ready && (GPLAN.data.db.guilds || [])[0] ? GPLAN.data.db.guilds[0].id : null") if ok else None
            if gid:
                np0 = E("GPLAN.state.items.length")
                E(f"GG.arm('gilde', '{gid}')")
                pg.mouse.move(mx, my)
                steps(4)
                z = J("GGGRIFF.S.ziel")
                pg.mouse.click(mx, my)
                steps(3)
                np1 = E("GPLAN.state.items.length")
                ck('a guild is set round the point one looks at, then nothing is armed', np1 > np0 and z and J("GG.armiert") is None, json.dumps([gid, np0, np1, z]))
            else:
                print('note: no guild in the planner data', flush=True)
        except Exception as e:
            fehler('fuss', e)

        E("GBAU.exit()")
        steps(4)
        st = J("({ layer: !!document.getElementById('gggriff'), an: GGGRIFF.an, act: KERN.acts().some(a => a.id === 'gg:griff'), bar: document.body.dataset.ggschnell || '', f: [GGGEIST.S.fehler, GGGRIFF.S.fehler, GGSCHNELL.S.fehler] })")
        ck('after „Beenden“ everything of this module is gone', not st['layer'] and not st['an'] and not st['act'] and not st['bar'] and st['f'] == ['', '', ''], json.dumps(st))
    except Exception as e:
        import traceback
        traceback.print_exc()
        ck('the test ran through', False, str(e)[:300])
    ck.errors(errs)
    ck.done()
