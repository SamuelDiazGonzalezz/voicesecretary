# El nuevo arma de Carlos Sainz para el Dakar 2027: el Ford Raptor T1+

Documental 16:9, 1920 × 1080 a 25 fps, 9:46. Todo es código: un trazador de rayos propio para el 3D, Canvas 2D para la composición y los rótulos, y síntesis propia para la música y los sonidos. No hay modelos de generación de imagen, vídeo ni audio, ni motores 3D de terceros.

## Cosas que conviene saber

- **El coche en 3D no lleva dorsal**, como pediste. En las tomas reales se ven los suyos. Cuando la voz dice un dorsal, el rótulo pone solo el nombre.
- **El largo es el que dice la voz, 459 centímetros.** Tu plano pone 4.820 milímetros. Si el bueno es el del plano, habría que cambiar el audio.
- **La voz habla de radiadores frontales.** En las fotos, el radiador grande con sus cuatro ventiladores va detrás, y así está dibujado. Ningún rótulo dice dónde va.
- **El vídeo de Drive no traía marca de agua** abajo a la derecha. Algunas tomas llevaban un aviso legal en la parte baja y se quitó encuadrando por dentro, sin borrones ni parches.
- **El vídeo es material oficial de Ford y las fotografías son de prensa.** Podrían reclamar el vídeo. Cada toma se cambia por separado en `src/tramos.js`.
- **El sonido del vídeo oficial no se usa**, porque lleva encima su propia locución y su música. El V8, la arena y el viento que se oyen están sintetizados para cada toma.
- **Las únicas cifras en pantalla son las del guion.** Las curvas de potencia y de par llevan escrito «Curvas esquemáticas»: solo son exactos los puntos que da la voz.
- **25 fotogramas por segundo**, los mismos del vídeo de Drive. Cada fotograma suyo es uno del montaje y va siempre a su velocidad.

## Qué se decidió y por qué

### Imagen

- **Un trazador de rayos propio** (C++ e ISPC sobre Embree): sombras suaves, reflejos reales, cristal, desenfoque óptico y de movimiento, y cortes limpios por cualquier plano.
- **El coche sale del plano y de las fotos.** La carrocería se ajustó vista a vista hasta que la silueta coincidió. Donde el plano y las fotos no dicen lo mismo, mandan las fotos: las aletas delanteras ponen RAPTOR, no hay retrovisores y tampoco faldillas detrás de las ruedas.
- **La decoración está dibujada por código**, medida sobre las fotos: el toro y el sol, las bandas blancas, la franja roja del parabrisas y cada patrocinador en su sitio. Las letras FORD y RAPTOR del morro se copiaron de los primeros planos.
- **Cuatro estudios.** Grafito para lo que ocurre por dentro, claro para las piezas sueltas, arena para el terreno y azul para tres momentos concretos. Los colores salen de la decoración: azul, blanco y rojo.
- **La pieza se enciende en azul cuando la voz la nombra.** No hace falta buscarla.
- **Las caras cortadas van pintadas de azul**, como en los motores seccionados de exposición. Son grises cuando la pieza ya es azul.
- **Una sola transición con carácter:** las bandas de la decoración cruzan la pantalla y dejan al otro lado el capítulo siguiente. Solo se usa en los cambios de capítulo.
- **La entrada:** el logotipo metálico y, debajo, el título en dos líneas centradas, que se descubre de una pasada al ritmo de la voz. Detrás, el coche de frente casi a oscuras. El cierre vuelve a esa misma imagen cuando la voz pide la suscripción.
- **Un mensaje por plano.** Las listas se suman: cada línea se queda en pantalla al entrar la siguiente, así da tiempo a leerlas.

### Ingeniería

Lo que se mueve se calcula; no está animado a ojo.

- **Chasis T45:** los tubos se cortan, encajan y se sueldan en su orden, con el arco recorriendo cada cordón. La cámara entra por un tubo cortado para enseñar la pared.
- **Cargas:** el chasis se calculó como estructura, con elementos finitos. El color de cada tubo es su tensión real en el aterrizaje, en el impacto lateral y en la torsión. La deformación está exagerada para que se vea.
- **Motor Coyote V8:** cuatro árboles, treinta y dos válvulas que siguen a sus levas y orden de encendido 1-5-4-8-6-3-7-2. Se ve por fuera, en cristal y en corte, con los cuatro tiempos y los cojinetes sobre su película de aceite.
- **Lo que el V8 no lleva:** el turbo, el intercooler, la válvula de descarga y la máquina eléctrica aparecen montados y se van según la voz los descarta.
- **Transmisión:** caja de seis marchas con sus engranajes dentados, el reenvío y los tres diferenciales. El autoblocante se abre para ver las rampas que empujan y los discos que se aprietan. Para compararlos, los tres giran a la vez, cada uno en su columna.
- **Suspensión:** la geometría de los dos triángulos se resuelve en cada fotograma, en las cuatro ruedas. El amortiguador FOX se ve por dentro, con el aceite que pasa por las láminas, el émbolo y el depósito con su nitrógeno.
- **Terreno:** en las piedras, en la arena, en la roca y en la duna, cada rueda sigue el suelo que pisa y el chasis se mueve lo que le toca.
- **Recorrido de 350 milímetros, altura, ancho, largo y ángulo de ataque:** medidos sobre la maqueta, con las cotas pegadas a ella.
- **Neumático y llanta:** el neumático se abre para ver la carcasa y la llanta de 17 pulgadas.
- **Depósito de 520 litros:** se llena de verdad y el centro de gravedad se señala entre los ejes.
- **Frenos Alcon:** la pinza se corta por los seis pistones. El líquido empuja, las pastillas muerden y el disco se pone al rojo mientras el aire lo atraviesa por dentro.
- **Aerodinámica:** las líneas de aire salen de un túnel de viento calculado alrededor de la forma del coche. El retrovisor y la cámara se comparan con la misma corriente.
- **Cinco reglajes:** los cinco amortiguadores pasan por la misma piedra. Cuando los equipos comparten datos, los cinco trazos acaban iguales.

### Vídeo real y sonido

- **84 tomas del vídeo oficial y 8 fotografías**, una cuarta parte del documental, repartidas de principio a fin detrás de la voz.
- **En las pausas de la voz se oye el coche.** El resto del tiempo su sonido queda muy por debajo.
- **Cada toma tiene su propio sonido**, calculado según lo que se ve: motor en carga o reteniendo, saltos con las ruedas en el aire, arena, piedras y viento. Cuando la voz da las revoluciones, el motor suena a esas revoluciones. De noche va al ralentí y se apaga.
- **La música es tranquila, sin percusión.** Nace del orden de encendido del V8 y cada capítulo la mueve como la pieza que se explica.
- **Cada efecto cae en el fotograma en que se mueve la pieza**, porque los tiempos salen del mismo código que la anima.
- **Los nombres solo acompañan a imágenes que ya vienen identificadas**: en el propio vídeo oficial, en el nombre del archivo o en la frase del guion.

## Qué se descartó

- **El plano 3D de «músculo constante».** Repetía el motor. Se cambió por la curva, que explica mejor la frase.
- **Una toma del vídeo con un texto grande encima**, porque chocaba con los rótulos.
- **Granos de arena alrededor de los frenos y un polvo hecho de motas sueltas.** Parecían partículas de relleno.
- **Una transición con las ondas del capó.** Distraía más que las bandas.
- **Escala en los ejes de las curvas:** habría supuesto inventar datos.
- **La imagen de referencia de otro autor** que venía en la carpeta: sirvió para orientarse y no sale en el vídeo.
