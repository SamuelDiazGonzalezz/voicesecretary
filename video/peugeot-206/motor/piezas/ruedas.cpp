// Llantas y neumáticos del 206 WRC. Eje de giro Z, cara exterior +Z. Asfalto: 8×18", quince radios. Tierra: 7×15", plato con dieciocho ventanas.
#include "letras.h"
static float s5b(float a, float b, float x) { float t = cl((x - a) / (b - a)); return t * t * t * (t * (t * 6 - 15) + 10); }
// Barrilete común: Ra asiento del talón, W semianchura
static float barrilete(V p, float Ra, float W) { float r = std::hypot(p.x, p.y); V2 q(r, p.z); static thread_local std::map<float, std::vector<V2>> cache; auto& pf = cache[Ra]; if (pf.empty()) pf = redondea({ V2(Ra + 12, -W - 8), V2(Ra + 13, -W - 3), V2(Ra + 1, -W + 6), V2(Ra - 1, -W + 30), V2(Ra - 26, -W + 52), V2(Ra - 26, W - 78), V2(Ra - 6, W - 44), V2(Ra - 1, W - 30), V2(Ra + 1, W - 6), V2(Ra + 13, W + 3), V2(Ra + 12, W + 8), V2(Ra + 4, W + 8), V2(Ra - 8, W - 2), V2(Ra - 9, W - 28), V2(Ra - 13, W - 40), V2(Ra - 34, W - 74), V2(Ra - 34, -W + 46), V2(Ra - 10, -W + 22), V2(Ra - 8, -W + 2), V2(Ra + 4, -W - 8) }, { 2, 2, 3, 8, 8, 8, 8, 6, 3, 2, 2, 3, 5, 6, 8, 8, 8, 6, 4, 3 }, true, 3); return r > Ra - 60 ? poli(pf, q) : Ra - 40 - r; }
// Asfalto, 18": quince radios rectos que nacen de un anillo plano y se abren al llegar al aro
static float llanta15r(V p, float Ra, float W, float zr, float zh) { const int n = 15; float r = std::hypot(p.x, p.y), d = barrilete(p, Ra, W); V s = rep(p, n); float t = cl((r - 84) / (Ra - 16 - 84)); float zc = mix(zh, zr, 0.25f * t + 0.75f * t * t);
  float an = 6.6f + 5.0f * s5b(0.82f, 1.0f, t) + 3.0f * s5b(0.16f, 0.0f, t); float br = in(std::fabs(s.y) - an, std::fabs(s.z - zc + 7) - mix(13, 11, t), 3.2f); br = in(br, (std::fabs(s.y) * 0.75f + (s.z - zc) * 0.66f) - an * 0.62f, 2); br = std::max(br, std::max(74 - r, r - (Ra - 3))); d = un(d, br, 5);
  float pl = in(r - 90, std::fabs(p.z - zh + 9) - 13, 4); d = un(d, pl, 6); d = re(d, std::max(r - 47, zh - 3 - p.z), 4); V b = rep(p, 5); float rb = std::hypot(b.x - 57.5f, b.y); d = re(d, rb - 15.5f, 1.5f); d = std::max(d, -std::max(rb - 21, zh - 6 - p.z)); return re(d, r - 34, 2); }
// Tierra, 15": plato casi plano, dieciocho ventanas junto al aro y un gran hueco central por el que se ve el buje
PIEZA(r_llanta18) { return mallar([](V p) { return llanta15r(p, 228.6f, 104, 84, 38); }, V(-248, -248, -118), V(248, 248, 118), 1.4f); }
PIEZA(r_tuercas) { Malla m; for (int i = 0; i < 5; i++) { float a = 2 * PI * i / 5; Malla t = tornillo(17, false, false); std::vector<V2> v; Malla k = torno(redondea({ V2(14, 0), V2(12.5f, 9), V2(9, 9) }, { 0, 1, 0 }, false), 30); k.une(mueve(t, V(0, 0, 8))); m.une(mueve(k, V(57.5f * std::cos(a), 57.5f * std::sin(a), 14))); } m.une(torno(redondea({ V2(31, 6), V2(31, 34), V2(24, 38), V2(24, 26), V2(0, 26) }, { 0, 2, 2, 2, 0 }, false), 48)); return m; }
// Neumático: carcasa con flanco abombado y banda de rodadura tallada
static float goma(V p, float Ra, float W, bool tierra) {
  float r = std::hypot(p.x, p.y), z = std::fabs(p.z), Re = tierra ? 312 : 305; float a = std::atan2(p.y, p.x);
  float h = Re - Ra; float t = cl((r - Ra) / h); float ab = W + 7 * std::sin(PI * cl(t * 1.05f)) - 9 * sst(0.72f, 1, t); // semiancho según la altura del flanco
  float corona_ = Re - 5 * (z / W) * (z / W); float d = in(z - ab, (r - corona_), tierra ? 11 : 17); float hueco = in(z - (ab - 11), r - (corona_ - 17), 14); d = std::max(d, -hueco); d = std::max(d, Ra - 2 - r);
  float prof = tierra ? 9.5f : 5.0f; if (r > Re - 30) {
    float u = a * Re, g = 1e3; auto rp = [](float x, float k) { return x - k * std::floor(x / k + 0.5f); };
    if (tierra) { const int N = 34; float ps = 2 * PI * Re / N; float s = p.z > 0 ? 1.f : -1.f; float uu = u + s * z * 0.34f + (s > 0 ? ps * 0.5f : 0); // tacos en espiga con canal central en zigzag
      g = std::min(g, std::fabs(rp(uu, ps)) - 5.2f); float cz_ = z - 20 - 5 * (std::fabs(rp(u, ps) / ps * 2) - 0.5f) * 2; g = std::min(g, std::fabs(cz_) - 3.6f); float c2 = z - 62; g = std::min(g, std::max(std::fabs(c2) - 3.6f, -1e3f)); g = std::min(g, std::max(std::fabs(rp(uu + ps * 0.5f, ps)) - 2.0f, std::max(62 - z, z - 200.f))); g = std::min(g, std::max(std::fabs(rp(uu + ps * 0.5f, ps)) - 1.6f, z - 16)); }
    else { const int N = 46; float ps = 2 * PI * Re / N; g = std::min(g, std::fabs(z - 30) - 4.8f); g = std::min(g, std::fabs(z - 68) - 3.6f); float s = p.z > 0 ? 1.f : -1.f; float uu = u + s * z * 0.62f; g = std::min(g, std::max(std::fabs(rp(uu, ps)) - 2.0f, 34 - z)); g = std::min(g, std::max(std::fabs(rp(u + p.z * 0.9f, ps)) - 1.4f, std::max(z - 24, 8 - z))); }
    d = re(d, std::max(g, (Re - 5 * (z / W) * (z / W) - prof) - r), 0.9f); }
  // Nervios concéntricos del flanco, entre la banda publicitaria y el hombro
  if (z > W * 0.6f) { float nv = 1e3; if (tierra) for (int i = 0; i < 4; i++) nv = std::min(nv, std::fabs(r - (256.0f + i * 7)) - 1.7f); else for (int i = 0; i < 2; i++) nv = std::min(nv, std::fabs(r - (273.0f + i * 7)) - 1.7f); d = std::min(d, std::max(std::max(nv, z - ab - 1.3f), ab - 6 - z)); } return d;
}
PIEZA(r_goma18) { return mallar([](V p) { return goma(p, 229, 112, false); }, V(-312, -312, -126), V(312, 312, 126), 2.1f, 2.4f); }
// MICHELIN en relieve, dos veces por flanco
