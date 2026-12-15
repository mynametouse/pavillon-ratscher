# garten-umbau (V20z): a building of today rebuilt in a draft – a new coat of paint, a new roof covering. Checks with a real mouse.
# Falko, 10.12.2026: „Gefehlt hat mir auch bestehende Gebäude verändern zu können …, denn das passiert ja auch im echten Leben, dass man
# Bestehendes verändert“ – angeklickt: „Umbauen“.
#   - the façade and the roof covering of the bungalow, the wooden house, the wash house and the workshop are found on their models
#   - the properties of a building of today have „Umbauen“: finishes and roofings; a click paints the model, another covers its roof –
#     with the catalogue's own materials, the roofing's rows running across the slope (texture coordinates in metres)
#   - areas, rough cost, the roofing's lowest pitch and its weight are said; the plan's total counts the material
#   - it lives in the draft: „Rückgängig“, „Vorher“, another draft, saving; „Wie heute“ takes it back; nothing of the model is lost
# garten-umbau2 (night of 15./16.12.2026), Falko on the bungalow's roof in the planned state: „Dach sieht aus wie die Holzhütte“.
#   - the bungalow's roof wears the wooden hut's own roofing, its rows level – in no draft, at no cost (pictures: garten_umbau_dach)
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9075 --serve garten_umbau
import sys, os, time, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
OUT = lib.out('garten_umbau')
ck = lib.Checks('garten_umbau')

HELP = """window.UM = {
  // how many meshes of a building wear a material now
  mit(key, m) { let n = 0; BUILD[key].root.traverse(o => { if (o.isMesh && o.material === m) n++; }); return n; },
  // every mesh of a building with what it wears and its geometry: the same text means the same model
  bild(key) { const L = []; BUILD[key].root.traverse(o => { if (o.isMesh && !Array.isArray(o.material)) L.push(o.material.uuid + ':' + o.geometry.uuid); }); return L.join(','); },
  alle() { return Object.fromEntries(GBUMBAU.KEYS.map(k => [k, UM.bild(k)])); },
  text() { const s = document.querySelector('#ggeig section[data-teil="umbau"]'); return s ? s.textContent : null; },
  knoepfe() { const s = document.querySelector('#ggeig section[data-teil="umbau"]'); return s ? { farbe: s.querySelectorAll('[data-umbau="farbe"]').length, dach: s.querySelectorAll('[data-umbau="dach"]').length,
    an: [...s.querySelectorAll('[aria-pressed="true"]')].map(b => b.dataset.umbau + ':' + b.dataset.v) } : null; },
  // the roofing's texture coordinates on a building's roof: on every face that slopes and looks up, the higher corner has the larger v,
  // and v counts metres up the slope (n: faces looked at, schlecht: faces where that is not so)
  uv(key, m) { let n = 0, schlecht = 0; const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), nn = new THREE.Vector3();
    BUILD[key].root.traverse(o => { if (!o.isMesh || o.material !== m) return; const g = o.geometry, pos = g.attributes.position, uv = g.attributes.uv, idx = g.index, cnt = idx ? idx.count : pos.count;
      for (let i = 0; i + 2 < cnt; i += 3) { const I = [0, 1, 2].map(j => idx ? idx.getX(i + j) : i + j); a.fromBufferAttribute(pos, I[0]); b.fromBufferAttribute(pos, I[1]); c.fromBufferAttribute(pos, I[2]);
        nn.crossVectors(b.clone().sub(a), c.clone().sub(a)); const ar = nn.length(); if (ar < 1e-6) continue; nn.divideScalar(ar); const h = Math.hypot(nn.x, nn.z); if (nn.y < 0.3 || h < 0.1) continue;
        const P = [a, b, c].map((p, j) => ({ y: p.y, v: uv.getY(I[j]) })).sort((p, q) => p.y - q.y), dy = P[2].y - P[0].y; if (dy < 0.02) continue; n++;
        if (Math.abs((P[2].v - P[0].v) * h - dy) > 0.02) schlecht++; } });
    return { n, schlecht }; },
  // garten-umbau2: the wooden hut's roofing (the material of its roof) – how many meshes of the hut and of the bungalow wear it, how
  // its rows lie on the bungalow, and what the bungalow's roof wears by itself under a draft's change
  huette() { let m = null; BUILD.holzhaus.root.traverse(o => { if (o.isMesh && !Array.isArray(o.material) && o.material.name === 'shingle') m = o.material; });
    return m ? { hut: UM.mit('holzhaus', m), bungalow: UM.mit('bungalow', m), uv: UM.uv('bungalow', m), grund: GBUMBAU.fakten('bungalow').grund } : null; },
}"""

with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1280, 760, errs, tier='schnell')
    lib.boot(pg, port, '?gg')
    E = pg.evaluate
    J = lambda js: json.loads(pg.evaluate('JSON.stringify(' + js + ')'))

    def steps(n=4, dt=0.05):
        for _ in range(n):
            E(f"GAME.step({dt})")

    def raf(n=2):
        for _ in range(n):
            E("new Promise(r => requestAnimationFrame(() => r()))")

    def waehle(key):
        E(f"GG.waehle('bestand', '{key}')")
        steps(3)
        raf(2)

    def druck(sel):
        # a real click. On machines without a graphics card (GitHub Actions) the page's compositor is sometimes held back for longer
        # than any sensible time-out (lib.page_shot: the pictures are skipped then) – a pointer click waits for a frame too. Then
        # the button is pressed through the DOM: the same handler, the checks after it stay as they are.
        try:
            pg.click(sel, timeout=20000)
        except Exception as e:
            print('note pressed through the DOM', sel, repr(e)[:90], flush=True)
            E(f"document.querySelector({json.dumps(sel)}).click()")

    def klick(was, v):
        druck(f'#ggeig section[data-teil="umbau"] [data-umbau="{was}"][data-v="{v}"]')
        steps(4)
        raf(2)

    um = lambda: J("(GBAU.state.best || {}).umbau || null")

    try:
        E("localStorage.removeItem('pav-gbau-v1'); localStorage.removeItem('pav-site')")
        E(HELP)
        E("KERN.scenario('gartenbau').run()")
        steps(10)
        time.sleep(1.0)
        steps(4)
        raf()
        # ---- what is found on the models
        F = J("Object.fromEntries(GBUMBAU.KEYS.map(k => [k, GBUMBAU.fakten(k)]))")
        soll = {'bungalow': ((35, 56), (55, 100), (15, 30)), 'holzhaus': ((18, 36), (11, 21), (2, 14)), 'washhouse': ((11, 23), (4.5, 10), (2, 14)), 'werkstatt': ((16, 38), (42, 72), (15, 35))}
        ck('the façade and the roof covering of the four buildings are found on their models: areas and pitch as they are built',
           all(F[k] and F[k]['kannFarbe'] and F[k]['kannDach'] and s[0][0] <= F[k]['fassade'] <= s[0][1] and s[1][0] <= F[k]['dachfl'] <= s[1][1] and s[2][0] <= F[k]['neig'] <= s[2][1] for k, s in soll.items()),
           json.dumps(F))
        ck('the bungalow’s boards lie level, the wooden house’s and the workshop’s stand upright', F['bungalow']['senk'] is False and F['holzhaus']['senk'] is True and F['werkstatt']['senk'] is True, json.dumps({k: v['senk'] for k, v in F.items()}))
        vor = J("UM.alle()")
        # ---- garten-umbau2: the bungalow's roof looks like the wooden hut's (Falko, 15.12.2026)
        hut = J("UM.huette()")
        kost0 = J("(document.querySelector('#ggtop [data-gg=\"kosten\"]') || {}).textContent || ''")
        ck('the bungalow’s roof wears the wooden hut’s own roofing – the very material of the hut’s roof, its rows level (across the slope, counted in metres); no draft holds it and it costs nothing',
           bool(hut) and hut['hut'] >= 1 and hut['bungalow'] >= 1 and hut['uv']['n'] >= 8 and hut['uv']['schlecht'] == 0 and um() is None and 'noch nichts' in kost0,
           json.dumps([hut, um(), kost0], ensure_ascii=False))
        # ---- the properties: „Umbauen“ with finishes and roofings
        waehle('bungalow')
        t0 = J("UM.text()")
        k0 = J("UM.knoepfe()")
        ck('the bungalow’s properties have „Umbauen“: its areas, nine finishes and six roofings, each row beginning with „wie heute“ (pressed)',
           bool(t0) and 'Umbauen' in t0 and 'Fassade' in t0 and 'm²' in t0 and k0 and k0['farbe'] == 10 and k0['dach'] == 7 and sorted(k0['an']) == ['dach:', 'farbe:'], json.dumps([t0, k0], ensure_ascii=False))
        # ---- a click paints the façade
        klick('farbe', 'rot')
        n_rot = J("UM.mit('bungalow', GB3D.mat('fassH', { farbe: 'rot' }))")
        nach1 = J("UM.alle()")
        ck('a click on „Schwedenrot“ paints the bungalow in this draft: its boards wear the catalogue’s red boards (level, as they lie); the other buildings stay as they are',
           um() == {'bungalow': {'farbe': 'rot'}} and n_rot >= 1 and nach1['bungalow'] != vor['bungalow'] and all(nach1[k] == vor[k] for k in ('holzhaus', 'washhouse', 'werkstatt')) and 'farbe:rot' in J("UM.knoepfe()")['an'],
           json.dumps([um(), n_rot]))
        # ---- another covers the roof
        klick('dach', 'ziegel')
        n_z = J("UM.mit('bungalow', GB3D.mat('dach_ziegel', {}))")
        uvz = J("UM.uv('bungalow', GB3D.mat('dach_ziegel', {}))")
        t1 = J("UM.text()")
        ck('„Dachziegel“ covers its roof with the catalogue’s tiles: on every sloping face the rows run across the slope, the texture counted in metres up the slope',
           um() == {'bungalow': {'farbe': 'rot', 'dach': 'ziegel'}} and n_z >= 1 and uvz['n'] >= 8 and uvz['schlecht'] == 0 and J("UM.mit('bungalow', GB3D.mat('fassH', { farbe: 'rot' }))") == n_rot,
           json.dumps([um(), n_z, uvz]))
        ck('below the rows: what the paint and the tiles cost roughly, and that tiles are heavy – the rafters want a look',
           bool(t1) and 'Schwedenrot' in t1 and 'Dachziegel' in t1 and '€' in t1 and 'Sparren' in t1 and 'Zusammen' in t1 and 'Achtung' not in t1, json.dumps(t1, ensure_ascii=False))
        kost = J("(document.querySelector('#ggtop [data-gg=\"kosten\"]') || {}).textContent || ''")
        ck('the plan’s total counts the material of the rebuilding', '€' in kost and 'noch nichts' not in kost, kost)
        E("GG.waehle(null)")
        E("GAME.orbit(40, 24, 13, [GPLAN.site().buildings.find(b => b.key === 'bungalow').foot[0][0], GPLAN.site().buildings.find(b => b.key === 'bungalow').foot[0][1], 1.5])")
        steps(8)
        E("GAME.shot()")
        lib.page_shot(pg, OUT, 'a_bungalow_rot_ziegel')
        # ---- it lives in the draft: undo, redo
        mit = J("UM.alle()")
        pg.keyboard.press('Control+z')
        steps(4)
        u1 = um()
        b1 = J("UM.bild('bungalow')")
        pg.keyboard.press('Control+z')
        steps(4)
        u2 = um()
        b2 = J("UM.alle()")
        pg.keyboard.press('Control+y')
        steps(3)
        pg.keyboard.press('Control+y')
        steps(4)
        b3 = J("UM.alle()")
        ck('„Rückgängig“ takes the tiles off, then the paint – the model is as it was built, mesh by mesh; „Wiederholen“ brings both back',
           u1 == {'bungalow': {'farbe': 'rot'}} and b1 == nach1['bungalow'] and u2 is None and b2 == vor and um() == {'bungalow': {'farbe': 'rot', 'dach': 'ziegel'}} and b3 == mit,
           json.dumps([u1, u2, um()]))
        # ---- „Vorher“ shows the garden of today
        E("GBBEST.vorher(true)")
        steps(3)
        v1 = J("UM.alle()")
        hv = J("UM.huette()")
        E("GBBEST.vorher(false)")
        steps(3)
        v2 = J("UM.alle()")
        ck('„Vorher“ shows the bungalow as it stands today – under the hut’s shingles –, „Nachher“ the rebuilt one again',
           v1 == vor and v2 == mit and hv is not None and hv['bungalow'] >= 1, json.dumps(hv))
        # ---- the roofing must suit the roof: tiles on the wooden house's flat roof are warned of, standing seam is fine
        waehle('holzhaus')
        klick('dach', 'ziegel')
        th = J("UM.text()")
        klick('dach', 'blech')
        tb = J("UM.text()")
        ck('tiles on the wooden house’s flat roof: „Achtung … mindestens 22°“; standing seam instead: no warning, and the roof wears it',
           bool(th) and 'Achtung' in th and 'mindestens 22°' in th and bool(tb) and 'Achtung' not in tb and 'Stehfalzblech' in tb
           and um() == {'bungalow': {'farbe': 'rot', 'dach': 'ziegel'}, 'holzhaus': {'dach': 'blech'}} and J("UM.mit('holzhaus', GB3D.mat('dach_blech', {}))") >= 1 and J("UM.mit('holzhaus', GB3D.mat('dach_ziegel', {}))") == 0,
           json.dumps([th, tb, um()], ensure_ascii=False))
        klick('farbe', 'grau')
        ck('the wooden house’s boards stand upright: painted, they wear the catalogue’s upright boards', J("UM.mit('holzhaus', GB3D.mat('fassV', { farbe: 'grau' }))") >= 1 and J("UM.mit('holzhaus', GB3D.mat('fassH', { farbe: 'grau' }))") == 0, json.dumps(um()))
        E("GG.waehle(null)")
        E("GAME.orbit(200, 24, 13, [GPLAN.site().buildings.find(b => b.key === 'holzhaus').foot[0][0], GPLAN.site().buildings.find(b => b.key === 'holzhaus').foot[0][1], 1.5])")
        steps(8)
        E("GAME.shot()")
        lib.page_shot(pg, OUT, 'b_holzhaus_grau_blech')
        # ---- saved with the draft
        sav = J("(v => (typeof v === 'string' ? JSON.parse(v) : v))(SAVE.raw('pav-gbau-v1'))")
        ck('the draft is saved with it', bool(sav) and (sav.get('best') or {}).get('umbau') == um(), json.dumps((sav or {}).get('best')))
        # ---- „Wie heute“ takes one building back
        waehle('holzhaus')
        druck('#ggeig section[data-teil="umbau"] [data-umbau="alt"]')
        steps(4)
        raf(2)
        ck('„Wie heute“ gives the wooden house its look of today back; the bungalow stays rebuilt', um() == {'bungalow': {'farbe': 'rot', 'dach': 'ziegel'}} and J("UM.bild('holzhaus')") == vor['holzhaus'] and J("UM.bild('bungalow')") == mit['bungalow'], json.dumps(um()))
        # ---- another draft knows nothing of it
        E("GG.entwurf.zeige('B')")
        steps(6)
        eB = [um(), J("UM.alle()") == vor]
        E("GG.entwurf.zeige('A')")
        steps(6)
        eA = [um(), J("UM.bild('bungalow')") == mit['bungalow']]
        ck('draft B shows the garden of today, back in draft A the bungalow is red under tiles again', eB == [None, True] and eA == [{'bungalow': {'farbe': 'rot', 'dach': 'ziegel'}}, True], json.dumps([eB, eA]))
        # ---- a building torn down in the draft has nothing to rebuild
        E("GBAU.bestand('bungalow', { weg: true })")
        steps(4)
        waehle('bungalow')
        weg = J("UM.text()")
        E("GBAU.bestand('bungalow', null)")
        steps(4)
        waehle('bungalow')
        da = J("UM.text()")
        ck('torn down in the draft the bungalow has no „Umbauen“; standing again it has, and is still red under tiles', weg is None and bool(da) and um() == {'bungalow': {'farbe': 'rot', 'dach': 'ziegel'}} and J("UM.bild('bungalow')") == mit['bungalow'], json.dumps([weg, um()]))
        lib.page_shot(pg, OUT, 'c_eigenschaften')
    except Exception as ex:
        ck('the test ran to its end', False, repr(ex)[:300])
        try:
            lib.page_shot(pg, OUT, 'x_fehler')
        except Exception:
            pass
    ck.errors(errs, ignore=('Texture marked for update', 'Failed to load resource'))
sys.exit(ck.done())
