// ===================== V27c: the screen of the router, alive (GGFSCHIRM) =====================
// While the machine is watched its control shows what a control shows: where the axes stand (from the corner of the stop, in millimetres), tool and speed, the step and
// the next one, the way over the board, how far it is. While the measures are typed in it shows the three fields. One small canvas on the face of the screen
// (FTEILE.SCHIRM), drawn anew at most six times a second and only when a figure has changed. No maker, no logo.
//   const Q = GGFSCHIRM.neu()     Q.m the mesh in the rig's frame     Q.male(w, prog, t, clock, runs) → true when it was drawn anew     Q.frei()
import * as THREE from 'three';
import { FWORT } from '../fert/fert_wort.js';
import { FBAHN } from '../fert/fert_bahn.js';
import { FTEILE } from '../fert/fert_mod_fraese_teile.js';
export const GGFSCHIRM = (() => {
  const { min, max, abs, floor, ceil, round } = Math,
    clamp = (v, a, b) => max(a, min(b, v)),
    ort = (x, y, z) => new THREE.Vector3(x, z, -y),
    minsek = t => floor(t / 60) + ':' + String(floor(t % 60)).padStart(2, '0'),
    SCHIRM = FTEILE.SCHIRM; // its middle p, w × h, the directions right r, up o, to the one who looks n (fert/fert_mod_fraese_gestell.js)
  function neu() {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 320;
    const x = c.getContext('2d'),
      tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(SCHIRM.w, SCHIRM.h),
      new THREE.MeshBasicMaterial({ map: tex, color: 0xd8d8d8 })
    );
    m.name = 'fert:schirm';
    m.userData.noMerge = true;
    m.quaternion.setFromRotationMatrix(
      new THREE.Matrix4().makeBasis(ort(...SCHIRM.r), ort(...SCHIRM.o), ort(...SCHIRM.n))
    );
    m.position.copy(ort(...SCHIRM.p.map((v, i) => v + SCHIRM.n[i] * 0.0006)));
    let was = '',
      zuletzt = -1;
    function male(w, P, t, uhr, laeuft) {
      if (!x || !x.fillText || uhr - zuletzt < 0.16) return false;
      const s = w.s,
        f = (v, n = 7) =>
          (v < 0 ? '−' : ' ') +
          abs(v)
            .toFixed(2)
            .padStart(n - 1, '0')
            .replace('.', ','),
        p = P.platz[0],
        // as the control counts: from the corner of the stop, to the right and to the back, up from the table
        X = (p[0] + P.R.b / 2000 - w.x) * 1000,
        Y = (p[1] + P.R.l / 2000 - w.y) * 1000,
        Z = w.z * 1000,
        tipp = s.art === 'eingeben' ? (t - s.t0) / s.t : 1,
        key = [f(X), f(Y), f(Z), s.id, w.wz, round(w.rpm / 50), tipp < 1 ? floor(tipp * 24) : ''].join();
      if (key === was) return false;
      was = key;
      zuletzt = uhr;
      const text = (t, a, b, g, c, fett = 500, r = 'left') => {
          x.font = `${fett} ${g}px ui-monospace, Menlo, Consolas, monospace`;
          x.fillStyle = c;
          x.textAlign = r;
          x.fillText(t, a, b);
        },
        hell = '#dfeceb',
        matt = '#7fa3a6';
      x.fillStyle = '#10201f';
      x.fillRect(0, 0, 512, 320);
      x.fillStyle = '#1d3a3c';
      x.fillRect(0, 0, 512, 26);
      x.fillStyle = s.hand ? '#e0b44c' : '#5fc97a';
      x.fillRect(10, 8, 11, 11);
      text(s.hand ? 'Wartet auf dich' : laeuft ? 'Läuft' : 'Hält', 30, 18, 14, hell, 600);
      text(minsek(t) + ' / ' + minsek(P.t), 502, 18, 13, matt, 500, 'right');
      if (s.art === 'eingeben') {
        // three fields, filled one after the other
        text('Maße des Rohlings in Millimetern', 22, 62, 17, hell, 600);
        [
          ['Länge', P.R.l],
          ['Breite', P.R.b],
          ['Dicke', P.R.h],
        ].forEach(([n, v], i) => {
          const y = 84 + i * 58,
            u = clamp(tipp * 3.6 - i, 0, 1),
            z = String(v).replace('.', ',');
          text(n, 22, y + 30, 20, matt);
          x.fillStyle = u > 0 && u < 1 ? '#27494b' : '#182e2f';
          x.fillRect(140, y, 200, 44);
          text(
            z.slice(0, ceil(u * z.length)) + (u > 0 && u < 1 && floor(uhr * 3) % 2 ? '|' : ''),
            156,
            y + 31,
            26,
            hell,
            600
          );
        });
        x.fillStyle = tipp > 0.86 ? '#3f8f56' : '#24423a';
        x.fillRect(370, 200, 120, 44);
        text('Start', 430, 229, 20, hell, 600, 'center');
        text('Nullpunkt: Ecke am Anschlag', 22, 296, 14, matt);
      } else {
        [
          ['X', X],
          ['Y', Y],
          ['Z', Z],
        ].forEach(([n, v], i) => {
          text(n, 16, 66 + i * 38, 24, matt, 600);
          text(f(v), 46, 66 + i * 38, 26, hell, 600);
        });
        const q = w.wz && FBAHN.WZ[w.wz];
        text(q ? `T${String(q.nr).padStart(2, '0')} ${FWORT.wer(w.wz, P.B)}` : 'kein Fräser', 16, 180, 16, hell);
        text(round(w.rpm / 10) * 10 + ' U/min', 16, 204, 16, w.rpm > 60 ? hell : matt);
        x.fillStyle = '#27494b';
        x.fillRect(8, 222, 224, 26);
        text(s.text, 16, 240, 14, hell, 600);
        text((P.schritte[w.i + 1] || { text: 'Ende' }).text, 16, 266, 14, matt);
        // the board from above, the way that is done of this step, where the tool stands
        const k = min(230 / P.R.b, 262 / P.R.l),
          a = 376 - (P.R.b * k) / 2,
          b = 168 + (P.R.l * k) / 2;
        x.fillStyle = '#a98250';
        x.fillRect(a, b - P.R.l * k, P.R.b * k, P.R.l * k);
        if (s.art === 'bahn') {
          x.strokeStyle = '#eef6f5';
          x.lineWidth = 1.6;
          x.beginPath();
          let auf = true;
          for (let i = max(2, w.k - 260); i <= w.k; i++) {
            const e = s.P[i];
            if (!e[4]) {
              auf = true;
              continue;
            }
            const u = a + (P.R.b / 2 + e[1]) * k,
              v = b - (P.R.l / 2 - e[0]) * k;
            if (auf) x.moveTo(u, v);
            else x.lineTo(u, v);
            auf = false;
          }
          x.lineTo(a + X * k, b - Y * k);
          x.stroke();
        }
        x.fillStyle = '#d8503c';
        x.fillRect(a + X * k - 9, b - Y * k - 1, 18, 2);
        x.fillRect(a + X * k - 1, b - Y * k - 9, 2, 18);
        x.fillStyle = '#27494b';
        x.fillRect(16, 292, 480, 8);
        x.fillStyle = '#5fc97a';
        x.fillRect(16, 292, (480 * t) / P.t, 8);
      }
      tex.needsUpdate = true;
      return true;
    }
    return {
      m,
      male,
      frei() {
        tex.dispose();
        m.material.dispose();
      },
    };
  }
  return { neu };
})();
