# The clips of „So geht's“ that show hands at work (docs/planer/zeigen.md; the others are cut out of the product film): the planner itself, used with a real pointer, drawn picture by picture on
# GitHub's machines. No test. An invented plot only (viz3/planer/beispiele/), with one of the gardens everybody gets with a click.
#   film_zeigen:<clip>              all of its pictures → out/film_zeigen/<clip>/0001.jpg … (1920 × 1080, 25 a second), put together there where ffmpeg is at hand, else by tools/planer/zeigen_schneiden.py
#   film_zeigen:<clip>/<n>          only every n-th picture: to see quickly whether it goes as meant
#   film_zeigen:probe[/<garden>,…]  stills of gardens, and what stands where in them
#   OHNE=1 … film_zeigen:<clip>/12   the garden itself is not drawn: does every click find its button? In two minutes, without a graphics card
#   bash viz3/planer/bauen.sh viz3/dist/planer && python3 viz3/test/run.py --serve film_zeigen:umsehen/10
import ast, base64, http.server, json, math, os, sys, threading, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
OUT = lib.out('film_zeigen'); T0 = time.time(); W, H = 1280, 720; PORT = sys.argv[1]
def sag(*a): print(f'[{time.time() - T0:4.0f} s]', *a, flush=True)
ZUFALL = "(() => { let a = 20270101; Math.random = () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; })()"
# what is drawn over the page: the pointer (the browser's own is on no picture), a trackpad with its fingers, the arrow keys. Nothing of it takes a click
HAND = """(() => { const e = document.createElement('div'); e.id = 'zg'; e.style.cssText = 'position:fixed;inset:0;z-index:2147483647;pointer-events:none;overflow:hidden';
  e.innerHTML = `<svg width="100%" height="100%" style="position:absolute;inset:0"><defs><filter id="zgs" x="-50%" y="-50%" width="200%" height="200%"><feDropShadow dx="0" dy="2" stdDeviation="2.2" flood-opacity=".42"/></filter></defs>
    <g id="zg-pad" opacity="0" filter="url(#zgs)"><rect x="0" y="0" width="290" height="186" rx="20" fill="#1e1f1b" fill-opacity=".86" stroke="#fffaf0" stroke-opacity=".7" stroke-width="2.4"/><path id="zg-pfeil" fill="none" stroke="#fffaf0" stroke-opacity=".55" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><g id="zg-finger"></g></g>
    <g id="zg-tasten" opacity="0" filter="url(#zgs)"></g><g id="zg-chip" opacity="0" filter="url(#zgs)"></g>
    <g id="zg-maus" opacity="0"><circle id="zg-ring" r="0" fill="none" stroke="#f2b04c" stroke-width="4"/><circle id="zg-punkt" r="0" fill="#f2b04c" fill-opacity=".34"/><path filter="url(#zgs)" d="M0 0 0 33 8.500 25.500 14 38.500 20 36 14.500 23.500 26 23.500Z" fill="#fff" stroke="#1e1f1b" stroke-width="2.200" stroke-linejoin="round"/></g></svg>`;
  document.documentElement.append(e); const q = s => e.querySelector(s);
  const TASTE = (x, y, w, p, an) => `<g transform="translate(${x} ${y})"><rect width="${w}" height="${w}" rx="13" fill="${an ? '#f2b04c' : '#1e1f1b'}" fill-opacity="${an ? 1 : .86}" stroke="#fffaf0" stroke-opacity=".7" stroke-width="2.4"/><path d="${p}" transform="translate(${w / 2} ${w / 2}) scale(1.35)" fill="none" stroke="${an ? '#1e1f1b' : '#fffaf0'}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></g>`;
  window.ZG = (m) => {
    q('#zg-maus').setAttribute('opacity', m.maus); q('#zg-maus').setAttribute('transform', `translate(${m.x} ${m.y})`); q('#zg-punkt').setAttribute('r', m.druck ? 24 : 0);
    q('#zg-ring').setAttribute('r', m.klick ? 12 + 30 * m.klick : 0); q('#zg-ring').setAttribute('opacity', m.klick ? 1 - m.klick : 0);
    q('#zg-pad').setAttribute('opacity', m.pad); q('#zg-pad').setAttribute('transform', `translate(${innerWidth - 334} ${innerHeight - 262})`);
    q('#zg-pfeil').setAttribute('d', m.pfeil === 'quer' ? 'M26 82 15 93 26 104M264 82 275 93 264 104' : m.pfeil === 'hoch' ? 'M134 24 145 13 156 24M134 162 145 173 156 162' : 'M0 0');
    q('#zg-finger').innerHTML = m.finger.map(([x, y]) => `<circle cx="${145 + x}" cy="${93 + y}" r="17" fill="#f2b04c" stroke="#fffaf0" stroke-width="3"/>`).join('');
    q('#zg-tasten').setAttribute('opacity', m.tasten); q('#zg-tasten').setAttribute('transform', `translate(${innerWidth - 268} ${innerHeight - 230})`);
    q('#zg-tasten').innerHTML = TASTE(70, 0, 64, 'M0 9V-9M-7-2 0-9 7-2', m.an === 'hoch') + TASTE(0, 70, 64, 'M9 0H-9M-2-7-9 0-2 7', m.an === 'links') + TASTE(70, 70, 64, 'M0-9V9M-7 2 0 9 7 2', m.an === 'runter') + TASTE(140, 70, 64, 'M-9 0H9M2-7 9 0 2 7', m.an === 'rechts'); };
  // two keys pressed together
  const chip = ZG; window.ZG = m => { chip(m); const c = q('#zg-chip'); c.setAttribute('opacity', m.chip || 0); if (!m.chip) return; c.setAttribute('transform', `translate(${m.cx - 82} ${m.cy - 30})`);
    c.innerHTML = [[0, 94, 'Strg'], [104, 60, 'V']].map(([x, w, t]) => `<rect x="${x}" width="${w}" height="60" rx="13" fill="${m.chipan ? '#f2b04c' : '#1e1f1b'}" fill-opacity="${m.chipan ? 1 : .9}" stroke="#fffaf0" stroke-opacity=".7" stroke-width="2.4"/><text x="${x + w / 2}" y="39" text-anchor="middle" font-family="sans-serif" font-weight="600" font-size="25" fill="${m.chipan ? '#1e1f1b' : '#fffaf0'}">${t}</text>`).join(''); };
  // (a <dialog> lies above every page: then the hand has to come up there, too)
  ZG.oben = () => { e.popover = 'manual'; Object.assign(e.style, { width: '100vw', height: '100vh', margin: 0, padding: 0, border: 0, background: 'none' }); e.showPopover(); }; })()"""
PIX = "([x, y, z]) => { const c = GAME.cam; c.updateMatrixWorld(); const v = c.position.clone().set(x, (KERN.ground(x, y) || 0) + z, -y).project(c), r = document.querySelector('#stage canvas').getBoundingClientRect(); return [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height]; }"
sanft = lambda k: (lambda k: k * k * k * (k * (6 * k - 15) + 10))(max(0.0, min(1.0, k)))


class Dreh:
    """one clip: what the hands do, a picture after every twenty-fifth of a second"""
    def __init__(self, b, name, jedes=1, garten='rosengarten', tier=os.environ.get('TIER', 'hoch'), regal=False, vorher=''):
        self.name, self.jedes, self.n, self.vor = name, jedes, 0, 0; self.ordner = os.path.join(OUT, name); os.makedirs(self.ordner, exist_ok=True)
        self.Z = dict(maus=0, x=W * 0.72, y=H * 0.6, druck=False, klick=0, pad=0, finger=[], tasten=0, an='', pfeil='', chip=0, cx=0, cy=0, chipan=False); self.ring = 0; self.spur = []
        c = b.new_context(viewport={'width': W, 'height': H}, device_scale_factor=1.5, locale='de-DE', timezone_id='Europe/Berlin', service_workers='block', bypass_csp=bool(vorher), permissions=['clipboard-read', 'clipboard-write']); c.route('**/*', lambda r: r.continue_() if 'localhost' in r.request.url or r.request.url.startswith(('data:', 'blob:')) else r.abort())
        c.add_init_script("Object.defineProperty(navigator, 'webdriver', { get: () => false }); try { localStorage.setItem('gp-beispiel-eben-tier', '%s'); localStorage.setItem('pav-tier', '%s'); } catch (e) {}" % (tier, tier)); c.add_init_script(ZUFALL + vorher)
        self.pg = pg = c.new_page(); self.E = pg.evaluate; pg.set_default_timeout(180000); pg.on('pageerror', lambda e: sag('PAGEERR', str(e)[:300]))
        wo = f'http://localhost:{PORT}/planer/garten.html?beispiel=eben'
        if regal:  # (opened from the first page it lies on the shelf of „Meine Gärten“, and only such a one can be shared)
            pg.goto(f'http://localhost:{PORT}/planer/', wait_until='load'); pg.click('.gp-beispiel[data-b=eben] .gp-auf', timeout=60000); pg.wait_for_url('**/garten.html?g=*', timeout=60000); wo = pg.url
            pg.evaluate("t => localStorage.setItem('gp-' + new URLSearchParams(location.search).get('g') + '-tier', t)", tier); pg.goto('about:blank')
        pg.goto(wo, wait_until='load'); pg.wait_for_function("window.PAV_LOADED && window.GG && GG.on && window.ENTEIN", timeout=600000); pg.wait_for_timeout(3000); self.E("document.querySelector('#gpankunft [data-an=selbst]')?.click(); 0")
        sag('garden open', self.E("JSON.stringify([GAME.RENDER.tier, SITE.garden.length])"))
        if os.environ.get('OHNE'): self.E("(() => { const g = GAME.R.getContext(); for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) g[k] = () => {}; })()")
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
    def steh(self, n=1):
        """n steps of the program's time (a fortieth of a second each), and the picture drawn: with FREEZE nothing draws by itself, and nobody walks by himself either (self.vor)"""
        self.E("([n, v]) => { for (let i = 0; i < n; i++) GAME.step(0.025, v); GAME.shot(); }", [n, self.vor])
    def blick(self, tgt, r, az, el):
        """the bird's view as it begins: where it looks, from how far, from which side"""
        self.E("([t, r, az, el]) => GAME.orbit(az, el, r, [t[0], t[1], (KERN.ground(t[0], t[1]) || 0) + 0.6])", [tgt, r, az, el]); self.steh(8)
    def pix(self, x, y, z=0.3): return self.E(PIX, [x, y, z])
    def bild(self):
        """what has been done becomes a picture"""
        self.steh(int((self.n + 1) * 1.6) - int(self.n * 1.6)); self.Z['klick'] = self.ring / 11 if self.ring else 0; self.ring = (self.ring + 1) % 12 if self.ring else 0; self.E('z => ZG(z)', self.Z); self.n += 1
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
    def klick(self, n=3):
        """pressed for a moment, as it looks; the click itself at once (between two pictures a window may draw itself anew, and a button that is another one by then hears nothing)"""
        self.Z['druck'] = True; self.ring = 1; self.warte(n); self.pg.mouse.down(); self.pg.mouse.up(); self.Z['druck'] = False; self.warte(3)
    def pad(self, dx, dy, n, weg):
        """two fingers on the trackpad: the wheel of every picture, and the two dots that go along; weg: how far they go over it"""
        for i in range(1, n + 1):
            k = sanft(i / n); d = (sanft(i / n) - sanft((i - 1) / n)) * n; self.Z['finger'] = [[-22 - dx * weg / 2 + dx * weg * k, -4 - dy * weg / 2 + dy * weg * k], [22 - dx * weg / 2 + dx * weg * k, 6 - dy * weg / 2 + dy * weg * k]]
            self.pg.mouse.wheel(round(-dx * 11 * d, 2), round(-dy * 11 * d, 2)); self.bild()
    def hin(self, x, y): self.Z.update(x=x, y=y, maus=1); self.pg.mouse.move(x, y)
    def marke(self, was): sag(self.name, 'from picture', self.n + 1, was)  # (what is where: for the table of zeigen_schneiden.py)
    def mitte(self, wahl): r = self.pg.locator(wahl).first.bounding_box(); return r['x'] + r['width'] / 2, r['y'] + r['height'] / 2
    def karte(self, *namen):
        """the first card of the open shelf with one of these names, all of it in sight"""
        L = self.E("() => [...document.querySelectorAll('#ggbib .gg-card, #ggbib .gg-gr')].filter(e => e.getBoundingClientRect().width > 20).map(e => { const r = e.getBoundingClientRect(); return [e.innerText.replace(/\\s+/g, ' ').trim(), r.left + r.width / 2, r.top + r.height / 2, r.bottom]; })"); print('    shelf:', [q[0][:24] for q in L][:14], flush=True)
        for n in namen:
            for t, x, y, u in L:
                if t.startswith(n) and u < H - 20: return x, y
        return L[0][1], L[0][2]
    def knopf(self): return self.E('GGGRIFF.S.knopf')
    def kreuz(self): return self.E('GGGRIFF.S.kreuz') or self.E('GGGRIFF.S.knopf') or [self.Z['x'], self.Z['y']]
    def bogen(self, m, r, a0, da, n):
        """round a middle, as the knob goes round its ring (seen from the side it is an ellipse: the knob follows the direction, not the pointer)"""
        for i in range(1, n + 1): w = a0 + da * sanft(i / n); self.Z.update(x=m[0] + r * 1.18 * math.cos(w), y=m[1] + r * 0.82 * math.sin(w)); self.pg.mouse.move(self.Z['x'], self.Z['y']); self.bild()
    def bibliothek(self, auf):
        if self.E("!document.getElementById('ggbib').classList.contains('zu')") != auf: self.pg.click('#ggbib [data-bib=zu]' if not auf else 'button:has-text("Bibliothek")'); self.pg.wait_for_timeout(500)
    def fertig(self): json.dump(self.spur, open(os.path.join(self.ordner, 'spur.json'), 'w')); sag(self.name, 'done,', self.n, 'pictures'); self.pg.context.close()


def probe(b, L):
    """stills of whole gardens from four sides, and what stands where"""
    for g in L:
        D = Dreh(b, 'probe_' + g, garten=g); P = D.E("(() => { const X = SITE.garden.map(p => p[0]), Y = SITE.garden.map(p => p[1]); return [Math.min(...X), Math.max(...X), Math.min(...Y), Math.max(...Y)]; })()"); mx, my, w = (P[0] + P[1]) / 2, (P[2] + P[3]) / 2, max(P[1] - P[0], P[3] - P[2])
        print('   ', g, json.dumps(P), D.E("JSON.stringify(GBAU.state.items.map(i => [i.id, i.typ, +i.x.toFixed(1), +i.y.toFixed(1), Math.round(i.az || 0)]))"), flush=True)
        D.E("GG.bibliothek.zu && GG.bibliothek.zu(); 0")
        for i, (r, az, el) in enumerate([(w * 1.25, 200, 38), (w * 1.25, 20, 38), (w * 0.8, 290, 30), (w * 0.8, 110, 30), (w * 1.3, 180, 75)]): D.blick([mx, my], r, az, el); D.pg.screenshot(path=os.path.join(OUT, f'probe_{g}_{i}.jpg'), type='jpeg', quality=88, timeout=180000); print('   ', g, i, D.E("JSON.stringify([GAME.P.az, GAME.P.el, GAME.P.r, GAME.P.tgt])"), flush=True)
        D.pg.context.close()


# ---------------- the clips ----------------
def umsehen(b, j):
    """dragging turns the view; on a trackpad two fingers sideways turn it too, up and down bring it nearer"""
    D = Dreh(b, 'umsehen', j); D.bibliothek(False); D.blick([0, -1.5], 25, 168, 36); D.hin(560, 420); D.warte(6)
    D.ab(); D.warte(3); D.geh(840, 388, 44); D.warte(2); D.los(); D.warte(7)
    D.Z['finger'] = [[53, -4], [97, 6]]; D.Z['pfeil'] = 'quer'; D.zeig('pad', True, 6); D.pad(-1, 0, 36, 150); D.warte(5); D.Z['finger'] = [[-22, -46], [22, -36]]; D.Z['pfeil'] = 'hoch'; D.warte(3); D.pad(0, 1, 32, 84); D.warte(9); D.fertig()


def umstellen(b, j):
    """a click chooses the bench, dragging moves it, the round knob turns it; what is large hangs on its cross"""
    D = Dreh(b, 'umstellen', j); D.bibliothek(False); E = D.E
    E("(() => { GBAU.add('gartenbank', -3.9, -2.9, { az: 90, genau: true, o: {} }); GBAU.add('pergola', 2.1, -1.5, { az: 90, genau: true, o: {} }); GBAU.select(null); })()"); D.pg.wait_for_timeout(1500); D.steh(80); D.blick([0.7, 0.3], 15.5, 200, 38)
    D.hin(560, 560); D.warte(4); D.geh(*D.pix(-3.9, -2.9, 0.4), 15); D.klick(); D.warte(6); D.ab(); D.geh(*D.pix(-3.4, 1.9, 0.4), 34); D.los(); D.warte(5)
    k, m = D.knopf(), D.pix(-3.4, 1.9, 0); D.geh(*k, 11); D.ab(); a0, r = math.atan2(k[1] - m[1], k[0] - m[0]), math.hypot(k[0] - m[0], (k[1] - m[1]))
    D.bogen(m, r, a0, math.radians(100), 24); D.los(); D.warte(5)
    D.geh(*D.pix(2.1, -1.5, 0.35), 16); D.klick(); D.warte(7); D.geh(*D.kreuz(), 9); D.ab(); D.geh(*D.pix(1.7, 1.3, 0.35), 32); D.los(); D.warte(9); D.fertig()


def setzen(b, j):
    """out of the library into the garden: the group, the card, a click on the lawn"""
    D = Dreh(b, 'setzen', j); D.bibliothek(True); D.pg.click('#ggbib button:has-text("Bauten")'); D.pg.wait_for_timeout(2500); D.blick([-1.6, -1.2], 17, 200, 38); D.hin(620, 430); D.warte(5)
    D.geh(*D.karte('Häuser'), 16); D.klick(); D.pg.wait_for_timeout(2500); D.warte(7); D.geh(*D.karte('Gartenlaube'), 11); D.klick(); D.pg.wait_for_timeout(1500); D.warte(4)
    D.geh(*D.pix(2.0, 0.2, 0), 32); D.warte(5); D.klick(); D.pg.wait_for_timeout(800); D.warte(56); D.fertig()


def zufuss(b, j):
    """„Zu Fuß“, the arrow keys walk, two fingers on the trackpad look round"""
    D = Dreh(b, 'zufuss', j); D.bibliothek(False); D.blick([-0.9, -3.2], 21, 180, 40); D.hin(790, 520); D.warte(5); D.geh(*D.mitte('#gghebel [data-v=fuss]'), 15)
    # (the button puts one where one looks: here the place is said, between the two beds of roses, so that the way through the garden lies ahead)
    D.Z['druck'] = True; D.ring = 1; D.warte(3); D.E("GGANSICHT.geh('fuss', { x: -1, y: -11.9 }); 0"); D.Z['druck'] = False; D.warte(28); D.E("GAME.P.yaw = 0; 0"); sag('walking from', D.E("JSON.stringify([GAME.P.mode, GAME.P.x, GAME.P.y, GAME.P.yaw, GGANSICHT.fliegt])")); D.zeig('maus', False, 4)
    D.zeig('tasten', True, 5); D.Z['an'] = 'hoch'; D.vor = 1; D.warte(62); D.vor = 0; D.Z['an'] = ''; D.warte(3); D.zeig('tasten', False, 4); sag('walked to', D.E("JSON.stringify([GAME.P.x, GAME.P.y])"))
    D.pg.mouse.move(640, 330); D.Z['finger'] = [[53, -4], [97, 6]]; D.Z['pfeil'] = 'quer'; D.zeig('pad', True, 5); D.pad(-1, 0, 42, 150); D.warte(8); D.fertig()


def heute(b, j):
    """what the maps do not know: a tree that stands there, out of the shelf „Heute“; the shed, clicked, and its real roof"""
    D = Dreh(b, 'heute', j, garten=''); pg = D.pg; D.bibliothek(True); pg.click('#ggbib [data-fach=dinge]'); pg.wait_for_timeout(2500); D.blick([6.5, -15.1], 17, 200, 34); D.hin(600, 440); D.warte(4); D.geh(*D.mitte('#ggbib [data-fach=heute]'), 14); D.klick(); pg.wait_for_timeout(1500); D.marke('the shelf'); D.warte(5)
    D.geh(*D.mitte('#ggbib .gg-arten-n'), 9); D.klick(); pg.wait_for_selector('#ggbib .gg-arten-t [data-teil=obst]'); pg.wait_for_timeout(900); D.marke('the kinds'); D.warte(3); D.geh(*D.mitte('#ggbib .gg-arten-t [data-teil=obst]'), 8); D.klick(); pg.wait_for_timeout(900)
    D.geh(*D.mitte('#ggbib .gg-art[aria-label^=Apfel]'), 8); D.klick(); pg.wait_for_timeout(900); D.marke('a tree in the hand'); haus = D.pix(8.6, -16.4, 1.7); L = [D.pix(*p, 0) for p in ((3.2, -15.4), (4.4, -12.2), (8.8, -11.6))]; sag('the shed', haus, 'places', L)
    D.geh(*next(q for q in L if 400 < q[0] < 900 and 300 < q[1] < 620), 17); D.warte(3); D.klick(); pg.wait_for_timeout(1200); D.marke('it stands'); D.warte(18); pg.keyboard.press('Escape'); pg.wait_for_timeout(400)
    D.geh(*haus, 13); D.klick(); pg.wait_for_selector('#ggeig [data-hw=dach]'); pg.wait_for_timeout(900); D.marke('the shed is chosen'); D.warte(6); D.geh(*D.mitte('#ggeig [data-hw=dach][title=Ziegel]'), 14); D.klick(); pg.wait_for_timeout(1500); D.marke('its roof'); D.warte(26); D.fertig()


def behalten(b, j):
    """the plus beside the draft, and the link to the garden"""
    D = Dreh(b, 'behalten', j, regal=True); D.bibliothek(False); D.blick([-0.3, 0], 22, 205, 36); D.hin(700, 400); D.warte(4); D.geh(*D.mitte('#ggtop [data-gg=entwplus]'), 18); D.klick(); D.pg.wait_for_timeout(900); D.warte(12)
    D.geh(*D.mitte('#ggpop [data-akt=teilen]'), 15); D.Z['druck'] = True; D.ring = 1; D.warte(3); D.Z['druck'] = False; D.E("window.FREEZE = false; 0"); D.pg.wait_for_timeout(600); D.pg.click('#ggpop [data-akt=teilen]')
    try: D.pg.wait_for_selector('dialog[open] [data-tu=link]:not([disabled])', timeout=20000)
    except Exception as e: sag('note no window for the link', str(e)[:200])
    D.E("window.FREEZE = true; ZG.oben(); 0"); D.warte(9)
    D.geh(*D.mitte('dialog[open] [data-tu=link]'), 14); D.Z['druck'] = True; D.ring = 1; D.warte(3); D.Z['druck'] = False; D.pg.mouse.down(); D.pg.mouse.up(); D.pg.wait_for_timeout(700); D.warte(42); D.fertig()


class Tuer(http.server.BaseHTTPRequestHandler):
    """the door behind „Genau nachbauen“, played: it hands out what a real AI has written about this very thing (Claude, 1.1.2027: extra/planer-ideen-ki/antworten/strandkorb.json), as fast as the
    clip wants it: BIS says how many letters so far"""
    protocol_version = 'HTTP/1.0'; TEXT = ''; BIS = [0]
    def log_message(self, *a): pass
    def kopf(self, art='application/json', code=200):
        self.send_response(code); self.send_header('content-type', art); self.send_header('access-control-allow-origin', '*'); self.send_header('access-control-allow-headers', '*, content-type'); self.end_headers()
    def do_OPTIONS(self): self.kopf()
    def do_GET(self): zu = '/api/ding' in self.path; self.kopf(code=503 if zu else 200); self.wfile.write(b'{"ok":false,"grund":"zu"}' if zu else b'{"ok":true,"rest":9}')
    def do_POST(self):
        self.rfile.read(int(self.headers.get('content-length') or 0))
        if '/api/ding' in self.path: return self.do_GET()
        self.kopf('text/event-stream'); n = 0
        def los(art, **q): self.wfile.write(f'event: {art}\ndata: {json.dumps({"type": art, **q})}\n\n'.encode()); self.wfile.flush()
        los('message_start', message={'usage': {'input_tokens': 4200, 'output_tokens': 1}}); los('content_block_start', index=0, content_block={'type': 'text', 'text': ''})
        while n < len(self.TEXT):
            bis = min(self.BIS[0], len(self.TEXT))
            while n < bis: e = min(n + 90, bis); los('content_block_delta', index=0, delta={'type': 'text_delta', 'text': self.TEXT[n:e]}); n = e
            if n < len(self.TEXT): time.sleep(0.1); los('ping')
        los('content_block_stop', index=0); los('message_delta', delta={'stop_reason': 'end_turn'}, usage={'output_tokens': 4200}); los('message_stop')


def foto(b, j=1):
    """a picture as somebody finds it somewhere: the planner's own beach chair on a little place of its own, a little to the right in it, seen from where it stood when the plan of it was
    written (28° to the left of its front, 13° from above) → JPEG, and where in it the chair is (parts of the width and the height)"""
    with open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'natur_szenen.py'), encoding='utf8') as f: hilfe = next(ast.literal_eval(k.value) for k in ast.parse(f.read()).body if isinstance(k, ast.Assign) and getattr(k.targets[0], 'id', '') == 'HELP')
    D = Dreh(b, 'foto', garten=''); E = D.E; D.bibliothek(False); E(hilfe); q = json.loads(E("JSON.stringify(NSZ.setz('abendbank', 1, 0))")); sag('the place', q)
    k = json.loads(E("""q => { const it = GBAU.state.items.find(i => q.ids.includes(i.id) && i.o.moebel && i.o.moebel.some(m => /bank/.test(m.d))), { x, y, az } = it; GBAU.remove(it.id);
      const s = GBAU.add('ding', x, y, { az, genau: true, o: { w: 1.5, d: 1.4, h: 1.7, moebel: [{ d: 'al-strandkorb', x: 0, y: 0, az: 90 }] } }); GG.waehle(null); return JSON.stringify({ x, y, az, id: s && s.id ? s.id : s }); }""", q)); sag('the chair', k)
    D.pg.wait_for_timeout(2500); D.steh(60); E("try { CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + 17 * 60 + 40; DN.update(true); } catch (e) {}"); D.steh(20); L = []
    for i, (w, r, el) in enumerate([(28, 3.5, 13), (28, 4.3, 14), (-28, 3.6, 13)][:3 if j > 1 else 1]):
        v = math.radians(k['az'] - 90 + w); h = math.radians(el); p = [k['x'] + math.sin(v) * r * math.cos(h), k['y'] + math.cos(v) * r * math.cos(h)]; gier = (math.degrees(v) + 180 - 6) % 360
        E("([x, y, h, g, n]) => { if (GAME.setView3) GAME.setView3(false); GAME.view(x, y, KERN.ground(x, y) + h, g, n, 46); DIRTY.shadow = DIRTY.frame = true; for (let i = 0; i < 6; i++) GAME.step(0.025); }", [*p, 0.78 + r * math.sin(h), gier, -el])
        # (the left part of what the camera sees, 1.45 times as wide as high)
        d = base64.b64decode(E("(() => { GAME.shot(); const c = document.querySelector('#stage canvas'), h = c.height, w = Math.round(h * 1.45), k = document.createElement('canvas'); k.width = Math.round(w * .96); k.height = Math.round(h * .96); const g = k.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(c, 0, 0, w, h, 0, 0, k.width, k.height); return k.toDataURL('image/jpeg', .92).split(',')[1]; })()"))
        x, y = D.pix(k['x'], k['y'], 0.85); wo = [x / (H * 1.45), y / H]; L.append((d, wo)); open(os.path.join(D.ordner, f'{i + 1:04d}.jpg'), 'wb').write(d); sag('picture', i + 1, len(d), wo)
    D.pg.context.close(); return L[0]


def orte(b, j):
    """a picture that was copied somewhere, a click on what one likes in it, „Genau nachbauen“, and it stands in the garden"""
    F, wo = foto(b); d = http.server.ThreadingHTTPServer(('localhost', 0), Tuer); d.daemon_threads = True; threading.Thread(target=d.serve_forever, daemon=True).start()
    with open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'extra', 'planer-ideen-ki', 'antworten', 'strandkorb.json'), encoding='utf8') as f: Tuer.TEXT = '```json\n' + f.read() + '\n```'
    Tuer.BIS[0] = 0
    # (the stage on which the thing turns follows the clock of the clip, not the one on the wall)
    D = Dreh(b, 'bild', j, vorher=f";window.PLANER_NACHBAU = () => 'http://localhost:{d.server_port}/api/nachbau?id=aaaaaaaaaaaaaaaaaaaaaaaa'; {{ const r = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = f => r(t => f(window.UHR || t)); }}"); E, pg = D.E, D.pg
    D.bibliothek(True); D.blick([-1.6, -1.2], 19, 200, 38); D.hin(560, 330); D.warte(4); D.geh(*D.mitte('.gp-id-tuer'), 14); D.klick(); pg.wait_for_selector('#gpideen'); pg.wait_for_timeout(700); D.marke('the window'); D.warte(5)
    r = pg.locator('#gpideen .gp-id-ein').bounding_box(); D.Z.update(cx=r['x'] + r['width'] / 2, cy=r['y'] + r['height'] / 2); D.zeig('chip', True, 4); D.Z['chipan'] = True; D.warte(4)
    E("b => { const d = new DataTransfer(); d.items.add(new File([Uint8Array.from(atob(b), c => c.charCodeAt(0))], 'strandkorb.jpg', { type: 'image/jpeg' })); document.dispatchEvent(new ClipboardEvent('paste', { clipboardData: d, bubbles: true, cancelable: true })); }", base64.b64encode(F).decode())
    pg.wait_for_function("IDEEN.U.I && IDEEN.U.seite === 'idee' && !IDEEN.U.warte && !!document.querySelector('#gpideengross canvas.b')", timeout=120000); pg.wait_for_timeout(500); D.Z.update(chip=0, chipan=False); D.warte(8)
    r = json.loads(E("JSON.stringify((r => [r.x, r.y, r.width, r.height])(document.querySelector('#gpideengross canvas.b').getBoundingClientRect()))")); D.marke('the picture'); D.geh(r[0] + r[2] * wo[0], r[1] + r[3] * wo[1], 15); D.klick()
    pg.wait_for_function("!IDEEN.ding.S.laeuft && !!IDEEN.ding.S.M", timeout=300000); pg.wait_for_selector('#gpideen [data-id=dilos]', timeout=60000); pg.wait_for_timeout(600); D.marke('cut out'); D.warte(9)
    D.geh(*D.mitte('#gpideen [data-id=dilos]'), 13); D.klick(); pg.wait_for_selector('#gpideen .gp-id-direkt.laeuft', timeout=60000); r = pg.locator('#gpideen').bounding_box(); D.geh(r['x'] + r['width'] * 0.6, 446, 9)  # (out of the way of what grows now, and not out over the garden, which would answer)
    D.marke('it grows')
    for i in range(1, 15): Tuer.BIS[0] = int(len(Tuer.TEXT) * (0.12 + 0.8 * i / 14)); pg.wait_for_timeout(700); D.warte(2)
    E("window.UHR = performance.now(); 0"); Tuer.BIS[0] = len(Tuer.TEXT); pg.wait_for_function("IDEEN.ding.S.bau === 'da' && !IDEEN.ding.S.denkt", timeout=240000); pg.wait_for_timeout(900); D.marke('built: ' + E("JSON.stringify([IDEEN.ding.S.name, IDEEN.ding.S.B && IDEEN.ding.S.B.mass])")); D.warte(5)
    for i in range(42): E("window.UHR += 300; 0"); pg.wait_for_timeout(90); D.bild()
    D.marke('it has turned'); E("window.UHR = 0"); D.geh(*D.mitte('#gpideen [data-id=dhin]'), 13); D.klick(); pg.wait_for_function("window.GGSZENEN && GGSZENEN.faengt()", timeout=120000); pg.wait_for_timeout(900); D.marke('the garden'); D.steh(20)
    for i in range(8):
        D.steh(12); pg.screenshot(path=os.path.join(D.ordner, f'ort{i}.jpg'), type='jpeg', quality=90, timeout=180000); sag('place', i, E("JSON.stringify(GGSZENEN.S && [GGSZENEN.S.x, GGSZENEN.S.y, GGSZENEN.S.platz])")); k = pg.locator('#gpideen [data-id=dort]')
        if not k.count(): break
        k.first.click(); pg.wait_for_timeout(1500)
    return D.fertig()
    D.warte(28)
    D.geh(*D.mitte('#gpideen [data-id=dhin]'), 9); D.klick(); pg.wait_for_function("!GGSZENEN.faengt()", timeout=60000); pg.wait_for_timeout(900); D.marke('it stands'); D.warte(30); D.fertig()


SZENEN = {f.__name__: f for f in (umsehen, umstellen, setzen, zufuss, heute, behalten, foto, orte)}
def main():
    teil, _, rest = (sys.argv[2] if len(sys.argv) > 2 else 'probe').partition('/')
    with lib.browser() as b:
        if teil == 'probe': probe(b, [q for q in (rest or 'rosengarten,naturgarten').split(',')])
        else: SZENEN[teil](b, int(rest or 1))


if __name__ == '__main__': main()
