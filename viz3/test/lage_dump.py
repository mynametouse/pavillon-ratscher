# lage (22.12.2026): what of the garden has not followed the turn yet? Loads the page twice – as before and with ?lage=echt –, writes down
# every mesh, collider, walkable floor, door, light, action, place and figure with its place in the world, and compares: an object of the garden
# must stand where LAGE.nach puts its old place (and be turned with it), one of the world exactly where it stood. Prints what does neither.
#   bash tools/browser_lock.sh python3 viz3/test/lage_dump.py <port> [phase] [radius] [words to look for …]
# (a tool, not a test: it checks nothing. Needs a running server on <port>: python3 tools/csp/cspserve.py <port> viz3/dist)
import sys, os, json, time, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
port = sys.argv[1]; PH = int(sys.argv[2]) if len(sys.argv) > 2 else 0; RAD = float(sys.argv[3]) if len(sys.argv) > 3 else 75; WORT = [w.lower() for w in sys.argv[4:]]
JS = r"""(() => { const out = []; const v = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(), e = new THREE.Euler(); GAME.scene.updateMatrixWorld(true);
  const pfad = o => { const p = []; for (let a = o; a && a !== GAME.scene; a = a.parent) p.push(a.name || Object.keys(a.userData || {}).filter(k => !['noMerge', 'merged'].includes(k)).slice(0, 2).join('/') || a.type); return p.reverse().join('>'); };
  const n = {}; const id = k => { n[k] = (n[k] || 0) + 1; return k + '#' + n[k]; };
  GAME.scene.traverse(o => { if (o.name === 'farb:netz' || o.name === 'farb:buendel') return; if (!(o.isMesh || o.isPoints || o.isSprite || o.isLine || o.isLight)) return;
    const g = o.geometry; let c; if (o.isInstancedMesh) { const m = new THREE.Matrix4(); c = new THREE.Vector3(); let k = 0; for (let i = 0; i < Math.min(o.count, 400); i++) { o.getMatrixAt(i, m); v.setFromMatrixPosition(m); c.add(v); k++; } if (k) c.multiplyScalar(1 / k); c.applyMatrix4(o.matrixWorld); }
    else if (g && g.attributes && g.attributes.position && g.attributes.position.count) { if (!g.boundingBox) g.computeBoundingBox(); c = g.boundingBox.getCenter(new THREE.Vector3()).applyMatrix4(o.matrixWorld); } else c = new THREE.Vector3().setFromMatrixPosition(o.matrixWorld);
    o.matrixWorld.decompose(v, q, s); e.setFromQuaternion(q, 'YXZ'); let vis = true; for (let a = o; a; a = a.parent) if (!a.visible) vis = false;
    out.push([id((o.isLight ? 'licht ' : 'netz ') + pfad(o) + ' [' + ((o.material && (o.material.name || o.material.type)) || o.type) + (g ? ' ' + ((g.attributes && g.attributes.position && g.attributes.position.count) || 0) : '') + ']'), +c.x.toFixed(3), +(-c.z).toFixed(3), +(e.y * 180 / Math.PI).toFixed(2), vis ? 1 : 0]); });
  const kk = (L, w) => L.forEach((r, i) => { const R = r[9]; let x = (r[0] + r[1]) / 2, y = (r[2] + r[3]) / 2, a = 0; if (R) { const X = R.cx + x * R.c - y * R.s; y = R.cy + x * R.s + y * R.c; x = X; a = Math.atan2(R.s, R.c) * 180 / Math.PI; } out.push([w + ' ' + i + ' ' + (r[6] || ''), +x.toFixed(3), +y.toFixed(3), +a.toFixed(2), 1]); });
  if (window.COL) kk(COL, 'kasten'); if (window.WALK) kk(WALK, 'boden'); for (const k in DOORS) { const d = DOORS[k]; if (d.pos) out.push(['tuer ' + k, +d.pos[0].toFixed(3), +d.pos[1].toFixed(3), +(((d.theta || 0) * 180 / Math.PI)).toFixed(2), 1]); }
  try { for (const a of KERN.acts()) { let p = null; try { p = a.pos && a.pos(); } catch (x) {} if (p) out.push(['aktion ' + a.id, +p[0].toFixed(3), +p[1].toFixed(3), 0, 1]); } } catch (x) {}
  try { const S = KERN.spots(); for (const k in S) if (S[k].pos) out.push(['ort ' + k, S[k].pos[0], S[k].pos[1], S[k].yaw || 0, 1]); } catch (x) {}
  return out; })()"""
with lib.browser() as b:
    D = {}
    for art, q in (('alt', '?gg'), ('echt', '?gg&lage=echt')):
        errs = []
        pg = lib.page(b, 900, 600, errs, tier='schnell'); lib.boot(pg, port, q)
        pg.evaluate(f'GAME.setPhase({PH})')
        for _ in range(6): pg.evaluate('GAME.step(0.05)')
        D[art] = {r[0]: r[1:] for r in pg.evaluate(JS)}; print(art, len(D[art]), 'Dinge', [e for e in errs if '404' not in e][:4], flush=True); pg.close()
t = math.radians(-23.457); c, s = math.cos(t), math.sin(t)
nach = lambda x, y: (1.401 + (x - 2) * c - (y - 2) * s, 0.262 + (x - 2) * s + (y - 2) * c)
L = []; gut = welt = 0
for k, a in D['alt'].items():
    if not a[3] and not WORT: continue
    if math.hypot(a[0] - 2, a[1] - 2) > RAD: continue
    e = D['echt'].get(k)
    if WORT and not any(w in k.lower() for w in WORT): continue
    if not e: L.append((99, k, a, None)); continue
    n = nach(a[0], a[1]); dg = math.hypot(e[0] - n[0], e[1] - n[1]); dw = math.hypot(e[0] - a[0], e[1] - a[1])
    if dg < 0.05: gut += 1
    elif dw < 0.005: welt += 1; L.append((dg, k, a, 'steht noch'))
    else: L.append((dg, k, a, e))
print(f'mitgedreht {gut}, unverändert {welt}, anders {len(L) - welt}')
for d, k, a, e in sorted(L, key=lambda x: -x[0])[:400 if WORT else 160]:
    print(f'{d:6.2f}  {k[:118]:118s} alt ({a[0]:.1f}|{a[1]:.1f})', e if isinstance(e, str) or e is None else f'echt ({e[0]:.1f}|{e[1]:.1f}) {e[2]:.0f}°')
json.dump(D, open('/tmp/lage_dump.json', 'w'))
