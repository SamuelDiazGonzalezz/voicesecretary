# Escribe tunel.ispc: núcleo D3Q19 regularizado con turbulencia de Smagorinsky, desenrollado para que vaya vectorizado
c = [(0,0,0),(1,0,0),(-1,0,0),(0,1,0),(0,-1,0),(0,0,1),(0,0,-1),(1,1,0),(-1,-1,0),(1,-1,0),(-1,1,0),(1,0,1),(-1,0,-1),(1,0,-1),(-1,0,1),(0,1,1),(0,-1,-1),(0,1,-1),(0,-1,1)]
w = [1/3]+[1/18]*6+[1/36]*12; op = [c.index(tuple(-a for a in q)) for q in c]
def pr(v, n):  # suma simbólica c·v
    t = [(('+' if a > 0 else '-') + n[k]) for k, a in enumerate(v) if a]; return (''.join(t)).lstrip('+') or '0'
o = ['// Generado por gen-tunel.py', '#define P3 const uniform float* uniform', 'export void fila(uniform int nx, uniform size_t o0, uniform int sy, uniform int sz, P3 uniform F[19], uniform float* uniform G[19], const uniform unsigned int32* uniform M, P3 T0, uniform float cs2) {', '  foreach (x = 1 ... nx - 1) {', '    int64 k = (int64)o0 + x; unsigned int32 m = M[k];', '    cif ((m & 0x80000000) == 0) {']
for i, q in enumerate(c):
    off = f'{q[0]} + {q[1]} * sy + {q[2]} * sz'
    o.append(f'      float f{i} = F[{i}][k - (uniform int64)({off})];' if i == 0 else f'      float f{i} = (m & {1<<i}) ? F[{op[i]}][k] : F[{i}][k - (uniform int64)({off})];')
o.append('      float r = ' + ' + '.join(f'f{i}' for i in range(19)) + '; float ir = 1.0f / r;')
for a, n in enumerate('uvw'): o.append(f'      float {n} = (' + ' '.join(('+ ' if q[a] > 0 else '- ') + f'f{i}' for i, q in enumerate(c) if q[a]) + ') * ir;')
o.append('      float vv = u * u + v * v + w * w; float lim = vv > 0.0484f ? 0.22f * rsqrt(vv) : 1.0f; u *= lim; v *= lim; w *= lim; float uu = 1.5f * (u * u + v * v + w * w);')
for i, q in enumerate(c):
    s = pr(q, 'uvw'); o.append(f'      float e{i} = {w[i]:.9f}f * r * (1.0f - uu);' if i == 0 else f'      float d{i} = 3.0f * ({s}); float e{i} = {w[i]:.9f}f * r * (1.0f + d{i} + 0.5f * d{i} * d{i} - uu); float n{i} = f{i} - e{i};')
P = {}
for a, b, n in [(0,0,'xx'),(1,1,'yy'),(2,2,'zz'),(0,1,'xy'),(0,2,'xz'),(1,2,'yz')]:
    o.append(f'      float p{n} = ' + ' '.join(('+ ' if q[a]*q[b] > 0 else '- ') + f'n{i}' for i, q in enumerate(c) if q[a]*q[b]) + ';')
o.append('      float pp = sqrt(pxx * pxx + pyy * pyy + pzz * pzz + 2.0f * (pxy * pxy + pxz * pxz + pyz * pyz)); float t0 = T0[x]; float t = 0.5f * (t0 + sqrt(t0 * t0 + 25.455844f * cs2 * pp * ir)); float a = (1.0f - 1.0f / t) * 4.5f; float tr = (pxx + pyy + pzz) * 0.333333333f;')
for i, q in enumerate(c):
    t = []
    for a, b, n, k in [(0,0,'xx',1),(1,1,'yy',1),(2,2,'zz',1),(0,1,'xy',2),(0,2,'xz',2),(1,2,'yz',2)]:
        s = q[a]*q[b]
        if s: t.append(('+ ' if s > 0 else '- ') + ('2.0f * ' if k == 2 else '') + 'p' + n)
    o.append(f'      G[{i}][k] = e{i} + {w[i]:.9f}f * a * (' + ' '.join(t) + ' - tr);')
o += ['    }', '  }', '}', 'export void media(uniform int nx, uniform size_t o0, uniform int sy, uniform int sz, P3 uniform F[19], const uniform unsigned int32* uniform M, uniform float* uniform A) {', '  foreach (x = 1 ... nx - 1) { int64 k = (int64)o0 + x; if ((M[k] & 0x80000000) == 0) {']
o.append('    float r = ' + ' + '.join(f'F[{i}][k]' for i in range(19)) + '; float ir = 1.0f / r;')
for a, n in enumerate('uvw'): o.append(f'    float {n} = (' + ' '.join(('+ ' if q[a] > 0 else '- ') + f'F[{i}][k]' for i, q in enumerate(c) if q[a]) + ') * ir;')
o += ['    A[k * 4] += u; A[k * 4 + 1] += v; A[k * 4 + 2] += w; A[k * 4 + 3] += r;', '  } }', '}']
open('tunel.ispc', 'w').write('\n'.join(o) + '\n')
