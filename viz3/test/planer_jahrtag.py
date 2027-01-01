# „Jahreszeit und Licht“ (viz3/src/gg/gg_jahrtag.js): a strip for the year and one for the day, in the hand of somebody who plans. The window lies beside the shelf, nothing in it is cut off;
# a click on a season brings its day with the beds of that week; while one draws, only the strip stays and the garden goes with the hand; keys, moods, back to today, „Fertig“;
# on foot the arrow keys go back to one's legs. What is drawn is looked at once, afterwards nothing is drawn any more: this is about what happens.
#   bash viz3/planer/bauen.sh viz3/dist/planer && python3 viz3/test/run.py --serve planer_jahrtag
import sys, os, json, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
port = sys.argv[1]
OUT = lib.out('planer_jahrtag'); ck = lib.Checks('planer_jahrtag'); errs = []
j = lambda v: json.dumps(v, ensure_ascii=False)
KNOPF = '#ggtop [data-knopf="jahreszeit"]'
RECHT = lambda b, t: f"{{ p: [[{-b / 2}, {-t / 2}, 1], [{b / 2}, {-t / 2}, 1], [{b / 2}, {t / 2}, 1], [{-b / 2}, {t / 2}, 1]], zu: true }}"
# an apple tree, a bed of perennials, a hedge plant
DINGE = f"""(() => {{ GBAU.add('beet-frei', -5, -12, {{ az: 0, o: {{ f: {RECHT(5, 2)} }} }}); GBAU.add('gartenbank', 2, -9, {{ az: 0 }});
  const L = GPLAN.data.db.list, A = L.find(p => p.darstellung && p.darstellung.typ === 'obstbaum' && /Apfel/.test(p.name)) || L.find(p => p.darstellung && p.darstellung.typ === 'obstbaum');
  GPLAN.add(A.id, -4, -6); GPLAN.add(L.find(p => p.schicht === 'strauch').id, 8, -16); if (GPLAN.select) GPLAN.select(-1); GBAU.select(null); return A.name; }})()"""
Z = "GGJAHRTAG.zustand()"
RUHE = f"!{Z}.wartet && !GB3D.saisonLaeuft && !GBKARTEN.gehalten"
# the window: where it is, what in it is cut off, what is seen of it
FENSTER = """(() => { const e = document.querySelector('#ggzeit'), r = e.getBoundingClientRect(), k = document.querySelector('#ggtop [data-knopf="jahreszeit"]').getBoundingClientRect(), b = document.querySelector('#ggbib').getBoundingClientRect();
  return { da: !e.hidden && e.getClientRects().length > 0, r: [r.left, r.top, r.right, r.bottom].map(Math.round), knopf: [k.left, k.right, k.bottom].map(Math.round), regal: Math.round(b.right),
    ab: [...e.querySelectorAll('b, span, button')].filter(q => !q.closest('.gg-stim-b') && q.clientWidth && q.scrollWidth > q.clientWidth + 1).map(q => q.textContent),
    eng: (L => L.slice(1).map((r, i) => Math.round(r.left - L[i].right)))([...e.querySelectorAll('.gg-stim-b')].map(q => { const g = document.createRange(); g.selectNodeContents(q); return g.getClientRects().length ? [...g.getClientRects()].pop() : q.getBoundingClientRect(); })),
    sicht: [...e.children].filter(q => +getComputedStyle(q).opacity > 0.5).length, teile: e.children.length, zieht: e.classList.contains('zieht') }; })()"""
GRIFF = """(k => { const i = document.querySelector(`[data-band=${k}]`), r = i.getBoundingClientRect(), x = v => r.left + 3.5 + (v - i.min) / (i.max - i.min) * (r.width - 7); return { y: r.top + r.height / 2, jetzt: x(+i.value), ziel: %s.map(x) }; })('%s')"""
with lib.browser() as b:
    ctx = b.new_context(viewport={'width': 1280, 'height': 631}); ctx.add_init_script("try { localStorage.setItem('gp-beispiel-eben-tier', 'schnell'); } catch (e) {}")
    pg = ctx.new_page(); pg.set_default_timeout(120000); E = pg.evaluate
    pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e))); pg.on('console', lambda m: errs.append('CONSOLE ' + m.text[:300]) if m.type == 'error' or 'gg_jahrtag' in m.text else None)
    pg.goto(f'http://localhost:{port}/planer/garten.html?beispiel=eben&gg&novoegel', wait_until='load')
    pg.wait_for_function("window.PAV_LOADED && document.body.dataset.gg === '1' && window.GBAU && GBAU.on", timeout=120000)
    pg.wait_for_function('!GGANSICHT.fliegt'); E('GPLAN.loadData().then(() => 0)')
    auf = lambda: (pg.click(KNOPF), pg.wait_for_function(f"{Z}.offen"))
    sagt = lambda: E(f"{Z}.sagt")
    auf(); S = sagt(); ck('a garden with nothing new in it claims no blossoms', S['blueht'] in ('', 'Gerade blüht nichts') and S['tag'] and S['stunde'].endswith(' Uhr'), j(S))
    pg.click('#ggzeit [data-zu]'); pg.wait_for_function(f"!{Z}.offen")
    apfel = E(DINGE); pg.wait_for_function(RUHE); pg.wait_for_timeout(600)
    anfang = E("[GGSONNE.zeit().datum, Math.round(CLOCK.t / 15)]")
    auf(); lib.page_shot(pg, OUT, 'offen')
    E("(() => { const g = GAME.R.getContext(); for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) g[k] = () => {}; })()")
    F = E(FENSTER)
    ck('the window lies under its button, beside the shelf, whole on the screen, nothing in it cut off, no two words touch', F['da'] and min(F['eng']) >= 5 and F['r'][0] >= F['regal'] and F['r'][1] >= F['knopf'][2] and F['r'][3] <= 631 and F['r'][2] <= 1280 and F['r'][0] < F['knopf'][1] and not F['ab'], j(F))
    # ---------------- a click on a season ----------------
    DA = "[...GB3D.LIVE.values()].map(L => [L.it.id, L.group.uuid, !!L.group.parent]).sort((a, b) => a[0] < b[0] ? -1 : 1)"; vorher = E(DA)
    pg.click('#ggzeit [data-zeit=fruehling]'); pg.wait_for_function(f"{Z}.tag === 121 && {RUHE}"); S = sagt()
    ck('„Frühling“ is the first of May, and the apple tree is in bloom', S['tag'] == '1. Mai' and S['blueht'].startswith('Blüht: ') and any('Apfel' in n for n in E(f"{Z}.blueht")), j([S, apfel, E(f"{Z}.blueht")]))
    ck('the button in the bar says so, too', '1.5.' in pg.inner_text(KNOPF), pg.inner_text(KNOPF))
    pg.click('#ggzeit [data-zeit=herbst]'); pg.wait_for_function(f"{Z}.tag === 291 && {RUHE}")
    nachher = E(DA); neu = [a[0] for a, b_ in zip(vorher, nachher) if a[1] != b_[1]]
    ck('„Herbst“ is the eighteenth of October; the bed is one of that week now, the bench is the one it was, everything stands in the garden', sagt()['tag'] == '18. Oktober' and [a[0] for a in vorher] == [a[0] for a in nachher] and len(neu) == 1 and all(a[2] for a in nachher), j([sagt()['tag'], vorher, nachher]))
    ck('one season is marked', E("[...document.querySelectorAll('#ggzeit [data-zeit][aria-pressed=true]')].map(e => e.textContent)") == ['Herbst'])
    # ---------------- a hand on the strips ----------------
    def zieh(k, ziele):
        G = E(GRIFF % (j(ziele), k)); pg.mouse.move(G['jetzt'], G['y']); pg.mouse.down(); L = []
        for x in G['ziel']:
            pg.mouse.move(x, G['y'], steps=4); pg.wait_for_timeout(350); L.append(E(f"[{Z}.tag, Math.round({Z}.min), {Z}.sagt.{'tag' if k == 'tag' else 'stunde'}]"))
        F = E(FENSTER); pg.mouse.up(); pg.wait_for_function(f"!{Z}.hand && {RUHE}")
        try: pg.wait_for_function(f"(f => f.sicht === f.teile)({FENSTER})", timeout=15000)
        except Exception: pass
        return L, F, E(FENSTER)
    vor = E(FENSTER); L, F, N = zieh('tag', [250, 172, 60])
    ck('while one draws along the year the garden’s day goes with the hand', all(abs(a[0] - z) <= 1 for a, z in zip(L, [250, 172, 60])), j(L))
    ck('… only that strip stays to be seen, at its place', F['zieht'] and F['sicht'] == 1 and F['r'] == vor['r'], j([vor, F])); ck('… and let go, the window is there again', not N['zieht'] and N['sicht'] == N['teile'] and N['r'] == vor['r'], j(N))
    tag = E(f"{Z}.tag"); L, F, N = zieh('stunde', [360, 720, 1290])
    ck('the same along the day: the hour goes with the hand, the day stays', all(abs(a[1] - z) <= 15 for a, z in zip(L, [360, 720, 1290])) and {a[0] for a in L} == {tag}, j([tag, L]))
    ck('… at half past nine in the evening it is night', E("[...document.querySelectorAll('#ggzeit [data-stunde][aria-pressed=true]')].map(e => e.textContent)") in (['Nacht'], ['Abend']) and E("DN.sky ? DN.sky(DN.jdOf(CLOCK.t)).sunEl : -1") < 0, j(sagt()))
    # ---------------- keys ----------------
    P = "JSON.stringify([GAME.P.mode, GAME.P.az, GAME.P.r, ...GAME.P.tgt].map(v => typeof v === 'number' ? +v.toFixed(4) : v))"
    pg.focus('#ggzeit [data-band=tag]'); sicht = E(P); a = E(f"{Z}.tag"); pg.keyboard.press('ArrowRight'); pg.wait_for_function(f"{Z}.tag === {a + 1}"); pg.keyboard.press('ArrowLeft'); pg.wait_for_function(f"{Z}.tag === {a}"); pg.wait_for_timeout(300)
    ck('the arrow keys go day by day, and the view stays where it is', E(P) == sicht, j([sicht, E(P)]))
    ck('a slider says its day in words', E("document.querySelector('[data-band=tag]').getAttribute('aria-valuetext')") == sagt()['tag'])
    # ---------------- moods, a message, back to today ----------------
    pg.click('#ggzeit [data-stim=schnee]'); pg.wait_for_function(f"GGSTIMMUNG.cur === 'schnee' && {RUHE}")
    ck('„Schnee“ lies in the garden and is marked', E("[...document.querySelectorAll('#ggzeit [data-stim][aria-pressed=true]')].map(e => e.dataset.stim)") == ['schnee'])
    T = E("(() => { const t = document.getElementById('toast'); t.textContent = 'Der Garten schläft unter dem Schnee'; t.hidden = false; const r = t.getBoundingClientRect(); t.hidden = true; return [r.top, r.bottom].map(Math.round); })()")
    ck('a message comes below, not over the window', E(FENSTER)['r'][3] < T[0] < T[1] <= 631, j([T, E(FENSTER)['r']]))
    pg.click('#ggzeit [data-heute]'); pg.wait_for_function(RUHE); pg.wait_for_function("document.querySelector('#ggzeit [data-heute]').disabled")
    ck('„Zurücksetzen“ brings back day, hour and light', E("[GGSONNE.zeit().datum, Math.round(CLOCK.t / 15)]") == anfang and not E('GGSTIMMUNG.cur'), j([anfang, E("[GGSONNE.zeit().datum, Math.round(CLOCK.t / 15)]"), E('GGSTIMMUNG.cur')]))
    # ---------------- on foot ----------------
    pg.get_by_role('button', name='Zu Fuß', exact=True).first.click(); pg.wait_for_function("GAME.P.mode === 'walk' && !GGANSICHT.fliegt")
    if not E(f"{Z}.offen"): auf()
    zieh('stunde', [900]); ck('on foot the keys are one’s legs again after drawing', E("!document.activeElement.closest('#ggzeit')"), E("document.activeElement.outerHTML.slice(0, 120)"))
    if not E(f"{Z}.offen"): auf()
    pg.click('#ggzeit [data-zu]'); pg.wait_for_function(f"!{Z}.offen"); ck('„Fertig“ closes it', not E(FENSTER)['da'])
ck.errors(errs)
ck.done()
