# v25-stimmig (Falko, 23.12.2026: „… der aber insgesamt immer noch stimmig, harmonisch und funktional ist“): the ten ready-made gardens and the eight styles as a
# landscape architect walks through them, at the garden's real place: from above, from the place to stand by day, along the main path, at the second place, in the
# evening, from the seat, in winter. The checks are few (laid, the advisers content, no page error, the lamps on); the pictures are the point.
# Pictures: out/v25_stimmig/<id>_1_oben … _7_winter.jpg; …/karten/<id>-tag.jpg, <id>-abend.jpg as natur_gaerten.py makes them (tools/garten/gaerten_karten.mjs --fotos)
#   v25_stimmig:abendgarten,duftgarten    these (ids of GBGAERTEN and of the styles)      v25_stimmig    all of them, about 40 minutes
#   v25_stimmig:kurz,suche,wald    by day and in the evening only; and what the black frame in the wood is (prints its name)
#   v25_stimmig:regal,blick    the shelf with its cards; „Blick“ in the properties of a bench (say, turn, take back); what of today is cleared away and what the
#   project list says of it. out/v25_stimmig/site_echt.json: the site as the page gives it to the generator (test/unit/fixtures/garten_site_echt.json)
import sys, os, re, json, time, base64
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
port = sys.argv[1]
NUR = [a for a in (sys.argv[2].split(',') if len(sys.argv) > 2 else []) if a]
KURZ = 'kurz' in NUR  # (without winter, paint and second choices: how a garden looks by day and in the evening)
SUCHE = 'suche' in NUR  # (v26: which thing draws the thin dark line at a place of a picture: WAS)
NUR = [a for a in NUR if a not in ('kurz', 'suche')]
OUT = lib.out('v25_stimmig')
KARTEN = os.path.join(OUT, 'karten'); os.makedirs(KARTEN, exist_ok=True)
ck = lib.Checks('v25_stimmig')
MIT_DEM_DING = {'aussenbereich', 'ofen', 'feuer-regel', 'frost', 'ufer-frei', 'wagen-recht', 'baumhaus-fall'}  # (notes that come with a thing itself, as in gb_ideen.js ERLAUBT)
PFL_MIT = {'frost', 'boden', 'schutz'}
T0 = time.time(); PROJ, KRAM = [], []
HELP = r"""window.VS25 = {
  uhr(h) { CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + Math.round(h * 60); DN.update(true); },
  sonne: () => DN.sky(DN.jdOf(CLOCK.t)).sunEl,
  // the main path of the draft: a place on it, s of its length from the gate, and where it leads
  auf(s) { const W = GBAU.state.items.filter(it => it.typ === 'weg-frei' && it.o.f).map(it => ({ b: it.o.f.b, L: GBFORM.welt(it, GBFORM.kurve(it.o.f.p, false, 0.5)) }))
      .filter(w => GBFORM.laenge(w.L) > 34).sort((a, b) => b.b - a.b)[0];
    if (!W) return null; const G = GBFORM.laenge(W.L), a = GBNATUR.bei(W.L, G * s).p, b = GBNATUR.bei(W.L, Math.min(G, G * s + 6)).p;
    return { x: a[0], y: a[1], yaw: (Math.atan2(b[0] - a[0], b[1] - a[1]) * 180) / Math.PI }; },
  mitte: () => LAGE.nach(-1.5, -8),
  // the best places for a photo of a style, more than three metres apart (gbau/gb_ideen_daten.js foto)
  stil(id) { const [zeig, sicht = ''] = GBIDEEN.D.GESTALT.find(g => g.id === id).foto, L = [], O = [];
    GBIDBLICK.platz(VS25i, { site: GGIDEEN.site0(), db: GPLAN.data.db, zeig, sicht, liste: L });
    for (const e of L.sort((a, b) => b.w - a.w)) if (O.length < 3 && O.every(o => Math.hypot(o.x - e.x, o.y - e.y) > 3)) O.push(e);
    return O.map(p => { const [x, y] = LAGE.nach(p.x, p.y); return { x, y, yaw: LAGE.az(p.yaw) }; }); },
}; 0"""
# which thing is it? P: places on a thin dark line of the picture as it stands. Half of everything visible is hidden, then half of what is left, until one is left
WAS = r"""(P => { const R = GAME.R, sc = GAME.scene, cm = GAME.cam, W = 1280, H = 768, rt = new THREE.WebGLRenderTarget(W, H), buf = new Uint8Array(24 * 4), L = [];
  sc.traverseVisible(o => { if ((o.isMesh || o.isPoints || o.isLine || o.isSprite) && o.material && o.layers.test(cm.layers)) L.push(o); });
  const zeile = (x, y) => { R.readRenderTargetPixels(rt, Math.round(x) - 12, H - 1 - Math.round(y), 24, 1, buf); return Array.from({ length: 24 }, (_, i) => buf[i * 4] + buf[i * 4 + 1] + buf[i * 4 + 2]); };
  const linie = () => { const p = R.getRenderTarget(); R.setRenderTarget(rt); R.clear(); R.render(sc, cm);
    const n = P.filter(([x, y]) => { const h = zeile(x, y), m = (a, b) => h.slice(a, b).reduce((s, v) => s + v, 0) / (b - a); return Math.min(...h.slice(8, 17)) < 0.45 * Math.min(m(0, 6), m(18, 24)); }).length; R.setRenderTarget(p); return n; };
  const n0 = linie(); if (n0 < P.length / 2) { rt.dispose(); return { teile: L.length, linie: n0, von: P.length }; }
  let K = L, n = 0; const weg = (A, f) => { const M = A.map(o => o.layers.mask); A.forEach(o => (o.layers.mask = 0)); const r = f(); A.forEach((o, i) => (o.layers.mask = M[i])); return r; };
  while (K.length > 1 && n++ < 20) { const A = K.slice(0, K.length >> 1); K = weg(A, linie) >= P.length / 2 ? K.slice(K.length >> 1) : A; }
  const o = K[0], kette = []; for (let q = o; q; q = q.parent) kette.push((q.name || q.type) + (Object.keys(q.userData).length ? ' ' + JSON.stringify(q.userData, (k, v) => (v && typeof v === 'object' && k ? undefined : v)).slice(0, 160) : ''));
  const m = [].concat(o.material)[0], g = o.geometry, ohne = weg([o], linie), RC = new THREE.Raycaster(), T = [];
  for (const [x, y] of P) { try { RC.setFromCamera(new THREE.Vector2((x / W) * 2 - 1, 1 - (y / H) * 2), cm); const h = []; o.raycast(RC, h); h.sort((a, b) => a.distance - b.distance); for (const q of h.slice(0, 2)) T.push({ d: +q.distance.toFixed(2), p: q.point.toArray().map(v => +v.toFixed(2)), i: q.instanceId ?? null, f: q.faceIndex, uv: q.uv ? q.uv.toArray().map(v => +v.toFixed(3)) : null }); } catch (e) { T.push(String(e)); } }
  rt.dispose();
  return { teile: L.length, linie: n0, ohne, kette, art: o.type, stoff: [m.type, m.name, m.transparent, m.opacity, m.alphaTest, m.customProgramCacheKey && String(m.customProgramCacheKey()).slice(0, 120)], bild: m.map ? [m.map.name, String((m.map.image && (m.map.image.src || m.map.image.width)) || '').slice(-80)] : null,
    netz: [g.type, g.attributes.position && g.attributes.position.count, g.parameters ? JSON.stringify(g.parameters).slice(0, 120) : null], anzahl: o.count ?? null, wo: o.getWorldPosition(new THREE.Vector3()).toArray().map(v => +v.toFixed(2)), treffer: T }; })"""
with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1280, 768, errs, tier='mittel')
    lib.boot(pg, port, '?gg&lage=echt&modus=garten&bauphase=0')
    E = pg.evaluate
    J = lambda s: json.loads(E('JSON.stringify(' + s + ')') or 'null')

    def steps(n=6, dt=0.05):
        for _ in range(n):
            E(f'GAME.step({dt})')

    def raf(n=2):
        for _ in range(n):
            E('new Promise(r => requestAnimationFrame(() => r()))')

    def warte(js, s=150):
        t0 = time.time()
        while time.time() - t0 < s:
            if E(js):
                return round(time.time() - t0, 1)
            steps(2); raf(1); time.sleep(0.3)
        return None

    def bild(name, v=None, karte=None):
        if v:
            E(v + '; 0'); steps(4); E(v + '; 0')
        lib.shot(pg, OUT, name); print('    ', round(time.time() - T0), 's', flush=True)
        if karte:  # the photo of the card, made small by the browser itself (as natur_gaerten.py does)
            d = E("""(() => { GAME.shot(); const c = document.querySelector('#stage canvas'), k = document.createElement('canvas');
              k.width = 600; k.height = Math.round((600 * c.height) / c.width); const g = k.getContext('2d'); g.imageSmoothingQuality = 'high';
              g.fillRect(0, 0, k.width, k.height); g.drawImage(c, 0, 0, k.width, k.height); return k.toDataURL('image/jpeg', 0.82); })()""")
            open(os.path.join(KARTEN, karte + '.jpg'), 'wb').write(base64.b64decode(d.split(',')[1]))

    def berater():
        E('GBAU.recheck(); 0'); steps(4); time.sleep(0.3); raf(2)
        st = J("""({ warn: GBAU.warnings.filter(w => w.lvl === 'warn' || w.lvl === 'hint').map(w => w.lvl + ' ' + w.k + ': ' + w.text),
              pw: GPLAN.warnings.map(w => w.level + ' ' + w.key + ': ' + w.text) })""")
        bad = [w for w in st['warn'] if w.split(' ')[0] == 'warn' or w.split(' ')[1].rstrip(':') not in MIT_DEM_DING]
        return bad + [w for w in st['pw'] if w.split(' ')[0] == 'warn' or w.split(' ')[1].rstrip(':') not in PFL_MIT]

    def zu_fuss(p, neig=-7, fov=58):
        E(f"GGANSICHT.geh('fuss', {{ sofort: true, x: {p['x']}, y: {p['y']}, yaw: {p['yaw']} }}); 0"); steps(24); raf(2); time.sleep(0.4); steps(8)
        return f"GAME.view({p['x']}, {p['y']}, KERN.ground({p['x']}, {p['y']}) + 1.62, {p['yaw']}, {neig}, {fov})"

    try:
        E(HELP)
        E("localStorage.removeItem('pav-gbau-v1'); localStorage.removeItem('pav-gplan-v1'); 0")
        E('GAME.setView3(false); 0')  # (through one's own eyes: no figure in the picture)
        E("GGSONNE.jahreszeit('sommer'); VS25.uhr(17.6); document.querySelectorAll('#toast').forEach(e => e.style.visibility = 'hidden'); 0")
        steps(8); lib.settle_light(pg)
        E("GG.bibliothek.zeige('ideen')"); raf(3); warte('GPLAN.ready', 90); raf(3)
        fertig = J('GGFERTIG.liste.map(g => g.id)'); stile = J("GBIDEEN.D.GESTALT.map(g => ({ id: g.id, s: g.beste[0] }))")
        m = J('VS25.mitte()')
        open(os.path.join(OUT, 'site_echt.json'), 'w', encoding='utf-8').write(E('JSON.stringify(GGIDEEN.site0())'))
        if not NUR or 'regal' in NUR:
            # the shelf: what it is about under every name, the photos as they are in the repository
            E("GG.bibliothek.zeige('ideen'); GG.neu(); 0"); raf(3); warte("window.ENTEIN && ENTEIN.stand.plaetze.length > 10", 120); raf(3); time.sleep(1.0); steps(4)
            txt = J("[...document.querySelectorAll('#ggbib .gg-card')].filter(e => e.querySelector('[data-vorlage]')).map(e => [e.querySelector('b').textContent, e.title])")
            fehlt = [n for n, t in txt if len(t) < len(n) + 30 or not re.search(r'[.!]', t)]
            ck('the shelf: the card of every template says its idea', len(txt) > 10 and not fehlt, json.dumps([len(txt), fehlt[:3]], ensure_ascii=False))
            lib.page_shot(pg, OUT, 'regal_1')
            E("(e => e && e.scrollBy(0, 620))([...document.querySelectorAll('#ggbib, #ggbib *')].find(e => e.scrollHeight > e.clientHeight + 200 && getComputedStyle(e).overflowY !== 'visible')); 0"); raf(3); time.sleep(0.8)
            lib.page_shot(pg, OUT, 'regal_2')
        if not NUR or 'blick' in NUR:
            E("GG.entwurf.leeren ? GG.entwurf.leeren() : 0; 0")
            # a bench somebody sets by hand, turned to the neighbours' yard; a pond a few steps to its side
            q = J("(() => { const [x, y] = LAGE.nach(-6, -11), [u, v] = LAGE.nach(-0.8, -9.5); GBAU.add('teich-rund', u, v, {}); GBAU.add('gartenbank', x, y, { az: LAGE.az(0) }); const it = GBAU.state.items[GBAU.state.items.length - 1]; GG.waehle('bau', it.id); GG.neu(); return { id: it.id, az: it.az }; })()"); steps(8); raf(3)
            t = E("(e => e ? e.innerText : '')(document.querySelector('.gg-blick'))"); a = J(f"GGBLICK.rat({q['id']})")
            ck('„Blick“ says that one looks at the yard and offers something better', 'Nachbarhof' in t and a['dreh'] is not None, json.dumps({'Text': t, 'rat': a}, ensure_ascii=False))
            lib.page_shot(pg, OUT, 'blick_1')
            u0 = E('GBAU.ui.undo.length')
            E("document.querySelector('[data-blick=dreh]').click(); 0"); steps(8); raf(3)
            az = J(f"GBAU.state.items.find(i => i.id === {q['id']}).az"); t2 = E("(e => e ? e.innerText : '')(document.querySelector('.gg-blick'))"); u1 = E('GBAU.ui.undo.length')
            ck('one click turns the bench, one step of „Rückgängig“', az != q['az'] and 'Nachbarhof' not in t2.split('.')[0] and u1 == u0 + 1, json.dumps({'az': [q['az'], az], 'Text': t2, 'Schritte': u1 - u0}, ensure_ascii=False))
            lib.page_shot(pg, OUT, 'blick_2')
            E('GBAU.undo(); 0'); steps(6)
            ck('… and it looks as before', J(f"GBAU.state.items.find(i => i.id === {q['id']}).az") == q['az'])
        for gid in [i for i in fertig + [s['id'] for s in stile] if not NUR or i in NUR]:
            n0, t0 = len(errs), time.time()
            E("GGFERTIG.abend(false); GGSONNE.jahreszeit('sommer'); VS25.uhr(17.6); 0"); steps(4)
            if gid in fertig:
                r = json.loads(E(f"GGFERTIG.zeige('{gid}').then(r => JSON.stringify(r))")) or {}
            else:
                s = [q['s'] for q in stile if q['id'] == gid][0]
                E(f"window.VS25i = GBIDEEN.erzeuge({{ gestalt: '{gid}', seed: {s} }}); 0")
                r = {'ok': J("(r => !!r && r.ok !== false)(GGIDEEN.zeige(VS25i, { still: true, bleib: true }))")}
                E("GPLAN.setAge && GPLAN.setAge(10); 0")  # (a style is shown grown, as its card does)
            steps(12); raf(3); time.sleep(0.8); steps(12)
            bad = berater()
            ck(f'{gid}: laid, the advisers content', bool(r.get('ok')) and E('GBAU.state.items.length') > 20 and not bad, json.dumps({'s': round(time.time() - t0, 1), 'Teile': E('GBAU.state.items.length'), 'Berater': bad[:4]}, ensure_ascii=False))
            weg = J("Object.entries(GBAU.state.best || {}).filter(([k, c]) => k.startsWith('h:') && c.weg).map(([k]) => k)")
            ck(f'{gid}: the two planting holes of today are filled in the draft, the project list says so', 'h:pflanzloecher' in weg and 'Pflanzlöcher verfüllen' in J('(GBPROJ.raeumen(GBAU.state.best) || {}).satz || ""'), json.dumps(weg))
            # v26: nothing of today lies about in it – the tarpaulins and sacks at the workshop, seen from the main way
            kr = J("(() => { const K = WKRAM, n = K.S.g; return { weg: K.weg, netze: n ? n.children.length : 0, huette: K.STUECKE.slice(1).map(s => (s.g ? s.g.children.reduce((a, m) => a + m.geometry.index.count / 3, 0) + (s.g.visible ? 1e6 : 0) : 0)), zu: !!n && !n.visible, plane: WORKS.T0.covers.sander.visible, col: K.col.length, frei: K.col.every(([e]) => e[7] > 1e6), liste: GBBEST.dinge().filter(d => d.weg).map(d => d.key) }; })()")
            ck(f'{gid}: the workshop is tidy, no tarpaulin, no sacks; no raw plate, no ladder, no paint at the yellow hut, no tiles at the garage', kr['huette'][3] >= 17 * 12 and kr['huette'][0] == 12 and 60 <= kr['huette'][1] < 400 and 20 < kr['huette'][2] < 20000 and kr['weg'] and kr['zu'] and kr['netze'] > 1 and not kr['plane'] and kr['col'] >= 2 and kr['frei'] and 'h:tank' in kr['liste'], json.dumps(kr))
            if not KRAM:
                KRAM.append(gid); w = J("(q => ({ x: q[0], y: q[1] }))(BUILD.werkstatt.tf(-2, -30.5))"); w['yaw'] = J(f"(q => (Math.atan2(q[0] - {w['x']}, q[1] - {w['y']}) * 180 / Math.PI + 360) % 360)(BUILD.werkstatt.tf(-2, -39))")
                bild('kram_1_weg', zu_fuss(w, -4, 62))
                # (chosen on the shelf „Heute“, its properties offer to bring back this one, or all of them)
                E("GG.waehle('heute', 'kram'); 0"); raf(3); time.sleep(0.3)
                kn = E("[...document.querySelectorAll('#ggeig [data-gbest]')].map(b => b.innerText.trim()).join(' | ')"); u0 = E('GBAU.ui.undo.length')
                E("(b => b && b.click())(document.querySelector('#ggeig [data-gbest=alle]')); 0"); steps(6)
                ck('a thing cleared away offers „Wieder hinstellen“ and „Alles wie heute“ – one click, one step', 'Wieder hinstellen' in kn and 'Alles wie heute' in kn and E('GBAU.ui.undo.length') == u0 + 1 and not J("GBBEST.dinge().filter(d => d.weg).map(d => d.key)"), kn)
                E('GG.waehle(null); 0'); raf(2)
                bild('kram_2_wie_heute', zu_fuss(w, -4, 62))
                da = J("(() => { const K = WKRAM; return { weg: K.weg, zu: !!K.S.g && !K.S.g.visible, plane: WORKS.T0.covers.sander.visible, frei: K.col.some(([e]) => e[7] > 1e6) }; })()")
                E('GBAU.undo(); 0'); steps(6)
                ck('„Wie heute“ brings the tarpaulins and sacks back, one step takes them away again', not da['weg'] and not da['zu'] and da['plane'] and not da['frei'] and J('WKRAM.weg'), json.dumps(da))
            if gid in fertig and not PROJ:
                # the project list of the first garden: what is cleared away first, the garden over three years with one click and back with one step
                PROJ.append(gid); E('GGPROJEKTE.oeffne(); 0'); raf(3); time.sleep(0.3)
                t, u0 = E("document.querySelector('#ggproj').innerText"), E('GBAU.ui.undo.length')
                lib.page_shot(pg, OUT, 'projekte_1')
                # the same thing several times over is one line: its „+“ moves all of them and is one step, its count shows them one by one
                Z = J("""(() => { const L = [...document.querySelectorAll('#ggproj .gg-projekte-jetzt li')], n = z => z.querySelector('.gg-projekte-n').textContent, M = L.find(z => z.dataset.mehr && z.querySelector('[data-proj="j+"]'));
                  return { n: L.length, doppelt: L.map(n).filter((a, i, A) => A.indexOf(a) !== i), mehr: M ? M.dataset.mehr : '', name: M ? n(M) : '' }; })()""")
                jahre = lambda: J(f"[{Z['mehr']}].map(id => GBPROJ.jahrOf(GBAU.state.items.find(i => i.id === id), GGPROJEKTE.heute()) - GGPROJEKTE.heute())")
                knopf = lambda q: E(f"document.querySelector('#ggproj .gg-projekte-jetzt li[data-mehr=\"{Z['mehr']}\"] {q}').click(); 0")
                v0 = jahre(); knopf('[data-proj="j+"]'); steps(4); raf(3); v1, s1 = jahre(), E('GBAU.ui.undo.length') - u0
                E('GBAU.undo(); 0'); steps(4); raf(3); v2 = jahre()
                E('GGPROJEKTE.zu(); GGPROJEKTE.oeffne(); 0'); raf(3); knopf('.gg-projekte-zahl'); raf(3); time.sleep(0.2)
                e1 = J(f"[{Z['mehr']}].filter(id => document.querySelector('#ggproj .gg-projekte-jetzt li.teil[data-id=\"' + id + '\"]')).length"); lib.page_shot(pg, OUT, 'projekte_1_einzeln')
                knopf('.gg-projekte-zahl'); raf(3)
                ck('the project list: the same thing several times over is one line, one click moves all of them, one step back; the count shows them one by one',
                   not Z['doppelt'] and len(v0) > 1 and set(v0) == {0} and set(v1) == {1} and set(v2) == {0} and s1 == 1 and e1 == len(v0) and E("document.querySelectorAll('#ggproj li.teil').length") == 0, json.dumps([Z, v0, v1, v2, s1, e1], ensure_ascii=False))
                E("(e => { e.scrollTop = 1e6; })(document.querySelector('#ggproj .gg-projekte-in').scrollHeight > document.querySelector('#ggproj .gg-projekte-in').clientHeight + 4 ? document.querySelector('#ggproj .gg-projekte-in') : document.querySelector('#ggproj')); 0"); raf(2); lib.page_shot(pg, OUT, 'projekte_1_unten')
                E("document.querySelector('#ggproj [data-proj=etappen]').click(); 0"); steps(8); raf(3); time.sleep(0.4)
                j, u1 = J('GBAU.state.items.map(i => GBPROJ.jahrOf(i, 0))'), E('GBAU.ui.undo.length')
                lib.page_shot(pg, OUT, 'projekte_2')
                n = [j.count(y) for y in sorted(set(j))]
                ck('the project list: holes to fill first, the garden over three years with one click', 'Pflanzlöcher verfüllen' in t and len(n) == 3 and min(n) >= 2 and u1 == u0 + 1, json.dumps({'Jahre': sorted(set(j)), 'n': n, 'Schritte': u1 - u0}))
                E('GBAU.undo(); 0'); steps(6); ck('… and back with one step', len(set(J('GBAU.state.items.map(i => GBPROJ.jahrOf(i, 0))'))) == 1)
                E('GGPROJEKTE.zu(); 0'); raf(2)
                E("GG.bibliothek.zeige('ideen'); GG.neu(); 0"); raf(3); time.sleep(0.4)
                k = E("[...document.querySelectorAll('#ggbib .gg-fertig')].map(e => e.innerText).join('\\n')") # (V64: „Wünsche angeben“ has a row of its own before it)
                ck('the shelf says what the garden shown is about, and where its buttons lead', J(f"GGFERTIG.liste.find(g => g.id === '{gid}').idee") in k and 'Hineingehen' in k and 'Alle Häuser in' in k, k[:300].replace('\n', ' · '))
                lib.page_shot(pg, OUT, 'regal_3')
            E("GGANSICHT.geh('vogel', { sofort: true, ganz: true }); 0"); steps(6)
            bild(gid + '_1_oben', f'GAME.orbit(203, 60, 60, [{m[0]}, {m[1]}, 0])')
            # (a style: from where the piece that carries it is seen best, gbau/gb_ideen_daten.js foto – the photo of its card)
            p, q = (J('GGFERTIG.platz(0)'), J('GGFERTIG.platz(1)')) if gid in fertig else ((J(f"VS25.stil('{gid}')") + [J('VS25.auf(0.3)')])[0], J('VS25.auf(0.62)'))
            if p:
                bild(gid + '_2_tag', zu_fuss(p), gid + '-tag' if gid in fertig else 'stil-' + gid)
                # v26: nothing of the garden shown before hangs in the air – the near details (render/nah.js: end grain, a window's rim) belong to what stands here now
                nq = J("(() => { const L = [...GB3D.LIVE.values()], Q = NAH.stand().quellen.filter(q => q.id.startsWith('ding:')); return { n: Q.length, fremd: Q.filter(q => { const l = L.find(e => 'ding:' + e.it.id === q.id); return !l || Math.hypot(l.group.position.x - q.x, -l.group.position.z - q.y) > 0.05; }).map(q => [q.id, q.d, q.n]) }; })()")
                ck(f'{gid}: no detail of the garden before is left in the air', nq['n'] > 0 and not nq['fremd'], json.dumps(nq))
                if SUCHE and gid == 'wald':
                    print('SUCHE', json.dumps(J(WAS + '([[24.5, 305], [274.8, 305], [15.4, 234], [32.2, 365], [270.6, 245], [279.1, 366]])'), ensure_ascii=False), flush=True)
            for n, z in enumerate(J(f"VS25.stil('{gid}')")[1:] if gid not in fertig and (not KURZ or gid in ('wald', 'selbstversorger')) else []):  # (two more to choose from)
                bild(f'{gid}_2_tag_{n + 2}', zu_fuss(z), f'stil-{gid}-{n + 2}')
            a = J('VS25.auf(0.38)')
            if a:
                bild(gid + '_3_weg', zu_fuss(a, -8, 62))
            if q:
                bild(gid + '_4_zwei', zu_fuss(q))
            E("GGFERTIG.abend(true); 0"); steps(10); raf(2); E('window.GGABEND && GGABEND.sofort(); GGFERTIG.feuerAn(); 0'); steps(16)
            ck(f'{gid}: in the evening the sun is down', J('VS25.sonne()') < -1, str(J('VS25.sonne()')))
            if p:
                v = zu_fuss(p); E('window.GGABEND && GGABEND.sofort(); GGFERTIG.feuerAn(); 0'); steps(8)
                bild(gid + '_5_abend', v, gid + '-abend' if gid in fertig else None)
            if gid not in fertig and q:  # v26: the styles have lights along the way now
                bild(gid + '_6_weg_abend', zu_fuss(a, -8, 62) if a else zu_fuss(q))
            if gid in fertig and J('GGFERTIG.sitz()'):
                E("window.__ruhe = null; GGFERTIG.ruhe().then(r => { window.__ruhe = r; }); 0"); warte('window.__ruhe !== null', 60); steps(16)
                ck(f"{gid}: „{J('GGFERTIG.sitz()')['text']}“", E('window.__ruhe === true && !!PLAY.seat'))
                bild(gid + '_6_sitz'); E('PLAY.seat && PLAY.stand(true); 0'); steps(8)
            # one coat of paint for all houses of today: a click on the shelf, one step of „Rückgängig“ takes it back
            if gid in fertig and not KURZ:
                E("GGFERTIG.abend(false); GG.bibliothek.zeige('ideen'); GG.neu(); 0"); steps(6); raf(3)
                T, u0 = J('(t => t && ({ name: t.name, eur: t.eur, an: t.an }))(GGFERTIG.ton())'), E('GBAU.ui.undo.length')
                # (from the garden's middle, low enough to see the walls)
                h = J('LAGE.nach(3, 4)'); haus = f'GAME.orbit(203, 24, 34, [{h[0]}, {h[1]}, 1])'
                E("GGANSICHT.geh('vogel', { sofort: true, ganz: true }); 0"); steps(6)
                bild(gid + '_8_haeuser', haus)
                pg.evaluate("document.querySelector('#ggbib [data-fertig=ton]').click()"); steps(12); raf(3); time.sleep(0.6); steps(12)
                an, u1 = J('GGFERTIG.ton().an'), E('GBAU.ui.undo.length')
                bild(gid + '_9_ein_ton', haus)
                E('GBAU.undo(); 0'); steps(8); raf(2)
                ck(f'{gid}: all houses in one colour with one click, and back with one step', bool(T) and not T['an'] and an and u1 == u0 + 1 and not J('GGFERTIG.ton().an'), json.dumps({'Ton': T, 'an': an, 'Schritte': u1 - u0}, ensure_ascii=False))
            # the bones of the garden: a clear noon in January
            E("GGFERTIG.abend(false); GGSONNE.jahreszeit('winter'); VS25.uhr(12.4); 0"); steps(10); raf(2); time.sleep(0.5); steps(10)
            if p and not KURZ:
                bild(gid + '_7_winter', zu_fuss(p))
            lav = J("GBAU.state.items.filter(i => i.typ === 'hecke-frei' && i.o.hecke === 'lavendel').map(i => GB3D.keyOf(i).includes('|h' + (GBKARTEN.woche() >> 1)))")
            if lav:
                ck(f'{gid}: the lavender along the path has its winter too', all(lav), json.dumps(lav))
            neu = [e for e in errs[n0:] if '404' not in e and 'marked for update' not in e]
            ck(f'{gid}: no page error', not neu, json.dumps([e[:240] for e in neu[:4]]))
    except Exception as e:
        import traceback
        traceback.print_exc()
        ck('the test ran through', False, str(e)[:300])
    ck.errors([e for e in errs if '404' not in e and 'marked for update' not in e])
    ck.done()
