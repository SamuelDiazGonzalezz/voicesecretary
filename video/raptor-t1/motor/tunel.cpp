// Túnel de viento por cálculo: método de Boltzmann en red (D3Q19) sobre la forma del 206 WRC, con suelo móvil y ruedas girando.
// Uso: bin/tunel guiñada° pasos_previos pasos_media salida.bin
#include "piezas/cuerpo.h"
#include "malla.h"
#include "obj/tunel_ispc.h"
#include <chrono>
#include <thread>
#include <barrier>
Piezas& registro() { static Piezas p; return p; }
static const int C[19][3] = { {0,0,0},{1,0,0},{-1,0,0},{0,1,0},{0,-1,0},{0,0,1},{0,0,-1},{1,1,0},{-1,-1,0},{1,-1,0},{-1,1,0},{1,0,1},{-1,0,-1},{1,0,-1},{-1,0,1},{0,1,1},{0,-1,-1},{0,1,-1},{0,-1,1} };
static float Wt(int i) { return i == 0 ? 1.f / 3 : i < 7 ? 1.f / 18 : 1.f / 36; } static int op(int i) { return i == 0 ? 0 : (i % 2 ? i + 1 : i - 1); }
int main(int ac, char** av) {
  float yaw = atof(av[1]) * PI / 180; int N0 = atoi(av[2]), N1 = atoi(av[3]); const char* out = av[4]; const float h = 32, U = ac > 5 ? atof(av[5]) : 0.06f, CS = 0.17f; const V o(-2900 + h / 2, -2304 + h / 2, h / 2); const int nx = 302, ny = 146, nz = 82; // con una capa de borde
  size_t N = (size_t)nx * ny * nz; const int sy = nx, sz = nx * ny; auto id = [&](int x, int y, int z) { return (size_t)z * sz + (size_t)y * sy + x; }; auto P = [&](int x, int y, int z) { return V(o.x + (x - 1) * h, o.y + (y - 1) * h, o.z + (z - 1) * h); };
  std::vector<uint8_t> S(N, 0); // 1 cuerpo, 2/3 rueda delantera/trasera, 9 borde
  const Campo& c = cuerpo(); int nt = 4;
  paralelo(nz, [&](int z) { for (int y = 0; y < ny; y++) for (int x = 0; x < nx; x++) { size_t k = id(x, y, z); if (x == 0 || y == 0 || z == 0 || x == nx - 1 || y == ny - 1 || z == nz - 1) { S[k] = 9; continue; } V p = P(x, y, z); if (p.x < -960 || p.x > 3560 || std::fabs(p.y) > 1000 || p.z > 1480) continue; V q(p.x, std::fabs(p.y), p.z);
    bool s = c(p) < 0 && p.z > 160; if (s) { float a = std::hypot(q.x - cz::AXF, q.z - cz::AZF), b = std::hypot(q.x - cz::AXT, q.z - cz::AZT); if (q.y > 600 && (a < cz::ARF || b < cz::ART)) s = false;
      if (q.x < -560 && q.y < 540 && q.z > 186 && q.z < 380) s = false; if (q.x > -760 && q.x < -290 && q.y < 480 && q.z > 215 && q.z < 690) s = false; if (q.x > -480 && q.x < -300 && q.y < 480 && q.z > 420) s = false; if (q.x > -520 && q.x < -430 && q.y < 128 && q.z > 420) s = false; } // conducto: boca del paragolpes, radiadores y rejillas del capó
    if (getenv("SINC")) continue; if (s) S[k] = 1; if (std::fabs(q.y - 757) < 108) { if (std::hypot(q.x, q.z - 306) < 306) S[k] = 2; else if (std::hypot(q.x - 2475, q.z - 306) < 306) S[k] = 3; } } });
  if (!getenv("SINC")) for (const char* n : { "c_aleron", "c_labio", "c_espejosI", "c_espejosD" }) { Malla m; if (!m.lee(std::string("../build/mallas/") + n + ".msh")) { printf("falta %s\n", n); return 1; } for (int i = 0; i < m.nv(); i++) { int x = (int)std::floor((m.pos[i * 3] * 1000 - o.x) / h + 1.5f), y = (int)std::floor((m.pos[i * 3 + 1] * 1000 - o.y) / h + 1.5f), z = (int)std::floor((m.pos[i * 3 + 2] * 1000 - o.z) / h + 1.5f); if (S[id(x, y, z)] == 0) S[id(x, y, z)] = 1; } }
  std::vector<uint32_t> M(N, 0); struct Pared { size_t k; int i; float c; }; std::vector<Pared> mov; const float ux = U * std::cos(yaw), uy = U * std::sin(yaw); size_t fl = 0;
  for (int z = 0; z < nz; z++) for (int y = 0; y < ny; y++) for (int x = 0; x < nx; x++) { size_t k = id(x, y, z); if (S[k]) { M[k] = 0x80000000u; continue; } fl++; for (int i = 1; i < 19; i++) { int X = x - C[i][0], Y = y - C[i][1], Z = z - C[i][2]; size_t q = id(X, Y, Z); int s = S[q]; if (Z == 0 && s == 9) { /* suelo que acompaña al aire: reflexión especular en la capa fantasma */ } else if (s && s != 9) { M[k] |= 1u << i; if (s > 1) { V p = (P(x, y, z) + P(X, Y, Z)) * 0.5f; float xc = s == 2 ? 0 : 2475; float vx = -ux * (p.z - 306) / 306, vz = ux * (p.x - xc) / 306; mov.push_back({ k, op(i), 6 * Wt(i) * (C[i][0] * vx + C[i][2] * vz) }); } } } }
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
