// Volumen exterior del Polo R WRC a partir de los perfiles medidos en el plano acotado (2.480 mm entre ejes, 3.976 de
// largo, 1.820 de ancho) y en la foto técnica de perfil. mm; x hacia atrás desde el eje delantero, y lateral, z altura.
#pragma once
#include "sdf.h"
// Tabla con interpolación cúbica suave (Hermite, tangentes por diferencias, sin sobrepasos)
struct Tab { std::vector<V2> p; std::vector<float> m; Tab(std::initializer_list<V2> l) : p(l) { int n = (int)p.size(); std::vector<float> d(n); m.assign(n, 0); for (int i = 0; i + 1 < n; i++) d[i] = (p[i + 1].y - p[i].y) / (p[i + 1].x - p[i].x); for (int i = 1; i + 1 < n; i++) { float h0 = p[i].x - p[i - 1].x, h1 = p[i + 1].x - p[i].x; m[i] = d[i - 1] * d[i] <= 0 ? 0 : 3 * (h0 + h1) / ((2 * h1 + h0) / d[i - 1] + (h1 + 2 * h0) / d[i]); } m[0] = d[0]; m[n - 1] = d[n - 2]; }
  float operator()(float x) const { int n = (int)p.size(); if (x <= p[0].x) return p[0].y; if (x >= p[n - 1].x) return p[n - 1].y; int i = 0, j = n - 1; while (j - i > 1) { int k = (i + j) / 2; (p[k].x <= x ? i : j) = k; } float h = p[i + 1].x - p[i].x, t = (x - p[i].x) / h, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * p[i].y + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * p[i + 1].y + (t3 - t2) * h * m[i + 1]; } };
namespace cz {
// Perfil superior en el eje: capó
inline const Tab capo{ { -760, 655 }, { -724, 690 }, { -660, 722 }, { -601, 747 }, { -498, 789 }, { -395, 825 }, { -292, 852 }, { -189, 873 }, { -86, 889 }, { 17, 902 }, { 120, 914 }, { 202, 924 }, { 400, 940 } };
inline const Tab techo{ { 700, 1190 }, { 860, 1244 }, { 928, 1262 }, { 1100, 1303 }, { 1260, 1329 }, { 1480, 1350 }, { 1700, 1357 }, { 1811, 1357 }, { 2000, 1350 }, { 2143, 1338 }, { 2364, 1311 }, { 2585, 1281 }, { 2900, 1236 } };
// Morro en el eje (x según z) y su retranqueo hacia los lados, abajo (paragolpes) y arriba (faros)
inline const Tab morro{ { 60, -846 }, { 130, -850 }, { 190, -851 }, { 300, -853 }, { 440, -851 }, { 492, -843 }, { 530, -822 }, { 562, -790 }, { 600, -766 }, { 650, -743 }, { 700, -716 }, { 800, -650 } };
inline const Tab morroY{ { 0, 0 }, { 150, 3 }, { 272, 12 }, { 390, 32 }, { 490, 62 }, { 600, 125 }, { 716, 243 }, { 790, 345 }, { 850, 445 }, { 895, 560 }, { 920, 700 } };
inline const Tab morroA{ { 0, 0 }, { 200, 5 }, { 320, 16 }, { 420, 40 }, { 510, 78 }, { 600, 140 }, { 670, 225 }, { 725, 345 }, { 770, 480 }, { 800, 600 } };
// Trasera en el eje y su retranqueo
inline const Tab cola{ { 100, 2960 }, { 167, 3010 }, { 250, 3052 }, { 311, 3078 }, { 410, 3112 }, { 500, 3122 }, { 565, 3112 }, { 622, 3070 }, { 680, 3034 }, { 764, 3030 }, { 830, 3024 }, { 896, 3006 }, { 960, 2968 }, { 1018, 2906 }, { 1100, 2782 }, { 1228, 2588 }, { 1300, 2480 } };
inline const Tab colaY{ { 0, 0 }, { 200, 7 }, { 350, 22 }, { 500, 60 }, { 627, 115 }, { 700, 168 }, { 782, 250 }, { 850, 330 }, { 910, 420 } };
// Costado sin aletines: semiancho según la altura relativa a la cintura, y escala a lo largo del coche
inline const Tab lado{ { 60, 786 }, { 130, 806 }, { 180, 817 }, { 300, 827 }, { 450, 832 }, { 600, 832 }, { 720, 828 }, { 780, 820 }, { 820, 807 }, { 850, 788 }, { 880, 762 }, { 915, 738 }, { 1000, 700 }, { 1100, 655 } };
inline const Tab ladoX{ { -853, 0.80f }, { -600, 0.83f }, { -400, 0.875f }, { -200, 0.925f }, { 0, 0.960f }, { 200, 0.984f }, { 400, 0.996f }, { 800, 1.0f }, { 1600, 1.0f }, { 2000, 0.994f }, { 2300, 0.975f }, { 2600, 0.945f }, { 2800, 0.915f }, { 2950, 0.885f }, { 3123, 0.84f } };
inline const Tab cintura{ { -800, 862 }, { 200, 872 }, { 464, 884 }, { 1039, 916 }, { 1812, 975 }, { 2560, 1034 }, { 3000, 1060 } };
// Aletines: semiancho exterior, línea de arranque (arriba) y arista exterior
inline const Tab anchoF{ { -853, 560 }, { -728, 640 }, { -610, 740 }, { -520, 805 }, { -440, 858 }, { -360, 893 }, { -280, 907 }, { -200, 910 }, { 170, 910 }, { 235, 902 }, { 290, 878 }, { 340, 846 }, { 385, 826 }, { 420, 815 } };
inline const Tab altoF{ { -560, 640 }, { -480, 688 }, { -380, 728 }, { -200, 752 }, { 0, 757 }, { 120, 752 }, { 220, 732 }, { 300, 696 }, { 360, 640 }, { 400, 570 } };
inline const Tab bajoF{ { -560, 575 }, { -480, 622 }, { -380, 662 }, { -200, 690 }, { 0, 698 }, { 120, 692 }, { 220, 668 }, { 300, 624 }, { 360, 556 }, { 400, 470 } };
inline const Tab anchoT{ { 2030, 812 }, { 2075, 830 }, { 2115, 856 }, { 2160, 886 }, { 2210, 903 }, { 2270, 910 }, { 2600, 910 }, { 2700, 905 }, { 2770, 890 }, { 2830, 855 }, { 2890, 808 }, { 2960, 745 }, { 3060, 620 } };
inline const Tab altoT{ { 2060, 520 }, { 2100, 604 }, { 2160, 664 }, { 2230, 716 }, { 2320, 760 }, { 2475, 782 }, { 2620, 766 }, { 2740, 720 }, { 2830, 664 }, { 2910, 600 }, { 3000, 540 } };
inline const Tab bajoT{ { 2060, 420 }, { 2100, 512 }, { 2160, 582 }, { 2230, 638 }, { 2320, 682 }, { 2475, 704 }, { 2620, 690 }, { 2740, 648 }, { 2830, 596 }, { 2910, 536 }, { 3000, 480 } };
// Habitáculo: semiancho según altura y su escala longitudinal
inline const Tab cabina{ { 800, 772 }, { 880, 744 }, { 1000, 700 }, { 1130, 646 }, { 1240, 596 }, { 1290, 570 }, { 1330, 540 }, { 1400, 490 } };
inline const Tab cabinaX{ { 0, 0.965f }, { 400, 0.990f }, { 800, 1.0f }, { 1800, 1.0f }, { 2100, 0.990f }, { 2350, 0.968f }, { 2600, 0.935f }, { 2800, 0.90f }, { 3000, 0.86f } };
inline float parabrisas(float x, float y) { float a = cl((x - 100) / 790); float dx = mix(143, 12, a) * (y * y) / (660 * 660); float c = 12 * 4 * a * (1 - a); return 893 + 0.4656f * (x - 106 - dx) + c; }
inline float fuera(V p) {
  float x = p.x, y = std::fabs(p.y), z = p.z;
  // Cuerpo bajo: costado con aletines, morro, cola, capó
  float zr = z - (cintura(x) - 872) * sst(620, 800, z); float w = lado(zr) * ladoX(x);
  if (x < 440) { float s = cl((altoF(x) - z) / (altoF(x) - bajoF(x))); s = s * s * (3 - 2 * s) * 0.45f + s * 0.55f; w = mix(w, std::max(w, anchoF(x)), s * sst(425, 385, x)); }
  if (x > 2030) { float s = cl((altoT(x) - z) / (altoT(x) - bajoT(x))); s = s * s * (3 - 2 * s) * 0.45f + s * 0.55f; w = mix(w, std::max(w, anchoT(x)), s); }
  // Remate inferior del paragolpes delantero y del trasero
  float a = (y - w);
  float mz = sst(520, 640, z); float mx = morro(z) + mix(morroY(y), morroA(y), mz); float b = (mx - x) * mix(0.72f, 0.62f, sst(400, 800, y));
  float cx = cola(z) - colaY(y) * mix(1.0f, 1.12f, sst(600, 800, z)); float c = (x - cx) * mix(0.90f, 0.62f, sst(400, 850, y));
  float zc = capo(x) - 0.000085f * y * y - 30 * sst(-420, -760, x) * (y / 600) * (y / 600); float d = (z - zc) * 0.93f;
  float zb = cintura(x) + 24; float e = z - zb; // tapa a la altura de la cintura, detrás del capó
  float top = x < 60 ? d : x > 260 ? e : mix(d, e, sst(60, 260, x));
  float q = in(a, top, 58); q = in(q, b, 46); q = in(q, c, 40);
  // Cabina
  float wg = cabina(z) * cabinaX(x); float g = (y - wg) * 0.92f; float t = z - (techo(x) - 46 * std::pow(y / 560, 2.3f)); float ws = (z - parabrisas(x, y)) * 0.906f; float lun = (x - (cola(z) - colaY(y) * 1.1f)) * 0.60f;
  float h = in(g, t, 62); h = in(h, ws, 46); h = in(h, lun, 34); h = std::max(h, 700 - z);
  float r = su(q, h, 34); return std::max(r, 100 - z);
}
}
// Campo de distancias en rejilla con muestreo B-spline cúbico: superficies continuas en curvatura
struct Campo { V o; float h; int nx, ny, nz; std::vector<float> d;
  float at(int x, int y, int z) const { y = y < 0 ? -y : y; x = std::clamp(x, 0, nx - 1); y = std::min(y, ny - 1); z = std::clamp(z, 0, nz - 1); return d[((size_t)z * ny + y) * nx + x]; }
  float operator()(V p) const { float X = (p.x - o.x) / h, Y = std::fabs(p.y) / h, Z = (p.z - o.z) / h; int x = (int)std::floor(X), y = (int)std::floor(Y), z = (int)std::floor(Z); float fx = X - x, fy = Y - y, fz = Z - z; auto B = [](float t, float* w) { float a = 1 - t; w[0] = a * a * a / 6; w[1] = (3 * t * t * t - 6 * t * t + 4) / 6; w[2] = (3 * a * a * a - 6 * a * a + 4) / 6; w[3] = t * t * t / 6; }; float wx[4], wy[4], wz[4]; B(fx, wx); B(fy, wy); B(fz, wz); float s = 0; for (int k = 0; k < 4; k++) for (int j = 0; j < 4; j++) { float r = 0; for (int i = 0; i < 4; i++) r += wx[i] * at(x + i - 1, y + j - 1, z + k - 1); s += r * wy[j] * wz[k]; } return s; } };
const Campo& cuerpo();
