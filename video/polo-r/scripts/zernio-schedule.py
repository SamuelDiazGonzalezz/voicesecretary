# Sube los clips a Zernio y programa una publicación por clip en YouTube y Facebook, cada 4 horas.
# Con REELS=1 sube los verticales de reels/ (YouTube los clasifica como Shorts; en Facebook van como Reel).
# Con TIKTOK=1 programa además cada reel en TikTok, con la segunda cuenta de Zernio (el plan gratuito solo deja 2
# cuentas por cuenta de Zernio). Su clave está guardada para api.zernio.com, que sirve la misma API sin el /api delante.
# La clave de API la inyecta el proxy del entorno (cabecera Authorization); aquí va un valor de relleno.
import json, os, subprocess, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
API = 'https://zernio.com/api/v1'
API_TT = 'https://api.zernio.com/v1'          # segunda cuenta de Zernio: TikTok
TT = '6b21c6994a709aaf4fc6b27b'                # TikTok @evoheritage
# Etiqueta de contenido hecho con IA en TikTok: la locución es sintética, así que por defecto se declara.
AI_LABEL = os.environ.get('AI_LABEL', '1') == '1'
AUTH = ['-H', 'Authorization: Bearer placeholder']
YT, FB = '6b1b34f012702b8c99a17078', '6b1b3549843258322e512af5'
# Desde el 27 de diciembre de 2026 a las 9:00 de Madrid (UTC+1), uno cada 4 horas: 9, 13, 17, 21, 1, 5, 9 y 13.
WHEN = ['2026-12-27T08:00:00Z', '2026-12-27T12:00:00Z', '2026-12-27T16:00:00Z', '2026-12-27T20:00:00Z', '2026-12-28T00:00:00Z', '2026-12-28T04:00:00Z', '2026-12-28T08:00:00Z', '2026-12-28T12:00:00Z']

def api(method, path, body=None, base=None):
    cmd = ['curl', '-sS', '-m', '120', '-X', method, (base or API) + path, *AUTH, '-H', 'Content-Type: application/json']
    if body is not None: cmd += ['--data-binary', json.dumps(body, ensure_ascii=False)]
    out = subprocess.run(cmd, capture_output=True, text=True, check=True).stdout
    return json.loads(out)

REELS = os.environ.get('REELS') == '1'
TIKTOK = os.environ.get('TIKTOK') == '1'
ONLY_TIKTOK = os.environ.get('ONLY_TIKTOK') == '1'
posts = json.load(open(os.path.join(ROOT, 'reels', 'posts.json')))
SAVED = os.path.join(ROOT, 'reels', 'scheduled.json')
done = json.load(open(SAVED)) if os.path.exists(SAVED) else []
def sube(f, tipo):
    pre = api('POST', '/media/presign', {'filename': os.path.basename(f), 'contentType': tipo})
    r = subprocess.run(['curl', '-sS', '-m', '900', '-X', 'PUT', pre['uploadUrl'], '-H', 'Content-Type: ' + tipo, '--data-binary', '@' + f,
                        '-o', '/dev/null', '-w', '%{http_code}'], capture_output=True, text=True, check=True).stdout
    if r != '200': sys.exit(f'subida de {f} falló: HTTP {r}')
    return pre['publicUrl']
# Portada: la imagen del cliente. YouTube y Facebook la toman de mediaItems[].thumbnail; TikTok, de video_cover_image_url
# (y, si no la acepta, del fotograma del cierre, donde se ve la misma imagen).
for p, when in zip(posts, WHEN):
    if any(d['clip'] == p['clip'] for d in done): continue   # ya programado: no se duplica
    f = os.path.join(ROOT, 'reels', f"polo-r-reel{p['clip']}.mp4")
    dur = json.load(open(os.path.join(ROOT, 'reels', f"reel{p['clip']}.json")))['dur']
    portada = sube(os.path.join(ROOT, 'reels', 'portada.jpg'), 'image/jpeg')
    video = sube(f, 'video/mp4')
    body = {
        'title': p['title'], 'content': p['text'], 'scheduledFor': when, 'timezone': 'Europe/Madrid',
        'mediaItems': [{'type': 'video', 'url': video, 'thumbnail': portada}],
        'platforms': [
            {'platform': 'youtube', 'accountId': YT},
            {'platform': 'facebook', 'accountId': FB, 'customContent': p['title'] + '\n\n' + p['text'],
             **({'platformSpecificData': {'contentType': 'reel'}} if REELS else {})},
        ],
        'tags': p['tags'], 'visibility': 'public',
    }
    entry = {'clip': p['clip'], 'when': when, 'mediaUrl': video, 'cover': portada}
    if not ONLY_TIKTOK:
        res = api('POST', '/posts', body)
        post = res.get('post', res)
        print(p['clip'], when, 'YouTube+Facebook', post.get('_id'), post.get('status'), [x.get('status') for x in post.get('platforms', [])] or res)
        entry['postId'] = post.get('_id')
    if TIKTOK or ONLY_TIKTOK:
        tt = {
            'content': p['title'] + '\n\n' + p['text'], 'scheduledFor': when, 'timezone': 'Europe/Madrid',
            'mediaItems': [{'type': 'video', 'url': video}],
            'platforms': [{'platform': 'tiktok', 'accountId': TT}],
            'tiktokSettings': {'privacy_level': 'PUBLIC_TO_EVERYONE', 'allow_comment': True, 'allow_duet': True, 'allow_stitch': True,
                               'commercial_content_type': 'none', 'content_preview_confirmed': True, 'express_consent_given': True,
                               'media_type': 'video', 'video_cover_image_url': portada, 'video_cover_timestamp_ms': int((dur - 1.8) * 1000), 'auto_add_music': False, 'video_made_with_ai': AI_LABEL},
        }
        res = api('POST', '/posts', tt, base=API_TT)
        post = res.get('post', res)
        print(p['clip'], when, 'TikTok', post.get('_id'), post.get('status'), [x.get('status') for x in post.get('platforms', [])] or res)
        entry['tiktokPostId'] = post.get('_id')
    done.append(entry)
    json.dump(done, open(os.path.join(ROOT, 'reels', 'scheduled.json'), 'w'), indent=1)   # tras cada uno, por si se corta
