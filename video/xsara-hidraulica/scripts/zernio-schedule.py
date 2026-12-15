# Sube los clips a Zernio y programa una publicación por clip en YouTube y Facebook, cada 4 horas.
# Con REELS=1 sube los verticales de reels/ (YouTube los clasifica como Shorts; en Facebook van como Reel).
# La clave de API la inyecta el proxy del entorno (cabecera Authorization); aquí va un valor de relleno.
import json, os, subprocess, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
API = 'https://zernio.com/api/v1'
AUTH = ['-H', 'Authorization: Bearer placeholder']
YT, FB = '6b1b34f012702b8c99a17078', '6b1b3549843258322e512af5'
# 16 de diciembre de 2026, hora de Madrid (UTC+1): 8:00, 12:00, 16:00, 20:00 y 0:00.
WHEN = ['2026-12-16T07:00:00Z', '2026-12-16T11:00:00Z', '2026-12-16T15:00:00Z', '2026-12-16T19:00:00Z', '2026-12-16T23:00:00Z']

def api(method, path, body=None):
    cmd = ['curl', '-sS', '-m', '120', '-X', method, API + path, *AUTH, '-H', 'Content-Type: application/json']
    if body is not None: cmd += ['--data-binary', json.dumps(body, ensure_ascii=False)]
    out = subprocess.run(cmd, capture_output=True, text=True, check=True).stdout
    return json.loads(out)

REELS = os.environ.get('REELS') == '1'
posts = json.load(open(os.path.join(ROOT, 'clips', 'posts.json')))
done = []
for p, when in zip(posts, WHEN):
    f = os.path.join(ROOT, 'reels', f"xsara-reel{p['clip']}.mp4") if REELS else os.path.join(ROOT, 'clips', f"xsara-clip{p['clip']}.mp4")
    pre = api('POST', '/media/presign', {'filename': os.path.basename(f), 'contentType': 'video/mp4'})
    r = subprocess.run(['curl', '-sS', '-m', '900', '-X', 'PUT', pre['uploadUrl'], '-H', 'Content-Type: video/mp4', '--data-binary', '@' + f,
                        '-o', '/dev/null', '-w', '%{http_code}'], capture_output=True, text=True, check=True).stdout
    if r != '200': sys.exit(f"subida del clip {p['clip']} falló: HTTP {r}")
    body = {
        'title': p['title'], 'content': p['text'], 'scheduledFor': when, 'timezone': 'Europe/Madrid',
        'mediaItems': [{'type': 'video', 'url': pre['publicUrl']}],
        'platforms': [
            {'platform': 'youtube', 'accountId': YT},
            {'platform': 'facebook', 'accountId': FB, 'customContent': p['title'] + '\n\n' + p['text'],
             **({'platformSpecificData': {'contentType': 'reel'}} if REELS else {})},
        ],
        'tags': p['tags'], 'visibility': 'public',
    }
    res = api('POST', '/posts', body)
    post = res.get('post', res)
    print(p['clip'], when, post.get('_id'), post.get('status'), [x.get('status') for x in post.get('platforms', [])] or res)
    done.append({'clip': p['clip'], 'when': when, 'postId': post.get('_id'), 'mediaUrl': pre['publicUrl']})
json.dump(done, open(os.path.join(ROOT, 'reels' if REELS else 'clips', 'scheduled.json'), 'w'), indent=1)
