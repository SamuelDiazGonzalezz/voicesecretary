#include "cuerpo.h"
#include <mutex>
static Campo hace() {
  Campo c; c.h = 8; c.o = V(-920, 0, 40); c.nx = 520; c.ny = 122; c.nz = 176; size_t N = (size_t)c.nx * c.ny * c.nz; c.d.resize(N); std::vector<float> f(N);
  auto id = [&](int x, int y, int z) { return ((size_t)z * c.ny + y) * c.nx + x; };
  paralelo(c.nz, [&](int z) { for (int y = 0; y < c.ny; y++) for (int x = 0; x < c.nx; x++) f[id(x, y, z)] = cz::fuera(V(c.o.x + x * c.h, y * c.h, c.o.z + z * c.h)); });
  // Distancia real: exacta junto a la superficie y propagada por barridos
  std::vector<char> fijo(N, 0); paralelo(c.nz, [&](int z) { for (int y = 0; y < c.ny; y++) for (int x = 0; x < c.nx; x++) { float v = f[id(x, y, z)]; bool cerca = false; float g[3]; int q[3] = { x, y, z }, n[3] = { c.nx, c.ny, c.nz }; for (int a = 0; a < 3; a++) { int s[3] = { x, y, z }, t[3] = { x, y, z }; if (a == 1 && y == 0) { t[1] = 1; g[1] = 0; if ((f[id(x, 1, z)] > 0) != (v > 0)) cerca = true; continue; } s[a] = std::max(q[a] - 1, 0); t[a] = std::min(q[a] + 1, n[a] - 1); float fa = f[id(s[0], s[1], s[2])], fb = f[id(t[0], t[1], t[2])]; if ((fa > 0) != (v > 0) || (fb > 0) != (v > 0)) cerca = true; g[a] = (fb - fa) / ((t[a] - s[a]) * c.h); } float gl = std::sqrt(g[0] * g[0] + g[1] * g[1] + g[2] * g[2]); size_t i = id(x, y, z); if (cerca) { fijo[i] = 1; c.d[i] = v / std::max(gl, 0.25f); } else c.d[i] = v > 0 ? 1e6f : -1e6f; } });
  auto u = [&](int x, int y, int z) -> float { if (x < 0 || x >= c.nx || z < 0 || z >= c.nz || y >= c.ny) return 1e6f; if (y < 0) y = 1; return std::fabs(c.d[id(x, y, z)]); };
  for (int s = 0; s < 8; s++) { int x0 = s & 1 ? c.nx - 1 : 0, dx = s & 1 ? -1 : 1, y0 = s & 2 ? c.ny - 1 : 0, dy = s & 2 ? -1 : 1, z0 = s & 4 ? c.nz - 1 : 0, dz = s & 4 ? -1 : 1; for (int z = z0; z >= 0 && z < c.nz; z += dz) for (int y = y0; y >= 0 && y < c.ny; y += dy) for (int x = x0; x >= 0 && x < c.nx; x += dx) { size_t i = id(x, y, z); if (fijo[i]) continue; float a = std::min(u(x - 1, y, z), u(x + 1, y, z)), b = std::min(u(x, y - 1, z), u(x, y + 1, z)), e = std::min(u(x, y, z - 1), u(x, y, z + 1)); float v[3] = { a, b, e }; std::sort(v, v + 3); float h = c.h, r = v[0] + h; if (r > v[1]) { float q = 2 * h * h - (v[0] - v[1]) * (v[0] - v[1]); r = 0.5f * (v[0] + v[1] + std::sqrt(std::max(q, 0.f))); if (r > v[2]) { float S = v[0] + v[1] + v[2], Q = S * S - 3 * (v[0] * v[0] + v[1] * v[1] + v[2] * v[2] - h * h); r = (S + std::sqrt(std::max(Q, 0.f))) / 3; } } float w = std::fabs(c.d[i]); if (r < w) c.d[i] = c.d[i] > 0 ? r : -r; } }
  return c;
}
const Campo& cuerpo() { static Campo c = hace(); return c; }
// Bulto exterior de comprobación con los pasos de rueda
PIEZA(coche_bulto) { const Campo& c = cuerpo(); return mallar([&](V p) { float d = c(p); V q = p; q.y = std::fabs(q.y); d = re(d, cil(std::hypot(q.x - 8, q.z - 325), q.y - 960, 377, 330), 4); d = re(d, cil(std::hypot(q.x - 2486, q.z - 316), q.y - 960, 364, 330), 4); return std::max(d, 134 - p.z); }, V(-900, -960, 100), V(3170, 960, 1420), 8.f); }
