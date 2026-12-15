# Corta el máster en clips de 1:15-1:30 por frases completas y les pone un encabezado (recuadro blanco redondeado con
# el título en negro) y subtítulos blancos en mayúsculas con contorno y sombra, sincronizados con la locución.
# Uso: python3 scripts/make-clips.py   (lee out/xsara-hidraulica.mp4, src/vo.js y src/timeline.js vía node)
import json, os, re, subprocess
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'clips')
FONT = os.path.join(OUT, 'fonts', 'RedHatDisplay-Black.ttf')
MASTER = os.path.join(ROOT, 'out', 'xsara-hidraulica.mp4')

# Tiempos de la locución ya desplazados por las pausas (los mismos que usa el render).
vo = json.loads(subprocess.run(['node', '-e', "import('./src/timeline.js').then(T=>console.log(JSON.stringify({vo:T.VO,cut:T.VO.map((_,i)=>T.cut(i))})))"],
                               cwd=ROOT, capture_output=True, text=True, check=True).stdout)
VO, CUT = vo['vo'], vo['cut']

# Cortes en los cambios de plano, al empezar una frase: [inicio, fin, encabezado].
CLIPS = [
    (0.0, CUT[18], 'EL SECRETO HIDRÁULICO DEL XSARA WRC'),
    (CUT[18], CUT[37], 'EL DILEMA DE LA SUSPENSIÓN'),
    (CUT[37], CUT[51], 'ACEITE, NITRÓGENO Y VÁLVULAS'),
    (CUT[51], CUT[66], 'AL LÍMITE DEL REGLAMENTO'),
    (CUT[66], CUT[78], 'UNA LECCIÓN DE INGENIERÍA'),
]

V = 'aeiouáéíóúü'
def syl(w):
    w = w.lower(); n, prev = 0, False
    for ch in w:
        v = ch in V
        if v and not prev: n += 1
        prev = v
    return max(1, n)

def words_timed(i):
    """Reparte las palabras de la cláusula i en su intervalo, en proporción a sus sílabas."""
    c = VO[i]; ws = c['text'].replace('"', '').split()
    weights = [syl(w) + 0.6 for w in ws]; tot = sum(weights)
    t, out = c['start'], []
    for w, k in zip(ws, weights):
        d = (c['end'] - c['start']) * k / tot
        out.append((t, t + d, w)); t += d
    return out

def chunks(i):
    """Grupos de hasta 3 palabras y 20 caracteres; se corta también tras puntuación."""
    ws = words_timed(i); groups, cur = [], []
    for item in ws:
        cur.append(item)
        txt = ' '.join(x[2] for x in cur)
        if len(cur) >= 3 or len(txt) >= 18 or re.search(r'[,.;:?!…]$', item[2]):
            groups.append(cur); cur = []
    if cur: groups.append(cur)
    return [(g[0][0], g[-1][1], ' '.join(x[2] for x in g)) for g in groups]

def ass_time(t):
    t = max(0, t); h = int(t // 3600); m = int(t % 3600 // 60); s = t % 60
    return f'{h}:{m:02d}:{s:05.2f}'

def clean(s):
    s = s.upper().strip()
    s = re.sub(r'[.,;:]+$', '', s)
    return s

def write_ass(path, a, b):
    head = """[Script Info]
ScriptType: v4.00+
PlayResX: 1920
PlayResY: 1080
WrapStyle: 2

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Sub,Red Hat Display Black,58,&H00FFFFFF,&H00FFFFFF,&H00101010,&H96000000,0,0,0,0,100,100,1,0,1,4,3,2,120,120,20,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
    lines = []
    for i, c in enumerate(VO):
        if c['end'] <= a or c['start'] >= b: continue
        for (s, e, txt) in chunks(i):
            if e <= a or s >= b: continue
            lines.append(f"Dialogue: 0,{ass_time(s - a)},{ass_time(min(e, b) - a)},Sub,,0,0,0,,{{\\fad(40,40)}}{clean(txt)}")
    open(path, 'w', encoding='utf-8').write(head + '\n'.join(lines) + '\n')
    return len(lines)

def header_png(path, title):
    """Recuadro blanco de esquinas redondeadas con el título en negro, centrado arriba, sobre fondo transparente."""
    W, H = 1920, 1080
    im = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    f = ImageFont.truetype(FONT, 38)
    x0, y0, x1, y1 = d.textbbox((0, 0), title, font=f)
    tw, th = x1 - x0, y1 - y0
    padx, pady = 26, 13
    bw, bh = tw + padx * 2, th + pady * 2
    bx, by = (W - bw) // 2, 16
    # Sombra suave debajo del recuadro.
    sh = Image.new('RGBA', (W, H), (0, 0, 0, 0)); ds = ImageDraw.Draw(sh)
    ds.rounded_rectangle((bx, by + 6, bx + bw, by + bh + 6), radius=12, fill=(0, 0, 0, 110))
    from PIL import ImageFilter
    sh = sh.filter(ImageFilter.GaussianBlur(8))
    im = Image.alpha_composite(im, sh); d = ImageDraw.Draw(im)
    d.rounded_rectangle((bx, by, bx + bw, by + bh), radius=12, fill=(255, 255, 255, 255))
    d.text((bx + padx - x0, by + pady - y0), title, font=f, fill=(12, 12, 14, 255))
    im.save(path)

# El recuadro blanco del título dura los primeros 5 s del clip (petición del cliente) y luego se funde.
TITLE_S = 5.0
os.makedirs(OUT, exist_ok=True)
info = []
for k, (a, b, title) in enumerate(CLIPS, 1):
    ass = os.path.join(OUT, f'clip{k}.ass'); png = os.path.join(OUT, f'clip{k}-header.png')
    n = write_ass(ass, a, b); header_png(png, title)
    out = os.path.join(OUT, f'xsara-clip{k}.mp4'); d = b - a
    # El vídeo va a 1600×900 en el centro: arriba queda la franja del encabezado y abajo la de los subtítulos, así
    # ninguno de los dos tapa los rótulos del propio vídeo.
    vf = (f"[0:v]scale=1600:900:flags=lanczos,pad=1920:1080:160:88:color=0x0B0C0E[v0];[1:v]format=rgba,fade=t=out:st={TITLE_S - 0.3:.2f}:d=0.3:alpha=1[ti];[v0][ti]overlay=0:0:format=auto:eof_action=pass[v1];[v1]subtitles='{ass}':fontsdir='{os.path.join(OUT, 'fonts')}',"
          f"fade=t=in:st=0:d=0.3,fade=t=out:st={d - 0.5:.3f}:d=0.5[v]")
    subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-y', '-ss', f'{a:.3f}', '-t', f'{d:.3f}', '-i', MASTER, '-loop', '1', '-t', f'{TITLE_S:.3f}', '-i', png,
                    '-filter_complex', vf, '-map', '[v]', '-map', '0:a',
                    '-af', f'afade=t=in:st=0:d=0.3,afade=t=out:st={d - 0.6:.3f}:d=0.6',
                    '-c:v', 'libx264', '-preset', 'slow', '-crf', '20', '-pix_fmt', 'yuv420p', '-profile:v', 'high',
                    '-c:a', 'aac', '-b:a', '256k', '-movflags', '+faststart', out], check=True)
    info.append({'clip': k, 'from': round(a, 2), 'to': round(b, 2), 'dur': round(d, 2), 'title': title, 'subs': n, 'file': os.path.basename(out)})
    print(k, f'{a:.2f}-{b:.2f}', f'{d:.1f}s', n, 'subtítulos', title)
json.dump(info, open(os.path.join(OUT, 'clips.json'), 'w'), ensure_ascii=False, indent=1)
