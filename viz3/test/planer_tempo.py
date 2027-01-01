# planer/tempo: what a garden may cost (docs/planer/tempo.md). Counted, not timed, so the limits hold on a machine without a graphics card, too; the counting is that of
# tools/planer/tempo.py (nothing is drawn, the card gives itself out for the office laptop's). dorf: an invented village as large as a real place (tools/planer/tempo_dorf.py).
#   bash viz3/planer/bauen.sh viz3/dist/planer && python3 viz3/test/run.py --serve planer_tempo        one garden only: planer_tempo:hang
import sys, os
HIER = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [HIER, os.path.join(HIER, '..', '..', 'tools', 'planer')]
import lib, tempo
port = int(sys.argv[1]); nur = sys.argv[2:] or ['hang', 'dorf']; DIST = os.path.join(HIER, '..', 'dist')
# the page waits for so many MB, makes so many shader programs before the first picture; on the card so many MB of pictures; a picture that moves takes so many calls and million triangles
# (programs: 51 to 54 with the landscape round about – on a slow computer some of the photos that come later are there already when the first picture is drawn, and a surface with its relief is a program of its own)
# (grosse: programs of more than 60,000 letters the first picture waits for, 0.4 seconds each under Windows – what wears a photo or plain paint shares one, grund/tempo/foto.js)
GRENZE = {'hang': dict(warten=9.5, programme=57, grosse=14, karte=570, aufrufe=140, dreiecke=0.9), 'dorf': dict(warten=9.5, programme=57, grosse=13, karte=610, aufrufe=140, dreiecke=1.2)}
GROSSE = """() => { const R = GAME.R, P = new Map(); for (const [, m, , a] of LADESHADER.sicht(() => GAME.shot()).values()) { const p = R.properties.get(m).currentProgram;
  if (a > PROGRAMME.GROSS && p && R.getContext().getShaderSource(p.fragmentShader).length > 6e4) P.set(p, (P.get(p) || new Set()).add(m.name)); } return [...P.values()].map(n => [...n].join(' + ')); }"""
ck = lib.Checks('planer_tempo'); errs = []
with lib.browser() as b:
    for name in nur:
        g = GRENZE[name]; meldung = []; ctx, pg, netz = tempo.oeffne(b, port, name, errs, frage='&gg'); pg.on('console', lambda m: meldung.append(m.text[:200]) if m.type == 'warning' else None)
        m = {'start': tempo.start(pg, netz, DIST, port)}; s = m['start']; gross = pg.evaluate(GROSSE); m['orte'], f = tempo.bilder_zaehlen(pg, ['vogel', 'fuss'], sek=1.5, still=0.6); errs += f; tempo.zeige(name, m)
        w = s['warten']; ck(f'{name}: the first picture waits for at most {g["warten"]} MB', w['mb'] <= g['warten'], f"{w['mb']} MB: " + ', '.join(f'{k} {n}' for k, n in w['groesste'][:16]))
        ck(f'{name}: at most {g["programme"]} shader programs for the first picture', s['programme'] <= g['programme'], str(s['programme']))
        ck(f'{name}: the first picture waits for at most {g["grosse"]} large programs', len(gross) <= g['grosse'], f'{len(gross)}: ' + ' | '.join(gross))
        ck(f'{name}: at most {g["karte"]} MB of pictures on the graphics card', s['karteGanz']['texturen'] <= g['karte'], str(s['karteGanz']['texturen']))
        ck(f'{name}: the ground is painted with at most 70000 single strokes and no blur over the whole sheet', s['striche'] <= 70000 and s['weich'] <= 5, str([s['striche'], s['weich']]))
        for k, o in m['orte'].items(): ck(f'{name}, {k}: at most {g["aufrufe"]} draw calls and {g["dreiecke"]} million triangles a picture', o and o['aufrufe'] <= g['aufrufe'] and o['dreiecke'] <= g['dreiecke'] * 1e6, str(o and [o['aufrufe'], o['dreiecke']]))
        # what came after the first picture is there: no surface that is seen still wears a stand-in
        ohne = pg.evaluate("""() => { const L = new Set(); GAME.scene.traverseVisible(o => { for (const m of o.material ? [o.material].flat() : []) for (const k of ['map', 'normalMap', 'roughnessMap', 'aoMap']) {
          const t = m[k]; if (t && !t.isDataTexture && !t.isCanvasTexture && !(t.image && t.image.width > 1)) L.add((m.name || o.name) + '.' + k); } }); return [...L]; }""")
        ck(f'{name}: relief, shine, the ground and the flowers are there a moment later', not ohne and pg.evaluate("DETAIL.ready && BILDER.offen() === 0 && !(window.HOCH && HOCH.S.wartet)"), str(ohne[:8]))
        gl = [t for t in meldung if 'GL_INVALID' in t or 'THREE.WebGL' in t]; ck(f'{name}: the graphics card had nothing to complain about', not gl, str(gl[:3])); ctx.close()
ck.errors(errs, ['404']); ck.done()
