#pragma once
#include "panel.h"
Hoja hLuna(float e = 0); const Hoja& hCostado(); const Hoja& hCapo(); const Cont& boca(); V enTecho(float x, float y);
// altura de una hoja en (x, y) y profundidad del morro según el ancho
inline float altura(const Hoja& H, float x, float y, float no = -1e9f) { float z = no; y = std::fabs(y); for (auto& t : H.t) { V a = H.p[t[0]], b = H.p[t[1]], c = H.p[t[2]]; float d = (b.x - a.x) * (c.y - a.y) - (c.x - a.x) * (b.y - a.y); if (std::fabs(d) < 1e-6f) continue; float u = ((x - a.x) * (c.y - a.y) - (c.x - a.x) * (y - a.y)) / d, v = ((b.x - a.x) * (y - a.y) - (x - a.x) * (b.y - a.y)) / d; if (u < -1e-4f || v < -1e-4f || u + v > 1.0001f) continue; z = std::max(z, a.z + (b.z - a.z) * u + (c.z - a.z) * v); } return z; }
inline float morroX(float y) { static const float Y[] = { 0, 286, 560, 745, 930, 1060, 1140 }, X[] = { -640, -633, -616, -580, -520, -456, -400 }; y = std::fabs(y); for (int i = 0; i < 6; i++) if (y < Y[i + 1]) return mix(X[i], X[i + 1], (y - Y[i]) / (Y[i + 1] - Y[i])); return X[6]; }
