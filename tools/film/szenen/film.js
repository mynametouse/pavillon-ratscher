// The scenes filmed in a real browser with a graphics card: every one of the 25 pictures a second, coded there (docs/features/natur-filme.md).
// In a light page of the same site: the planner stands in a frame of 1280 × 720 points; its picture is drawn onto a canvas of that size and coded with WebCodecs.
//   await FILMEN.auf('?gg&lage=echt&modus=garten&bauphase=0')     FILMEN.drehe(['g_flug', …])  (goes on by itself; FILMEN.S says how far it is)
//   FILMEN.gib('teil1.tar')   all that is ready as one file: <scene>.h264 (Annex B, ffmpeg reads it as it is)
window.FILMEN = (() => {
  const B = 1280, H = 720, S = { was: '', n: 0, N: 0, fertig: [], fehler: [], ms: 0, an: false }, schlaf = ms => new Promise(r => setTimeout(r, ms)), QUELLE = 'https://raw.githubusercontent.com/mynametouse/pavillon-ratscher/';
  let W = null, G = null, c = null;
  async function auf(frage, stand) {
    document.body.innerHTML = '<iframe id="fr" allow="autoplay"></iframe><p id="wort" style="position:fixed;left:12px;bottom:8px;font:15px sans-serif"></p>'; document.body.style.cssText = 'margin:0;background:#20241c;color:#eee;overflow:hidden'; const f = document.getElementById('fr'), g = Math.min(1, innerWidth / B, (innerHeight - 40) / H);
    f.style.cssText = `position:fixed;left:0;top:0;width:${B}px;height:${H}px;border:0;transform-origin:0 0;transform:scale(${g})`; f.src = '/pavillon-ratscher/' + frage; W = f.contentWindow;
    for (let i = 0; i < 600 && !(W.GAME && W.GAME.loaded && W.GAME.loaded()); i++) await schlaf(500);
    await schlaf(3000); W.FREEZE = true; W.eval("setQuality && 0"); for (const n of ['kern', 'garten', 'geniessen', 'werkstatt']) { const r = await fetch(QUELLE + stand + '/tools/film/szenen/' + n + '.js'); if (r.ok) W.eval(await r.text()); }
    c = document.createElement('canvas'); c.width = B; c.height = H; G = c.getContext('2d', { alpha: false }); G.imageSmoothingQuality = 'high'; const L = W.FILM.leinwand(); return { w: L.width, h: L.height, szenen: Object.keys(W.FILM.S).length };
  }
  async function eine(name, rate, von = 0, bis = 1e9) {
    const F = W.FILM, N = await F.oeffne(name, von), T = []; let err = null; Object.assign(S, { was: name, N, n: von });
    const E = new VideoEncoder({ output: q => { const b = new Uint8Array(q.byteLength); q.copyTo(b); T.push(b); }, error: e => (err = e) });
    E.configure({ codec: 'avc1.640028', width: B, height: H, bitrate: rate, framerate: 25, latencyMode: 'quality', avc: { format: 'annexb' } });
    const t0 = performance.now();
    for (let n = von; n < Math.min(N, bis) && !err; n++) {
      F.zeichne(n); G.drawImage(F.leinwand(), 0, 0, B, H); const f = new VideoFrame(c, { timestamp: n * 40000, duration: 40000 }); E.encode(f, { keyFrame: n % 25 === 0 }); f.close();
      S.n = n + 1; S.ms = (performance.now() - t0) / (n - von + 1); while (E.encodeQueueSize > 3) await schlaf(4); if (n % 5 === 0) { document.getElementById('wort').textContent = `Film für den Garten: ${name}, Bild ${n + 1} von ${N}. Bitte dieses Fenster offen lassen.`; await schlaf(0); }
    }
    await E.flush(); E.close(); if (err) throw err; S.fertig.push({ name, blob: new Blob(T), n: S.n }); 
  }
  // one after the other; a scene that fails does not stop the others
  async function drehe(L, rate = 16e6) { if (S.an) return false; S.an = true; for (const q of L) { try { await eine(q, rate); } catch (e) { S.fehler.push(q + ': ' + String((e && e.message) || e).slice(0, 200)); } } S.an = false; S.was = ''; document.getElementById('wort').textContent = 'Fertig.'; return true; }
  const stand = () => ({ an: S.an, was: S.was, n: S.n, N: S.N, ms: Math.round(S.ms), fertig: S.fertig.map(f => [f.name, f.n, Math.round(f.blob.size / 1e6)]), fehler: S.fehler });
  // a plain tar: a head of 512 bytes for each file, then the file itself
  function tar() {
    const e = new TextEncoder(), P = [];
    for (const f of S.fertig) { const k = new Uint8Array(512), w = (t, a) => k.set(e.encode(t), a), o = (v, n) => v.toString(8).padStart(n - 1, '0') + '\0'; w(f.name + '.h264', 0); w(o(420, 8), 100); w(o(0, 8), 108); w(o(0, 8), 116); w(o(f.blob.size, 12), 124); w(o(0, 12), 136); w('        ', 148); w('0', 156); w('ustar\x0000', 257); w(k.reduce((s, v) => s + v, 0).toString(8).padStart(6, '0') + '\0 ', 148); P.push(k, f.blob, new Uint8Array((512 - (f.blob.size % 512)) % 512)); }
    P.push(new Uint8Array(1024)); return new Blob(P, { type: 'application/x-tar' });
  }
  function gib(name) { const a = document.createElement('a'); a.href = URL.createObjectURL(tar()); a.download = name; a.click(); const n = S.fertig.length; S.fertig = []; return n; }
  return { S, auf, eine, drehe, stand, tar, gib, get W() { return W; } };
})();
