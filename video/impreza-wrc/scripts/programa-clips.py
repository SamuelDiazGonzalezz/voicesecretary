# Programa los ocho clips en YouTube, Facebook y TikTok, uno cada 3 horas, con la imagen del cliente de portada. El cliente dice cuándo.
#   python3 scripts/programa-clips.py 2026-12-30T10:00            solo enseña el plan; no sube ni programa nada
#   python3 scripts/programa-clips.py 2026-12-30T10:00 --hazlo    sube los clips y los programa. La hora es la de Madrid
# Los ids quedan en reels/scheduled.json; si se corta, al repetir la orden sigue por donde iba. Para quitar uno: DELETE /v1/posts/{id}.
# La clave la inyecta el proxy del entorno (cabecera Authorization); aquí va un valor de relleno. TikTok va con la segunda cuenta de Zernio.
import json, os, subprocess, sys
from datetime import datetime, timedelta, timezone
from zoneinfo import ZoneInfo
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); R = lambda *p: os.path.join(ROOT, 'reels', *p)
API, API_TT = 'https://zernio.com/api/v1', 'https://api.zernio.com/v1'
YT, FB, TT = '6b1b34f012702b8c99a17078', '6b1b3549843258322e512af5', '6b21c6994a709aaf4fc6b27b'
CADA = timedelta(hours=3)
args = [x for x in sys.argv[1:] if not x.startswith('--')]; hazlo = '--hazlo' in sys.argv
if len(args) != 1: sys.exit('falta la hora de Madrid del primer clip, por ejemplo 2026-12-30T10:00')
t0 = datetime.fromisoformat(args[0]).replace(tzinfo=ZoneInfo('Europe/Madrid')).astimezone(timezone.utc)
posts = json.load(open(R('posts.json'))); SAVED = R('scheduled.json'); done = json.load(open(SAVED)) if os.path.exists(SAVED) else []

def api(method, path, body=None, base=API):
    cmd = ['curl', '-sS', '-m', '120', '-X', method, base + path, '-H', 'Authorization: Bearer placeholder', '-H', 'Content-Type: application/json']
    if body is not None: cmd += ['--data-binary', json.dumps(body, ensure_ascii=False)]
    return json.loads(subprocess.run(cmd, capture_output=True, text=True, check=True).stdout)
def sube(f, tipo):
    pre = api('POST', '/media/presign', {'filename': os.path.basename(f), 'contentType': tipo})
    r = subprocess.run(['curl', '-sS', '-m', '900', '-X', 'PUT', pre['uploadUrl'], '-H', 'Content-Type: ' + tipo, '--data-binary', '@' + f, '-o', '/dev/null', '-w', '%{http_code}'], capture_output=True, text=True, check=True).stdout
    if r != '200': sys.exit(f'la subida de {f} falló: HTTP {r}')
    return pre['publicUrl']
def crea(body, base=API):
    res = api('POST', '/posts', body, base); post = res.get('post', res)
    if not post.get('_id'): sys.exit(f'no se ha creado: {str(res)[:400]}')
    return post['_id'], post.get('status')

if hazlo and t0 < datetime.now(timezone.utc) + timedelta(minutes=5): sys.exit('esa hora ya ha pasado')
for k, p in enumerate(posts):
    when = t0 + CADA * k; f = R(f"impreza-reel{p['clip']}.mp4"); dur = json.load(open(R(f"reel{p['clip']}.json")))['dur']; hora = when.astimezone(ZoneInfo('Europe/Madrid')).strftime('%d/%m %H:%M')
    ya = next((d for d in done if d['clip'] == p['clip']), None)
    if not hazlo: print(hora, '· YouTube, Facebook y TikTok ·', p['title'], f'· {dur:.0f} s · {os.path.getsize(f) / 1e6:.0f} MB', '· ya programado' if ya else ''); continue
    e = ya or {'clip': p['clip'], 'when': when.strftime('%Y-%m-%dT%H:%M:%SZ')}
    if e.get('postId') and e.get('tiktokPostId'): continue
    guarda = lambda: json.dump(done, open(SAVED, 'w'), indent=1)
    if not ya: e.update(cover=sube(R('portada.jpg'), 'image/jpeg'), mediaUrl=sube(f, 'video/mp4')); done.append(e); guarda()
    comun = {'scheduledFor': e['when'], 'timezone': 'Europe/Madrid'}; largo = p['title'] + '\n\n' + p['text']
    if not e.get('postId'):
        e['postId'], st = crea({**comun, 'title': p['title'], 'content': p['text'], 'mediaItems': [{'type': 'video', 'url': e['mediaUrl'], 'thumbnail': e['cover']}], 'tags': p['tags'], 'visibility': 'public',
            'platforms': [{'platform': 'youtube', 'accountId': YT}, {'platform': 'facebook', 'accountId': FB, 'customContent': largo, 'platformSpecificData': {'contentType': 'reel'}}]}); guarda(); print(hora, 'YouTube y Facebook', p['clip'], st, flush=True)
    if not e.get('tiktokPostId'):   # la locución es sintética, así que se declara; si TikTok no acepta la portada, coge el fotograma de la imagen final
        e['tiktokPostId'], st = crea({**comun, 'content': largo, 'mediaItems': [{'type': 'video', 'url': e['mediaUrl']}], 'platforms': [{'platform': 'tiktok', 'accountId': TT}],
            'tiktokSettings': {'privacy_level': 'PUBLIC_TO_EVERYONE', 'allow_comment': True, 'allow_duet': True, 'allow_stitch': True, 'commercial_content_type': 'none', 'content_preview_confirmed': True, 'express_consent_given': True,
                               'media_type': 'video', 'video_cover_image_url': e['cover'], 'video_cover_timestamp_ms': int((dur - 1.8) * 1000), 'auto_add_music': False, 'video_made_with_ai': True}}, API_TT); guarda(); print(hora, 'TikTok', p['clip'], st, flush=True)
