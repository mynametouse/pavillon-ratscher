# V65 zu Fuß (Falko, 30.12.2026, 18:27: „Ich finde dieses Anfassen auf dem First-Person-View etwas schwierig zu steuern … auch die Steuerung dabei irgendwas umzustellen ist ein bisschen
# unpraktisch … Also umstellen und alles Mögliche“): a garden of the shelf is laid, one walks through it with real mouse, key and touch events: a bench two metres to the side and turned, the table
# with its chairs, a shrub elsewhere, a chair away, a bed larger. Parts: gefangen (the mouse caught), eng (where it does not fit, what stands today, using, enjoying), treffen (crowded corners: is what one looks at what is offered?), heute (what stands there today: a bench, a tree, a house, the neighbours', on a phone), frei (the mouse free), handy (a phone)
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9441 --serve natur_zufuss          … natur_zufuss:gefangen          pictures of every step: out/natur_zufuss/
import sys, os, time, json, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
TEILE = lib.parts(['gefangen', 'eng', 'treffen', 'heute', 'frei', 'handy', 'planer'])
if 'planer' in TEILE and len(TEILE) > 1: TEILE = [t for t in TEILE if t != 'planer']  # (only when asked for: it needs the general planner's page, bash viz3/planer/bauen.sh viz3/dist/planer)
OUT = lib.out('natur_zufuss')
ck = lib.Checks('natur_zufuss')
UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1'
# The browser of the test machines refuses to catch the mouse now and then: here the page is told that it is caught; every move, press and turn of the wheel is a real one.
# (__still: the hand lifts the mouse and puts it down in the middle again)
FANG = """(() => { let el = null; const sag = () => document.dispatchEvent(new Event('pointerlockchange'));
  Object.defineProperty(Document.prototype, 'pointerLockElement', { configurable: true, get: () => el });
  Element.prototype.requestPointerLock = function () { el = this; setTimeout(sag, 0); return Promise.resolve(); };
  Document.prototype.exitPointerLock = function () { if (el) { el = null; setTimeout(sag, 0); } };
  for (const t of ['mousemove', 'pointermove']) window.addEventListener(t, e => { if (window.__still) e.stopImmediatePropagation(); }, true); })()"""
HELF = r"""window.ZF = {
  ndc(x, y, z) { const c = GAME.cam; c.updateMatrixWorld(); const v = new THREE.Vector3(x, z, -y).project(c); return [v.x, v.y, v.z, c.fov, c.aspect]; },
  pix(x, y, z) { const r = document.querySelector('#stage canvas').getBoundingClientRect(), v = ZF.ndc(x, y, z); return [r.left + (v[0] + 1) / 2 * r.width, r.top + (1 - v[1]) / 2 * r.height, v[2]]; },
  ding(id) { const i = GBAU.state.items.find(q => q.id === id), B = i && GBAU.built(i); return i ? { id, typ: i.typ, name: B.facts.name, x: i.x, y: i.y, az: i.az, m2: B.o.w * B.o.d } : null; },
  alle: name => GBAU.state.items.map(i => ZF.ding(i.id)).filter(q => q.name === name),
  steh(x, y, zx, zy, pitch = 0) { const P = GAME.P; P.x = x; P.y = y; P.feet = KERN.ground(x, y) || 0; P.vz = 0; P.air = false; P.yaw = P.body = Math.atan2(zx - x, zy - y) * 180 / Math.PI; P.pitch = pitch; },
  // a place d metres from (x, y) where one can stand and look at it: the freest of sixteen
  vor(x, y, d) { const frei = GGANSICHT.steht(), H = GBAU.state.items.filter(i => { const f = GBAU.built(i).facts; return !f.flaeche; }); let best = null;
    for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8, px = x + Math.sin(a) * d, py = y + Math.cos(a) * d; if (!frei(px, py)) continue;
      let w = 9; for (const h of H) { const t = Math.max(0, Math.min(1, ((h.x - px) * (x - px) + (h.y - py) * (y - py)) / (d * d))); if (Math.hypot(h.x - x, h.y - y) > 0.3) w = Math.min(w, Math.hypot(px + (x - px) * t - h.x, py + (y - py) * t - h.y)); }
      for (const p of GPLAN.state.items) w = Math.min(w, Math.hypot(px - p.x, py - p.y)); if (!best || w > best[2]) best = [px, py, w]; } return best; },
  stand: () => { const h = GGZUFUSS.S.hand, z = s => { const e = document.querySelector(s); return e && !e.hidden && e.getClientRects().length ? e.innerText.replace(/\s+/g, ' ').trim() : ''; };
    return { da: GGZUFUSS.da, hand: h && { name: h.name, x: h.s[0], y: h.s[1], az: h.s[2], lv: h.o.lv, los: h.los, mit: h.mit.length }, tafel: z('.gg-zf-tafel'), zeile: z('.gg-zf-zeile'), nein: z('.gg-zf-nein'), unten: z('.gg-zf-unten'), heim: z('.gg-zf-heim'),
      knopf: z('#doorbtn'), best: PLAY.best ? PLAY.best.label() : '', f: GGZUFUSS.S.fehler + GGGRIFF.S.fehler + GGGEIST.S.fehler }; },
  zeile: () => { const a = document.querySelector('.gg-zf-zeile').getBoundingClientRect(), b = document.querySelector('#gghebel'), r = b && b.getClientRects().length && getComputedStyle(b).visibility !== 'hidden' ? b.getBoundingClientRect() : null; return { hoch: a.height, oben: a.top, unten: a.bottom, leiste: r && [r.top, r.bottom], frei: !r || a.bottom <= r.top || a.top >= r.bottom }; },
  schrift: s => { const e = document.querySelector(s); return e ? parseFloat(getComputedStyle(e).fontSize) : 0; },
}; 0"""

# (what one sees is worked out here from the shapes themselves, not by the rule under test: a net of rays over a thing, the middle of what is not hidden, the hand most of a degree off)
TREFFEN = r"""window.TF = (() => {
  const RAY = new THREE.Raycaster(), box = new THREE.Box3(), E = [], ms = [], cam = GAME.cam; let sd = 11;
  const zuf = () => (sd = (sd * 16807) % 2147483647) / 2147483647, gauss = () => Math.sqrt(-2 * Math.log(zuf() + 1e-9)) * Math.cos(6.2832 * zuf());
  const ding = (d, x, y, az = 0) => { const m = (GBINNEN.ding(d) || {}).mass || [0.4, 0.5, 0.4]; return GBAU.add('ding', x, y, { az, o: { w: Math.max(0.15, m[0]), d: Math.max(0.15, m[2]), h: Math.max(0.15, m[1]), moebel: [{ d, x: 0, y: 0, az: 90 }] } }); };
  function ecken() {
    const V = n => { const i = GBAU.state.items.find(q => GBAU.built(q).facts.name === n); return { typ: i.typ, o: JSON.parse(JSON.stringify(i.o)) }; }, TI = V('Runder Tisch'), ST = V('Bauernstuhl'), wie = (q, x, y, az) => GBAU.add(q.typ, x, y, { az, o: q.o });
    for (const i of GBAU.state.items.slice()) GBAU.remove(i.id); for (let i = GPLAN.state.items.length - 1; i >= 0; i--) GPLAN.remove(i);
    const B = GPLAN.site().boundary, frei = GGANSICHT.steht(), X = B.map(p => p[0]), Y = B.map(p => p[1]), P = [];
    for (const r0 of [5.2, 4.4, 3.6]) for (let x = Math.min(...X) + 3; x < Math.max(...X) - 3; x++) for (let y = Math.min(...Y) + 3; y < Math.max(...Y) - 3; y++) { if (P.length > 2 || !P.every(p => Math.hypot(p[0] - x, p[1] - y) > 9)) continue; let ok = true; for (let k = 0; ok && k < 16; k++) for (const r of [0, 1.5, 3, r0]) { const q = [x + Math.sin(k * 0.3927) * r, y + Math.cos(k * 0.3927) * r]; if (!frei(...q) || !GBREGELN.inP(q, B)) { ok = false; break; } } if (ok) P.push([x, y]); }
    P.forEach(([x, y], i) => { let L = [], pf = [];
      if (i === 0) L = [wie(TI, x, y, 0), wie(ST, x + 0.72, y, 270), wie(ST, x - 0.72, y, 90), wie(ST, x, y + 0.72, 180), wie(ST, x, y - 0.72, 0), ding('laterne', x + 1.25, y + 0.5)];
      if (i === 1) L = [ding('feige', x, y), ding('tontopf', x + 0.6, y + 0.1), ding('topfpflanze', x + 0.35, y - 0.55), ding('laterne', x - 0.5, y - 0.35), ding('lorbeer', x - 0.7, y + 0.4)];
      if (i === 2) { GBAU.add('blumenwiese', x, y, { az: 0, o: { w: 4, d: 3 } }); L = [GBAU.add('gartenbank', x, y - 1.4, { az: 180 }), ding('feige', x - 1.9, y - 1.2), ding('laterne', x + 1.5, y - 1.45)]; pf = ['holunder', 'gemeiner-schneeball'].map((d, k) => GPLAN.add(d, x - 0.7 + k * 1.5, y + 0.9, { quiet: true })); }
      E.push({ x, y, L, pf }); });
    GG.waehle(null); return E.length;
  }
  const strahl = (ax, ay) => { const d = new THREE.Vector3(Math.tan(ax / 57.2958), Math.tan(ay / 57.2958), -1).normalize().transformDirection(cam.matrixWorld); RAY.set(new THREE.Vector3().setFromMatrixPosition(cam.matrixWorld), d); };
  function teile(id) { const g = GB3D.LIVE.get(id).group, M = [], b = new THREE.Box3(); g.traverse(m => { const st = Array.isArray(m.material) ? m.material[0] : m.material; if (!m.isMesh || !m.visible || (st && st.transparent && st.depthWrite === false)) return; m.updateWorldMatrix(true, false); if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); M.push(m); b.union(box.copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld)); }); return { id, M, b: b.expandByScalar(0.02) }; }
  function erste(L) { let w = null, t = 12; for (const q of L) { RAY.far = t; if (!RAY.ray.intersectsBox(q.b)) continue; const h = RAY.intersectObjects(q.M, false)[0]; if (h && h.distance < t) [t, w] = [h.distance, q]; } return w; }
  function blicke(i, dist) {
    const e = E[i], out = [], T = e.L.map(teile);
    for (const me of T) for (let k = 0; k < 6; k++) {
      const it = GBAU.state.items.find(q => q.id === me.id), a = k * 1.0472 + 0.2 + i, px = it.x + Math.sin(a) * dist, py = it.y + Math.cos(a) * dist;
      // (one stands neither in a thing nor in a shrub)
      if (GBAU.state.items.some(q => { const B = GBAU.built(q); return !B.facts.flaeche && Math.hypot(q.x - px, q.y - py) < 0.25 + Math.max(B.foot.hx, B.foot.hy); }) || e.pf.some(p => Math.hypot(GPLAN.state.items[p].x - px, GPLAN.state.items[p].y - py) < 1.6)) continue;
      const quer = e.pf.some(p => { const q = GPLAN.state.items[p], t = Math.max(0, Math.min(1, ((q.x - px) * (it.x - px) + (q.y - py) * (it.y - py)) / (dist * dist))); return Math.hypot(px + (it.x - px) * t - q.x, py + (it.y - py) * t - q.y) < 1; }); if (quer) continue;
      ZF.steh(px, py, it.x, it.y, -20); GAME.step(0.001); cam.updateMatrixWorld();
      let r = [1e9, -1e9, 1e9, -1e9]; for (let c = 0; c < 8; c++) { const v = new THREE.Vector3(c & 1 ? me.b.max.x : me.b.min.x, c & 2 ? me.b.max.y : me.b.min.y, c & 4 ? me.b.max.z : me.b.min.z).applyMatrix4(cam.matrixWorldInverse), x = Math.atan2(v.x, -v.z) * 57.2958, y = Math.atan2(v.y, -v.z) * 57.2958; r = [Math.min(r[0], x), Math.max(r[1], x), Math.min(r[2], y), Math.max(r[3], y)]; }
      const Z = []; let ganz = 0; for (let u = 0; u < 10; u++) for (let w = 0; w < 10; w++) { const x = r[0] + ((r[1] - r[0]) * (u + 0.5)) / 10, y = r[2] + ((r[3] - r[2]) * (w + 0.5)) / 10; strahl(x, y); if (!erste([me])) continue; ganz++; if (erste(T) === me) Z.push([x, y]); }
      if (Z.length < 3 || Z.length / ganz < 0.4) continue; // (hidden: one goes a step to the side)
      const m = Z.reduce((s, z) => [s[0] + z[0] / Z.length, s[1] + z[1] / Z.length], [0, 0]); GAME.P.yaw += m[0] + gauss() * 0.7; GAME.P.pitch += m[1] + gauss() * 0.7; GAME.step(0.001);
      GGZUFUSS.S.da = null; const t0 = performance.now(), g = GGZUFUSS.meint(false); ms.push(performance.now() - t0); out.push([GBAU.built(it).facts.name, dist, !!g && g.k === 'bau:' + me.id, g ? g.name : '']);
    }
    return out;
  }
  return { ecken, blicke, ms, steh: i => { const e = E[i]; ZF.steh(e.x + 3, e.y - 2.6, e.x, e.y, -14); } };
})(); 0"""


class Hand:
    """somebody at the laptop or at a phone"""

    def __init__(self, pg, vorn):
        self.pg, self.vorn, self.E, self.n = pg, vorn, pg.evaluate, 0
        self.J = lambda js: json.loads(pg.evaluate('JSON.stringify(' + js + ')') or 'null')

    def steps(self, n=4, dt=0.05): self.E(f"(() => {{ for (let i = 0; i < {n}; i++) GAME.step({dt}); }})()")

    def raf(self, n=2):
        for _ in range(n): self.E("new Promise(r => requestAnimationFrame(() => r()))")

    def bild(self, name): self.n += 1; self.steps(1); self.raf(2); lib._missed.clear(); lib.page_shot(self.pg, OUT, f'{self.vorn}_{self.n:02d}_{name}')

    def stand(self): return self.J('ZF.stand()')

    def garten(self, gid='abendgarten'):
        """a garden of the shelf is laid, then one stands in it, with one's own eyes"""
        self.E(HELF); lib.until(self.pg, 'window.GG && GG.on && GPLAN.ready', 120)
        self.E(f"window.__f = 0; GGFERTIG.zeige('{gid}').then(() => (window.__f = 1)).catch(e => (window.__f = 'x' + e)); 0")
        for _ in range(400):
            self.steps(2); self.raf(1)
            if self.E('window.__f'): break
            time.sleep(0.1)
        self.steps(6); self.E("window.GGEIN && GGEIN.offen && GGEIN.zu(); GG.ansicht('fuss'); 0")
        for _ in range(60):
            self.steps(3); time.sleep(0.02)
            if not self.E("!!document.body.dataset.ggFlug"): break
        self.E('GAME.setView3(false); 0'); self.steps(6); return self.E("window.__f === 1 && GAME.P.mode === 'walk'")

    def heute(self):
        """the garden as it stands today, nothing planned in it"""
        self.E(HELF); lib.until(self.pg, 'window.GG && GG.on && GPLAN.ready', 120); self.steps(4); self.E("window.GGEIN && GGEIN.offen && GGEIN.zu(); GG.ansicht('fuss'); 0")
        for _ in range(60):
            self.steps(3); time.sleep(0.02)
            if not self.E("!!document.body.dataset.ggFlug"): break
        self.E('GAME.setView3(false); 0'); self.steps(6); return self.E("GAME.P.mode === 'walk' && !GBAU.state.items.length")

    # ---- the mouse caught
    cx, cy = 640, 300

    def fange(self):
        """one click on the free lawn catches the mouse"""
        self.E('HUD.LOCK.want = true; 0') # (V78: in the garden the pointer stays free; whoever wants it caught says so in the menu)
        self.E("window.FREEZE = false"); self.pg.mouse.move(self.cx, self.cy); self.pg.mouse.down(); self.pg.mouse.up(); self.pg.wait_for_timeout(80); self.E("window.FREEZE = true"); self.steps(2)
        if self.E("!HUD.LOCK.on"): self.E("window.FREEZE = false; HUD.lockNow()"); self.pg.wait_for_timeout(80); self.E("window.FREEZE = true; GG.waehle(null)"); self.steps(2)
        return self.E('HUD.LOCK.on')

    def maus(self, dx, dy, n=6):
        """the hand moves the caught mouse by so many pixels"""
        while abs(dx) > 0.5 or abs(dy) > 0.5:
            mx, my = max(-420, min(420, dx)), max(-200, min(200, dy)); dx -= mx; dy -= my
            self.E("window.__still = true"); self.pg.mouse.move(self.cx, self.cy); self.E("window.__still = false")
            k = max(1, min(n, int(max(abs(mx), abs(my)) / 8) + 1))
            for i in range(1, k + 1): self.pg.mouse.move(self.cx + mx * i / k, self.cy + my * i / k); self.steps(1)

    def blick(self, x, y, z):
        """… until the crosshair lies on a point of the garden"""
        for _ in range(12):
            v = self.J(f"ZF.ndc({x}, {y}, {z})"); t = math.tan(math.radians(v[3]) / 2)
            if v[2] > 1: self.maus(900, 0); continue
            ax, ay = math.degrees(math.atan(v[0] * t * v[4])), math.degrees(math.atan(v[1] * t))
            if abs(ax) < 0.25 and abs(ay) < 0.25: return True
            self.maus(ax / 0.11, -ay / 0.11, 3); self.steps(1)
        return False

    def klick(self, taste='left'): self.pg.mouse.down(button=taste); self.pg.mouse.up(button=taste); self.steps(2)

    def druck(self, k, n=2): self.pg.keyboard.press(k); self.steps(n)


class Finger:
    """one finger that comes down, moves and is lifted (touchscreen.tap can only tap)"""

    def __init__(self, pg): self.c, self.unten = pg.context.new_cdp_session(pg), False
    def an(self, x, y): self.c.send('Input.dispatchTouchEvent', {'type': 'touchMove' if self.unten else 'touchStart', 'touchPoints': [{'x': x, 'y': y}]}); self.unten = True
    def weg(self): self.c.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []}); self.unten = False


weit = lambda a, b: math.hypot(a['x'] - b['x'], a['y'] - b['y'])
kurz = lambda *a: json.dumps(a if len(a) > 1 else a[0], ensure_ascii=False)[:420]

with lib.browser() as b:
    errs = []

    def laptop(fang=True):
        pg = lib.page(b, 1280, 631, errs, tier='schnell')
        if fang: pg.add_init_script(FANG)
        lib.garten(pg, port, '?gg&lage=echt&modus=garten&nogeo=1'); return pg

    def teil(name, fn):
        if name not in TEILE: return
        try: fn()
        except Exception as e:
            import traceback; traceback.print_exc(); ck(f'the part „{name}“ ran through', False, repr(e)[:300])

    # ================================================================ the mouse caught: the five things
    def gefangen():
        pg = laptop(); H = Hand(pg, 'a'); E, J, S = H.E, H.J, H.stand
        ck('a garden of the shelf stands, one is in it, the mouse is caught', H.garten() and H.fange())
        y0 = J('GAME.P.yaw'); H.maus(100, 0); y1 = J('GAME.P.yaw'); H.maus(-100, 0); ck('the hand to the right looks to the right', 8 < y1 - y0 < 14 and abs(J('GAME.P.yaw') - y0) < 0.5, kurz(y0, y1))
        # one only walks, the eye wanders: nothing offers itself
        n0, L = J('GGZUFUSS.S.n.umgeschaut'), []; pg.keyboard.down('w')
        for i in range(18): H.maus((-1) ** (i // 4) * 26, 6 if i % 3 else -10, 2); H.steps(2); q = S(); L.append([q['tafel'], q['da'] and q['da']['name']])
        pg.keyboard.up('w'); H.bild('gehen')
        ck('while one walks and looks about nothing offers itself, and nothing is worked out', not any(a or c for a, c in L) and J('GGZUFUSS.S.n.umgeschaut') - n0 <= 3, kurz(L[-1], J('GGZUFUSS.S.n.umgeschaut') - n0))
        # ---- the bench two metres to the side, turned
        bk = J("ZF.alle('Bank aus einem halben Stamm')")[0]; v = J(f"ZF.vor({bk['x']}, {bk['y']}, 3)"); E(f"ZF.steh({v[0]}, {v[1]}, {bk['x']}, {bk['y']})"); H.steps(2); H.blick(bk['x'], bk['y'], 0.3); H.steps(3); frueh = S(); H.steps(8); q = S(); H.bild('bank_angesehen')
        ck('looked at for a third of a second: its line, its name, three keys with one word each', not frueh['da'] and q['da'] and q['da']['id'] == bk['id'] and q['tafel'] == 'Bank aus einem halben Stamm Klick umstellen R drehen Entf wegnehmen' and J("(document.querySelector('#gggriff .gg-zf-u').getAttribute('d') || '').length") > 40 and J("ZF.schrift('.gg-zf-tafel')") >= 14, kurz(frueh['da'], q))
        H.klick(); q = S(); ck('a click takes it: it stays exactly where it stood', q['hand'] and weit(q['hand'], bk) < 0.002 and not q['hand']['los'] and q['zeile'] == 'Klick hinstellen Mausrad drehen Rechtsklick doch nicht' and J("ZF.schrift('.gg-zf-zeile')") >= 14 and not q['tafel'], kurz(q)); H.bild('bank_genommen')
        W, vor = [], q['hand']
        for i in range(10): H.maus(-32, 0, 2); q = S()['hand']; W.append(round(weit(q, vor), 2)); vor = q
        H.steps(8); q = S(); H.bild('bank_getragen'); wohin = J("(p => [p.x, p.y, p.yaw])(GAME.P)")
        ck('it follows the look, softly: no step is a jump; the real bench moves, not a picture of it', q['hand']['los'] and 0.8 < weit(q['hand'], bk) and max(W) < 1.2 and E(f"GB3D.LIVE.get({bk['id']}).group.visible && Math.hypot(GB3D.LIVE.get({bk['id']}).group.position.x - {q['hand']['x']}, -GB3D.LIVE.get({bk['id']}).group.position.z - {q['hand']['y']}) < 0.01"), kurz(W, q['hand']))
        az = q['hand']['az']; pg.mouse.wheel(0, 100); H.steps(8); a1 = S()['hand']['az']; pg.keyboard.down('Shift'); pg.mouse.wheel(0, 100); pg.keyboard.up('Shift'); H.steps(8); a2 = S()['hand']['az']; H.druck('r', 10); a3 = S()['hand']['az']; d = lambda a, c: abs((c - a + 540) % 360 - 180)
        ck('the wheel turns it by 15°, with Shift by 5°, R by 90°', 9 < d(az, a1) < 21 and abs(d(a1, a2) - 5) < 1 and abs(d(a2, a3) - 90) < 1, kurz(az, a1, a2, a3)); H.druck('r', 2); H.druck('r', 2); H.druck('r', 8)
        # looking up it stays at the distance it had
        x = S()['hand']; H.maus(0, -260, 5); H.steps(8); y = S()['hand']; p = J("(p => [p.x, p.y])(GAME.P)"); f = lambda h: math.hypot(h['x'] - p[0], h['y'] - p[1]); ck('looking up over the horizon it is not carried off', f(y) < 9.7 and abs(f(y) - f(x)) < 1.6, kurz(f(x), f(y))); H.maus(0, 260, 5); H.steps(8)
        u0 = J('GBAU.ui.undo.length'); q = S()['hand']; H.klick(); H.steps(3); s1 = S(); n = J(f"ZF.ding({bk['id']})"); H.bild('bank_steht')
        ck('a click puts it down where it is seen; one line says how to take it back', not s1['hand'] and weit(n, q) < 0.03 and s1['zeile'] == 'Steht. Strg+Z nimmt es zurück.', kurz(q, n, s1['zeile']))
        H.druck('ArrowLeft'); H.druck('ArrowLeft'); H.druck('r'); m = J(f"ZF.ding({bk['id']})"); ck('for a moment the arrows and R still mean it, without taking it again', 0.15 < weit(m, n) < 0.25 and abs(d(m['az'], n['az']) - 90) < 1, kurz(n, m))
        H.druck('Control+z', 4); z = J(f"ZF.ding({bk['id']})"); ck('one Strg+Z takes all of it back', weit(z, bk) < 0.001 and d(z['az'], bk['az']) < 0.01, kurz(z)); H.steps(66)
        # ---- the table with its chairs
        ti = J("ZF.alle('Runder Tisch')")[0]; st = J("ZF.alle('Bauernstuhl')"); v = J(f"ZF.vor({ti['x']}, {ti['y']}, 3.6)"); E(f"ZF.steh({v[0]}, {v[1]}, {ti['x']}, {ti['y']})"); H.steps(2); H.blick(ti['x'], ti['y'], 0.62); H.steps(10); q = S(); H.bild('tisch_angesehen')
        ck('the table is meant, not the chair a little nearer – and says what comes along', q['da'] and q['da']['id'] == ti['id'] and q['tafel'].startswith('Runder Tisch mit vier Stühlen'), kurz(q['da'], q['tafel']))
        H.klick(); H.maus(-240, -10); H.steps(10); q = S(); H.bild('tisch_getragen'); H.klick(); H.steps(3); t2, s2 = J(f"ZF.ding({ti['id']})"), J("ZF.alle('Bauernstuhl')")
        ck('its four chairs go with it, each in its place', q['hand'] and q['hand']['mit'] >= 4 and weit(t2, ti) > 0.8 and all(abs(weit(a, t2) - weit(c, ti)) < 0.01 for a, c in zip(s2, st)), kurz(t2, [round(weit(a, t2), 2) for a in s2])); H.druck('Control+z', 4)
        ck('… and back with one step', weit(J(f"ZF.ding({ti['id']})"), ti) < 0.001 and all(weit(a, c) < 0.001 for a, c in zip(J("ZF.alle('Bauernstuhl')"), st))); H.steps(66)
        H.blick(ti['x'], ti['y'], 0.62); H.steps(8); pg.keyboard.down('Shift'); H.klick(); pg.keyboard.up('Shift'); q = S(); H.klick('right'); H.steps(8); ck('Shift and a click: the table alone', q['hand'] and q['hand']['mit'] == 0, kurz(q['hand']))
        # ---- a chair away
        c = st[0]; v = J(f"ZF.vor({c['x']}, {c['y']}, 2.6)"); E(f"ZF.steh({v[0]}, {v[1]}, {c['x']}, {c['y']})"); H.steps(2); H.blick(c['x'], c['y'], 0.45); H.steps(10); q = S(); n0 = J('GBAU.state.items.length'); H.druck('Delete'); q2 = S(); H.bild('stuhl_weg')
        ck('Entf takes away what one looks at, a short line says so, Strg+Z brings it back', q['da'] and q['da']['name'] == 'Bauernstuhl' and J('GBAU.state.items.length') == n0 - 1 and q2['zeile'] == 'Bauernstuhl ist weg. Strg+Z holt es zurück.', kurz(q['da'], q2['zeile'])); H.druck('Control+z', 4); ck('… it is there again', J('GBAU.state.items.length') == n0)
        # ---- a shrub elsewhere
        P = J("GPLAN.state.items.map((q, i) => { const v = ZF.vor(q.x, q.y, 3.4), e = GPLAN.entries().find(e => e.i === i); return { i, x: q.x, y: q.y, v, name: GPLAN.M.fullName(e.p) }; }).filter(q => q.v).sort((a, b) => b.v[2] - a.v[2])"); p = P[0]
        E(f"ZF.steh({p['v'][0]}, {p['v'][1]}, {p['x']}, {p['y']})"); H.steps(2); H.blick(p['x'], p['y'], 0.9); H.steps(18); q = S(); H.bild('strauch_angesehen'); i = q['da']['id'] if q['da'] else -1
        ck('a shrub: „umpflanzen“', q['da'] and q['da']['art'] == 'pflanze' and 'Klick umpflanzen' in q['tafel'], kurz(p, q)); o = J(f"GPLAN.state.items[{i}]"); H.klick(); H.maus(200, 20); H.steps(12); time.sleep(0.1); H.steps(2); q = S(); e = J(f"(e => [e.x, e.y])(GPLAN.entries().find(e => e.i === {i}))"); H.bild('strauch_getragen')
        ck('the shrub itself goes along', q['hand'] and weit(q['hand'], o) > 0.8 and math.hypot(e[0] - q['hand']['x'], e[1] - q['hand']['y']) < 0.05, kurz(q['hand'], e)); H.klick(); H.steps(3); n = J(f"GPLAN.state.items[{i}]"); ck('a click plants it there, one step', weit(n, q['hand']) < 0.06 and 'wächst' in S()['zeile'], kurz(n, S()['zeile'])); H.druck('Control+z', 4); ck('… taken back', weit(J(f"GPLAN.state.items[{i}]"), o) < 0.001)
        # ---- a bed larger: from above, and back to the very place
        bt = J("ZF.alle('Mondbeet')")[1]; v = J(f"ZF.vor({bt['x']}, {bt['y']}, 3)"); E(f"ZF.steh({v[0]}, {v[1]}, {bt['x']}, {bt['y']})"); H.steps(2); H.blick(bt['x'], bt['y'], 0.02); H.steps(9); frueh = S(); H.steps(16); q = S(); H.bild('beet_angesehen')
        ck('what lies speaks up later, after about a second: „Form ändern“', not frueh['da'] and q['da'] and q['da']['was'] == 'form' and 'Klick Form ändern' in q['tafel'], kurz(frueh['da'], q['da'], q['tafel'])); bid = q['da']['id'] if q['da'] else bt['id']; w0 = J("(p => [p.x, p.y, p.yaw, p.pitch])(GAME.P)"); H.klick()
        for _ in range(40):
            H.steps(3); time.sleep(0.02)
            if not E("!!document.body.dataset.ggFlug"): break
        H.steps(8); H.raf(3); H.steps(3); q = S(); H.bild('beet_von_oben'); A = J(f"GGZEICHNEN.fuer({bid}).punkte.map(p => ZF.pix(p[0], p[1], KERN.ground(p[0], p[1]) || 0))")
        ck('one is above it, it is chosen, nothing is in the way but the way back', J("GAME.P.mode") == 'orbit' and J("GG.sel && GG.sel.id") == bid and q['heim'].startswith('Zurück zu Fuß') and E("GGNUR.an") and not E("HUD.LOCK.on"), kurz(q, J('GG.sel')))
        m0 = J(f"ZF.ding({bid}).m2"); k = min(range(len(A)), key=lambda i: A[i][1]); pg.mouse.move(A[k][0], A[k][1]); H.steps(3); pg.mouse.down(); pg.mouse.move(A[k][0], A[k][1] - 45, steps=5); H.steps(3); pg.mouse.up(); H.steps(4); H.bild('beet_groesser'); ck('one of its points pulled outwards: the bed is larger', J(f"ZF.ding({bid}).m2") > m0 + 0.2, kurz(m0, J(f"ZF.ding({bid}).m2")))
        H.druck('e')
        for _ in range(40):
            H.steps(3); time.sleep(0.02)
            if not E("!!document.body.dataset.ggFlug"): break
        H.steps(4); w1 = J("(p => [p.x, p.y, p.yaw, p.pitch])(GAME.P)"); H.bild('zurueck'); ck('E: back at the very place, with the same look', J("GAME.P.mode") == 'walk' and max(abs(a - c) for a, c in zip(w0, w1)) < 0.05 and not E("GGNUR.an") and not S()['heim'], kurz(w0, w1)); q = S(); ck('no error was caught on the way', not q['f'], q['f'][:300]); print('note ms of one look round:', J('GGZUFUSS.S.msUm'), 'plants drawn anew:', J("(() => { const t = performance.now(); GPLAN.halte(0, GPLAN.state.items[0].x + 0.01, GPLAN.state.items[0].y); const a = performance.now() - t; GPLAN.halte(null); return +a.toFixed(1); })()"), flush=True); pg.close()

    # ================================================================ where it does not fit · what stands today · using · enjoying
    def eng():
        pg = laptop(); H = Hand(pg, 'b'); E, J, S = H.E, H.J, H.stand; ck('… the garden again', H.garten() and H.fange())
        ses = J("ZF.alle('Breiter Holzsessel')"); s0 = ses[0]; bt = min(J("ZF.alle('Mondbeet')"), key=lambda q: weit(q, s0)); v = J(f"ZF.vor({s0['x']}, {s0['y']}, 2.4)"); E(f"ZF.steh({v[0]}, {v[1]}, {s0['x']}, {s0['y']})"); H.steps(2); H.blick(s0['x'], s0['y'], 0.45); H.steps(10); H.klick()
        # over the fire: it does not go there, it settles beside it
        fe = J("ZF.alle('Lagerfeuer')")[0]; l = math.dist(v[:2], (fe['x'], fe['y'])); H.blick(fe['x'] + (v[0] - fe['x']) * 0.7 / l, fe['y'] + (v[1] - fe['y']) * 0.7 / l, 0.0); H.steps(14); q = S(); H.bild('am_feuer'); ck('held over the fire it settles beside it, green, and a calm word says what is there', q['hand'] and q['hand']['lv'] < 2 and 0.75 < weit(q['hand'], fe) < 1.9 and q['nein'] == 'Da steht schon: Lagerfeuer' and E("document.querySelector('.gg-zf-nein').classList.contains('sanft')"), kurz(q['hand'], weit(q['hand'], fe), q['nein']))
        # beyond the boundary, seen from four metres before it: it comes along the look to where it may stand, and within a second a calm word says why
        g = J("(() => { const b = GPLAN.site().boundary, P = GAME.P; let best = null; for (let i = 0; i < b.length; i++) { const a = b[i], c = b[(i + 1) % b.length], m = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2], l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1, n = [(c[1] - a[1]) / l, -(c[0] - a[0]) / l], s = GBREGELN.inP([m[0] + n[0], m[1] + n[1]], b) ? 1 : -1; const st = [m[0] + s * n[0] * 1.2, m[1] + s * n[1] * 1.2], fern = [m[0] + s * n[0] * 4, m[1] + s * n[1] * 4]; if (GGANSICHT.steht()(st[0], st[1]) && GGANSICHT.steht()(fern[0], fern[1]) && (!best || l > best.l)) best = { l, m, st, fern, zu: [m[0] - s * n[0] * 3, m[1] - s * n[1] * 3] }; } return best; })()")
        E(f"(q => {{ const P = GAME.P; P.x = {g['fern'][0]}; P.y = {g['fern'][1]}; P.feet = KERN.ground(P.x, P.y) || 0; }})(); 0"); H.steps(2); H.blick(g['zu'][0], g['zu'][1], 0); n = 0
        while n < 40 and not S()['nein']: H.steps(1); n += 1
        H.steps(10); q = S(); H.bild('an_der_grenze'); ck('beyond the boundary: it settles as near as it may stand, green, and a calm word says why within a second', q['hand'] and q['hand']['lv'] < 2 and q['nein'] == 'Da ist die Grenze' and n <= 20 and E("document.querySelector('.gg-zf-nein').classList.contains('sanft')") and E("(h => GBREGELN.inP([h.s[0], h.s[1]], GPLAN.site().boundary))(GGZUFUSS.S.hand)") and weit(q['hand'], {'x': g['m'][0], 'y': g['m'][1]}) < 2.2, kurz(n * 0.05, q, g['m']))
        # right at the boundary there is no place before one: red
        E(f"(q => {{ const P = GAME.P; P.x = {g['st'][0]}; P.y = {g['st'][1]}; P.feet = KERN.ground(P.x, P.y) || 0; }})(); 0"); H.steps(2); H.blick(g['zu'][0], g['zu'][1], 0); H.steps(16); q = S(); H.bild('ueber_der_grenze'); ck('beyond the boundary: red, and one short sentence near it says why', q['hand'] and q['hand']['lv'] == 2 and q['nein'] == 'steht über der Grenze', kurz(q))
        H.klick(); q = S(); ck('a click there only says it again', q['hand'] and q['nein'] == 'steht über der Grenze' and E("document.querySelector('.gg-zf-nein').classList.contains('stups')") and weit(J(f"ZF.ding({s0['id']})"), s0) < 0.001, kurz(q)); H.klick('right'); H.steps(12); q = S(); z = J(f"(g => [g.x, -g.z])(GB3D.LIVE.get({s0['id']}).group.position)"); H.bild('doch_nicht')
        ck('the right button: it is back where it was, nothing is left on the screen, no step', not q['hand'] and math.hypot(z[0] - s0['x'], z[1] - s0['y']) < 0.01 and not q['zeile'] and not q['nein'], kurz(q, z))
        for wie in ('q', 'Escape'):
            E(f"ZF.steh({v[0]}, {v[1]}, {s0['x']}, {s0['y']})"); H.steps(2); H.blick(s0['x'], s0['y'], 0.45); H.steps(10); H.klick(); H.maus(160, 0); H.steps(4); da = bool(S()['hand']); H.druck(wie, 12); q = S(); ck(f'{wie}: the same', da and not q['hand'] and not E("HUD.open") and weit(J(f"ZF.ding({s0['id']})"), s0) < 0.001, kurz(da, q['hand']))
        # close to it E uses it, the click still takes it
        st = J("GGNUTZEN.acts(%d).map(k => KERN.acts().find(a => a.id === k)).filter(Boolean).map(a => a.pos())[0]" % s0['id']); v2 = J(f"ZF.vor({s0['x']}, {s0['y']}, 1.35)"); E(f"ZF.steh({v2[0]}, {v2[1]}, {s0['x']}, {s0['y']})"); H.steps(2); H.blick(s0['x'], s0['y'], 0.45); H.steps(12); q = S(); H.bild('hinsetzen')
        ck('close by using comes first: „E hinsetzen · Klick umstellen“, the game’s own button does not say it twice', q['tafel'] == 'Breiter Holzsessel E hinsetzen Klick umstellen' and not q['knopf'], kurz(q, st)); H.druck('e', 14); ck('E sits down', E("PLAY.seated()")); H.druck('q', 14)
        # enjoying the garden: none of it
        E("GG.ansicht('fuss', { x: %f, y: %f })" % (v2[0], v2[1])); H.steps(6); pg.keyboard.press('l')
        for _ in range(60):
            H.steps(3); time.sleep(0.02)
            if E("GGGENUSS.an && !document.body.dataset.ggFlug"): break
        E(f"ZF.steh({v2[0]}, {v2[1]}, {s0['x']}, {s0['y']}, -30)"); H.steps(30); q = S(); w = E("document.getElementById('p-3d').innerText"); H.bild('geniessen'); ck('in „Genießen“ no word of it', E("GGGENUSS.an") and not q['da'] and not q['tafel'] and 'umstellen' not in w and 'Form ändern' not in w, kurz(q)); ck('… no error was caught', not q['f'], q['f'][:300]); pg.close()

    # ================================================================ crowded corners
    def treffen():
        pg = laptop(False); H = Hand(pg, 'e'); E, J, S = H.E, H.J, H.stand; ck('the garden once more', H.garten())
        # an empty lawn, three crowded corners on it: a table with four chairs and a lantern, a group of pots with a lantern between them, a bench and a pot half in a meadow with two shrubs behind
        E(TREFFEN); n = J('TF.ecken()'); H.steps(20); time.sleep(0.5); H.steps(10); A = []
        for i in range(n):
            E(f'TF.steh({i})'); H.steps(4); H.bild(f'ecke_{i}')
            for d in (1.5, 2.2, 3, 4, 5): A += J(f'TF.blicke({i}, {d})')
        gut = [q for q in A if q[2]]; je = {}
        for q in A: je.setdefault(q[0], []).append(q[2])
        print('note looks:', len(A), 'right at once:', len(gut), {k: f'{sum(v)}/{len(v)}' for k, v in je.items()}, 'ms', J('Math.max(...TF.ms).toFixed(1)'), flush=True)
        ck('from 1.5 to 5 m, close together and half in a bed: what one looks at is what is offered, at the first try', len(A) > 150 and len(gut) / len(A) > 0.92 and all(sum(v) / len(v) >= 0.75 for v in je.values()), kurz([len(gut), len(A)], [q for q in A if not q[2]][:6])); ck('… no error was caught  ', not S()['f'], S()['f'][:300]); pg.close()

    # ================================================================ what stands there today (Falko, 23.12.2026: „bestehende Bäume, wenn ich sie sehe, umsetzen … Auch auf den Nachbargrundstücken“)
    def heute():
        pg = laptop(); H = Hand(pg, 'f'); E, J, S = H.E, H.J, H.stand; ck('the garden of today, one stands in it, the mouse is caught', H.heute() and H.fange())
        L = lambda art, i: J(f"(e => e && ({{ x: e.x, y: e.y, az: e.it ? e.it.az : 0, name: e.name }}))(GGFUSSHEUTE.eintrag({{ art: '{art}', id: {json.dumps(i)} }}))"); best = lambda: J('GBAU.state.best')
        def an(art, i, d, z, warte): q = L(art, i); v = J(f"ZF.vor({q['x']}, {q['y']}, {d})"); E(f"ZF.steh({v[0]}, {v[1]}, {q['x']}, {q['y']})"); H.steps(2); H.blick(q['x'], q['y'], z); H.steps(warte); return q
        n0, W = J('GGZUFUSS.S.n.umgeschaut'), []; E('ZF.steh(1, -13, 6, 2)'); H.steps(2); pg.keyboard.down('w')
        for i in range(14): H.maus((-1) ** (i // 4) * 26, 0, 2); H.steps(2); W.append(S()['da'])
        pg.keyboard.up('w'); ck('while one only walks still nothing', not any(W) and J('GGZUFUSS.S.n.umgeschaut') - n0 <= 3, kurz(W[-1]))
        # ---- the white bench
        b0 = an('heute', 'bank', 3, 0.4, 12); q = S(); H.bild('bank'); ck('a bench of today is offered like a planned one', q['tafel'] == 'Weiße Bank Klick umstellen R drehen Entf wegnehmen' and q['da']['art'] == 'heute', kurz(q)); w0 = J("(r => [r.position.x, -r.position.z])(HEUTE.get('bank').root)")
        H.klick(); q = S(); ck('a click takes it: it stays where it stood', q['hand'] and weit(q['hand'], b0) < 0.03 and best() == {}, kurz(q['hand'], b0)); H.blick(2.6, -3.4, 0); H.steps(12); q = S(); w1 = J("(r => [r.position.x, -r.position.z])(HEUTE.get('bank').root)"); H.bild('bank_getragen')
        ck('the bench itself goes along, nothing is left at its place', q['hand'] and weit(q['hand'], b0) > 0.8 and math.dist(w0, w1) > 0.8, kurz(q['hand'], w0, w1)); pg.mouse.wheel(0, 100); H.steps(8); h = S(); H.klick(); H.steps(3); b1 = L('heute', 'bank'); q = S()
        ck('a click puts it down: the draft has it', q['zeile'].startswith('Steht.') and list(best()) == ['h:bank'] and weit(b1, b0) > 0.8 and 10 < abs((b1['az'] - b0['az'] + 540) % 360 - 180) < 25, kurz(b1, best(), q['zeile'], q['nein'], h['nein'], h['hand'], q['hand']))
        E('GBBEST.vorher(true)'); v0 = J("(r => [r.position.x, -r.position.z])(HEUTE.get('bank').root)"); E('GBBEST.vorher(false)'); v1 = J("(r => [r.position.x, -r.position.z])(HEUTE.get('bank').root)"); ck('„Vorher“ shows it where it stands today, „Nachher“ where the draft has it', math.dist(v0, w0) < 0.01 and math.dist(v1, w0) > 0.8, kurz(v0, v1))
        H.druck('Control+z', 6); ck('one Strg+Z: back', weit(L('heute', 'bank'), b0) < 0.001 and best() == {}, kurz(best())); an('heute', 'bank', 2.6, 0.4, 12); H.druck('Delete', 4); q = S(); ck('Entf: gone in this draft only', L('heute', 'bank') is None and best()['h:bank']['weg'] and q['zeile'] == 'Weiße Bank ist weg. Strg+Z holt es zurück.', kurz(q['zeile'], best())); H.druck('Control+z', 6); ck('… Strg+Z brings it back ', bool(L('heute', 'bank')) and best() == {})
        s0 = J("(a => (p => [p[0], p[1]])(typeof a.pos === 'function' ? a.pos() : a.pos))(KERN.acts().find(a => a.id === 'seat:garten:weisse-bank'))"); E(f"ZF.steh({s0[0]} + ({s0[0]} - {b0['x']}) * 0.7, {s0[1]} + ({s0[1]} - {b0['y']}) * 0.7, {b0['x']}, {b0['y']})"); H.steps(3); H.blick(b0['x'], b0['y'], 0.45); H.steps(14); q = S(); H.bild('bank_nah'); ck('close by sitting comes first', q['tafel'].startswith('Weiße Bank E ') and 'setzen' in q['tafel'] and 'Klick umstellen' in q['tafel'], kurz(q))
        # ---- a tree of today
        t0 = an('baum', 26, 7, 2.2, 22); q = S(); H.bild('baum'); ck('a tree of today: „umpflanzen“', q['tafel'] == 'Apfelbaum Klick umpflanzen Entf wegnehmen', kurz(q['tafel'], q['da'])); H.klick(); H.maus(200, 0); H.steps(14); q = S(); H.bild('baum_getragen'); h = q['hand']; H.klick(); H.steps(4); q = S(); t1 = L('baum', 26); ck('it stands where one looked, and once it is said how it is in reality', h and weit(t1, t0) > 1 and weit(t1, h) < 0.1 and q['zeile'] == 'Steht jetzt hier, in jedem Entwurf. In echt pflanzt man lieber einen jungen Baum.', kurz(h, t1, q['zeile'])); H.druck('Control+z', 6); ck('… Strg+Z: back', weit(L('baum', 26), t0) < 0.01)
        # ---- a house of today
        c0 = an('bestand', 'holzhaus', 6, 1.2, 8); frueh = S()['da']; H.steps(14); q = S(); H.bild('haus'); ck('a house speaks up later: „versetzen“', not frueh and q['tafel'] == 'Holzhaus Klick versetzen R drehen Entf wegnehmen', kurz(frueh, q['tafel'])); H.klick(); q = S(); ck('taken it stands where it stood, green', q['hand'] and q['hand']['lv'] < 2 and not q['nein'] and weit(q['hand'], c0) < 0.05, kurz(q['hand'], q['nein'])); H.maus(240, 0); H.steps(16); q = S(); H.bild('haus_getragen'); H.klick(); H.steps(4); c1 = L('bestand', 'holzhaus'); ck('… put down in this draft', weit(c1, c0) > 1 and list(best()) == ['holzhaus'], kurz(c0, c1, best())); H.druck('Control+z', 6); ck('… back with one step ', weit(L('bestand', 'holzhaus'), c0) < 0.01 and best() == {})
        # ---- the neighbours': as from above, put right for every draft
        d0 = an('heute', 'nb-tuerschuppen', 5.4, 1.2, 24); q = S(); H.klick(); H.maus(180, 0); H.steps(14); H.klick(); H.steps(4); z = S()['zeile']; d1 = L('heute', 'nb-tuerschuppen'); ck('a shed of the neighbours', 'Klick versetzen' in q['tafel'] and weit(d1, d0) > 0.5 and best() == {} and z.startswith('Steht jetzt hier, in jedem Entwurf.'), kurz(q['tafel'], z)); H.druck('Control+z', 6); ck('… back as well', weit(L('heute', 'nb-tuerschuppen'), d0) < 0.01)
        # ---- what a look costs where many things stand
        for wo, x, y in (('the yard at the workshop', -19, -30), ("the bungalow's terrace", 12.7, 2.8)):
            T = J(f"(() => {{ const T = []; for (let k = 0; k < 72; k++) {{ ZF.steh({x}, {y}, {x} + Math.sin(k * 0.0873), {y} + Math.cos(k * 0.0873), k % 3 ? -14 : -4); GAME.step(0.001); GGZUFUSS.S.da = null; const t = performance.now(); GGZUFUSS.meint(false); T.push(performance.now() - t); }} return T.sort((a, b) => a - b); }})()"); print('note ms of a look,', wo + ': median', round(T[36], 1), '95 %', round(T[68], 1), 'most', round(T[71], 1), flush=True); ck(f'a look round costs little: {wo}', T[36] < 8 and T[68] < 24, kurz([round(v, 1) for v in T[-6:]]))
        ck('… no error was caught   ', not S()['f'], S()['f'][:300]); pg.close()
        # ---- a phone
        ctx = b.new_context(service_workers='block', viewport={'width': 375, 'height': 629}, device_scale_factor=2, is_mobile=True, has_touch=True, user_agent=UA, locale='de-DE'); pg = ctx.new_page(); lib.preset(pg, 'schnell'); pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e))); lib.boot(pg, port, '?gg&modus=garten&lage=echt&bauphase=0&nogeo=1'); H = Hand(pg, 'g'); E, J, S = H.E, H.J, H.stand; F = Finger(pg); H.heute()
        tipp = lambda s: (lambda q: pg.touchscreen.tap(q['x'] + q['width'] / 2, q['y'] + q['height'] / 2))(pg.locator(s).first.bounding_box(timeout=8000)); E(f"ZF.steh({b0['x']} - 3, {b0['y']} + 1.2, {b0['x']}, {b0['y']}, -14)"); H.steps(6); q = J(f"ZF.pix({b0['x']}, {b0['y']}, 0.45)"); pg.touchscreen.tap(q[0], q[1]); H.steps(4); H.bild('bank'); s = S(); ck('a tap on the bench: the same plate with buttons', s['tafel'] == 'Weiße Bank Umstellen Drehen' and E("!!document.querySelector('.gg-zf-tafel button.bild[aria-label=Wegnehmen]')"), kurz(s['tafel']))
        tipp('.gg-zf-tafel [data-zf=nehmen]'); H.steps(4); F.an(230, 330)
        for i in range(1, 11): F.an(230 - 5 * i, 330 + 3 * i); H.steps(2)
        F.weg(); H.steps(6); H.bild('bank_getragen'); h = S()['hand']; tipp('.gg-zf-unten [data-zf=hin]'); H.steps(4); b1 = L('heute', 'bank'); ck('… it goes with the finger and stands there', h and weit(b1, h) < 0.1 and weit(b1, b0) > 0.3 and 'Der Pfeil oben' in S()['zeile'], kurz(h, b1, S()['zeile']))
        E('ZF.steh(1.5, -16, 1.4, 0.3, 0); GGZUFUSS.sage && 0'); H.steps(80); q = J('ZF.pix(1.4, 0.3, 1.4)'); pg.touchscreen.tap(q[0], q[1]); H.steps(4); H.bild('weit_weg'); z = S(); ck('a tap on something of today too far away is answered as well', 'Geh näher heran' in z['zeile'] or bool(z['tafel']) or J("GG.sel && GG.sel.art") == 'baum', kurz(z, J('GG.sel || null'))); ck('… no error was caught    ', not S()['f'], S()['f'][:300]); ctx.close()

    # ================================================================ the mouse free
    def frei():
        pg = laptop(False); H = Hand(pg, 'c'); E, J, S = H.E, H.J, H.stand; ok = H.garten(); ck('the garden, the mouse free', ok and not E('HUD.LOCK.on'))
        c = J("ZF.alle('Bauernstuhl')")[0]; ti = J("ZF.alle('Runder Tisch')")[0]; v = J(f"ZF.vor({c['x']}, {c['y']}, 3.4)"); E(f"ZF.steh({v[0]}, {v[1]}, {c['x']}, {c['y']}, -13)"); H.steps(3); q = J(f"ZF.pix({c['x']}, {c['y']}, 0.45)")
        pg.mouse.move(q[0] - 90, q[1] + 90); H.steps(2); pg.mouse.move(q[0], q[1], steps=4); H.steps(12); s = S(); H.bild('zeiger'); ck('the pointer rests on a chair: its line and what the mouse does', s['da'] and s['da']['id'] == c['id'] and s['tafel'].startswith('Bauernstuhl') and s['tafel'].endswith('Klick wählen') and 'Ziehen' not in s['tafel'], kurz(s)); y0 = J('GAME.P.yaw'); pg.mouse.down(); pg.mouse.move(q[0] - 60, q[1], steps=4); H.steps(2); pg.mouse.up(); H.steps(3); ck('pulled at without a click before: one looks round, the chair stays (Falko, 1.1.2027)', abs(J('GAME.P.yaw') - y0) > 3 and not S()['hand'] and not J('GG.sel') and weit(J(f"ZF.ding({c['id']})"), c) < 0.001, kurz(y0, J('GAME.P.yaw'))); E(f"GAME.P.yaw = {y0}"); H.steps(3); pg.mouse.move(q[0], q[1]); H.steps(12)
        pg.mouse.down(); pg.mouse.up(); H.steps(6); H.raf(3); H.steps(3); s = S(); K = J("(() => { const e = document.getElementById('ggamding'), r = e && !e.hidden && e.getBoundingClientRect(); return { sel: GG.sel, an: !!r, r: r && [r.left, r.top, r.right, r.bottom], eig: document.getElementById('ggeig').getClientRects().length }; })()"); H.bild('gewaehlt')
        ck('a click chooses it: the small bar stands beside it, no window of properties, the mouse is not caught', K['sel'] == {'art': 'bau', 'id': c['id']} and K['an'] and K['eig'] == 0 and not E('HUD.LOCK.on') and not s['tafel'] and abs((K['r'][0] + K['r'][2]) / 2 - q[0]) < 160 and abs((K['r'][1] + K['r'][3]) / 2 - q[1]) < 260, kurz(K, q))
        pg.click('#ggamding [data-ad=dreh]'); H.steps(3); d = J(f"ZF.ding({c['id']})"); ck('… it turns there', abs((d['az'] - c['az']) % 360 - 15) < 0.6, kurz(d['az'], c['az'])); H.druck('Control+z', 4)
        pg.mouse.move(q[0], q[1]); H.steps(3); pg.mouse.down(); W = []
        for i in range(1, 11): pg.mouse.move(q[0] - 24 * i, q[1] + 4 * i); H.steps(2); W.append(S()['hand'])
        H.steps(4); s = S(); H.bild('gezogen'); h = s['hand']; b0 = J(f"ZF.pix({h['x']}, {h['y']}, 0)") if h else None; pg.mouse.up(); H.steps(4); n = J(f"ZF.ding({c['id']})")
        ck('pulled it goes over the ground with the pointer; let go it stands there', h and s['zeile'] == 'Loslassen hinstellen Esc doch nicht' and abs(b0[0] - (q[0] - 240)) < 60 and weit(n, h) < 0.04 and weit(n, c) > 0.8, kurz(h, b0, n)); H.raf(2); H.steps(2); z = J('ZF.zeile()'); H.bild('losgelassen'); ck('the line that says so is one line and does not lie on the quick bar', 'Steht.' in S()['zeile'] and z['hoch'] < 60 and z['frei'], kurz(z)); H.druck('Control+z', 4); ck('… one step', weit(J(f"ZF.ding({c['id']})"), c) < 0.001)
        pg.mouse.move(q[0], q[1]); H.steps(12); lib.erst_klick(pg, q); H.steps(3); pg.mouse.down(); pg.mouse.move(q[0] + 120, q[1], steps=4); H.steps(3); da = bool(S()['hand']); pg.keyboard.press('Escape'); H.steps(10); pg.mouse.up(); H.steps(3); ck('Esc while it is pulled: back', da and not S()['hand'] and weit(J(f"ZF.ding({c['id']})"), c) < 0.001 and not E('HUD.open'))
        y = J('GAME.P.yaw'); w = J("(() => { const g = document.querySelector('#stage canvas').getBoundingClientRect(); return [g.left + g.width * 0.5, g.top + 130]; })()"); E('GG.waehle(null)'); H.steps(2); pg.mouse.move(w[0], w[1]); pg.mouse.down(); pg.mouse.move(w[0] + 80, w[1], steps=4); H.steps(2); pg.mouse.up(); H.steps(2); ck('pulled beside it the view turns as before', abs(J('GAME.P.yaw') - y) > 3 and not S()['hand'], kurz(y, J('GAME.P.yaw'))); ck('… no error was caught ', not S()['f'], S()['f'][:300]); pg.close()

    # ================================================================ a phone
    def handy():
        ctx = b.new_context(service_workers='block', viewport={'width': 375, 'height': 629}, device_scale_factor=2, is_mobile=True, has_touch=True, user_agent=UA, locale='de-DE'); pg = ctx.new_page(); lib.preset(pg, 'schnell'); pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)))
        lib.boot(pg, port, '?gg&modus=garten&lage=echt&bauphase=0&nogeo=1'); H = Hand(pg, 'd'); E, J, S = H.E, H.J, H.stand; F = Finger(pg); ck('a phone, only fingers, the garden', H.garten() and E('GGFINGER.an()'))
        tipp = lambda s: (lambda q: pg.touchscreen.tap(q['x'] + q['width'] / 2, q['y'] + q['height'] / 2))(pg.locator(s).first.bounding_box(timeout=8000))
        c = J("ZF.alle('Breiter Holzsessel')")[0]; v = J(f"ZF.vor({c['x']}, {c['y']}, 3.4)"); E(f"ZF.steh({v[0]}, {v[1]}, {c['x']}, {c['y']}, -14)"); H.steps(8); s = S(); ck('nobody is spoken to by itself', not s['da'] and not s['tafel'], kurz(s)); q = J(f"ZF.pix({c['x']}, {c['y']}, 0.45)"); pg.touchscreen.tap(q[0], q[1]); H.steps(4); s = S(); H.bild('getippt')
        B = J("[...document.querySelectorAll('.gg-zf-tafel button')].map(b => (r => [b.textContent || b.getAttribute('aria-label'), r.width, r.height, r.left >= 0 && r.right <= innerWidth])(b.getBoundingClientRect()))"); ck('a tap on a chair: a plate with buttons for a thumb', [x[0] for x in B] == ['Umstellen', 'Drehen', 'Wegnehmen'] and all(x[1] >= 44 and x[2] >= 44 and x[3] for x in B), kurz(B))
        tipp('.gg-zf-tafel [data-zf=dreh]'); H.steps(4); d = J(f"ZF.ding({c['id']})"); ck('„Drehen“ turns it', abs((d['az'] - c['az']) % 360 - 90) < 0.6, kurz(d['az'])); tipp('.gg-zf-tafel [data-zf=nehmen]'); H.steps(4); s = S(); g = J("[...document.querySelectorAll('.gg-zf-unten button')].map(b => (r => [b.textContent.trim(), Math.min(r.width, r.height), r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight])(b.getBoundingClientRect()))")
        ck('„Umstellen“: it stays where it stands; „Doch nicht“ and „Hinstellen“ large at the bottom, two round buttons turn it', s['hand'] and weit(s['hand'], c) < 0.002 and [x[0] for x in g] == ['', 'Doch nicht', 'Hinstellen', ''] and all(x[1] >= 44 and x[2] for x in g), kurz(s['hand'], g)); H.bild('in_der_hand')
        a = J(f"ZF.pix({s['hand']['x']}, {s['hand']['y']}, 0)"); F.an(250, 430)
        for i in range(1, 11): F.an(250 + 3 * i, 430 + 5.5 * i); H.steps(2)
        H.steps(5); s = S(); e = J(f"ZF.pix({s['hand']['x']}, {s['hand']['y']}, 0)"); H.bild('gezogen'); F.weg(); H.steps(2); ck('a finger anywhere on the picture: it goes with it and does not lie under it', abs((e[0] - a[0]) - 30) < 25 and abs((e[1] - a[1]) - 55) < 35 and math.hypot(e[0] - 280, e[1] - 485) > 40, kurz(a, e, s['hand'], s['nein']))
        az = s['hand']['az']; tipp('.gg-zf-unten [data-zf=rechts]'); H.steps(8); ck('a round button turns it', 8 < (S()['hand']['az'] - az) % 360 < 22, kurz(az, S()['hand']['az'])); p0, h0 = J("[GAME.P.x, GAME.P.y]"), S()['hand']; r = pg.locator('#joy').bounding_box()
        # (the circle is read by the page's own clockwork: it runs for a moment)
        F.an(r['x'] + r['width'] / 2, r['y'] + r['height'] / 2); F.an(r['x'] + r['width'] / 2, r['y'] + 8); E('window.FREEZE = false'); t0 = time.time()
        while time.time() - t0 < 25 and E(f"Math.hypot(GAME.P.x - {p0[0]}, GAME.P.y - {p0[1]})") < 0.7: pg.wait_for_timeout(150)
        E('window.FREEZE = true'); F.weg(); H.steps(8); p1, h1 = J("[GAME.P.x, GAME.P.y]"), S()['hand']; H.bild('gegangen'); ck('the circle goes on working: one walks, and it comes along', math.dist(p0, p1) > 0.5 and h1 and weit(h1, h0) > 0.3, kurz(p0, p1, h0, h1))
        tipp('.gg-zf-unten [data-zf=hin]'); H.steps(4); s = S(); n = J(f"ZF.ding({c['id']})"); H.bild('steht'); ck('„Hinstellen“: there it stands', not s['hand'] and weit(n, h1) < 0.05 and s['zeile'] == 'Steht. Der Pfeil oben nimmt es zurück.', kurz(s, n)); z = J('ZF.zeile()'); ck('… said in one line, not on the quick bar', z['hoch'] < 60 and z['frei'], kurz(z))
        v = J(f"ZF.vor({n['x']}, {n['y']}, 1.4)"); E(f"ZF.steh({v[0]}, {v[1]}, {n['x']}, {n['y']}, -24)"); H.steps(6); q = J(f"ZF.pix({n['x']}, {n['y']}, 0.5)"); pg.touchscreen.tap(q[0], q[1]); H.steps(4); B = J("[...document.querySelectorAll('.gg-zf-tafel button')].map(b => (r => [b.textContent || b.getAttribute('aria-label'), Math.round(r.top)])(b.getBoundingClientRect()))"); H.bild('nah'); ck('close by „Hinsetzen“ comes first, all in one row', B and B[0][0] == 'Hinsetzen' and len(B) == 4 and len({x[1] for x in B}) == 1, kurz(B)); k = J('GBAU.state.items.length'); tipp('.gg-zf-tafel [data-zf=weg]'); H.steps(4); ck('„Weg“: it is gone', J('GBAU.state.items.length') == k - 1 and 'ist weg' in S()['zeile'], S()['zeile'])
        bt = J("ZF.alle('Mondbeet')")[1]; v = J(f"ZF.vor({bt['x']}, {bt['y']}, 3)"); E(f"ZF.steh({v[0]}, {v[1]}, {bt['x']}, {bt['y']}, -24)"); H.steps(6); q = J(f"ZF.pix({bt['x']}, {bt['y']}, 0)"); pg.touchscreen.tap(q[0], q[1]); H.steps(4); s = S(); ck('a bed: „Form ändern“', 'Form ändern' in s['tafel'], kurz(s)); tipp('.gg-zf-tafel [data-zf=nehmen]')
        for _ in range(40):
            H.steps(3); time.sleep(0.02)
            if not E("!!document.body.dataset.ggFlug"): break
        H.steps(10); H.raf(3); H.steps(3); s = S(); H.bild('beet_von_oben'); ck('from above, with the way back', J('GAME.P.mode') == 'orbit' and s['heim'] == 'Zurück zu Fuß', kurz(s)); ck('… and nothing lies on that button', J("(() => { const r = document.querySelector('.gg-zf-heim').getBoundingClientRect(); return [0.04, 0.5, 0.96].every(k => { const e = document.elementFromPoint(r.left + r.width * k, r.top + r.height / 2); return !!e && !!e.closest('.gg-zf-heim'); }); })()")); w0 = v; tipp('.gg-zf-heim')
        for _ in range(40):
            H.steps(3); time.sleep(0.02)
            if not E("!!document.body.dataset.ggFlug"): break
        H.steps(3); ck('… to the very place', J('GAME.P.mode') == 'walk' and math.dist(J("[GAME.P.x, GAME.P.y]"), w0[:2]) < 0.05); s = S(); ck('… no error was caught  ', not s['f'], s['f'][:300]); ctx.close()

    # ================================================================ the general planner: an allotment garden, the same hand
    def planer():
        ctx = b.new_context(viewport={'width': 1280, 'height': 631}); lib.preset(ctx, 'schnell')
        ctx.route('**/*', lambda r: r.continue_() if 'localhost' in r.request.url or r.request.url.startswith(('data:', 'blob:')) else r.abort())
        pg = ctx.new_page(); pg.add_init_script(FANG); pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)))
        pg.goto(f'http://localhost:{port}/planer/garten.html?beispiel=schrebergarten&gg&novoegel', wait_until='commit')
        pg.wait_for_function("window.PAV_LOADED && window.GBAU && GBAU.on && window.GGZUFUSS && window.GB3D", timeout=240000)
        pg.evaluate("document.querySelectorAll('dialog[open]').forEach(d => d.close()); window.FREEZE = true; 0")
        H = Hand(pg, 'p'); E, J, S = H.E, H.J, H.stand; E(HELF)
        E("GG.ansicht('fuss'); 0")
        for _ in range(60):
            H.steps(3); time.sleep(0.02)
            if not E("!!document.body.dataset.ggFlug"): break
        E('GAME.setView3(false); 0'); H.steps(6); ck('in the general planner one stands in the garden, the mouse is caught', H.fange() and E("GAME.P.mode === 'walk'"))
        y0 = J('GAME.P.yaw'); H.maus(100, 0); y1 = J('GAME.P.yaw'); ck('the hand to the right looks to the right', 8 < y1 - y0 < 14, kurz(y0, y1))
        # a bench on the lawn, at the freest place of the garden
        bk = J("(() => { const B = GPLAN.site().boundary, frei = GGANSICHT.steht(), X = B.map(p => p[0]), Y = B.map(p => p[1]); let best = null; for (let x = Math.min(...X) + 2; x < Math.max(...X) - 2; x += 0.5) for (let y = Math.min(...Y) + 2; y < Math.max(...Y) - 2; y += 0.5) { let n = 0; for (let k = 0; k < 16; k++) for (const r of [1.5, 3, 4]) n += frei(x + Math.sin(k * Math.PI / 8) * r, y + Math.cos(k * Math.PI / 8) * r) ? 1 : 0; if (frei(x, y) && (!best || n > best[2])) best = [x, y, n]; } const id = GBAU.add('gartenbank', best[0], best[1], { az: 180 }); GG.waehle(null); return ZF.ding(id && id.id ? id.id : id); })()"); H.steps(6)
        v = J(f"ZF.vor({bk['x']}, {bk['y']}, 3)"); E(f"ZF.steh({v[0]}, {v[1]}, {bk['x']}, {bk['y']})"); H.steps(2); H.blick(bk['x'], bk['y'], 0.3); H.steps(10); q = S(); pg.wait_for_timeout(300); H.steps(2); H.bild('bank')
        ck('what one looks at says what it is and what a click does', q['da'] and q['da']['id'] == bk['id'] and 'Klick umstellen' in q['tafel'], kurz(q))
        H.klick(); H.maus(-200, 0); H.steps(8); pg.mouse.wheel(0, 100); H.steps(8); q = S(); H.bild('getragen'); H.klick(); H.steps(3); n = J(f"ZF.ding({bk['id']})")
        ck('a click takes it, the look carries it, the wheel turns it, a click puts it down', q['hand'] and weit(n, bk) > 0.5 and abs(abs((n['az'] - bk['az'] + 540) % 360 - 180) - 15) < 6 and S()['zeile'].startswith('Steht.'), kurz(bk, n, S()['zeile'])); H.steps(70)
        # it never lands over the boundary, however far one looks
        H.blick(n['x'], n['y'], 0.3); H.steps(8); H.klick(); g = J("GPLAN.site().boundary")[0]; H.blick(g[0], g[1], 0.2); H.steps(20); q = S(); H.bild('grenze'); H.klick(); H.steps(3)
        ck('over the boundary it does not go', E(f"(i => GBFORM.drin(GPLAN.site().boundary, i.x, i.y))(GBAU.state.items.find(q => q.id === {bk['id']}))"), kurz(q)); H.druck('q', 4)
        # V66: what stands there today, a tree and the hut (what a garden on the map has by itself)
        L = lambda art, i: J(f"(e => e && ({{ x: e.x, y: e.y, name: e.name }}))(GGFUSSHEUTE.eintrag({{ art: '{art}', id: {json.dumps(i)} }}))")
        def an(art, i, d, z, warte):
            q = L(art, i); v = J(f"ZF.vor({q['x']}, {q['y']}, {d})")
            if v: E(f"ZF.steh({v[0]}, {v[1]}, {q['x']}, {q['y']})"); H.steps(2); H.blick(q['x'], q['y'], z); H.steps(warte)
            return q
        T = J("(() => { const B = GPLAN.site().boundary, L = GGBEST.baeume({ kasten: [Math.min(...B.map(p => p[0])), Math.max(...B.map(p => p[0])), Math.min(...B.map(p => p[1])), Math.max(...B.map(p => p[1]))] }); return L.filter(b => !b.weg && !b.fehlt && b.h > 2 && GBFORM.drin(B, b.x, b.y)).map(b => b.idx); })()"); print('note trees of today in this garden', len(T), flush=True)
        ok = None
        for i in T[:4]:
            t0 = an('baum', i, 4.5, 1.2, 24); q = S(); H.bild('heute_baum')
            if q['da'] and q['da']['art'] == 'baum' and q['da']['id'] == i: ok = i; break
        ck('a tree of today is offered: „umpflanzen“', ok is not None and 'Klick umpflanzen' in q['tafel'], kurz(q['tafel'], T[:4]))
        if ok is not None: H.klick(); H.maus(160, 0); H.steps(14); h = S()['hand']; H.klick(); H.steps(4); t1 = L('baum', ok); z = S()['zeile']; H.druck('Control+z', 6); ck('… it goes where one looks, and back with Strg+Z', h and weit(t1, t0) > 0.5 and z.startswith('Steht jetzt hier') and weit(L('baum', ok), t0) < 0.01, kurz(t0, h, t1, z))
        K = J("GBBEST.dinge({}).filter(d => d.art === 'haus' && !d.nachbar).map(d => d.key.slice(2))"); c0 = an('heute', K[0], 5, 1.2, 30) if K else None; q = S(); H.bild('heute_haus'); ck('the hut that stands there today: „versetzen“', bool(K) and 'Klick versetzen' in q['tafel'], kurz(K, c0, q['tafel']))
        if K and q['da']: H.klick(); H.maus(200, 0); H.steps(18); h = S()['hand']; H.bild('heute_haus_getragen'); H.klick(); H.steps(4); c1 = L('heute', K[0]); z = S()['zeile']; H.druck('Control+z', 6); ck('… it stands elsewhere in this draft, and is back with Strg+Z', h and (weit(c1, c0) > 0.5 or 'Da steht' in S()['zeile'] or bool(S()['nein'])) and weit(L('heute', K[0]), c0) < 0.05, kurz(c0, h, c1, z))
        s = S(); ck('… no error was caught', not s['f'], s['f'][:300]); ctx.close()

    for name, fn in (('gefangen', gefangen), ('eng', eng), ('treffen', treffen), ('heute', heute), ('frei', frei), ('handy', handy), ('planer', planer)): teil(name, fn)
    ck.errors(errs)
    ck.done()
