// ===================== a box with rounded edges, quickly (natur-laden, 23.12.2026) =====================
// three's RoundedBoxGeometry builds a box of small faces, unfolds it and works out for each of its 324 corners (at one segment an edge) which way it
// looks and how far along the arc it lies – for every one of the thousands of boards, cushions and posts of the start anew, although all of that is the
// same for every box with as many segments: only size and radius differ. Here it is worked out once per number of segments; a box then is a few
// multiplications a corner. The same numbers bit for bit (test/unit/natur_laden.test.mjs). viz3/build.py puts this class in the place of three's
// (alias), so every module goes on importing it from three.
import { BoxGeometry, BufferAttribute, BufferGeometry, Vector3 } from 'three';
const FORM = new Map();
// per corner: the signs of its place, its direction, for u and v: how far along the arc, on which side of the face, and turned over or not
function form(seg) {
  const b = new BoxGeometry(1, 1, 1, seg, seg, seg),
    g = b.toNonIndexed(),
    P = g.attributes.position.array,
    n = P.length / 3,
    F = {
      n,
      gruppen: b.groups,
      teile: b.parameters,
      s: new Float64Array(n * 3),
      r: new Float64Array(n * 3),
      a: new Float64Array(n * 2), // the arc's share (arcAngleRatio)
      vorn: new Uint8Array(n * 2), // 1: before the middle (sign of the direction positive)
      um: new Uint8Array(n * 2), // 1: counted from the other end (1 − …)
      seite: new Uint8Array(n * 2), // whose length counts: 0 width, 1 height, 2 depth
    };
  const halb = 0.5 / seg,
    proFl = P.length / 6,
    p = new Vector3(),
    r = new Vector3(),
    t = new Vector3(),
    d = new Vector3(),
    A = 'xyz',
    // face: its direction; u: [axis, projected, turned]; v: the same
    FL = [
      [1, 0, 0, ['z', 'y', 0], ['y', 'z', 1]],
      [-1, 0, 0, ['z', 'y', 1], ['y', 'z', 1]],
      [0, 1, 0, ['x', 'z', 1], ['z', 'x', 0]],
      [0, -1, 0, ['x', 'z', 1], ['z', 'x', 1]],
      [0, 0, 1, ['x', 'y', 1], ['y', 'x', 1]],
      [0, 0, -1, ['x', 'y', 0], ['y', 'x', 1]],
    ];
  for (let i = 0; i < n; i++) {
    p.fromArray(P, i * 3);
    r.copy(p);
    r.x -= Math.sign(r.x) * halb;
    r.y -= Math.sign(r.y) * halb;
    r.z -= Math.sign(r.z) * halb;
    r.normalize();
    F.s[i * 3] = Math.sign(p.x);
    F.s[i * 3 + 1] = Math.sign(p.y);
    F.s[i * 3 + 2] = Math.sign(p.z);
    F.r[i * 3] = r.x;
    F.r[i * 3 + 1] = r.y;
    F.r[i * 3 + 2] = r.z;
    const S = FL[Math.floor((i * 3) / proFl)];
    d.set(S[0], S[1], S[2]);
    for (let k = 0; k < 2; k++) {
      const [achse, weg, um] = S[3 + k];
      t.copy(r);
      t[weg] = 0;
      t.normalize();
      F.a[i * 2 + k] = 1.0 - t.angleTo(d) / (Math.PI / 4);
      F.vorn[i * 2 + k] = Math.sign(t[achse]) === 1 ? 1 : 0;
      F.um[i * 2 + k] = um;
      F.seite[i * 2 + k] = A.indexOf(achse);
    }
  }
  return F;
}
export class RoundedBoxGeometry extends BufferGeometry {
  constructor(width = 1, height = 1, depth = 1, segments = 2, radius = 0.1) {
    super();
    segments = segments * 2 + 1;
    radius = Math.min(width / 2, height / 2, depth / 2, radius);
    let F = FORM.get(segments);
    if (!F) FORM.set(segments, (F = form(segments)));
    this.type = 'BoxGeometry';
    this.parameters = { ...F.teile };
    for (const q of F.gruppen) this.addGroup(q.start, q.count, q.materialIndex);
    if (segments === 1) {
      // (three: a plain box of one metre)
      const b = new BoxGeometry(1, 1, 1);
      this.setIndex(b.index);
      for (const k of ['position', 'normal', 'uv']) this.setAttribute(k, b.attributes[k]);
      return;
    }
    const n = F.n,
      P = new Float32Array(n * 3),
      N = new Float32Array(n * 3),
      U = new Float32Array(n * 2),
      { s, r, a, vorn, um, seite } = F,
      bx = width / 2 - radius,
      by = height / 2 - radius,
      bz = depth / 2 - radius,
      bogen = (2 * Math.PI * radius) / 4,
      anteil = [0, 0, 0],
      flach = [0, 0, 0];
    [width, height, depth].forEach((L, k) => {
      const mitte = Math.max(L - 2 * radius, 0);
      anteil[k] = (0.5 * bogen) / (bogen + mitte);
      flach[k] = mitte / (bogen + mitte);
    });
    for (let i = 0, k = 0; i < n * 3; i += 3) {
      P[i] = bx * s[i] + r[i] * radius;
      P[i + 1] = by * s[i + 1] + r[i + 1] * radius;
      P[i + 2] = bz * s[i + 2] + r[i + 2] * radius;
      N[i] = r[i];
      N[i + 1] = r[i + 1];
      N[i + 2] = r[i + 2];
      for (let j = 0; j < 2; j++, k++) {
        const q = anteil[seite[k]],
          w = vorn[k] ? a[k] * q : flach[seite[k]] + q + q * (1.0 - a[k]);
        U[k] = um[k] ? 1.0 - w : w;
      }
    }
    this.setAttribute('position', new BufferAttribute(P, 3));
    this.setAttribute('normal', new BufferAttribute(N, 3));
    this.setAttribute('uv', new BufferAttribute(U, 2));
  }
}
