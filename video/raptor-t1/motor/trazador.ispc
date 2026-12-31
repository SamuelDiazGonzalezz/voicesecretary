// Trazador de rayos del documental: ISPC (16 píxeles a la vez) sobre Embree.
// Luces de estudio rectangulares evaluadas de forma analítica (sin ruido) y visibilidad trazada (sombras, oclusión,
// reflejos). El ruido solo queda en la visibilidad, que es suave y se filtra aparte sin tocar el detalle.
#include "embree4/rtcore.isph"

typedef float<3> vec3;
typedef float<2> vec2;
#undef PI
#define PI 3.14159265f

struct Rect { float c[3], u[3], v[3], n[3]; float hu, hv; float e[3]; float soft; };
struct Region { int n; float p[6][4]; float col[3]; float rough, metal, mezcla, trama; float term[6]; int une[2]; }; // une: regiones que se suman a esta (corte escalonado)
struct Mat { int type; int tex[4]; float col[3]; float rough, metal, spec, coat, coatR, bump, scale; float col2[3]; float axis[3]; float org[3]; float par[8]; };
struct Inst { float o2w[12]; float w2o[12]; int mesh, mat, mask, tint; float col[3], emis; float par[4]; float m0[12], m1[12]; int grp; float ngm[9]; unsigned int sena; }; // grp: fundida en un grupo; ngm lleva la normal del grupo a la pieza
struct MeshS { const uniform float* uniform pos; const uniform float* uniform nrm; const uniform float* uniform uv; const uniform float* uniform val; const uniform int* uniform idx; int nt; int pad; };
struct Tex { const uniform uint8* uniform data; int w, h, nl, wrap; int off[14]; };
struct Cam { float p0[3], r0[3], u0[3], f0[3], p1[3], r1[3], u1[3], f1[3]; float tx, ty, sx, sy, ap, fd; };
struct Scene {
  void* uniform top; const int* uniform gbase; const int* uniform glist; // árbol y tabla (grupo, pieza) → instancia
  const Inst* uniform inst; const MeshS* uniform mesh; const Mat* uniform mat; const Tex* uniform tex;
  int nl; Rect L[10];
  int nreg; Region reg[3];
  int nq; float qk, qb, qs; float qp[4]; float qf[14][5]; // cámara térmica: mezcla, fondo, borde, plano de barrido y focos (centro, radio, intensidad)
  float dz[3], dh[3], dn[3]; float domeE[33][3]; int ntira; float tira[8][12]; // tiras: dirección, eje largo, semiancho y semialto (tangentes), color, borde
  int ground; float gz, grough, grefl, gshadow; float gb[3];
  float bgA[3], bgB[3], bgC[3]; float bgp[6];
  Cam cam;
  int w, h; float time; int frame; float aoDist; float clampL; int layers; int maskAll;
  float fog[3]; float fogD;
  const uniform float* uniform bn; const uniform float* uniform srgb;
};

static inline float dot(vec3 a, vec3 b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
static inline vec3 cross(vec3 a, vec3 b) { vec3 r = { a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x }; return r; }
static inline float len(vec3 a) { return sqrt(dot(a, a)); }
static inline vec3 norm(vec3 a) { return a * rcp(sqrt(max(dot(a, a), 1e-20f))); }
static inline vec3 V3(float x, float y, float z) { vec3 r = { x, y, z }; return r; }
static inline vec3 U3(const uniform float a[3]) { vec3 r = { a[0], a[1], a[2] }; return r; }
static inline float sat(float x) { return clamp(x, 0.0f, 1.0f); }
static inline float mixf(float a, float b, float t) { return a + (b - a) * t; }
static inline vec3 mix3(vec3 a, vec3 b, float t) { return a + (b - a) * t; }
static inline float lum(vec3 c) { return 0.2126f * c.x + 0.7152f * c.y + 0.0722f * c.z; }
static inline vec3 min3(vec3 a, float b) { return V3(min(a.x, b), min(a.y, b), min(a.z, b)); }
static inline vec3 clamp3(vec3 a) { return V3(sat(a.x), sat(a.y), sat(a.z)); }
static inline float sstep(float a, float b, float x) { float t = sat((x - a) / (b - a)); return t * t * (3 - 2 * t); }
static inline float ex(float x) { return x < -40.0f ? 0.0f : exp(x); } // la exponencial rápida se desborda con negativos grandes
static inline float fr(float x) { return x - floor(x); }
static inline void basis(vec3 n, vec3 &t, vec3 &b) {
  float s = n.z >= 0 ? 1.0f : -1.0f; float a = -1.0f / (s + n.z); float c = n.x * n.y * a;
  t = V3(1 + s * n.x * n.x * a, s * c, -s * n.x); b = V3(c, s + n.y * n.y * a, -n.y);
}

// ───── ruido procedural
static inline float h3(int x, int y, int z) {
  unsigned int h = (unsigned int)x * 374761393u + (unsigned int)y * 668265263u + (unsigned int)z * 2147483647u;
  h = (h ^ (h >> 13)) * 1274126177u; h ^= h >> 16; return (h & 0xffffffu) * (1.0f / 16777216.0f);
}
// Ruido de valor con derivada: devuelve el valor y deja el gradiente en g.
static float vnoise(vec3 p, vec3 &g) {
  int ix = (int)floor(p.x), iy = (int)floor(p.y), iz = (int)floor(p.z);
  float fx = p.x - ix, fy = p.y - iy, fz = p.z - iz;
  float ux = fx * fx * fx * (fx * (fx * 6 - 15) + 10), uy = fy * fy * fy * (fy * (fy * 6 - 15) + 10), uz = fz * fz * fz * (fz * (fz * 6 - 15) + 10);
  float dx = 30 * fx * fx * (fx * (fx - 2) + 1), dy = 30 * fy * fy * (fy * (fy - 2) + 1), dz = 30 * fz * fz * (fz * (fz - 2) + 1);
  float a = h3(ix, iy, iz), b = h3(ix + 1, iy, iz), c = h3(ix, iy + 1, iz), d = h3(ix + 1, iy + 1, iz);
  float e = h3(ix, iy, iz + 1), f = h3(ix + 1, iy, iz + 1), gg = h3(ix, iy + 1, iz + 1), h = h3(ix + 1, iy + 1, iz + 1);
  float k0 = a, k1 = b - a, k2 = c - a, k3 = e - a, k4 = a - b - c + d, k5 = a - c - e + gg, k6 = a - b - e + f, k7 = -a + b + c - d + e - f - gg + h;
  g.x = dx * (k1 + k4 * uy + k6 * uz + k7 * uy * uz);
  g.y = dy * (k2 + k5 * uz + k4 * ux + k7 * uz * ux);
  g.z = dz * (k3 + k6 * ux + k5 * uy + k7 * ux * uy);
  return k0 + k1 * ux + k2 * uy + k3 * uz + k4 * ux * uy + k5 * uy * uz + k6 * uz * ux + k7 * ux * uy * uz;
}

// ───── texturas RGBA8 con cadena de reducción
static vec3 texel(const Tex* uniform tx, int off, int w, int h, int x, int y, const uniform float* uniform lut, float &a) {
  int i = off + (y * w + x) * 4; vec3 c; a = 0;
  c.x = lut[(int)tx->data[i]]; c.y = lut[(int)tx->data[i + 1]]; c.z = lut[(int)tx->data[i + 2]]; a = tx->data[i + 3] * (1.0f / 255.0f);
  return c;
}
static vec3 sampleTex(const Scene* uniform sc, uniform int k, float u, float v, float lodPx, float &alpha) {
  const Tex* uniform tx = &sc->tex[k];
  int l = clamp((int)floor(log(max(lodPx * tx->w, 1.0f)) * 1.442695f), 0, tx->nl - 1);
  int w = max(tx->w >> l, 1), h = max(tx->h >> l, 1); int off = tx->off[l];
  float x = u * w - 0.5f, y = v * h - 0.5f; int xi = (int)floor(x), yi = (int)floor(y); float fx = x - xi, fy = y - yi;
  int x1, y1;
  if (tx->wrap) { xi = ((xi % w) + w) % w; yi = ((yi % h) + h) % h; x1 = (xi + 1) % w; y1 = (yi + 1) % h; }
  else { x1 = clamp(xi + 1, 0, w - 1); y1 = clamp(yi + 1, 0, h - 1); xi = clamp(xi, 0, w - 1); yi = clamp(yi, 0, h - 1); }
  float a0, a1, a2, a3;
  vec3 c0 = texel(tx, off, w, h, xi, yi, sc->srgb, a0), c1 = texel(tx, off, w, h, x1, yi, sc->srgb, a1);
  vec3 c2 = texel(tx, off, w, h, xi, y1, sc->srgb, a2), c3 = texel(tx, off, w, h, x1, y1, sc->srgb, a3);
  alpha = mixf(mixf(a0, a1, fx), mixf(a2, a3, fx), fy);
  return mix3(mix3(c0, c1, fx), mix3(c2, c3, fx), fy);
}

// ───── muestreo: ruido azul por píxel más sucesión de baja discrepancia por muestra y fotograma
static const uniform float R1[2] = { 0.75487767f, 0.56984029f };
static inline float rnd(const Scene* uniform sc, int px, int py, uniform int s, uniform int d) {
  int x = (px + d * 37 + (d >> 1) * 11) & 127, y = (py + d * 59 + (d >> 2) * 23) & 127;
  return fr(sc->bn[y * 128 + x] + (s + sc->frame * 5) * R1[d & 1] + d * 0.1375f);
}

// ───── intersección
struct Hit { float t; int inst, prim; float u, v; vec3 ng; int cap; vec3 cn; int liso; };

// Normal geométrica en ejes de la pieza: las que van fundidas en un grupo guardan su propio giro
static inline vec3 normalG(const Scene* uniform sc, int inst, vec3 g) { const Inst* varying I = &sc->inst[inst]; if (I->grp) { const uniform float* varying m = &I->ngm[0]; g = V3(m[0] * g.x + m[1] * g.y + m[2] * g.z, m[3] * g.x + m[4] * g.y + m[5] * g.z, m[6] * g.x + m[7] * g.y + m[8] * g.z); } return g; }
static inline void isect(const Scene* uniform sc, vec3 o, vec3 d, float tn, float tf, float time, unsigned int mask, Hit &h, uniform bool coh) {
  RTCRayHit q;
  q.ray.org_x = o.x; q.ray.org_y = o.y; q.ray.org_z = o.z; q.ray.dir_x = d.x; q.ray.dir_y = d.y; q.ray.dir_z = d.z;
  q.ray.tnear = tn; q.ray.tfar = tf; q.ray.time = time; q.ray.mask = mask; q.ray.id = 0; q.ray.flags = 0;
  q.hit.geomID = RTC_INVALID_GEOMETRY_ID; q.hit.instID[0] = RTC_INVALID_GEOMETRY_ID;
  uniform RTCIntersectArguments a; rtcInitIntersectArguments(&a); a.flags = coh ? RTC_RAY_QUERY_FLAG_COHERENT : RTC_RAY_QUERY_FLAG_INCOHERENT;
  rtcIntersectV((RTCScene)sc->top, &q, &a);
  h.inst = -1; h.cap = 0; h.t = tf;
  if (q.hit.geomID != RTC_INVALID_GEOMETRY_ID) {
    h.t = q.ray.tfar; h.inst = sc->glist[sc->gbase[(int)q.hit.instID[0]] + (int)q.hit.geomID]; h.prim = (int)q.hit.primID; h.u = q.hit.u; h.v = q.hit.v;
    h.ng = normalG(sc, h.inst, V3(q.hit.Ng_x, q.hit.Ng_y, q.hit.Ng_z));
  }
}
static inline bool occl(const Scene* uniform sc, vec3 o, vec3 d, float tn, float tf, float time, uniform unsigned int mask) {
  RTCRay q;
  q.org_x = o.x; q.org_y = o.y; q.org_z = o.z; q.dir_x = d.x; q.dir_y = d.y; q.dir_z = d.z;
  q.tnear = tn; q.tfar = tf; q.time = time; q.mask = mask; q.id = 0; q.flags = 0;
  uniform RTCOccludedArguments a; rtcInitOccludedArguments(&a);
  rtcOccludedV((RTCScene)sc->top, &q, &a);
  return q.tfar < 0;
}
static inline vec3 objDir(const Scene* uniform sc, int ins, vec3 d) {
  const uniform float* varying m = &sc->inst[ins].w2o[0];
  return V3(m[0] * d.x + m[1] * d.y + m[2] * d.z, m[4] * d.x + m[5] * d.y + m[6] * d.z, m[8] * d.x + m[9] * d.y + m[10] * d.z);
}
static inline void span(const Region* uniform R, vec3 o, vec3 d, float &ta, float &tb, vec3 &nb) {
  ta = -1e30f; tb = 1e30f; nb = V3(0, 0, 1);
  for (uniform int i = 0; i < R->n; i++) {
    float dn = R->p[i][0] * d.x + R->p[i][1] * d.y + R->p[i][2] * d.z, on = R->p[i][0] * o.x + R->p[i][1] * o.y + R->p[i][2] * o.z + R->p[i][3];
    if (abs(dn) < 1e-9f) { if (on <= 0) tb = -1e30f; }
    else { float t = -on / dn; if (dn > 0) ta = max(ta, t); else if (t < tb) { tb = t; nb = V3(R->p[i][0], R->p[i][1], R->p[i][2]); } }
  }
}
// Unión de una región con las que la prolongan
static inline void spanU(const Scene* uniform sc, uniform int r, vec3 o, vec3 d, float &ta, float &tb, vec3 &nb) {
  span(&sc->reg[r], o, d, ta, tb, nb);
  for (uniform int k = 0; k < 2; k++) { uniform int u = sc->reg[r].une[k]; if (u <= 0) continue; float a, b; vec3 n; span(&sc->reg[u - 1], o, d, a, b, n); if (a < b) { if (ta >= tb) { ta = a; tb = b; nb = n; } else { if (a <= tb + 1e-6f && b > tb) { tb = b; nb = n; } if (b >= ta - 1e-6f && a < ta) ta = a; } } }
}
// Lo más cercano entre lo macizo y lo cortado. Los sólidos con corte se tapan con su sección exacta.
// ¿Está p dentro de la pieza k? Se cuentan salidas menos entradas de esa pieza y de ninguna otra (cada una lleva su bit), hacia delante y hacia atrás: así no estorban las caras de dos piezas en contacto exacto.
static int vueltas(const Scene* uniform sc, vec3 p, vec3 d, float time, int k) {
  int n = 0; float t = 0; bool viva = true; const Inst* varying K = &sc->inst[k];
  uniform RTCIntersectArguments a; rtcInitIntersectArguments(&a); a.flags = RTC_RAY_QUERY_FLAG_INCOHERENT;
  for (uniform int j = 0; j < 20; j++) {
    if (!any(viva)) break;
    if (viva) {
      RTCRayHit q; q.ray.org_x = p.x; q.ray.org_y = p.y; q.ray.org_z = p.z; q.ray.dir_x = d.x; q.ray.dir_y = d.y; q.ray.dir_z = d.z; q.ray.tnear = t; q.ray.tfar = 3.0f; q.ray.time = time; q.ray.mask = K->sena; q.ray.id = 0; q.ray.flags = 0;
      q.hit.geomID = RTC_INVALID_GEOMETRY_ID; q.hit.instID[0] = RTC_INVALID_GEOMETRY_ID; rtcIntersectV((RTCScene)sc->top, &q, &a);
      if (q.hit.geomID == RTC_INVALID_GEOMETRY_ID) viva = false;
      else {
        int c = sc->glist[sc->gbase[(int)q.hit.instID[0]] + (int)q.hit.geomID]; const Inst* varying I = &sc->inst[c]; vec3 ng = V3(q.hit.Ng_x, q.hit.Ng_y, q.hit.Ng_z);
        if (I->grp) { const uniform float* varying w = &I->ngm[0]; ng = V3(w[0] * ng.x + w[1] * ng.y + w[2] * ng.z, w[3] * ng.x + w[4] * ng.y + w[5] * ng.z, w[6] * ng.x + w[7] * ng.y + w[8] * ng.z); }
        if (c == k) n += dot(ng, objDir(sc, c, d)) > 0 ? 1 : -1;
        t = q.ray.tfar + 1e-6f + 4e-7f * q.ray.tfar;
      }
    }
  }
  return n;
}
static bool dentroDe(const Scene* uniform sc, vec3 p, vec3 d, float time, int k) {
  bool si = vueltas(sc, p, d, time, k) > 0; if (si) si = vueltas(sc, p, d * -1.0f, time, k) > 0; return si;
}
// Donde dos piezas se pisan o se tocan, lo primero que aparece tras el plano de corte puede ser la cara de entrada de la otra: se busca, delante y detrás del punto, la pieza que lo contiene.
static uniform int SONDEO = 5;
static void sonda(const Scene* uniform sc, vec3 o, vec3 d, float t0, float tf, float time, uniform unsigned int m, uniform int r, vec3 nb, Hit &g) {
  float t = g.t; bool viva = true, hay = false; vec3 p = o + d * t0; unsigned int vis = sc->inst[g.inst].sena;
  for (uniform int k = 0; k < SONDEO + 3; k++) { // de una en una: se descarta la pieza ya mirada y se vuelve a empezar en el plano, para no saltarse una cara que coincide con otra
    if (!any(viva)) break;
    if (viva) {
      Hit q; isect(sc, o, d, t0, tf, time, 0xFFFFFE00 & ~vis, q, true); if (q.inst < 0) viva = false;
      else { const Inst* varying Q = &sc->inst[q.inst]; vis |= Q->sena; if ((Q->mask & m) != 0 && dot(q.ng, objDir(sc, q.inst, d)) > 0 && dentroDe(sc, p, d, time, q.inst)) { g = q; hay = true; viva = false; } }
    }
  }
  viva = !hay;
  for (uniform int k = 0; k < SONDEO; k++) {
    if (!any(viva)) break;
    if (viva) {
      Hit q; isect(sc, o, d, t + 2e-6f + 1e-6f * t, tf, time, m, q, true); if (q.inst < 0) viva = false;
      else { t = q.t; if (dot(q.ng, objDir(sc, q.inst, d)) > 0 && dentroDe(sc, p, d, time, q.inst)) { g = q; hay = true; viva = false; } }
    }
  }
  if (!hay) {
    vec3 b = d * -1.0f; t = 0; viva = true;
    for (uniform int k = 0; k < SONDEO; k++) {
      if (!any(viva)) break;
      if (viva) {
        Hit q; isect(sc, p, b, t, 2.0f, time, m, q, true); if (q.inst < 0) viva = false;
        else { t = q.t + 2e-6f + 1e-6f * q.t; if (dot(q.ng, objDir(sc, q.inst, b)) > 0 && dentroDe(sc, p, d, time, q.inst)) { g = q; hay = true; viva = false; } }
      }
    }
  }
  if (hay) { g.liso = 0; g.t = t0; g.cap = r + 1; g.cn = nb; }
}
static void traza(const Scene* uniform sc, vec3 o, vec3 d, float tn, float tf, float time, Hit &h, uniform bool coh, uniform bool camara = false) {
  h.liso = 0; isect(sc, o, d, tn, tf, time, camara ? 33 : 1, h, coh); // 32: lo que la cámara ve pero no aparece en los reflejos (las antenas)
  for (uniform int r = 0; r < sc->nreg; r++) {
    float ta, tb; vec3 nb; spanU(sc, r, o, d, ta, tb, nb);
    uniform unsigned int m = 2u << r; float lim = h.inst >= 0 ? h.t : tf; Hit g;
    bool vacio = ta >= tb || tb <= tn;
    float f1 = vacio ? lim : min(lim, ta); g.inst = -1; g.cap = 0; g.liso = 0; g.t = lim;
    if (f1 > tn) isect(sc, o, d, tn, f1, time, m, g, coh);
    if (g.inst < 0 && !vacio && tb < lim) {
      float t0 = max(tb, tn); // se mira un cuarto de milímetro más allá de lo macizo: un eje del mismo diámetro que su taladro no debe abrir rendijas en la sección
      isect(sc, o, d, t0, h.inst >= 0 ? min(tf, h.t + 2.5e-4f) : tf, time, m, g, coh);
      if (g.inst >= 0) { vec3 od = objDir(sc, g.inst, d); if (dot(g.ng, od) > 0 && (sc->inst[g.inst].tint & 2) == 0) { g.t = t0; g.cap = r + 1; g.cn = nb; } else if (camara) sonda(sc, o, d, t0, h.inst >= 0 ? min(tf, h.t + 2.5e-4f) : tf, time, m, r, nb, g); }
      else if (camara) { if (h.inst >= 0) { Hit q; isect(sc, o, d, h.t, tf, time, m, q, coh); if (q.inst >= 0) { vec3 od = objDir(sc, q.inst, d); if (dot(q.ng, od) > 0) if (dentroDe(sc, o + d * t0, d, time, q.inst)) { g = q; g.liso = 0; g.t = t0; g.cap = r + 1; g.cn = nb; } } } } // la punta de un espárrago metida en la fundición queda dentro del metal: manda la sección
    }
    if (g.inst >= 0 && g.t < (h.inst >= 0 ? h.t : 1e30f)) h = g;
  }
}
static bool tapado(const Scene* uniform sc, vec3 o, vec3 d, float tn, float tf, float time) {
  bool r0 = occl(sc, o, d, tn, tf, time, 1);
  for (uniform int r = 0; r < sc->nreg; r++) if (!r0) {
    float ta, tb; vec3 nb; spanU(sc, r, o, d, ta, tb, nb); uniform unsigned int m = 2u << r;
    bool vacio = ta >= tb || tb <= tn;
    if (vacio) { if (occl(sc, o, d, tn, tf, time, m)) r0 = true; }
    else {
      if (ta > tn) { if (occl(sc, o, d, tn, min(tf, ta), time, m)) r0 = true; }
      if (!r0 && tb < tf) { if (occl(sc, o, d, max(tb, tn), tf, time, m)) r0 = true; }
    }
  }
  return r0;
}

// ───── luces rectangulares
static inline vec3 edgeF(vec3 a, vec3 b) { float c = clamp(dot(a, b), -0.99999f, 0.99999f); vec3 x = cross(a, b); float t = acos(c); return x * (t / max(sqrt(1 - c * c), 1e-5f)); }
static float rectE(const Rect* uniform L, vec3 p, vec3 n) {
  vec3 c = U3(L->c) - p; vec3 u = U3(L->u) * L->hu, v = U3(L->v) * L->hv;
  if (dot(c, U3(L->n)) >= 0) return 0.0f;
  vec3 a = norm(c - u - v), b = norm(c + u - v), e = norm(c + u + v), f = norm(c - u + v);
  vec3 F = (edgeF(a, b) + edgeF(b, e) + edgeF(e, f) + edgeF(f, a)) * (0.5f / PI);
  if (dot(F, c) < 0) F = F * -1.0f;
  float f2 = sat(dot(F, F)); float x = min(sqrt(f2), 0.999f); float y = clamp(dot(F, n) * rsqrt(max(f2, 1e-12f)), -1.0f, 1.0f);
  float q = 0.9245867471551246f + y;
  return sat(x * q * (0.5f + q * (0.5359050373687144f + x * (-1.0054221851257754f + x * (1.8199061187417047f - x * 1.3172082f)))));
}
static inline float erfa(float x) { float a = abs(x); float t = 1 + a * (0.278393f + a * (0.230389f + a * (0.000972f + a * 0.078108f))); t *= t; t *= t; float r = 1 - 1 / t; return x < 0 ? -r : r; }
static vec3 rectS(const Scene* uniform sc, vec3 p, vec3 r, float sig) {
  vec3 s = V3(0, 0, 0);
  for (uniform int i = 0; i < sc->nl; i++) {
    const Rect* uniform L = &sc->L[i];
    vec3 n = U3(L->n); float dn = dot(r, n); vec3 c = U3(L->c) - p; float cn = dot(c, n);
    if (dn < -1e-3f && cn < 0) {
      float t = cn / dn; vec3 q = r * t - c; float a = dot(q, U3(L->u)), b = dot(q, U3(L->v));
      float w = t * sig * 1.25f + L->soft * min(L->hu, L->hv);
      float k = 0.7071f / max(w, 1e-4f);
      float cu = 0.5f * (erfa((a + L->hu) * k) - erfa((a - L->hu) * k)), cv = 0.5f * (erfa((b + L->hv) * k) - erfa((b - L->hv) * k));
      float hot = 1.0f + 0.35f * (1 - sat((a * a) / (L->hu * L->hu) + (b * b) / (L->hv * L->hv)));
      s = s + U3(L->e) * (max(cu * cv, 0.0f) * hot);
    }
  }
  return s;
}
static inline vec3 dome(const Scene* uniform sc, float z) {
  float a = z >= 0 ? pow(z, 0.55f) : 0; float b = z < 0 ? sqrt(-z) : 0;
  return U3(sc->dh) + (U3(sc->dz) - U3(sc->dh)) * a + (U3(sc->dn) - U3(sc->dh)) * b;
}
static inline vec3 domeE(const Scene* uniform sc, float z) {
  float x = (clamp(z, -1.0f, 1.0f) * 0.5f + 0.5f) * 32; int i = min((int)x, 31); float f = x - i;
  const uniform float* varying a = &sc->domeE[i][0]; const uniform float* varying b = &sc->domeE[i + 1][0];
  return V3(mixf(a[0], b[0], f), mixf(a[1], b[1], f), mixf(a[2], b[2], f));
}
// Paneles lejanos del plató: solo se ven en los reflejos. Tira = dirección al centro (3), eje largo (3), tangentes de semiancho y semialto, color (3), borde.
static inline vec3 tiras(const Scene* uniform sc, vec3 r, float rough) {
  vec3 s = V3(0, 0, 0);
  for (uniform int i = 0; i < sc->ntira; i++) {
    const uniform float* uniform q = &sc->tira[i][0]; vec3 c = V3(q[0], q[1], q[2]), u = V3(q[3], q[4], q[5]); float k = dot(r, c);
    if (k > 0.05f) { vec3 v = cross(c, u); float ik = 1 / k; float a = abs(dot(r, u) * ik), b = abs(dot(r, v) * ik); float w = q[11] + rough * rough * 1.6f;
      float e = (1 - sstep(q[6] - w, q[6] + w, a)) * (1 - sstep(q[7] - w, q[7] + w, b)); float ar = min(1.0f, (q[6] / (q[6] + rough * rough * 0.9f)) * (q[7] / (q[7] + rough * rough * 0.9f)) * 1.15f); s = s + V3(q[8], q[9], q[10]) * (e * ar); }
  }
  return s;
}
static inline vec3 domeS(const Scene* uniform sc, vec3 r, float rough) { vec3 b = mix3(dome(sc, r.z), domeE(sc, r.z) * (1 / PI), sat(rough * 1.3f - 0.1f)); if (sc->ntira > 0) { b = b + tiras(sc, r, rough); b.x = max(b.x, 0.0f); b.y = max(b.y, 0.0f); b.z = max(b.z, 0.0f); } return b; }

// Fondo de estudio: degradado suave en pantalla con un foco tras el sujeto.
static inline vec3 fondo(const Scene* uniform sc, float sx, float sy) {
  float dx = (sx - sc->bgp[0]) / sc->bgp[2], dy = (sy - sc->bgp[1]) / sc->bgp[3]; float g = ex(-(dx * dx + dy * dy));
  vec3 b = mix3(U3(sc->bgB), U3(sc->bgA), sstep(sc->bgp[4], sc->bgp[5], sy));
  return b + (U3(sc->bgC) - b) * g;
}

// ───── superficie
struct Surf { vec3 po, p, ng, ns, nb, alb, col2; float rough, metal, spec, coat, coatR, eps; vec3 em; float cav; bool librea; };

static inline vec3 triN(const Scene* uniform sc, const MeshS* varying m, int prim, float u, float v, vec3 &po, vec2 &uv, float &val) {
  const uniform int* varying ip = m->idx; int i0 = ip[prim * 3], i1 = ip[prim * 3 + 1], i2 = ip[prim * 3 + 2]; float w = 1 - u - v;
  const uniform float* varying q = m->pos; const uniform float* varying n = m->nrm;
  po = V3(q[i0 * 3] * w + q[i1 * 3] * u + q[i2 * 3] * v, q[i0 * 3 + 1] * w + q[i1 * 3 + 1] * u + q[i2 * 3 + 1] * v, q[i0 * 3 + 2] * w + q[i1 * 3 + 2] * u + q[i2 * 3 + 2] * v);
  uv.x = 0; uv.y = 0; val = 0;
  const uniform float* varying t = m->uv; if (t != NULL) { uv.x = t[i0 * 2] * w + t[i1 * 2] * u + t[i2 * 2] * v; uv.y = t[i0 * 2 + 1] * w + t[i1 * 2 + 1] * u + t[i2 * 2 + 1] * v; }
  const uniform float* varying s = m->val; if (s != NULL) { float a = s[i0], b = s[i1], c = s[i2]; val = a * w + b * u + c * v; if (a >= 1 && floor(a) == a && floor(b) == b && floor(c) == c) val = w > u && w > v ? a : u > v ? b : c; }
  return V3(n[i0 * 3] * w + n[i1 * 3] * u + n[i2 * 3] * v, n[i0 * 3 + 1] * w + n[i1 * 3 + 1] * u + n[i2 * 3 + 1] * v, n[i0 * 3 + 2] * w + n[i1 * 3 + 2] * u + n[i2 * 3 + 2] * v);
}
static inline vec3 toWorldN(const Scene* uniform sc, int ins, vec3 n) {
  const uniform float* varying m = &sc->inst[ins].w2o[0];
  return norm(V3(m[0] * n.x + m[4] * n.y + m[8] * n.z, m[1] * n.x + m[5] * n.y + m[9] * n.z, m[2] * n.x + m[6] * n.y + m[10] * n.z));
}
// Escala de color de tensiones (frío → caliente), legible y sin saturar.
static vec3 calor(float x) {
  x = sat(x);
  vec3 c0 = V3(0.020f, 0.075f, 0.260f), c1 = V3(0.015f, 0.290f, 0.480f), c2 = V3(0.130f, 0.500f, 0.260f), c3 = V3(0.880f, 0.600f, 0.045f), c4 = V3(0.800f, 0.045f, 0.018f);
  vec3 r = mix3(c0, c1, sstep(0.0f, 0.25f, x)); r = mix3(r, c2, sstep(0.25f, 0.50f, x)); r = mix3(r, c3, sstep(0.5f, 0.75f, x)); return mix3(r, c4, sstep(0.75f, 1.0f, x));
}
// Escala de una cámara térmica: del azul casi negro al amarillo claro
static vec3 hierro(float x) {
  x = sat(x); vec3 r = mix3(V3(0.004f, 0.007f, 0.030f), V3(0.040f, 0.014f, 0.150f), sstep(0.0f, 0.24f, x)); r = mix3(r, V3(0.400f, 0.018f, 0.105f), sstep(0.20f, 0.46f, x)); r = mix3(r, V3(0.880f, 0.150f, 0.012f), sstep(0.42f, 0.66f, x)); r = mix3(r, V3(1.0f, 0.560f, 0.035f), sstep(0.64f, 0.84f, x)); return mix3(r, V3(1.0f, 0.930f, 0.560f), sstep(0.84f, 1.0f, x));
}
static void termico(const Scene* uniform sc, vec3 p, vec3 d, Surf &s) {
  float w = sc->qk * sstep(-sc->qs, sc->qs, p.x * sc->qp[0] + p.y * sc->qp[1] + p.z * sc->qp[2] + sc->qp[3]);
  cif (w > 0) { float q = 1 - sc->qb; for (uniform int k = 0; k < sc->nq; k++) { vec3 v = p - V3(sc->qf[k][0], sc->qf[k][1], sc->qf[k][2]); q *= 1 - sc->qf[k][4] * ex(-dot(v, v) / (sc->qf[k][3] * sc->qf[k][3])); }
    float c0 = sat(-dot(s.ns, d)); float lum = s.alb.x * 0.3f + s.alb.y * 0.6f + s.alb.z * 0.1f; float x = (1 - q) * (0.86f + 0.14f * c0) + 0.03f * (lum - 0.3f); vec3 c = hierro(x);
    s.alb = mix3(s.alb, c * 0.30f, w); s.em = mix3(s.em, c * (0.42f + 0.40f * c0), w); s.metal = mixf(s.metal, 0.0f, w); s.rough = mixf(s.rough, 0.75f, w); s.coat = s.coat * (1 - w); s.spec = mixf(s.spec, 0.25f, w); }
}
static inline float linea(float d, float w, float fp) { return 1 - sstep(w - fp * 0.7f, w + fp * 0.7f, abs(d)); }

static void material(const Scene* uniform sc, const Hit &h, vec3 p, vec3 d, float fp, uniform bool full, Surf &s) {
  const Inst* varying ins = &sc->inst[h.inst]; int mi = ins->mat; const Mat* varying M = &sc->mat[mi];
  vec3 po; vec2 uv; float val; const MeshS* varying ms = &sc->mesh[ins->mesh];
  vec3 no = norm(triN(sc, ms, h.prim, h.u, h.v, po, uv, val));
  s.po = po; s.p = p; s.ng = toWorldN(sc, h.inst, h.ng); s.em = V3(0, 0, 0); s.cav = 1; s.librea = M->type == 6;
  vec3 ns = toWorldN(sc, h.inst, no);
  if (dot(s.ng, d) > 0) { s.ng = s.ng * -1.0f; ns = ns * -1.0f; no = no * -1.0f; }
  float nd = dot(ns, d); if (nd > -0.02f) ns = norm(ns - d * (nd + 0.02f));
  s.ns = ns; s.nb = ns;
  s.alb = V3(M->col[0], M->col[1], M->col[2]); s.rough = M->rough; s.metal = M->metal; s.spec = M->spec; s.coat = M->coat; s.coatR = M->coatR;
  if (ins->tint) s.alb = s.alb * V3(ins->col[0], ins->col[1], ins->col[2]);
  int type = M->type; float sc1 = M->scale, bump = M->bump;
  vec3 ax = V3(M->axis[0], M->axis[1], M->axis[2]), og = V3(M->org[0], M->org[1], M->org[2]);
  vec3 dn = V3(0, 0, 0);
  if (h.cap) {
    // Cara de la sección: mecanizado fino, con el color del corte mezclado con el del material.
    s.p = p; s.ng = h.cn; s.ns = h.cn; s.nb = h.cn;
    foreach_unique (r in h.cap) {
      const Region* uniform R = &sc->reg[r - 1];
      s.alb = mix3(s.alb, U3(R->col), R->mezcla * (1 - M->par[7])); s.rough = R->rough; s.metal = R->metal; s.spec = 1; s.coat = 0;
      if (R->trama > 0) { vec3 a, b; basis(h.cn, a, b); float q = dot(p, a) * 0.8f + dot(p, b) * 0.6f; float w = R->trama; float l = abs(fr(q / w) - 0.5f) * w; s.alb = s.alb * (1 - 0.32f * (1 - sstep(w * 0.06f, w * 0.06f + fp, l))); }
      if (R->term[5] > 0) { // reparto de temperatura en el corte: foco en cada cámara y en su conducto de escape
        float fr0 = 1; for (uniform int k = 0; k < 4; k++) { vec3 c0 = p - V3(R->term[0], R->term[1] + (k - 1.5f) * R->term[3], R->term[2]); float a = 0.97f * ex(-pow(len(c0) / R->term[4], 1.25f)); vec3 c1 = c0 - V3(0.052f, 0, 0.022f); float b = 0.72f * ex(-pow(len(c1) / (R->term[4] * 0.8f), 1.3f)); fr0 *= (1 - a) * (1 - b); }
        vec3 c = calor(sat(1.06f * (1 - fr0))); s.alb = mix3(s.alb, c, R->term[5]); s.em = c * (0.12f * R->term[5]); }
    }
    if (sc->nq > 0) termico(sc, p, d, s); s.eps = 2e-5f + 2e-6f * h.t; return;
  }
  cif (type == 1) { // fundición: grano fino y manchas suaves
    vec3 g, g2, g3; float a = vnoise(po * sc1, g); float b = vnoise(po * (sc1 * 2.7f) + 17.3f, g2); float c = vnoise(po * (sc1 * 0.06f) + 5.1f, g3);
    float k = 1 - sstep(0.25f, 0.9f, fp * sc1); float k2 = 1 - sstep(0.25f, 0.9f, fp * sc1 * 2.7f);
    dn = (g * (0.6f * k) + g2 * (0.5f * k2)) * bump; s.rough = sat(s.rough * (0.86f + 0.28f * c) + 0.05f * (a - 0.5f) * k); s.alb = s.alb * (0.88f + 0.24f * c);
  }
  cif (type == 2 || type == 11) { // torneado / disco de freno: surcos concéntricos al eje local
    vec3 q = po - og; float z = dot(q, ax); vec3 rv = q - ax * z; float r = len(rv); vec3 rn = rv * (1 / max(r, 1e-5f));
    float face = abs(dot(no, ax)); float co = face > 0.6f ? r : z; float f = co * sc1; vec3 g; float a = vnoise(V3(f, f * 0.13f + 3.7f, face > 0.6f ? 1.5f : 7.5f), g);
    float k = 1 - sstep(0.2f, 0.8f, fp * sc1); vec3 dir = face > 0.6f ? rn : ax; dn = dir * (g.x * bump * k); s.rough = sat(s.rough * (0.9f + 0.25f * a));
    vec3 g3; float c = vnoise(V3(co * sc1 * 0.11f, 2.0f, 9.0f), g3); s.alb = s.alb * (0.93f + 0.14f * c);
    if (type == 11) { float hot = ins->par[0]; vec3 g4; float m = vnoise(po * 60.0f, g4); s.alb = s.alb * (0.9f + 0.2f * m); vec3 g5; float an1 = vnoise(V3(r * 420.0f, 3.1f, 5.2f), g5), rr = sat((r - 0.100f) / 0.078f) * 2 - 1.12f; float t = sat(hot * (1 - 0.26f * rr * rr) * (0.88f + 0.18f * an1 + 0.10f * m)); s.em = V3(4.2f, 0.75f, 0.06f) * (t * t * t * 1.6f); }
  }
  cif (type == 3) { // cepillado a lo largo de un eje
    vec3 q = po; float z = dot(q, ax); vec3 w = (q - ax * z) * sc1 + ax * (z * sc1 * 0.02f); vec3 g; float a = vnoise(w, g); float k = 1 - sstep(0.2f, 0.8f, fp * sc1);
    dn = (g - ax * dot(g, ax)) * (bump * k); s.rough = sat(s.rough * (0.88f + 0.28f * a)); s.alb = s.alb * (0.94f + 0.12f * a);
  }
  cif (type == 4) { // fibra de carbono, sarga 2×2 con barniz
    vec3 an = V3(abs(no.x), abs(no.y), abs(no.z)); float a, b; vec3 ta, tb;
    if (an.x > an.y && an.x > an.z) { a = po.y; b = po.z; ta = V3(0, 1, 0); tb = V3(0, 0, 1); }
    else if (an.y > an.z) { a = po.x; b = po.z; ta = V3(1, 0, 0); tb = V3(0, 0, 1); }
    else { a = po.x; b = po.y; ta = V3(1, 0, 0); tb = V3(0, 1, 0); }
    float x = a * sc1, y = b * sc1; int ix = (int)floor(x), iy = (int)floor(y); int kk = (((ix + iy) % 4) + 4) % 4; bool warp = kk < 2;
    float fx = fr(x) - 0.5f, fy = fr(y) - 0.5f; float lon = warp ? fr((y - ix) * 0.5f + 0.25f) - 0.5f : fr((x - iy) * 0.5f + 0.25f) - 0.5f;
    float k = 1 - sstep(0.18f, 0.75f, fp * sc1); vec3 al = warp ? tb : ta, ac = warp ? ta : tb; float cr = warp ? fx : fy;
    dn = (al * (lon * 0.75f) + ac * (cr * 0.55f)) * (bump * k); float br = warp ? 1.0f : 0.62f; float shade = mixf(0.80f, br * (1 - 0.35f * cr * cr * 4), k); if (M->par[0] > 0) { float w = warp ? 1.0f : 0.0f; s.alb = mix3(V3(M->col2[0], M->col2[1], M->col2[2]), s.alb, mixf(0.55f, w, k)); } s.alb = s.alb * shade; s.rough = 0.42f; s.metal = M->par[0] > 0 ? s.metal : 0.55f;
  }
  cif (type == 5) { // goma
    vec3 g, g2; float a = vnoise(po * sc1, g); float c = vnoise(po * (sc1 * 0.07f), g2); float k = 1 - sstep(0.25f, 0.9f, fp * sc1); dn = g * (bump * k); s.alb = s.alb * (0.75f + 0.5f * c); s.rough = sat(s.rough + 0.12f * (a - 0.5f));
  }
  cif (type == 7) { // malla trenzada: uv.x a lo largo (m), uv.y alrededor (0..1)
    float nA = M->par[0]; float x = uv.x * sc1, y = uv.y * nA; float a = x + y, b = x - y; int ia = (int)floor(a), ib = (int)floor(b); bool over = ((ia + ib) & 1) == 0;
    float fa = fr(a) - 0.5f, fb = fr(b) - 0.5f; float k = 1 - sstep(0.2f, 0.8f, fp * sc1); float cr = over ? fa : fb, lo = over ? fb : fa;
    vec3 t1, t2; basis(no, t1, t2); vec3 di = norm(t1 + t2 * (over ? 1.0f : -1.0f)); dn = (di * cr * 1.3f + cross(no, di) * lo * 0.8f) * (bump * k);
    float gap = max(abs(cr), abs(lo) * 0.92f); s.alb = s.alb * mixf(0.62f, 1 - 0.75f * sstep(0.40f, 0.5f, gap), k);
  }
  cif (type == 12) { // acero revenido por el calor: azul, púrpura, paja
    vec3 q = po - og; float z = dot(q, ax) * sc1; vec3 g; float a = vnoise(po * 45.0f, g); float t = fr(sat(val * M->par[0] + z + 0.16f * (a - 0.5f)) * 0.999f);
    vec3 paja = V3(0.62f, 0.42f, 0.20f), pur = V3(0.34f, 0.17f, 0.30f), azul = V3(0.15f, 0.24f, 0.44f), ace = V3(0.50f, 0.49f, 0.47f);
    vec3 c = mix3(ace, paja, sstep(0.05f, 0.35f, t)); c = mix3(c, pur, sstep(0.38f, 0.58f, t)); c = mix3(c, azul, sstep(0.58f, 0.80f, t)); s.alb = c * (0.85f + 0.25f * a); s.em = V3(1.0f, 0.22f, 0.03f) * (ins->par[0] * sat(val * 1.4f - 0.1f));
  }
  cif (type == 13) { // panal de radiador: aletas finas entre tubos
    float a = dot(po, ax), b = dot(po, V3(M->col2[0], M->col2[1], M->col2[2])); float x = a * sc1, y = b * M->par[0]; float k = 1 - sstep(0.18f, 0.6f, fp * sc1), k2 = 1 - sstep(0.18f, 0.6f, fp * M->par[0]);
    float tubo = 1 - sstep(0.11f, 0.15f, abs(fr(y) - 0.5f)); float tri = abs(fr(x) - 0.5f) * 2; float zig = abs(fr(x + (fr(y) - 0.5f) * 0.5f) - 0.5f) * 2;
    float hueco = mixf(0.42f, sstep(0.16f, 0.62f, zig), k); s.alb = s.alb * mixf(hueco, 1.05f, tubo * k2); s.cav = mixf(mixf(0.55f, 0.25f + 0.75f * sstep(0.2f, 0.6f, zig), k), 1.0f, tubo * k2); s.rough = mixf(0.55f, 0.35f, tubo * k2);
    dn = V3(M->col2[0], M->col2[1], M->col2[2]) * ((fr(y) - 0.5f) * 1.6f * tubo * k2);
  }
  cif (type == 14) { // elementos finitos: valor por vértice → color, con la malla de cálculo
    float x = sat(val * ins->par[0] + ins->par[1]); vec3 c; if (M->par[2] > 0.5f) c = mix3(mix3(V3(0.27f, 0.285f, 0.31f), V3(0.74f, 0.025f, 0.04f), sstep(0.10f, 0.55f, x)), V3(0.24f, 0.0f, 0.012f), sstep(0.62f, 1.0f, x)); else c = calor(x); /* par[2]: escala de un solo tono, gris → rojo → granate */ s.alb = mix3(s.alb, c, ins->par[2]); s.rough = 0.45f; s.metal = mixf(s.metal, 0.0f, ins->par[2]); s.em = c * (0.10f * ins->par[2]);
    if (M->par[0] > 0) { float a = abs(fr(uv.x * M->par[0]) - 0.5f), b = abs(fr(uv.y * M->par[1]) - 0.5f); float l = max(sstep(0.44f, 0.49f, a), sstep(0.44f, 0.49f, b)); s.alb = s.alb * (1 - 0.45f * l * ins->par[2]); }
  }
  float a6m = 0; // 1 = pintura metalizada, 0 = vinilo o fibra (lo dice el alfa de la decoración)
  cif (type == 15 || type == 6) { // color por textura proyectada en coordenadas del objeto (decoración, rótulos, chapas)
    int tk = -1; float tu = 0, tv = 0, tl = 0; float fib = 0;
    if (type == 6) {
      // Decoración: cada cara del panel sabe su plano (val: 1 costado, 2 planta, 0 cara interior de fibra), en metros sobre el coche.
      float X = po.x, Y = po.y, Z = po.z; const uniform float* varying P = &M->par[0];
      if (val < 0.5f) fib = 1;
      else if (val < 1.5f) { tk = Y > 0 ? M->tex[1] : M->tex[0]; tu = (X - P[0]) / P[1]; tv = (P[3] - Z) / P[2]; tl = fp / P[1]; }
      else { tk = M->tex[2]; tu = (X - P[0]) / P[1]; tv = (Y + P[5]) / (2 * P[5]); tl = fp / P[1]; }
      if (h.liso != 0) tk = -1;
    } else {
      vec3 q = po - og; vec3 bx = V3(M->col2[0], M->col2[1], M->col2[2]); vec3 by = cross(ax, bx); tu = dot(q, bx) / M->par[0] + 0.5f; tv = 0.5f - dot(q, by) / M->par[1]; tl = fp / M->par[0]; if (dot(no, ax) > 0.35f || M->par[2] > 0) tk = M->tex[0];
      if (M->par[3] > 0) { tu = uv.x; tv = uv.y; tk = M->tex[0]; tl = fp * M->par[3]; }
    }
    if (tk >= 0 && (type == 6 || (tu >= 0 && tu <= 1 && tv >= 0 && tv <= 1))) {
      foreach_unique (k in tk) { float al; vec3 c = sampleTex(sc, k, tu, tv, tl, al);
        if (type == 6) { s.alb = c; a6m = sat((al - 0.8f) * 5.0f); fib = 1 - sstep(0.42f, 0.66f, al); }
        else { s.alb = mix3(s.alb, c, al); s.metal = s.metal * (1 - al * M->par[4]); s.rough = mixf(s.rough, 0.4f, al * M->par[4]); s.em = c * (al * ins->emis); } }
    }
    if (type == 6 && fib > 0) { // fibra vista: sarga 2×2 satinada; por dentro, aramida o carbono según par[7]
      vec3 an = V3(abs(no.x), abs(no.y), abs(no.z)); vec2 q; if (an.y > an.x && an.y > an.z) { q.x = po.x; q.y = po.z; } else if (an.z > an.x) { q.x = po.x; q.y = po.y; } else { q.x = po.y; q.y = po.z; }
      float u6 = q.x * 420.0f, v6 = q.y * 420.0f; int iu = (int)floor(u6), iv = (int)floor(v6); bool ov = (((iu + iv) % 4) + 4) % 4 < 2; float fu = fr(u6) - 0.5f, fv = fr(v6) - 0.5f; float k6 = 1 - sstep(0.18f, 0.75f, fp * 420.0f);
      float w6 = ov ? 1 - 1.5f * fu * fu : 0.62f * (1 - 1.5f * fv * fv); vec3 c6 = s.alb; if (val < 0.5f) c6 = M->par[7] > 0 ? V3(0.150f, 0.115f, 0.040f) : V3(0.014f, 0.015f, 0.017f);
      vec3 t6x = an.y > an.x && an.y > an.z ? V3(1, 0, 0) : an.z > an.x ? V3(1, 0, 0) : V3(0, 1, 0), t6y = an.y > an.x && an.y > an.z ? V3(0, 0, 1) : an.z > an.x ? V3(0, 1, 0) : V3(0, 0, 1);
      s.alb = mix3(s.alb, c6 * mixf(0.86f, 0.55f + 0.62f * w6, k6), fib); dn = dn + (ov ? t6x * (fu * 0.55f) : t6y * (fv * 0.55f)) * (k6 * fib * 0.35f); s.rough = mixf(s.rough, 0.40f, fib); s.coat = mixf(s.coat, val < 0.5f ? 0.25f : 0.62f, fib); s.coatR = mixf(s.coatR, 0.16f, fib);
    }
  }
  { // pintura micalizada: el azul cambia hacia col2 en los cantos y chispea de cerca
    // chapa del casco: azul por fuera y en el vano, del color par[1..3] en las caras que miran al habitáculo
    bool cabina = false; if (type == 18 && M->par[4] > 0) { vec3 q7 = po - V3(1.30f, 0, 0.62f); float xm = 0.33f + (0.90f - po.z) * 0.10f, xt = po.x - 2.56f - (po.z - 0.70f) * 0.5f; bool zt = abs(po.y) < 0.30f && po.z < 0.56f && po.x > xm; float st = no.z + (po.y > 0 ? no.y : -no.y) - (po.x > 1.9f ? 0.5f * no.x : 0.0f); bool tunel = zt && st > 0.25f; /* costados del túnel y tapa del diferencial, vistos desde dentro */ bool mamparo = (po.x < 0.462f && ((no.x > 0.3f && abs(po.x - xm) < 0.012f) || (po.x > xm && no.z > 0.3f && po.z < 0.60f))) || (po.x > 2.3f && xt > -0.012f && xt < (po.z < 0.53f ? 0.045f : 0.012f) && (po.z < 0.53f ? abs(no.y) < 0.6f : abs(no.x - 0.5f * no.z) > 0.5f)); /* cortafuegos por dentro y mamparo trasero por las dos caras, sin salirse a la chapa de fuera */ cabina = (po.x > (M->par[5] > 0 ? M->par[5] : 0.46f) && dot(no, q7) < 0 && !(zt && st < -0.25f)) || tunel || mamparo; if (cabina) { s.alb = V3(M->par[1], M->par[2], M->par[3]); s.rough = 0.36f; s.coat = 0.7f; } }
    float mica = cabina ? 0.0f : type == 18 ? M->par[0] : (type == 6 ? M->par[6] : 0.0f);
    cif (mica > 0) {
      float az = type == 18 ? 1.0f : a6m; // las pegatinas y el rojo no llevan metalizado
      float c = sat(-dot(ns, d)); float f = pow(1 - c, 1.6f); vec3 c2 = V3(M->col2[0], M->col2[1], M->col2[2]);
      s.alb = mix3(s.alb, mix3(s.alb * 1.12f, c2, sat(f * 1.15f)), az * mica);
      s.metal = max(s.metal, 0.62f * az * mica); s.rough = mixf(s.rough, 0.34f, az * mica);
      float k = 1 - sstep(0.00025f, 0.0011f, fp); if (k > 0) { vec3 q = po * 2600.0f; int ix = (int)floor(q.x), iy = (int)floor(q.y), iz = (int)floor(q.z); vec3 g = V3(h3(ix, iy, iz) - 0.5f, h3(ix + 57, iy, iz) - 0.5f, h3(ix, iy + 131, iz) - 0.5f); dn = dn + g * (0.34f * k * az * mica); s.alb = s.alb * (1 + (h3(ix + 9, iy + 5, iz) - 0.5f) * 0.5f * k * az * mica); }
    }
  }
  cif (type == 9) { s.em = s.alb * ins->emis; }
  if (ins->emis > 0 && type != 9 && type != 15) s.em = s.em + s.alb * ins->emis;
  if (full && (dn.x != 0 || dn.y != 0 || dn.z != 0)) {
    dn = dn - no * dot(dn, no); vec3 nb = toWorldN(sc, h.inst, norm(no - dn)); float q = dot(nb, d); if (q > -0.02f) nb = norm(nb - d * (q + 0.02f)); s.ns = nb;
  }
  if (sc->nq > 0 && type != 9 && type != 8 && type != 10 && type != 16 && type != 17) termico(sc, p, d, s);
  s.eps = 2e-5f + 2e-6f * h.t + 1e-6f * (abs(p.x) + abs(p.y) + abs(p.z));
}

// Radiancia del suelo vista desde un punto (rebote y reflejo), con la sombra del objeto encima.
static vec3 sueloRad(const Scene* uniform sc, vec3 o, vec3 d, float time, float r1, float r2) {
  float t = (sc->gz - o.z) / min(d.z, -1e-4f); vec3 p = o + d * t; vec3 g = U3(sc->gb);
  if (sc->nl > 0) { const Rect* uniform L = &sc->L[0]; vec3 q = U3(L->c) + U3(L->u) * ((r1 * 2 - 1) * L->hu) + U3(L->v) * ((r2 * 2 - 1) * L->hv); q.z += 0.3f; vec3 l = q - p; bool oc = tapado(sc, p, l, 1e-4f, 1.0f, time); if (oc) g = g * (1 - 0.62f * sc->gshadow); }
  float f = ex(-t * 0.10f); return g * (0.55f + 0.45f * f);
}

static const uniform float SF[8][2] = { { 0.30f, 0.36f }, { 0.70f, 0.64f }, { 0.36f, 0.72f }, { 0.64f, 0.28f }, { 0.50f, 0.50f }, { 0.18f, 0.55f }, { 0.82f, 0.45f }, { 0.50f, 0.12f } }; // puntos fijos de la luz: sombra sin grano en los reflejos
// Color aproximado de lo que ve un rayo secundario.
static vec3 secund(const Scene* uniform sc, const Hit &h, vec3 o, vec3 d, float time, float r1, float r2, uniform bool sombra) {
  Surf s; vec3 p = o + d * h.t; material(sc, h, p, d, 0.004f, false, s);
  vec3 E = domeE(sc, s.ns.z) * 0.62f; vec3 F0 = mix3(V3(0.04f, 0.04f, 0.04f) * s.spec, s.alb, s.metal);
  vec3 r = d - s.ns * (2 * dot(d, s.ns)); float ro = max(s.rough, 0.22f);
  vec3 S = rectS(sc, p, r, ro * ro * 1.3f) + domeS(sc, r, ro) * 0.7f;
  for (uniform int i = 0; i < sc->nl; i++) {
    float e = rectE(&sc->L[i], p, s.ns);
    if (i == 0 && !sombra) e *= mixf(0.30f, 0.80f, sat(h.t * 2.2f));
    else if (i == 0 && e > 0.002f) { const Rect* uniform L = &sc->L[0]; vec3 q = U3(L->c) + U3(L->u) * ((r1 * 2 - 1) * L->hu) + U3(L->v) * ((r2 * 2 - 1) * L->hv); vec3 l = q - p; if (tapado(sc, p + s.ng * s.eps, l, 1e-4f, 0.999f, time)) { e *= 0.12f; S = S * 0.55f; } }
    else e *= 0.7f;
    E = E + U3(sc->L[i].e) * (e * PI);
  }
  return s.alb * E * ((1 - s.metal) / PI) + F0 * S * (0.92f * s.cav) + s.em;
}

static inline bool malo(vec3 a) { return (intbits(a.x) & 0x7f800000) == 0x7f800000 || (intbits(a.y) & 0x7f800000) == 0x7f800000 || (intbits(a.z) & 0x7f800000) == 0x7f800000; }
struct Out { vec3 au, ad, su, sh, em; float sv;  float ao, l2; };

static void sombrea(const Scene* uniform sc, Surf &s, vec3 v, float time, int px, int py, uniform int smp, uniform bool extra, float ao0, float l20, Out &o) {
  float NoV = clamp(dot(s.ns, v), 0.02f, 1.0f);
  vec3 F0 = mix3(V3(0.04f, 0.04f, 0.04f) * s.spec, s.alb, s.metal); vec3 dif = s.alb * (1 - s.metal);
  float fc = 0; if (s.coat > 0) fc = s.coat * (0.04f + 0.96f * pow(1 - clamp(dot(s.nb, v), 0.02f, 1.0f), 5.0f));
  vec3 po = s.p + s.ng * s.eps;
  // Difusa directa: analítica × visibilidad
  vec3 U = V3(0, 0, 0), D = V3(0, 0, 0); float w[10]; float tot = 0;
  for (uniform int i = 0; i < sc->nl; i++) { float e = rectE(&sc->L[i], s.p, s.ns) * s.cav; w[i] = e * (sc->L[i].e[0] * 0.3f + sc->L[i].e[1] * 0.6f + sc->L[i].e[2] * 0.1f); U = U + U3(sc->L[i].e) * (e * PI); if (i > 0) tot += w[i]; }
  if (sc->nl > 0) {
    const Rect* uniform L = &sc->L[0]; float a = rnd(sc, px, py, smp, 4), b = rnd(sc, px, py, smp, 5);
    vec3 q = U3(L->c) + U3(L->u) * ((a * 2 - 1) * L->hu) + U3(L->v) * ((b * 2 - 1) * L->hv); vec3 l = q - po;
    float e = rectE(L, s.p, s.ns) * s.cav; bool vis = false; if (w[0] > 1e-4f && dot(l, s.ng) > 0) vis = !tapado(sc, po, l, 0.0f, 0.9995f, time);
    if (vis) D = D + U3(L->e) * (e * PI);
    o.l2 = 1; if (extra) { o.l2 = l20; D = D + (U - U3(sc->L[0].e) * (e * PI)) * l20; }
    else if (tot > 1e-4f) {
      float x = rnd(sc, px, py, smp, 6) * tot; int k = 1; float ac = w[1];
      for (uniform int i = 2; i < sc->nl; i++) if (x > ac) { k = i; ac += w[i]; }
      vec3 c = V3(sc->L[k].c[0], sc->L[k].c[1], sc->L[k].c[2]), lu = V3(sc->L[k].u[0], sc->L[k].u[1], sc->L[k].u[2]), lv = V3(sc->L[k].v[0], sc->L[k].v[1], sc->L[k].v[2]);
      float a2 = rnd(sc, px, py, smp, 7), b2 = rnd(sc, px, py, smp, 8); vec3 l2 = c + lu * ((a2 * 2 - 1) * sc->L[k].hu) + lv * ((b2 * 2 - 1) * sc->L[k].hv) - po;
      bool v2 = false; if (dot(l2, s.ng) > 0) v2 = !tapado(sc, po, l2, 0.0f, 0.9995f, time);
      if (v2) D = D + (U - U3(sc->L[0].e) * (e * PI)); o.l2 = v2 ? 1.0f : 0.0f;
    }
  }
  // Ambiente: un rayo coseno; si choca, rebote de color
  vec3 Ea = domeE(sc, s.ns.z) * s.cav; U = U + Ea; if (extra) { D = D + Ea * ao0; o.ao = ao0; } // las muestras de contorno reutilizan la oclusión de la primera pasada
  else {
    vec3 D0 = D;
    float a = rnd(sc, px, py, smp, 10), b = rnd(sc, px, py, smp, 11); float ph = 2 * PI * a, r = sqrt(b); vec3 t1, t2; basis(s.nb, t1, t2);
    vec3 wd = norm(t1 * (r * cos(ph)) + t2 * (r * sin(ph)) + s.nb * sqrt(max(1 - b, 0.0f))); if (dot(wd, s.ng) < 0.01f) wd = norm(wd + s.ng * (0.02f - dot(wd, s.ng)));
    Hit h; traza(sc, po, wd, 0.0f, sc->aoDist, time, h, false);
    float gt = 1e30f; if (sc->ground && wd.z < -1e-3f) gt = (sc->gz - po.z) / wd.z;
    if (h.inst >= 0 && h.t < gt) D = D + secund(sc, h, po, wd, time, 0.5f, 0.5f, false) * (PI * s.cav * 0.85f);
    else if (gt < 1e29f) D = D + sueloRad(sc, po, wd, time, rnd(sc, px, py, smp, 12), rnd(sc, px, py, smp, 13)) * (PI * s.cav * 0.8f);
    else D = D + Ea * 0.5f + dome(sc, wd.z) * (PI * 0.5f * s.cav);
    o.ao = min(lum(D - D0) / max(lum(Ea), 1e-5f), 1.6f);
  }
  // Especular: un rayo dentro del lóbulo; si no choca, luces analíticas difuminadas por la rugosidad
  bool barniz = s.coat > 0.02f; float ro = barniz ? s.coatR : s.rough; vec3 nr = barniz ? s.nb : s.ns; vec3 d = v * -1.0f; vec3 r0 = d - nr * (2 * dot(d, nr));
  float al = ro * ro; float a = rnd(sc, px, py, smp, 14), b = rnd(sc, px, py, smp, 15); float ph = 2 * PI * a; float tn = al * sqrt(b / max(1 - b * 0.92f, 0.05f));
  vec3 t1, t2; basis(nr, t1, t2); vec3 hv = norm(nr + (t1 * cos(ph) + t2 * sin(ph)) * min(tn, 1.2f)); vec3 r = d - hv * (2 * dot(d, hv)); float rg = dot(r, s.ng); if (rg < 0.01f) r = norm(r + s.ng * (0.012f - rg));
  // Fresnel integrado (ajuste de Karis)
  float r4 = 1 - s.rough; vec3 Fe; { float rx = 1 - s.rough, ry = 0.0425f - 0.0275f * s.rough, rz = 1.04f - 0.572f * s.rough, rw = -0.04f + 0.022f * s.rough; float a4 = min(rx * rx, pow(2.0f, -9.28f * NoV)) * rx + ry; Fe = F0 * (-1.04f * a4 + rz) + V3(1, 1, 1) * max((1.04f * a4 + rw) * sat(s.spec + s.metal), 0.0f); }
  vec3 Su = V3(0, 0, 0);
  if (barniz) { vec3 rb = d - s.ns * (2 * dot(d, s.ns)); Su = (rectS(sc, s.p, r0, al) + domeS(sc, r0, s.coatR)) * fc + Fe * (rectS(sc, s.p, rb, s.rough * s.rough) + domeS(sc, rb, s.rough)) * (1 - fc); }
  else Su = Fe * (rectS(sc, s.p, r0, al) + domeS(sc, r0, s.rough));
  Su = Su * s.cav; vec3 Ft = barniz ? V3(fc, fc, fc) + Fe * ((1 - fc) * (s.metal > 0.3f ? 0.5f : 0.15f)) : Fe;
  bool mate = ro > 0.46f && s.metal < 0.3f; // mates: su reflejo se apaga con la oclusión, sin rayo propio
  o.sh = V3(0, 0, 0); o.sv = mate ? min(o.ao, 1.0f) : 1.0f;
  if (!mate) {
  Hit h; traza(sc, po, r, 0.0f, 50.0f, time, h, true); h.liso = s.librea ? 1 : 0;
  float gt = 1e30f; if (sc->ground && r.z < -1e-3f) gt = (sc->gz - po.z) / r.z;
  if (h.inst >= 0 && h.t < gt) { o.sv = 0; o.sh = Ft * secund(sc, h, po, r, time, SF[smp & 7][0], SF[smp & 7][1], true) * s.cav; }
  else if (gt < 1e29f) { o.sv = 0; o.sh = Ft * sueloRad(sc, po, r, time, rnd(sc, px, py, smp, 16), rnd(sc, px, py, smp, 17)) * s.cav; }
  }
  float kd = (1 - fc) / PI; o.au = dif * U * kd; o.ad = dif * D * kd; o.su = Su; o.em = s.em;
}

static inline bool enRegion(const Scene* uniform sc, int q, vec3 p) { bool den_ = false; for (uniform int r = 0; r < sc->nreg; r++) if (q == r + 1) { bool k = true; for (uniform int i = 0; i < sc->reg[r].n; i++) k = k && (sc->reg[r].p[i][0] * p.x + sc->reg[r].p[i][1] * p.y + sc->reg[r].p[i][2] * p.z + sc->reg[r].p[i][3] > 0); den_ = k; } return den_; }
// Agua maciza: el rayo entra en la malla cerrada, se desvía según el índice, rebota dentro si no puede salir y ve la escena al otro lado
static inline bool refracta(vec3 d, vec3 n, float eta, vec3 &r) { float c = -dot(d, n); float k = 1 - eta * eta * (1 - c * c); if (k < 0) { r = d + n * (2 * c); return false; } r = norm(d * eta + n * (eta * c - sqrt(k))); return true; }
static vec3 agua(const Scene* uniform sc, vec3 p, vec3 n, vec3 d, vec3 col, float dens, float time) {
  const Cam* uniform K = &sc->cam; vec3 r; refracta(d, n, 1 / 1.333f, r); vec3 q = p, T = V3(1, 1, 1); bool fuera = false;
  for (uniform int i = 0; i < 4; i++) if (!fuera) {
    Hit g; isect(sc, q, r, 2e-6f, 1.0f, time, 16, g, true);
    if (g.inst < 0) fuera = true;
    else {
      const Inst* varying ins = &sc->inst[g.inst]; vec3 po; vec2 uv; float val; vec3 m = toWorldN(sc, g.inst, norm(triN(sc, &sc->mesh[ins->mesh], g.prim, g.u, g.v, po, uv, val))); if (dot(m, r) > 0) m = m * -1.0f;
      T = T * V3(ex(-(1 - col.x) * dens * g.t), ex(-(1 - col.y) * dens * g.t), ex(-(1 - col.z) * dens * g.t)); q = q + r * g.t; vec3 s; bool sale = refracta(r, m, 1.333f, s); r = s; q = q + r * 3e-6f; if (sale) fuera = true;
    }
  }
  Hit h; traza(sc, q, r, 0.0f, 50.0f, time, h, true); vec3 L;
  if (h.inst >= 0) L = secund(sc, h, q, r, time, 0.37f, 0.61f, true);
  else { vec3 F = U3(K->f0); float z = dot(r, F); vec3 b = domeS(sc, r, 0.2f); if (z > 0.05f) b = fondo(sc, dot(r, U3(K->r0)) / (z * K->tx) - K->sx, dot(r, U3(K->u0)) / (z * K->ty) - K->sy); L = b + rectS(sc, q, r, 0.004f); }
  return L * T;
}
// Capas transparentes (rayos X, cristal, flujos, gases): se recorren de delante a atrás.
// Capas transparentes en un solo recorrido: el filtro apunta cada choque y lo rechaza, así el rayo sigue hasta el fondo. Luego se sombrean por orden de distancia
#ifndef NCAP
#define NCAP 16 // con -DNCAP=64 sale trazador64, para los planos que miran a través de muchas láminas
#endif
struct Monton { int n; float t[NCAP], u[NCAP], v[NCAP], gx[NCAP], gy[NCAP], gz[NCAP]; int prim[NCAP], geo[NCAP], ins[NCAP]; };
struct CtxMonton { RTCRayQueryContext c; varying Monton* uniform m; };
unmasked void apunta(const RTCFilterFunctionNArguments* uniform a) {
  varying int* uniform val = (varying int* uniform)a->valid;
  if (*val == -1) {
    varying Monton* uniform m = ((const CtxMonton* uniform)a->context)->m; const varying RTCRay* uniform q = (const varying RTCRay* uniform)a->ray; const varying RTCHit* uniform h = (const varying RTCHit* uniform)a->hit;
    float t = q->tfar; int i = m->n;
    if (i >= NCAP) { int l = 0; float tl = m->t[0]; for (uniform int k = 1; k < NCAP; k++) if (m->t[k] > tl) { tl = m->t[k]; l = k; } i = t < tl ? l : -1; } else m->n = i + 1; // lleno: sale el más lejano
    if (i >= 0) { m->t[i] = t; m->u[i] = h->u; m->v[i] = h->v; m->gx[i] = h->Ng_x; m->gy[i] = h->Ng_y; m->gz[i] = h->Ng_z; m->prim[i] = (int)h->primID; m->geo[i] = (int)h->geomID; m->ins[i] = (int)h->instID[0]; }
    *val = 0;
  }
}
static inline void recoge(const Scene* uniform sc, vec3 o, vec3 d, float tn, float tf, float time, uniform unsigned int mask, varying Monton* uniform m) {
  RTCRayHit q; m->n = 0;
  q.ray.org_x = o.x; q.ray.org_y = o.y; q.ray.org_z = o.z; q.ray.dir_x = d.x; q.ray.dir_y = d.y; q.ray.dir_z = d.z; q.ray.tnear = tn; q.ray.tfar = tf; q.ray.time = time; q.ray.mask = mask; q.ray.id = 0; q.ray.flags = 0;
  q.hit.geomID = RTC_INVALID_GEOMETRY_ID; q.hit.instID[0] = RTC_INVALID_GEOMETRY_ID;
  uniform CtxMonton x; rtcInitRayQueryContext(&x.c); x.m = m; uniform RTCIntersectArguments a; rtcInitIntersectArguments(&a); a.flags = (uniform RTCRayQueryFlags)(RTC_RAY_QUERY_FLAG_COHERENT | RTC_RAY_QUERY_FLAG_INVOKE_ARGUMENT_FILTER); a.context = &x.c; a.filter = apunta;
  rtcIntersectV((RTCScene)sc->top, &q, &a);
}
static vec3 capas(const Scene* uniform sc, vec3 o, vec3 d, float tn, float tf, float time, float pxA, float jit, vec3 &T) {
  Monton m; recoge(sc, o, d, tn, tf, time, 16, &m); if (!any(m.n > 0)) { T = V3(1, 1, 1); return V3(0, 0, 0); }
  vec3 C = V3(0, 0, 0); T = V3(1, 1, 1); float t = tn; bool viva = true; int cu[2]; cu[0] = 0; cu[1] = 0;
  for (uniform int k = 0; k < sc->layers; k++) {
    if (!any(viva)) break;
    if (viva) {
      Hit h; h.inst = -1; h.cap = 0; int j = -1; float tj = 1e30f; for (uniform int q = 0; q < NCAP; q++) if (q < m.n && m.t[q] >= t && m.t[q] < tj) { tj = m.t[q]; j = q; }
      if (j >= 0) { h.t = tj; h.inst = sc->glist[sc->gbase[m.ins[j]] + m.geo[j]]; h.prim = m.prim[j]; h.u = m.u[j]; h.v = m.v[j]; h.ng = normalG(sc, h.inst, V3(m.gx[j], m.gy[j], m.gz[j])); }
      if (h.inst < 0) viva = false;
      else {
        const Inst* varying ins = &sc->inst[h.inst]; const Mat* varying M = &sc->mat[ins->mat]; vec3 po; vec2 uv; float val;
        vec3 no = norm(triN(sc, &sc->mesh[ins->mesh], h.prim, h.u, h.v, po, uv, val)); vec3 n = toWorldN(sc, h.inst, no); vec3 ng = toWorldN(sc, h.inst, h.ng); bool dentro = dot(ng, d) > 0; if (dot(n, d) > 0) n = n * -1.0f;
        float c = sat(-dot(n, d)); vec3 p = o + d * h.t; vec3 col = V3(M->col[0], M->col[1], M->col[2]); if (ins->tint) col = col * V3(ins->col[0], ins->col[1], ins->col[2]);
        vec3 r = d - n * (2 * dot(d, n)); float a = 0; vec3 L = V3(0, 0, 0); vec3 tr = V3(1, 1, 1); float op = ins->par[3];
        if (M->type == 8) { // cristal fino
          float F = 0.04f + 0.96f * pow(1 - c, 5.0f); F = min(F * 1.9f, 1.0f); L = (rectS(sc, p, r, 0.004f) + domeS(sc, r, 0.05f)) * (F * op); a = F * op; tr = mix3(V3(1, 1, 1), col, op); if (dentro) { L = L * 0.35f; a *= 0.35f; } if (M->par[2] > 0) { float k = sstep(-0.5f, 0.5f, val) * op; a = mixf(a, 1.0f, k); L = L + V3(0.004f, 0.004f, 0.005f) * k; } // orla serigrafiada
        } else if (M->type == 19) { // agua con refracción
          if (!dentro) { float F = 0.02f + 0.98f * pow(1 - c, 5.0f); vec3 R = rectS(sc, p, r, 0.003f) + domeS(sc, r, 0.03f); Hit g; traza(sc, p + n * 4e-6f, r, 0.0f, 50.0f, time, g, true); if (g.inst >= 0) R = secund(sc, g, p + n * 4e-6f, r, time, 0.41f, 0.73f, true); L = (R * F + agua(sc, p, n, d, col, M->par[1], time) * (1 - F)) * op; a = op; }
        } else if (M->type == 10) { // piel de rayos X: canto definido, cara casi invisible
          float e = pow(1 - c, M->par[0]); a = mixf(M->par[1], M->par[2], e) * op; L = (col + (rectS(sc, p, r, 0.02f) + domeS(sc, r, 0.2f)) * (0.10f + 0.5f * e)) * a; if (dentro) { L = L * 0.45f; a *= 0.45f; }
        } else if (M->type == 16) { // flujo: trazos que avanzan por el tubo (uv.x en metros)
          float per = ins->par[1]; float x = fr(uv.x / per - ins->par[0]); float g = sstep(0.0f, 0.55f, x) * (1 - sstep(0.86f, 1.0f, x)); g = mixf(M->par[3], 1.0f, g); float bo = pow(c, M->par[0]); float ex = 1; if (ins->par[2] > 0) ex = 1 - sstep(ins->par[2] - 0.02f, ins->par[2], uv.x);
          a = sat(g * bo * M->par[1]) * op * ex; if (M->par[4] > 0) col = mix3(V3(M->col2[0], M->col2[1], M->col2[2]), col, sat(val)); L = col * (a * ins->emis); if (dentro) { a = 0; L = V3(0, 0, 0); }
        } else if (M->type == 17 && !dentro) { // gas o llama: marcha por el interior del volumen
          Hit g; isect(sc, o, d, h.t + 1e-5f, tf, time, 16, g, true); float t1 = g.t; if (t1 > h.t + 5) t1 = h.t; float dt = (t1 - h.t) / 12.0f; float acum = 0; vec3 luz = V3(0, 0, 0);
          for (uniform int q = 0; q < 12; q++) {
            vec3 pp = o + d * (h.t + dt * (q + jit)); const uniform float* varying m = &ins->w2o[0];
            vec3 lo = V3(m[0] * pp.x + m[1] * pp.y + m[2] * pp.z + m[3], m[4] * pp.x + m[5] * pp.y + m[6] * pp.z + m[7], m[8] * pp.x + m[9] * pp.y + m[10] * pp.z + m[11]);
            vec3 g1; float f1 = M->scale; vec3 mv = V3(M->axis[0], M->axis[1], M->axis[2]) * (ins->par[0]); float bor = 1;
            if (M->par[4] > 0) { // abanico: el ruido se estira en rayas que salen de la boquilla y la densidad se apaga hacia el borde del cono
              vec3 ax = V3(M->axis[0], M->axis[1], M->axis[2]), v = lo - V3(M->org[0], M->org[1], M->org[2]); float al = max(dot(v, ax), 1e-4f); vec3 la = v - ax * al; float Rc = M->par[4] * al + M->par[5]; bor = sat(1 - dot(la, la) / (Rc * Rc)); bor *= bor; bor *= M->par[7] / (M->par[7] + al);
              lo = la * (M->par[6] / (f1 * (al + 0.02f))) + ax * al; }
            float n1 = vnoise(lo * f1 - mv, g1); vec3 g2; n1 = n1 * 0.62f + 0.38f * vnoise(lo * (f1 * 2.3f) - mv * 1.7f + 9.0f, g2);
            float den = sat((n1 - M->par[0]) * M->par[1]) * ins->par[1] * bor; if (ins->par[2] > 0 && M->par[4] <= 0) { vec3 ce = lo - V3(M->org[0], M->org[1], M->org[2]); den *= 1 - sstep(ins->par[2] * 0.55f, ins->par[2], len(ce)); }
            float da = 1 - ex(-den * dt * M->par[2]); vec3 hot = mix3(V3(M->col2[0], M->col2[1], M->col2[2]), col, sat(den * 1.2f)); luz = luz + hot * (da * (1 - acum)); acum += da * (1 - acum);
          }
          L = luz * (ins->emis * op); a = acum * op * M->par[3];
        }
        bool fuera = false; if ((M->type == 8 || M->type == 10) && ins->par[1] != 0) { bool en = enRegion(sc, (int)abs(ins->par[1]), p); if (en == (ins->par[1] > 0)) { a = 0; L = V3(0, 0, 0); tr = V3(1, 1, 1); fuera = true; } }
        if (M->type == 10 && M->par[7] > 0) { int q = (int)M->par[6]; if (cu[q] >= M->par[7]) { a = 0; L = V3(0, 0, 0); } else cu[q] = cu[q] + 1; } // cupo de capas de cada piel (par[7]), con su cuenta (par[6]): un panal de láminas no gasta las de los tubos que tiene detrás
        // par[1] > 0: se recorta con esa región; < 0: solo se ve dentro de ella
        m.t[j] = -1; C = C + T * L; T = T * tr * (1 - a); t = fuera ? h.t : h.t + 1e-5f + 1e-6f * h.t; if (max(T.x, max(T.y, T.z)) < 0.01f) viva = false; // una capa recortada no debe tapar a otra que coincida con ella (el cristal del coche entero y el del transparente)
      }
    }
  }
  return C;
}

static inline vec2 pant(const Scene* uniform sc, vec3 q, uniform bool fin) {
  const Cam* uniform C = &sc->cam; vec3 P = fin ? U3(C->p1) : U3(C->p0), R = fin ? U3(C->r1) : U3(C->r0), Up = fin ? U3(C->u1) : U3(C->u0), F = fin ? U3(C->f1) : U3(C->f0);
  vec3 d = q - P; float z = max(dot(d, F), 1e-3f); vec2 r; r.x = (dot(d, R) / (z * C->tx) - C->sx) * 0.5f * sc->w; r.y = -(dot(d, Up) / (z * C->ty) - C->sy) * 0.5f * sc->h; return r;
}
static inline vec3 xfm(const uniform float* varying m, vec3 p) { return V3(m[0] * p.x + m[1] * p.y + m[2] * p.z + m[3], m[4] * p.x + m[5] * p.y + m[6] * p.z + m[7], m[8] * p.x + m[9] * p.y + m[10] * p.z + m[11]); }
// ───── una muestra de un píxel, acumulada con peso perceptual (los bordes muy brillantes no hacen sierra)
struct Acc { vec3 au, ad, su, sh, em, nn; float svw, sw, zz, rr, cov, vx, vy, co, w, n, lmin, lmax; int id; bool mix;  float ao, l2, ng; };
static inline bool malo(float v) { return (intbits(v) & 0x7fffffff) >= 0x60000000; } // infinito, no numérico o disparatado, sin depender del modo de cálculo rápido
static void muestra(const Scene* uniform sc, int x, int y, uniform int s, uniform bool extra, float ao0, float l20, Acc &A) {
  const Cam* uniform C = &sc->cam;
      uniform float jx = (s + 0.5f) * 0.75487767f, jy = (s + 0.5f) * 0.56984029f; jx -= floor(jx); jy -= floor(jy);
      uniform float gx = jx < 0.5f ? sqrt(2 * jx) - 1 : 1 - sqrt(2 - 2 * jx), gy = jy < 0.5f ? sqrt(2 * jy) - 1 : 1 - sqrt(2 - 2 * jy); // filtro en tienda
      float sx = (x + 0.5f + gx * 0.85f) / sc->w * 2 - 1, sy = 1 - (y + 0.5f + gy * 0.85f) / sc->h * 2;
      float tm = fr(rnd(sc, x, y, s, 2)); uniform float k0 = 0;
      vec3 P = mix3(U3(C->p0), U3(C->p1), tm), R = mix3(U3(C->r0), U3(C->r1), tm), Up = mix3(U3(C->u0), U3(C->u1), tm), Fw = mix3(U3(C->f0), U3(C->f1), tm);
      vec3 d = norm(Fw + R * ((sx + C->sx) * C->tx) + Up * ((sy + C->sy) * C->ty)); vec3 o = P;
      if (C->ap > 0) { float a = rnd(sc, x, y, s, 0) * 2 * PI, q = sqrt(rnd(sc, x, y, s, 1)) * C->ap; vec3 fo = P + d * (C->fd / max(dot(d, Fw), 0.05f)); o = P + R * (cos(a) * q) + Up * (sin(a) * q); d = norm(fo - o); }
      Hit h; traza(sc, o, d, 0.0f, 200.0f, tm, h, true, true);
      float pxA = 2 * C->ty / sc->h; vec3 bg = fondo(sc, sx, sy); float gt = 1e30f; if (sc->ground && d.z < -1e-4f && o.z > sc->gz) gt = (sc->gz - o.z) / d.z;
      Out q; q.au = V3(0, 0, 0); q.ad = V3(0, 0, 0); q.su = V3(0, 0, 0); q.sh = V3(0, 0, 0); q.em = V3(0, 0, 0); q.sv = 1; vec3 n = V3(0, 0, 0); float z = 50, ro = 1; float tl = 200; float lv = 0; vec3 q0 = o + d * 100.0f; vec3 q1 = q0;
      if (h.inst >= 0 && h.t < gt) {
        Surf f; vec3 p = o + d * h.t; material(sc, h, p, d, h.t * pxA, true, f); sombrea(sc, f, d * -1.0f, tm, x, y, s, extra, ao0, l20, q); A.ao += q.ao; A.l2 += q.l2; A.ng += 1; n = f.nb; z = h.t; ro = f.coat > 0.02f ? f.coatR : f.rough; tl = h.t; lv = 1; if (h.cap) { q0 = p; q1 = p; } else { q0 = xfm(&sc->inst[h.inst].m0[0], f.po); q1 = xfm(&sc->inst[h.inst].m1[0], f.po); }
        if (sc->fogD > 0) { float fg = 1 - ex(-h.t * sc->fogD); vec3 fc = U3(sc->fog); q.au = q.au * (1 - fg); q.ad = q.ad * (1 - fg); q.su = q.su * (1 - fg); q.sh = q.sh * (1 - fg); q.em = q.em * (1 - fg) + fc * fg; }
      } else if (gt < 1e29f) {
        // Suelo: fondo continuo del estudio × sombra recogida + reflejo
        vec3 p = o + d * gt; vec3 up = V3(0, 0, 1); tl = gt; q0 = p; q1 = p; vec3 po = p + up * (3e-5f + 2e-6f * gt); vec3 U = domeE(sc, 1.0f), D = V3(0, 0, 0); vec3 Eo = V3(0, 0, 0);
        for (uniform int i = 0; i < sc->nl; i++) { float e = rectE(&sc->L[i], p, up); vec3 Ei = U3(sc->L[i].e) * (e * PI); U = U + Ei; if (i > 0) Eo = Eo + Ei; }
        if (sc->nl > 0) { const Rect* uniform L = &sc->L[0]; float a = rnd(sc, x, y, s, 4), b = rnd(sc, x, y, s, 5); vec3 l = U3(L->c) + U3(L->u) * ((a * 2 - 1) * L->hu) + U3(L->v) * ((b * 2 - 1) * L->hv) - po; if (!tapado(sc, po, l, 0.0f, 0.999f, tm)) D = D + U3(L->e) * (rectE(L, p, up) * PI);
          uniform int k = 1 + (s % max(1, sc->nl - 1)); if (sc->nl > 1) { const Rect* uniform K = &sc->L[k]; float a2 = rnd(sc, x, y, s, 7), b2 = rnd(sc, x, y, s, 8); vec3 l2 = U3(K->c) + U3(K->u) * ((a2 * 2 - 1) * K->hu) + U3(K->v) * ((b2 * 2 - 1) * K->hv) - po; if (!tapado(sc, po, l2, 0.0f, 0.999f, tm)) D = D + Eo; } }
        { float a = rnd(sc, x, y, s, 10), b = rnd(sc, x, y, s, 11); float ph = 2 * PI * a, r = sqrt(b); vec3 wd = V3(r * cos(ph), r * sin(ph), sqrt(max(1 - b, 0.0f)) + 0.01f); if (!tapado(sc, po, wd, 0.0f, sc->aoDist * 2, tm)) D = D + domeE(sc, 1.0f); }
        float far = ex(-gt * 0.035f); vec3 di = mix3(U, D, sc->gshadow * far); q.au = bg; q.ad = bg * V3(di.x / U.x, di.y / U.y, di.z / U.z); n = up; z = gt; ro = sc->grough;
        if (sc->grefl > 0) {
          float al = sc->grough * sc->grough; float a = rnd(sc, x, y, s, 14), b = rnd(sc, x, y, s, 15); float ph = 2 * PI * a, tn = al * sqrt(b / max(1 - b * 0.9f, 0.05f)); vec3 hv = norm(V3(cos(ph) * tn, sin(ph) * tn, 1)); vec3 r = d - hv * (2 * dot(d, hv)); if (r.z < 0.01f) r.z = 0.01f;
          Hit g; traza(sc, po, r, 0.0f, 20.0f, tm, g, true); if (g.inst >= 0) { float F = sc->grefl * (0.25f + 0.75f * pow(1 - sat(-d.z), 3.0f)) * far * ex(-g.t * 0.9f); vec3 c = secund(sc, g, po, r, tm, SF[s & 7][0], SF[s & 7][1], true); q.sh = (c - bg * 0.92f) * F; }
        }
      } else { q.em = bg; }
      if (sc->layers > 0) { vec3 T; float lim = min(tl, 100.0f); vec3 c = capas(sc, o, d, 0.0f, lim, tm, pxA, rnd(sc, x, y, s, 3), T); q.au = q.au * T; q.ad = q.ad * T; q.su = q.su * T; q.sh = q.sh * T; q.em = q.em * T + c; lv = max(lv, 1 - min(T.x, min(T.y, T.z))); }
      { vec2 a = pant(sc, q0, false), b = pant(sc, q1, true); A.vx += clamp(b.x - a.x, -160.0f, 160.0f); A.vy += clamp(b.y - a.y, -160.0f, 160.0f); float zf = max(dot(q0 - P, Fw), 1e-3f); A.co += C->ap * abs(C->fd - zf) / (zf * C->fd * C->ty) * 0.5f * sc->h; }
      { float v = abs(q.au.x) + abs(q.au.y) + abs(q.au.z) + abs(q.ad.x) + abs(q.ad.y) + abs(q.ad.z) + abs(q.su.x) + abs(q.su.y) + abs(q.su.z) + abs(q.sh.x) + abs(q.sh.y) + abs(q.sh.z) + abs(q.em.x) + abs(q.em.y) + abs(q.em.z) + abs(q.sv) + abs(n.x) + abs(n.y) + abs(n.z) + abs(z) + abs(ro); if (malo(v)) return; } // una muestra no válida se descarta: el filtro la extendería en un cuadro negro
      float cl = sc->clampL; q.su = min3(q.su, cl); q.sh = min3(q.sh, cl * 0.5f); q.em = min3(q.em, cl);
      float L = lum(q.ad) + lum(q.su) * q.sv + max(lum(q.sh), 0.0f) + lum(q.em); float w = 1.0f / (1.0f + 1.3f * L); float lt = L / (L + 0.45f); int id = lv > 0 && h.inst >= 0 && h.t < gt ? h.inst : -1;
      if (A.n == 0) A.id = id; else if (id != A.id) A.mix = true; A.lmin = min(A.lmin, lt); A.lmax = max(A.lmax, lt);
      A.au = A.au + q.au * w; A.ad = A.ad + q.ad * w; A.su = A.su + q.su * w; A.sh = A.sh + q.sh * w; A.em = A.em + q.em * w; float ls = (lum(q.su) + 1e-5f) * w; A.svw += q.sv * ls; A.sw += ls; A.nn = A.nn + n * w; A.zz += z * w; A.rr += ro * w; A.cov += lv; A.w += w; A.n += 1;
}
static inline void cero(Acc &A) { A.au = V3(0, 0, 0); A.ad = A.au; A.su = A.au; A.sh = A.au; A.em = A.au; A.nn = A.au; A.svw = 0; A.sw = 0; A.zz = 0; A.rr = 0; A.cov = 0; A.vx = 0; A.vy = 0; A.co = 0; A.w = 0; A.n = 0; A.lmin = 10; A.lmax = 0; A.id = -1; A.mix = false; A.ao = 0; A.l2 = 0; A.ng = 0; }
static uniform int BORDE = 3; // muestras de más en contornos, rótulos y brillos cortados
export void ajusta(uniform int borde) { BORDE = borde; }
export void render_tile(const Scene* uniform sc, uniform int x0, uniform int y0, uniform int x1, uniform int y1, uniform int spp,
                        uniform float* uniform AU, uniform float* uniform AD, uniform float* uniform SU, uniform float* uniform SH, uniform float* uniform EM, uniform float* uniform NZ, uniform float* uniform MA, uniform float* uniform VB) {
  uniform int lista[1024]; uniform float vao[1024], vl2[1024], vlt[1024], vz[1024], vnx[1024], vny[1024], vnz[1024]; uniform int8 marca[1024]; uniform int nl = 0; uniform int tw = x1 - x0;
  foreach (y = y0 ... y1, x = x0 ... x1) {
    Acc A; cero(A); for (uniform int s = 0; s < spp; s++) muestra(sc, x, y, s, false, 1.0f, 1.0f, A);
    int i = y * sc->w + x; float n2 = dot(A.nn, A.nn) / max(A.w * A.w, 1e-8f); bool geo = A.mix || (A.id >= 0 && n2 < 0.93f); marca[(y - y0) * tw + x - x0] = geo || (A.lmax - A.lmin) > 0.13f ? 1 : 0;
    vao[(y - y0) * tw + x - x0] = A.ng > 0 ? A.ao / A.ng : 1.0f; vl2[(y - y0) * tw + x - x0] = A.ng > 0 ? A.l2 / A.ng : 1.0f;
    { int g = (y - y0) * tw + x - x0; float iw = 1.0f / max(A.w, 1e-8f); float l = (lum(A.au) + lum(A.su) + lum(A.em)) * iw; vlt[g] = l / (l + 0.45f); vz[g] = A.zz * iw; vnx[g] = A.nn.x * iw; vny[g] = A.nn.y * iw; vnz[g] = A.nn.z * iw; }
    AU[i * 4] = A.au.x; AU[i * 4 + 1] = A.au.y; AU[i * 4 + 2] = A.au.z; AU[i * 4 + 3] = A.w; AD[i * 4] = A.ad.x; AD[i * 4 + 1] = A.ad.y; AD[i * 4 + 2] = A.ad.z; AD[i * 4 + 3] = A.n; SU[i * 4] = A.su.x; SU[i * 4 + 1] = A.su.y; SU[i * 4 + 2] = A.su.z; SU[i * 4 + 3] = A.svw;
    SH[i * 4] = A.sh.x; SH[i * 4 + 1] = A.sh.y; SH[i * 4 + 2] = A.sh.z; SH[i * 4 + 3] = A.rr; EM[i * 4] = A.em.x; EM[i * 4 + 1] = A.em.y; EM[i * 4 + 2] = A.em.z; EM[i * 4 + 3] = A.sw; NZ[i * 4] = A.nn.x; NZ[i * 4 + 1] = A.nn.y; NZ[i * 4 + 2] = A.nn.z; NZ[i * 4 + 3] = A.zz; MA[i] = A.cov; VB[i * 4] = A.vx; VB[i * 4 + 1] = A.vy; VB[i * 4 + 2] = A.co; VB[i * 4 + 3] = geo ? 1 : 0;
  }
  // contornos que caen entre dos píxeles: se comparan los vecinos sin ruido (luz analítica, normal y curvatura de la profundidad)
  uniform int th = y1 - y0; uniform int8 vec[1024];
  foreach (yy = 0 ... th, xx = 0 ... tw) {
    int g = yy * tw + xx; int l = xx > 0 ? g - 1 : g, r = xx < tw - 1 ? g + 1 : g, u = yy > 0 ? g - tw : g, d = yy < th - 1 ? g + tw : g; float a = vlt[g], z = vz[g]; vec3 n = V3(vnx[g], vny[g], vnz[g]);
    float dl = max(max(abs(vlt[l] - a), abs(vlt[r] - a)), max(abs(vlt[u] - a), abs(vlt[d] - a))); float dn = min(min(dot(n, V3(vnx[l], vny[l], vnz[l])), dot(n, V3(vnx[r], vny[r], vnz[r]))), min(dot(n, V3(vnx[u], vny[u], vnz[u])), dot(n, V3(vnx[d], vny[d], vnz[d]))));
    float iz = 1.0f / max(z, 1e-4f), cz = 0; if (l != g && r != g) cz = abs(1.0f / max(vz[l], 1e-4f) + 1.0f / max(vz[r], 1e-4f) - 2 * iz); if (u != g && d != g) cz = max(cz, abs(1.0f / max(vz[u], 1e-4f) + 1.0f / max(vz[d], 1e-4f) - 2 * iz)); vec[g] = (dl > 0.10f || dn < 0.86f * dot(n, n) || cz > 0.003f * iz) ? 1 : 0; // 1/z es lineal en un plano
  }
  for (uniform int k = 0; k < tw * (y1 - y0); k++) if (marca[k] != 0 || vec[k] != 0) lista[nl++] = k;
  if (BORDE > 0) foreach (k = 0 ... nl) {
    int g = lista[k]; int x = x0 + g % tw, y = y0 + g / tw; int i = y * sc->w + x; Acc A; cero(A); float ao0 = vao[g], l20 = vl2[g]; for (uniform int s = spp; s < spp + BORDE; s++) muestra(sc, x, y, s, false, ao0, l20, A);
    AU[i * 4] += A.au.x; AU[i * 4 + 1] += A.au.y; AU[i * 4 + 2] += A.au.z; AU[i * 4 + 3] += A.w; AD[i * 4] += A.ad.x; AD[i * 4 + 1] += A.ad.y; AD[i * 4 + 2] += A.ad.z; AD[i * 4 + 3] += A.n; SU[i * 4] += A.su.x; SU[i * 4 + 1] += A.su.y; SU[i * 4 + 2] += A.su.z; SU[i * 4 + 3] += A.svw;
    SH[i * 4] += A.sh.x; SH[i * 4 + 1] += A.sh.y; SH[i * 4 + 2] += A.sh.z; SH[i * 4 + 3] += A.rr; EM[i * 4] += A.em.x; EM[i * 4 + 1] += A.em.y; EM[i * 4 + 2] += A.em.z; EM[i * 4 + 3] += A.sw; NZ[i * 4] += A.nn.x; NZ[i * 4 + 1] += A.nn.y; NZ[i * 4 + 2] += A.nn.z; NZ[i * 4 + 3] += A.zz; MA[i] += A.cov; VB[i * 4] += A.vx; VB[i * 4 + 1] += A.vy; VB[i * 4 + 2] += A.co;
  }
  foreach (y = y0 ... y1, x = x0 ... x1) {
    int i = y * sc->w + x; float inv = 1.0f / max(AU[i * 4 + 3], 1e-8f), in1 = 1.0f / max(AD[i * 4 + 3], 1.0f); vec3 au = V3(AU[i * 4], AU[i * 4 + 1], AU[i * 4 + 2]);
    AU[i * 4] = au.x * inv; AU[i * 4 + 1] = au.y * inv; AU[i * 4 + 2] = au.z * inv; AU[i * 4 + 3] = VB[i * 4 + 3] > 0.5f ? 0.0f : 1.0f; VB[i * 4 + 3] = 0; // 0: contorno, se deja sin filtrar
    AD[i * 4] /= max(au.x, 1e-6f); AD[i * 4 + 1] /= max(au.y, 1e-6f); AD[i * 4 + 2] /= max(au.z, 1e-6f); AD[i * 4 + 3] = lum(au) * inv;
    for (uniform int c = 0; c < 3; c++) { SU[i * 4 + c] *= inv; SH[i * 4 + c] *= inv; EM[i * 4 + c] *= inv; NZ[i * 4 + c] *= inv; }
    SU[i * 4 + 3] /= max(EM[i * 4 + 3], 1e-9f); SH[i * 4 + 3] *= inv; EM[i * 4 + 3] = 0; NZ[i * 4 + 3] *= inv; MA[i] *= in1; VB[i * 4] *= in1; VB[i * 4 + 1] *= in1; VB[i * 4 + 2] = min(VB[i * 4 + 2] * in1, 40.0f);
  }
}

// ───── filtrado de la visibilidad (wavelet à trous guiado por normal, distancia y rugosidad)
// Todo va en planos sueltos, N valores por canal, para leer de una vez los vecinos de una tira de píxeles.
// G: normal (3 planos), distancia, rugosidad y permiso (0 en los contornos, que se dejan sin filtrar)
export void guia(uniform int w, uniform int h, uniform int y0, uniform int y1, const uniform float* uniform NZ, const uniform float* uniform SH, const uniform float* uniform AU, uniform float* uniform G) {
  uniform int N = w * h; foreach (i = y0 * w ... y1 * w) { G[i] = NZ[i * 4]; G[i + N] = NZ[i * 4 + 1]; G[i + 2 * N] = NZ[i * 4 + 2]; G[i + 3 * N] = NZ[i * 4 + 3]; G[i + 4 * N] = SH[i * 4 + 3]; G[i + 5 * N] = AU[i * 4 + 3]; }
}
export void separa(uniform int N, uniform int i0, uniform int i1, const uniform float* uniform A, const uniform float* uniform B, uniform float* uniform X) { foreach (i = i0 ... i1) { X[i] = A[i * 4]; X[i + N] = A[i * 4 + 1]; X[i + 2 * N] = A[i * 4 + 2]; X[i + 3 * N] = B[i * 4 + 3]; } }
export void atrous(uniform int w, uniform int h, uniform int y0, uniform int y1, uniform int st, uniform float sigL, uniform int modo, const uniform float* uniform IN, uniform float* uniform OUT, const uniform float* uniform G) {
  static const uniform float K[3] = { 0.375f, 0.25f, 0.0625f }; uniform int N = w * h;
  const uniform float* uniform NX = G, * uniform NY = G + N, * uniform NW = G + 2 * N, * uniform ZZ = G + 3 * N, * uniform RO = G + 4 * N, * uniform MK = G + 5 * N;
  const uniform float* uniform I0 = IN, * uniform I1 = IN + N, * uniform I2 = IN + 2 * N, * uniform I3 = IN + 3 * N;
  for (uniform int y = y0; y < y1; y++) foreach (x = 0 ... w) {
    int i = y * w + x; vec3 n = V3(NX[i], NY[i], NW[i]); float z = ZZ[i]; float ro = RO[i]; float c0 = I0[i], c1 = I1[i], c2 = I2[i], c3 = I3[i];
    float ln = dot(n, n); float lim = modo == 0 ? 1.0f : sat((ro - 0.10f) * 5.0f);
    if ((modo == 1 && lim <= 0) || MK[i] < 0.5f || ln == 0) { OUT[i] = c0; OUT[i + N] = c1; OUT[i + 2 * N] = c2; OUT[i + 3 * N] = c3; } // el fondo no tiene luz que filtrar
    else {
      float s0 = 0, s1 = 0, s2 = 0, s3 = 0, sw = 0; float l0 = modo == 0 ? (c0 + c1 + c2) * 0.3333f : c3;
      float gx = abs(ZZ[y * w + min(x + 1, w - 1)] - ZZ[y * w + max(x - 1, 0)]) * 0.5f; uniform int yu = max(y - 1, 0), yd = min(y + 1, h - 1); float gy = abs(ZZ[yd * w + x] - ZZ[yu * w + x]) * 0.5f;
      float ig = 1.0f / (min(max(gx, gy), z * 0.02f) + z * 0.0006f); float ot = modo == 1 ? lim * ex(-st * (1.0f - min(ro * 1.6f, 1.0f)) * 0.55f) : 1.0f; bool fino = modo == 1 || ln > 0.9f;
      for (uniform int dy = -2; dy <= 2; dy++) { uniform int yy = y + dy * st; if (yy < 0 || yy >= h) continue;
        for (uniform int dx = -2; dx <= 2; dx++) {
          int xx = x + dx * st;
          if (xx >= 0 && xx < w) {
            int j = yy * w + xx; vec3 m = V3(NX[j], NY[j], NW[j]); float lm = dot(m, m), a = I0[j], b = I1[j], c = I2[j], q = I3[j]; uniform float k = K[abs(dx)] * K[abs(dy)], id = 1.0f / (st * (abs(dx) + abs(dy)) + 1);
            float e = max(dot(n, m), 0.0f) / max(max(ln, lm), 1e-4f); e = e * e; e = e * e; e = e * e; e = e * e; if (fino) e = e * e; if (ln < 0.01f && lm < 0.01f) e = 1.0f;
            float l1 = modo == 0 ? (a + b + c) * 0.3333f : q; float ax = -abs(z - ZZ[j]) * ig * id - abs(l1 - l0) * sigL; if (modo == 1) ax -= abs(RO[j] - ro) * 12.0f;
            float ww = k * MK[j] * e * ex(ax); if (modo == 1 && (dx != 0 || dy != 0)) ww *= ot;
            s0 += a * ww; s1 += b * ww; s2 += c * ww; s3 += q * ww; sw += ww;
          }
        } }
      float r = 1 / max(sw, 1e-8f); if (sw < 1e-6f) { s0 = c0; s1 = c1; s2 = c2; s3 = c3; r = 1; }
      OUT[i] = s0 * r; OUT[i + N] = s1 * r; OUT[i + 2 * N] = s2 * r; OUT[i + 3 * N] = modo == 0 ? c3 : s3 * r;
    }
  }
}
// Suma de luces ya filtradas: difusa × oclusión + brillo × visibilidad + reflejos + emisión
export void suma(uniform int N, uniform int i0, uniform int i1, const uniform float* uniform AU, const uniform float* uniform A, const uniform float* uniform SU, const uniform float* uniform U, const uniform float* uniform EM, uniform float* uniform HDR) {
  foreach (i = i0 ... i1) { float v = U[i + 3 * N]; for (uniform int c = 0; c < 3; c++) { float t = AU[i * 4 + c] * A[i + c * N] + SU[i * 4 + c] * v + max(U[i + c * N], -10.0f) + EM[i * 4 + c]; HDR[i * 4 + c] = t > 0 ? t : 0.0f; } }
}

// ───── limpieza de los desenfoques: recoge vecinos dentro del círculo de confusión y a lo largo del movimiento
export void barre(uniform int w, uniform int h, uniform int y0, uniform int y1, const uniform float* uniform IN, uniform float* uniform OUT, const uniform float* uniform VB) {
  for (uniform int y = y0; y < y1; y++) foreach (x = 0 ... w) {
    int i = y * w + x; float vx = VB[i * 4], vy = VB[i * 4 + 1], c = VB[i * 4 + 2]; float vl = sqrt(vx * vx + vy * vy);
    vec3 a = V3(IN[i * 4], IN[i * 4 + 1], IN[i * 4 + 2]); float r = 0.62f * c; float m = 0.30f * vl;
    if (r > 0.55f || m > 0.55f) {
      r = r > 0.55f ? r : 0; float mk = m > 0.55f ? 0.30f : 0; vec3 s = min3(a, 6.0f); float sw = 1;
      for (uniform int k = 1; k <= 28; k++) {
        uniform float u = sqrt(k / 28.0f), g = k * 2.399963f; uniform float ca = cos(g) * u, sa = sin(g) * u; uniform float l = k * 0.61803399f; l = (l - floor(l)) * 2 - 1;
        float dx = ca * r + vx * mk * l, dy = sa * r + vy * mk * l; int xx = clamp((int)round(x + dx), 0, w - 1), yy = clamp((int)round(y + dy), 0, h - 1); int j = yy * w + xx;
        float cj = VB[j * 4 + 2] * 0.62f, vj = sqrt(VB[j * 4] * VB[j * 4] + VB[j * 4 + 1] * VB[j * 4 + 1]) * 0.30f; float al = sqrt(dx * dx + dy * dy); float ww = sat((cj + vj + 0.6f) / max(al, 0.6f)); ww *= ww;
        s = s + min3(V3(IN[j * 4], IN[j * 4 + 1], IN[j * 4 + 2]), 6.0f) * ww; sw += ww;
      }
      vec3 b = s * (1 / sw); a = mix3(a, b, sat(max(r, m) * 1.4f - 0.55f));
    }
    OUT[i * 4] = a.x; OUT[i * 4 + 1] = a.y; OUT[i * 4 + 2] = a.z; OUT[i * 4 + 3] = 1;
  }
}

// ───── revelado: curva fílmica neutra con hombro suave, viñeta ligera y tramado antes de pasar a 8 bits
static inline float curva(float x) { x = max(x, 0.0f); float a = 0.22f, b = 0.30f, c = 0.10f, d = 0.20f, e = 0.01f, f = 0.30f; return ((x * (a * x + c * b) + d * e) / (x * (a * x + b) + d * f)) - e / f; }
export void revela(uniform int w, uniform int h, uniform int y0, uniform int y1, const uniform float* uniform HDR, const uniform float* uniform BL, uniform float expo, uniform float bloom, uniform float vin, uniform float satu, uniform float contr, const uniform float* uniform bn, uniform int frame, uniform uint8* uniform OUT) {
  uniform float W = extract(curva(9.0f), 0);
  for (uniform int y = y0; y < y1; y++) foreach (x = 0 ... w) {
    int i = y * w + x; float X = (x + 0.5f) / w * 2 - 1, Y = (y + 0.5f) / h * 2 - 1; float v = 1 - vin * sat(X * X * 0.55f + Y * Y * 0.45f - 0.25f);
    vec3 c = (V3(HDR[i * 4], HDR[i * 4 + 1], HDR[i * 4 + 2]) * (1 - bloom) + V3(BL[i * 4], BL[i * 4 + 1], BL[i * 4 + 2]) * bloom) * (expo * v * 2.0f);
    vec3 m = V3(curva(c.x), curva(c.y), curva(c.z)) / W; float l = lum(m); m = V3(l, l, l) + (m - V3(l, l, l)) * satu; m = clamp3(m);
    vec3 g; g.x = m.x <= 0.0031308f ? m.x * 12.92f : 1.055f * pow(m.x, 1 / 2.4f) - 0.055f; g.y = m.y <= 0.0031308f ? m.y * 12.92f : 1.055f * pow(m.y, 1 / 2.4f) - 0.055f; g.z = m.z <= 0.0031308f ? m.z * 12.92f : 1.055f * pow(m.z, 1 / 2.4f) - 0.055f;
    if (contr != 0) g = g + (g * g * (3.0f - 2.0f * g) - g) * contr;
    int a = (x + frame * 31) & 127, b = (y + frame * 17) & 127; float n = bn[b * 128 + a] - 0.5f, n2 = bn[((b + 43) & 127) * 128 + ((a + 71) & 127)] - 0.5f, n3 = bn[((b + 89) & 127) * 128 + ((a + 23) & 127)] - 0.5f;
    OUT[i * 3] = (uint8)clamp(g.x * 255 + 0.5f + n, 0.0f, 255.0f); OUT[i * 3 + 1] = (uint8)clamp(g.y * 255 + 0.5f + n2, 0.0f, 255.0f); OUT[i * 3 + 2] = (uint8)clamp(g.z * 255 + 0.5f + n3, 0.0f, 255.0f);
  }
}
