// ===================== entwurf 25: what stands beside the plan (ENTTAFEL, pure) =====================
// The words, photos and lists of the window (entwurf_fenster.js), each as HTML: the wishes to click, the garden with what is in it, one place with what could stand there instead, what can
// still be put in, the row of gardens. Nothing in here is a form: one points at a picture or a name.
//   o = { T, foto(art, id, 'tag' | 'abend') → address or '' }     art: 'thema' (a whole garden), 'ecke' (a ready-made corner), 'wunsch' (a picture of its own)
//   ENTTAFEL.wuensche(S, o)   .idee(S, o)   .garten(S, o)   .platz(S, o, id, ideen)   .dazu(S, o)   .reihe(S, o)
import { ENTBILD } from './entwurf_bild.js';
import { ENTFRAGEN } from './entwurf_fragen.js';
import { ENTVORLAGEN } from './entwurf_vorlagen.js';
import { ENTWANDEL } from './entwurf_wandel.js';
import { ENTWUNSCH } from './entwurf_wuensche.js';
export const ENTTAFEL = (() => {
  const esc = s =>
      String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]),
    ERST = 15; // so many wishes are seen at first
  // the photo that says what an entry of the offer is like (its id, or what a place is)
  const FOTO = {
    ziel: ['ecke', 'kaffeetafel'],
    kueche: ['thema', 'bauerngarten'],
    spiel: ['ecke', 'kinderecke'],
    wasser: ['ecke', 'teich'],
    feuer: ['ecke', 'feuerplatz'],
    hof: ['ecke', 'kompostecke'],
    laube: ['ecke', 'regenplatz'],
    sauna: ['thema', 'skandinavisch'],
    gewaechs: ['wunsch', 'gewaechs'],
    werkstatt: ['ecke', 'werkbank'],
    'teil-nutz': ['thema', 'bauerngarten'],
    'teil-obst': ['ecke', 'insel-apfel'],
    'teil-wiese': ['ecke', 'picknick'],
    'teil-teich': ['thema', 'wassergarten'],
    'teil-wald': ['thema', 'waldgarten'],
    'teil-spiel': ['thema', 'familiengarten'],
    'teil-fest': ['thema', 'tafelgarten'],
    'teil-stauden': ['thema', 'landhaus'],
    'teil-tiere': ['wunsch', 'huehner'],
    'teil-weide': ['wunsch', 'schafe'],
    'teil-ruhe': ['thema', 'skandinavisch'],
    'teil-gast': ['ecke', 'schaeferwagen'],
    'teil-werk': ['ecke', 'werkbank'],
    'teil-feld': ['wunsch', 'acker'],
    'teil-wild': ['ecke', 'insel-nuss'],
    rasen: ['thema', 'familiengarten'],
    wiese: ['thema', 'naturgarten'],
    obst: ['ecke', 'insel-apfel'],
    hain: ['ecke', 'insel-nuss'],
    beet: ['thema', 'landhaus'],
  };
  const fotoVon = id => FOTO[id] || (/^ecke-/.test(id) ? ['ecke', id.slice(5)] : null);
  // the photo itself (its evening comes when somebody points at it: entwurf_fenster.js); without photos a corner is drawn, a garden shows its own plan
  function bild(o, f, extra = '') {
    const [art, id] = f || [],
      tag = art && o.foto ? o.foto(art, id, 'tag') : '';
    return `<span class="ew-foto">${tag ? `<img src="${esc(tag)}" alt="" loading="lazy" decoding="async" draggable="false" data-abend="${esc(o.foto(art, id, 'abend'))}">` : art === 'ecke' ? ENTBILD.eckbild(id) : ''}${extra}</span>`;
  }
  const chip = (T, e, id, name, an, mehr = '') => `<button type="button" class="ew-chip${mehr}" data-e="${e}" data-id="${esc(id)}"${an === null ? '' : ` aria-pressed="${!!an}"`}>${esc(T(name))}</button>`; // prettier-ignore

  // ---------------- what somebody would like to do here ----------------
  function wuensche(S, o) {
    const T = o.T,
      W = S.antworten.wuensche || [],
      alle = ENTWUNSCH.fuer(S.L),
      // (what is chosen stays in sight)
      L = S.alles ? alle : alle.filter((w, i) => i < ERST || W.includes(w.id)),
      kachel = w => {
        const an = W.includes(w.id),
          da = S.D && ENTWUNSCH.da(S.D, w.id),
          ohne = an && S.D && !da && !S.rechnet;
        return `<button type="button" class="ew-k" data-e="wunsch" data-id="${w.id}" aria-pressed="${an}">${bild(o, w.foto, '<i class="ew-haken" aria-hidden="true">✓</i>')}<span class="n">${esc(T(w.name))}</span>${ohne ? `<span class="s nein">${esc(T('kein Platz mehr'))}</span>` : !an && da && da !== true ? `<span class="s">${esc(T('schon im Plan'))}</span>` : ''}</button>`; // prettier-ignore
      },
      F = ENTFRAGEN.FRAGEN.filter(f => !f.alt && f.id !== 'wuensche' && !(o.ohne || []).includes(f.id)),
      start = ENTWUNSCH.start(S.L);
    return `<div class="ew-w"><h3>${esc(T('Was möchtest du hier machen?'))}</h3><p>${esc(T('Klick an, was dir gefällt. Der Plan daneben wächst mit, und alles lässt sich danach noch verschieben.'))}</p>
<div class="ew-start"><span>${esc(T('Zum Anfangen:'))}</span>${start.map(s => chip(T, 'start', s.id, s.name, S.start === s.id)).join('')}${chip(T, 'zufall', '', 'Überrasch mich', null)}</div>
<div class="ew-kacheln">${L.map(kachel).join('')}</div>${alle.length > L.length ? `<button type="button" class="ew-b ew-voll" data-e="alles" style="max-width:300px;margin-top:18px">${esc(T('{n} weitere Ideen', { n: alle.length - L.length }))}</button>` : ''}
${F.map(f => {
  const a = S.antworten[f.id];
  return `<div class="ew-frage"><h4>${esc(T(f.frage))}</h4><div>${f.opt.map(q => `<button type="button" class="ew-chip" data-e="antwort" data-f="${f.id}" data-id="${q.id}" aria-pressed="${Array.isArray(a) ? a.includes(q.id) : a === q.id}">${esc(T(q.name))}</button>`).join('')}</div><p>${esc(T(f.warum))}</p></div>`;
}).join('')}
<div class="ew-frage"><h4>${esc(T('Zeig es im Plan'))}</h4><div>${ENTFRAGEN.ZEIGEN.map(z => {
      const n = (S.info[z.id] || []).length;
      return `<button type="button" class="ew-chip zeig" data-e="zeig" data-id="${z.id}" aria-pressed="${S.zeigt === z.id}" title="${esc(T(z.satz))}">${esc(T(z.name))}${n ? ` (${n})` : ''}</button>`;
    }).join('')}</div><p>${esc(T('Was wir nicht wissen können: Klick es an und dann auf die Stelle im Plan.'))}${Object.values(S.info).some(v => v && v.length) ? ` <button type="button" class="ew-text" data-e="zeigweg">${esc(T('Zeichen wieder wegnehmen'))}</button>` : ''}</p></div>
<h4 class="ew-abs">${esc(T('Das haben wir gesehen'))}</h4><ul class="ew-befund">${S.L.befund.map(b => `<li><b>${esc(b.satz)}</b><span>${esc(b.folge)}</span></li>`).join('')}</ul></div>`; // prettier-ignore
  }

  // ---------------- which garden it is, under the small plan ----------------
  const zahl = (S, v, d = 0) => v.toLocaleString((S.doc && S.doc.documentElement.lang) || 'de', { maximumFractionDigits: d }), // prettier-ignore
    pflege = (S, D) => zahl(S, D.guete.zahlen.stundenWoche, 1);
  function idee(S, o) {
    const T = o.T,
      D = S.D;
    if (!D) return `<div class="ew-idee"><p class="ew-leise">${esc(T(S.fehlt ? 'Für diesen Garten ist hier kein Platz. Nimm einen Wunsch heraus.' : 'Der erste Vorschlag wird gerade gezeichnet.'))}</p></div>`; // prettier-ignore
    const ohne = (S.antworten.wuensche || []).filter(id => !ENTWUNSCH.da(D, id)).map(id => T(ENTWUNSCH.finde(id).name));
    return `<div class="ew-idee"><h3><span>${esc(D.text.name)}</span><button type="button" class="ew-b ew-rund" data-e="naechster" data-id="-1" aria-label="${esc(T('Der Garten davor'))}">‹</button><button type="button" class="ew-b ew-rund" data-e="naechster" data-id="1" aria-label="${esc(T('Der nächste Garten'))}">›</button></h3><p>${esc(D.text.idee)}</p>${ohne.length && !S.rechnet ? `<p class="nein">${esc(ohne.length > 1 ? T('Dafür reicht der Platz nicht mehr: {namen}.', { namen: ohne.join(', ') }) : T('Dafür reicht der Platz nicht mehr: {namen}.', { namen: ohne[0] }))}</p>` : `<p class="zahl">${esc(T('Rund {h} Stunden Pflege in der Woche.', { h: pflege(S, D) }))}</p>`}<div class="ew-tat"><button type="button" class="ew-b ew-haupt" data-e="seite" data-id="garten">${esc(T('Garten ansehen und ändern'))}</button></div></div>`; // prettier-ignore
  }

  // ---------------- the garden and what is in it ----------------
  const REIHE = { terrasse: 0, mitte: 1, raum: 2, ecke: 2, fuell: 4 };
  function liste(S, T) {
    const P = ENTWANDEL.plaetze(S.D),
      teile = P.filter(p => p.art === 'teil'),
      zeile = (p, mehr = '') => `<li><button type="button" class="ew-platz${mehr}" data-e="platz" data-id="${esc(p.id)}"><span>${esc(T(p.name))}</span><small>${zahl(S, Math.round(p.m2))} m²</small></button></li>`, // prettier-ignore
      nah = P.filter(p => p.art !== 'teil' && !p.teil && !(p.art === 'fuell' && p.m2 < 20)).sort((a, b) => REIHE[a.art] - REIHE[b.art] || b.m2 - a.m2); // prettier-ignore
    return (
      (teile.length
        ? `<h4>${esc(T(S.L.haus ? 'Am Haus' : 'Um den Hauptplatz'))}</h4>`
        : `<h4>${esc(T('Das ist drin'))}</h4>`) +
      `<ul>${nah.map(p => zeile(p)).join('')}</ul>` +
      (teile.length
        ? `<h4>${esc(T('Weiter draußen'))}</h4><ul>${teile.sort((a, b) => b.m2 - a.m2).map(z => zeile(z, ' teil') + P.filter(p => p.art !== 'teil' && 'z' + p.teil === z.id).map(p => zeile(p, ' in')).join('')).join('')}</ul>` // prettier-ignore
        : '')
    );
  }
  function garten(S, o) {
    const T = o.T,
      D = S.D,
      Z = D.guete.zahlen,
      VOR = T('Vorher fragen'),
      vorher = D.text.warum.filter(w => w.was === VOR),
      warum = D.text.warum.filter(w => w.was !== VOR),
      offen = D.raum.mitte && D.raum.mitte.art === 'wiese' ? 'Wiese' : 'Rasen';
    return `<div class="ew-g"><h3>${esc(D.text.name)}</h3><p>${esc(D.text.idee)}</p>
<ul class="ew-zahlen"><li><b>${pflege(S, D)} h</b><span>${esc(T('Pflege je Woche'))}</span></li><li><b>${zahl(S, Math.round(Z.offen))} m²</b><span>${esc(T(offen))}</span></li><li><b>${zahl(S, Math.round(D.L.typ.garten))} m²</b><span>${esc(T('Garten'))}</span></li></ul>
<button type="button" class="ew-b ew-voll" data-e="tafel" data-id="dazu">${esc(T('Etwas dazustellen'))}</button>
${liste(S, T)}
${vorher.length ? `<h4>${esc(VOR)}</h4><p>${esc(vorher[0].satz)}</p>` : ''}
<details${S.warum ? ' open' : ''} data-d="warum"><summary>${esc(T('Warum liegt alles so?'))}</summary><ul class="ew-warum">${warum.map(w => `<li><b>${esc(w.was)}</b>${w.m2 ? ` <small>${zahl(S, w.m2)} m²</small>` : ''}<br>${esc(w.satz)}</li>`).join('')}</ul></details>
<details data-d="pruefen"><summary>${esc(T('Wie gut ist der Entwurf?'))}</summary><ul class="ew-warum">${D.guete.teile.map(t => `<li><b>${esc(T(t.name))}</b> <small>${zahl(S, Math.round(t.wert * 100))} %</small><br>${esc(t.satz)}</li>`).join('')}</ul></details></div>`; // prettier-ignore
  }

  // ---------------- one place, and what could stand there instead ----------------
  const zurueck = T => `<button type="button" class="ew-text" data-e="tafel" data-id="">${esc(T('Zurück zum ganzen Garten'))}</button>`; // prettier-ignore
  function platz(S, o, id, ideen) {
    const T = o.T,
      D = S.D,
      p = ENTWANDEL.platz(D, id);
    if (!p) return garten(S, o);
    const w = D.text.warum.find(x => x.was === T(p.name) && (p.art !== 'teil' || x.m2 === Math.round(p.m2))),
      f = fotoVon(p.was),
      B = bild(o, f),
      satz = w ? w.satz : p.kurz ? T(p.kurz) + '.' : '',
      zieh = p.art === 'teil' ? T('Zieh den Bereich auf einen anderen, dann tauschen sie. An den runden Griffen verschiebst du seine Seiten.') : p.kann.schieben ? T('Zieh den Platz im Plan dorthin, wo du ihn haben möchtest.') : ''; // prettier-ignore
    return `<div class="ew-g">${zurueck(T)}<div class="ew-gross">${/<img|<svg/.test(B) ? B : ''}</div><h3>${esc(T(p.name))}</h3><p class="ew-leise">${zahl(S, Math.round(p.m2))} m²</p><p>${esc(satz)}</p>${zieh ? `<p class="ew-leise">${esc(zieh)}</p>` : ''}
${ideen === null ? '' : ideen && ideen.length ? `<h4>${esc(T('Hier lieber …'))}</h4><div class="ew-zwei">${ideen.map((q, i) => `<button type="button" class="ew-k" data-e="idee" data-id="${i}" title="${esc(T(q.kurz))}">${bild(o, fotoVon(q.anders ? p.was : String([].concat(q.was.neu)[0])), S.skizzen && S.skizzen[i] ? `<img class="plan" src="${S.skizzen[i]}" alt="">` : '')}<span class="n">${esc(q.anders ? T('Anders eingerichtet') : T(q.name))}</span></button>`).join('')}</div>` : ''}</div>`; // prettier-ignore
  }

  // ---------------- what can still be put in ----------------
  function dazu(S, o) {
    const T = o.T,
      A = ENTWANDEL.angebot(S.D),
      gruppen = [...(A.some(a => a.gruppe === 'teil') ? [['teil', 'Ein ganzer Bereich']] : []), ...ENTWANDEL.GRUPPEN],
      karte = a => {
        const nein = a.da || a.wert < 0.06,
          sagt = a.da ? T('ist schon drin') : nein ? a.satz || T('passt hier nicht') : '';
        return `<button type="button" class="ew-k" data-e="stell" data-id="${esc([].concat(a.id).join(','))}"${nein ? ' disabled' : ''} title="${esc(T(a.kurz))}">${bild(o, fotoVon([].concat(a.id)[0]))}<span class="n">${esc(T(a.name))}</span>${sagt ? `<span class="s">${esc(sagt)}</span>` : ''}</button>`; // prettier-ignore
      };
    return `<div class="ew-g ew-zug">${zurueck(T)}<h3 style="margin-top:9px">${esc(T('Etwas dazustellen'))}</h3><p class="ew-leise">${esc(T('Ein Klick stellt es an den besten Platz. Oder zieh es auf den Plan, genau dorthin, wo du es haben möchtest.'))}</p>${gruppen
      .map(([id, name]) => {
        const L = A.filter(a => a.gruppe === id).sort((a, b) => a.da - b.da || b.wert - a.wert);
        return L.length ? `<h4>${esc(T(name))}</h4><div class="ew-zwei">${L.map(karte).join('')}</div>` : '';
      })
      .join('')}</div>`; // prettier-ignore
  }

  // ---------------- the row of gardens ----------------
  // S.reihe: [{ id, name }], S.plaene: Map id → { url } its plan on this plot, as soon as it is drawn; the changed one comes first
  function reihe(S, o) {
    const T = o.T;
    return `<div class="ew-reihe" role="group" aria-label="${esc(T('Andere Gärten für dieses Grundstück'))}">${S.eigen ? `<button type="button" class="ew-k eigen" data-e="eigen" aria-pressed="${S.D === S.eigen.D}"><span class="ew-foto">${S.eigen.url ? `<img src="${S.eigen.url}" alt="">` : ''}</span><span class="n">${esc(T('Dein Entwurf'))}</span></button>` : ''}${S.reihe
      .map(r => {
        const p = S.plaene.get(r.id),
          V = ENTVORLAGEN.finde(r.id) || {},
          an = S.D && S.D.K.id === r.id && !(S.eigen && S.D === S.eigen.D),
          B = bild(o, ['thema', r.id], p ? `<img class="plan" src="${p.url}" alt="">` : '');
        return `<button type="button" class="ew-k" data-e="thema" data-id="${esc(r.id)}" aria-pressed="${!!an}" title="${esc(T(V.idee || ''))}">${B}<span class="n">${esc(T(r.name))}</span></button>`; // prettier-ignore
      })
      .join('')}</div>`; // prettier-ignore
  }
  return { wuensche, idee, garten, platz, dazu, reihe, fotoVon, bild };
})();
