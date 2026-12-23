// ===================== natur-gaeste 1h: what a guest's face does (GBGAMIENE, pure) =====================
// Smiling, speaking, singing, laughing, chewing, dozing, being amazed, waiting for the toilet, yawning late at the fire – read from what the guest is about just now, the same
// for the same second. gg/gg_gaeste_gesicht.js moves the bones of the face accordingly.
//   GBGAMIENE.wunsch(a, F, p, o) → { froh, auf, zu, braue }     a: the guest, p: his pose, o: { spricht, lacht, isst: true or false, essen: the hand at the mouth 0 … 1, nah }
//       froh   −1 … 1.3  the corners of the mouth (1: a broad smile, below 0: pressed, worried)
//       auf     0 … 1  the jaw          zu 0 … 1 the lids          braue −1 … 1 the brows
//   GBGAMIENE.lid(u, i) → 0 … 1  a blink now and then             GBGAMIENE.blick(u, i) → −1 … 1  where the eyes go for a moment
export const GBGAMIENE = (() => {
  const zz = Math.PI * 2;
  // a number between 0 and 1 out of two whole ones, always the same
  const los = (a, b) => {
    const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
    return s - Math.floor(s);
  };
  // every three to six seconds, a tenth of a second and a bit; now and then twice
  function lid(u, i) {
    const T = 3.2 + los(i, 1) * 2.6,
      n = Math.floor((u + i * 1.37) / T),
      t = u + i * 1.37 - n * T - los(n, i) * (T - 0.7),
      schlag = t => (t < 0 || t > 0.22 ? 0 : t < 0.07 ? t / 0.07 : t < 0.1 ? 1 : 1 - (t - 0.1) / 0.12);
    return Math.max(schlag(t), los(n, i + 7) < 0.18 ? schlag(t - 0.3) : 0);
  }
  // the eyes do not stand still: a small jump every second or two
  function blick(u, i) {
    const T = 1.1 + los(i, 3) * 1.3,
      n = Math.floor((u + i * 0.61) / T);
    return los(n, i + 11) < 0.35 ? 0 : los(n, i + 5) * 2 - 1;
  }
  const FROH = {
    foto: 1.3,
    hockt: 1.3,
    jubelt: 1,
    freut: 1,
    klatscht: 0.85,
    klatschtSanft: 0.7,
    tanz: 0.8,
    paar: 0.75,
    kette: 0.9,
    fuehrt: 1,
    prost: 0.85,
    huepft: 1,
    ruft: 0.7,
    zeigt: 0.6,
    popcorn: 0.5,
    schautFilm: 0.45,
    gitarre: 0.5,
    hampelt: -0.55,
    wedelt: -0.5,
    nass: -0.35,
    puste: -0.6,
  };
  // late in the evening and just after getting up somebody yawns now and then
  function gaehnt(a, F) {
    const D = F.D,
      spaet = F.min > Math.min(D.bis, D.bett || 1e9) - 55 && F.min > 21 * 60,
      frueh = D.auf && F.min > D.auf && F.min < D.auf + 50;
    if (!spaet && !frueh) return 0;
    const n = Math.floor((F.s + a.i * 5.3) / 38),
      t = F.s + a.i * 5.3 - n * 38 - los(n, a.i + 2) * 30;
    return los(n, a.i) < 0.6 && t > 0 && t < 2.6 ? Math.sin((t / 2.6) * Math.PI) : 0;
  }
  function wunsch(a, F, p, o = {}) {
    const u = F.s + a.i * 0.83,
      T = a.tun,
      W = { froh: a.kind ? 0.75 : 0.38 + 0.4 * los(a.i, F.k || 1), auf: 0, zu: 0, braue: 0 };
    if (p === 'doest' || p === 'schlaeft')
      return { froh: 0.1, auf: 0.2 + 0.12 * Math.sin((u / 4.4) * zz), zu: 1, braue: 0 };
    if (FROH[p] !== undefined) W.froh = FROH[p];
    // what he sees and what happens to him
    if (a.zust === 'gruesst' || a.zust === 'winkt') W.froh = 0.9;
    else if (a.zust === 'schaukelt') W.froh = 1;
    else if (a.zust === 'wartet' && T && T.S && T.S.art === 'klo') Object.assign(W, { froh: -0.45, braue: 0.5 });
    else if (a.zust === 'steht' && T && T.ort)
      Object.assign(W, { froh: 0.65, braue: a.t < 3 ? 0.7 : 0.2, auf: a.t < 1.2 ? 0.14 : 0 }); // prettier-ignore
    else if (a.rennt) W.froh = 0.9;
    if (F.regen && !a.drin && p !== 'jubelt') Object.assign(W, { froh: Math.min(W.froh, 0.1), zu: 0.32, braue: -0.3 });
    if (p === 'wedelt') Object.assign(W, { braue: 1, auf: 0.3 });
    else if (p === 'puste') W.auf = 0.14;
    else if (p === 'jubelt' || p === 'huepft') W.auf = 0.42;
    else if (p === 'ruft') W.auf = Math.max(0, Math.sin(u * zz * 0.7)) * 0.6;
    else if (p === 'singt' || (p === 'gitarre' && F.s % 21 < 13)) Object.assign(W, { froh: 0.35, auf: 0.14 + 0.42 * Math.max(0, Math.sin(u * zz * 1.15)) * (0.6 + 0.4 * Math.sin(u * 1.9)), braue: 0.25 }); // prettier-ignore
    // chewing between two bites
    if (o.isst) W.auf = o.essen > 0.45 ? 0.5 * o.essen : 0.07 * (1 + Math.sin(u * zz * 1.6));
    const g = gaehnt(a, F);
    if (g > 0.02 && !p && !o.spricht)
      Object.assign(W, { froh: -0.1, auf: g * 0.95, zu: Math.max(W.zu, g * 0.85), braue: g * 0.5 });
    if (o.spricht) {
      W.froh = Math.max(W.froh, 0.3);
      W.auf = 0.05 + 0.34 * Math.abs(Math.sin(u * 9.7)) * (0.55 + 0.45 * Math.sin(u * 2.9));
      W.braue = Math.max(W.braue, 0.35 * Math.max(0, Math.sin(u * 1.4)));
    }
    if (o.lacht) Object.assign(W, { froh: 1, auf: 0.44 + 0.14 * Math.sin(u * zz * 4.6), zu: 0.24, braue: 0.4 });
    // the picture of them all: nobody blinks – but for the one who always does, just at the click
    if (p === 'foto' || p === 'hockt') {
      const M = F.M,
        L = M && M.L ? M.L.filter(i => i !== M.knipst) : [];
      if (L.length > 3 && M.phase === 'los' && M.u > 5.4 && M.u < 6.3 && L[((F.k || 1) * 5 + 2) % L.length] === a.i)
        W.zu = 1;
    } else W.zu = Math.max(W.zu, lid(F.s, a.i));
    return W;
  }
  return { wunsch, lid, blick, gaehnt, FROH };
})();
if (typeof window !== 'undefined') window.GBGAMIENE = GBGAMIENE;
