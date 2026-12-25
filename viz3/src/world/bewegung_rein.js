// e5-6 bewegungsstufe: the processor time per frame (ms) → the motion stage → how far small things are seen – pure, imports nothing (BEWREIN)
// The stage today (render.js MOTION) comes from the frame interval (dt, median of 30 values) and lowers the resolution (pixel ratio);
// its target is 50 frames/s and more (render.js). E5.6 turns that around: when the processor is the bottleneck, the sight distance of
// small things (plants, clutter) drops instead of the resolution – a sharp picture, a thinner scene. The measured extreme: the laptop
// at 37 frames/s with 26 ms of processor time per frame (20.12., tier "schnell") – there the processor brakes sending the draw calls,
// not the chip.
// The stages are the six stages of MLEVELS (render.js) with their steps – only they act on the sight distance instead of the pixel
// ratio: stage 0 the full sight distance, then 85 %, 72 %, 60 %, 50 %.
// Thresholds (median processor time): up to 8 ms stage 0, up to 12 stage 1, up to 16 stage 2 (about 60 frames/s), up to 20 stage 3
// (the target of 50 frames/s), up to 24 stage 4, above that stage 5 (the laptop at 26 ms lands in the thinnest).
// A decision needs as today at least 30 values; values outside (0, 250) ms fall out (tab switch, hitch).
// The sight distance mirrors the formula in core/assets.js CULL: max(20, r × koeff) × (4 for glow), koeff 240 on a computer, 170 on
// a phone; the tier's and the stage's factors are multiplied on top there. The application (setting the stage, changing CULL) is a
// follow-up step for the core chat – this file only does the conversion, testable under node (viz3/test/unit/bewegung_rein.test.mjs).
export const N = 30; // values for a decision (like the 30 frame intervals of MOTION, render.js)
export const K = [1, 1, 0.85, 0.72, 0.6, 0.5]; // sight-distance factor per stage (0 = full sight distance; else the steps of MLEVELS)
// median: as MOTION in render.js (sorted, the middle value; for an even count the second of the two middle ones)
export const median = l => {
  const b = [...l].sort((a, b) => a - b);
  return b[b.length >> 1];
};
// stage from the median processor time (ms): the thresholds 8/12/16/20/24 ms are budgets of about 125/83/62/50/42 frames/s
export const stufe = ms => {
  if (!Number.isFinite(ms) || ms <= 0) return 0; // no measurement: a fast machine, nothing to spare
  if (ms <= 8) return 0;
  if (ms <= 12) return 1;
  if (ms <= 16) return 2;
  if (ms <= 20) return 3;
  if (ms <= 24) return 4;
  return 5;
};
// decision from a series of processor times (ms): values outside (0, 250) fall out; fewer than N values: null (no decision yet)
export const auswahl = list => {
  const L = list.filter(x => Number.isFinite(x) && x > 0 && x < 250);
  if (L.length < N) return null;
  return stufe(median(L));
};
// sight distance (m) of a small thing with radius r (m) at stage s; glow: what glows is seen four times as far (as CULL today)
export const weite = (r, s, glow = false, koeff = 240) => Math.max(20, r * koeff) * K[s] * (glow ? 4 : 1);
