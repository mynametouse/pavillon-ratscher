# core/bild_da.js: what goes up to the graphics card piece by piece and gets lost there (Safari, 2.1.2027: the lawn was black, of a lavender nothing was to be seen) is missed, and goes up once more.
# Here the first pieces are thrown away on purpose: three layers of the ground, six leaves of the plants' sheet. On a phone (GERAET.portion) everything is there in the end; a laptop is not asked
#   bash viz3/planer/bauen.sh viz3/dist/planer && bash tools/browser_lock.sh python3 viz3/test/run.py --serve planer_bild_da
import sys, os, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
from planer_seite_hilfe import SCHICHTEN, UA
port = sys.argv[1]; OUT = lib.out('planer_bild_da'); ck = lib.Checks('planer_bild_da'); errs = []
WEG = """(() => { const P = WebGL2RenderingContext.prototype, s2 = P.texSubImage2D, s3 = P.texSubImage3D, st = P.texStorage2D, G = new Map(); window.VERLUST = { boden: 0, blatt: 0 }; window.STUECKE = [];
  P.texStorage2D = function (t, l, f, w, h) { st.apply(this, arguments); if (t === this.TEXTURE_2D) G.set(this.getParameter(this.TEXTURE_BINDING_2D), [w, h]); };
  P.texSubImage3D = function (...a) { if (a[7] === 1 && ArrayBuffer.isView(a[10]) && a[5] > 1 && VERLUST.boden < 3) { VERLUST.boden++; return; } return s3.apply(this, a); };
  P.texSubImage2D = function (...a) {
    if (ArrayBuffer.isView(a[8]) && a[1] === 0) { const t = this.getParameter(this.TEXTURE_BINDING_2D), g = G.get(t); if (g && a[4] * a[5] > 4 && (a[4] < g[0] || a[5] < g[1])) { let m = 0; for (const v of a[8]) m += v; STUECKE.push([t, a[2], a[3], a[4], a[5], m / a[8].length]); if (m && VERLUST.blatt < 6) { VERLUST.blatt++; return; } } }
    return s2.apply(this, a); }; })();"""
# every piece as it lies on the card, beside what went up
DA = """() => { const gl = GAME.R.getContext(), fb = gl.createFramebuffer(), L = []; gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
  for (const [t, x, y, w, h, m] of STUECKE) { gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); const px = new Uint8Array(w * h * 4); gl.readPixels(x, y, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px); let n = 0; for (const v of px) n += v; n /= px.length; if (Math.abs(n - m) > 1) L.push([w, h, Math.round(m), Math.round(n)]); }
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(fb); GAME.R.resetState(); return L; }"""
PFLANZEN = """() => { const db = [...GPLAN.data.db.byId.keys()], [x, y] = SITE.mitte; ['lavendel', 'salbei', 'frauenmantel', 'phlox'].filter(id => db.includes(id)).forEach((id, i) => GPLAN.add(id, x - 1.5 + i * 0.9, y + 2)); GPLAN.setShow(true); GG.ansicht('fuss', { x, y, yaw: 0 }); return GPLAN.state.items.length; }"""
with lib.browser() as b:
    for wie, frage in (('handy', '&haeppchen=1'), ('laptop', '&haeppchen=0')):
        c = b.new_context(viewport={'width': 640, 'height': 420}, bypass_csp=True); pg = c.new_page(); pg.set_default_timeout(150000); pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e))); pg.add_init_script(WEG if wie == 'handy' else WEG.replace('boden: 0, blatt: 0', 'boden: 9, blatt: 9'))
        pg.goto(f'http://localhost:{port}/planer/garten.html?beispiel=eben&gg&novoegel{frage}', wait_until='commit'); pg.wait_for_function('window.PAV_LOADED && window.GG && GG.on && window.DETAIL && DETAIL.ready', polling=60)
        n = pg.evaluate(PFLANZEN); pg.wait_for_function('GBSTAUDE.S.bereit >= 4 && !GBSTAUDE.S.offen', polling=60); ck(f'{wie}: four kinds of plants stand there, painted', n == 4, str(n))
        if wie == 'handy':
            for _ in range(300):
                if pg.evaluate('HOCH.S.wieder >= 3 && (GBSTAUDE.S.wieder || 0) >= 6'): break
                pg.wait_for_timeout(200)
            r = pg.evaluate('[VERLUST, HOCH.S.wieder, GBSTAUDE.S.wieder, BILDDA.S]'); ck('handy: what had got lost is there after all: three layers, six leaves', r[0] == {'boden': 3, 'blatt': 6} and r[1] >= 3 and r[2] >= 6 and not r[3]['fehler'], str(r))
        pg.wait_for_timeout(1500); L = pg.evaluate(SCHICHTEN); ck(f'{wie}: no layer of the ground is black', len(L) == 7 and all(sum(q[1:4]) > 90 and q[4] > 250 for q in L), str(L))
        weg = pg.evaluate(DA); ck(f'{wie}: every leaf lies on the card as it was painted', not weg and pg.evaluate('STUECKE.length') > 20, str([len(weg), weg[:4], pg.evaluate('STUECKE.length')]))
        if wie == 'laptop': ck('laptop: nothing is asked there', pg.evaluate('BILDDA.S.fragen') == 0, '')
        pg.screenshot(path=os.path.join(OUT, wie + '.png')); c.close()
    # of a picture packed as ETC2 only the largest level arrives in Apple's simulator (2.1.2027: stone, wood and roofs were black from afar), so on Apple's devices the transcoder makes ASTC of all of them
    # (core/assets.js). The cards here know neither of the two: a picture of them goes up white instead
    GEPACKT = "(() => { const P = WebGL2RenderingContext.prototype, g = P.getExtension, st = P.texStorage2D, c = P.compressedTexSubImage2D, da = f => (f >= 0x9270 && f <= 0x9279) || f === 0x93B0 || f === 0x93D0, E = { WEBGL_compressed_texture_etc: { COMPRESSED_RGB8_ETC2: 0x9274, COMPRESSED_SRGB8_ETC2: 0x9275, COMPRESSED_RGBA8_ETC2_EAC: 0x9278, COMPRESSED_SRGB8_ALPHA8_ETC2_EAC: 0x9279 }, WEBGL_compressed_texture_astc: { COMPRESSED_RGBA_ASTC_4x4_KHR: 0x93B0, COMPRESSED_SRGB8_ALPHA8_ASTC_4x4_KHR: 0x93D0 } }; window.GESCHICKT = {}; P.getExtension = function (n) { return E[n] || g.call(this, n); }; P.texStorage2D = function (t, l, f, w, h) { return st.call(this, t, l, da(f) ? this.RGBA8 : f, w, h); }; P.compressedTexSubImage2D = function (...a) { GESCHICKT[a[6]] = (GESCHICKT[a[6]] || 0) + 1; if (!da(a[6])) return c.apply(this, a); const je = Math.ceil(a[4] / 4) * Math.ceil(a[5] / 4) * (a[6] === 0x9274 || a[6] === 0x9275 ? 8 : 16); if (a[7].byteLength !== je) GESCHICKT.falsch = [a[6], a[4], a[5], a[7].byteLength, je]; P.texSubImage2D.call(this, ...a.slice(0, 6), this.RGBA, this.UNSIGNED_BYTE, new Uint8Array(a[4] * a[5] * 4).fill(255)); }; })();"
    for wie, wer, fmt in (('iPhone', 'Apple Computer, Inc.', 'astc'), ('Android', 'Google Inc.', 'etc2')):
        c = b.new_context(viewport={'width': 375, 'height': 629}, is_mobile=True, has_touch=True, device_scale_factor=1, user_agent=UA, bypass_csp=True); pg = c.new_page(); pg.set_default_timeout(150000); pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)))
        pg.add_init_script(GEPACKT + f"Object.defineProperty(navigator, 'vendor', {{ get: () => '{wer}' }});")
        pg.goto(f'http://localhost:{port}/planer/garten.html?beispiel=eben&gg&novoegel&tex2fmt={fmt}', wait_until='commit'); pg.wait_for_function('window.PAV_LOADED && window.TEX2', polling=60)
        r = pg.evaluate('[TEX2.fmt, GESCHICKT, TEX2.fails, TEX2.why]'); arten = {k for k in r[0]}; gl = {int(k) for k in r[1] if k.isdigit()}
        if wie == 'iPhone': ck('iPhone: every packed picture goes up as ASTC, colours too', arten == {'ASTC'} and r[0]['ASTC'] > 60 and gl == {0x93B0, 0x93D0} and 'falsch' not in r[1] and not r[2], str(r))
        else: ck('elsewhere ETC2 stays what it was', 'ETC2' in arten and 'ASTC' not in arten and 0x9275 in gl and 'falsch' not in r[1] and not r[2], str(r))
        c.close()
ck.errors(errs, ['404']); ck.done()
