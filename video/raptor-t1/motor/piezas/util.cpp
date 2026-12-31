// Piezas unidad para soportes, testigos y conos
#include "sdf.h"
PIEZA(u_cubo) { return mallar([](V p) { return caja(p, V(50, 50, 50), 2); }, V(-56, -56, -56), V(56, 56, 56), 2.f); } // cubo de 100 mm para soportes y testigos
PIEZA(u_esfera) { std::vector<V2> v; for (int i = 0; i <= 40; i++) { float a = -PI / 2 + PI * i / 40; v.push_back(V2(std::max(0.f, std::cos(a)) * 1000, std::sin(a) * 1000)); } return torno(v, 64, false, 0, 360, -1); } // radio 1 m
PIEZA(u_cilindro) { return torno({ V2(0, -500), V2(1000, -500), V2(1000, 500), V2(0, 500) }, 96); } // radio 1 m, alto 1 m
