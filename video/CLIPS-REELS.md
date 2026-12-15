# Clips del vídeo largo: formato y publicación (estándar del canal)

Cuando el cliente pida «clipéalo» un vídeo largo, se hace así. El ejemplo completo está en `video/xsara-hidraulica/`.

## Formato (Reel / Short, 9:16, 1080×1920)
- Duración de cada clip: **1:15 a 1:30**, en orden, cortando siempre al terminar una frase (en un cambio de plano).
  El último clip acaba antes del «suscríbete».
- El vídeo nítido en el centro (1080×608) y, arriba y abajo, el mismo vídeo ampliado y **difuminado**.
- **Título arriba** en grande: recuadro blanco de esquinas redondeadas, texto negro en mayúsculas (Red Hat Display
  Black). Un gancho distinto por clip. **Solo los primeros 5 segundos**, luego se funde (`TITLE_S = 5.0`).
- **Subtítulos abajo** grandes: blancos, mayúsculas, una o dos palabras a la vez, con un **resplandor tipo neón**,
  sincronizados con la locución (tiempos de `src/timeline.js`).
- Script: `scripts/make-reels.py` (cambiar `CLIPS`: inicio, fin y título de cada clip). La versión horizontal con
  encabezado y subtítulos está en `scripts/make-clips.py`, pero el cliente prefiere la vertical.

## Publicación (Zernio)
- API: `https://zernio.com/api/v1`, clave ya guardada en el entorno (el proxy la inyecta en `Authorization`).
  Documentación: `https://zernio.com/llms.txt`.
- Cuentas: YouTube `evoheritagerally` y página de Facebook `EvoHeritage` (`GET /v1/accounts` da los ids).
- Subida: `POST /v1/media/presign` → `PUT` del archivo al `uploadUrl` → `publicUrl` en `mediaItems`.
- Publicación: `POST /v1/posts` con `title` (YouTube, ≤ 100 caracteres, «Parte X/N»), `content` (descripción con
  «Vídeo completo en el canal EVO HERITAGE» y hashtags), `tags`, y en Facebook `platformSpecificData:
  {"contentType": "reel"}`. YouTube los clasifica solos como Shorts (vertical y < 3 min).
- **Una publicación cada 4 horas**, hora de Madrid. Script: `REELS=1 python3 scripts/zernio-schedule.py`
  (textos en `clips/posts.json`, horas en `WHEN`).
- Para quitar publicaciones programadas: `DELETE /v1/posts/{id}` (los ids quedan en `reels/scheduled.json`).
