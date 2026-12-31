// Carrocería del Ford Raptor T1+: líneas guía en mm medidas sobre los planos (x hacia atrás desde el eje delantero, y > 0 lado derecho, z desde el suelo).
#include "panel.h"
#include "carroceria.h"
using Gs = std::vector<Guia>;
// ── capó y aletas delanteras, de una pieza
static Hoja mCapo() { Loft L; L.h = 11; L.g = {
  { { -612, 0, 970 }, { -640, 0, 982 }, { -637, 0, 1004 }, { -560, 0, 1034 }, { -430, 0, 1073 }, { -280, 0, 1113 }, { -100, 0, 1156 }, { 60, 0, 1187 }, { 130, 0, 1197 }, { 195, 0, 1205 }, { 262, 0, 1211 } },
  { { -606, 262, 970 }, { -634, 262, 982 }, { -631, 262, 1004 }, { -556, 265, 1034 }, { -428, 270, 1074 }, { -278, 280, 1114 }, { -98, 292, 1157 }, { 66, 303, 1188 }, { 138, 309, 1198 }, { 205, 314, 1206 }, { 275, 318, 1212 } },
  { { -605, 286, 970 }, { -633, 286, 982 }, { -630, 286, 1002 }, { -556, 289, 1028 }, { -428, 295, 1065 }, { -278, 306, 1104 }, { -98, 319, 1147 }, { 66, 331, 1179 }, { 138, 338, 1191 }, { 207, 342, 1201 }, { 278, 346, 1209 } },
  { { -588, 560, 968 }, { -616, 560, 980 }, { -613, 560, 1000 }, { -545, 563, 1024 }, { -422, 570, 1059 }, { -275, 580, 1096 }, { -95, 592, 1139 }, { 80, 602, 1173 }, { 170, 607, 1187 }, { 265, 612, 1199 }, { 372, 616, 1210 } },
  { { -552, 745, 966 }, { -580, 745, 978 }, { -575, 745, 1004 }, { -520, 748, 1031 }, { -405, 752, 1062 }, { -262, 758, 1096 }, { -85, 766, 1138 }, { 105, 774, 1174 }, { 240, 780, 1192 }, { 385, 784, 1204 }, { 548, 788, 1212 } },
  { { -492, 930, 960 }, { -520, 930, 974 }, { -512, 932, 1038 }, { -470, 959, 1074 }, { -373, 975, 1104 }, { -240, 992, 1141 }, { -70, 1004, 1178 }, { 130, 1000, 1202 }, { 332, 978, 1211 }, { 496, 936, 1213 }, { 655, 862, 1209 } },
  { { -432, 1058, 948 }, { -456, 1062, 960 }, { -450, 1064, 1000 }, { -420, 1088, 1032 }, { -326, 1108, 1060 }, { -196, 1122, 1096 }, { -36, 1130, 1130 }, { 150, 1129, 1152 }, { 345, 1112, 1160 }, { 505, 1022, 1172 }, { 668, 858, 1188 } },
  { { -420, 1066, 940 }, { -441, 1071, 950 }, { -434, 1074, 958 }, { -400, 1100, 961 }, { -312, 1118, 1000 }, { -186, 1132, 1066 }, { -32, 1140, 1102 }, { 152, 1139, 1122 }, { 350, 1121, 1130 }, { 512, 1030, 1140 }, { 678, 854, 1166 } } };
  L.r = { 0, 10, 10, 60, 90, 34, 14, 0 }; L.b = { 0, 1, 0, 0, 8, 6, 0 }; L.viva = { 1, 2 }; return loft(L); }
// quiebro del borde del morro con un radio pequeño: el canto baja 20 mm
// ── parabrisas de policarbonato
static V luna(float s, float f) { static const Guia C = { { 300, 0, 1200 }, { 495, 0, 1322 }, { 707, 0, 1444 }, { 905, 0, 1546 }, { 1109, 0, 1624 } }, S = { { 544, 782, 1216 }, { 700, 752, 1303 }, { 870, 720, 1396 }, { 1030, 688, 1490 }, { 1180, 656, 1588 } };
  auto ev = [&](const Guia& g) { float t = cl(s, 0, 0.99999f) * 4; int j = (int)t; auto P = [&](int k) { return k < 0 ? g[0] * 2 - g[1] : k > 4 ? g[4] * 2 - g[3] : g[k]; }; return cr(P(j - 1), P(j), P(j + 1), P(j + 2), t - j); }; V a = ev(C), b = ev(S); float w = 0.30f * f * f + 0.70f * std::pow(f, 5.f), wz = 0.45f * f * f + 0.55f * std::pow(f, 4.f); return V(mix(a.x, b.x, w), b.y * f, mix(a.z, b.z, wz)); }
Hoja hLuna(float e) { Hoja H; const int U = 60, W = 72; for (int i = 0; i <= U; i++) for (int k = 0; k <= W; k++) H.p.push_back(luna(i / (float)U, k / (float)W)); for (int i = 0; i < U; i++) for (int k = 0; k < W; k++) { int a = i * (W + 1) + k, b = a + W + 1; H.t.push_back({ a, b, a + 1 }); H.t.push_back({ a + 1, b, b + 1 }); } normales(H); if (e) for (size_t i = 0; i < H.p.size(); i++) H.p[i] = H.p[i] + H.n[i] * e; return H; }
// ── techo y tapa trasera: superficie única con la joroba de la toma
static float joroba(float x, float y) { y = std::fabs(y); return 22.f * sst(1340, 1790, x) * (1 - sst(330, 610, y)) * (1 - sst(1850, 2720, x)) - 62.f * sst(1130, 1540, x) * (1 - sst(1560, 1600, x)) * (1 - sst(398, 446, y)); }
static Hoja mTecho() { Loft L; L.h = 12; const float Z0[] = { 1624, 1660, 1684, 1698, 1711, 1720, 1721, 1714, 1699, 1668, 1610, 1547, 1510, 1476 }; const float XC[] = { 1109, 1264, 1395, 1493, 1650, 1900, 2065, 2222, 2408, 2645, 2972, 3300, 3480, 3620 };
  const float XB[] = { 1180, 1268, 1395, 1493, 1660, 1905, 2070, 2222, 2408, 2645, 2972, 3300, 3480, 3614 }, YB[] = { 656, 645, 630, 621, 615, 617, 632, 672, 684, 681, 664, 636, 616, 594 }, ZB[] = { 1588, 1621, 1657, 1678, 1697, 1706, 1706, 1700, 1684, 1650, 1597, 1540, 1503, 1470 };
  for (float f : { 0.f, 0.3f, 0.55f, 0.78f, 0.92f, 1.f }) { Guia g; for (int j = 0; j < 14; j++) { float w = j ? f * f : 0.30f * f * f + 0.70f * std::pow(f, 5.f), wz = j > 3 ? 0.35f * f * f + 0.65f * std::pow(f, 5.f) : 0.45f * f * f + 0.55f * std::pow(f, 4.f); g.push_back(V(mix(XC[j], XB[j], w), YB[j] * f, mix(Z0[j], ZB[j], wz))); } L.g.push_back(g); }
  Hoja H = loft(L); return deforma(H, [](V p) { p.z += joroba(p.x, p.y); return p; }); }
V enTecho(float x, float y) { static const Hoja H = mTecho(); static std::vector<int> T; V r(x, y, 0); y = std::fabs(y); for (auto& t : H.t) { V a = H.p[t[0]], b = H.p[t[1]], c = H.p[t[2]]; float d = (b.x - a.x) * (c.y - a.y) - (c.x - a.x) * (b.y - a.y); if (std::fabs(d) < 1e-6f) continue; float u = ((x - a.x) * (c.y - a.y) - (c.x - a.x) * (y - a.y)) / d, v = ((b.x - a.x) * (y - a.y) - (x - a.x) * (b.y - a.y)) / d; if (u >= -1e-3f && v >= -1e-3f && u + v <= 1.001f) { r.z = a.z + u * (b.z - a.z) + v * (c.z - a.z); return r; } } return r; }
// boca de la toma en planta: recta delante y arco detrás
const Cont& boca() { static const Cont c({ { 1556, -430 }, { 1620, -407 }, { 1700, -364 }, { 1820, -285 }, { 1933, -185 }, { 1988, -95 }, { 2005, 0 }, { 1988, 95 }, { 1933, 185 }, { 1820, 285 }, { 1700, 364 }, { 1620, 407 }, { 1556, 430 } }, { { 0, 12 }, { 12, 12 } }); return c; }
// ── costado: montante, puerta y hombro sobre la rueda de repuesto
static Hoja mCostado(float e = 0) { Loft L; L.h = 11; L.g = {
  { { 470, 797, 1186 }, { 544, 784, 1220 }, { 740, 747, 1326 }, { 937, 708, 1432 }, { 1100, 674, 1528 }, { 1264, 649, 1622 }, { 1395, 632, 1662 }, { 1493, 623, 1683 }, { 1664, 617, 1702 }, { 1909, 619, 1709 }, { 2070, 634, 1708 }, { 2240, 672, 1702 } },
  { { 470, 846, 1160 }, { 560, 830, 1188 }, { 760, 795, 1292 }, { 937, 769, 1388 }, { 1100, 737, 1480 }, { 1264, 709, 1566 }, { 1412, 688, 1620 }, { 1510, 678, 1644 }, { 1664, 671, 1662 }, { 1909, 670, 1674 }, { 2070, 678, 1676 }, { 2240, 706, 1672 } },
  { { 470, 880, 1132 }, { 575, 862, 1160 }, { 800, 829, 1262 }, { 937, 808, 1347 }, { 1100, 779, 1436 }, { 1264, 751, 1510 }, { 1428, 723, 1569 }, { 1530, 712, 1592 }, { 1664, 702, 1612 }, { 1909, 695, 1626 }, { 2070, 700, 1628 }, { 2240, 742, 1610 } },
  { { 470, 902, 1100 }, { 590, 884, 1120 }, { 855, 862, 1184 }, { 987, 862, 1186 }, { 1130, 858, 1189 }, { 1290, 852, 1196 }, { 1440, 846, 1206 }, { 1540, 841, 1222 }, { 1664, 831, 1272 }, { 1830, 812, 1350 }, { 2060, 812, 1398 }, { 2240, 870, 1424 } },
  { { 470, 938, 1010 }, { 610, 930, 1010 }, { 855, 922, 1010 }, { 987, 926, 1006 }, { 1140, 936, 1004 }, { 1300, 951, 1010 }, { 1450, 973, 1030 }, { 1560, 990, 1060 }, { 1690, 1006, 1110 }, { 1845, 996, 1186 }, { 2040, 973, 1290 }, { 2240, 938, 1344 } },
  { { 470, 984, 790 }, { 640, 988, 786 }, { 855, 994, 782 }, { 987, 1004, 780 }, { 1150, 1020, 777 }, { 1314, 1038, 775 }, { 1460, 1056, 775 }, { 1580, 1072, 776 }, { 1720, 1090, 778 }, { 1880, 1102, 790 }, { 2060, 1106, 830 }, { 2240, 1104, 880 } },
  { { 470, 994, 740 }, { 640, 998, 736 }, { 855, 1004, 732 }, { 987, 1014, 730 }, { 1150, 1030, 727 }, { 1314, 1048, 725 }, { 1460, 1066, 725 }, { 1580, 1082, 726 }, { 1720, 1100, 728 }, { 1880, 1112, 740 }, { 2060, 1116, 780 }, { 2240, 1114, 830 } } };
  L.r = { 0, 26, 12, 34, 90, 0, 0 }; L.b = { 3, 2, 5, 4, 3, 0 }; Hoja H = loft(L); if (e) for (size_t i = 0; i < H.p.size(); i++) H.p[i] = H.p[i] + H.n[i] * e; return H; }
static const Cont& cPuerta() { static const Cont c({ { 712, 1246 }, { 754, 1180 }, { 757, 1100 }, { 757, 784 }, { 1100, 779 }, { 1400, 777 }, { 1640, 779 }, { 1684, 823 }, { 1716, 930 }, { 1764, 1046 }, { 1829, 1143 }, { 1911, 1217 }, { 2040, 1284 }, { 2150, 1310 }, { 2160, 1400 }, { 2118, 1540 }, { 2086, 1636 }, { 2040, 1668 }, { 1909, 1677 }, { 1664, 1665 }, { 1428, 1604 }, { 1264, 1548 }, { 1100, 1467 }, { 937, 1376 }, { 800, 1298 } }, { { 0, 18 }, { 3, 26 }, { 6, 34 }, { 13, 22 }, { 16, 36 } }); return c; }
static const Cont& cVent() { static const Cont c({ { 824, 1284 }, { 856, 1190 }, { 1000, 1187 }, { 1150, 1189 }, { 1300, 1196 }, { 1500, 1212 }, { 1610, 1250 }, { 1740, 1316 }, { 1840, 1364 }, { 1940, 1394 }, { 2060, 1406 }, { 2042, 1500 }, { 2022, 1600 }, { 1990, 1626 }, { 1827, 1622 }, { 1650, 1604 }, { 1520, 1588 }, { 1428, 1566 }, { 1264, 1508 }, { 1100, 1435 }, { 937, 1350 } }, { { 0, 16 }, { 1, 22 }, { 10, 40 }, { 12, 34 } }); return c; }
// ── flanco trasero (fibra vista): de la arista de la tapa al estante de la aleta
static Hoja mFlanco() { Loft L; L.h = 12; L.g = {
  { { 2070, 634, 1708 }, { 2222, 672, 1700 }, { 2408, 684, 1684 }, { 2645, 681, 1650 }, { 2972, 664, 1597 }, { 3300, 636, 1540 }, { 3480, 616, 1503 }, { 3614, 594, 1470 }, { 3760, 566, 1318 } },
  { { 2070, 672, 1672 }, { 2222, 712, 1660 }, { 2408, 724, 1642 }, { 2645, 718, 1608 }, { 2972, 696, 1556 }, { 3300, 664, 1502 }, { 3480, 642, 1466 }, { 3614, 620, 1436 }, { 3770, 592, 1290 } },
  { { 2070, 790, 1530 }, { 2222, 850, 1510 }, { 2408, 862, 1494 }, { 2645, 838, 1476 }, { 2972, 768, 1448 }, { 3300, 712, 1410 }, { 3480, 684, 1384 }, { 3614, 660, 1356 }, { 3780, 640, 1264 } },
  { { 2070, 940, 1330 }, { 2222, 978, 1338 }, { 2408, 962, 1350 }, { 2645, 906, 1352 }, { 2972, 822, 1350 }, { 3300, 772, 1330 }, { 3480, 742, 1312 }, { 3614, 724, 1294 }, { 3790, 700, 1240 } },
  { { 2070, 985, 1318 }, { 2222, 1022, 1320 }, { 2408, 1016, 1322 }, { 2645, 986, 1326 }, { 2972, 948, 1330 }, { 3300, 916, 1328 }, { 3480, 903, 1327 }, { 3614, 892, 1326 }, { 3800, 872, 1325 } } };
  L.r = { 0, 26, 0, 26, 0 }; L.b = { 3, 4, -6, 0 }; L.viva = { 7 }; return loft(L); }
static const Cont& cFlanco() { static const Cont c({ { 2206, 1760 }, { 2262, 1690 }, { 2322, 1604 }, { 2362, 1500 }, { 2386, 1400 }, { 2380, 1352 }, { 2310, 1300 }, { 2300, 1150 }, { 4000, 1150 }, { 4000, 1760 } }, { { 0, 0 }, { 5, 24 }, { 6, 0 }, { 7, 0 }, { 8, 0 }, { 9, 0 } }); return c; }
// ── aleta trasera (RAPTOR) y su continuación fija hacia el costado
static Hoja mAleta() { Loft L; L.h = 11; L.g = {
  { { 2210, 1006, 1316 }, { 2408, 1016, 1322 }, { 2645, 986, 1326 }, { 2972, 948, 1330 }, { 3300, 916, 1328 }, { 3480, 903, 1327 }, { 3614, 892, 1326 }, { 3800, 872, 1325 }, { 3950, 856, 1325 } },
  { { 2210, 1052, 1296 }, { 2408, 1062, 1304 }, { 2645, 1040, 1313 }, { 2972, 1006, 1318 }, { 3300, 974, 1317 }, { 3480, 955, 1316 }, { 3614, 936, 1315 }, { 3800, 904, 1313 }, { 3950, 880, 1312 } },
  { { 2210, 1094, 1180 }, { 2408, 1113, 1180 }, { 2645, 1120, 1184 }, { 2972, 1116, 1188 }, { 3300, 1092, 1188 }, { 3480, 1064, 1186 }, { 3614, 1026, 1184 }, { 3800, 962, 1180 }, { 3950, 906, 1176 } },
  { { 2210, 1106, 1020 }, { 2408, 1124, 1020 }, { 2645, 1138, 1022 }, { 2972, 1141, 1026 }, { 3300, 1122, 1028 }, { 3480, 1094, 1030 }, { 3614, 1056, 1030 }, { 3800, 986, 1028 }, { 3950, 922, 1024 } },
  { { 2210, 1112, 860 }, { 2408, 1126, 860 }, { 2645, 1142, 858 }, { 2972, 1146, 850 }, { 3300, 1128, 846 }, { 3480, 1100, 844 }, { 3614, 1062, 842 }, { 3800, 990, 842 }, { 3950, 924, 842 } },
  { { 2210, 1112, 700 }, { 2408, 1124, 700 }, { 2645, 1140, 700 }, { 2972, 1144, 700 }, { 3300, 1126, 700 }, { 3480, 1098, 700 }, { 3614, 1060, 700 }, { 3800, 988, 700 }, { 3950, 922, 700 } } };
  L.r = { 0, 26, 60, 50, 0, 0 }; L.b = { 2, 6, 3, 0, 0 }; return loft(L); }
static const Cont& cAleta() { static const Cont c({ { 2562, 1420 }, { 2566, 1290 }, { 2604, 1200 }, { 2664, 1098 }, { 2744, 982 }, { 2790, 1022 }, { 2920, 1066 }, { 3074, 1080 }, { 3240, 1080 }, { 3490, 1080 }, { 3660, 1080 }, { 3888, 1146 }, { 3932, 1170 }, { 3946, 1230 }, { 3946, 1420 } }, { { 0, 0 }, { 4, 6 }, { 10, 24 }, { 12, 14 }, { 14, 0 } }); return c; }
static const Cont& cGarra() { static const Cont c({ { 2558, 1420 }, { 2562, 1289 }, { 2600, 1198 }, { 2660, 1096 }, { 2740, 980 }, { 2690, 940 }, { 2624, 868 }, { 2450, 951 }, { 2269, 1040 }, { 2330, 1110 }, { 2416, 1192 }, { 2488, 1262 }, { 2500, 1420 } }, { { 0, 0 }, { 4, 6 }, { 6, 4 }, { 8, 20 }, { 12, 0 } }); return c; }
static const Cont& cEstante() { static const Cont c({ { 2262, 1150 }, { 2262, 1500 }, { 2420, 1500 }, { 2500, 1420 }, { 2488, 1262 }, { 2416, 1192 }, { 2330, 1110 } }, { { 0, 0 }, { 1, 0 }, { 2, 0 }, { 3, 0 } }); return c; }
// ── costado bajo
static Hoja mBajo() { Loft L; L.h = 11; L.g = {
  { { 470, 960, 1150 }, { 640, 980, 1150 }, { 987, 990, 1150 }, { 1314, 1010, 1150 }, { 1700, 1060, 1150 }, { 2060, 1088, 1150 }, { 2300, 1100, 1150 }, { 2500, 1110, 1150 }, { 2660, 1116, 1150 } },
  { { 470, 990, 900 }, { 640, 1000, 900 }, { 987, 1012, 900 }, { 1314, 1034, 900 }, { 1700, 1084, 900 }, { 2060, 1108, 900 }, { 2300, 1118, 900 }, { 2500, 1130, 900 }, { 2660, 1138, 900 } },
  { { 470, 1000, 764 }, { 640, 1008, 764 }, { 987, 1022, 762 }, { 1314, 1046, 760 }, { 1700, 1096, 758 }, { 2060, 1118, 758 }, { 2300, 1127, 758 }, { 2500, 1136, 758 }, { 2660, 1142, 758 } },
  { { 470, 1002, 640 }, { 640, 1010, 636 }, { 987, 1024, 630 }, { 1314, 1050, 626 }, { 1700, 1098, 624 }, { 2060, 1118, 624 }, { 2300, 1126, 624 }, { 2500, 1132, 624 }, { 2660, 1136, 624 } },
  { { 470, 960, 480 }, { 640, 966, 476 }, { 987, 978, 470 }, { 1314, 1002, 466 }, { 1700, 1048, 466 }, { 2060, 1070, 466 }, { 2300, 1078, 466 }, { 2500, 1082, 466 }, { 2660, 1084, 466 } },
  { { 470, 900, 362 }, { 640, 904, 360 }, { 987, 914, 358 }, { 1314, 936, 356 }, { 1700, 980, 356 }, { 2060, 1002, 356 }, { 2300, 1008, 356 }, { 2500, 1010, 356 }, { 2660, 1010, 356 } } };
  L.r = { 0, 60, 26, 26, 40, 0 }; L.b = { 0, 2, 2, 3, 4 }; return loft(L); }
static const Cont& cEstribo() { static const Cont c({ { 598, 772 }, { 1100, 768 }, { 1560, 766 }, { 1446, 664 }, { 1530, 520 }, { 1650, 420 }, { 1742, 300 }, { 598, 300 } }, { { 0, 20 }, { 2, 10 }, { 3, 40 }, { 6, 0 }, { 7, 0 } }); return c; }
static const Cont& cNegro() { static const Cont c({ { 1564, 766 }, { 1692, 774 }, { 1800, 790 }, { 1909, 815 }, { 2040, 856 }, { 2155, 906 }, { 2222, 972 }, { 2266, 1036 }, { 2450, 947 }, { 2622, 864 }, { 2580, 757 }, { 2553, 627 }, { 2538, 480 }, { 2538, 300 }, { 1746, 300 }, { 1654, 420 }, { 1534, 520 }, { 1450, 664 } }, { { 0, 10 }, { 7, 10 }, { 9, 6 }, { 13, 0 }, { 14, 0 }, { 17, 40 } }); return c; }
// montante fijo entre la aleta y la puerta
static const Cont& cMontante() { static const Cont c({ { 676, 1262 }, { 708, 1246 }, { 750, 1180 }, { 753, 1100 }, { 753, 776 }, { 602, 776 }, { 612, 900 }, { 622, 1040 }, { 630, 1150 }, { 660, 1180 } }, { { 1, 18 }, { 4, 26 }, { 5, 24 } }); return c; }

struct Bases { Hoja capo, techo, costado, flanco, aleta, bajo; }; static const Bases& B() { static const Bases b{ mCapo(), mTecho(), mCostado(), mFlanco(), mAleta(), mBajo() }; return b; }
const Hoja& hCostado() { return B().costado; }
const Hoja& hCapo() { return B().capo; }
#define XZ(c) [](V p) { return c()(p.x, p.z); }
static const float G = 2.2f; // media holgura entre paneles
PIEZA(k_capo) { return panel(entera(B().capo), 4.0f, 2); }
PIEZA(k_techo) { Hoja H = entera(recorta(recorta(B().techo, [](V p) { return -boca()(p.x, p.y); }), [](V p) { return p.x - 2222 + G; })); return panel(H, 3.6f, 2); }
PIEZA(k_tapa) { Hoja H = entera(recorta(B().techo, [](V p) { return 2222 + G - p.x; })); return panel(H, 3.6f, 2); }
// orla serigrafiada: distancia al borde del parabrisas en coordenadas de la propia luna
static V2 enLuna(V p) { float y = std::fabs(p.y), lo = -0.05f, hi = 1.05f, f = 0; for (int i = 0; i < 22; i++) { float s = (lo + hi) / 2; float yb = std::max(500.f, luna(cl(s), 1).y); f = std::min(1.f, y / yb); if (luna(cl(s), f).x < p.x) lo = s; else hi = s; } return V2(cl((lo + hi) / 2), f); }
static float orla(V p, V) { V2 q = enLuna(p); return std::max({ 58 - q.x * 1150, (q.x - 1) * 1150 + 26, 40 - (1 - q.y) * 700 }); }
PIEZA(k_luna) { return panel(entera(recorta(hLuna(0), [](V p) { return -1.f; })), 5.0f, 2, orla); }
PIEZA(k_visera) { return panel(entera(recorta(hLuna(0.9f), [](V p) { V2 q = enLuna(p); float d = (1 - q.x) * 1150; return std::max(d - 118, 7 - d) ; })), 0.5f, 2); }
static Hoja rail() { return recorta(recorta(B().costado, [](V p) { return -(cPuerta()(p.x, p.z) - G); }), [](V p) { return std::max(676 - p.x, std::max(1235 - p.z + (p.x > 1000 ? 0.f : 0.f), p.x - (2105 + (1704 - p.z) * 0.328f))); }); }
PIEZA(k_marco) { return doble(panel(rail(), 3.6f, 1)); }
PIEZA(k_montante) { return doble(panel(recorta(B().costado, XZ(cMontante)), 3.6f, 1)); }
static Hoja puerta() { return recorta(recorta(B().costado, [](V p) { return cPuerta()(p.x, p.z) + G; }), [](V p) { return -cVent()(p.x, p.z); }); }
PIEZA(k_puerta) { return panel(puerta(), 3.6f, 1); }
PIEZA(k_puertaI) { return panel(simetrica(puerta()), 3.6f, 1); }
static Hoja vidrio() { Hoja H = recorta(B().costado, [](V p) { return cVent()(p.x, p.z) - 9; }); for (size_t i = 0; i < H.p.size(); i++) H.p[i] = H.p[i] - H.n[i] * 4.2f; return H; }
static float borde(V p, V) { return -cVent()(p.x, p.z) - 26; }
PIEZA(k_vidrio) { return panel(vidrio(), 3.0f, 1, borde); }
PIEZA(k_vidrioI) { return panel(simetrica(vidrio()), 3.0f, 1, borde); }
// trampilla corredera y aireador del cristal de la puerta: tiras de 3 mm pegadas por fuera
static float rec(float x, float z, float x0, float x1, float z0, float z1, float r) { return caja2({ x - (x0 + x1) / 2, z - (z0 + z1) / 2 }, { (x1 - x0) / 2, (z1 - z0) / 2 }, r); }
static Hoja sobreV(float e) { Hoja H = recorta(B().costado, [](V p) { return cVent()(p.x, p.z) - 2; }); for (size_t i = 0; i < H.p.size(); i++) H.p[i] = H.p[i] + H.n[i] * (e - 4.2f); return H; }
static float trampilla(V p) { float m = std::fabs(rec(p.x, p.z, 1440, 1590, 1340, 1480, 14) + 6) - 6; float ra = std::min(std::max(std::fabs(p.z - 1484) - 5, std::fabs(p.x - 1635) - 195), std::max(std::fabs(p.z - 1336) - 5, std::fabs(p.x - 1635) - 195)); return std::min(m, ra); }
static float aireador(V p) { return rec(p.x, p.z, 1860, 2006, 1452, 1568, 16); }
PIEZA(k_tramp) { return doble(panel(recorta(sobreV(3), trampilla), 3.0f, 1)); }
PIEZA(k_aireA) { return doble(panel(recorta(sobreV(7), [](V p) { return std::fabs(std::hypot(p.x - 1932, p.z - 1512) - 47) - 7; }), 5.0f, 1)); }
PIEZA(k_aire) { return doble(panel(recorta(sobreV(2.4f), aireador), 2.4f, 1)); }
PIEZA(k_flanco) { return doble(panel(recorta(recorta(B().flanco, XZ(cFlanco)), [](V p) { float a = (p.x - 2965) / 635, yi = mix(824, 736, a) + 10, yo = mix(930, 886, a); return p.x < 2965 || p.x > 3600 ? -1.f : -std::max(std::max(yi - p.y, p.y - yo), std::max(2985 - p.x + (p.y - yi) * 0.9f, p.x - 3596)); }), 3.6f, 1)); }
PIEZA(k_aleta) { return doble(panel(recorta(B().aleta, XZ(cAleta)), 4.0f, 1)); }
PIEZA(k_garra) { return doble(panel(recorta(B().aleta, [](V p) { return cGarra()(p.x, p.z) + G * 0; }), 4.0f, 1)); }
PIEZA(k_estribo) { return doble(panel(recorta(B().bajo, XZ(cEstribo)), 4.0f, 1)); }
PIEZA(k_negro) { return doble(panel(recorta(B().bajo, XZ(cNegro)), 4.0f, 1)); }
// superficies sin recortar, para medir sobre las fotos
// rejilla del hombro: recoge aire entre el pilar y el flanco
PIEZA(k_toma) { return doble(panel(recorta(B().flanco, [](V p) { return cEstante()(p.x, p.z) - 14; }), 3.0f, 0)); }
PIEZA(x_aleta) { return panel(entera(B().aleta), 0.1f, 1); }
PIEZA(x_bajo) { return panel(entera(B().bajo), 0.1f, 1); }
PIEZA(x_costado) { return panel(entera(B().costado), 0.1f, 1); }
PIEZA(x_techo) { return panel(entera(B().techo), 0.1f, 1); }
PIEZA(x_flanco) { return panel(entera(B().flanco), 0.1f, 1); }
