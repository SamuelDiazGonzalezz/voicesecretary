# Une el guion con los tiempos de palabra del reconocedor: cada palabra del guion queda con su inicio y su fin en la toma.
# Uso: python3 -I scripts/alinea-voz.py guion.txt pal.json sil.json src/vo.js
import sys, json, re, unicodedata
g, pj, sj, out = sys.argv[1:5]
NUM = {'T1+': 'te uno plus', '2027': 'dos mil veintisiete', '2026': 'dos mil veintiseis', 'V8': 'uve ocho', 'V6': 'uve seis', 'T45': 'te cuarenta y cinco', 'FIA': 'fia', '5,0': 'cinco coma cero', '360': 'trescientos sesenta', '5.250': 'cinco mil doscientas cincuenta', '540': 'quinientos cuarenta', '4.250': 'cuatro mil doscientas cincuenta', '4x4': 'cuatro por cuatro', '350': 'trescientos cincuenta', '37': 'treinta y siete', '17': 'diecisiete', '400': 'cuatrocientos', '2.300': 'dos mil trescientos', '459': 'cuatrocientos cincuenta y nueve', '70': 'setenta', '520': 'quinientos veinte', '355': 'trescientos cincuenta y cinco', '225': 'doscientos veinticinco', '2.010': 'dos mil diez', '2.050': 'dos mil cincuenta', 'M-Sport': 'm sport', 'Al-Attiyah': 'al atiya', 'newton-metro': 'newton metro', 'fesh-fesh': 'fesh fesh', 'BFGoodrich': 'be efe gudrich', 'coilovers': 'coilovers', 'turbo': 'turbo', 'lag': 'lag', 'vivac': 'vivac'}
def lim(w): w = unicodedata.normalize('NFD', w.lower()); return re.sub(r'[^a-z0-9]', '', ''.join(c for c in w if unicodedata.category(c) != 'Mn'))
txt = open(g, encoding='utf8').read(); vis = []
for w in re.findall(r'[^\s—]+', txt):
    if re.search(r'\w', w): vis.append(w)
    elif vis: vis[-1] += w  # signo suelto tras un guion largo
uni = []  # (sonido, índice de palabra visible)
for i, w in enumerate(vis):
    k = re.sub(r'^[¡¿"(]+|[.,:;!?")]+$', '', w)
    for s in NUM.get(k, k).split(): uni.append((lim(s), i))
rec = [(t, lim(w)) for t, w in json.load(open(pj)) if lim(w)]
def dif(a, b):
    if a == b: return 0.0
    n, m = len(a), len(b); p = list(range(m + 1))
    for i in range(1, n + 1):
        q = [i] + [0] * m
        for j in range(1, m + 1): q[j] = min(p[j] + 1, q[j - 1] + 1, p[j - 1] + (a[i - 1] != b[j - 1]))
        p = q
    return min(1.0, p[m] / max(n, m))
N, M = len(uni), len(rec); B = 90; INF = 1e9; G = 0.62
D = [dict() for _ in range(N + 1)]; T = [dict() for _ in range(N + 1)]
for i in range(N + 1):
    c = int(i * M / N)
    for j in range(max(0, c - B), min(M, c + B) + 1):
        if i == 0 and j == 0: D[0][0] = 0; continue
        b, o = INF, None
        if i and j and (j - 1) in D[i - 1]:
            v = D[i - 1][j - 1] + dif(uni[i - 1][0], rec[j - 1][1])
            if v < b: b, o = v, 'd'
        if i and j in D[i - 1] and D[i - 1][j] + G < b: b, o = D[i - 1][j] + G, 'g'
        if j and (j - 1) in D[i] and D[i][j - 1] + G < b: b, o = D[i][j - 1] + G, 'r'
        if o: D[i][j] = b; T[i][j] = o
i, j = N, M; par = {}
while i or j:
    o = T[i][j]
    if o == 'd':
        if dif(uni[i - 1][0], rec[j - 1][1]) < 0.72: par[i - 1] = rec[j - 1][0]
        i -= 1; j -= 1
    elif o == 'g': i -= 1
    else: j -= 1
sil = json.load(open(sj)); FIN = float(sys.argv[5])
def sil_de(s): return max(1, len(re.findall(r'[aeiou]+', s)))
t = [par.get(k) for k in range(N)]; t[0] = 0.0
# los huecos se rellenan por sílabas entre las dos palabras conocidas que los rodean
k = 0
while k < N:
    if t[k] is None:
        a = k - 1; b = k
        while b < N and t[b] is None: b += 1
        tb = t[b] if b < N else FIN; w = [sil_de(uni[q][0]) for q in range(a, b)]; s = sum(w); ac = 0
        for q in range(a, b - 1): ac += w[q - a]; t[q + 1] = t[a] + (tb - t[a]) * ac / s
        k = b
    else: k += 1
ini = {}; 
for (s, v), x in zip(uni, t): ini.setdefault(v, x)
P = [[ini[v], None, vis[v]] for v in range(len(vis))]
# tras un silencio la palabra empieza cuando vuelve la voz: el reconocedor suele adelantarla
for a, b in sil:
    if b - a < 0.18: continue
    for q in range(len(P)):
        if a - 0.05 < P[q][0] < b:
            dur = (P[q + 1][0] if q + 1 < len(P) else FIN) - P[q][0]
            P[q][0] = b if P[q][0] > a + 0.02 or dur > (b - a) else P[q][0]
for q in range(1, len(P)): P[q][0] = max(P[q][0], P[q - 1][0] + 0.03)
for q in range(len(P)):
    f = P[q + 1][0] if q + 1 < len(P) else FIN
    for a, b in sil:
        if b - a >= 0.18 and P[q][0] + 0.05 < a < f: f = a; break
    P[q][1] = f
with open(out, 'w', encoding='utf8') as fh:
    fh.write('// Generado por scripts/alinea-voz.py: [inicio, fin, palabra] en la toma original.\nexport const PAL = [\n')
    for a, b, w in P: fh.write(f'  [{a:.2f}, {b:.2f}, {json.dumps(w, ensure_ascii=False)}],\n')
    fh.write('];\nexport const SIL = ' + json.dumps([[round(a, 3), round(b, 3)] for a, b in sil]) + ';\n')
print(len(vis), 'palabras;', len(par), 'de', N, 'emparejadas')
