// ===================== LADETAKT: the start goes on when nobody looks (natur-fluss, 23.12.2026) =====================
// Whoever opens the page and turns to another tab meanwhile, or whose screen goes dark, came back to a start that had hardly moved: a page that is not seen
// gets one timer a second and no picture at all, and the start waits some hundred times for a few milliseconds – between two steps of the building, for
// the graphics driver, for the next picture. (Falko's laptop with its screen off, 23.12.2026: 202 shader programs, eight at a time, 25 rounds, 25 seconds.)
// The clock of a helper beside the page (a worker) is not slowed. While the page is hidden, or its own timers have been seen to lag, whichever of the two
// comes first ends the wait. A page that is seen waits as before; without workers everything is as before.
export const LADETAKT = (() => {
  const S = { an: !/[?&]noladetakt/.test(location.search), n: 0, verdeckt: 0, traege: 0, fehler: '' },
    WARTET = new Map();
  let W = null,
    nr = 0;
  function helfer() {
    if (W || S.fehler || !S.an) return W;
    try {
      const u = URL.createObjectURL(
        new Blob(['onmessage = e => setTimeout(() => postMessage(e.data[0]), e.data[1]);'], { type: 'text/javascript' })
      );
      W = new Worker(u);
      W.onmessage = e => {
        const f = WARTET.get(e.data);
        WARTET.delete(e.data);
        if (f) f();
      };
      W.onerror = e => {
        S.fehler = String((e && e.message) || 'Worker');
        for (const f of WARTET.values()) setTimeout(f, 0);
        WARTET.clear();
      };
    } catch (e) {
      S.fehler = String((e && e.message) || e);
      W = null;
    }
    return W;
  }
  // calls f after ms, once
  function nach(ms, f) {
    const t0 = performance.now();
    let da = false;
    const los = () => {
      if (da) return;
      da = true;
      // (a wait of a few milliseconds that took half a second, twice: this page's timers are held back, whatever it says of itself)
      if (ms < 100 && performance.now() - t0 > 500 && !document.hidden) S.traege++;
      f();
    };
    S.n++;
    setTimeout(los, ms);
    if ((document.hidden || S.traege > 1) && helfer()) {
      S.verdeckt++;
      WARTET.set(++nr, los);
      W.postMessage([nr, ms]);
    }
  }
  const warte = ms => new Promise(r => nach(ms, r)),
    // the next picture – or, unseen, a moment
    bild = () =>
      new Promise(r => {
        let da = false;
        const los = () => {
          if (!da) r();
          da = true;
        };
        requestAnimationFrame(los);
        if (document.hidden || S.traege > 1) nach(16, los);
      });
  // the start is over: the helper goes
  function ende() {
    if (!W || WARTET.size) return;
    W.terminate();
    W = null;
    S.an = false;
  }
  return { S, nach, warte, bild, ende };
})();
window.LADETAKT = LADETAKT; // tests
