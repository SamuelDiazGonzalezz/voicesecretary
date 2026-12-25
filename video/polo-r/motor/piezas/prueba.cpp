#include "sdf.h"
PIEZA(prueba_caja) { return mallar([](V p) { float a = caja(p, V(60, 40, 25), 3); a = un(a, cilZ(p - V(0, 0, 25), 28, 22, 2), 8); a = re(a, cilZ(p - V(0, 0, 30), 20, 40), 1.2f); for (int i = 0; i < 4; i++) { V q = p - V(i & 1 ? 46 : -46, i & 2 ? 28 : -28, 0); a = un(a, cilZ(q, 9, 29, 1.5f), 4); a = re(a, cilZ(q, 4, 60), 0.8f); } a = re(a, cilX(p - V(0, 0, 6), 12, 90), 1.f); return a; }, V(-70, -50, -35), V(70, 50, 55), 0.9f); }
PIEZA(prueba_engranaje) { return engranaje(31, 3.0f, 22, 16, 18, 0.7f); }
PIEZA(prueba_rodamiento) { return rodamiento(20, 42, 16); }
PIEZA(prueba_muelle) { return muelle(30, 5.5f, 150, 7.5f, 20); }
PIEZA(prueba_tornillo) { return tornillo(8, true); }
PIEZA(cil_rueda) { return torno(redondea({ V2(0, -118), V2(322, -118), V2(322, 118), V2(0, 118) }, { 0, 25, 25, 0 }, false, 6), 96); }
