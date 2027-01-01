// ===================== V63: on a phone a sound is unpacked when somebody wants to hear it (TONLAGER) =====================
// The recordings are six megabytes of files; unpacked they take 85, and the neighbours' seventy-two sentences another 64 – all of it at the first tap, whether anybody ever hears them or
// not. A phone has no such room beside the garden. So there the short ones (steps, doors, goats) are unpacked at once, everything else when it is asked for the first time (the birds, the
// owl and the bells have a stand-in made by the page until then), a sentence when it is said, and all of it at half the fineness: a phone's loudspeaker gives nothing of the rest.
// The general planner does the same on a laptop, at full fineness: six megabytes at the first click are too many on a slow line.
//   tonLager({ ctx, man, saetze, basis, da, rate, leicht }) → { hole(kind), satz(id) → Promise<AudioBuffer | null>, kennt(id), S: { n, mb } }
//     man: [{ file, kind }], saetze: [{ file, id }], basis: the folder, da(kind, buffer): one more recording of this kind is there, rate: how fine it is unpacked,
//     leicht(address) → the address of a lighter version | null (what is broken or missing there comes as it is)
export const GLEICH = /^(step_|door_|slide_|goat|wedge_)/;
export function tonLager({
  ctx,
  man,
  saetze = [],
  basis = '',
  da = () => {},
  rate = 24000,
  behalte = 4,
  leicht = () => null,
}) {
  const S = { n: 0, mb: 0 },
    ARTEN = new Map(),
    SATZ = new Map(saetze.map(l => [l.id, l.file])),
    gefragt = new Set(),
    LETZTE = new Map(); // id → the promise of its sentence, the last few
  for (const s of man) (ARTEN.get(s.kind) || ARTEN.set(s.kind, []).get(s.kind)).push(s.file);
  let packer = null;
  async function pack(datei, u = leicht(basis + datei) || basis + datei) {
    const sonst = () => (u === basis + datei ? null : pack(datei, basis + datei));
    try {
      const r = await fetch(u);
      if (!r.ok) return sonst();
      const ab = await r.arrayBuffer();
      // (a context of its own that never plays: what it unpacks comes at its rate. Where that does not work, as everywhere)
      const b = await new Promise((ja, nein) => {
        try {
          packer ||= new OfflineAudioContext(1, 1, rate);
        } catch (e) {
          packer = ctx;
        }
        const q = packer.decodeAudioData(ab, ja, nein);
        if (q && q.catch) q.catch(nein);
      });
      S.n++;
      S.mb += (b.length * b.numberOfChannels * 4) / 1e6;
      return b;
    } catch (e) {
      return sonst();
    }
  }
  function hole(kind) {
    if (gefragt.has(kind) || !ARTEN.has(kind)) return;
    gefragt.add(kind);
    for (const f of ARTEN.get(kind)) pack(f).then(b => b && da(kind, b));
  }
  function satz(id) {
    if (!SATZ.has(id)) return Promise.resolve(null);
    const p = LETZTE.get(id) || pack(SATZ.get(id));
    LETZTE.delete(id);
    LETZTE.set(id, p);
    p.then(b => b || LETZTE.delete(id)); // (no network just now: the next time once more)
    if (LETZTE.size > behalte) LETZTE.delete(LETZTE.keys().next().value);
    return p;
  }
  for (const k of ARTEN.keys()) if (GLEICH.test(k)) hole(k);
  return { hole, satz, kennt: id => SATZ.has(id), S };
}
