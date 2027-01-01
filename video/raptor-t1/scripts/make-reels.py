# Clips verticales del Ford Raptor T1+ (9:16, 1080×1920), con el formato del canal (ver video/CLIPS-REELS.md): documental nítido en el centro, el mismo
# vídeo difuminado llenando el resto, título en recuadro blanco los 5 primeros segundos, subtítulos grandes y blancos con resplandor y, al final,
# la imagen del cliente a pantalla completa. El tiempo de cada palabra es el de la voz alineada (src/vo.js).
# Este documental tiene muchos fondos claros: el difuminado se oscurece en las luces para que los subtítulos blancos se lean siempre.
# Uso: python3 scripts/make-reels.py [números de clip]      SOLO_SUBS=1 solo escribe subtítulos y títulos
import itertools, json, os, re, subprocess, sys
from PIL import Image, ImageDraw, ImageFont, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'reels')
FONTDIR = os.path.join(ROOT, '..', 'sainz-moya', 'clips', 'fonts')
FONT = os.path.join(FONTDIR, 'RedHatDisplay-Black.ttf')
MASTER, SONIDO, MUSICA = (os.path.join(ROOT, 'out', x) for x in ('render.mp4', 'tmp/mezcla.wav', 'musica.wav'))  # montaje y mezcla del documental, sin la compresión de la entrega
ENDCARD = os.path.join(OUT, 'fin-canal.png')
CIERRE, CIERRE_DB = 0.0, -13.0   # la música del logotipo, al principio del documental, acompaña la imagen final
END_S, XF, TITLE_S, FPS = 3.8, 0.4, 5.0, 25
W, H = 1080, 1920
VID_Y = (H - 608) // 2

# [primer fotograma, último (sin incluir), fotogramas quietos al empezar, título]. Cortes al acabar una frase y en cambio de plano. Los fotogramas quietos dejan un respiro
# antes de la primera palabra. Con el cierre, ninguno pasa de 90 s, el tope de los Reels de Facebook por API. El primero arranca en el coche, no en el logotipo.
CLIPS = [
    (244, 2236, 0, 'ASÍ ES EL FORD DE CARLOS SAINZ PARA EL DAKAR 2027'),
    (2236, 4002, 6, '¿CÓMO AGUANTA SU CHASIS LOS SALTOS DEL DAKAR?'),
    (4002, 5819, 6, 'LE QUITARON 50 KILOS Y LOS RETROVISORES'),
    (5819, 7744, 5, '¿POR QUÉ FORD DIJO NO AL TURBO?'),
    (7744, 9613, 5, '¿POR QUÉ LLEVA DOS AMORTIGUADORES POR RUEDA?'),
    (9613, 11358, 6, '¿DÓNDE ESCONDE 520 LITROS DE COMBUSTIBLE?'),
    (11449, 13207, 5, '¿CÓMO SE FRENAN DOS TONELADAS EN EL DESIERTO?'),
]
ENTRADA = 20   # si un clip empieza en una transición, sus primeros fotogramas van sin ella (scripts/clips-entrada.mjs)
PEGA = ['Carlos Sainz', 'Raptor T1+', 'Ford Raptor T1+', 'Dani Oliveras', 'Nasser Al-Attiyah', 'Mattias Ekström', 'Nani Roma', 'Ford Racing', 'Ford Coyote V8', 'Coyote V8', 'Dakar 2027', 'par motor', 'tiempo real', 'amortiguadores FOX', 'acero T45', 'al carbono-manganeso']
CORTA = ['aeroespacial T45|y suspendido', 'así es como|el Ford Raptor T1+', 'arena|y fallos corregidos', 'y cómo|ha evolucionado', 'marca|el tercer año|en pista', 'el peso|en orden|de marcha', 'para llegar|a 2027|con cinco unidades', 'de categoría T1+|se construye', 'como una jaula|espacial|de tubos|de acero|al carbono-manganeso', 'impactos laterales|contra piedras|ocultas', 'situado|en 2.010', 'en orden|de marcha|según ficha|de carrera', 'donde muchos|rivales|recurren|a motores', 'elegir|un ocho|cilindros', 'las tuberías|de sobrealimentación', 'a los 360|caballos|a 5.250', 'de potencia|salvaje|arriba', 'mecánica|capaz|de aguantar|miles', 'del V8|sale hacia|las cuatro ruedas|a través|de una caja', 'SADEV|de seis', 'mecánica|es clave', 'activos|está restringida', 'extremas|de polvo|y vibración|prima sobre|cualquier', 'de doble|triángulo|tanto en', 'cada una|de las cuatro|esquinas|monta dos|amortiguadores|de competición', 'térmica|generada', 'de recorrido|útil|de rueda', 'FOX|ha sido', 'total|de 2.300', 'del V8|durante etapas|maratón', 'para que|el comportamiento', 'un cambio|clave|a su derecha', 'en el dorsal|225|tras una|temporada', 'en el Mundial|2026|para afinar', 'en tiempo real|y acelerar', 'cualquier ajuste|de puesta']
_js = "import('./src/linea.js').then((L)=>console.log(JSON.stringify(L.PAL.map(([a,b,w])=>{const o=L.VO_OFFSET+L.mueve(a);return [a+o,b+o,w]}))))"
PAL = json.loads(subprocess.run(['node', '-e', _js], cwd=ROOT, capture_output=True, text=True, check=True).stdout)

def grupos():
    """Reparte la voz en subtítulos de una a tres palabras: nunca cruzan una coma ni una pausa, no acaban en artículo o preposición y ninguno parpadea."""
    ws, i = [], 0
    while i < len(PAL):                                       # nombres que no se parten
        n = next((len(p.split()) for p in sorted(PEGA, key=len, reverse=True) if [re.sub(r'[.;:]+$', '', q[2]) if k < len(p.split()) - 1 else re.sub(r'[.,;:]+$', '', q[2]) for k, q in enumerate(PAL[i:i + len(p.split())])] == p.split()), 1)
        g = PAL[i:i + n]; ws.append([g[0][0], g[-1][1], ' '.join(q[2] for q in g)]); i += n
    N = len(ws); para = [bool(re.search(r'[,.;:?!…]$', w[2])) or k + 1 == N or ws[k + 1][0] - w[1] > 0.30 for k, w in enumerate(ws)]
    llano = lambda w: re.sub(r'[^\w%-]', '', w.lower()); junto = [llano(x) for w in ws for x in w[2].split(' ')]; fin_ws = {}; q = 0
    for k, w in enumerate(ws): q += len(w[2].split(' ')); fin_ws[q - 1] = k
    for fr in CORTA:
        ps = [llano(x) for x in fr.replace('|', ' ').split(' ')]; cortes = [len(x.split(' ')) for x in fr.split('|')]; cortes = [sum(cortes[:m + 1]) - 1 for m in range(len(cortes) - 1)]; hay = [m for m in range(len(junto) - len(ps) + 1) if junto[m:m + len(ps)] == ps]
        if not hay: print('no está en la voz:', fr)
        for m in hay:
            for c in cortes: para[fin_ws[m + c]] = True
    nexo = lambda w: re.fullmatch(r'(?i)(el|la|los|las|un|una|de|del|al|a|en|y|o|e|con|por|para|que|su|sus|se|es|sin|como|entre|muy|más|dos|tres|cada|ese|esa|lo|no|era|tan|desde|hacia|sobre|uno|cuando|tuvo|bajo|hasta)', w) is not None
    best = [0.0] + [1e9] * N; de = [0] * (N + 1)
    for j in range(1, N + 1):
        for i in range(max(0, j - 4), j):
            if any(para[i:j - 1]): continue
            t = ' '.join(w[2] for w in ws[i:j]); L = len(t.rstrip('.,;:')); dur = (ws[j][0] if j < N and ws[j][0] - ws[j - 1][1] < 0.30 else ws[j - 1][1] + 0.12) - ws[i][0]
            c = 1 + 0.35 * max(0, L - 15) + 4 * (L > 19 and j - i > 1) + (0 if para[j - 1] or not nexo(ws[j - 1][2]) else 2.2) + 12 * max(0, 0.34 - dur) + 0.5 * (j - i == 4) + 0.4 * (L < 6 and not para[j - 1])
            if best[i] + c < best[j]: best[j] = best[i] + c; de[j] = i
    G, j = [], N
    while j: G.append([ws[de[j]][0] - 0.04, ws[j - 1][1], ' '.join(w[2] for w in ws[de[j]:j])]); j = de[j]
    G.reverse()
    for g, s in zip(G, G[1:] + [[1e9]]): g[1] = s[0] if s[0] - g[1] < 0.30 else g[1] + 0.12      # seguidos si se dicen seguidos; si hay silencio, se quita al callar
    return G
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
        if s < a - 0.06 or s >= b - 0.05: continue
        tx = re.sub(r'[.,;:]+$', '', tx.upper().strip())
        wpx = F104.getlength(tx) + 2 * len(tx); z = min(100, int(100 * 960 / wpx)); fs = f'\\fscx{z}\\fscy{z}' if z < 100 else ''
        t0, t1 = ass_time(s - a), ass_time(min(e, b) - a); plan.append((round(s, 2), tx, z, round(min(e, b) - s, 2)))
        L.append(f"Dialogue: 0,{t0},{t1},Glow,,0,0,0,,{{\\blur14\\fad(30,30){fs}}}{tx}")
        L.append(f"Dialogue: 1,{t0},{t1},Sub,,0,0,0,,{{\\blur0.6\\fad(30,30){fs}}}{tx}")
    open(path, 'w', encoding='utf-8').write(head + '\n'.join(L) + '\n')
    return plan

def title_png(path, title):
    im = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im); f = ImageFont.truetype(FONT, 66)
    ws = re.sub(r'(CARLOS) (SAINZ)|(DAKAR) (2027)|(50) (KILOS)|(520) (LITROS)|(DOS) (TONELADAS)', lambda m: '\u00a0'.join(x for x in m.groups() if x), title).split(' '); an = lambda q: d.textlength(' '.join(q), font=f); op = []
    for n in (1, 2, 3):                                       # las menos líneas posibles, parejas y sin acabar en una palabra corta
        for c in itertools.combinations(range(1, len(ws)), n - 1):
            q = [ws[i:j] for i, j in zip((0,) + c, c + (len(ws),))]; m = max(map(an, q))
            if m <= 930: op.append((n, m + 160 * sum(len(x[-1]) <= 3 for x in q[:-1]), [' '.join(x) for x in q]))
    lines = min(op)[2]
    lh, padx, pady = 76, 34, 26
    bw, bh = int(max(d.textlength(l, font=f) for l in lines) + padx * 2), lh * len(lines) + pady * 2 - 8
    bx, by = (W - bw) // 2, 170
    sh = Image.new('RGBA', (W, H), (0, 0, 0, 0)); ImageDraw.Draw(sh).rounded_rectangle((bx, by + 8, bx + bw, by + bh + 8), radius=22, fill=(0, 0, 0, 120))
    im = Image.alpha_composite(im, sh.filter(ImageFilter.GaussianBlur(12))); d = ImageDraw.Draw(im)
    d.rounded_rectangle((bx, by, bx + bw, by + bh), radius=22, fill=(255, 255, 255, 255))
    for k, l in enumerate(lines):
        x0, _, x1, _ = d.textbbox((0, 0), l, font=f)
        d.text(((W - (x1 - x0)) / 2 - x0, by + pady + k * lh - 6), l, font=f, fill=(12, 12, 14, 255))
    im.save(path); return lines

only = [int(x) for x in sys.argv[1:]]
for k, (f0, f1, quieto, title) in enumerate(CLIPS, 1):
    if only and k not in only: continue
    a, b = (f0 - quieto) / FPS, f1 / FPS; ass, png, out = (os.path.join(OUT, x) for x in (f'reel{k}.ass', f'reel{k}-title.png', f'ford-raptor-reel{k}.mp4'))
    plan = write_ass(ass, a, b); lineas = title_png(png, title); d = b - a; T = d + END_S - XF
    voz = max(q[1] for q in PAL if f0 / FPS <= q[0] < b); antes = max([q[1] for q in PAL if q[0] < f0 / FPS] + [0]); calla = max(0, antes + 0.03 - a)   # cuándo calla la voz al final, y si al empezar queda un resto de la frase anterior
    if os.environ.get('SOLO_SUBS'):
        print(f'── {k} · {a:.2f}–{b:.2f} · {T:.1f} s · la voz entra a {min(q[0] for q in PAL if q[0] >= f0 / FPS) - a:.2f} s y calla {b - voz:.2f} s antes del corte · resto {calla:.2f} · {" / ".join(lineas)}'); print(' '.join(f'{x}' + (f'({z})' if z < 100 else '') + (f'[{dd:.2f}s]' if dd < 0.25 else '') + ' ·' for s, x, z, dd in plan)); continue
    ent = os.path.join(ROOT, 'out', 'tmp', 'clips', f'entrada-{f0}.mp4'); hay = os.path.exists(ent); n0 = ENTRADA if hay else 0
    MX = 'in_color_matrix=bt601:out_color_matrix=bt709:in_range=tv:out_range=tv'; fo = min(0.35, max(0.08, b - voz - 0.10)); ms = int((d - XF) * 1000)
    vf = ((f"[0:v]setpts=PTS-STARTPTS,settb=1/{FPS}[r];[4:v]setpts=PTS-STARTPTS,settb=1/{FPS}[e];[e][r]concat=n=2:v=1:a=0[src];" if hay else "[0:v]null[src];").replace("[src];", f",tpad=start={quieto}:start_mode=clone[src];" if quieto else "[src];") +
          f"[src]split=2[a][b];"
          f"[a]scale=-2:480:{MX}:flags=bilinear,crop=270:480,format=yuv420p10le,gblur=sigma=26:steps=3,format=yuv420p,lutyuv=y='if(lt(val,72),16+(val-16)*0.9,66.4+(val-72)*0.36)':u='round(128+(val-128)*0.85)':v='round(128+(val-128)*0.85)',scale={W}:{H}:flags=bicubic[bg];"
          f"[b]scale={W}:608:{MX}:flags=lanczos+accurate_rnd+full_chroma_int[fg];[bg][fg]overlay=0:{VID_Y}[v0];"
          f"[1:v]format=rgba,fade=t=out:st={TITLE_S - 0.3:.2f}:d=0.3:alpha=1[ti];[v0][ti]overlay=0:0:format=auto:eof_action=pass[v1];"
          f"[v1]subtitles='{ass}':fontsdir='{FONTDIR}',fps={FPS},format=yuv420p,setsar=1,setparams=colorspace=bt709:color_primaries=bt709:color_trc=bt709:range=tv[main];"
          f"[2:v]scale=out_color_matrix=bt709:out_range=tv,fps={FPS},format=yuv420p,setsar=1,setparams=colorspace=bt709:color_primaries=bt709:color_trc=bt709:range=tv[card];"
          f"[main][card]xfade=transition=fade:duration={XF}:offset={d - XF:.4f},format=yuv420p[v];"
          f"[3:a]asplit=2[s0][s1];[s0]atrim={a:.5f}:{b:.5f},asetpts=PTS-STARTPTS,volume=0:enable='lt(t,{calla:.3f})',afade=t=in:st={calla:.3f}:d=0.06,afade=t=out:st={d - fo:.3f}:d={fo:.3f},apad=whole_dur={T:.3f}[ma];[s1]anullsink;"
          f"[5:a]volume={CIERRE_DB}dB,afade=t=in:st=0:d=0.25,afade=t=out:st={END_S - 1.4:.3f}:d=1.4,adelay={ms}|{ms}[mu];"
          f"[ma][mu]amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.84:level=false[aout]")
    subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-y', '-ss', f'{(f0 + n0) / FPS:.5f}', '-t', f'{(f1 - f0 - n0) / FPS:.5f}', '-i', MASTER, '-loop', '1', '-framerate', str(FPS), '-t', f'{TITLE_S:.3f}', '-i', png,
                    '-loop', '1', '-framerate', str(FPS), '-t', f'{END_S:.3f}', '-i', ENDCARD, '-i', SONIDO, *(['-i', ent] if hay else ['-f', 'lavfi', '-t', '1', '-i', 'nullsrc=s=16x16:r=25']), '-ss', f'{CIERRE:.3f}', '-t', f'{END_S + 0.05:.3f}', '-i', MUSICA,
                    '-filter_complex', vf, '-map', '[v]', '-map', '[aout]', '-t', f'{T:.4f}', '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-profile:v', 'high', '-r', str(FPS), '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv',
                    '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-movflags', '+faststart', out], check=True)
    json.dump({'clip': k, 'from': round(a, 3), 'to': round(b, 3), 'dur': round(T, 2), 'title': title, 'subs': len(plan), 'file': os.path.basename(out)}, open(os.path.join(OUT, f'reel{k}.json'), 'w'), ensure_ascii=False)
    print(k, f'{T:.1f}s', len(plan), 'subtítulos', title, flush=True)
