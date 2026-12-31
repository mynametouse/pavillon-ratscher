// What a tester's browser has to say goes through here (docs/planer/erprobung.md): kept in the browser until the service has it, so that nothing gets lost on a bad connection, and sent
// again until it is there. Pure but for what is handed in, for the tests (viz3/test/unit/planer_erprobung.test.mjs).
//   const P = POST.mach({ lager: localStorage, holen: fetch, jetzt: Date.now, spaeter: setTimeout })
//   P.wer(von, garten)  takes part from now on      P.da() → { id, von, garten, seit, … } | null      P.merk({ … }) what the page itself wants to keep
//   P.sag(art, d)       one entry                   P.schick() → tries at once              P.offen() how many still wait
//   P.weg()             everything of mine is deleted, there and here → true | false
// saeubere(text): no place on earth leaves the browser in a line of error: coordinates and what stands behind ? or # of an address are taken out
export const NAME = 'erprobung-v1';
const HOECHSTENS = 400; // entries that wait
export const saeubere = (s, lang = 400) =>
  String(s == null ? '' : s)
    .replace(/(https?:\/\/[^\s?#"')]+)[?#][^\s"')]*/g, '$1')
    // (tiles carry the place in their path: …/18/137512/86210)
    .replace(/\/\d{1,2}\/\d{3,}\/\d{3,}/g, '/…')
    .replace(/-?\d{1,3}\.\d{3,}/g, '…')
    .replace(/#garten=\S+/g, '#…')
    .slice(0, lang);
export const POST = {
  mach({ lager, holen, jetzt = Date.now, spaeter = setTimeout, zufall } = {}) {
    let S = null,
      laeuft = false,
      uhr = 0,
      pause = 4000,
      halt = false; // (no room in the store: kept in memory for this page)
    const lies = () => {
        if (halt) return S;
        try {
          S = JSON.parse(lager.getItem(NAME) || 'null');
        } catch (e) {
          // (no store at all: what is in memory counts)
        }
        return S && S.v === 1 ? S : (S = null);
      },
      schreib = () => {
        if (halt) return;
        try {
          lager.setItem(NAME, JSON.stringify(S));
        } catch (e) {
          // full: pictures go first, they are what is big
          for (const q of S.post) if (q.d && q.d.bild) q.d.bild = '';
          try {
            lager.setItem(NAME, JSON.stringify(S));
          } catch (e2) {
            halt = true;
          }
        }
      },
      neueId = () => {
        const u = new Uint8Array(12);
        (zufall || (a => crypto.getRandomValues(a)))(u);
        return [...u].map(z => z.toString(16).padStart(2, '0')).join('');
      };
    function bald(ms = pause) {
      if (uhr) return;
      uhr = spaeter(() => ((uhr = 0), schick()), ms);
    }
    async function schick() {
      if (laeuft || !lies() || !S.post.length) return;
      laeuft = true;
      // (one picture at a time, the rest in bundles)
      const L = [];
      let n = 0;
      for (const q of S.post) {
        const g = JSON.stringify(q).length;
        if (L.length && (n + g > 200e3 || L.length >= 50)) break;
        L.push(q);
        n += g;
      }
      let r = null;
      try {
        r = await holen('/api/post', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id: S.id, von: S.von, L }), keepalive: n < 60e3 });
      } catch (e) {
        // (no connection: later)
      }
      laeuft = false;
      if (!lies()) return;
      if (r && r.status === 410) {
        // the test is over and everything of mine deleted there: nothing goes out any more
        S.post = [];
        S.aus = true;
        schreib();
      } else if (r && (r.ok || r.status === 400 || r.status === 413)) {
        // it is there – or it is never going to be taken: either way it does not wait any longer
        const weg = new Set(L.map(q => q.nr));
        S.post = S.post.filter(q => !weg.has(q.nr));
        schreib();
        pause = 4000;
        if (S.post.length) bald(300);
      } else {
        pause = Math.min(pause * 2, 300e3);
        bald();
      }
    }
    return {
      da: () => lies(),
      wer(von, garten) {
        if (!lies()) S = { v: 1, id: neueId(), von: typeof von === 'string' && /^[a-z0-9-]{1,20}$/.test(von) ? von : 'offen', garten, seit: jetzt(), nr: 0, post: [] };
        schreib();
        return S;
      },
      merk(o) {
        if (!lies()) return;
        Object.assign(S, o);
        schreib();
      },
      sag(art, d = {}) {
        if (!lies() || S.post.length >= HOECHSTENS) return 0;
        S.post.push({ nr: ++S.nr, art, t: jetzt(), d });
        schreib();
        bald(art === 'meldung' || art === 'schluss' || art === 'aufgabe' ? 50 : pause);
        return S.nr;
      },
      schick,
      offen: () => (lies() ? S.post.length : 0),
      async weg() {
        if (!lies()) return true;
        try {
          const r = await holen('/api/ich', { method: 'DELETE', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id: S.id }) });
          if (!r.ok) return false;
        } catch (e) {
          return false;
        }
        S = null;
        try {
          lager.removeItem(NAME);
        } catch (e) {
          // nothing there
        }
        return true;
      },
    };
  },
};
