// ===================== entwurf 12: „Vorschläge für dein Grundstück“ (ENTFENSTER) =====================
// Falko, 28.12.2026, 0:51: „… individuelle Vorschläge fürs gesamte Grundstück …, die man sich als Vorschlag anschauen kann … fertige Ecken … Fragen beantworten und Zusatzinfos geben“.
// One window for all three: on the left what the plot says and what one can tell it, on the right the gardens, each drawn on the plot's own measures; one click opens a garden,
// says why everything lies where it lies, puts ready-made corners in and lays it into the garden. Needs nothing but the DOM, so it runs on any page.
// V65: one garden has the room for itself – the wishes fold away on a laptop, its plan (entwurf_blatt.js) is as large as it can be, and plan and sentences belong together: what the pointer
// rests on here is marked there. On a phone the plan stays in sight while one reads.
//   ENTFENSTER.oeffne({ site, el, T, zeig, abstand, darf, licht, nachsehen, art, antworten, info, legen(D), merke({ antworten, info }), ohne, preis(id), gezeichnet(L) }) → { zu(), S }
//     preis: what a garden costs, in words, '' where nobody knows     gezeichnet: these designs are finished (the page's own cards say the same hours then)
//     site: see ENTLAGE.lies     legen: what „In den Garten legen“ does (without it the button is not there)     offen(an): true as it opens, false as it closes – it covers everything, so whoever draws a 3D picture behind it can rest that
//     zeig: the window opens with this garden, the id of an idea or a design (that one as it is)     T(satz, werte): the page's translation, whole German sentences with { places } as keys (ENTWORTE)     abstand, darf: law and climate, see ENTPFLANZ
import { ENTWURF } from './entwurf.js';
import { ENTFRAGEN } from './entwurf_fragen.js';
import { ENTECKEN } from './entwurf_ecken.js';
import { ENTBILD } from './entwurf_bild.js';
import { ENTBLATT } from './entwurf_blatt.js';
import { ENTGUETE } from './entwurf_guete.js';
import { ENTHIER } from './entwurf_hier.js';
import { ENTORTE } from './entwurf_orte.js';
import { ENTWORTE } from './entwurf_worte.js';
export const ENTFENSTER = (() => {
  const CSS = `
.entw{--entw-feld:#f3f4ee;position:fixed;inset:0;z-index:9000;display:grid;grid-template-columns:304px 1fr;grid-template-rows:56px 1fr;background:var(--entw-feld);color:#1e251b;font:14px/1.42 var(--f-body,system-ui,"Segoe UI",sans-serif)}
.entw *{box-sizing:border-box}.entw button{font:inherit;color:inherit;cursor:pointer;border:0;background:none}
.entw-kopf{grid-column:1/3;display:flex;align-items:center;gap:12px;padding:0 16px;background:#fff;border-bottom:1px solid #dfe2d6}
.entw-kopf h2{font-family:var(--f-display,inherit);font-size:18px;margin:0;font-weight:650}.entw-kopf .sp{flex:1}.entw-lauf{color:#66705c;font-size:13px;min-width:190px;text-align:right}
.entw-x{width:34px;height:34px;border-radius:9px;font-size:20px!important}.entw-x:hover{background:#eef0e8}
.entw-kopf .entw-neb{display:none}.entw-rechts{grid-column:2}
.entw-links{overflow:auto;padding:14px 14px 24px;border-right:1px solid #dfe2d6;background:#fafbf7}
.entw h3{font-size:12px;letter-spacing:.04em;text-transform:uppercase;color:#66705c;margin:16px 0 8px;font-weight:650}.entw h3:first-child{margin-top:0}
.entw-bef{margin:0;padding:0;list-style:none;font-size:13px}.entw-bef li{padding:6px 0;border-bottom:1px solid #e8eadf}.entw-bef b{font-weight:600;display:block}.entw-bef span{color:#5d6754}
.entw-fr{border-radius:11px;background:#fff;border:1px solid #e1e4d8;margin-bottom:7px}
.entw-fr>button{display:flex;width:100%;text-align:left;padding:9px 11px;gap:8px;align-items:center;font-weight:600}
.entw-fr>button i{font-style:normal;font-weight:400;color:#5d6754;margin-left:auto;font-size:12.5px;text-align:right}
.entw-opt{padding:0 11px 11px}.entw-opt p{margin:0 0 8px;color:#5d6754;font-size:12.5px}
.entw-chip{display:inline-block;padding:6px 11px!important;border-radius:99px;background:#eef0e8!important;margin:0 5px 6px 0;font-size:13px!important}
.entw-chip:hover{background:#e2e6d8!important}.entw-chip[aria-pressed=true]{background:#20291b!important;color:#fff!important}
.entw-chip.zeig[aria-pressed=true]{background:#c4562f!important}
.entw-rechts{overflow:auto;padding:16px;position:relative}
.entw-orts{margin:0 0 12px;color:#3e4837;font-size:14.5px}
.entw-gitter{display:grid;grid-template-columns:repeat(auto-fill,minmax(var(--kb,278px),1fr));gap:14px}
.entw-k{background:#fff!important;border:1px solid #dfe2d6!important;border-radius:14px;text-align:left;padding:0!important;overflow:hidden;display:flex;flex-direction:column}
.entw-k:hover,.entw-k:focus-visible{border-color:#7a9a5c!important;box-shadow:0 6px 22px #2d3b2022}
.entw-k .bild{height:var(--kh,232px);background:#eef0e8;display:grid;place-items:center;overflow:hidden}.entw-k svg{width:100%;height:var(--kh,232px)}
.entw-k .t{padding:11px 13px 13px}.entw-k b{font-size:15px;font-weight:650;display:block}.entw-k p{margin:3px 0 8px;color:#4c5644;font-size:13px}
.entw-k .entw-hier{color:#66705c}.entw-z{display:flex;flex-wrap:wrap;gap:4px 12px;font-size:12px;color:#66705c}.entw-seite>.entw-z{margin-bottom:10px;font-size:13px}
.entw-leer{height:calc(var(--kh,232px) + 98px);border:1px dashed #cbd0bf;border-radius:14px;display:grid;place-items:center;color:#8b9480;font-size:13px}
.entw-gr{display:grid;grid-template-columns:minmax(0,1fr) 348px;gap:16px;height:100%}
.entw-plan{background:#eef0e8;border-radius:14px;border:1px solid #dfe2d6;min-height:0;position:relative;overflow:hidden}.entw-plan svg{position:absolute;inset:0;width:100%;height:100%}
.entw-plan.zeigt{outline:3px solid #c4562f}.entw-wartet{display:grid;place-items:center;color:#8b9480;font-size:13px;cursor:default!important}.entw-seite{min-height:0;display:flex;flex-direction:column}.entw-seite>:not(.entw-liste){flex:none;margin-left:10px}.entw-seite>.entw-zur{align-self:flex-start}.entw-liste{overflow:auto;min-height:0;flex:1;padding:0 6px 12px 10px}
.entw-zur{color:#5d6754!important;padding:0 0 8px!important;font-size:13px!important}.entw-zur:hover{color:#1e251b!important;text-decoration:underline}
.entw-seite h2{margin:0 0 4px;font-size:20px;font-weight:650}.entw-seite>p{margin:0 0 6px;color:#3e4837}
.entw-tat{display:flex;gap:8px;margin:0 0 12px;flex-wrap:wrap}.entw-gross{background:#20291b!important;color:#fff!important;border-radius:10px;padding:9px 15px!important;font-weight:600!important}
.entw-gross:hover{background:#3a4a30!important}.entw-neb{border-radius:10px;padding:9px 13px!important;background:#e6e9dd!important}.entw-neb:hover{background:#d9deca!important}
.entw-reiter{display:flex;gap:2px;border-bottom:1px solid #d9dccf;margin-bottom:10px}.entw-reiter button{padding:7px 11px;color:#5d6754}.entw-reiter button[aria-selected=true]{color:#1e251b;font-weight:650;box-shadow:inset 0 -2px #20291b}
.entw-w{margin:0;padding:0;list-style:none}.entw-w li{padding:8px 0;border-bottom:1px solid #e5e8dc;font-size:13.5px;position:relative}
.entw-seite [data-ort]{cursor:pointer;outline:0}.entw-seite [data-ort].an{background:#c4562f14}.entw-seite [data-ort].an:before{content:'';position:absolute;left:-10px;top:6px;bottom:6px;width:4px;border-radius:4px;background:#c4562f}
.entw-w b{font-weight:640}.entw-w small{color:#66705c;font-size:12.5px}
.entw-e{position:relative;display:grid;grid-template-columns:1fr auto;gap:2px 10px;padding:9px 0;border-bottom:1px solid #e5e8dc;align-items:center}.entw-e b{font-weight:640}.entw-e span{grid-column:1;color:#5d6754;font-size:12.5px}.entw-e button{grid-column:2;grid-row:1/3}
.entw-m{height:7px;border-radius:9px;background:#e1e4d8;overflow:hidden;margin-top:4px}.entw-m i{display:block;height:100%;background:#7a9a5c;border-radius:9px}
.entw-hin{position:absolute;left:14px;top:12px;background:#c4562f;color:#fff;border-radius:9px;padding:7px 12px;font-size:13px;z-index:2}
@media (max-width:1060px){.entw{grid-template-columns:262px 1fr}.entw-gr{grid-template-columns:minmax(0,1fr) 296px}}
@media (min-width:821px) and (max-width:1439px){.entw.eins:not(.mit){grid-template-columns:0 1fr}.entw.eins:not(.mit) .entw-links{display:none}.entw.eins .entw-kopf .entw-neb{display:block}}
@media (max-width:820px){.entw{display:flex;flex-direction:column;overflow:auto}.entw-kopf{position:sticky;top:0;z-index:3;flex:0 0 52px}.entw-lauf{min-width:0}.entw-rechts{order:1;overflow:visible;flex:none}.entw-links{order:2;overflow:visible;flex:none;border:0;border-top:1px solid #dfe2d6}.entw-gr{display:block;height:auto}.entw-plan{height:44vh;position:sticky;top:calc(var(--kopf,52px) + 5px);z-index:2;box-shadow:0 0 0 6px var(--entw-feld)}.entw-seite{display:block;padding:14px 0 0}.entw-seite>:not(.entw-liste){margin-left:0}.entw-liste{overflow:visible;padding:0}.entw-seite [data-ort]{scroll-margin:calc(var(--kopf,52px) + var(--plan,44vh) + 18px) 0 16px}.entw-seite [data-ort].an:before{left:-9px}.entw.eins .entw-lauf{display:none}}
@media (prefers-reduced-motion:no-preference){.entw-k{transition:border-color .15s,box-shadow .15s}}`;
  const esc = s =>
    String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  function oeffne(o) {
    // (the sentences of a design are finished when they come; what stands in tables – names, questions, answers – is translated here)
    if (o.T) ENTWORTE.sprache(o.T);
    const T = ENTWORTE.T,
      doc = (o.el || document.body).ownerDocument,
      el = doc.createElement('section'),
      S = {
        antworten: { ...(o.antworten || {}) },
        info: { ...(o.info || {}) },
        L: null,
        D: [],
        wahl: null,
        reiter: 'warum',
        frage: null,
        zeigt: null,
        lauf: 0,
        saat: 0,
        fertig: false,
        direkt: !!o.zeig, // opened for one garden: „back“ leads out again
        mit: false, // the wishes beside one garden
        blatt: null, // its plan …
        da: null, // … and what lies on it: the garden, the signs, where to point
        druck: false, // a finger is down on something one can press …
        loslassen: 0, // … and when that is over
      };
    el.className = 'entw';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-label', T('Vorschläge für dein Grundstück'));
    el.innerHTML = `<style>${CSS}${ENTBLATT.CSS}</style><header class="entw-kopf"><h2>${T('Vorschläge für dein Grundstück')}</h2><span class="sp"></span><span class="entw-lauf" aria-live="polite"></span><button class="entw-neb" data-e="links" aria-expanded="false"></button><button class="entw-x" data-e="zu" aria-label="${T('Schließen')}">×</button></header><aside class="entw-links"></aside><main class="entw-rechts"></main>`;
    (o.el || document.body).append(el);
    const links = el.querySelector('.entw-links'),
      rechts = el.querySelector('.entw-rechts'),
      lauf = el.querySelector('.entw-lauf'),
      wunsch = el.querySelector('.entw-kopf [data-e=links]'),
      stapel = () => !!(window.matchMedia && matchMedia('(max-width:820px)').matches);
    const merke = () => o.merke && o.merke({ antworten: S.antworten, info: S.info });
    // ---- calculating in small pieces: the page stays awake, the newest question wins
    // → what the generator says at last; null: something new was asked meanwhile
    async function gemach(nr, g, je) {
      for (;;) {
        await new Promise(r => setTimeout(r, 0));
        // (the hand comes first: nothing is calculated while somebody moves the plan, nothing exchanged under a finger)
        while (S.druck || (S.blatt && S.blatt.regt)) await new Promise(r => setTimeout(r, 60));
        if (nr !== S.lauf || !el.isConnected) return null;
        const s = g.next();
        if (s.done) return s.value;
        lauf.textContent = T(...s.value.sagt);
        if (s.value.D && je) je(s.value);
      }
    }
    // (what the page knows of law, climate and plants: the same for the gardens in the window as for those on the shelf)
    const wissen = Object.fromEntries(['abstand', 'darf', 'gern', 'licht', 'nachsehen', 'art'].filter(k => o[k]).map(k => [k, o[k]])); // prettier-ignore
    // zuerst: the garden the window was opened for, it is shown before the others are drawn
    async function rechne(zuerst) {
      const nr = ++S.lauf,
        q = { ...wissen, saat: S.saat },
        zeig = () => S.wahl === null && zeigRechts();
      S.fertig = false;
      S.L = ENTWURF.lies(o.site, S.info);
      zeigLinks();
      S.D = [];
      S.rest = ENTWURF.liste(S.L, S.antworten).length;
      zeigRechts();
      if (zuerst && zuerst.K) zeigEins(zuerst);
      else if (zuerst) {
        const E = await gemach(nr, ENTWURF.alle(S.L, S.antworten, { ...q, nur: zuerst }));
        if (!E) return;
        if (E.length) {
          if (o.gezeichnet) o.gezeichnet(E);
          zeigEins(E[0]);
        } else {
          S.direkt = false;
          zeigLinks();
          zeigRechts();
        }
      }
      // (opened for this one garden: the others are drawn when somebody asks for them)
      lauf.textContent = '';
      if ((S.wartet = S.direkt && S.wahl !== null)) return;
      const D = await gemach(nr, ENTWURF.alle(S.L, S.antworten, q), v => {
        S.D = v.D;
        S.rest = v.rest;
        zeig();
      });
      if (!D) return;
      S.D = D;
      S.fertig = true;
      if (o.gezeichnet) o.gezeichnet(D);
      lauf.textContent = T('{n} Gärten für {m2} m²', { n: S.D.length, m2: S.L.typ.m2 });
      zeig();
    }
    // ---- the left side ----
    function zeigLinks() {
      const gesagt = [...Object.values(S.antworten), ...Object.values(S.info)].some(v => (Array.isArray(v) ? v.length : v)); // prettier-ignore
      wunsch.textContent = T(gesagt ? 'Wünsche ändern' : 'Wünsche angeben');
      wunsch.setAttribute('aria-expanded', S.mit);
      el.classList.toggle('eins', S.wahl !== null || S.direkt);
      el.classList.toggle('mit', S.mit);
      const oben = links.scrollTop,
        F = ENTFRAGEN.fuer(S.L).filter(f => !(o.ohne || []).includes(f.id));
      const namen = f => {
        const a = S.antworten[f.id];
        if (a === undefined) return `<i>${T('offen')}</i>`;
        const N = (Array.isArray(a) ? a : [a]).map(id => (f.opt.find(x => x.id === id) || {}).name).filter(Boolean);
        return `<i>${esc(N.length ? T(N[0]) + (N.length > 1 ? ` +${N.length - 1}` : '') : T('egal'))}</i>`;
      };
      links.innerHTML =
        `<h3>${T('Dein Garten soll …')}</h3>` +
        F.map(f => {
          const auf = S.frage === f.id,
            a = S.antworten[f.id];
          return `<div class="entw-fr"><button data-e="frage" data-id="${f.id}" aria-expanded="${auf}">${esc(T(f.frage))}${auf ? '' : namen(f)}</button>${auf ? `<div class="entw-opt"><p>${esc(T(f.warum))}</p>${f.opt.map(q => `<button class="entw-chip" data-e="antwort" data-f="${f.id}" data-id="${q.id}" aria-pressed="${Array.isArray(a) ? a.includes(q.id) : a === q.id}">${esc(T(q.name))}</button>`).join('')}</div>` : ''}</div>`;
        }).join('') +
        `<h3>${T('Zeig es im Plan')}</h3><div>${ENTFRAGEN.ZEIGEN.map(z => {
          const n = (S.info[z.id] || []).length;
          return `<button class="entw-chip zeig" data-e="zeig" data-id="${z.id}" aria-pressed="${S.zeigt === z.id}" title="${esc(T(z.satz))}">${esc(T(z.name))}${n ? ` · ${n}` : ''}</button>`;
        }).join('')}</div>` +
        (Object.values(S.info).some(v => v && v.length)
          ? `<button class="entw-neb" data-e="zeigweg" style="margin-top:4px">${T('Zeichen wieder wegnehmen')}</button>`
          : '') +
        `<h3>${T('Das haben wir gesehen')}</h3><ul class="entw-bef">${S.L.befund.map(b => `<li><b>${esc(b.satz)}</b><span>${esc(b.folge)}</span></li>`).join('')}</ul>`;
      links.scrollTop = oben;
    }
    // hours of care and, where the page knows it, the price: the same words as on the shelf
    const zahlen = D => {
      const eur = o.preis ? o.preis(D.K.id) : '';
      return `<span class="entw-z"><span>${esc(ENTGUETE.pflege(D.guete.zahlen.stundenWoche, 'woche'))}</span>${eur ? `<span>${esc(eur)}</span>` : ''}</span>`; // prettier-ignore
    };
    // ---- the right side: all gardens, or one of them ----
    const D0 = () => (S.wahl === null ? null : S.eins);
    function zeigRechts() {
      const D = D0();
      if (!D) {
        if (S.blatt) S.blatt.weg();
        S.blatt = S.da = null;
        // (opened for one garden that is not drawn yet: its place is there already)
        if (S.direkt) return void (rechts.innerHTML = `<div class="entw-gr"><div class="entw-plan entw-wartet">${T('wird gezeichnet …')}</div><div class="entw-seite"></div></div>`); // prettier-ignore
        // tall plots get narrow, high pictures, wide ones broad and low ones: the garden fills its card
        const X = o.site.boundary.map(p => p[0]),
          Y = o.site.boundary.map(p => p[1]),
          v = (Math.max(...Y) - Math.min(...Y) + 3) / (Math.max(...X) - Math.min(...X) + 3),
          kb = v > 1.35 ? 208 : v > 0.9 ? 250 : 300,
          kh = Math.round(Math.min(330, Math.max(180, kb * 1.06 * v)));
        // what each is about, what is special about it here, what it asks for (V65: three cards in a row had said the same sentence)
        const hier = ENTHIER.verteile(S.D);
        const orts = S.L.befund
          .slice(0, 2)
          .map(b => b.satz)
          .join(' ');
        rechts.innerHTML = `<p class="entw-orts">${esc(orts)}</p><div class="entw-gitter" style="--kb:${kb}px;--kh:${kh}px">${S.D.map((q, i) => `<button class="entw-k" data-e="eins" data-i="${i}"><span class="bild">${ENTBILD.plan(q, { b: 300, namen: false, umfeld: 1.2, fragment: 'k' + i + S.lauf })}</span><span class="t"><b>${esc(T(q.K.name))}</b><p>${esc(T(q.K.idee))}</p><p class="entw-hier">${esc(hier[i])}</p>${zahlen(q)}</span></button>`).join('')}${Array.from({ length: Math.min(3, S.rest) }, () => `<div class="entw-leer">${T('wird gezeichnet …')}</div>`).join('')}</div>`; // prettier-ignore
        return;
      }
      const b = D.guete,
        E = S.reiter === 'ecken' ? ENTWURF.ecken(D, 10) : [],
        drin = (D.wunsch.o.ecken || []).map(e => ENTECKEN.finde(e.id));
      const inhalt =
        S.reiter === 'warum'
          ? `<ul class="entw-w">${D.text.warum.map((w, i) => `<li${ENTORTE.formen(D, i).length ? ` data-ort="${i}" tabindex="0"` : ''}><b>${esc(w.was)}</b>${w.m2 ? ` <small>${w.m2} m²</small>` : ''}<br>${esc(w.satz)}</li>`).join('')}</ul>`
          : S.reiter === 'ecken'
            ? `<p>${T('Fertig eingerichtete Ecken, die in diesen Garten passen. Wege und Pflanzen schließen sich darum.')}</p>${drin.map(e => `<div class="entw-e" data-ort="d${e.id}"><b>${esc(T(e.name))}</b><span>${T('ist drin')}</span><button class="entw-neb" data-e="eckeweg" data-id="${e.id}">${T('Heraus')}</button></div>`).join('')}${E.map((e, i) => `<div class="entw-e" data-ort="e${i}"><b>${esc(T(e.E.name))}</b><span>${esc(T(e.E.kurz))} ${esc(e.satz)}</span><button class="entw-neb" data-e="ecke" data-id="${e.E.id}" data-x="${e.ort[0]}" data-y="${e.ort[1]}">${T('Hinzufügen')}</button></div>`).join('') || (drin.length ? '' : `<p>${T('Hier ist kein Platz mehr für eine Ecke.')}</p>`)}`
            : `<ul class="entw-w">${b.teile.map(t => `<li><b>${esc(T(t.name))}</b><br><small>${esc(t.satz)}</small><div class="entw-m"><i style="width:${Math.round(t.wert * 100)}%"></i></div></li>`).join('')}</ul>`; // prettier-ignore
      S.ecken = E;
      if (!S.blatt) {
        rechts.innerHTML = '<div class="entw-gr"><div class="entw-plan"></div><div class="entw-seite"></div></div>';
        S.blatt = ENTBLATT.auf(rechts.querySelector('.entw-plan'), { zeigt: zeigtWas, steht: stapel });
      }
      // the plan is drawn again when something in it is another one: what one has enlarged stays, and so does the place in the list
      const plan = rechts.querySelector('.entw-plan'),
        seite = rechts.querySelector('.entw-seite');
      plan.classList.toggle('zeigt', !!S.zeigt);
      const hin = plan.querySelector('.entw-hin');
      if (hin) hin.remove();
      if (S.zeigt) plan.insertAdjacentHTML('beforeend', `<span class="entw-hin">${esc(T((ENTFRAGEN.ZEIGEN.find(z => z.id === S.zeigt) || {}).name))}: ${T('Klick auf die Stelle im Plan.')}</span>`); // prettier-ignore
      const da = JSON.stringify([S.info, S.zeigt]);
      if (!S.da || S.da.D !== D || S.da.k !== da) {
        S.da = { D, k: da };
        masse();
        S.blatt.zeige(D, { zeichen: S.info, fragment: 'g' + S.lauf });
      }
      seite.innerHTML = `<button class="entw-zur" data-e="alle">‹ ${T('Alle Vorschläge')}</button><h2>${esc(D.text.name)}</h2><p>${esc(D.text.idee)}</p>${zahlen(D)}<div class="entw-tat">${o.legen ? `<button class="entw-gross" data-e="legen">${T('In den Garten legen')}</button>` : ''}<button class="entw-neb" data-e="anders">${T('Andere Fassung')}</button></div><div class="entw-reiter" role="tablist">${[['warum', 'Warum so'], ['ecken', 'Ecken dazu'], ['zahlen', 'Zahlen']].map(([id, n]) => `<button role="tab" data-e="reiter" data-id="${id}" aria-selected="${S.reiter === id}">${T(n)}</button>`).join('')}</div><div class="entw-liste">${inhalt}</div>`; // prettier-ignore
      hebe();
    }
    // on a phone the plan stands above the list and stays there while one reads: as high as this plot needs it, the rest is the list's
    function masse() {
      const plan = rechts.querySelector('.entw-plan');
      if (!plan) return;
      const eng = stapel(),
        h = eng ? Math.round(Math.max(190, ENTORTE.hoehe(o.site.boundary, plan.clientWidth, 0.46 * window.innerHeight, 1.6))) : 0; // prettier-ignore
      plan.style.height = eng ? h + 'px' : '';
      el.style.setProperty('--plan', h + 'px');
      el.style.setProperty('--kopf', el.querySelector('.entw-kopf').offsetHeight + 'px');
    }
    // ---- the plan and the list: what the pointer rests on here is marked there ----
    const zeile = k => (k ? rechts.querySelector(`.entw-seite [data-ort="${k}"]`) : null);
    function hebe(k = '') {
      for (const z of rechts.querySelectorAll('.entw-seite .an')) z.classList.remove('an');
      const z = zeile(k);
      if (z) z.classList.add('an');
      return z;
    }
    // from the plan (a finger that taps, or the pointer that rests on something: the list follows when it stays there, not while it passes over)
    function zeigtWas(w, tipp) {
      const z = hebe(w && w.i >= 0 && S.reiter === 'warum' ? String(w.i) : '');
      clearTimeout(S.folgt);
      if (z) S.folgt = setTimeout(() => z.classList.contains('an') && z.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), tipp ? 0 : 130); // prettier-ignore
    }
    // from the list. hin: the plan moves there if the place is out of sight
    function zeigPlatz(z, hin) {
      if (!S.blatt || S.zeigt) return;
      const k = z ? z.dataset.ort : '';
      hebe(k);
      if (!z) return S.blatt.marke(null);
      // (a corner that is there, one that could come)
      if (k[0] === 'd') {
        const f = S.eins.raum['ecke-' + k.slice(1)];
        return f && S.blatt.marke([{ x: f.ort[0], y: f.ort[1], r: f.r + 0.35 }], T(f.name), hin, { id: 'fl-' + f.name }); // prettier-ignore
      }
      if (k[0] === 'e') {
        const e = S.ecken[+k.slice(1)];
        return S.blatt.marke([{ x: e.ort[0], y: e.ort[1], r: e.E.r[e.g || 0] + 0.35 }], T(e.E.name), hin, { id: k });
      }
      const w = S.eins.text.warum[+k];
      S.blatt.marke(ENTORTE.formen(S.eins, +k), w.was.replace(/:.*/, ''), hin, { id: ENTORTE.id(S.eins, +k) });
    }
    rechts.addEventListener('pointerover', e => {
      if (e.pointerType !== 'mouse') return;
      const z = e.target.closest('.entw-seite [data-ort]');
      if (z && !z.classList.contains('an')) zeigPlatz(z, true);
    });
    rechts.addEventListener('pointerout', e => {
      const z = e.pointerType === 'mouse' && e.target.closest('.entw-seite [data-ort]');
      if (z && !z.contains(e.relatedTarget)) zeigPlatz(null);
    });
    rechts.addEventListener('focusin', e => {
      if (e.target.matches('.entw-seite [data-ort]') && e.target.matches(':focus-visible')) zeigPlatz(e.target, true);
    });
    const mit = (D, alt) => Object.assign(D, { eignung: alt.eignung, eignungSatz: alt.eignungSatz, eignungEigen: alt.eignungEigen }); // prettier-ignore
    // one garden again with what has changed, so it stays the garden one is looking at
    function eins(D, q) {
      const g = ENTWURF.schritte(S.L, D.K, S.antworten, {
        ...D.wunsch.o,
        versuche: 4,
        ...wissen,
        ...q,
      });
      for (;;) {
        const s = g.next();
        if (s.done) return s.value && mit(s.value, D);
      }
    }
    const TUN = {
      zu,
      frage: b => {
        S.frage = S.frage === b.dataset.id ? null : b.dataset.id;
        zeigLinks();
      },
      antwort(b) {
        const f = ENTFRAGEN.FRAGEN.find(x => x.id === b.dataset.f),
          id = b.dataset.id;
        if (f.viele) {
          const a = new Set(S.antworten[f.id] || []);
          if (!a.delete(id)) a.add(id);
          S.antworten[f.id] = [...a];
        } else S.antworten[f.id] = S.antworten[f.id] === id ? undefined : id;
        geaendert();
      },
      // the wishes beside the garden one looks at
      links() {
        S.mit = !S.mit;
        zeigLinks();
      },
      zeig(b) {
        S.zeigt = S.zeigt === b.dataset.id ? null : b.dataset.id;
        el.scrollTop = 0; // (on a narrow page the plan lies above the questions)
        if (S.zeigt && S.wahl === null) S.mit = true; // (one points from there: the list stays)
        if (S.zeigt && S.wahl === null && S.D.length) return void waehle(0);
        zeigLinks();
        zeigRechts();
      },
      zeigweg() {
        S.info = {};
        S.zeigt = null;
        geaendert();
      },
      eins: b => waehle(+b.dataset.i),
      alle() {
        S.wahl = null;
        S.zeigt = null;
        S.direkt = S.mit = false;
        if (S.wartet) rechne();
        zeigLinks();
        zeigRechts();
        el.scrollTop = S.oben || 0;
      },
      reiter(b) {
        S.reiter = b.dataset.id;
        zeigRechts();
      },
      ecke(b) {
        const D = ENTWURF.mitEcke(S.eins, b.dataset.id, [+b.dataset.x, +b.dataset.y]);
        if (D) S.eins = mit(D, S.eins);
        zeigRechts();
      },
      eckeweg(b) {
        S.eins = mit(ENTWURF.ohneEcke(S.eins, b.dataset.id), S.eins);
        zeigRechts();
      },
      anders() {
        // the next drawing of the same idea, as it is, without choosing the best
        S.saat++;
        const V = ENTWURF.VARIANTEN;
        S.eins =
          eins(S.eins, {
            variante: V[(V.indexOf(V.find(v => JSON.stringify(v) === JSON.stringify(S.eins.o))) + S.saat) % V.length],
          }) || S.eins;
        zeigRechts();
      },
      legen: () => o.legen(S.eins),
    };
    function zeigEins(D) {
      // (a narrow page scrolls as a whole: the garden is seen from its top, all the others again where one was)
      if (S.wahl === null) S.oben = el.scrollTop;
      S.wahl = D.K.id;
      S.eins = D;
      zeigLinks();
      zeigRechts();
      rechts.scrollTop = el.scrollTop = 0;
    }
    const waehle = i => void (S.D[i] && zeigEins(S.D[i]));
    // an answer or a sign: the garden one looks at first, then all the others again
    function geaendert() {
      merke();
      S.L = ENTWURF.lies(o.site, S.info);
      if (S.wahl !== null) {
        S.eins = eins(S.eins, { variante: undefined }) || S.eins;
        zeigRechts();
      }
      rechne();
    }
    // a card that is exchanged between „down“ and „up“ hears no click: every seventh one was lost while the gardens were being drawn (1.1.2027). So the drawing waits for the click
    // (a phone says „click“ a while after „up“; eight seconds should „up“ never be heard). The same way as in grund/ideen/ideen.js
    const noch = ms => (clearTimeout(S.loslassen), (S.loslassen = setTimeout(() => (S.druck = false), ms)));
    el.addEventListener('pointerdown', e => e.target.closest('[data-e]') && ((S.druck = true), noch(8000)));
    for (const k of ['pointerup', 'pointercancel'])
      el.addEventListener(k, e => S.druck && noch(e.pointerType === 'mouse' ? 60 : 400));
    el.addEventListener('click', e => {
      const b = e.target.closest('[data-e]');
      if (b) return void TUN[b.dataset.e](b);
      const p = S.zeigt && e.target.closest('.entw-plan');
      if (!p)
        return void (e.target.closest('.entw-seite [data-ort]') && zeigPlatz(e.target.closest('[data-ort]'), true));
      const z = ENTFRAGEN.ZEIGEN.find(x => x.id === S.zeigt),
        ort = S.blatt.welt(e.clientX, e.clientY).map(v => Math.round(v * 10) / 10);
      S.info[S.zeigt] = z.eins ? [ort] : [...(S.info[S.zeigt] || []), ort];
      S.zeigt = null;
      geaendert();
    });
    const taste = e => {
      if (e.key !== 'Escape' || !el.isConnected) return;
      e.stopPropagation();
      // (one step back: from pointing, from the enlarged plan, from one garden to all of them – unless the window was opened for this one)
      if (S.zeigt) TUN.zeig({ dataset: { id: S.zeigt } });
      else if (S.blatt && S.blatt.ganz()) return;
      else if (S.wahl !== null && !S.direkt) TUN.alle();
      else zu();
    };
    doc.addEventListener('keydown', taste, true);
    const passt = () => S.blatt && masse();
    window.addEventListener('resize', passt);
    function zu() {
      S.lauf++;
      if (S.blatt) S.blatt.weg();
      window.removeEventListener('resize', passt);
      doc.removeEventListener('keydown', taste, true);
      el.remove();
      if (o.offen) o.offen(false);
      if (o.zu) o.zu();
    }
    if (o.offen) o.offen(true);
    rechne(o.zeig);
    return { zu, S, el, waehle };
  }
  return { oeffne };
})();
if (typeof window !== 'undefined') window.ENTFENSTER = ENTFENSTER;
