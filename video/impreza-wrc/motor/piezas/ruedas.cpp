// Llantas y neumáticos. Eje de giro Z, cara exterior +Z. Asfalto: 8×18". Tierra: 7×15". Diámetro exterior común de 650 mm.
#include "letras.h"
// Barrilete común: Ra asiento del talón, W semianchura
static float barrilete(V p, float Ra, float W) { float r = std::hypot(p.x, p.y); V2 q(r, p.z); static thread_local std::map<float, std::vector<V2>> cache; auto& pf = cache[Ra]; if (pf.empty()) pf = redondea({ V2(Ra + 12, -W - 8), V2(Ra + 13, -W - 3), V2(Ra + 1, -W + 6), V2(Ra - 1, -W + 30), V2(Ra - 26, -W + 52), V2(Ra - 26, W - 78), V2(Ra - 6, W - 44), V2(Ra - 1, W - 30), V2(Ra + 1, W - 6), V2(Ra + 13, W + 3), V2(Ra + 12, W + 8), V2(Ra + 4, W + 8), V2(Ra - 8, W - 2), V2(Ra - 9, W - 28), V2(Ra - 13, W - 40), V2(Ra - 34, W - 74), V2(Ra - 34, -W + 46), V2(Ra - 10, -W + 22), V2(Ra - 8, -W + 2), V2(Ra + 4, -W - 8) }, { 2, 2, 3, 8, 8, 8, 8, 6, 3, 2, 2, 3, 5, 6, 8, 8, 8, 6, 4, 3 }, true, 3); return r > Ra - 60 ? poli(pf, q) : Ra - 40 - r; }
static float buje(V p, float d, float zh, float R) { float r = std::hypot(p.x, p.y); float c = in(r - R, std::fabs(p.z - zh + 3) - 15, 4); d = un(d, c, 9); V b = rep(p, 5); float rb = std::hypot(b.x - 57.5f, b.y); d = re(d, rb - 15.5f, 1.5f); d = std::max(d, -std::max(rb - 24, zh + 6 - p.z)); return re(d, r - 33, 2); }
// Asfalto, 18": siete brazos en Y con el nervio vaciado, como la llanta dorada de las fotos
static float seg(V2 p, V2 a, V2 b, float w0, float w1) { V2 pa = p - a, ba = b - a; float t = cl(dot(pa, ba) / dot(ba, ba)); V2 q = pa - ba * t; return len(q) - mix(w0, w1, t); }
static float llantaY(V p, float Ra, float W, float zr, float zh) { const int n = 8; float r = std::hypot(p.x, p.y), d = barrilete(p, Ra, W); V s = rep(p, n); float t = cl((r - 70) / (Ra - 20 - 70)); float zc = mix(zh, zr, t * t * 0.5f + t * 0.5f); V2 q(s.x, std::fabs(s.y)); float R1 = Ra - 6;
  float bz = seg(q, V2(104, 0), V2(R1 * std::cos(0.232f), R1 * std::sin(0.232f)), 9.5f, 8.0f); float tr = seg(q, V2(60, 0), V2(112, 0), 13, 10); float e2 = un(bz, tr, 8); float alt_ = std::fabs(s.z - zc + 4) - mix(17, 13, t); float br = in(e2 + std::max(0.f, zc - s.z) * -0.05f, alt_, 3); float vac = std::max(e2 + 4.2f, zc + 5 - s.z); vac = std::max(vac, std::max(84 - r, r - (Ra - 26))); br = re(br, vac, 1.6f);
  float web = std::max(std::max(std::fabs(q.y) - (r - 100) * 0.21f, std::fabs(s.z - zc + 9) - 4), std::max(std::fabs(r - (Ra - 34)) - 9, -1e3f)); br = un(br, web, 4); br = std::max(br, r - (Ra - 4)); d = un(d, br, 6); return buje(p, d, zh, 74); }
// Tierra, 15": plato macizo y veinte ventanas junto al aro
static float llantaT(V p, float Ra, float W, float zr, float zh) { const int n = 20; float r = std::hypot(p.x, p.y), d = barrilete(p, Ra, W); V s = rep(p, n); float t = cl((r - 112) / (Ra - 16 - 112)); float zc = mix(zh, zr, 0.35f * t + 0.65f * t * t); float an = mix(6.6f, 8.2f, t); float br = in(std::fabs(s.y) - an, std::fabs(s.z - zc + 3) - mix(12, 10, t), 3.4f); br = std::max(br, std::max(96 - r, r - (Ra - 4))); d = un(d, br, 5);
  float pl = in(r - 121, std::fabs(p.z - zh + 4) - 11, 4); float cue = std::max(std::max(std::fabs(r - 101) - 13, std::fabs(rep(p, 10, 18).y) - 13), zh + 4.5f - p.z); pl = re(pl, cue - 0.f, 2); d = un(d, pl, 5); return buje(p, d, zh + 3, 82); }
PIEZA(r_llanta18) { return mallar([](V p) { return llantaY(p, 228.6f, 104, 76, 44); }, V(-248, -248, -118), V(248, 248, 118), 1.8f); }
PIEZA(r_llanta15) { return mallar([](V p) { return llantaT(p, 190.5f, 90, 50, 30); }, V(-212, -212, -106), V(212, 212, 106), 1.7f); }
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
// PIRELLI en relieve, dos veces por flanco
static Malla rotulo(float Ra, float W, float Rb, float alto) { const Letras& L = letras("pirelli"); float e = alto / 100; Malla m; float an = 231 * e / Rb; Malla q = mallar([&](V p) { float r = std::hypot(p.x, p.y); float a = std::atan2(p.x, p.y); float h = 325 - Ra, t = (r - Ra) / h; float ab = W + 7 * std::sin(PI * cl(t * 1.05f)) - 9 * sst(0.72f, 1, t); float f = L(a * Rb / e + 231, (r - Rb) / e) * e; return std::max(f, std::max(p.z - ab - 0.9f, ab - 2.5f - p.z)); }, V(-Rb * an - 12, Rb * std::cos(an) - 8, W - 6), V(Rb * an + 12, Rb + alto + 5, W + 12), 0.8f); m.une(q); m.une(gira(q, 'z', 180)); return m; }
PIEZA(r_rotulo18) { return rotulo(229, 112, 262, 27); }
PIEZA(r_rotulo15) { return rotulo(191, 100, 232, 31); }
