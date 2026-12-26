// Paneles exteriores del Subaru Impreza WRC 2000: todos salen de la misma piel, así que las juntas casan al milímetro.
#include "cuerpo.h"
#include "letras.h"
using namespace cz;
typedef std::vector<V2> P2;
static const Cont VPUERTA({ { 526, 893 }, { 612, 943 }, { 700, 1005 }, { 860, 1110 }, { 1004, 1201 }, { 1100, 1245 }, { 1212, 1273 }, { 1340, 1289 }, { 1500, 1300 }, { 1744, 1306 }, { 1744, 893 } }, { { 0, 5 }, { 9, 5 }, { 10, 4 } });
static const Cont VCUSTODIA({ { 1772, 897 }, { 1772, 1306 }, { 1900, 1301 }, { 2030, 1283 }, { 2140, 1246 }, { 2256, 1171 }, { 2366, 1077 }, { 2438, 996 }, { 2463, 954 }, { 2438, 929 }, { 2380, 921 }, { 2100, 909 } }, { { 0, 4 }, { 1, 5 } });
static const Cont CLARO_C({ { 1795, 1286 }, { 1806, 1030 }, { 2268, 1030 }, { 2236, 1118 }, { 2156, 1187 }, { 2044, 1246 }, { 1930, 1276 } }, { { 0, 16 }, { 1, 14 }, { 2, 22 } });
static const Cont PUERTA({ { 477, 304 }, { 1783, 304 }, { 1784, 899 }, { 508, 899 }, { 499, 850 }, { 485, 640 }, { 477, 420 } }, { { 0, 16 }, { 1, 70 }, { 2, 0 }, { 3, 0 } });
static const Cont PARABR({ { 384, -120 }, { 389, 120 }, { 405, 260 }, { 440, 410 }, { 492, 530 }, { 566, 634 }, { 800, 568 }, { 1054, 494 }, { 1061, 420 }, { 1064, 300 }, { 1065, -120 } }, { { 0, 0 }, { 5, 26 }, { 7, 34 }, { 10, 0 } });
static const Cont CAPO({ { -880, -120 }, { -880, 560 }, { -790, 612 }, { -712, 648 }, { -640, 668 }, { -500, 684 }, { -300, 697 }, { -100, 705 }, { 200, 712 }, { 474, 717 }, { 452, 664 }, { 410, 570 }, { 374, 430 }, { 350, 280 }, { 338, 130 }, { 335, -120 } }, { { 0, 0 }, { 1, 0 }, { 9, 9 }, { 15, 0 } });
static const Cont FARO_L({ { -860, 578 }, { -560, 578 }, { -530, 618 }, { -521, 660 }, { -533, 692 }, { -560, 709 }, { -600, 715 }, { -680, 717 }, { -760, 709 }, { -860, 700 } }, { { 0, 0 }, { 1, 18 }, { 9, 0 } });
static const Cont FARO_F({ { 384, 577 }, { 397, 640 }, { 414, 669 }, { 446, 685 }, { 520, 700 }, { 620, 713 }, { 700, 717 }, { 900, 717 }, { 900, 577 } }, { { 0, 9 }, { 7, 0 }, { 8, 0 } });
static const Cont PILOTO_L({ { 3092, 640 }, { 3095, 688 }, { 3114, 718 }, { 3160, 750 }, { 3240, 779 }, { 3330, 797 }, { 3420, 804 }, { 3520, 805 }, { 3520, 640 } }, { { 0, 18 }, { 7, 0 }, { 8, 0 } });
static const Cont PILOTO_T({ { 384, 640 }, { 388, 730 }, { 398, 772 }, { 420, 797 }, { 456, 807 }, { 540, 810 }, { 640, 809 }, { 720, 804 }, { 900, 804 }, { 900, 640 } }, { { 0, 6 }, { 8, 0 }, { 9, 0 } });
static const Cont PARRILLA({ { -120, 588 }, { 294, 588 }, { 316, 638 }, { 302, 691 }, { -120, 693 } }, { { 0, 0 }, { 1, 16 }, { 2, 26 }, { 3, 16 }, { 4, 0 } });
static const Cont BOCA({ { -120, 254 }, { 392, 254 }, { 396, 474 }, { -120, 478 } }, { { 0, 0 }, { 1, 26 }, { 2, 26 }, { 3, 0 } });
static const Cont INTER({ { 640, 402 }, { 960, 404 }, { 960, 476 }, { 642, 476 } }, { { 0, 9 }, { 1, 0 }, { 2, 0 }, { 3, 9 } });
static const Cont TOMA_F({ { 674, 394 }, { 960, 394 }, { 960, 262 }, { 800, 262 }, { 752, 268 }, { 716, 288 }, { 690, 326 }, { 678, 364 } }, { { 0, 6 }, { 1, 0 }, { 2, 0 } });
static const Cont Z_MALET({ { -120, 598 }, { 365, 598 }, { 374, 700 }, { 380, 770 }, { 392, 812 }, { 424, 830 }, { 500, 835 }, { 596, 838 }, { 596, 1100 }, { -120, 1100 } }, { { 0, 0 }, { 1, 14 }, { 7, 26 }, { 8, 0 }, { 9, 0 } });
static inline V A(V p) { p.y = std::fabs(p.y); return p; }
static float ext(const P2& v, float a, float b) { return poli(v, V2(a, b)); }
static float ext(const Cont& c, float a, float b) { return c(a, b); }
// ───── Aberturas de la piel (positivo fuera de la abertura)
static float arcos(V p) { V q = A(p); return std::min(cil(std::hypot(q.x - AXF, q.z - AZF), q.y - 960, ARF, 330), cil(std::hypot(q.x - AXT, q.z - AZT), q.y - 960, ART, 330)); }
static float luneta(V p) { V q = A(p); float yl = 606 - (q.z - 1000) * 0.372f; float yb = q.y / 640; float d = std::max((q.y - yl) * 0.93f, 2220 - q.x); float zi = 978 + 10 * yb * yb; return in(d, std::max(zi - q.z, q.z - 1319), 24); }
static float vlat(V p) { V q = A(p); return q.y < 380 ? 380 - q.y : std::min(ext(VPUERTA, q.x, q.z), ext(VCUSTODIA, q.x, q.z)); }
static float vdel(V p) { V q = A(p); return std::max(ext(PARABR, q.x, q.y), 860 - q.z); }
static float ventanas(V p) { return std::min(vlat(p), vdel(p) + 12); }
static float faro(V p) { V q = A(p); return std::max(std::max(ext(FARO_L, q.x, q.z), ext(FARO_F, q.y, q.z)), q.x + 200); }
static float piloto(V p) { V q = A(p); return std::max(std::max(ext(PILOTO_L, q.x, q.z), ext(PILOTO_T, q.y, q.z)), 2800 - q.x); }
static float parrilla(V p) { V q = A(p); return std::max(ext(PARRILLA, q.y, q.z), q.x + 500); }
static float boca(V p) { V q = A(p); return std::max(ext(BOCA, q.y, q.z), q.x + 500); }
static float inter(V p) { V q = A(p); return std::max(std::max(ext(INTER, q.y, q.z), q.x + 628), 600 - q.y); }
static float toma(V p) { V q = A(p); float w = cl((394 - q.z) / 130); float cola_ = q.x + 628 + 96 * w * w; return std::max(std::max(ext(TOMA_F, q.y, q.z), cola_ * 0.85f), 600 - q.y); }
static float antin(V p) { V q = A(p); return std::max(caja2(V2(q.y - 540, q.z - 338), V2(112, 118), 84), q.x + 560); } // tapa del antiniebla
static float salidas(V p) { V q = A(p); float u = (q.y - 470) / 140, a = std::fabs(u); float ch = 42 * std::sqrt(std::max(0.f, 1 - std::pow(a, 2.6f))); float cx = -372 + 10 * u; float d = a < 1 ? std::fabs(q.x - cx) - ch : std::hypot((a - 1) * 140, std::fabs(q.x - cx)); return std::max(d * 0.86f, 760 - q.z); }
static float hueco(V p) { V q = A(p); return std::max(caja2(V2(q.x - 40, q.y), V2(150, 262), 40), 860 - q.z); } // bajo la toma del capó
static float difu(V p) { V q = A(p); static const P2 v{ { -120, 100 }, { -120, 286 }, { 424, 286 }, { 448, 274 }, { 470, 214 }, { 566, 172 }, { 600, 100 } }; return std::max(ext(v, q.y, q.z), 2960 - q.x); }
// ───── Zonas de cada panel
static float zCapo(V p) { V q = A(p); float zb = q.y < 300 ? 697 : mix(697, 722, sst(300, 640, q.y)); return std::max(ext(CAPO, q.x, q.y), zb - q.z); }
static float zPuerta(V p) { V q = A(p); return std::max(ext(PUERTA, q.x, q.z), 380 - q.y); }
static float zMalet(V p) { V q = A(p); float yb = q.y / 640; return std::max(ext(Z_MALET, q.y, q.z), 2918 - 152 * std::pow(yb, 2.4f) - q.x); }
static float zParF(V p) { V q = A(p); static const P2 v{ { -1000, 0 }, { -1000, 582 }, { -780, 581 }, { -700, 574 }, { -500, 570 }, { -300, 568 }, { -300, 0 } }; return ext(v, q.x, q.z); }
static float zParT(V p) { V q = A(p); static const P2 v{ { 3600, 0 }, { 3600, 593 }, { 3380, 593 }, { 3100, 586 }, { 2840, 580 }, { 2840, 0 } }; return ext(v, q.x, q.z); }
static const float G = 2.3f; // media junta
static float piel(V p, float t = 9) { float b = cuerpo()(p); return in(b, -(b + t), 1.2f); }
static float cortes(V p) { float a = arcos(p); a = std::min(a, std::min(ventanas(p), luneta(p))); a = std::min(a, std::min(faro(p), piloto(p)) - 1.6f); a = std::min(a, std::min(parrilla(p), boca(p))); a = std::min(a, std::min(toma(p), inter(p) - 1.2f)); a = std::min(a, std::min(salidas(p), hueco(p))); return std::min(a, difu(p)); }
static float bajo(V p) { float zb = p.x < -330 ? 202 : p.x > 2800 ? 204 + 78 * sst(2900, 3440, p.x) : 192; return zb - p.z; }
// Nervios y molduras hundidas en la chapa: contorno de la tapa del antiniebla y escalón del paragolpes trasero
static float molduras(V p) { V q = A(p); float m = 0; if (q.x > 2940) { float r = caja2(V2(q.x - 3300, q.z - 534), V2(312, 17), 15); m = 4.5f * s5(4, -6, r); } return m; }
static float panel(V p, float zona) { float a0 = arcos(p); float b = cuerpo()(p) + molduras(p); float d = std::max(b, -(b + 9)); if (a0 < 14) d = un(d, std::max(std::max(b, -(b + 26)), a0 - 6), 2); d = std::max(d, -cortes(p)); d = std::max(d, zona + G); return std::max(d, bajo(p)); }
// Cada vértice guarda qué cara de la librea le toca según la piel, no según el canto de la chapa: 1 costado, 2 arriba, 3 frontal, 4 trasera
static V normalPiel(V p, float e = 6) { const Campo& c = cuerpo(); return norm(V(c(p + V(e, 0, 0)) - c(p - V(e, 0, 0)), c(p + V(0, e, 0)) - c(p - V(0, e, 0)), c(p + V(0, 0, e)) - c(p - V(0, 0, e)))); }
static Malla par(std::function<float(V)> f, V lo, V hi, float h, float seg = 1.35f) { Malla m = mallar(f, lo, hi, h, seg); m.val.resize(m.nv()); paralelo(64, [&](int k) { int N = m.nv(); for (int i = (int)((long long)N * k / 64); i < (int)((long long)N * (k + 1) / 64); i++) { V p(m.pos[i * 3] * 1000, m.pos[i * 3 + 1] * 1000, m.pos[i * 3 + 2] * 1000); V n = normalPiel(p); float ax = std::fabs(n.x), ay = std::fabs(n.y), az = std::fabs(n.z); bool l = ay > 0.66f || (ay > az * 1.02f && ay > ax * 0.95f) || (p.z > 985 && az < 0.80f && std::fabs(p.y) > 420 && ay > 0.25f && ax < 0.42f); if (p.x < -330 && p.z > 712 && az > 0.45f) l = false; m.val[i] = l ? 1.f : ax > az && p.x < 0 ? 3.f : ax > az * 0.85f && p.x > 2950 ? 4.f : 2.f; } }); return m; }
PIEZA(c_capo) { return par([](V p) { return panel(p, zCapo(p)); }, V(-860, -760, 660), V(520, 760, 1000), 4.f); }
PIEZA(c_puertaI) { return par([](V p) { return std::max(panel(p, zPuerta(p)), p.y); }, V(440, -900, 280), V(1820, -480, 930), 4.2f); }
PIEZA(c_puertaD) { return par([](V p) { return std::max(panel(p, zPuerta(p)), -p.y); }, V(440, 480, 280), V(1820, 900, 930), 4.2f); }
PIEZA(c_malet) { return par([](V p) { return panel(p, zMalet(p)); }, V(2720, -660, 570), V(3500, 660, 1010), 4.f); }
PIEZA(c_parF) { return par([](V p) { return std::max(panel(p, std::max(zParF(p), -zCapo(p))), -(antin(p) - 1.3f)); }, V(-900, -930, 180), V(-280, 930, 610), 2.7f); }
PIEZA(c_tapaAnt) { return par([](V p) { float b = cuerpo()(p) + 0.4f; return std::max(std::max(b, -(b + 8)), std::max(antin(p) + 1.3f, bajo(p))); }, V(-900, -680, 200), V(-540, 680, 480), 2.4f); }
PIEZA(c_parT) { return par([](V p) { return panel(p, std::max(zParT(p), -zMalet(p))); }, V(2820, -930, 180), V(3500, 930, 620), 3.6f); }
PIEZA(c_casco) { return par([](V p) { float z = std::min(std::min(zCapo(p), zPuerta(p)), std::min(zMalet(p), std::min(zParF(p), zParT(p)))); return panel(p, -z); }, V(-880, -930, 180), V(3500, 930, 1410), 4.6f); }
// ───── Lunas y gomas
// La orla negra va impresa en el propio vidrio: cada vértice guarda la distancia (mm) a la zona opaca
static float luna(V p, float w, float a = 3) { float b = cuerpo()(p); return std::max(std::max(b + a, -(b + a + 7)), w); }
static Malla parO(std::function<float(V)> f, std::function<float(V)> orla, V lo, V hi, float h) { Malla m = mallar(f, lo, hi, h); m.val.resize(m.nv()); paralelo(m.nv() / 4096 + 1, [&](int k) { for (int i = k * 4096; i < std::min(m.nv(), (k + 1) * 4096); i++) m.val[i] = orla(V(m.pos[i * 3] * 1000, m.pos[i * 3 + 1] * 1000, m.pos[i * 3 + 2] * 1000)) + 0.013f; }); return m; }
PIEZA(c_lunaDel) { return parO([](V p) { V q = A(p); return luna(p, std::max(ext(PARABR, q.x, q.y) + 2, 870 - q.z)); }, [](V p) { V q = A(p); return std::max(ext(PARABR, q.x, q.y) + 40, q.x - 940 - 0.00006f * q.y * q.y); }, V(370, -660, 880), V(1090, 660, 1370), 3.f); }
static Malla lunaL(const Cont& c, float sg, bool cus) { return parO([&](V p) { V q = A(p); return luna(p, std::max(std::max(ext(c, q.x, q.z) + 1.5f, 400 - q.y), -p.y * sg)); }, [=](V p) { V q = A(p); return cus ? ext(CLARO_C, q.x, q.z) : ext(VPUERTA, q.x, q.z) + 26; }, V(500, sg > 0 ? 380 : -800, 880), V(2500, sg > 0 ? 800 : -380, 1330), 3.f); }
PIEZA(c_lunaPI) { return lunaL(VPUERTA, -1, false); }
PIEZA(c_lunaPD) { return lunaL(VPUERTA, 1, false); }
PIEZA(c_lunaCI) { return lunaL(VCUSTODIA, -1, true); }
PIEZA(c_lunaCD) { return lunaL(VCUSTODIA, 1, true); }
PIEZA(c_luneta) { return parO([](V p) { return luna(p, luneta(p) + 2); }, [](V p) { V q = A(p); return std::max(luneta(p) + 36, 2420 - 0.00010f * q.y * q.y - q.x); }, V(2200, -660, 960), V(2960, 660, 1340), 3.f); }
// Gomas negras alrededor de las lunas laterales, montante central y orlas de parabrisas, custodia y luneta
PIEZA(c_gomas) { return par([](V p) { V q = A(p); float b = cuerpo()(p); float a = ext(VPUERTA, q.x, q.z), c = ext(VCUSTODIA, q.x, q.z); float todo = un(a, c, 34); float an = std::max(todo - 7.5f, -(todo + 9)); float mon = std::max(std::fabs(q.x - 1758) - 18, todo); float d = std::min(an, mon); d = std::max(d, 400 - q.y); return std::max(d, std::max(b - 2.2f, -(b + 8))); }, V(490, -800, 870), V(2500, 800, 1340), 2.0f); }

// ───── elementos exteriores
static float xsup(float y, float z, float d, bool tras = false) { float lo = tras ? 2300 : -400, hi = tras ? 3600 : -1000; const Campo& c = cuerpo(); for (int i = 0; i < 40; i++) { float m = (lo + hi) / 2; (c(V(m, y, z)) + d < 0 ? lo : hi) = m; } return lo; }
static float zsup(float x, float y, float lo = 600, float hi = 1500) { const Campo& c = cuerpo(); for (int i = 0; i < 40; i++) { float k = (lo + hi) / 2; (c(V(x, y, k)) < 0 ? lo : hi) = k; } return lo; }
// Faldilla gris bajo el paragolpes
PIEZA(c_labio) { return mallar([](V p) { V q = A(p); float b = cuerpo()(V(q.x, q.y, std::max(q.z, 208.f))); float d = in(b + 3, -(b + 26), 3); d = in(in(d, q.z - 204, 2), 172 - q.z, 3); d = in(d, q.x + 392, 3); float e = std::max(std::max(b + 6, -(b + 190)), std::fabs(q.z - 176) - 4); e = std::max(e, q.y - 700); return un(d, std::max(e, q.x + 392), 3); }, V(-900, -940, 160), V(-370, 940, 215), 2.8f); }
// Alerón de doble plano con derivas que nacen de la tapa del maletero
static const Cont DERIVA({ { 2922, 900 }, { 2938, 975 }, { 2966, 1040 }, { 3012, 1094 }, { 3062, 1137 }, { 3112, 1173 }, { 3154, 1197 }, { 3196, 1212 }, { 3270, 1219 }, { 3376, 1222 }, { 3366, 1165 }, { 3338, 1120 }, { 3302, 1072 }, { 3276, 1022 }, { 3260, 980 }, { 3246, 935 }, { 3238, 900 } }, { { 0, 0 }, { 9, 9 }, { 16, 0 } });
static float yDer(float z) { return 590 + 0.36f * std::max(0.f, 1222 - z); }
static float perfilAla(float u, float v, float c, float e) { // u 0..c a lo largo, v altura; extradós curvo
  float t = cl(u / c); float es = e * (2.6f * std::sqrt(t) * (1 - t) * 0.9f + 0.16f * (1 - t) + 0.10f); float cm = -e * 1.2f * 4 * t * (1 - t) * 0.55f; float d = (std::fabs(v - cm) - es * 0.5f) * 0.86f; return std::max(d, std::max(-u, u - c)); }
PIEZA(c_aleron) { return par([](V p) { V q = A(p); float yd = yDer(q.z); float fl = 7 * s5(1040, 950, q.z);
    float der = std::max(std::fabs(q.y - yd - 2 + fl * 0.4f) - 8 - fl, ext(DERIVA, q.x, q.z)) * 0.93f; float b = cuerpo()(p); der = std::max(der, -(b + 5));
    float bow = 26 * (1 - (q.y / 600) * (q.y / 600)); // el plano principal se curva hacia delante en el centro
    float x1 = q.x - 3158 + bow * 0.5f, z1 = q.z - 1200 - 12 * (1 - (q.y / 600) * (q.y / 600)); float a = -0.10f; float u = x1 * std::cos(a) - z1 * std::sin(a) * -1, v = z1 * std::cos(a) + x1 * std::sin(a); float pl = std::max(perfilAla(u, v, 206, 30), q.y - yd);
    pl = std::max(pl, u - 200); float gur = std::max(std::max(std::fabs(u - 200) - 4.5f, std::fabs(v - 7) - 12), q.y - yd); pl = std::min(pl, gur);
    float x2 = q.x - 3040 + bow * 0.4f, z2 = q.z - 1022; float a2 = -0.12f; float u2 = x2 * std::cos(a2) + z2 * std::sin(a2), v2 = z2 * std::cos(a2) + x2 * std::sin(a2); float p2 = std::max(std::max(perfilAla(u2, v2, 214, 24), u2 - 200), q.y - yd);
    float so = std::max(std::fabs(q.y - 196) - 4, ext({ { 3060, 962 }, { 3090, 1040 }, { 3186, 1196 }, { 3300, 1214 }, { 3240, 1090 }, { 3200, 1010 }, { 3180, 958 } }, q.x, q.z)); so = std::max(so, -(b + 4));
    return un(un(der, pl, 9), un(p2, so, 7), 7); }, V(2910, -720, 920), V(3400, 720, 1275), 2.9f); }
// Toma del techo
PIEZA(c_toma) { static const Tab al({ { 1040, 14 }, { 1064, 56 }, { 1110, 66 }, { 1200, 58 }, { 1320, 40 }, { 1420, 20 }, { 1490, 6 } }, 12); return par([](V p) { V q = A(p); float zr = zsup(cl((q.x - 900) / 800) * 800 + 900, 0) - 50 * std::pow(q.y / 480, 2.3f); float t = (q.z - zr - al(q.x)) * 0.95f; float an = mix(116, 150, sst(1060, 1460, q.x)); float d = in((q.y - an + (q.z - zr) * 0.10f) * 0.98f, t, 22); d = in(d, q.x - 1486, 6); d = in(d, 1044 - q.x + (q.y / 120) * (q.y / 120) * 12, 12); float hu = std::max(std::max(q.y - 98, q.x - 1330), std::max(zr + 10 - q.z, q.z - (zr + al(q.x) - 9))); d = re(d, hu, 2); return std::max(d, zr - 14 - q.z); }, V(1030, -170, 1280), V(1500, 170, 1450), 2.6f); }
// Toma del capó: boca ancha con cinco huecos
static float zTomaC(V q) { float t = sst(-128, -60, q.x); return zsup(cl((q.x + 160) / 560) * 560 - 160, 0) - 0.00009f * q.y * q.y + 52 * t * sst(420, 150, q.x) + 3; }
PIEZA(c_tomaCapo) { return par([](V p) { V q = A(p); float zc = zTomaC(V(q.x, 0, 0)); float zs = zsup(cl((q.x + 160) / 560) * 560 - 160, 0); float an = mix(292, 268, sst(-120, 340, q.x)); float sup = (q.z - zc + 0.00010f * q.y * q.y) * 0.97f; float d = in((q.y - an + (q.z - zs) * 0.55f) * 0.86f, sup, 26); d = in(d, -132 - q.x + (q.y / 290) * (q.y / 290) * 26 + (q.z - zs) * -0.30f + 14, 8); d = in(d, q.x - 372, 10); float hu = std::max(std::max(q.y - an + 14 + (q.z - zs) * 0.55f, q.x - 170), std::max(zs - 60 - q.z, sup + 7)); d = re(d, hu, 3); for (float y : { 52.f, 156.f }) d = std::min(d, std::max(std::max(std::fabs(q.y - y) - 3.2f, sup + 4), std::max(-116 - q.x + (q.y / 290) * (q.y / 290) * 26, std::max(q.x - 120, zs - 40 - q.z)))); return std::max(d, zs - 0.00012f * q.y * q.y - 46 - q.z); }, V(-160, -310, 850), V(400, 310, 1030), 2.5f); }
// Salidas ovaladas del capó: marco y lamas
PIEZA(c_rejCapo) { return par([](V p) { float b = cuerpo()(p); float u = p.x - p.z * 0.9f + 1000; float s = u - 22 * std::floor(u / 22); float sl = (std::fabs(s - 11) - 1.8f) * 0.74f; float r = salidas(p); float d = std::max(std::max(sl, r - 2), std::max(b + 3.5f, -(b + 26))); float marco = std::max(std::max(r - 7, -(r + 2.5f)), std::max(b - 3.2f + std::max(r, 0.f) * 0.5f, -(b + 22))); return std::min(d, marco); }, V(-460, -660, 760), V(-290, 660, 940), 2.0f); }
PIEZA(c_parrilla) { return par([](V p) { V q = A(p); float b = cuerpo()(p); float r = parrilla(p); float d = 1e3; for (float z : { 610.f, 632.f, 654.f, 676.f }) { float e = std::max(std::fabs(q.z - z) - 5.2f + std::max(0.f, -(b + 8)) * 0.16f, std::max(b + 6, -(b + 30))); d = std::min(d, e); } d = std::max(d, r - 1); float fondo = std::max(std::fabs(b + 42) - 3, r - 2); return std::min(d, fondo); }, V(-860, -330, 570), V(-660, 330, 710), 2.0f); }
PIEZA(c_parrMarco) { return par([](V p) { float b = cuerpo()(p); float r = parrilla(p); return std::max(std::max(r + 0.8f, -(r + 7)), std::max(b + 1.5f, -(b + 30))); }, V(-860, -330, 570), V(-660, 330, 710), 2.0f); }
// Emblema ovalado de las seis estrellas
static float estrella(V2 p, float r) { p.x = std::fabs(p.x); p.y = std::fabs(p.y); if (p.y > p.x) std::swap(p.x, p.y); return (p.y - (r - p.x) * 0.16f * cl((r - p.x) / r + 0.35f)) * 0.95f; }
static float estrellas(V2 p, float k) { float d = std::max(estrella(V2((p.x + 0.36f * k) / 1.25f, p.y - 0.10f * k), 0.30f * k), -1e3f); const V2 c[5] = { V2(0.02f, 0.24f), V2(0.40f, 0.16f), V2(0.22f, -0.10f), V2(0.60f, -0.13f), V2(0.0f, -0.30f) }; for (auto& q : c) d = std::min(d, estrella(V2(p.x - q.x * k, p.y - q.y * k), 0.155f * k)); return d; }
PIEZA(insignia) { return mallar([](V p) { float e = (std::hypot(p.x / 62, p.y / 33) - 1) * 33 * 0.8f; float aro = std::max(e, -(e + 4.6f)); float st = estrellas(V2(p.x - 1, p.y), 60); float r2 = p.x * p.x * 0.0007f; return std::min(extr(aro, p.z - 3 + r2, 3.6f, 1), extr(st, p.z - 2 + r2, 2.6f, 0.6f)); }, V(-68, -40, -8), V(68, 40, 10), 0.8f); }
PIEZA(insigniaBase) { return mallar([](V p) { float e = (std::hypot(p.x / 60, p.y / 31) - 1) * 31 * 0.8f; return extr(e, p.z + 3 + p.x * p.x * 0.0007f, 4, 1.5f); }, V(-66, -38, -12), V(66, 38, 6), 1.2f); }
// ───── Faros: óptica rectangular interior tallada y lámpara exterior
static float faroDiv(V q) { return q.y - 668 - (q.x + 700) * 0.12f; } // junta entre los dos cuerpos
PIEZA(c_faroCaja) { return par([](V p) { float b = cuerpo()(p), f = faro(p); float e = std::max(std::max(f - 1, b + 5), -(b + 110)); float hu = std::max(f + 5, -(b + 104)); float d = re(e, hu, 1); V q = A(p); float t = std::max(std::max(std::fabs(faroDiv(q)) - 3, f), std::max(b + 9, -(b + 108))); return std::min(d, t); }, V(-880, -860, 560), V(-420, 860, 735), 2.8f); }
static Malla faroLente(int que) { return par([=](V p) { float b = cuerpo()(p), f = faro(p); V q = A(p); float dv = faroDiv(q) * 0.99f; float lado_ = que ? -dv + 1.6f : dv + 1.6f; float tal = 0; if (b < -6) { float k = que ? q.x + q.y * 0.4f : q.y; float s = k - 9 * std::floor(k / 9) - 4.5f; tal = 1.5f * (1 - s * s / 20.25f); } return std::max(std::max(std::max(f + 0.7f, b + 0.7f), -(b + 7.6f + tal)), lado_); }, V(-880, -860, 560), V(-420, 860, 735), 2.0f); }
PIEZA(c_faroLenteI) { return faroLente(0); }
PIEZA(c_faroLenteE) { return faroLente(1); }
PIEZA(c_faroMod) { return par([](V p) { V q = A(p); float d = 1e3; { V c = q - V(xsup(540, 645, 34) + 40, 540, 645); float f = (c.y / 128) * (c.y / 128) + (c.z / 58) * (c.z / 58); float cono = (c.x - 46 + f * 58) * 0.7f; d = std::max(std::fabs(cono) - 2.4f, std::max(std::fabs(c.y) - 124, std::fabs(c.z) - 58)); d = std::min(d, std::max(std::hypot(c.y, c.z) - 13, std::fabs(c.x - 18) - 26)); } { V c = q - V(xsup(738, 648, 30) + 34, 738, 648); c = rz(c, -34); float r = std::hypot(c.y, c.z); float cono = (r - (16 + (30 - c.x) * 0.72f)) * 0.8f; d = std::min(d, std::max(std::max(std::fabs(cono) - 2.2f, std::fabs(c.x - 8) - 26), r - 50)); d = std::min(d, esfera(c - V(14, 0, 0), 13)); } return std::max(d, std::max(faro(p) + 7, cuerpo()(p) + 12)); }, V(-860, -840, 570), V(-480, 840, 730), 2.0f); }
// Intermitentes y su fondo
PIEZA(c_inter) { return par([](V p) { float b = cuerpo()(p); V q = A(p); float s = q.y - q.x * 0.5f; s = s - 8 * std::floor(s / 8) - 4; float d = std::max(std::max(inter(p) + 0.7f, b + 1.5f), -(b + 9 + 1.2f * (1 - s * s / 16))); return d; }, V(-870, -880, 390), V(-600, 880, 490), 2.0f); }
PIEZA(c_interCaja) { return par([](V p) { float b = cuerpo()(p); float f = inter(p); float a = std::max(std::max(f - 3, -(f + 2)), std::max(b + 4, -(b + 26))); return std::min(a, std::max(f, std::fabs(b + 26) - 2.5f)); }, V(-880, -890, 380), V(-520, 890, 490), 2.4f); }
PIEZA(c_tomaCaja) { return par([](V p) { float b = cuerpo()(p); float t = toma(p); float k = std::max(std::max(t + 0.6f, -(t + 5)), std::max(b + 4, -(b + 74))); float fo = std::max(t, std::fabs(b + 74) - 3); return std::min(k, fo); }, V(-880, -890, 250), V(-520, 890, 410), 2.4f); }
// Pilotos: tulipa roja arriba y blanca abajo sobre reflector
static float pilDiv(V q) { return q.z - 706 + 40 * sst(760, 810, q.y) + 60 * sst(3230, 3170, q.x); }
static Malla pilLente(int que) { return par([=](V p) { V q = A(p); float b = cuerpo()(p), f = piloto(p); float dv = pilDiv(q) * 0.9f; float s = q.z - 9 * std::floor(q.z / 9) - 4.5f; float es = 0.8f * (1 - s * s / 20.25f) * s5(-4, -9, f) * s5(-2, -6, que ? dv : -dv); return std::max(std::max(std::max(f + 0.7f, b + 1.2f - es), -(b + 8.0f)), que ? dv + 0.5f : -dv + 0.5f); }, V(3060, -850, 625), V(3480, 850, 820), 1.7f); }
PIEZA(c_pilotoR) { return pilLente(0); }
PIEZA(c_pilotoB) { return pilLente(1); }
PIEZA(c_pilotoCaja) { return par([](V p) { float b = cuerpo()(p), f = piloto(p); float d = std::max(std::max(f - 1, b + 10), -(b + 64)); V q = A(p); d = re(d, std::max(f + 5, -(b + 56)), 1.5f); float an = 1e3; for (float y : { 470.f, 588.f, 700.f }) { float r = std::hypot(q.y - y, q.z - 752); an = std::min(an, std::max(std::max(r - 40, 36 - r), std::max(b + 14, -(b + 60)))); } float ba = std::max(std::fabs(pilDiv(q)) - 2.5f, std::max(b + 11, -(b + 60))); return std::min(d, std::max(std::min(an, ba), f)); }, V(3040, -850, 620), V(3480, 850, 825), 2.4f); }
// Rejilla de la boca: malla cuadrada en un marco fino sobre la curvatura del morro
PIEZA(c_malla) { Malla m; auto lin = [&](std::vector<V> c) { if (c.size() > 1) m.une(barrido(c, 1.3f, 5, false)); }; for (float y = -390; y <= 390; y += 11) { std::vector<V> c; for (float z = 256; z <= 478; z += 9) if (ext(BOCA, std::fabs(y), z) < 5) c.push_back(V(xsup(std::fabs(y), z, 14), y, z)); lin(c); } for (float z = 260; z <= 476; z += 11) { std::vector<V> c; for (float y = -396; y <= 396; y += 12) if (ext(BOCA, std::fabs(y), z) < 5) c.push_back(V(xsup(std::fabs(y), z, 15.5f), y, z)); lin(c); } return m; }
PIEZA(c_bocaMarco) { return par([](V p) { float b = cuerpo()(p), r = boca(p); return std::max(std::max(r + 0.6f, -(r + 8)), std::max(b + 5, -(b + 46))); }, V(-880, -420, 235), V(-700, 420, 500), 2.4f); }
// Conducto de carbono de la boca a los radiadores
PIEZA(c_bocaCanal) { return par([](V p) { V q = A(p); float r = boca(p); float e = std::max(std::max(r + 8, -(r + 12)), std::max(cuerpo()(p) + 40, q.x + 742)); return e; }, V(-880, -420, 235), V(-730, 420, 500), 2.6f); }
// ───── Pasos de rueda interiores
static Malla pasosRueda(bool forro) { return par([=](V p) { V q = A(p); float b = cuerpo()(p); auto w = [&](float ax, float az, float R, bool del) { float r = std::hypot(q.x - ax, q.z - az); float a = std::max(std::max(r - R - 9, R + 3 - r), (del && forro ? 520 : 470) - q.y); return del && forro ? a : std::min(a, std::max(r - R - 9, std::fabs(q.y - 473) - 4)); }; float d = std::min(w(AXF, AZF, ARF, true), w(AXT, AZT, ART, false)); return std::max(std::max(d, b + 10.5f), 200 - q.z); }, V(-420, -920, 190), V(2920, 920, 760), 4.2f); }
PIEZA(c_pasos) { return pasosRueda(false); }
PIEZA(c_pasosT) { return pasosRueda(true); }
PIEZA(c_escape) { std::vector<V> c{ V(2760, 330, 250), V(2960, 334, 246), V(3200, 337, 240), V(3440, 337, 238) }; return tuboHueco(curva(c, 10), 47, 43.5f, 48); }
PIEZA(c_escapeT) { return mueve(aX(torno({ V2(0, 0), V2(44, 0), V2(44, 4), V2(0, 4) }, 40)), V(3180, 337, 240)); }
// Cierres rápidos del capó y del maletero, con su cable
PIEZA(c_pasadores) { Malla m; auto sobre = [&](Malla t, V p, float s) { V n = normalPiel(p, 5); m.une(haciaD(t, n, p)); (void)s; }; auto cierre = [&](V p, float s) { sobre(torno(redondea({ V2(26, -1), V2(26, 1.6f), V2(10, 3), V2(10, 12), V2(6, 13), V2(6, 22), V2(0, 24) }, { 0, 1, 1, 2, 1, 3, 0 }, false), 40), p, s); sobre(barrido(curva({ V(-30, -4, 9), V(0, 0, 10), V(30, 3, 9), V(44, 0, 7), V(30, -7, 7), V(10, -3, 8) }, 8), 1.8f, 8), p, s); }; for (int s = -1; s <= 1; s += 2) { cierre(V(-640, s * 520.f, zsup(-640, 520)), s); cierre(V(xsup(322, 706, 0, true), s * 322.f, 706), s); } return m; }
PIEZA(c_antenas) { Malla m; for (int s = -1; s <= 1; s += 2) { float x = 1262, y = s * 408.f, z = zsup(x, std::fabs(y)); m.une(mueve(torno(redondea({ V2(20, -4), V2(20, 4), V2(9, 15), V2(6, 30), V2(0, 31) }, { 0, 2, 3, 2, 0 }, false), 32), V(x, y, z))); std::vector<V> c; for (int i = 0; i <= 14; i++) { float t = i / 14.f; c.push_back(V(x + 120 * t * t * 0.9f + 30 * t, y + s * 6 * t, z + 22 + 330 * t)); } m.une(barrido(c, [](float t) { return mix(2.6f, 1.1f, t); }, 10)); } return m; }
// Torpedo negro entre el capó y la luna; por delante se mete bajo el capó
PIEZA(c_vierte) { return mallar([](V p) { V q = A(p); static const P2 bo{ { 335, -120 }, { 338, 130 }, { 350, 280 }, { 374, 430 }, { 410, 570 }, { 452, 664 }, { 476, 706 }, { 640, 706 }, { 640, -120 } }; float e = ext(bo, q.x, q.y); float b = cuerpo()(p); float h = b + 7 + 13 * sst(-4, 14, e); float d = std::fabs(h) * 0.92f - 1.8f; d = in(d, e - 24, 2); float pa = ext(PARABR, q.x, q.y); d = in(d, std::max(pa < 0 ? -pa - 6 : -100.f, q.y - 672), 2); d = std::max(d, 840 - p.z); if (e < 6) { float k = p.y - 14 * std::round(p.y / 14); d = re(d, std::max(caja2(V2(k, e + 24), V2(3.6f, 12), 3.5f), std::fabs(p.y - 180) - 210), 0.5f); } return d; }, V(290, -690, 830), V(600, 690, 1010), 1.6f); }
PIEZA(c_limpias) { Malla m; auto pt = [&](float x, float y, float h) { return V(x, y, zsup(x, std::fabs(y)) + h); }; auto brazo = [&](V2 a, V2 b, V2 h0, V2 h1) { std::vector<V> v; for (int i = 0; i <= 10; i++) { float t = i / 10.f; v.push_back(pt(mix(a.x, b.x, t), mix(a.y, b.y, t), mix(10, 26, std::sin(t * PI * 0.9f)))); } m.une(barrido(v, [](float s) { return mix(7.f, 4.f, s); }, 10)); std::vector<V> w; for (int i = 0; i <= 14; i++) { float t = i / 14.f; w.push_back(pt(mix(h0.x, h1.x, t), mix(h0.y, h1.y, t), 8)); } m.une(barrido(w, 4.6f, 8)); }; brazo({ 392, 330 }, { 470, -30 }, { 452, 240 }, { 500, -300 }); brazo({ 396, -250 }, { 520, -470 }, { 470, -270 }, { 600, -590 }); return m; }
PIEZA(c_matricula) { return mallar([](V p) { return caja(p, V(262, 56, 2), 2); }, V(-268, -62, -5), V(268, 62, 5), 1.6f); }
#define MITAD(n, f, L, H, h) PIEZA(n##I) { return par([](V p) { return std::max(f(p), p.y); }, L, H, h); } PIEZA(n##D) { return par([](V p) { return std::max(f(p), -p.y); }, L, H, h); }
static float fEspejo(V p) { V q = A(p); V c = q - V(672, 792, 992); c = rz(c, -8); float ex = c.x < 0 ? 112 : 58; float d = (len(V(c.x / ex, c.y / 74, c.z / 66)) - 1) * 60; d = in(d, c.x - 30, 5); float hu = std::max((len(V(c.x / 90, c.y / 67, c.z / 59)) - 1) * 55, 23 - c.x); d = re(d, hu, 1.5f); return un(d, capsula2(q, V(640, 688, 934), V(654, 752, 962), 22, 15), 20); }
static float fEspLuna(V p) { V q = A(p); V c = q - V(672, 792, 992); c = rz(c, -8); float d = (len(V(0, c.y / 66, c.z / 58)) - 1) * 55; return std::max(d, std::fabs(c.x - 24) - 3); }
static float fTirador(V p) { V q = A(p); float b = cuerpo()(p); float d = caja2(V2(q.x - 1604, q.z - 752), V2(52, 26), 22); float hu = std::max(d, std::max(b - 1, -(b + 14))); float marco = std::max(std::max(d - 6, -(d + 1)), std::max(b - 3, -(b + 12))); float asa = std::max(caja2(V2(q.x - 1608, q.z - 757), V2(46, 13), 12), std::fabs(b + 2) - 3.4f); (void)hu; return std::min(marco, std::min(asa, std::max(d, std::fabs(b + 13) - 2))); }
MITAD(c_espejos, fEspejo, V(540, -890, 900), V(740, 890, 1070), 2.4f)
MITAD(c_espejoLuna, fEspLuna, V(660, -880, 920), V(730, 880, 1060), 2.2f)
MITAD(c_tiradores, fTirador, V(1530, -880, 710), V(1680, 880, 790), 1.9f)
// Bañera interior oscura: suelo, laterales y techo por dentro
PIEZA(c_tina) { return par([](V p) { V q = A(p); float b = cuerpo()(p); float s = std::max(b + 24, -(b + 34)); s = std::max(s, std::max(-ventanas(p), -luneta(p))); float suelo = std::max(std::fabs(q.z - 262) - 5, b + 24); float bulk = std::max(std::fabs(q.x - 330 - (900 - q.z) * 0.10f) - 5, std::max(b + 24, q.z - 905)); float tras = std::max(std::fabs(q.x - 2560 - (q.z - 700) * 0.5f) - 5, std::max(b + 24, q.z - 960)); float d = std::min(std::min(s, suelo), std::min(bulk, tras)); d = std::max(d, 330 - q.x); d = std::max(d, -std::max(std::hypot(q.x - AXT, q.z - AZT) - ART - 14, 440 - q.y)); d = std::max(d, -std::max(std::hypot(q.x - AXF, q.z - AZF) - ARF - 14, 440 - q.y)); return std::max(d, q.x - 3300); }, V(310, -900, 240), V(3320, 900, 1390), 6.f); }
PIEZA(c_bajos) { return par([](V p) { V q = A(p); float b = cuerpo()(V(p.x, p.y, std::max(p.z, 215.f))); float d = std::max(std::fabs(q.z - 196) - 3.5f, b + 14); d = std::max(d, -std::max(std::hypot(q.x - AXT, q.z - AZT) - ART - 12, 470 - q.y)); d = std::max(d, -std::max(std::hypot(q.x - AXF, q.z - AZF) - ARF - 12, 470 - q.y)); return std::max(d, std::max(-820 - q.x, q.x - 2960)); }, V(-840, -900, 186), V(2970, 900, 206), 3.6f); }
// Vinilos blancos de las lunas y emblema rojo de la parrilla
PIEZA(c_rotLunas) { const Letras &S = letras("subaru"), &N = letras("nombres"); Malla m;
  auto capa = [&](std::function<float(V)> f, V lo, V hi) { m.une(par([&](V p) { float b = cuerpo()(p); return std::max(std::max(b + 0.5f, -(b + 6)), f(p)); }, lo, hi, 1.8f)); };
  capa([&](V p) { return S(-p.y + 292, (p.z - 1268) / 0.503f / 1.28f) * 0.62f; }, V(900, -310, 1258), V(1060, 310, 1330));
  capa([&](V p) { return S(p.y + 292, (p.z - 1272) / 0.50f / 1.08f) * 0.56f; }, V(2290, -310, 1262), V(2450, 310, 1324));
  for (int s = -1; s <= 1; s += 2) { capa([&](V p) { float u = s < 0 ? p.x - 1862 : 2246 - p.x; return S(u / 0.657f, (p.z - 966) / 0.75f) * 0.657f * 0.95f; }, V(1850, s < 0 ? -760 : 600, 958), V(2260, s < 0 ? -600 : 760, 1026)); capa([&](V p) { float u = s < 0 ? p.x - 1838 : 2050 - p.x; return N(u / 0.80f, (p.z - 1096) / 0.80f) * 0.77f; }, V(1826, s < 0 ? -720 : 520, 1036), V(2066, s < 0 ? -520 : 720, 1240)); }
  return m; }
PIEZA(c_rotSti) { const Letras& S = letras("sti"); return par([&](V p) { float b = cuerpo()(p); return std::max(std::max(b - 1.5f, -(b + 7)), S((-p.y + 74) / 0.80f, (p.z - 598) / 0.64f) * 0.6f); }, V(-830, -100, 585), V(-740, 100, 690), 1.1f); }
// PIRELLI sobre el intermitente: se proyecta en diagonal porque dobla la esquina del paragolpes
PIEZA(c_rotPar) { const Letras& S = letras("pirelli"); Malla m; for (int s = -1; s <= 1; s += 2) { const float a = 40 * PI / 180; V n(-std::cos(a), s * std::sin(a), 0), t(-s * -std::sin(a) * -1, 0, 0); t = V(std::sin(a), s * std::cos(a), 0); V c(-745, s * 742.f, 0); m.une(par([&](V p) { float b = cuerpo()(p); float u = dot(p - c, t) * (s > 0 ? -1.f : 1.f) * (s > 0 ? 1.f : 1.f); if (dot(normalPiel(p), n) < 0.2f) return 5.f; return std::max(std::max(b - 0.4f, -(b + 4)), S((u + 78) / 0.34f, (p.z - 487) / 0.34f) * 0.33f); }, V(-880, s > 0 ? 600 : -880, 478), V(-600, s > 0 ? 880 : -600, 530), 1.0f)); } return m; }
