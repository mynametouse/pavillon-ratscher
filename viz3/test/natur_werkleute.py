# V65, the people in the workshop (30.12.2026): goggles, ear defenders and mask at every loud machine, on and off at their board; the trolley loaded and unloaded by hand; they come in at the
# beginning and go home at the end; nothing stands before the eye. Falko, 26.12.2026: „Ja, bitte achte genaustens auf Details und Umsetzbarkeit und jegliche Zwischenschritte“.
# Pictures: out/natur_werkleute/.
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9431 --serve natur_werkleute:schutz
#   parts: schutz (today's workshop), halle (a planned hall)
import sys, os, json, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
port = sys.argv[1]
NUR = [a for a in (sys.argv[2].split(',') if len(sys.argv) > 2 else []) if a]
OUT = lib.out('natur_werkleute')
ck = lib.Checks('natur_werkleute')
T0 = time.time()
with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1280, 631, errs, tier='schnell'); lib.garten(pg, port, '?gg&lage=echt&modus=garten'); E = pg.evaluate
    J = lambda s: json.loads(E('JSON.stringify(' + s + ')') or 'null')
    def steps(n=5, dt=0.05): E(f"(() => {{ for (let i = 0; i < {n}; i++) GAME.step({dt}); }})()")
    def seite(name): lib.page_shot(pg, OUT, name); print('shot', name, round(time.time() - T0), 's', flush=True)
    E("CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + 14 * 60; DN.update(true); 0")
    steps(4); print(J("({ tier: GAME.RENDER.tier, on: GG.on })"), round(time.time() - T0), 's', flush=True)
    # ---- the film ----
    def film(stufe='heute', brett="{ l: 398, b: 250, h: 30, holz: 'eiche', rille: true, unten: 'schweizer' }", fraese=False):
        E(f"GGFBLOCK.zeig({{ B: {brett}, wege: FABLAUF.stufeVon('{stufe}').wege, plan: 1, stufe: '{stufe}', steht: () => {json.dumps(fraese)}, lauf: false, gleich: true }}); 0")
        pg.wait_for_function("GGFZWEI.da()", timeout=90000); steps(3)
    def zu():
        E("GGFBLOCK.S.an && (GGFBLOCK.zu(), 0)"); time.sleep(0.4); steps(8)
    # the story up to the moment u of a step, at its own pace: hands arrive, people walk
    def bei(sid, u, name=None, lauf=1.4):
        E(f"""(() => {{ const F = GGFBLOCK, s = F.S.A.schritte.find(q => q.id === {json.dumps(sid)}), z = s.t0 + {u} * s.d; F.springe(Math.max(0, z - {lauf})); F.lauf(false);
          for (let i = 0; i < 80 && F.S.t < z - 1e-6; i++) {{ F.S.t = Math.min(z, F.S.t + 0.06); GAME.step(0.06); }} for (let i = 0; i < 3; i++) GAME.step(0.001); }})()""")
        if name: seite(name)
    AN = "GGFSCHUTZ.an"
    HAND = "FSCHUTZ && [0, 1].map(i => { const f = GGFZWEI.figur(i); return f && f.g.visible ? +(f.mess.hand || 0).toFixed(3) : null; })"
    def teil(name, f):
        if NUR and name not in NUR: return
        n0 = len(errs); print('---', name, round(time.time() - T0), 's', flush=True)
        try: f()
        except Exception as ex:
            import traceback; traceback.print_exc(); ck(f'{name}: ran through', False, repr(ex)[:300])
        neu = [e for e in errs[n0:] if '404' not in e and 'marked for update' not in e]
        ck(f'{name}: no page error', not neu, json.dumps([e[:240] for e in neu[:4]]))

    # every loud step of the story, one moment each: whoever is there has goggles and ear defenders on, at the sander the mask; where it is quiet nobody has
    LAUTE = """(() => { const F = GGFBLOCK, R = [];
      for (const s of F.S.A.schritte) { if (s.schutzt || s.fahrt || /^(leim|scheibe)-([4-9]|1[1-9]|2[0-9])$/.test(s.id)) continue; F.springe(s.t0 + 0.5 * s.d); for (let i = 0; i < 2; i++) GAME.step(0.01);
        const n = FSCHUTZ.braucht(s), da = [0, 1].map(i => { const f = GGFZWEI.figur(i); return !!f && f.g.visible; }), an = GGFSCHUTZ.an;
        da.forEach((d, i) => { if (!d) return; if (n > 0 && !(an[i].includes('brille') && an[i].includes('ohr') && (n < 2 || an[i].includes('maske')))) R.push(s.id + '/' + i + ' without'); if (n < 0 && an[i].length) R.push(s.id + '/' + i + ' still ' + an[i]); }); }
      return R; })()"""
    def schutz():
        film('heute'); z = J("({ n: GGFBLOCK.S.A.schritte.filter(s => s.schutzt).map(s => [s.id, s.d, s.text]), wo: GGFBLOCK.S.schutz, d: GGFBLOCK.S.A.d })"); print('     ', json.dumps(z, ensure_ascii=False), flush=True)
        bei('ueberblick', 0.5, 'schutz_ueberblick')
        for k, u in enumerate((0.3, 0.62, 0.8, 0.97)): bei('schutz-1', u, f'schutz_an_{k}')
        a = J(AN); h = J(HAND); ck('before the saw runs both have put on goggles and ear defenders', z['n'][0][2] == 'Brille und Gehörschutz auf', json.dumps([a, h]))
        bei('gerade', 0.4, 'schutz_saege'); a = J(AN); ck('at the running saw both wear them', a == [['brille', 'ohr'], ['brille', 'ohr']], json.dumps(a))
        bei('trommel-o', 0.5, 'schutz_trommel'); bei('saeumen', 0.5, 'schutz_kreissaege'); bei('schutz-2', 0.75, 'schutz_maske'); bei('g120', 0.5, 'schutz_schleifen'); a = J(AN); ck('at the sander the mask besides', a[0] == ['maske', 'brille', 'ohr'], json.dumps(a))
        bei('schutz-5', 0.5, 'schutz_ab'); bei('oelen', 0.5, 'schutz_oelen'); a = J(AN); ck('the oil is rubbed in without', a[0] == [], json.dumps(a))
        r = J(LAUTE); ck('at every step: goggles and ear defenders where a machine runs, the mask where it is sanded, nothing of it where it is quiet', r == [], json.dumps(r)); zu()
        ck('afterwards nobody has anything on, the board is gone', J(AN) == [[], []] and not E("!!GAME.scene.getObjectByName('fert-schutzbrett')"), '')
    def halle():
        E("GGWB.oeffne(); 0"); steps(3); E("GGWB.zeige('giebel', 'schnell'); 0"); pg.wait_for_function("GGWB.S.id === 'giebel' && GGWB.S.st === 'schnell' && GGWB.S.E && !GGWB.S.baut", timeout=120000); steps(6)
        film('schnell'); z = J("({ wo: GGFBLOCK.S.schutz, n: GGFBLOCK.S.A.schritte.filter(s => s.schutzt).map(s => [s.id, s.d, s.text]) })"); print('     ', json.dumps(z, ensure_ascii=False), flush=True); ck('in the hall the board stands under the roof', z['wo']['dach'] is True, json.dumps(z['wo']))
        bei('ueberblick', 0.5, 'halle_ueberblick')
        for k, u in enumerate((0.3, 0.62, 0.8, 0.97)): bei('schutz-1', u, f'halle_an_{k}')
        bei('gerade', 0.4, 'halle_saege'); bei('schutz-2', 0.7, 'halle_maske'); bei('g120', 0.5, 'halle_schleifen'); r = J(LAUTE); ck('the same in a planned hall', r == [], json.dumps(r)); zu()
    teil('schutz', schutz)
    teil('halle', halle)
    ck.errors(errs)
ck.done()
