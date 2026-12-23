// ===================== v25-pflege 12: the pages „Urlaub“ and „Automatik“ of the tool „Pflege“ (GGPFSEITEN) =====================
//   „Urlaub“       nobody is there for two to six weeks: once without helpers, once with what the draft has; a strip of days, a slider and a button that shows
//                  it in the garden day by day (gg/gg_pflege_bild.js). The reckoning: pflege/pf_urlaub.js
//   „Automatik“    every device of the draft: does it run (power, water, a line to it), who does what when in a week, the rules they all keep (pflege/pf_plan.js)
// Made by gg/gg_pflege.js: GGPFSEITEN.neu(H) with H = { U: its state, esc, std, zeichen, preisWort, weg, getan, neu: draw the page again }
//   → { urlaub(), automatik(), probe(), zeigTag(d), spiele(an?), aus(), klick(hat) → true when it was theirs, tag(v) the slider,
//       schau(id) „Zuschauen“, schaubar(ids) → id or 0, schauKnopf(id) }
import { SAVE } from '../core/save.js';
import { CLOCK } from '../time/clock.js';
import { P } from '../game/walkable.js';
import { VSWETTER } from '../vs/vs_wetter.js';
import { VSNUTZ } from '../vs/vs_nutzung.js';
import { VSKERN } from '../vs/vs_kern.js';
import { PFPLAN } from '../pflege/pf_plan.js';
import { PFAUF } from '../pflege/pf_aufwand.js';
import { PFORT } from '../pflege/pf_ort.js';
import { PFURLAUB } from '../pflege/pf_urlaub.js';
import { GGPFBILD } from './gg_pflege_bild.js';
export const GGPFSEITEN = (() => {
  const safe = (f, d) => {
    try {
      return f();
    } catch (e) {
      console.warn('gg_pflege_seiten', e);
      return d;
    }
  };
  function neu(H) {
    const { U, esc, std, zeichen, preisWort, weg, getan } = H;
    // the holiday: month 1 … 12, weeks, hot and dry, which of the two is looked at, the day shown (0: the garden is as it is)
    const u = (U.ur = { m: 7, wochen: 3, trocken: false, wer: 'ohne', tag: 0, spielt: 0 });
    U.auto = 0; // the month „Automatik“ shows (0: now, or July while everything rests)

    // ---------------- what the supply says about power and water: from its graph, once for a state of the plan ----------------
    function versorgung() {
      if (U.N) return U.N;
      const nutz = VSNUTZ.ok((safe(() => SAVE.get('pav-vs-v1'), null) || {}).nutz),
        N = window.GGVS ? safe(() => window.GGVS.graph(), null) : null,
        L = N ? [...N.knoten.values()] : [],
        an = id => (N ? N.kanten.filter(e => (e.von && e.von[0] === id) || (e.nach && e.nach[0] === id)) : []);
      // how much of a month's power is there. Only that month, not the whole year: a tenth of a second instead of one or two
      const mon = new Map();
      const strom = m => {
        if (!L.some(k => typeof k.id === 'number' && (k.gewerk === 'strom' || k.art === 'pumpe'))) return 1;
        if (!mon.has(m)) {
          let da = 0,
            soll = 0;
          safe(() =>
            VSKERN.lauf(
              N,
              nutz,
              (mm, d, h, r) => {
                if (d < 4) return; // (the first days fill the battery)
                da += r.strom.gedeckt || 0;
                soll += r.strom.bedarf || 0;
              },
              m - 1,
              1
            )
          );
          mon.set(m, soll > 1e-6 ? Math.min(1, da / soll) : 1);
        }
        return mon.get(m);
      };
      const tank = L.filter(k => k.art === 'regen' || (k.art === 'tank' && typeof k.id === 'number')),
        druck = L.some(k => k.art === 'druck'),
        pumpe = druck || L.some(k => k.art === 'pumpe' && !(k.w && k.w.hand));
      return (U.N = {
        N,
        an,
        strom,
        wasser: pumpe
          ? { art: 'pumpe', druck }
          : tank.length
            ? { art: 'tank', l: tank.reduce((q, k) => q + ((k.w && k.w.l) || 300), 0), dach: 20 }
            : { art: 'keins' },
      });
    }

    // ---------------- „Urlaub“ ----------------
    function probe() {
      if (U.V) return U.V;
      // (what is not connected does not work here either)
      const v = versorgung(),
        L = U.E.geraete || [],
        aus1 = k => {
          const Q = L.filter(e => k.has(e.key));
          return Q.length > 0 && Q.every(e => /^(kein|Leitung)/.test(laeuft(e)[1]));
        };
      U.V = PFURLAUB.rechne(U.E, U.R, {
        m: u.m,
        wochen: u.wochen,
        trocken: u.trocken,
        strom: aus1(new Set(['maehroboter'])) ? 0 : v.strom(u.m),
        wasser: aus1(PFPLAN.UHR) ? { art: 'keins', trocken: true } : v.wasser,
      });
      // where the mower goes
      const M = U.V.mit.robo ? (U.E.geraete || []).filter(e => e.key === 'maehroboter' && e.it) : [];
      U.V.gebiete = M.flatMap(e =>
        safe(() => PFORT.umkreis(U.K.raster(), e.it.x, e.it.y, e.o.produkt === 'frei' ? 500 : 250), [])
      );
      return U.V;
    }
    const WETTER = { sonne: 'sonnig', misch: 'wechselhaft', trueb: 'trüb' },
      tagWort = t =>
        `Tag ${t.d}, ${t.regen > 1.2 && t.art !== 'sonne' ? 'Regen' : WETTER[t.art]}, ${Math.round(t.Tmax)}°`,
      WOCHEN = { 2: 'Zwei', 3: 'Drei', 4: 'Vier', 6: 'Sechs' };
    function karte(k, titel) {
      const V = U.V[k],
        n = V.beete.length,
        welk = V.beete.filter(b => b.haengt).length,
        gras = V.robo ? V.robo[V.robo.length - 1] : V.gras[V.gras.length - 1],
        z = (a, b, schlecht) => `<li${schlecht ? ' class="bad"' : ''}><span>${a}</span><i>${b}</i></li>`;
      return (
        `<button type="button" class="gg-pf-karte" data-wer="${k}" aria-pressed="${u.wer === k}"><b>${titel}</b><ul>` +
        z('Gras', `${Math.round(gras)} cm`, gras > 12) +
        (n ? z('Beete', welk ? `${welk} von ${n} welk` : 'frisch', welk > 0) : '') +
        (V.glas ? z('Glashaus', V.heiss > 1 ? `${V.heiss} Tage zu heiß` : 'gelüftet', V.heiss > 1) : '') +
        z('Danach', std(V.stunden), false) +
        '</ul></button>'
      );
    }
    const monate = (k, m) =>
      `<div class="gg-pf-mw" role="group" aria-label="Monat">${VSWETTER.KURZ.map(
        (q, i) =>
          `<button type="button" data-${k}="${i + 1}" aria-pressed="${m === i + 1}" title="${VSWETTER.NAME[i]}">${q[0]}</button>`
      ).join('')}</div>`;
    const chips = (k, nun, L) =>
      `<div class="gg-row">${L.map(
        ([v, w]) =>
          `<button type="button" class="gg-chip sm" data-${k}="${v}" aria-pressed="${String(nun) === String(v)}">${w}</button>`
      ).join('')}</div>`;
    const PFEIL =
        '<svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M2 1l9 5-9 5z" fill="currentColor"/></svg>',
      HALT =
        '<svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M2 1h3v10H2zM7 1h3v10H7z" fill="currentColor"/></svg>';
    function urlaub() {
      const V = probe(),
        n = V.tage.length,
        hilft = V.helfer.length > 0,
        wer = hilft ? u.wer : 'ohne',
        name = u.spielt ? 'Anhalten' : 'Im Garten ansehen';
      let h =
        `<div class="gg-pf-z"><b>${WOCHEN[u.wochen] || u.wochen} Wochen weg</b><span>im ${VSWETTER.NAME[u.m - 1]}, und keiner ist im Garten</span></div>` +
        '<div class="gg-pf-wahl">' +
        chips(
          'wochen',
          u.wochen,
          [2, 3, 4, 6].map(v => [v, v === 6 ? '6 Wochen' : v])
        ) +
        monate('um', u.m) +
        chips('wetter', u.trocken, [
          [false, 'Wetter wie üblich'],
          [true, 'heiß und trocken'],
        ]) +
        '</div>';
      h +=
        `<div class="gg-pf-film"><button type="button" class="gg-sq" data-pf="spiel" title="${name}" aria-label="${name}">${u.spielt ? HALT : PFEIL}</button>` +
        `<div class="gg-pf-tage"><div class="st" aria-hidden="true">${V.tage.map(q => `<i class="${q.regen > 1.2 ? 'regen' : q.art}"></i>`).join('')}</div>` +
        `<input type="range" min="1" max="${n}" step="1" value="${u.tag || n}" data-tag aria-label="Tag"></div>` +
        `<span data-tagwort>${u.tag ? tagWort(V.tage[u.tag - 1]) : 'Im Garten ansehen, Tag für Tag'}</span></div>`;
      h += `<div class="gg-pf-paar">${karte('ohne', 'Ohne Helfer')}${
        hilft
          ? karte('mit', 'Mit euren Helfern')
          : '<div class="gg-pf-karte leer"><b>Mit Helfern</b><p>Im Entwurf arbeitet noch nichts von selbst.</p></div>'
      }</div>`;
      h += `<div class="gg-pf-gesch">${V[wer].saetze.map(q => `<p>${esc(q)}</p>`).join('')}</div>`;
      // what would help and is not there yet
      const rat = V.rat.map(id => H.finde(id, true)).filter(w => w && !w.an && !getan(w.id));
      if (rat.length)
        h += `<h6>Das würde helfen</h6><ul class="gg-pf-bund">${rat
          .map(
            w =>
              `<li>${zeichen(w.art)}<span>${esc(w.name)}<small>${esc(preisWort(w.preis))}</small></span><button type="button" class="gg-btn sm" data-weg="${esc(w.id)}">${w.tun.gewohnt ? 'So machen wir es' : 'Einbauen'}</button></li>`
          )
          .join('')}</ul>`;
      return h;
    }
    // the day shown in the garden; the words and the slider follow, the page stays as it is
    function zeigTag(d) {
      const V = probe(),
        wer = V.helfer.length ? u.wer : 'ohne',
        F = window.GG;
      // (on the plan nothing of it could be seen)
      if (!u.tag) safe(() => F && F.on && F.ansichtNow && F.ansichtNow() === 'plan' && F.ansicht('vogel'));
      u.tag = Math.max(1, Math.min(V.tage.length, Math.round(d)));
      const t = V.tage[u.tag - 1];
      GGPFBILD.zeig(PFURLAUB.zustand(V[wer], u.tag), { m: t.m + 1, gebiete: wer === 'mit' ? V.gebiete : [] });
      const w = U.el && U.el.querySelector('[data-tagwort]'),
        r = U.el && U.el.querySelector('[data-tag]');
      if (w) w.textContent = tagWort(t);
      if (r && +r.value !== u.tag) r.value = u.tag;
    }
    // from high above one sees neither grass nor leaves: „Im Garten ansehen“ goes near once, to the bed that suffers first, else to where the mower would go
    function hin() {
      const F = window.GG;
      if (!F || !F.on || !F.ansicht || F.ansichtNow() === 'fuss') return;
      const g = (U.E.heute && U.E.heute.glasOrt) || null,
        // (the bed and the grass round it)
        sicht = o => {
          const Q = [[o.x, o.y]];
          for (let a = 0; a < 6; a++)
            for (const r of [1.2, 3])
              Q.push([o.x + r * Math.cos((a * Math.PI) / 3), o.y + r * Math.sin((a * Math.PI) / 3)]);
          return H.blickAuf(Q, 8, typeof o.id === 'number' ? o.id : 0);
        },
        L = probe()
          .ohne.beete.filter(b => typeof b.id === 'number' && Number.isFinite(b.x))
          .sort((a, b) => (a.haengt || 99) - (b.haengt || 99))
          .slice(0, 4);
      // (one looks at one of them already)
      if (P.mode === 'orbit' && P.r < 20 && L.some(o => Math.hypot(P.tgt[0] - o.x, P.tgt[1] - o.y) < 4)) return;
      // the first to suffer that can be seen well, else the one seen best
      const F1 = (L.length ? L : g ? [g] : []).map(sicht).filter(Boolean),
        f = F1.find(q => q.frei >= 0.75) || F1.sort((a, b) => b.frei - a.frei)[0];
      if (f) F.ansicht('vogel', { fokus: f });
    }
    function halt() {
      clearTimeout(u.spielt);
      const lief = !!u.spielt;
      u.spielt = 0;
      return lief;
    }
    function spiele(an = !u.spielt) {
      halt();
      if (an) {
        const n = probe().tage.length;
        if (!u.tag) safe(hin);
        if (u.tag >= n) u.tag = 0;
        const weiter = () => {
          if (!U.an || U.seite !== 'urlaub') return halt();
          zeigTag(u.tag + 1);
          u.spielt = u.tag < n ? setTimeout(weiter, n > 25 ? 220 : 320) : 0;
          if (!u.spielt) H.neu();
        };
        u.spielt = setTimeout(weiter, 30);
      }
      H.neu();
      return !!u.spielt;
    }
    function aus() {
      halt();
      u.tag = 0;
      uhrZurueck();
      safe(() => GGPFBILD.weg());
    }

    // ---------------- „Zuschauen“: the clock goes to where a device begins, the camera to it; whoever leaves the page has his own hour back ----------------
    const Z = { alt: null, id: 0 };
    // minutes from now until it begins by its week (0: it is at it), null: not in this season
    function beginnt(E) {
      if (!E || E.immer || E.ruht) return null;
      const h = PFPLAN.quelle.jetzt().stunde,
        wt = PFPLAN.tag().wt;
      for (let d = 0; d < 8; d++) {
        const t = E.tage[(wt + d) % 7];
        if (!t) continue;
        if (d === 0 && h >= t[0] && h < t[1] - 0.5) return 0;
        if (d * 24 + t[0] > h) return Math.round((d * 24 + t[0] - h) * 60) + 1;
      }
      return null;
    }
    // (a clock at a tap and a drip line work without anything to be seen)
    const STILL = new Set(['tropfrohr', 'fuehlermast', ...PFPLAN.UHR]);
    // of these things of the draft the first one that can be watched
    const schaubar = ids => {
      const W = safe(() => PFPLAN.woche(PFPLAN.tag().m), []) || [],
        L = (U.E.geraete || []).filter(e => ids.includes(e.id) && !STILL.has(e.key) && laeuft(e)[0] !== 'bad');
      const e = L.find(q => beginnt(W.find(w => w.id === q.id)) !== null);
      return e ? e.id : 0;
    };
    function uhrZurueck() {
      if (Z.alt === null) return;
      CLOCK.t = Z.alt;
      Z.alt = null;
      Z.id = 0;
      safe(() => CLOCK.ui());
    }
    window.addEventListener('pagehide', uhrZurueck);
    // the camera goes to it. A mower has left its station by then: as soon as ROBLEBEN has put it on the lawn (the next frame, or when its lanes are
    // reckoned) the camera looks at it there, until then at its station
    function hinZu(id, seit = performance.now(), dort = false) {
      const M = safe(() => window.ROBLEBEN.S.maeher[id], null),
        t = performance.now() - seit;
      if (Z.id !== id) return;
      if (M && M.tut === 'maehen') {
        safe(() => H.zeigOrt([M.x, M.y]));
        return;
      }
      if (!dort && (!M || t > 500)) {
        safe(() => H.zeig([id]));
        dort = true;
      }
      if (M && t < 5000) setTimeout(() => hinZu(id, seit, dort), 150);
    }
    function schau(id) {
      if (Z.id === id) {
        uhrZurueck();
        H.neu();
        return false;
      }
      const war = Z.alt;
      if (war !== null) CLOCK.t = war; // (from one to the next: always from one's own hour)
      const min = beginnt(PFPLAN.woche(PFPLAN.tag().m).find(q => q.id === id)),
        F = window.GG;
      if (min === null) return false;
      if (Z.alt === null) Z.alt = CLOCK.t;
      Z.id = id;
      CLOCK.t += min;
      safe(() => CLOCK.ui());
      if (F && F.on && F.ansichtNow && F.ansichtNow() !== 'fuss') hinZu(id);
      H.neu();
      return true;
    }
    const schauKnopf = id =>
      `<button type="button" class="gg-btn sm" data-schau="${id}" aria-pressed="${Z.id === id}">${Z.id === id ? 'Uhr zurückstellen' : 'Zuschauen'}</button>`;

    // ---------------- „Automatik“ ----------------
    // the month the week is shown for: this one, or July while everything rests
    const monat = () => {
      const j = PFPLAN.tag().m;
      return U.auto || (j >= 4 && j <= 10 ? j : 7);
    };
    // does it get what it needs: [level, words, what is missing, what a click would do about it]
    function laeuft(e) {
      const v = versorgung(),
        B = e.R.braucht || [],
        da = v.N && v.N.knoten.get(e.id);
      if (B.includes('strom') && da) {
        if (!v.an(e.id).some(q => ['ac230', 'dc12', 'dc48'].includes(q.netz)))
          return ['bad', 'kein Strom', 'Es fehlt ein Kabel zum Haus oder zum Speicher.', 'leitung'];
        const m = monat(),
          d = v.strom(m);
        if (d < 0.8)
          return [
            'warn',
            'Strom knapp',
            `Im ${VSWETTER.NAME[m - 1]} reicht der Strom nur zu ${Math.round(d * 100)} %.`,
          ];
      }
      if (B.includes('wasser')) {
        if (v.wasser.art === 'keins')
          return ['bad', 'kein Wasser', 'Es fehlt ein Regenspeicher oder eine Pumpe mit Druckkessel.'];
        if (e.key === 'tropfrohr' || e.key === 'mikrosprueher') {
          const H1 = (U.E.geraete || []).filter(q => PFPLAN.UHR.has(q.key));
          if (!H1.length) return ['warn', 'von Hand', 'Ohne Uhr am Hahn muss es jemand aufdrehen.'];
          // (it is as good as its tap)
          if (H1.every(q => laeuft(q)[0] !== 'ok'))
            return ['warn', 'wartet auf die Uhr', 'Es bleibt trocken, solange an der Uhr kein Wasser ankommt.'];
        } else if (da && !v.an(e.id).some(q => q.netz === 'kalt'))
          return ['warn', 'Leitung fehlt', 'Es fehlt die Leitung vom Speicher oder von der Pumpe.', 'leitung'];
        else if (v.wasser.art === 'pumpe' && !v.wasser.druck)
          return [
            'warn',
            'Druck fehlt',
            'Dafür muss die Pumpe unter Druck bleiben. Das macht eine Druckstation, auch wenn keiner da ist.',
            'druck',
          ];
      }
      return ['ok', 'läuft', ''];
    }
    const FIX = {
      leitung: () => 'Leitung legen',
      druck: () => `Druckstation dazu, rund ${H.druckPreis()} €`,
    };
    function streifen(E, S) {
      const x = h => ((h / 168) * 100).toFixed(2);
      let h = '';
      for (let d = 0; d < 7; d++) {
        h += `<i class="n" style="left:${x(d * 24)}%;width:${x(S.auf)}%"></i><i class="n" style="left:${x(d * 24 + S.unter)}%;width:${x(24 - S.unter)}%"></i>`;
        const t = E.immer && !E.ruht ? (E.tut === 'tiere' ? [S.auf + 0.25, S.unter + 0.4] : [11, 18]) : E.tage[d];
        if (t)
          h += `<i class="z${E.tut === 'giessen' ? ' w' : ''}" style="left:${x(d * 24 + t[0])}%;width:${Math.max(0.9, +x(t[1] - t[0])).toFixed(2)}%"></i>`;
      }
      return `<div class="gg-pf-st" aria-hidden="true">${h}</div>`;
    }
    // a drip line by the bed it lies in
    const IM = {
      hochbeet: 'im Hochbeet',
      gemuese: 'im Gemüsebeet',
      'beet-frei': 'im Beet',
      fruehbeet: 'im Frühbeet',
      gewaechshaus: 'im Gewächshaus',
      orangerie: 'in der Orangerie',
    };
    function name(E) {
      if (!/ im Beet$/.test(E.name)) return E.name;
      const it = U.E.items.find(q => q.id === E.id),
        g = U.E.heute && U.E.heute.glasOrt,
        nah = q => it && Math.hypot(q.x - it.x, q.y - it.y) < 1.5,
        b = it && U.E.items.find(q => q !== it && IM[q.typ] && nah(q));
      return E.name.replace('im Beet', b ? IM[b.typ] : g && nah(g) ? 'im Gewächshaus' : 'im Beet');
    }
    // the lawn a mower really reaches from where it stands, once it has been round it (pflege/rob_leben.js)
    function rasen(E) {
      const R = E.key === 'maehroboter' && window.ROBLEBEN && window.ROBLEBEN.gebiet,
        g = R ? safe(() => R(E.id), null) : null;
      return g && g.m2 >= 20 ? ` Von hier erreicht er rund ${PFAUF.zahl(Math.round(g.m2 / 10) * 10)} m² Rasen.` : '';
    }
    function automatik() {
      const L = U.E.geraete || [];
      if (!L.length) {
        const W = (U.L || []).filter(w => !w.an && (w.art === 'technik' || w.id === 'oeffner'));
        return (
          '<div class="gg-pf-z"><b>Noch von Hand</b><span>Im Entwurf arbeitet nichts von selbst.</span></div>' +
          (!U.L
            ? '<p class="gg-leise">Ich suche, was hier helfen würde …</p>'
            : W.length
              ? `<section class="gg-pf-s"><h6>Das passt zu eurem Garten</h6><ul class="gg-pf-wege">${W.map(weg).join('')}</ul></section>`
              : '') +
          '<p class="gg-leise">Weitere Geräte stehen in der Bibliothek unter „Technik“.</p>'
        );
      }
      const jetzt = PFPLAN.tag().m,
        m = monat(),
        W = PFPLAN.woche(m),
        S = PFPLAN.sonne(PFPLAN.tag({ m, d: 15 })),
        st = new Map(L.map(e => [e.id, laeuft(e)])),
        gut = [...st.values()].filter(q => q[0] === 'ok').length,
        nun = PFPLAN.jetzt();
      // today's greenhouse with an opener: no thing of the draft, but it works by itself all the same
      if (getan('oeffner') || (U.gewohnt || []).includes('oeffner'))
        W.push({
          id: 0,
          name: 'Fensteröffner im Gewächshaus',
          tut: 'lueften',
          tage: [],
          immer: true,
          ruht: m < 4 || m > 10,
          satz: 'Eine Wachspatrone drückt das Fenster auf, sobald es warm wird. Ganz ohne Strom.',
        });
      const grob = v => (v < 10 ? Math.round(v) : Math.round(v / 10) * 10),
        auf = k => L.reduce((q, e) => q + (+(typeof e.R[k] === 'function' ? e.R[k](e.o || {}) : e.R[k]) || 0), 0),
        wh = auf('wh'),
        l = auf('liter'),
        brauch = [
          wh >= 1
            ? `${wh < 950 ? `${grob(wh)} Wattstunden` : `${(wh / 1000).toFixed(1).replace('.', ',')} Kilowattstunden`} Strom`
            : '',
          l >= 1 ? `${grob(l)} Liter Wasser` : '',
        ].filter(Boolean),
        // what they take over, their own care taken off: the garden without them beside it
        nimmt =
          PFAUF.rechne(
            Object.assign({}, U.E, { geraete: [], items: U.E.items.filter(it => !L.some(e => e.id === it.id)) })
          ).h - U.R.h,
        wer = L.length === 1 ? 'Ein Helfer' : `${L.length} Helfer`;
      let h =
        `<div class="gg-pf-z"><b>${gut === L.length ? (gut === 1 ? 'Es läuft' : 'Alles läuft') : gut ? `${gut} von ${L.length} ${gut === 1 ? 'läuft' : 'laufen'}` : 'Es fehlt noch etwas'}</b><span>${nimmt >= 0.75 ? `${wer} ${L.length === 1 ? 'nimmt' : 'nehmen'} euch rund ${esc(PFAUF.wort(nimmt))} im Jahr ab${gut < L.length ? ', sobald alles läuft' : ''}` : `${wer} im Entwurf`}</span>${brauch.length ? `<small>An einem Arbeitstag rund ${brauch.join(' und ')}</small>` : ''}</div>` +
        `<div class="gg-pf-kopf"><span class="gg-mono">Eine Woche im ${VSWETTER.NAME[m - 1]}</span>${monate('am', m)}</div>` +
        `<div class="gg-pf-wt" aria-hidden="true">${PFPLAN.WTK.map(t => `<span>${t}</span>`).join('')}</div><ul class="gg-pf-team">`;
      for (const E of W) {
        const [lv, wort, satz, fix] = st.get(E.id) || ['ok', 'läuft', ''],
          J = nun.geraet[E.id];
        h +=
          `<li${E.id ? ` data-ding="${E.id}" role="button" tabindex="0"` : ''}><p><b>${esc(name(E))}</b><span class="gg-chip sm ${lv}">${wort}</span></p>${streifen(E, S)}<p class="s">${esc(satz || E.satz + rasen(E))}</p>` +
          (J && m === jetzt && !satz
            ? `<p class="j">Jetzt: ${esc(J.warum)}${J.naechst && !/^beginnt/.test(J.warum) ? `, ${esc(J.naechst)}` : ''}</p>`
            : '') +
          (!fix && m === jetzt && E.id && schaubar([E.id]) ? schauKnopf(E.id) : '') +
          (fix ? `<button type="button" class="gg-btn sm" data-fix="${fix}:${E.id}">${FIX[fix]()}</button>` : '') +
          '</li>';
      }
      return (
        h +
        '</ul><section class="gg-pf-s"><h6>Daran halten sich alle</h6><ul class="gg-pf-regeln"><li>Gemäht wird nur am Tag. In der Dämmerung und nachts sind Igel unterwegs.</li><li>Nicht im Regen, nicht auf nassem Gras, nicht am Sonntag.</li><li>Gegossen wird früh am Morgen, ein Kreis nach dem anderen. Nach dem Sprenger fährt der Mäher erst ab 14 Uhr.</li><li>Vor dem ersten Frost wird alles geleert, was Wasser führt.</li></ul></section>'
      );
    }

    // ---------------- clicks ----------------
    function klick(hat) {
      let b;
      if ((b = hat('wer'))) {
        u.wer = b.dataset.wer;
        H.neu();
        if (u.tag) zeigTag(u.tag);
        return true;
      }
      if ((b = hat('wochen') || hat('um') || hat('wetter'))) {
        const D = b.dataset,
          war = u.tag;
        if (D.wochen) u.wochen = +D.wochen;
        if (D.um) u.m = +D.um;
        if (D.wetter) u.trocken = D.wetter === 'true';
        halt();
        U.V = null;
        u.tag = war ? probe().tage.length : 0;
        H.neu();
        if (war) zeigTag(u.tag);
        return true;
      }
      if ((b = hat('fix'))) {
        const [was, id] = b.dataset.fix.split(':');
        safe(() => H.fix(was, +id));
        return true;
      }
      if ((b = hat('schau'))) {
        safe(() => schau(+b.dataset.schau));
        return true;
      }
      if ((b = hat('am'))) {
        U.auto = +b.dataset.am;
        H.neu();
        return true;
      }
      return false;
    }
    function tag(v) {
      const lief = halt();
      zeigTag(v);
      if (lief) H.neu();
    }
    return { urlaub, automatik, probe, zeigTag, hin, spiele, aus, klick, tag, laeuft, schaubar, schau, schauKnopf };
  }
  return { neu };
})();
if (typeof window !== 'undefined') window.GGPFSEITEN = GGPFSEITEN;
