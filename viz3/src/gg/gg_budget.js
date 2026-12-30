// ===================== natur-budget 5: „Budget“ – what a planned building may cost, and what it gets for it (GGBUDGET) =====================
// Falko, 22.12.2026, 23:04: „… wie hoch das Budget dann eben ist … pro Gebäude … wenigstens 3 oder mehrere oder vielleicht auch eine freie Budgetangabe …
// mit der das Gebäude dann gebaut wird.“ A section of the properties (GG.eigenschaften.teil, order 12.5, through the queue GGQ): four levels with their
// price, a slider and a field for any sum. While the slider is drawn only this building changes in the 3D garden (GB3D.sync with a stand-in, nothing
// saved, no adviser); letting go is one GBAU.setze – one step of the one „Rückgängig“. The rules are GBBUDGET's (gbau/gb_budget.js, pure). What was
// chosen by hand stays, with a small lock that opens on a click. Without the frame: GGBUDGET.setze(id, euro), .stufe(id, 'solide'), .loese(id, key).
// Nothing runs before the mode starts: the module only registers its section.
import { SAVE } from '../core/save.js';
import { toast } from '../audio/audio.js';
import { GPLAN } from '../gplan/gplan.js';
import { GBPROJ } from '../gbau/gb_projekte.js';
import { GBAU } from '../gbau/gb_modus.js';
import { GB3D } from '../gbau/gb_3d.js';
import { GBBUDGET } from '../gbau/gb_budget.js';
export const GGBUDGET = (() => {
  const R = GBBUDGET,
    eur = R.euro,
    esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]),
    de = (v, n = 1) => (+v).toFixed(n).replace('.', ',');
  const item = id => (GBAU.state ? GBAU.state.items.find(q => q.id === id) : null) || null;
  const SCHLOSS =
    '<svg class="gg-ic" width="11" height="11" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><rect x="3" y="7" width="10" height="7" rx="1.5"/><path d="M5 7V5a3 3 0 0 1 6 0v2"/></svg>';
  const S = { vorschau: 0, ms: 0 };
  // ---------------------------------------------------------------- the state of a building ----------------------------------------------------------------
  // the sum: what was set; a building from the library has none yet – then its level's price; else what it costs
  function summeVon(it, St) {
    const b = it.o.budget;
    if (b && Number.isFinite(b.e)) return b.e;
    const s = b && St.find(q => q.id === b.s);
    return s ? s.eur : R.kosten(it.typ, it.o);
  }
  // what it costs as it stands, what its budget is, what stays as it is
  function stand(it) {
    const fest = R.vonHand(it.typ, it.o),
      W = R.wie(it.typ, it.o),
      b = it.o.budget || null,
      St = R.stufen(it.typ, it.o, { fest }),
      e = summeVon(it, St),
      F = R.fuer(it.typ, it.o, e, { fest });
    return { fest, W, b, e, F, St };
  }
  // the options and the memory of a budget for a sum
  function werte(it, e, fest) {
    const F = R.fuer(it.typ, it.o, e, { fest });
    if (!F) return null;
    const v = Object.assign({}, F.vals),
      budget = { e: Math.round(e), v: Object.assign({}, F.vals) };
    delete budget.v.w;
    delete budget.v.d;
    if (fest.size) budget.fest = [...fest];
    budget.s = zuWort(F);
    if (F.kleiner) budget.gr = [F.wunsch.w, F.wunsch.d];
    return { F, vals: Object.assign(v, { budget }) };
  }
  // ---------------------------------------------------------------- changes ----------------------------------------------------------------
  function setze(id, e, opt = {}) {
    const it = item(id);
    if (!it || !R.geht(it.typ) || !Number.isFinite(e)) return false;
    const fest = opt.fest || R.vonHand(it.typ, it.o),
      X = werte(it, R.klemm(e, 0, 99999), fest);
    if (!X) return false;
    VOR = 0;
    return GBAU.setze(id, X.vals);
  }
  function stufe(id, name) {
    const it = item(id);
    if (!it) return false;
    const fest = R.vonHand(it.typ, it.o),
      s = R.stufen(it.typ, it.o, { fest }).find(q => q.id === name);
    return !!s && setze(id, s.eur, { fest });
  }
  // a lock opened: the budget chooses this again (all: every lock)
  function loese(id, k) {
    const it = item(id);
    if (!it) return false;
    const fest = R.vonHand(it.typ, it.o);
    if (k) fest.delete(k);
    else fest.clear();
    const e = summeVon(it, R.stufen(it.typ, it.o, { fest: R.vonHand(it.typ, it.o) }));
    return setze(id, e, { fest });
  }
  // the budget follows what was built: the sum becomes the price, nothing else changes
  function folge(id) {
    const it = item(id);
    if (!it) return false;
    const fest = R.vonHand(it.typ, it.o),
      b = Object.assign({}, it.o.budget, { e: R.wie(it.typ, it.o).eur });
    if (fest.size) b.fest = [...fest];
    delete b.gr;
    b.s = zuWort(R.fuer(it.typ, it.o, b.e, { fest }));
    return GBAU.setze(id, { budget: b });
  }
  // ---------------------------------------------------------------- while the slider is drawn ----------------------------------------------------------------
  let VOR = 0, // the building shown otherwise than it is planned
    vorKey = '';
  function vorschau(it, e) {
    const X = werte(it, e, R.vonHand(it.typ, it.o));
    if (!X) return null;
    const k = it.id + '|' + X.F.i + '|' + X.vals.w + '×' + X.vals.d;
    if (k !== vorKey || !VOR) {
      const t0 = performance.now(),
        // (the sum is left out: only another rung builds anew)
        o = Object.assign({}, it.o, X.vals);
      delete o.budget;
      vorKey = k;
      VOR = it.id;
      GB3D.sync(GBAU.state.items.map(q => (q.id === it.id ? Object.assign({}, q, { o }) : q)));
      S.vorschau++;
      S.ms = +(performance.now() - t0).toFixed(1);
    }
    return X.F;
  }
  function zurueck() {
    if (!VOR) return;
    VOR = 0;
    vorKey = '';
    GB3D.sync(GBAU.state.items);
  }
  // let go without a change (drawn back to where it began: the browser says nothing): as it was
  if (typeof window !== 'undefined')
    for (const k of ['pointerup', 'pointercancel'])
      window.addEventListener(
        k,
        () => {
          if (VOR) setTimeout(zurueck, 80);
        },
        true
      );
  // ---------------------------------------------------------------- the section ----------------------------------------------------------------
  // under the slider: which level it is, and in one sentence what it costs, how long it lasts, what there is to do on it in ten years
  const zeileStufe = (F, e) => {
    if (F.fehlt)
      return `<p class="gg-budget-t fehlt">Dafür reicht es nicht: Schon ganz einfach gebaut kostet es ${eur(e + F.fehlt)}. Es fehlen ${eur(F.fehlt)}.</p>`;
    const n = F.dazu.length,
      dazu = n > 2 ? `${n} Dinge mehr` : F.dazu.map(klein).join(' und '),
      k = F.kleiner
        ? `Für ${eur(e)} gibt es das Haus kleiner: <b>${de(F.kleiner.w)} × ${de(F.kleiner.d)} m</b> statt ${de(F.kleiner.statt.w)} × ${de(F.kleiner.statt.d)} m – einfach gebaut, aber fest und dicht.`
        : `<b>${esc(F.stufe.name)}</b>${F.genau ? ': ' + esc(F.stufe.text) : ' und dazu ' + esc(dazu)}.`;
    return `<p class="gg-budget-t">${k}</p><p class="gg-budget-t satz">${esc(R.satz(F.typ, F.o))}</p>`;
  };
  // a building as it came from the library or was changed by hand: what it is, without a level
  const zeileFrei = (it, W) =>
    `<p class="gg-budget-t">So, wie es dasteht:</p><p class="gg-budget-t satz">${esc(R.satz(it.typ, it.o))}</p><p class="gg-budget-t leise">Wähl eine Stufe oder zieh den Regler, dann baut das Modell für ${eur(W.eur)} oder jede andere Summe das Beste.</p>`;
  const klein = t => t.replace(/^(Eine?|Das|Ein) /, w => w.toLowerCase());
  const zeileNaechste = F =>
    F.fehlt
      ? ''
      : F.naechste
        ? `<button type="button" class="gg-budget-n" data-bg="dazu" data-e="${F.naechste.eur}" title="Dazunehmen"><b>+ ${eur(F.naechste.plus)}</b><span>${esc(F.naechste.was)}<small>${esc(F.naechste.nutzen)}</small></span></button>`
        : `<p class="gg-budget-t leise">Mehr braucht es nicht${F.rest >= 50 ? ` – ${eur(F.rest)} bleiben übrig` : ''}.</p>`;
  // where the money goes: one bar, the parts in the order a house is built
  function balken(typ, o) {
    const L = R.toepfe(typ, o);
    return L.length
      ? `<div class="gg-budget-geld"><span class="gg-budget-gw">Wohin das Geld geht</span><div class="gg-budget-b" aria-hidden="true">${L.map(t => `<i class="t-${t.id}" style="flex:${t.teil.toFixed(3)}"></i>`).join('')}</div><p>${L.map(t => `<span><i class="t-${t.id}"></i>${esc(t.name)} ${Math.round(t.teil * 100)} %</span>`).join(' ')}</p></div>`
      : '';
  }
  function tabelle(it, St, jetzt) {
    const L = St.map(s => R.wie(it.typ, s.o)),
      z = (name, f, titel) =>
        `<tr${titel ? ` title="${esc(titel)}"` : ''}><th>${name}</th>${L.map((w, i) => `<td${St[i].id === jetzt ? ' class="on"' : ''}>${f(w)}</td>`).join('')}</tr>`,
      Q = [...new Set(L.flatMap(w => Object.values(w.quelle)).filter(Boolean))],
      wt = L[0].wetter,
      // (less than the place asks for: marked)
      zahl = (v, soll, mehr) =>
        v == null ? '–' : `<span${v < soll ? ' class="nein"' : ''}>${mehr ? 'über ' : ''}${v}</span>`;
    return (
      balken(it.typ, it.o) +
      `<table class="gg-budget-tab"><tr><th></th>${St.map(s => `<td${s.id === jetzt ? ' class="on"' : ''}><i>${s.name === 'Hochwertig' ? 'Hochw.' : s.name === 'Besonders' ? 'Besond.' : s.name}</i></td>`).join('')}</tr>` +
      z('Material €', w => eur(w.eur).replace(' €', ''), 'Alles gekauft, ohne Arbeit') +
      z('selbst, Std.', w => w.std, 'Deine Arbeit, geschätzt') +
      z(
        'mit Firma €',
        w => eur(w.firma).replace(' €', ''),
        'Material und Lohn eines Zimmerers, geschätzt: 70 € die Stunde'
      ) +
      z('Dach, Jahre', w => w.jahre.dach || '–', 'Bis es neu gedeckt werden muss') +
      z('Wände, Jahre', w => w.jahre.wand, 'Bis die Schalung neu muss') +
      z('Fundament, J.', w => w.jahre.fund, 'Bis es nachgerichtet werden muss') +
      // (both from „Schnee und Sturm“, GBBUDGET.wetter – where that is not built in, nothing is said about them)
      (wt && wt.cm != null
        ? z(
            'Schnee, cm',
            ({ wetter: w }) => zahl(w && w.cm, w && w.cmSoll, w && w.mehr),
            `So hoch darf gesetzter Schnee auf dem Dach liegen, überschlägig und mit Sicherheit. In ${wt.ort} rechnet man mit ${wt.cmSoll} cm.`
          )
        : '') +
      (wt && wt.boe != null
        ? z(
            'Sturm, km/h',
            ({ wetter: w }) => zahl(w && w.boe, w && w.boeSoll),
            `Böen, die der Bau aushält, überschlägig und mit Sicherheit. In ${wt.ort} rechnet man mit ${wt.boeSoll} km/h.`
          )
        : '') +
      z(
        'Pflege im Jahr',
        w => `${w.pflege.eur} €<br>${de(w.pflege.std, w.pflege.std % 1 ? 1 : 0)} Std.`,
        'Streichen, Rinne, Rücklage für Dach und Wände'
      ) +
      '</table>' +
      `<details class="gg-budget-q"><summary>Preise: Stand ${esc(R.STAND)} – woher die Zahlen kommen</summary><p>Preise: grobe Richtwerte für Material mit Steuer. Vor dem Kauf Angebote holen. Stunden geschätzt. Jahre: ${esc(Q.join('; '))}. ${wt ? 'Schnee und Sturm überschlägig gerechnet, das ersetzt keinen Statiker.' : 'Für Schnee und Sturm braucht es bei großen Bauten einen Statiker.'}</p></details>`
    );
  }
  // the folded section's line, short enough for half the panel's width: the sum, and the level it bought or how many there are to choose from.
  // Worked out from what the plan remembers: the ladder of a building takes up to a tenth of a second, a click on a house must not wait for it
  const zuWort = F => (F.fehlt ? 'fehlt' : F.kleiner ? 'klein' : F.stufe.id + (F.genau ? '' : '+')),
    WORT = w => {
      const s = R.STUFEN.find(q => q.id === w.replace('+', ''));
      return { fehlt: 'zu wenig', klein: 'kleiner' }[w] || (s ? s.name + (w.endsWith('+') ? ' +' : '') : '');
    },
    zeileZu = (e, F) => `${eur(e)} · ${WORT(zuWort(F))}`;
  function kurz(it) {
    if (!R.geht(it.typ)) return '';
    const b = it.o.budget,
      k = b ? R.kosten(it.typ, it.o) : 0;
    // (made larger afterwards: the sum is what it was, the building is dearer)
    if (b && k > b.e + 20) return `${eur(b.e)} · ${eur(k - b.e)} drüber`;
    if (b && b.s && WORT(b.s)) return `${eur(b.e ?? k)} · ${WORT(b.s)}`;
    const fest = R.vonHand(it.typ, it.o);
    if (b && Number.isFinite(b.e)) return zeileZu(b.e, R.fuer(it.typ, it.o, b.e, { fest }));
    const n = R.anzahl(it.typ, it.o, { fest });
    return `${eur(R.kosten(it.typ, it.o))} · ${n} ${n === 1 ? 'Stufe' : 'Stufen'}`;
  }
  // auf: the whole section, also while its line is still folded
  function html(id, auf) {
    const it = item(id);
    if (!it || !R.geht(it.typ)) return '';
    if (!auf && window.GG && GG.falt && !GG.falt.offen('eig:budget')) return '<div class="gg-budget leer"></div>';
    const { fest, W, b, e, F, St } = stand(it),
      jetzt = b && F.genau && !F.kleiner && !F.fehlt ? F.stufe.id : '',
      min = Math.max(100, Math.floor((St[0].eur * 0.45) / 50) * 50),
      max = Math.ceil((St[St.length - 1].eur * 1.06) / 50) * 50,
      pos = v => (100 * (v - min)) / (max - min),
      offen = !!(window.GG && GG.falt && GG.falt.offen('eig:budget-was')),
      mehr = b && Number.isFinite(b.e) && W.eur > b.e + 20;
    let h =
      `<div class="gg-budget" data-id="${id}"><div class="gg-budget-k"><span class="gg-mono">Summe</span><label><input type="number" data-bg="zahl" min="0" max="99999" step="10" value="${Math.round(e)}" aria-label="Budget in Euro"> €</label></div>` +
      `<div class="gg-budget-s" data-n="${St.length}" role="group" aria-label="Budgetstufe">${St.map(s => `<button type="button" data-bg="stufe" data-s="${s.id}" aria-pressed="${s.id === jetzt}" title="${esc(s.name + ': ' + R.satz(it.typ, s.o))}"><b>${s.name}</b><small>${eur(s.eur)}</small></button>`).join('')}</div>` +
      `<div class="gg-budget-r"><input type="range" data-bg="regler" min="${min}" max="${max}" step="10" value="${Math.round(e)}" aria-label="Budget">${St.map(s => `<i style="left:calc(8px + (100% - 16px) * ${(pos(s.eur) / 100).toFixed(4)})"></i>`).join('')}</div>` +
      `<div class="gg-budget-w">${b ? zeileStufe(F, e) + zeileNaechste(F) : zeileFrei(it, W)}</div>`;
    if (mehr)
      h += `<p class="gg-note warn"><span>So, wie es jetzt dasteht, kostet es ${eur(W.eur)} – ${eur(W.eur - b.e)} mehr als das Budget.</span></p><div class="gg-akt"><button type="button" class="gg-btn sm" data-bg="passe">Einfacher bauen</button><button type="button" class="gg-btn sm" data-bg="folge">Budget erhöhen</button></div>`;
    if (fest.size)
      h += `<div class="gg-budget-f"><span>Von dir gewählt, bleibt so:</span>${[...fest].map(k => `<button type="button" data-bg="loese" data-k="${k}" title="Lösen – dann wählt wieder das Budget">${SCHLOSS}${esc(R.NAME[k] || k)}: ${esc(R.wertText(it.typ, it.o, k))}</button>`).join('')}</div>`;
    h += `<details class="gg-falt gg-budget-d" data-falt="eig:budget-was"${offen ? ' open' : ''}><summary><span class="gg-falt-n">Was du dafür bekommst</span><span class="gg-falt-w">${W.jahre.dach ? `Dach ${W.jahre.dach} Jahre` : `Holz ${W.jahre.wand} Jahre`}</span></summary>${tabelle(it, St, jetzt)}</details></div>`;
    return h;
  }
  // the slider in the hand: the building and the words follow, the panel's elements stay
  function live(t, id) {
    const it = item(id);
    if (!it || t.dataset.bg !== 'regler') return;
    const e = +t.value,
      F = vorschau(it, e),
      box = t.closest('.gg-budget');
    if (!F || !box) return;
    const w = box.querySelector('.gg-budget-w'),
      z = box.querySelector('[data-bg="zahl"]'),
      jetzt = F.genau && !F.kleiner && !F.fehlt ? F.stufe.id : '';
    if (w) w.innerHTML = zeileStufe(F, e) + zeileNaechste(F);
    if (z) z.value = String(e);
    // (the section's own line says the same)
    const zu = t.closest('section') && t.closest('section').querySelector('details > summary .gg-falt-w');
    if (zu) zu.textContent = zeileZu(e, F);
    for (const b of box.querySelectorAll('[data-s]')) b.setAttribute('aria-pressed', String(b.dataset.s === jetzt));
  }
  function klick(t, id) {
    const b = t.closest('[data-bg]');
    if (!b) return;
    const k = b.dataset.bg;
    if (k === 'stufe') stufe(id, b.dataset.s);
    else if (k === 'dazu') setze(id, +b.dataset.e);
    else if (k === 'loese') loese(id, b.dataset.k);
    else if (k === 'passe') setze(id, item(id).o.budget.e);
    else if (k === 'folge') folge(id);
    else return;
    if (window.GG && GG.neu) GG.neu();
  }
  function eingabe(t, id) {
    if (t.dataset.bg !== 'regler' && t.dataset.bg !== 'zahl') return;
    const v = parseFloat(String(t.value).replace(',', '.'));
    if (Number.isFinite(v)) setze(id, v);
  }
  // ---------------------------------------------------------------- the whole garden, in „Plan & Listen“ ----------------------------------------------------------------
  // the sum for everything is one number of this browser: { v: 1, e }
  const KEY = 'pav-gg-geld-v1',
    geldOk = v => v === null || (!!v && v.v === 1 && Number.isFinite(v.e) && v.e >= 0 && v.e < 1e6);
  if (!SAVE.keys().some(k => k.key === KEY))
    SAVE.key(KEY, { owner: 'Garten gestalten: Geld für den ganzen Garten', kind: 'json', def: null, check: geldOk });
  const geld = () => {
    const v = SAVE.get(KEY);
    return v && geldOk(v) ? v.e : 0;
  };
  const plan = () =>
    GBAU.state.items.map(it => {
      let B = null;
      try {
        B = GBAU.built(it);
      } catch (e) {}
      return { id: it.id, typ: it.typ, o: it.o, B };
    });
  // „Einfach, “ … the level a building was given (nothing for one without a budget)
  function stufeVon(z) {
    const b = z.o && z.o.budget;
    if (!b) return '';
    const w = (WORT(b.s || '') && b.s) || zuWort(R.fuer(z.typ, z.o, b.e, { fest: R.vonHand(z.typ, z.o) }));
    return w === 'fehlt' ? '' : WORT(w === 'klein' ? 'einfach' : w) + ', ';
  }
  // (V64: the trees and shrubs of the plan)
  const gruen = () =>
    GBPROJ.pflanzSumme(GPLAN.ready && GPLAN.plannedGet ? GPLAN.plannedGet() : [], GPLAN.data && GPLAN.data.db);
  function gartenHtml() {
    const items = plan();
    if (!items.length) return '';
    const e0 = geld(),
      G0 = R.garten(items, 0, gruen()),
      e = e0 || G0.summe,
      G1 = R.garten(items, e, gruen());
    if (!G1.zeilen.length) return '';
    let h =
      `<div class="gg-geld"><h4>Dein Geld</h4><div class="gg-budget-k"><span>Für den ganzen Garten</span><label><input type="number" data-bgg="summe" min="0" max="999999" step="100" value="${Math.round(e)}" aria-label="Budget für den ganzen Garten in Euro"> €</label></div>` +
      `<div class="gg-geld-b" aria-hidden="true">${G1.zeilen.map(z => `<i class="${z.geht}" style="flex:${Math.max(0.02, z.anteil).toFixed(3)}"></i>`).join('')}${G1.klein.n ? `<i class="${G1.klein.geht ? 'ja' : 'nein'}" style="flex:${Math.max(0.02, G1.klein.anteil).toFixed(3)}"></i>` : ''}</div><ol class="gg-geld-l">`;
    for (const z of G1.zeilen)
      h += `<li class="${z.geht}"><button type="button" data-zeig="bau:${z.id}" title="Zeigen"><b>${esc(z.name)}</b><span>${eur(z.eur)} · ${Math.round(z.anteil * 100)} %</span><small>${
        z.geht === 'ja'
          ? `${stufeVon(z)}geht wie geplant`
          : z.geht === 'teil'
            ? `es fehlen ${eur(z.fehlt)} – einfacher gebaut geht es ab ${eur(z.einfach)}`
            : z.idee
              ? 'eine Idee, kommt später'
              : 'kommt später'
      }</small></button></li>`;
    if (G1.klein.n)
      h += `<li class="${G1.klein.geht ? 'ja' : 'nein'}"><span class="gg-geld-z"><b>Wege, Beete, Zäune${G1.klein.pfl ? ', Pflanzen' : ''} und Kleines</b><span>${eur(G1.klein.eur)} · ${Math.round(G1.klein.anteil * 100)} %</span><small>${G1.klein.geht ? 'geht wie geplant' : 'kommt später'} – zuletzt, wenn keine Karre mehr darüberfährt</small></span></li>`;
    h += '</ol>';
    const n = G1.zeilen.length,
      alles = G1.ganz === n && (!G1.klein.n || G1.klein.geht);
    h += `<p class="gg-geld-t">${
      alles
        ? `Es reicht für alles${G1.rest >= 50 ? `, ${eur(G1.rest)} bleiben übrig` : ''}.`
        : `So weit reicht dein Geld: ${G1.ganz} von ${n} ${n === 1 ? 'Bau' : 'Bauten'} wie geplant. Für alles fehlen ${eur(G1.summe - e)}.`
    }${G1.steht.n ? ` ${G1.steht.n === 1 ? 'Ein Bau steht' : G1.steht.n + ' Bauten stehen'} schon.` : ''}${(window.PHASE | 0) > 0 ? ' Das große Haus auf der Garagenplatte ist nur eine Idee und nicht mitgerechnet.' : ''}</p>`;
    h += `<div class="gg-akt"><button type="button" class="gg-btn" data-bgg="verteile" title="Erst steht alles fest und trocken, dann hält alles lange, zuletzt wird es schön">Geld verteilen</button></div></div>`;
    return h;
  }
  // every building as good as its share: one step of „Rückgängig“ for all of them
  function verteile(e) {
    const V = R.verteile(plan(), e),
      tu = () => V.teile.forEach(t => setze(t.id, t.e));
    if (!V.teile.length) return V;
    if (window.GG && GG.on && GG.verlauf) GG.verlauf.gruppe('Geld verteilt', tu);
    else tu();
    return V;
  }
  const gKlick = ev => {
    const b = ev.target.closest && ev.target.closest('[data-bgg="verteile"]');
    if (!b) return;
    const V = verteile(geld() || R.garten(plan(), 0, gruen()).summe);
    toast(
      V.teile.length
        ? V.teile.map(t => `${t.name}: ${t.stufe}`).join(' · ') +
            (V.spaeter.length
              ? ` · ${V.spaeter.length === 1 ? 'ein Bau kommt' : V.spaeter.length + ' Bauten kommen'} später${V.rest >= 50 ? `, ${eur(V.rest)} bleiben dafür` : ''}`
              : '')
        : 'Dafür reicht es noch für keinen Bau.',
      4200
    );
    if (window.GG && GG.neu) GG.neu();
  };
  const gEingabe = ev => {
    const t = ev.target;
    if (!t.dataset || t.dataset.bgg !== 'summe') return;
    const v = parseFloat(String(t.value).replace(',', '.'));
    if (!Number.isFinite(v) || v < 0) return;
    SAVE.set(KEY, { v: 1, e: Math.min(999999, Math.round(v)) });
    if (window.GG && GG.neu) GG.neu();
  };
  (window.GGQ = window.GGQ || []).push(GG => {
    GG.eigenschaften.teil({
      id: 'budget',
      order: 12.5, // after the one line of „Stil“ (12), before „Fenster und Türen“ (13) and the sizes
      fuer: s => !!s && s.art === 'bau' && !!item(s.id) && R.geht(item(s.id).typ),
      // one line like „Stil“ and „Fenster und Türen“ until it is opened (then it stays open, also for the next building): the panel must not
      // need scrolling at 1280 × 760 (test/garten_klar.py)
      falt: { name: 'Budget', wert: s => (item(s.id) ? kurz(item(s.id)) : '') },
      html: s => html(s.id),
      klick: (t, s) => klick(t, s.id),
      live: (t, s) => live(t, s.id),
      eingabe: (t, s) => eingabe(t, s.id),
    });
    // opened: now it is worked out
    document.addEventListener(
      'toggle',
      ev => {
        const d = ev.target,
          x = d && d.dataset && d.dataset.falt === 'eig:budget' && d.open && d.querySelector('.gg-budget.leer');
        if (x && GG.sel && GG.sel.art === 'bau') x.outerHTML = html(GG.sel.id, true);
      },
      true
    );
    document.addEventListener('click', gKlick, true);
    document.addEventListener('change', gEingabe, true);
  });
  return {
    setze,
    stufe,
    loese,
    folge,
    html,
    gartenHtml,
    verteile,
    geld,
    stand: id => (item(id) ? stand(item(id)) : null),
    S,
  };
})();
window.GGBUDGET = GGBUDGET;
