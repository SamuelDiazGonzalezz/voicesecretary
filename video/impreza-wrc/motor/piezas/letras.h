// Rótulos como campo de distancias en mm (scripts/sdf-letras.mjs): letras("subaru")(u, v), origen en la línea base
#pragma once
#include "sdf.h"
#include <mutex>
struct Letras { int w = 0, h = 0; float e = 1, x0 = 0, y0 = 0; std::vector<float> d;
  float operator()(float u, float v) const { float x = (u + x0) * e - 0.5f, y = (v + y0) * e - 0.5f; float fx = std::max(std::max(-x, x - (w - 1.01f)), 0.f), fy = std::max(std::max(-y, y - (h - 1.01f)), 0.f); x = cl(x, 0, w - 1.01f); y = cl(y, 0, h - 1.01f); int i = (int)x, j = (int)y; float a = x - i, b = y - j; const float* q = &d[j * w + i]; return mix(mix(q[0], q[1], a), mix(q[w], q[w + 1], a), b) + (fx + fy) / e; } };
inline const Letras& letras(const char* n) { static std::map<std::string, Letras> m; static std::mutex mu; std::lock_guard<std::mutex> l(mu); auto it = m.find(n); if (it != m.end()) return it->second; Letras r; std::string f = std::string("assets/tex/") + n + ".sdf"; FILE* a = std::fopen(f.c_str(), "rb"); if (!a) a = std::fopen(("../" + f).c_str(), "rb"); float c[6]; if (!a || std::fread(c, 4, 6, a) != 6) { std::fprintf(stderr, "falta %s\n", f.c_str()); std::exit(1); } r.w = (int)c[0]; r.h = (int)c[1]; r.e = c[2]; r.x0 = c[3]; r.y0 = c[4]; r.d.resize((size_t)r.w * r.h); if (std::fread(r.d.data(), 4, r.d.size(), a) != r.d.size()) std::exit(1); std::fclose(a); return m[n] = r; }
