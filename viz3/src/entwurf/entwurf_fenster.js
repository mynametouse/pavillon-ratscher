// ===================== entwurf 12: „Vorschläge für dein Grundstück“ (ENTFENSTER) =====================
// Falko, 28.12.2026, 0:51: „… individuelle Vorschläge fürs gesamte Grundstück …, die man sich als Vorschlag anschauen kann … fertige Ecken … Fragen beantworten und Zusatzinfos geben“, 17:09:
// „… fragen zu präferenzen des nutzers oder nutzungszwecken auf dessen basis dann ein perfekte individuelle vorschläge … zunächst als 2d zeichnung für anpassungen und anschließender 3d darstellung“.
// One window, two ways to look at it. „Wünsche“: photos of what one could do here, beside them the plan of a garden that grows with every click. „Garten“: the same plan, large, to take hold of:
// every place can be moved, made larger or smaller, swapped, taken out, others put in, or another garden chosen from the row below. Then it goes into 3D, and from there back again.
// Needs nothing but the DOM, so it runs on any page. What it looks like: entwurf_stil.js; the plan: entwurf_tisch.js; what stands beside it: entwurf_tafel.js; the changes: entwurf_wandel.js.
//   ENTFENSTER.oeffne({ site, el, T, zeig, plan, abstand, darf, licht, nachsehen, art, foto, vorschlaege, antworten, info, legen(D), merke({ antworten, info, plan }), ohne }) → { zu(), S, … }
//     site: see ENTLAGE.lies     legen: what „In 3D ansehen“ does (without it the button is not there)     offen(an): true as it opens, false as it closes – it covers everything, so whoever draws a 3D picture behind it can rest
//     zeig: the window opens with this garden, the id of an idea or a design (that one as it is)     plan: { id, form, o } the garden somebody left here (as merke got it)     T(satz, werte): the page's translation, whole German sentences with { places } as keys (ENTWORTE)
//     abstand, darf …: law and climate, see ENTPFLANZ     foto(art, id, wann): the address of a photo, or '' (entwurf_tafel.js)
//     vorschlaege({ antworten, info }, da) → false, or it draws all the gardens beside the page and says da({ id, url, o }) for each; without it the window draws them itself when nothing else is to do
import { ENTWURF } from './entwurf.js';
import { ENTBILD } from './entwurf_bild.js';
import { ENTFRAGEN } from './entwurf_fragen.js';
import { ENTSTIL } from './entwurf_stil.js';
import { ENTTAFEL } from './entwurf_tafel.js';
import { ENTTISCH } from './entwurf_tisch.js';
import { ENTVORLAGEN } from './entwurf_vorlagen.js';
import { ENTWANDEL } from './entwurf_wandel.js';
import { ENTWORTE } from './entwurf_worte.js';
import { ENTWUNSCH } from './entwurf_wuensche.js';
export const ENTFENSTER = (() => {
  const CSS = `
.entw{position:fixed;inset:0;z-index:9000;display:grid;grid-template-columns:304px 1fr;grid-template-rows:56px 1fr;background:#f3f4ee;color:#1e251b;font:14px/1.42 var(--f-body,system-ui,"Segoe UI",sans-serif)}
.entw *{box-sizing:border-box}.entw button{font:inherit;color:inherit;cursor:pointer;border:0;background:none}
.entw-kopf{grid-column:1/3;display:flex;align-items:center;gap:12px;padding:0 16px;background:#fff;border-bottom:1px solid #dfe2d6}
.entw-kopf h2{font-family:var(--f-display,inherit);font-size:18px;margin:0;font-weight:650}.entw-kopf .sp{flex:1}.entw-lauf{color:#66705c;font-size:13px;min-width:190px;text-align:right}
.entw-x{width:34px;height:34px;border-radius:9px;font-size:20px!important}.entw-x:hover{background:#eef0e8}`;
  const esc = s =>
    String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  function oeffne(o) {
    // (the sentences of a design are finished when they come; what stands in tables – names, questions, answers – is translated here)
    if (o.T) ENTWORTE.sprache(o.T);
    const T = ENTWORTE.T,
      doc = (o.el || document.body).ownerDocument,
      el = doc.createElement('section'),
      S = {
        doc,
        antworten: ENTWUNSCH.ausAlt({ ...(o.antworten || {}) }),
        info: { ...(o.info || {}) },
        L: null,
        D: null, // the garden on the table
        seite: 'wunsch', // … and which way one looks at it: 'wunsch' | 'garten'
        tafel: '', // what stands beside the large plan: '' | 'dazu'
        wahl: null, // the chosen place
        fest: null, // the idea somebody has chosen himself: it stays, whatever he wishes for
        reihe: [], // all ideas, what suits best first …
        plaene: new Map(), // … and their plans on this plot: id → { url, o, D? }
        eigen: null, // the garden somebody has changed: { D, url }
        zurueck: [],
        vor: [],
        ideen: null,
        skizzen: [],
        alles: false,
        start: null,
        zeigt: null,
        rechnet: false,
        fehlt: false,
        lauf: 0,
        nebenher: 0,
        zeilen: [], // changes that wait for their turn
      },
      tafel = { T, foto: o.foto, ohne: o.ohne };
    el.className = 'entw ew';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-label', T('Vorschläge für dein Grundstück'));
    const knopf = (was, zeichen, name) => `<button type="button" class="ew-b ew-rund" data-e="${was}" aria-label="${esc(T(name))}" title="${esc(T(name))}" disabled>${zeichen}</button>`; // prettier-ignore
    el.innerHTML = `<style>${CSS}${ENTSTIL}</style><header class="entw-kopf"><h2>${T('Vorschläge für dein Grundstück')}</h2><div class="ew-schalter" role="tablist"><button type="button" role="tab" data-e="seite" data-id="wunsch">${esc(T('Wünsche'))}</button><button type="button" role="tab" data-e="seite" data-id="garten">${esc(T('Garten'))}</button></div><span class="sp"></span><span class="entw-lauf" aria-live="polite"></span>${knopf('zurueck', '↶', 'Rückgängig')}${knopf('vor', '↷', 'Wiederholen')}${o.legen ? `<button type="button" class="ew-b ew-3d" data-e="legen" disabled>${esc(T('In 3D ansehen'))}</button>` : ''}<button type="button" class="entw-x" data-e="zu" aria-label="${esc(T('Schließen'))}">×</button></header><div class="ew-links"></div><div class="ew-rechts"><div class="ew-tisch"><div class="ew-plan"></div><p class="ew-hinweis" role="status" hidden></p></div><div class="ew-unten"></div></div>`; // prettier-ignore
    (o.el || document.body).append(el);
    const q = k => el.querySelector(k),
      [links, unten, lauf, hinweis] = ['.ew-links', '.ew-unten', '.entw-lauf', '.ew-hinweis'].map(q);

    // ---------------- calculating in small pieces: the page stays awake, the newest question wins ----------------
    const wissen = Object.fromEntries(['abstand', 'darf', 'gern', 'licht', 'nachsehen', 'art'].filter(k => o[k]).map(k => [k, o[k]])), // prettier-ignore
      pause = () => new Promise(r => setTimeout(r, 0));
    // → what the generator says at last; undefined: something new was asked meanwhile
    async function gemach(g, gilt) {
      for (;;) {
        await pause();
        if (!gilt()) return undefined;
        const s = g.next();
        if (s.done) return s.value;
      }
    }
    const male = (K, w, gilt) => gemach(ENTWURF.schritte(S.L, K, S.antworten, { versuche: 4, ...wissen, ...w }), gilt),
      neueFrage = () => {
        const nr = ++S.lauf;
        S.zeilen = [];
        return () => nr === S.lauf && el.isConnected;
      },
      fehlen = D => (S.antworten.wuensche || []).filter(id => !ENTWUNSCH.da(D, id)),
      sage = t => (lauf.textContent = t || '');
    let uhr = 0;
    function melde(satz, art = '', mitZurueck = false) {
      clearTimeout(uhr);
      hinweis.hidden = !satz;
      if (!satz) return;
      hinweis.className = 'ew-hinweis ' + art;
      hinweis.innerHTML = `<span>${esc(satz)}</span>${mitZurueck ? `<button type="button" class="ew-b" data-e="zurueck">${esc(T('Rückgängig'))}</button>` : ''}`; // prettier-ignore
      uhr = setTimeout(melde, mitZurueck ? 9000 : 6000, '');
    }

    // ---------------- the garden on the table ----------------
    const tisch = ENTTISCH.neu(q('.ew-plan'), {
      T,
      tu: was => aendere(was),
      waehle: id => waehle(id),
      punkt: p => punkt(p),
      hinaus: id => links.querySelectorAll('.ew-platz').forEach(b => b.classList.toggle('ueber', b.dataset.id === id)),
    });
    // (the table of the large plan: a long plot lies the same way in both views)
    const form = () => {
      const [w, h] = [el.clientWidth || 1280, el.clientHeight || 640];
      return w > 820 ? [w - (w > 1060 ? 326 : 284), h - 54 - 118] : [w, h * 0.45];
    };
    const merke = () => o.merke && o.merke({ antworten: S.antworten, info: S.info, plan: S.D ? { id: S.D.K.id, form: S.D.K.form, o: S.D.o } : null }); // prettier-ignore
    const adresse = svg => URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' })),
      karte = D => adresse(ENTBILD.plan(D, { b: 300, namen: false, umfeld: 1.2, form: 4 / 3, fragment: 'r' + D.K.id }));
    async function nimm(D, { neu = [], alt = true, wahl = null } = {}) {
      if (alt && S.D) {
        S.zurueck.push({
          D: S.D,
          antworten: S.gezeigt.antworten,
          info: S.gezeigt.info,
          eigen: S.eigen,
          fest: S.gezeigt.fest,
        });
        if (S.zurueck.length > 14) S.zurueck.shift();
        S.vor = [];
      }
      S.D = D;
      S.gezeigt = { antworten: S.antworten, info: S.info, fest: S.fest };
      S.rechnet = S.fehlt = false;
      if (D.o.plan && (!S.eigen || S.eigen.D !== D)) S.eigen = { D, url: karte(D) };
      S.wahl = wahl && ENTWANDEL.platz(D, wahl) ? wahl : null;
      S.ideen = null;
      S.skizzen = [];
      sage('');
      merke();
      await tisch.zeige(D, { neu, form: form() });
      if (S.D !== D) return;
      tisch.waehle(S.wahl);
      zeige();
      if (S.seite === 'garten') S.wahl ? sucheIdeen(S.wahl) : nebenbei();
    }
    // a wish, an answer or a sign more or less: the garden stays the one it is, as long as it can
    //   id, an: the wish that came or went      suche: the drawing may become another one (a sign on the plan, other lines)
    async function neu({ id = null, an = true, suche = false } = {}) {
      const gilt = neueFrage();
      S.rechnet = true;
      const A = ENTWURF.liste(S.L, S.antworten),
        alt = S.D;
      S.reihe = A.map(a => ({ id: a.K.id, name: a.K.name }));
      verwirf();
      zeige();
      sage(T('Der Plan wird gezeichnet …'));
      let D = null;
      // (a garden somebody has changed keeps his changes: the wish is put in, or taken out)
      if (alt && alt.o.plan && id) {
        const was = an ? ENTWUNSCH.dazu(alt, id) : ENTWUNSCH.weg(alt, id),
          r = was && (await gemach(ENTWANDEL.schritte(alt, was), gilt));
        if (!gilt()) return;
        if (r && r.D) return void nimm(r.D, { neu: an && r.id ? [r.id] : [] });
        if (r && r.satz) return void ((S.rechnet = false), sage(''), zeige(), melde(r.satz, 'nein'));
      }
      const mein = S.fest || (alt && alt.K.id),
        da = A.find(a => a.K.id === mein),
        // (… unless another idea suits what he wants clearly better, and he has not chosen this one himself)
        K = da && (S.fest || da.wert > A[0].wert - 0.06) ? da.K : A[0] && A[0].K;
      if (K && alt && alt.K.id === K.id && !alt.o.plan && !suche) {
        D = await male(alt.K, { variante: alt.o }, gilt);
        if (!gilt()) return;
        const vorher = alt ? fehlen(alt).filter(w => w !== id).length : 0;
        if (D && fehlen(D).length > vorher) {
          const E = await male(K, { versuche: 6 }, gilt);
          if (!gilt()) return;
          if (E && fehlen(E).length < fehlen(D).length) D = E;
        }
      } else if (K) D = await male(K, { versuche: 5 }, gilt);
      if (!gilt()) return;
      // (this idea has no room here at all: the next one that has)
      for (const a of A) {
        if (D) break;
        D = await male(a.K, { versuche: 3 }, gilt);
        if (!gilt()) return;
      }
      if (!D) return void (Object.assign(S, { rechnet: false, fehlt: true }), sage(''), zeige());
      const f = id && an && ENTWUNSCH.da(D, id);
      nimm(D, { neu: f && f.id ? [f.zone && f.ecke ? `z${f.zone}-ecke-${f.ecke}` : f.id] : [] });
    }
    // another idea on the same plot
    async function thema(id, w = {}) {
      const a = ENTWURF.liste(S.L, S.antworten).find(x => x.K.id === id),
        p = S.plaene.get(id);
      if (!a) return;
      S.fest = id;
      if (p && p.D) return void nimm(p.D);
      const gilt = neueFrage();
      S.rechnet = true;
      tisch.warte(true);
      sage(T('„{name}“ wird für dein Grundstück gezeichnet …', { name: T(a.K.name) }));
      const D = await male(a.K, p && p.o ? { variante: p.o } : { versuche: 4, ...w }, gilt);
      if (!gilt()) return;
      if (D) return void nimm(D);
      S.rechnet = false;
      tisch.warte(false);
      sage('');
      melde(T('Für „{name}“ ist hier kein Platz.', { name: T(a.K.name) }), 'nein');
    }
    // what somebody does to the garden itself: one change after the other, none gets lost
    async function aendere(was) {
      if (!S.D) return;
      if (S.wandelt) return void S.zeilen.push(was);
      const gilt = neueFrage();
      S.wandelt = true;
      S.nebenher++;
      tisch.warte(true);
      sage(T('Der Plan wird gezeichnet …'));
      melde('');
      let r;
      const fertig = S.skizzen.fertig && was.i !== undefined && S.skizzen.fertig[was.i];
      try {
        r = fertig || (await gemach(ENTWANDEL.schritte(S.D, was), gilt));
      } catch (e) {
        console.error('ENTFENSTER', e);
        r = { D: null, satz: T('Das ist nicht gelungen. Versuch es an einer anderen Stelle.') };
      }
      S.wandelt = false;
      if (!gilt()) return void tisch.warte(false);
      sage('');
      if (r.D) {
        const id = was.tu === 'weg' ? null : r.id || was.id;
        await nimm(r.D, { neu: id && /^(dazu|statt)$/.test(was.tu) ? [id] : [], wahl: id });
        melde(
          r.satz || (was.tu === 'weg' ? T('Der Platz ist frei. Ringsum ist alles zusammengerückt.') : ''),
          '',
          true
        );
      } else {
        tisch.warte(false);
        melde(r.satz, 'nein');
      }
      const n = S.zeilen.shift();
      if (n) aendere(n);
    }
    function waehle(id) {
      if (S.seite !== 'garten') {
        // (a click on the small plan: one wants to see it from near)
        return void seite('garten', id);
      }
      S.wahl = id;
      if (id) S.tafel = '';
      S.ideen = null;
      S.skizzen = [];
      tisch.waehle(id);
      zeigLinks(true);
      if (id) sucheIdeen(id);
      else nebenbei();
    }
    // what could stand there instead; then, when nothing else is to do, each of them is tried on this very garden and its picture lies in the corner of the photo
    async function sucheIdeen(id) {
      const D = S.D,
        nr = ++S.nebenher,
        gilt = () => nr === S.nebenher && S.D === D && S.wahl === id && !S.rechnet && !S.wandelt && el.isConnected;
      await pause();
      if (!gilt()) return;
      S.ideen = ENTWANDEL.ideen(D, id, 6);
      S.skizzen = [];
      S.skizzen.fertig = [];
      zeigLinks();
      if (D.L.typ.m2 > 12000) return;
      const p = ENTWANDEL.platz(D, id);
      for (let i = 0; i < S.ideen.length; i++) {
        await new Promise(r => setTimeout(r, 60));
        let r;
        try {
          r = await gemach(ENTWANDEL.schritte(D, S.ideen[i].was), gilt);
        } catch (_) {
          continue;
        }
        if (!gilt()) return;
        if (!r || !r.D) continue;
        S.skizzen.fertig[i] = r;
        S.skizzen[i] = adresse(ENTBILD.plan(r.D, { b: 300, namen: false, quer: tisch.S.quer, um: { m: p.m, r: Math.max(5, p.r * 1.5), form: 3 / 2 }, fragment: 's' + i })); // prettier-ignore
        const f = links.querySelector(`[data-e="idee"][data-id="${i}"] .ew-foto`);
        if (f) f.insertAdjacentHTML('beforeend', `<img class="plan" src="${S.skizzen[i]}" alt="">`);
      }
      if (gilt()) nebenbei();
    }
    // the plans of all the other gardens, for the row below
    function verwirf() {
      for (const p of S.plaene.values()) URL.revokeObjectURL(p.url);
      S.plaene.clear();
      S.bestellt = '';
    }
    async function nebenbei() {
      const key = JSON.stringify([S.antworten, S.info]);
      if (S.seite !== 'garten' || !S.D) return;
      const da = p => {
        if (JSON.stringify([S.antworten, S.info]) !== key || !el.isConnected)
          return p.url && URL.revokeObjectURL(p.url);
        S.plaene.set(p.id, p);
        const b = unten.querySelector(`[data-e="thema"][data-id="${p.id}"] .ew-foto`);
        if (b && !b.querySelector('.plan'))
          b.insertAdjacentHTML('beforeend', `<img class="plan" src="${p.url}" alt="">`);
      };
      if (S.bestellt !== key && o.vorschlaege) {
        S.bestellt = key;
        if ((await o.vorschlaege({ antworten: S.antworten, info: S.info }, da)) !== false) return;
        S.bestellt = 'hier';
      } else if (S.bestellt === key && o.vorschlaege) return;
      const nr = ++S.nebenher,
        gilt = () => nr === S.nebenher && !S.rechnet && !S.wandelt && S.seite === 'garten' && el.isConnected;
      for (const r of S.reihe) {
        if (S.plaene.has(r.id)) continue;
        await new Promise(f => setTimeout(f, 90));
        const a = ENTWURF.liste(S.L, S.antworten).find(x => x.K.id === r.id),
          D = a && (await male(a.K, { versuche: 2 }, gilt).catch(() => null));
        if (!gilt()) return;
        if (D) da({ id: r.id, url: karte(D), o: D.o, D: S.L.typ.m2 < 5000 ? D : null });
      }
    }

    // ---------------- what stands beside it ----------------
    function zeigLinks(oben) {
      const war = links.scrollTop,
        auf = new Set([...links.querySelectorAll('details[open]')].map(d => d.dataset.d));
      links.innerHTML =
        S.seite === 'wunsch'
          ? ENTTAFEL.wuensche(S, tafel)
          : !S.D
            ? ''
            : S.wahl
              ? ENTTAFEL.platz(S, tafel, S.wahl, S.ideen)
              : S.tafel === 'dazu'
                ? ENTTAFEL.dazu(S, tafel)
                : ENTTAFEL.garten(S, tafel);
      for (const d of links.querySelectorAll('details')) d.open = auf.has(d.dataset.d);
      links.scrollTop = oben ? 0 : war;
    }
    function zeigUnten() {
      const r = unten.querySelector('.ew-reihe'),
        war = r ? r.scrollLeft : 0;
      unten.innerHTML = S.seite === 'wunsch' ? ENTTAFEL.idee(S, tafel) : ENTTAFEL.reihe(S, tafel);
      const n = unten.querySelector('.ew-reihe');
      if (n) n.scrollLeft = war;
    }
    function zeige() {
      el.classList.toggle('garten', S.seite === 'garten');
      for (const b of el.querySelectorAll('.ew-schalter button'))
        b.setAttribute('aria-selected', b.dataset.id === S.seite);
      q('.entw-kopf [data-e="zurueck"]').disabled = !S.zurueck.length;
      q('.entw-kopf [data-e="vor"]').disabled = !S.vor.length;
      const d = q('.ew-3d');
      if (d) {
        d.disabled = !S.D;
        d.classList.toggle('ew-haupt', S.seite === 'garten');
      }
      tisch.zeichen(S.info);
      zeigLinks();
      zeigUnten();
    }
    // from the wishes to the garden and back: the plan grows into its new place
    function seite(neue, wahl = null) {
      if (S.seite === neue) return;
      const kasten = () => {
          if (!S.D) return null;
          const b = q('.ew-plan').getBoundingClientRect(),
            P = S.D.L.site.boundary.map(tisch.hin);
          return { x: b.left + Math.min(...P.map(p => p[0])), y: b.top + Math.min(...P.map(p => p[1])), w: Math.max(...P.map(p => p[0])) - Math.min(...P.map(p => p[0])), l: b.left, t: b.top }; // prettier-ignore
        },
        a = kasten();
      Object.assign(S, { seite: neue, tafel: '', wahl: null, zeigt: null, ideen: null });
      tisch.zeiger('');
      tisch.waehle(null);
      zeige();
      links.scrollTop = 0;
      tisch.ordne();
      const b = kasten(),
        tuch = q('.et-tuch');
      if (a && b && tuch.animate && !matchMedia('(prefers-reduced-motion:reduce)').matches) {
        const z = a.w / b.w;
        tuch.animate([{ transform: `translate(${a.x - b.l - (b.x - b.l) * z}px,${a.y - b.t - (b.y - b.t) * z}px) scale(${z})` }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.2,.7,.2,1)' }); // prettier-ignore
      }
      if (neue === 'garten') wahl ? waehle(wahl) : nebenbei();
      else S.nebenher++;
    }
    function punkt(p) {
      const z = ENTFRAGEN.ZEIGEN.find(x => x.id === S.zeigt);
      S.info = { ...S.info, [z.id]: z.eins ? [p] : [...(S.info[z.id] || []), p] };
      zeigen(null);
      S.L = ENTWURF.lies(o.site, S.info);
      neu({ suche: true });
    }
    function zeigen(id) {
      S.zeigt = id;
      tisch.zeiger(id ? T((ENTFRAGEN.ZEIGEN.find(z => z.id === id) || {}).name) : '');
      zeigLinks();
    }
    // back and forward: the garden, what was wished for and what was shown
    function gehe(von, nach) {
      const w = von.pop();
      if (!w) return;
      neueFrage();
      S.wandelt = false;
      nach.push({ D: S.D, ...S.gezeigt, eigen: S.eigen });
      const war = JSON.stringify([S.antworten, S.info]),
        info = S.info;
      Object.assign(S, { antworten: w.antworten, info: w.info, eigen: w.eigen, fest: w.fest });
      if (S.info !== info) S.L = w.D.L;
      if (JSON.stringify([S.antworten, S.info]) !== war) {
        verwirf();
        S.reihe = ENTWURF.liste(S.L, S.antworten).map(a => ({ id: a.K.id, name: a.K.name }));
      }
      melde('');
      nimm(w.D, { alt: false });
    }
    const TUN = {
      zu,
      seite: b => seite(b.dataset.id),
      wunsch(b) {
        const id = b.dataset.id,
          W = new Set(S.antworten.wuensche || []),
          an = !W.delete(id);
        if (an) W.add(id);
        S.antworten = { ...S.antworten, wuensche: [...W] };
        S.start = null;
        neu({ id, an });
      },
      start(b) {
        const s = ENTWUNSCH.start(S.L).find(x => x.id === b.dataset.id),
          an = S.start !== s.id;
        S.antworten = { ...S.antworten, wuensche: an ? s.w : [] };
        S.start = an ? s.id : null;
        S.fest = null;
        neu({ suche: true });
      },
      // somewhere else altogether: a few wishes that go together, one of the ideas that suit them, and not the one that lies there
      zufall() {
        const X = ENTWUNSCH.start(S.L).filter(s => s.id !== S.start),
          s = X[Math.floor(Math.random() * X.length)];
        if (!s) return;
        const mehr = ENTWUNSCH.fuer(S.L).filter(w => !s.w.includes(w.id) && !w.nur),
          w = [...s.w.slice(0, 4), ...(S.L.typ.garten > 200 ? [mehr[Math.floor(Math.random() * Math.min(12, mehr.length))].id] : [])]; // prettier-ignore
        S.antworten = { ...S.antworten, wuensche: w };
        S.start = s.id;
        const A = ENTWURF.liste(S.L, S.antworten).filter(a => !S.D || a.K.id !== S.D.K.id);
        S.fest = A.length ? A[Math.floor(Math.random() * Math.min(4, A.length))].K.id : null;
        neu({ suche: true });
      },
      antwort(b) {
        const f = ENTFRAGEN.FRAGEN.find(x => x.id === b.dataset.f),
          id = b.dataset.id,
          a = S.antworten[f.id];
        S.antworten = { ...S.antworten, [f.id]: f.viele ? ((a || []).includes(id) ? a.filter(x => x !== id) : [...(a || []), id]) : a === id ? undefined : id }; // prettier-ignore
        neu({ suche: f.id === 'form' });
      },
      alles() {
        S.alles = true;
        zeigLinks();
      },
      zeig: b => zeigen(S.zeigt === b.dataset.id ? null : b.dataset.id),
      zeigweg() {
        S.info = {};
        zeigen(null);
        S.L = ENTWURF.lies(o.site, S.info);
        neu({ suche: true });
      },
      naechster(b) {
        const i = S.reihe.findIndex(r => r.id === (S.D && S.D.K.id));
        thema(S.reihe[(i + +b.dataset.id + S.reihe.length) % S.reihe.length].id);
      },
      thema: b => thema(b.dataset.id),
      eigen: () => S.eigen && S.D !== S.eigen.D && nimm(S.eigen.D),
      platz: b => waehle(b.dataset.id),
      tafel(b) {
        if (S.wahl) return void waehle(null);
        S.tafel = b.dataset.id;
        zeigLinks(true);
      },
      idee(b) {
        const i = +b.dataset.id;
        aendere({ ...S.ideen[i].was, i });
      },
      stell(b) {
        const id = b.dataset.id.split(',');
        aendere({ tu: 'dazu', neu: id.length > 1 ? id : id[0] });
      },
      zurueck: () => gehe(S.zurueck, S.vor),
      vor: () => gehe(S.vor, S.zurueck),
      legen: () => S.D && o.legen(S.D),
    };
    el.addEventListener('click', e => {
      const b = e.target.closest('[data-e]');
      if (b && !b.disabled && el.contains(b)) TUN[b.dataset.e](b);
    });
    // a photo that is pointed at shows its evening; a name in the list shows its place on the plan
    el.addEventListener('pointerover', e => {
      const b = e.target.closest && e.target.closest('.ew-k'),
        t = b && b.querySelector('img[data-abend]');
      if (t && t.dataset.abend) {
        const a = doc.createElement('img');
        Object.assign(a, { alt: '', className: 'abend', draggable: false, src: t.dataset.abend });
        t.dataset.abend = '';
        t.after(a);
      }
      const p = e.target.closest && e.target.closest('.ew-platz');
      if (p) tisch.hebe(p.dataset.id);
      else if (links.contains(e.target)) tisch.hebe(null);
    });
    // something is pulled out of the list onto the plan
    links.addEventListener('pointerdown', e => {
      const b = e.target.closest('.ew-zug .ew-k');
      if (!b || b.disabled || e.button || e.pointerType === 'touch') return;
      const los = [e.clientX, e.clientY],
        id = b.dataset.id.split(','),
        zieh = m => {
          if (tisch.S.hand || Math.hypot(m.clientX - los[0], m.clientY - los[1]) < 7) return;
          tisch.lege(id.length > 1 ? id : id[0]);
          el.addEventListener('click', k => (k.stopPropagation(), k.preventDefault()), { capture: true, once: true });
        },
        aus = () => {
          doc.removeEventListener('pointermove', zieh);
          doc.removeEventListener('pointerup', aus);
        };
      e.preventDefault();
      doc.addEventListener('pointermove', zieh);
      doc.addEventListener('pointerup', aus);
    });
    const taste = e => {
      if (!el.isConnected) return;
      const strg = e.ctrlKey || e.metaKey;
      if (strg && /^[zy]$/i.test(e.key)) {
        e.stopPropagation();
        e.preventDefault();
        return e.key.toLowerCase() === 'y' || e.shiftKey ? TUN.vor() : TUN.zurueck();
      }
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      if (tisch.S.hand) tisch.leg();
      else if (S.zeigt) zeigen(null);
      else if (S.wahl || S.tafel) S.wahl ? waehle(null) : ((S.tafel = ''), zeigLinks(true));
      else zu();
    };
    doc.addEventListener('keydown', taste, true);
    const schau = typeof ResizeObserver === 'function' ? new ResizeObserver(() => tisch.ordne()) : null;
    if (schau) schau.observe(q('.ew-plan'));
    function zu() {
      S.lauf++;
      S.nebenher++;
      if (schau) schau.disconnect();
      clearTimeout(uhr);
      doc.removeEventListener('keydown', taste, true);
      tisch.ende();
      verwirf();
      el.remove();
      if (o.offen) o.offen(false);
      if (o.zu) o.zu();
    }

    // ---------------- it opens: with the garden one came for, with the one one has left here, or with the wishes ----------------
    async function los() {
      S.L = ENTWURF.lies(o.site, S.info);
      const A = ENTWURF.liste(S.L, S.antworten);
      S.reihe = A.map(a => ({ id: a.K.id, name: a.K.name }));
      const Z = o.zeig && o.zeig.K ? o.zeig : null,
        P = !o.zeig && o.plan && A.find(a => a.K.id === o.plan.id);
      if (Z || o.zeig || P) S.seite = 'garten';
      zeige();
      if (Z) return nimm(Z);
      if (o.zeig) return thema(o.zeig);
      if (!P) return neu({ suche: true });
      const gilt = neueFrage();
      S.rechnet = true;
      sage(T('Dein Garten wird gezeichnet …'));
      const K = o.plan.form && o.plan.form !== P.K.form ? ENTVORLAGEN.mitForm(P.K, o.plan.form) : P.K,
        D = await male(K, { variante: o.plan.o }, gilt).catch(() => null);
      if (!gilt()) return;
      if (D) nimm(D);
      else neu({ suche: true });
    }
    if (o.offen) o.offen(true);
    los();
    return { zu, S, el, tisch, seite, waehle, aendere, neu, thema };
  }
  return { oeffne };
})();
if (typeof window !== 'undefined') window.ENTFENSTER = ENTFENSTER;
