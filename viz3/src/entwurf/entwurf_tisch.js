// ===================== entwurf 23: the plan somebody works on (ENTTISCH) =====================
// Falko, 28.12.2026, 17:11: „… höchst nutzerfreundlich und einfach zu bedienen und inspirierend … so dass es freude macht …“
// The plan lies on a table: one points at a place and it says its name, takes it and puts it somewhere else, pulls the side of a part, makes it larger or smaller, looks closer with the wheel.
// It knows nothing of drawing gardens: what somebody wants is handed on as a sentence of entwurf_wandel.js, the new garden comes back and grows into the picture.
//   ENTTISCH.neu(el, { T, tu(was), waehle(id | null), punkt([x, y]), hinaus(satz) }) → {
//     zeige(D, { neu, form, sofort })   another garden, or the same one changed     neu: the ids that light up once     form: [breadth, height] of the table it is meant for (a long plot is turned)
//     waehle(id)   .hebe(id)   what is chosen, what is pointed at (also from the list beside the plan)      .ordne()   the table has another size
//     lege(x) / .leg()   something new hangs on the pointer (an id of the offer), or no more      .zeiger(name | '')   the next click shows a place (punkt)      .zeichen   { kueche: [[x, y]] … }
//     warte(an)   the garden is being drawn again: what was moved stays as a shadow        .ende() }
// The drawing itself is a picture (some thousand leaves), only what one can take is drawn over it.
import { ENTBILD } from './entwurf_bild.js';
import { ENTNAMEN } from './entwurf_namen.js';
import { ENTWANDEL } from './entwurf_wandel.js';
export const ENTTISCH = (() => {
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
    r1 = v => Math.round(v * 10) / 10,
    esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]),
    NAH = 9; // no closer than this many times the whole plan
  function neu(el, o) {
    const T = o.T || (s => s),
      doc = el.ownerDocument;
    el.classList.add('et');
    el.innerHTML = `<div class="et-tuch"><div class="et-bilder"></div><svg class="et-namen" aria-hidden="true"></svg></div><svg class="et-lage" aria-hidden="true"></svg><div class="et-leiste" role="toolbar" aria-label="${esc(T('Diesen Platz ändern'))}" hidden></div><p class="et-satz" hidden></p><div class="et-lupe"><button type="button" data-l="+" aria-label="${esc(T('Näher heran'))}" title="${esc(T('Näher heran'))}">+</button><button type="button" data-l="-" aria-label="${esc(T('Weiter weg'))}" title="${esc(T('Weiter weg'))}">−</button><button type="button" data-l="0" title="${esc(T('Den ganzen Plan zeigen'))}">${esc(T('Ganz'))}</button></div>`; // prettier-ignore
    const [tuch, bilder, namen, lage, leiste, satz, lupe] = ['et-tuch', 'et-bilder', 'et-namen', 'et-lage', 'et-leiste', 'et-satz', 'et-lupe'].map(k => el.querySelector('.' + k)); // prettier-ignore
    el.tabIndex = 0;
    el.setAttribute('role', 'group');
    const S = {
      D: null,
      V: { k: 10, x: 0, y: 0 }, // a point of the picture (px, py in metres, y down) lies at x + px·k, y + py·k
      G: null, // the same as the picture was last laid
      ganz: 1, // k when all of it is seen
      R: [0, 0, 1, 1], // the picture's own frame
      quer: false,
      form: null, // breadth and height of the table the plan is meant for
      wahl: null,
      ueber: null,
      neu: [],
      hand: null, // something new that hangs on the pointer
      zieh: null, // what is being pulled: { was: 'platz' | 'seite' | 'tuch', … }
      zeigt: '', // the next click shows a place
      zeichen: {},
      warte: false,
      ort: null, // where the pointer is, in the garden
      url: '',
    };
    // ---------------- from the garden to the table and back ----------------
    const auf = p => (S.quer ? [-p[1], -p[0]] : [p[0], -p[1]]),
      hin = p => (q => [S.V.x + q[0] * S.V.k, S.V.y + q[1] * S.V.k])(auf(p)),
      her = (x, y) => (q => (S.quer ? [-q[1], -q[0]] : [q[0], -q[1]]))([(x - S.V.x) / S.V.k, (y - S.V.y) / S.V.k]),
      maus = e => (b => [e.clientX - b.left, e.clientY - b.top])(el.getBoundingClientRect()),
      groesse = () => [el.clientWidth || 1, el.clientHeight || 1],
      weg = (P, zu = true) => P.map((p, i) => (i ? 'L' : 'M') + hin(p).map(r1).join(' ')).join('') + (zu ? 'Z' : ''),
      umriss = id => (S.D ? ENTWANDEL.umriss(S.D, id) : null),
      pfad = id => (u => (u ? [u.P, ...(u.loecher || [])].map(P => weg(P)).join('') : ''))(umriss(id));

    // ---------------- the picture ----------------
    function passe() {
      const [w, h] = groesse(),
        B = S.D.L.site.boundary.map(auf),
        X = B.map(p => p[0]),
        Y = B.map(p => p[1]),
        [x0, x1, y0, y1] = [Math.min(...X), Math.max(...X), Math.min(...Y), Math.max(...Y)],
        rand = Math.min(26, w * 0.04),
        k = Math.max(0.2, Math.min((w - 2 * rand) / (x1 - x0), (h - 2 * rand) / (y1 - y0)));
      S.ganz = k;
      S.V = { k, x: (w - (x0 + x1) * k) / 2, y: (h - (y0 + y1) * k) / 2 };
    }
    // no farther away than the whole plan, and it does not leave the table
    function halte() {
      const [w, h] = groesse(),
        V = S.V;
      if (V.k <= S.ganz * 1.001) return passe();
      const B = S.D.L.site.boundary.map(auf),
        rand = 60;
      for (const [i, a, l] of [
        [0, 'x', w],
        [1, 'y', h],
      ]) {
        // prettier-ignore
        const Z = B.map(p => p[i] * V.k),
          [von, bis] = [Math.min(...Z), Math.max(...Z)];
        V[a] =
          bis - von < l - 2 * rand ? clamp(V[a], rand - von, l - rand - bis) : clamp(V[a], l - rand - bis, rand - von);
      }
    }
    // the picture at its place: laid anew when it rests, only pushed and stretched while it moves
    let ruhe = 0;
    function lege(gleich) {
      clearTimeout(ruhe);
      const G = S.G,
        V = S.V;
      if (!gleich && G) {
        const z = V.k / G.k;
        tuch.style.transform = `translate(${r1(V.x - G.x * z)}px,${r1(V.y - G.y * z)}px) scale(${z})`;
        ruhe = setTimeout(lege, 140, true);
      } else {
        S.G = { ...V };
        tuch.style.transform = '';
        for (const b of bilder.children) rahme(b);
        schreibe();
      }
      male();
    }
    const rahme = b => {
      const [x, y, w, h] = b.rahmen,
        V = S.V;
      Object.assign(b.style, { left: r1(V.x + x * V.k) + 'px', top: r1(V.y + y * V.k) + 'px', width: r1(w * V.k) + 'px', height: r1(h * V.k) + 'px' }); // prettier-ignore
    };
    async function bild(D, sofort) {
      const [w, h] = groesse(),
        B = D.L.site.boundary,
        [bx, by] = [0, 1].map(i => Math.max(...B.map(p => p[i])) - Math.min(...B.map(p => p[i]))),
        [fw, fh] = S.form || [w, h],
        // (a long plot lies on its side where that shows it larger)
        quer = Math.min(fw / by, fh / bx) > 1.12 * Math.min(fw / bx, fh / by),
        umfeld = clamp(0.5 * Math.max(bx, by), 8, 70),
        svg = ENTBILD.plan(D, { b: 900, namen: false, umfeld, quer, fragment: 'et' + (bild.nr = (bild.nr || 0) + 1), hoehen: true }), // prettier-ignore
        R = /viewBox="([^"]+)"/.exec(svg)[1].split(' ').map(Number),
        b = doc.createElement('img'),
        url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
      b.alt = '';
      b.draggable = false;
      b.src = url;
      b.rahmen = R;
      const nr = bild.nr;
      try {
        await b.decode();
      } catch (_) {
        /* (a browser that cannot say when it is ready shows it when it is) */
      }
      if (nr !== bild.nr || !el.isConnected) return void URL.revokeObjectURL(url);
      const alt = [...bilder.children];
      S.quer = quer;
      S.R = R;
      bilder.append(b);
      const fort = () => alt.forEach(a => (URL.revokeObjectURL(a.src), a.remove()));
      if (!alt.length || sofort) return fort();
      b.classList.add('et-kommt');
      setTimeout(fort, 420);
    }
    // the names, as large on the screen at every distance; five metres and where north is
    function schreibe() {
      const D = S.D,
        [w, h] = groesse(),
        V = S.V;
      if (!D) return;
      namen.setAttribute('viewBox', `0 0 ${w} ${h}`);
      const px = clamp(w / 62, 10.5, 12.5),
        gr = px / V.k,
        rand = 3 / V.k,
        rahmen = [(0 - V.x) / V.k + rand, (w - V.x) / V.k - rand, -(h - V.y) / V.k + rand, V.y / V.k - rand],
        viel = V.k > S.ganz * 1.7,
        L = ENTNAMEN.setze(D, { gr, rahmen, quer: S.quer, zeichen: S.zeichen, beetnamen: viel });
      let s = '';
      for (const P of Object.values(S.zeichen)) for (const p of P || []) s += (q => `<circle cx="${r1(q[0])}" cy="${r1(q[1])}" r="6" class="et-mal"/>`)(hin(p)); // prettier-ignore
      for (const q of L) s += `<text x="${r1(V.x + q.x * V.k)}" y="${r1(V.y - q.y * V.k)}" font-size="${r1(px * q.k)}"${q.was ? ` data-was="${esc(q.was)}"` : ''}>${esc(q.t)}</text>`; // prettier-ignore
      const m = [5, 10, 20, 50].find(v => v * V.k > 44) || 50,
        b = m * V.k,
        n = S.quer ? 'rotate(-90)' : '';
      s += `<g class="et-mass" transform="translate(14 ${h - 14})"><path d="M0 -4V0H${r1(b)}V-4"/><text x="${r1(b / 2)}" y="-6">${m} m</text></g><g class="et-nord" transform="translate(24 26) ${n}"><path d="M0 11V-9M-4 -3L0 -9L4 -3"/></g><text class="et-n" x="${S.quer ? 6 : 24}" y="${S.quer ? 30 : 13}">N</text>`; // prettier-ignore
      namen.innerHTML = s;
    }

    // ---------------- what one can take ----------------
    const kann = id => (S.D && id && (ENTWANDEL.platz(S.D, id) || {}).kann) || {};
    function male() {
      const D = S.D;
      if (!D) return;
      const [w, h] = groesse(),
        Z = S.zieh,
        da = id => id && ENTWANDEL.platz(D, id);
      lage.setAttribute('viewBox', `0 0 ${w} ${h}`);
      let s = '';
      const aus = [S.ueber && S.ueber !== S.wahl && da(S.ueber) ? `<path class="et-ueber" d="${pfad(S.ueber)}"/>` : '', S.wahl && da(S.wahl) ? `<path class="et-wahl${S.warte ? ' wartet' : ''}" d="${pfad(S.wahl)}"/>` : '']; // prettier-ignore
      if (!(Z && Z.was === 'seite')) s += aus.join('');
      for (const id of S.neu) if (da(id)) s += `<path class="et-neu" d="${pfad(id)}"/>`;
      if (Z && Z.was === 'seite' && Z.P) s += `<path class="et-schatten" d="${[Z.P, ...(Z.loecher || [])].map(P => weg(P)).join('')}"/>`; // prettier-ignore
      const wer = S.hand || (Z && Z.was === 'platz' && Z.id);
      if (wer && S.ort) {
        const P = ENTWANDEL.figur(D, wer, S.ort);
        // (a part of the plot, or something that becomes one: the part it would change places with)
        if (P) s += `<path class="et-schatten${S.nein ? ' nein' : ''}" d="${weg(P)}"/>`;
        else if (S.ziel) s += `<path class="et-schatten" d="${pfad(S.ziel)}"/>`;
      }
      if (S.wahl && !Z && !S.warte && !S.hand)
        for (const g of griffe()) {
          const p = hin(g.m),
            q = hin([g.m[0] + g.ri[0], g.m[1] + g.ri[1]]),
            a = (Math.atan2(q[1] - p[1], q[0] - p[0]) * 180) / Math.PI;
          s += `<g class="et-griff" data-seite="${g.seite}" transform="translate(${r1(p[0])} ${r1(p[1])}) rotate(${r1(a)})"><circle r="11"/><path d="M-6 0H6M-3 -3L-6 0L-3 3M3 -3L6 0L3 3"/></g>`; // prettier-ignore
        }
      lage.innerHTML = s;
      stelleLeiste();
    }
    const griffe = () => (S.D && S.wahl && kann(S.wahl).rand !== false ? ENTWANDEL.griffe(S.D, S.wahl) : []);
    // the four words beside the chosen place
    function stelleLeiste() {
      const p = S.wahl && !S.zieh && !S.hand && !S.zeigt && S.D && ENTWANDEL.platz(S.D, S.wahl);
      leiste.hidden = !p || S.warte;
      if (leiste.hidden) return;
      const k = p.kann,
        knopf = (was, name, an, w) => (an ? `<button type="button" data-l="${was}">${esc(T(name))}</button>` : w ? `<button type="button" disabled>${esc(T(name))}</button>` : ''), // prettier-ignore
        h = knopf('kleiner', 'Kleiner', k.kleiner, k.groesser) + knopf('groesser', 'Größer', k.groesser, k.kleiner) + knopf('anders', 'Anders', k.anders) + knopf('weg', 'Entfernen', k.weg); // prettier-ignore
      if (leiste.sagt !== h) leiste.innerHTML = leiste.sagt = h;
      leiste.hidden = !h;
      if (!h) return;
      const [w, hh] = groesse(),
        u = umriss(S.wahl),
        Q = u ? u.P.map(hin) : [hin(p.m)],
        [x0, x1, y0, y1] = [Math.min(...Q.map(q => q[0])), Math.max(...Q.map(q => q[0])), Math.min(...Q.map(q => q[1])), Math.max(...Q.map(q => q[1]))], // prettier-ignore
        [bw, bh] = [leiste.offsetWidth, leiste.offsetHeight],
        ueber = y0 - bh - 10;
      // above it, below it, or (a very large one) at its upper edge inside
      leiste.style.left = r1(clamp((x0 + x1) / 2 - bw / 2, 8, w - bw - 8)) + 'px';
      leiste.style.top =
        r1(ueber > 8 ? ueber : y1 + 10 + bh < hh - 8 ? y1 + 10 : clamp(y0 + 12, 8, hh - bh - 8)) + 'px';
    }
    function sage(t, art = '') {
      satz.hidden = !t;
      if (!t) return;
      satz.textContent = t;
      satz.className = 'et-satz ' + art;
    }

    // ---------------- the hand ----------------
    const ruecke = (x, y, z) => {
      const k = clamp(S.V.k * z, S.ganz, S.ganz * NAH),
        q = k / S.V.k;
      S.V = { k, x: x - (x - S.V.x) * q, y: y - (y - S.V.y) * q };
      halte();
      lege();
    };
    const zeigtAuf = p => (S.D ? (ENTWANDEL.bei(S.D, p) || {}).id || null : null);
    function zeiger(e) {
      if (!S.D) return;
      const [x, y] = maus(e);
      S.ort = her(x, y);
      if (S.hand) {
        const [w, h] = groesse(),
          drin = x > 0 && y > 0 && x < w && y < h;
        S.nein = drin ? ENTWANDEL.darf(S.D, S.hand, S.ort) : T('Zieh es auf den Plan.');
        S.ziel = zeigtAuf(S.ort);
        sage(S.nein || T('Hier loslassen.'), S.nein ? 'nein' : 'ja');
        return male();
      }
      const Z = S.zieh;
      if (!Z) {
        const id = S.zeigt || e.target.closest('.et-leiste,.et-lupe') ? null : zeigtAuf(S.ort);
        if (id !== S.ueber) {
          S.ueber = id;
          el.classList.toggle('kann', !!id);
          if (o.hinaus) o.hinaus(id);
          male();
        }
        return;
      }
      if (!Z.los) {
        if (Math.hypot(x - Z.x, y - Z.y) < 5) return;
        Z.los = true;
        el.classList.add('zieht');
        if (Z.was === 'platz' && S.wahl !== Z.id) o.waehle(Z.id);
      }
      if (Z.was === 'tuch') {
        S.V = { k: S.V.k, x: Z.V.x + x - Z.x, y: Z.V.y + y - Z.y };
        halte();
        return lege();
      }
      if (Z.was === 'platz') {
        // (it keeps its place in the hand: what one took at its edge does not jump under the pointer)
        S.ort = [S.ort[0] - Z.ab[0], S.ort[1] - Z.ab[1]];
        const auf = Z.teil ? zeigtTeil(her(x, y)) : null;
        S.ziel = auf && auf !== Z.id ? auf : null;
        S.nein = Z.teil ? (S.ziel ? '' : ENTWANDEL.darf(S.D, Z.id, her(x, y)) || T('Zieh es auf den Bereich, mit dem es tauschen soll.')) : ENTWANDEL.darf(S.D, Z.id, S.ort); // prettier-ignore
        sage(S.nein || (S.ziel ? T('Tauscht mit „{name}“.', { name: T(ENTWANDEL.platz(S.D, S.ziel).name) }) : ''), S.nein ? 'nein' : 'ja'); // prettier-ignore
        return male();
      }
      // a side: as far as the pointer went along its direction
      const p = her(x, y),
        d = (p[0] - Z.ort[0]) * Z.g.ri[0] + (p[1] - Z.ort[1]) * Z.g.ri[1],
        v = ENTWANDEL.vorschau(S.D, S.wahl, Z.g.seite, d);
      if (v.P) Object.assign(Z, { d, P: v.P, loecher: v.loecher });
      sage(v.satz, 'nein');
      male();
    }
    // (over the ground of a part lie its own places: the part itself is meant)
    const zeigtTeil = p => {
      const nr = S.D.bereiche ? S.D.L.R.zelle(...S.D.L.R.lok(p[0], p[1])) : -1,
        z = nr >= 0 ? S.D.bereiche.nr[nr] : 0;
      return z && ENTWANDEL.platz(S.D, 'z' + z) ? 'z' + z : null;
    };
    function druck(e) {
      if (e.button || !S.D || S.warte || e.target.closest('.et-leiste,.et-lupe')) return;
      const [x, y] = maus(e),
        p = her(x, y);
      if (S.zeigt) return;
      const g = e.target.closest('.et-griff'),
        id = zeigtAuf(p),
        q = id && ENTWANDEL.platz(S.D, id),
        teil = q && q.art === 'teil',
        // (a part is large: it is taken only when it is the chosen one, else one pushes the plan)
        fass = q && q.kann.schieben && (!teil || S.wahl === id);
      S.zieh = g
        ? { was: 'seite', x, y, ort: p, g: griffe().find(k => String(k.seite) === g.dataset.seite), d: 0 }
        : fass
          ? { was: 'platz', x, y, id, teil, ab: [p[0] - q.m[0], p[1] - q.m[1]] }
          : { was: 'tuch', x, y, V: { ...S.V } };
      S.zieh.klick = id;
      el.setPointerCapture && el.setPointerCapture(e.pointerId);
    }
    function los(e) {
      const Z = S.zieh;
      if (S.hand) return void ablegen(e);
      S.zieh = null;
      el.classList.remove('zieht');
      if (!Z) return;
      const [nein, ziel] = [S.nein, S.ziel];
      S.nein = S.ziel = null;
      if (!Z.los) {
        sage('');
        return void o.waehle(Z.was === 'seite' ? S.wahl : Z.klick);
      }
      if (Z.was === 'tuch') return void male();
      if (Z.was === 'seite') {
        sage('');
        if (Math.abs(Z.d) > 0.4) o.tu({ tu: 'rand', id: S.wahl, seite: Z.g.seite, d: Z.d });
        return void male();
      }
      if (nein) {
        // (it goes back, and the sentence stays for a moment)
        setTimeout(() => S.zieh || S.hand || sage(''), 2600);
        return void male();
      }
      sage('');
      if (Z.teil) o.tu({ tu: 'tausche', id: Z.id, mit: ziel });
      else o.tu({ tu: 'schiebe', id: Z.id, nach: S.ort });
      male();
    }
    function ablegen(e) {
      const [x, y] = maus(e),
        [w, h] = groesse(),
        X = S.hand,
        drin = x > 0 && y > 0 && x < w && y < h,
        nein = S.nein;
      leg();
      if (!drin || nein)
        return void (drin && (sage(nein, 'nein'), setTimeout(() => S.zieh || S.hand || sage(''), 2600)));
      o.tu({ tu: 'dazu', neu: X, ort: her(x, y) });
    }
    function klick(e) {
      const b = e.target.closest('[data-l]');
      if (b) {
        const w = b.dataset.l,
          [bw, h] = groesse();
        if (w === '0') return (passe(), lege(true));
        if (w === '+' || w === '-') return ruecke(bw / 2, h / 2, w === '+' ? 1.5 : 1 / 1.5);
        return tuKnopf(w);
      }
      if (S.zeigt && S.D) {
        const p = her(...maus(e)).map(r1);
        o.punkt(p);
      }
    }
    const tuKnopf = w =>
      o.tu(w === 'kleiner' ? { tu: 'groesse', id: S.wahl, mal: 1 / 1.3 } : w === 'groesser' ? { tu: 'groesse', id: S.wahl, mal: 1.3 } : { tu: w, id: S.wahl }); // prettier-ignore
    // the keyboard: arrows move what is chosen (a step at a time, they are counted together), + and − its size, Entf takes it out
    let schritt = null;
    function taste(e) {
      if (!S.D || S.warte || e.target.closest('.et-leiste,.et-lupe,input,textarea')) return;
      const p = S.wahl && ENTWANDEL.platz(S.D, S.wahl),
        r = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
      if (p && r && p.kann.schieben && p.art !== 'teil') {
        e.preventDefault();
        const q = schritt || { m: [...p.m], id: p.id },
          d = her(S.V.x + r[0] * 0.5 * S.V.k, S.V.y + r[1] * 0.5 * S.V.k);
        clearTimeout(q.uhr);
        q.m = [q.m[0] + d[0], q.m[1] + d[1]];
        S.ort = q.m;
        S.nein = ENTWANDEL.darf(S.D, q.id, q.m);
        S.zieh = { was: 'platz', id: q.id, los: true, ab: [0, 0] };
        sage(S.nein || '', 'nein');
        male();
        q.uhr = setTimeout(() => {
          const nein = S.nein;
          schritt = S.zieh = S.nein = null;
          if (nein) return void (male(), setTimeout(sage, 2200, ''));
          o.tu({ tu: 'schiebe', id: q.id, nach: q.m });
        }, 520);
        schritt = q;
      } else if (p && (e.key === '+' || e.key === '-') && p.kann[e.key === '+' ? 'groesser' : 'kleiner'])
        tuKnopf(e.key === '+' ? 'groesser' : 'kleiner'); // prettier-ignore
      else if (p && (e.key === 'Delete' || e.key === 'Backspace') && p.kann.weg) (e.preventDefault(), tuKnopf('weg'));
    }
    const rad = e => {
      if (!S.D) return;
      e.preventDefault();
      const [x, y] = maus(e);
      ruecke(x, y, Math.exp(-clamp(e.deltaY * (e.deltaMode ? 16 : 1), -120, 120) * 0.0022));
    };
    el.addEventListener('pointermove', zeiger);
    el.addEventListener('pointerdown', druck);
    el.addEventListener('pointerup', los);
    el.addEventListener('pointercancel', () => ((S.zieh = null), sage(''), male()));
    el.addEventListener(
      'pointerleave',
      () => S.zieh || S.hand || ((S.ueber = null), o.hinaus && o.hinaus(null), male())
    );
    el.addEventListener('click', klick);
    el.addEventListener('keydown', taste);
    el.addEventListener('wheel', rad, { passive: false });
    // something new is pulled in from beside the plan: the pointer is followed everywhere
    const fern = e => S.hand && zeiger(e),
      fernLos = e => S.hand && los(e);
    doc.addEventListener('pointermove', fern);
    doc.addEventListener('pointerup', fernLos);
    function leg() {
      S.hand = S.nein = S.ziel = null;
      el.classList.remove('nimmt');
      sage('');
      male();
    }
    let glimm = 0;
    return {
      S,
      hin, // (tests: where a place lies on the screen)
      her,
      async zeige(D, q = {}) {
        const alt = S.D;
        if (q.form) S.form = q.form;
        const quer = S.quer;
        await bild(D, q.sofort);
        if (!el.isConnected) return;
        S.D = D;
        S.warte = false;
        el.classList.remove('wartet');
        S.neu = q.neu || [];
        clearTimeout(glimm);
        if (S.neu.length) glimm = setTimeout(() => ((S.neu = []), male()), 2600);
        if (!alt || alt.L.site.boundary !== D.L.site.boundary || quer !== S.quer) passe();
        lege(true);
      },
      waehle(id) {
        S.wahl = id;
        if (id) S.neu = [];
        for (const t of namen.querySelectorAll('[data-was]')) t.classList.toggle('wahl', t.dataset.was === id);
        male();
      },
      hebe(id) {
        if (S.ueber === id) return;
        S.ueber = id;
        male();
      },
      ordne() {
        if (!S.D) return;
        const war = S.V.k / S.ganz;
        passe();
        if (war > 1.02) halte();
        lege(true);
      },
      lege(x) {
        S.hand = x;
        S.ueber = null;
        el.classList.add('nimmt');
        male();
      },
      leg,
      zeiger(name) {
        S.zeigt = name;
        el.classList.toggle('zeigt', !!name);
        sage(name ? T('Klick auf die Stelle im Plan.') : '', 'ja');
        male();
      },
      zeichen(Z) {
        S.zeichen = Z || {};
        schreibe();
      },
      warte(an) {
        S.warte = an;
        el.classList.toggle('wartet', an);
        male();
      },
      sage,
      ende() {
        clearTimeout(ruhe);
        clearTimeout(glimm);
        doc.removeEventListener('pointermove', fern);
        doc.removeEventListener('pointerup', fernLos);
        for (const b of bilder.children) URL.revokeObjectURL(b.src);
      },
    };
  }
  return { neu };
})();
