// ===================== the workbench of „Echt bauen“: three.js, ground, sun, loaders and a contact sheet – without the app (WB) =====================
// For modules that get their surroundings handed in (gg/gg_hand.js, gg/gg_schau_kern.js): a picture in seconds instead of 80 s for the app.
// Site coordinates everywhere as in the app: x east, y north, z up (metres) ↔ three.js (x, z, -y). See README.md beside this file.
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";

const GL = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const V = (x, y, z) => new THREE.Vector3(x, z, -y);
const cache = {};
const hole = (k, f) => cache[k] || (cache[k] = f());

// lade('figur', 'player_m') → { scene, … } (a fresh glTF each time: a skeleton cannot be shared), lade('clips', 'pclips_m') → JSON,
// lade('modell', 'spade') → THREE.Object3D (shared source, cloned; names of the app, viz3/model_alias.json, or the file's own)
const ALIAS = {
  drill: "Drill_01",
  mallet: "wooden_hammer_01",
  tape: "measuring_tape_01",
  spade: "rusted_spade_01",
  handsaw: "handsaw_wood",
};
function lade(art, name) {
  if (art === "figur") return GL.loadAsync("chars/" + name + ".json");
  if (art === "clips")
    return hole("c/" + name, () =>
      fetch("chars/" + name + ".json").then((r) => r.json()),
    );
  if (art === "modell")
    return hole("m/" + name, () =>
      GL.loadAsync("models/" + (ALIAS[name] || name) + ".glb.json").then(
        (g) => g.scene,
      ),
    ).then((s) => s.clone(true));
  return Promise.reject(new Error("lade " + art));
}
// materials by plain options, shared – in the app: core/assets.js plain
const mats = {};
function mat(o) {
  const k = JSON.stringify(o);
  return (
    mats[k] ||
    (mats[k] = new THREE.MeshStandardMaterial(
      Object.assign({ roughness: 0.85, metalness: 0 }, o),
    ))
  );
}

const W = innerWidth,
  H = innerHeight;
const R = new THREE.WebGLRenderer({
  antialias: true,
  preserveDrawingBuffer: true,
});
R.setPixelRatio(1);
R.setSize(W, H);
R.shadowMap.enabled = true;
R.shadowMap.type = THREE.PCFShadowMap;
R.toneMapping = THREE.ACESFilmicToneMapping;
R.toneMappingExposure = 1.05;
document.body.appendChild(R.domElement);
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xcfe0ee);
scene.add(new THREE.HemisphereLight(0xe4efff, 0x8a9368, 1.55));
const sun = new THREE.DirectionalLight(0xfff1dc, 2.7);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, {
  left: -5,
  right: 5,
  top: 5,
  bottom: -5,
  near: 1,
  far: 40,
});
sun.shadow.bias = -0.0006;
sun.shadow.normalBias = 0.012;
scene.add(sun, sun.target);
// where the light (and its shadow box) is centred; r: half the box
function sonne(x = 0, y = 0, r = 5) {
  sun.position.copy(V(x - 7, y - 9, 13));
  sun.target.position.copy(V(x, y, 0.6));
  Object.assign(sun.shadow.camera, { left: -r, right: r, top: r, bottom: -r });
  sun.shadow.camera.updateProjectionMatrix();
}
sonne();
// the ground: short grass with a faint metre grid, so feet that slide or float are seen
{
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const q = c.getContext("2d");
  q.fillStyle = "#8f9f6c";
  q.fillRect(0, 0, 512, 512);
  let s = 7;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 9000; i++) {
    q.strokeStyle = ["#9cab78", "#7f9060", "#a8b486"][(rnd() * 3) | 0];
    q.globalAlpha = 0.4;
    const x = rnd() * 512,
      y = rnd() * 512;
    q.beginPath();
    q.moveTo(x, y);
    q.lineTo(x + rnd() * 6 - 3, y - 2 - rnd() * 7);
    q.stroke();
  }
  q.globalAlpha = 0.5;
  q.strokeStyle = "#6d7d50";
  q.strokeRect(0, 0, 512, 512);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(60, 60);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({ map: t, roughness: 1 }),
  );
  m.receiveShadow = true;
  m.name = "boden";
  scene.add(m);
}
const cam = new THREE.PerspectiveCamera(36, W / H, 0.05, 200);
// a box in site coordinates [x0, x1, y0, y1, z0, z1] (as the parts of gbau/gb_bau.js) as a mesh
function kasten(a, o = {}) {
  const m = new THREE.Mesh(
    new THREE.BoxGeometry(a[1] - a[0], a[5] - a[4], a[3] - a[2]),
    mat({ color: 0xc9a46c, ...o }),
  );
  m.position.copy(V((a[0] + a[1]) / 2, (a[2] + a[3]) / 2, (a[4] + a[5]) / 2));
  m.castShadow = m.receiveShadow = true;
  scene.add(m);
  return m;
}
// the camera: from [x, y, z] to [x, y, z]
function blick(von, nach, fov = 36, aspect = W / H) {
  cam.fov = fov;
  cam.aspect = aspect;
  cam.position.copy(V(...von));
  cam.lookAt(V(...nach));
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld(true);
}
const labels = [];
function text(x, y, s) {
  const e = document.createElement("div");
  e.className = "wb";
  e.textContent = s;
  e.style.left = x + "px";
  e.style.top = y + "px";
  document.body.appendChild(e);
  labels.push(e);
}
// a contact sheet: zellen = [{ vor(): prepare the scene, von, nach, fov, text }, …] in a grid of n columns, drawn into one picture
function tafel(zellen, spalten = 4) {
  for (const e of labels.splice(0)) e.remove();
  const zeilen = Math.ceil(zellen.length / spalten),
    w = Math.floor(W / spalten),
    h = Math.floor(H / zeilen);
  R.setScissorTest(false);
  R.setClearColor(0xffffff, 1);
  R.clear();
  R.setScissorTest(true);
  zellen.forEach((z, i) => {
    const cx = (i % spalten) * w,
      cy = Math.floor(i / spalten) * h;
    if (z.vor) z.vor();
    scene.updateMatrixWorld(true);
    blick(z.von, z.nach, z.fov || 36, (w - 3) / (h - 3));
    R.setViewport(cx, H - cy - h + 3, w - 3, h - 3);
    R.setScissor(cx, H - cy - h + 3, w - 3, h - 3);
    R.render(scene, cam);
    if (z.text) text(cx + 6, cy + 5, z.text);
  });
  R.setScissorTest(false);
  R.setViewport(0, 0, W, H);
  return zellen.length;
}
function bild() {
  R.setViewport(0, 0, W, H);
  R.render(scene, cam);
}
export const WB = {
  THREE,
  V,
  W,
  H,
  R,
  scene,
  cam,
  sun,
  sonne,
  lade,
  mat,
  kasten,
  blick,
  text,
  tafel,
  bild,
  boden: () => 0, // the height of the ground at x, y (flat here)
  dirty: () => {},
};
window.WB = WB;
window.addEventListener("error", (e) =>
  console.log(
    "FEHLER " + e.message + " " + (e.filename || "") + ":" + e.lineno,
  ),
);
window.addEventListener("unhandledrejection", (e) =>
  console.log("FEHLER " + ((e.reason && e.reason.stack) || e.reason)),
);
