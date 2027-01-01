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
- **Cierre con imagen** (desde Sainz-Moya): si el cliente da una imagen 9:16 («vídeo entero en el canal de YouTube»),
  va al final de cada reel a pantalla completa, 3,8 s con un fundido de 0,4 s, sobre la cola de la música del
  documental (`out/music.wav`, −5 dB). Ver `sainz-moya/scripts/make-reels.py` (`ENDCARD`, `END_S`).
- Script: `scripts/make-reels.py` (cambiar `CLIPS`: inicio, fin y título de cada clip). La versión horizontal con
  encabezado y subtítulos está en `scripts/make-clips.py`, pero el cliente prefiere la vertical.

## Publicación (Zernio)
- API: `https://zernio.com/api/v1`, clave ya guardada en el entorno (el proxy la inyecta en `Authorization`).
  Documentación: `https://zernio.com/llms.txt`.
- Cuentas: YouTube `evoheritagerally` y página de Facebook `EvoHeritage` (`GET /v1/accounts` da los ids).
- **TikTok** (`@evoheritage`) está en una **segunda cuenta de Zernio** (el plan gratuito deja 2 cuentas): su clave está
  guardada para `api.zernio.com`, que sirve la misma API en `https://api.zernio.com/v1`. `TIKTOK=1` en el script la usa.
  TikTok necesita `tiktokSettings` (público, comentarios, dúos, consentimiento; `video_made_with_ai` = sí por la voz sintética).
- Subida: `POST /v1/media/presign` → `PUT` del archivo al `uploadUrl` → `publicUrl` en `mediaItems`.
- Publicación: `POST /v1/posts` con `title` (YouTube, ≤ 100 caracteres, «Parte X/N»), `content` (descripción con
  «Vídeo completo en el canal EVO HERITAGE» y hashtags), `tags`, y en Facebook `platformSpecificData:
  {"contentType": "reel"}`. YouTube los clasifica solos como Shorts (vertical y < 3 min).
- **Fuentes en todas las descripciones**, solo las principales: 2 o 3 como mucho.
- **Las descripciones no siguen plantilla**: en cada vídeo, y en cada reel, cambian el arranque, el orden y la forma de remitir al vídeo entero. Nada de repetir «Mientras los rivales…», «lo desmontamos en 3D» o «Te leo en los comentarios».
- **Una publicación cada 4 horas**, hora de Madrid. Script: `REELS=1 TIKTOK=1 python3 scripts/zernio-schedule.py`
  (`ONLY_TIKTOK=1` para programar solo TikTok)
  (textos en `clips/posts.json`, horas en `WHEN`).
- Para quitar publicaciones programadas: `DELETE /v1/posts/{id}` (los ids quedan en `reels/scheduled.json`).

## Portada (thumbnail) de cada clip
Si el cliente da una imagen de portada (ejemplo: `video/polo-r/scripts/zernio-schedule.py`), se sube como JPG 1080×1920 con `/media/presign` y se manda así:
- **YouTube y Facebook**: `mediaItems[0].thumbnail` con la URL pública de la imagen.
- **TikTok**: `tiktokSettings.video_cover_image_url`, y de reserva `video_cover_timestamp_ms` apuntando a la imagen final del clip.
- La portada solo se puede confirmar cuando el clip ya está publicado.

## Mejoras desde el Impreza (`video/impreza-wrc/scripts/make-reels.py`)
- Con el cierre incluido, **ningún clip pasa de 90 s**: es el tope de los Reels de Facebook por API.
- **Sin fundido desde negro**: el primer fotograma ya lleva imagen y título, porque las redes lo usan a veces de vista previa.
- Entre el comienzo del clip y la primera palabra, unos 0,3 s.
- Los subtítulos no acaban en artículo o preposición ni cruzan una coma (`grupos()`, `PEGA` y `CORTA`).
- `scripts/programa-clips.py HORA REDES` enseña el plan y solo sube y programa con `--hazlo`. **La hora es la de Canarias.** El cliente dice cuándo y en qué redes; para el Impreza pidió **uno cada 3 horas**, con Facebook aparte.

## Mejoras desde el Peugeot 206 (`video/peugeot-206/scripts/make-reels.py`)
- El **difuminado se oscurece en las luces** (`lutyuv`), para que los subtítulos blancos se lean sobre fondos claros, y se calcula en 10 bits sin el filtro `eq`, que lo teñía de verde.

## Mejoras desde el Raptor (`video/raptor-t1/scripts/make-reels.py`)
- El corte de cada reel se toma del fotograma exacto en que cambia el plano (`build/cortes.json`): si empieza uno antes, el reel arranca congelado en el plano anterior.
- Si un reel empieza dentro de una transición de capítulo, `scripts/clips-entrada.mjs` prepara antes ese arranque sin la transición.
