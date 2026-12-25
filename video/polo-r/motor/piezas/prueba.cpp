#include "sdf.h"
PIEZA(prueba_caja) { return mallar([](V p) { float a = caja(p, V(60, 40, 25), 3); a = un(a, cilZ(p - V(0, 0, 25), 28, 22, 2), 8); a = re(a, cilZ(p - V(0, 0, 30), 20, 40), 1.2f); for (int i = 0; i < 4; i++) { V q = p - V(i & 1 ? 46 : -46, i & 2 ? 28 : -28, 0); a = un(a, cilZ(q, 9, 29, 1.5f), 4); a = re(a, cilZ(q, 4, 60), 0.8f); } a = re(a, cilX(p - V(0, 0, 6), 12, 90), 1.f); return a; }, V(-70, -50, -35), V(70, 50, 55), 0.9f); }
PIEZA(prueba_engranaje) { return engranaje(31, 3.0f, 22, 16, 18, 0.7f); }
PIEZA(prueba_rodamiento) { return rodamiento(20, 42, 16); }
PIEZA(prueba_muelle) { return muelle(30, 5.5f, 150, 7.5f, 20); }
PIEZA(prueba_tornillo) { return tornillo(8, true); }
PIEZA(cil_rueda) { return torno(redondea({ V2(0, -118), V2(322, -118), V2(322, 118), V2(0, 118) }, { 0, 25, 25, 0 }, false, 6), 96); }
PIEZA(u_esfera) { std::vector<V2> v; for (int i = 0; i <= 40; i++) { float a = -PI / 2 + PI * i / 40; v.push_back(V2(std::max(0.f, std::cos(a)) * 1000, std::sin(a) * 1000)); } return torno(v, 64, false, 0, 360, -1); } // radio 1 m
PIEZA(u_cilindro) { return torno({ V2(0, -500), V2(1000, -500), V2(1000, 500), V2(0, 500) }, 96); } // radio 1 m, alto 1 m
PIEZA(u_cubo) { return mallar([](V p) { return caja(p, V(50, 50, 50), 2); }, V(-56, -56, -56), V(56, 56, 56), 2.f); } // 100 mm de lado
