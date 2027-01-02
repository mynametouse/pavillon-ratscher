// planer: the steps after the border. start.js calls them with the panel, the map and the packet.
//   funde(el, karte, paket, { hinein(paket) → a sentence | '', fertig(paket), zurueck(), zeichnet() }) → { weg(), paket(), funde, alles }        step 3, „Das habe ich gefunden“
//       asks the services (src/grund/daten/) for houses, ground, ways and trees, with a bar and a way to stop; what the official ones know is shown at once, OpenStreetMap comes
//       later by itself. On the photo (src/grund/baeume/) all of it can be put right. „Passt so, in 3D öffnen“ works at any moment, with what is there by then (hinein); fertig:
//       the name and the file first. zeichnet: from now on the step draws the border itself. A packet that has been here before is not asked for again.
//       alles: every service has said what it knows. titel, weiter (the main button), fuss (what lies below it), nur (x, y) → is the photo to be searched there,
//       namen (that nothing new may get): „Grundstück ändern“
//   hinein(paket) → a sentence, if it did not work                           step 4, „Hineingehen“: onto the shelf (src/grund/ablage/), then the garden in 3D
import { ABLAGE } from '../src/grund/ablage/ablage.js';
import { DATEN } from '../src/grund/daten/daten.js';
import { VORAB } from '../src/grund/daten/frisch_vorab.js';
import { GRUND } from '../src/grund/grund_schema.js';
import { T } from '../src/grund/grund_text.js';
import { FUNDE } from '../src/grund/baeume/funde.js';
import { FUNDEREIN } from '../src/grund/baeume/funde_rein.js';
import { IDLAGER } from '../src/grund/ideen/id_lager.js';
import { BPLAN } from '../src/grund/karte/bplan.js';
import { HOCHFUND } from '../src/grund/karte/hochfund.js';
import { AUGE } from '../src/grund/baeume/auge.js';
import { HECKENNETZ } from '../src/grund/baeume/hecken_netz.js';
import { KLEINKARTE } from '../src/grund/karte/kleingartenkarte.js';
import { NASS } from '../src/grund/karte/nass.js';
import { SCHREBERANLAGE } from '../src/grund/karte/schreber_anlage.js';
import { SCHREBERLAUBE } from '../src/grund/karte/schreber_laube.js';
import { SCHUTZ } from '../src/grund/karte/schutz.js';
import { SCHUTZBILD } from '../src/grund/karte/schutz_bild.js';
import { BODEN } from '../src/grund/klima/boden.js';
import { KLIMA } from '../src/grund/klima/klima.js';

async function hinein(paket) {
  const r = await ABLAGE.schreib(paket);
  if (!r.ok) return r.text;
  // (an idea brought on the first page has waited for this garden: src/grund/ideen/id_eingang.js)
  const idee = (await IDLAGER.wartet().catch(() => false)) ? '&zeig=idee' : '';
  location.href = 'garten.html?g=' + encodeURIComponent(r.id || paket.id) + idee;
  return '';
}

// the place whose true roofs the browser has (dachformen, below)
let dachort = '';

function funde(el, karte, paket, o) {
  const stopp = new AbortController(),
    foto = FUNDE.foto(karte, paket), // (on its way while the services are asked)
    knopf = (klasse, text, fn) => {
      const b = document.createElement('button');
      Object.assign(b, { type: 'button', className: klasse, textContent: text, onclick: fn });
      return b;
    },
    PASST = o.weiter || T('Passt so, in 3D öffnen');
  let F = null, // the step itself, as soon as there is something to show
    stand = paket,
    geht = false,
    aus = false,
    rest = null, // the slowest service, while the step is shown already: a promise that never fails
    wartet = false,
    haelt = false; // … and right now it is waited for

  // the heights of what stands there, where the state measures them from the air: on their way as well. A second look asks a silent service again
  let hoch = HOCHFUND.fuer(paket),
    gesehen = false,
    hoefe = null; // the yards, ways and sheds are still being read from the photo: a promise that never fails
  // what the second look may know besides: the heights, if they are there by now, the streets and ways of the map, the neighbours' huts
  async function wissen() {
    const p = F ? F.paket() : stand,
      h = await Promise.race([hoch, null]);
    return {
      hoch: h && h.R,
      wege: [...((p.umgebung || {}).wege || []), ...p.bestand.filter(d => d.typ === 'weg')],
      haeuser: lauben ? lauben.andere : [],
    };
  }
  // Where the nets see hedges and trees, bare ones too, they know from the photo alone: they begin as soon as it is there, while the offices still look for the houses, and the search is over sooner
  const baeume = (bild, infrarot) => bild && AUGE.baeume(bild, { grenze: paket.grenze, infrarot });
  foto.bild.then(bild => aus || (bild && HECKENNETZ.voraus(bild)));
  Promise.all([foto.bild, Promise.race([foto.rot, new Promise(ok => setTimeout(ok, 6000, null))])])
    .then(([bild, rot]) => aus || baeume(bild, rot && rot.data))
    .catch(() => {});
  // (only a part of the photo is to be searched: „Grundstück ändern“)
  function nur(L) {
    if (o.nur && L) for (let i = L.length; i--;) if (!o.nur(...FUNDEREIN.mitte(L[i]))) L.splice(i, 1);
    return L;
  }
  async function finde(bild, f) {
    if (gesehen && !(await hoch)) hoch = HOCHFUND.fuer(paket);
    gesehen = true;
    const sucht = SCHREBERLAUBE.samt(huetten, (b, w) => HOCHFUND.finde(b, w, hoch, { ort: paket.ort, sucht: HECKENNETZ.finde })), // prettier-ignore
      L = await AUGE.samt(sucht, wissen)(bild, { ...f, baum: baeume(bild, f.infrarot) });
    nur(L);
    if (L && L.spaeter) {
      const p = (hoefe = L.spaeter = L.spaeter.then(nur));
      p.then(() => hoefe === p && ((hoefe = null), melde()));
      melde();
    }
    if (lauben && L && L.some(d => lauben.eigene.includes(d))) ((steht = true), zeigeAmtliches());
    return L;
  }
  // the line at the foot: what could not be had, and what is still on its way
  let fehlte = '';
  const melde = () => F && !aus && !haelt && F.notiz([fehlte, rest ? T('Weitere Bäume und Zäune kommen gleich dazu.') : hoefe && T('Höfe, Wege und Schuppen kommen gleich dazu.')].filter(Boolean).join(' '), !!(rest || hoefe)); // prettier-ignore

  // two lists of sources, each source once
  const samt = (A, B) => [...(A || []), ...(B || [])].filter((q, i, Q) => Q.findIndex(a => a.was === q.was && a.von === q.von) === i); // prettier-ignore
  // what the services said, in the packet of the border: its own sources stay
  function mit(r) {
    const p = DATEN.paket({ id: paket.id, name: paket.name, ort: paket.ort, grenze: paket.grenze }, r);
    p.quellen = samt(paket.quellen, p.quellen);
    const l = GRUND.lies(p);
    if (!l.paket) console.warn('planer: packet of the services:', l.fehler);
    // (in a colony of allotments a hedge is no taller than allowed, and a small house is a hut)
    const q = SCHREBERANLAGE.huetten(KLEINKARTE.trageEin(l.paket || paket, klein), anlage);
    if (!steht && q.bestand.some(d => d.funktion === 'laube')) ((steht = true), F && zeigeAmtliches());
    return q;
  }
  // the climate of the place comes beside the houses (Open-Meteo); without it the built-in map speaks (KLIMA.schaetze)
  let klima = null;
  KLIMA.hole(paket.ort, { abbruch: stopp.signal })
    .then(k => (klima = k))
    .catch(() => {});
  // … and what the ground is there (the federal soil map): the plants' shelf goes by it until somebody answers its three questions
  let boden = null;
  if (!paket.boden) BODEN.vorschlag(paket.ort, { abbruch: stopp.signal }).then(b => (boden = b)).catch(() => {}); // prettier-ignore
  // … and where a heavy rain gathers there (the federal map, a second): the drawn gardens and the adviser know it from the packet
  let nass = null;
  if (!paket.nass) NASS.fuer(paket).then(n => (nass = n));
  // … and which protected areas it lies in, those of nature first (the federal maps), and which development plan holds there (its state's service)
  const amtlich = document.createElement('div'),
    gebiet = SCHUTZBILD.baue(karte, paket), // (hung in before the finds: it lies below them)
    offen = {}; // what somebody opened or closed stays so when the waters come
  let schutz = paket.schutz || null,
    bplan = paket.bplan || null;
  const liegt = s => ((schutz = s), zeigeAmtliches());
  // … and whether it is a plot in a colony of allotments, where another law holds (the federal map)
  let klein = paket.kleingarten || null,
    anlage = null, // … that reaches so far (SCHREBERANLAGE.wo): a small house the map knows there is a hut
    lauben = null, // … and most of its huts stand on no official map: they are read from the photo, the garden’s own ones are finds, those of the neighbours stand round it
    fern = null, // (… the far ones are still to come: a promise that never fails)
    steht = (paket.bestand || []).some(d => d.funktion === 'laube'); // (its own one, known already or among the finds)
  const kolonie = klein ? Promise.resolve(klein) : KLEINKARTE.fuer(paket),
    wo = kolonie.then(k => (k ? SCHREBERANLAGE.wo(paket) : null)).then(w => (anlage = w)),
    huetten = kolonie.then(k => (k ? SCHREBERLAUBE.hole(paket, { wo, abbruch: stopp.signal }) : null)).then(r => (lauben = r)); // prettier-ignore
  huetten.then(r => r && (fern = r.fern.then(() => (fern = null))));
  if (!klein) kolonie.then(k => ((klein = KLEINKARTE.trageEin(paket, k).kleingarten || null), k && (zeigeAmtliches(), F && !aus && F.neu()))); // prettier-ignore
  if (!schutz) SCHUTZ.fuer(paket, { zuerst: liegt }).then(liegt);
  if (!bplan) BPLAN.fuer(paket).then(b => ((bplan = b), zeigeAmtliches()));
  const benannt = p => {
    if (F) p = F.gemerkt(p);
    if (klima) p = KLIMA.trageEin(p, klima);
    if (boden) p = BODEN.trageEin(p, boden);
    p = SCHREBERLAUBE.trageEin(SCHREBERANLAGE.huetten(p, anlage), lauben);
    return { ...KLEINKARTE.trageEin(BPLAN.trageEin(SCHUTZ.trageEin(NASS.trageEin(p, nass), schutz), bplan), klein), name: paket.name }; // prettier-ignore
  };
  // on the photo not before its box explains it. Of several development plans the one is hatched that the mouse points at in the list
  let plaene = [],
    zeigt = null;
  function zeichne() {
    const L = SCHUTZ.lies(schutz).filter(g => g.flaechen).map(g => ({ ...g, farbe: SCHUTZ.WASSER.has(g.art) ? 'wasser' : 'natur' })), // prettier-ignore
      allein = plaene.filter(p => p.vorn).length === 1;
    for (const g of L) g.offen = offen[g.farbe];
    for (const p of plaene)
      if (p === zeigt || (p.vorn && p.flaechen)) L.push({ ...p, farbe: 'plan', offen: offen.plan && (zeigt ? p === zeigt : allein) }); // prettier-ignore
    gebiet.zeige(F && !aus ? L : []);
  }
  // one line each beneath „Das habe ich gefunden“, what it means behind it; where nothing may be changed at all it stands open
  function kasten(art, satz, auf, ...absaetze) {
    const d = document.createElement('details'),
      s = document.createElement('summary'),
      b = document.createElement('b');
    d.className = art;
    d.open = offen[art] ??= auf;
    d.ontoggle = () => ((offen[art] = d.open), zeichne());
    b.textContent = satz;
    s.append(b);
    d.append(s, ...absaetze);
    return d;
  }
  function absatz(text, links) {
    const p = document.createElement('p');
    p.append(text);
    links.forEach(({ wort, link, wo }, i) => {
      const a = document.createElement('a'),
        s = document.createElement('span');
      Object.assign(a, { href: link, target: '_blank', rel: 'noopener', textContent: wort });
      Object.assign(s, { translate: false, textContent: `\u00a0(${wo})` });
      p.append(i ? '\u00a0· ' : ' ', a, ...(wo ? [s] : []));
    });
    return p;
  }
  // (the summerhouse of an allotment is on no official map, but the adviser counts it: the tool for a shed is in the hand and in sight)
  function laube() {
    const w = el.querySelector('[data-wz=schuppen]');
    if (!w) return;
    if (w.getAttribute('aria-pressed') !== 'true') w.click();
    w.scrollIntoView({ block: 'center' });
  }
  function zeigeAmtliches() {
    const land = paket.ort.bundesland,
      quelle = Q => {
        const p = absatz(T('Quelle:'), Q.map(q => ({ wort: `${q.von}, ${q.lizenz}`, link: q.link }))); // prettier-ignore
        p.className = 'gp-quelle';
        return p;
      },
      K = [
        ...KLEINKARTE.saetze(klein).map(z =>
          kasten(
            'klein',
            z.satz,
            z.offen,
            absatz(z.rat, [z]),
            ...(steht ? [] : [knopf('', T('Meine Laube einzeichnen'), laube)]),
            quelle(z.quellen)
          )
        ),
        ...SCHUTZ.saetze(schutz, land).map(z => kasten(z.wasser ? 'wasser' : 'natur', z.satz, z.offen, absatz(z.rat, [z]), quelle(z.quellen))), // prettier-ignore
      ],
      b = BPLAN.zeile(bplan);
    ((plaene = b ? b.plaene : []), (zeigt = null));
    if (b) {
      const liste = plaene.map(p => absatz(p.wort + (p.links.length ? ':' : ''), p.links));
      if (plaene.length > 1 && plaene.some(p => p.flaechen))
        plaene.forEach((p, i) => {
          liste[i].className = 'gp-zeigt';
          for (const [art, q] of [
            ['pointerenter', p],
            ['focusin', p],
            ['pointerleave', null],
            ['focusout', null],
          ])
            liste[i].addEventListener(art, () => ((zeigt = q), zeichne()));
        });
      K.push(
        kasten(
          'plan',
          b.satz,
          false,
          absatz(b.rat, []),
          ...liste,
          quelle([BPLAN.quelle(land, bplan.stand)].filter(Boolean))
        )
      );
    }
    amtlich.className = 'gp-schutz';
    amtlich.replaceChildren(...K);
    zeichne();
  }
  async function los(p) {
    if (geht) return;
    // (somebody goes on before the ways and fences are there, the yards, or the huts of the colony: a few seconds are waited for them, a second click goes at once)
    const noch = [
      [rest, 10, T('Einen Augenblick, Wege und Zäune kommen noch. Ein zweiter Klick öffnet sofort.')],
      [hoefe, 6, T('Einen Augenblick, Höfe und Wege kommen noch. Ein zweiter Klick öffnet sofort.')],
      [fern, 3, T('Einen Augenblick, die Lauben ringsum kommen noch. Ein zweiter Klick öffnet sofort.')],
    ].filter(q => q[0]);
    if (noch.length && F && !wartet) {
      wartet = haelt = true;
      F.notiz(noch[0][2], true);
      await Promise.all(noch.map(([p, s]) => Promise.race([p, new Promise(ok => setTimeout(ok, s * 1000))])));
      haelt = false;
      if (aus || geht) return;
      const q = F.paket();
      p = { ...q, quellen: samt(q.quellen, p.quellen) };
    }
    geht = true;
    stopp.abort();
    const satz = await o.hinein(benannt(p));
    geht = false;
    if (satz) F ? F.notiz(satz) : (zeile.textContent = satz);
  }

  // ---------------- while the services are asked ----------------
  FUNDE.stil();
  const tafel = document.createElement('div'),
    zeile = document.createElement('p'),
    balken = document.createElement('i');
  tafel.className = 'gp-fu';
  tafel.innerHTML = '<header><h2></h2></header><section class="gp-fu-karte"><div class="gp-fu-such" role="status"><i></i></div><div class="gp-fu-balken"></div></section><footer class="gp-fu-unten"><div class="gp-fu-schritt"></div></footer>'; // prettier-ignore
  tafel.querySelector('h2').textContent = T('Ich sehe mich um');
  zeile.textContent = T('Häuser, Gelände und Bäume werden geholt …');
  tafel.querySelector('.gp-fu-such').append(zeile);
  tafel.querySelector('.gp-fu-balken').append(balken);
  tafel
    .querySelector('.gp-fu-karte')
    .append(knopf('gp-fu-link', T('Abbrechen und selbst setzen'), () => stopp.abort()));
  tafel.querySelector('.gp-fu-schritt').append(knopf('gp-fu-k voll gp-fu-weiter', PASST, () => los(stand)));
  el.replaceChildren(tafel);

  // ---------------- what was found, on the photo ----------------
  function zeige(p) {
    stand = p;
    if (F) return F.dazu(p);
    if (o.zeichnet) o.zeichnet();
    F = FUNDE.baue(el, karte, p, {
      foto,
      finde,
      weiter: PASST,
      titel: o.titel,
      namen: o.namen,
      fertig: los,
      hausfrage: () => !klein,
      fuss: o.fuss || [knopf('gp-fu-link', T('Name ändern oder als Datei speichern'), () => (stopp.abort(), o.fertig(benannt(F.paket()))))], // prettier-ignore
    });
    el.querySelector('.gp-fu>header').after(amtlich);
    zeigeAmtliches();
    Promise.all([foto.bild, foto.rot]).then(dachformen);
  }
  // The true roofs of the houses weigh some megabytes, may not be kept and are asked for anew whenever the garden opens (daten/frisch.js). Fetched here already, when map and photo stand
  // and behind everything else, the browser has them by then. Once for a place; given up with this step; not for somebody who saves data
  async function dachformen() {
    const p = F.paket(),
      k = [p.ort.lat, p.ort.lon].join();
    if (navigator.connection && navigator.connection.saveData) return;
    while (!karte.fertig() && !stopp.signal.aborted) await new Promise(ok => setTimeout(ok, 400));
    if (stopp.signal.aborted || k === dachort) return;
    dachort = k;
    if (!(await VORAB.voraus(p, { abbruch: stopp.signal })) && dachort === k) dachort = '';
  }
  // what is missing, in one sentence: the service's own, or of several only what they would have brought
  const BRINGT = [[/Häuser|Gebäude/, 'Häuser'], [/Gelände|Höhen/, 'Gelände'], [/amtlichen? Karte/, 'Häuser, Wege und Straßen'], [/OpenStreetMap/, 'OpenStreetMap']]; // prettier-ignore
  function fehlt(r) {
    const H = r.hinweise || [],
      W = BRINGT.filter(([m]) => H.some(s => m.test(s))).map(q => T(q[1]));
    return W.length < 2 ? H[0] || '' : T('Gerade nicht vollständig zu bekommen: {was}. Du kannst trotzdem weitermachen.', { was: W.join(', ') }); // prettier-ignore
  }
  if ((paket.bestand || []).length || (paket.umgebung && (paket.umgebung.haeuser || []).length)) zeige(paket);
  else {
    const alles = DATEN.hole(
      { ort: paket.ort, grenze: paket.grenze },
      {
        radius: 120,
        abbruch: stopp.signal,
        meldung(text, anteil) {
          if (F || aus) return;
          balken.style.width = Math.round(anteil * 100) + '%';
          if (text) zeile.textContent = text;
        },
        zwischen(r) {
          if (aus) return;
          zeige(mit(r));
          ((rest = alles), (fehlte = fehlt(r)));
          melde();
        },
      }
    )
      .then(r => {
        if (aus || geht) return;
        zeige(mit(r));
        fehlte = fehlt(r);
      })
      .catch(e => {
        if (aus || geht) return;
        if (!F) zeige(paket);
        fehlte = e && e.art === 'abbruch' ? '' : T('Häuser und Gelände ließen sich nicht holen. Du kannst trotzdem weitermachen.'); // prettier-ignore
      })
      .finally(() => ((rest = null), geht || melde()));
  }

  return {
    paket: () => (F ? F.paket() : stand),
    get funde() {
      return F;
    },
    get alles() {
      return !!F && !rest;
    },
    weg() {
      aus = true;
      stopp.abort();
      gebiet.weg();
      if (F) F.weg();
      else el.replaceChildren();
    },
  };
}
export const WEITER = { funde, hinein };
