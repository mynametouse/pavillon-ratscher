// ===================== the workbench without a browser: a small software renderer for three.js scenes in Node (same WB as buehne.js) =====================
// The browser lock is busy when many agents work; poses and parts can be judged from these pictures just as well (textures, sun, shadow; no
// reflections). Started by skizze_bild.mjs, which puts this module in the place of buehne.js.
import * as THREE from "three";
import { readFileSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { deflateSync } from "node:zlib";
import path from "node:path";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
const SEITE = [
  process.env.WB_SEITE,
  "/home/claude/probe/live/seite",
  path.resolve(import.meta.dirname, "../../viz3/dist"),
].find((p) => p && existsSync(path.join(p, "chars")));
const TEX = "/tmp/werkbank/_tex";
const [W, H] = (process.env.WB_GROSS || "1600x1000").split("x").map(Number);
const V = (x, y, z) => new THREE.Vector3(x, z, -y);

// ---- textures: data URIs → raw RGBA (Pillow), kept in /tmp ----
function bilder(datei, name) {
  const p = path.join(TEX, name.replace(/\W/g, "_"));
  if (!existsSync(p + ".json")) {
    mkdirSync(TEX, { recursive: true });
    const r = spawnSync(
      "python3",
      [
        "-c",
        `
import json,base64,io,sys
from PIL import Image
d=json.load(open(sys.argv[1])); L=[]
for i,im in enumerate(d.get('images',[])):
    u=im.get('uri','')
    if not u.startswith('data:'): L.append(None); continue
    I=Image.open(io.BytesIO(base64.b64decode(u.split(',',1)[1]))).convert('RGBA')
    I.thumbnail((512,512)); open(sys.argv[2]+'_%d.raw'%i,'wb').write(I.tobytes()); L.append(I.size)
json.dump(L,open(sys.argv[2]+'.json','w'))`,
        datei,
        p,
      ],
      { encoding: "utf8" },
    );
    if (r.status) throw new Error(r.stderr);
  }
  return JSON.parse(readFileSync(p + ".json", "utf8")).map(
    (s, i) => s && { w: s[0], h: s[1], d: readFileSync(p + "_" + i + ".raw") },
  );
}
// ---- a glTF (JSON with data URIs, meshopt, quantized) → three objects ----
const TYP = {
  5120: Int8Array,
  5121: Uint8Array,
  5122: Int16Array,
  5123: Uint16Array,
  5125: Uint32Array,
  5126: Float32Array,
};
const NK = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
const geladen = {};
async function gltf(datei, name) {
  await MeshoptDecoder.ready;
  const j =
      geladen[datei] ||
      (geladen[datei] = JSON.parse(readFileSync(datei, "utf8"))),
    img = bilder(datei, name);
  const buf = j.buffers.map((b) =>
      b.uri ? Buffer.from(b.uri.slice(b.uri.indexOf(",") + 1), "base64") : null,
    ),
    bv = j.bufferViews.map((v) => {
      const m = v.extensions && v.extensions.EXT_meshopt_compression;
      if (!m)
        return new Uint8Array(
          buf[v.buffer].buffer,
          buf[v.buffer].byteOffset + (v.byteOffset || 0),
          v.byteLength,
        ).slice();
      const out = new Uint8Array(m.count * m.byteStride),
        src = new Uint8Array(
          buf[m.buffer].buffer,
          buf[m.buffer].byteOffset + (m.byteOffset || 0),
          m.byteLength,
        );
      MeshoptDecoder.decodeGltfBuffer(
        out,
        m.count,
        m.byteStride,
        src,
        m.mode,
        m.filter,
      );
      return out;
    });
  const acc = (i, roh) => {
    const a = j.accessors[i],
      T = TYP[a.componentType],
      k = NK[a.type],
      v = bv[a.bufferView],
      st =
        j.bufferViews[a.bufferView].byteStride ||
        j.bufferViews[a.bufferView].extensions?.EXT_meshopt_compression
          ?.byteStride ||
        T.BYTES_PER_ELEMENT * k,
      out = roh ? new T(a.count * k) : new Float32Array(a.count * k),
      dv = new DataView(v.buffer, v.byteOffset, v.byteLength),
      g = {
        5120: "getInt8",
        5121: "getUint8",
        5122: "getInt16",
        5123: "getUint16",
        5125: "getUint32",
        5126: "getFloat32",
      }[a.componentType],
      nrm = a.normalized
        ? { 5120: 127, 5121: 255, 5122: 32767, 5123: 65535 }[a.componentType]
        : 1;
    for (let n = 0; n < a.count; n++)
      for (let c = 0; c < k; c++)
        out[n * k + c] =
          dv[g]((a.byteOffset || 0) + n * st + c * T.BYTES_PER_ELEMENT, true) /
          nrm;
    return out;
  };
  const mats = (j.materials || []).map((m) => {
    const p = m.pbrMetallicRoughness || {},
      t = p.baseColorTexture && j.textures[p.baseColorTexture.index],
      src = t && (t.extensions?.EXT_texture_webp?.source ?? t.source),
      M = new THREE.MeshStandardMaterial({ name: m.name });
    if (p.baseColorFactor) M.color.setRGB(...p.baseColorFactor.slice(0, 3));
    M.userData.tex = src != null ? img[src] : null;
    M.userData.maske = m.alphaMode && m.alphaMode !== "OPAQUE";
    return M;
  });
  const joints = new Set((j.skins || []).flatMap((s) => s.joints));
  const nodes = j.nodes.map((n, i) => {
    let o;
    if (n.mesh != null) {
      const prim = j.meshes[n.mesh].primitives.map((p) => {
        const g = new THREE.BufferGeometry(),
          A = p.attributes;
        g.setAttribute(
          "position",
          new THREE.BufferAttribute(acc(A.POSITION), 3),
        );
        if (A.NORMAL != null)
          g.setAttribute("normal", new THREE.BufferAttribute(acc(A.NORMAL), 3));
        if (A.TEXCOORD_0 != null) {
          const uv = acc(A.TEXCOORD_0),
            tr =
              j.materials?.[p.material]?.pbrMetallicRoughness?.baseColorTexture
                ?.extensions?.KHR_texture_transform;
          if (tr)
            for (let q = 0; q < uv.length; q += 2) {
              uv[q] = uv[q] * (tr.scale?.[0] ?? 1) + (tr.offset?.[0] ?? 0);
              uv[q + 1] =
                uv[q + 1] * (tr.scale?.[1] ?? 1) + (tr.offset?.[1] ?? 0);
            }
          g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
        }
        if (A.COLOR_0 != null) {
          g.setAttribute(
            "color",
            new THREE.BufferAttribute(
              acc(A.COLOR_0),
              NK[j.accessors[A.COLOR_0].type],
            ),
          );
          if (mats[p.material]) mats[p.material].vertexColors = true; // as three's own loader does
        }
        if (A.JOINTS_0 != null) {
          g.setAttribute(
            "skinIndex",
            new THREE.BufferAttribute(acc(A.JOINTS_0, true), 4),
          );
          g.setAttribute(
            "skinWeight",
            new THREE.BufferAttribute(acc(A.WEIGHTS_0), 4),
          );
        }
        if (p.indices != null)
          g.setIndex(new THREE.BufferAttribute(acc(p.indices, true), 1));
        return new (n.skin != null ? THREE.SkinnedMesh : THREE.Mesh)(
          g,
          mats[p.material] || new THREE.MeshStandardMaterial(),
        );
      });
      o = prim.length === 1 ? prim[0] : new THREE.Group().add(...prim);
    } else o = joints.has(i) ? new THREE.Bone() : new THREE.Object3D();
    o.name = THREE.PropertyBinding.sanitizeNodeName(n.name || "");
    if (n.matrix) o.applyMatrix4(new THREE.Matrix4().fromArray(n.matrix));
    if (n.translation) o.position.fromArray(n.translation);
    if (n.rotation) o.quaternion.fromArray(n.rotation);
    if (n.scale) o.scale.fromArray(n.scale);
    return o;
  });
  j.nodes.forEach((n, i) =>
    (n.children || []).forEach((c) => nodes[i].add(nodes[c])),
  );
  const scene = new THREE.Group();
  for (const r of j.scenes[j.scene || 0].nodes) scene.add(nodes[r]);
  scene.updateMatrixWorld(true);
  j.nodes.forEach((n, i) => {
    if (n.skin == null) return;
    const s = j.skins[n.skin],
      ib = acc(s.inverseBindMatrices),
      sk = new THREE.Skeleton(
        s.joints.map((x) => nodes[x]),
        s.joints.map((x, k) => new THREE.Matrix4().fromArray(ib, k * 16)),
      );
    nodes[i].traverse(
      (m) => m.isSkinnedMesh && m.bind(sk, new THREE.Matrix4()),
    );
  });
  return scene;
}
const ALIAS = JSON.parse(
  readFileSync(new URL("../../viz3/model_alias.json", import.meta.url), "utf8"),
); // the app's names of the models
async function lade(art, name) {
  if (art === "figur")
    return {
      scene: await gltf(path.join(SEITE, "chars", name + ".json"), "c_" + name),
    };
  if (art === "clips")
    return JSON.parse(
      readFileSync(path.join(SEITE, "chars", name + ".json"), "utf8"),
    );
  if (art === "modell")
    return gltf(
      path.join(
        SEITE,
        "models",
        (ALIAS[name] || { id: name }).id + ".glb.json",
      ),
      "m_" + name,
    );
  throw new Error("lade " + art);
}
const mats = {};
const mat = (o) =>
  mats[JSON.stringify(o)] ||
  (mats[JSON.stringify(o)] = new THREE.MeshStandardMaterial(
    Object.assign({ roughness: 0.85, metalness: 0 }, o),
  ));

// ---- the picture: colours, normals and depth of the nearest surface, then sun, sky and shadow ----
const scene = new THREE.Scene(),
  cam = new THREE.PerspectiveCamera(36, W / H, 0.05, 200);
const px = new Uint8Array(W * H * 3).fill(255);
const SONNE = new THREE.Vector3(-0.42, 0.72, 0.55).normalize();
const SM = 768;
const smap = new Float32Array(SM * SM);
const _v = new THREE.Vector3(),
  _m = new THREE.Matrix4(),
  _n3 = new THREE.Matrix3();
const col = new THREE.Color();
// all visible triangles in world space
function sammle() {
  const L = [];
  // one thing many times over: each of them with its own place
  const _i = new THREE.Matrix4();
  scene.traverseVisible((o) => {
    if (!o.isMesh || !o.geometry.attributes.position) return;
    if (!o.isInstancedMesh) return netz(o, o.matrixWorld);
    for (let i = 0; i < o.count; i++) {
      o.getMatrixAt(i, _i);
      netz(o, new THREE.Matrix4().multiplyMatrices(o.matrixWorld, _i));
    }
  });
  function netz(o, MW) {
    const P = o.geometry.attributes.position,
      N = o.geometry.attributes.normal,
      n = P.count,
      wp = new Float32Array(n * 3),
      wn = new Float32Array(n * 3);
    if (o.isSkinnedMesh) {
      const sk = o.skeleton,
        si = o.geometry.attributes.skinIndex.array,
        sw = o.geometry.attributes.skinWeight.array,
        B = sk.bones.map(
          (b, i) =>
            new THREE.Matrix4().multiplyMatrices(
              b.matrixWorld,
              sk.boneInverses[i],
            ).elements,
        );
      for (let i = 0; i < n; i++) {
        const x = P.array[i * 3],
          y = P.array[i * 3 + 1],
          z = P.array[i * 3 + 2],
          a = N.array[i * 3],
          b = N.array[i * 3 + 1],
          c = N.array[i * 3 + 2];
        let X = 0,
          Y = 0,
          Z = 0,
          A = 0,
          Bn = 0,
          C = 0,
          S = 0;
        for (let k = 0; k < 4; k++) {
          const w = sw[i * 4 + k];
          if (!w) continue;
          const e = B[si[i * 4 + k]];
          S += w;
          X += w * (e[0] * x + e[4] * y + e[8] * z + e[12]);
          Y += w * (e[1] * x + e[5] * y + e[9] * z + e[13]);
          Z += w * (e[2] * x + e[6] * y + e[10] * z + e[14]);
          A += w * (e[0] * a + e[4] * b + e[8] * c);
          Bn += w * (e[1] * a + e[5] * b + e[9] * c);
          C += w * (e[2] * a + e[6] * b + e[10] * c);
        }
        const l = Math.hypot(A, Bn, C) || 1;
        wp[i * 3] = X / S;
        wp[i * 3 + 1] = Y / S;
        wp[i * 3 + 2] = Z / S;
        wn[i * 3] = A / l;
        wn[i * 3 + 1] = Bn / l;
        wn[i * 3 + 2] = C / l;
      }
    } else {
      _n3.getNormalMatrix(MW);
      for (let i = 0; i < n; i++) {
        _v.fromBufferAttribute(P, i).applyMatrix4(MW);
        _v.toArray(wp, i * 3);
        if (N)
          _v.fromBufferAttribute(N, i)
            .applyMatrix3(_n3)
            .normalize()
            .toArray(wn, i * 3);
      }
    }
    const I = o.geometry.index
      ? o.geometry.index.array
      : Uint32Array.from({ length: n }, (_, i) => i);
    const gr =
      o.geometry.groups.length && Array.isArray(o.material)
        ? o.geometry.groups
        : [{ start: 0, count: I.length, materialIndex: 0 }];
    for (const g of gr)
      L.push({
        wp,
        wn,
        uv: o.geometry.attributes.uv?.array,
        ec: o.geometry.attributes.color,
        I,
        von: g.start,
        bis: g.start + g.count,
        M: Array.isArray(o.material) ? o.material[g.materialIndex] : o.material,
        nurSchatten: !!o.userData.nurSchatten,
      });
  }
  return L;
}
function schatten(L, mitte, r) {
  // depth from the sun on a square of 2 r metres
  const up = new THREE.Vector3(0, 1, 0),
    sx = new THREE.Vector3().crossVectors(up, SONNE).normalize(),
    sy = new THREE.Vector3().crossVectors(SONNE, sx);
  smap.fill(-1e9);
  const k = SM / (2 * r),
    pr = (a, i) => {
      const x = a[i * 3] - mitte.x,
        y = a[i * 3 + 1] - mitte.y,
        z = a[i * 3 + 2] - mitte.z;
      return [
        (x * sx.x + y * sx.y + z * sx.z + r) * k,
        (x * sy.x + y * sy.y + z * sy.z + r) * k,
        x * SONNE.x + y * SONNE.y + z * SONNE.z,
      ];
    };
  for (const q of L) {
    if (q.M.transparent || q.M.userData.maske) continue;
    for (let i = q.von; i < q.bis; i += 3)
      drei(
        pr(q.wp, q.I[i]),
        pr(q.wp, q.I[i + 1]),
        pr(q.wp, q.I[i + 2]),
        0,
        0,
        SM,
        SM,
        (x, y, u, v, w, z) => {
          const j = y * SM + x;
          if (z > smap[j]) smap[j] = z;
        },
        true,
      );
  }
  return (x, y, z) => {
    x -= mitte.x;
    y -= mitte.y;
    z -= mitte.z;
    const a = (x * sx.x + y * sx.y + z * sx.z + r) * k,
      b = (x * sy.x + y * sy.y + z * sy.z + r) * k,
      d = x * SONNE.x + y * SONNE.y + z * SONNE.z;
    let s = 0;
    for (let q = 0; q < 5; q++) {
      const X = (a + (q === 1 ? 1.4 : q === 3 ? -1.4 : 0)) | 0,
        Y = (b + (q === 2 ? 1.4 : q === 4 ? -1.4 : 0)) | 0;
      if (X < 0 || Y < 0 || X >= SM || Y >= SM || smap[Y * SM + X] < d + 0.014)
        s++;
    }
    return s / 5;
  };
}
// a triangle: screen x, y and a depth that runs evenly over it
function drei(a, b, c, x0, y0, x1, y1, f, beide) {
  const ar = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  if (!ar || (!beide && ar > 0)) return;
  const mx = Math.max(x0, Math.floor(Math.min(a[0], b[0], c[0]))),
    Mx = Math.min(x1 - 1, Math.ceil(Math.max(a[0], b[0], c[0]))),
    my = Math.max(y0, Math.floor(Math.min(a[1], b[1], c[1]))),
    My = Math.min(y1 - 1, Math.ceil(Math.max(a[1], b[1], c[1])));
  for (let y = my; y <= My; y++)
    for (let x = mx; x <= Mx; x++) {
      const X = x + 0.5,
        Y = y + 0.5,
        w = ((b[0] - a[0]) * (Y - a[1]) - (b[1] - a[1]) * (X - a[0])) / ar,
        v = ((X - a[0]) * (c[1] - a[1]) - (Y - a[1]) * (c[0] - a[0])) / ar,
        u = 1 - v - w;
      if (u < -1e-6 || v < -1e-6 || w < -1e-6) continue;
      f(x, y, u, v, w, u * a[2] + v * b[2] + w * c[2]);
    }
}
// What reaches behind the eye is cut at the near plane, as the app's camera does. (Left out whole, it hid one's own arms close before the eyes.)
function vorn(q, VP) {
  const nah = Math.max(0.04, cam.near),
    w = (i) =>
      VP[3] * q.wp[i * 3] +
      VP[7] * q.wp[i * 3 + 1] +
      VP[11] * q.wp[i * 3 + 2] +
      VP[15],
    E = { wp: [], wn: [], uv: [], ec: [] },
    I = [];
  const ecke = (a, b, k) => {
    const misch = (z, von, n, m = n) => {
      for (let c = 0; c < n; c++)
        z.push(von[a * m + c] + (von[b * m + c] - von[a * m + c]) * k);
    };
    misch(E.wp, q.wp, 3);
    misch(E.wn, q.wn, 3);
    if (q.uv) misch(E.uv, q.uv, 2);
    if (q.ec) misch(E.ec, q.ec.array, 3, q.ec.itemSize);
    return E.wp.length / 3 - 1;
  };
  for (let i = q.von; i < q.bis; i += 3) {
    const D = [q.I[i], q.I[i + 1], q.I[i + 2]],
      t = D.map(w),
      da = t.filter((x) => x >= nah).length;
    if (!da || da === 3) continue;
    const Q = [];
    for (let k = 0; k < 3; k++) {
      const n = (k + 1) % 3;
      if (t[k] >= nah) Q.push(ecke(D[k], D[k], 0));
      if (t[k] >= nah !== t[n] >= nah)
        Q.push(ecke(D[k], D[n], (nah - t[k]) / (t[n] - t[k])));
    }
    for (let k = 1; k + 1 < Q.length; k++) I.push(Q[0], Q[k], Q[k + 1]);
  }
  return I.length
    ? {
        ...q,
        wp: E.wp,
        wn: E.wn,
        uv: q.uv && E.uv,
        ec: q.ec && { array: E.ec, itemSize: 3 },
        I,
        von: 0,
        bis: I.length,
        ganz: true,
      }
    : null;
}
function male(x0, y0, w, h) {
  scene.updateMatrixWorld(true);
  cam.updateMatrixWorld(true);
  const L = sammle(),
    mitte = new THREE.Vector3(0, 0, -1)
      .transformDirection(cam.matrixWorld)
      .multiplyScalar(cam.userData.d || 3)
      .add(cam.position),
    sch = schatten(L, mitte, cam.userData.r || 2.2),
    VP = _m.multiplyMatrices(
      cam.projectionMatrix,
      cam.matrixWorldInverse,
    ).elements,
    N = w * h,
    tiefe = new Float32Array(N),
    farbe = new Uint8Array(N * 3),
    nr = new Float32Array(N * 3),
    da = new Uint8Array(N);
  // (natur-hand: one's own body, seen through one's own eyes, throws its shadow only)
  const zu = L.filter((q) => !q.nurSchatten).flatMap((q) =>
      [q, vorn(q, VP)].filter(Boolean),
    ),
    nah = Math.max(0.04, cam.near);
  for (const q of zu) {
    const n = q.wp.length / 3,
      S = [];
    for (let i = 0; i < n; i++) {
      const x = q.wp[i * 3],
        y = q.wp[i * 3 + 1],
        z = q.wp[i * 3 + 2],
        ww = VP[3] * x + VP[7] * y + VP[11] * z + VP[15];
      S.push([
        (((VP[0] * x + VP[4] * y + VP[8] * z + VP[12]) / ww) * 0.5 + 0.5) * w,
        (0.5 - ((VP[1] * x + VP[5] * y + VP[9] * z + VP[13]) / ww) * 0.5) * h,
        1 / ww,
        ww,
      ]);
    }
    const M = q.M,
      T = M.userData.tex || M.map?.image?.bild, // (a picture out of a file, or a canvas of ersatz_film.mjs)
      c = [M.color.r, M.color.g, M.color.b];
    col.copy(M.color).convertLinearToSRGB();
    const fb = [col.r * 255, col.g * 255, col.b * 255],
      beide = M.side === THREE.DoubleSide || M.userData.maske;
    for (let i = q.von; i < q.bis; i += 3) {
      const A = q.I[i],
        B = q.I[i + 1],
        C = q.I[i + 2],
        sa = S[A],
        sb = S[B],
        sc = S[C];
      if (!q.ganz && (sa[3] < nah || sb[3] < nah || sc[3] < nah)) continue;
      drei(
        sa,
        sb,
        sc,
        0,
        0,
        w,
        h,
        (x, y, u, v, ww, z) => {
          const j = y * w + x;
          if (z <= tiefe[j]) return;
          const a = (u * sa[2]) / z,
            b = (v * sb[2]) / z,
            d = (ww * sc[2]) / z;
          let r = fb[0],
            g = fb[1],
            bl = fb[2];
          if (T && q.uv) {
            let U = a * q.uv[A * 2] + b * q.uv[B * 2] + d * q.uv[C * 2],
              Vv =
                a * q.uv[A * 2 + 1] + b * q.uv[B * 2 + 1] + d * q.uv[C * 2 + 1];
            U -= Math.floor(U);
            Vv -= Math.floor(Vv);
            const k =
              (Math.min(T.h - 1, (Vv * T.h) | 0) * T.w +
                Math.min(T.w - 1, (U * T.w) | 0)) *
              4;
            if (M.userData.maske && T.d[k + 3] < 128) return;
            r = T.d[k] * c[0];
            g = T.d[k + 1] * c[1];
            bl = T.d[k + 2] * c[2];
          }
          // colours at the corners; a net that lacks them is black, as in the browser
          if (M.vertexColors) {
            const f = (n) => {
              if (!q.ec) return 0;
              const F = q.ec.array,
                s = q.ec.itemSize;
              return (
                Math.max(
                  0,
                  a * F[A * s + n] + b * F[B * s + n] + d * F[C * s + n],
                ) **
                (1 / 2.2)
              );
            };
            r *= f(0);
            g *= f(1);
            bl *= f(2);
          }
          if (M.transparent && M.opacity < 0.99 && (x + y) & 1) return;
          tiefe[j] = z;
          da[j] = 1;
          farbe[j * 3] = r;
          farbe[j * 3 + 1] = g;
          farbe[j * 3 + 2] = bl;
          for (let k = 0; k < 3; k++)
            nr[j * 3 + k] =
              a * q.wn[A * 3 + k] + b * q.wn[B * 3 + k] + d * q.wn[C * 3 + k];
        },
        beide,
      );
    }
  }
  // light, ground and sky
  const e = cam.matrixWorld.elements,
    th = Math.tan((cam.fov * Math.PI) / 360),
    asp = w / h,
    o = cam.position;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const j = y * w + x,
        cx = (((x + 0.5) / w) * 2 - 1) * th * asp,
        cy = (1 - ((y + 0.5) / h) * 2) * th;
      const dx = e[0] * cx + e[4] * cy - e[8],
        dy = e[1] * cx + e[5] * cy - e[9],
        dz = e[2] * cx + e[6] * cy - e[10]; // with depth 1 along the view
      let r, g, b, li;
      const zg = dy < -1e-4 ? (BODEN.y - o.y) / dy : 1e9;
      if (da[j] && (1 / tiefe[j] < zg + 0.002 || !BODEN.an)) {
        const t = 1 / tiefe[j],
          X = o.x + dx * t,
          Y = o.y + dy * t,
          Z = o.z + dz * t,
          nl = Math.hypot(nr[j * 3], nr[j * 3 + 1], nr[j * 3 + 2]) || 1;
        let nx = nr[j * 3] / nl,
          ny = nr[j * 3 + 1] / nl,
          nz = nr[j * 3 + 2] / nl;
        if (nx * dx + ny * dy + nz * dz > 0) {
          nx = -nx;
          ny = -ny;
          nz = -nz;
        }
        const s = Math.max(0, nx * SONNE.x + ny * SONNE.y + nz * SONNE.z);
        li = 0.5 + 0.14 * ny + (s > 0 ? 0.82 * s * sch(X, Y, Z) : 0);
        r = farbe[j * 3];
        g = farbe[j * 3 + 1];
        b = farbe[j * 3 + 2];
      } else if (zg < 80 && BODEN.an) {
        const X = o.x + dx * zg,
          Z = o.z + dz * zg,
          gx = Math.abs(X - Math.round(X)),
          gz = Math.abs(Z - Math.round(Z)),
          l = gx < 0.008 || gz < 0.008 ? 0.86 : 1,
          k =
            0.97 +
            0.05 *
              Math.sin(X * 91.7 + Z * 47.3) *
              Math.sin(Z * 83.1 - X * 31.7);
        r = 143 * l * k;
        g = 159 * l * k;
        b = 108 * l * k;
        li = 0.62 + 0.52 * sch(X, BODEN.y, Z);
      } else {
        r = 207;
        g = 224;
        b = 238;
        li = 1;
      }
      const q = ((y0 + y) * W + x0 + x) * 3;
      px[q] = Math.min(255, r * li);
      px[q + 1] = Math.min(255, g * li);
      px[q + 2] = Math.min(255, b * li);
    }
}
const BODEN = { y: 0, an: true };
let labels = [];
function blick(von, nach, fov = 36, aspect = W / H) {
  cam.fov = fov;
  cam.aspect = aspect;
  cam.position.copy(V(...von));
  cam.lookAt(V(...nach));
  cam.userData.d = cam.position.distanceTo(V(...nach));
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld(true);
}
const text = (x, y, s) => labels.push([x, y, s]);
function tafel(zellen, spalten = 4) {
  labels = [];
  px.fill(255);
  const w = Math.floor(W / spalten),
    h = Math.floor(H / Math.ceil(zellen.length / spalten));
  zellen.forEach((z, i) => {
    const cx = (i % spalten) * w,
      cy = Math.floor(i / spalten) * h;
    if (z.vor) z.vor();
    blick(z.von, z.nach, z.fov || 36, (w - 3) / (h - 3));
    cam.userData.r = z.r || 2.2;
    male(cx, cy, w - 3, h - 3);
    if (z.text) text(cx + 6, cy + 5, z.text);
    globalThis.fege?.();
  });
  return zellen.length;
}
const bild = () => {
  labels = [];
  cam.userData.r = 3.2;
  male(0, 0, W, H);
};
function kasten(a, o = {}) {
  const m = new THREE.Mesh(
    new THREE.BoxGeometry(a[1] - a[0], a[5] - a[4], a[3] - a[2]),
    mat({ color: 0xc9a46c, ...o }),
  );
  m.position.copy(V((a[0] + a[1]) / 2, (a[2] + a[3]) / 2, (a[4] + a[5]) / 2));
  scene.add(m);
  return m;
}
// a PNG with the labels (Pillow writes them)
const crcT = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc(b) {
  let c = ~0;
  for (let i = 0; i < b.length; i++) c = crcT[(c ^ b[i]) & 255] ^ (c >>> 8);
  return ~c >>> 0;
}
function stueck(t, d) {
  const l = Buffer.alloc(4),
    k = Buffer.concat([Buffer.from(t), d]),
    c = Buffer.alloc(4);
  l.writeUInt32BE(d.length);
  c.writeUInt32BE(crc(k));
  return Buffer.concat([l, k, c]);
}
export function speichere(datei) {
  const roh = Buffer.alloc((W * 3 + 1) * H),
    ih = Buffer.alloc(13);
  for (let y = 0; y < H; y++)
    Buffer.from(px.buffer, y * W * 3, W * 3).copy(roh, y * (W * 3 + 1) + 1);
  ih.writeUInt32BE(W, 0);
  ih.writeUInt32BE(H, 4);
  ih[8] = 8;
  ih[9] = 2;
  writeFileSync(
    datei,
    Buffer.concat([
      Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
      stueck("IHDR", ih),
      stueck("IDAT", deflateSync(roh, { level: 1 })),
      stueck("IEND", Buffer.alloc(0)),
    ]),
  );
  if (labels.length)
    spawnSync("python3", [
      "-c",
      `
import json,sys
from PIL import Image,ImageDraw,ImageFont
I=Image.open(sys.argv[1]); D=ImageDraw.Draw(I)
try: F=ImageFont.truetype('DejaVuSans-Bold.ttf',14)
except Exception: F=ImageFont.load_default()
for x,y,s in json.loads(sys.argv[2]):
    b=D.textbbox((x+5,y+3),s,font=F); D.rectangle((x,y,b[2]+5,b[3]+4),fill=(255,253,245)); D.text((x+5,y+3),s,fill=(34,48,28),font=F)
I.save(sys.argv[1])`,
      datei,
      JSON.stringify(labels),
    ]);
}
export const WB = {
  THREE,
  V,
  W,
  H,
  scene,
  cam,
  lade,
  mat,
  kasten,
  blick,
  text,
  tafel,
  bild,
  sonne() {},
  boden: () => 0,
  dirty() {},
  BODEN,
  node: true,
};
globalThis.WB = WB;
