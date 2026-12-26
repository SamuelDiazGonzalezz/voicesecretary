// Interruptores de la consola central, como en la foto del habitáculo: palanca con tuerca, collarín azul, y botón redondo con aro.
#include "sdf.h"
#include "letras.h"
PIEZA(k_tuerca) { return mallar([](V p) { float a = std::atan2(p.y, p.x), s = PI / 3; a -= s * std::round(a / s); float r = std::hypot(p.x, p.y); float hx = r * std::cos(a) - 7.0f; float d = in(in(hx, std::fabs(p.z - 1.7f) - 1.7f, 0.5f), r - 7.7f, 0.4f); float g = 5.1f + 0.22f * std::cos(p.z * 2 * PI / 0.9f); d = un(d, in(r - g, std::fabs(p.z - 4) - 3.2f, 0.4f) * 0.8f); return d; }, V(-9, -9, -0.5f), V(9, 9, 8), 0.25f); }
PIEZA(k_collar) { return torno(redondea({ V2(4.0f, 7.0f), V2(5.4f, 7.0f), V2(5.4f, 9.6f), V2(3.4f, 11.6f), V2(2.0f, 11.6f) }, { 0, 0.4f, 0.8f, 0.8f, 0 }, false, 4), 40); }
PIEZA(k_palanca) { return mallar([](V p) { float d = capsula2(p, V(0, 0, 8), V(5.6f, 0, 24.5f), 1.55f, 2.7f); return d; }, V(-4, -4, 6), V(10, 4, 29), 0.25f); }
PIEZA(k_aro) { return torno(redondea({ V2(8.4f, 0), V2(11.4f, 0), V2(11.4f, 3.4f), V2(9.4f, 5.6f), V2(8.4f, 5.6f), V2(8.4f, 0) }, { 0, 0, 0.7f, 0.9f, 0.4f, 0 }, false, 5), 60); }
PIEZA(k_boton) { return torno(redondea({ V2(8.0f, 0.5f), V2(8.0f, 6.4f), V2(5.5f, 7.4f), V2(0, 6.6f) }, { 0, 1.0f, 1.6f, 0 }, false, 6), 60); }
PIEZA(k_hueco) { return torno(redondea({ V2(9.2f, 0.15f), V2(0, 0.15f) }, { 0, 0 }, false, 2), 40); }
static Malla rot(const char* n) { const Letras& S = letras(n); return mallar([&](V p) { return std::max(std::fabs(p.z - 0.10f) - 0.14f, S(p.x, p.y)); }, V(-13, -1.6f, -0.2f), V(13, 5.6f, 0.5f), 0.11f, 2.0f); }
PIEZA(k_COMMS) { return rot("cCOMMS"); } PIEZA(k_PAGE) { return rot("cPAGE"); } PIEZA(k_BRIGHT) { return rot("cBRIGHT"); } PIEZA(k_DRIVER) { return rot("cDRIVER"); }
