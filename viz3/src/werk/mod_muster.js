// ===================== V25 maschinen: what the machines' surfaces look like (MODMUSTER, pure: numbers and a 2D context) =====================
//   detail(n)     n × n × 4 bytes, repeating without a seam: R fine scratches along u, G clouds, B grain, A spots – one repeat is half a metre
//   zeichne(q)    paints the sheet of pictures (MODFORM.BILD): scales, signs, switch plates, a type plate without a name
// werk/mod_stoff.js makes the material of them.
import { MODFORM } from './mod_form.js';
export const MODMUSTER = (() => {
  const { BILD, N, zufall } = MODFORM;
  function detail(n = 256) {
    const D = new Uint8Array(n * n * 4),
      // value noise on a grid that closes: g cells over the edge
      gitter = (g, saat, gy = g) => {
        const z = zufall(saat),
          V = Float32Array.from({ length: g * gy }, () => z());
        return (u, v) => {
          const x = u * g,
            y = v * gy,
            i = Math.floor(x),
            j = Math.floor(y),
            f = x - i,
            h = y - j,
            a = f * f * (3 - 2 * f),
            b = h * h * (3 - 2 * h),
            w = (p, q) => V[(((q % gy) + gy) % gy) * g + (((p % g) + g) % g)];
          return (w(i, j) * (1 - a) + w(i + 1, j) * a) * (1 - b) + (w(i, j + 1) * (1 - a) + w(i + 1, j + 1) * a) * b;
        };
      },
      O = [4, 9, 19, 41].map((g, k) => gitter(g, 11 + k)),
      F = [gitter(3, 31), gitter(7, 37), gitter(23, 41)],
      // scratches: long along u, thin across
      R = Float32Array.from({ length: n * n }),
      z = zufall(77);
    for (let i = 0; i < 520; i++) {
      const y = Math.floor(z() * n),
        x = Math.floor(z() * n),
        l = Math.floor(n * (0.08 + 0.7 * z() * z())),
        s = 0.18 + 0.8 * z() * z(),
        k = (z() - 0.5) * 0.02;
      for (let q = 0; q < l; q++) {
        const e = Math.min(1, Math.min(q, l - q) / 10),
          p = ((Math.round(y + q * k) + n) % n) * n + ((x + q) % n);
        R[p] = Math.min(1, R[p] + s * e);
      }
    }
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const u = i / n,
          v = j / n,
          p = j * n + i,
          c = O[0](u, v) * 0.45 + O[1](u, v) * 0.28 + O[2](u, v) * 0.17 + O[3](u, v) * 0.1,
          a = F[0](u, v) * 0.5 + F[1](u, v) * 0.33 + F[2](u, v) * 0.17;
        D[4 * p] = Math.round(255 * Math.min(1, R[p]));
        D[4 * p + 1] = Math.round(255 * Math.max(0, Math.min(1, (c - 0.5) * 1.7 + 0.5)));
        D[4 * p + 2] = Math.round(255 * z());
        D[4 * p + 3] = Math.round(255 * Math.max(0, Math.min(1, (a - 0.5) * 1.9 + 0.5)));
      }
    return D;
  }

  const HAND = '"Segoe Print", "Bradley Hand", "Comic Sans MS", cursive, sans-serif',
    KLAR = 'system-ui, "Segoe UI", sans-serif';
  function zeichne(q) {
    q.fillStyle = '#9a9d9e';
    q.fillRect(0, 0, N, N);
    const in_ = (k, f) => {
        const [x, y, w, h] = BILD[k];
        q.save();
        q.beginPath();
        q.rect(x, y, w, h);
        q.clip();
        q.translate(x, y);
        f(w, h);
        q.restore();
      },
      grund = (w, h, c) => {
        q.fillStyle = c;
        q.fillRect(0, 0, w, h);
      },
      wort = (t, x, y, px, c, fett = 700, mitte = 'center', art = KLAR) => {
        q.font = `${fett} ${px}px ${art}`;
        q.textAlign = mitte;
        q.textBaseline = 'middle';
        q.fillStyle = c;
        q.fillText(t, x, y);
      },
      strich = (P, c, b, zu) => {
        q.strokeStyle = c;
        q.lineWidth = b;
        q.lineCap = 'round';
        q.lineJoin = 'round';
        q.beginPath();
        P.forEach((p, i) => q[i ? 'lineTo' : 'moveTo'](p[0], p[1]));
        if (zu) q.closePath();
        q.stroke();
      },
      kreis = (x, y, r, c, b) => {
        q.beginPath();
        q.arc(x, y, r, 0, 7);
        if (b) {
          q.strokeStyle = c;
          q.lineWidth = b;
          q.stroke();
        } else {
          q.fillStyle = c;
          q.fill();
        }
      },
      // years of hands and dust on it
      alt = (w, h, n, saat) => {
        const z = zufall(saat);
        for (let i = 0; i < n; i++) {
          q.fillStyle = z() < 0.5 ? 'rgba(60,48,30,.10)' : 'rgba(255,250,235,.12)';
          q.fillRect(z() * w, z() * h, 1 + z() * 7, 0.6 + z() * 1.4);
        }
      };
    in_('massband', (w, h) => {
      grund(w, h, '#e6d264');
      for (let i = 0; i <= 500; i += 2) {
        const x = (i / 500) * w,
          l = i % 50 === 0 ? 12 : i % 10 === 0 ? 9 : 4.5;
        q.fillStyle = '#1b1b1b';
        q.fillRect(x - (i % 10 ? 0.25 : 0.6), 0, i % 10 ? 0.5 : 1.2, l);
      }
      for (let c = 1; c < 50; c++)
        if (c % 5 === 0) wort(String(c), (c / 50) * w, 17.5, 10, c % 10 ? '#1b1b1b' : '#b3261c', 700);
      alt(w, h, 90, 3);
    });
    in_('gehrung', (w, h) => {
      grund(w, h, '#c9ccce');
      const c = w / 2,
        y0 = -60;
      for (let g = -60; g <= 60; g++) {
        const a = (g * Math.PI) / 180,
          r1 = 118,
          r0 = g % 15 === 0 ? 98 : g % 5 === 0 ? 106 : 112;
        strich([[c + Math.sin(a) * r0 * 1.02, y0 + Math.cos(a) * r0], [c + Math.sin(a) * r1 * 1.02, y0 + Math.cos(a) * r1]], '#1d1f20', g % 5 ? 0.5 : 1.1); // prettier-ignore
        if (g % 15 === 0) wort(String(Math.abs(g)), c + Math.sin(a) * 88, y0 + Math.cos(a) * 88, 10, '#1d1f20', 700);
      }
      alt(w, h, 50, 5);
    });
    in_('hoehe', (w, h) => {
      grund(w, h, '#e9e7de');
      for (let i = 0; i <= 100; i++) {
        const y = h - (i / 100) * h;
        q.fillStyle = '#1b1b1b';
        q.fillRect(0, y - 0.4, i % 10 === 0 ? 15 : i % 2 ? 6 : 9, i % 10 ? 0.6 : 1.3);
        if (i % 10 === 0 && i && i < 100) wort(String(i / 2), 23, y, 9.5, i % 20 ? '#1b1b1b' : '#b3261c', 700);
      }
      alt(w, h, 60, 7);
    });
    in_('schalter', (w, h) => {
      grund(w, h, '#1f2123');
      kreis(w / 2, 30, 17, '#3a3d40');
      kreis(w / 2, 66, 17, '#3a3d40');
      wort('I', 9, 30, 13, '#e8e8e4', 800);
      wort('0', 9, 66, 13, '#e8e8e4', 800);
      q.fillStyle = '#e8e8e4';
      q.fillRect(6, h - 7, w - 12, 1.4);
      alt(w, h, 20, 9);
    });
    in_('notaus', (w, h) => {
      grund(w, h, '#eabf1c');
      q.save();
      q.translate(w / 2, h / 2);
      for (const [t, a] of [
        ['NOT', 0],
        ['AUS', Math.PI],
      ]) {
        q.save();
        q.rotate(a);
        wort(t, 0, -25, 11, '#1b1b1b', 800);
        q.restore();
      }
      q.restore();
      kreis(w / 2, h / 2, 17.5, '#b99512');
      alt(w, h, 16, 11);
    });
    in_('schild', (w, h) => {
      grund(w, h, '#b9bec1');
      q.fillStyle = '#24282b';
      q.fillRect(3, 3, w - 6, 12);
      wort('HOLZMASCHINE', w / 2, 9.2, 8, '#e4e8ea', 700);
      [
        'Baujahr       2019',
        'Spannung    230 V ~',
        'Leistung      2,1 kW',
        'Drehzahl     2800 /min',
        'Gewicht      140 kg',
      ].forEach((t, i) => wort(t, 6, 22 + i * 8.3, 6.6, '#1d2022', 600, 'left'));
      for (const [x, y] of [
        [3, 3],
        [w - 3, 3],
        [3, h - 3],
        [w - 3, h - 3],
      ])
        kreis(x, y, 1.6, '#6c7174');
      alt(w, h, 40, 13);
    });
    // what one wears: white on blue, plain drawings of our own
    const gebot = (k, f) =>
      in_(k, (w, h) => {
        grund(w, h, '#d9dcda');
        kreis(w / 2, h / 2, w / 2 - 2, '#1f5fa8');
        kreis(w / 2, h / 2 - 3, 10, '#f3f5f5');
        q.fillStyle = '#f3f5f5';
        q.beginPath();
        q.ellipse(w / 2, h - 7, 14, 8, 0, 0, 7);
        q.fill();
        f(w / 2, h / 2 - 3);
      });
    gebot('auge', (x, y) => {
      strich([[x - 10, y - 1], [x + 10, y - 1]], '#1f5fa8', 2.4); // prettier-ignore
      kreis(x - 4.4, y - 0.5, 3.4, '#1f5fa8', 1.8);
      kreis(x + 4.4, y - 0.5, 3.4, '#1f5fa8', 1.8);
    });
    gebot('ohr', (x, y) => {
      q.strokeStyle = '#1f5fa8';
      q.lineWidth = 2.4;
      q.beginPath();
      q.arc(x, y - 1, 11.5, Math.PI, 0);
      q.stroke();
      q.fillStyle = '#f3f5f5';
      q.fillRect(x - 15, y - 4, 6, 11);
      q.fillRect(x + 9, y - 4, 6, 11);
    });
    gebot('staub', (x, y) => {
      q.fillStyle = '#1f5fa8';
      q.beginPath();
      q.ellipse(x, y + 4.5, 7, 4.6, 0, 0, 7);
      q.fill();
      strich([[x - 10, y], [x - 6, y + 3]], '#1f5fa8', 1.6); // prettier-ignore
      strich([[x + 10, y], [x + 6, y + 3]], '#1f5fa8', 1.6); // prettier-ignore
    });
    const dreieck = (w, h) => {
      grund(w, h, '#d9dcda');
      q.fillStyle = '#eebd14';
      q.beginPath();
      q.moveTo(w / 2, 3);
      q.lineTo(w - 4, h - 5);
      q.lineTo(4, h - 5);
      q.closePath();
      q.fill();
      strich([[w / 2, 4], [w - 5, h - 6], [5, h - 6]], '#17181a', 3, true); // prettier-ignore
    };
    in_('hand', (w, h) => {
      dreieck(w, h);
      // a hand and a toothed disc
      kreis(w / 2 + 6, h - 15, 6.5, '#17181a');
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        strich([[w / 2 + 6 + Math.cos(a) * 6, h - 15 + Math.sin(a) * 6], [w / 2 + 6 + Math.cos(a + 0.3) * 9, h - 15 + Math.sin(a + 0.3) * 9]], '#17181a', 1.6); // prettier-ignore
      }
      for (let i = 0; i < 4; i++) strich([[w / 2 - 14, h - 21 + i * 4], [w / 2 - 4, h - 22 + i * 4]], '#17181a', 2.4); // prettier-ignore
    });
    in_('strom', (w, h) => {
      dreieck(w, h);
      q.fillStyle = '#17181a';
      q.beginPath();
      q.moveTo(w / 2 + 4, 15);
      q.lineTo(w / 2 - 6, 30);
      q.lineTo(w / 2 - 0.5, 30);
      q.lineTo(w / 2 - 4, 40);
      q.lineTo(w / 2 + 6, 26);
      q.lineTo(w / 2 + 0.5, 26);
      q.closePath();
      q.fill();
    });
    const zeiger = (k, L, unten, win, f = '#f1f0ea') =>
      in_(k, (w, h) => {
        grund(w, h, '#2a2d30');
        kreis(w / 2, h / 2, w / 2 - 2, f);
        const c = w / 2;
        L.forEach((t, i) => {
          const a = ((-135 + (270 * i) / (L.length - 1)) * Math.PI) / 180 - Math.PI / 2;
          strich([[c + Math.cos(a) * 42, c + Math.sin(a) * 42], [c + Math.cos(a) * 34, c + Math.sin(a) * 34]], '#1b1c1e', 2.2); // prettier-ignore
          wort(t, c + Math.cos(a) * 25, c + Math.sin(a) * 25, 10, '#1b1c1e', 700);
        });
        wort(unten, c, c + 25, 9.5, '#1b1c1e', 600);
        const a = ((-135 + 270 * win) * Math.PI) / 180 - Math.PI / 2;
        strich([[c - Math.cos(a) * 9, c - Math.sin(a) * 9], [c + Math.cos(a) * 34, c + Math.sin(a) * 34]], '#b3261c', 3.2); // prettier-ignore
        kreis(c, c, 5, '#1b1c1e');
      });
    zeiger('uhr', ['0', '2', '4', '6', '8', '10'], 'bar', 0.62);
    zeiger('drehzahl', ['0', '1', '2', '3'], 'm/min', 0.36);
    in_('anzeige', (w, h) => {
      grund(w, h, '#1d2022');
      q.fillStyle = '#b8c99a';
      q.fillRect(5, 5, w - 10, h - 10);
      wort('35,0', w / 2 + 6, h / 2 + 0.8, 16, '#20281a', 700);
    });
    in_('pfeil', (w, h) => {
      grund(w, h, '#e9e7de');
      strich([[8, h / 2], [w - 16, h / 2]], '#1d1f20', 4); // prettier-ignore
      strich([[w - 26, 5], [w - 12, h / 2], [w - 26, h - 5]], '#1d1f20', 4); // prettier-ignore
    });
    in_('kamm', (w, h) => {
      grund(w, h, '#3b4044');
      for (let i = 0; i < 6; i++) {
        q.fillStyle = '#0e1011';
        q.fillRect(5, 4 + i * 6, w - 10, 3);
        q.fillStyle = '#5b6165';
        q.fillRect(5, 7 + i * 6, w - 10, 0.8);
      }
    });
    in_('naht', (w, h) => {
      grund(w, h, '#e3b51c');
      q.fillStyle = '#1b1b1b';
      for (let i = -1; i < 7; i++) {
        q.beginPath();
        q.moveTo(i * 22, h);
        q.lineTo(i * 22 + 11, h);
        q.lineTo(i * 22 + 11 + h, 0);
        q.lineTo(i * 22 + h, 0);
        q.closePath();
        q.fill();
      }
      alt(w, h, 40, 15);
    });
    in_('zettel', (w, h) => {
      grund(w, h, '#f0ebda');
      q.fillStyle = 'rgba(120,100,60,.10)';
      for (let i = 0; i < 6; i++) q.fillRect(0, 9 + i * 10, w, 0.8);
      wort('Eiche', w / 2, 15, 15, '#24324a', 700, 'center', HAND);
      wort('2 Umdrehungen', w / 2, 33, 10.5, '#24324a', 500, 'center', HAND);
      wort('je Durchgang!', w / 2, 47, 10.5, '#24324a', 500, 'center', HAND);
    });
    in_('karton', (w, h) => {
      grund(w, h, '#b48f61');
      q.fillStyle = 'rgba(90,62,30,.12)';
      for (let i = 0; i < 32; i++) q.fillRect(i * 4, 0, 1.4, h);
      q.fillStyle = 'rgba(214,190,140,.85)';
      q.fillRect(0, h / 2 - 5, w, 10);
      alt(w, h, 40, 17);
    });
    in_('etikett', (w, h) => {
      grund(w, h, '#f4f2ea');
      strich([[3, 3], [w - 3, 3], [w - 3, h - 3], [3, h - 3]], '#6b4a2c', 1, true); // prettier-ignore
      wort('STIRNHOLZ', w / 2, 13, 10, '#4a321d', 700);
      wort('Eiche · geölt', w / 2, 27, 8, '#4a321d', 500);
    });
    in_('leim', (w, h) => {
      grund(w, h, '#f4f2ea');
      q.fillStyle = '#b3261c';
      q.fillRect(0, 0, w, 20);
      wort('HOLZLEIM', w / 2, 10.5, 12, '#f4f2ea', 800);
      wort('D3', w / 2, 36, 21, '#24282b', 800);
      wort('wasserfest', w / 2, 54, 9, '#24282b', 600);
      alt(w, h, 14, 19);
    });
    in_('oel', (w, h) => {
      grund(w, h, '#3d5a3f');
      wort('HOLZÖL', w / 2, 17, 15, '#efe9d2', 800);
      wort('für Schneidbretter', w / 2, 35, 8.4, '#efe9d2', 600);
      alt(w, h, 14, 21);
    });
    in_('korn', (w, h) => {
      grund(w, h, '#6d3826');
      wort('80', w / 2, h / 2, 15, '#e8ddd0', 700);
    });
    in_('stirn', (w, h) => {
      grund(w, h, '#c79a63');
      const c = w / 2,
        z = zufall(23),
        F = [z() * 6, z() * 6, z() * 6],
        rr = (a, r) =>
          r * (1 + 0.05 * Math.sin(a * 2 + F[0]) + 0.03 * Math.sin(a * 3 + F[1]) + 0.012 * Math.sin(a * 7 + F[2]));
      const ring = (r, f, b) => {
        q.strokeStyle = f;
        q.lineWidth = b;
        q.beginPath();
        for (let i = 0; i <= 48; i++) {
          const a = (i / 48) * 2 * Math.PI,
            k = rr(a, r);
          q[i ? 'lineTo' : 'moveTo'](c + 5 + Math.cos(a) * k, c - 3 + Math.sin(a) * k);
        }
        q.stroke();
      };
      for (let r = 26; r > 2; r -= 2) ring(r, 'rgba(150,92,48,.35)', 2.4); // the darker heart
      for (let r = 3; r < 84; r += 2 + z() * 2.6)
        ring(r, `rgba(110,66,30,${(0.28 + z() * 0.35).toFixed(2)})`, 0.7 + z() * 0.7);
      for (let i = 0; i < 7; i++) {
        const a = z() * 6.28,
          l = i < 2 ? 70 : 26 + z() * 30;
        strich([[c + 5, c - 3], [c + 5 + Math.cos(a + 0.06) * l * 0.5, c - 3 + Math.sin(a + 0.06) * l * 0.5], [c + 5 + Math.cos(a) * l, c - 3 + Math.sin(a) * l]], 'rgba(58,34,16,.75)', i < 2 ? 1.5 : 0.8); // prettier-ignore
      }
      for (let i = 0; i < 60; i++) {
        q.fillStyle = 'rgba(255,240,210,.10)';
        q.fillRect(0, z() * h, w, 0.8);
      }
    });
    in_('brettstirn', (w, h) => {
      grund(w, h, '#c1935c');
      const z = zufall(29);
      for (let i = 0; i < 16; i++) {
        q.strokeStyle = `rgba(104,62,28,${(0.3 + z() * 0.3).toFixed(2)})`;
        q.lineWidth = 0.9 + z();
        q.beginPath();
        q.arc(w * 0.46, h * 2.1, 40 + i * 6.2, 0, 7);
        q.stroke();
      }
    });
    // glued strips standing on end, each with its own rings and tone
    in_('stirnbrett', (w, h) => {
      const z = zufall(41),
        nx = 12,
        ny = 7;
      for (let i = 0; i < nx; i++)
        for (let j = 0; j < ny; j++) {
          const x = (i * w) / nx,
            y = (j * h) / ny + (i % 2 ? -h / ny / 2 : 0),
            t = z();
          for (const yy of [y, y + h]) {
            q.save();
            q.beginPath();
            q.rect(x, yy, w / nx, h / ny);
            q.clip();
            q.fillStyle = `rgb(${Math.round(150 + t * 46)},${Math.round(103 + t * 38)},${Math.round(60 + t * 28)})`;
            q.fillRect(x, yy, w / nx, h / ny);
            const cx = x + (z() * 3 - 1) * 16,
              cy = yy + (z() < 0.5 ? -22 : 38);
            for (let k = 0; k < 14; k++) {
              q.strokeStyle = 'rgba(86,50,22,.34)';
              q.lineWidth = 0.8;
              q.beginPath();
              q.arc(cx, cy, 16 + k * 3.1, 0, 7);
              q.stroke();
            }
            q.strokeStyle = 'rgba(60,34,16,.5)';
            q.lineWidth = 0.6;
            q.strokeRect(x, yy, w / nx, h / ny);
            q.restore();
          }
        }
    });
    in_('gitter', (w, h) => {
      grund(w, h, '#15171a');
      q.fillStyle = '#8a9096';
      for (let i = 0; i < 9; i++) {
        q.fillRect(i * 7 + 1, 0, 2.2, h);
        q.fillRect(0, i * 7 + 1, w, 2.2);
      }
    });
    in_('liste', (w, h) => {
      grund(w, h, '#f3f1e8');
      wort('Leim', w / 2, 12, 12, '#24324a', 700, 'center', HAND);
      ['Fugen sauber', '20 Leisten', '3 Zwingen', '45 Minuten', 'morgen planen'].forEach((t, i) => {
        q.strokeStyle = '#24324a';
        q.lineWidth = 0.9;
        q.strokeRect(4, 22 + i * 12.5, 6, 6);
        if (i < 3) strich([[4.6, 25 + i * 12.5], [7, 28 + i * 12.5], [12, 20 + i * 12.5]], '#b3261c', 1.4); // prettier-ignore
        wort(t, 14, 26 + i * 12.5, 7.6, '#24324a', 500, 'left', HAND);
      });
    });
  }
  return { detail, zeichne };
})();
