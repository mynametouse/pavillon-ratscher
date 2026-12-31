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
  async function antwort(was, o) {
    const q = o && o.body ? JSON.parse(o.body) : {};
    if (was === 'stand') return gut({ frei: 'ja', eingerichtet: true });
    if (was === 'platz') return gut({ warte: 0 });
    if (was === 'neues') return gut({ themen: [] });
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
