// Túnel de viento por cálculo: método de Boltzmann en red (D3Q19) sobre la forma del Raptor T1+, con suelo móvil y ruedas girando.
// Uso: bin/tunel guiñada° pasos_previos pasos_media salida.bin
#include <vector>
#include <array>
#include <string>
#include <cmath>
#include <cstring>
#include <algorithm>
#include <cstdio>
#include "malla.h"
#include "obj/tunel_ispc.h"
#include <chrono>
#include <thread>
#include <barrier>
static const float PI = 3.14159265f; struct V { float x, y, z; V(float a = 0, float b = 0, float c = 0) : x(a), y(b), z(c) {} };
template <class F> void paralelo(int n, F f) { for (int i = 0; i < n; i++) f(i); }
static const int C[19][3] = { {0,0,0},{1,0,0},{-1,0,0},{0,1,0},{0,-1,0},{0,0,1},{0,0,-1},{1,1,0},{-1,-1,0},{1,-1,0},{-1,1,0},{1,0,1},{-1,0,-1},{1,0,-1},{-1,0,1},{0,1,1},{0,-1,-1},{0,1,-1},{0,-1,1} };
static float Wt(int i) { return i == 0 ? 1.f / 3 : i < 7 ? 1.f / 18 : 1.f / 36; } static int op(int i) { return i == 0 ? 0 : (i % 2 ? i + 1 : i - 1); }
int main(int ac, char** av) {
  float yaw = atof(av[1]) * PI / 180; int N0 = atoi(av[2]), N1 = atoi(av[3]); const char* out = av[4]; const float h = 40, U = ac > 5 ? atof(av[5]) : 0.06f, CS = 0.17f; const int nx = 250, ny = 152, nz = 92; const V o(-3000 + h / 2, -(ny - 2) / 2 * h + h / 2, h / 2); // con una capa de borde
  size_t N = (size_t)nx * ny * nz; const int sy = nx, sz = nx * ny; auto id = [&](int x, int y, int z) { return (size_t)z * sz + (size_t)y * sy + x; }; auto P = [&](int x, int y, int z) { return V(o.x + (x - 1) * h, o.y + (y - 1) * h, o.z + (z - 1) * h); };
  std::vector<uint8_t> S(N, 0); // 1 cuerpo, 2/3 rueda delantera/trasera, 9 borde
  int nt = 4;
  // Volumen macizo del coche: contorno lateral y altura de la carrocería tomados de las mallas reales; los pasos de rueda y los bajos quedan abiertos
  const int GX = 130, GZ = 50, GY = 32; const float gr = 40; auto ix = [&](float v) { return (int)std::floor((v + 900) / gr); }; std::vector<float> anc(GX * GZ, 0), alt(GX * GY, 0);
  for (const char* n : { "k_capo", "k_techo", "k_marco", "k_montante", "k_tapa", "k_puerta", "k_puertaI", "k_aleta", "k_garra", "k_flanco", "k_estribo", "k_negro", "k_luna", "k_vidrio", "k_vidrioI", "k_boca", "k_visera", "n_bisel", "n_tapaF", "n_barra" }) { Malla m; if (!m.lee(std::string("../build/mallas/") + n + ".msh")) { printf("falta %s\n", n); return 1; }
    auto pone = [&](float x, float y, float z) { x *= 1000; y *= 1000; z *= 1000; int i = ix(x), k = (int)(z / gr), j = (int)(std::fabs(y) / gr); if (i < 0 || i >= GX || k < 0 || k >= GZ || j >= GY) return; anc[i * GZ + k] = std::max(anc[i * GZ + k], std::fabs(y)); alt[i * GY + j] = std::max(alt[i * GY + j], z); };
    for (size_t t = 0; t + 2 < m.idx.size(); t += 3) { const float *A = &m.pos[m.idx[t] * 3], *B = &m.pos[m.idx[t + 1] * 3], *D = &m.pos[m.idx[t + 2] * 3]; float l = 0; for (int q = 0; q < 3; q++) l = std::max({ l, std::fabs(A[q] - B[q]), std::fabs(A[q] - D[q]), std::fabs(B[q] - D[q]) }); int s_ = std::max(1, (int)std::ceil(l * 1000 / 18)); for (int a = 0; a <= s_; a++) for (int b = 0; a + b <= s_; b++) { float u = a / (float)s_, v = b / (float)s_, w = 1 - u - v; pone(A[0] * w + B[0] * u + D[0] * v, A[1] * w + B[1] * u + D[1] * v, A[2] * w + B[2] * u + D[2] * v); } } }
  for (int i = 0; i < GX; i++) { for (int k = GZ - 2; k >= 0; k--) if (anc[i * GZ + k] == 0) anc[i * GZ + k] = anc[i * GZ + k + 1]; float m = 0; for (int j = GY - 1; j >= 0; j--) { m = std::max(m, alt[i * GY + j]); if (alt[i * GY + j] == 0) alt[i * GY + j] = m; } }
  for (int z = 0; z < nz; z++) for (int y = 0; y < ny; y++) for (int x = 0; x < nx; x++) { size_t k = id(x, y, z); if (x == 0 || y == 0 || z == 0 || x == nx - 1 || y == ny - 1 || z == nz - 1) { S[k] = 9; continue; } if (getenv("SINC")) continue; V p = P(x, y, z); float ay = std::fabs(p.y); int i = ix(p.x), q = (int)(p.z / gr), j = (int)(ay / gr);
    if (i >= 0 && i < GX && q < GZ && j < GY && p.z > (p.x < -300 ? 400 + (-300 - p.x) * 0.9f : p.x > 3300 ? 430 + (p.x - 3300) * 0.8f : 400)) { bool s_ = ay < anc[i * GZ + q] + 8 && p.z < alt[i * GY + j] + 8; float a = std::hypot(p.x, p.z - 500), b = std::hypot(p.x - 3080, p.z - 500); if (ay > 560 && ((a < 640 && p.z < 1000) || (b < 640 && p.z < 1020))) s_ = false; if (s_) S[k] = 1; }
    if (std::fabs(ay - 990) < 165) { if (std::hypot(p.x, p.z - 457) < 467) S[k] = 2; else if (std::hypot(p.x - 3080, p.z - 457) < 467) S[k] = 3; } }
  std::vector<uint32_t> M(N, 0); struct Pared { size_t k; int i; float c; }; std::vector<Pared> mov; const float ux = U * std::cos(yaw), uy = U * std::sin(yaw); size_t fl = 0;
  for (int z = 0; z < nz; z++) for (int y = 0; y < ny; y++) for (int x = 0; x < nx; x++) { size_t k = id(x, y, z); if (S[k]) { M[k] = 0x80000000u; continue; } fl++; for (int i = 1; i < 19; i++) { int X = x - C[i][0], Y = y - C[i][1], Z = z - C[i][2]; size_t q = id(X, Y, Z); int s = S[q]; if (Z == 0 && s == 9) { /* suelo que acompaña al aire: reflexión especular en la capa fantasma */ } else if (s && s != 9) { M[k] |= 1u << i; if (s > 1) { V p1 = P(x, y, z), p2 = P(X, Y, Z), p((p1.x + p2.x) / 2, (p1.y + p2.y) / 2, (p1.z + p2.z) / 2); float xc = s == 2 ? 0 : 3080; float vx = -ux * (p.z - 457) / 467, vz = ux * (p.x - xc) / 467; mov.push_back({ k, op(i), 6 * Wt(i) * (C[i][0] * vx + C[i][2] * vz) }); } } } }
  printf("celdas %zu, aire %zu, paredes móviles %zu\n", N, fl, mov.size()); fflush(stdout);
  std::vector<float> A[2][19]; float *F[2][19]; auto eq = [&](int i, float r, float u, float v, float w) { float d = 3 * (C[i][0] * u + C[i][1] * v + C[i][2] * w); return Wt(i) * r * (1 + d + 0.5f * d * d - 1.5f * (u * u + v * v + w * w)); };
  for (int b = 0; b < 2; b++) for (int i = 0; i < 19; i++) { A[b][i].resize(N + 32); F[b][i] = A[b][i].data() + ((i * 7) % 16); float e = eq(i, 1, ux, uy, 0); std::fill(F[b][i], F[b][i] + N, e); }
  std::vector<float> T0(nx, 0.5f + 3 * (ac > 6 ? atof(av[6]) : 8e-4f)); for (int x = nx - 46; x < nx; x++) T0[x] += 0.25f * std::pow((x - nx + 46) / 46.f, 2.f); std::vector<float> R(N * 4, 0.f);
  int tot = N0 + N1, med = 0; auto t0 = std::chrono::steady_clock::now(); std::barrier bar(nt); std::vector<std::thread> th;
  auto hilo = [&](int t) { for (int s = 0; s < tot; s++) { float **a = F[s & 1], **b = F[(s + 1) & 1];
      if (t == 0) for (auto& p : mov) a[p.i][p.k] += p.c; 
      { int n = nz - 2, z0 = 1 + n * t / nt, z1 = 1 + n * (t + 1) / nt; bar.arrive_and_wait(); for (int z = z0; z < z1; z++) for (int y = 1; y < ny - 1; y++) ispc::fila(nx, id(0, y, z), sy, sz, (const float**)a, b, M.data(), T0.data(), CS * CS); 
        if (t == 0) for (int y = 0; y < ny; y++) for (auto [i, j] : { std::pair{ 5, 6 }, { 11, 13 }, { 14, 12 }, { 15, 17 }, { 18, 16 } }) std::memcpy(b[i] + id(0, y, 0), b[j] + id(0, y, 1), nx * 4);
        // salida: gradiente nulo
        for (int z = z0; z < z1; z++) for (int y = 1; y < ny - 1; y++) { size_t k = id(nx - 1, y, z); for (int i = 0; i < 19; i++) b[i][k] = b[i][k - 1]; }
        if (s >= N0 && s % 8 == 0) { for (int z = z0; z < z1; z++) for (int y = 1; y < ny - 1; y++) ispc::media(nx, id(0, y, z), sy, sz, (const float**)b, M.data(), R.data()); } }
      bar.arrive_and_wait(); if (t == 0) { if (s >= N0 && s % 8 == 0) med++; if (s % (tot > 2000 ? 1000 : 150) == 0) { size_t k = id(nx - 60, ny / 2, 20); float r = 0, u = 0; for (int i = 0; i < 19; i++) r += b[i][k], u += b[i][k] * C[i][0]; double q = std::chrono::duration<double>(std::chrono::steady_clock::now() - t0).count(); float rm = 9, rM = 0; for (size_t j = 0; j < N; j += 7) if (!S[j]) { float a = 0; for (int i = 0; i < 19; i++) a += b[i][j]; rm = std::min(rm, a); rM = std::max(rM, a); } printf("%5d  %.1f s  %.0f Mcel/s  estela u/U %.3f rho %.3f…%.3f\n", s, q, (s + 1) * (double)fl / q * 1e-6, u / r / U, rm, rM); fflush(stdout); } } } };
  for (int t = 0; t < nt; t++) th.emplace_back(hilo, t); for (auto& t : th) t.join();
  for (size_t k = 0; k < N; k++) { float m = 1.f / std::max(med, 1); if (S[k]) { R[k * 4 + 3] = S[k] == 9 ? 1 : 0; if (S[k] == 9) R[k * 4] = ux / U, R[k * 4 + 1] = uy / U; continue; } R[k * 4] *= m / U; R[k * 4 + 1] *= m / U; R[k * 4 + 2] *= m / U; R[k * 4 + 3] = 1 + (R[k * 4 + 3] * m - 1) / (1.5f * U * U); } // velocidades en unidades de la del coche; presión como 1 + Cp
  FILE* f = fopen(out, "wb"); int d[4] = { nx, ny, nz, 0 }; float g[4] = { (o.x - h) * 0.001f, (o.y - h) * 0.001f, (o.z - h) * 0.001f, h * 0.001f }; fwrite(d, 4, 4, f); fwrite(g, 4, 4, f); fwrite(R.data(), 4, R.size(), f); fwrite(S.data(), 1, S.size(), f); fclose(f);
  printf("listo %s\n", out);
}
