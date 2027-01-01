// Only in the preview (bauen.py with VORSCHAU: …/pavillon-ratscher/gartenprobe/, for looking at it before the test has its own address): there is no service there, so nothing that is
// answered is kept. This stands in for it in the browser: what is sent counts as arrived, the evaluation shows invented people (beispiel.json) and its buttons work until one reloads.
(() => {
  const echt = window.fetch.bind(window),
    hier = document.currentScript.src.replace(/[^/]*$/, ''),
    gut = (d, status = 200) => new Response(JSON.stringify(d), { status, headers: { 'content-type': 'application/json' } });
  let daten = null;
  // (their days are moved so that the last of them has just been here)
  async function beispiel() {
    if (daten) return daten;
    const d = await (await echt(hier + 'beispiel.json')).json(),
      um = Date.now() - d.jetzt;
    for (const l of d.leute) Object.assign(l, { seit: l.seit + um, zuletzt: l.zuletzt + um });
    for (const q of d.post) q.t += um;
    return (daten = d);
  }
  // the administration, with four invented accounts: its switches work until one reloads (there are no accounts in the preview itself: /api/ich is not answered)
  const TAG = 864e5, jetzt = Date.now(), konto = (id, mail, seit, gaerten, test, rechte = []) => ({ id, mail, seit: jetzt - seit * TAG, zuletzt: jetzt - (seit % 3) * TAG, gaerten, test, rechte }),
    V = {
      funktionen: [
        { id: 'konto', name: 'Konto', was: 'Mit E-Mail und Passwort anmelden, Gärten sichern und auf jedem Gerät weiter planen.', stand: 'test', probe: 'alle', seit: jetzt - 6 * TAG },
        { id: 'mappe', name: 'Gartenplan drucken', was: 'Die Mappe wie vom Gartenbüro: Plan im Maßstab, Bauplan, Bauzeitenplan, Pflanzen je Beet, Einkauf.', stand: 'zusatz', probe: 'alle', seit: jetzt - 2 * TAG },
      ],
      konten: [konto('k1', 'anna.beispiel@example.org', 5, 2, true, [{ funktion: 'mappe', bis: null }]), konto('k2', 'verein-sonnenhang@example.org', 4, 6, true), konto('k3', 'b.muster@example.org', 3, 1, true), konto('k4', 'gast@example.org', 1, 1, false)],
      einstellung: { offen: 'nein', freigabe: 'falko' },
      fassung: { test: 'Vorschau', offen: 'Vorschau' },
      buch: [{ t: jetzt - 2 * TAG, wer: 'falko', was: 'Gartenplan drucken: Für alle → Nur bestimmte Konten' }],
    };
  function verwaltung(q) {
    const f = V.funktionen.find(z => z.id === (q.id || q.funktion)), K = V.konten.filter(k => (q.konto === 'tester' ? k.test : k.id === (q.konto || q.id)));
    if (q.tu === 'funktion') Object.assign(f, { stand: q.stand || f.stand, probe: q.probe || f.probe, seit: Date.now() });
    if (q.tu === 'einstellung') Object.assign(V.einstellung, q.offen ? { offen: q.offen } : { freigabe: q.freigabe });
    if (q.tu === 'recht') for (const k of K) k.rechte = [...k.rechte.filter(r => r.funktion !== q.funktion), ...(q.an ? [{ funktion: q.funktion, bis: null }] : [])];
    if (q.tu === 'konto' && q.was === 'weg') V.konten = V.konten.filter(k => k.id !== q.id);
    if (q.tu) return { ok: true, n: K.length, code: 'NUR-EIN-BEISPIEL' };
    for (const z of V.funktionen) z.haben = V.konten.filter(k => k.rechte.some(r => r.funktion === z.id)).length;
    return { ...V, zahlen: { konten: V.konten.length, tester: V.konten.filter(k => k.test).length, gaerten: V.konten.reduce((s, k) => s + k.gaerten, 0) } };
  }
  async function antwort(was, o) {
    const q = o && o.body ? JSON.parse(o.body) : {};
    if (was === 'verwaltung') return gut(verwaltung(q));
    if (was === 'stand') return gut({ frei: 'ja', eingerichtet: true });
    if (was === 'platz') return gut({ warte: 0 });
    if (was === 'neues') return gut({ themen: [] });
    if (was === 'dinge') return gut({ ok: true, L: [] });
    if (was === 'anmelden' || was === 'passwort') return gut({ ok: true, marke: '0'.repeat(48) });
    if (was === 'auswertung') return gut(await beispiel());
    if (was === 'einstellung') Object.assign((await beispiel()).einstellung, q);
    if (was === 'thema') {
      const d = await beispiel(), t = d.themen.find(z => z.id === q.id);
      if (t) Object.assign(t, q);
      else {
        const id = 1 + Math.max(0, ...d.themen.map(z => z.id));
        d.themen.push({ id, was: '', art: 'bedienung', schwere: 2, notiz: '', ...q });
        for (const [i, nr] of q.dazu || []) d.zu.push({ id: i, nr, thema: id });
      }
    }
    if (was === 'weg') {
      const d = await beispiel(), W = z => !(q.alles || z.id === q.id);
      Object.assign(d, { leute: d.leute.filter(W), post: d.post.filter(W), zu: d.zu.filter(W), ...(q.alles ? { themen: [] } : {}) });
    }
    return gut({ ok: true });
  }
  window.fetch = (u, o) => {
    const m = /(?:^|\/)api\/([a-z]+)(?:\?.*)?$/.exec(typeof u === 'string' ? u : '');
    return m ? antwort(m[1], o) : echt(u, o);
  };
  addEventListener('DOMContentLoaded', () => {
    const b = document.createElement('p');
    b.className = 'vorschau-band';
    b.textContent = document.getElementById('tuer') ? 'Vorschau mit erfundenen Leuten. Jedes Passwort öffnet sie.' : 'Vorschau: Antworten werden noch nicht gespeichert.';
    document.body.append(b);
    // (in the garden the views stand there: said once is enough)
    if (/\/garten(\.html)?$/.test(location.pathname)) setTimeout(() => b.remove(), 9000);
  });
})();
