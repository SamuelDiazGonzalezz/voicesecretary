// Volumen exterior del Peugeot 206 WRC medido sobre el plano de cuatro vistas y comprobado con tres fotos (cámara ajustada por puntos).
// mm; x hacia atrás desde el eje delantero, y lateral (y<0 lado izquierdo), z altura con el coche en reglaje de asfalto: 4.005 de largo, 1.770 de ancho y 2.475 entre ejes.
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
// Las tablas van en las cotas del plano (u, v, w). Las tres fotos ajustadas en conjunto dan la escala vertical (0,9486), el cabeceo y el sitio de la carrocería sobre los ejes.
const float KZ = 0.9486f, Z0 = 278.4f, CAB = 0.008f, KY = 1.009f, DX = 25;
inline float uP(float x) { x += DX; return x < 0 ? x * 0.981f : x > 2475 ? 2475 + (x - 2475) * 0.975f : x; } inline float xR(float u) { return (u < 0 ? u / 0.981f : u > 2475 ? 2475 + (u - 2475) / 0.975f : u) - DX; }
inline float wP(float x, float z) { return (z - Z0 - (x - 1240) * CAB) / KZ + 325; } inline float zR(float u, float w) { return Z0 + (w - 325) * KZ + (xR(u) - 1240) * CAB; }
inline V pl(V p) { return V(uP(p.x), std::fabs(p.y) / KY, wP(p.x, p.z)); }
// Perfil superior en el eje: capó, torpedo y cintura escondida
inline const Tab alto({ { -840, 596 }, { -760, 663 }, { -700, 709 }, { -640, 748 }, { -600, 766 }, { -560, 783 }, { -520, 799 }, { -480, 815 }, { -440, 830 }, { -400, 845 }, { -360, 860 }, { -320, 874 }, { -280, 889 }, { -240, 900 }, { -200, 911 }, { -160, 922 }, { -120, 932 }, { -80, 942 }, { -40, 951 }, { 0, 960 }, { 40, 969 }, { 80, 976 }, { 120, 981 }, { 160, 984 }, { 220, 986 }, { 300, 984 }, { 500, 972 }, { 800, 962 }, { 2300, 966 }, { 2600, 985 }, { 2850, 1010 }, { 3000, 1020 } }, 16);
inline const Tab techo({ { 300, 1150 }, { 500, 1230 }, { 640, 1285 }, { 760, 1332 }, { 850, 1361 }, { 930, 1376 }, { 995, 1386 }, { 1070, 1406 }, { 1178, 1427 }, { 1285, 1442 }, { 1392, 1455 }, { 1497, 1463 }, { 1640, 1467 }, { 1760, 1466 }, { 1880, 1463 }, { 2000, 1457 }, { 2120, 1447 }, { 2240, 1435 }, { 2360, 1419 }, { 2440, 1405 }, { 2520, 1389 }, { 2700, 1345 } }, 30);
// Morro en el eje (u según w) y su retranqueo hacia los lados: abajo el paragolpes, arriba la calandra y los faros
inline const Tab morro({ { 60, -770 }, { 110, -802 }, { 130, -816 }, { 150, -826 }, { 200, -835 }, { 250, -837 }, { 300, -838 }, { 400, -838 }, { 455, -837 }, { 485, -834 }, { 505, -826 }, { 516, -808 }, { 526, -782 }, { 534, -768 }, { 546, -760 }, { 562, -752 }, { 580, -746 }, { 600, -741 }, { 640, -726 }, { 680, -704 }, { 712, -681 }, { 740, -653 }, { 770, -604 }, { 810, -520 } }, 6);
inline const Tab morroY({ { 0, 0 }, { 200, 12 }, { 336, 36 }, { 420, 55 }, { 491, 76 }, { 593, 116 }, { 662, 156 }, { 730, 196 }, { 785, 236 }, { 815, 276 }, { 836, 330 }, { 860, 430 } }, 20);
inline const Tab morroA({ { 0, 0 }, { 200, 13 }, { 312, 36 }, { 400, 52 }, { 475, 68 }, { 540, 90 }, { 590, 114 }, { 640, 154 }, { 700, 222 }, { 740, 280 }, { 780, 330 }, { 820, 370 }, { 870, 420 } }, 22);
// Trasera en el eje, del paragolpes al techo, y su retranqueo: paragolpes, portón y luna
inline const Tab cola({ { 60, 3060 }, { 130, 3095 }, { 196, 3105 }, { 250, 3110 }, { 300, 3113 }, { 350, 3118 }, { 420, 3126 }, { 462, 3131 }, { 490, 3127 }, { 515, 3113 }, { 540, 3093 }, { 560, 3075 }, { 580, 3063 }, { 610, 3057 }, { 640, 3050 }, { 690, 3041 }, { 740, 3033 }, { 820, 3022 }, { 870, 3009 }, { 920, 2984 }, { 962, 2950 }, { 1000, 2908 }, { 1066, 2846 }, { 1140, 2774 }, { 1213, 2694 }, { 1283, 2600 }, { 1338, 2512 }, { 1390, 2420 }, { 1470, 2270 } }, 9);
inline const Tab colaY({ { 0, 0 }, { 300, 14 }, { 480, 42 }, { 600, 70 }, { 700, 100 }, { 780, 128 }, { 860, 158 }, { 900, 176 } }, 20);
inline const Tab colaP({ { 0, 0 }, { 300, 25 }, { 450, 66 }, { 600, 114 }, { 700, 150 }, { 800, 190 }, { 880, 225 } }, 24);
// Esquina trasera: tercera cara en diagonal (0.56, 0.83) con el apoyo medido en las siluetas de las fotos. Por debajo de 535 es el paragolpes; el salto hasta 575 es su repisa
inline const Tab esquina({ { 60, 2290 }, { 130, 2326 }, { 250, 2348 }, { 350, 2358 }, { 463, 2366 }, { 526, 2370 }, { 540, 2360 }, { 556, 2336 }, { 575, 2306 }, { 600, 2288 }, { 635, 2267 }, { 687, 2234 }, { 741, 2214 }, { 793, 2201 }, { 837, 2180 }, { 870, 2155 }, { 920, 2112 }, { 1000, 2040 }, { 1100, 1960 } }, 7);
inline const Tab colaA({ { 0, 0 }, { 300, 15 }, { 480, 48 }, { 580, 98 }, { 640, 138 }, { 715, 192 }, { 755, 248 }, { 780, 320 }, { 800, 420 } }, 22);
// Costado estándar: semiancho según la altura y escala a lo largo
inline const Tab lado({ { 60, 772 }, { 120, 794 }, { 150, 806 }, { 190, 815 }, { 230, 815 }, { 300, 813 }, { 420, 814 }, { 520, 815 }, { 600, 816 }, { 680, 816 }, { 740, 814 }, { 790, 807 }, { 840, 793 }, { 880, 773 }, { 905, 756 }, { 935, 738 }, { 1000, 712 } }, 9);
inline const Tab ladoX({ { -868, 0.93f }, { -500, 0.955f }, { -200, 0.975f }, { 0, 0.985f }, { 400, 0.998f }, { 700, 1.0f }, { 1800, 1.0f }, { 2200, 0.995f }, { 2475, 0.985f }, { 2800, 0.965f }, { 3000, 0.945f }, { 3140, 0.92f } }, 60);
// Pasos de rueda, en cotas reales
const float AXF = -25, AZF = 310, ARF = 365, AXT = 2477, AZT = 302, ART = 374;
// Habitáculo: semiancho según la altura y su escala longitudinal
inline const Tab cabina({ { 860, 762 }, { 905, 748 }, { 935, 741 }, { 970, 736 }, { 1000, 730 }, { 1040, 721 }, { 1070, 711 }, { 1100, 699 }, { 1130, 686 }, { 1160, 671 }, { 1190, 657 }, { 1220, 643 }, { 1250, 628 }, { 1280, 610 }, { 1310, 593 }, { 1340, 575 }, { 1370, 552 }, { 1400, 524 }, { 1450, 470 } }, 14);
inline const Tab cabinaX({ { 380, 0.985f }, { 600, 1.0f }, { 1000, 1.0f }, { 1800, 1.0f }, { 2100, 0.985f }, { 2300, 0.96f }, { 2500, 0.925f }, { 2700, 0.90f }, { 2900, 0.885f } }, 60);
inline float parabrisas(float x, float y) { x += 50; float a = cl((x - 245) / 785); float yy = y / mix(600, 540, a); float dx = mix(100, 58, a) * std::pow(yy, 2.4f); return 1000 + 0.4955f * (x - 245 - dx) + 28 * 4 * a * (1 - a) - 14 * s5(250, 500, x) * (1 - s5(870, 1050, x)); }
// Aletas ensanchadas: bulto suave sobre el costado y cara plana alrededor del paso de rueda
inline float bulto(float x, float z, float X, float Z) {
  float f = s5(520, 240, x), t = s5(1690, 2170, x), b = 66 * f + 66 * t; auto labio = [](float r) { return 5 * (s5(-30, 0, r) - s5(30, 52, r)); };
  return b + labio(std::hypot(X - AXF, Z - AZF) - ARF) + labio(std::hypot(X - AXT, Z - AZT) - ART);
}
inline float semiancho(float x, float z, float X, float Z) { float w = lado(z); float d = s5(430, 300, x) + s5(1860, 2060, x); w = mix(w, std::max(w, 812.f), d * s5(330, 260, z)); float lx = ladoX(x); lx = mix(lx, std::max(lx, 0.99f), s5(590, 540, z) * s5(2600, 2800, x)); return w * lx + bulto(x, z, X, Z); }
inline float suavemas(float x, float k) { return x > 6 * k ? x : k * std::log1p(std::exp(x / k)); }
// Capó: casi plano en el centro, con un nervio que va del faro a la esquina del parabrisas y cae hacia la aleta
inline float encima(float x, float y) { float yr = 495 + (std::clamp(x, -640.f, 260.f) + 475) * 0.27f; float t = s5(500, 900, x); float cap = 0.000085f * y * y + 0.20f * suavemas(y - yr, 14) + 2.2f * std::exp(-std::pow((y - yr) / 26, 2.f)) * -1; return alto(x) - mix(cap, 0.00003f * y * y, t); }
inline float fuera(V p) {
  V q = pl(p); float x = q.x, y = q.y, z = q.z; float a = y - semiancho(x, z, p.x, p.z);
  float mz = s5(548, 572, z); float ya = morroA(y) + s5(560, 760, z) * 90 * s5(700, 860, y); float mx = mix(morro(z), mix(morro(z), -838 + (z - 548) * 0.55f, s5(700, 860, y)), mz) + mix(morroY(y), ya, mz); float b = (mx - x) * mix(0.96f, 0.60f, s5(350, 820, y));
  float gl = s5(960, 1040, z), re = s5(480, 500, z) * s5(600, 575, z), es = s5(518, 532, z) * s5(600, 580, z); float cx = cola(z) - mix(colaY(y), mix(colaP(y), colaA(y) * mix(1, 0.80f, gl), s5(850, 1000, z)), s5(540, 580, z));
  float c = (x - cx) * mix(mix(0.95f, 0.80f, re), 0.62f, s5(400, 850, y) * s5(850, 1000, z)) * mix(1, 0.62f, gl); float di = (0.56f * x + 0.83f * y - esquina(z)) * mix(0.82f, 0.55f, es);
  float top = (z - encima(x, y)) * 0.95f; float del = s5(300, -200, x); float r = in(a, top, mix(120, 90, del)); r = in(r, b, mix(26, 12, s5(548, 580, z))); r = in(r, c, 24); r = in(r, di, mix(34, 20, s5(560, 530, z)));
  // Habitáculo
  float wg = cabina(z) * cabinaX(x); float g = (y - wg) * 0.90f; float t = z - (techo(x) - 34 * std::pow(y / 480, 2.3f)); float ws = (z - parabrisas(x, y)) * 0.89f;
  float h = in(g, t, 52); h = in(h, ws, 34); h = in(h, c, 34); h = std::max(h, 760 - z);
  r = su(r, h, 6 + 70 * s5(1900, 2350, x) * s5(1080, 980, z)); return std::max(r, 100 - z);
}
}
// Campo de distancias en rejilla con muestreo B-spline cúbico: superficies continuas en curvatura
struct Campo { V o; float h; int nx, ny, nz; std::vector<float> d;
  float at(int x, int y, int z) const { y = y < 0 ? -y : y; x = std::clamp(x, 0, nx - 1); y = std::min(y, ny - 1); z = std::clamp(z, 0, nz - 1); return d[((size_t)z * ny + y) * nx + x]; }
  float operator()(V p) const { float X = (p.x - o.x) / h, Y = std::fabs(p.y) / h, Z = (p.z - o.z) / h; int x = (int)std::floor(X), y = (int)std::floor(Y), z = (int)std::floor(Z); float fx = X - x, fy = Y - y, fz = Z - z; auto B = [](float t, float* w) { float a = 1 - t; w[0] = a * a * a / 6; w[1] = (3 * t * t * t - 6 * t * t + 4) / 6; w[2] = (3 * a * a * a - 6 * a * a + 4) / 6; w[3] = t * t * t / 6; }; float wx[4], wy[4], wz[4]; B(fx, wx); B(fy, wy); B(fz, wz); float s = 0; for (int k = 0; k < 4; k++) for (int j = 0; j < 4; j++) { float r = 0; for (int i = 0; i < 4; i++) r += wx[i] * at(x + i - 1, y + j - 1, z + k - 1); s += r * wy[j] * wz[k]; } return s; } };
const Campo& cuerpo();
