// ===================== natur-verweilen: a small radio (GGD_MUSIK, pure – gathered by gg_dinge_daten.js) =====================
// Falko, 23.12.2026: „vielleicht sogar Musik, die man ein- und ausschalten kann“. A wooden table radio one carries out to the bench: a rounded oak case, a
// cloth over the loudspeaker behind upright ribs, a round scale with a red hand, two brass knobs, a leather handle, the aerial folded away along its
// back. Standing before it E switches it on and off, and the music of gg/gg_musik.js comes from where it stands.
const D = 'draussen';
export const GGD_MUSIK = {
  stoff: {
    radiotuch: { c: 0x9c8560, r: 0.98 },
    radiorahmen: { c: 0x3a2a1c, r: 0.6 },
    radioskala: { c: 0xf3e6c4, r: 0.5 },
    radiostrich: { c: 0x3c2f22, r: 0.8 },
    radiozeiger: { c: 0xb3261c, r: 0.5 },
    radioleder: { c: 0x74492a, r: 0.72 },
  },
  dinge: [
    {
      id: 'radio',
      name: 'Radio',
      text: 'Kleines Radio im Eichengehäuse. Davor stehen und E: Es spielt leise Musik.',
      kat: 'deko',
      bau: 'radio',
      klein: true,
      boden: true,
      mass: [0.27, 0.217, 0.11],
      passt: [D, 'laube', 'glas', 'schuppen'],
      such: 'Musik Kofferradio Lautsprecher Lied Gitarre Klavier',
      preis: 60,
    },
  ],
  bau: {
    radio: K => {
      const v = 0.044, // the front's plane
        u = 0.008,
        o = 0.17;
      // four rubber feet, the case with a dark frame let into its front
      for (const x of [-0.105, 0.105])
        for (const y of [-0.028, 0.028]) K.rund('gummi', [x, y, 0], [x, y, u + 0.002], 0.009, { seg: 8 });
      K.box('eiche', -0.135, 0.135, -0.046, v, u, o, { r: 0.018, g: 'x', weich: true });
      K.box('radiorahmen', -0.119, 0.119, v - 0.006, v + 0.0014, u + 0.015, o - 0.015, { r: 0.0035 });
      // the loudspeaker: cloth, a little arched, and eleven ribs before it
      K.box('radiotuch', -0.113, 0.02, v - 0.004, v + 0.0026, u + 0.021, o - 0.021, { r: 0.0024 });
      for (let i = 0; i < 11; i++) {
        const x = -0.107 + i * 0.0121;
        K.box('eiche', x - 0.0024, x + 0.0024, v, v + 0.0066, u + 0.02, o - 0.02, { r: 0.0018, g: 'z' });
      }
      // the scale: brass rim, cream face, a stroke for every twenty, the red hand
      const c = [0.07, 0.112],
        y = v + 0.0014;
      K.rund('messing', [c[0], y - 0.002, c[1]], [c[0], y + 0.005, c[1]], 0.0385, { seg: 30 });
      K.rund('radioskala', [c[0], y, c[1]], [c[0], y + 0.0056, c[1]], 0.0352, { seg: 30 });
      for (let i = 0; i <= 14; i++) {
        const a = ((-215 + i * 18) * Math.PI) / 180,
          l = i % 2 ? 0.0275 : 0.0245;
        K.stab(
          'radiostrich',
          [c[0] + Math.cos(a) * l, y + 0.0058, c[1] - Math.sin(a) * l],
          [c[0] + Math.cos(a) * 0.032, y + 0.0058, c[1] - Math.sin(a) * 0.032],
          i % 2 ? 0.0007 : 0.0012,
          0.0004
        );
      }
      const w = (-128 * Math.PI) / 180;
      K.stab(
        'radiozeiger',
        [c[0] - Math.cos(w) * 0.007, y + 0.0068, c[1] + Math.sin(w) * 0.007],
        [c[0] + Math.cos(w) * 0.029, y + 0.0068, c[1] - Math.sin(w) * 0.029],
        0.0014,
        0.0006
      );
      K.rund('messing', [c[0], y + 0.005, c[1]], [c[0], y + 0.0085, c[1]], 0.0042, { seg: 12 });
      // two knobs, each with a waist and a dark mark
      for (const x of [0.05, 0.09]) {
        const z = 0.046;
        K.rund('messing', [x, y, z], [x, y + 0.0035, z], 0.0128, { seg: 20 });
        K.rund('radiorahmen', [x, y + 0.0035, z], [x, y + 0.0048, z], 0.0098, { seg: 18 });
        K.rund('messing', [x, y + 0.0048, z], [x, y + 0.0155, z], 0.0112, { seg: 20 });
        K.stab('radiostrich', [x + 0.002, y + 0.0157, z + 0.003], [x + 0.006, y + 0.0157, z + 0.009], 0.0014, 0.0005);
      }
      // the handle: a leather strap over two brass studs
      const P = [];
      for (let i = 0; i <= 14; i++) {
        const t = i / 14,
          s = Math.sin(t * Math.PI);
        P.push([-0.1 + 0.2 * t, -0.002, o - 0.001 + 0.0385 * Math.pow(s, 0.42)]);
      }
      for (let i = 0; i < P.length - 1; i++)
        K.stab('radioleder', P[i], P[i + 1], 0.019, 0.0048, { u: [0, 1, 0], r: 0.0016 });
      for (const x of [-0.1, 0.1])
        K.dreh(
          'messing',
          [x, -0.002, o - 0.0005],
          [
            [0, 0],
            [0.0088, 0],
            [0.0088, 0.003],
            [0.006, 0.0065],
            [0, 0.0075],
          ],
          { seg: 14 }
        );
      // the aerial, folded down behind the handle, its tip a little ball
      K.rund('blank', [-0.118, -0.036, o + 0.0035], [0.09, -0.036, o + 0.0035], 0.0021, { seg: 8 });
      K.rund('blank', [0.03, -0.036, o + 0.0035], [0.118, -0.036, o + 0.0035], 0.0014, { seg: 8 });
      K.kugel('blank', [0.12, -0.036, o + 0.0035], 0.0032, { seg: [10, 8] });
      K.rund('kunststoff', [-0.122, -0.036, o - 0.004], [-0.122, -0.036, o + 0.007], 0.0052, { seg: 10 });
      // the back: a dark board with slots, where the warm air goes out
      K.box('radiorahmen', -0.116, 0.116, -0.0476, -0.044, u + 0.016, o - 0.016, { r: 0.0015 });
      for (let i = 0; i < 6; i++)
        K.box('kunststoff', -0.06, 0.06, -0.0484, -0.0474, 0.06 + i * 0.012, 0.0645 + i * 0.012);
    },
  },
};
