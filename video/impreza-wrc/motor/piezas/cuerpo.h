// Volumen exterior del Subaru Impreza WRC 2000 (dos puertas) medido sobre el plano de Portugal 2000: 4.340 mm de largo,
// 1.770 de ancho, 1.390 de alto y 2.520 entre ejes. mm; x hacia atrás desde el eje delantero, y lateral, z altura.
#pragma once
#include "sdf.h"
// Tabla con interpolación cúbica suave (Hermite, tangentes por diferencias, sin sobrepasos)
struct Tab { std::vector<V2> p; std::vector<float> m, d; float x0 = 0, h = 2;
  Tab(std::vector<V2> l, float sig = 0) : p(l) { int n = (int)p.size(); std::vector<float> e(n); m.assign(n, 0); for (int i = 0; i + 1 < n; i++) e[i] = (p[i + 1].y - p[i].y) / (p[i + 1].x - p[i].x); for (int i = 1; i + 1 < n; i++) { float h0 = p[i].x - p[i - 1].x, h1 = p[i + 1].x - p[i].x; m[i] = e[i - 1] * e[i] <= 0 ? 0 : 3 * (h0 + h1) / ((2 * h1 + h0) / e[i - 1] + (h1 + 2 * h0) / e[i]); } m[0] = p[0].x == 0 && p[0].y == 0 ? 0 : e[0]; m[n - 1] = e[n - 2];
    if (sig > 0) { bool par = p[0].x == 0 && p[0].y == 0; x0 = p[0].x; int N = (int)((p[n - 1].x - x0) / h) + 2; std::vector<float> q(N); int K = (int)std::ceil(3 * sig / h); for (int i = 0; i < N; i++) { double a = 0, b = 0; for (int k = -K; k <= K; k++) { float w = std::exp(-0.5f * k * k * h * h / (sig * sig)); float x = x0 + (i + k) * h; if (par) x = std::fabs(x); float v = x < p[0].x ? p[0].y + (x - p[0].x) * m[0] : x > p[n - 1].x ? p[n - 1].y + (x - p[n - 1].x) * m[n - 1] : cruda(x); a += w * v; b += w; } q[i] = (float)(a / b); } if (par) { float c = q[0]; for (auto& v : q) v -= c; } d = q; } }
  float cruda(float x) const { int n = (int)p.size(); if (x <= p[0].x) return p[0].y; if (x >= p[n - 1].x) return p[n - 1].y; int i = 0, j = n - 1; while (j - i > 1) { int k = (i + j) / 2; (p[k].x <= x ? i : j) = k; } float l = p[i + 1].x - p[i].x, t = (x - p[i].x) / l, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * p[i].y + (t3 - 2 * t2 + t) * l * m[i] + (-2 * t3 + 3 * t2) * p[i + 1].y + (t3 - t2) * l * m[i + 1]; }
  float operator()(float x) const { if (d.empty()) return cruda(x); float t = (x - x0) / h; int N = (int)d.size(); if (t <= 0) return d[0]; if (t >= N - 1.001f) return d[N - 1]; int i = (int)t; t -= i; return mix(d[i], d[i + 1], t); } };
inline float s5(float a, float b, float x) { float t = cl((x - a) / (b - a)); return t * t * t * (t * (t * 6 - 15) + 10); }
namespace cz {
// Perfil superior en el eje: capó, base de la luna, cintura escondida y tapa del maletero
inline const Tab alto({ { -806, 660 }, { -780, 697 }, { -750, 726 }, { -700, 757 }, { -638, 789 }, { -560, 821 }, { -467, 851 }, { -380, 876 }, { -296, 896 }, { -210, 913 }, { -125, 926 }, { 0, 940 }, { 120, 950 }, { 240, 957 }, { 340, 961 }, { 420, 964 }, { 800, 966 }, { 2400, 967 }, { 2700, 968 }, { 2900, 968 }, { 3100, 965 }, { 3250, 961 }, { 3330, 956 }, { 3480, 945 } }, 16);
inline const Tab techo({ { 800, 1196 }, { 950, 1288 }, { 1062, 1338 }, { 1180, 1364 }, { 1320, 1381 }, { 1479, 1389 }, { 1700, 1391 }, { 1850, 1388 }, { 1988, 1381 }, { 2120, 1369 }, { 2219, 1354 }, { 2312, 1332 }, { 2500, 1284 }, { 2900, 1160 } }, 36);
// Morro en el eje (x según z) y su retranqueo hacia los lados: abajo el paragolpes, arriba la parrilla y los faros
inline const Tab morro({ { 60, -838 }, { 150, -858 }, { 190, -866 }, { 226, -868 }, { 250, -860 }, { 280, -838 }, { 309, -824 }, { 390, -819 }, { 440, -823 }, { 480, -838 }, { 515, -853 }, { 545, -858 }, { 568, -850 }, { 586, -824 }, { 600, -799 }, { 640, -786 }, { 700, -775 }, { 740, -755 }, { 800, -650 } }, 6);
inline const Tab morroY({ { 0, 0 }, { 200, 4 }, { 400, 17 }, { 550, 33 }, { 634, 55 }, { 720, 96 }, { 780, 142 }, { 819, 185 }, { 850, 238 }, { 872, 305 }, { 900, 430 } }, 22);
inline const Tab morroA({ { 0, 0 }, { 200, 3 }, { 382, 12 }, { 500, 32 }, { 600, 68 }, { 700, 128 }, { 760, 188 }, { 796, 250 }, { 830, 335 }, { 860, 440 }, { 885, 570 } }, 22);
// Trasera en el eje y su retranqueo
inline const Tab cola({ { 100, 3330 }, { 180, 3380 }, { 230, 3416 }, { 291, 3452 }, { 360, 3470 }, { 440, 3472 }, { 530, 3472 }, { 562, 3462 }, { 582, 3436 }, { 600, 3412 }, { 640, 3407 }, { 700, 3404 }, { 760, 3400 }, { 831, 3390 }, { 900, 3373 }, { 945, 3354 }, { 1100, 3270 } }, 8);
inline const Tab colaY({ { 0, 0 }, { 250, 5 }, { 400, 18 }, { 500, 34 }, { 600, 62 }, { 700, 108 }, { 760, 155 }, { 800, 202 }, { 830, 252 }, { 855, 312 }, { 880, 410 } }, 22);
// Costado estándar: semiancho según la altura y escala a lo largo
inline const Tab lado({ { 60, 770 }, { 150, 806 }, { 205, 826 }, { 300, 838 }, { 400, 843 }, { 500, 846 }, { 560, 848 }, { 585, 845 }, { 700, 841 }, { 760, 835 }, { 800, 826 }, { 840, 808 }, { 870, 785 }, { 900, 757 }, { 930, 728 }, { 1000, 700 } }, 9);
inline const Tab ladoX({ { -868, 0.86f }, { -600, 0.92f }, { -400, 0.948f }, { -200, 0.965f }, { 0, 0.977f }, { 300, 0.990f }, { 700, 1.0f }, { 1800, 1.0f }, { 2200, 0.996f }, { 2520, 0.988f }, { 2800, 0.976f }, { 3000, 0.962f }, { 3200, 0.94f }, { 3472, 0.90f } }, 60);
const float AXF = 4, AZF = 344, ARF = 372, AXT = 2520, AZT = 330, ART = 360; // pasos de rueda
// Habitáculo: semiancho según la altura y su escala longitudinal
inline const Tab cabina({ { 850, 757 }, { 915, 735 }, { 950, 717 }, { 1050, 673 }, { 1155, 621 }, { 1265, 557 }, { 1310, 526 }, { 1355, 482 }, { 1400, 430 } }, 14);
inline const Tab cabinaX({ { 380, 0.955f }, { 600, 0.975f }, { 900, 0.990f }, { 1300, 1.0f }, { 2000, 1.0f }, { 2300, 0.985f }, { 2600, 0.955f }, { 2800, 0.93f }, { 3000, 0.90f } }, 60);
inline float parabrisas(float x, float y) { float a = cl((x - 391) / 671); float yy = std::fabs(y) / mix(690, 505, a); float dx = mix(168, 96, a) * std::pow(yy, 2.3f); return 945 + 0.5827f * (x - 391 - dx) + 14 * 4 * a * (1 - a); }
inline float luna_t(float x, float y) { float a = cl((x - 2312) / 578); float yy = std::fabs(y) / mix(500, 640, a); float dx = mix(60, 150, a) * std::pow(yy, 2.4f); return 1319 - 0.578f * (x + dx - 2312) + 10 * 4 * a * (1 - a); }
// Aletas ensanchadas: bulto suave sobre el costado y labio alrededor del paso de rueda
inline float bulto(float x, float z) {
  float f = s5(-640, -450, x) * s5(560, 345, x), t = s5(1800, 2175, x) * s5(3400, 3000, x);
  float b = 46 * f + 48 * t; float rF = std::hypot(x - AXF, z - AZF) - ARF, rT = std::hypot(x - AXT, z - AZT) - ART;
  b += 24 * s5(292, 232, z) * s5(396, 452, x) * s5(2180, 2090, x);
  auto labio = [](float r) { return 11 * std::exp(-std::pow((r - 6) / 30, 2.f)); }; if (z > 210) b += labio(rF) * s5(-420, -380, x) + labio(rT); return b;
}
inline float semiancho(float x, float z) {
  float w = lado(z); w = mix(w, std::max(w, 838.f), s5(-330, -430, x)); float e = 3.5f * (1 - s5(556, 574, z)) * s5(300, 480, x) * s5(2150, 1900, x); // nervio lateral
  return w * ladoX(x) + bulto(x, z) + e;
}
inline float encima(float x, float y) { y = std::fabs(y); float t = s5(300, 900, x); float c1 = mix(0.000105f, 0.00005f, t), y0 = mix(620, 640, t), c2 = mix(20, 23, t); float u = std::max(0.f, y - y0) / 100;
  float nervio = 6 * s5(70, -70, y - (330 + (x + 780) * 0.24f)) * s5(-770, -300, x) * s5(330, 40, x); return alto(x) - c1 * y * y - c2 * u * u - 6 * s5(-770, -300, x) * s5(330, 40, x) + nervio; }
inline float fuera(V p) {
  float x = p.x, y = std::fabs(p.y), z = p.z; float a = y - semiancho(x, z);
  float mz = s5(575, 612, z); float mx = morro(z) + mix(morroY(y), morroA(y), mz); float b = (mx - x) * mix(0.96f, 0.60f, s5(350, 820, y));
  float cx = cola(z) - colaY(y); float c = (x - cx) * mix(0.96f, 0.62f, s5(400, 850, y));
  float top = (z - encima(x, y)) * 0.95f; float q = in(a, top, 46); q = in(q, b, mix(30, 14, s5(540, 600, z) * s5(720, 660, z))); q = in(q, c, 26);
  // Habitáculo
  float wg = cabina(z) * cabinaX(x); float g = (y - wg) * 0.90f; float t = z - (techo(x) - 50 * std::pow(y / 480, 2.3f)); float ws = (z - parabrisas(x, y)) * 0.864f, lu = (z - luna_t(x, y)) * 0.866f;
  float h = in(g, t, 58); h = in(h, ws, 40); h = in(h, lu, 34); h = std::max(h, 760 - z);
  float r = su(q, h, 0.5f + 34 * s5(2180, 2420, x) * (1 - s5(2860, 2960, x))); return std::max(r, 100 - z);
}
}
// Campo de distancias en rejilla con muestreo B-spline cúbico: superficies continuas en curvatura
struct Campo { V o; float h; int nx, ny, nz; std::vector<float> d;
  float at(int x, int y, int z) const { y = y < 0 ? -y : y; x = std::clamp(x, 0, nx - 1); y = std::min(y, ny - 1); z = std::clamp(z, 0, nz - 1); return d[((size_t)z * ny + y) * nx + x]; }
  float operator()(V p) const { float X = (p.x - o.x) / h, Y = std::fabs(p.y) / h, Z = (p.z - o.z) / h; int x = (int)std::floor(X), y = (int)std::floor(Y), z = (int)std::floor(Z); float fx = X - x, fy = Y - y, fz = Z - z; auto B = [](float t, float* w) { float a = 1 - t; w[0] = a * a * a / 6; w[1] = (3 * t * t * t - 6 * t * t + 4) / 6; w[2] = (3 * a * a * a - 6 * a * a + 4) / 6; w[3] = t * t * t / 6; }; float wx[4], wy[4], wz[4]; B(fx, wx); B(fy, wy); B(fz, wz); float s = 0; for (int k = 0; k < 4; k++) for (int j = 0; j < 4; j++) { float r = 0; for (int i = 0; i < 4; i++) r += wx[i] * at(x + i - 1, y + j - 1, z + k - 1); s += r * wy[j] * wz[k]; } return s; } };
const Campo& cuerpo();
