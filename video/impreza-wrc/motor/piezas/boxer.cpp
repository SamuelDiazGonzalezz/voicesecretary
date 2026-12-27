// Motor EJ20: cuatro cilindros opuestos, dos culatas de doble árbol, 16 válvulas. 92 × 75 mm. Ejes: x hacia atrás a lo largo del cigüeñal, y a la derecha del coche, z arriba; origen en el centro del cigüeñal. mm.
// Cilindros: 1 delante a la derecha, 2 delante a la izquierda, 3 detrás a la derecha, 4 detrás a la izquierda. Encendido 1-3-2-4.
#include "letras.h"
static const float RB = 46, RC = 37.5f, LB = 130.5f, DK = 201, ZL = 66, YL = 338, IV = 20.07f, PM = 56.5f;
static const float XQ[4] = { -84.75f, -28.25f, 28.25f, 84.75f };
static Malla par4(std::function<float(V)> f, V lo, V hi, float h) { return mallar(f, lo, hi, h); }
static inline float hexa(V2 p, float r) { p.x = std::fabs(p.x); p.y = std::fabs(p.y); return std::max(p.x * 0.8660254f + p.y * 0.5f, p.y) - r; }
static Malla unz(std::initializer_list<Malla> l) { Malla m; for (auto& q : l) m.une(q); return m; }
// Tornillo hexagonal con la cabeza mirando a d, asentado en o
static Malla tor(V o, V d, float g = 8, bool allen = false) { return haciaD(tornillo(g, allen), d, o); }
// ───── semicárteres: el bloque se parte por el plano vertical del cigüeñal
static float semibloque(V p, float s) {
  float Y = p.y * s, X = p.x + 28.25f * s, az = std::fabs(p.z); float xc = X > 0 ? PM : -PM; float rc = std::hypot(X - xc, p.z); float xm = cl(std::round(p.x / PM), -2, 2) * PM;
  static const std::vector<V2> f = redondea({ { -40, 110 }, { 42, 110 }, { 80, 93 }, { 114, 72 }, { 114, -70 }, { 98, -92 }, { 88, -113 }, { -40, -113 } }, { 0, 12, 10, 8, 8, 10, 5, 0 }, true, 5);
  float d = in(poli(f, V2(Y, p.z)), std::fabs(p.x - 5) - 143, 5);
  d = un(d, in(caja2(V2(X, p.z), V2(113, 66), 46), std::fabs(Y - 142) - 59, 3), 13); // los dos barriles
  d = un(d, in(caja2(V2(X, p.z), V2(126, 86), 26), std::fabs(Y - 192) - 9, 2.5f), 8); // brida de culata
  { float x3 = cl(std::round(X / 113), -1, 1) * 113; d = un(d, std::max(std::hypot(X - x3, az - 66) - 13, std::fabs(Y - 146) - 54), 7); } // columnas de los seis tornillos
  { float xn = cl(std::round(X / PM), -2, 2) * PM; float lim = mix(103, 84, cl((Y - 58) / 130)); float nv = in(std::fabs(X - xn) - 3.4f, std::max(az - lim, std::fabs(Y - 124) - 66), 1.5f); d = un(d, nv, 6); }
  { float yn = std::fabs(Y - 146) - 17; d = un(d, in(std::fabs(yn) - 2.6f, std::max(az - 79, std::fabs(X) - 116), 1.5f), 5); } // nervios a lo largo
  d = un(d, capsula(V(p.x, Y, p.z), V(-140, 74, 84), V(142, 74, 84), 12), 9); // galería de aceite
  { V q(p.x - xm, Y, p.z > 0 ? p.z - 92 : p.z + 88); d = un(d, cilY(q, 12, 30, 2), 6); d = re(d, cilY(q - V(0, 34, 0), 6.5f, 9), 0.6f); } // tornillos que cierran las dos mitades
  { V2 q(p.y, p.z - 6); float b = std::max(len(q) - 160, -119 - p.z); b = in(b, std::fabs(p.x - 154) - 8, 2.5f); float bb = 1e3; for (int i = 0; i < 6; i++) { float a = (-26 + 33 * i) * PI / 180; bb = std::min(bb, std::hypot(Y - std::cos(a) * 149, q.y - std::sin(a) * 149)); } b = un(b, in(bb - 14, std::fabs(p.x - 151) - 11, 2), 5); d = un(d, b, 11); d = re(d, std::max(bb - 5.6f, 120 - p.x), 0.6f); } // unión con la campana
  { static const std::vector<V2> v = redondea({ { -40, 104 }, { 150, 78 }, { 196, 78 }, { 196, -78 }, { 130, -86 }, { 92, -118 }, { -40, -118 } }, { 0, 16, 12, 12, 16, 12, 0 }, true, 4); d = un(d, extr(poli(v, V2(Y, p.z)), p.x + 136, 6, 2), 7); } // frente
  // Refuerzo cruzado del frente y registro cuadriculado de fundición
  { V2 a(40, 92), b(176, 34); V2 q(Y, p.z), e = b - a; float h = cl(dot(q - a, e) / dot(e, e)); d = un(d, in(len(q - a - e * h) - 4, std::fabs(p.x + 141) - 6, 1.5f), 4); }
  // Interior
  d = re(d, std::max(rc - RB - 3.2f, 58 - Y), 0.6f); d = re(d, std::max(rc - RB - 5.8f, DK - 7 - Y), 0.4f);
  float al = -(std::fabs(p.x - xm) - 9.6f); float cav = in(std::hypot(p.y, p.z) - 80, std::max(std::fabs(p.x) - 125, al), 3); cav = std::min(cav, in(std::max(std::fabs(p.y) - 70, p.z + 60), std::max(std::fabs(p.x) - 118, al), 3)); d = re(d, cav, 2.5f);
  d = re(d, std::max(std::hypot(p.y, p.z) - 32.2f, std::fabs(p.x) - 134), 0.8f); d = re(d, std::hypot(p.y, p.z) - 27);
  { float ag = in(std::max(rc - 61.5f, 53 - rc), std::fabs(Y - 154) - 38, 2); ag = std::max(ag, 3.5f - std::fabs(X)); d = re(d, ag, 2); }
  { float x3 = cl(std::round(X / 113), -1, 1) * 113; d = re(d, std::max(std::hypot(X - x3, az - 66) - 5.6f, 118 - Y), 0.6f); }
  d = re(d, std::max(std::hypot(Y - 74, p.z - 84) - 5, std::fabs(p.x) - 150)); // aceite
  return std::max(std::max(d, Y - DK), 0.10f - Y); }
PIEZA(b_bloqueD) { return mallar([](V p) { return semibloque(p, 1); }, V(-158, -1, -126), V(170, 204, 174), 1.35f); }
PIEZA(b_bloqueI) { return mallar([](V p) { return semibloque(p, -1); }, V(-158, -204, -126), V(170, 1, 174), 1.35f); }
static Malla enY(Malla m, float s) { return mover(std::move(m), [=](V p) { return V(p.x, p.z * s, -p.y * s); }, [=](V n) { return V(n.x, n.z * s, -n.y * s); }); } // Z → ±Y
PIEZA(b_camisas) { Malla m; for (int i = 0; i < 4; i++) { float s = i % 2 ? -1 : 1; m.une(mueve(enY(torno(redondea({ V2(RB, DK - 0.2f), V2(RB, 58), V2(RB + 3.35f, 58), V2(RB + 3.35f, DK - 7), V2(RB + 5.95f, DK - 7), V2(RB + 5.95f, DK - 0.2f) }, { 0.5f, 0.6f, 0.6f, 0, 0, 0.4f }, true, 2), 160, true), s), V(XQ[i], 0, 0))); } return m; }
PIEZA(b_juntas) { Malla m; for (float s : { 1.f, -1.f }) m.une(mallar([=](V p) { float X = p.x + 28.25f * s, Y = p.y * s; float xc = X > 0 ? PM : -PM; float d = in(caja2(V2(X, p.z), V2(125, 85), 25), std::fabs(Y - DK - 0.6f) - 0.75f); d = re(d, std::hypot(X - xc, p.z) - 47); float x3 = cl(std::round(X / 113), -1, 1) * 113; return re(d, std::hypot(X - x3, std::fabs(p.z) - 66) - 6); }, V(-160, s > 0 ? 198 : -205, -90), V(160, s > 0 ? 205 : -198, 90), 1.0f)); return m; }
// ───── cigüeñal: cuatro muñequillas a 180°, cinco apoyos
PIEZA(b_ciguenal) { return mallar([](V p) { int i = (int)cl(std::round((p.x + 84.75f) / PM), 0, 3); float s = i == 0 || i == 3 ? 1.f : -1.f; float xq = XQ[i], xm = cl(std::round(p.x / PM), -2, 2) * PM; float r = std::hypot(p.y, p.z), rm = std::hypot(p.y - s * RC, p.z);
    float d = in(r - 30, std::fabs(p.x - xm) - 12, 0.8f); d = std::min(d, in(rm - 26, std::fabs(p.x - xq) - 12, 0.8f)); float cx = std::fabs(p.x - xq) - 14.3f; float h = cl(p.y * s / RC); V2 k(p.y - s * RC * h, p.z); float br = len(k) - mix(37, 33.5f, h); float a = std::atan2(std::fabs(p.z), -p.y * s) * 180 / PI; float con = in(r - 74, (a - 60) * r * 0.0165f, 10); float web = un(br, con, 14); web = in(web, std::fabs(cx) - 4.0f + std::max(0.f, r - 64) * 0.10f, 1.8f); d = un(d, web, 2.6f);
    if (p.x < -120) { d = std::min(d, in(r - 27, std::fabs(p.x + 134) - 16, 1)); d = std::min(d, in(r - 17, std::fabs(p.x + 188) - 52, 1.5f)); } if (p.x > 120) { d = std::min(d, in(r - 41, std::fabs(p.x - 140) - 14, 1.5f)); V q = rep(V(p.y, p.z, 0), 8); d = re(d, std::max(std::hypot(q.x - 29, q.y) - 4.6f, 136 - p.x), 0.5f); d = re(d, std::max(r - 13, 140 - p.x), 0.6f); }
    if (r < 32) d = re(d, std::max(std::hypot(p.x - xm, p.z) - 2.6f, 20 - std::fabs(p.y))); return re(d, std::max(std::hypot(p.x - xq, p.z) - 2.6f, 16 - std::fabs(p.y - s * RC)) * (rm < 28 ? 1.f : -1.f) + (rm < 28 ? 0.f : 1e3f)); }, V(-242, -78, -78), V(156, 78, 78), 1.1f); }
PIEZA(b_cojinetes) { Malla m; for (int i = -2; i <= 2; i++) m.une(mueve(aX(torno({ V2(30.1f, -9.4f), V2(32.1f, -9.4f), V2(32.1f, 9.4f), V2(30.1f, 9.4f) }, 96, true)), V(i * PM, 0, 0))); return m; }
// Biela en sus ejes: cabeza en el origen, pie en +y; el grueso, en x
PIEZA(b_biela) { return mallar([](V v) { V p(v.z, v.x, v.y); float r = std::hypot(p.x, p.z), rs = std::hypot(p.x, p.z - LB); float t = cl(p.z / LB); float w = mix(18, 12, t); float al = in(std::fabs(p.x) - w, std::max(std::fabs(p.y) - 9.2f, std::max(-p.z, p.z - LB)), 2); float rec = std::max(std::max(std::fabs(p.x) - w + 4.8f, 2.6f - std::fabs(p.y)), std::max(46 - p.z, p.z - 105)); al = re(al, rec, 1.6f); float d = un(al, in(r - 35.5f, std::fabs(p.y) - 9.9f, 1.4f), 8); d = un(d, in(rs - 18, std::fabs(p.y) - 9.9f, 1.4f), 7); float tb = in(std::fabs(std::fabs(p.x) - 32.5f) - 7.5f, std::max(std::fabs(p.y) - 9, std::fabs(p.z) - 21), 2.5f); d = un(d, tb, 3); d = re(d, r - 28, 0.7f); return re(d, rs - 11.6f, 0.7f); }, V(-12, -40, -44), V(12, 152, 44), 0.8f); }
PIEZA(b_bielaTor) { Malla m; for (float s : { -1.f, 1.f }) { m.une(tor(V(0, -20.5f, s * 32.5f), V(0, -1, 0), 8.5f)); m.une(mover(torno({ V2(0, 0), V2(4.2f, 0), V2(4.2f, 40), V2(3, 42), V2(0, 42) }, 20), [=](V p) { return V(p.x, p.z - 20, s * 32.5f - p.y); }, [](V n) { return V(n.x, n.z, -n.y); })); } return m; }
PIEZA(b_casquillos) { Malla m = aX(torno({ V2(26.1f, -9.6f), V2(28, -9.6f), V2(28, 9.6f), V2(26.1f, 9.6f) }, 96, true)); m.une(mueve(aX(torno({ V2(10.5f, -9.8f), V2(11.6f, -9.8f), V2(11.6f, 9.8f), V2(10.5f, 9.8f) }, 48, true)), V(0, LB, 0))); return m; }
// Pistón: bulón en el origen (paralelo a x), corona hacia +y
PIEZA(b_piston) { return mallar([](V p) { float r = std::hypot(p.x, p.z), y = p.y; float H = 32.6f; float d = in(r - 45.65f, std::max(y - H, -27 - y), 0.9f); float cu = in(r - 33, H - 3.2f - y, 6); d = re(d, cu, 2); // cámara en la corona
    auto rel = [&](float s, float R) { float a = IV * PI / 180; V o(19, H + 1.5f, s * 18.5f), u(0, std::cos(a), s * std::sin(a)); V w = V(std::fabs(p.x), y, p.z) - o; float h = dot(w, u); return std::max(len(w - u * h) - R, -h - 3.2f); }; d = re(d, std::min(rel(1, 19.6f), rel(-1, 17.8f)), 0.8f);
    for (float g : { 25.6f, 18.8f, 11.4f }) d = re(d, std::max(41.6f - r, std::fabs(y - g) - (g < 12 ? 1.7f : 0.95f)), 0.2f);
    if (y < 8) d = re(d, std::max(y - 5, 27 - std::fabs(p.x)), 3); // falda corta a los lados del bulón
    float inn = std::max(r - 40.2f, y - 22.5f); float bos = in(std::hypot(y, p.z) - 17.5f, std::fabs(std::fabs(p.x) - 21) - 9.5f, 2); d = re(d, std::max(inn, -bos), 2); d = un(d, std::max(bos, r - 43), 2); d = re(d, std::hypot(y, p.z) - 11.5f, 0.6f); { float an = std::atan2(p.x, p.z), k = PI / 8; an -= k * std::floor(an / k + 0.5f); if (y > 8 && y < 15) d = re(d, std::hypot(an * r, y - 11.4f) - 1.2f); }
    return std::max(d, -27 - y); }, V(-48, -29, -48), V(48, 38, 48), 0.65f); }
PIEZA(b_segmentos) { Malla m; for (float g : { 25.6f, 18.8f }) m.une(torno({ V2(42, g - 0.8f), V2(45.95f, g - 0.8f), V2(45.95f, g + 0.8f), V2(42, g + 0.8f) }, 120, true)); m.une(torno({ V2(42, 10), V2(45.95f, 10), V2(45.95f, 12.8f), V2(42, 12.8f) }, 120, true)); return enY(m, 1); }
PIEZA(b_bulon) { return aX(torno(redondea({ V2(6.4f, -31), V2(11.4f, -31), V2(11.4f, 31), V2(6.4f, 31) }, { 1, 0.8f, 0.8f, 1 }, true, 2), 56, true)); }
// ───── culata en ejes propios: x centrada en la bancada, y hacia fuera desde el cigüeñal, admisión arriba (+z)
static float culata(V p) {
  float ax = std::fabs(p.x), X = std::fabs(ax - PM), Y = p.y, z = p.z;
  static const std::vector<V2> f = redondea({ { DK, 88 }, { DK + 14, 97 }, { 262, 104 }, { 296, 98 }, { YL + 1, 98 }, { YL + 1, -98 }, { 296, -98 }, { 262, -104 }, { DK + 14, -97 }, { DK, -88 } }, { 2, 8, 16, 8, 0, 0, 8, 16, 8, 2 }, true, 5);
  float d = in(poli(f, V2(Y, z)), ax - 133, 6);
  float adm = in(caja2(V2(ax - PM, Y - 250), V2(43, 25), 13), std::fabs(z - 104) - 12, 2.5f); d = un(d, adm, 8); float esc = in(caja2(V2(ax - PM, Y - 246), V2(38, 26), 14), std::fabs(z + 102) - 11, 2.5f); d = un(d, esc, 8);
  { float xn = std::min(std::round(ax / 28.25f), 4.f) * 28.25f; float nv = in(std::fabs(ax - xn) - 2.8f, std::max(std::fabs(z) - 102, std::fabs(Y - 268) - 58), 1.5f); d = un(d, nv, 5); }
  d = un(d, in(caja2(V2(p.x, z), V2(136, 101), 12), std::fabs(Y - YL + 5) - 5.5f, 2), 5); // asiento de la tapa
  { V q(ax - 128, Y - 214, std::fabs(z) - 66); d = un(d, cilY(q, 13, 12, 2), 6); }
  // Galería de levas con sus sombreretes
  float gal = in(in(std::fabs(z) - 91, 294 - Y, 9), ax - 127, 6); float ap = std::min(std::fabs(ax - PM), std::min(std::fabs(ax - 121), std::fabs(ax) + 2)) - 8.5f; float bu = std::hypot(ax - PM, z) - 19.5f; d = re(d, std::max(gal, -std::min(ap, bu)), 3);
  float techo = DK + 12.4f - std::fabs(z) * 0.25f; d = re(d, in(std::hypot(ax - PM, z) - RB + 0.8f, std::max(Y - techo, DK - 8 - Y), 2), 1.2f); // cámara en tejadillo
  auto valv = [&](float s, float rs) { float a = IV * PI / 180; V o(19, 208, s * 18.5f), u(0, std::cos(a), s * std::sin(a)); V w = V(X, Y, z) - o; float h = dot(w, u), r = len(w - u * h); return std::min(std::max(r - rs - std::max(0.f, 3 - h) * 0.9f, std::fabs(h - 7) - 15), std::min(std::max(r - 6.6f, std::fabs(h - 45) - 50), std::max(r - 16.2f, std::max(61 - h, h - 160)))); }; d = re(d, std::min(valv(1, 15.8f), valv(-1, 13.8f)), 0.6f);
  // Conductos: dos por cilindro que se unen en la brida
  V q(X, Y, z); auto cad = [&](std::initializer_list<V> l, float r0, float r1) { float m = 1e3; const V* a = l.begin(); int n = (int)l.size() - 1, i = 0; for (const V* b = a + 1; b != l.end(); a = b, b++, i++) m = un(m, capsula2(q, *a, *b, mix(r0, r1, i / (float)n), mix(r0, r1, (i + 1) / (float)n)), 5); return m; };
  d = re(d, cad({ V(19, 214, 20.5f), V(18.5f, 232, 30), V(17, 246, 54), V(14.5f, 250, 84), V(13, 250, 124) }, 15, 16.5f), 1); d = re(d, cad({ V(19, 214, -20.5f), V(18.5f, 231, -29), V(16, 243, -50), V(12, 246, -78), V(9, 246, -122) }, 13.4f, 16), 1);
  { float ag = std::min(std::hypot(Y - 236, z * 0.8f) - 9, std::hypot(Y - 213.5f, std::fabs(z) - 58) - 6.8f); ag = std::max(ag, std::max(ax - 118, 16 - std::hypot(ax - PM, z))); ag = std::max(ag, std::max(21 - std::hypot(X - 19, (z - 30) * 0.9f), 20 - std::hypot(X - 19, (z + 30) * 0.9f))); d = re(d, ag, 2.5f); }
  float rb = std::hypot(ax - PM, z); d = re(d, std::max(rb - 13, 244 - Y), 0.6f); d = re(d, std::max(rb - 5.6f, Y - 250), 0.4f);
  d = re(d, std::max(std::hypot(Y - YL, std::fabs(z) - ZL) - 14.2f, ax - 150), 0.6f); { float x3 = std::round(ax / 113) * 113; d = re(d, std::max(std::hypot(ax - x3, std::fabs(z) - 66) - 9, 286 - Y), 0.6f); d = re(d, std::hypot(ax - x3, std::fabs(z) - 66) - 5.8f); }
  for (float s : { -1.f, 1.f }) { d = re(d, std::max(std::hypot(X - 32, Y - 250 - s * 14) - 3.6f, 96 - z), 0.3f); d = re(d, std::max(std::hypot(X - 28, Y - 246 - s * 15) - 3.6f, 94 + z), 0.3f); }
  return std::max(std::max(d, DK - Y), Y - YL); }
PIEZA(b_culata) { return mallar(culata, V(-146, 199, -118), V(138, 340, 118), 1.15f); }
PIEZA(b_sombreretes) { return mallar([](V p) { float ax = std::fabs(p.x), z = std::fabs(p.z) - ZL; float xs = ax < 28 ? 0.f : ax < 89 ? PM : 121.f; float d = std::max(std::hypot(p.y - YL, z) - 21, YL + 0.2f - p.y); d = un(d, in(caja2(V2(z, p.y - YL - 6), V2(29, 6), 2), -1e3f), 4); d = in(d, std::fabs(ax - xs) - 8, 1.2f); d = re(d, std::hypot(p.y - YL, z) - 14.2f); d = re(d, std::max(std::hypot(ax - xs, std::fabs(z) - 23) - 3.6f, -1e3f)); return std::max(d, YL + 0.2f - p.y); }, V(-132, YL - 1, -100), V(132, 362, 100), 1.0f); }
// ───── tapa de balancines: dos huecos rectangulares para las bobinas, como la pieza real
static float tapa(V p) { float ax = std::fabs(p.x), z = p.z, y = p.y; float des = std::max(0.f, y - 346) * 0.10f; float ext = caja2(V2(p.x, z), V2(130, 106), 15) + des; float cum = y - 393 + 0.0009f * z * z; float d = in(ext, cum, 8);
  d = un(d, in(caja2(V2(p.x, z), V2(134, 110), 17), std::fabs(y - 342) - 4, 1.5f), 4);
  // Relieves: faja central, marcos de los huecos y nervios verticales
  float faja = in(std::fabs(z + 30) - 3, std::max(y - 395.5f + 0.0009f * z * z, ax - 122), 1.5f); d = un(d, faja, 3); d = re(d, in(std::fabs(z - 52) - 2.2f, std::max(388.5f - y - 0.0f, ax - 118), 1), 1.5f);
  float ho = caja2(V2(ax - PM - 2, z - 4), V2(39, 31), 7); d = un(d, in(std::fabs(ho + 1) - 5, y - 395, 2), 4); d = re(d, in(ho + 4 - (y - 368) * 0.10f, 368 - y, 5), 2.5f);
  // Tornillos de borde con su rebaje
  float xt = ax < 56 ? 0.f : 114.f; float rt = std::hypot(ax - xt, std::fabs(z) - 96); d = re(d, in(rt - 15, 354 - y, 3), 2); d = un(d, in(rt - 11, std::fabs(y - 349) - 5, 1), 2); d = re(d, rt - 4.4f, 0.3f);
  // Hueco interior y tubos de bujía
  float hu = in(in(ext + 6, cum + 6, 6), 337 - y, 2); float rb = std::hypot(ax - PM, z); hu = std::max(hu, 19 - rb); hu = std::max(hu, -(in(ho - 2, 362 - y, 4))); hu = std::max(hu, 17 - rt); d = re(d, hu, 2); d = re(d, std::max(rb - 12.5f, y - 380), 0.6f); return std::max(d, YL - y); }
PIEZA(b_tapa) { return mallar(tapa, V(-138, 336, -114), V(138, 400, 114), 1.2f); }
PIEZA(b_tapaTor) { Malla m; for (float x : { -114.f, 0.f, 114.f }) for (float s : { -1.f, 1.f }) { m.une(tor(V(x, 354, s * 96), V(0, 1, 0), 7)); } return m; }
PIEZA(b_tapaAran) { Malla m; for (float x : { -114.f, 0.f, 114.f }) for (float s : { -1.f, 1.f }) m.une(mueve(enY(torno(redondea({ V2(4, 353.8f), V2(10.6f, 353.8f), V2(10.6f, 356), V2(4, 356) }, { 0, 0, 0.8f, 0 }, true, 2), 40, true), 1), V(x, 0, s * 96))); return m; }
// Bobina sobre bujía: capucha hexagonal con su pata y el conector
PIEZA(b_bobina) { return mallar([](V p) { float r = std::hypot(p.x, p.z); V2 q(p.x, p.z); float d = in(hexa(q, 19.5f), std::fabs(p.y - 380) - 7, 1.5f); d = un(d, in(r - 13.5f, std::fabs(p.y - 388) - 4, 1.5f), 1.5f); d = un(d, in(r - 12, std::fabs(p.y - 330) - 50, 1), 2); float pa = in(caja2(V2(p.x + 20, p.z + 3), V2(17, 8.5f), 7), std::fabs(p.y - 377) - 3.5f, 1); d = un(d, pa, 2); d = un(d, in(caja2(V2(p.x - 4, p.z - 21), V2(9, 9), 2), std::fabs(p.y - 379) - 6, 1), 2); return re(d, std::hypot(p.x + 29, p.z + 3) - 3.4f); }, V(-40, 276, -22), V(24, 394, 34), 0.8f); }
PIEZA(b_bobinaTor) { return tor(V(-29, 380.6f, -3), V(0, 1, 0), 6.5f); }
#define NUM(k) PIEZA(b_num##k) { const Letras& S = letras("n" #k); return mallar([&](V p) { return std::max(std::fabs(p.z) - 0.5f, S(p.x, p.y) * 0.95f); }, V(-12, -2, -1.2f), V(12, 20, 1.2f), 0.4f); }
NUM(1) NUM(2) NUM(3) NUM(4)
// ───── distribución
static Malla valvula(float R, float L) { return torno(redondea({ V2(0, -1.6f), V2(R - 0.4f, -1.6f), V2(R, -0.6f), V2(R - 1.8f, 1.8f), V2(R * 0.42f, 7.5f), V2(3.0f, 19), V2(3.0f, L - 9), V2(2.4f, L - 8.4f), V2(2.4f, L - 6.4f), V2(3.0f, L - 6), V2(3.0f, L - 0.4f), V2(2.6f, L), V2(0, L) }, { 0, 0.3f, 0, 1, 7, 6, 0, 0, 0, 0, 0, 0, 0 }, false, 6), 56); }
PIEZA(b_valvA) { return valvula(18, 118.6f); } PIEZA(b_valvE) { return valvula(16, 118.6f); }
PIEZA(b_muelleV) { Malla m = muelle(11.4f, 1.9f, 42, 7.0f, 12); m.une(muelle(7.6f, 1.3f, 40, 8.2f, 10)); return m; }
PIEZA(b_platillo) { return torno(redondea({ V2(3.2f, -3), V2(6, -3), V2(6.4f, 0), V2(14, 0), V2(14, 2.4f), V2(7, 3.8f), V2(3.2f, 3.8f) }, { 0, 0.5f, 1, 0.6f, 0.6f, 0.6f, 0 }, true, 3), 48); }
PIEZA(b_taque) { return torno(redondea({ V2(0, 118.8f), V2(4, 118.8f), V2(4, 119.2f), V2(13.6f, 119.2f), V2(13.6f, 101), V2(15.8f, 101), V2(15.8f, 122.6f), V2(15, 123.4f), V2(0, 123.4f) }, { 0, 0, 0, 1, 0, 0.3f, 0.5f, 0.4f, 0 }, false, 3), 56); }
PIEZA(b_guia) { return torno({ V2(3.1f, 33), V2(6.6f, 33), V2(6.6f, 78), V2(4.8f, 82), V2(3.1f, 82) }, 36, true); }
static float alza(float g) { const float F = 86, L = 9.5f; return std::fabs(g) < F ? L * 0.5f * (1 + std::cos(PI * g / F)) : 0; }
static std::vector<V2> leva(float nariz) { std::vector<V2> o; const int N = 180; for (int i = 0; i < N; i++) { float g = 360.f * i / N - 180, e = 0.25f; float h = 15 + alza(g), hp = (alza(g + e) - alza(g - e)) / (2 * e * PI / 180); float a = (nariz + g) * PI / 180; o.push_back(V2(std::cos(a), std::sin(a)) * h + V2(-std::sin(a), std::cos(a)) * hp); } return o; }
// s: bancada (+1 derecha); dir: rumbo del cigüeñal de leva hacia su válvula (0 = +y, 90 = +z); fase: grados de cigüeñal del máximo de alzada tras el PMS de encendido
static Malla arbol(float s, float dir, float fase) { Malla m; const float enc[4] = { 0, 360, 180, 540 }; float xb = -28.25f * s; for (int i = 0; i < 4; i++) { if ((i % 2 ? -1.f : 1.f) != s) continue; for (float t : { -1.f, 1.f }) m.une(mueve(aX(corona(leva(dir - (enc[i] + fase) / 2), 0, 7.2f, 0.5f)), V(XQ[i] + t * 19, 0, 0))); }
  auto cj = [&](float x, float h, float r) { m.une(mueve(aX(torno(redondea({ V2(0, -h), V2(r, -h), V2(r, h), V2(0, h) }, { 0, 0.5f, 0.5f, 0 }, false, 2), 56)), V(xb + x, 0, 0))); }; for (float x : { -121.f, -PM, 0.f, PM, 121.f }) cj(x, 8.4f, 14); cj(0, 136, 10.5f); { float xa = -176, l = (xb - 130 - xa) / 2; m.une(mueve(aX(torno({ V2(0, -l), V2(12, -l), V2(12, l), V2(0, l) }, 40)), V(xa + l, 0, 0))); } return m; }
PIEZA(b_levaDA) { return arbol(1, 180 + IV, 470); } PIEZA(b_levaDE) { return arbol(1, 180 - IV, 250); } PIEZA(b_levaIA) { return arbol(-1, -IV, 470); } PIEZA(b_levaIE) { return arbol(-1, IV, 250); }
static std::vector<V2> dentada(int z, float paso) { float R = z * paso / (2 * PI) - 0.7f; std::vector<V2> o; for (int i = 0; i < z; i++) for (int k = 0; k < 12; k++) { float a = 2 * PI * (i + k / 12.f) / z; float t = std::fabs(k / 12.f - 0.5f) * 2; float r = R - 3.1f * (1 - sst(0.28f, 0.62f, t)); o.push_back(V2(r * std::cos(a), r * std::sin(a))); } return o; }
PIEZA(b_polLeva) { Malla m = corona(dentada(48, 8), 50, 13, 0.6f); m.une(mallar([](V p) { float r = std::hypot(p.x, p.y); V q = rep(p, 5); float d = in(r - 50.6f, std::fabs(p.z) - 4.5f, 1); d = un(d, in(std::max(r - 50.6f, 43 - r), std::fabs(p.z) - 12, 1), 3); d = un(d, in(r - 17, std::fabs(p.z) - 12, 1.5f), 4); float ve = in(in(r - 41, 22 - r, 4), -(std::fabs(q.y) - 6), 4); d = re(d, ve, 1); return d; }, V(-52, -52, -14), V(52, 52, 14), 0.9f)); m.une(mueve(tornillo(11, false), V(0, 0, 12))); return aX(gira(m, 'x', 180)); }
PIEZA(b_polCig) { Malla m = corona(dentada(24, 8), 17, 14, 0.6f); m.une(mueve(torno(redondea({ V2(17, -1), V2(35, -1), V2(35, 1), V2(17, 1) }, { 0, 0.6f, 0.6f, 0 }, true, 2), 72, true), V(0, 0, -15))); return aX(m); }
// ───── tapas negras de la distribución
static float distL(V p, float s) { float Y = p.y * s, z = p.z; static const std::vector<V2> v = redondea({ { 212, 112 }, { 300, 128 }, { 372, 128 }, { 404, 104 }, { 404, -104 }, { 372, -128 }, { 300, -128 }, { 212, -112 } }, { 16, 40, 34, 34, 34, 34, 40, 16 }, true, 6); float g = poli(v, V2(Y, z)); float xa = s > 0 ? -166.f : -112.f; float x0 = -212; float d = in(g + std::max(0.f, -198 - p.x) * 0.25f, std::max(x0 - p.x, p.x - xa), 7);
  float rl = std::hypot(Y - YL, std::fabs(z) - ZL); d = un(d, in(rl - 27 - std::max(0.f, p.x + 224) * 0.35f, std::fabs(p.x + 214) - 12, 4), 5); d = re(d, in(rl - 12, p.x + 221, 2), 1.5f); d = un(d, in(std::max(rl - 58, 53 - rl), std::fabs(p.x + 211) - 4, 1.5f), 2.5f);
  { float zn = z - 13 * std::round(z / 13); float ne = in(std::fabs(zn) - 2.2f, std::max(std::max(g - 4.5f, Y - 250), std::max(-206 - p.x, p.x - xa + 4)), 1.2f); d = un(d, ne, 2); } d = un(d, in(g - 6, std::fabs(p.x - xa + 4) - 4, 1.5f), 2.5f);
  float hu = in(g + 4, std::max(x0 + 4 - p.x, p.x - xa - 20), 5); d = re(d, hu, 1.5f); return d; }
PIEZA(b_distD) { return mallar([](V p) { return distL(p, 1); }, V(-230, 200, -140), V(-160, 414, 140), 1.35f); }
PIEZA(b_distI) { return mallar([](V p) { return distL(p, -1); }, V(-230, -414, -140), V(-106, -200, 140), 1.35f); }
PIEZA(b_distC) { const Letras& S = letras("subaru"); return mallar([&](V p) { float ay = std::fabs(p.y); static const std::vector<V2> v = redondea({ { -40, 96 }, { 60, 100 }, { 150, 104 }, { 215, 104 }, { 215, -104 }, { 160, -108 }, { 90, -134 }, { -40, -134 } }, { 0, 20, 20, 6, 6, 24, 20, 0 }, true, 5); float g = poli(v, V2(ay, p.z)); float d = in(g, std::max(-205 - p.x, p.x + 143), 6); float r = std::hypot(p.y, p.z); d = un(d, in(std::max(r - 62, 50 - r), std::fabs(p.x + 206) - 6, 2), 4);
    { float zn = p.z - 26 * std::round(p.z / 26); d = un(d, in(std::fabs(zn) - 2.4f, std::max(std::max(g + 8, 74 - r), std::fabs(p.x + 205) - 3.4f), 1.2f), 2); } { float yn = ay - 164; d = un(d, in(std::fabs(yn) - 2.6f, std::max(g + 8, std::fabs(p.x + 205) - 3.6f), 1.2f), 2); }
    d = std::min(d, std::max(std::fabs(p.x + 206) - 1.8f, S((-p.y + 96) * 6.2f - 300 * 0, (p.z - 84) * 6.2f) / 6.2f) + 0 * (float)0); d = un(d, in(g - 5, std::fabs(p.x + 147) - 4, 1.5f), 2.5f); d = re(d, in(g + 4, std::max(-201 - p.x, p.x + 120), 4), 1.5f); return re(d, r - 40, 1); }, V(-216, -222, -142), V(-138, 222, 112), 1.35f); }
PIEZA(b_distTor) { Malla m; for (float s : { -1.f, 1.f }) { float xa = s > 0 ? -170.f : -116.f; for (V2 q : { V2(226, 118), V2(396, 116), V2(396, -116), V2(226, -118) }) m.une(tor(V(xa - 4, s * q.x, q.y), V(-1, 0, 0), 6)); for (V2 q : { V2(70, 104), V2(200, 108), V2(200, -110), V2(76, -136) }) m.une(tor(V(-151, s * q.x, q.y), V(-1, 0, 0), 6)); } return m; }
// ───── polea del cigüeñal, blanca y acanalada
PIEZA(b_polea) { std::vector<V2> o; std::vector<float> r; auto P = [&](float a, float b, float c) { o.push_back(V2(a, b)); r.push_back(c); }; P(17, 0, 0); P(46, 0, 2); P(50, 8, 2); P(66, 8, 1); P(68.5f, 6, 0.6f); P(68.5f, 3, 0.6f); P(64, 0, 0); for (int i = 0; i < 5; i++) { P(68, -2.4f - i * 4.2f, 0.4f); P(63.6f, -4.5f - i * 4.2f, 0.4f); } P(68.5f, -24, 0.6f); P(68.5f, -27, 0.8f); P(61, -27.5f, 2); P(48, -10, 8); P(26, -8, 4); P(25, -14, 1); P(17, -14, 0); return mueve(aX(torno(redondea(o, r, true, 3), 128)), V(-222, 0, 0)); }
PIEZA(b_poleaTor) { Malla m = mueve(aX(gira(tornillo(17, false), 'x', 180)), V(-236, 0, 0)); return m; }
