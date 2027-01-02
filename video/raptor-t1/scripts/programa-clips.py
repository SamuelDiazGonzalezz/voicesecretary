# Programa los siete clips del Ford Raptor T1+, uno cada 3 horas, con la imagen del cliente de portada. El cliente dice cuándo y en qué redes.
#   python3 scripts/programa-clips.py 2027-01-01T15:00 youtube,tiktok            solo enseña el plan; no sube ni programa nada
#   python3 scripts/programa-clips.py 2027-01-01T15:00 youtube,tiktok --hazlo    sube los clips y los programa. La hora es la de Canarias
# Los ids quedan en reels/scheduled.json, por clip y red; si se corta, al repetir la orden sigue por donde iba. Para quitar uno: DELETE /v1/posts/{id}.
# La clave la inyecta el proxy del entorno (cabecera Authorization); aquí va un valor de relleno. TikTok e Instagram van con la segunda cuenta de Zernio.
import json, os, subprocess, sys
from datetime import datetime, timedelta, timezone
from zoneinfo import ZoneInfo
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); R = lambda *p: os.path.join(ROOT, 'reels', *p)
API, API_TT, CAN = 'https://zernio.com/api/v1', 'https://api.zernio.com/v1', ZoneInfo('Atlantic/Canary')
CUENTA = {'youtube': '6b1b34f012702b8c99a17078', 'tiktok': '6b21c6994a709aaf4fc6b27b', 'facebook': '6b1b3549843258322e512af5', 'instagram': '6b38ed411ff5cbcd52a3cbcb'}
CADA = timedelta(hours=3)
args = [x for x in sys.argv[1:] if not x.startswith('--')]; hazlo = '--hazlo' in sys.argv
if len(args) != 2 or not set(args[1].split(',')) <= set(CUENTA): sys.exit('faltan la hora de Canarias del primer clip y las redes, por ejemplo: 2027-01-01T15:00 youtube,tiktok')
redes = [r for r in CUENTA if r in args[1].split(',')]; t0 = datetime.fromisoformat(args[0]).replace(tzinfo=CAN).astimezone(timezone.utc)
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

if hazlo and t0 < datetime.now(timezone.utc) - timedelta(minutes=10): sys.exit('esa hora ya ha pasado')
for k, p in enumerate(posts):
    when = t0 + CADA * k; iso = when.strftime('%Y-%m-%dT%H:%M:%SZ'); f = R(f"ford-raptor-reel{p['clip']}.mp4"); dur = json.load(open(R(f"reel{p['clip']}.json")))['dur']; hora = when.astimezone(CAN).strftime('%d/%m %H:%M')
    e = next((d for d in done if d['clip'] == p['clip']), None) or {'clip': p['clip']}; faltan = [r for r in redes if r not in e]; largo = p['title'] + '\n\n' + p['text']
    if not hazlo: print(hora, '·', ', '.join(faltan) or 'ya programado', '·', p['title'], f'· {dur:.0f} s · {os.path.getsize(f) / 1e6:.0f} MB'); continue
    if not faltan: continue
    portada, video = sube(R('portada.jpg'), 'image/jpeg'), sube(f, 'video/mp4')
    if e not in done: done.append(e)
    for r in faltan:
        b = {'scheduledFor': iso, 'timezone': 'Europe/Madrid', 'mediaItems': [{'type': 'video', 'url': video}], 'platforms': [{'platform': r, 'accountId': CUENTA[r]}]}
        if r in ('youtube', 'facebook'): b['mediaItems'][0]['thumbnail'] = portada; b['title'] = p['title']
        if r == 'youtube': b.update(content=p['text'], tags=p['tags'], visibility='public')
        if r == 'facebook': b['content'] = largo; b['platforms'][0]['platformSpecificData'] = {'contentType': 'reel'}
        if r == 'instagram': b['content'] = p['title'] + '\n\n' + p['instagram']; b['platforms'][0]['platformSpecificData'] = {'shareToFeed': False, 'instagramThumbnail': portada}
        if r == 'tiktok':                                     # la locución es sintética, así que se declara; si TikTok no acepta la portada, coge el fotograma de la imagen final
            b.update(content=largo, tiktokSettings={'privacy_level': 'PUBLIC_TO_EVERYONE', 'allow_comment': True, 'allow_duet': True, 'allow_stitch': True, 'commercial_content_type': 'none', 'content_preview_confirmed': True, 'express_consent_given': True,
                     'media_type': 'video', 'video_cover_image_url': portada, 'video_cover_timestamp_ms': int((dur - 1.8) * 1000), 'auto_add_music': False, 'video_made_with_ai': True})
        res = api('POST', '/posts', b, API_TT if r in ('tiktok', 'instagram') else API); post = res.get('post', res)
        if not post.get('_id'): sys.exit(f"no se ha creado {r} {p['clip']}: {str(res)[:400]}")
        e[r] = {'id': post['_id'], 'when': iso, 'mediaUrl': video, 'cover': portada}; json.dump(done, open(SAVED, 'w'), indent=1); print(hora, r, p['clip'], post.get('status'), [x.get('status') for x in post.get('platforms', [])], flush=True)
