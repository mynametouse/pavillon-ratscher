// ===================== natur-erleben 6: the walk as a file one can send – the container, pure (GGFILMREIN) =====================
// Encoded pictures (H.264, or VP9 where a browser has no H.264) and, if there is any, encoded sound (AAC) become an MP4 file: the index in front, so that it starts
// at once wherever it is opened, pictures and sound of the same second beside each other. Written after ISO/IEC 14496-12 and -15 and the VP9 binding; nothing in here knows the page – viz3/test/unit/natur_erleben_film.test.mjs reads it back.
//   GGFILMREIN.mp4({ w, h, art: 'avc1' | 'vp09', conf, bilder: [{ daten: Uint8Array, ganz: key picture, ms: how long it stands }] }) → [Uint8Array …] for a Blob
//     conf: for avc1 the decoder's configuration record (avcC) as the encoder gives it, for vp09 [profile, level, bits]; farbe: [primaries, transfer, matrix, full]
//     ton (V48): { conf: the AudioSpecificConfig as the encoder gives it, rate: samples a second, kanaele, stuecke: [Uint8Array] raw AAC frames of 1024 samples, bps }
//   GGFILMREIN.stufe(w, h, fps)   which H.264 levels to ask for, the smallest that holds it first → ['avc1.64001f' …]
export const GGFILMREIN = (() => {
  const TAKT = 90000, // ticks of the track in a second
    text = s => Uint8Array.from(s, c => c.charCodeAt(0)),
    u8 = (...v) => Uint8Array.from(v),
    u16 = (...v) => {
      const b = new Uint8Array(v.length * 2);
      v.forEach((x, i) => new DataView(b.buffer).setUint16(i * 2, x & 0xffff));
      return b;
    },
    u32 = (...v) => {
      const b = new Uint8Array(v.length * 4);
      v.forEach((x, i) => new DataView(b.buffer).setUint32(i * 4, x >>> 0));
      return b;
    },
    reihe = L => {
      const b = new Uint8Array(L.length * 4),
        d = new DataView(b.buffer);
      for (let i = 0; i < L.length; i++) d.setUint32(i * 4, L[i] >>> 0);
      return b;
    };
  // a box: its length, its name, what is in it
  function box(name, ...T) {
    const n = T.reduce((s, t) => s + t.length, 8),
      b = new Uint8Array(n);
    b.set(u32(n), 0);
    b.set(text(name), 4);
    let o = 8;
    for (const t of T) {
      b.set(t, o);
      o += t.length;
    }
    return b;
  }
  const voll = (name, version, flags, ...T) => box(name, u32((version << 24) | flags), ...T);
  const MATRIX = u32(0x10000, 0, 0, 0, 0x10000, 0, 0, 0, 0x40000000);
  function eintrag(o) {
    const kopf = [
      new Uint8Array(6),
      u16(1),
      new Uint8Array(16),
      u16(o.w, o.h),
      u32(0x480000, 0x480000, 0),
      u16(1),
      new Uint8Array(32),
      u16(24, 0xffff),
    ];
    // which colours the numbers mean (primaries, transfer, matrix, full range), as the encoder says – else BT.709 of limited range
    const [fp, ft, fm, voll8] = o.farbe || [1, 1, 1, 0],
      farbe = box('colr', text('nclx'), u16(fp, ft, fm), u8(voll8 ? 128 : 0));
    if (o.art === 'vp09') {
      const [profil, stufe, bits] = o.conf || [0, 40, 8];
      return box(
        'vp09',
        ...kopf,
        voll('vpcC', 1, 0, u8(profil, stufe, (bits << 4) | (1 << 1) | (voll8 ? 1 : 0), fp, ft, fm), u16(0)),
        farbe
      );
    }
    return box('avc1', ...kopf, box('avcC', o.conf), farbe);
  }
  const summe = L => L.reduce((s, t) => s + t.length, 0);
  // an MPEG-4 descriptor: what it is, how long, what is in it (never longer than 127 here)
  function teil(tag, ...T) {
    const b = new Uint8Array(summe(T) + 2);
    b.set([tag, summe(T)]);
    let o = 2;
    for (const t of T) {
      b.set(t, o);
      o += t.length;
    }
    return b;
  }
  // the track of the sound; je: [frames in each of its chunks], wo: where these begin
  function tonspur(t, ms, je, wo) {
    const n = t.stuecke.length,
      ganz = n * 1024,
      stsc = [],
      bps = Math.round(t.bps || 128000);
    je.forEach((k, i) => (!stsc.length || stsc[stsc.length - 1][1] !== k) && stsc.push([i + 1, k, 1]));
    const esds = voll(
      'esds',
      0,
      0,
      teil(3, u16(2), u8(0), teil(4, u8(0x40, 0x15, 0, 0, 0), u32(bps, bps), teil(5, t.conf)), teil(6, u8(2)))
    );
    return box(
      'trak',
      voll('tkhd', 0, 3, u32(0, 0, 2, 0, ms, 0, 0), u16(0, 0, 0x100, 0), MATRIX, u32(0, 0)),
      box(
        'mdia',
        voll('mdhd', 0, 0, u32(0, 0, t.rate, ganz), u16(0x55c4, 0)),
        voll('hdlr', 0, 0, u32(0), text('soun'), new Uint8Array(12), text('Ton\0')),
        box(
          'minf',
          voll('smhd', 0, 0, u16(0, 0)),
          box('dinf', voll('dref', 0, 0, u32(1), voll('url ', 0, 1))),
          box(
            'stbl',
            voll(
              'stsd',
              0,
              0,
              u32(1),
              box('mp4a', new Uint8Array(6), u16(1), u32(0, 0), u16(t.kanaele, 16, 0, 0), u32(t.rate * 65536), esds)
            ),
            voll('stts', 0, 0, u32(1, n, 1024)),
            voll('stsc', 0, 0, u32(stsc.length), reihe(stsc.flat())),
            voll('stsz', 0, 0, u32(0, n), reihe(t.stuecke.map(b => b.length))),
            voll('stco', 0, 0, u32(wo.length), reihe(wo))
          )
        )
      )
    );
  }
  function mp4(o) {
    const B = o.bilder,
      n = B.length,
      dauer = B.map(b => Math.max(1, Math.round((b.ms * TAKT) / 1000))),
      ganz = dauer.reduce((s, d) => s + d, 0),
      ms = Math.round((ganz * 1000) / TAKT),
      JE = 25, // pictures in a chunk
      ton = o.ton && o.ton.stuecke.length ? o.ton : null;
    // how long each stands: runs of equal ones
    const zeit = [];
    for (const d of dauer) {
      if (zeit.length && zeit[zeit.length - 1][1] === d) zeit[zeit.length - 1][0]++;
      else zeit.push([1, d]);
    }
    const stuecke = Math.ceil(n / JE),
      rest = n - (stuecke - 1) * JE,
      stsc =
        rest === JE || stuecke === 1
          ? [[1, stuecke === 1 ? n : JE, 1]]
          : [
              [1, JE, 1],
              [stuecke, rest, 1],
            ];
    // the sound of the same time goes behind each chunk of pictures: how many of its frames (the rest behind the last one)
    const tonJe = [];
    if (ton) {
      let t = 0,
        j = 0;
      for (let c = 0; c < stuecke; c++) {
        for (let i = c * JE; i < Math.min(n, (c + 1) * JE); i++) t += dauer[i] / TAKT;
        let k = 0;
        while (j < ton.stuecke.length && (c === stuecke - 1 || (j * 1024) / ton.rate < t)) {
          j++;
          k++;
        }
        tonJe.push(k);
      }
    }
    const kopf = (wo, woTon) =>
      box(
        'moov',
        voll(
          'mvhd',
          0,
          0,
          u32(0, 0, 1000, ms, 0x10000),
          u16(0x100, 0),
          u32(0, 0),
          MATRIX,
          new Uint8Array(24),
          u32(ton ? 3 : 2)
        ),
        box(
          'trak',
          voll('tkhd', 0, 3, u32(0, 0, 1, 0, ms, 0, 0), u16(0, 0, 0, 0), MATRIX, u32(o.w * 65536, o.h * 65536)),
          box(
            'mdia',
            voll('mdhd', 0, 0, u32(0, 0, TAKT, ganz), u16(0x55c4, 0)),
            voll('hdlr', 0, 0, u32(0), text('vide'), new Uint8Array(12), text('Film\0')),
            box(
              'minf',
              voll('vmhd', 0, 1, u16(0, 0, 0, 0)),
              box('dinf', voll('dref', 0, 0, u32(1), voll('url ', 0, 1))),
              box(
                'stbl',
                voll('stsd', 0, 0, u32(1), eintrag(o)),
                voll('stts', 0, 0, u32(zeit.length), reihe(zeit.flat())),
                voll(
                  'stss',
                  0,
                  0,
                  u32(B.filter(b => b.ganz).length),
                  reihe(B.flatMap((b, i) => (b.ganz ? [i + 1] : [])))
                ),
                voll('stsc', 0, 0, u32(stsc.length), reihe(stsc.flat())),
                voll('stsz', 0, 0, u32(0, n), reihe(B.map(b => b.daten.length))),
                voll('stco', 0, 0, u32(wo.length), reihe(wo))
              )
            )
          )
        ),
        ...(ton
          ? [
              tonspur(
                ton,
                ms,
                tonJe.filter(k => k),
                woTon
              ),
            ]
          : [])
      );
    const typ = box('ftyp', text('isom'), u32(512), text('isomiso2' + (o.art === 'vp09' ? 'vp09' : 'avc1') + 'mp41')),
      // (the index is as long whatever it says: once to know its length, once with the places)
      laenge = kopf(new Array(stuecke).fill(0), new Array(tonJe.filter(k => k).length).fill(0)).length,
      daten = B.reduce((s, b) => s + b.daten.length, 0) + (ton ? summe(ton.stuecke) : 0),
      wo = [],
      woTon = [],
      folge = [];
    let p = typ.length + laenge + 8,
      j = 0;
    const leg = b => {
      folge.push(b);
      p += b.length;
    };
    for (let c = 0; c < stuecke; c++) {
      wo.push(p);
      for (let i = c * JE; i < Math.min(n, (c + 1) * JE); i++) leg(B[i].daten);
      if (!tonJe[c]) continue;
      woTon.push(p);
      for (let k = 0; k < tonJe[c]; k++) leg(ton.stuecke[j++]);
    }
    const T = new Uint8Array(8);
    T.set(u32(daten + 8), 0);
    T.set(text('mdat'), 4);
    return [typ, kopf(wo, woTon), T, ...folge];
  }
  // H.264 levels by what they may hold: macroblocks of a picture and in a second (table A-1)
  const STUFEN = [
    [0x1f, 3600, 108000],
    [0x20, 5120, 216000],
    [0x28, 8192, 245760],
    [0x2a, 8704, 522240],
    [0x32, 22080, 589824],
  ];
  function stufe(w, h, fps) {
    const m = Math.ceil(w / 16) * Math.ceil(h / 16),
      L = STUFEN.filter(s => m <= s[1] && m * fps <= s[2]).map(s => s[0].toString(16).padStart(2, '0'));
    // high profile, main, baseline
    return L.length ? ['6400', '4d00', '42e0'].map(p => 'avc1.' + p + L[0]) : [];
  }
  return { mp4, stufe };
})();
if (typeof window !== 'undefined') window.GGFILMREIN = GGFILMREIN;
