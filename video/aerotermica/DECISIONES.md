# La ingeniería aerodinámica y térmica oculta en el rally: decisiones de producción

Documental de ingeniería de 6:13 en 16:9 para el canal EVO HERITAGE. Usa:
- la locución del cliente (6:07);
- 13 de sus 18 imágenes;
- siete tramos de `videocentralita.mp4` (Google Drive del cliente) que **no** salen ni en el vídeo de las centralitas ni en el de los neumáticos: uno al empezar, otro al final y cinco repartidos por los capítulos.

Los mecanismos se dibujan y se animan por código, fotograma a fotograma, con una función `seek(t)`. La música, tranquila, de documental, está sintetizada desde cero. No hay `Math.random` sin semilla: todo lo «aleatorio» (polvo, remolinos de turbulencia, bruma de calor, partículas de aire, piedras) sale de un generador con semilla.

**Entrega**

| Archivo | Qué es |
|---|---|
| `out/aerotermica.mp4` | Máster: 1920×1080, 30 fps, H.264 High, AAC 320 kbps, −14 LUFS |
| `out/hoja-de-contactos.jpg` | Un fotograma cada 5 s del máster |
| `out/vo-map.json` | Las 86 cláusulas del guion con su inicio y su fin en la toma |
| `out/tmp/car.js` | El Rally1 de perfil, en milímetros reales, y las líneas de corriente |
| `out/tmp/aero.js` | Los componentes nuevos (radiador con tubos y aletas, conductos de carbono, Venturi, lamas del capó, disco con aletas internas, escudo térmico…) |
| `out/tmp/shots.js` | Los 56 planos y el montaje |
| `src/scenes.js` | Todo lo anterior montado (`./build.sh`) |
| `src/timeline.js`, `src/vo.js` | Tiempos, secciones de la música y mapa de la locución |
| `scripts/clips.json` | Los siete tramos del vídeo |
| `audio/music.mjs` | Arreglo y diseño sonoro; los instrumentos están en `video/musica/synth.mjs` |
| `scripts/mix.mjs` | Mezcla: voz, música (que baja en los tramos de vídeo) y sonido real de los coches |

El vídeo de origen no se sube al repositorio: está en el Drive del cliente y se copia a `assets/clip/rally.mp4`.

Para reproducirlo todo:
1. `ffmpeg -i vo/take.mp3 -ac 1 -ar 16000 vo/take16.wav`
2. `python3 -I scripts/align.py vo/take16.wav vo/guion.txt out/vo-map.json`
3. `node scripts/vo-js.mjs`
4. `./build.sh`
5. `npm run images`
6. `npm run music`
7. `node scripts/render.mjs`
8. `npm run mix`
9. `npm run contact`

---

## Qué decidí y por qué

### 1. Un coche de rally que se pueda creer
Pediste expresamente que el coche no saliera «amorfo». Por eso el Rally1 está dibujado **en milímetros reales**, no a ojo:
- batalla de 2.630 mm, voladizos de 835 y 645 mm, 1.300 mm de alto (1.380 con la toma de techo) y ruedas de 680 mm que llenan los pasos;
- proporción de hatchback compacto: capó corto, parabrisas tendido, techo largo y portón casi vertical;
- todo lo que el guion menciona está en la carrocería: **las lamas del capó, la toma de techo, la toma lateral, la de la aleta trasera, el splitter, los canards** y el gran alerón con su placa lateral.

El mismo dibujo tiene tres modos (macizo, rayos X y trazo), y la cámara se acerca al morro, a la trasera o al techo según el capítulo. Así **el espectador reconoce siempre el mismo coche**, y cada sistema aparece en su sitio real.

### 2. Un mecanismo por idea
- **La potencia se evapora:** la barra de 500 CV pierde su extremo, que sube convertido en bruma de calor.
- **Un grado de más:** dos termómetros (batería híbrida y aceite del diferencial) cruzan el umbral, y la curva de potencia cae en escalón: el corte por software.
- **La guerra geométrica:** al abrir la parrilla sube la refrigeración y bajan las flechas de carga aerodinámica.
- **Rayos X:** un barrido de izquierda a derecha deja ver el motor, la caja, el radiador, la unidad híbrida y el diferencial.
- **El radiador:**
  - en el coche de calle, vertical y con el aire de frente;
  - en el Rally1 se tumba con su arco de inclinación;
  - la piedra lo perfora (fuga de refrigerante y el depósito que se vacía);
  - tumbado, la piedra rebota de refilón, con la normal de la cara dibujada (es una reflexión calculada, no a ojo);
  - el centro de masas baja;
  - el aire caliente rebota contra el motor si el radiador está vertical, y sube limpio hacia el capó si está tumbado.
- **El capó:**
  - la alta presión estática (zona roja), el paracaídas que frena el coche y levanta el morro (el coche cabecea de verdad);
  - el **tubo de Venturi** con manómetros: la columna cae en la garganta, donde el aire va más rápido;
  - las lamas en sección: el aire rápido pasa por encima y succiona el caliente;
  - la «bomba extractora natural» con todo el recorrido del aire.
- **Híbrido:**
  - la batería y el motor eléctrico se calientan por fases (aceleración y frenada regenerativa);
  - el morro saturado (radiador, intercoolers y aceite de la caja);
  - la refrigeración viaja a la trasera;
  - **conductos de fibra de carbono** desde las tomas laterales hasta el intercambiador y el inversor;
  - la gráfica del umbral térmico, con y sin refrigeración, y el recorte de potencia.
- **Techo:**
  - el habitáculo presurizado (el polvo no entra por las juntas);
  - el conducto hacia los radiadores del diferencial y la transmisión;
  - **la turbulencia** con remolinos que se desprenden del suelo, de las ruedas y de la estela, frente al aire limpio del techo;
  - los discos del autoblocante, que se calientan por fricción y se enfrían con el aire del techo.
- **Frenos:**
  - el disco que llega a 800 °C;
  - la sección con el líquido que hierve;
  - **la vista en planta** de las tomas del parachoques y los conductos hasta los cubos;
  - **el disco ventilado abierto** con sus aletas curvas y el aire que sale centrífugo y se calienta;
  - el escudo de titanio y carbono que corta las ondas de calor antes de la pinza de aluminio-litio.
- **Cierre:**
  - la regla milimétrica bajo el coche;
  - el repaso de los cuatro elementos encendiéndose a la vez;
  - el coche con todas las líneas de corriente.

### 3. El vídeo de Drive, sin repetir
Saqué los cortes de plano de todo `videocentralita.mp4` y marqué los tramos que ya salían en las centralitas y en los neumáticos. Elegí siete distintos:

| Momento | Tramo | Original | Por qué |
|---|---|---|---|
| Al empezar | Ford Escort Cosworth (el del alerón) | 2:19 | Abre un vídeo de aerodinámica |
| Radiador | Peugeot 306 Maxi | 6:00 | «Esa configuración clásica está prohibida» |
| Capó | Ford Sierra Cosworth | 4:36 | «Aerodinámica y termodinámica se dan la mano» |
| Era híbrida | Ford Puma Rally1 | 1:51 | El único Rally1 del vídeo |
| Techo | Škoda clásico con chispas y humo | 2:57 | Ilustra el aire sucio de abajo |
| Frenos | Tramo nocturno con humo naranja | 4:56 | «Un infierno constante» |
| Al final | BMW entre humo naranja | 2:44 | El humo hace visible el aire: «el flujo de aire invisible» |

**Marca de agua «PALBO»:** solo uso el cuadro por encima de y = 958, así que la esquina inferior derecha no aparece nunca. Además, recorté cada tramo para que no entren cambios de plano ni personas cruzando delante.

**Sonido real:** en cada tramo suena el audio del propio vídeo. La música baja unos 10 dB y la voz no se toca.

### 4. Identidad
- **Tipografía y rejilla:** Red Hat Display y la rejilla de la serie (margen de 140 px). Texto a la izquierda y mecanismo a la derecha.
- **Colores con significado:**
  - **azul = aire frío**;
  - **naranja y rojo = calor y alta presión**;
  - **amarillo = datos, potencia y carga aerodinámica**;
  - **gris = aluminio y titanio**;
  - **marrón = polvo**.
- **El coche** lleva la franja roja, naranja y amarilla del logotipo, en lugar de una decoración inventada.

### 5. Música, distinta de las anteriores
En **Fa mayor a 76 BPM**:
- el motivo es una **«respiración»**: dos notas de piano que suben y una que baja, con aire entre ellas, como una corriente;
- cuerdas legato muy abiertas, pads aireados y una campana suave como reverberación térmica en las partes técnicas;
- **diseño sonoro sincronizado:** el radiador que se tumba, la piedra que perfora y la que rebota, el aire que acelera en el Venturi, la refrigeración que viaja a la trasera, el disco que llega a 800 °C, el aire centrífugo y el botón de suscribirse.

---

## Qué descarté

- **Cinco imágenes del zip:**
  - **la infografía oficial del Rally1** y **el esquema de flujo de Ford**: son gráficos de terceros, y los dibujé yo con los colores del canal;
  - **el CFD de un deportivo**: no es un coche de rally (sí uso el del coche de pruebas camuflado);
  - **las rejillas de la tienda online** con cotas en centímetros: es un accesorio comercial;
  - **el despiece técnico de la toma de techo**: es una lámina de catálogo.
- **Cifras inventadas:** solo aparecen las del guion (500 CV, 30 °C, +1 °C, 2022, 3,9 kWh y 800 °C). La caída de potencia, las temperaturas de la gráfica y la carga aerodinámica van sin números.
- **La fórmula de Bernoulli en pantalla:** era correcta, pero no la dice la voz. Un mensaje por plano.
- **El estallido de dibujo animado en el impacto de la piedra:** lo cambié por una onda de choque, más sobria.
- **Partículas de relleno:** cada punto en pantalla es algo: polvo, aire, gotas de refrigerante, remolinos o calor.

---

## Iteraciones

1. **Material:**
   - detección de cortes de plano en todo el vídeo de Drive;
   - tramos usados en los dos vídeos anteriores marcados;
   - revisión a 2 fotogramas por segundo de los candidatos.
2. **Guion y alineación:** 86 cláusulas.
3. **El coche, v0:** parecía una berlina (capó largo, techo bajo, alerón flotando). En la **v1** acorté el capó, subí el techo, puse el portón casi vertical, agrandé las ruedas, bajé la toma de techo y uní la placa del alerón al portón.
4. **Comprobación automática:** al montar, un nombre repetido (`CABIN`) y una curva de animación inexistente; los corregí y recorrí toda la línea de tiempo cada 0,37 s, sin errores.
5. **v0, dos fotogramas por plano (110).** Corregí:
   - los rótulos que se salían del cuadro (paneles de aluminio, fibra de carbono, tomas frontales, pinza, radiadores, aletas…);
   - los termómetros que se pisaban;
   - el radiador «grande» que atravesaba el capó;
   - el estallido de dibujo animado;
   - los manómetros cortados arriba;
   - el aire que escapaba por el capó cuando aún no debía;
   - el titular del morro que tapaba un rótulo;
   - la vista en planta del morro, que parecía una caja (ahora tiene aletas ensanchadas, splitter, capó y ruedas con banda);
   - frases que no eran del guion («pierdan eficacia», «protegen el tacto»).
6. **v1:** volví a revisar los planos corregidos. Al repasar el material vi que la foto de los alerones del i20 N no estaba en el montaje: la añadí en «cada milímetro de la carrocería».
7. **Render** a 60 fps por tramos de 60 s (con reintento), mezcla, hoja de contactos y revisión del máster.

## Tiempo total

Unas 2 horas y 45 minutos desde el encargo:
- 25 min de material y alineación;
- 50 min del coche, los componentes y los 56 planos;
- 15 min de revisión y correcciones;
- 10 min de música;
- 1 h 15 min de render y mezcla (el primer render se cortó por el límite de tiempo y se reanudó desde el tramo 3).

## Material de terceros

- **Fotografías:** las proporcionó el cliente (`imagenesvideo.zip`).
- **Vídeo de tramos:** el cliente lo dejó en su Google Drive (`videosevoheritage/videocentralita.mp4`). Su marca de agua queda fuera del encuadre.
- **Logotipo:** EVO HERITAGE, del cliente.
- **Locución:** la generó el cliente (ElevenLabs).
- **Fuente:** Red Hat Display, de Red Hat (SIL Open Font License).

## Nota posterior: bloques oscuros en el fondo negro

Al principio del vídeo, sobre el fondo negro liso, se veían cuadrados algo más oscuros. La causa
no es el render (que sale limpio, a CRF 10 en 4:4:4), sino el grano de película que se aplicaba en modo
overlay a todo el fotograma. Sobre #0B0C0E ese grano solo mueve ±1 nivel de código; el x264 a CRF 26
no puede conservarlo ni borrarlo limpiamente y lo agrupa en parches de 8×8 y 16×16 px. Se notaba
en los primeros minutos porque son sobre todo tipografía sobre fondo liso; luego las fotos y los clips lo tapan.

Probé tres soluciones en el mismo tramo:
- Subir `aq-mode` o bajar el CRF: los bloques siguen ahí y el archivo crece entre un 16 % y un 60 %.
- Grano más fuerte, de 2 px y renovado a 30 fps: los parches siguen apareciendo, y YouTube los empeoraría al recodificar.
- **Quitar el grano del fotograma final**: fondo liso, sin bloques y un archivo más pequeño.

Me quedo con la última. El vídeo ya entregado no se ha vuelto a renderizar; el cambio está en
`out/tmp/tail.js`, y los próximos vídeos se copian de esta carpeta.
