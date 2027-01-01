// ===================== planer: long work in pieces (STUECK, pure) =====================
//   await STUECK.weise([thing …], tu) → tu(thing) was called for each, 24 ms at a time: in between the page does what is waiting, and the loading screen goes on moving
export const STUECK = (() => {
  const ZEIT = 24, // ms at a time
    // lets the page do what is waiting (a timer would sleep in a tab nobody looks at)
    luft = () => new Promise(ja => (({ port1, port2 }) => ((port1.onmessage = () => (port1.close(), ja())), port2.postMessage(0)))(new MessageChannel())); // prettier-ignore
  async function weise(L, tu) {
    let t = performance.now();
    for (const q of L) {
      if (performance.now() - t > ZEIT) {
        await luft();
        t = performance.now();
      }
      tu(q);
    }
  }
  return { weise };
})();
