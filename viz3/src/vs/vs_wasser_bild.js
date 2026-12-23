// ===================== natur-wasser: the one picture all water devices share (VSWBILD) =====================
// 512 × 512, painted in the browser on first use: four rows of colours (VSWFORM.FARBE), below them gauges, signs, displays, labels (VSWFORM.BILD).
// A second small picture carries roughness (green) and metal (blue) of the same cells. Three materials on the same standard program: solid, clear
// (filter bowls, glasses) and wet (the water in a can).
import * as THREE from 'three';
import { plain } from '../core/assets.js';
import { VSWFORM } from './vs_wasser_form.js';
export const VSWBILD = (() => {
  const { FARBE, KEYS, BILD, N } = VSWFORM;
  let T = null;
  const css = h => '#' + h.toString(16).padStart(6, '0');
  function zeichne(q) {
    q.fillStyle = '#8b9094';
    q.fillRect(0, 0, N, N);
    KEYS.forEach((k, i) => {
      q.fillStyle = css(FARBE[k][0]);
      q.fillRect((i % 16) * 32, Math.floor(i / 16) * 32, 32, 32);
    });
    // each picture in a frame of its own: x, y run from 0 to its width and height
    const in_ = (k, f) => {
      const [x, y, w, h] = BILD[k];
      q.save();
      q.beginPath();
      q.rect(x, y, w, h);
      q.clip();
      q.translate(x, y);
      f(w, h);
      q.restore();
    };
    const schrift = (t, x, y, px, farbe, fett = 700, mitte = 'center') => {
      q.font = `${fett} ${px}px system-ui, "Segoe UI", sans-serif`;
      q.textAlign = mitte;
      q.textBaseline = 'middle';
      q.fillStyle = farbe;
      q.fillText(t, x, y);
    };
    const grund = (w, h, f) => {
      q.fillStyle = f;
      q.fillRect(0, 0, w, h);
    };
    in_('druck', (w, h) => {
      grund(w, h, '#f4f3ec');
      const c = w / 2,
        win = b => ((225 + (b / 6) * 270) * Math.PI) / 180 - Math.PI / 2;
      q.lineWidth = 7;
      for (const [a, b, f] of [
        [1.5, 3, '#4f9a5a'],
        [4.5, 6, '#c8402f'],
      ]) {
        q.strokeStyle = f;
        q.beginPath();
        q.arc(c, c, 47, win(a), win(b));
        q.stroke();
      }
      q.strokeStyle = '#1b1c1e';
      for (let i = 0; i <= 30; i++) {
        const a = win(i / 5),
          l = i % 5 ? 5 : 10;
        q.lineWidth = i % 5 ? 1.2 : 2.6;
        q.beginPath();
        q.moveTo(c + Math.cos(a) * 54, c + Math.sin(a) * 54);
        q.lineTo(c + Math.cos(a) * (54 - l), c + Math.sin(a) * (54 - l));
        q.stroke();
        if (!(i % 5)) schrift(String(i / 5), c + Math.cos(a) * 33, c + Math.sin(a) * 33, 14, '#1b1c1e', 600);
      }
      schrift('bar', c, c + 26, 13, '#1b1c1e', 500);
      const a = win(2.6);
      q.strokeStyle = '#141414';
      q.lineWidth = 4;
      q.beginPath();
      q.moveTo(c - Math.cos(a) * 13, c - Math.sin(a) * 13);
      q.lineTo(c + Math.cos(a) * 45, c + Math.sin(a) * 45);
      q.stroke();
      q.fillStyle = '#141414';
      q.beginPath();
      q.arc(c, c, 6, 0, 7);
      q.fill();
    });
    in_('thermo', (w, h) => {
      grund(w, h, '#f4f3ec');
      const c = w / 2,
        win = b => ((225 + (b / 120) * 270) * Math.PI) / 180 - Math.PI / 2;
      q.strokeStyle = '#1b1c1e';
      for (let i = 0; i <= 12; i++) {
        const a = win(i * 10);
        q.lineWidth = i % 2 ? 1 : 2;
        q.beginPath();
        q.moveTo(c + Math.cos(a) * 27, c + Math.sin(a) * 27);
        q.lineTo(c + Math.cos(a) * 21, c + Math.sin(a) * 21);
        q.stroke();
      }
      schrift('°C', c, c + 16, 10, '#1b1c1e', 600);
      const a = win(62);
      q.strokeStyle = '#c8402f';
      q.lineWidth = 3;
      q.beginPath();
      q.moveTo(c, c);
      q.lineTo(c + Math.cos(a) * 22, c + Math.sin(a) * 22);
      q.stroke();
    });
    for (const [k, f] of [
      ['kalt', '#2467b4'],
      ['warm', '#c2352a'],
    ])
      in_(k, (w, h) => {
        grund(w, h, '#dfe3e6');
        q.fillStyle = f;
        q.beginPath();
        q.arc(w / 2, h / 2, 22, 0, 7);
        q.fill();
      });
    // a tap with a glass or crossed out – plain drawings of our own
    const tropfhahn = (x, y, f) => {
      q.strokeStyle = f;
      q.lineCap = 'round';
      q.lineWidth = 7;
      q.beginPath();
      q.moveTo(x - 20, y);
      q.lineTo(x + 6, y);
      q.quadraticCurveTo(x + 18, y, x + 18, y + 13);
      q.stroke();
      q.lineWidth = 5;
      q.beginPath();
      q.moveTo(x - 4, y - 3);
      q.lineTo(x - 4, y - 14);
      q.moveTo(x - 14, y - 15);
      q.lineTo(x + 6, y - 15);
      q.stroke();
      q.lineCap = 'butt';
    };
    in_('keintrink', (w, h) => {
      grund(w, h, '#f1f1ec');
      q.strokeStyle = '#1d3f73';
      q.lineWidth = 3;
      q.strokeRect(3, 3, w - 6, h - 6);
      tropfhahn(w / 2, 34, '#1d3f73');
      q.strokeStyle = '#c2352a';
      q.lineWidth = 5;
      q.beginPath();
      q.arc(w / 2, 35, 27, 0, 7);
      q.moveTo(w / 2 - 19, 54);
      q.lineTo(w / 2 + 19, 16);
      q.stroke();
      schrift('Kein Trinkwasser', w / 2, 79, 13.5, '#1b1c1e');
    });
    in_('trink', (w, h) => {
      grund(w, h, '#1f64a8');
      q.strokeStyle = '#f1f1ec';
      q.lineWidth = 3;
      q.strokeRect(4, 4, w - 8, h - 8);
      tropfhahn(w / 2 - 8, 28, '#f1f1ec');
      q.strokeStyle = '#f1f1ec';
      q.lineWidth = 3;
      q.beginPath();
      q.moveTo(w / 2 - 2, 47);
      q.lineTo(w / 2 + 1, 66);
      q.lineTo(w / 2 + 19, 66);
      q.lineTo(w / 2 + 22, 47);
      q.stroke();
      schrift('Trinkwasser', w / 2, 80, 14, '#f1f1ec');
    });
    const anzeige = (k, oben, unten, f = '#c9d6b0', t = '#26301c') =>
      in_(k, (w, h) => {
        grund(w, h, '#2b2e31');
        q.fillStyle = f;
        q.fillRect(8, 7, w - 16, h - 14);
        schrift(oben, w / 2, h * 0.4, 21, t, 700);
        schrift(unten, w / 2, h * 0.7, 11, t, 500);
      });
    anzeige('uhr', '06:30', '20 min · Boden trocken');
    anzeige('uv', '8 742 h', 'Lampe brennt', '#123c2a', '#7df0a6');
    anzeige('steuer', '2,6 bar', '6,7 l/min', '#16324a', '#a8d8ff');
    in_('pfeil', (w, h) => {
      grund(w, h, '#2467b4');
      q.fillStyle = '#f1f1ec';
      q.beginPath();
      q.moveTo(18, h / 2 - 4);
      q.lineTo(w - 40, h / 2 - 4);
      q.lineTo(w - 40, 5);
      q.lineTo(w - 14, h / 2);
      q.lineTo(w - 40, h - 5);
      q.lineTo(w - 40, h / 2 + 4);
      q.lineTo(18, h / 2 + 4);
      q.fill();
    });
    in_('skala', (w, h) => {
      grund(w, h, '#3d4a42');
      q.fillStyle = '#4f7f94'; // the water's level shows through
      q.fillRect(3, h * 0.28, w - 6, h * 0.72);
      for (let i = 0; i <= 12; i++) {
        q.fillStyle = '#e8ebe6';
        q.fillRect(3, h - 5 - i * 12, i % 2 ? 7 : 13, 1.6);
        if (!(i % 4) && i) schrift(String(i * 25), 22, h - 5 - i * 12, 8, '#e8ebe6', 600);
      }
    });
    // labels as one writes them oneself: paper behind a strip of clear tape
    const zettel = (k, oben, unten, kleb = 'rgba(226,214,170,.75)') =>
      in_(k, (w, h) => {
        grund(w, h, '#efeadb');
        q.fillStyle = 'rgba(120,100,60,.08)';
        for (let i = 0; i < 6; i++) q.fillRect(0, 7 + i * 8, w, 0.8);
        q.fillStyle = kleb;
        q.fillRect(0, 0, w, 4);
        q.font = '700 20px "Segoe Print", "Bradley Hand", "Comic Sans MS", cursive, sans-serif';
        q.textAlign = 'center';
        q.textBaseline = 'middle';
        q.fillStyle = '#24324a';
        q.fillText(oben, w / 2, 18, w - 6);
        q.font = '500 12.5px "Segoe Print", "Bradley Hand", "Comic Sans MS", cursive, sans-serif';
        q.fillText(unten, w / 2, 36, w - 6);
      });
    zettel('l-sieb', 'Sieb', '100 µm · spülen');
    zettel('l-eisen', 'Eisen', 'spült Sonntag 5 h');
    zettel('l-fein', 'Fein', '5 µm · neu im Mai');
    zettel('l-kohle', 'Kohle', 'neu im Mai');
    zettel('l-uf', 'Membran', '0,02 µm');
    zettel('l-uv', 'UV-Licht', 'Strom muss an sein');
    zettel('l-osmose', 'Osmose', 'Nitrat');
    zettel('l-winter', 'Winter', 'hier leeren');
    zettel('l-probe', 'Probe', 'Wasser ansehen');
    in_('herz', (w, h) => grund(w, h, '#1b1c1e'));
    in_('deckel', (w, h) => {
      grund(w, h, '#3f8a4c');
      q.strokeStyle = 'rgba(20,50,28,.55)';
      q.lineWidth = 3;
      for (const r of [20, 38, 56]) {
        q.beginPath();
        q.arc(w / 2, h / 2, r, 0, 7);
        q.stroke();
      }
      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI) / 6;
        q.beginPath();
        q.moveTo(w / 2 + Math.cos(a) * 24, h / 2 + Math.sin(a) * 24);
        q.lineTo(w / 2 + Math.cos(a) * 58, h / 2 + Math.sin(a) * 58);
        q.stroke();
      }
      schrift('WASSER', w / 2, h / 2, 9, '#16301c');
    });
    in_('gitter', (w, h) => {
      grund(w, h, '#1b1c1e');
      q.fillStyle = '#8f9499';
      for (let i = 0; i < 8; i++) {
        q.fillRect(i * 16, 0, 4, h);
        q.fillRect(0, i * 16, w, 4);
      }
    });
    in_('feuchte', (w, h) => {
      grund(w, h, '#e0762a');
      q.fillStyle = '#f1f1ec';
      q.beginPath();
      q.moveTo(w / 2, 12);
      q.quadraticCurveTo(w / 2 + 19, 36, w / 2, 50);
      q.quadraticCurveTo(w / 2 - 19, 36, w / 2, 12);
      q.fill();
    });
  }
  function bilder() {
    if (T) return T;
    const mach = n => {
      const c = document.createElement('canvas');
      c.width = c.height = n;
      return [c, c.getContext('2d')];
    };
    const [c, q] = mach(N);
    zeichne(q);
    const map = new THREE.CanvasTexture(c);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 4;
    map.name = 'wasser geraete';
    // roughness and metal: a quarter of the size, the cells the same
    const n = N / 4,
      [d, p] = mach(n);
    p.fillStyle = 'rgb(0,110,0)';
    p.fillRect(0, 0, n, n);
    KEYS.forEach((k, i) => {
      const [, r, m] = FARBE[k];
      p.fillStyle = `rgb(0,${Math.round(r * 255)},${Math.round(m * 255)})`;
      p.fillRect((i % 16) * 8, Math.floor(i / 16) * 8, 8, 8);
    });
    const orm = new THREE.CanvasTexture(d);
    orm.generateMipmaps = false;
    orm.minFilter = orm.magFilter = THREE.NearestFilter;
    orm.name = 'wasser geraete rauheit';
    return (T = { map, orm });
  }
  const fest = () => {
    const { map, orm } = bilder(),
      m = plain({ color: 0xffffff, map, roughnessMap: orm, metalnessMap: orm, roughness: 1, metalness: 1 });
    m.name = 'vsw';
    return m;
  };
  const klar = () => {
    const { map } = bilder(),
      m = plain({ color: 0x8d9ba0, map, roughness: 0.08, transparent: true, opacity: 0.2, depthWrite: false });
    m.name = 'vsw_klar';
    return m;
  };
  const nass = () => {
    const m = plain({ color: 0x3d5560, roughness: 0.06 });
    m.name = 'vsw_nass';
    return m;
  };
  // the same look in a mesh of its own
  const lose = () => {
    const m = fest();
    m.name = 'vsw_lose';
    return m;
  };
  return { fest, klar, nass, lose };
})();
