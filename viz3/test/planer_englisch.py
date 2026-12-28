# the second language of the planner (src/grund/sprache/): the program stays German, what it shows is English
#   bash viz3/planer/bauen.sh viz3/dist/planer && python3 viz3/test/run.py --serve planer_englisch        one part only: planer_englisch:schicht, :klein, :schalter
#   schicht    the layer over the page by itself (probe/englisch.html), with a small table of its own: texts, sentences with marks, titles, lists to choose from, pictures, windows
#   klein      the small pages in English, from „Meine Gärten“ to the last step of a new property: not one German word
#   schalter   the switch: to English and back without loading the page anew, and the next page knows
import sys, os, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib, planer_karte_muster as M
port = sys.argv[1]; nur = sys.argv[2:] or ['schicht', 'schalter', 'klein']
OUT = lib.out('planer_englisch'); ck = lib.Checks('planer_englisch'); errs = []
def bild(pg, name): pg.screenshot(path=os.path.join(OUT, name + '.png'))
def seite(b):
    ctx = b.new_context(viewport={'width': 1280, 'height': 631}, bypass_csp=True); M.route(ctx); pg = ctx.new_page()
    pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e))); return ctx, pg
offen = "[...(window.SPRACHE ? SPRACHE.offen : ['no SPRACHE'])]"

# what the program does with the page, and what is to stand there afterwards
TAFEL = {
    'Terrasse': 'terrace', 'Ort suchen': 'Find a place', 'Fertig': 'Done', 'Weiter': 'Next', 'Noch <b>{0}</b> Steine bis zum <i>{1}</i>.': 'To the <i>{1}</i>: <b>{0}</b> more stones.', 'Haus': 'house', 'Zaun': 'fence',
    '{0} dreht das {1}, {2} {3} hört auf.': '{0} turns the {1}, {2} {3} ends it.', 'Noch {0} Steine': '{0} more stones', 'Wirklich löschen?': 'Really delete?', 'Kies': 'gravel', 'Splitt': 'chippings', 'Grundriss': 'Floor plan', 'Einkaufsliste': 'Shopping list', 'Mein Plan': 'My plan',
}
FAELLE = """async tafel => {
  const S = PROBE.SPRACHE, R = {}, o = document.createElement('div'), ruhe = () => new Promise(r => setTimeout(r));
  document.body.append(o);
  const neu = async html => { const d = document.createElement('div'); d.innerHTML = html; o.append(d); await ruhe(); return d; };
  // what stood there before English was chosen
  const vorher = await neu('<p title="Ort suchen">Terrasse</p>'), abseits = document.createElement('p'); abseits.textContent = 'Zaun'; o.append(abseits); await ruhe();
  const gefragt = []; window.confirm = t => (gefragt.push(t), true);
  S.tafel(tafel); S.zeige('en'); await ruhe();
  R.vorher = vorher.innerHTML; R.lang = document.documentElement.lang;
  // a text the program sets, and sets again
  const t = await neu('<p></p>'), p = t.firstChild; p.textContent = 'Terrasse'; const sofort = p.textContent; await ruhe(); R.text = [sofort, p.textContent];
  p.firstChild.data = 'Ort suchen'; await ruhe(); R.nochmal = p.textContent; p.textContent = p.textContent + ''; await ruhe(); R.zurueckgegeben = p.textContent;
  // a sentence with marks: the marks change places and stay the very same elements; one of them gets a new number
  const m = await neu('<p>Noch <b class="n">12</b> Steine bis zum <i>Haus</i>.</p>'), b = m.querySelector('b'); let klick = 0; b.onclick = () => klick++;
  R.marken = m.innerHTML; b.textContent = '7'; await ruhe(); R.neueZahl = m.innerHTML; b.click(); R.dasselbe = [m.querySelector('b') === b, klick];
  m.querySelector('i').textContent = 'Zaun'; await ruhe(); R.neuesWort = m.firstChild.textContent;
  // pieces of text side by side
  const s = await neu('<p></p>'); s.firstChild.append('Noch ', '3', ' Steine'); await ruhe(); R.stuecke = s.textContent;
  // titles and the like
  const a = await neu('<button title="Fertig" aria-label="Weiter">×</button><input placeholder="Ort suchen" value="Terrasse"><input type="submit" value="Weiter">'), k = a.querySelector('button'), [i1, i2] = a.querySelectorAll('input');
  R.titel = [k.title, k.getAttribute('aria-label'), i1.placeholder, i1.value, i2.value]; k.title = 'Zaun'; await ruhe(); R.neuerTitel = k.title;
  // a list to choose from: the program reads the German
  const w = await neu('<select><option>Kies</option><option selected>Splitt</option></select>'), sel = w.querySelector('select'); R.wahl = [sel.value, sel.selectedOptions[0].text]; sel.value = 'Kies'; R.gewaehlt = sel.selectedOptions[0].text;
  // what somebody writes stays
  const e = await neu('<textarea>Terrasse</textarea><div contenteditable="true">Terrasse</div><b translate="no">Terrasse</b>'); R.eigenes = [e.querySelector('textarea').value, e.querySelector('div').textContent, e.querySelector('b').textContent];
  // pictures the program writes on, questions, files, a window to print
  const c = document.createElement('canvas').getContext('2d'); c.font = '20px sans-serif'; const lang = c.measureText('Ort suchen').width; R.bild = lang === c.measureText('Find a place').width;
  R.frage = [confirm('Wirklich löschen?'), gefragt[0]];
  R.datei = await new Blob(['Einkaufsliste\\n3 Terrasse\\n'], { type: 'text/plain;charset=utf-8' }).text();
  R.blatt = await new Blob(['<!doctype html><title>Mein Plan</title><h1>Grundriss</h1>'], { type: 'text/html' }).text();
  R.daten = await new Blob(['{"name":"Terrasse"}'], { type: 'application/json' }).text();
  const f = window.open('', '_blank'); if (f) { f.document.write('<!doctype html><title>Mein Plan</title><h1>Grundriss</h1>'); R.fenster = f.document.body.textContent + '/' + f.document.title; f.close(); }
  document.title = 'Mein Plan'; await ruhe(); R.name = document.title;
  const g = await neu('<svg><text>Terrasse</text></svg>'); R.svg = g.textContent;
  // unknown: stays, and is noted
  const x = await neu('<p>Der Schuppen ist neu</p>'); R.offen = [x.textContent, S.offen.has('Der Schuppen ist neu')];
  // the caps of keys are marks of the sentence as well
  const q = await neu('<p><span class="gg-key">R</span> dreht das Haus, <span class="gg-key">Esc</span> <span class="gg-key">X</span> hört auf.</p>'); R.tasten = q.innerHTML;
  // the second table makes whole what the first one has left half German
  const h = await neu('<p>Terrasse, Dachfenster</p>'); R.halb = h.textContent; S.tafel({ ...tafel, Dachfenster: 'roof window' }); await ruhe(); R.ganz = h.textContent;
  // back to German: everything as the program left it, also what is not on the page at this moment
  abseits.remove(); R.abseitsEnglisch = abseits.textContent; S.zeige('de'); await ruhe(); o.append(abseits); await ruhe();
  R.deutsch = [vorher.innerHTML, p.textContent, m.innerHTML, k.title, i1.placeholder, i2.value, sel.selectedOptions[0].text, abseits.textContent, document.title, document.documentElement.lang, s.textContent];
  const d = await neu('<p>Terrasse</p>'); R.bleibtDeutsch = d.textContent; R.frageDeutsch = (confirm('Wirklich löschen?'), gefragt[1]);
  S.zeige('en'); await ruhe(); R.wiederEnglisch = [m.firstChild.textContent, d.textContent];
  // a plot in the United States: feet and dollars, in German metres and euros as ever
  window.GRUNDSTUECK = { ort: { land: 'US' } }; const us = await neu('<p title="Zaun 2,4 m">Zaun: 2,4 m, 3.420 €</p>'); R.fuss = us.innerHTML; S.zeige('de'); await ruhe(); R.meter = us.innerHTML; delete window.GRUNDSTUECK;
  return R;
}"""

with lib.browser() as b:
    if 'schicht' in nur:
        ctx, pg = seite(b); pg.goto(f'http://localhost:{port}/planer/probe/englisch.html'); pg.wait_for_function('window.PROBE', timeout=20000)
        R = pg.evaluate(FAELLE, TAFEL); json.dump(R, open(os.path.join(OUT, 'schicht.json'), 'w'), ensure_ascii=False, indent=1)
        def gleich(name, was, soll): ck(name, R.get(was) == soll, f'{R.get(was)!r} instead of {soll!r}')
        gleich('what stood there before is English', 'vorher', '<p title="Find a place">terrace</p>'); gleich('the page says which language it speaks', 'lang', 'en')
        gleich('a text the program sets is English before anybody sees it', 'text', ['Terrasse', 'terrace']); gleich('… and the next one', 'nochmal', 'Find a place'); gleich('English that comes back stays', 'zurueckgegeben', 'Find a place')
        gleich('a sentence with marks in the English order', 'marken', '<p>To the <i>house</i>: <b class="n">12</b> more stones.</p>'); gleich('a new number in it', 'neueZahl', '<p>To the <i>house</i>: <b class="n">7</b> more stones.</p>')
        gleich('its marks are the same elements', 'dasselbe', [True, 1]); gleich('a new word in it', 'neuesWort', 'To the fence: 7 more stones.'); gleich('pieces side by side are one sentence', 'stuecke', '3 more stones')
        gleich('titles, labels, buttons; what stands in a field stays', 'titel', ['Done', 'Next', 'Find a place', 'Terrasse', 'Next']); gleich('a new title', 'neuerTitel', 'fence')
        gleich('a list to choose from keeps its German values', 'wahl', ['Splitt', 'chippings']); gleich('… and is set by them', 'gewaehlt', 'gravel')
        gleich('what somebody writes, and what is marked, stays', 'eigenes', ['Terrasse', 'Terrasse', 'Terrasse']); gleich('writing in pictures', 'bild', True); gleich('questions', 'frage', [True, 'Really delete?'])
        gleich('a list to save', 'datei', 'Shopping list\n3 terrace\n'); ck('a page to save', '<h1>Floor plan</h1>' in R['blatt'] and '<title>My plan</title>' in R['blatt'], R['blatt']); gleich('data stay as they are', 'daten', '{"name":"Terrasse"}')
        gleich('a window to print', 'fenster', 'Floor plan/My plan'); gleich('the name of the page', 'name', 'My plan'); gleich('writing in drawings', 'svg', 'terrace'); gleich('what has no English stays and is noted', 'offen', ['Der Schuppen ist neu', True])
        gleich('the caps of keys are marks of a sentence', 'tasten', '<p><span class="gg-key">R</span> turns the house, <span class="gg-key">Esc</span> <span class="gg-key">X</span> ends it.</p>')
        gleich('half a table: half the text', 'halb', 'terrace, Dachfenster'); gleich('the second table makes it whole', 'ganz', 'terrace, roof window')
        gleich('back to German: as the program left it', 'deutsch', ['<p title="Ort suchen">Terrasse</p>', 'Ort suchen', '<p>Noch <b class="n">7</b> Steine bis zum <i>Zaun</i>.</p>', 'Zaun', 'Ort suchen', 'Weiter', 'Kies', 'Zaun', 'Mein Plan', 'de', 'Noch 3 Steine'])
        gleich('what comes now stays German', 'bleibtDeutsch', 'Terrasse'); gleich('… and so do the questions', 'frageDeutsch', 'Wirklich löschen?'); gleich('and English again', 'wiederEnglisch', ['To the fence: 7 more stones.', 'terrace'])
        gleich('a plot in the States: feet and dollars', 'fuss', '<p title="fence 7′10″">fence: 7′10″, $3,660</p>'); gleich('… in German metres and euros', 'meter', '<p title="Zaun 2,4 m">Zaun: 2,4 m, 3.420 €</p>')
        bild(pg, 'schicht'); ctx.close()
    if 'schalter' in nur:
        ctx, pg = seite(b); pg.goto(f'http://localhost:{port}/planer/'); pg.wait_for_selector('.gp-beispiel', timeout=20000); pg.wait_for_timeout(300); bild(pg, 'schalter-de')
        ck('German is the first language, whatever the browser speaks', pg.evaluate('document.documentElement.lang') == 'de' and 'Plane deinen Garten in 3D' in pg.inner_text('body'))
        k = pg.locator('.gp-sprache'); ck('the switch is there, once, and says „English“', k.count() == 1 and k.inner_text().strip() == 'English', k.count() and k.inner_text())
        k.click(); pg.wait_for_function("document.documentElement.lang === 'en'", timeout=10000); pg.wait_for_timeout(200); bild(pg, 'schalter-en')
        ck('English without loading the page anew', 'Plan your garden in 3D' in pg.inner_text('body') and 'Garten' not in pg.inner_text('body'), pg.inner_text('body')[:300])
        pg.goto(f'http://localhost:{port}/planer/neu.html'); pg.wait_for_function('window.PLANER', timeout=20000); pg.wait_for_timeout(300)
        ck('the next page is English from the start', pg.evaluate('document.documentElement.lang') == 'en' and pg.locator('.gp-sprache').inner_text().strip() == 'Deutsch'); bild(pg, 'neu-en')
        pg.locator('.gp-sprache').click(); pg.wait_for_function("document.documentElement.lang === 'de'", timeout=5000); ck('and back', 'Grundstück' in pg.inner_text('body'))
        ck('only its own name in the store', pg.evaluate("Object.keys(localStorage).filter(k => !k.startsWith('gp-')).length") == 0 and pg.evaluate('GP_WACHE.verstoesse.length') == 0); ctx.close()
    if 'klein' in nur:
        ctx, pg = seite(b); pg.goto(f'http://localhost:{port}/planer/?sprache=en'); pg.wait_for_selector('.gp-beispiel', timeout=20000); pg.wait_for_timeout(300); bild(pg, 'klein-1'); L = pg.evaluate(offen)
        pg.goto(f'http://localhost:{port}/planer/neu.html#ort=50.9836,11.0276,18.8'); pg.reload(); pg.wait_for_function('window.PLANER && PLANER.karte.fertig() && !PLANER.sammler.laedt()', timeout=20000); pg.wait_for_timeout(500); bild(pg, 'klein-2')
        pg.mouse.click(820, 330); pg.wait_for_function('PLANER.grenze.stand().zu', timeout=10000); pg.wait_for_timeout(300); bild(pg, 'klein-3')
        pg.get_by_role('button', name='This is my plot').click(); pg.wait_for_function('PLANER.S.schritt === 3')
        # (what the services know about the plot comes a moment later, and whose it is stands beneath it)
        pg.wait_for_function("document.querySelector('.gp-quelle')", timeout=20000); pg.wait_for_timeout(700); bild(pg, 'klein-4'); L += pg.evaluate(offen)
        n = pg.evaluate('PLANER.S.name'); ck('a new garden starts with an English name', n == 'My garden' or n.startswith('Garden in '), n)
        ck('not one German word on the small pages, whose data it is included', not L and 'Federal Agency' in pg.evaluate("[...document.querySelectorAll('.gp-quelle')].map(e => e.textContent).join(' ')"), json.dumps([L[:12], pg.evaluate("[...document.querySelectorAll('.gp-quelle')].map(e => e.textContent)")], ensure_ascii=False)); ctx.close()
    ck.errors(errs); ck.done()
