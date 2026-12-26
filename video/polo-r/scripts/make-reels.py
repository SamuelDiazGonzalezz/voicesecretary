# Reels verticales del Polo R (9:16, 1080×1920), con el formato del canal (ver video/CLIPS-REELS.md): documental nítido en el
# centro, el mismo vídeo difuminado llenando el resto, título en recuadro blanco los 5 primeros segundos, subtítulos grandes y
# blancos con resplandor, y al final la imagen del cliente a pantalla completa.
# El tiempo de cada palabra sale de transcribir la propia locución (reels/palabras.json) y se ajusta al sonido real de la voz.
# Uso: python3 scripts/make-reels.py [números de reel]      SOLO_SUBS=1 solo escribe subtítulos y títulos
import difflib, json, os, re, subprocess, sys, unicodedata
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'reels')
FONTDIR = os.path.join(ROOT, '..', 'sainz-moya', 'clips', 'fonts')
FONT = os.path.join(FONTDIR, 'RedHatDisplay-Black.ttf')
MASTER, MUSICA, VOZ = (os.path.join(ROOT, 'out', x) for x in ('polo-r-alta.mp4', 'musica.wav', 'tmp/voz.wav'))
ENDCARD = os.path.join(OUT, 'fin-canal.png')
ACORDE = 617.70            # último acorde del documental, en La mayor: cierra todos los clips
END_S, XF, TITLE_S, FPS = 3.8, 0.4, 5.0, 25
W, H = 1080, 1920
VID_Y = (H - 608) // 2
_js = "Promise.all([import('./src/linea.js'),import('./src/vo.js')]).then(([L,{VO_RAW}])=>console.log(JSON.stringify(VO_RAW.map((v,i)=>({start:L.V(i),end:L.F(i),raw:v[0],des:L.V(i)-v[0],text:v[2]})))))"
VO = json.loads(subprocess.run(['node', '-e', _js], cwd=ROOT, capture_output=True, text=True, check=True).stdout)

# [desde, hasta (imagen), hasta (sonido), imagen congelada al empezar, título]. Cortes al acabar una frase y en cambio de plano, medidos sobre la voz.
CLIPS = [
    (0.0, 75.12, 75.12, 0.0, 'POR QUÉ NADIE PUDO BATIR AL POLO R EN 4 AÑOS'),
    (75.12, 151.44, 151.44, 0.0, 'DEL POLO DE CALLE AL POLO DEL MUNDIAL'),
    (151.44, 224.96, 224.96, 0.0, 'AIRE A LA VELOCIDAD DEL SONIDO: EL MOTOR DEL POLO R'),
    (224.96, 303.80, 303.80, 0.0, 'EL TURBO QUE NUNCA DEJABA DE GIRAR'),
    (303.80, 377.36, 377.36, 0.0, 'MÁS DE UN AÑO EN SECRETO CON SAINZ Y OGIER'),
    (377.36, 451.84, 451.84, 0.0, 'ASÍ ATERRIZABA EL POLO R SIN REBOTAR'),
    (451.84, 520.04, 520.04, 0.0, 'ASÍ SE FRENAN 1.200 KILOS A CASI 200 KM/H'),
    (520.04, 592.24, 592.24, 0.40, 'EL POLO R DE 2017 QUE NUNCA LLEGÓ A CORRER'),
]
# Cómo se dicen cifras y siglas, para casarlas con la transcripción
SAY = {'2011': 'dos mil once', '2013': 'dos mil trece', '2014': 'dos mil catorce', '2015': 'dos mil quince', '2016': 'dos mil dieciséis', '2017': 'dos mil diecisiete', '1.598': 'mil quinientos noventa y ocho',
       '1.6': 'uno punto seis', 'TSI': 'te ese i', '33': 'treinta y tres', '2,5': 'dos coma cinco', '315': 'trescientos quince', '318': 'trescientos dieciocho', '275': 'doscientos setenta y cinco', '1.200': 'mil doscientos',
       '355': 'trescientos cincuenta y cinco', '300': 'trescientos', '1.820': 'mil ochocientos veinte', '4': 'cuatro', 'DS3': 'de ese tres', 'WRC': 'uve doble erre ce', 'RS': 'erre ese', 'ZF': 'zeta efe', 'R': 'erre', '1': 'uno', 'FIA': 'fía'}
GLUE = ['Polo R WRC', 'Polo R', 'DS3 WRC', 'Fiesta RS', 'ZF Sachs', 'Fórmula 1', '1.6 TSI', 'los dos mil', 'y dos', 'y tres', '4 años', 'de México']
SAY = {**SAY, 'México': 'méxico'}

norm = lambda w: re.sub(r'[^a-z0-9ñ]', '', unicodedata.normalize('NFD', w.lower().replace('ñ', '\0')).encode('ascii', 'ignore').decode().replace('\0', 'ñ'))
def syl(w):
    s = SAY.get(re.sub(r'[^\w.,]', '', w).strip('.,'), w).lower().replace('que', 'ke').replace('qui', 'ki').replace('gue', 'ge').replace('gui', 'gi'); n = 0
    for part in s.split():
        n += max(1, sum(1 + len(re.findall(r'(?<=[aeoáéó])[aeoáéóíú]|(?<=[íú])[aeo]', g)) for g in re.findall(r'[aeiouáéíóúüy]+', part)))
    return n

# Dónde hay voz de verdad: tramos hablados cada 10 ms
_v = np.frombuffer(subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-i', VOZ, '-ac', '1', '-ar', '16000', '-f', 'f32le', '-'], capture_output=True, check=True).stdout, '<f4')
_e = 20 * np.log10(np.sqrt((_v[:len(_v) // 160 * 160].reshape(-1, 160).astype(float) ** 2).mean(1)) + 1e-7) > -45
SIL = []
_i = 0
while _i < len(_e):
    if _e[_i]: _i += 1; continue
    _j = _i
    while _j < len(_e) and not _e[_j]: _j += 1
    if _j - _i >= 9: SIL.append((_i / 100, _j / 100))
    _i = _j
def ajusta(t):       # el reconocedor adelanta la palabra que sigue a un silencio: se lleva al arranque real
    for x, y in SIL:
        if x - 0.02 <= t <= y + 0.10: return y
        if x > t: break
    return t
def calla(t):        # cuándo se calla la voz después de t
    for x, y in SIL:
        if x >= t: return x
    return t + 9

PAL = json.load(open(os.path.join(OUT, 'palabras.json')))
def words_timed(i):
    """[inicio, palabra] de la cláusula i: se casa el guion con la transcripción; lo que no casa se reparte por sílabas."""
    c = VO[i]; text = c['text'].replace('"', '').replace('—', ' ')
    for g in GLUE: text = text.replace(g, g.replace(' ', '\u00a0'))
    ws = [w for w in text.split(' ') if w]
    toks = [(n, norm(p)) for n, w in enumerate(ws) for q in w.split('\u00a0') for p in SAY.get(re.sub(r'[^\w.,]', '', q).strip('.,'), q).split(' ') if norm(p)]
    a, b = c['raw'], c['raw'] + c['end'] - c['start']; asr = [(t, norm(p)) for t, p in PAL if a - 0.75 <= t <= b + 0.45 and norm(p)]
    n, m = len(toks), len(asr); D = np.zeros((n + 1, m + 1)); D[:, 0] = -0.5 * np.arange(n + 1); D[0, :] = -0.15 * np.arange(m + 1); sim = np.zeros((n, m))
    for x in range(n):
        for y in range(m):
            p, q = toks[x][1], asr[y][1]; r = 1.0 if p == q else difflib.SequenceMatcher(None, p, q, autojunk=False).ratio(); sim[x, y] = 2 * r - 0.9 if r >= 0.6 else -1.5
            D[x + 1, y + 1] = max(D[x, y] + sim[x, y], D[x, y + 1] - 0.5, D[x + 1, y] - 0.3)
    x, y, T = n, m, {}
    while x > 0 and y > 0:
        if abs(D[x, y] - D[x - 1, y - 1] - sim[x - 1, y - 1]) < 1e-9:
            if sim[x - 1, y - 1] > 0: T[x - 1] = asr[y - 1][0]
            x, y = x - 1, y - 1
        elif abs(D[x, y] - D[x - 1, y] + 0.5) < 1e-9: x -= 1
        else: y -= 1
    first = {}
    for x, (w, _) in enumerate(toks): first.setdefault(w, x)
    t = [ajusta(T[first[w]] + c['des']) if first[w] in T else None for w in range(len(ws))]
    if t[0] is None: t[0] = ajusta(c['start'])
    k = [sum(syl(q) for q in w.split('\u00a0')) + 0.2 for w in ws]; t.append(min(calla(max(q for q in t if q is not None) + 0.12), c['end'] + 0.45)); w = 1
    while w < len(ws):
        if t[w] is not None and t[w] > t[w - 1] + 0.03: w += 1; continue
        e = w
        while e < len(ws) and (t[e] is None or t[e] <= t[w - 1] + 0.03): e += 1
        tot = sum(k[w - 1:e]); acc = 0
        for z in range(w, e): acc += k[z - 1]; t[z] = t[w - 1] + (t[e] - t[w - 1]) * acc / tot
        w = e
    return [(t[z], t[z + 1], ws[z]) for z in range(len(ws))], sum(1 for w in range(len(ws)) if first[w] in T)

def grupos():
    res, casadas, total = [], 0, 0; txt = lambda g: ' '.join(x[2] for x in g)
    for i in range(len(VO)):
        ws, ok = words_timed(i); casadas += ok; total += len(ws); cur = []
        for it in ws:
            if cur and len(txt(cur + [it])) > 14: res.append(cur); cur = []
            cur.append(it)
            if len(cur) >= 2 or len(txt(cur)) >= 11 or re.search(r'[,.;:?!]$', it[2]): res.append(cur); cur = []
        if cur: res.append(cur)
    G = [[g[0][0] - 0.04, g[-1][1], txt(g).replace('\u00a0', ' ')] for g in res]
    for g, s in zip(G, G[1:] + [[1e9]]):      # seguidos si se dicen seguidos; si hay silencio, se quita al callar
        c = calla(g[0] + 0.15); g[1] = s[0] if s[0] - c < 0.30 else c + 0.12
    k = 0                                     # un artículo suelto de menos de 0,22 s solo parpadearía: va con la palabra siguiente
    while k < len(G) - 1:
        if G[k][1] - G[k][0] < 0.22 and G[k + 1][0] - G[k][1] < 0.02 and not re.search(r'[.;:?!]$', G[k][2]): G[k] = [G[k][0], G[k + 1][1], G[k][2] + ' ' + G[k + 1][2]]; del G[k + 1]
        else: k += 1
    print(f'palabras casadas con la transcripción: {casadas} de {total}', flush=True); return G
GR = grupos()

def ass_time(t):
    t = max(0, t); return f'{int(t // 3600)}:{int(t % 3600 // 60):02d}:{t % 60:05.2f}'

F104 = ImageFont.truetype(FONT, 104)
def write_ass(path, a, b):
    head = f"""[Script Info]
ScriptType: v4.00+
PlayResX: {W}
PlayResY: {H}
WrapStyle: 2

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Glow,Red Hat Display Black,104,&HFFFFFFFF,&HFFFFFFFF,&H40FFFFFF,&HFF000000,0,0,0,0,100,100,2,0,1,9,0,2,40,40,420,1
Style: Sub,Red Hat Display Black,104,&H00FFFFFF,&H00FFFFFF,&H50202020,&H80000000,0,0,0,0,100,100,2,0,1,1.5,3,2,40,40,420,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
    L, plan = [], []
    for s, e, tx in GR:
        if e <= a + 0.05 or s < a - 0.06 or s >= b - 0.05: continue
        tx = re.sub(r'[.,;:]+$', '', tx.upper().strip())
        wpx = F104.getlength(tx) + 2 * len(tx); z = min(100, int(100 * 960 / wpx)); fs = f'\\fscx{z}\\fscy{z}' if z < 100 else ''
        t0, t1 = ass_time(s - a), ass_time(min(e, b) - a); plan.append((round(s, 2), tx, z, round(min(e, b) - s, 2)))
        L.append(f"Dialogue: 0,{t0},{t1},Glow,,0,0,0,,{{\\blur14\\fad(30,30){fs}}}{tx}")
        L.append(f"Dialogue: 1,{t0},{t1},Sub,,0,0,0,,{{\\blur0.6\\fad(30,30){fs}}}{tx}")
    open(path, 'w', encoding='utf-8').write(head + '\n'.join(L) + '\n')
    return plan

def title_png(path, title):
    im = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im); f = ImageFont.truetype(FONT, 66)
    lines, cur = [], ''
    for w in title.replace('POLO R', 'POLO\u00a0R').replace('4 AÑOS', '4\u00a0AÑOS').replace('200 KM/H', '200\u00a0KM/H').replace('1.200 KILOS', '1.200\u00a0KILOS').replace('Y OGIER', 'Y\u00a0OGIER').split(' '):
        t = (cur + ' ' + w).strip()
        if d.textlength(t, font=f) <= 900: cur = t
        else: lines.append(cur); cur = w
    lines.append(cur)
    lh, padx, pady = 76, 34, 26
    bw, bh = int(max(d.textlength(l, font=f) for l in lines) + padx * 2), lh * len(lines) + pady * 2 - 8
    bx, by = (W - bw) // 2, 170
    sh = Image.new('RGBA', (W, H), (0, 0, 0, 0)); ImageDraw.Draw(sh).rounded_rectangle((bx, by + 8, bx + bw, by + bh + 8), radius=22, fill=(0, 0, 0, 120))
    im = Image.alpha_composite(im, sh.filter(ImageFilter.GaussianBlur(12))); d = ImageDraw.Draw(im)
    d.rounded_rectangle((bx, by, bx + bw, by + bh), radius=22, fill=(255, 255, 255, 255))
    for k, l in enumerate(lines):
        x0, _, x1, _ = d.textbbox((0, 0), l, font=f)
        d.text(((W - (x1 - x0)) / 2 - x0, by + pady + k * lh - 6), l, font=f, fill=(12, 12, 14, 255))
    im.save(path)

only = [int(x) for x in sys.argv[1:]]
for k, (a, b, ba, hielo, title) in enumerate(CLIPS, 1):
    if only and k not in only: continue
    ass, png, out = (os.path.join(OUT, x) for x in (f'reel{k}.ass', f'reel{k}-title.png', f'polo-r-reel{k}.mp4'))
    plan = write_ass(ass, a, b); title_png(png, title)
    if os.environ.get('SOLO_SUBS'):
        print(k, title); print(' '.join(f'{s:.2f}:{x}' + (f'({z})' if z < 100 else '') + (f'[{d:.2f}s]' if d < 0.22 else '') for s, x, z, d in plan)); continue
    d = b - a; T = d + END_S - XF; da = ba - a
    # La última palabra se oye entera aunque la imagen ya esté fundiendo al cierre; nunca entra la frase siguiente.
    fin = max((x for x, y in SIL if x < ba and y > ba - 0.02), default=ba); fo = min(0.35, max(0.05, ba - fin)); ms = int((da - 0.40) * 1000)
    hie = f'tpad=start_duration={hielo:.3f}:start_mode=clone,' if hielo else ''
    vf = (f"[0:v]{hie}split=2[a][b];"
          f"[a]scale=-2:480:flags=bilinear,crop=270:480,gblur=sigma=26:steps=3,eq=brightness=-0.03:saturation=0.9,scale={W}:{H}:flags=bicubic[bg];"
          f"[b]scale={W}:-2:flags=lanczos[fg];[bg][fg]overlay=0:{VID_Y}[v0];"
          f"[1:v]format=rgba,fade=t=out:st={TITLE_S - 0.3:.2f}:d=0.3:alpha=1[ti];[v0][ti]overlay=0:0:format=auto:eof_action=pass[v1];"
          f"[v1]subtitles='{ass}':fontsdir='{FONTDIR}',fade=t=in:st=0:d=0.3,fps={FPS},format=yuv420p,setsar=1[main];"
          f"[2:v]scale=out_color_matrix=bt709:out_range=tv,fps={FPS},format=yuv420p,setsar=1[card];"
          f"[main][card]xfade=transition=fade:duration={XF}:offset={d - XF:.3f},format=yuv420p,setparams=colorspace=bt709:color_primaries=bt709:color_trc=bt709[v];"
          f"[4:a]afade=t=in:d=0.02,afade=t=out:st={da - fo:.3f}:d={fo:.3f},apad=whole_dur={T:.3f}[ma];"
          f"[3:a]volume=-9dB,afade=t=in:st=0:d=0.4,afade=t=out:st={T - da + 0.40 - 1.3:.3f}:d=1.3,adelay={ms}|{ms}[mu];"
          f"[ma][mu]amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.84:level=false[aout]")
    subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-y', '-ss', f'{a + hielo:.3f}', '-t', f'{d - hielo:.3f}', '-i', MASTER, '-loop', '1', '-framerate', str(FPS), '-t', f'{TITLE_S:.3f}', '-i', png,
                    '-loop', '1', '-framerate', str(FPS), '-t', f'{END_S:.3f}', '-i', ENDCARD, '-ss', f'{ACORDE:.3f}', '-t', f'{T - da + 0.45:.3f}', '-i', MUSICA, '-vn', '-ss', f'{a:.3f}', '-t', f'{da:.3f}', '-i', MASTER,
                    '-filter_complex', vf, '-map', '[v]', '-map', '[aout]', '-t', f'{T:.3f}',
                    '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-profile:v', 'high', '-r', str(FPS), '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
                    '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-movflags', '+faststart', out], check=True)
    json.dump({'clip': k, 'from': a, 'to': b, 'dur': round(T, 2), 'title': title, 'subs': len(plan), 'file': os.path.basename(out)}, open(os.path.join(OUT, f'reel{k}.json'), 'w'), ensure_ascii=False)
    print(k, f'{T:.1f}s', len(plan), 'subtítulos', title, flush=True)
