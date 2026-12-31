// The gardens of an account on several devices (docs/planer/konten.md): what is newer goes where it is missing. Each device keeps working on its own shelf (src/grund/ablage/ablage.js), with
// or without a net; this only compares. Pure but for what it is given, so it runs in node:
//   const A = ABGLEICH.mach({ ablage, dienst, merk, offen, melde })
//     dienst   { liste() → [{ id, v, t, weg }], hole(id) → { v, t, daten } | null, leg(id, auf, t, daten) → { v } | { streit: v }, weg(id, auf) → { v } | { streit: v } }      throws without a net
//     merk     { lies() → { <id>: { v, g } | { v, weg: true } }, schreib(M) }      what this device and the account had in common last: the version there, `geaendert` here
//     offen    () → id | '' the garden somebody is planning in right now: nothing is put under his hands, he is told (melde('neuer', id)). When he goes on planning here all the
//              same, his is the later one
//   await A.gleiche(id?)     → { hoch, runter, weg, streit: [names], neuer: bool }      one round (of this garden only); two at the same time are one after the other
//   await A.nimm(id)         the account's version of this garden, now (also of the open one)
// Nothing is lost: when a garden was changed on two devices, the later one holds and the other becomes one of its earlier states („Frühere Stände“); a garden thrown away on one device
// and changed on another stays.
export const PACK = {
  // text, small: gzip where the browser has it (as text again, the service only passes it on)
  async ein(o) {
    const t = JSON.stringify(o);
    if (!globalThis.CompressionStream) return t;
    const b = new Uint8Array(
      await new Response(new Blob([t]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer()
    );
    let s = '';
    for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192));
    return 'gz:' + btoa(s);
  },
  async aus(t) {
    if (!t.startsWith('gz:')) return JSON.parse(t);
    const b = Uint8Array.from(atob(t.slice(3)), c => c.charCodeAt(0));
    return JSON.parse(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).text());
  },
};
// the way to the service: frage(method, path, body) → { s: status, j: answer } (throws without a net)
export const WEGE = frage => {
  const gut = ({ s, j }) => {
    if (s >= 200 && s < 300) return j;
    throw Object.assign(new Error((j && j.grund) || 'Dienst ' + s), { status: s });
  };
  const oder = r => (r.s === 409 ? { streit: r.j.v } : { v: gut(r).v });
  return {
    liste: async () => gut(await frage('GET', 'garten')).L,
    hole: async id => {
      const r = await frage('GET', 'garten/' + id);
      return r.s === 404 ? null : gut(r);
    },
    leg: async (id, auf, t, daten) => oder(await frage('PUT', 'garten/' + id, { auf, t, daten })),
    weg: async (id, auf) => oder(await frage('DELETE', 'garten/' + id, { auf })),
  };
};
// The program's own room takes a plan only when it is newer than what lies there (src/grund/ablage/raum.js), and there may lie a view or a hint somebody has closed since
const frischer = (p, mein, z = 0) => {
  const da = Math.max(z, (mein && mein.entwurf && mein.entwurf.stand) || 0);
  return p.entwurf && (p.entwurf.stand || 0) <= da ? { ...p, entwurf: { ...p.entwurf, stand: da + 1 } } : p;
};
export const ABGLEICH = (() => {
  function mach({ ablage, dienst, merk, offen = () => '', melde = () => {}, jetzt = Date.now }) {
    const merke = (id, wie) => {
      const M = merk.lies();
      if (wie) M[id] = wie;
      else delete M[id];
      merk.schreib(M);
    };
    const karte = async id => (await ablage.liste()).find(k => k.id === id);
    // the account's version onto this shelf; auf: also under the hands of who is planning in it, because he asked for it (what stood here goes among the earlier states)
    async function runter(id, t, auf) {
      const g = await dienst.hole(id);
      if (!g) return null;
      const p = frischer({ ...(await PACK.aus(g.daten)), id }, await ablage.lies(id), auf ? jetzt() : 0);
      // (opened meanwhile: he is told next time)
      if (!auf && offen() === id) return null;
      const r = await ablage.schreib(p, { geaendert: g.t || t, merken: auf });
      // (no room here: it stays in the account, and is tried again next time)
      if (!r.ok) return null;
      const k = await karte(id);
      merke(id, { v: g.v, g: k ? k.geaendert : g.t });
      return p;
    }
    // this shelf's version into the account → true, or false when somebody was quicker (the next round sees to it)
    async function hoch(k, auf) {
      const p = await ablage.lies(k.id);
      if (!p) return false;
      const r = await dienst.leg(k.id, auf, k.geaendert, await PACK.ein(p));
      if (r.v === undefined) return false;
      merke(k.id, { v: r.v, g: k.geaendert });
      return true;
    }
    async function runde(nur) {
      const E = { hoch: 0, runter: 0, weg: 0, streit: [], neuer: false },
        [S, L, W] = [await dienst.liste(), await ablage.liste(), await ablage.geloescht()].map(
          q => new Map(q.map(z => [z.id, z]))
        ),
        M = merk.lies();
      for (const id of nur ? [nur] : new Set([...S.keys(), ...L.keys(), ...Object.keys(M)])) {
        const s = S.get(id),
          l = L.get(id),
          w = W.get(id),
          m = M[id],
          fern = !!s && (!m || s.v !== m.v), // the account has something this device has not seen
          hier = !!l && (!m || !!m.weg || l.geaendert !== m.g); // … and the other way round
        if (l) {
          if (l.nurHier) continue; // (not even kept in this browser yet)
          if (!s) E.hoch += await hoch(l, 0);
          else if (s.weg) {
            // thrown away elsewhere: here, too – but not what was planned in it since
            if (m && !hier && offen() !== id) {
              await ablage.weg(id);
              merke(id, { v: s.v, weg: true });
              E.weg++;
            } else if (fern || hier) E.hoch += await hoch(l, s.v);
          } else if (fern && hier) {
            const g = await dienst.hole(id),
              da = g && { ...(await PACK.aus(g.daten)), id },
              mein = g && (await ablage.lies(id));
            if (!da || !mein) continue;
            // (one and the same: logged in again on a device that had it)
            if (ablage.gleich(da, mein)) merke(id, { v: g.v, g: l.geaendert });
            // the later one holds, the other is kept among the earlier states of the garden
            else if (l.geaendert > g.t) {
              await ablage.dazu(id, da, g.t);
              E.hoch += await hoch(l, g.v);
              E.streit.push(l.name);
            } else if (offen() === id) E.neuer = true;
            else {
              await ablage.schreib(frischer(da, mein), { geaendert: g.t, merken: true });
              const k = await karte(id);
              merke(id, { v: g.v, g: k.geaendert });
              E.runter++;
              E.streit.push(k.name);
            }
          } else if (fern && offen() === id) E.neuer = true;
          else if (fern) E.runter += !!(await runter(id, s.t));
          else if (hier) E.hoch += await hoch(l, s.v);
        } else if (s && !s.weg) {
          if (w && m && !m.weg && !fern) {
            // thrown away here
            const r = await dienst.weg(id, s.v);
            if (r.v !== undefined) {
              merke(id, { v: r.v, weg: true });
              E.weg++;
            }
          } else if (!(w && m && m.weg && !fern)) E.runter += !!(await runter(id, s.t));
        } else if (!s && m) merke(id, null);
      }
      if (E.neuer) melde('neuer', offen());
      return E;
    }
    let reihe = Promise.resolve();
    const hintereinander = fn => (reihe = reihe.then(fn, fn));
    return { gleiche: nur => hintereinander(() => runde(nur)), nimm: id => hintereinander(() => runter(id, 0, true)) };
  }
  return { mach };
})();
