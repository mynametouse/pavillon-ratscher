// ===================== planer: the figure is never hidden by leaves (GGFIGUR) =====================
// In the third person the camera follows three steps behind the figure. In a garden laid out densely it stood in the shrubs and showed nothing but leaves. Here the
// leaves and boughs between the camera and the figure step aside, in a cone round the line of sight (garden/baum_licht.js BLICK and AST do the work, the shadows stay);
// those at the sides go on framing the picture. Only on pages that ask for it: <html data-figur="frei">. A film or a workshop that uses BLICK itself is left alone.
//   GGFIGUR.ziel(p, yaw, auf)   where the cone ends and how wide it is there: a step beyond the figure at p = [x, y, feet], so that the leaves right at its back go as well
import { KERN } from '../core/kern.js';
import { markDirty } from '../core/assets.js';
import { BAUMLICHT } from '../garden/baum_licht.js';
import { P } from '../game/walkable.js';
import { CAM3 } from '../game/player.js';
import { GGCAM } from '../game/camera.js';
export const GGFIGUR = (() => {
  const WEIT = 1.8, // m, the cone at its end; at the camera half of that
    HINTER = 1, // m beyond the figure (BLICK leaves 0.6 × its width before the end untouched)
    ZEIT = 0.25; // s until it is open
  const S = { auf: 0, w: 0 };
  const ziel = (p, yaw, auf = 1) => {
    const a = (yaw * Math.PI) / 180;
    return { x: p[0] + Math.sin(a) * HINTER, y: p[2] + 1.25, z: -(p[1] + Math.cos(a) * HINTER), w: WEIT * auf };
  };
  if (document.documentElement.dataset.figur === 'frei')
    KERN.tick(dt => {
      const B = BAUMLICHT.BLICK.value,
        an = CAM3.on && !GGCAM.fn;
      if (!an && !S.auf) return;
      // (somebody else looks through the leaves now)
      if (B.w && B.w !== S.w) return void (S.auf = 0);
      const auf = an ? Math.min(1, S.auf + dt / ZEIT) : 0;
      if (auf !== S.auf) markDirty();
      S.auf = auf;
      Object.assign(B, ziel([P.x, P.y, P.feet], P.yaw, auf));
      S.w = B.w;
      BAUMLICHT.AST.value = auf ? 1 : 0; // (bare boughs before the lens look like a dead tree)
    }, 'gg/gg_figur');
  return { ziel, S };
})();
window.GGFIGUR = GGFIGUR;
