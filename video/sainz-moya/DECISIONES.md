# Carlos Sainz y Luis Moya, el dúo legendario: decisiones de producción

Este documental dura 8:05, está en 16:9 y es para el canal EVO HERITAGE. Recorre la historia del dúo en el Mundial de Rallys, de 1988 al reencuentro de Asturias en 2026. Usa:
- la locución del cliente (7:29), que empieza leyendo el título;
- 17 de sus 31 imágenes y la portada del AS Color de diciembre de 1990;
- tres tramos de `onboard.mp4`, siempre dentro de la tele antigua del cliente y con la locución en pausa;
- cinco tramos de `recopilaciondetodaslasepocassainzmoya.mp4`, de fondo mientras la voz sigue;
- el momento original de Margam 1998 («¡Trata de arrancarlo, Carlos!»), `trata_de_arrancarlo.mp4`, también en la tele.

Todo lo demás se dibuja y se anima por código, fotograma a fotograma, con una función `seek(t)`: la tele, los mapas, los contadores, el habitáculo, el rasante ciego, la cuenta atrás de Margam y la lectura de las notas. La música, tranquila, de documental, está sintetizada desde cero. No hay `Math.random` sin semilla.

**Entrega**

| Archivo | Qué es |
|---|---|
| `out/sainz-moya.mp4` | Máster: 8:05, 1920×1080, 30 fps, H.264, AAC, −14 LUFS, 72 MB |
| `out/hoja-de-contactos.jpg` | Un fotograma cada 5 s del máster |
| `out/vo-map.json` | Las 142 cláusulas del guion con su inicio y su fin en la toma |
| `out/tmp/sm.js` | La tele antigua con el onboard dentro, el mapa del mundo con sus chinchetas, los contadores y el habitáculo visto desde arriba |
| `out/tmp/geo.js` | La costa del mundo (Natural Earth 1:110 m, dominio público) para los mapas |
| `out/tmp/scn1.js`, `out/tmp/scn2.js` | Las escenas dibujadas |
| `out/tmp/shots.js` | Los 44 planos y el montaje |
| `src/timeline.js`, `src/vo.js` | Tiempos, la entrada en la tele, las pausas y el mapa de la locución |
| `scripts/clips.json` | Los ocho tramos de vídeo |
| `audio/music.mjs` | Arreglo y diseño sonoro; los instrumentos están en `video/musica/synth.mjs` |
| `scripts/mix.mjs` | Mezcla: voz, música y sonido real de los tramos |

Los vídeos de origen no se suben al repositorio: están en el Drive del cliente y se copian a `assets/clip/`.

---

## Qué decidí y por qué

### 1. La tele antigua y el onboard
La tele es el PNG del cliente (una GoldStar), que ya traía la pantalla transparente: la medí (hueco 4:3 de 986 × 751 px) y meto el onboard detrás.

El onboard es de 640 × 480, el mismo 4:3 que la pantalla, así que entra entero, sin recortar. Le añado un poco de tubo, sin efectos gratuitos:
- bordes algo más oscuros;
- líneas horizontales muy tenues;
- un reflejo de cristal casi invisible;
- un halo suave detrás, como una tele encendida en una habitación a oscuras.

Como pediste:
- **El vídeo empieza con la tele apagada.** Se pulsa el interruptor (el grande de abajo a la derecha, con su raya roja), se enciende el piloto rojo y el tubo se enciende como los de antes: una línea de luz que se abre a lo ancho y luego la imagen que se abre en vertical, con un destello. Suenan el clic, el golpe sordo del tubo y su zumbido agudo. Al encenderse entra el onboard con su sonido real (Moya cantando las notas dentro del Corolla) y la cámara se va metiendo en la pantalla hasta que la imagen llena el cuadro (10 s en total).
- **La locución no entra hasta que termina:** al acabar el onboard aparecen el logotipo y el título, y la voz lo lee.
- **Cada vez que vuelve el onboard, vuelve dentro de la tele y con la voz en pausa**, 9 s cada vez:
  - antes del capítulo de 1998;
  - antes del capítulo del idioma propio entre piloto y copiloto.

  Cada pausa corta la toma de voz en un silencio medido a mano, para no partir ninguna palabra.

El onboard es del Toyota Corolla WRC de 1998 (Portugal y Argentina, por sus propios rótulos). Por eso lo uso justo en esos dos capítulos y lo indico con una etiqueta discreta. Evité los trozos con rótulos de la tele japonesa, la cara de Sainz incrustada y las entrevistas.

### 2. La recopilación de épocas, de fondo con la voz
`recopilaciondetodaslasepocassainzmoya.mp4` dura 1 h 24 min y va en orden cronológico: Celica ST165 y ST185, Lancia, Subaru 555, Escort, Corolla, Focus y Xsara.

Elegí cinco tramos cortos en los que se ve claramente el coche del dúo de cada época:
- el Celica ST165 en un bosque de tierra al presentar el dúo;
- el ST185 en el duelo de 1991 con Kankkunen;
- el Subaru 555 al fichar por Subaru;
- el Escort en la etapa Ford;
- el Celica ST185 Repsol número 8 en «el tiempo pasa».

La voz sigue mientras se ven, como pediste. El sonido de la recopilación queda debajo de la voz.

La recopilación cambia de plano muy rápido y mezcla coches de otros pilotos, así que no usé los tramos en los que el coche no es el del dúo ni los que llevan fichas técnicas a pantalla completa o entrevistas. Todos van a velocidad normal: a cámara lenta, la voz de fondo del vídeo sonaba grave.

### 3. Marcas de agua
- **Recopilación:** lleva el logotipo «TELESPORT» arriba a la derecha (y = 35-85). La recorto por debajo de y = 96, a 1110 × 624, misma proporción 16:9, y la escalo.
- **Fotos:** dos llevaban marca. «motorsport.com» abajo a la derecha de la foto del Celica en tierra y «M KLEN» abajo a la derecha de la foto de la cabina; las recorté.
- **Onboard:** no lleva marca de agua fija.
- **Portada del AS Color:** recorté «www.todocoleccion.net» de abajo a la derecha.

### 4. Una idea por plano
- **Presentación:**
  - el habitáculo visto desde arriba, con los dos baquets, la jaula que se traza barra a barra y el intercomunicador entre ambos;
  - el velocímetro que pasa de 200 km/h («un organismo único»);
  - los contadores de 2 títulos y 26 victorias;
  - la línea del tiempo de 1988 a 2004 con los equipos (Toyota, Lancia, Subaru, Ford, Toyota, Ford, Citroën) y Asturias al final.
- **Orígenes:**
  - fotos del Sierra de finales de los ochenta;
  - 1988: el asiento derecho resaltado, sale Antonio Boto y entra Luis Moya, con su paso junto a Guillermo Barreras;
  - la química en la cabina;
  - el Celica ST165 de 1989;
  - las tres leyes del Mundial: la tierra rota, el hielo y los tramos más largos que hoy, con una barra de «entonces» y otra de «hoy» sin cifras, porque el guion no las da.
- **1990-1992:**
  - el mapa de Europa con la chincheta de Grecia (Acrópolis, primera victoria) y la de Finlandia (1000 Lagos, «la catedral de los pilotos nórdicos»);
  - el título de 1990, con la portada del AS Color del 16 de diciembre de 1990 que mandaste, presentada como una revista de papel;
  - el duelo de 1991;
  - el segundo título de 1992;
  - Sainz frente a Moya: un perfil de carretera con un rasante ciego, la línea de vista del piloto que llega hasta la cresta y el «radar» del copiloto que ve el peligro oculto detrás.
- **Supervivencia:**
  - Lancia 1993;
  - Subaru 1994 y 1995 (Auriol, McRae);
  - la puesta a punto: los reglajes que se ajustan durante dos días de pruebas y, al lado, el ruido de la telemetría frente a la línea limpia del diagnóstico del dúo.
- **Ford y 1998:**
  - el mapa con Indonesia y el Acrópolis;
  - el Corolla;
  - la clasificación con los cuatro primeros puestos marcados («bastaba con acabar aquí») y Mäkinen tachado;
  - la cuenta atrás en Margam: el tramo en línea con la meta, el coche que se para a 300 m, la temperatura del motor que se dispara y el humo;
  - la foto de Margam con «la escena dio la vuelta al mundo» y «la frase más famosa del deporte español»;
  - y la frase no la lee la voz: suena el momento original, dentro de la tele (ver punto 1).
- **Madurez:**
  - el Focus;
  - el mapa con Chipre (2000) y Argentina (2002);
  - los contadores finales: 15 temporadas, 161 salidas y 24 victorias como dúo, más 2 de Carlos con Marc Martí en Citroën.
- **El idioma propio:**
  - un tramo visto desde arriba con lo que ve el piloto y el punto que lee el copiloto, tres segundos por delante (+3 s);
  - las notas (radio de la curva, rasante, peligro oculto) y la voz de Moya como una onda que cambia de tono según la fe en el agarre;
  - la trazada limpia hasta el vértice;
  - el paso del Grupo A a los World Rally Cars, con los rivales (Kankkunen, Auriol, Mäkinen, McRae, Burns).
- **Cierre:**
  - el Celica a cámara lenta;
  - el Ford Puma Rally1 de Asturias 2026;
  - el cuaderno de notas;
  - el champán;
  - el logotipo con «Suscríbete».

### 5. Coches: fotos y vídeo, no dibujos
El vídeo habla de nueve coches distintos (Sierra, Celica ST165 y ST185, Delta, Impreza, Escort, Corolla, Focus y Puma). En lugar de dibujar nueve siluetas con riesgo de que alguna salga amorfa, cada coche aparece con sus fotos o con el vídeo de su época. Los dibujos se dedican a la ingeniería del dúo: el habitáculo, el rasante, las notas, la trazada y la puesta a punto.

### 6. Identidad
- **Paleta:** el negro mate de los últimos vídeos, papel, y el ámbar, el naranja y el rojo del logotipo de EVO HERITAGE.
  - Ámbar: el copiloto, sus notas, lo que se lee por delante.
  - Rojo: el peligro, lo que falla (el motor de Margam, Mäkinen tachado).
  - Los colores de los equipos solo aparecen en la línea del tiempo.
- **Tipografía:** Red Hat Display con tres niveles: etiqueta, titular y apoyo.
- **Rejilla:** margen de 140 px.
- **Entrada:** tras el onboard, el logotipo y debajo el título en dos líneas centradas: «Carlos Sainz y Luis Moya, / el dúo legendario».
- **Cierre:** el logotipo con «Suscríbete» y la pregunta del guion.

### 7. Música, distinta de las anteriores y tranquila
Si bemol mayor a 76 BPM, cálida. El motivo es un diálogo: una campanita canta una frase corta (el copiloto leyendo las notas) y el piano le responde un tiempo después (el piloto que la convierte en trazada).

Por capítulos:
- **Años difíciles y Margam:** se oscurece.
- **Margam:** la música se calla un instante cuando el motor dice basta y vuelve con la cita.
- **Cierre:** se abre.

No suena durante el onboard en la tele y no tiene golpes graves.

### 8. Mezcla
- **Pausas (onboard y entrada):** cada tramo se mide y se lleva a la misma sonoridad, unos 2 dB por encima de la voz, porque las grabaciones de la tele tienen niveles muy distintos (hasta 5 dB entre la entrada y la pausa de Margam).
- **Con la locución:** el sonido de la recopilación baja a un nivel discreto y la música baja 8 dB.
- **La voz** no se toca y el conjunto va a −14 LUFS.

## Qué descarté
- **Dibujar los coches** (ver punto 5).
- **Cifras que el guion no da:** puntos del duelo de 1991, longitudes de los tramos o distancias. Los gráficos son cualitativos donde el guion no pone números.
- **Fotos:**
  - la segunda copia de la foto de Sainz al volante;
  - el póster del Rally de Asturias, porque su texto no se lee en vídeo;
  - la foto pequeña del podio;
  - otras que repetían época con las elegidas (Celica en salto, en nieve y ST185 de frente; Subaru con casco; Escort; Corolla en Gran Bretaña; Focus en tierra; la segunda de Margam).
- **Tramos del onboard con rótulos o caras incrustadas** y **tramos de la recopilación con fichas técnicas, entrevistas o coches de otros pilotos**.

## Iteraciones
1. **Material:** descargué los dos vídeos de Drive (el onboard de 11 min y la recopilación de 1 h 24 min), hice hojas de fotogramas de los dos y localicé las marcas de agua.
2. **La tele:** medí el hueco de la pantalla del PNG y preparé el onboard a 4:3.
3. **Locución:** alineación en 142 cláusulas, con la lectura de años, siglas (ST165, ST185, WRC, GT-Four) y nombres (McRae, Jolly Club, Rally1). Corregí los inicios de párrafo con la medición de silencios de la toma.
4. **Revisión de 88 fotogramas** (dos por plano) y correcciones:
   - el rótulo del onboard pisaba los mandos de la tele (subí la tele);
   - Finlandia quedaba fuera del mapa y Grecia pisaba el titular (reencuadré los tres mapas y di más contraste a la tierra);
   - el primer tramo de la recopilación acababa en una escena de asistencia con un rótulo de la tele;
   - dos rótulos se salían por la derecha (Guillermo Barreras y Marc Martí);
   - un rótulo de la gráfica coincidía con el del eje;
   - un «0» suelto antes de que apareciera el velocímetro.
5. **Mezcla:** el onboard de Margam venía 5 dB más bajo que el de la entrada; ahora cada tramo de pausa se mide y se iguala.
6. **Render completo, mezcla y hoja de contactos.**
7. **La foto del primer título:** para «campeones del mundo por primera vez» usé al principio una foto del dúo con monos de Toyota que no era de 1990. La cambié por la portada del AS Color del 16 de diciembre de 1990 y re-rendericé solo ese plano.
8. **El momento original de Margam:** a petición del cliente, la frase «¡Trata de arrancarlo, Carlos! ¡Trata de arrancarlo, por Dios!» ya no la lee la locución. Quité de la toma el tramo de 290,7 a 294,7 s (medido en sus silencios) y en su lugar suena el vídeo original de 6,7 s dentro de la tele, con su sonido. Ese vídeo es 4:3 entre bandas negras: se recorta a 1440×1080 y entra entero en la pantalla de la tele. La alineación había puesto «En cualquier otro equipo» dentro de la frase; lo corregí con la medición (empieza a 295,15 s). Todo lo que viene después se desplazó unos 3 s.
9. **La entrada:** a petición del cliente, el plano del principio ahora empieza con la tele apagada, se ve y se oye cómo se enciende con el interruptor, y la cámara se acerca hasta meterse en la pantalla. Solo se re-renderizaron los primeros 11 s.
10. **Recopilación a velocidad normal y más baja:** el cliente notó que, en los tramos de la recopilación que iban a cámara lenta, la voz de fondo del vídeo sonaba grave y rara (al ralentizar, también se ralentiza el sonido). Todos van ahora a velocidad normal, con tramos más largos del coche del dúo (Celica ST165 en un bosque de tierra para la presentación, el ST185 Repsol número 8 para «el tiempo pasa» y otro Celica Repsol para el duelo de 1991, porque el anterior empezaba con un Celica de Toyota Kenya que no era el suyo), y su sonido bajo la voz va 4 dB más bajo. Se re-renderizaron solo esos tres planos.
11. **Sincronía de los rivales:** el cliente notó que en el plano de los rivales (6:56) la voz y los nombres no iban a la vez. La alineación automática había comprimido esa frase: «Grupo A» y «World Rally Cars» aparecían unos 2,5 s antes de que la voz los dijera y los nombres, alrededor de 1 s antes. Medí cada palabra en la toma (silencios y ataques de consonante en pasos de 20 ms: Kankkunen 391,9 s, Auriol 393,34, Mäkinen 394,46, McRae 394,9, Burns 395,22) y cada palabra aparecía justo cuando sonaba. Después el cliente pidió que los nombres salieran antes de que la voz los dijera: ahora entran uno tras otro al empezar «enfrentándose a leyendas como…», y los cinco ya están en pantalla cuando suena «Kankkunen». Se re-renderizó solo ese tramo.

## Tiempo total
Unas 2 h 30 min de trabajo. Es una estimación: el reloj del contenedor no es fiable para medirlo con exactitud.
