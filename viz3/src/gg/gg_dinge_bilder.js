// ===================== natur-aussen: the pictures the new things wear, drawn in the page when first used (GGBILDER) =====================
// Each: (q, c, rnd) → [repeat across, repeat up] in pictures per metre (q the canvas' context, c the canvas – set its size –, rnd a stream of random
// numbers). At most 512 px, nothing loaded. gg_dinge.js bild() asks here first.
export const GGBILDER = (() => {
  const TAU = Math.PI * 2;
  const groesse = (c, w, h = w) => {
    c.width = w;
    c.height = h;
  };
  // tiles: what runs over an edge comes in again on the other side
  function wieder(w, h, x, y, r, fn) {
    for (const dx of [-w, 0, w])
      for (const dy of [-h, 0, h])
        if (x + dx > -r && x + dx < w + r && y + dy > -r && y + dy < h + r) fn(x + dx, y + dy);
  }
  return {
    // the cut end of a stem: rings that are not round, darker heart, cracks from the middle, the saw's traces, the bark's rim
    stirn(q, c, rnd) {
      groesse(c, 256);
      const m = 128 + 9,
        n = 128 - 6,
        f = [rnd() * 6, rnd() * 6, rnd() * 6],
        rr = (a, r) =>
          r * (1 + 0.045 * Math.sin(a * 2 + f[0]) + 0.03 * Math.sin(a * 3 + f[1]) + 0.012 * Math.sin(a * 7 + f[2]));
      q.fillStyle = '#caa676';
      q.fillRect(0, 0, 256, 256);
      const g = q.createRadialGradient(m, n, 4, m, n, 120);
      g.addColorStop(0, 'rgba(120,74,40,0.75)');
      g.addColorStop(0.35, 'rgba(158,108,62,0.45)');
      g.addColorStop(0.75, 'rgba(214,180,130,0.25)');
      g.addColorStop(1, 'rgba(222,192,146,0.4)');
      q.fillStyle = g;
      q.fillRect(0, 0, 256, 256);
      let r = 3;
      while (r < 150) {
        q.beginPath();
        for (let i = 0; i <= 60; i++) {
          const a = (i / 60) * TAU,
            k = rr(a, r) + (rnd() - 0.5) * 0.5;
          q[i ? 'lineTo' : 'moveTo'](m + Math.cos(a) * k, n + Math.sin(a) * k);
        }
        q.strokeStyle = `rgba(104,66,34,${0.18 + rnd() * 0.3})`;
        q.lineWidth = 0.6 + rnd() * 0.9;
        q.stroke();
        r += 2.2 + rnd() * 3.6;
      }
      // the saw: fine parallel scratches
      for (let i = 0; i < 130; i++) {
        const y = rnd() * 256;
        q.strokeStyle = `rgba(${rnd() > 0.5 ? '255,236,200' : '90,60,34'},${0.05 + rnd() * 0.07})`;
        q.lineWidth = 0.7;
        q.beginPath();
        q.moveTo(0, y);
        q.quadraticCurveTo(128, y + 14, 256, y + 3);
        q.stroke();
      }
      // cracks
      for (let i = 0; i < 6; i++) {
        let a = rnd() * TAU,
          x = m,
          y = n;
        const L = i < 2 ? 100 : 30 + rnd() * 50;
        q.strokeStyle = 'rgba(46,28,16,0.85)';
        q.lineWidth = i < 2 ? 2.1 : 1.1;
        q.beginPath();
        q.moveTo(x, y);
        for (let k = 0; k < L; k += 7) {
          a += (rnd() - 0.5) * 0.22;
          x += Math.cos(a) * 7;
          y += Math.sin(a) * 7;
          q.lineTo(x, y);
        }
        q.stroke();
      }
      q.strokeStyle = 'rgba(84,60,40,0.9)';
      q.lineWidth = 7;
      q.beginPath();
      q.arc(128, 128, 123, 0, TAU);
      q.stroke();
      return [1, 1];
    },
    // pressed straw: thousands of stalks, most along the bale
    stroh(q, c, rnd) {
      groesse(c, 256);
      q.fillStyle = '#9c7d3e';
      q.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 2600; i++) {
        const x = rnd() * 256,
          y = rnd() * 256,
          l = 10 + rnd() * 34,
          a = (rnd() - 0.5) * (rnd() < 0.22 ? 2.6 : 0.7),
          h = 40 + rnd() * 9,
          li = 36 + rnd() * 40;
        q.strokeStyle = `hsla(${h},${44 + rnd() * 22}%,${li}%,0.85)`;
        q.lineWidth = 0.7 + rnd() * 1.5;
        wieder(256, 256, x, y, 40, (X, Y) => {
          q.beginPath();
          q.moveTo(X - (Math.cos(a) * l) / 2, Y - (Math.sin(a) * l) / 2);
          q.lineTo(X + (Math.cos(a) * l) / 2, Y + (Math.sin(a) * l) / 2);
          q.stroke();
        });
      }
      return [1 / 0.42, 1 / 0.42];
    },
    // willow woven round stakes: rods over and under, each its own tone, dark where they dive
    geflecht(q, c, rnd) {
      groesse(c, 256);
      q.fillStyle = '#3c2816';
      q.fillRect(0, 0, 256, 256);
      const n = 8,
        z = 20,
        w = 256 / n,
        h = 256 / z;
      for (let j = 0; j < z; j++) {
        const t = 25 + rnd() * 12,
          s = 38 + rnd() * 16;
        for (let i = 0; i < n; i++) {
          if ((i + j) % 2) {
            // the stake shows
            q.fillStyle = `hsl(29,38%,${30 + rnd() * 6}%)`;
            q.fillRect(i * w + w * 0.36, j * h, w * 0.28, h);
            continue;
          }
          const x = i * w - w * 0.22,
            g = q.createLinearGradient(0, j * h, 0, (j + 1) * h);
          g.addColorStop(0, `hsl(${t},${s}%,24%)`);
          g.addColorStop(0.35, `hsl(${t + 3},${s}%,${52 + rnd() * 9}%)`);
          g.addColorStop(0.7, `hsl(${t},${s}%,38%)`);
          g.addColorStop(1, `hsl(${t},${s}%,17%)`);
          q.fillStyle = g;
          for (const dx of i === 0 ? [0, 256] : [0]) {
            q.beginPath();
            q.ellipse(x + dx + w * 0.72, j * h + h / 2, w * 0.76, h * 0.47, (rnd() - 0.5) * 0.05, 0, TAU);
            q.fill();
          }
        }
      }
      for (let i = 0; i < 700; i++) {
        q.fillStyle = `rgba(${rnd() > 0.5 ? '240,205,150' : '30,18,8'},${0.05 + rnd() * 0.12})`;
        q.fillRect(rnd() * 256, rnd() * 256, 3 + rnd() * 9, 1);
      }
      return [1 / 0.3, 1 / 0.24];
    },
    // a sheep's fleece: curls of creamy wool, darker between them
    fell(q, c, rnd) {
      groesse(c, 256);
      q.fillStyle = '#b9ab90';
      q.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 1500; i++) {
        const x = rnd() * 256,
          y = rnd() * 256,
          l = 7 + rnd() * 14,
          a = rnd() * TAU,
          k = (rnd() - 0.5) * 2.2,
          li = 68 + rnd() * 24;
        q.strokeStyle = `hsla(${38 + rnd() * 8},${16 + rnd() * 14}%,${li}%,0.7)`;
        q.lineWidth = 1.2 + rnd() * 2.2;
        wieder(256, 256, x, y, 24, (X, Y) => {
          q.beginPath();
          q.moveTo(X, Y);
          q.quadraticCurveTo(
            X + Math.cos(a) * l,
            Y + Math.sin(a) * l,
            X + Math.cos(a + k) * l * 1.5,
            Y + Math.sin(a + k) * l * 1.5
          );
          q.stroke();
        });
      }
      return [1 / 0.36, 1 / 0.36];
    },
  };
})();
