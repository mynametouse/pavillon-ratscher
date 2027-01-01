// The small nets of the planner reckon their convolutions with this, four numbers at a time (viz3/src/grund/karte/schreber_netz.js; docs/planer/schreber.md). It stands there as text, in base64:
//   clang --target=wasm32 -Os -msimd128 -nostdlib -ffreestanding -Wl,--no-entry -Wl,--import-memory -Wl,--strip-all -Wl,-z,stack-size=1024 -Wl,--initial-memory=131072 -o falte.wasm falte.c
//   base64 -w0 falte.wasm
// F: ein maps of m × m numbers, one after the other · g: aus × ein × k × k weights (k: 1 or 3) · b: aus numbers · O: the answer, aus maps of h × h with h = ⌈m / s⌉ · s: step, d: gap
// T: room to turn things about, (m + 2 d)² × ein + aus₈ × (ein × k × k + 1) numbers, aus₈: aus rounded up to a multiple of eight
#include <wasm_simd128.h>
typedef const float *Q;
typedef v128_t V;
#define PLUS(a, q, g) a = wasm_f32x4_add(a, wasm_f32x4_mul(q, g))

__attribute__((export_name("falte"))) void falte(Q F, Q g, Q b, float *O, float *T, int aus, int ein, int k, int m, int s, int d, int relu) {
  const int r = k > 1 ? d : 0, W = m + 2 * r, h = (m + s - 1) / s, kk = k * k, A = (aus + 7) & ~7;
  float *R = T, *G = R + W * W * ein, *B = G + A * ein * kk;
  // the maps with a rim of noughts round them, all channels of a place side by side
  for (int i = 0, e = W * W * ein; i < e; i++) R[i] = 0;
  for (int e = 0; e < ein; e++)
    for (int j = 0; j < m; j++) {
      Q f = F + (e * m + j) * m;
      float *z = R + ((j + r) * W + r) * ein + e;
      for (int i = 0; i < m; i++, z += ein) *z = f[i];
    }
  // the weights: eight channels of the answer side by side
  for (int o = 0; o < A; o++) {
    B[o] = o < aus ? b[o] : 0;
    for (int t = 0; t < kk; t++)
      for (int e = 0; e < ein; e++) G[((o >> 3) * kk + t) * ein * 8 + e * 8 + (o & 7)] = o < aus ? g[(o * ein + e) * kk + t] : 0;
  }
  // eight channels of four places at a time
  const V null = wasm_f32x4_const_splat(0);
  for (int o = 0; o < aus; o += 8) {
    const float *w = G + (o >> 3) * kk * ein * 8;
    const int voll = aus - o < 8 ? aus - o : 8;
    for (int j = 0; j < h; j++)
      for (int i = 0; i < h; i += 4) {
        const int je = h - i < 4 ? h - i : 4;
        Q x[4];
        for (int p = 0; p < 4; p++) x[p] = R + ((j * s + r) * W + r + (p < je ? i + p : i) * s) * ein;
        V a0 = wasm_v128_load(B + o), a1 = wasm_v128_load(B + o + 4), b0 = a0, b1 = a1, c0 = a0, c1 = a1, d0 = a0, d1 = a1, q;
        for (int t = 0; t < kk; t++) {
          const int an = k > 1 ? ((t / 3 - 1) * W + (t % 3 - 1)) * d * ein : 0;
          Q x0 = x[0] + an, x1 = x[1] + an, x2 = x[2] + an, x3 = x[3] + an, u = w + t * ein * 8;
          for (int e = 0; e < ein; e++, u += 8) {
            const V g0 = wasm_v128_load(u), g1 = wasm_v128_load(u + 4);
            q = wasm_v128_load32_splat(x0 + e); PLUS(a0, q, g0); PLUS(a1, q, g1);
            q = wasm_v128_load32_splat(x1 + e); PLUS(b0, q, g0); PLUS(b1, q, g1);
            q = wasm_v128_load32_splat(x2 + e); PLUS(c0, q, g0); PLUS(c1, q, g1);
            q = wasm_v128_load32_splat(x3 + e); PLUS(d0, q, g0); PLUS(d1, q, g1);
          }
        }
        V y[8] = {a0, a1, b0, b1, c0, c1, d0, d1};
        if (relu) for (int p = 0; p < 8; p++) y[p] = wasm_f32x4_pmax(y[p], null);
        for (int c = 0; c < voll; c++)
          for (int p = 0; p < je; p++) O[((o + c) * h + j) * h + i + p] = ((float *)y)[p * 8 + c];
      }
  }
}
