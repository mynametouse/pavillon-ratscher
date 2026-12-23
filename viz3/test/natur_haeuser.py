# natur-haeuser (22./23.12.2026): the buildings with a file of their own (gbau/gb_haus_*.js) set on the lawn at the garden's real place (?gg&lage=echt&modus=garten).
# Falko: „mehr Gebäude … liebevoll ausgestattet und realistisch und detailreich … dass man sich einfach grundsätzlich wohlfühlen kann“. Each stands in few draw
# calls, its door opens, one walks in and sits down; in the evening its own lamps light its rooms and its windows (gb_haus_schein.js – no light added), by day
# nothing of that is drawn. Pictures from far, near, inside, by day and in the evening: out/natur_haeuser/<type>_*.jpg.
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9210 --serve natur_haeuser:jurte          (one or more types, joined with '+')
import sys, os, json, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
port = sys.argv[1]
NUR = [a for a in (sys.argv[2].split('+') if len(sys.argv) > 2 else []) if a]
OUT = lib.out('natur_haeuser')
ck = lib.Checks('natur_haeuser')
T0 = time.time()
# what to look at: (name, evening?, eye [x, y, z], target [x, y, z], field of view) in the building's own frame – x right along the front, y out of the door,
# z above the ground; the garden's lawn is as uneven as it is
BLICK = {
    'schaeferwagen': [
        ('fern', 0, (4.6, 8.6, 1.7), (0, 0.4, 1.7), 42), ('nah', 0, (2.6, 4.7, 1.65), (0.2, 1.6, 1.7), 60), ('seite', 0, (6.4, 0.6, 1.6), (0, 0.1, 1.8), 52), ('hinten', 0, (-5.2, -6.0, 1.7), (0, 0, 1.6), 46),
        ('innen', 0, (-0.1, 2.05, 2.45), (0.15, -1.8, 1.75), 74), ('koje', 0, (-0.35, 0.15, 2.4), (0.25, -2.2, 1.65), 66), ('tisch', 0, (-0.55, -0.25, 2.3), (1.0, 0.75, 1.62), 60), ('ofen', 0, (0.55, 0.1, 2.35), (-0.75, 1.9, 1.5), 66), ('tuer', 0, (0.1, -0.8, 2.4), (0.5, 2.3, 1.95), 66),
        ('fern', 1, (4.6, 8.6, 1.7), (0, 0.4, 1.7), 42), ('seite', 1, (5.4, 1.4, 1.6), (0, 0.4, 1.8), 50), ('innen', 1, (-0.1, 2.05, 2.45), (0.15, -1.8, 1.75), 74), ('tisch', 1, (-0.55, -0.25, 2.3), (1.0, 0.75, 1.62), 60)],
    'jurte': [
        ('fern', 0, (3.4, 6.9, 1.7), (0, 0, 1.4), 54), ('nah', 0, (1.9, 5.2, 1.65), (-0.1, 2.0, 1.35), 60), ('vogel', 0, (6.0, 8.0, 6.5), (0, 0, 1.2), 46),
        ('innen', 0, (0.25, 2.05, 1.95), (-0.15, -2.0, 1.05), 78), ('bank', 0, (0.9, 0.9, 1.9), (-1.3, -1.7, 0.95), 66), ('tee', 0, (0.55, -0.35, 1.75), (-0.05, -1.5, 0.75), 62), ('kueche', 0, (-0.7, 0.3, 1.9), (1.8, 1.4, 1.2), 62), ('dach', 0, (0.4, -1.6, 1.4), (0, 0.2, 3.3), 80),
        ('fern', 1, (3.4, 6.9, 1.7), (0, 0, 1.4), 54), ('innen', 1, (0.25, 2.05, 1.95), (-0.15, -2.0, 1.05), 78), ('bank', 1, (0.9, 0.9, 1.9), (-1.3, -1.7, 0.95), 66)],
    'rundhaus': [
        ('fern', 0, (5.2, 8.6, 1.7), (0, 0, 1.7), 46), ('nah', 0, (1.7, 5.2, 1.65), (-0.3, 2.4, 1.5), 62), ('seite', 0, (-7.0, 2.2, 1.7), (0, 0, 1.6), 48), ('vogel', 0, (6.5, 8.5, 7.5), (0, 0, 1.6), 44), ('wand', 0, (2.9, 4.1, 1.5), (1.6, 2.2, 1.1), 48),
        ('innen', 0, (0.1, 2.0, 1.95), (-0.2, -2.0, 1.25), 80), ('bank', 0, (0.9, 0.9, 1.9), (-1.9, -0.9, 0.95), 68), ('ofen', 0, (-0.9, 0.8, 1.9), (1.5, -1.4, 1.15), 66), ('regal', 0, (-0.9, -0.3, 1.9), (2.2, 0.9, 1.35), 64), ('sessel', 0, (0.9, -0.7, 1.9), (-1.0, 1.2, 1.2), 64), ('dach', 0, (-0.6, -1.0, 1.4), (0, 0.1, 3.6), 84),
        ('fern', 1, (5.2, 8.6, 1.7), (0, 0, 1.7), 46), ('nah', 1, (1.7, 5.2, 1.65), (-0.3, 2.4, 1.5), 62), ('innen', 1, (0.1, 2.0, 1.95), (-0.2, -2.0, 1.25), 80), ('regal', 1, (-0.9, -0.3, 1.9), (2.2, 0.9, 1.35), 64)],
    'baumhaus': [
        ('fern', 0, (4.4, 9.2, 1.7), (-0.3, 0, 2.9), 54), ('nah', 0, (-2.6, 6.2, 1.65), (-0.7, 0.6, 3.0), 60), ('seite', 0, (8.6, 2.4, 1.7), (0, 0, 2.6), 50), ('hinten', 0, (3.6, -7.2, 1.7), (0, 0, 2.4), 54),
        ('steg', 0, (2.55, 1.95, 3.85), (-1.6, 1.2, 3.1), 66), ('deck', 0, (-0.3, 2.2, 3.85), (-2.3, 1.2, 3.1), 70), ('innen', 0, (-1.15, 0.85, 3.75), (-1.75, -1.2, 2.95), 82), ('fenster', 0, (-0.75, -0.2, 3.7), (-2.9, 0.4, 3.0), 68), ('tisch', 0, (-2.3, 0.6, 3.7), (-0.4, -0.1, 3.1), 66),
        ('fern', 1, (4.4, 9.2, 1.7), (-0.3, 0, 2.9), 54), ('steg', 1, (2.55, 1.95, 3.85), (-1.6, 1.2, 3.1), 66), ('innen', 1, (-1.15, 0.85, 3.75), (-1.75, -1.2, 2.95), 82)],
    'fass-sauna': [
        ('fern', 0, (4.2, 6.4, 1.7), (0.2, 0.2, 1.15), 46), ('nah', 0, (1.5, 3.9, 1.6), (0, 1.2, 1.25), 62), ('hinten', 0, (-3.8, -4.4, 1.6), (0, 0, 1.2), 46), ('seite', 0, (4.6, -0.6, 1.6), (0.2, 0.2, 1.2), 54),
        ('innen', 0, (0.02, 1.0, 1.85), (-0.05, -1.4, 1.15), 84), ('ofen', 0, (-0.3, -0.75, 1.8), (0.5, 1.0, 1.1), 74), ('bank', 0, (0.2, 0.7, 1.75), (-0.8, -0.9, 0.95), 66),
        ('fern', 1, (4.2, 6.4, 1.7), (0.2, 0.2, 1.15), 46), ('nah', 1, (1.5, 3.9, 1.6), (0, 1.2, 1.25), 62), ('innen', 1, (0.02, 1.0, 1.85), (-0.05, -1.4, 1.15), 84)],
    'teehaus': [
        ('fern', 0, (4.6, 7.4, 1.7), (0, 0.4, 1.6), 48), ('nah', 0, (1.6, 4.6, 1.6), (-0.2, 1.0, 1.5), 62), ('hinten', 0, (-4.5, -5.5, 1.7), (0, 0, 1.5), 48), ('vogel', 0, (5.5, 7.0, 6.0), (0, 0.3, 1.4), 46),
        ('innen', 0, (0.6, 1.25, 1.95), (-0.6, -1.4, 1.25), 82), ('nische', 0, (0.3, 0.5, 1.7), (-1.3, -1.3, 1.2), 62), ('ausblick', 0, (-0.2, -1.0, 1.35), (0.1, 3.5, 1.1), 74), ('steg', 0, (2.0, 2.3, 1.7), (-1.6, 1.5, 0.9), 66),
        ('fern', 1, (4.6, 7.4, 1.7), (0, 0.4, 1.6), 48), ('nah', 1, (1.6, 4.6, 1.6), (-0.2, 1.0, 1.5), 62), ('innen', 1, (0.6, 1.25, 1.95), (-0.6, -1.4, 1.25), 82), ('zu', 1, (3.4, 5.4, 1.7), (0, 0.6, 1.6), 50)],
}
HELP = r"""window.NH = {
  zaehle() { const R = GAME.R, I = { M: [0, 0], S: [0, 0] }, rbd = R.renderBufferDirect;
    R.renderBufferDirect = function (camera, scene, geometry, material, object, group) {
      const n = geometry.index ? geometry.index.count : geometry.attributes.position ? geometry.attributes.position.count : 0, r = I[scene ? 'M' : 'S'];
      r[0]++; r[1] += Math.round((group ? group.count : n) / 3) * (object.isInstancedMesh ? object.count : 1); return rbd.call(this, camera, scene, geometry, material, object, group); };
    try { R.shadowMap.needsUpdate = true; GAME.shot(); } finally { R.renderBufferDirect = rbd; }
    return { calls: I.M[0], tris: I.M[1], shCalls: I.S[0], shTris: I.S[1], programs: R.info.programs.filter(p => !p.pavAnkunft).length }; },
  // the walker's eyes at a, looking at b, both in the building's frame
  blick(id, a, b, fov) { const L = GB3D.LIVE.get(id), p = GB3D.toSite(L.r, a[0], a[1]), q = GB3D.toSite(L.r, b[0], b[1]), d = Math.hypot(q[0] - p[0], q[1] - p[1]);
    GAME.view(p[0], p[1], L.gz + a[2], (Math.atan2(q[0] - p[0], q[1] - p[1]) * 180) / Math.PI, (Math.atan2(b[2] - a[2], d) * 180) / Math.PI, fov); return 0; },
  uhr(h) { CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + h * 60; DN.update(true); return 0; },
}; 0"""
with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1280, 800, errs, tier='mittel'); lib.boot(pg, port, '?gg&lage=echt&modus=garten&bauphase=0'); E = pg.evaluate
    J = lambda s: json.loads(E('JSON.stringify(' + s + ')') or 'null')
    def steps(n=5):
        for _ in range(n): E('GAME.step(0.05)')
    E(HELP)
    if not E("!!(window.GG && GG.on)"): E("KERN.scenario('gartenbau').run()")
    E("document.querySelectorAll('#toast').forEach(e => e.style.visibility = 'hidden'); 0"); E('NH.uhr(15.2)'); steps(6); lib.settle_light(pg)
    # an open place on the lawn, free all round, far from trees and fences
    fr = J("""(() => { const S = GPLAN.site(), T = (window.SITE.trees || []).map(GBLAGE.baum).filter(Boolean), out = [], inP = GBREGELN.inP;
      for (let x = -30; x < 34; x += 1) for (let y = -44; y < 34; y += 1) {
        let ok = true; for (let i = -6; ok && i <= 6; i += 2) for (let j = -6; ok && j <= 6; j += 2) { const p = [x + i, y + j]; if (!inP(p, S.boundary) || S.buildings.some(b => b.foot && inP(p, b.foot))) ok = false; }
        if (!ok) continue; let d = 1e9; for (const t of T) d = Math.min(d, Math.hypot(t[0] - x, t[1] - y)); for (const h of HEUTE.values()) if (h.r0) d = Math.min(d, Math.hypot(h.r0.c[0] - x, h.r0.c[1] - y)); out.push([x, y, +d.toFixed(1)]); } return out.sort((a, b) => b[2] - a[2]).slice(0, 5); })()""")
    X, Y = (fr[0][0], fr[0][1]) if fr else (-5, -20); print('place', fr, round(time.time() - T0), 's', flush=True)
    TYPEN = [t for t in J("HAEUSER2_IDS()") if not NUR or t in NUR] if E("typeof HAEUSER2_IDS === 'function'") else (NUR or list(BLICK))
    E(f"GGANSICHT.geh('fuss', {{ sofort: true, x: {X}, y: {Y - 9}, ganz: true }}); GAME.setView3 && GAME.setView3(false); 0"); steps(6)
    def haus(typ):
        E('NH.uhr(15.2)'); steps(4); lib.settle_light(pg); E(f'GAME.view({X} + 5, {Y} - 9, KERN.ground({X}, {Y}) + 1.7, -30, -4, 50)'); steps(2); a = J('NH.zaehle()'); t = time.time()
        i = E(f"GBAU.add('{typ}', {X}, {Y}, {{ az: 300, o: {{}} }})"); E("GG.waehle && GG.waehle(null); GG.arm && GG.arm(null); 0"); steps(16); time.sleep(1.2); steps(16)
        ck(f'{typ}: stands', bool(i) and E(f'GB3D.LIVE.has({i})')); c = J('NH.zaehle()'); inf = J(f"(() => {{ const L = GB3D.LIVE.get({i}); return {{ netze: L.group.children.filter(q => q.isMesh).length, tris: Math.round(L.tris), stoffe: L.group.children.filter(q => q.isMesh).map(q => (q.material.name || q.material.type) + ' ' + Math.round(q.geometry.attributes.position.count / 3)).slice(0, 40) }}; }})()")
        print('     ', json.dumps({'vorher': a, 'mit': c, 'haus': inf, 's': round(time.time() - t, 1)}), flush=True)
        ck(f'{typ}: few materials, few programs', inf['netze'] <= 34 and c['programs'] - a['programs'] <= 8 and inf['tris'] < 95000, json.dumps([inf['netze'], inf['tris'], c['programs'] - a['programs']]))
        # its light is worked out in small bites, a few milliseconds a frame
        for _ in range(80):
            if E("[...HSCHEIN.ALL.values()].every(e => e.mesh)"): break
            steps(6)
        steps(6); s = J("({ S: HSCHEIN.S, da: [...HSCHEIN.ALL].map(([id, e]) => !!e.tag && (e.tag.visible || RAUMLICHT.in === id)), fenster: [...HSCHEIN.ALL.values()].map(e => HSCHEIN.fenster(e.B).length) })"); print('     day', json.dumps(s), flush=True)
        ck(f'{typ}: by day its windows light its rooms, in one draw call', s['da'] == [True] and s['fenster'][0] >= 1, json.dumps(s))
        abend = 0
        for name, ab, eye, ziel, fov in BLICK.get(typ, [('fern', 0, (5, 9, 1.7), (0, 0, 1.4), 45)]):
            if ab != abend:
                abend = ab; E('NH.uhr(22.3)'); steps(6); lib.settle_light(pg); steps(20); time.sleep(0.5); steps(8)
                s = J("({ S: HSCHEIN.S, an: [...HSCHEIN.ALL].map(([id, e]) => !!e.mesh && (e.mesh.visible || RAUMLICHT.in === id)) })"); print('     evening', json.dumps(s), flush=True)
                ck(f'{typ}: in the evening its lamps light its rooms, in one draw call', s['an'] == [True] and s['S']['tris'] > 500, json.dumps(s))
            if name == 'zu': E("for (const k of Object.keys(DOORS)) if (k.startsWith('gbau:') && DOORS[k].kind === 'slide' && /:[ab]$/.test(k)) DOORS[k].target = 0; 0"); steps(30)  # the screens drawn shut
            v = f'NH.blick({i}, {json.dumps(eye)}, {json.dumps(ziel)}, {fov})'
            E(v); steps(3); E(v); lib.shot(pg, OUT, f"{typ}_{'abend_' if ab else ''}{name}")
        # the doors open and one can sit down
        n = J("Object.keys(DOORS).filter(k => k.startsWith('gbau:'))"); ck(f'{typ}: its door hangs', len(n) >= 1, json.dumps(n))
        E('NH.uhr(15.2)'); steps(8); lib.settle_light(pg); steps(6)
        ck(f'{typ}: by day no lamp light is drawn', J("[...HSCHEIN.ALL.values()].every(e => !e.mesh || !e.mesh.visible)"))
        E(f'GBAU.remove({i})'); steps(6); ck(f'{typ}: gone without a trace', not E(f'GB3D.LIVE.has({i})') and E('HSCHEIN.ALL.size') == 0)
    for typ in TYPEN:
        n0 = len(errs); print('---', typ, round(time.time() - T0), 's', flush=True)
        try: haus(typ)
        except Exception as ex:
            import traceback; traceback.print_exc(); ck(f'{typ}: ran through', False, repr(ex)[:300])
        neu = [e for e in errs[n0:] if '404' not in e and 'marked for update' not in e]
        ck(f'{typ}: no page error', not neu, json.dumps([e[:240] for e in neu[:4]]))
    ck.errors([e for e in errs if '404' not in e]); ck.done()
