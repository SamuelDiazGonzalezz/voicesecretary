// Volumen exterior del Polo R WRC a partir de los perfiles medidos en el plano acotado (2.480 mm entre ejes, 3.976 de
// largo, 1.820 de ancho) y en la foto técnica de perfil. mm; x hacia atrás desde el eje delantero, y lateral, z altura.
#pragma once
#include "sdf.h"
// Tabla con interpolación cúbica suave (Hermite, tangentes por diferencias, sin sobrepasos)
struct Tab { std::vector<V2> p; std::vector<float> m; Tab(std::initializer_list<V2> l) : p(l) { int n = (int)p.size(); std::vector<float> d(n); m.assign(n, 0); for (int i = 0; i + 1 < n; i++) d[i] = (p[i + 1].y - p[i].y) / (p[i + 1].x - p[i].x); for (int i = 1; i + 1 < n; i++) { float h0 = p[i].x - p[i - 1].x, h1 = p[i + 1].x - p[i].x; m[i] = d[i - 1] * d[i] <= 0 ? 0 : 3 * (h0 + h1) / ((2 * h1 + h0) / d[i - 1] + (h1 + 2 * h0) / d[i]); } m[0] = p[0].x == 0 && p[0].y == 0 ? 0 : d[0]; m[n - 1] = d[n - 2]; }
  float operator()(float x) const { int n = (int)p.size(); if (x <= p[0].x) return p[0].y; if (x >= p[n - 1].x) return p[n - 1].y; int i = 0, j = n - 1; while (j - i > 1) { int k = (i + j) / 2; (p[k].x <= x ? i : j) = k; } float h = p[i + 1].x - p[i].x, t = (x - p[i].x) / h, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * p[i].y + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * p[i + 1].y + (t3 - t2) * h * m[i + 1]; } };
namespace cz {
// Perfil superior en el eje: capó
inline const Tab capo{ { -760, 655 }, { -724, 690 }, { -660, 722 }, { -601, 747 }, { -498, 789 }, { -395, 825 }, { -292, 852 }, { -189, 873 }, { -86, 889 }, { 17, 902 }, { 120, 914 }, { 202, 924 }, { 400, 940 } };
inline const Tab techo{ { 700, 1190 }, { 860, 1244 }, { 928, 1262 }, { 1100, 1303 }, { 1260, 1329 }, { 1480, 1350 }, { 1700, 1357 }, { 1811, 1357 }, { 2000, 1350 }, { 2143, 1338 }, { 2364, 1311 }, { 2585, 1281 }, { 2900, 1236 } };
// Morro en el eje (x según z) y su retranqueo hacia los lados, abajo (paragolpes) y arriba (faros)
inline const Tab morro{ { 60, -846 }, { 130, -850 }, { 190, -851 }, { 300, -853 }, { 440, -851 }, { 492, -843 }, { 530, -822 }, { 562, -790 }, { 600, -766 }, { 650, -743 }, { 700, -716 }, { 800, -650 } };
inline const Tab morroY{ { 0, 0 }, { 200, 5 }, { 300, 15 }, { 350, 30 }, { 410, 55 }, { 460, 85 }, { 510, 115 }, { 560, 145 }, { 600, 175 }, { 640, 205 }, { 680, 245 }, { 715, 285 }, { 745, 325 }, { 770, 365 }, { 795, 405 }, { 850, 480 }, { 920, 620 } };
inline const Tab morroA{ { 0, 0 }, { 200, 3 }, { 300, 10 }, { 380, 19 }, { 450, 34 }, { 500, 55 }, { 560, 95 }, { 610, 137 }, { 650, 185 }, { 690, 246 }, { 715, 305 }, { 728, 365 }, { 745, 440 }, { 780, 560 } };
// Trasera en el eje y su retranqueo
inline const Tab cola{ { 100, 2960 }, { 167, 3010 }, { 250, 3052 }, { 311, 3078 }, { 410, 3112 }, { 500, 3122 }, { 565, 3112 }, { 622, 3070 }, { 680, 3034 }, { 764, 3030 }, { 830, 3024 }, { 896, 3006 }, { 960, 2968 }, { 1018, 2906 }, { 1100, 2782 }, { 1228, 2588 }, { 1300, 2480 } };
inline const Tab colaY{ { 0, 0 }, { 200, 7 }, { 350, 22 }, { 500, 60 }, { 627, 115 }, { 700, 168 }, { 782, 250 }, { 850, 330 }, { 910, 420 } };
// Costado sin aletines: semiancho según la altura normalizada (800 = arista del hombro, 882 = cintura) y escala a lo largo
inline const Tab lado{ { 60, 780 }, { 130, 803 }, { 180, 815 }, { 300, 828 }, { 450, 835 }, { 600, 835 }, { 700, 832 }, { 760, 829 }, { 800, 822 }, { 826, 802 }, { 855, 772 }, { 882, 748 }, { 940, 722 }, { 1000, 700 }, { 1100, 655 } };
inline const Tab ladoX{ { -853, 0.80f }, { -600, 0.83f }, { -400, 0.872f }, { -200, 0.918f }, { 0, 0.952f }, { 200, 0.980f }, { 400, 0.996f }, { 800, 1.0f }, { 1600, 1.0f }, { 2000, 0.994f }, { 2300, 0.978f }, { 2600, 0.950f }, { 2800, 0.920f }, { 2950, 0.888f }, { 3123, 0.84f } };
inline const Tab cintura{ { -800, 862 }, { 200, 872 }, { 464, 884 }, { 1039, 916 }, { 1812, 975 }, { 2560, 1034 }, { 3000, 1060 } };
inline const Tab hombro{ { -800, 748 }, { -300, 778 }, { 0, 794 }, { 464, 815 }, { 1039, 841 }, { 1812, 876 }, { 2560, 900 }, { 3000, 908 } };
inline float znorm(float x, float z) { float h = hombro(x), c = cintura(x); if (z <= 600) return z; if (z <= h) return 600 + (z - 600) * 200 / (h - 600); if (z <= c) return 800 + (z - h) * 82 / (c - h); return 882 + z - c; }
// Planta exterior del paragolpes delantero con sus aletines, y de los traseros
inline const Tab plantaF{ { -853, 0 }, { -848, 200 }, { -838, 300 }, { -823, 350 }, { -798, 410 }, { -768, 460 }, { -738, 510 }, { -708, 560 }, { -678, 600 }, { -648, 640 }, { -608, 680 }, { -568, 715 }, { -528, 745 }, { -488, 770 }, { -448, 796 }, { -405, 828 }, { -362, 861 }, { -325, 885 }, { -285, 903 }, { -215, 910 }, { 180, 910 }, { 236, 901 }, { 280, 877 }, { 330, 843 }, { 380, 812 }, { 440, 780 } };
inline const Tab plantaT{ { 2050, 780 }, { 2090, 812 }, { 2130, 838 }, { 2175, 872 }, { 2215, 895 }, { 2270, 910 }, { 2640, 910 }, { 2740, 904 }, { 2800, 882 }, { 2850, 842 }, { 2900, 790 }, { 2960, 712 } };
const float AXF = 8, AZF = 350, ARF = 377, AXT = 2494, AZT = 346, ART = 373; // pasos de rueda
// Habitáculo: semiancho según altura y su escala longitudinal
inline const Tab cabina{ { 800, 772 }, { 880, 746 }, { 1000, 701 }, { 1130, 647 }, { 1240, 597 }, { 1290, 571 }, { 1330, 541 }, { 1400, 490 } };
inline const Tab cabinaX{ { 0, 0.965f }, { 400, 0.990f }, { 800, 1.0f }, { 1800, 1.0f }, { 2100, 0.990f }, { 2350, 0.968f }, { 2600, 0.935f }, { 2800, 0.90f }, { 3000, 0.86f } };
inline float parabrisas(float x, float y) { float a = cl((x - 100) / 790); float dx = mix(143, 12, a) * (y * y) / (660 * 660); float c = 12 * 4 * a * (1 - a); return 893 + 0.4656f * (x - 106 - dx) + c; }
// Aletín delantero con la esquina del paragolpes: cara lateral vertical y caída tendida por encima de la arista del paso
inline const std::vector<V2>& poliF() { static std::vector<V2> v = [] { std::vector<V2> o; for (float x = -852.9f; x < -849; x += 0.8f) o.push_back(V2(x, plantaF(x))); for (float x = -848; x < -780; x += 6) o.push_back(V2(x, plantaF(x))); for (float x = -780; x <= 440; x += 20) o.push_back(V2(x, plantaF(x))); o.push_back(V2(600, 700)); o.push_back(V2(600, -400)); o.push_back(V2(-852.9f, -400)); return o; }(); return v; }
inline const std::vector<V2>& poliT() { static std::vector<V2> v = [] { std::vector<V2> o; o.push_back(V2(1800, 0)); o.push_back(V2(1800, 700)); for (float x = 2050; x <= 2960; x += 18) o.push_back(V2(x, plantaT(x))); o.push_back(V2(3000, 600)); o.push_back(V2(3000, 0)); return o; }(); return v; }
inline float aletinF(V p) {
  float x = p.x, y = std::fabs(p.y), z = p.z; if (x > 470) return 200; float r = std::hypot(x - AXF, z - AZF); float ang = std::atan2(x - AXF, std::max(z - AZF, -200.f)) * 180 / PI;
  float Re = ARF + mix(17, 13, cl((ang + 70) / 140)), Rc = mix(424, 462, cl((ang + 65) / 130)); float dxn = std::max(0.f, morro(z) + 853); float ab = sst(520, 120, z) * 44 * sst(-300, -430, x) * sst(-840, -600, x);
  float lat = poli(poliF(), V2(x - dxn, y + ab)); float alto = std::max(z - 588, 0.f); float dr = r - Re; if (x < -330) dr = mix(dr, std::max(dr - 60, alto), sst(-330, -500, x)); // delante, el hombro horizontal bajo el faro
  float k = 112 / (Rc - Re) * 1.10f; float cai = std::max(dr, -60.f) * k; float d = in(lat, (lat + cai) / std::sqrt(1 + k * k), 24); return std::max(d, x - 440);
}
inline float aletinT(V p) {
  float x = p.x, y = std::fabs(p.y), z = p.z; if (x < 1990) return 200; float r = std::hypot(x - AXT, z - AZT); float lat = poli(poliT(), V2(x, y));
  float Re = ART + 14 + 34 * sst(2620, 2850, x), k = 1.85f; float dr = r - Re; if (x > 2620) dr = mix(dr, (z - (690 - (x - 2620) * 0.24f)), sst(2620, 2800, x));
  float d = in(lat, (lat + std::max(dr, -60.f) * k) / std::sqrt(1 + k * k), 24);
  if (x > 2700) d = in(d, (568 + (x - 2850) * 0.10f) - z, 10); // detrás de la rueda, el aletín acaba en quilla
  d = std::max(d, 640 - y); return std::max(d, x - (cola(std::min(z, 600.f)) + 6 - colaY(y)));
}
inline float fuera(V p) {
  float x = p.x, y = std::fabs(p.y), z = p.z;
  // Cuerpo: costado, morro, cola y capó
  float w = lado(znorm(x, z)) * ladoX(x); if (x > 2700 && z < 640) w = std::min(w, mix(w, 772 - (640 - z) * 0.06f, sst(2700, 2830, x)));
  float a = (y - w);
  float mz = sst(540, 610, z); float mx = morro(z) + mix(morroY(y), morroA(y), mz); float b = (mx + 14 * (1 - sst(470, 560, z)) - x) * mix(0.72f, 0.62f, sst(400, 800, y));
  float cx = cola(z) - colaY(y) * mix(1.0f, 1.12f, sst(600, 800, z)); float c = (x - cx) * mix(0.90f, 0.62f, sst(400, 850, y));
  float nervio = 6 * sst(34, -34, y - (372 + (x + 760) * 0.17f)) * sst(-770, -250, x) * sst(200, -150, x); // nervios en V del capó
  float zc = capo(x) - 5 + nervio - 0.000082f * y * y - 30 * sst(-420, -760, x) * (y / 600) * (y / 600); float d = (z - zc) * 0.93f;
  float zb = cintura(x) + 24; float e = z - zb;
  float top = x < 60 ? d : x > 260 ? e : mix(d, e, sst(60, 260, x));
  float q = in(a, top, 52); q = in(q, b, 38); q = in(q, c, 36);
  float fl = un(aletinF(p), aletinT(p)); fl = in(fl, top, 30); q = su(q, fl, 22);
  // Cabina
  float wg = cabina(z) * cabinaX(x); float g = (y - wg) * 0.92f; float t = z - (techo(x) - 46 * std::pow(y / 560, 2.3f)); float ws = (z - parabrisas(x, y)) * 0.906f; float lun = c;
  float h = in(g, t, 62); h = in(h, ws, 46); h = in(h, lun, 34); h = std::max(h, 700 - z);
  float r = su(q, h, 0.5f + 30 * (1 - sst(2480, 2640, x))); return std::max(r, 100 - z);
}
}
// Campo de distancias en rejilla con muestreo B-spline cúbico: superficies continuas en curvatura
struct Campo { V o; float h; int nx, ny, nz; std::vector<float> d;
  float at(int x, int y, int z) const { y = y < 0 ? -y : y; x = std::clamp(x, 0, nx - 1); y = std::min(y, ny - 1); z = std::clamp(z, 0, nz - 1); return d[((size_t)z * ny + y) * nx + x]; }
  float operator()(V p) const { float X = (p.x - o.x) / h, Y = std::fabs(p.y) / h, Z = (p.z - o.z) / h; int x = (int)std::floor(X), y = (int)std::floor(Y), z = (int)std::floor(Z); float fx = X - x, fy = Y - y, fz = Z - z; auto B = [](float t, float* w) { float a = 1 - t; w[0] = a * a * a / 6; w[1] = (3 * t * t * t - 6 * t * t + 4) / 6; w[2] = (3 * a * a * a - 6 * a * a + 4) / 6; w[3] = t * t * t / 6; }; float wx[4], wy[4], wz[4]; B(fx, wx); B(fy, wy); B(fz, wz); float s = 0; for (int k = 0; k < 4; k++) for (int j = 0; j < 4; j++) { float r = 0; for (int i = 0; i < 4; i++) r += wx[i] * at(x + i - 1, y + j - 1, z + k - 1); s += r * wy[j] * wz[k]; } return s; } };
const Campo& cuerpo();
