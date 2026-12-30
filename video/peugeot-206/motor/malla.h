// Malla triangular común a las piezas y al trazador.
#pragma once
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <string>
#include <vector>
#include <cstdint>
#include <cmath>
struct Malla {
  std::vector<float> pos, nrm, uv, val; std::vector<int> idx;
  int nv() const { return (int)pos.size() / 3; } int nt() const { return (int)idx.size() / 3; }
  void une(const Malla& m) {
    int b = nv(); bool u = uv.size() || b == 0, v = val.size() || b == 0;
    if ((u && m.uv.size()) || uv.size()) { uv.resize(b * 2, 0.f); if (m.uv.size()) uv.insert(uv.end(), m.uv.begin(), m.uv.end()); else uv.resize((b + m.nv()) * 2, 0.f); }
    if ((v && m.val.size()) || val.size()) { val.resize(b, 0.f); if (m.val.size()) val.insert(val.end(), m.val.begin(), m.val.end()); else val.resize(b + m.nv(), 0.f); }
    pos.insert(pos.end(), m.pos.begin(), m.pos.end()); nrm.insert(nrm.end(), m.nrm.begin(), m.nrm.end());
    for (int i : m.idx) idx.push_back(i + b);
  }
  bool guarda(const std::string& f) const {
    FILE* o = fopen(f.c_str(), "wb"); if (!o) { perror(f.c_str()); return false; }
    int h[6] = { 0x314D4C31, nv(), nt(), uv.size() ? 1 : 0, val.size() ? 1 : 0, 0 }; fwrite(h, 4, 6, o);
    fwrite(pos.data(), 4, pos.size(), o); fwrite(nrm.data(), 4, nrm.size(), o); if (h[3]) fwrite(uv.data(), 4, uv.size(), o); if (h[4]) fwrite(val.data(), 4, val.size(), o); fwrite(idx.data(), 4, idx.size(), o); fclose(o); return true;
  }
  bool lee(const std::string& f) {
    FILE* o = fopen(f.c_str(), "rb"); if (!o) return false; int h[6]; if (fread(h, 4, 6, o) != 6 || h[0] != 0x314D4C31) { fclose(o); return false; }
    size_t r = 0; pos.resize(h[1] * 3); nrm.resize(h[1] * 3); idx.resize(h[2] * 3); pos.reserve(pos.size() + 4);
    r += fread(pos.data(), 4, pos.size(), o); r += fread(nrm.data(), 4, nrm.size(), o); if (h[3]) { uv.resize(h[1] * 2); r += fread(uv.data(), 4, uv.size(), o); } if (h[4]) { val.resize(h[1]); r += fread(val.data(), 4, val.size(), o); } r += fread(idx.data(), 4, idx.size(), o); fclose(o); return r > 0;
  }
};
