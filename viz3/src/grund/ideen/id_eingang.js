// ===================== planer: an idea brought on a page before the garden (IDEINGANG) =====================
// The person, 31.12.2026: Pinterest and Instagram belong on the first page, too. A picture is put in there with Ctrl + V, dragged onto the page or chosen from one's files; then the garden it is
// meant for opens, with the window „Ideen“ (ideen.js) and that very picture in it. On the way it waits in this browser (IDLAGER.eingang): no address and no server sees it.
//   const e = IDEINGANG.auf({ basis = '', W = GPFENSTER.auf(), signal })     basis: the way from this page to those of the planner, 'planer/'      signal: ends it
//     e.band()      a strip for somebody who has no garden yet               e.knopf()   the button in the head of „Meine Gärten“
//     e.zeige()     the window that says how                                 e.bringe({ dateien, html, uri, text })   as if it had been put in
// Nobody has a garden yet: the idea can stand in the example, or it waits until one's own is there (weiter.js). One garden: straight into it. Several: which one?
// It needs nothing of „Meine Gärten“ (gaerten.js) and brings its own look, so that any page of ours can have it.
import { GRUND } from '../grund_schema.js';
import { T } from '../grund_text.js';
import { ABLAGE } from '../ablage/ablage.js';
import { RISS } from '../ablage/ablage_riss.js';
import { GPFENSTER } from '../ablage/gaerten_fenster.js';
import { IDLAGER } from './id_lager.js';
import { IDQUELLE } from './id_quelle.js';
export const IDEINGANG = (() => {
  const { E, knopf } = GPFENSTER;
  const STIL = `
.gp-id-band{display:flex;align-items:center;gap:13px;box-sizing:border-box;margin-top:12px;padding:8px 9px 8px 15px;border:1px solid var(--r,#c9cdc1);border-radius:12px;background:var(--f,#f6f7f3)}
.gp-id-band>svg{flex:none;color:var(--a,#9b6a3a)}
.gp-id-band p{flex:1;min-width:0;margin:0;font-size:14.5px;line-height:1.45}
.gp-id-band b{font-weight:600}
.gp-id-band span{color:var(--l,#5f635a)}
.gp-id-band kbd,.gp-id-feld kbd{display:inline-block;padding:0 6px;border:1px solid var(--r,#c9cdc1);border-radius:5px;background:var(--e,#fff);color:var(--et,#23241f);font:500 12px/1.6 var(--f-body,"IBM Plex Sans",system-ui,"Segoe UI",sans-serif)}
.gp-id-t{white-space:nowrap}
.gp-id-knopf{gap:8px}
.gp-id-knopf svg{flex:none;margin-left:-3px;color:var(--a,#9b6a3a)}
.gp-id-feld{display:grid;justify-items:center;gap:13px;padding:26px 20px 24px;border:1.5px dashed var(--l,#5f635a);border-radius:12px;text-align:center}
.gp-id-feld svg{color:var(--a,#9b6a3a)}
.gp-id-feld p{max-width:38ch;font-size:15px;line-height:1.55;text-wrap:balance}
.gp-gaerten dialog .gp-id-klein{padding-top:12px;color:var(--l,#5f635a);font-size:13px}
.gp-id-bild{display:block;max-width:100%;max-height:min(190px,28vh);margin:0 0 13px;border-radius:9px}
.gp-id-bilder{display:flex;gap:6px;height:92px;margin:0 0 13px}.gp-id-bilder img{flex:1 1 0;min-width:0;height:100%;object-fit:cover;border-radius:7px}.gp-id-bilder span{flex:none;align-self:center;padding:0 4px;font-weight:600}
.gp-id-ziel{position:fixed;z-index:60;inset:14px;display:grid;place-items:center;padding:20px;border:2px dashed var(--a,#9b6a3a);border-radius:14px;background:color-mix(in srgb,var(--p,#eceee8) 92%,transparent);color:var(--t,#23241f);font:600 20px/1.3 var(--f-body,"IBM Plex Sans",system-ui,"Segoe UI",sans-serif);text-align:center;pointer-events:none}
@media (max-width:700px){.gp-id-band{flex-wrap:wrap;padding:12px 14px 13px}.gp-id-band p{flex:1 1 200px}.gp-id-band .gp-knopf{flex:1 0 100%;height:42px}.gp-id-feld .gp-knopf{height:42px}}
@media (max-width:560px){.gp-kopf .gp-id-knopf{order:3;flex:1 0 100%;height:42px}}`;
  const ZEICHEN =
    '<g fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><rect x="1.8" y="3" width="9.4" height="10" rx="1.6"/><path d="m2.2 11 2.6-2.8 2 1.9 1.5-1.4 2.6 2.6M13.4 2.4v4M11.4 4.4h4"/></g>';
  const finger = () => matchMedia('(pointer:coarse)').matches,
    mac = /Mac|iPhone|iPad/.test(navigator.platform || ''),
    // „… {t} …“: the two keys that put something in, drawn as keys
    mitTaste = s =>
      s
        .split(/(\{t\})/)
        .map(q => (q === '{t}' ? E('span', { class: 'gp-id-t' }, E('kbd', {}, mac ? '⌘' : T('Strg')), ' + ', E('kbd', {}, 'V')) : q)), // prettier-ignore
    modell = f => /\.(glb|gltf)$/i.test(f.name || '') || /^model\/gltf/.test(f.type || ''), // (a 3D file: id_modell.js)
    brauchbar = f => /^image\//.test(f.type || '') || modell(f),
    // Pinterest, Instagram or a picture. Any other page, and words, belong to where they were put
    unser = d => {
      const q = IDQUELLE.bringt(d);
      return (d.dateien || []).some(brauchbar) || (!!q && (!!q.bild || /^(Pinterest|Instagram)$/.test(IDQUELLE.name(q.link)))); // prettier-ignore
    };

  function auf({ basis = '', W = GPFENSTER.auf(), signal } = {}) {
    if (!document.getElementById('gp-id-eingang-stil'))
      document.head.append(E('style', { id: 'gp-id-eingang-stil' }, STIL));
    let offen = null; // the window of ours that is open
    const fenster = (...was) => {
      if (offen) offen.close();
      const d = (offen = W.fenster(...was));
      d.addEventListener('close', () => offen === d && (offen = null));
      return d;
    };

    // ---------------- into the garden ----------------
    const hin = id => location.assign(`${basis}garten.html?g=${encodeURIComponent(id)}&zeig=idee`);
    async function beispiel() {
      try {
        const p = GRUND.lies(await (await fetch(`${basis}beispiele/eben.json`)).text()).paket,
          id = await ABLAGE.habe(p, true); // (no second one as long as the first is as it was)
        return id || (await ABLAGE.schreib({ ...p, id: ABLAGE.neueId() })).id;
      } catch (e) {
        return null;
      }
    }
    async function bringe(d) {
      const q = IDQUELLE.bringt(d),
        F = (d.dateien || []).filter(brauchbar);
      if (!F.length && !q) return W.melde(T('Darin steckt kein Bild und kein Link.'));
      if (!F.length && !q.bild && q.link.art === 'profil')
        return W.melde(T('Das ist ein Profil. Öffne darin eine Pinnwand und nimm deren Link.'));
      const K = await ABLAGE.liste();
      if (K.length !== 1) return waehle(d, F, K);
      if (offen) offen.close();
      await IDLAGER.eingang(d);
      hin(K[0].id);
    }
    function waehle(d, F, K) {
      // (several photos at once: all of them go along, the first ones are shown)
      const bilder = F.filter(f => !modell(f)),
        adr = bilder.slice(0, 4).map(f => URL.createObjectURL(f)),
        mehr = bilder.length - adr.length,
        viele = bilder.length > 1,
        img =
          adr.length &&
          (viele
            ? E('div', { class: 'gp-id-bilder' }, ...adr.map(src => E('img', { src, alt: '' })), mehr > 0 && E('span', {}, `+${mehr}`)) // prettier-ignore
            : E('img', { class: 'gp-id-bild', src: adr[0], alt: '' })),
        mit = fn => async () => {
          await IDLAGER.eingang(d);
          fn();
        };
      const f = K.length
        ? fenster(
            viele ? T('In welchen Garten sollen die {n} Bilder?', { n: bilder.length }) : T('In welchen Garten soll die Idee?'), // prettier-ignore
            img,
            ...K.slice(0, 12).map(k =>
              E(
                'div',
                { class: 'gp-zeile' },
                E('span', { class: 'gp-plan' }, E('img', { src: RISS.bild(k.bild), alt: '', draggable: 'false' })),
                E('div', {}, E('div', { class: 'gp-name' }, k.name), E('div', { class: 'gp-daten' }, E('span', {}, T('{f} m²', { f: k.flaeche })))), // prettier-ignore
                knopf(T('Hierhin'), { 'data-hin': k.id, 'aria-label': T('In „{name}“', { name: k.name }), onclick: mit(() => hin(k.id)) }) // prettier-ignore
              )
            )
          )
        : fenster(
            viele ? T('Wohin mit den {n} Bildern?', { n: bilder.length }) : T('Wohin mit der Idee?'),
            img,
            E('p', {}, viele ? T('Im Garten macht der Planer aus jedem Bild ein Ding in 3D. Probier es gleich im Beispielgarten aus, oder leg zuerst deinen Garten an, dann warten sie dort auf dich.') : T('Probier sie gleich im Beispielgarten aus. Oder leg zuerst deinen Garten an, dann wartet sie dort auf dich.')), // prettier-ignore
            E(
              'div',
              { class: 'gp-tasten' },
              knopf(T('Meinen Garten anlegen'), { tu: 'ideeneu', onclick: async () => (await IDLAGER.eingang({ ...d, neu: true }), location.assign(basis + 'neu.html')) }), // prettier-ignore
              knopf(T('Im Beispielgarten ausprobieren'), {
                tu: 'ideebeispiel',
                pri: true,
                onclick: mit(async () => {
                  const id = await beispiel();
                  if (id) hin(id);
                  else W.melde(T('Der Beispielgarten ließ sich nicht öffnen. Lade die Seite neu und versuche es noch einmal.')); // prettier-ignore
                }),
              })
            )
          );
      f.addEventListener('close', () => adr.forEach(a => URL.revokeObjectURL(a)));
      f.querySelector('.gp-knopf.pri,[data-hin]').focus();
    }
    function zeige() {
      const wahl = E('input', { type: 'file', multiple: true, accept: finger() ? 'image/*' : 'image/*,.glb,.gltf', hidden: true, onchange: () => wahl.files.length && bringe({ dateien: [...wahl.files] }) }); // prettier-ignore
      fenster(
        T('Idee aus Pinterest, Instagram oder Foto'),
        E(
          'div',
          { class: 'gp-id-feld' },
          GPFENSTER.zeichen(ZEICHEN, 38),
          finger()
            ? E('p', {}, T('Mach Bildschirmfotos von dem, was dir gefällt, und wähl sie hier aus, auch mehrere auf einmal.'))
            : E('p', {}, ...mitTaste(T('Rechtsklick auf das Bild, „Bild kopieren“, dann hier {t}. Oder zieh es aus dem anderen Fenster hierher.'))), // prettier-ignore
          knopf(T('Bild auswählen'), { tu: 'ideebild', pri: true, onclick: () => wahl.click() }),
          wahl
        ),
        E('p', { class: 'gp-id-klein' }, T('Im Garten siehst du, was der Planer darin erkennt, und setzt ein, was dir davon gefällt.')) // prettier-ignore
      );
    }

    // ---------------- put in, dragged over ----------------
    const o = { signal, capture: true };
    addEventListener(
      'paste',
      e => {
        const c = e.clipboardData,
          feld = e.target && e.target.closest && e.target.closest('input,textarea,[contenteditable]');
        if (!c) return;
        const text = c.getData('text/plain'),
          dateien = [...c.files].filter(brauchbar),
          // (what somebody copied off a page may have a picture among its words)
          d = { dateien, html: dateien.length || !text.trim() ? c.getData('text/html') : '', text };
        if ((feld && !dateien.length) || !unser(d)) return;
        e.preventDefault();
        e.stopImmediatePropagation();
        bringe(d);
      },
      o
    );
    // (a drag that began on this page is none; a garden file is for the page below: while it is dragged only its kind is known)
    let innen = false,
      ziel = null;
    addEventListener('dragstart', () => (innen = true), o);
    addEventListener('dragend', () => (innen = false), o);
    const zeigeZiel = an => {
      if (!an) return void (ziel && (ziel.remove(), (ziel = null)));
      if (ziel) return;
      ziel = E('div', { class: 'gp-id-ziel' }, T('Hier loslassen, dann kommt es als Idee in deinen Garten'));
      (offen || document.querySelector('.gp-gaerten') || document.body).append(ziel);
    };
    const kommt = e => {
      const D = !innen && e.dataTransfer,
        arten = D ? [...D.types] : [];
      return arten.includes('Files')
        ? [...D.items].some(i => i.kind === 'file' && /^(image\/|model\/|$)/.test(i.type))
        : arten.includes('text/uri-list') || arten.includes('text/html');
    };
    addEventListener(
      'dragover',
      e => {
        if (!kommt(e)) return;
        e.preventDefault();
        e.stopImmediatePropagation();
        e.dataTransfer.dropEffect = 'copy';
        zeigeZiel(true);
      },
      o
    );
    addEventListener('dragleave', e => !e.relatedTarget && zeigeZiel(false), o);
    addEventListener(
      'drop',
      e => {
        zeigeZiel(false);
        const D = !innen && e.dataTransfer;
        if (!D) return;
        const dateien = [...D.files].filter(brauchbar),
          d = { dateien, html: D.getData('text/html'), uri: D.getData('text/uri-list'), text: D.getData('text/plain') };
        if (D.files.length ? !dateien.length : !IDQUELLE.bringt(d)) return;
        e.preventDefault();
        e.stopImmediatePropagation();
        bringe(d);
      },
      o
    );

    return {
      zeige,
      bringe,
      knopf: () =>
        E(
          'button',
          { type: 'button', class: 'gp-knopf gp-id-knopf', 'data-tu': 'idee', onclick: zeige },
          GPFENSTER.zeichen(ZEICHEN, 18),
          T('Idee aus Pinterest, Instagram, Foto')
        ),
      band: () =>
        E(
          'div',
          { class: 'gp-id-band' },
          GPFENSTER.zeichen(ZEICHEN, 26),
          E('p', {}, E('b', {}, T('Auf Pinterest oder Instagram etwas gesehen?')), ' ', E('span', {}, ...(finger() ? [T('Nimm das Bild mit in deinen Garten.')] : mitTaste(T('Kopiere das Bild und drück hier {t}.'))))), // prettier-ignore
          knopf(T('Idee einfügen'), { tu: 'idee', onclick: zeige })
        ),
    };
  }
  return { auf };
})();
