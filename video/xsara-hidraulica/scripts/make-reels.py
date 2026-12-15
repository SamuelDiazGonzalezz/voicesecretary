# Clips verticales 9:16 (1080×1920) para Reels y Shorts: el vídeo nítido en el centro, el mismo vídeo ampliado y
# difuminado llenando arriba y abajo, el título grande arriba (recuadro blanco, texto negro) y subtítulos grandes abajo,
# blancos con un resplandor de neón, sincronizados con la locución.
# Uso: python3 scripts/make-reels.py
import json, os, re, subprocess
from PIL import Image, ImageDraw, ImageFont, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'reels')
FONTDIR = os.path.join(ROOT, 'clips', 'fonts')
FONT = os.path.join(FONTDIR, 'RedHatDisplay-Black.ttf')
MASTER = os.path.join(ROOT, 'out', 'xsara-hidraulica.mp4')
W, H = 1080, 1920
VID_Y = (H - 608) // 2           # el vídeo 16:9 a 1080×608, centrado

vo = json.loads(subprocess.run(['node', '-e', "import('./src/timeline.js').then(T=>console.log(JSON.stringify({vo:T.VO,cut:T.VO.map((_,i)=>T.cut(i))})))"],
                               cwd=ROOT, capture_output=True, text=True, check=True).stdout)
VO, CUT = vo['vo'], vo['cut']

CLIPS = [
    (0.0, CUT[18], 'CITROËN IMITÓ UNA SUSPENSIÓN ACTIVA SIN ELECTRÓNICA'),
    (CUT[18], CUT[37], 'EL DILEMA QUE TODA SUSPENSIÓN DE RALLY TIENE QUE RESOLVER'),
    (CUT[37], CUT[51], 'ACEITE Y NITRÓGENO: ASÍ ABSORBÍA LOS BACHES EL XSARA'),
    (CUT[51], CUT[66], 'LEGAL SOBRE EL PAPEL… HASTA QUE LA FIA LO MIRÓ CON LUPA'),
    (CUT[66], CUT[78], 'LA SUSPENSIÓN, EL VÍNCULO INVISIBLE DEL XSARA WRC'),
]

V = 'aeiouáéíóúü'
def syl(w):
    n, prev = 0, False
    for ch in w.lower():
        v = ch in V
        if v and not prev: n += 1
        prev = v
    return max(1, n)

def words_timed(i):
    c = VO[i]; ws = c['text'].replace('"', '').split()
    weights = [syl(w) + 0.6 for w in ws]; tot = sum(weights)
    t, out = c['start'], []
    for w, k in zip(ws, weights):
        d = (c['end'] - c['start']) * k / tot; out.append((t, t + d, w)); t += d
    return out

def chunks(i):
    """Grupos de una o dos palabras (hasta 14 caracteres), para letras grandes."""
    groups, cur = [], []
    for item in words_timed(i):
        cur.append(item)
        txt = ' '.join(x[2] for x in cur)
        if len(cur) >= 2 or len(txt) >= 11 or re.search(r'[,.;:?!…]$', item[2]):
            if len(txt) > 14 and len(cur) > 1:
                groups.append(cur[:-1]); cur = [cur[-1]]
            else:
                groups.append(cur); cur = []
    if cur: groups.append(cur)
    return [(g[0][0], g[-1][1], ' '.join(x[2] for x in g)) for g in groups]

def ass_time(t):
    t = max(0, t); return f'{int(t // 3600)}:{int(t % 3600 // 60):02d}:{t % 60:05.2f}'

def clean(s):
    return re.sub(r'[.,;:]+$', '', s.upper().strip())

def write_ass(path, a, b):
    head = f"""[Script Info]
ScriptType: v4.00+
PlayResX: {W}
PlayResY: {H}
WrapStyle: 2

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Glow,Red Hat Display Black,104,&HFFFFFFFF,&HFFFFFFFF,&H40FFFFFF,&HFF000000,0,0,0,0,100,100,2,0,1,9,0,2,60,60,420,1
Style: Sub,Red Hat Display Black,104,&H00FFFFFF,&H00FFFFFF,&H50202020,&H80000000,0,0,0,0,100,100,2,0,1,1.5,3,2,60,60,420,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
    lines = []
    for i, c in enumerate(VO):
        if c['end'] <= a or c['start'] >= b: continue
        for (s, e, txt) in chunks(i):
            if e <= a or s >= b: continue
            t0, t1, tx = ass_time(s - a), ass_time(min(e, b) - a), clean(txt)
            # Resplandor: el mismo texto con un contorno blanco ancho y muy difuminado debajo; encima, el texto nítido.
            lines.append(f"Dialogue: 0,{t0},{t1},Glow,,0,0,0,,{{\\blur14\\fad(30,30)}}{tx}")
            lines.append(f"Dialogue: 1,{t0},{t1},Sub,,0,0,0,,{{\\blur0.6\\fad(30,30)}}{tx}")
    open(path, 'w', encoding='utf-8').write(head + '\n'.join(lines) + '\n')
    return len(lines) // 2

def wrap(d, text, f, maxw):
    words, lines, cur = text.split(), [], ''
    for w in words:
        t = (cur + ' ' + w).strip()
        if d.textlength(t, font=f) <= maxw: cur = t
        else: lines.append(cur); cur = w
    if cur: lines.append(cur)
    return lines

def title_png(path, title):
    im = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    f = ImageFont.truetype(FONT, 66)
    lines = wrap(d, title, f, 900)
    lh = 76
    tw = max(d.textlength(l, font=f) for l in lines)
    padx, pady = 34, 26
    bw, bh = int(tw + padx * 2), lh * len(lines) + pady * 2 - 8
    bx, by = (W - bw) // 2, 170
    sh = Image.new('RGBA', (W, H), (0, 0, 0, 0)); ds = ImageDraw.Draw(sh)
    ds.rounded_rectangle((bx, by + 8, bx + bw, by + bh + 8), radius=22, fill=(0, 0, 0, 120))
    im = Image.alpha_composite(im, sh.filter(ImageFilter.GaussianBlur(12))); d = ImageDraw.Draw(im)
    d.rounded_rectangle((bx, by, bx + bw, by + bh), radius=22, fill=(255, 255, 255, 255))
    for k, l in enumerate(lines):
        x0, y0, x1, y1 = d.textbbox((0, 0), l, font=f)
        d.text(((W - (x1 - x0)) / 2 - x0, by + pady + k * lh - 6), l, font=f, fill=(12, 12, 14, 255))
    im.save(path)

# El recuadro blanco del título dura los primeros 5 s del clip (petición del cliente) y luego se funde.
TITLE_S = 5.0
os.makedirs(OUT, exist_ok=True)
info = []
ONLY = int(os.environ.get('ONLY', '0'))
for k, (a, b, title) in enumerate(CLIPS, 1):
    if ONLY and k != ONLY: continue
    ass = os.path.join(OUT, f'reel{k}.ass'); png = os.path.join(OUT, f'reel{k}-title.png')
    n = write_ass(ass, a, b); title_png(png, title)
    out = os.path.join(OUT, f'xsara-reel{k}.mp4'); d = b - a
    vf = (f"[0:v]split=2[a][b];"
          f"[a]scale=-2:{H}:flags=bilinear,crop={W}:{H},gblur=sigma=38,eq=brightness=-0.10:saturation=0.85[bg];"
          f"[b]scale={W}:-2:flags=lanczos[fg];"
          f"[bg][fg]overlay=0:{VID_Y}[v0];[1:v]format=rgba,fade=t=out:st={TITLE_S - 0.3:.2f}:d=0.3:alpha=1[ti];[v0][ti]overlay=0:0:format=auto:eof_action=pass[v1];"
          f"[v1]subtitles='{ass}':fontsdir='{FONTDIR}',fade=t=in:st=0:d=0.3,fade=t=out:st={d - 0.5:.3f}:d=0.5,format=yuv420p[v]")
    subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-y', '-ss', f'{a:.3f}', '-t', f'{d:.3f}', '-i', MASTER, '-loop', '1', '-t', f'{TITLE_S:.3f}', '-i', png,
                    '-filter_complex', vf, '-map', '[v]', '-map', '0:a',
                    '-af', f'afade=t=in:st=0:d=0.3,afade=t=out:st={d - 0.6:.3f}:d=0.6',
                    '-c:v', 'libx264', '-preset', 'medium', '-crf', '21', '-profile:v', 'high', '-r', '30',
                    '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', out], check=True)
    info.append({'clip': k, 'from': round(a, 2), 'to': round(b, 2), 'dur': round(d, 2), 'title': title, 'subs': n, 'file': os.path.basename(out)})
    print(k, f'{d:.1f}s', n, 'subtítulos', title, flush=True)
json.dump(info, open(os.path.join(OUT, 'reels.json'), 'w'), ensure_ascii=False, indent=1)
