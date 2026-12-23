// v25-haerte: starts the built model in node on the stand-in for the page (seite.mjs) – about twenty seconds of computing instead of minutes in a browser
// without a graphics card – and hands back what a test needs.
//   import { starte } from './lauf.mjs';
//   const T = await starte({ dist, suche: '?modus=garten&gg=1&bauphase=0' });   // T.E(js): evaluated in the page, T.schritt(n, dt): GAME.step
// PAV_DIST: the folder of the build (default viz3/dist), PAV_SEITE: the page whose shell and manifests are used (default <dist>/index.html)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { baue, parse, FEHLT, GELADEN, HOERER, FEHLER, GESAGT, melde, Ereignis } from './seite.mjs';
const HIER = path.dirname(fileURLToPath(import.meta.url));

// what the console was told: { art: 'error' | 'warn', t }
export const KONSOLE = [];
const wort = a =>
  a
    .map(x =>
      x instanceof Error
        ? x.stack || String(x)
        : typeof x === 'object' && x
          ? (() => {
              try {
                return JSON.stringify(x).slice(0, 300);
              } catch (e) {
                return Object.prototype.toString.call(x);
              }
            })()
          : String(x)
    )
    .join(' ');

export async function starte({
  dist,
  seite,
  app,
  suche = '',
  speicher = {},
  warte = 600,
  laut = false,
  uhr = '',
} = {}) {
  // a slow or busy machine: the page's clock counts the computing, not the waiting (a click is not „too long“ because others are at work)
  if (uhr === 'rechenzeit') {
    const c0 = process.cpuUsage(),
      jetzt = () => {
        const c = process.cpuUsage(c0);
        return (c.user + c.system) / 1000;
      };
    Object.defineProperty(performance, 'now', { value: jetzt, configurable: true, writable: true });
  }
  dist = path.resolve(dist || process.env.PAV_DIST || path.join(HIER, '../../dist'));
  seite = seite || process.env.PAV_SEITE || path.join(dist, 'index.html');
  app = app || process.env.PAV_APP || path.join(dist, 'app.js');
  // (files a branch does not have at hand: further folders, separated by a colon)
  const P = baue({ dist: [dist, ...(process.env.PAV_MEHR || '').split(':').filter(Boolean)], suche, speicher });
  const html = fs.readFileSync(seite, 'utf8'),
    s0 = html.indexOf('window.SITE='),
    s1 = html.indexOf('</script>', s0),
    b0 = html.indexOf('<body'),
    kopf = html.lastIndexOf('<script>', s0);
  if (s0 < 0 || b0 < 0) throw new Error('Die Seite ' + seite + ' sieht anders aus als erwartet');
  parse(html.slice(html.indexOf('>', b0) + 1, kopf), P.DOK.body);
  (0, eval)(html.slice(s0, s1));
  window.OFFLINE = false;
  window.PAV_T0 = performance.now();
  const alt = {};
  for (const k of ['error', 'warn']) {
    alt[k] = console[k].bind(console);
    console[k] = (...a) => {
      KONSOLE.push({ art: k, t: wort(a).slice(0, 1500) });
      if (laut) alt[k](wort(a).slice(0, 300));
    };
  }
  process.on('unhandledRejection', e => melde('Versprechen', e));
  process.on('uncaughtException', e => melde('Zeitgeber', e));
  const t0 = Date.now();
  // (dist/app.js is an ES module without the ending that says so)
  const mjs = path.join(process.env.TMPDIR || '/tmp', `pav_app_${process.pid}.mjs`);
  fs.copyFileSync(app, mjs);
  try {
    await import(pathToFileURL(mjs).href);
  } finally {
    fs.unlinkSync(mjs);
  }
  const t1 = Date.now();
  while (!(window.GAME && window.GAME.loaded && window.GAME.loaded())) {
    if (Date.now() - t0 > warte * 1000)
      throw new Error('nach ' + warte + ' s nicht geladen; ' + FEHLER.slice(0, 3).join(' || '));
    await new Promise(r => setTimeout(r, 100));
  }
  await new Promise(r => setTimeout(r, 300));
  window.FREEZE = true;
  window.NACHBAU = true;
  return {
    ...P,
    zeit: { module: t1 - t0, fertig: Date.now() - t0 },
    FEHLT,
    GELADEN,
    HOERER,
    FEHLER,
    GESAGT,
    KONSOLE,
    Ereignis,
    alt,
    E: js => (0, eval)(js),
    // the world n steps on, as the browser tests do it with the frame loop stopped
    schritt(n = 1, dt = 0.05) {
      for (let i = 0; i < n; i++) window.GAME.step(dt);
    },
    ruhe: (ms = 20) => new Promise(r => setTimeout(r, ms)),
    klick(sel, wo = P.DOK) {
      const e = typeof sel === 'string' ? wo.querySelector(sel) : sel;
      if (!e) return false;
      e.click();
      return true;
    },
    taste(key, o = {}) {
      const an = P.DOK.activeElement || P.DOK.body;
      for (const t of ['keydown', 'keyup'])
        an.dispatchEvent(
          new Ereignis(t, {
            key,
            code: key.length === 1 ? 'Key' + key.toUpperCase() : key,
            bubbles: true,
            repeat: false,
            ...o,
          })
        );
    },
  };
}
// alone: node viz3/test/nachbau/lauf.mjs – does it start, and how long does it take
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const T = await starte({ suche: process.argv[2] || '?modus=garten&gg=1&bauphase=0' });
  console.log('gestartet', JSON.stringify(T.zeit), 'Speicher', Math.round(process.memoryUsage().rss / 1e6), 'MB');
  console.log('GG', T.E('!!window.GG && GG.on'), 'Regale', T.E('window.GG ? GG.regale.length : 0'));
  console.log('Fehler', FEHLER.length, FEHLER.slice(0, 10).join('\n').slice(0, 3000));
  console.log(
    'Konsole',
    KONSOLE.length,
    KONSOLE.slice(0, 20)
      .map(e => e.art + ' ' + e.t.slice(0, 300))
      .join('\n')
  );
  console.log('fehlt', FEHLT.size, [...FEHLT.keys()].slice(0, 30).join(' '));
  process.exit(0);
}
