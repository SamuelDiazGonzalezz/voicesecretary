// Motor XU de aluminio: cuatro cilindros en línea, 16 válvulas, doble árbol de levas.
// Origen en el eje del cigüeñal; y a lo largo del cigüeñal (+y distribución, -y volante), x hacia el escape, z hacia arriba. mm.
#include "sdf.h"
static const float RB = 41.5f, RC = 42.97f, LB = 141.9f, PASO = 88, TAPA = 214, ZLEVA = 339; // en el coche el conjunto va escalado ×1,0241: diámetro 85, carrera 88
static const float IA = 11, IE = 12; // inclinación de válvulas
static inline float yCil(float y) { return (std::clamp(std::round(y / PASO + 0.5f), -1.f, 2.f) - 0.5f) * PASO; }
static inline float yApo(float y) { return std::clamp(std::round(y / PASO), -2.f, 2.f) * PASO; }
// ───── bloque
static float bloque(V p) {
  float yc = yCil(p.y), ya = yApo(p.y); V c(p.x, p.y - yc, p.z); float ay = std::fabs(p.y);
  // Pared de cilindros ondulada y falda del cárter
  float w = 62 + 5 * std::cos((p.y - yc) / PASO * 2 * PI); float cu = in(std::fabs(p.x) - w, std::fabs(p.z - 135) - 79, 5); static const std::vector<V2> f{ { -66, 104 }, { -106, 34 }, { -112, -62 }, { 112, -62 }, { 106, 34 }, { 66, 104 } }; float fa = poli(f, V2(p.x, p.z)); float d = un(cu, fa, 16); d = in(d, ay - 206, 4);
  d = un(d, caja(p - V(0, 0, 206), V(79, 210, 8), 3), 5); d = un(d, caja(p - V(0, 0, -53), V(126, 210, 9), 3), 6);
  // Nervios de los apoyos, raíl longitudinal y tacos
  float an = std::fabs(p.y - ya) - 4.5f; float nv = in(an, std::max(std::fabs(p.x) - 118 + std::max(p.z, 0.f) * 0.24f, std::fabs(p.z - 75) - 134), 2.5f); d = un(d, nv, 7);
  d = un(d, capsula(p, V(-88, -196, 72), V(-88, 196, 72), 15), 10); d = un(d, capsula(p, V(90, -200, 58), V(90, 200, 58), 13), 9); d = un(d, in(std::fabs(p.z - 120) - 3.5f, std::max(std::fabs(p.x) - 76, ay - 204), 2), 5);
  { V q(p.x, c.y, p.z - 158); d = un(d, cilX(q, 22, 74, 2.5f), 4); d = re(d, std::max(std::hypot(q.y, q.z) - 16.5f, 66 - std::fabs(q.x)), 1.2f); }
  for (float s : { -1.f, 1.f }) { V q(p.x - s * 104, std::fabs(p.y) - 152, p.z + 18); d = un(d, cilX(q, 17, 20, 2.5f), 7); d = re(d, cilX(q - V(s * 20, 0, 0), 7, 26), 1); }
  // Bridas de campana y de distribución
  { V2 q(p.x - 8, p.z - 18); float b = std::max(len(q) - 152, -62 - p.z); b = in(b, std::fabs(p.y + 210) - 9, 2.5f); float hu = std::max(len(q) - 128, std::max(std::fabs(p.x) - 70 + 0.f, p.z - 190) * -1); (void)hu; float bb = 1e3; for (int i = 0; i < 11; i++) { float a = (-20 + 22 * i) * PI / 180; bb = std::min(bb, len(q - V2(std::cos(a), std::sin(a)) * 142)); } b = un(b, in(bb - 13, std::fabs(p.y + 210) - 13, 2), 5); d = un(d, b, 10); d = re(d, std::max(bb - 5.5f, -170 - 0.f + p.y), 0.8f); }
  { static const std::vector<V2> v{ { -96, -62 }, { -96, 60 }, { -74, 214 }, { 74, 214 }, { 98, 60 }, { 98, -62 } }; float b = extr(poli(v, V2(p.x, p.z)) - 6, p.y - 208, 9, 2.5f); d = un(d, b, 6); d = re(d, std::max(poli(v, V2(p.x, p.z)) + 9, 203 - p.y), 2); }
  // Filtro de aceite y gradilla
  { V q = p - V(-104, -70, 22); q = rz(q, 0); d = un(d, cilX(q, 38, 26, 3), 8); }
  // Interior: cilindros, camisa de agua, cárter y bancadas
  d = re(d, std::max(std::hypot(c.x, c.y) - RB - 3.1f, 58 - p.z), 0.6f); d = re(d, std::max(std::hypot(c.x, c.y) - RB - 5.7f, TAPA - 7.2f - p.z), 0.4f); // alojamiento de la camisa, con su asiento
  float ra = std::hypot(c.x, c.y); float ag = std::max(std::fabs(ra - 54.5f) - 5.2f, std::fabs(p.z - 158) - 40); ag = std::max(ag, std::fabs(c.y) - 38); d = re(d, ag, 3);
  float cv = in(in(std::fabs(p.x) - (p.z > 0 ? 98 - p.z * 0.52f : 100), std::fabs(c.y) - 32, 10), std::max(p.z - 70, -80 - p.z), 8); d = re(d, cv, 4);
  d = re(d, std::max(std::hypot(p.x, p.z) - 29.6f, ay - 196), 0.8f); d = re(d, std::max(std::hypot(p.x, p.z) - 46, ay - 250), 0.8f + 1e-3f * 0) ; return d;
}
PIEZA(e_bloque) { return mallar([](V p) { float yc = yCil(p.y), ya = yApo(p.y); (void)yc; float d = bloque(p); float ban = std::max(std::hypot(p.x, p.z) - 46, std::fabs(p.y - ya) - 11.5f); ban = std::max(ban, 29.6f - std::hypot(p.x, p.z)); if (std::fabs(p.y) < 200) d = std::min(d, ban); float per = std::hypot(std::fabs(p.x) - 62, std::fabs(p.y - ya)) - 5.5f; d = std::max(d, -std::max(per, 150 - p.z)); return std::max(d, std::max(-62 - p.z, p.z - TAPA + 0.5f)); }, V(-170, -232, -72), V(182, 228, 222), 1.3f); }
PIEZA(e_camisas) { Malla m; for (int i = 0; i < 4; i++) m.une(mueve(torno({ V2(RB, TAPA - 0.2f), V2(RB, 60), V2(RB + 3, 60), V2(RB + 3, TAPA - 7), V2(RB + 5.5f, TAPA - 7), V2(RB + 5.5f, TAPA - 0.2f) }, 160, true), V(0, (i - 1.5f) * PASO, 0))); return m; }
// Los mismos cilindros del revés: en el reparto de temperatura la sección pinta también el gas que los llena
PIEZA(e_gasCil) { Malla m = _f_e_camisas(); for (size_t i = 0; i < m.idx.size(); i += 3) std::swap(m.idx[i + 1], m.idx[i + 2]); for (auto& n : m.nrm) n = -n; return m; }
// ───── culata
static float culata(V p) {
  float yc = yCil(p.y), ya = yApo(p.y); float y = std::fabs(p.y - yc), ay = std::fabs(p.y); V q(p.x, y, p.z);
  float d = caja(p - V(-1, 0, 276.5f), V(88, 210, 62.5f), 5); // cuerpo
  d = un(d, caja(p - V(0, 0, 221), V(82, 210, 7), 2.5f), 4);
  // Conductos por fuera: admisión con brida inclinada, escape con brida plana
  float adm = extr(caja2(V2(p.y - yc, (p.z - 284) * 0.94f), V2(36, 24), 12), p.x + 92, 13, 3); d = un(d, adm, 7); float esc = extr(caja2(V2(p.y - yc, p.z - 255), V2(38, 24), 14), p.x - 90, 9, 2.5f); d = un(d, esc, 6);
  float nv = in(std::fabs(p.y - ya) - 4, std::max(std::fabs(p.x) - 97, std::fabs(p.z - 278) - 58), 2); d = un(d, nv, 5);
  // Galería de levas abierta por arriba, con apoyos en cada extremo de cilindro
  float gal = in(in(std::fabs(p.x) - 77, 287 - p.z, 6), ay - 202, 5); float apo = std::min(std::fabs(p.y - yc) - 8, std::fabs(p.y - ya) - 7); float torre = std::hypot(p.x, y) - 18; float la = in(-apo * -1, -torre * -1); (void)la; float hue = std::max(gal, -std::min(torre, std::max(apo, std::fabs(std::fabs(p.x) - 43) - 24))); d = re(d, hue, 3);
  // Guías, asientos, cámaras en tejadillo
  float techo = TAPA + 9.6f - std::fabs(p.x) * 0.20f; float cam = std::max(std::max(std::hypot(p.x, y) - RB + 1, p.z - techo), TAPA - 6 - p.z); d = re(d, cam, 1.5f);
  auto eje = [&](float x0, float y0, float inc, float s) { float a = inc * PI / 180; V o(x0, y0, 218.5f), u(s * std::sin(a), 0, std::cos(a)); V w = q - o; float h = dot(w, u); return V2(len(w - u * h), h); };
  V2 vi = eje(-19, 18.5f, IA, -1), ve = eje(18.5f, 17, IE, 1);
  auto valv = [&](V2 v, float rs) { float g = std::max(v.x - rs - std::max(0.f, 3 - v.y) * 0.9f, std::fabs(v.y - 6) - 14); float gu = std::max(v.x - 6.2f, std::fabs(v.y - 45) - 50); float mu = std::max(v.x - 15.8f, std::max(64 - v.y, v.y - 140)); return std::min(g, std::min(gu, mu)); };
  d = re(d, std::min(valv(vi, 14.4f), valv(ve, 12.2f)), 0.6f);
  // Conductos
  auto cad = [&](std::initializer_list<V> l, float r0, float r1) { float m = 1e3; const V* a = l.begin(); int n = (int)l.size() - 1, i = 0; for (const V* b = a + 1; b != l.end(); a = b, b++, i++) m = un(m, capsula2(q, *a, *b, mix(r0, r1, i / (float)n), mix(r0, r1, (i + 1) / (float)n)), 5); return m; };
  d = re(d, cad({ V(-20.5f, 18.5f, 224), V(-27, 18.5f, 243), V(-47, 18.5f, 262), V(-74, 17.5f, 277), V(-120, 16.5f, 296) }, 14, 14.5f), 1); d = re(d, cad({ V(19.5f, 17, 224), V(25, 16.5f, 240), V(45, 14, 251), V(72, 11, 255), V(120, 9, 255) }, 12, 15), 1);
  // Agua alrededor de las cámaras
  float ag = std::min(std::hypot(p.x * 0.7f, p.z - 246) - 8.5f, std::min(std::hypot(p.x - 63, p.z - 232) - 7.5f, std::hypot(p.x + 64, p.z - 240) - 7)); ag = std::max(ag, std::max(ay - 196, 12.5f - std::hypot(p.x, y))); ag = std::max(ag, std::max(20.5f - std::hypot(p.x + 27, y - 18.5f), 18.5f - std::hypot(p.x - 25, y - 16.5f))); d = re(d, ag, 2.5f);
  // Bujía e inyector
  float rr = std::hypot(p.x, y); d = re(d, std::max(rr - 12.4f, 256 - p.z), 0.6f); d = re(d, std::max(rr - 5.4f, p.z - 258), 0.4f);
  // Alojamientos de los árboles y tornillos de culata
  d = re(d, std::max(std::hypot(p.x + 42.5f, p.z - ZLEVA) - 13.2f, ay - 260), 0.6f); d = re(d, std::max(std::hypot(p.x - 44.1f, p.z - ZLEVA) - 13.2f, ay - 260), 0.6f); d = re(d, std::max(std::hypot(std::fabs(p.x) - 62, p.y - ya) - 8.5f, 290 - p.z), 0.6f); return d;
}
PIEZA(e_culata) { return mallar(culata, V(-114, -218, 208), V(108, 218, 345), 1.1f); }
PIEZA(e_carter) { return mallar([](V p) { static const std::vector<V2> v{ { -122, -62 }, { -122, -78 }, { -104, -104 }, { -40, -122 }, { 60, -122 }, { 108, -104 }, { 122, -78 }, { 122, -62 } }; float g = poli(v, V2(p.x, p.z)); float d = in(g, std::fabs(p.y) - 208, 9); d = un(d, caja(p - V(0, 0, -68), V(129, 213, 6), 3), 4); float y4 = p.y - 34 * std::round(p.y / 34); d = un(d, std::max(std::fabs(y4) - 2.6f, std::max(g - 5, std::fabs(p.y) - 200)), 3); d = std::max(d, p.z + 62); { static const std::vector<V2> vi{ { -116, -20 }, { -116, -78 }, { -100, -99 }, { -39, -116 }, { 59, -116 }, { 104, -99 }, { 116, -78 }, { 116, -20 } }; d = re(d, in(poli(vi, V2(p.x, p.z)), std::fabs(p.y) - 201, 8), 2); } for (float y : { -140.f, 0.f, 140.f }) { V q = p - V(-104, y, -88); q = ry(q, 0); d = un(d, cilX(q, 15, 20, 2), 5); d = re(d, cilX(q - V(-14, 0, 0), 9, 14), 0.8f); } return d; }, V(-140, -220, -130), V(136, 220, -58), 1.9f); }
// ───── tren alternativo
static float ciguenal(V p) {
  float ay = std::fabs(p.y); float yc = yCil(p.y), ya = yApo(p.y); float s = (std::fabs(yc) > 100) ? 1.f : -1.f; // 1 y 4 arriba, 2 y 3 abajo
  float r = std::hypot(p.x, p.z), rm = std::hypot(p.x, p.z - s * RC); float d = in(r - 24, std::fabs(p.y - ya) - 13, 0.8f); d = std::min(d, in(rm - 23, std::fabs(p.y - yc) - 13, 0.8f));
  float cy = std::fabs(p.y - yc) - 21; // brazo entre muñequilla y apoyo
  float h = cl(p.z * s / RC); V2 k(p.x, p.z - s * RC * h); float br = len(k) - mix(36, 30.5f, h); float a = std::atan2(std::fabs(p.x), -p.z * s) * 180 / PI; float con = std::max(r - 67, (a - 62) * r * 0.0165f); con = std::max(con, -(p.z * s + 0) + -70.f); float web = un(br, con, 14); float bis = std::max(0.f, r - 58) * 0.18f; web = in(web, std::fabs(cy) - 7.6f + bis, 2.4f); d = un(d, web, 3.2f);
  if (ay > 170) { d = std::min(d, in(r - 24, std::max(168 - ay, p.y > 0 ? p.y - 214 : -p.y - 212), 1)); if (p.y > 0) { d = std::min(d, in(r - 17, std::max(200 - p.y, p.y - 262), 1.5f)); d = std::min(d, in(r - 32 - 1.8f * std::cos(std::atan2(p.x, p.z) * 24), std::fabs(p.y - 222) - 6, 0.6f)); } else { d = std::min(d, in(r - 41, std::fabs(p.y + 206) - 7, 1.5f)); for (int i = 0; i < 8; i++) { float an = i * PI / 4; d = std::max(d, -std::max(std::hypot(p.x - 29 * std::cos(an), p.z - 29 * std::sin(an)) - 4.6f, p.y + 198)); } d = std::max(d, -std::max(r - 13, p.y + 196)); } }
  d = std::max(d, -(std::max(std::hypot(p.x, p.y - ya) - 3, -1e3f)) * (r > 20 && r < 40 && std::fabs(p.y - ya) < 12 ? 1.f : -1e3f) + (r > 20 && r < 40 && std::fabs(p.y - ya) < 12 ? 0.f : -2e6f)); return d;
}
PIEZA(e_ciguenal) { return mallar(ciguenal, V(-86, -222, -86), V(86, 268, 86), 1.25f); }
PIEZA(e_biela) { return mallar([](V p) { float r = std::hypot(p.x, p.z), rs = std::hypot(p.x, p.z - LB); float t = cl(p.z / LB); float w = mix(17, 10.5f, t); float al = in(std::fabs(p.x) - w, std::max(std::fabs(p.y) - 9.6f, std::max(-p.z, p.z - LB)), 2); al = re(al, in(std::fabs(p.x) - w + 4.6f, std::max(5 - std::fabs(p.y - (p.y > 0 ? 7.4f : -7.4f)) - 0.1f, std::max(43 - p.z, p.z - 124)), 1.6f) * 1.f + 0, 0) ; float rec = std::max(std::max(std::fabs(p.x) - w + 4.8f, 2.7f - std::fabs(p.y)), std::max(42 - p.z, p.z - 126)); al = re(al, rec, 1.6f); float d = un(al, in(r - 34, std::fabs(p.y) - 11, 1.4f), 7); d = un(d, in(rs - 16.5f, std::fabs(p.y) - 10.5f, 1.4f), 6); float tb = in(std::fabs(std::fabs(p.x) - 30) - 7.5f, std::max(std::fabs(p.y) - 9.5f, std::fabs(p.z) - 19), 2.5f); d = un(d, tb, 3); d = re(d, r - 23.1f, 0.7f); d = re(d, rs - 10.6f, 0.7f); d = std::max(d, -std::max(std::fabs(p.z) - 0.35f, -1e3f)); return d; }, V(-42, -14, -38), V(42, 14, 168), 0.95f); }
PIEZA(e_bielaTor) { Malla m; for (float s : { -1.f, 1.f }) { Malla t = tornillo(8.5f, false, false); m.une(mueve(gira(t, 'x', 180), V(s * 30, 0, -18.5f))); m.une(mueve(torno({ V2(4.2f, 0), V2(4.2f, 40), V2(3, 42), V2(0, 42) }, 20), V(s * 30, 0, -20))); } return m; }
PIEZA(e_piston) { return mallar([](V p) { float r = std::hypot(p.x, p.y); float z = p.z; float H = 29.1f; // eje del bulón en z=0
    float sup = H + 2.6f * sst(41, 12, std::fabs(p.x)) - 0.4f; float d = in(r - 41.2f, std::max(z - sup, -24 - z), 0.8f); float cu = (len(V(p.x * 0.85f, p.y, z - 62)) - 34.5f) * 0.95f; d = re(d, cu, 1.5f); auto rel = [&](float x0, float y0, float inc, float R) { float a = inc * PI / 180; V o(x0, y0, 27.9f), u(std::sin(a), 0, std::cos(a)); V w = V(p.x, std::fabs(p.y), z) - o; float h = dot(w, u); return std::max(len(w - u * h) - R, -h); }; d = re(d, std::min(rel(-19, 18.5f, -IA, 18), rel(18.5f, 17, IE, 15.6f)), 0.7f);
    for (float g : { 21.5f, 14.8f, 8.f }) d = re(d, std::max(37.4f - r, std::fabs(z - g) - (g < 9 ? 1.6f : 0.9f)), 0.2f);
    float fal = std::max(std::fabs(p.y) - 24 + std::max(0.f, -z) * 0.12f, 4.5f - z - 1e-3f); float ab = std::max(4 - 0.f + z, 0.f); (void)ab; float hu = std::max(std::max(std::fabs(p.y) - 1e3f, z - 3.2f), 0.f); (void)hu; if (z < 6) { float lat = std::max(z - 4, 25 - std::fabs(p.y)); d = re(d, lat, 2.5f); } (void)fal;
    float inn = in(std::max(r - 36.2f, z - 20.5f), -1e3f); inn = std::max(inn, std::fabs(p.y) - 1e3f); float bos = std::max(in(std::hypot(p.x, z) - 16.5f, std::fabs(std::fabs(p.y) - 20) - 9, 2), -1e3f); float in2 = std::max(inn, -bos); d = re(d, in2, 2); d = un(d, std::max(bos, r - 39), 2); d = re(d, std::hypot(p.x, z) - 10.6f, 0.6f); return std::max(d, std::max(z - sup, -24 - z)); }, V(-43, -43, -26), V(43, 43, 36), 0.62f); }
PIEZA(e_segmentos) { Malla m; for (float g : { 21.5f, 14.8f }) m.une(torno({ V2(38, g - 0.75f), V2(41.45f, g - 0.75f), V2(41.45f, g + 0.75f), V2(38, g + 0.75f) }, 96, true)); m.une(torno({ V2(38, 6.7f), V2(41.45f, 6.7f), V2(41.45f, 9.3f), V2(38, 9.3f) }, 96, true)); return m; }
PIEZA(e_bulon) { return aY(torno({ V2(6.2f, -28), V2(10.4f, -28), V2(10.4f, 28), V2(6.2f, 28) }, 48, true)); }
// ───── distribución. Válvulas a lo largo de +Z con el asiento en 0
static Malla valvula(float R, float L) { return torno(redondea({ V2(0, -1.5f), V2(R - 0.4f, -1.5f), V2(R, -0.6f), V2(R - 1.6f, 1.6f), V2(R * 0.42f, 7), V2(3.0f, 17), V2(3.0f, L - 9), V2(2.4f, L - 8.4f), V2(2.4f, L - 6.4f), V2(3.0f, L - 6), V2(3.0f, L - 0.4f), V2(2.6f, L), V2(0, L) }, { 0, 0.3f, 0, 1, 7, 6, 0, 0, 0, 0, 0, 0, 0 }, false, 6), 56); }
PIEZA(e_valvA) { return valvula(16.4f, 104); } PIEZA(e_valvE) { return valvula(14, 104); }
PIEZA(e_muelleV) { Malla m = muelle(10.6f, 1.75f, 36, 6.6f, 12); m.une(muelle(7.2f, 1.2f, 34, 7.6f, 10)); return m; }
PIEZA(e_platillo) { return torno(redondea({ V2(3.2f, -3), V2(6, -3), V2(6.4f, 0), V2(13, 0), V2(13, 2.4f), V2(7, 3.6f), V2(3.2f, 3.6f) }, { 0, 0.5f, 1, 0.6f, 0.6f, 0.6f, 0 }, true, 3), 48); }
PIEZA(e_taque) { return torno(redondea({ V2(0, 104.4f), V2(4, 104.4f), V2(4, 105), V2(12.8f, 105), V2(12.8f, 90), V2(15, 90), V2(15, 107.6f), V2(14.2f, 108.2f), V2(0, 108.2f) }, { 0, 0, 0, 1, 0, 0.3f, 0.5f, 0.4f, 0 }, false, 3), 56); }
PIEZA(e_guia) { return torno({ V2(3.1f, 30), V2(6.2f, 30), V2(6.2f, 72), V2(4.6f, 76), V2(3.1f, 76) }, 36, true); }
static float alza(float g) { const float F = 86, L = 10; return std::fabs(g) < F ? L * 0.5f * (1 + std::cos(PI * g / F)) : 0; }
static std::vector<V2> leva(float nariz) { std::vector<V2> o; const int N = 180; for (int i = 0; i < N; i++) { float g = 360.f * i / N - 180, e = 0.25f; float h = 15 + alza(g), hp = (alza(g + e) - alza(g - e)) / (2 * e * PI / 180); float a = (nariz + g) * PI / 180; o.push_back(V2(std::cos(a), std::sin(a)) * h + V2(-std::sin(a), std::cos(a)) * hp); } return o; }
// Árbol en ejes del motor. inc: inclinación de la válvula con signo; fase: grados de cigüeñal del máximo de alzada respecto al PMS de encendido
static Malla arbol(float inc, float fase, float yv) {
  Malla m; const float enc[4] = { 0, 540, 180, 360 }; // cilindros 1..4 desde +y: orden 1-3-4-2
  auto alY = [&](Malla k) { return mover(std::move(k), [](V p) { return V(p.y, p.z, p.x); }, [](V n) { return V(n.y, n.z, n.x); }); }; // plano (z, x) local → ángulo medido de +z hacia +x, como RY
  for (int i = 0; i < 4; i++) { float yc = (1.5f - i) * PASO; float d0 = 180 + inc; /* dirección cigüeñal→válvula: hacia abajo por el eje */ float n = d0 + (enc[i] + fase) / 2; /* el cigüeñal gira hacia delante, como las ruedas (−y) */ for (float s : { -1.f, 1.f }) m.une(mueve(alY(corona(leva(n), 0, 6.2f, 0.5f)), V(0, yc + s * yv, 0))); m.une(mueve(alY(torno(redondea({ V2(0, -7.4f), V2(13, -7.4f), V2(13, 7.4f), V2(0, 7.4f) }, { 0, 0.5f, 0.5f, 0 }, false, 2), 48)), V(0, yc, 0))); }
  m.une(alY(torno({ V2(0, -204), V2(9.5f, -204), V2(9.5f, 236), V2(0, 236) }, 40))); m.une(mueve(alY(torno({ V2(0, -6), V2(16, -6), V2(16, 6), V2(0, 6) }, 48)), V(0, -196, 0))); m.une(mueve(alY(torno({ V2(0, -6), V2(16, -6), V2(16, 6), V2(0, 6) }, 48)), V(0, 194, 0))); return m; }
PIEZA(e_levaA) { return arbol(-IA, 470, 18.5f); } PIEZA(e_levaE) { return arbol(IE, 250, 17); }
// ───── encendido e inyección
// Bujía en dos mallas: cuerpo metálico roscado con electrodos y aislador cerámico. z=0 en la cara de la rosca
static float cilz(V p, float r, float a, float b) { float q = std::hypot(p.x, p.y) - r, z = std::fabs(p.z - (a + b) / 2) - (b - a) / 2; return std::min(std::max(q, z), 0.f) + std::hypot(std::max(q, 0.f), std::max(z, 0.f)); }
static float segm(V p, V a, V b, float r) { V d = b - a; float t = cl(dot(p - a, d) / dot(d, d)); return len(p - a - d * t) - r; }
PIEZA(e_bujia) { return mallar([](V p) { float r = std::hypot(p.x, p.y), an = std::atan2(p.y, p.x); float h = p.z / 1.0f - an / (2 * PI); h -= std::floor(h); float d = std::max(cilz(p, 4.72f, 0, 17.4f), -1e3f); float ro = std::max((r - (4.62f + 0.62f * (1 - std::fabs(2 * h - 1)))) * 0.62f, std::max(0.9f - p.z, p.z - 16.2f)); d = std::min(d, ro); d = un(d, std::max(r - mix(5, 8.6f, cl((p.z - 17) / 2.2f)), std::max(17 - p.z, p.z - 19.2f)) * 0.7f, 0.3f); float hx = std::max(std::fabs(p.x), std::max(std::fabs(0.5f * p.x + 0.8660254f * p.y), std::fabs(0.5f * p.x - 0.8660254f * p.y))) - 8; hx = std::max(hx, (r + std::fabs(p.z - 23.6f) * 0.55f - 10.6f) * 0.85f); d = un(d, std::max(hx, std::fabs(p.z - 23.6f) - 4.4f), 0.3f); d = un(d, cilz(p, 7.4f, 27.6f, 30.2f) - 0.2f, 0.4f); d = re(d, std::max(r - 3.7f, p.z - 8)); d = re(d, std::max(r - 6.3f, 29 - p.z)); d = std::min(d, cilz(p, 1.15f, -2.3f, 6)); d = std::min(d, cilz(p, 0.6f, -3.0f, 0)); float m = segm(p, V(4.2f, 0, 0.6f), V(4.2f, 0, -2.9f), 0.f), k = segm(p, V(4.2f, 0, -2.9f), V(3.2f, 0, -4.3f), 0.f), q = segm(p, V(3.2f, 0, -4.3f), V(-0.9f, 0, -4.3f), 0.f); float c = std::min(m, std::min(k, q)); d = un(d, std::max(c - 0.95f, std::fabs(p.y) - 1.35f) , 0.25f); return d; }, V(-11, -11, -6.5f), V(11, 11, 32), 0.2f); }
PIEZA(e_bujiaCer) { return mallar([](V p) { float r = std::hypot(p.x, p.y); float d = std::max((r - mix(2.05f, 3.3f, cl((p.z + 1.4f) / 9))) * 0.97f, std::max(-1.4f - p.z, p.z - 9)); float a = std::max(r - (5.9f + 0.45f * cl(0.5f + 1.2f * std::sin((p.z - 33) * 1.7f)) * (p.z > 32 && p.z < 45 ? 1.f : 0.f)), std::max(28.5f - p.z, p.z - 47)) * 0.8f; d = std::min(d, a); d = std::min(d, cilz(p, 3.2f, 46, 52) - 0.3f); d = re(d, std::max(r - 1.05f, p.z - 5)); return d; }, V(-8, -8, -3), V(8, 8, 54), 0.25f); }
PIEZA(e_bobina) { return mallar([](V p) { float r = std::hypot(p.x, p.y); float d = std::max(r - 11, std::fabs(p.z - 30) - 32); d = un(d, caja(p - V(0, 0, 72), V(17, 17, 11), 4), 4); d = un(d, caja(p - V(-20, 0, 74), V(12, 9, 7), 2), 2); d = un(d, caja(p - V(4, 19, 66), V(8, 8, 3), 2), 2); return d; }, V(-36, -22, -6), V(22, 32, 88), 1.0f); }
// ───── volante motor como el de la foto: corona dentada y ventanas de aligerado
PIEZA(e_volante) { Malla m = aY(engranaje(128, 2.03f, 10, 118, 0, 0.6f)); m.une(mallar([](V p) { float r = std::hypot(p.x, p.z), a = std::atan2(p.x, p.z); float d = in(r - 119, std::fabs(p.y) - 4.5f, 1); d = un(d, in(r - 48, std::fabs(p.y - 1) - 7, 1.5f), 4); d = un(d, in(std::fabs(r - 92) - 5, std::fabs(p.y) - 7, 1.5f), 2); auto rj = [&](int n, float R, float w, float h, float f) { float k = 2 * PI / n; float b = a - f; b -= k * std::floor(b / k + 0.5f); return caja2(V2(b * r, r - R), V2(w, h), 1.5f); }; d = re(d, rj(36, 109, 4.4f, 5.5f, 0), 0.6f); d = re(d, rj(18, 74, 7, 6, 0.1f), 0.6f); V q = rep(V(p.x, p.z, p.y), 8); d = re(d, std::hypot(q.x - 29, q.y) - 4.8f, 0.5f); d = re(d, r - 14, 1); return d; }, V(-122, -12, -122), V(122, 12, 122), 1.3f)); return m; }
PIEZA(e_volanteTor) { Malla m; for (int i = 0; i < 8; i++) { float a = i * PI / 4; m.une(mover(tornillo(8, true), [=](V p) { return V(29 * std::cos(a) + p.x, -6 - p.z, 29 * std::sin(a) + p.y); }, [](V n) { return V(n.x, -n.z, n.y); })); } return m; }
// ───── tapa de distribución redonda, polea y alternador
PIEZA(e_polea) { return aY(torno(redondea({ V2(17, -14), V2(62, -14), V2(62, -9), V2(58, -6), V2(62, -3), V2(58, 0), V2(62, 3), V2(58, 6), V2(62, 9), V2(62, 14), V2(54, 14), V2(50, 2), V2(30, 2), V2(28, 12), V2(17, 12) }, { 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 1, 3, 3, 1, 0 }, true, 3), 96)); }
PIEZA(e_alternador) { return mallar([](V p) { float r = std::hypot(p.x, p.z), a = std::atan2(p.x, p.z); float d = in(r - 58, std::fabs(p.y) - 42, 10); d = un(d, in(r - 62, std::fabs(p.y) - 12, 2), 3); float k = 2 * PI / 20; float b = a - k * std::floor(a / k + 0.5f); d = re(d, std::max(std::max(std::fabs(b * r) - 4.5f, 26 - std::fabs(p.y)), std::max(30 - r, -1e3f)), 1); d = un(d, in(r - 17, std::fabs(p.y - 50) - 16, 2), 3); d = un(d, in(r - 30, std::fabs(p.y - 62) - 9, 1.5f), 2); for (float s : { -1.f, 1.f }) d = un(d, cilY(V(p.x - s * 70, p.y, p.z), 13, 14, 2), 8); return d; }, V(-88, -48, -66), V(88, 76, 66), 1.4f); }
PIEZA(e_arranque) { return mallar([](V p) { float r = std::hypot(p.x, p.z); float d = in(r - 37, std::fabs(p.y) - 62, 5); d = un(d, in(std::hypot(p.x, p.z - 52) - 22, std::fabs(p.y - 4) - 42, 4), 6); d = un(d, in(r - 48, std::fabs(p.y + 70) - 11, 4), 6); d = un(d, in(r - 14, std::fabs(p.y + 92) - 16, 1.5f), 3); return d; }, V(-54, -114, -54), V(54, 72, 80), 1.6f); }
// ───── placa azul sobre la tapa, mazos de cables y latiguillos trenzados
struct Mazo { std::vector<std::vector<V>> c; std::vector<float> r; };
