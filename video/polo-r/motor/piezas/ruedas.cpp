// Llantas y neumáticos. Eje de giro Z, cara exterior +Z. Asfalto: 8×18". Tierra: 7×15". Diámetro exterior común de 650 mm.
#include "sdf.h"
static float llanta(V p, float Ra, float W, float zr, int n, float zh) { // Ra: asiento del talón; W: semianchura; zr: arranque del radio en el aro; zh: cara del buje
  float r = std::hypot(p.x, p.y); V2 q(r, p.z);
  // Barrilete
  static thread_local std::map<float, std::vector<V2>> cache; auto& pf = cache[Ra]; if (pf.empty()) pf = redondea({ V2(Ra + 12, -W - 8), V2(Ra + 13, -W - 3), V2(Ra + 1, -W + 6), V2(Ra - 1, -W + 30), V2(Ra - 26, -W + 52), V2(Ra - 26, W - 78), V2(Ra - 6, W - 44), V2(Ra - 1, W - 30), V2(Ra + 1, W - 6), V2(Ra + 13, W + 3), V2(Ra + 12, W + 8), V2(Ra + 4, W + 8), V2(Ra - 8, W - 2), V2(Ra - 9, W - 28), V2(Ra - 13, W - 40), V2(Ra - 34, W - 74), V2(Ra - 34, -W + 46), V2(Ra - 10, -W + 22), V2(Ra - 8, -W + 2), V2(Ra + 4, -W - 8) }, { 2, 2, 3, 8, 8, 8, 8, 6, 3, 2, 2, 3, 5, 6, 8, 8, 8, 6, 4, 3 }, true, 3);
  float d = r > Ra - 60 ? poli(pf, q) : Ra - 40 - r;
  // Radios: cara cóncava que baja del aro al buje
  V s = rep(p, n); float t = cl((r - 84) / (Ra - 20 - 84)); float zc = mix(zh, zr, t * t * 0.55f + t * 0.45f); float e = mix(13, 11, t); float an = mix(8.6f, 6.4f, std::sin(t * PI * 0.62f)) + 4.5f * sst(0.80f, 1.0f, t); float ra = std::max(std::fabs(s.y) - an - std::max(0.f, zc + e - s.z) * 0.07f, std::fabs(s.z - zc) - e); ra = in(std::fabs(s.y) - an - std::max(0.f, zc + e - s.z) * 0.06f, std::fabs(s.z - zc) - e, 3.2f); ra = std::max(ra, std::max(70 - r, r - (Ra - 4))); d = un(d, ra, 7);
  // Disco central con taladros
  float c = in(r - 88, std::fabs(p.z - zh + 3) - 15, 4); d = un(d, c, 9); V b = rep(p, 5); float rb = std::hypot(b.x - 57.5f, b.y); d = re(d, rb - 15.5f, 1.5f); d = std::max(d, -std::max(rb - 24, zh + 6 - p.z)); V b2 = rep(p, 5, 36); d = re(d, std::hypot(b2.x - 62, b2.y) - 10, 1.5f); d = re(d, r - 33, 2); return d;
}
PIEZA(r_llanta18) { return mallar([](V p) { return llanta(p, 228.6f, 104, 84, 15, 36); }, V(-250, -250, -120), V(250, 250, 120), 1.7f); }
PIEZA(r_llanta15) { return mallar([](V p) { return llanta(p, 190.5f, 90, 58, 15, 34); }, V(-212, -212, -106), V(212, 212, 106), 1.7f); }
PIEZA(r_tuercas) { Malla m; for (int i = 0; i < 5; i++) { float a = 2 * PI * i / 5; Malla t = tornillo(17, false, false); std::vector<V2> v; Malla k = torno(redondea({ V2(14, 0), V2(12.5f, 9), V2(9, 9) }, { 0, 1, 0 }, false), 30); k.une(mueve(t, V(0, 0, 8))); m.une(mueve(k, V(57.5f * std::cos(a), 57.5f * std::sin(a), 22))); } m.une(torno(redondea({ V2(31, 6), V2(31, 34), V2(24, 38), V2(24, 26), V2(0, 26) }, { 0, 2, 2, 2, 0 }, false), 48)); return m; }
// Neumático: carcasa con flanco abombado y banda de rodadura tallada
static float goma(V p, float Ra, float W, bool tierra) {
  float r = std::hypot(p.x, p.y), z = std::fabs(p.z), Re = 325; float a = std::atan2(p.y, p.x);
  float h = Re - Ra; float t = cl((r - Ra) / h); float ab = W + 7 * std::sin(PI * cl(t * 1.05f)) - 9 * sst(0.72f, 1, t); // semiancho según la altura del flanco
  float corona_ = Re - 5 * (z / W) * (z / W); float d = in(z - ab, (r - corona_), tierra ? 11 : 17); float hueco = in(z - (ab - 11), r - (corona_ - 17), 14); d = std::max(d, -hueco); d = std::max(d, Ra - 2 - r);
  float prof = tierra ? 9.5f : 5.0f; if (r > Re - 30) {
    float u = a * Re, g = 1e3; auto rp = [](float x, float k) { return x - k * std::floor(x / k + 0.5f); };
    if (tierra) { const int N = 34; float ps = 2 * PI * Re / N; float s = p.z > 0 ? 1.f : -1.f; float uu = u + s * z * 0.34f + (s > 0 ? ps * 0.5f : 0); // tacos en espiga con canal central en zigzag
      g = std::min(g, std::fabs(rp(uu, ps)) - 5.2f); float cz_ = z - 20 - 5 * (std::fabs(rp(u, ps) / ps * 2) - 0.5f) * 2; g = std::min(g, std::fabs(cz_) - 3.6f); float c2 = z - 62; g = std::min(g, std::max(std::fabs(c2) - 3.6f, -1e3f)); g = std::min(g, std::max(std::fabs(rp(uu + ps * 0.5f, ps)) - 2.0f, std::max(62 - z, z - 200.f))); g = std::min(g, std::max(std::fabs(rp(uu + ps * 0.5f, ps)) - 1.6f, z - 16)); }
    else { const int N = 46; float ps = 2 * PI * Re / N; g = std::min(g, std::fabs(z - 30) - 4.8f); g = std::min(g, std::fabs(z - 68) - 3.6f); float s = p.z > 0 ? 1.f : -1.f; float uu = u + s * z * 0.62f; g = std::min(g, std::max(std::fabs(rp(uu, ps)) - 2.0f, 34 - z)); g = std::min(g, std::max(std::fabs(rp(u + p.z * 0.9f, ps)) - 1.4f, std::max(z - 24, 8 - z))); }
    d = re(d, std::max(g, (Re - 5 * (z / W) * (z / W) - prof) - r), 0.9f); }
  // Nervios concéntricos del flanco, entre la banda publicitaria y el hombro
  if (z > W * 0.6f) { float nv = 1e3; if (tierra) for (int i = 0; i < 4; i++) nv = std::min(nv, std::fabs(r - (258.5f + i * 8)) - 1.9f); else for (int i = 0; i < 2; i++) nv = std::min(nv, std::fabs(r - (286.0f + i * 8)) - 1.9f); d = std::min(d, std::max(std::max(nv, z - ab - 1.3f), ab - 6 - z)); } return d;
}
PIEZA(r_goma18) { return mallar([](V p) { return goma(p, 229, 112, false); }, V(-332, -332, -126), V(332, 332, 126), 2.1f, 2.4f); }
PIEZA(r_goma15) { return mallar([](V p) { return goma(p, 191, 100, true); }, V(-332, -332, -114), V(332, 332, 114), 2.1f); }
// Banda publicitaria: 140° de flanco centrados en +y; u de izquierda a derecha y v del radio exterior al interior
static Malla rotulo(float Ra, float W, float Rb) { std::vector<V2> v; float h = 325 - Ra, r1 = Rb * 1.012f, r0 = Rb * (0.8668f - 0.012f); for (int i = 0; i <= 12; i++) { float r = mix(r1, r0, i / 12.f), t = (r - Ra) / h; v.push_back(V2(r, W + 7 * std::sin(PI * cl(t * 1.05f)) - 9 * sst(0.72f, 1, t) + 0.6f)); } Malla m; int N = (int)v.size(), S = 128; for (int s = 0; s <= S; s++) for (int i = 0; i < N; i++) { float a = (90 + 70 - 140.f * s / S) * PI / 180; V2 d = norm(v[std::min(i + 1, N - 1)] - v[std::max(i - 1, 0)]); V2 n(-d.y, d.x); if (n.y < 0) n = n * -1.f; ver(m, V(v[i].x * std::cos(a), v[i].x * std::sin(a), v[i].y), V(n.x * std::cos(a), n.x * std::sin(a), n.y), s / (float)S, i / (float)(N - 1)); } for (int s = 0; s < S; s++) for (int i = 0; i + 1 < N; i++) { int a = s * N + i, b = a + N; tri(m, a, a + 1, b); tri(m, a + 1, b + 1, b); } return m; }
PIEZA(r_rotulo18) { return rotulo(229, 112, 278); }
PIEZA(r_rotulo15) { return rotulo(191, 100, 250); }
