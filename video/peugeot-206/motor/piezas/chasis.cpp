// Monocasco desnudo del 206: frontal con pasos de rueda, torretas, largueros y marco, como en la foto del casco preparado. Ejes del coche, mm.
#include "cuerpo.h"
static inline float hp(float a, float b) { return std::hypot(a, b); }
static inline V A(V p) { return V(p.x, std::fabs(p.y), p.z); }
static const V TOP(5, 529, 771), EJE_(-0.1527f, 0.1974f, -0.9684f); // rótula superior del amortiguador y eje de la columna (hacia abajo)
static const float XR = 0, ZR = 305;
static float lin(float x, std::initializer_list<V2> l) { const V2* a = l.begin(); if (x <= a->x) return a->y; for (const V2* b = a + 1; b != l.end(); a = b, b++) if (x <= b->x) return mix(a->y, b->y, (x - a->x) / (b->x - a->x)); return a->y; }
// volumen macizo del paso de rueda con su torreta (la chapa es su cáscara)
static float pasoT(V q) { float rr = hp(q.x - XR, q.z - ZR); float w = in(rr - 352, 498 - q.y, 46); V d = q - TOP; float h = dot(d, EJE_); float r = len(d - EJE_ * h); float t = in(r - mix(92, 118, cl(h / 210)), std::max(-14 - h, h - 330), 12); return un(w, t, 60); }
static float railX(float x) { return lin(x, { { -650, 470 }, { -560, 522 }, { -420, 588 }, { -240, 630 }, { 0, 652 }, { 270, 664 } }); } static float railZ(float x) { return lin(x, { { -650, 560 }, { -560, 604 }, { -420, 656 }, { -240, 712 }, { 0, 768 }, { 270, 822 } }); }
static float frenteS(V p) { V q = A(p); float pt = pasoT(q);
  float ch = in(std::fabs(pt) * 0.9f - 2.6f, std::max(q.y - 735, 172 - q.z), 0.8f); ch = std::max(ch, std::max(q.x - 262, -372 - q.x)); { float bx = hp(q.x - XR, q.z - ZR); if (q.z < ZR) ch = std::max(ch, std::fabs(q.x) - 352); (void)bx; }
  // Boca de la torreta y sus tres tornillos
  { V d = q - TOP; float h = dot(d, EJE_), r = len(d - EJE_ * h); ch = un(ch, in(std::fabs(r - 58) - 30, std::fabs(h + 14) - 3.2f, 1), 3); ch = re(ch, std::max(r - 32, std::fabs(h + 14) - 20), 1); }
  // Raíl superior, cajón que recorre la aleta desde el parabrisas hasta el faro
  float ry = railX(q.x), rz = railZ(q.x); float ra = in(caja2(V2(q.y - ry, q.z - rz), V2(17, 24), 5), std::max(-655 - q.x, q.x - 268), 2); float al = in(in(std::fabs(q.y - (ry - 14)) * 0.86f - 2.6f, std::max(q.z - rz, 392 - q.z), 1), std::max(-pt, std::max(-560 - q.x, q.x - 262)), 1); al = std::max(al, -(caja2(V2(q.x + 470, q.z - 520), V2(52, 46), 18))); float d = un(ch, al, 5); d = un(d, ra, 7);
  // Techo del paso hasta el raíl
  { float zt = pasoT(V(q.x, q.y, q.z)); (void)zt; }
  // Larguero inferior: recto bajo el motor y curvado hacia el piso al llegar al mamparo
  { float yl = lin(q.x, { { -650, 470 }, { -100, 470 }, { 120, 462 }, { 290, 448 } }), zl = lin(q.x, { { -650, 420 }, { -330, 420 }, { -120, 402 }, { 60, 350 }, { 200, 282 }, { 290, 250 } }); float ll = in(caja2(V2(q.y - yl, (q.z - zl) * 0.90f), V2(27, 42), 6), std::max(-668 - q.x, q.x - 288), 2); d = un(d, ll, 9); }
  // Marco delantero: pies verticales, travesaño bajo y repisas de los faros
  float pie = caja(q - V(-664, 468, 396), V(23, 29, 176), 5); float tr = caja(V(q.x + 664, p.y, q.z - 226), V(22, 470, 17), 5); float rep_ = in(in(std::fabs(q.z - 566 + (q.x + 600) * -0.12f) - 1.8f, std::fabs(q.x + 566) - 98, 1), std::max(456 - q.y, q.y - railX(q.x) - 4), 1); d = un(d, un(pie, tr, 8), 7); d = un(d, rep_, 5);
  { V c(q.x + 664, q.y - 468, q.z - 560); d = un(d, in(caja(c, V(24, 34, 26), 5), 1e-3f - 1e3f), 6); }
  // Aligeramientos del pie y del larguero
  for (float z : { 300.f, 360.f, 480.f }) d = re(d, std::max(hp(q.y - 468, q.z - z) - 11, q.x + 660), 1); for (float x : { -560.f, -500.f, -440.f, -380.f }) d = re(d, std::max(hp(q.x - x, q.z - 420) - 12, std::fabs(q.y - 440) - 14), 1); return d; }
PIEZA(b_frente) { return mallar(frenteS, V(-700, -760, 160), V(300, 760, 860), 2.6f, 2.0f); }
// Bases de las torretas traseras, sobre los pasos de rueda
PIEZA(b_torreT) { return mallar([](V p) { V q = A(p); V t(2475 - 5, 515, 771), e(0.1527f, 0.1974f, -0.9684f); V d = q - t; float h = dot(d, e), r = len(d - e * h); float a = in(std::fabs(r - mix(88, 112, cl(h / 200))) - 2.4f, std::max(-14 - h, h - 260), 1); a = un(a, in(std::fabs(r - 58) - 30, std::fabs(h + 14) - 3.2f, 1), 3); float w = in(std::fabs(hp(q.x - 2475, q.z - 305) - 352) - 2.4f, std::max(500 - q.y, q.y - 720), 1); w = std::max(w, 190 - q.z); float so = in(hp(q.x - 2475, q.z - 305) - 352, 500 - q.y, 30); a = std::max(a, -so - 2); return un(a, w, 14); }, V(2080, -740, 170), V(2870, 740, 830), 2.8f, 2.0f); }
