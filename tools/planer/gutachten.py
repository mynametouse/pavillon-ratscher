#!/usr/bin/env python3
"""The expert's walk (F17, package 5): every template of the library on steep and on large plots, seen from above and from where one stands, with the numbers that matter on a slope.
    bash viz3/planer/bauen.sh viz3/dist/planer
    bash tools/browser_lock.sh python3 tools/planer/gutachten.py steil hang900-auf30:waldgarten,modern …      plot[:templates], without templates all that the shelf offers there
        AUS=<folder> (default out/planer_gutachten)   WO=<folder>: another tree's build   GROSS=1: single pictures too, twice as large
One page for each plot, one garden after the other in it: loading takes a minute, a garden a third of one. The plots: node tools/planer/abnahme_orte.mjs
Writes <plot>-<template>.jpg, six pictures: from above · the plan · out of the terrace door | back to the house · at the piece the garden is about · at the highest wall or the longest steps, from below (level ground: before the second piece);
and one line for each garden into zahlen.jsonl. What was judged by it: docs/planer/entwuerfe.md."""
import base64, io, json, os, subprocess, sys, time
import abnahme as A
from PIL import Image, ImageDraw
AUS = os.environ.get('AUS', os.path.join(A.REPO, 'out/planer_gutachten')); os.makedirs(AUS, exist_ok=True); GROSS = os.environ.get('GROSS') == '1'
B, H = 760, 460
# what the ground is like after the garden is laid: how much earth, how high the walls, how many steps, how steep one walks where there are no steps, how much of the garden is level (before → after)
BODEN = """() => { const it = GBAU.state.items, G = KERN.ground, W = window.GELAENDE0 || null, S = GGIDEEN.site0(), P = S.boundary, X = P.map(p => p[0]), Y = P.map(p => p[1]);
  const E = it.filter(q => /^boden-/.test(q.typ) && q.o && q.o.erd), m = E.flatMap(q => (q.o.erd.mauer || []).map(w => ({ h: Math.max(...w.p.map(p => p[3] - p[2])), l: w.lang || 0, q, w })));
  const hang = (x, y) => Math.hypot(G(x + 1, y) - G(x - 1, y), G(x, y + 1) - G(x, y - 1)) / 2; let n = 0, eben = 0, sanft = 0;
  for (let x = Math.min(...X); x < Math.max(...X); x += 1) for (let y = Math.min(...Y); y < Math.max(...Y); y += 1) { if (!GBFORM.drin(P, x, y) || S.buildings.some(b => GBFORM.drin(b.foot, x, y))) continue; n++; const s = hang(x, y); if (s < 0.06) eben++; if (s < 0.15) sanft++; }
  const T = it.filter(q => q.typ === 'boden-stufen').map(q => GBFORM.welt(q, GBFORM.kurve(q.o.f.p, false, 0.3))); let steil = 0, wo = null, lang = 0, weg = 0;
  for (const q of it) { if (!/^weg/.test(q.typ) || !q.o || !q.o.f || q.o.f.zu !== false) continue; const L = GBFORM.welt(q, GBFORM.kurve(q.o.f.p, false, 0.25));
    for (let i = 6; i < L.length; i++) { const a = L[i - 6], b = L[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 1) continue; weg += l / 6; const k = L[i - 3]; if (T.some(t => t.some(p => Math.hypot(p[0] - k[0], p[1] - k[1]) < 0.9))) continue; const s = Math.abs(G(b[0], b[1]) - G(a[0], a[1])) / l; if (s > 0.13) lang += l / 6; if (s > steil) { steil = s; wo = [+k[0].toFixed(1), +k[1].toFixed(1)]; } } }
  const r = v => Math.round(v * 100) / 100;
  return { erde: Math.round(E.reduce((s, q) => s + (q.o.erd.ab || 0) + (q.o.erd.auf || 0), 0)), ebenen: it.filter(q => q.typ === 'boden-eben').length, mauer: r(Math.max(0, ...m.map(q => q.h))), mauerM: Math.round(m.reduce((s, q) => s + q.l, 0)),
    stufen: it.filter(q => q.typ === 'boden-stufen').reduce((s, q) => s + (((q.o.erd || {}).laeufe) || []).reduce((a, l) => a + l[2], 0) + (((q.o.erd || {}).frei) || []).reduce((a, l) => a + l[3], 0), 0), wegM: Math.round(weg), wegSteil: Math.round(100 * steil), wegSteilM: Math.round(lang), wegWo: wo, eben: Math.round((100 * eben) / n), sanft: Math.round((100 * sanft) / n) }; }"""
# … where the camera stands for the last picture: below the highest wall, else before the longest flight of steps, else at the steepest place of the garden, looking up the slope
WAND = """() => { const it = GBAU.state.items, G = KERN.ground, S = GGIDEEN.site0(), grad = (x, y) => (Math.atan2(x, y) * 180) / Math.PI, frei = (x, y) => GBFORM.drin(S.boundary, x, y) && !S.buildings.some(b => GBFORM.abstand(b.foot, x, y) > -0.6);
  let ziel = null, h = 0; for (const q of it) for (const w of ((q.o && q.o.erd) || {}).mauer || []) { const L = GBFORM.welt(q, w.p.map(p => [p[0], p[1]])); L.forEach((p, i) => { const k = w.p[i][3] - w.p[i][2]; if (k > h + 0.02) { h = k; ziel = [p[0], p[1]]; } }); }
  if (h < 0.3) { let n = 0; for (const q of it) if (q.typ === 'boden-stufen') { const k = (((q.o.erd || {}).laeufe) || []).reduce((a, l) => a + l[2], 0) + (((q.o.erd || {}).frei) || []).reduce((a, l) => a + l[3], 0); if (k > n) { n = k; const L = GBFORM.welt(q, GBFORM.kurve(q.o.f.p, false, 0.4)); ziel = L[L.length >> 1]; } } }
  if (!ziel) { let s0 = 0; const X = S.boundary.map(p => p[0]), Y = S.boundary.map(p => p[1]); for (let i = 0; i < 900; i++) { const x = Math.min(...X) + ((i % 30) / 29) * (Math.max(...X) - Math.min(...X)), y = Math.min(...Y) + (Math.floor(i / 30) / 29) * (Math.max(...Y) - Math.min(...Y)); if (!frei(x, y)) continue; const s = Math.hypot(G(x + 2, y) - G(x - 2, y), G(x, y + 2) - G(x, y - 2)); if (s > s0) { s0 = s; ziel = [x, y]; } } }
  if (!ziel) return null; const D = GPLAN.data.db, hoch = GPLAN.plannedGet().map(p => { const a = D.byId.get(p.id), g = a && window.GPMODEL ? GPMODEL.finalSize(a) : { w: 2, h: 2 }; return [p.x, p.y, Math.min(g.w / 2, g.h > 5 ? 0.8 : 9), g.h]; }).filter(g => g[3] > 1);
  let best = null, w0 = -1e9; for (let a = 0; a < 360; a += 10) for (const d of [4.5, 6, 7.5]) { const x = ziel[0] + d * Math.sin((a * Math.PI) / 180), y = ziel[1] + d * Math.cos((a * Math.PI) / 180); if (!frei(x, y)) continue; let w = (G(...ziel) - G(x, y)) * 1.2 - Math.abs(d - 6) * 0.2;
    for (const g of hoch) { if (Math.hypot(g[0] - x, g[1] - y) < g[2] + 0.5) w -= 3; for (let k = 1; k < 8; k++) if (Math.hypot(g[0] - x - ((ziel[0] - x) * k) / 8, g[1] - y - ((ziel[1] - y) * k) / 8) < g[2]) { w -= 0.5; break; } } if (w > w0) { w0 = w; best = [x, y]; } }
  if (!best) return null; const z = G(best[0], best[1]) + 1.65, d = Math.hypot(ziel[0] - best[0], ziel[1] - best[1]), p = (Math.atan2(G(...ziel) + 0.2 - z, d) * 180) / Math.PI; return [best[0], best[1], z, grad(ziel[0] - best[0], ziel[1] - best[1]), Math.max(-25, Math.min(20, p)), 66]; }"""
# (a picture is always taken with 60 degrees: GAME.shot sets the camera anew)
# from above, from the garden's side towards the house, and straight down with the long side of the plot across: as near as the whole plot fits in
OBEN = """art => { const S = GGIDEEN.site0(), P = S.boundary, G = KERN.ground, R = Math.PI / 180, D = S.doors[0], [bw, bh] = [innerWidth, innerHeight], F = 60, tv = Math.tan((F / 2) * R), th = (tv * bw) / bh,
    Q = [...P.map(p => [p[0], p[1], G(p[0], p[1])]), ...S.buildings.flatMap(b => b.foot.map(p => [p[0], p[1], G(p[0], p[1]) + (art === 'plan' ? 0 : b.h)]))], X = Q.map(q => q[0]), Y = Q.map(q => q[1]), Z = Q.map(q => q[2]), m0 = [(Math.min(...X) + Math.max(...X)) / 2, (Math.min(...Y) + Math.max(...Y)) / 2, (Math.min(...Z) + Math.max(...Z)) / 2];
  const pass = (yaw, pitch) => { const d = [Math.sin(yaw * R) * Math.cos(pitch * R), Math.cos(yaw * R) * Math.cos(pitch * R), Math.sin(pitch * R)], r = [Math.cos(yaw * R), -Math.sin(yaw * R), 0], u = [r[1] * d[2] - r[2] * d[1], r[2] * d[0] - r[0] * d[2], r[0] * d[1] - r[1] * d[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    let m = m0.slice(), best = null; for (let k = 0; k < 6; k++) { const passt = L => { const c = m.map((v, i) => v - d[i] * L); let [a, b, e, f] = [9, -9, 9, -9]; for (const q of Q) { const w = q.map((v, i) => v - c[i]), t = dot(w, d); if (t < 1) return null; const h = dot(w, r) / t / th, v = dot(w, u) / t / tv; a = Math.min(a, h); b = Math.max(b, h); e = Math.min(e, v); f = Math.max(f, v); } return [a, b, e, f]; }; let [lo, hi] = [3, 900]; for (let i = 0; i < 40; i++) { const L = (lo + hi) / 2, q = passt(L); if (q && Math.max(-q[0], q[1], -q[2], q[3]) < 0.96) hi = L; else lo = L; }
      const q = passt(hi), h = ((q[0] + q[1]) / 2) * th * hi, v = ((q[2] + q[3]) / 2) * tv * hi; best = [m.map((w, i) => w - d[i] * hi), hi]; m = m.map((w, i) => w + r[i] * h + u[i] * v); } return [...best[0], yaw, pitch, F, best[1]]; };
  if (art === 'plan') return [0, 90, 180, 270].map(y => pass(y, -89.9)).sort((a, b) => Math.round(a[6] - b[6]) || a[3] - b[3])[0].slice(0, 6);
  const a = D ? [D.ax - D.x, D.ay - D.y] : [0, -1]; return pass((Math.atan2(-a[0], -a[1]) / R + 16 + 360) % 360, -36).slice(0, 6); }"""
TUER = """() => { const S = GGIDEEN.site0(), D = S.doors[0]; if (!D) return null; const l = Math.hypot(D.ax - D.x, D.ay - D.y) || 1, a = [(D.ax - D.x) / l, (D.ay - D.y) / l], x = D.x + a[0] * 2.1, y = D.y + a[1] * 2.1; return [x, y, KERN.ground(x, y) + 1.65, (Math.atan2(a[0], a[1]) * 180) / Math.PI, -8, 70]; }"""
# … before the piece the garden is about (things of the corner st): where nothing stands in between, rather from the side of the terrace. Without it where the program itself would stand, unless that is in the house
STUECK = """async st => { const G = KERN.ground, i = await GGFERTIG.idee(GGFERTIG.stand.gezeigt), S = GGIDEEN.site0(), da = !!i && i.items.some(q => q.st === st), p = (da && GBIDBLICK.platz(i, { site: S, db: GPLAN.data.db, zeig: st })) || GGFERTIG.platz(0);
  return p && !S.buildings.some(b => GBFORM.drin(b.foot, p.x, p.y)) ? [p.x, p.y, G(p.x, p.y) + 1.65, p.yaw, -8, 66] : null; }"""
# … before the second piece of the garden, where the program itself would stand
ZWEITES = """() => { const p = GGFERTIG.platz(1), S = GGIDEEN.site0(); return p && !S.buildings.some(b => GBFORM.drin(b.foot, p.x, p.y)) ? [p.x, p.y, KERN.ground(p.x, p.y) + 1.65, p.yaw, -8, 66] : null; }"""
KARTE = """id => { const k = ENTEIN.karte(id) || {}; return { punkte: k.punkte ?? null, stunden: k.stunden ?? null, warum: k.warum || '' }; }"""

# what each template is about: its first corner
HAUPT = json.loads(subprocess.run(['node', '--no-warnings', '--input-type=module', '-e', "const { ENTVORLAGEN } = await import('./viz3/src/entwurf/entwurf_vorlagen.js'); console.log(JSON.stringify(Object.fromEntries(ENTVORLAGEN.LISTE.map(k => [k.id, ((k.ecken || [])[0] || [''])[0]]))))"], cwd=A.WO, capture_output=True, text=True, check=True).stdout)


def bild(pg, kamera):
    if not kamera: return Image.new('RGB', (B, H), (60, 60, 60))
    pg.evaluate("a => { GAME.setView3 && GAME.setView3(false, true, true); GAME.view(...a); }", kamera); pg.wait_for_timeout(150)  # (with one's own eyes: else the camera stands three metres behind, at the terrace door in the house)
    d = pg.evaluate("(() => { GAME.shot(); GAME.shot(); return document.querySelector('#stage canvas').toDataURL('image/jpeg', 0.92); })()"); return Image.open(io.BytesIO(base64.b64decode(d.split(',')[1]))).convert('RGB')


def grundstueck(b, wahl):
    ort, _, v = wahl.partition(':'); errs = []; t0 = time.time(); P = A.paket(ort); ctx = b.new_context(viewport={'width': B, 'height': H}, device_scale_factor=2 if GROSS else 1); pg = ctx.new_page(); E = pg.evaluate
    pg.on('pageerror', lambda e: errs.append(str(e)[:200])); pg.route('**/planer/beispiele/eben.json', lambda r: r.fulfill(body=P, content_type='application/json'))
    pg.goto(f'http://localhost:{A.PORT}/planer/garten.html?beispiel=eben&gg&novoegel', wait_until='commit'); pg.wait_for_function("window.PAV_LOADED && window.GBAU && GBAU.on", timeout=300000, polling=300); geladen = round(time.time() - t0)
    E("GG.bibliothek.zeige('ideen')")  # (in a window as small as this one the shelf is folded, and a folded one draws no gardens)
    pg.wait_for_function("window.ENTEIN && ENTEIN.stand.plaetze.length", timeout=300000, polling=300); alle0 = E('ENTEIN.stand.plaetze')  # (what the plot is offered at first; the weak ones leave the shelf when all are drawn)
    pg.wait_for_function("window.ENTEIN && ENTEIN.stand.fertig && ENTEIN.stand.preise.length && ENTEIN.stand.preise.every(p => p > 0)", timeout=1200000, polling=500); karten = round(time.time() - t0); da = E('ENTEIN.stand.karten')
    alle = [q for q in v.split(',') if q] or da; weg = [q for q in alle0 if q not in da]
    print(f'{ort}: loaded after {geladen} s, {len(da)} cards after {karten} s: {" ".join(da)}{" – left out: " + " ".join(weg) if weg else ""}', flush=True)
    with open(os.path.join(AUS, 'regal.jsonl'), 'a') as f: f.write(json.dumps({'ort': ort, 'karten': da, 'weg': weg}) + '\n')
    for w in alle:
        # (one waits high above the garden: whoever stands at the house keeps the terrace door open, and its leaf would stand in the next picture)
        t1 = time.time(); errs.clear(); E("window.FREEZE = false"); E("a => GAME.view(...a)", E(OBEN, 'oben')); k = E(KARTE, w); E('w => { ENTEIN.zeige(w); }', w); pg.wait_for_timeout(900)
        pg.wait_for_function('w => ENTEIN.stand.gezeigt === w && !ENTEIN.stand.wird && !GGIDEEN.laeuft && !(window.GB3D && GB3D.steigt())', arg=w, timeout=600000, polling=250); pg.wait_for_function('BILDER.offen() === 0', timeout=120000, polling=250)
        E("GBAU.select && GBAU.select(null); window.FREEZE = true"); pg.wait_for_function('!window.HOCH || HOCH.S.wartet === 0', timeout=120000, polling=250); q = E(A.ZAHL)
        S = [bild(pg, k) for k in (E(OBEN, 'oben'), E(OBEN, 'plan'), E(TUER) or E(A.KAMERA, 'tuer'), E(A.KAMERA, 'zurueck'), E(STUECK, 'ent-ecke-' + HAUPT.get(w, '')), E(WAND) or E(ZWEITES))]; z = E(BODEN); bw, bh = S[0].size; T = Image.new('RGB', (3 * bw, 2 * bh))
        for i, x in enumerate(S): T.paste(x, ((i % 3) * bw, (i // 3) * bh))
        ImageDraw.Draw(T).text((10, 6), f'{ort} · {w} · {k["punkte"]} P · {q["preis"].replace("€", "Euro")} · Mauer {z["mauer"]} m · {z["stufen"]} Stufen · {z["erde"]} m3', fill='white', stroke_width=2, stroke_fill='black', font_size=20 * bw // B)
        T.save(os.path.join(AUS, f'{ort}-{w}.jpg'), quality=88); Z = {'ort': ort, 'vorlage': w, 's': round(time.time() - t1), **k, 'preis': q['preis'], 'dinge': q['dinge'], 'pflanzen': q['pflanzen'], **z, 'schief': E(A.SCHIEF), 'hinweise': [h[1] for h in q['hinweise'] if h[0] != 'ok'], 'fehler': errs[:3]}
        with open(os.path.join(AUS, 'zahlen.jsonl'), 'a') as f: f.write(json.dumps(Z, ensure_ascii=False) + '\n')
        print(f'  {w:15} {Z["s"]:3} s  {k["punkte"]} P  {q["preis"]:>9}  level {z["eben"]} %  wall {z["mauer"]} m × {z["mauerM"]} m  {z["stufen"]} steps  {z["erde"]} m³  way {z["wegSteil"]} % ({z["wegSteilM"]} m)  askew {len(Z["schief"])}  {Z["fehler"] or ""}', flush=True)
    ctx.close()


if __name__ == '__main__':
    srv = subprocess.Popen([sys.executable, 'tools/csp/cspserve.py', str(A.PORT), 'viz3/dist'], cwd=A.WO, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
    try:
        with A.lib.browser() as b:
            for w in sys.argv[1:]:
                try: grundstueck(b, w)
                except Exception as e: print('FAIL', w, repr(e)[:400], flush=True)
    finally: srv.kill()
