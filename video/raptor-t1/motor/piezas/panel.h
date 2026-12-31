// Paneles de carrocería: superficies trazadas entre líneas guía medidas en los planos, recortadas con contornos y con el grueso real de la fibra.
#pragma once
#include "sdf.h"
#include <array>
#include <unordered_map>
struct Hoja { std::vector<V> p, n; std::vector<std::array<int, 3>> t; };
using Guia = std::vector<V>;
inline V cr(V a, V b, V c, V d, float t) { // Catmull-Rom centrípeta
  float t0 = 0, t1 = std::sqrt(std::max(len(b - a), 1e-3f)), t2 = t1 + std::sqrt(std::max(len(c - b), 1e-3f)), t3 = t2 + std::sqrt(std::max(len(d - c), 1e-3f)); float s = t1 + (t2 - t1) * t;
  auto m = [&](V p, V q, float x, float y) { return p * ((y - s) / (y - x)) + q * ((s - x) / (y - x)); }; V A = m(a, b, t0, t1), B = m(b, c, t1, t2), C = m(c, d, t2, t3); return m(m(A, B, t0, t2), m(B, C, t1, t3), t1, t2); }
// g[i][j]: línea i (a lo ancho), estación j (a lo largo). r[i]: medio ancho del acuerdo en la línea i. b[i]: flecha del tramo i→i+1 hacia fuera. viva: estaciones con quiebro vivo.
struct Loft { std::vector<Guia> g; std::vector<float> r, b; std::vector<int> viva; float h = 12; float fuera = 1; };
inline void normales(Hoja& H) { H.n.assign(H.p.size(), V()); for (auto& t : H.t) { V a = H.p[t[0]], b = H.p[t[1]], c = H.p[t[2]]; V n = cross(b - a, c - a); if (len(n) < 1e-9f) continue; n = norm(n); for (int k = 0; k < 3; k++) { V q = H.p[t[k]], u = norm(H.p[t[(k + 1) % 3]] - q), w = norm(H.p[t[(k + 2) % 3]] - q); H.n[t[k]] = H.n[t[k]] + n * std::acos(cl(dot(u, w), -1, 1)); } } for (auto& n : H.n) n = norm(n); }
inline Hoja loft(const Loft& L) {
  int N = (int)L.g.size(), M = (int)L.g[0].size(); auto viva = [&](int j) { return j <= 0 || j >= M - 1 || std::find(L.viva.begin(), L.viva.end(), j) != L.viva.end(); };
  std::vector<std::vector<V>> G(N); for (int j = 0; j < M - 1; j++) { float l = 0; for (auto& g : L.g) l = std::max(l, len(g[j + 1] - g[j])); int n = std::max(2, (int)std::ceil(l / L.h)); for (int i = 0; i < N; i++) { auto& g = L.g[i]; V b = g[j], c = g[j + 1], a = viva(j) ? (viva(j + 1) ? b * 2 - c : b * 2 - c + (c - (g[j + 2] + b) * 0.5f) * 0.6f) : g[j - 1], d = viva(j + 1) ? (viva(j) ? c * 2 - b : c * 2 - b + (b - (g[j - 1] + c) * 0.5f) * 0.6f) : g[j + 2]; for (int k = 0; k < n + (j == M - 2); k++) G[i].push_back(cr(a, b, c, d, k / (float)n)); } }
  int U = (int)G[0].size(); std::vector<int> ns(N - 1); for (int i = 0; i < N - 1; i++) { float l = 0; for (int u = 0; u < U; u++) l = std::max(l, len(G[i + 1][u] - G[i][u])); ns[i] = std::max(2, (int)std::ceil(l / L.h)); }
  auto R = [&](int i) { return i > 0 && i < N - 1 && i < (int)L.r.size() ? L.r[i] : 0.f; }; auto B = [&](int i) { return i < (int)L.b.size() ? L.b[i] : 0.f; }; const int NC = 8; Hoja H; int W = 0;
  for (int u = 0; u < U; u++) { std::vector<V> q(N); for (int i = 0; i < N; i++) q[i] = G[i][u]; std::vector<V> f; V Tu = [&] { int a = std::max(u - 1, 0), b = std::min(u + 1, U - 1); V s; for (int i = 0; i < N; i++) s = s + (G[i][b] - G[i][a]); return norm(s); }();
    std::vector<V> d(N - 1), nb(N - 1); std::vector<float> l(N - 1); for (int i = 0; i < N - 1; i++) { d[i] = q[i + 1] - q[i]; l[i] = len(d[i]); d[i] = l[i] > 1e-5f ? d[i] * (1 / l[i]) : V(0, 0, 0); nb[i] = norm(cross(Tu, d[i])) * L.fuera; }
    auto en = [&](int i, float s) { return q[i] + d[i] * (l[i] * s) + nb[i] * (4 * B(i) * s * (1 - s)); };
    std::vector<float> sa(N), sb(N); for (int i = 0; i < N; i++) { float r = R(i); sa[i] = i > 0 && r > 0 ? std::min(r / std::max(l[i - 1], 1e-3f), 0.45f) : 0; sb[i] = i < N - 1 && r > 0 ? std::min(r / std::max(l[i], 1e-3f), 0.45f) : 0; }
    for (int i = 0; i < N - 1; i++) { if (i > 0 && R(i) > 0) { V a = en(i - 1, 1 - sa[i]), c = en(i, sb[i]), m = q[i]; if (B(i - 1) != 0 || B(i) != 0) m = q[i] + ((a - (q[i] - d[i - 1] * (l[i - 1] * sa[i]))) + (c - (q[i] + d[i] * (l[i] * sb[i])))) * 0.5f; for (int k = 0; k < NC; k++) { float t = k / (float)NC; f.push_back(a * ((1 - t) * (1 - t)) + m * (2 * t * (1 - t)) + c * (t * t)); } }
      float s0 = sb[i], s1 = 1 - sa[i + 1]; int n = ns[i]; bool fin = i == N - 2 || R(i + 1) <= 0; for (int k = 0; k < n + (i == N - 2); k++) f.push_back(en(i, mix(s0, s1, k / (float)n))); (void)fin; }
    W = (int)f.size(); H.p.insert(H.p.end(), f.begin(), f.end()); }
  for (int u = 0; u < U - 1; u++) for (int w = 0; w < W - 1; w++) { int a = u * W + w, b = a + W; bool s = L.fuera > 0; if (s) { H.t.push_back({ a, b, a + 1 }); H.t.push_back({ a + 1, b, b + 1 }); } else { H.t.push_back({ a, a + 1, b }); H.t.push_back({ a + 1, b + 1, b }); } }
  // sin triángulos degenerados
  std::vector<std::array<int, 3>> t; for (auto& q : H.t) if (len(cross(H.p[q[1]] - H.p[q[0]], H.p[q[2]] - H.p[q[0]])) > 1e-4f) t.push_back(q); H.t.swap(t); normales(H); return H; }
template <class F> Hoja deforma(Hoja H, F f) { for (auto& p : H.p) p = f(p); normales(H); return H; }
// Se queda con la parte donde f < 0, cortando los triángulos por la línea exacta
template <class F> Hoja recorta(const Hoja& H, F f) {
  Hoja R; std::vector<float> d(H.p.size()); std::vector<int> id(H.p.size(), -1); for (size_t i = 0; i < H.p.size(); i++) { d[i] = f(H.p[i]); if (std::fabs(d[i]) < 1e-3f) d[i] = -1e-3f; } std::unordered_map<uint64_t, int> E;
  auto ve = [&](int i) { if (id[i] < 0) { id[i] = (int)R.p.size(); R.p.push_back(H.p[i]); R.n.push_back(H.n[i]); } return id[i]; };
  auto co = [&](int a, int b) { uint64_t k = ((uint64_t)std::min(a, b) << 32) | (uint32_t)std::max(a, b); auto it = E.find(k); if (it != E.end()) return it->second; float ta = 0, tb = 1, fa = d[a], fb = d[b], t = 0.5f; for (int s = 0; s < 10; s++) { t = s < 7 ? mix(ta, tb, cl(fa / (fa - fb), 0.05f, 0.95f)) : (ta + tb) * 0.5f; float v = f(mix(H.p[a], H.p[b], t)); if (std::fabs(v) < 2e-3f) break; if ((v < 0) == (fa < 0)) { ta = t; fa = v; } else { tb = t; fb = v; } } int r = (int)R.p.size(); R.p.push_back(mix(H.p[a], H.p[b], t)); R.n.push_back(norm(mix(H.n[a], H.n[b], t))); E[k] = r; return r; };
  for (auto& t : H.t) { int m = (d[t[0]] < 0) | (d[t[1]] < 0) << 1 | (d[t[2]] < 0) << 2; if (m == 0) continue; if (m == 7) { R.t.push_back({ ve(t[0]), ve(t[1]), ve(t[2]) }); continue; }
    int k = m == 1 || m == 6 ? 0 : m == 2 || m == 5 ? 1 : 2; int a = t[k], b = t[(k + 1) % 3], c = t[(k + 2) % 3]; int ab = co(a, b), ac = co(a, c); if (m == 1 || m == 2 || m == 4) R.t.push_back({ ve(a), ab, ac }); else { int B = ve(b), C = ve(c); R.t.push_back({ ab, B, C }); R.t.push_back({ ab, C, ac }); } }
  return R; }
inline Hoja simetrica(Hoja H) { for (auto& p : H.p) p.y = -p.y; for (auto& n : H.n) n.y = -n.y; for (auto& t : H.t) std::swap(t[1], t[2]); return H; }
// Media carrocería → entera, soldada en el plano de simetría
inline Hoja entera(const Hoja& H) { Hoja R = H; std::vector<int> id(H.p.size()); for (size_t i = 0; i < H.p.size(); i++) { if (std::fabs(H.p[i].y) < 0.02f) { id[i] = (int)i; R.p[i].y = 0; } else { id[i] = (int)R.p.size(); R.p.push_back(V(H.p[i].x, -H.p[i].y, H.p[i].z)); } } for (auto& t : H.t) R.t.push_back({ id[t[0]], id[t[2]], id[t[1]] }); normales(R); return R; }
inline Hoja junta(Hoja a, const Hoja& b) { int o = (int)a.p.size(); a.p.insert(a.p.end(), b.p.begin(), b.p.end()); a.n.insert(a.n.end(), b.n.begin(), b.n.end()); for (auto t : b.t) a.t.push_back({ t[0] + o, t[1] + o, t[2] + o }); return a; }
inline Hoja vuelta(Hoja H) { for (auto& n : H.n) n = -n; for (auto& t : H.t) std::swap(t[1], t[2]); return H; }
// Panel con grueso e (hacia dentro) y canto redondeado. cara: 1 costado, 2 planta, 3 frente, 4 zaga, 0 fibra vista.
inline Malla panel(const Hoja& H, float e = 3.6f, float cara = 2, std::function<float(V, V)> cf = nullptr) {
  Malla m; int N = (int)H.p.size(); auto pone = [&](V p, V n, float v) { m.pos.insert(m.pos.end(), { p.x * 0.001f, p.y * 0.001f, p.z * 0.001f }); m.nrm.insert(m.nrm.end(), { n.x, n.y, n.z }); m.val.push_back(v); return m.nv() - 1; };
  std::unordered_map<uint64_t, int> L; for (auto& t : H.t) for (int k = 0; k < 3; k++) { int a = t[k], b = t[(k + 1) % 3]; L[((uint64_t)a << 32) | (uint32_t)b] = 1; }
  std::vector<V> o(N); std::vector<char> bor(N, 0); std::vector<std::array<int, 2>> be; for (auto& t : H.t) for (int k = 0; k < 3; k++) { int a = t[k], b = t[(k + 1) % 3]; if (L.count(((uint64_t)b << 32) | (uint32_t)a)) continue; V d = H.p[b] - H.p[a]; V u = cross(d, norm(H.n[a] + H.n[b])); o[a] = o[a] + u; o[b] = o[b] + u; bor[a] = bor[b] = 1; be.push_back({ a, b }); }
  // bordes: los puntos muy juntos comparten la dirección hacia fuera
  for (int it = 0; it < 2; it++) { std::vector<V> s = o; for (auto& q : be) { V d = H.p[q[1]] - H.p[q[0]]; float w = len(d) < 2.5f ? 1.f : 0.15f; s[q[0]] = s[q[0]] + o[q[1]] * w; s[q[1]] = s[q[1]] + o[q[0]] * w; } o = s; }
  for (int i = 0; i < N; i++) if (bor[i]) { o[i] = o[i] - H.n[i] * dot(o[i], H.n[i]); o[i] = norm(o[i]); }
  for (int i = 0; i < N; i++) pone(H.p[i], H.n[i], cf ? cf(H.p[i], H.n[i]) : cara); for (int i = 0; i < N; i++) pone(H.p[i] - H.n[i] * e, -H.n[i], 0);
  for (auto& t : H.t) { m.idx.insert(m.idx.end(), { t[0], t[1], t[2] }); m.idx.insert(m.idx.end(), { t[0] + N, t[2] + N, t[1] + N }); }
  const int K = 5; std::vector<int> fi(N, -1); for (int i = 0; i < N; i++) if (bor[i]) { fi[i] = m.nv(); V c = H.p[i] - H.n[i] * (e / 2); for (int k = 0; k <= K; k++) { float a = PI * k / K; V n = H.n[i] * std::cos(a) + o[i] * std::sin(a); pone(c + H.n[i] * (std::cos(a) * e / 2) + o[i] * (std::sin(a) * e * 0.35f), n, k < 3 ? (cf ? cf(H.p[i], H.n[i]) : cara) : 0); } }
  for (auto& q : be) { int a = fi[q[0]], b = fi[q[1]]; for (int k = 0; k < K; k++) { m.idx.insert(m.idx.end(), { a + k, a + k + 1, b + k }); m.idx.insert(m.idx.end(), { b + k, a + k + 1, b + k + 1 }); } }
  return m; }
inline Malla doble(const Malla& a) { Malla m = a, b = a; for (int i = 0; i < b.nv(); i++) { b.pos[i * 3 + 1] *= -1; b.nrm[i * 3 + 1] *= -1; } for (size_t i = 0; i < b.idx.size(); i += 3) std::swap(b.idx[i + 1], b.idx[i + 2]); m.une(b); return m; }
