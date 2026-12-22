# Reels verticales del Delta S4 (9:16, 1080×1920), con el formato del canal (ver video/CLIPS-REELS.md): documental nítido en el
# centro, el mismo vídeo difuminado llenando el resto, título en recuadro blanco los 5 primeros segundos, subtítulos grandes y
# blancos con resplandor, y al final la imagen del cliente a pantalla completa.
# Los subtítulos se reparten sobre el tiempo hablado real (se mide la onda y se saltan los silencios), no sobre el reloj.
# Uso: python3 scripts/make-reels.py [números de reel]      SOLO_SUBS=1 solo escribe subtítulos y títulos
import json, os, re, subprocess, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'reels')
FONTDIR = os.path.join(ROOT, '..', 'sainz-moya', 'clips', 'fonts')
FONT = os.path.join(FONTDIR, 'RedHatDisplay-Black.ttf')
MASTER = os.path.join(ROOT, 'out', 'delta-s4-alta.mp4')
MUSIC = os.path.join(ROOT, 'out', 'music.wav')
VOZ = os.path.join(ROOT, 'out', 'tmp', 'vo.wav')
ENDCARD = os.path.join(ROOT, 'trailer', 'fin.png')
END_S, XF, TITLE_S = 3.8, 0.4, 5.0
W, H = 1080, 1920
VID_Y = (H - 608) // 2
VO = json.loads(subprocess.run(['node', '-e', "import('./src/timeline.js').then(T=>console.log(JSON.stringify(T.VO)))"], cwd=ROOT, capture_output=True, text=True, check=True).stdout)

# Cortes al acabar una frase y en cambio de plano; con el cierre, ninguno pasa de 90 s (límite de los Reels de Facebook).
CLIPS = [
    (0.0, 78.5, 'DOS COMPRESORES EN UN MOTOR: EL SECRETO DEL DELTA S4'),
    (78.5, 157.25, 'LA ORDEN DE FIORIO QUE CREÓ EL DELTA S4'),
    (157.25, 234.5, 'ASÍ VIAJA EL AIRE POR EL MOTOR DEL DELTA S4'),
    (235.25, 312.0, 'COMO DISPARADO DESDE UN CAÑÓN: ALÉN Y TOIVONEN CON EL S4'),
    (312.0, 395.5, 'EL TRUCO DEL DELTA S4: APAGAR UN COMPRESOR EN MARCHA'),
    (395.7, 474.25, 'ASÍ SE PILOTABA UNA BESTIA DE DOS COMPRESORES'),
    (478.0, 563.7, 'EL DELTA S4 Y EL FINAL DEL GRUPO B'),
]
# Cómo se dicen las cifras y siglas, para calcular cuánto duran; y cómo se escriben (el guion llevaba «la fía» por la pronunciación).
SAY = {'1.759': 'mil setecientos cincuenta y nueve', '1984': 'mil novecientos ochenta y cuatro', '1985': 'mil novecientos ochenta y cinco',
       '1986': 'mil novecientos ochenta y seis', '205': 'doscientos cinco', 'T16': 'te dieciséis', '037': 'cero treinta y siete', 'S4': 'ese cuatro', 'KKK': 'ka ka ka', 'B': 'be', '1': 'uno', 'FIA': 'fía'}
GLUE = ['Grupo B', 'Delta S4', 'Fórmula 1', '205 T16', 'y 1985', 'de 1985', 'en 1986', 'de 1986']

def syl(w):
    w = re.sub(r'[^\wáéíóúüñ.]', '', w).strip('.')
    s = SAY.get(w, w).lower().replace('que', 'ke').replace('qui', 'ki').replace('gue', 'ge').replace('gui', 'gi')
    n = 0
    for part in s.split():
        k = 0
        for g in re.findall(r'[aeiouáéíóúüy]+', part):
            # hiatos: dos vocales fuertes o una débil con tilde
            k += 1 + len(re.findall(r'(?<=[aeoáéó])[aeoáéóíú]|(?<=[íú])[aeo]', g))
        n += max(1, k)
    return n

STEP = 0.02
def loudness(a, b):
    v = np.frombuffer(subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-ss', f'{a:.4f}', '-t', f'{b - a:.4f}', '-i', VOZ, '-ac', '1', '-ar', '16000', '-f', 'f32le', '-'], capture_output=True, check=True).stdout, '<f4').astype(float)
    n = int(STEP * 16000)
    return np.array([20 * np.log10(np.sqrt((v[i:i + n] ** 2).mean()) + 1e-6) for i in range(0, len(v) - n + 1, n)])

def words_timed(i):
    """Tiempo de cada palabra: las comas se anclan a los silencios reales; dentro de cada tramo, por sílabas."""
    c = VO[i]; text = c['text'].replace('"', '').replace('fía', 'FIA').replace('—', ' — ')
    for g in GLUE: text = text.replace(g, g.replace(' ', '\u00a0'))
    ws = []
    for w in text.split(' '):
        if not w: continue
        if w == '—':
            if ws: ws[-1] = (ws[-1][0], True)
        else: ws.append((w, bool(re.search(r'[,;:.]$', w))))
    k = [sum(syl(x) for x in w.split('\u00a0')) + 0.25 for w, _ in ws]
    a, b = c['start'], c['end']; e = loudness(a, b); quiet = e < -38
    gaps, j = [], 0
    while j < len(quiet):
        if quiet[j]:
            q = j
            while q < len(quiet) and quiet[q]: q += 1
            if (q - j) * STEP >= 0.10 and j > 5 and q < len(quiet) - 5: gaps.append((a + j * STEP, a + q * STEP))
            j = q
        else: j += 1
    cum, tot = np.cumsum(k), sum(k)
    # Hablado hasta cada instante, sin contar los silencios largos.
    marks = [(a, a, 0)]; used = set()
    talk = (b - a) - sum(y - x for x, y in gaps)
    spoken = lambda t: (t - a) - sum(min(t, y) - x for x, y in gaps if x < t)
    for n, (w, stop) in enumerate(ws[:-1]):
        if not stop: continue
        est = cum[n] / tot * talk
        best = min(((abs(spoken(x) - est) - 0.8 * (y - x), g) for g, (x, y) in enumerate(gaps) if g not in used and x > marks[-1][1]), default=None)
        if best and abs(spoken(gaps[best[1]][0]) - est) < 0.7:
            g = best[1]; used |= set(range(g + 1)); marks.append((gaps[g][0], gaps[g][1], n + 1))
    marks.append((b, b, len(ws)))
    out = []
    for (_, s, n0), (e1, _, n1) in zip(marks, marks[1:]):
        t, seg = s, sum(k[n0:n1]); inner = [(x, y) for x, y in gaps if x >= s and y <= e1]
        rate = (e1 - s - sum(y - x for x, y in inner)) / seg
        def at(u):   # tiempo hablado → reloj
            t = s + u
            for x, y in inner:
                if t > x + 1e-6: t += y - x
            return t
        acc = 0
        for n in range(n0, n1):
            out.append((at(acc * rate), at((acc + k[n]) * rate), ws[n][0])); acc += k[n]
    return out

def groups(i):
    res, cur = [], []
    txt = lambda g: ' '.join(x[2] for x in g)
    for it in words_timed(i):
        if cur and len(txt(cur + [it])) > 14: res.append(cur); cur = []
        cur.append(it)
        if len(cur) >= 2 or len(txt(cur)) >= 11 or re.search(r'[,.;:?!]$', it[2]): res.append(cur); cur = []
    if cur: res.append(cur)
    return [[g[0][0], g[-1][1], txt(g).replace('\u00a0', ' ')] for g in res]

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
    for i, c in enumerate(VO):
        if c['end'] <= a + 0.05 or c['start'] >= b - 0.05: continue
        for s, e, tx in groups(i):
            tx = re.sub(r'[.,;:]+$', '', tx.upper().strip())
            wpx = F104.getlength(tx) + 2 * len(tx); z = min(100, int(100 * 960 / wpx)); fs = f'\\fscx{z}\\fscy{z}' if z < 100 else ''
            t0, t1 = ass_time(s - a), ass_time(min(e, b) - a); plan.append((round(s, 2), tx, z))
            L.append(f"Dialogue: 0,{t0},{t1},Glow,,0,0,0,,{{\\blur14\\fad(30,30){fs}}}{tx}")
            L.append(f"Dialogue: 1,{t0},{t1},Sub,,0,0,0,,{{\\blur0.6\\fad(30,30){fs}}}{tx}")
    open(path, 'w', encoding='utf-8').write(head + '\n'.join(L) + '\n')
    return plan

def title_png(path, title):
    im = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im); f = ImageFont.truetype(FONT, 66)
    lines, cur = [], ''
    for w in title.replace('DELTA S4', 'DELTA\u00a0S4').replace('GRUPO B', 'GRUPO\u00a0B').split(' '):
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
for k, (a, b, title) in enumerate(CLIPS, 1):
    if only and k not in only: continue
    ass, png, out = (os.path.join(OUT, x) for x in (f'reel{k}.ass', f'reel{k}-title.png', f'delta-s4-reel{k}.mp4'))
    plan = write_ass(ass, a, b); title_png(png, title)
    if os.environ.get('SOLO_SUBS'):
        print(k, title); print(' '.join(f'{s}:{x}' + (f'({z})' if z < 100 else '') for s, x, z in plan)); continue
    d = b - a; T = d + END_S - XF
    # La última palabra se oye entera aunque la imagen ya esté fundiendo al cierre; nunca entra la frase siguiente.
    last = max((c for c in VO if c['start'] < b - 0.05), key=lambda c: c['start']); nxt = min((c['start'] for c in VO if c['start'] >= b - 0.05), default=1e9)
    ae = max(last['end'] + 0.02, min(nxt - 0.02, b + 0.1)); fo = min(0.35, max(0.04, ae - last['end'])); da = ae - a
    ms = int((da - 0.35) * 1000)
    vf = (f"[0:v]split=2[a][b];"
          f"[a]scale=-2:480:flags=bilinear,crop=270:480,gblur=sigma=26:steps=3,eq=brightness=-0.03:saturation=0.9,scale={W}:{H}:flags=bicubic[bg];"
          f"[b]scale={W}:-2:flags=lanczos[fg];[bg][fg]overlay=0:{VID_Y}[v0];"
          f"[1:v]format=rgba,fade=t=out:st={TITLE_S - 0.3:.2f}:d=0.3:alpha=1[ti];[v0][ti]overlay=0:0:format=auto:eof_action=pass[v1];"
          f"[v1]subtitles='{ass}':fontsdir='{FONTDIR}',fade=t=in:st=0:d=0.3,fps=30,format=yuv420p,setsar=1[main];"
          f"[2:v]scale=out_color_matrix=bt709:out_range=tv,fps=30,format=yuv420p,setsar=1[card];"
          f"[main][card]xfade=transition=fade:duration={XF}:offset={d - XF:.3f},format=yuv420p,setparams=colorspace=bt709:color_primaries=bt709:color_trc=bt709[v];"
          f"[4:a]afade=t=in:d=0.02,afade=t=out:st={da - fo:.3f}:d={fo:.3f},apad=whole_dur={T:.3f}[ma];"
          f"[3:a]volume=-4dB,afade=t=in:st=0:d=0.5,afade=t=out:st={T - da + 0.35 - 1.4:.3f}:d=1.4,adelay={ms}|{ms}[mu];"
          f"[ma][mu]amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.84:level=false[aout]")
    subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-y', '-ss', f'{a:.3f}', '-t', f'{d:.3f}', '-i', MASTER, '-loop', '1', '-t', f'{TITLE_S:.3f}', '-i', png,
                    '-loop', '1', '-t', f'{END_S:.3f}', '-i', ENDCARD, '-ss', f'{ae - 0.35:.3f}', '-t', f'{T - da + 0.4:.3f}', '-i', MUSIC, '-vn', '-ss', f'{a:.3f}', '-t', f'{da:.3f}', '-i', MASTER,
                    '-filter_complex', vf, '-map', '[v]', '-map', '[aout]', '-t', f'{T:.3f}',
                    '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-profile:v', 'high', '-r', '30', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
                    '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-movflags', '+faststart', out], check=True)
    json.dump({'clip': k, 'from': a, 'to': b, 'dur': round(T, 2), 'title': title, 'subs': len(plan), 'file': os.path.basename(out)}, open(os.path.join(OUT, f'reel{k}.json'), 'w'), ensure_ascii=False)
    print(k, f'{T:.1f}s', len(plan), 'subtítulos', title, flush=True)
