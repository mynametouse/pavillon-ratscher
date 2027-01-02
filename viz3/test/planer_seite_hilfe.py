# the two websites of the planner (docs/planer/konten.md) as tests use them: built like for Cloudflare, served with the very services that run there (tools/erprobung/server.mjs), and
# somebody at a laptop or with a phone. For planer_erprobung.py and planer_konto.py
import json, os, shutil, sqlite3, subprocess, sys, time, urllib.request
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
from planer_rundgang_hilfe import RAUS, UA
IMP = 'Erika Muster\nMusterweg 1\n12345 Musterstadt\ntest@example.org'; WORT = 'Probe und Garten'
def baue(wohin, **env):
    r = subprocess.run([sys.executable, os.path.join(lib.ROOT, 'viz3/planer/erprobung/bauen.py'), wohin], env=dict(os.environ, **env), capture_output=True, text=True)
    print(r.stdout.strip()[-300:], r.stderr.strip()[-600:], flush=True); return r.returncode == 0


# the mean colour of every layer of the ground (core/detail.js) as it lies on the graphics card: its smallest level. Black is a layer that got lost on the way (Safari, 2.1.2027: grund/tempo/hoch.js)
SCHICHTEN = """() => { const R = GAME.R, gl = R.getContext(), D = DETAIL.tex, q = new Uint8Array(4), fb = gl.createFramebuffer(), L = []; gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
  for (let i = 0; i < D.image.depth; i++) { gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, R.properties.get(D).__webglTexture, Math.log2(D.image.width), i); q.fill(0); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, q); L.push([DETAIL.names[i], ...q]); }
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(fb); R.resetState(); return L; }"""
class Haus:
    """a folder with the databases, and one server for each site that is asked for"""
    def __init__(self, OUT, port):
        self.OUT, self.port, self.S = OUT, port, []; self.DB, self.KONTEN, self.ZUGANG, self.HAUS = (os.path.join(OUT, n) for n in ('test.db', 'konten.db', 'zugang', 'haus'))
        for p in (self.DB, self.KONTEN):
            for e in ('', '-wal', '-shm', '-journal'):
                if os.path.exists(p + e): os.remove(p + e)
        for p in (self.ZUGANG, self.HAUS): shutil.rmtree(p, ignore_errors=True); os.makedirs(p)
        self.W = f'http://localhost:{port}/'
    def auf(self, projekt, port=None, seite='test'):
        s = subprocess.Popen(['node', '--no-warnings', os.path.join(lib.ROOT, 'tools/erprobung/server.mjs'), projekt, str(port or self.port), self.DB], env=dict(os.environ, ZUGANG=self.ZUGANG, KONTEN=self.KONTEN, SEITE=seite, SPIEL=os.path.join(lib.ROOT, 'viz3/extra/planer-ideen-ki/antworten/strandkorb.json')), stdout=subprocess.DEVNULL)
        self.S.append(s); time.sleep(1.5); return f'http://localhost:{port or self.port}/'
    def zu(self):
        for s in self.S: s.terminate()
    def sql(self, sql, *a, wo='DB'):
        c = sqlite3.connect(f'file:{getattr(self, wo)}?mode=ro', uri=True); r = c.execute(sql, a).fetchall(); c.close(); return r
    def frage(self, was, daten=None, marke=''):
        q = urllib.request.Request(self.W + 'api/' + was, None if daten is None else json.dumps(daten).encode(), {'content-type': 'application/json', **({'authorization': 'Bearer ' + marke} if marke else {})})
        return json.loads(urllib.request.build_opener(urllib.request.ProxyHandler({})).open(q, timeout=20).read())
    def oeffne_test(self):
        """what Falko does once before it begins → his mark"""
        m = self.frage('passwort', {'neu': WORT})['marke']; self.frage('einstellung', {'impressum': IMP, 'frei': 'ja'}, m); return m


class Mensch:
    """somebody at a laptop or with a phone, who does not know that he is being tested"""
    def __init__(self, b, teil, ck, errs, OUT, W, handy=False, **kw):
        k = dict(viewport={'width': 375, 'height': 667}, is_mobile=True, has_touch=True, device_scale_factor=2, user_agent=UA) if handy else dict(viewport={'width': 1280, 'height': 631})
        self.handy, self.teil, self.n, self.ck, self.errs, self.OUT, self.W = handy, teil, 0, ck, errs, OUT, W; self.ctx = b.new_context(locale='de-DE', **{**k, **kw})
        self.ctx.add_init_script("Object.defineProperty(navigator, 'webdriver', { get: () => false }); try { for (const k of ['hang', 'eben', 'l-form']) localStorage.setItem('gp-beispiel-' + k + '-tier', 'schnell'); } catch (e) {}")
        self.pg = self.ctx.new_page(); self.pg.set_default_timeout(150000); self.E = self.pg.evaluate
        self.gesendet = []; self.pg.on('request', lambda r: '/api/' in r.url and not r.url.endswith(('/api/stand', '/api/ich')) and self.gesendet.append(r.method + ' ' + r.url.split('/api/')[1]))
        self.pg.on('pageerror', lambda e: self.errs.append('PAGEERR ' + teil + ' ' + str(e)[:300]))
        self.pg.on('response', lambda r: r.status == 404 and r.url.startswith(self.W) and self.errs.append('PAGEERR ' + teil + ' 404 ' + r.url))
    def tipp(self, wo, n=0):
        q = self.pg.locator(wo).nth(n)
        try: (q.tap if self.handy else q.click)(timeout=90000); return True
        except Exception as e: print('   no tap on', wo, repr(e)[:260], flush=True); return False
    def bis(self, js, s=150):
        try: self.pg.wait_for_function(js, timeout=s * 1000, polling=300); return True
        except Exception: return False
    def ruhe(self, ms=1200): self.pg.wait_for_timeout(ms)
    def bild(self, was, voll=False):
        self.n += 1
        try: self.pg.screenshot(path=os.path.join(self.OUT, f'{self.teil}_{self.n:02d}_{was}.png'), full_page=voll, timeout=90000)
        except Exception as e: print('note no picture', was, repr(e)[:100], flush=True)
        r = self.E(RAUS); self.ck(f'{self.teil} {was}: nothing sticks out at the side', not r and self.E('document.documentElement.scrollWidth <= innerWidth + 1'), json.dumps(r, ensure_ascii=False))
    def mach_mit(self, von, garten='haus'):
        self.pg.goto(self.W + von, wait_until='load'); self.pg.wait_for_selector('#form:not([hidden])'); was = lambda: self.E("(e => e.hidden ? '' : e.innerText)(document.getElementById('fehlt'))"); a = [was()]; self.tipp('#los'); a += [was()]
        self.pg.check(f'input[value={garten}]'); a += [was()]; self.pg.check('#ja'); a += [was()]; self.ck(f'{self.teil}: who forgets an answer is told which, and stays here', a[0] == a[3] == '' and 'welchen Garten' in a[1] and 'Haken' in a[2] and '/planer' not in self.pg.url, str(a)); self.ck(f'{self.teil}: nothing was sent before', not self.gesendet, str(self.gesendet)); self.tipp('#los'); self.pg.wait_for_url('**/planer/'); self.pg.wait_for_selector('.mm-band'); self.ruhe(1500)
    def ankunft(self, s=40):
        """the first moment in a garden (src/grund/pruefer/ankunft.js): the garden, and a card below it. Nothing of the test lies on it, and one goes on by oneself → did it come"""
        if not self.bis("window.ANKUNFT && ANKUNFT.offen", s): return False
        self.ruhe(3500); self.ck(f'{self.teil}: nothing of ours lies on the card of the first moment', self.E("[...document.querySelectorAll('#gpankunft button')].every(k => { const b = k.getBoundingClientRect(), e = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2); return !!e && !!e.closest('#gpankunft'); })"))
        self.bild('ankunft'); self.tipp('#gpankunft [data-an=selbst]'); self.ruhe(1500); return True
    def karte(self):
        # (it opens by itself a moment after something was noticed: a tap that comes just then would fold it away again)
        for _ in range(5):
            if self.E("document.querySelector('.mm-karte').hidden"): self.tipp('.mm-knopf')
            self.ruhe(700)
            if not self.E("document.querySelector('.mm-karte').hidden"): return
    def idee(self, baut=False):
        """a picture is brought along, as somebody does who has one from Pinterest: it stands there large, and asked for it is looked at in the browser, with files of this website only"""
        self.E("(async () => IDEEN.nimm({ dateien: [new File([await (await fetch('beispiele/bilder/ecke-haengematte-tag.webp')).blob()], 'bild.webp', { type: 'image/webp' })] }))().then(() => 0)")
        gross = self.bis("!!document.querySelector('#gpideengross canvas.b') && !IDEEN.U.warte", 60); self.ruhe(600); self.bild('gross'); self.ck(f'{self.teil}: a picture that is brought stands there large, and nothing of it has begun', gross and self.E("!IDEEN.ding.S.I && !Object.keys(IDEEN.U.I.b).length"), self.E("IDEEN.U.seite")); self.tipp('#gpideen [data-id=ganzeidee]')
        ok = self.bis("/Hängematte/.test((document.querySelector('#gpideen .gp-id-bild') ? document.querySelector('#gpideen') : document.body.firstElementChild).innerText)", 150); self.ruhe(600); self.bild('idee')
        self.ck(f'{self.teil}: what a picture shows is known on this website too', ok, self.E("(e => e ? e.innerText.slice(0, 200) : 'no window')(document.querySelector('#gpideen')) + ' ' + JSON.stringify([IDEEN.auge.da, IDEEN.auge.fehler])"))
        if baut: self.nachbau()
        self.E("IDEEN.zeige(false); 0"); self.ruhe(600)
    def nachbau(self):
        """… and the hammock is tapped: on this website Claude builds just that one, without a key (dienst/nachbau.js; here a played one answers, tools/erprobung/server.mjs SPIEL).
        In Firefox and Safari's engine it is looked at, and said, but does not hold anything up: the tap has been tried there since 1.1.2027 only"""
        ck = self.ck if os.environ.get('BROWSER', 'chromium') == 'chromium' else lambda was, ok, mehr='': print('DIENSTE', 'yes' if ok else 'NO', was, '' if ok else str(mehr)[:300], flush=True)
        r = self.E("(r => [r.x, r.y, r.width, r.height])(document.querySelector('#gpideen .gp-id-bild').getBoundingClientRect())"); p = (r[0] + r[2] * .5, r[1] + r[3] * .55); (self.pg.touchscreen.tap if self.handy else self.pg.mouse.click)(*p)
        ok = self.bis("!IDEEN.ding.S.laeuft && !!IDEEN.ding.S.M && !!document.querySelector('#gpideen [data-id=dilos]')", 200); t = self.E("(e => e ? e.innerText : '')(document.querySelector('#gpideen'))"); self.ruhe(500); self.bild('genau')
        ck(f'{self.teil}: a thing in the picture: one button, and it says who gets the picture', ok and 'Genau nachbauen' in t and 'dafür an Anthropic geschickt' in t and 'Schlüssel' not in t, t[:400])
        if not ok: return
        self.tipp('#gpideen [data-id=dilos]'); ok = self.bis("IDEEN.ding.S.bau === 'da' && !IDEEN.ding.S.denkt", 150); self.ruhe(900); self.bild('nachgebaut'); t = self.E("document.querySelector('#gpideen').innerText")
        ck(f'{self.teil}: … and it stands there, built part by part', ok and 'Von Claude nachgebaut' in t, t[:400])
    def id(self): return self.E('MITMACHEN.P.da().id')
    def note(self, n, text=''):
        """answers the question that stands in the card"""
        for k in range(5):
            # (a card that came by itself goes when a hint of the garden comes to lie under it: then it is opened once more, as anybody would)
            self.karte(); self.pg.wait_for_selector('.mm-karte .mm-skala')
            try: self.pg.check(f'.mm-karte .mm-skala input[value="{n}"]', force=True, timeout=15000); break  # (Safari's engine on GitHub is busy with the garden for seconds)
            except Exception:
                if k == 4: raise
        if text: self.pg.fill('.mm-karte textarea', text)
        self.tipp('.mm-karte [data-mm=weiter]'); self.ruhe(600)
