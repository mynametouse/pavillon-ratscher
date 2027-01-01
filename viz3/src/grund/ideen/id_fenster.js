// ===================== planer: a picture out of another window (IDFENSTER) =====================
// Falko, 1.1.2027, 13:17: „Also das muss flüssiger gehen, als dass ich es erst irgendwo zwischenspeichern muss oder aus einem Browserfenster in dieses Browserfenster zu ziehen“. Instagram gives
// what somebody saved there to no other program, Pinterest its secret boards to nobody, Google its picture search to no page any more (since 1.1.2027). But the person sees all of it in a
// window beside. So the browser is asked for that window once – it shows which ones there are, the person chooses –, and from then on one click brings in what stands there just then.
//   IDFENSTER.kann()           is there such a thing in this browser? (not on a telephone)
//   await IDFENSTER.hole()     → a picture file of what the chosen window shows now · false: nobody chose one · null: nothing came from there      await IDFENSTER.hole(true)    another window first
//   IDFENSTER.an               a window is connected      IDFENSTER.los()     … and let go      IDFENSTER.hoer(fn)     it came, it went
// Only single pictures are taken, each at a click, and none of them leaves this browser by itself.
export const IDFENSTER = (() => {
  let strom = null,
    film = null,
    neu = () => {};
  const kann = () =>
    !!(navigator.mediaDevices && navigator.mediaDevices.getDisplayMedia) && !matchMedia('(pointer:coarse)').matches;
  function los() {
    if (strom) for (const t of strom.getTracks()) t.stop();
    if (film) film.srcObject = null;
    const war = strom;
    strom = film = null;
    if (war) neu();
  }
  async function verbinde() {
    // (one stays in the garden: without this the browser goes over to the chosen window)
    const C = window.CaptureController ? new window.CaptureController() : null;
    let s;
    try {
      s = await navigator.mediaDevices.getDisplayMedia({ video: { displaySurface: 'browser', frameRate: { ideal: 5, max: 15 } }, audio: false, selfBrowserSurface: 'exclude', surfaceSwitching: 'include', monitorTypeSurfaces: 'include', ...(C ? { controller: C } : {}) }); // prettier-ignore
    } catch {
      return false; // (nobody chose one)
    }
    try {
      if (C) C.setFocusBehavior('no-focus-change');
    } catch {}
    los();
    strom = s;
    film = document.createElement('video');
    Object.assign(film, { muted: true, playsInline: true, srcObject: s });
    s.getVideoTracks()[0].addEventListener('ended', los);
    await film.play().catch(() => {});
    neu();
    return true;
  }
  // (a window that stands still sends its picture once: whoever waits for the next one waits for ever)
  const bild = ms =>
    new Promise(gut => {
      const t = setTimeout(gut, ms);
      if (film.requestVideoFrameCallback) film.requestVideoFrameCallback(() => (clearTimeout(t), gut()));
    });
  async function hole(anderes = false) {
    const frisch = anderes || !strom || !strom.active;
    if (frisch && !(await verbinde())) return false;
    await bild(frisch ? 900 : 350);
    for (let i = 0; film && !film.videoWidth && i < 20; i++) await bild(150);
    if (!film || !film.videoWidth) return null;
    const c = Object.assign(document.createElement('canvas'), { width: film.videoWidth, height: film.videoHeight });
    c.getContext('2d').drawImage(film, 0, 0);
    const b = await new Promise(gut => c.toBlob(gut, 'image/png'));
    return b && new File([b], 'fenster.png', { type: 'image/png' });
  }
  return {
    kann,
    hole,
    los,
    hoer: fn => void (neu = fn),
    get an() {
      return !!strom && strom.active;
    },
  };
})();
