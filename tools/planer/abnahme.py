#!/usr/bin/env python3
"""The acceptance before a state goes live: whole gardens on very different properties, looked at in the real 3D garden – small to large, level to steep, dry to wet.
    bash viz3/planer/bauen.sh viz3/dist/planer
    bash tools/browser_lock.sh python3 tools/planer/abnahme.py steil:waldgarten hof mulde …      property[:template], without a template the first card. WO=<folder>: another tree's build
Writes out/planer_abnahme/<property>-<template>.jpg (from above, the plan, from the terrace door, back to the house from a free place in the garden) and prints a line with what counts: how long it took, what it costs, what the
advisers say, what stands askew. The pictures are for the eye: which of these gardens would one have built, and what is wrong with the others?"""
import base64, io, json, os, subprocess, sys, time
HIER = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.dirname(os.path.dirname(HIER)); WO = os.environ.get('WO', REPO); PORT = int(os.environ.get('PORT', '9351'))
sys.path.insert(0, os.path.join(REPO, 'viz3/test')); import lib
from PIL import Image, ImageDraw
OUT = os.path.join(REPO, 'out/planer_abnahme'); os.makedirs(OUT, exist_ok=True)
paket = lambda o: subprocess.run(['node', '--no-warnings', os.path.join(HIER, 'abnahme_orte.mjs'), o], capture_output=True, text=True, check=True).stdout
# what stands on ground that falls under it although it has to stand level: the planner's own judgement, the one behind „Platz eben machen“ → [name, metres of fall]
SCHIEF = "() => GBAU.state.items.map(it => [it, window.FORMENPLAN && FORMENPLAN.platz(it.id)]).filter(q => q[1]).map(([it, p]) => [(GBKAT.typ(it.typ) || {}).name || it.typ, +p.fall.toFixed(2)])"
ZAHL = """() => ({ preis: (document.querySelector('#ggtop')?.innerText.match(/[\\d.]+ €/) || [''])[0], dinge: GBAU.state.items.length, pflanzen: GPLAN.plannedGet ? GPLAN.plannedGet().length : 0,
  hinweise: [...GBAU.warnings.map(w => [w.lvl, w.text]), ...GPLAN.warnings.map(w => [w.level, w.text || w.t || ''])], dreiecke: GAME.R.info.render.triangles, aufrufe: GAME.R.info.render.calls, programme: GAME.R.info.programs.length })"""
# (a door: x, y in the wall, ax, ay the place one steps out to)
KAMERA = """art => { const S = GGIDEEN.site0(), P = S.boundary, X = P.map(p => p[0]), Y = P.map(p => p[1]), cx = (Math.min(...X) + Math.max(...X)) / 2, cy = (Math.min(...Y) + Math.max(...Y)) / 2, R = Math.hypot(Math.max(...X) - Math.min(...X), Math.max(...Y) - Math.min(...Y)) / 2,
    z = KERN.ground(cx, cy), D = S.doors[0] || { x: cx, y: cy, ax: cx, ay: cy - 1 }, l = Math.hypot(D.ax - D.x, D.ay - D.y) || 1, a = [(D.ax - D.x) / l, (D.ay - D.y) / l], grad = (x, y) => (Math.atan2(x, y) * 180) / Math.PI;
  if (art === 'oben') return [cx + a[0] * R * 1.25 + a[1] * R * 0.35, cy + a[1] * R * 1.25 - a[0] * R * 0.35, z + R * 1.05, grad(-a[0] * 1.25 - a[1] * 0.35, -a[1] * 1.25 + a[0] * 0.35), -39, 45];
  if (art === 'plan') return [cx, cy, z + R * 2.15, 0, -89.9, 50];
  if (art === 'tuer') { const x = D.x + a[0] * 1.2, y = D.y + a[1] * 1.2; return [x, y, KERN.ground(x, y) + 1.65, grad(a[0], a[1]), -7, 68]; }
  // back to the house from a place in the garden where one can stand and sees it: outside of beds, hedges, water and shrubs, nothing high in between, about fourteen metres away
  const it = GBAU.state.items, db = GPLAN.data.db, inP = (Q, x, y) => Q && Q.length > 2 && GBFORM.drin(Q, x, y),
    F = it.filter(q => q.o && q.o.f && q.o.f.zu !== false && /beet|hecke|teich|huegel|wald/.test(q.typ)).map(q => [GBFORM.welt(q, GBFORM.umriss(q.o.f, { q: 0.6 })), /hecke/.test(q.typ)]),
    B = [...S.buildings.map(b => [b.foot, true]), ...F],
    G = [...(GPLAN.plannedGet ? GPLAN.plannedGet() : []).map(p => { const a = db.byId.get(p.id), g = a && window.GPMODEL && GPMODEL.finalSize ? GPMODEL.finalSize(a) : { w: 2, h: 2 }; return [p.x, p.y, Math.min(g.w / 2, g.h > 5 ? 0.8 : 9), g.h, g.h > 5 && g.h < 12 ? g.w / 2 : 0]; }), ...(S.trees || []).map(t => [t[0], t[1], 0.9, 6])];
  let q = null, best = -1e9;
  for (let i = 0; i < 2500; i++) {
    const x = Math.min(...X) + ((i % 50) / 49) * (Math.max(...X) - Math.min(...X)), y = Math.min(...Y) + (Math.floor(i / 50) / 49) * (Math.max(...Y) - Math.min(...Y)), t = Math.hypot(x - D.x, y - D.y), vor = ((x - D.x) * a[0] + (y - D.y) * a[1]) / (t || 1);
    if (t < 6 || vor < 0.35 || !GBFORM.drin(P, x, y) || B.some(b => inP(b[0], x, y)) || G.some(g => Math.hypot(g[0] - x, g[1] - y) < g[2] + 0.9)) continue;
    let w = -Math.abs(t - 14) * 0.25 + vor * 2;
    if (G.some(g => g[4] && Math.hypot(g[0] - x, g[1] - y) < g[4])) w -= 4; // (in the crown of a small tree one sees leaves)
    for (let k = 1; k < 12; k++) { const u = x + ((D.x - x) * k) / 12.5, v = y + ((D.y - y) * k) / 12.5; if (B.some(b => b[1] && inP(b[0], u, v))) w -= 1.2; w -= G.filter(g => g[3] > 1.3 && Math.hypot(g[0] - u, g[1] - v) < g[2]).length * (k < 5 ? 1.5 : 0.5); }
    if (w > best) { best = w; q = [x, y]; } }
  // (a narrow garden: as far from the house as one gets)
  if (!q) {
    let w = -1;
    for (let i = 0; i < 2500; i++) {
      const x = Math.min(...X) + ((i % 50) / 49) * (Math.max(...X) - Math.min(...X)), y = Math.min(...Y) + (Math.floor(i / 50) / 49) * (Math.max(...Y) - Math.min(...Y));
      if (Math.hypot(x - D.x, y - D.y) <= w || GBFORM.abstand(P, x, y) < 0.35 || S.buildings.some(b => GBFORM.abstand(b.foot, x, y) > -0.5) || it.some(k => /haus|laube|schuppen|huette/.test(k.typ) && Math.hypot(k.x - x, k.y - y) < 2.2)) continue;
      [w, q] = [Math.hypot(x - D.x, y - D.y), [x, y]];
    }
  }
  if (!q) q = [cx, cy];
  return [q[0], q[1], KERN.ground(q[0], q[1]) + 1.65, grad(D.x - q[0], D.y - q[1]), 1, 66]; }"""
def garten(b, wahl):
    ort, _, v = wahl.partition(':'); errs = []; t0 = time.time(); P = paket(ort); ctx = b.new_context(viewport={'width': 960, 'height': 600}); pg = ctx.new_page(); E = pg.evaluate
    uhr = lambda: round(time.time() - t0, 1)
    pg.on('pageerror', lambda e: errs.append(str(e)[:200])); pg.route('**/planer/beispiele/eben.json', lambda r: r.fulfill(body=P, content_type='application/json'))
    pg.goto(f'http://localhost:{PORT}/planer/garten.html?beispiel=eben&gg&novoegel', wait_until='commit'); pg.wait_for_function("window.PAV_LOADED && window.GBAU && GBAU.on", timeout=200000, polling=300); zeit = {'geladen': uhr()}
    pg.wait_for_function("window.ENTEIN && ENTEIN.stand.fertig && ENTEIN.stand.preise.length && ENTEIN.stand.preise.every(p => p > 0)", timeout=600000, polling=500); zeit['karten'] = uhr(); K = E('ENTEIN.stand.karten'); v = v or K[0]
    t1 = time.time(); E('w => { ENTEIN.zeige(w); }', v); pg.wait_for_timeout(1200); pg.wait_for_function('!ENTEIN.stand.wird && !GGIDEEN.laeuft && !(window.GB3D && GB3D.steigt())', timeout=400000, polling=300); zeit['anlegen'] = round(time.time() - t1, 1)
    pg.wait_for_function('BILDER.offen() === 0', timeout=120000, polling=300); E("GBAU.select && GBAU.select(null); window.FREEZE = true"); pg.wait_for_function('!window.HOCH || HOCH.S.wartet === 0', timeout=120000, polling=300)
    q = E(ZAHL); schief = E(SCHIEF); B = []
    for art in ('oben', 'plan', 'tuer', 'zurueck'):
        E("a => { GAME.setView3 && GAME.setView3(false, true, true); GAME.view(...a); }", E(KAMERA, art)); pg.wait_for_timeout(200)
        d = E("(() => { GAME.shot(); GAME.shot(); return document.querySelector('#stage canvas').toDataURL('image/jpeg', 0.92); })()"); B.append(Image.open(io.BytesIO(base64.b64decode(d.split(',')[1]))).convert('RGB'))
    w, h = B[0].size; S = Image.new('RGB', (2 * w, 2 * h))
    for i, x in enumerate(B): S.paste(x, ((i % 2) * w, (i // 2) * h))
    ImageDraw.Draw(S).text((14, 10), f'{ort} · {v} · {q["preis"].replace("€", "Euro")} · {q["dinge"]} Dinge', fill='white', stroke_width=2, stroke_fill='black', font_size=26); f = os.path.join(OUT, f'{ort}-{v}.jpg'); S.save(f, quality=88); ctx.close()
    print(json.dumps({'ort': ort, 'vorlage': v, **zeit, **{k: q[k] for k in ('preis', 'dinge', 'pflanzen', 'dreiecke', 'aufrufe', 'programme')}, 'schief': schief, 'hinweise': q['hinweise'], 'fehler': errs[:4], 'karten_n': len(K)}, ensure_ascii=False), flush=True)
if __name__ == '__main__':
    srv = subprocess.Popen([sys.executable, 'tools/csp/cspserve.py', str(PORT), 'viz3/dist'], cwd=WO, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
    try:
        with lib.browser() as b:
            for w in sys.argv[1:]:
                try: garten(b, w)
                except Exception as e: print('FAIL', w, repr(e)[:300], flush=True)
    finally: srv.kill()
