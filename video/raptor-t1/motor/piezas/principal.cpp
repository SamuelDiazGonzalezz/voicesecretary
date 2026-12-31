// Genera las mallas pedidas (o todas) en build/mallas.
#include "sdf.h"
#include <chrono>
Piezas& registro() { static Piezas p; return p; }
int main(int argc, char** argv) {
  if (argc > 1 && std::string(argv[1]) == "-l") { for (auto& [n, f] : registro()) printf("%s\n", n.c_str()); return 0; }
  std::string dir = argc > 1 ? argv[1] : "build/mallas/"; std::vector<std::string> q(argv + std::min(argc, 2), argv + argc); int tot = 0;
  for (auto& [n, f] : registro()) { bool si = q.empty(); for (auto& s : q) if (s == n || (s.back() == '*' && n.rfind(s.substr(0, s.size() - 1), 0) == 0)) si = true; if (!si) continue; auto t = std::chrono::steady_clock::now(); Malla m = f(); m.orienta(); std::string tmp = dir + n + ".msh.tmp"; m.guarda(tmp); rename(tmp.c_str(), (dir + n + ".msh").c_str()); tot += m.nt(); printf("%-22s %8d tri  %.1f s\n", n.c_str(), m.nt(), std::chrono::duration<double>(std::chrono::steady_clock::now() - t).count()); fflush(stdout); }
  printf("total %d triángulos\n", tot);
}
