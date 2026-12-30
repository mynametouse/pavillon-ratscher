// ===================== V62: Falko's garden without a network (GGOHNENETZ) =====================
// Who plans with the phone in his hand stands in the garden, and there the network is thin. So the garden lies down on the phone: some time after the start, when nothing else is to be done,
// the files this page has used go to the worker beside it (viz3/extra/ohne-netz/dist/sw.js), one small handful after the other, from what the browser has of them already. From then on it opens
// without a network, too, with a network quicker – and a new version is there as before, at once.
//   Only phones and tablets; a laptop asks for nothing of it, tests neither (?ohnenetz=1 does, ?ohnenetz=0 throws all of it away).
//   GGOHNENETZ.S       { darf, da: it opens without a network, lager: this page came from the phone itself, n, von, b: bytes on the phone, laeuft, fehler }
//   GGOHNENETZ.satz()  how far it is, for the window „Auf den Home-Bildschirm“ (gg/gg_handylink.js) – '' where it is not offered      .lege()  now (tests) → promise
import { GERAET } from '../boot/geraet.js';
import { BASE, QS } from '../core/head.js';
import { whenLoaded } from '../core/assets.js';
import { toast } from '../audio/audio.js';
export const GGOHNENETZ = (() => {
  const an = QS.get('ohnenetz'),
    S = {
      // (not in the general planner: its pages are built in another way, and every garden there has its own packet)
      darf:
        !window.GRUNDSTUECK &&
        !BASE &&
        !!window.isSecureContext &&
        !!navigator.serviceWorker &&
        (an === '1' || (GERAET.finger && !navigator.webdriver)),
      da: false,
      lager: false,
      n: 0,
      von: 0,
      b: 0,
      laeuft: false,
      fehler: '',
    },
    // what the next visit may ask for although this one did not (or only a moment later): the parts of the program that come when they are needed, the photos of the ready-made gardens,
    // rain and snow, the timetable of the bus
    MUSTER = '^(lazy/|gaerten/v-|gartenplaner/|natur/|wetter/|laden/|symbol/|werk/|bus/fahrplan|manifest)',
    HAND = 8,
    ruhe = ms => new Promise(f => setTimeout(f, ms));
  let reg = null,
    fertig = new Set(); // the files that are there
  const frag = (was, o = {}) =>
    new Promise((ja, nein) => {
      const w = reg && reg.active;
      if (!w) return nein(new Error('kein Helfer'));
      const k = new MessageChannel(),
        t = setTimeout(() => nein(new Error('keine Antwort: ' + was)), 90000);
      k.port1.onmessage = e => {
        clearTimeout(t);
        if (e.data.fehler) nein(new Error(e.data.fehler));
        else ja(e.data.r);
      };
      w.postMessage({ was, ...o }, [k.port2]);
    });
  // the files this page has asked for so far, the fonts by their address
  function geholt() {
    const o = new URL('./', document.baseURI).href,
      p = new Set(),
      u = new Set();
    for (const e of performance.getEntriesByType('resource'))
      if (/^https:\/\/fonts\./.test(e.name)) u.add(e.name);
      else if (e.name.startsWith(o) && !/[?#]|\.mp4$/.test(e.name)) p.add(decodeURI(e.name.slice(o.length)));
    return { p: [...p], u: [...u] };
  }
  async function lege() {
    if (!S.darf || S.laeuft || S.lager) return S;
    S.laeuft = true;
    S.fehler = '';
    try {
      const q = geholt(),
        P = await frag('kenne', { p: q.p, muster: MUSTER });
      if (!P || !P.length) throw new Error('keine Liste');
      const offen = P.filter(x => !fertig.has(x));
      if (!offen.length && S.da) return S;
      S.von = P.length;
      S.n = P.length - offen.length;
      const gut = new Set(P);
      for (let i = 0; i < offen.length; i += HAND) {
        while (document.hidden) await ruhe(1500); // (a phone in the pocket sleeps)
        const L = offen.slice(i, i + HAND),
          r = await frag('nimm', { p: L });
        if (!r) throw new Error('keine Liste');
        r.fehlt.forEach(x => gut.delete(x));
        S.n += L.length;
        await ruhe(r.neu ? 60 : 5);
      }
      await frag('schriften', { u: q.u }).catch(() => 0);
      const f = await frag('fertig', { p: [...gut] });
      if (!f) throw new Error('unvollständig');
      fertig = gut;
      S.b = f.b;
      // (six seconds and more: a word of that length waits for its turn when another one has the line, core/meldung.js)
      if (!S.da) toast('Der Garten liegt jetzt auf diesem Gerät: Er öffnet sich auch ohne Netz.', 6400);
      S.da = true;
    } catch (e) {
      S.fehler = String((e && e.message) || e);
    } finally {
      S.laeuft = false;
    }
    return S;
  }
  const satz = () =>
    !S.darf || (S.fehler && !S.da) // (no room on the phone, a private window: then nothing is promised)
      ? ''
      : S.da || S.lager
        ? `Er liegt auf diesem Gerät${S.b ? ` (${Math.round(S.b / 1e6)} MB)` : ''} und öffnet sich auch <b>ohne Netz</b>, zum Beispiel draußen im Garten.`
        : S.laeuft && S.von
          ? `Gerade legt er sich auf dieses Gerät (${Math.min(99, Math.round((100 * S.n) / S.von))} %). Danach öffnet er sich auch <b>ohne Netz</b>.`
          : 'Ein paar Minuten nach dem ersten Öffnen liegt er auf diesem Gerät und öffnet sich auch <b>ohne Netz</b>.';
  // did this page come from the phone itself?
  async function woher() {
    const w = await frag('woher');
    if (w.lager && !S.lager)
      toast('Ohne Netz geöffnet: Der Garten kommt von diesem Gerät, und was du planst, bleibt hier.', 6400);
    return Object.assign(S, { da: w.da, lager: w.lager });
  }
  async function los() {
    reg = await navigator.serviceWorker.register('sw.js', { scope: './', updateViaCache: 'none' });
    for (let i = 0; i < 60 && !reg.active; i++) await ruhe(500);
    // (what somebody plans lies in the same place; on the home screen the phone then clears neither away by itself)
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => 0);
    if ((await woher()).lager) return;
    // (once the plants are there: their pictures come after the start. Then what was opened meanwhile, the workshop, the cards of a shelf, comes along)
    for (let i = 0; i < 60 && window.GG && GG.on && !(window.GPLAN && window.GPLAN.ready); i++) await ruhe(1000);
    for (let i = 0, schief = 0; schief < 3; i++) {
      await lege();
      schief = S.fehler ? schief + 1 : 0; // (no room left on the phone, no list on this server: three times, then never mind)
      await ruhe(i ? 150000 : 40000);
    }
  }
  if (S.darf && an === '0')
    navigator.serviceWorker.getRegistrations().then(async L => {
      for (reg of L) if (reg.active && /\/sw\.js$/.test(reg.active.scriptURL)) (await frag('weg').catch(() => 0), await reg.unregister());
    }, () => 0); // prettier-ignore
  else if (S.darf)
    whenLoaded(async () => {
      // (it has been here before: whether there is a network is said at once, the rest has time)
      reg = navigator.serviceWorker.controller && (await navigator.serviceWorker.getRegistration().catch(() => null));
      if (reg) setTimeout(() => woher().catch(() => 0), 2500);
      setTimeout(() => los().catch(e => (S.fehler = String(e))), an === '1' ? 1500 : 20000);
    });
  return { S, satz, lege, geholt, frag };
})();
window.GGOHNENETZ = GGOHNENETZ;
