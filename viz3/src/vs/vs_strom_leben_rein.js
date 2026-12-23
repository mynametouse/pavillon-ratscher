// ===================== natur-strom 9: how the mower drives (VSMAEH, pure, imports nothing) =====================
// As the real ones do: out of the station a stretch straight on, then straight lines, a turn on the spot where the lawn ends, and home when the battery
// asks for it – backwards into the station, as it stands there. frei(x, y): may its middle be here. Headings: degrees from north over east.
//   neu(o)  { x, y, az } of the station (its front looks to az) → state    schritt(Z, dt, frei, zufall)   laden: seconds at the station, maehen: seconds out
export const VSMAEH = (() => {
  const D = Math.PI / 180,
    V = 0.32, // m/s
    W = 55, // degrees a second
    VOR = 1.3; // so far it leaves the station before it turns
  const neu = o => ({
    x0: o.x,
    y0: o.y,
    az0: o.az,
    x: o.x,
    y: o.y,
    az: o.az,
    tut: 'laden',
    t: 0,
    ziel: 0,
    weg: 0,
    laden: o.laden || 25,
    maehen: o.maehen || 240,
  });
  const dreh = (a, b) => ((b - a + 540) % 360) - 180;
  const tor = Z => [Z.x0 + Math.sin(Z.az0 * D) * VOR, Z.y0 + Math.cos(Z.az0 * D) * VOR];
  function schritt(Z, dt, frei, zufall = Math.random) {
    Z.t += dt;
    const fahr = s => {
        Z.x += Math.sin(Z.az * D) * s;
        Z.y += Math.cos(Z.az * D) * s;
        Z.weg += Math.abs(s);
      },
      wende = () => {
        const d = dreh(Z.az, Z.ziel),
          m = W * dt;
        Z.az = (Z.az + Math.max(-m, Math.min(m, d)) + 360) % 360;
        return Math.abs(d) <= m;
      },
      will = tut => ((Z.tut = tut), (Z.t = 0));
    if (Z.tut === 'laden') {
      if (Z.t > Z.laden && !Z.ruht) will('hinaus');
    } else if (Z.tut === 'hinaus') {
      fahr(V * dt);
      if (Math.hypot(Z.x - Z.x0, Z.y - Z.y0) >= VOR) {
        will('maehen');
        Z.aus = 0;
      }
    } else if (Z.tut === 'maehen') {
      Z.aus += dt;
      const x = Z.x + Math.sin(Z.az * D) * 0.38,
        y = Z.y + Math.cos(Z.az * D) * 0.38;
      if (Z.aus > Z.maehen || Z.ruht) will('heim');
      else if (!frei(x, y)) {
        // away from the edge: somewhere into the half behind it, one that goes on for a while if there is one
        let best = Z.az + 180,
          bw = -1;
        for (let i = 0; i < 7; i++) {
          const a = Z.az + 100 + zufall() * 160;
          let w = 0;
          while (w < 8 && frei(Z.x + Math.sin(a * D) * (w + 0.38), Z.y + Math.cos(a * D) * (w + 0.38))) w += 0.4;
          if (w > bw) [best, bw] = [a, w];
        }
        Z.ziel = (best + 360) % 360;
        will('wenden');
      } else fahr(V * dt);
    } else if (Z.tut === 'wenden') {
      Z.aus += dt;
      if (wende()) will('maehen');
    } else if (Z.tut === 'heim') {
      // straight for the place before the station (it follows its wire or its map); what stands in between it passes on one side
      const T = tor(Z),
        d = Math.hypot(T[0] - Z.x, T[1] - Z.y);
      if (d < 0.08) {
        Z.x = T[0];
        Z.y = T[1];
        Z.ziel = Z.az0;
        will('richten');
      } else {
        let a = (Math.atan2(T[0] - Z.x, T[1] - Z.y) / D + 360) % 360;
        if (d > 0.7)
          for (const q of [0, 25, -25, 50, -50, 80, -80, 110, -110])
            if (frei(Z.x + Math.sin((a + q) * D) * 0.5, Z.y + Math.cos((a + q) * D) * 0.5)) {
              a += q;
              break;
            }
        Z.ziel = (a + 360) % 360;
        if (Math.abs(dreh(Z.az, Z.ziel)) > 12) wende();
        else {
          wende();
          fahr(Math.min(d, V * dt));
        }
        if (Z.t > 120) Object.assign(Z, { x: T[0], y: T[1] }); // (stuck: somebody carries it)
      }
    } else if (Z.tut === 'richten') {
      if (wende()) will('hinein');
    } else if (Z.tut === 'hinein') {
      const d = Math.hypot(Z.x - Z.x0, Z.y - Z.y0);
      fahr(-Math.min(d, V * 0.6 * dt));
      if (d < 0.02) {
        Object.assign(Z, { x: Z.x0, y: Z.y0, az: Z.az0 });
        will('laden');
      }
    }
    return Z;
  }
  return { neu, schritt, V, VOR };
})();
