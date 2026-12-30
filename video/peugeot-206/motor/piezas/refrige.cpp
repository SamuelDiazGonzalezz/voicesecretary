// Refrigeración: intercooler frontal, radiador y sus conductos. mm.
#include "letras.h"
static inline float hp(float a, float b) { return std::hypot(a, b); }
// Conducto por secciones: centro, dos ejes con su semimedida y exponente de la superelipse; pared de grosor g
struct Sec { V c, u, v; float n; };
static Malla nucleo(float W, float H, float F, int n) { Malla m; auto caj = [&](V c, V h) { int b = m.nv(); for (int f = 0; f < 6; f++) { int a = f / 2; float s = f % 2 ? 1.f : -1.f; V n(a == 0 ? s : 0, a == 1 ? s : 0, a == 2 ? s : 0), u(a == 1 ? 1 : 0, a == 2 ? 1 : 0, a == 0 ? 1 : 0), v = cross(n, u); for (int k = 0; k < 4; k++) { float x = k == 1 || k == 2 ? 1 : -1, y = k > 1 ? 1 : -1; V q = n + u * x + v * y; ver(m, c + V(q.x * h.x, q.y * h.y, q.z * h.z), n); } int o = b + f * 4; tri(m, o, o + 1, o + 2); tri(m, o, o + 2, o + 3); } }; for (int i = 0; i <= n; i++) { float z = -H / 2 + H * i / n; caj(V(0, 0, z), V(F / 2, W / 2, 1.5f)); } return m; }
static Malla aletas(float W, float H, float F, int n, float paso) { Malla m; for (int i = 0; i < n; i++) { float z0 = -H / 2 + H * i / n + 1.5f, z1 = -H / 2 + H * (i + 1) / n - 1.5f; int N = (int)(W / paso); for (int k = 0; k < N; k++) { float y = -W / 2 + W * k / N; bool up = k % 2; V a(0, y, up ? z1 : z0), b(0, y + W / N, up ? z0 : z1); V d = norm(b - a), nn(0, -d.z, d.y); for (float s : { -1.f, 1.f }) { int o = m.nv(); V n = nn * s; for (float x : { -F / 2 + 1.5f, F / 2 - 1.5f }) { ver(m, a + V(x, 0, 0) + n * 0.12f, n); ver(m, b + V(x, 0, 0) + n * 0.12f, n); } if (s > 0) { tri(m, o, o + 1, o + 2); tri(m, o + 1, o + 3, o + 2); } else { tri(m, o, o + 2, o + 1); tri(m, o + 1, o + 2, o + 3); } } } } return m; }
// ───── Intercooler: x hacia atrás a través del panel, y ancho, z a lo largo de la cara. Núcleo 600 × 300 × 70
PIEZA(w_inter) { return nucleo(600, 300, 70, 19); }
PIEZA(w_interAl) { return aletas(600, 300, 70, 19, 3.0f); }
PIEZA(w_interDep) { return mallar([](V p) { float s = p.y > 0 ? 1.f : -1.f, y = std::fabs(p.y) - 300; float an = mix(37, 31, cl(y / 55)), al = 153 - std::max(0.f, y - 8) * 0.42f; float d = in(caja2(V2(p.x, p.z), V2(an, al), 13), std::max(-y - 5, y - 58), 11); d = un(d, tubo(p, V(4, s * 333, 118), V(10, s * 340, 178), 33, 2), 12); d = un(d, tubo(p, V(9.3f, s * 339, 170), V(10, s * 340, 178), 35, 1.5f), 1.5f); float h = in(caja2(V2(p.x, p.z), V2(an - 3.2f, al - 3.2f), 11), std::max(-y - 20, y - 54.8f), 9); d = re(d, h, 1.5f); (void)s; return re(d, tubo(p, V(3, s * 332, 110), V(14, s * 345, 215), 30.4f), 0.6f); }, V(-48, -384, -160), V(52, 384, 184), 1.6f); }
PIEZA(w_interMarco) { return mallar([](V p) { float a = std::max(std::fabs(p.x) - 36, std::fabs(p.y) - 303); float d = in(a, std::fabs(std::fabs(p.z) - 152.5f) - 3, 1); return d; }, V(-42, -308, -160), V(42, 308, 160), 1.8f); }
// ───── Radiador de agua, detrás y debajo del intercooler
PIEZA(w_radia) { return nucleo(560, 230, 42, 25); } PIEZA(w_radiaAl) { return aletas(560, 230, 42, 25, 2.8f); }
PIEZA(w_radiaDep) { return mallar([](V p) { float s = p.y > 0 ? 1.f : -1.f, y = std::fabs(p.y) - 280; float d = in(caja2(V2(p.x, p.z), V2(24, 119), 5), std::max(-y - 4, y - 40), 9); float h = in(caja2(V2(p.x, p.z), V2(20.5f, 115.5f), 5), std::max(-y - 20, y - 36.5f), 7); V a = s > 0 ? V(0, 302, 108) : V(6, -302, -40), b = s > 0 ? V(0, 302, 152) : V(47.3f, -302, -15.5f), v = norm(b - a); float R = s > 0 ? 16.5f : 19; d = un(d, tubo(p, a, b, R), 6); d = re(d, h, 1.5f); return re(d, tubo(p, a, b + v * 30, R - 2.5f)); }, V(-30, -326, -126), V(60, 326, 156), 1.7f); }
// ───── Caja de filtro de carbono contra el mamparo, con el elemento rojo plegado arriba (ejes del coche)
static const V CF(112, 10, 742); // centro del panel del filtro
// ───── Pulverización: barra con cinco boquillas sobre la cara del intercooler (ejes del intercooler)
static const float YB[5] = { -232, -116, 0, 116, 232 };
// ───── Depósito de agua dentro del coche, con la bomba al lado. Origen en el centro de la base
PIEZA(u_cubo) { return mallar([](V p) { return caja(p, V(50, 50, 50), 2); }, V(-56, -56, -56), V(56, 56, 56), 2.f); } // cubo de 100 mm para soportes y testigos

// ───── Travesaños del frontal, detrás de los faros, con sus aligeramientos; y los tres botes de los circuitos hidráulicos
PIEZA(w_bote) { return torno(redondea({ V2(0, 0), V2(23, 0), V2(23, 74), V2(19, 80), V2(0, 80) }, { 0, 3, 4, 3, 0 }, false, 3), 48); }
PIEZA(w_boteTapa) { return mallar([](V p) { float r = hp(p.x, p.y), a = std::atan2(p.y, p.x); return in(r - 24.5f - 0.7f * std::cos(a * 24), std::fabs(p.z - 88) - 10, 2); }, V(-28, -28, 74), V(28, 28, 102), 0.8f); }
PIEZA(u_esfera) { std::vector<V2> v; for (int i = 0; i <= 40; i++) { float a = -PI / 2 + PI * i / 40; v.push_back(V2(std::max(0.f, std::cos(a)) * 1000, std::sin(a) * 1000)); } return torno(v, 64, false, 0, 360, -1); } // radio 1 m
PIEZA(u_cilindro) { return torno({ V2(0, -500), V2(1000, -500), V2(1000, 500), V2(0, 500) }, 96); } // radio 1 m, alto 1 m
