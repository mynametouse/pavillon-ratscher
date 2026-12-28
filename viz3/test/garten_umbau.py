# garten-umbau (V20z): a building of today rebuilt in a draft – a new coat of paint, a new roof covering. Checks with a real mouse.
# Falko, 10.12.2026: „Gefehlt hat mir auch bestehende Gebäude verändern zu können …, denn das passiert ja auch im echten Leben, dass man
# Bestehendes verändert“ – angeklickt: „Umbauen“.
#   - the façade and the roof covering of the bungalow, the wooden house, the wash house and the workshop are found on their models
#   - the properties of a building of today have „Umbauen“: finishes and roofings; a click paints the model, another covers its roof –
#     with the catalogue's own materials, the roofing's rows running across the slope (texture coordinates in metres)
#   - areas, rough cost, the roofing's lowest pitch and its weight are said; the plan's total counts the material
#   - it lives in the draft: „Rückgängig“, „Vorher“, another draft, saving; „Wie heute“ takes it back; nothing of the model is lost
# garten-umbau2 (night of 15./16.12.2026), Falko on the bungalow's roof in the planned state: „Dach sieht aus wie die Holzhütte“.
#   - the bungalow's roof wears the wooden hut's own roofing, its rows level – in no draft, at no cost;
#     the rows of the hut's own roof lie level too
#   - a roof is measured as the rain meets it (the bungalow: 54 m², not 82 with the gable prism under its slabs), with ridge, eaves
#     and verges; a roofing must suit every face of it (tiles on the bungalow: its annex roofs are too flat)
#   - the rebuild's material is in the timber and material list (paint by litres, the roofing with what it needs, the old covering
#     as a note), in the Maßplan (outlined, a row), among the projects by year (two jobs with state and year, by real clicks), in
#     the garden plan to print; the year slider shows a building rebuilt from the year of its job on
#   - more buildings: the sheet-metal garage takes paint (its sheet keeps its ribs, the same shader program), the carport paint on
#     its timber and a roofing (shingles need boards on its rafters first), the greenhouse says why it has nothing to rebuild
#   - „Als Heute übernehmen“: the bungalow already looks like this – paint and covering become today's look in every draft, in
#     „Vorher“ and after a reload outside the garden mode; one step of „Rückgängig“; „Zurück zum Grundstand“
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9075 --serve garten_umbau
import sys, os, time, json, re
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
  // garten-umbau2: how many meshes of a building wear a material of that name, or a plain colour (no picture) of that hex
  mitName(key, name) { let n = 0; BUILD[key].root.traverse(o => { if (o.isMesh && !Array.isArray(o.material) && o.material.name === name) n++; }); return n; },
  mitFarbe(key, hex) { let n = 0; BUILD[key].root.traverse(o => { if (o.isMesh && !Array.isArray(o.material) && !o.material.map && o.material.color && o.material.color.getHex() === hex) n++; }); return n; },
  ort(key) { const p = new THREE.Vector3(); BUILD[key].root.getWorldPosition(p); return [p.x, -p.z]; },
  huette() { let m = null; BUILD.holzhaus.root.traverse(o => { if (o.isMesh && !Array.isArray(o.material) && o.material.name === 'shingle') m = o.material; });
    return m ? { hut: UM.mit('holzhaus', m), bungalow: UM.mit('bungalow', m), uv: UM.uv('bungalow', m), uvHut: UM.uv('holzhaus', m), grund: GBUMBAU.fakten('bungalow').grund } : null; },
}"""

with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1280, 760, errs, tier='schnell')
    lib.garten(pg, port, '?gg')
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
    # the plan's cost chip says that nothing costs anything: „0 €“ (since garten-klar; before „noch nichts geplant“)
    leer = lambda k: 'noch nichts' in k or k.replace('\u00a0', ' ').strip() == '0 €'
    # garten-klar folds some sections of the properties and groups of long shelves: open them all before real clicks (guarded:
    # does nothing where there is no GG.falt; „Umbauen“ itself does not fold)
    FALT = "window.GG && GG.falt && GG.falt.setze && (['eig:stile', 'eig:innen', 'eig:umbau', 'eig:bestand'].forEach(k => GG.falt.setze(k, true)), GG.neu && GG.neu()); 0"

    try:
        E("localStorage.removeItem('pav-gbau-v1'); localStorage.removeItem('pav-site')")
        E(HELP)
        E("KERN.scenario('gartenbau').run()")
        steps(10)
        time.sleep(1.0)
        steps(4)
        E(FALT)
        raf()
        # ---- what is found on the models
        F = J("Object.fromEntries(GBUMBAU.KEYS.map(k => [k, GBUMBAU.fakten(k)]))")
        # (garten-umbau2: the bungalow's roof is 54 m² – slabs of 21.6 + 6.6 + 12.7 m², the lean-to 6 m², the annex roof 7 m²; before, the
        # gable prism under the slabs counted too: 82 m²)
        # (V26: the test starts in the garden of today – its workshop is the open one with a single slope, 22 m²; the one with a gable roof, 42 to 72 m², comes later)
        soll = {'bungalow': ((35, 56), (48, 60), (15, 30)), 'holzhaus': ((18, 36), (11, 21), (2, 14)), 'washhouse': ((11, 23), (4.5, 10), (2, 14)), 'werkstatt': ((6, 16), (18, 27), (2, 14))}
        ck('the façade and the roof covering of the four buildings are found on their models: areas and pitch as they are built',
           all(F[k] and F[k]['kannFarbe'] and F[k]['kannDach'] and s[0][0] <= F[k]['fassade'] <= s[0][1] and s[1][0] <= F[k]['dachfl'] <= s[1][1] and s[2][0] <= F[k]['neig'] <= s[2][1] for k, s in soll.items()),
           json.dumps(F))
        ck('the bungalow’s boards lie level, the wooden house’s and the workshop’s stand upright', F['bungalow']['senk'] is False and F['holzhaus']['senk'] is True and F['werkstatt']['senk'] is True, json.dumps({k: v['senk'] for k, v in F.items()}))
        # ---- garten-umbau2: ridge, eaves, verges; the faces of a roof with their own pitch
        B_, H_, W_ = F['bungalow'], F['holzhaus'], F['werkstatt']
        ck('the roofs’ edges are measured: the bungalow’s ridge is as long as its main roof (6.75 m), its four faces have eaves and verges; the single slopes of the wooden house and of today’s workshop have no ridge but an upper edge',
           6.3 <= B_['first'] <= 7.2 and B_['traufe'] > 15 and B_['ortgang'] > 12 and len(B_['flaechen']) == 4 and max(f['neig'] for f in B_['flaechen']) in (22, 23) and min(f['neig'] for f in B_['flaechen']) <= 4
           and H_['first'] == 0 and 3.5 <= H_['pult'] <= 4.3 and len(H_['flaechen']) == 1 and W_['first'] == 0 and 5.5 <= W_['pult'] <= 7.5 and len(W_['flaechen']) == 1,
           json.dumps({k: {q: v[q] for q in ('first', 'traufe', 'ortgang', 'pult', 'rand', 'flaechen')} for k, v in F.items()}))
        vor = J("UM.alle()")
        # ---- garten-umbau2: the bungalow's roof looks like the wooden hut's (Falko, 15.12.2026)
        hut = J("UM.huette()")
        kost0 = J("(document.querySelector('#ggtop [data-gg=\"kosten\"]') || {}).textContent || ''")
        ck('the bungalow’s roof wears the wooden hut’s own roofing – the very material of the hut’s roof, its rows level (across the slope, counted in metres); no draft holds it and it costs nothing',
           bool(hut) and hut['hut'] >= 1 and hut['bungalow'] >= 1 and hut['uv']['n'] >= 8 and hut['uv']['schlecht'] == 0 and um() is None and leer(kost0),
           json.dumps([hut, um(), kost0], ensure_ascii=False))
        ck('the rows of the hut’s own shingles lie level too (as built they ran up the slope)', bool(hut) and hut['uvHut']['n'] >= 2 and hut['uvHut']['schlecht'] == 0, json.dumps(hut and hut['uvHut']))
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
        # (garten-umbau2: every face of the roof must suit the roofing – the main roof has 23°, the annex and lean-to roofs are nearly
        # flat. Before, the mean pitch of 22° decided and there was no warning)
        ck('below the rows: what the paint and the tiles cost roughly, that tiles are heavy – the rafters want a look –, and that part of this roof is too flat for tiles',
           bool(t1) and 'Schwedenrot' in t1 and 'Dachziegel' in t1 and '€' in t1 and 'Sparren' in t1 and 'Zusammen' in t1
           and 'Achtung: Dachziegel brauchen mindestens 22°' in t1 and bool(re.search(r'1[0-6] m² dieses Dachs sind flacher', t1)), json.dumps(t1, ensure_ascii=False))
        ck('and what it takes in short: litres of paint for two coats, the tiles for the roof’s area, hours of work; „Projekte“ opens the list by year',
           bool(re.search(r'Dafür etwa \d+(,5)? l Farbe für zwei Anstriche · Dachziegel für 5\d(,\d)? m² Dach; Arbeit etwa \d+ Std\.', t1)) and J("!!document.querySelector('#ggeig section[data-teil=\"umbau\"] [data-umbau=\"proj\"]')"), json.dumps(t1, ensure_ascii=False))
        kost = J("(document.querySelector('#ggtop [data-gg=\"kosten\"]') || {}).textContent || ''")
        ck('the plan’s total counts the material of the rebuilding', '€' in kost and not leer(kost), kost)
        # ---- garten-umbau2: the rebuild's material in „Plan & Listen“
        m_ = re.search(r'([\d.]+)\s*€', kost)
        plan_eur = m_.group(1).replace('.', '') if m_ else '?'
        lt = E("GBAU.listText()")
        ck('the timber and material list has the rebuild: paint by litres for two coats, the tiles with underlay, battens, ridge and verge tiles, the old shingles as a note – before the closing note on prices; its cost is the plan’s total',
           'Umbau am Bestand' in lt and 'Bungalow – Umbau: Fassade Schwedenrot, Dach Dachziegel' in lt and bool(re.search(r'Farbe oder Lasur „Schwedenrot“, zwei Anstriche – \d+(,5)? l', lt))
           and all(w in lt for w in ('Grundierung', 'Dachziegel (etwa 10 je m²', 'Unterspannbahn', 'Konterlatten 30/50', 'Dachlatten 30/50', 'Firstziegel', 'Ortgangziegel', 'alte Deckung (Bitumenschindeln', 'Achtung: Dachziegel', 'Sparren'))
           and lt.index('Umbau am Bestand') < lt.index('Preise:') and ('etwa ' + plan_eur + ' € Material') in lt, lt[lt.find('Umbau am Bestand'):][:1500])
        mp = E("GBAU.massplan()")
        ck('the Maßplan outlines the rebuilt bungalow and has a row for it: what changes, its areas, the cost',
           'class="alt um"' in mp and mp.count('class="alt um"') >= 1 and '<tr class="um">' in mp and 'Bungalow – Umbau: Fassade Schwedenrot, Dach Dachziegel' in mp and 'Umbau am Bestand (Zeile U)' in mp and (m_.group(1) + ' € / ' + m_.group(1) + ' €') in mp,
           mp[mp.find('<tr class="um">'):][:400])
        ds = J("GBAU.draftSum('A')")
        ck('the comparison of the drafts counts it too', str(ds['alles']) == plan_eur and ds['n'] == 1, json.dumps(ds))
        # ---- the two jobs among the projects by year: state and year by real clicks
        heute = J("GGPROJEKTE.heute()")
        PD = J("GGPROJEKTE.daten()")
        jobs = [r for Fj in PD['jahre'] for r in Fj['dinge'] if r['art'] == 'umbau']
        ck('the project list has two jobs in this year – „Bungalow neu streichen (Schwedenrot)“ and „Bungalow neu decken (Dachziegel)“, planned, with cost and hours; the list’s sum is the plan’s total',
           sorted(r['name'] for r in jobs) == ['Bungalow neu decken (Dachziegel)', 'Bungalow neu streichen (Schwedenrot)'] and all(r['jahr'] == heute and r['stand'] == 'geplant' and r['alles'] > 0 and r['std'] > 0 for r in jobs)
           and str(PD['gesamt']['summe']['alles']) == plan_eur and PD['gesamt']['umbauN'] == 2 and len([r for r in PD['ansteht'] if r['art'] == 'umbau']) == 2,
           json.dumps([jobs, PD['gesamt']['summe']], ensure_ascii=False))
        E("GGPROJEKTE.oeffne()")
        raf(3)
        zeile = '#ggproj li[data-um="bungalow:dach"]'
        ptxt = J("(document.querySelector('#ggproj') || {}).textContent || ''")
        ck('the window „Projekte“ lists both jobs and counts them apart from the planned things („2 Umbauten“)', J(f"document.querySelectorAll('#ggproj li[data-um]').length") >= 2 and '2 Umbauten' in ptxt and 'Bungalow neu decken (Dachziegel)' in ptxt, ptxt[:300])
        druck(zeile + ' [data-proj="stand"]')
        steps(3)
        raf(3)
        u_st = um()
        druck(zeile + ' [data-proj="j+"]')
        steps(3)
        raf(3)
        u_j = um()
        ck('a click on the roof job’s state chip: gebaut; on its „+“: next year – both kept in the draft beside the change',
           u_st == {'bungalow': {'farbe': 'rot', 'dach': 'ziegel', 'ds': 'gebaut'}} and u_j == {'bungalow': {'farbe': 'rot', 'dach': 'ziegel', 'dj': heute + 1, 'ds': 'gebaut'}}, json.dumps([u_st, u_j]))
        # ---- the year slider: the roof is covered in the year of its job
        zieg = "UM.mit('bungalow', GB3D.mat('dach_ziegel', {}))"
        rot = "UM.mit('bungalow', GB3D.mat('fassH', { farbe: 'rot' }))"
        E(f"GGPROJEKTE.jahr({heute})")
        steps(4)
        j0 = [J(zieg), J(rot), J("UM.huette().bungalow")]
        E(f"GGPROJEKTE.jahr({heute + 1})")
        steps(4)
        j1 = [J(zieg), J(rot)]
        E("GGPROJEKTE.jahr(null)")
        steps(4)
        j2 = [J(zieg), J(rot)]
        ck('the year slider: this year the bungalow is red under its shingles of today, next year under tiles; „Heute“ shows the whole draft again',
           j0[0] == 0 and j0[1] >= 1 and j0[2] >= 1 and j1[0] >= 1 and j1[1] >= 1 and j2[0] >= 1 and j2[1] >= 1 and um() == u_j, json.dumps([j0, j1, j2]))
        # (pictures of the Maßplan and of the garden plan's pages – plain pages without the 3D picture, in a page of their own)
        try:
            for name, html_ in (('f_massplan_umbau', mp), ('g_gartenplan_umbau', E("GGGARTENPLAN.html({})"))):
                open(os.path.join(OUT, name + '.html'), 'w', encoding='utf-8').write(html_)
                p2 = b.new_page()
                p2.set_viewport_size({'width': 1000, 'height': 1300})
                p2.set_content(html_, wait_until='domcontentloaded', timeout=20000)
                p2.screenshot(path=os.path.join(OUT, name + '.png'), full_page=True, timeout=30000)
                p2.close()
                print('shot', name, flush=True)
        except Exception as e:
            print('note no picture of the plans', repr(e)[:160], flush=True)
        gp = E("GGGARTENPLAN.html({})")
        ck('the garden plan to print has it: the outline and the row in the plan, the jobs among the projects, the material in the list, „2 Umbauten am Bestand“',
           'class="alt um"' in gp and '<tr class="um">' in gp and 'Bungalow neu decken (Dachziegel)' in gp and 'Bungalow neu streichen (Schwedenrot)' in gp and 'Umbau am Bestand' in gp and '2 Umbauten am Bestand' in gp and 'Unterspannbahn' in gp, str(len(gp)))
        # the plan's pictures of the views: the rebuilt bungalow, seen from the garden
        try:
            import base64
            BL = pg.evaluate("GGGARTENPLAN.bilder(2).then(L => L.map(b => [b.titel, b.url]))")
            for i_, (titel_, url_) in enumerate(BL):
                open(os.path.join(OUT, f'h_gartenplan_bild_{i_}.jpg'), 'wb').write(base64.b64decode(url_.split(',')[1]))
            ck('among the garden plan’s pictures: the bungalow – rebuilt, with what changes', len(BL) == 2 and BL[1][0] == 'Bungalow – umgebaut: Fassade Schwedenrot, Dach Dachziegel', json.dumps([b_[0] for b_ in BL], ensure_ascii=False))
        except Exception as e:
            ck('among the garden plan’s pictures: the bungalow – rebuilt, with what changes', False, repr(e)[:200])
        pg.keyboard.press('Control+z')
        steps(3)
        pg.keyboard.press('Control+z')
        steps(3)
        E("GGPROJEKTE.zu()")
        raf(2)
        ck('„Rückgängig“ twice takes year and state back – the jobs are planned for this year again', um() == {'bungalow': {'farbe': 'rot', 'dach': 'ziegel'}}, json.dumps(um()))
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
        # ---- garten-umbau2: more buildings – the garage (paint), the carport (its timber, its roof), the greenhouse (nothing, and why)
        FG = J("GBUMBAU.fakten('garage')")
        FC = J("GBUMBAU.fakten('carport')")
        ck('the garage’s sheet walls are found (paint only: its flat roof stays), the carport’s white timber and its roof of sheet on rafters without boarding',
           bool(FG) and FG['kannFarbe'] and not FG['kannDach'] and FG['haut'] == 'blech' and 20 <= FG['fassade'] <= 60
           and bool(FC) and FC['kannFarbe'] and FC['kannDach'] and FC['haut'] == 'gebaelk' and 15 <= FC['fassade'] <= 55 and 24 <= FC['dachfl'] <= 33 and FC['ohneSchalung'] is True and 2 <= FC['neig'] <= 6,
           json.dumps([FG, FC]))
        # (both buildings looked at once before anything is painted: what is first drawn then has its programs, so the count after
        # painting compares like with like)
        g_ = J("UM.ort('garage')")
        c_ = J("UM.ort('carport')")
        # (each from its freest side, as the workplace looks at a building of today)
        wg = J("GGANSICHT.richtung({ art: 'bestand', id: 'garage' }, 12)") or {'az': 20, 'el': 22}
        wc = J("GGANSICHT.richtung({ art: 'bestand', id: 'carport' }, 15)") or {'az': 330, 'el': 20}
        SICHT_G = f"GAME.orbit({wg['az']}, {max(20, wg['el'])}, 12, [{g_[0]}, {g_[1]}, 1.2])"
        SICHT_C = f"GAME.orbit({wc['az']}, {max(18, wc['el'])}, 15, [{c_[0]}, {c_[1]}, 1.6])"
        for sicht in (SICHT_G, SICHT_C):
            E("GG.waehle(null); " + sicht)
            steps(6)
            E("GAME.shot()")
        prog0 = J("GAME.R.info.programs.length")
        waehle('garage')
        tg0 = J("UM.text()") or ''
        kg0 = J("UM.knoepfe()")
        klick('farbe', 'gruen')
        tg1 = J("UM.text()") or ''
        n_blech = J("UM.mitName('garage', 'blech:gruen')")
        ck('the garage’s properties have „Umbauen“ for its walls: seven paints (no wood glaze), no roofing, and no word of solar modules (the garage of today has none); „Tannengrün“ paints the walls and both sliding leaves – the sheet keeps its ribs',
           'Wände' in tg0 and 'Solarmodule' not in tg0 and kg0 and kg0['farbe'] == 8 and kg0['dach'] == 0 and um().get('garage') == {'farbe': 'gruen'} and n_blech >= 3 and 'Wände in Tannengrün' in tg1 and 'Std.' in tg1,
           json.dumps([kg0, n_blech, tg1[-260:]], ensure_ascii=False))
        E("GG.waehle(null); " + SICHT_G)
        steps(6)
        lib.shot(pg, OUT, 'd_garage_tannengruen')
        waehle('carport')
        tc0 = J("UM.text()") or ''
        klick('farbe', 'schwarz')
        klick('dach', 'schindel')
        tc1 = J("UM.text()") or ''
        n_schw = J("UM.mitFarbe('carport', 0x262321)")
        n_sch = J("UM.mit('carport', GB3D.mat('dach_schindel', {}))")
        ltc = E("GBAU.listText()")
        ck('the carport: „Gebälk“ in black and its roof under shingles – the timber wears the paint, the roof the shingles; said: shingles need 15° (the roof has 4°); the list adds boards on the rafters, metal paint for the garage, and the old sheet goes to the scrap dealer',
           'Gebälk' in tc0 and um().get('carport') == {'farbe': 'schwarz', 'dach': 'schindel'} and n_schw >= 1 and n_sch >= 1 and 'Achtung: Bitumenschindeln brauchen mindestens 15° – dieses Dach hat 4°' in tc1
           and all(w in ltc for w in ('Carport – Umbau: Gebälk Schwarz, Dach Bitumenschindeln', 'Holzfarbe „Schwarz“', 'Dachschalung aus Rauspund 24 mm', 'Garage – Umbau: Wände Tannengrün', 'Metallschutzlack „Tannengrün“', 'Haftgrund für verzinktes Blech', 'Schrotthändler')),
           json.dumps([um(), n_schw, n_sch, tc1[-300:]], ensure_ascii=False))
        E("GG.waehle(null); " + SICHT_C)
        steps(6)
        lib.shot(pg, OUT, 'e_carport_schwarz_schindeln')
        E(SICHT_G)
        steps(6)
        E("GAME.shot()")
        prog1 = J("GAME.R.info.programs.length")
        ck('no new shader program for the painted sheet, the painted timber and the shingles', prog1 == prog0, f'{prog0} → {prog1}')
        waehle('greenhouse')
        tgh = J("UM.text()") or ''
        ck('the greenhouse says why it has nothing to rebuild: glass in aluminium', 'Umbauen' in tgh and 'Glas' in tgh and 'nichts zu streichen' in tgh and J("UM.knoepfe()") == {'farbe': 0, 'dach': 0, 'an': []}, tgh)
        E("GBAU.bestand('umbau', { bungalow: { farbe: 'rot', dach: 'ziegel' } })")
        steps(4)
        print('note models read', J("GBUMBAU.S"), flush=True)
        ck('taken back, garage and carport are as built again', J("UM.bild('garage')") == vor['garage'] and J("UM.bild('carport')") == vor['carport'] and um() == {'bungalow': {'farbe': 'rot', 'dach': 'ziegel'}}, json.dumps(um()))
        waehle('bungalow')
        # ---- garten-umbau2: „Als Heute übernehmen“ – the bungalow already looks like this
        zieg = "UM.mit('bungalow', GB3D.mat('dach_ziegel', {}))"
        rot = "UM.mit('bungalow', GB3D.mat('fassH', { farbe: 'rot' }))"
        gs = lambda: J("GBUMBAU.grundState()")
        knopf = J("!!document.querySelector('#ggeig section[data-teil=\"umbau\"] [data-umbau=\"heute\"]')")
        druck('#ggeig section[data-teil="umbau"] [data-umbau="heute"]')
        steps(4)
        raf(3)
        th_ = J("UM.text()") or ''
        kost_h = J("(document.querySelector('#ggtop [data-gg=\"kosten\"]') || {}).textContent || ''")
        sav_h = J("JSON.parse(SAVE.raw('pav-gbumbau-heute-v1') || 'null')")
        ck('„Als Heute übernehmen“: the draft lets its change go, the bungalow stays red under tiles – as its look of today, at no cost, kept in this browser; the section says so',
           knopf and um() is None and gs() == {'bungalow': {'farbe': 'rot', 'dach': 'ziegel'}} and J(zieg) >= 1 and J(rot) >= 1 and leer(kost_h)
           and sav_h == {'v': 1, 'um': {'bungalow': {'farbe': 'rot', 'dach': 'ziegel'}}} and 'Als Heute übernommen: Fassade Schwedenrot, Dach Dachziegel' in th_ and 'farbe:' in J("UM.knoepfe()")['an'] and 'dach:' in J("UM.knoepfe()")['an'],
           json.dumps([um(), gs(), kost_h, th_[-160:]], ensure_ascii=False))
        # ---- one step of „Rückgängig“ takes the take-over back – the draft has its change again; „Wiederholen“ takes over again
        pg.keyboard.press('Control+z')
        steps(4)
        z1 = [um(), gs(), J(zieg)]
        pg.keyboard.press('Control+y')
        steps(4)
        z2 = [um(), gs(), J(zieg)]
        ck('one step of „Rückgängig“ takes it back – the draft has its change again, nothing is today’s; „Wiederholen“ takes it over again',
           z1 == [{'bungalow': {'farbe': 'rot', 'dach': 'ziegel'}}, None, z1[2]] and z1[2] >= 1 and z2[0] is None and z2[1] == {'bungalow': {'farbe': 'rot', 'dach': 'ziegel'}} and z2[2] >= 1, json.dumps([z1, z2]))
        E("GG.entwurf.zeige('B')")
        steps(6)
        hb = [um(), J(zieg), J(rot)]
        E("GBBEST.vorher(true)")
        steps(3)
        hv2 = [J(zieg), J(rot)]
        E("GBBEST.vorher(false)")
        steps(3)
        E("GG.entwurf.zeige('A')")
        steps(6)
        ck('it counts everywhere: draft B and „Vorher“ show the bungalow red under tiles too', hb[0] is None and hb[1] >= 1 and hb[2] >= 1 and hv2[0] >= 1 and hv2[1] >= 1, json.dumps([hb, hv2]))
        # ---- a draft's change lies over the look taken over
        waehle('bungalow')
        klick('dach', 'schindel')
        ck('a draft’s change lies over the look taken over: shingles in this draft, red stays, the tiles stay the look of today', um() == {'bungalow': {'dach': 'schindel'}} and J(zieg) == 0 and J(rot) >= 1 and gs() == {'bungalow': {'farbe': 'rot', 'dach': 'ziegel'}}, json.dumps([um(), gs()]))
        pg.keyboard.press('Control+z')
        steps(4)
        raf(2)
        # ---- „Zurück zum Grundstand“
        druck('#ggeig section[data-teil="umbau"] [data-umbau="grund0"]')
        steps(4)
        raf(2)
        ck('„Zurück zum Grundstand“: the bungalow is as it is built again – under the hut’s shingles –, nothing kept', gs() is None and um() is None and J("UM.bild('bungalow')") == vor['bungalow'] and J("JSON.parse(SAVE.raw('pav-gbumbau-heute-v1') || 'null')") is None, json.dumps([gs(), um()]))
        pg.keyboard.press('Control+z')
        steps(4)
        ck('„Rückgängig“ brings the look taken over back', gs() == {'bungalow': {'farbe': 'rot', 'dach': 'ziegel'}} and J(zieg) >= 1 and J(rot) >= 1, json.dumps(gs()))
        # ---- year slider: a planned building's painted boards keep their colour, its raw wood still weathers
        lb = E(f"GBAU.add('laube', -16, -34, {{ az: 90, o: {{ farbe: 'weiss', jahr: {heute - 8} }} }})")
        steps(6)
        raf(3)
        E(f"GGPROJEKTE.jahr({heute})")
        steps(4)
        r8 = J(f"""(() => {{
          const L = GB3D.LIVE.get({lb}), fv = GB3D.mat('fassV', {{ farbe: 'weiss' }}), fh = GB3D.mat('fassH', {{ farbe: 'weiss' }});
          let gestr = 0, gestrGrau = 0, roh = 0, rohGrau = 0;
          L.group.traverse(o => {{
            if (!o.isMesh) return;
            const m0 = o.userData.ggGrau0 || o.material;
            if (m0 === fv || m0 === fh) {{ gestr++; if (o.userData.ggGrau0) gestrGrau++; }}
            else if (m0 === GB3D.mat('holz', {{}}) || m0 === GB3D.mat('boden', {{}}) || m0 === GB3D.mat('moebel', {{}})) {{ roh++; if (o.userData.ggGrau0) rohGrau++; }}
          }});
          return {{ gestr, gestrGrau, roh, rohGrau }};
        }})()""")
        E("GGPROJEKTE.jahr(null)")
        steps(4)
        E(f"GBAU.remove({lb})")
        steps(4)
        ck('the year slider at eight years: the white-painted arbour keeps its painted boards (façade) coloured, its raw wood (frame, floor, furniture, door leaf) is grey as before',
           r8['gestr'] >= 1 and r8['gestrGrau'] == 0 and r8['roh'] >= 2 and r8['rohGrau'] == r8['roh'], json.dumps(r8))
        # ---- after a reload, outside the garden mode: the bungalow is red under tiles from the start
        lib.garten(pg, port, '?gg')
        E(HELP)
        steps(4)
        nach = [J("GBAU.on"), gs(), J(zieg), J(rot)]
        ck('after a reload, before the garden mode starts: the look taken over is on the bungalow', nach[0] is False and nach[1] == {'bungalow': {'farbe': 'rot', 'dach': 'ziegel'}} and nach[2] >= 1 and nach[3] >= 1, json.dumps(nach))
        E("GBUMBAU.grund(null)")
        steps(2)
        ck('taken back for good: nothing kept, the bungalow as built', gs() is None and J(zieg) == 0 and J(rot) == 0 and J("JSON.parse(SAVE.raw('pav-gbumbau-heute-v1') || 'null')") is None, json.dumps(gs()))
    except Exception as ex:
        ck('the test ran to its end', False, repr(ex)[:300])
        try:
            lib.page_shot(pg, OUT, 'x_fehler')
        except Exception:
            pass
    ck.errors(errs, ignore=('Texture marked for update', 'Failed to load resource'))
sys.exit(ck.done())
