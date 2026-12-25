// Generado por gen-tunel.py
#define P3 const uniform float* uniform
export void fila(uniform int nx, uniform size_t o0, uniform int sy, uniform int sz, P3 uniform F[19], uniform float* uniform G[19], const uniform unsigned int32* uniform M, P3 T0, uniform float cs2) {
  foreach (x = 1 ... nx - 1) {
    int64 k = (int64)o0 + x; unsigned int32 m = M[k];
    cif ((m & 0x80000000) == 0) {
      float f0 = F[0][k - (uniform int64)(0 + 0 * sy + 0 * sz)];
      float f1 = (m & 2) ? F[2][k] : F[1][k - (uniform int64)(1 + 0 * sy + 0 * sz)];
      float f2 = (m & 4) ? F[1][k] : F[2][k - (uniform int64)(-1 + 0 * sy + 0 * sz)];
      float f3 = (m & 8) ? F[4][k] : F[3][k - (uniform int64)(0 + 1 * sy + 0 * sz)];
      float f4 = (m & 16) ? F[3][k] : F[4][k - (uniform int64)(0 + -1 * sy + 0 * sz)];
      float f5 = (m & 32) ? F[6][k] : F[5][k - (uniform int64)(0 + 0 * sy + 1 * sz)];
      float f6 = (m & 64) ? F[5][k] : F[6][k - (uniform int64)(0 + 0 * sy + -1 * sz)];
      float f7 = (m & 128) ? F[8][k] : F[7][k - (uniform int64)(1 + 1 * sy + 0 * sz)];
      float f8 = (m & 256) ? F[7][k] : F[8][k - (uniform int64)(-1 + -1 * sy + 0 * sz)];
      float f9 = (m & 512) ? F[10][k] : F[9][k - (uniform int64)(1 + -1 * sy + 0 * sz)];
      float f10 = (m & 1024) ? F[9][k] : F[10][k - (uniform int64)(-1 + 1 * sy + 0 * sz)];
      float f11 = (m & 2048) ? F[12][k] : F[11][k - (uniform int64)(1 + 0 * sy + 1 * sz)];
      float f12 = (m & 4096) ? F[11][k] : F[12][k - (uniform int64)(-1 + 0 * sy + -1 * sz)];
      float f13 = (m & 8192) ? F[14][k] : F[13][k - (uniform int64)(1 + 0 * sy + -1 * sz)];
      float f14 = (m & 16384) ? F[13][k] : F[14][k - (uniform int64)(-1 + 0 * sy + 1 * sz)];
      float f15 = (m & 32768) ? F[16][k] : F[15][k - (uniform int64)(0 + 1 * sy + 1 * sz)];
      float f16 = (m & 65536) ? F[15][k] : F[16][k - (uniform int64)(0 + -1 * sy + -1 * sz)];
      float f17 = (m & 131072) ? F[18][k] : F[17][k - (uniform int64)(0 + 1 * sy + -1 * sz)];
      float f18 = (m & 262144) ? F[17][k] : F[18][k - (uniform int64)(0 + -1 * sy + 1 * sz)];
      float r = f0 + f1 + f2 + f3 + f4 + f5 + f6 + f7 + f8 + f9 + f10 + f11 + f12 + f13 + f14 + f15 + f16 + f17 + f18; float ir = 1.0f / r;
      float u = (+ f1 - f2 + f7 - f8 + f9 - f10 + f11 - f12 + f13 - f14) * ir;
      float v = (+ f3 - f4 + f7 - f8 - f9 + f10 + f15 - f16 + f17 - f18) * ir;
      float w = (+ f5 - f6 + f11 - f12 - f13 + f14 + f15 - f16 - f17 + f18) * ir;
      float vv = u * u + v * v + w * w; float lim = vv > 0.0484f ? 0.22f * rsqrt(vv) : 1.0f; u *= lim; v *= lim; w *= lim; float uu = 1.5f * (u * u + v * v + w * w);
      float e0 = 0.333333333f * r * (1.0f - uu);
      float d1 = 3.0f * (u); float e1 = 0.055555556f * r * (1.0f + d1 + 0.5f * d1 * d1 - uu); float n1 = f1 - e1;
      float d2 = 3.0f * (-u); float e2 = 0.055555556f * r * (1.0f + d2 + 0.5f * d2 * d2 - uu); float n2 = f2 - e2;
      float d3 = 3.0f * (v); float e3 = 0.055555556f * r * (1.0f + d3 + 0.5f * d3 * d3 - uu); float n3 = f3 - e3;
      float d4 = 3.0f * (-v); float e4 = 0.055555556f * r * (1.0f + d4 + 0.5f * d4 * d4 - uu); float n4 = f4 - e4;
      float d5 = 3.0f * (w); float e5 = 0.055555556f * r * (1.0f + d5 + 0.5f * d5 * d5 - uu); float n5 = f5 - e5;
      float d6 = 3.0f * (-w); float e6 = 0.055555556f * r * (1.0f + d6 + 0.5f * d6 * d6 - uu); float n6 = f6 - e6;
      float d7 = 3.0f * (u+v); float e7 = 0.027777778f * r * (1.0f + d7 + 0.5f * d7 * d7 - uu); float n7 = f7 - e7;
      float d8 = 3.0f * (-u-v); float e8 = 0.027777778f * r * (1.0f + d8 + 0.5f * d8 * d8 - uu); float n8 = f8 - e8;
      float d9 = 3.0f * (u-v); float e9 = 0.027777778f * r * (1.0f + d9 + 0.5f * d9 * d9 - uu); float n9 = f9 - e9;
      float d10 = 3.0f * (-u+v); float e10 = 0.027777778f * r * (1.0f + d10 + 0.5f * d10 * d10 - uu); float n10 = f10 - e10;
      float d11 = 3.0f * (u+w); float e11 = 0.027777778f * r * (1.0f + d11 + 0.5f * d11 * d11 - uu); float n11 = f11 - e11;
      float d12 = 3.0f * (-u-w); float e12 = 0.027777778f * r * (1.0f + d12 + 0.5f * d12 * d12 - uu); float n12 = f12 - e12;
      float d13 = 3.0f * (u-w); float e13 = 0.027777778f * r * (1.0f + d13 + 0.5f * d13 * d13 - uu); float n13 = f13 - e13;
      float d14 = 3.0f * (-u+w); float e14 = 0.027777778f * r * (1.0f + d14 + 0.5f * d14 * d14 - uu); float n14 = f14 - e14;
      float d15 = 3.0f * (v+w); float e15 = 0.027777778f * r * (1.0f + d15 + 0.5f * d15 * d15 - uu); float n15 = f15 - e15;
      float d16 = 3.0f * (-v-w); float e16 = 0.027777778f * r * (1.0f + d16 + 0.5f * d16 * d16 - uu); float n16 = f16 - e16;
      float d17 = 3.0f * (v-w); float e17 = 0.027777778f * r * (1.0f + d17 + 0.5f * d17 * d17 - uu); float n17 = f17 - e17;
      float d18 = 3.0f * (-v+w); float e18 = 0.027777778f * r * (1.0f + d18 + 0.5f * d18 * d18 - uu); float n18 = f18 - e18;
      float pxx = + n1 + n2 + n7 + n8 + n9 + n10 + n11 + n12 + n13 + n14;
      float pyy = + n3 + n4 + n7 + n8 + n9 + n10 + n15 + n16 + n17 + n18;
      float pzz = + n5 + n6 + n11 + n12 + n13 + n14 + n15 + n16 + n17 + n18;
      float pxy = + n7 + n8 - n9 - n10;
      float pxz = + n11 + n12 - n13 - n14;
      float pyz = + n15 + n16 - n17 - n18;
      float pp = sqrt(pxx * pxx + pyy * pyy + pzz * pzz + 2.0f * (pxy * pxy + pxz * pxz + pyz * pyz)); float t0 = T0[x]; float t = 0.5f * (t0 + sqrt(t0 * t0 + 25.455844f * cs2 * pp * ir)); float a = (1.0f - 1.0f / t) * 4.5f; float tr = (pxx + pyy + pzz) * 0.333333333f;
      G[0][k] = e0 + 0.333333333f * a * ( - tr);
      G[1][k] = e1 + 0.055555556f * a * (+ pxx - tr);
      G[2][k] = e2 + 0.055555556f * a * (+ pxx - tr);
      G[3][k] = e3 + 0.055555556f * a * (+ pyy - tr);
      G[4][k] = e4 + 0.055555556f * a * (+ pyy - tr);
      G[5][k] = e5 + 0.055555556f * a * (+ pzz - tr);
      G[6][k] = e6 + 0.055555556f * a * (+ pzz - tr);
      G[7][k] = e7 + 0.027777778f * a * (+ pxx + pyy + 2.0f * pxy - tr);
      G[8][k] = e8 + 0.027777778f * a * (+ pxx + pyy + 2.0f * pxy - tr);
      G[9][k] = e9 + 0.027777778f * a * (+ pxx + pyy - 2.0f * pxy - tr);
      G[10][k] = e10 + 0.027777778f * a * (+ pxx + pyy - 2.0f * pxy - tr);
      G[11][k] = e11 + 0.027777778f * a * (+ pxx + pzz + 2.0f * pxz - tr);
      G[12][k] = e12 + 0.027777778f * a * (+ pxx + pzz + 2.0f * pxz - tr);
      G[13][k] = e13 + 0.027777778f * a * (+ pxx + pzz - 2.0f * pxz - tr);
      G[14][k] = e14 + 0.027777778f * a * (+ pxx + pzz - 2.0f * pxz - tr);
      G[15][k] = e15 + 0.027777778f * a * (+ pyy + pzz + 2.0f * pyz - tr);
      G[16][k] = e16 + 0.027777778f * a * (+ pyy + pzz + 2.0f * pyz - tr);
      G[17][k] = e17 + 0.027777778f * a * (+ pyy + pzz - 2.0f * pyz - tr);
      G[18][k] = e18 + 0.027777778f * a * (+ pyy + pzz - 2.0f * pyz - tr);
    }
  }
}
export void media(uniform int nx, uniform size_t o0, uniform int sy, uniform int sz, P3 uniform F[19], const uniform unsigned int32* uniform M, uniform float* uniform A) {
  foreach (x = 1 ... nx - 1) { int64 k = (int64)o0 + x; if ((M[k] & 0x80000000) == 0) {
    float r = F[0][k] + F[1][k] + F[2][k] + F[3][k] + F[4][k] + F[5][k] + F[6][k] + F[7][k] + F[8][k] + F[9][k] + F[10][k] + F[11][k] + F[12][k] + F[13][k] + F[14][k] + F[15][k] + F[16][k] + F[17][k] + F[18][k]; float ir = 1.0f / r;
    float u = (+ F[1][k] - F[2][k] + F[7][k] - F[8][k] + F[9][k] - F[10][k] + F[11][k] - F[12][k] + F[13][k] - F[14][k]) * ir;
    float v = (+ F[3][k] - F[4][k] + F[7][k] - F[8][k] - F[9][k] + F[10][k] + F[15][k] - F[16][k] + F[17][k] - F[18][k]) * ir;
    float w = (+ F[5][k] - F[6][k] + F[11][k] - F[12][k] - F[13][k] + F[14][k] + F[15][k] - F[16][k] - F[17][k] + F[18][k]) * ir;
    A[k * 4] += u; A[k * 4 + 1] += v; A[k * 4 + 2] += w; A[k * 4 + 3] += r;
  } }
}
