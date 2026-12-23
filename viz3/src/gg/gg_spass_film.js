// ===================== natur-spass 10: the open-air cinema (GGSPASS art 'freiluftkino') =====================
// Sit down on the straw, E starts the projector: the reels turn, the claw rattles, a beam stands in the evening air and on the sail runs a silent
// film of cut-out silhouettes – ours, drawn here: a fox sees the moon for the first time. One minute, with a leader, titles, scratches and a
// music box. By day it is only a pale shimmer, as it would be. The picture is one small canvas painted 16 times a second while the film
// runs, laid over the sail as light (the programs of the smoke, gg_feuer.js: no new one); its glow on the audience is the lent garden light.
import * as THREE from 'three';
import { KERN } from '../core/kern.js';
import { V } from '../core/head.js';
import { markDirty } from '../core/assets.js';
import { DN } from '../time/daynight.js';
import { GBSPASS } from '../gbau/gb_spass.js';
import { PLAY } from '../game/play.js';
import { P } from '../game/walkable.js';
import { GGSPASS } from './gg_spass.js';
import { GGSPKLANG } from './gg_spass_klang.js';
import { GGMUSIK } from './gg_musik.js'; // v26
export const GGSPFILM = (() => {
  const W = 320,
    H = 192,
    TAKT = 1 / 16,
    S = { laeuft: null, t: 0, bilder: 0, ms: 0, hell: 0, lampe: 0 };
  // ---------------- the film: bild(q, t) paints the picture of the second t ----------------
  const SW = '#120e0b',
    rnd = n => {
      const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
      return x - Math.floor(x);
    },
    weich = (a, b, x) => {
      const u = Math.max(0, Math.min(1, (x - a) / (b - a)));
      return u * u * (3 - 2 * u);
    };
  // silent films were tinted: amber for the evening, blue for the night
  function himmel(q, oben, unten) {
    const g = q.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, oben);
    g.addColorStop(1, unten);
    q.fillStyle = g;
    q.fillRect(-4, -4, W + 8, H + 8);
  }
  function mond(q, x, y, r) {
    const g = q.createRadialGradient(x, y, r * 0.9, x, y, r * 2.6);
    g.addColorStop(0, 'rgba(255,250,226,.55)');
    g.addColorStop(1, 'rgba(255,250,226,0)');
    q.fillStyle = g;
    q.fillRect(x - r * 3, y - r * 3, r * 6, r * 6);
    q.fillStyle = '#fffcec';
    q.beginPath();
    q.arc(x, y, r, 0, 6.2832);
    q.fill();
    q.fillStyle = 'rgba(206,196,160,.35)';
    for (const [dx, dy, k] of [
      [-0.3, -0.2, 0.24],
      [0.22, 0.1, 0.3],
      [-0.1, 0.42, 0.18],
      [0.38, -0.36, 0.13],
    ]) {
      q.beginPath();
      q.ellipse(x + dx * r, y + dy * r, k * r, k * r * 0.8, 0.4, 0, 6.2832);
      q.fill();
    }
  }
  const boden = (x, y, amp, l, off) =>
    y - amp * Math.sin((x + off) / l) - amp * 0.45 * Math.sin((x + off) / (l * 0.41) + 1.3);
  function huegel(q, y, amp, l, off, farbe) {
    q.fillStyle = farbe;
    q.beginPath();
    q.moveTo(-4, H + 4);
    for (let x = -4; x <= W + 4; x += 4) q.lineTo(x, boden(x, y, amp, l, off));
    q.lineTo(W + 4, H + 4);
    q.fill();
  }
  function tanne(q, x, y, h, k) {
    const n = 6;
    q.beginPath();
    q.moveTo(x, y - h);
    for (let i = 1; i <= n; i++) {
      const u = i / n,
        b = h * 0.24 * u * (0.86 + 0.28 * rnd(k + i));
      q.lineTo(x + b, y - h + h * u * 0.93);
      q.lineTo(x + b * 0.45, y - h + h * u * 0.9);
    }
    for (let i = n; i >= 1; i--) {
      const u = i / n,
        b = h * 0.24 * u * (0.86 + 0.28 * rnd(k * 2 + i));
      q.lineTo(x - b * 0.45, y - h + h * u * 0.9);
      q.lineTo(x - b, y - h + h * u * 0.93);
    }
    q.closePath();
    q.fill();
    q.fillRect(x - h * 0.018, y - h * 0.1, h * 0.036, h * 0.13);
  }
  // a bare oak: limbs that fork
  function eiche(q, x, y, h, k) {
    q.lineCap = 'round';
    q.strokeStyle = q.fillStyle;
    const ast = (x0, y0, a, l, b, n) => {
      const x1 = x0 + Math.cos(a) * l,
        y1 = y0 - Math.sin(a) * l;
      q.lineWidth = b;
      q.beginPath();
      q.moveTo(x0, y0);
      q.quadraticCurveTo(x0 + Math.cos(a + 0.24) * l * 0.5, y0 - Math.sin(a + 0.24) * l * 0.5, x1, y1);
      q.stroke();
      if (n <= 0) return;
      for (let i = 0; i < 3; i++) {
        const d = (i - 1) * 0.62 + (rnd(k * 9 + n * 5 + i) - 0.5) * 0.5;
        ast(x1, y1, a + d, l * (0.62 + 0.16 * rnd(k + i * 3 + n)), b * 0.6, n - 1);
      }
    };
    ast(x, y, 1.55, h * 0.36, h * 0.075, 4);
  }
  function vogel(q, x, y, s, t) {
    const f = Math.sin(t) * 0.8,
      k = y - s * 0.55 * Math.max(0, f) - s * 0.2;
    q.lineWidth = Math.max(1, s * 0.3);
    q.lineCap = 'round';
    q.strokeStyle = SW;
    q.beginPath();
    q.moveTo(x - s * 1.5, y - f * s);
    q.quadraticCurveTo(x - s * 0.6, k, x, y);
    q.quadraticCurveTo(x + s * 0.6, k, x + s * 1.5, y - f * s);
    q.stroke();
  }
  // the fox, cut from one piece of card, looking right: x, y where he stands, s his height at the shoulder; o: { lauf: phase of the trot | null,
  // sitzt: true, kopf: the head's turn (up +), schwanz: turn of the brush, ohr: 0 … 1 laid back, dreh: the whole body }
  function fuchs(q, x, y, s, o = {}) {
    const p = o.lauf,
      si = !!o.sitzt;
    q.save();
    q.translate(x, y);
    q.scale(s, s);
    if (o.dreh) {
      q.translate(0, -0.7);
      q.rotate(-o.dreh);
      q.translate(0, 0.7);
    }
    q.fillStyle = q.strokeStyle = SW;
    q.lineCap = q.lineJoin = 'round';
    q.translate(0, p != null ? -Math.abs(Math.sin(p)) * 0.05 : 0);
    // legs: upper and lower part, the paw; the ones on the other side half a step behind
    const bein = (bx, by, w, hinten) => {
      const knick = Math.max(0, Math.cos(w)) * 0.55,
        a = Math.sin(w) * 0.42 + (hinten ? 0.22 : -0.04),
        kx = bx + Math.sin(a) * 0.36,
        ky = by + Math.cos(a) * 0.36,
        b = a + (hinten ? -knick - 0.34 : -knick),
        fx = kx + Math.sin(b) * 0.36,
        fy = ky + Math.cos(b) * 0.36;
      q.lineWidth = hinten ? 0.17 : 0.13;
      q.beginPath();
      q.moveTo(bx, by);
      q.lineTo(kx, ky);
      q.stroke();
      q.lineWidth = 0.085;
      q.beginPath();
      q.moveTo(kx, ky);
      q.lineTo(fx, fy);
      q.lineTo(fx + 0.11, fy + 0.015);
      q.stroke();
    };
    if (!si) {
      const w = p == null ? 0.2 : p;
      bein(-0.52, -0.72, w, true);
      bein(-0.44, -0.7, w + Math.PI, true);
      bein(0.42, -0.72, w + Math.PI, false);
      bein(0.5, -0.7, w, false);
    }
    // the trunk (sitting: upright, the haunches on the ground)
    q.save();
    if (si) {
      q.translate(-0.28, -0.24);
      q.rotate(-1.02);
      q.translate(0.42, 0.76);
    }
    q.beginPath();
    q.moveTo(-0.72, -0.86);
    q.bezierCurveTo(-0.5, -1.16, 0.2, -1.02, 0.56, -1.12);
    q.bezierCurveTo(0.78, -1.06, 0.7, -0.62, 0.5, -0.56);
    q.bezierCurveTo(0.1, -0.5, -0.1, -0.66, -0.4, -0.54);
    q.bezierCurveTo(-0.74, -0.44, -0.86, -0.66, -0.72, -0.86);
    q.fill();
    q.restore();
    if (si) {
      q.beginPath();
      q.ellipse(-0.36, -0.24, 0.32, 0.25, 0.1, 0, 6.2832);
      q.fill();
      q.lineWidth = 0.12;
      for (const d of [0, 0.1]) {
        q.beginPath();
        q.moveTo(0.02 + d, -0.72);
        q.lineTo(0.12 + d, -0.05);
        q.lineTo(0.22 + d, -0.03);
        q.stroke();
      }
    }
    // the brush
    q.save();
    q.translate(si ? -0.6 : -0.74, si ? -0.12 : -0.82);
    q.rotate((si ? 0.05 : 0.36) - (o.schwanz || 0) - (p != null ? Math.sin(p * 0.5) * 0.12 : 0));
    q.beginPath();
    q.moveTo(0.08, 0.02);
    q.bezierCurveTo(-0.3, -0.3, -0.92, -0.26, -1.14, 0.1);
    q.bezierCurveTo(-0.86, 0.2, -0.4, 0.28, 0.06, 0.12);
    q.fill();
    q.restore();
    // the head: a wedge, two ears, the ruff
    q.translate(si ? 0.12 : 0.66, si ? -1.16 : -1.08);
    q.rotate(-(o.kopf || 0));
    q.beginPath();
    q.moveTo(-0.24, 0.16);
    q.bezierCurveTo(-0.28, -0.12, -0.12, -0.27, 0.08, -0.25);
    q.bezierCurveTo(0.24, -0.19, 0.44, -0.06, 0.6, 0.02);
    q.bezierCurveTo(0.63, 0.06, 0.6, 0.1, 0.54, 0.1);
    q.bezierCurveTo(0.34, 0.12, 0.2, 0.2, 0.02, 0.26);
    q.fill();
    const ohr = o.ohr || 0;
    for (const d of [-0.15, 0.02]) {
      q.beginPath();
      q.moveTo(d - 0.08, -0.16);
      q.lineTo(d - ohr * 0.1, -0.52 + ohr * 0.06);
      q.lineTo(d + 0.13, -0.2);
      q.fill();
    }
    q.beginPath();
    q.moveTo(-0.3, 0.42);
    q.lineTo(-0.26, -0.1);
    q.lineTo(0.12, 0.2);
    q.lineTo(-0.02, 0.44);
    q.fill();
    q.restore();
  }
  function tafel(q, zeilen, g, t) {
    q.fillStyle = '#1a1512';
    q.fillRect(-4, -4, W + 8, H + 8);
    q.strokeStyle = 'rgba(236,222,190,.75)';
    q.lineWidth = 1.4;
    q.strokeRect(16, 14, W - 32, H - 28);
    q.lineWidth = 0.7;
    q.strokeRect(20, 18, W - 40, H - 36);
    q.fillStyle = q.strokeStyle = '#efe2c4';
    // a sprig in every corner
    for (const [x, y, sx, sy] of [
      [26, 24, 1, 1],
      [W - 26, 24, -1, 1],
      [26, H - 24, 1, -1],
      [W - 26, H - 24, -1, -1],
    ]) {
      q.save();
      q.translate(x, y);
      q.scale(sx, sy);
      q.lineWidth = 1;
      q.beginPath();
      q.moveTo(0, 0);
      q.quadraticCurveTo(12, 3, 22, 13);
      q.stroke();
      for (let i = 0; i < 4; i++) {
        q.beginPath();
        q.ellipse(5 + i * 5, 1 + i * i * 0.9, 3.4, 1.3, 0.9 + i * 0.12, 0, 6.2832);
        q.fill();
      }
      q.restore();
    }
    q.textAlign = 'center';
    q.textBaseline = 'middle';
    q.globalAlpha = weich(0, 0.35, t);
    q.font = `italic ${g}px Georgia, "Times New Roman", serif`;
    zeilen.forEach((z, i) => q.fillText(z, W / 2, H / 2 + (i - (zeilen.length - 1) / 2) * 30));
    q.globalAlpha = 1;
  }
  // [seconds, painter, how bright the sail is on the whole]
  const SZENEN = [
    // the leader: five to one
    [
      5,
      (q, t) => {
        himmel(q, '#cfc4a4', '#b9ad8d');
        const mx = W / 2,
          my = H / 2;
        q.fillStyle = 'rgba(40,34,26,.28)';
        q.beginPath();
        q.moveTo(mx, my);
        q.arc(mx, my, 260, -Math.PI / 2, -Math.PI / 2 + (t % 1) * 6.2832);
        q.fill();
        q.strokeStyle = '#2a241c';
        q.lineWidth = 1.6;
        q.beginPath();
        q.moveTo(0, my);
        q.lineTo(W, my);
        q.moveTo(mx, 0);
        q.lineTo(mx, H);
        q.stroke();
        for (const r of [64, 74]) {
          q.beginPath();
          q.arc(mx, my, r, 0, 6.2832);
          q.stroke();
        }
        q.fillStyle = '#1c1712';
        q.font = 'bold 92px Georgia, serif';
        q.textAlign = 'center';
        q.textBaseline = 'middle';
        q.fillText(String(Math.max(1, 5 - Math.floor(t))), mx, my + 6);
      },
      0.7,
    ],
    [3.4, (q, t) => tafel(q, ['Der Fuchs', 'und der Mond'], 27, t), 0.18],
    // evening: he trots home along the edge of the wood
    [
      15.6,
      (q, t) => {
        himmel(q, '#e8b56a', '#fbe6b4');
        q.fillStyle = 'rgba(255,246,214,.9)';
        q.beginPath();
        q.arc(236 - t * 2, 118 + t * 2.2, 17, 0, 6.2832);
        q.fill();
        const o = t * 34;
        huegel(q, 128, 11, 70, o * 0.18 + 40, '#c98f4e');
        huegel(q, 142, 9, 52, o * 0.36 + 220, '#96632f');
        q.fillStyle = '#5a3a1e';
        for (let i = 0; i < 16; i++) {
          const x = ((i * 53 + 840 - o * 0.55) % 420) - 40;
          tanne(q, x, 152 + 3 * rnd(i), 34 + 22 * rnd(i * 3), i);
        }
        huegel(q, 156, 5, 60, o * 0.55, '#5a3a1e');
        // birds going to their trees
        for (let i = 0; i < 9; i++)
          vogel(
            q,
            350 - t * 26 - i * 13 - 9 * rnd(i),
            44 + 13 * Math.sin(i * 1.9) + 5 * Math.sin(t * 0.8 + i),
            3.4 + rnd(i * 7) * 1.4,
            t * 9 + i * 1.3
          );
        const fx = 132 + 12 * Math.sin(t * 0.5);
        huegel(q, 172, 3.4, 44, o, SW);
        fuchs(q, fx, boden(fx, 172, 3.4, 44, o) + 2, 27, {
          lauf: t * 9.4,
          kopf: 0.06 * Math.sin(t * 9.4) + 0.3 * weich(13.2, 14.4, t),
          schwanz: 0.05,
        });
        // the wood close by: dark trunks passing
        q.fillStyle = SW;
        for (let i = 0; i < 5; i++) {
          const x = ((i * 137 + 1585 - o * 1.7) % 685) - 60;
          if (i % 2) eiche(q, x, H + 4, 150, i + 2);
          else tanne(q, x, H + 6, 150 + 20 * rnd(i), i + 40);
        }
        // grass at the edge of the picture
        q.lineWidth = 1.4;
        q.strokeStyle = SW;
        for (let i = 0; i < 46; i++) {
          const x = ((i * 9.1 + 820 - ((o * 1.5) % 420)) % 420) - 40,
            h = 7 + 9 * rnd(i);
          q.beginPath();
          q.moveTo(x, H + 2);
          q.quadraticCurveTo(x + 1, H - h * 0.6, x + 4 * Math.sin(t * 1.4 + i) + 2, H - h);
          q.stroke();
        }
      },
      0.72,
    ],
    [3, (q, t) => tafel(q, ['Da lag der Mond im Teich.'], 20, t), 0.18],
    // night: the moon in the water
    [
      16,
      (q, t) => {
        himmel(q, '#4d6f94', '#b9cfd6');
        huegel(q, 74, 9, 60, 30, '#3f5f80');
        q.fillStyle = '#2b4259';
        for (let i = 0; i < 13; i++) tanne(q, i * 27 - 4, 90 + 3 * rnd(i), 22 + 16 * rnd(i * 5), i + 9);
        huegel(q, 90, 3, 50, 80, '#2b4259');
        // the pond
        const g = q.createLinearGradient(0, 92, 0, H);
        g.addColorStop(0, '#7f9fb0');
        g.addColorStop(1, '#3d5c74');
        q.fillStyle = g;
        q.fillRect(-4, 94, W + 8, H);
        const sprung = 10.4,
          nass = t - sprung - 0.75,
          mx = 206,
          my = 140,
          // the reflection: strips that waver, torn apart by the splash
          unruhe = nass > 0 ? 26 * Math.exp(-nass * 0.55) : 1.6;
        for (let i = -17; i <= 17; i++) {
          const b = Math.sqrt(Math.max(0, 1 - (i / 17.5) ** 2)) * 21,
            dx = unruhe * Math.sin(i * 0.7 + t * (nass > 0 ? 9 : 2.2)) * (0.4 + 0.6 * Math.abs(i / 17));
          q.fillStyle = `rgba(255,250,226,${nass > 0 ? 0.42 + 0.5 * weich(0.5, 5, nass) : 0.94})`;
          q.fillRect(mx + dx - b, my + i * 0.92, b * 2, 1.25);
        }
        const ring = (r, a) => {
          if (a <= 0.01 || r <= 0) return;
          q.strokeStyle = `rgba(240,248,250,${a})`;
          q.lineWidth = 1.3;
          q.beginPath();
          q.ellipse(mx - 6, my + 3, r, r * 0.3, 0, 0, 6.2832);
          q.stroke();
        };
        if (nass > 0)
          for (let i = 0; i < 5; i++) {
            const n = nass - i * 0.32;
            ring(10 + n * 34, n > 0 ? 0.75 - n * 0.28 : 0);
          }
        else ring(8 + ((t * 9) % 34), 0.35 * (1 - ((t * 9) % 34) / 34));
        // the bank on the left, reeds
        q.fillStyle = q.strokeStyle = SW;
        q.beginPath();
        q.moveTo(-4, 132);
        q.bezierCurveTo(60, 126, 116, 132, 142, 150);
        q.bezierCurveTo(128, 160, 80, 170, -4, H + 4);
        q.fill();
        for (let i = 0; i < 24; i++) {
          const x = (i < 14 ? i * 4.6 : 262 + (i - 14) * 6.2) + 3 * rnd(i),
            y0 = i < 14 ? 170 + 14 * rnd(i) : H + 2,
            h = 34 + 32 * rnd(i * 3),
            w = 3 * Math.sin(t * 0.9 + i * 0.7);
          q.lineWidth = 1.5;
          q.beginPath();
          q.moveTo(x, y0);
          q.quadraticCurveTo(x + w * 0.3, y0 - h * 0.6, x + w + 2, y0 - h);
          q.stroke();
          if (i % 3 === 0) {
            q.lineWidth = 4;
            q.beginPath();
            q.moveTo(x + w * 0.86 + 1.6, y0 - h * 0.86);
            q.lineTo(x + w * 0.98 + 2, y0 - h * 1.02);
            q.stroke();
          }
        }
        // he comes, looks, tilts his head, crouches … and jumps
        if (t < sprung) {
          const x = -40 + 142 * weich(0, 4.2, t),
            geht = t < 4.1,
            duck = weich(9.3, 10.1, t);
          fuchs(q, x, 134 + 4 * weich(60, 110, x) + 3 * duck, 27 - 2 * duck, {
            lauf: geht ? t * 8 : null,
            kopf: geht ? -0.05 : -0.42 - 0.3 * Math.sin(Math.max(0, t - 5.2) * 1.5) * (t < 9 ? 1 : 0) + duck * 0.3,
            ohr: Math.max(0, Math.sin(t * 5.3) - 0.86) * 5,
            schwanz: geht ? 0 : 0.25 * Math.sin(t * 2.4) + duck * 0.5,
            dreh: -0.08 * duck,
          });
        } else if (nass < 0) {
          const u = (t - sprung) / 0.75;
          fuchs(q, 102 + 102 * u, 136 - 140 * u * (1 - u) + 6 * u, 27, {
            lauf: 1.2,
            dreh: 0.5 - 1.25 * u,
            kopf: -0.2,
            schwanz: 0.7 - 0.9 * u,
          });
        } else {
          // the splash, then a head in the middle of the moon
          q.fillStyle = 'rgba(244,250,252,.95)';
          if (nass < 1.6)
            for (let i = 0; i < 38; i++) {
              const a = (rnd(i) - 0.5) * 2.2,
                v = 46 + 74 * rnd(i * 3),
                y = my - Math.cos(a) * v * nass + 105 * nass * nass;
              if (y > my + 4) continue;
              q.beginPath();
              q.arc(mx - 4 + Math.sin(a) * v * nass * 1.3, y, 1 + 1.7 * rnd(i * 7), 0, 6.2832);
              q.fill();
            }
          const auf = weich(0.7, 1.5, nass) * (1 + 0.05 * Math.sin(t * 3));
          if (auf > 0) {
            q.save();
            q.beginPath();
            q.rect(0, 0, W, my + 2);
            q.clip();
            fuchs(q, mx - 14, my + 62 - 44 * auf, 27, {
              kopf: 0.1 + 0.35 * weich(2.4, 3.4, nass),
              ohr: 0.8 - 0.8 * weich(2, 3, nass),
            });
            q.restore();
          }
        }
      },
      0.5,
    ],
    [3.2, (q, t) => tafel(q, ['Er schmeckte nach Wasser.'], 20, t), 0.18],
    // the hill: there he hangs, out of reach – and that is all right
    [
      15.8,
      (q, t) => {
        himmel(q, '#24405f', '#86a6b8');
        for (let i = 0; i < 60; i++) {
          const f = 0.45 + 0.55 * Math.abs(Math.sin(t * (0.7 + rnd(i)) + i * 2));
          q.fillStyle = `rgba(255,252,236,${0.75 * f * weich(0, 5, t + 3 * rnd(i))})`;
          q.fillRect(W * rnd(i * 3), 118 * rnd(i * 5), 1.4, 1.4);
        }
        mond(q, 176, 214 - 128 * weich(0, 12, t), 44);
        huegel(q, 158, 8, 60, 200, '#2c4a66');
        const y = x => 178 - 34 * Math.exp(-(((x - 168) / 74) ** 2)) - 4 * Math.sin(x / 31);
        q.fillStyle = SW;
        q.beginPath();
        q.moveTo(-4, H + 4);
        for (let x = -4; x <= W + 4; x += 4) q.lineTo(x, y(x));
        q.lineTo(W + 4, H + 4);
        q.fill();
        eiche(q, 268, y(268) + 3, 96, 5);
        for (let i = 0; i < 26; i++) {
          const x = i * 13 + 6 * rnd(i);
          q.lineWidth = 1.1;
          q.beginPath();
          q.moveTo(x, y(x) + 2);
          q.lineTo(x + 1.5 * Math.sin(t + i), y(x) - 4 - 4 * rnd(i * 9));
          q.stroke();
        }
        const x = 30 + 130 * weich(0.4, 6.2, t),
          da = t > 6.2;
        fuchs(q, x, y(x) + 2, 26, {
          lauf: da ? null : t * 7.6,
          sitzt: t > 6.9,
          kopf: da ? 0.12 + 0.42 * weich(7.4, 9, t) : 0,
          ohr: Math.max(0, Math.sin(t * 4.1) - 0.9) * 6,
          schwanz: da ? 0.12 * Math.sin(t * 1.5) : 0,
        });
        // an owl on her way
        const e = t - 9.6;
        if (e > 0 && e < 5) vogel(q, 340 - e * 74, 46 + 10 * Math.sin(e * 1.4), 8, e * 7.5);
      },
      0.38,
    ],
    [
      4,
      (q, t) => {
        tafel(q, ['Ende'], 34, t);
        // the iris closes
        q.fillStyle = '#070605';
        q.beginPath();
        q.rect(-4, -4, W + 8, H + 8);
        q.arc(W / 2, H / 2, Math.max(0.1, 210 * (1 - weich(2.4, 3.8, t))), 0, 6.2832, true);
        q.fill();
      },
      0.14,
    ],
    // the end of the reel: white, a scratch or two
    [
      1,
      (q, t) => {
        himmel(q, '#efe6cc', '#e6dcc0');
        const n = Math.floor(t * 16);
        q.fillStyle = 'rgba(50,40,30,.7)';
        if (n % 5 === 1) q.fillRect(40 + 200 * rnd(n), 0, 3, H);
      },
      0.9,
    ],
  ];
  const DAUER = SZENEN.reduce((s, z) => s + z[0], 0);
  function szene(t) {
    let a = 0;
    for (let i = 0; i < SZENEN.length; i++) {
      if (t < a + SZENEN[i][0]) return { i, t: t - a, l: SZENEN[i][0] };
      a += SZENEN[i][0];
    }
    return { i: SZENEN.length - 1, t: 0.99, l: 1 };
  }
  // → how bright the sail is now, 0 … 1
  function bild(q, t) {
    const n = Math.floor(t * 16),
      Z = szene(t);
    q.setTransform(1, 0, 0, 1, 0, 0);
    q.globalAlpha = 1;
    // the gate does not hold the film quite still
    q.translate((rnd(n) - 0.5) * 0.9, (rnd(n + 500) - 0.5) * 1.3 + (rnd(n + 77) > 0.985 ? 3 : 0));
    SZENEN[Z.i][1](q, Z.t);
    q.setTransform(1, 0, 0, 1, 0, 0);
    // fades between the scenes
    const aus = Z.i > 0 && Z.i < 7 ? Math.min(1, Math.max(1 - Z.t / 0.35, 1 - (Z.l - Z.t) / 0.35, 0)) : 0;
    if (aus > 0) {
      q.fillStyle = `rgba(6,5,4,${aus})`;
      q.fillRect(0, 0, W, H);
    }
    // scratches that stay for a while, dust
    q.lineWidth = 0.8;
    for (let i = 0; i < 3; i++) {
      const k = Math.floor(t / (2.3 + i)) * 7 + i;
      if (rnd(k) > 0.55) continue;
      const x = W * rnd(k * 3) + 2 * Math.sin(t * 3 + i);
      q.strokeStyle = rnd(k * 5) < 0.6 ? 'rgba(255,252,238,.34)' : 'rgba(10,8,6,.3)';
      q.beginPath();
      q.moveTo(x, 0);
      q.lineTo(x + 2 * rnd(n + i), H);
      q.stroke();
    }
    for (let i = 0; i < 7; i++) {
      q.fillStyle = rnd(n * 3 + i) < 0.5 ? 'rgba(12,9,6,.55)' : 'rgba(255,252,240,.6)';
      q.beginPath();
      q.arc(W * rnd(n * 7 + i), H * rnd(n * 11 + i), 0.4 + 1.3 * rnd(n * 5 + i) ** 3, 0, 6.2832);
      q.fill();
    }
    // darker towards the edge, the lamp flickers, the gate has round corners
    const g = q.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, W * 0.62);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, 'rgba(0,0,0,.55)');
    q.fillStyle = g;
    q.fillRect(0, 0, W, H);
    q.fillStyle = `rgba(0,0,0,${0.05 + 0.07 * rnd(n + 900)})`;
    q.fillRect(0, 0, W, H);
    q.fillStyle = '#000';
    q.beginPath();
    q.rect(0, 0, W, H);
    q.roundRect(3, 3, W - 6, H - 6, 9);
    q.fill('evenodd');
    return SZENEN[Z.i][2] * (1 - aus) * (0.93 + 0.07 * rnd(n + 900));
  }
  // ---------------- the tune of the music box: [beat, semitones above a¹, loudness], three beats a bar ----------------
  const LIED = [],
    SCHLAG = 0.56;
  [
    [0, 7, 3, -12],
    [2, 5, null, -8],
    [3, 0, -5, -12],
    [-1, 2, null, -8],
    [0, 3, 7, -12],
    [8, 7, 5, -7],
    [3, 2, -1, -5],
    [0, null, null, -12],
    [-2, 3, 7, -9],
    [10, 7, 3, -9],
    [8, 5, 2, -7],
    [7, null, 4, -8],
    [0, 3, 7, -12],
    [5, 8, 12, -7],
    [11, 7, 2, -8],
    [0, null, null, -12],
  ].forEach((b, i) => {
    for (let k = 0; k < 3; k++) if (b[k] !== null) LIED.push([i * 3 + k, b[k], 0.75]);
    LIED.push([i * 3, b[3], 0.6]);
    if (i % 2 === 0) LIED.push([i * 3 + 1.5, b[3] + 12, 0.3]);
  });
  LIED.sort((a, b) => a[0] - b[0]);
  const RUNDE = 48 * SCHLAG;
  // ---------------- on the sail ----------------
  const dunkel = () => {
    const h = DN && DN.active && DN.state ? DN.state.sunEl : window.MODE_NOW === 'night' ? -12 : 30;
    return Math.max(0, Math.min(1, (3 - h) / 9));
  };
  let CV = null,
    TEX = null,
    STAUB = null;
  // the beam: bright at the lens, thinning out, dust drawn in it as streaks
  function strahlBild() {
    if (STAUB) return STAUB;
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 128;
    const q = c.getContext('2d'),
      g = q.createLinearGradient(0, 0, 0, 128);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.25, 'rgba(255,255,255,.42)');
    g.addColorStop(1, 'rgba(255,255,255,.1)');
    q.fillStyle = g;
    q.fillRect(0, 0, 64, 128);
    q.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 26; i++) {
      q.fillStyle = `rgba(0,0,0,${0.1 + 0.3 * rnd(i)})`;
      q.fillRect(64 * rnd(i * 3), 0, 1 + 3 * rnd(i * 5), 128);
    }
    STAUB = new THREE.CanvasTexture(c);
    STAUB.colorSpace = THREE.SRGBColorSpace;
    return STAUB;
  }
  const licht = (map, seite) =>
      new THREE.MeshBasicMaterial({
        map,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: seite,
      }),
    NX = 18,
    NZ = 12;
  function aufbau(X) {
    if (!CV) {
      CV = document.createElement('canvas');
      CV.width = W;
      CV.height = H;
      TEX = new THREE.CanvasTexture(CV);
      TEX.colorSpace = THREE.SRGBColorSpace;
      TEX.generateMipmaps = false;
      TEX.minFilter = THREE.LinearFilter;
    }
    const [cx, cy, cz, b, h] = X.sp.segel,
      [lx, ly, lz] = X.sp.projektor,
      G = new THREE.Group(),
      g = new THREE.PlaneGeometry(b, h, NX, NZ),
      m = new THREE.Mesh(g, licht(TEX, THREE.FrontSide)),
      // four sides of a pyramid from the lens to the edge of the picture
      e = [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ].map(([u, v]) => [cx + (u * b * 0.93) / 2, cy + 0.05, cz + (v * h * 0.92) / 2]),
      pos = [],
      uv = [];
    for (let i = 0; i < 4; i++) {
      const p = e[i],
        q = e[(i + 1) % 4];
      pos.push(lx, lz, -(ly - 0.26), p[0], p[2], -p[1], q[0], q[2], -q[1]);
      uv.push(0.5, 1, 0.02, 0, 0.98, 0);
    }
    const s = new THREE.BufferGeometry();
    s.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    s.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    const st = new THREE.Mesh(s, licht(strahlBild(), THREE.DoubleSide));
    for (const o of [m, st]) {
      o.frustumCulled = false;
      o.renderOrder = 3;
      o.userData.noMerge = true;
      G.add(o);
    }
    X.L.group.add(G);
    X.z.film = { G, m, st, g, c: [cx, cy, cz], b, h };
    // (laid on the cloth at once: where it is drawn among other clear things goes by its sphere)
    weht(X, performance.now() / 1000);
    g.computeBoundingSphere();
    g.boundingSphere.radius += 0.2;
  }
  function abbau(X) {
    const F = X.z.film;
    if (!F) return;
    X.z.film = null;
    X.L.group.remove(F.G);
    for (const o of [F.m, F.st]) {
      o.geometry.dispose();
      o.material.dispose();
    }
    markDirty(true);
  }
  // the cloth in the evening air, and the picture on it a finger's breadth in front
  function weht(X, t) {
    const { g, c, b, h } = X.z.film,
      tuch = GBSPASS.tuch,
      p = g.attributes.position;
    X.biege('segel', (x, y, z, o) => {
      const u = (x - c[0]) / b + 0.5,
        // (its height without the bows of the lower edge – close enough)
        v = Math.max(0, Math.min(1, (z - c[2]) / h + 0.5));
      o[0] = x;
      o[1] = y + tuch(u, v, c, b, h, t)[1] - tuch(u, v, c, b, h)[1];
      o[2] = z;
    });
    for (let i = 0; i < p.count; i++) {
      const u = (i % (NX + 1)) / NX,
        v = 1 - Math.floor(i / (NX + 1)) / NZ,
        // (whoever sits on the straw looks along the thing's −y: the left of the picture lies towards its +x)
        q = tuch(0.965 - u * 0.93, 0.04 + v * 0.92, c, b, h, t);
      p.setXYZ(i, q[0], q[2], -(q[1] + 0.012));
    }
    p.needsUpdate = true;
  }
  function start(X) {
    if (S.laeuft) stopp(S.laeuft);
    aufbau(X);
    S.laeuft = X;
    GGMUSIK.still('kino', true); // (one music at a time: the garden's waits for the end of the film)
    S.lampe = 0;
    const q = CV.getContext('2d'),
      F = X.z.film,
      [px, py] = X.welt(X.sp.projektor[0], X.sp.projektor[1]),
      ton = (X.z.ton = GGSPKLANG.schleife('projektor'));
    // (stopped half way it goes on from there)
    let t = X.z.stelle && X.z.stelle < DAUER - 4 ? X.z.stelle : 0,
      acc = 1,
      dreh = 0,
      note = 0,
      runde = 0,
      musik = -2.4,
      hell = 0;
    GGSPKLANG.spiele('ratsche', px, py, { vol: 0.5, rate: 1.6 });
    if (dunkel() < 0.15) GGSPASS.denke('Viel zu hell. Nach Sonnenuntergang sieht man den Fuchs auch.', 4200);
    X.laeuft(dt => {
      const d = Math.min(dt, 0.1);
      t += d;
      musik += d;
      acc += d;
      S.t = X.z.stelle = t;
      if (t >= DAUER) {
        X.z.stelle = 0;
        GGSPKLANG.spiele('ratsche', px, py, { vol: 0.6, rate: 1.3 });
        return void stopp(X);
      }
      // nobody there any more: it does not run for the hedgehogs
      if (Math.hypot(P.x - px, P.y - py) > 45) return void stopp(X);
      if (acc >= TAKT) {
        acc %= TAKT;
        const t0 = performance.now();
        hell = bild(q, t);
        TEX.needsUpdate = true;
        S.ms = performance.now() - t0;
        S.bilder++;
      }
      S.lampe = Math.min(1, S.lampe + d);
      const n = dunkel(),
        an = weich(0, 0.7, S.lampe);
      F.m.material.opacity = an * (0.1 + 0.9 * n);
      F.m.material.color.setScalar(0.5 + 0.35 * n);
      F.st.material.opacity = an * n * (0.014 + 0.03 * hell);
      S.hell = hell * an;
      weht(X, performance.now() / 1000);
      dreh += d * 1.9;
      const [a, b] = X.sp.spulen;
      // (the full reel turns slowly, the empty one fast – and the other way round at the end)
      X.dreh('spule1', a, a, -dreh * (0.8 + (0.5 * t) / DAUER), 'x');
      X.dreh('spule2', b, b, -dreh * (1.5 - (0.6 * t) / DAUER), 'x');
      if (ton) ton.setze(0.75, 1, px, py);
      // the music box beside the projector
      if (musik < 0) return;
      const r = Math.floor(musik / RUNDE);
      if (r !== runde) {
        runde = r;
        note = 0;
      }
      while (note < LIED.length && LIED[note][0] * SCHLAG <= musik - r * RUNDE) {
        const [, h, v] = LIED[note++];
        GGSPKLANG.spiele('spieluhr', px, py, { vol: v, rate: Math.pow(2, h / 12), ref: 14 });
      }
    });
  }
  function stopp(X) {
    if (S.laeuft === X) S.laeuft = null;
    GGMUSIK.still('kino', !!S.laeuft);
    S.lampe = S.hell = 0;
    if (X.z.ton) X.z.ton.aus();
    X.z.ton = null;
    abbau(X);
    X.gerade('segel');
    for (const n of ['spule1', 'spule2']) X.zurueck(n);
    X.laeuft(null);
  }
  const knopf = X => (S.laeuft === X ? 'Film anhalten' : 'Film ab'),
    schalte = X => (S.laeuft === X ? stopp(X) : start(X));
  // the light the sail throws back on the grass and the faces: the one the garden lends (no lamp of our own)
  KERN.lights.borrow({
    id: 'spass:film',
    n: 1,
    prio: 4,
    want: () => !!S.laeuft && dunkel() > 0.3 && S.laeuft.L.group.visible,
    on: ls => {
      ls[0].color.setHex(0xf4e6c6);
      ls[0].distance = 11;
      ls[0].decay = 1.3;
      ls[0].intensity = 0;
    },
    tick: ls => {
      const X = S.laeuft;
      if (!X) return;
      const s = X.sp.segel,
        // (a hand's breadth behind the cloth: it lights the grass and the faces from there, and not the picture itself)
        q = X.welt(s[0], s[1] - 0.3);
      ls[0].position.copy(V(q[0], q[1], X.hoch(s[2])));
      ls[0].intensity = 7 * S.hell * dunkel();
    },
  });
  function setzen(X, i) {
    const b = X.sp.plaetze[i],
      q = X.welt(b[0], b[1]),
      v = X.welt(b[0], b[1] + 0.62),
      s = X.welt(X.sp.segel[0], X.sp.segel[1]);
    PLAY.sit({
      x: q[0],
      y: q[1],
      eye: X.hoch(b[2]) + 0.76,
      yaw: (Math.atan2(s[0] - q[0], s[1] - q[1]) * 180) / Math.PI, // the sail before one
      pitch: 5,
      kind: 'sit',
      leaveLabel: 'Aufstehen',
      primary: () => schalte(X),
      primaryLabel: () => knopf(X),
      back: [v[0], v[1], KERN.ground(v[0], v[1])],
    });
  }
  GGSPASS.art('freiluftkino', {
    melde(X) {
      return [
        {
          r: 1.5,
          prio: 0.3,
          pos: () => {
            const q = X.welt(X.sp.projektor[0], X.sp.projektor[1]);
            return [q[0], q[1], X.hoch(1)];
          },
          label: () => knopf(X),
          run: () => schalte(X),
        },
        ...X.sp.plaetze.map((b, i) => ({
          r: 1.15,
          pos: () => {
            const q = X.welt(b[0], b[1]);
            return [q[0], q[1], X.hoch(0.6)];
          },
          label: () => 'Auf den Strohballen setzen',
          run: () => setzen(X, i),
        })),
      ];
    },
    weg(X) {
      if (S.laeuft === X) S.laeuft = null;
      if (X.z.ton) X.z.ton.aus();
      X.z.ton = null;
      abbau(X);
    },
  });
  return { S, bild, szene, start, stopp, dunkel, DAUER, W, H, LIED };
})();
window.GGSPFILM = GGSPFILM;
