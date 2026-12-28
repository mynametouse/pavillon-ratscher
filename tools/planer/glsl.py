#!/usr/bin/env python3
"""How large a shader program really is (docs/planer/grafik.md): the text that goes to the graphics card holds every branch of every #if and every function three.js knows; what
counts is what is left of it. On 28.12.2026 the ground of the planner – the program with the most in it – made the graphics driver of a new laptop run out of its stack, and the
browser then gave no 3D at all. Since then planer_grafik keeps an eye on it.
    aktiv(text)      the lines that take part (the #if branches worked out)        groesse(text)   main() and every function it calls, in characters
    frueh(text)      functions that leave early (more than one return) → how often the program calls them: Microsoft's compiler, which Chrome and Edge use on Windows, ran out of its stack over
                     the third call of one in the ground, inside a branch (28.12.2026)
    LAUSCHER         for a page, before it loads: window.GLSL = [{ v, f }], the two texts of every program it makes – and the page takes this machine for one with a graphics card,
                     so they are the programs somebody's computer gets"""
import re

LAUSCHER = """(() => { const P = WebGL2RenderingContext.prototype, S = new WeakMap(), A = new WeakMap(), L = (window.GLSL = []), [s0, a0, l0] = [P.shaderSource, P.attachShader, P.linkProgram];
  P.shaderSource = function (s, t) { S.set(s, [this.getShaderParameter(s, this.SHADER_TYPE) === this.VERTEX_SHADER ? 'v' : 'f', t]); return s0.call(this, s, t); };
  P.attachShader = function (p, s) { const a = A.get(p) || {}, q = S.get(s); if (q) a[q[0]] = q[1]; A.set(p, a); return a0.call(this, p, s); };
  P.linkProgram = function (p) { const a = A.get(p); if (a) L.push({ v: a.v, f: a.f }); return l0.call(this, p); };
  const g0 = P.getParameter; P.getParameter = function (p) { return p === 37446 ? 'ANGLE (Intel, Intel(R) UHD Graphics 620 (0x00005917) Direct3D11 vs_5_0 ps_5_0, D3D11)' : g0.call(this, p); }; })();"""


def aktiv(text, mit_define=False):
    D = {'GL_ES': '1', '__VERSION__': '300', 'GL_FRAGMENT_PRECISION_HIGH': '1'}; aus = []; offen = []

    def wahr(e):
        e = re.sub(r'defined\s*\(\s*(\w+)\s*\)|defined\s+(\w+)', lambda m: '1' if (m.group(1) or m.group(2)) in D else '0', e)
        for _ in range(6):
            n = re.sub(r'\b([A-Za-z_]\w*)\b', lambda m: D[m.group(1)] if D.get(m.group(1)) and '(' not in D[m.group(1)] else '0', e)
            if n == e: break
            e = n
        e = re.sub(r'!(?!=)', ' not ', e.replace('&&', ' and ').replace('||', ' or '))
        return bool(eval(e, {'__builtins__': {}})) if re.fullmatch(r'[\d\s().<>=!+\-*/andortu]*', e) else True

    for z in re.sub(r'/\*.*?\*/', '', text, flags=re.S).split('\n'):
        t = re.sub(r'//.*', '', z).strip(); an = all(s[0] for s in offen); m = re.match(r'#\s*(\w+)\s*(.*)', t)
        if m:
            k, r = m.groups()
            if k in ('if', 'ifdef', 'ifndef'):
                w = an and (wahr(r) if k == 'if' else (r.split()[0] in D) == (k == 'ifdef')); offen.append([w, w, an]); continue
            if k == 'elif': s = offen[-1]; s[0] = s[2] and not s[1] and wahr(r); s[1] = s[1] or s[0]; continue
            if k == 'else': s = offen[-1]; s[0] = s[2] and not s[1]; s[1] = True; continue
            if k == 'endif': offen.pop(); continue
            if not an: continue
            if k == 'define':
                q = re.match(r'(\w+)(\([^)]*\))?\s*(.*)', r); D[q.group(1)] = ('(' if q.group(2) else '') + q.group(3).strip()
                if not (mit_define or q.group(2)): continue
            elif k == 'undef':
                D.pop(r.split()[0], None)
                if not mit_define: continue
        if an and t: aus.append(t)
    return aus


def funktionen(text):
    """name → [head, body] of every function that takes part (several of one name: one after the other), and the names a #define stands for"""
    s = '\n'.join(aktiv(text, True)); F, M = {}, {}
    for m in re.finditer(r'^#define\s+(\w+)(?:\([^)]*\))?\s+(.*)$', s, re.M): M[m.group(1)] = m.group(2)
    i = 0
    while True:
        m = re.compile(r'^[ \t]*(?:(?:highp|mediump|lowp)\s+)?\w+\s+(\w+)\s*\([^;{}]*\)\s*\{', re.M).search(s, i)
        if not m: return F, M
        j, t = m.end(), 1
        while t: t += {'{': 1, '}': -1}.get(s[j], 0); j += 1
        F.setdefault(m.group(1), []).append([m.group(0), s[m.end():j]]); i = j


def groesse(text):
    F, M = funktionen(text); n, da, los = 0, set(), ['main']
    while los:
        f = los.pop()
        if f in da: continue
        da.add(f)
        if f in M: los += re.findall(r'\b[A-Za-z_]\w*\b', M[f])
        for _, k in F.get(f, []): n += len(re.sub(r'\s+', '', k)); los += [w for w in set(re.findall(r'\b[A-Za-z_]\w*\b', k)) if w in F or w in M]
    return n


def frueh(text):
    F, _ = funktionen(text); n = {}
    def geh(f, mal, tief=0):
        for w in re.findall(r'\b([A-Za-z_]\w*)\s*\(', F[f][0][1]) if f in F and tief < 12 else []:
            if w in F and w != f: n[w] = n.get(w, 0) + mal; geh(w, mal, tief + 1)
    geh('main', 1); return {w: k for w, k in n.items() if any(len(re.findall(r'\breturn\b', r)) > 1 for _, r in F[w])}
