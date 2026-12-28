#!/usr/bin/env python3
"""Do the shader programs survive Direct3D? (docs/planer/grafik.md)   python windows.py <programs.json.gz> …      on Windows, in Chrome, without a graphics card (WARP)
A browser on Windows hands every program to Microsoft's compiler (d3dcompiler_47.dll) and what comes out to the driver. The machines that check this repository run Linux: there the
compiler does not exist. This script makes every program of a list once, one after the other, draws a point with it and says which one took the graphics process down.
    list: [[label, vertex text, fragment text], …], as viz3/test/planer_programme.py collects it. TEIL=1/2: every second one. The first error ends nothing: all are tried."""
import gzip, json, os, subprocess, sys, tempfile, time
from playwright.sync_api import sync_playwright

PROBE = r"""async ([v, f]) => { const sleep = ms => new Promise(r => setTimeout(r, ms));
  let gl = window.GL; const t00 = performance.now();
  while (!gl || gl.isContextLost()) { document.querySelectorAll('canvas').forEach(c => c.remove()); const c = document.createElement('canvas'); c.width = c.height = 32; document.body.append(c);
    gl = window.GL = c.getContext('webgl2', { powerPreference: 'high-performance', antialias: false });
    if (gl) for (const n of ['KHR_parallel_shader_compile', 'EXT_color_buffer_float', 'EXT_color_buffer_half_float', 'OES_texture_float_linear', 'EXT_float_blend', 'WEBGL_multi_draw', 'EXT_clip_cull_distance']) gl.getExtension(n);
    if (!gl) { if (performance.now() - t00 > 60000) return ['no context', 0]; await sleep(500); } }
  const ext = gl.getExtension('KHR_parallel_shader_compile'), weg = () => gl.isContextLost(), t0 = performance.now(), ms = () => Math.round(performance.now() - t0);
  const mach = (art, src) => { const s = gl.createShader(art); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const p = gl.createProgram(), a = mach(gl.VERTEX_SHADER, v), b = mach(gl.FRAGMENT_SHADER, f); gl.attachShader(p, a); gl.attachShader(p, b); gl.linkProgram(p); gl.flush();
  while (!weg() && ext && !gl.getProgramParameter(p, ext.COMPLETION_STATUS_KHR) && performance.now() - t0 < 150000) await sleep(6);
  if (weg()) return ['CRASH while compiling', ms()];
  const ok = gl.getProgramParameter(p, gl.LINK_STATUS); await sleep(0); if (weg()) return ['CRASH while compiling', ms()];
  if (!ok) return ['error ' + ((gl.getShaderInfoLog(a) || '') + (gl.getShaderInfoLog(b) || '') + (gl.getProgramInfoLog(p) || '')).replace(/\s+/g, ' ').slice(0, 300), ms()];
  const t1 = ms(), dbg = gl.getExtension('WEBGL_debug_shaders'), n = dbg ? dbg.getTranslatedShaderSource(b).length : 0; gl.useProgram(p);
  const S = new Set([0x8b5e, 0x8b5f, 0x8b60, 0x8b62, 0x8dc1, 0x8dc4, 0x8dc5, 0x8dca, 0x8dcb, 0x8dcc, 0x8dcf, 0x8dd2, 0x8dd3, 0x8dd4, 0x8dd7]); let e = 0;
  for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const u = gl.getActiveUniform(p, i); if (!S.has(u.type)) continue; const o = gl.getUniformLocation(p, u.name), k = []; for (let j = 0; j < u.size; j++) k.push(e++); gl.uniform1iv(o, k); }
  gl.viewport(0, 0, 32, 32); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.flush(); const q = new Uint8Array(4); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, q); await sleep(80);
  if (weg()) return ['CRASH at the first drawing', ms()];
  gl.useProgram(null); gl.deleteProgram(p); gl.deleteShader(a); gl.deleteShader(b); return ['ok', t1, ms() - t1 - 80, n]; }"""

if __name__ == '__main__':
    A = [x for d in sys.argv[1:] for x in json.loads(gzip.open(d).read())]; log = os.path.join(tempfile.gettempdir(), 'chrome.log'); teil, von = [int(x) for x in os.environ.get('TEIL', '1/1').split('/')]; A = A[teil - 1::von]
    with sync_playwright() as p:
        b = p.chromium.launch(channel=os.environ.get('KANAL', 'chrome'), headless=os.environ.get('KOPF') != '1', ignore_default_args=['--disable-gpu'], args=[f"--use-angle={os.environ.get('ANGLE', 'd3d11-warp')}", '--ignore-gpu-blocklist', '--disable-gpu-process-crash-limit',
            '--disable-domain-blocking-for-3d-apis', '--disable-gpu-watchdog', '--enable-logging', f'--log-file={log}'] + os.environ.get('ARGE', '').split())
        pg = b.new_page(); pg.goto('about:blank'); print(b.version, '|', pg.evaluate("(() => { const g = document.createElement('canvas').getContext('webgl2'); if (!g) return 'no WebGL'; const d = g.getExtension('WEBGL_debug_renderer_info'); return g.getParameter(d.UNMASKED_RENDERER_WEBGL); })()"), flush=True)
        R = {}
        for i, (w, v, f) in enumerate(A):
            try: r = pg.evaluate(PROBE, [v, f])
            except Exception as e: r = ['page error ' + str(e)[:200]]
            R[w] = r; print(f"{i + 1:3d}  {r[0]:28s} {' + '.join(str(x) for x in r[1:3]):>14s} ms  {len(f):7d} {r[3] if len(r) > 3 else '':>7}  {w}", flush=True)
        b.close()
    print(sum(r[0] == 'ok' for r in R.values()), 'ok,', sum(r[0].startswith('CRASH') for r in R.values()), 'crashes of', len(R))
    for w, r in R.items():
        if r[0] != 'ok': print(f'::error title=Windows::{w}: {r[0]}')
    if os.path.exists(log): print(*[z.strip()[:260] for z in open(log, errors='replace') if 'GPU process' in z or 'exit_code' in z][:12], sep='\n')
    sys.exit(any(r[0] != 'ok' for r in R.values()))
