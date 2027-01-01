# The clips of „So geht's“ that show hands at work (docs/planer/zeigen.md; the others are cut out of the product film): the planner itself, used with a real pointer, drawn picture by picture on
# GitHub's machines. No test. An invented plot only (viz3/planer/beispiele/), with one of the gardens everybody gets with a click.
#   film_zeigen:<clip>              all of its pictures → out/film_zeigen/<clip>/0001.jpg … (1920 × 1080, 25 a second), put together there where ffmpeg is at hand, else by tools/planer/zeigen_schneiden.py
#   film_zeigen:<clip>/<n>          only every n-th picture: to see quickly whether it goes as meant
#   film_zeigen:probe[/<garden>,…]  stills of gardens, and what stands where in them
#   bash viz3/planer/bauen.sh viz3/dist/planer && python3 viz3/test/run.py --serve film_zeigen:umsehen/10
import json, math, os, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
OUT = lib.out('film_zeigen'); T0 = time.time(); W, H = 1280, 720; PORT = sys.argv[1]
def sag(*a): print(f'[{time.time() - T0:4.0f} s]', *a, flush=True)
ZUFALL = "(() => { let a = 20270101; Math.random = () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; })()"
# what is drawn over the page: the pointer (the browser's own is on no picture), a trackpad with its fingers, the arrow keys. Nothing of it takes a click
HAND = """(() => { const e = document.createElement('div'); e.id = 'zg'; e.style.cssText = 'position:fixed;inset:0;z-index:2147483647;pointer-events:none;overflow:hidden';
  e.innerHTML = `<svg width="100%" height="100%" style="position:absolute;inset:0"><defs><filter id="zgs" x="-50%" y="-50%" width="200%" height="200%"><feDropShadow dx="0" dy="2" stdDeviation="2.2" flood-opacity=".42"/></filter></defs>
    <g id="zg-pad" opacity="0" filter="url(#zgs)"><rect x="0" y="0" width="290" height="186" rx="20" fill="#1e1f1b" fill-opacity=".86" stroke="#fffaf0" stroke-opacity=".7" stroke-width="2.4"/><g id="zg-finger"></g></g>
    <g id="zg-tasten" opacity="0" filter="url(#zgs)"></g>
    <g id="zg-maus" opacity="0"><circle id="zg-ring" r="0" fill="none" stroke="#f2b04c" stroke-width="4"/><circle id="zg-punkt" r="0" fill="#f2b04c" fill-opacity=".34"/><path filter="url(#zgs)" d="M0 0 0 33 8.500 25.500 14 38.500 20 36 14.500 23.500 26 23.500Z" fill="#fff" stroke="#1e1f1b" stroke-width="2.200" stroke-linejoin="round"/></g></svg>`;
  document.documentElement.append(e); const q = s => e.querySelector(s);
  const TASTE = (x, y, w, p, an) => `<g transform="translate(${x} ${y})"><rect width="${w}" height="${w}" rx="13" fill="${an ? '#f2b04c' : '#1e1f1b'}" fill-opacity="${an ? 1 : .86}" stroke="#fffaf0" stroke-opacity=".7" stroke-width="2.4"/><path d="${p}" transform="translate(${w / 2} ${w / 2}) scale(1.35)" fill="none" stroke="${an ? '#1e1f1b' : '#fffaf0'}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></g>`;
  window.ZG = (m) => {
    q('#zg-maus').setAttribute('opacity', m.maus); q('#zg-maus').setAttribute('transform', `translate(${m.x} ${m.y})`); q('#zg-punkt').setAttribute('r', m.druck ? 24 : 0);
    q('#zg-ring').setAttribute('r', m.klick ? 12 + 30 * m.klick : 0); q('#zg-ring').setAttribute('opacity', m.klick ? 1 - m.klick : 0);
    q('#zg-pad').setAttribute('opacity', m.pad); q('#zg-pad').setAttribute('transform', `translate(${innerWidth - 334} ${innerHeight - 262})`);
    q('#zg-finger').innerHTML = m.finger.map(([x, y]) => `<circle cx="${145 + x}" cy="${93 + y}" r="17" fill="#f2b04c" stroke="#fffaf0" stroke-width="3"/>`).join('');
    q('#zg-tasten').setAttribute('opacity', m.tasten); q('#zg-tasten').setAttribute('transform', `translate(${innerWidth - 268} ${innerHeight - 230})`);
    q('#zg-tasten').innerHTML = TASTE(70, 0, 64, 'M0 9V-9M-7-2 0-9 7-2', m.an === 'hoch') + TASTE(0, 70, 64, 'M9 0H-9M-2-7-9 0-2 7', m.an === 'links') + TASTE(70, 70, 64, 'M0-9V9M-7 2 0 9 7 2', m.an === 'runter') + TASTE(140, 70, 64, 'M-9 0H9M2-7 9 0 2 7', m.an === 'rechts'); }; })()"""
PIX = "([x, y, z]) => { const c = GAME.cam; c.updateMatrixWorld(); const v = c.position.clone().set(x, (KERN.ground(x, y) || 0) + z, -y).project(c), r = document.querySelector('#stage canvas').getBoundingClientRect(); return [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height]; }"
sanft = lambda k: (lambda k: k * k * k * (k * (6 * k - 15) + 10))(max(0.0, min(1.0, k)))


class Dreh:
    """one clip: what the hands do, a picture after every twenty-fifth of a second"""
    def __init__(self, b, name, jedes=1, garten='rosengarten', tier='hoch'):
        self.name, self.jedes, self.n, self.taste = name, jedes, 0, None; self.ordner = os.path.join(OUT, name); os.makedirs(self.ordner, exist_ok=True)
        self.Z = dict(maus=0, x=W * 0.72, y=H * 0.6, druck=False, klick=0, pad=0, finger=[], tasten=0, an=''); self.ring = 0; self.spur = []
        c = b.new_context(viewport={'width': W, 'height': H}, device_scale_factor=1.5, locale='de-DE', timezone_id='Europe/Berlin', service_workers='block'); c.route('**/*', lambda r: r.continue_() if 'localhost' in r.request.url or r.request.url.startswith(('data:', 'blob:')) else r.abort())
        c.add_init_script("Object.defineProperty(navigator, 'webdriver', { get: () => false }); try { localStorage.setItem('gp-beispiel-eben-tier', '%s'); localStorage.setItem('pav-tier', '%s'); } catch (e) {}" % (tier, tier)); c.add_init_script(ZUFALL)
        self.pg = pg = c.new_page(); self.E = pg.evaluate; pg.set_default_timeout(180000); pg.on('pageerror', lambda e: sag('PAGEERR', str(e)[:300]))
        pg.goto(f'http://localhost:{PORT}/planer/garten.html?beispiel=eben', wait_until='load'); pg.wait_for_function("window.PAV_LOADED && window.GG && GG.on && window.ENTEIN", timeout=600000); pg.wait_for_timeout(3000); self.E("document.querySelector('#gpankunft [data-an=selbst]')?.click(); 0")
        sag('garden open', self.E("JSON.stringify([GAME.RENDER.tier, SITE.garden.length])"))
        if garten: self.lege(garten)
        self.E("(() => { try { GGSONNE.jahreszeit('sommer'); } catch (e) {} WETTER.preset('sonnig'); WETTER.snap(); CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + 16 * 60 + 20; DN.update(true); })()"); self.E("window.FREEZE = true; 0"); self.steh(40)
        self.E(HAND)
        # (what slides and fades does so between two pictures)
        pg.add_style_tag(content='*, *::before, *::after { transition-duration: .01s !important; transition-delay: 0s !important; animation-duration: .01s !important } .gg-toast, #toast { visibility: hidden !important }')
    def lege(self, id):
        self.E("async id => { await ENTEIN.zeige(id); }", id)
        try: self.pg.wait_for_function("!GGIDEEN.laeuft && !ENTEIN.stand.wird && ENTEIN.stand.gezeigt && GBAU.state.items.length > 5 && !(window.GB3D && GB3D.steigt())", timeout=400000, polling=400)
        except Exception as e: sag('note the garden does not stand', str(e)[:120])
        self.E("window.GBSTAUDE && GBSTAUDE.fertig && GBSTAUDE.fertig(); 0"); self.pg.wait_for_timeout(1500); sag('garden', id, self.E('GBAU.state.items.length'))
    def steh(self, n=1, dt=0.04): self.E("([n, dt]) => { for (let i = 0; i < n; i++) GAME.step(dt); }", [n, dt])
    def blick(self, tgt, r, az, el):
        """the bird's view as it begins: where it looks, from how far, from which side"""
        self.E("([t, r, az, el]) => { P.tgt = [t[0], t[1], (KERN.ground(t[0], t[1]) || 0) + 0.6]; P.r = r; P.az = az; P.el = el; }", [tgt, r, az, el]); self.steh(6)
    def pix(self, x, y, z=0.3): return self.E(PIX, [x, y, z])
    def bild(self):
        """what has been done becomes a picture"""
        self.steh(); self.Z['klick'] = self.ring / 11 if self.ring else 0; self.ring = (self.ring + 1) % 12 if self.ring else 0; self.E('z => ZG(z)', self.Z); self.n += 1
        self.spur.append([round(self.Z['x'], 1), round(self.Z['y'], 1)])
        if (self.n - 1) % self.jedes == 0: self.pg.screenshot(path=os.path.join(self.ordner, f'{self.n:04d}.jpg'), type='jpeg', quality=93, timeout=180000)
        if self.n % 25 == 0: sag(self.name, self.n)
    def warte(self, n):
        for _ in range(n): self.bild()
    def geh(self, x, y, n):
        """the pointer goes there in n pictures, as a hand moves: soft at both ends"""
        a, b = self.Z['x'], self.Z['y']
        for i in range(1, n + 1): k = sanft(i / n); self.Z.update(x=a + (x - a) * k, y=b + (y - b) * k); self.pg.mouse.move(self.Z['x'], self.Z['y']); self.bild()
    def zeig(self, was='maus', an=True, n=6, bild=True):
        for i in range(1, n + 1):
            self.Z[was] = round(sanft(i / n) if an else 1 - sanft(i / n), 3)
            if bild: self.bild()
    def ab(self): self.Z['druck'] = True; self.pg.mouse.down()
    def los(self): self.Z['druck'] = False; self.pg.mouse.up()
    def klick(self, n=4): self.ab(); self.ring = 1; self.warte(n); self.los(); self.warte(3)
    def pad(self, dx, dy, n, weg):
        """two fingers on the trackpad: the wheel of every picture, and the two dots that go along; weg: how far they go over it"""
        for i in range(1, n + 1):
            k = sanft(i / n); d = (sanft(i / n) - sanft((i - 1) / n)) * n; self.Z['finger'] = [[-22 - dx * weg / 2 + dx * weg * k, -4 - dy * weg / 2 + dy * weg * k], [22 - dx * weg / 2 + dx * weg * k, 6 - dy * weg / 2 + dy * weg * k]]
            self.pg.mouse.wheel(round(-dx * 11 * d, 2), round(-dy * 11 * d, 2)); self.bild()
    def fertig(self): json.dump(self.spur, open(os.path.join(self.ordner, 'spur.json'), 'w')); sag(self.name, 'done,', self.n, 'pictures'); self.pg.context.close()


def probe(b, L):
    """stills of whole gardens from four sides, and what stands where"""
    for g in L:
        D = Dreh(b, 'probe_' + g, garten=g); P = D.E("(() => { const X = SITE.garden.map(p => p[0]), Y = SITE.garden.map(p => p[1]); return [Math.min(...X), Math.max(...X), Math.min(...Y), Math.max(...Y)]; })()"); mx, my, w = (P[0] + P[1]) / 2, (P[2] + P[3]) / 2, max(P[1] - P[0], P[3] - P[2])
        print('   ', g, json.dumps(P), D.E("JSON.stringify(GBAU.state.items.map(i => [i.id, i.typ, +i.x.toFixed(1), +i.y.toFixed(1), Math.round(i.az || 0)]))"), flush=True)
        D.E("GG.bibliothek.zu && GG.bibliothek.zu(); 0")
        for i, (r, az, el) in enumerate([(w * 1.25, 200, 38), (w * 1.25, 20, 38), (w * 0.8, 290, 30), (w * 0.8, 110, 30), (w * 1.3, 180, 75)]): D.blick([mx, my], r, az, el); D.pg.screenshot(path=os.path.join(OUT, f'probe_{g}_{i}.jpg'), type='jpeg', quality=88, timeout=180000); print('   ', g, i, D.E("JSON.stringify([P.az, P.el, P.r, P.tgt])"), flush=True)
        D.pg.context.close()


SZENEN = {}
def main():
    teil, _, rest = (sys.argv[2] if len(sys.argv) > 2 else 'probe').partition('/')
    with lib.browser() as b:
        if teil == 'probe': probe(b, [q for q in (rest or 'rosengarten,naturgarten').split(',')])
        else: SZENEN[teil](b, int(rest or 1))


if __name__ == '__main__': main()
