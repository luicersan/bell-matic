# Progreso

## Estado

- **Fases 0 y 1: terminadas.** Luis dio por buenos los dientes y las tolerancias. La etiqueta `base-juez-3` congela `datos/`, `juez/`, `tests/`, `tsconfig.json` y `vite.config.ts`. Las anteriores, `base-juez` y `base-juez-2`, siguen en su sitio como historia.
- **Fase 2: construida.** Están las nueve funciones de `SPEC.md`, más la esfera, las agujas, el anillo y la caja.
- **Fase 3 (revisión):** ver «Revisión», al final de «Fase 2». Luis probó el visor en su iPhone y pidió cambios: ver «Lo que pidió Luis tras probarlo».
- **El juez pasa entero:** 65 bien, 0 fallos, código 0. La etiqueta `base-juez-3`, aprobada por Luis el 30-12-2026, recoge la esfera y la caja nuevas; no cambia ninguna tolerancia. `npm run errores` se repitió ese día con la caja nueva, antes de la etiqueta: base limpia y 25 de 25 detectados en 512 s.
- **Todo está confirmado en `master`.** Los commits son locales.
- **Sin subir.** No hay repositorio remoto. Lo que falta está en «Pasos para publicar».

### Órdenes

| Orden | Para qué |
|---|---|
| `npm run dev` | Abrir el visor |
| `npm run build` | Generar el sitio en `dist/` |
| `npm run juez` | Juez completo, unos tres minutos |
| `npm run errores` | Comprobar que el juez detecta 25 errores provocados, unos nueve minutos |
| `npm test` | Pruebas de la simulación, los sólidos y el paquete |
| `npx tsx herramientas/choques.ts` | Choques con todo en reposo |
| `npx tsx herramientas/barridos.ts` | Choques mientras se mueven los mandos, la alarma, el calendario y el rotor |
| `npm run soluciones` | Combinaciones de dientes posibles |

No ejecutes `juez` y `errores` a la vez, ni toques código mientras corre `errores`: crea un momento `src/_error-de-prueba.ts`, con un fallo de tipos.

## Fase 2

Se hizo en este equipo, sin contenedor ni máquina virtual, con permiso de Luis y una copia de seguridad previa.

### Cómo está hecho

| Archivo | Qué hace |
|---|---|
| `src/simulacion.ts` | El calibre entero, sin navegador: rodaje, minutería, calendario, alarma, corona, botón y automático. El estado depende del tiempo y de los mandos |
| `src/mecanismos.ts` | Curvas de las levas, calculadas empujando contorno contra contorno: dedo y trinquete de fecha, estrella del día, corrector, trinquete y excéntrica del rotor |
| `src/modelo.ts` | Coloca las piezas según el estado |
| `src/paquete.ts` | Guarda la geometría ya calculada en `modelo.bin`, al compilar. El navegador no recorta la platina: abre en 1,2 s en este equipo, cuando antes tardaba unos 4 s |
| `src/esfera.ts` | La cara: esfera cepillada, rótulos, índices, escala, ventana, agujas y aro, desde `datos/exterior.json` |
| `src/caja.ts` | La caja: cuerpo con asas, bisel, cristal, fondo grabado, corona y botón, desde `datos/exterior.json` |
| `src/exterior.ts` | Rótulos de los discos, y une cara y caja con la simulación |
| `herramientas/letras.py` | Contornos de las letras de la esfera y del fondo, en mm. Los usa `genera-datos.py` |
| `src/aspecto.ts`, `materiales.ts`, `luz.ts`, `camara.ts` | Capas, aislamiento, despiece, certeza, metales y cámara |
| `src/recorridos.ts`, `ficha.ts`, `sonido.ts`, `main.ts` | Recorridos, fichas, timbre sintetizado e interfaz |

### Qué cambió en `datos/` antes de congelarlos

Ahora hay 128 referencias y 163 unidades. Ningún número de dientes cambió de valor. Al poner en marcha los mecanismos salieron piezas mal colocadas:

- **Cuatro ruedas separadas de la pieza que las sujeta**, porque giran por su cuenta: `RUEDA-DIA`, `TRINQUETE-DIA`, `INTERMEDIA-AJUSTE` e `INTERMEDIA-TREN-ALARMA`. Los dos conteos que tenían se movieron con ellas.
- **Palancas:** el origen de cada una está ahora en su eje de giro, y tiene sus posturas (corona en 1, 2 y 3; botón fuera, dentro y a fondo). Ángulos y recorridos son estimados: se eligieron para que cada una toque a la siguiente.
- **Palanca de desconexión (945805):** estaba girada. Bascula sobre su cabeza, y su punta sujeta el martillo.
- **Trinquete (381610):** atravesaba el rochete. Su brazo pasa ahora por debajo y solo el pico llega a los dientes, como en la foto jpm12.
- **Martillo, trinquete y corrector de fecha:** recolocados con las fotos y con el contacto que tienen que hacer.
- **Tija y eje del botón:** más cortos, para que quepan en la caja.
- **Nuevo `datos/exterior.json`:** medido en la foto `reloj-frontal.jpeg`. Las alturas, los colores y el perfil de la caja son estimados.

### Lo que el juez no ve

1. **Contactos declarados entre chapas finas.** Mide la penetración por el lado más corto. Si dos chapas de 0,15 mm se solapan de lleno, da menos de 0,1 mm y lo acepta. Así se coló el trinquete.
2. **Partes que se mueven dentro de una misma pieza**, como el remache de una palanca.
3. **Las posturas intermedias de los mandos.** Comprueba choques con la corona y el botón en cada posición, no mientras pasan de una a otra. Para eso está `barridos.ts`.
4. **La parte exterior.** De `exterior.json` solo mira que cada dato tenga certeza y fuente, no que se dibuje bien.
5. **Lo que se ve en pantalla.** Comprueba que cada pieza es visible en el modelo, no en la imagen del navegador.

### Límites conocidos

- **Las alturas son estimadas**, todas. El modelo es coherente, pero nadie ha medido las reales.
- **Un choque leve:** al dar cuerda a la alarma, la rueda intermedia entra hasta 0,05 mm en la rueda de alarma en dos posturas de paso (el límite entre dientes es 0,03). No se nota a la vista.
- **Muelles:** la espiral respira y el muelle de alarma se enrolla, pero los muelles de lámina están rígidos.
- **El vaivén del rotor en la muñeca** (110° cada 2,6 s, sin descanso) es estimado. Llena el muelle en unos once minutos; en una muñeca real se tarda mucho más. El panel lo dice.
- **Sonido:** los cuatro tonos y la cadencia están medidos en el vídeo 3. Su reparto y su caída son inventados. El tictac imita una grabación de Luis (ver «Segunda ronda»). Falta que Luis los escuche.
- **iPhone:** Luis lo abrió en el suyo antes de rehacer la esfera y la interfaz. No dijo nada de la fluidez. El 30-12-2026 vio en él la caja nueva y solo pidió cambiar tres textos. No dijo nada de la fluidez ni del sonido. Lo demás se ha probado en Chrome, con el tamaño y el toque de un iPhone 17, no en Safari.
- **Segundero:** apagado de entrada y rotulado como inventado, porque al reloj de Luis le falta.

### Revisión

La hizo un agente que no había participado. Su informe está en `REVISION.md`, sin más retoques que quitar dos datos personales y actualizar el identificador de un commit: describe el visor antes de estas correcciones.

| Hallazgo | Qué se hizo |
|---|---|
| G1. La platina tapaba la alarma y la corona | **Corregido.** `src/vaciado.ts` abre hacia la esfera los huecos de lo que se monta por ese lado. Comparado con la foto jpm22. La platina conserva el 69 % de su material |
| G2. El juez no prueba la corona ni el automático | **Corregido** en `base-juez-2`: bloques «Corona y botón» y «Automático» |
| G3. El día no se podía corregir como dice la guía | **Corregido.** Al atrasar las agujas, los discos ya no retroceden. Ir y venir entre las 21:30 y la 1:15 adelanta el día cada vez, y también la fecha. Con prueba |
| G4. No se decía que las formas son estimadas | **Corregido.** Las fichas muestran forma y orientación con su certeza, la vista de certeza separa «Posición» y «Forma», y el pie ya no promete fidelidad |
| M1. Rueda de sierra lisa | **Corregido.** Tiene sus 100 dientes, que siguen siendo estimados |
| M2. Metales distintos de las fotos | **Corregido.** El metal es ahora un dato de cada pieza, con su certeza, y sale en la ficha |
| M3 y M4. Frases erróneas | **Corregidas.** Los números de dientes de los recorridos salen de `datos/` |
| M5. La corona gastaba la alarma en silencio | **Corregido**, con prueba |
| M6. La alarma pasaba sin verse a × 60 y × 600 | **Corregido.** El reloj frena a velocidad real mientras suena, lo dice, y luego recupera su ritmo |
| M7. Caja sin asas y botón tapado | **Corregido**, leído a ojo en la foto frontal |
| M8. Recorridos sin sonido ni pausa, y con efectos | **Corregido.** Tienen los dos controles y usan su propio reloj: al salir, el del usuario sigue como estaba |
| M9. iPhone apaisado | **Corregido** en Chrome, sin probar en un teléfono |
| M10. Agujeros del juez | **En parte.** Al compilar se comprueba que `modelo.bin` es la geometría juzgada. En `base-juez-2`, el juez mira también la orientación y la visibilidad, y vigila `tests/` y `vite.config.ts`. Quedan `package.json`, la imagen del navegador y los paneles |
| M11. Automático estimado | **Corregido.** La carga sale de los dientes: ver «Segunda etiqueta» |
| M12. Datos personales | **Corregido** en lo que se publica. Si se publicara el repositorio: ver «Segunda etiqueta» |

De los leves, corregidos: vueltas del muelle real sacadas de los dientes, aviso de que el tictac es inventado, hora que ya no se anuncia cada segundo, «A fondo» como botón aparte y giro de la cámara con las flechas.

Leves sin corregir: grabados del rotor y del puente del volante, pitón sin dibujar, número vecino que asoma en la ventana de fecha al inclinar el reloj y valores sueltos en `src/sonido.ts`.

### Segunda etiqueta, `base-juez-2`

Cuatro cambios en lo congelado, aprobados por Luis:

1. **Nombre.** Fuera de `datos/` y, por tanto, de la web. También estaba en `exterior.json`.
2. **Lo que quedó en el código, a `datos/`.** El metal de cada pieza: medido en 18 por su color en las fotos (en tercera y segundos, solo la rueda) y estimado en casi todas las demás. Las asas de la caja, los biseles, las estrías y los detalles de la esfera están en `exterior.json`. Las formas y las posiciones de las piezas no cambian.
3. **Carga del rotor.** Desaparece el dato 0,0033. Una vuelta del rochete enrolla lo que el barrilete suelta en una de las suyas, así que la carga sale de los dientes: 6 vueltas para 42 h, y 0,0030 por vuelta del rotor. Las 8 vueltas de la guía no lo contradicen: son con el muelle suelto del todo, y un reloj parado conserva parte. Usar 8 para las 42 h habría creado o perdido vueltas. **El llenado apenas se alarga**, de 9,6 a 10,6 minutos: es rápido porque el vaivén no descansa, no por la carga de cada vuelta.
4. **Juez.** Bloques nuevos «Corona y botón» y «Automático», choques con los mandos y con el rotor, orientación, visibilidad y certeza de `exterior.json`. Vigila también `tests/` y `vite.config.ts`. Hay ocho errores provocados más. No se tocó ninguna tolerancia anterior; hay dos nuevas, `orientacion` y `mandos`.

Para publicar el repositorio, ver «Preparado para hacerse público».

### Lo que pidió Luis tras probarlo (30-12-2026)

**Esfera.** Se enderezó `reloj-frontal.jpeg` con una homografía (error medio 1 px, 33,5 px/mm) y se midió otra vez. Lo que estaba mal y cómo está ahora:

| Qué | Antes | Ahora |
|---|---|---|
| Letras | Helvetica del sistema | Contornos propios calcados de la foto: SEIKO de remates cuadrados y en relieve, BELL-MATIC cursiva ancha, 17 JEWELS fina y espaciada, JAPAN 4006 -7080T en arco |
| Emblemas | No estaban | El de debajo de «17 JEWELS». El pequeño entre las 12 y la 1 era suciedad: Luis lo comprobó en su reloj y se quitó |
| Índices | Bloques lisos de 1,0 mm | Dos carriles, barra central y hueco con pasta en la punta; 1,13 mm, y 1,77 el de las 12 |
| Textura | Color liso | Cepillado de las 12 a las 6. Como en los vídeos 1 y 2, pasa de casi negra a plateada al inclinarla |
| Aro oscuro | 60 marcas de minutos | 72 marcas, una cada 5°: es la escala de la alarma, diez minutos por marca y media hora las gruesas |
| Aro de la alarma | 180 estrías finas | 120 ± 2 dientes anchos, de moneda, y la marca roja encastrada con su triángulo |
| Agujas | Planas; la de horas medía 1,1 mm de ancho | Dos vertientes y ranura con pasta; 1,44 mm la de horas. Más altas: ya no rozan el marco |
| Ventana | Hueco recto con una barra | Embudo inclinado; la división es el borde del disco del día |

Son estimados los colores, las alturas, el relieve y la finura de las rayas. La foto no se usa como textura.

**Sonido.** Ningún navegador deja sonar una página hasta que alguien la toca, y además el visor arrancaba en silencio. Ahora el tictac empieza con el primer toque, sea donde sea. Hay un botón siempre visible, y si se silencia lo recuerda.

**Interfaz.** Rehecha: fondo gris claro, tinta negra, sin tarjetas, bordes ni dorados. El rojo queda para la alarma. La cabecera usa las letras de la esfera. Los apartados son un índice que se abre en su sitio y, en el teléfono, una fila de palabras al pie; lo elegido se distingue solo por la tinta. El reloj se aleja solo al abrir un panel, para que quepa entero.

### Segunda ronda de Luis (30-12-2026): caja, cristal y tictac

Con cuatro fotos nuevas y una grabación (ver `INVENTARIO.md`). La interfaz le gusta: solo se han tocado textos. Tras ver la caja en su iPhone pidió acortar las notas de «Marcha» y «Vista» y quitar la del sonido en «Mandos». Que el timbre y el tictac son sintetizados lo dice el `README.md`.

| Qué | Cómo está ahora |
|---|---|
| Cuerpo | Cada costado tiene dos caras separadas por una arista que llega a la punta de las asas. Las asas caen hacia el fondo. Antes era una silueta plana extruida |
| Bisel y cristal | Aro escalonado y cristal con canto vertical y cúpula. Solo suma reflejos: no tapa la esfera ni obliga a dibujar la escena dos veces. No deforma lo que hay detrás, y el de verdad sí lo hace un poco en el borde |
| Fondo | Aro con seis muescas, escalón, círculos y rótulos en hueco. **Sin el número de serie**, que es de un reloj concreto, y sin la última cifra de «4006-700?», que está gastada |
| Corona | Unas 24 estrías anchas y tapa abombada. Sale y gira con la tija |
| Botón de las 2 | Tapa, ranura, cuello y anillo. Se mueve con el mando: fuera, dentro y a fondo |
| Tictac | Chasquido de 8 a 14 kHz con un roce 16 ms antes y un golpe de cada dos más flojo, como en la grabación. El pico queda unas nueve veces por debajo del anterior |

**Cómo se midió.** Contorno: foto frontal enderezada. Fondo: foto trasera enderezada con las seis muescas (error máximo 3,5 px). Alturas: fotos de los costados, corregidas con la inclinación y comparadas con capturas del modelo; margen de medio milímetro. Grueso total: unos 13,3 mm; un anuncio de una referencia hermana da unos 13.

**Cristal original.** No hay fuente de esta referencia. Luis dice que el suyo es acrílico, y así se anuncian la 4006-7002 y la 4006-7012: consta como «deducido».

**No salió bien a la primera:** dar un volumen fijo al tictac con fases al azar, que lo hacía sonar hasta 15 dB distinto en cada carga. Ahora las fases son fijas.

**Para comparar otra vez:** `npx tsx trabajo/fase3/banco-foto.ts` dibuja la caja desde los ángulos de las fotos, y `trabajo/fase3/hoja.py` las pone al lado (`trabajo/` no está en git).

## Preparado para hacerse público (30-12-2026)

Luis quiere publicar el repositorio y ha aprobado estos cambios. **Todavía no se ha subido nada.**

- **Historial reescrito en local, dos veces.** Primero se quitaron de `INVENTARIO.md` las cifras del número de serie, salvo las dos primeras, y de `REVISION.md` la mención a un programa del equipo. Después se quitaron esas dos. Los commits conservan fecha, autor y mensaje, pero tienen otros identificadores. Las etiquetas `base-juez` y `base-juez-2` apuntan a los nuevos.
- **Copias de antes de cada reescritura** en `trabajo/copia-antes-de-publicar/`, que no está en git. No deben subirse.
- **`README.md`**, con aviso de que no hay relación con Seiko, y **`LICENSE`** MIT para el código.
- **`public/licencias.txt`** lleva a la web los textos de licencia de three.js, three-mesh-bvh y clipper2-ts. Hay que rehacerlo si se actualiza alguna.
- **`.github/workflows/web.yml`** pasa las pruebas, compila y publica en GitHub Pages con cada subida a `master`. Usa Node 24; en este equipo hay Node 18. No se ha ejecutado nunca en GitHub. No pasa el juez, que necesita Chrome y tarda unos tres minutos.
- **El correo de los commits** se verá: a Luis no le importa.

### Pasos para publicar

Falta el permiso de Luis para subir. Después:

1. Crear el repositorio público, sin archivos iniciales.
2. Subir solo `master` y las tres etiquetas `base-juez…`. Nunca `git push --mirror`.
3. Activar Pages con origen «GitHub Actions». La primera ejecución fallará si aún no estaba activado: basta con repetirla.
4. Abrir la web publicada, también en el iPhone, y poner su dirección en el `README.md`.

**No bloquea:** `npm audit` da tres avisos, dos de ellos críticos, en Vitest y en dos dependencias suyas. Solo se usan para las pruebas: en lo que llega a la web no hay ninguno. El arreglo que propone `npm audit fix --force` baja Vitest a la versión 2; no se ha aplicado.

## Repositorio

El contenido de `bell-matic-3d/` se subió a la raíz, donde estaba `.git`. Se quitaron `SPEC.md` y `fuentes-4006a.md` de la raíz tras comprobar que eran idénticos, byte a byte, a los de la subcarpeta. Fotos y vídeos están en `referencias/`, con nombres nuevos (equivalencias en `INVENTARIO.md`).

`trabajo/` no está en git: 85 MB con las dos guías, las fotos de los tres blogs, fotogramas, audio y `medicion/`. Para repetir las mediciones: Python con `opencv-python-headless`, `numpy`, `scipy`, `pillow` y `pymupdf`. Los scripts están en `herramientas/medicion/` y leen las fotos de `trabajo/`. No hay ffmpeg en el sistema; se usó el de `imageio-ffmpeg`.

## Diferencias entre 17 y 27 rubíes

Confirmado en la hoja de 17 rubíes: solo tres piezas van en negrita y con foto propia. La cuenta de rubíes cuadra.

| Pieza | Qué cambia | Certeza |
|---|---|---|
| Puente 112805 → 112806 | Pierde 4 rubíes superiores: barrilete, tercera, segundos y árbol del barrilete de alarma. Los sustituyen casquillos o agujeros metálicos | Documentado (listas); el metal se ve en las fotos |
| Platina 195805 → 195806 | Pierde 6 rubíes que solo aliviaban el roce del disco de fecha | Deducido: 27 − 17 − 4 = 6; un comentario del blog 4006-7021 también dice 6, y 3 se ven en una foto |
| Rotor 500805 → 500808 | Grabado «17 JEWELS». Misma silueta a simple vista; peso desconocido | Medido a simple vista |

Los 17: centro 2, tercera 1, escape 2, áncora 2, rueda de transmisión 2, antichoque 4, paletas 2, elipse 1 y palanca de trinquete 1.

Matiz a `FUENTES.md`: el aro de alarma también cambia de referencia (8608998 → 8608991), pero depende de la esfera, no de los rubíes.

## Preguntas abiertas de SPEC.md

| Pregunta | Respuesta | Certeza |
|---|---|---|
| ¿Diferencias de las tres piezas? | Tabla anterior | Documentado y deducido |
| ¿Secciones con alturas? | **No.** Hay secciones parciales sin cotas (figs. 2 y 3, viñetas de las págs. 13, 16 y 17) y cinco siluetas de perfil a tamaño natural en el catálogo: centro, tercera, segundos, escape y rueda de alarma. Única cota: 0,25 mm (arandela de esfera, igual al muelle del tirete) | Documentado |
| ¿52° o 58,4°? | **58,4°.** Lo dan Ranfft y la lista de WatchGuy; otra web dice 58,5°. Nadie da 52° para el 4006A; en WatchGuy es el valor de otro calibre, el 4205C. Pueden copiarse entre sí | Documentado, sin fuente de Seiko |
| ¿Sonido del vídeo o sintetizado? | **Sintetizar**, ajustado al vídeo 3. El original está comprimido, y `CLAUDE.md` reserva `referencias/` para medir y comparar. El tictac no está grabado | Decidido por Luis |

El botón de las 2, según la guía (págs. 3-6):

- **Dentro (1.ª posición):** el martillo queda bloqueado, y la corona da cuerda a la alarma.
- **Fuera (2.ª posición):** alarma armada; la corona **no** puede dar cuerda.
- **Apretar a fondo:** adelanta la fecha.

Otros datos: la fecha salta hacia medianoche y el día hacia la 1:00, no a la vez. El día se corrige moviendo las agujas entre las 21:30 y la 1:00. La guía pide una amplitud mínima de 180°. Muelle real 0,950 × 10,500 × 0,120 × 400 mm: aparece en Ranfft, sin otra fuente.

## Fase 1: datos

**`datos/` no se edita a mano.** Sale de `herramientas/genera-datos.py`, que se ejecuta desde la raíz y reproduce los archivos byte a byte. Se niega a escribir si existe alguna etiqueta `base-juez…`, salvo con `--forzar`.

124 referencias, 159 unidades. Las piezas sin referencia Seiko llevan un nombre en mayúsculas (`PLATINA`, `CORONA-ALARMA`…).

### Dientes del tren de rodaje

| Rueda | Dientes | Piñón | Cómo se sabe |
|---|---|---|---|
| Barrilete | **70** | – | Medido en tres fotos |
| Centro | 75 | 10 | La rueda, deducida: única solución de la relación 60:1. El piñón, deducido con margen ±1 |
| Tercera | 64 | 8 | Medido en dos fotos, con un tramo tapado en cada una |
| Segundos | 88 | 10 | Deducidos |
| Escape | 15 | 8 | La rueda, medida; el piñón, deducido |

Si la tercera estuviera mal contada en ±4, también valdría 72/8 × 60/9 en centro, tercera y segundos.

**El barrilete pasó de 71 a 70.** El 71 venía del catálogo y de una sola foto oblicua. Con el centro sacado de la forma del borde, y no del reparto de los dientes, salen 69,96 (jpm16), 70,04 (jpm20) y 69,93 (blue18, de 17 rubíes). Si además se deja libre un descentrado por perspectiva, jpm16 mantiene 70,06, pero jpm20 sube a 71,55 y blue18 a 70,72. No se da peso a ese modelo porque en jpm20 exige un descentrado de 2,1°, contrario a su propio borde. Código: `herramientas/medicion/barrilete.py`. Coherencia: 70/10 da 6,00 vueltas en las 42 h de reserva.

### Tornillos, tubos y retenes

La lista de piezas no da cantidades. Las había puesto la primera parte de la fase 1 sin fuente, y varias estaban mal. Ahora salen del desmontaje de la guía (págs. 8-17):

| Referencia | Antes | Ahora |
|---|---|---|
| 022257, tornillo común | 9 | 8: puente de centro 2, muelle del tirete 1, muelle del corrector 1, muelle de la palanca de alarma 1, platina de calendario 3 |
| 022266, tornillo del retén | 3 | 2 |
| 952805, retén del anillo | 3 | 2; los dos se ven en jpm18 |
| 022250, sujeción de transmisión | 1 | 2 |
| 023155, tubo | 5 | 4 |

16 unidades no tenían posición. Con los datos congelados, el juez no habría podido aprobar nunca. Las nuevas se midieron en jpm25, ajustada con tres ejes conocidos (residuo máximo 0,05 mm) y contrastada con jpm24. Solo queda estimado el segundo tornillo de 022250, que no se ve en ninguna foto.

`sujeta` lleva ahora una entrada por posición, en el mismo orden.

Cada tornillo, tubo y rubí tiene su altura; cuando varía entre unidades, `altura` lleva un par por unidad. El juez las comprueba como las demás.

### La escena quieta (29-12-2026, por la tarde)

Así estaba antes de la fase 2. Lo que cambió después está en «Fase 2».

Están dibujadas las 124 referencias (159 unidades). Se mueven el rodaje, el áncora y el volante; lo demás está quieto. **0 choques** en una hora completa.

Cómo se construye:

- `src/formas.ts` convierte los `cuerpos` de `datos/` en regiones planas con altura; `src/solido.ts` las une en sólidos cerrados. Los recortes los hace `clipper2-ts` (licencia BSL-1.0).
- `src/vaciado.ts` quita a la platina y a los puentes el sitio de cada pieza, con 0,08 mm de holgura a los lados y 0,03 mm arriba y abajo. Rubíes, tubos y monturas antichoque van a presión, sin holgura.
- `npx tsx herramientas/choques.ts [referencia]` lista los choques de la escena quieta en unos 7 s. Es la herramienta para ajustar alturas. Sustituye a `planta.py`, que solo miraba formas simplificadas.

La primera prueba dio 30 choques. Los cambios importantes en `datos/`, todos estimados salvo indicación:

| Qué | Cambio | Motivo |
|---|---|---|
| Tornillos | Tienen forma: cabeza y largo del catálogo, caña y altura de cabeza medidas en su silueta (±0,05 mm) | Antes no tenían forma ni altura |
| Tubos y rubíes | Tienen forma y altura por unidad | Ídem |
| Tija, rueda deslizante y piñón de remontuar | Eje a 3,5 mm en vez de 3,4 | El piñón tocaba el muelle de la palanca de ajuste |
| Muelle de alarma | De 2,55–3,50 a 3,05–3,95 mm, con un reborde en la platina | Lo atravesaba el tornillo del muelle de desconexión |
| Rochete | De 5,40–5,60 a 5,38–5,56 mm | Lo tocaba un tornillo del portarrodamiento |
| Portarrodamiento | De 6,26–6,36 a 6,14–6,24 mm | Sus tornillos llegaban al rotor |
| Rueda de sierra y palanca de trinquete | Separadas en altura: 5,80–5,88 y 5,89–5,98 mm | Los brazos de la palanca cruzan sobre la rueda |
| Antichoque | Rubíes a 2,86–3,10 y 5,60–5,86 mm | La altura total del eje, 2,74 mm, sale del catálogo |
| 839805 | Se atornilla al armazón, no al puente de abajo | Debajo está el rochete: el tornillo lo atravesaría |
| Trinquete y palanca de trinquete | Colocados por su tornillo y por la excéntrica del rotor | Antes tenían una forma provisional |
| Muelle sonoro | 0,36 mm hacia dentro, en su margen de ±0,4 | Tocaba un retén del anillo |
| Tornillo de calendario junto a las 8 | 0,16 mm, en su margen de ±0,3 | Rozaba la 954805 |
| Trinquete de fecha | Dentro del disco de fecha, con la punta en su borde | Estaba encima del disco |

**Escape.** El contorno del áncora del catálogo encaja con la rueda de escape. Con el áncora oscilando 7,5° a cada lado, las paletas penetran como mucho 0,014 mm en los dientes. Si el áncora estuviera quieta, el escape chocaría; por eso oscila, y el volante con ella. La amplitud del volante (270°) es estimada. La elipse necesita una muesca en el áncora que el catálogo no deja ver: es dibujada.

Lo que **no** es fiel todavía:

- El pitón no está dibujado, y la espiral gira entera con el volante en vez de respirar.
- La rueda de corona y la intermedia de alarma no tienen dibujado su remache.
- El cerrojo de alarma (942805) lleva un agujero añadido para el tubo de un tornillo. El catálogo muestra ahí uno de 1,5 mm, pero a 0,67 mm: su colocación tiene ese error.
- Los contornos son los del catálogo, con su borde irregular (±0,1 mm).
- El sitio tarda unos 4 s en construir la geometría al abrirse, en este equipo. En un iPhone, sin medir.

### Conteos débiles

Siguen como «estimado». Ninguno altera la hora, la fecha ni la hora de la alarma:

- 957805 (16 ± 1), 281805 (20 ± 1), 283805 (22 ± 1) y 803805 (15 ± 1): solo catálogo.
- 934805 (34 ± 2): un arco en una foto; el catálogo da 32.
- 254805, piñón (11 ± 1): 11 claros en jpm10; en jpm22 solo se ve un arco, que no distingue 11 de 12.
- 282805 (14), CONEXION-ALARMA (32) y la rueda de sierra de 505690 (100): no se cuentan en ninguna imagen.

934805 y el piñón de 254805 sí influyen en cuántos golpes da el martillo por vuelta del muelle de alarma. La cadencia se toma del vídeo 3.

## Prueba de medición

Métodos: **A**, periodicidad del borde desenrollado (FFT); **B**, detección diente a diente; **C**, vueltas de fase; y revisión a ojo de las tiras. Código: `herramientas/medicion/dientes.py`.

| Rueda | A | B | C | A ojo | Resultado |
|---|---|---|---|---|---|
| Intermedia de ajuste de alarma 954805, macro (27) | 54 | 54, con 10 pasos irregulares | 53-55 | 54 | **54 ± 0** |
| Íd., catálogo | 54 | 54 | 54 | 54 | |
| Rochete 285690, macro 1 (27) | 51 | 51 | 51 | 51 | **51**, con discrepancia sin explicar |
| Íd., macro 2 (27) | 51 | 50 | 51 | 51 | |
| Íd., movimiento de 17, 2 fotos | 53 | 44-48 | 51-54 | 51 | |
| Íd., catálogo | **53** | **53** | **53** | **53** | |
| Segundos 241805, macro 1 (27) | 88 | 85 | 87-89 | 88 | **88 ± 1** medido; **88** deducido |
| Íd., macro 2 (27) | 89 | 80 | 89-90 | 88-89 | |
| Íd., catálogo | 65 | 56 | – | – | No vale |

De la rueda de segundos, el conteo a ojo sale del paso medio entre dientes, porque hay tramos sin contraste. Una tercera foto del rochete de 17 (A 52, B 43, C 50-53) se descartó por falta de resolución.

Deducción del 88: el escape tiene 15 dientes (contados), así que 19.800 / (2 × 15 × 60) = 11 vueltas por minuto. Segundos/piñón debe ser 11, y 88/8 es la única opción dentro del margen. Falta contar las 8 alas.

Fuera de la prueba, provisionales: rueda de horas 36, tercera 64 (tiene un tramo tapado), barrilete 71 ± 1 (unos 13 dientes interpolados; en la fase 1 se corrigió a 70).

Lo aprendido:

1. Con la rueda entera, cenital y más de 20 px por diente, el error es 0. Tapada u oblicua, ±1 o ±2.
2. Los métodos automáticos fallan con perspectiva y sin avisar. Hay que mirar siempre la tira.
3. Las fotos de catálogo engañan con dientes finos: la trama de imprenta crea dientes falsos (65 en vez de 88).
4. El rochete del catálogo tiene 53 dientes nítidos y el real 51. Puede ser una pieza de otra época o un retoque; no se sabe. **Regla propuesta: ningún conteo es «medido» sin dos fotos de movimientos reales, o una foto y una ecuación.**

Escala: el catálogo rotula los tornillos «2/1», y el resto sale a tamaño natural. Comparado con las macros (platina = 31,2 mm, supuesto), cinco ruedas difieren entre un 1 y un 4 %.

| Rueda | Catálogo | Macro |
|---|---|---|
| 954805 | 11,2 mm | 11,1 mm |
| Rochete | 9,5 mm | 9,4 mm |
| Segundos | 7,7 mm | 7,5 mm |
| Tercera | 7,3 mm | 7,0 mm |
| Barrilete | 12,9 mm | 13,1 mm |

## Decisiones de Luis (29-12-2026)

1. Se aceptan alturas estimadas.
2. La certeza va por dato (dientes, planta, altura), no por pieza.
3. El sonido se sintetiza a partir de lo medido en el vídeo 3.

Ya están en `SPEC.md`.

## Decisiones tomadas sin Luis (29-12-2026, por la tarde)

Pidió avanzar en su ausencia. Puede revertir cualquiera antes de crear la etiqueta.

1. **Regla de los dientes, adoptada:** «medido» exige dos fotos de movimientos reales, o una foto y un cálculo. El juez lo comprueba.
2. **Barrilete, 70 dientes.** El módulo pasa de 0,1763 a 0,1785 mm; los ejes no se mueven.
3. **Piñón de 505690:** de «medido» a «deducido». Solo se contó en el catálogo; lo apoya la distancia al rochete.
4. **Cabeza del diente dibujado:** de 1,00 a 0,95 módulos. Con 70 dientes, el barrilete rozaba el piñón de centro 0,030 mm, el límite exacto. Es un valor estimado del dibujo. No se tocó ninguna tolerancia.
5. **Perfil del escape y fracción de impulso:** estaban sueltos en el código; ahora están en `datos/calibre.json`, como estimados.
6. **Límites:** 31,2 × 7,15 mm no incluye esfera, agujas, anillo visible, tija, botón ni retenes.
7. **Generador y scripts de medición a git**, en `herramientas/`. Estaban solo en `trabajo/`.
8. **El juez ya no usa código del visor.** Leía los datos y calculaba las relaciones con `src/datos.ts` y `src/tren.ts`: un cambio en el visor podía cambiar el veredicto. Ahora tiene su propio `juez/calculo.ts` y comprueba que el visor recibe `datos/` sin retocar. También vigila `tsconfig.json`.
9. **Tamaño en planta:** comprobación nueva. Antes, una pieza en miniatura habría aprobado. No cubre las piezas de eje horizontal.
10. **Cantidades y posiciones de tornillos corregidas** (tabla de arriba). El juez exige una posición por unidad y una fuente para cada cantidad.
11. **La etiqueta `base-juez` no se crea**, porque congela los datos y `PROMPTS.md` pide aprobación. Tampoco se empieza la fase 2: exige un entorno aislado que solo Luis puede preparar.

12. **Cambios en el juez al dibujar todas las piezas.** Ninguna tolerancia ha subido.
    - Nueva comprobación: la platina y los puentes conservan al menos el 60 % de su material. Como se vacían solos, una pieza mal puesta no choca con ellos: les abre un hueco.
    - Decide si un punto está dentro de una pieza con tres rayos, por mayoría. Con uno, a veces se colaba por la arista entre dos triángulos y daba choques falsos.
    - Reparte los puntos de prueba por superficie, cada 0,2 mm como antes.
    - La hora de choques se reparte entre procesos: con 159 piezas tardaba 115 s y ahora unos 30 s, con los mismos 240 instantes.

## Pendiente de Luis

1. Dar permiso para crear el repositorio, subirlo y publicar la web.
2. Decir si en su iPhone va fluido.
3. Escuchar el timbre y el tictac, y compararlos con su reloj.

## Intentado sin éxito

- Compilar con el servidor de `dist/` abierto: a veces Windows no deja reemplazar `modelo.bin` (error EPERM) y `dist/` queda a medias. Se arregla parando el servidor, compilando y abriéndolo otra vez.
- Tictac en los vídeos 1 y 2: no aparece.
- Dientes de la rueda de centro: tapada en las macros e ilegible en el catálogo.
- Dientes publicados de este calibre: ninguno encontrado.
- Contar el barrilete buscando a la vez el centro y los dientes, o detectando el borde automáticamente en jpm20 y blue18: el borde sale con ±2 a 7 px de error y el número no vale.
- Barrilete en jpm14: el arco visible es corto (coherencia 0,15).
- Calcular en pantalla cada muelle de lámina doblándose: descartado, no hay medida de cuánto ceden.
- Colocar las piezas de forma absoluta en cada fotograma: ocultaba al juez una pieza movida a propósito. Ahora se mueven respecto a donde están.
