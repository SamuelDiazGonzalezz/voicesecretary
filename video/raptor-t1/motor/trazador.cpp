// Anfitrión del trazador: lee escenas por la entrada estándar, construye Embree, reparte teselas, filtra y revela.
#include <embree4/rtcore.h>
#include <array>
#include <atomic>
#include <chrono>
#include <condition_variable>
#include <cstdio>
#include <deque>
#include <functional>
#include <iostream>
#include <map>
#include <mutex>
#include <sstream>
#include <thread>
#include <algorithm>
#include "malla.h"
#include "obj/trazador_ispc.h"
#define STB_IMAGE_WRITE_IMPLEMENTATION
#include "stb_image_write.h"
#define STB_IMAGE_IMPLEMENTATION
#include "stb_image.h"
using namespace std; using clk = chrono::steady_clock;
static int NT = 4;
template <class F> void par(int n, F f) { atomic<int> k{ 0 }; vector<thread> v; auto w = [&] { for (int i; (i = k++) < n;) f(i); }; for (int t = 1; t < NT; t++) v.emplace_back(w); w(); for (auto& t : v) t.join(); }
static double seg(clk::time_point a) { return chrono::duration<double>(clk::now() - a).count(); }

// Ruido azul 128×128 por vacío y cúmulo, guardado en disco.
static vector<float> ruidoAzul(const string& f) {
  const int N = 128, M = N * N; vector<float> r(M); if (FILE* i = fopen(f.c_str(), "rb")) { size_t k = fread(r.data(), 4, M, i); fclose(i); if ((int)k == M) return r; }
  vector<float> ker(M); for (int y = 0; y < N; y++) for (int x = 0; x < N; x++) { int dx = min(x, N - x), dy = min(y, N - y); ker[y * N + x] = exp(-(dx * dx + dy * dy) / (2 * 1.9f * 1.9f)); }
  vector<char> on(M, 0); vector<float> en(M, 0.f); auto pon = [&](int p, float s) { int px = p % N, py = p / N; for (int y = 0; y < N; y++) for (int x = 0; x < N; x++) en[y * N + x] += s * ker[((y - py + N) % N) * N + ((x - px + N) % N)]; };
  uint32_t a = 12345; auto rn = [&] { a = a * 1664525u + 1013904223u; return a >> 8; }; int n0 = M / 10; for (int c = 0; c < n0;) { int p = rn() % M; if (!on[p]) { on[p] = 1; pon(p, 1); c++; } }
  auto cumulo = [&] { int b = -1; for (int i = 0; i < M; i++) if (on[i] && (b < 0 || en[i] > en[b])) b = i; return b; }; auto vacio = [&] { int b = -1; for (int i = 0; i < M; i++) if (!on[i] && (b < 0 || en[i] < en[b])) b = i; return b; };
  for (int it = 0; it < 3000; it++) { int c = cumulo(); on[c] = 0; pon(c, -1); int v = vacio(); on[v] = 1; pon(v, 1); if (v == c) break; }
  auto on0 = on; auto en0 = en; vector<int> rk(M); for (int r2 = n0 - 1; r2 >= 0; r2--) { int c = cumulo(); on[c] = 0; pon(c, -1); rk[c] = r2; } on = on0; en = en0; for (int r2 = n0; r2 < M; r2++) { int v = vacio(); on[v] = 1; pon(v, 1); rk[v] = r2; }
  for (int i = 0; i < M; i++) r[i] = (rk[i] + 0.5f) / M; if (FILE* o = fopen(f.c_str(), "wb")) { fwrite(r.data(), 4, M, o); fclose(o); } return r;
}
static void chk(const char* n, const vector<float>& v, int w) { int c = 0; size_t f = 0; for (size_t i = 0; i < v.size(); i++) { uint32_t b; memcpy(&b, &v[i], 4); if ((b & 0x7f800000) == 0x7f800000 || fabs(v[i]) > 1e4f) { if (!c) f = i; c++; } } if (c) fprintf(stderr, "%s: %d malos, primero px %zu,%zu canal %zu valor %g\n", n, c, (f / 4) % w, (f / 4) / w, f % 4, v[f]); }
struct Img { vector<uint8_t> px; int w = 0, h = 0, nl = 0; int off[14]; };
static Img cargaTex(const string& f) {
  Img t; int n; uint8_t* d = stbi_load(f.c_str(), &t.w, &t.h, &n, 4); if (!d) { fprintf(stderr, "no se lee %s\n", f.c_str()); exit(2); } vector<uint8_t> cur(d, d + (size_t)t.w * t.h * 4); stbi_image_free(d); int w = t.w, h = t.h;
  while (true) { t.off[t.nl++] = (int)t.px.size(); t.px.insert(t.px.end(), cur.begin(), cur.end()); if (t.nl >= 14 || (w == 1 && h == 1)) break; int w2 = max(w / 2, 1), h2 = max(h / 2, 1); vector<uint8_t> nx((size_t)w2 * h2 * 4);
    for (int y = 0; y < h2; y++) for (int x = 0; x < w2; x++) for (int c = 0; c < 4; c++) { int a = 0; for (int j = 0; j < 2; j++) for (int i = 0; i < 2; i++) a += cur[((size_t)min(y * 2 + j, h - 1) * w + min(x * 2 + i, w - 1)) * 4 + c]; nx[((size_t)y * w2 + x) * 4 + c] = (a + 2) / 4; } cur.swap(nx); w = w2; h = h2; }
  return t;
}
struct Escritor { deque<function<void()>> q; mutex m; condition_variable c; bool fin = false; thread t; Escritor() { t = thread([this] { while (true) { function<void()> f; { unique_lock<mutex> l(m); c.wait(l, [&] { return fin || q.size(); }); if (q.empty()) return; f = q.front(); } f(); { lock_guard<mutex> l(m); q.pop_front(); } c.notify_all(); } }); } void pon(function<void()> f) { unique_lock<mutex> l(m); c.wait(l, [&] { return q.size() < 3; }); q.push_back(f); l.unlock(); c.notify_all(); } void cierra() { { lock_guard<mutex> l(m); fin = true; } c.notify_all(); t.join(); } };

// Tubo barrido a lo largo de una línea de puntos (metros), con marcos sin torsión; uv.x = metros recorridos, val = dato por punto
static Malla tuboM(const vector<float>& q, const vector<float>& r, const vector<float>& v, int sg, bool cer, bool cv) { Malla m; int n = (int)q.size() / 3; auto P = [&](int i) { return array<float, 3>{ q[i * 3], q[i * 3 + 1], q[i * 3 + 2] }; }; auto no = [](array<float, 3> a) { float l = sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2]); l = l > 1e-12f ? 1 / l : 0; return array<float, 3>{ a[0] * l, a[1] * l, a[2] * l }; }; auto cr = [](array<float, 3> a, array<float, 3> b) { return array<float, 3>{ a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0] }; }; auto dt = [](array<float, 3> a, array<float, 3> b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; };
  array<float, 3> u{ 0, 0, 0 }; float s = 0; int F = cer ? n + 1 : n; for (int ii = 0; ii < F; ii++) { int i = ii % n; auto a = P(cer ? (i + n - 1) % n : max(i - 1, 0)), b = P(cer ? (i + 1) % n : min(i + 1, n - 1)); auto t = no({ b[0] - a[0], b[1] - a[1], b[2] - a[2] }); auto c = P(i); if (ii) { auto o = P((ii - 1) % n); s += sqrt((c[0] - o[0]) * (c[0] - o[0]) + (c[1] - o[1]) * (c[1] - o[1]) + (c[2] - o[2]) * (c[2] - o[2])); } if (!ii) u = no(cr(fabs(t[2]) < 0.9f ? array<float, 3>{ 0, 0, 1 } : array<float, 3>{ 1, 0, 0 }, t)); float d = dt(u, t); u = no({ u[0] - t[0] * d, u[1] - t[1] * d, u[2] - t[2] * d }); auto w = cr(t, u); float dr = 0; { int i0 = cer ? (i + n - 1) % n : max(i - 1, 0), i1 = cer ? (i + 1) % n : min(i + 1, n - 1); auto A = P(i0), B = P(i1); float L = sqrt((A[0] - B[0]) * (A[0] - B[0]) + (A[1] - B[1]) * (A[1] - B[1]) + (A[2] - B[2]) * (A[2] - B[2])); if (L > 1e-9f) dr = (r[i1] - r[i0]) / L; }
    for (int k = 0; k <= sg; k++) { float an = 2 * (float)M_PI * k / sg, co = cos(an), si = sin(an); array<float, 3> e{ u[0] * co + w[0] * si, u[1] * co + w[1] * si, u[2] * co + w[2] * si }; auto nn = no({ e[0] - t[0] * dr, e[1] - t[1] * dr, e[2] - t[2] * dr }); for (int c1 = 0; c1 < 3; c1++) { m.pos.push_back(c[c1] + e[c1] * r[i]); m.nrm.push_back(nn[c1]); } m.uv.push_back(s); m.uv.push_back(k / (float)sg); if (cv) m.val.push_back(v[i]); } }
  for (int i = 0; i < F - 1; i++) for (int k = 0; k < sg; k++) { int a = i * (sg + 1) + k, b = a + sg + 1; for (int x : { a, a + 1, b, a + 1, b + 1, b }) m.idx.push_back(x); }
  if (!cer) for (int e = 0; e < 2; e++) { int i = e ? n - 1 : 0; auto a = P(e ? n - 2 : 0), b = P(e ? n - 1 : 1); auto t = no({ b[0] - a[0], b[1] - a[1], b[2] - a[2] }); float g = e ? 1.f : -1.f; int b0 = i * (sg + 1), c0 = m.nv(); auto pon = [&](float x, float y, float z) { m.pos.push_back(x); m.pos.push_back(y); m.pos.push_back(z); for (int c = 0; c < 3; c++) m.nrm.push_back(t[c] * g); m.uv.push_back(e ? s : 0.f); m.uv.push_back(0); if (cv) m.val.push_back(v[i]); }; pon(q[i * 3], q[i * 3 + 1], q[i * 3 + 2]); for (int k = 0; k <= sg; k++) pon(m.pos[(b0 + k) * 3], m.pos[(b0 + k) * 3 + 1], m.pos[(b0 + k) * 3 + 2]); for (int k = 0; k < sg; k++) { m.idx.push_back(c0); m.idx.push_back(c0 + 1 + (e ? k : k + 1)); m.idx.push_back(c0 + 1 + (e ? k + 1 : k)); } }
  return m; }
int main(int argc, char** argv) {
  string mallas = argc > 1 ? argv[1] : "build/mallas/", cache = argc > 2 ? argv[2] : "build/"; if (argc > 3) NT = atoi(argv[3]); if (const char* b = getenv("BORDE")) ispc::ajusta(atoi(b));
  auto bn = ruidoAzul(cache + "ruido-azul.bin"); vector<float> lut(256); for (int i = 0; i < 256; i++) { float x = i / 255.f; lut[i] = x <= 0.04045f ? x / 12.92f : pow((x + 0.055f) / 1.055f, 2.4f); }
  RTCDevice dev = rtcNewDevice("threads=4"); rtcSetDeviceErrorFunction(dev, [](void*, RTCError e, const char* s) { fprintf(stderr, "embree %d %s\n", (int)e, s); }, nullptr);
  deque<Malla> M; vector<ispc::MeshS> ms; vector<RTCScene> bl; map<string, int> mid; vector<ispc::Mat> mats(256); memset(mats.data(), 0, mats.size() * sizeof(ispc::Mat)); vector<Img> tim(64); vector<ispc::Tex> tex(64); map<int, string> tnom;
  const int NTMP = 1400; M.resize(NTMP); ms.resize(NTMP); bl.assign(NTMP, nullptr); vector<string> tdef(NTMP); map<string, int> tid; int nt_ = 0; // geometría efímera: tubos y mallas interpoladas
  auto alza = [&](int k, RTCBuildQuality q) { Malla& m = M[k]; int nv = m.nv(); m.pos.push_back(0); if (bl[k]) rtcReleaseScene(bl[k]); RTCScene s = rtcNewScene(dev); rtcSetSceneFlags(s, RTC_SCENE_FLAG_FILTER_FUNCTION_IN_ARGUMENTS); rtcSetSceneBuildQuality(s, q); RTCGeometry g = rtcNewGeometry(dev, RTC_GEOMETRY_TYPE_TRIANGLE); rtcSetGeometryBuildQuality(g, q); rtcSetSharedGeometryBuffer(g, RTC_BUFFER_TYPE_VERTEX, 0, RTC_FORMAT_FLOAT3, m.pos.data(), 0, 12, nv); rtcSetSharedGeometryBuffer(g, RTC_BUFFER_TYPE_INDEX, 0, RTC_FORMAT_UINT3, m.idx.data(), 0, 12, m.nt()); rtcSetGeometryMask(g, 0xffffffffu); rtcCommitGeometry(g); rtcAttachGeometryByID(s, g, 0); rtcReleaseGeometry(g); rtcCommitScene(s); ispc::MeshS e; e.pos = m.pos.data(); e.nrm = m.nrm.data(); e.uv = m.uv.size() ? m.uv.data() : nullptr; e.val = m.val.size() ? m.val.data() : nullptr; e.idx = m.idx.data(); e.nt = m.nt(); e.pad = 0; ms[k] = e; bl[k] = s; };
  auto malla = [&](const string& n) { if (n[0] == '~') { auto t = tid.find(n); if (t == tid.end()) { fprintf(stderr, "geometría sin definir %s\n", n.c_str()); exit(3); } return t->second; } auto it = mid.find(n); if (it != mid.end()) return it->second; M.emplace_back(); Malla& m = M.back(); if (!m.lee(mallas + n + ".msh")) { fprintf(stderr, "falta la malla %s\n", n.c_str()); exit(3); }
    m.pos.push_back(0);
    ispc::MeshS e; e.pos = m.pos.data(); e.nrm = m.nrm.data(); e.uv = m.uv.size() ? m.uv.data() : nullptr; e.val = m.val.size() ? m.val.data() : nullptr; e.idx = m.idx.data(); e.nt = m.nt(); e.pad = 0; ms.push_back(e); bl.push_back(nullptr); int k = (int)ms.size() - 1; mid[n] = k; return k; };
  // El árbol propio de una malla se construye solo cuando la pieza va suelta; las que van en grupo comparten el del grupo
  auto arbol = [&](int k) { if (bl[k]) return bl[k]; Malla& m = M[k]; RTCScene s = rtcNewScene(dev); rtcSetSceneFlags(s, RTC_SCENE_FLAG_FILTER_FUNCTION_IN_ARGUMENTS); rtcSetSceneBuildQuality(s, RTC_BUILD_QUALITY_HIGH); RTCGeometry g = rtcNewGeometry(dev, RTC_GEOMETRY_TYPE_TRIANGLE); int nv = (int)(m.pos.size() - 1) / 3;
    rtcSetSharedGeometryBuffer(g, RTC_BUFFER_TYPE_VERTEX, 0, RTC_FORMAT_FLOAT3, m.pos.data(), 0, 12, nv); rtcSetSharedGeometryBuffer(g, RTC_BUFFER_TYPE_INDEX, 0, RTC_FORMAT_UINT3, m.idx.data(), 0, 12, m.nt()); rtcSetGeometryMask(g, 0xffffffffu); rtcCommitGeometry(g); rtcAttachGeometryByID(s, g, 0); rtcReleaseGeometry(g); rtcCommitScene(s); return bl[k] = s; };
  ispc::Scene sc; memset(&sc, 0, sizeof sc); vector<ispc::Inst> inst; vector<array<float, 24>> xf; vector<int> mot; string out, mate; int w = 1920, h = 1080, spp = 4; float P[16] = { 0 }; int iters = 4; Escritor es; string tok;
  auto F = [&](float* p, int n) { for (int i = 0; i < n; i++) cin >> p[i]; };
  // Grupos de piezas solidarias fundidas en un árbol; viven mientras dura el plano
  int nsena = 0; struct Grupo { RTCScene s; int b0 = 0; vector<vector<float>> v; vector<vector<int>> ix; vector<int> nt; vector<array<float, 9>> ng; }; map<string, Grupo> grs; vector<pair<string, vector<int>>> grF; vector<int> gbase, glist;
  auto funde = [&](const vector<int>& l) { Grupo G; G.b0 = nsena; if (inst[l[0]].mask != 1 && inst[l[0]].mask != 32) nsena += (int)l.size(); // cada pieza cortada lleva su propio bit, también dentro de un grupo
    G.s = rtcNewScene(dev); if (inst[l[0]].mask & 16) rtcSetSceneFlags(G.s, RTC_SCENE_FLAG_FILTER_FUNCTION_IN_ARGUMENTS); rtcSetSceneBuildQuality(G.s, RTC_BUILD_QUALITY_HIGH); int c = (int)l.size(); G.v.resize(c); G.ix.resize(c); G.nt.resize(c); G.ng.resize(c); auto& a = xf[l[0]]; double A = a[0], B = a[1], C = a[2], D = a[4], E = a[5], F_ = a[6], H = a[8], J = a[9], K = a[10], q = 1 / (A * (E * K - F_ * J) - B * (D * K - F_ * H) + C * (D * J - E * H)); double iv[9] = { (E * K - F_ * J) * q, (C * J - B * K) * q, (B * F_ - C * E) * q, (F_ * H - D * K) * q, (A * K - C * H) * q, (C * D - A * F_) * q, (D * J - E * H) * q, (B * H - A * J) * q, (A * E - B * D) * q };
    par(c, [&](int j) { auto& b = xf[l[j]]; double R[12]; for (int r = 0; r < 3; r++) for (int k = 0; k < 4; k++) { R[r * 4 + k] = 0; for (int i = 0; i < 3; i++) R[r * 4 + k] += iv[r * 3 + i] * (b[i * 4 + k] - (k == 3 ? a[i * 4 + 3] : 0)); } double det = R[0] * (R[5] * R[10] - R[6] * R[9]) - R[1] * (R[4] * R[10] - R[6] * R[8]) + R[2] * (R[4] * R[9] - R[5] * R[8]), sg = det < 0 ? -1 : 1; for (int r = 0; r < 3; r++) for (int k = 0; k < 3; k++) G.ng[j][r * 3 + k] = (float)(sg * R[k * 4 + r]);
      Malla& m = M[inst[l[j]].mesh]; size_t nv = m.nrm.size() / 3; auto& v = G.v[j]; v.resize(nv * 3 + 1); for (size_t i = 0; i < nv; i++) { double x = m.pos[i * 3], y = m.pos[i * 3 + 1], z = m.pos[i * 3 + 2]; for (int r = 0; r < 3; r++) v[i * 3 + r] = (float)(R[r * 4] * x + R[r * 4 + 1] * y + R[r * 4 + 2] * z + R[r * 4 + 3]); } if (inst[l[j]].mesh < NTMP) G.ix[j].assign(m.idx.begin(), m.idx.end()); G.nt[j] = (int)m.nt(); });
    for (int j = 0; j < c; j++) { RTCGeometry g = rtcNewGeometry(dev, RTC_GEOMETRY_TYPE_TRIANGLE); rtcSetSharedGeometryBuffer(g, RTC_BUFFER_TYPE_VERTEX, 0, RTC_FORMAT_FLOAT3, G.v[j].data(), 0, 12, G.v[j].size() / 3); rtcSetSharedGeometryBuffer(g, RTC_BUFFER_TYPE_INDEX, 0, RTC_FORMAT_UINT3, G.ix[j].empty() ? M[inst[l[j]].mesh].idx.data() : G.ix[j].data(), 0, 12, G.nt[j]); rtcSetGeometryMask(g, inst[l[0]].mask != 1 ? 0x1ffu | 1u << (9 + (G.b0 + j) % 23) : 0xffffffffu); rtcCommitGeometry(g); rtcAttachGeometryByID(G.s, g, j); rtcReleaseGeometry(g); }
    rtcCommitScene(G.s); return G; };
  while (cin >> tok) {
    if (tok == "T") { int i, wr; string f; cin >> i >> f >> wr; if (tnom[i] != f) { tim[i] = cargaTex(f); tnom[i] = f; ispc::Tex t; t.data = tim[i].px.data(); t.w = tim[i].w; t.h = tim[i].h; t.nl = tim[i].nl; t.wrap = wr; for (int k = 0; k < 14; k++) t.off[k] = k < t.nl ? tim[i].off[k] : 0; tex[i] = t; } }
    else if (tok == "M") { int i; cin >> i; ispc::Mat& m = mats[i]; cin >> m.type; for (int k = 0; k < 4; k++) cin >> m.tex[k]; F(m.col, 3); cin >> m.rough >> m.metal >> m.spec >> m.coat >> m.coatR >> m.bump >> m.scale; F(m.col2, 3); F(m.axis, 3); F(m.org, 3); F(m.par, 8); }
    else if (tok == "F") { cin >> out >> w >> h >> spp >> sc.frame >> sc.time; inst.clear(); xf.clear(); mot.clear(); grF.clear(); sc.w = w; sc.h = h; sc.nreg = 0; sc.nq = 0; sc.nl = 0; sc.ntira = 0; mate = "-"; tid.clear(); nt_ = 0; }
    else if (tok == "V" || tok == "W") { string l; getline(cin, l); if (nt_ >= NTMP) { fprintf(stderr, "demasiados tubos\n"); exit(3); } int k = nt_++; char* p = l.data(); auto pal = [&] { while (*p == ' ') p++; char* a = p; while (*p && *p != ' ') p++; return string(a, p); }; auto num = [&] { return strtof(p, &p); }; string nom = pal(); tid[nom] = k; string df = tok + l; if (tdef[k] == df) continue; tdef[k] = df; 
      if (tok == "V") { float r = num(); int sg = (int)num(), cer = (int)num(), cv = (int)num(), n = (int)num(); vector<float> q(n * 3), v(n), rr(n, r); for (int i = 0; i < n; i++) { for (int c = 0; c < 3; c++) q[i * 3 + c] = num(); if (cv & 1) v[i] = num(); if (cv & 2) rr[i] = r * num(); } M[k] = tuboM(q, rr, v, sg, cer, cv & 1); alza(k, RTC_BUILD_QUALITY_LOW); }
      else { string a = pal(), b = pal(); float t = num(); int A = malla(a), B = malla(b); if (M[A].pos.size() != M[B].pos.size()) { fprintf(stderr, "mallas incompatibles %s %s\n", a.c_str(), b.c_str()); exit(3); } Malla& m = M[k]; m = M[A]; const Malla& z = M[B]; size_t N3 = m.nrm.size(); m.pos.resize(N3); par(16, [&](int h) { for (size_t i = N3 * h / 16; i < N3 * (h + 1) / 16; i++) { m.pos[i] += (z.pos[i] - m.pos[i]) * t; m.nrm[i] += (z.nrm[i] - m.nrm[i]) * t; } }); if (m.val.size() && z.val.size()) for (size_t i = 0; i < m.val.size(); i++) m.val[i] += (z.val[i] - m.val[i]) * t; alza(k, RTC_BUILD_QUALITY_LOW); } }
    else if (tok == "C") { F(sc.cam.p0, 24); F(&sc.cam.tx, 6); }
    else if (tok == "L") { cin >> sc.nl; for (int i = 0; i < sc.nl; i++) { ispc::Rect& L = sc.L[i]; F(L.c, 3); F(L.u, 3); F(L.v, 3); cin >> L.hu >> L.hv; F(L.e, 3); cin >> L.soft; L.n[0] = L.u[1] * L.v[2] - L.u[2] * L.v[1]; L.n[1] = L.u[2] * L.v[0] - L.u[0] * L.v[2]; L.n[2] = L.u[0] * L.v[1] - L.u[1] * L.v[0]; } }
    else if (tok == "D") { F(sc.dz, 3); F(sc.dh, 3); F(sc.dn, 3); }
    else if (tok == "U") { cin >> sc.ntira; if (sc.ntira > 8) { fprintf(stderr, "demasiadas tiras\n"); exit(3); } for (int i = 0; i < sc.ntira; i++) F(sc.tira[i], 12); }
    else if (tok == "G") { cin >> sc.ground >> sc.gz >> sc.grough >> sc.grefl >> sc.gshadow; F(sc.gb, 3); }
    else if (tok == "B") { F(sc.bgA, 3); F(sc.bgB, 3); F(sc.bgC, 3); F(sc.bgp, 6); }
    else if (tok == "R") { cin >> sc.nreg; for (int r = 0; r < sc.nreg; r++) { ispc::Region& R = sc.reg[r]; cin >> R.n; for (int k = 0; k < R.n; k++) F(R.p[k], 4); F(R.col, 3); cin >> R.rough >> R.metal >> R.mezcla >> R.trama; F(R.term, 6); cin >> R.une[0] >> R.une[1]; } }
    else if (tok == "Q") { cin >> sc.nq >> sc.qk >> sc.qb >> sc.qs; F(sc.qp, 4); if (sc.nq > 14) { fprintf(stderr, "demasiados focos\n"); exit(3); } for (int i = 0; i < sc.nq; i++) F(sc.qf[i], 5); }
    else if (tok == "I") { int n; cin >> n; for (int i = 0; i < n; i++) { string nm; ispc::Inst I; int mo; cin >> nm >> I.mat >> I.mask >> I.tint; F(I.col, 3); cin >> I.emis; F(I.par, 4); cin >> mo; array<float, 24> a; F(a.data(), 12); if (mo) F(a.data() + 12, 12); else memcpy(a.data() + 12, a.data(), 48); I.mesh = malla(nm); inst.push_back(I); xf.push_back(a); mot.push_back(mo); } }
    else if (tok == "P") { F(P, 9); F(sc.fog, 3); cin >> sc.fogD >> iters; }
    else if (tok == "A") cin >> mate;
    else if (tok == "K") { int n; cin >> n; for (int i = 0; i < n; i++) { string k; int c; cin >> k >> c; vector<int> l(c); for (int& x : l) cin >> x; grF.emplace_back(k, l); } }
    else if (tok == "E") {
      auto t0 = clk::now(); int n = (int)inst.size(); RTCScene top = rtcNewScene(dev); rtcSetSceneFlags(top, RTC_SCENE_FLAG_FILTER_FUNCTION_IN_ARGUMENTS);
      if (!grF.empty()) { string pre = grF[0].first.substr(0, grF[0].first.find('/') + 1); for (auto it = grs.begin(); it != grs.end();) if (it->first.compare(0, pre.size(), pre)) { rtcReleaseScene(it->second.s); it = grs.erase(it); } else ++it; }
      gbase.clear(); glist.clear(); int ncorte = nsena; vector<int> suelta(n, 1); auto cuelga = [&](RTCScene s, int i, bool gr = false) { RTCGeometry g = rtcNewGeometry(dev, RTC_GEOMETRY_TYPE_INSTANCE); rtcSetGeometryInstancedScene(g, s); rtcSetGeometryTimeStepCount(g, mot[i] ? 2 : 1); auto& a = xf[i]; for (int s = 0; s < (mot[i] ? 2 : 1); s++) { float c[12]; for (int r = 0; r < 3; r++) for (int k = 0; k < 4; k++) c[k * 3 + r] = a[s * 12 + r * 4 + k]; rtcSetGeometryTransform(g, s, RTC_FORMAT_FLOAT3X4_COLUMN_MAJOR, c); } inst[i].sena = inst[i].mask != 1 && inst[i].mask != 32 ? gr ? 0xfffffe00u : 1u << (9 + ncorte++ % 23) : 0; rtcSetGeometryMask(g, inst[i].mask | inst[i].sena); rtcCommitGeometry(g); rtcAttachGeometryByID(top, g, (unsigned)gbase.size()); rtcReleaseGeometry(g); gbase.push_back((int)glist.size()); };
      for (auto& [k, l] : grF) { auto it = grs.find(k); bool vale = it != grs.end() && it->second.nt.size() == l.size(); if (vale) for (size_t j = 0; j < l.size(); j++) vale = vale && it->second.nt[j] == (int)M[inst[l[j]].mesh].nt(); if (!vale) { if (it != grs.end()) { rtcReleaseScene(it->second.s); grs.erase(it); } it = grs.emplace(k, funde(l)).first; } cuelga(it->second.s, l[0], true); for (size_t j = 0; j < l.size(); j++) { glist.push_back(l[j]); suelta[l[j]] = 0; inst[l[j]].grp = 1; inst[l[j]].sena = inst[l[j]].mask != 1 && inst[l[j]].mask != 32 ? 1u << (9 + (it->second.b0 + (int)j) % 23) : 0; memcpy(inst[l[j]].ngm, it->second.ng[j].data(), 36); } }
      for (int i = 0; i < n; i++) {
        auto& a = xf[i]; float m[12]; if (suelta[i]) { cuelga(arbol(inst[i].mesh), i); glist.push_back(i); inst[i].grp = 0; }
        for (int k = 0; k < 12; k++) m[k] = 0.5f * (a[k] + a[12 + k]); memcpy(inst[i].o2w, m, 48); memcpy(inst[i].m0, a.data(), 48); memcpy(inst[i].m1, a.data() + 12, 48);
        double A = m[0], B = m[1], C = m[2], D = m[4], E = m[5], G = m[6], H = m[8], J = m[9], K = m[10]; double det = A * (E * K - G * J) - B * (D * K - G * H) + C * (D * J - E * H); double q = det != 0 ? 1 / det : 0; double iv[9] = { (E * K - G * J) * q, (C * J - B * K) * q, (B * G - C * E) * q, (G * H - D * K) * q, (A * K - C * H) * q, (C * D - A * G) * q, (D * J - E * H) * q, (B * H - A * J) * q, (A * E - B * D) * q };
        for (int r = 0; r < 3; r++) { for (int k = 0; k < 3; k++) inst[i].w2o[r * 4 + k] = (float)iv[r * 3 + k]; inst[i].w2o[r * 4 + 3] = (float)-(iv[r * 3] * m[3] + iv[r * 3 + 1] * m[7] + iv[r * 3 + 2] * m[11]); }
      }
      rtcCommitScene(top); sc.top = top; sc.gbase = gbase.data(); sc.glist = glist.data(); sc.inst = inst.data(); sc.mesh = ms.data(); sc.mat = mats.data(); sc.tex = tex.data(); sc.bn = bn.data(); sc.srgb = lut.data(); sc.aoDist = P[5]; sc.clampL = P[6]; sc.layers = (int)P[7];
      // Irradiancia de la cúpula en función de la inclinación de la normal
      for (int i = 0; i <= 32; i++) { double z = i / 16.0 - 1, nx = sqrt(max(0.0, 1 - z * z)); double s[3] = { 0, 0, 0 }; int K = 24; for (int a = 0; a < K; a++) for (int b = 0; b < K; b++) { double u = (a + 0.5) / K, ph = 2 * M_PI * (b + 0.5) / K, r = sqrt(u), lz = sqrt(1 - u); double x = r * cos(ph); double wz = lz * z + x * nx; double A = wz >= 0 ? pow(wz, 0.55) : 0, B = wz < 0 ? sqrt(-wz) : 0; for (int c = 0; c < 3; c++) s[c] += sc.dh[c] + (sc.dz[c] - sc.dh[c]) * A + (sc.dn[c] - sc.dh[c]) * B; } for (int c = 0; c < 3; c++) sc.domeE[i][c] = (float)(s[c] / (K * K) * M_PI); }
      size_t N = (size_t)w * h; static vector<float> AU, AD, SU, SH, EM, NZ, HDR, BL, VB, H2; auto SM = make_shared<vector<float>>(N); for (auto* v : { &AU, &AD, &SU, &SH, &EM, &NZ, &HDR, &VB, &H2 }) if (v->size() != N * 4) v->assign(N * 4, 0.f);
      const int TS = 32; int tx = (w + TS - 1) / TS, ty = (h + TS - 1) / TS; double tc = seg(t0);
      par(tx * ty, [&](int k) { int x = (k % tx) * TS, y = (k / tx) * TS; ispc::render_tile(&sc, x, y, min(x + TS, w), min(y + TS, h), spp, AU.data(), AD.data(), SU.data(), SH.data(), EM.data(), NZ.data(), SM->data(), VB.data()); });
      if (getenv("GEOM")) { FILE* fg = fopen((out + ".geo").c_str(), "wb"); fwrite(NZ.data(), 4, N * 4, fg); fclose(fg); } // normal y distancia de cada píxel, para los dibujos de línea
      double tr = seg(t0); int rows = (h + 15) / 16; auto filas = [&](auto f) { par(rows, [&](int r) { f(r * 16, min(h, r * 16 + 16)); }); };
      int Nn = (int)N; float sl[5] = { 1.2f, 2.2f, 4.f, 7.f, 11.f }; HDR.resize(N * 4);
      if (iters > 0) { // difusa por un lado; por otro, reflejos (3 canales) con la visibilidad del brillo, filtrados según la rugosidad
        static vector<float> G, A, B, U, V; G.resize(N * 6); for (auto* v : { &A, &B, &U, &V }) v->resize(N * 4);
        filas([&](int a, int b) { ispc::guia(w, h, a, b, NZ.data(), SH.data(), AU.data(), G.data()); ispc::separa(Nn, a * w, b * w, AD.data(), AD.data(), A.data()); ispc::separa(Nn, a * w, b * w, SH.data(), SU.data(), U.data()); });
        for (int i = 0; i < iters; i++) { filas([&](int a, int b) { ispc::atrous(w, h, a, b, 1 << i, sl[i], 0, A.data(), B.data(), G.data()); }); swap(A, B); }
        for (int i = 0; i < min(iters, 4); i++) { filas([&](int a, int b) { ispc::atrous(w, h, a, b, 1 << i, 0.8f + i, 1, U.data(), V.data(), G.data()); }); swap(U, V); }
        filas([&](int a, int b) { ispc::suma(Nn, a * w, b * w, AU.data(), A.data(), SU.data(), U.data(), EM.data(), HDR.data()); });
      } else filas([&](int a, int b) { for (size_t i = (size_t)a * w; i < (size_t)b * w; i++) for (int c = 0; c < 3; c++) { float t = AU[i * 4 + c] * AD[i * 4 + c] + SU[i * 4 + c] * SU[i * 4 + 3] + SH[i * 4 + c] + EM[i * 4 + c]; HDR[i * 4 + c] = t > 0 ? t : 0; } });
      if (iters > 0) { filas([&](int a, int b) { ispc::barre(w, h, a, b, HDR.data(), H2.data(), VB.data()); }); swap(HDR, H2); }
      // Resplandor: tres radios sobre la imagen lineal reducida
      { int bw = w / 4, bh = h / 4; vector<float> a(bw * bh * 3), t(bw * bh * 3), acc(bw * bh * 3, 0.f); par(bh, [&](int y) { for (int x = 0; x < bw; x++) for (int c = 0; c < 3; c++) { float s = 0; for (int j = 0; j < 4; j++) for (int i = 0; i < 4; i++) s += min(HDR[((size_t)(y * 4 + j) * w + x * 4 + i) * 4 + c], 14.f); a[(y * bw + x) * 3 + c] = s / 16; } });
        float R[3] = { 2.2f, 8.f, 26.f }, G[3] = { 0.5f, 0.32f, 0.18f }; for (int q = 0; q < 3; q++) { int K = (int)ceil(R[q] * 2.5f); vector<float> k(K + 1); float s = 0; for (int i = 0; i <= K; i++) { k[i] = exp(-i * i / (2 * R[q] * R[q])); s += i ? 2 * k[i] : k[i]; } for (auto& v : k) v /= s;
          int L = bw * 3; par(bh, [&](int y) { vector<float> f((size_t)(bw + 2 * K) * 3); for (int x = -K; x < bw + K; x++) for (int c = 0; c < 3; c++) f[(x + K) * 3 + c] = a[(y * bw + clamp(x, 0, bw - 1)) * 3 + c]; const float* m = f.data() + K * 3; float* d = &t[(size_t)y * L]; for (int j = 0; j < L; j++) d[j] = m[j] * k[0]; for (int i = 1; i <= K; i++) { const float *p = m + i * 3, *q = m - i * 3; float g = k[i]; for (int j = 0; j < L; j++) d[j] += g * (p[j] + q[j]); } });
          par(bh, [&](int y) { vector<float> f(L); const float* m = &t[(size_t)y * L]; for (int j = 0; j < L; j++) f[j] = m[j] * k[0]; for (int i = 1; i <= K; i++) { const float *p = &t[(size_t)min(y + i, bh - 1) * L], *q = &t[(size_t)max(y - i, 0) * L]; float g = k[i]; for (int j = 0; j < L; j++) f[j] += g * (p[j] + q[j]); } float* d = &acc[(size_t)y * L]; for (int j = 0; j < L; j++) d[j] += f[j] * G[q]; }); }
        BL.resize(N * 4); par(h, [&](int y) { float fy = (y + 0.5f) / 4 - 0.5f; int y0 = clamp((int)floor(fy), 0, bh - 1), y1 = min(y0 + 1, bh - 1); float v = clamp(fy - y0, 0.f, 1.f); for (int x = 0; x < w; x++) { float fx = (x + 0.5f) / 4 - 0.5f; int x0 = clamp((int)floor(fx), 0, bw - 1), x1 = min(x0 + 1, bw - 1); float u = clamp(fx - x0, 0.f, 1.f); for (int c = 0; c < 3; c++) BL[((size_t)y * w + x) * 4 + c] = (acc[(y0 * bw + x0) * 3 + c] * (1 - u) + acc[(y0 * bw + x1) * 3 + c] * u) * (1 - v) + (acc[(y1 * bw + x0) * 3 + c] * (1 - u) + acc[(y1 * bw + x1) * 3 + c] * u) * v; } }); }
      auto rgb = make_shared<vector<uint8_t>>(N * 3); filas([&](int a, int b) { ispc::revela(w, h, a, b, HDR.data(), BL.data(), P[0], P[1], P[2], P[3], P[4], bn.data(), sc.frame, rgb->data()); });
      rtcReleaseScene(top); double tt = seg(t0); string o = out, ma = mate; int W = w, H = h;
      es.pon([=] { string tmp = o + ".tmp"; if (o.size() > 4 && o.substr(o.size() - 4) == ".png") stbi_write_png(tmp.c_str(), W, H, 3, rgb->data(), W * 3); else stbi_write_jpg(tmp.c_str(), W, H, 3, rgb->data(), 97); rename(tmp.c_str(), o.c_str());
        if (ma != "-") { vector<uint8_t> g(W * H); for (int i = 0; i < W * H; i++) g[i] = (uint8_t)(min(1.f, (*SM)[i]) * 255 + 0.5f); string t2 = ma + ".tmp"; stbi_write_jpg(t2.c_str(), W, H, 1, g.data(), 95); rename(t2.c_str(), ma.c_str()); }
        printf("ok %s %.2f %.2f %.2f\n", o.c_str(), tc, tr, tt); fflush(stdout); });
    }
  }
  es.cierra(); return 0;
}
