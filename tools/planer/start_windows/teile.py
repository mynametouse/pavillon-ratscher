"""What each part of a program costs Microsoft's compiler.   python teile.py <teile.json.xz> [rounds]      one program at a time, alone; the median of some rounds"""
import sys, os, json, lzma, random, statistics
from playwright.sync_api import sync_playwright
A = json.load(lzma.open(sys.argv[1], 'rt', encoding='utf8')); RUNDEN = int(sys.argv[2]) if len(sys.argv) > 2 else 5
PROBE = """async ([v, f, nr]) => { const sleep = ms => new Promise(r => setTimeout(r, ms)); let gl = window.GL;
  if (!gl) { const c = document.createElement('canvas'); c.width = c.height = 32; gl = window.GL = c.getContext('webgl2', { antialias: false }); for (const n of ['KHR_parallel_shader_compile', 'EXT_color_buffer_float', 'EXT_color_buffer_half_float', 'OES_texture_float_linear']) gl.getExtension(n); }
  const mach = (art, src) => { const s = gl.createShader(art); gl.shaderSource(s, src + '\\n// ' + nr + '\\n'); gl.compileShader(s); return s; }, t0 = performance.now(), a = mach(gl.VERTEX_SHADER, v), b = mach(gl.FRAGMENT_SHADER, f);
  const ok = gl.getShaderParameter(a, gl.COMPILE_STATUS) && gl.getShaderParameter(b, gl.COMPILE_STATUS), t1 = performance.now(); if (!ok) return ['error ' + (gl.getShaderInfoLog(a) + gl.getShaderInfoLog(b)).slice(0, 300)];
  const p = gl.createProgram(); gl.attachShader(p, a); gl.attachShader(p, b); gl.linkProgram(p); gl.flush(); while (gl.getExtension('KHR_parallel_shader_compile') && !gl.getProgramParameter(p, 0x91b1) && performance.now() - t1 < 60000) await sleep(2);
  const t2 = performance.now(); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return ['error ' + gl.getProgramInfoLog(p).slice(0, 300)]; const D = gl.getExtension('WEBGL_debug_shaders'), n = D ? D.getTranslatedShaderSource(b).length : 0; gl.deleteProgram(p); gl.deleteShader(a); gl.deleteShader(b); await sleep(30); return [t1 - t0, t2 - t1, n]; }"""
with sync_playwright() as p:
    b = p.chromium.launch(channel=os.environ.get('KANAL', 'chrome') or None, headless=True, ignore_default_args=['--disable-gpu'], args=['--use-angle=' + os.environ.get('ANGLE', 'd3d11-warp'), '--ignore-gpu-blocklist', '--disable-gpu-process-crash-limit', '--disable-domain-blocking-for-3d-apis', '--disable-gpu-watchdog'])
    pg = b.new_page(); pg.goto('about:blank'); R = {x[0]: [] for x in A}; nr = 0; random.seed(4)
    for r in range(RUNDEN + 1):
        for x in random.sample(A, len(A)):
            nr += 1; q = pg.evaluate(PROBE, [x[1], x[2], nr])
            if r: R[x[0]].append(q)
    b.close()
med = lambda L, i: statistics.median(q[i] for q in L); erst = max(1, med(R[A[0][0]], 1))
for x in A:
    L = R[x[0]]
    if any(len(q) < 3 for q in L): print(f'{x[0]:40s} {[q for q in L if len(q) < 3][0][0]}'); continue
    print(f'{x[0]:40s} {med(L, 1):6.0f} ms ({med(L, 1) / erst * 100:4.0f} %), from {min(q[1] for q in L):.0f} to {max(q[1] for q in L):.0f} · read and translated in {med(L, 0):4.0f} ms · {L[0][2]} letters of HLSL', flush=True)
