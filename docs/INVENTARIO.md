# Inventario de referencias

Fase 0, 28-12-2026; ampliado el 30-12-2026 con cuatro fotos y una grabación propias. «17» y «27» son la versión del calibre en rubíes.
Nitidez: **alta** = se cuentan dientes; **media** = se ven formas y posiciones; **baja** = solo contexto.

## 1. Material propio (`referencias/`)

Todo es exterior. **No hay ninguna imagen propia del movimiento.** `referencias/guia/` y `referencias/web/` están vacías.

| Archivo | Qué se ve | Versión | Ángulo | Nitidez | Para qué sirve |
|---|---|---|---|---|---|
| `propias/reloj-frontal.jpeg` (2268×4032) | Esfera, agujas, anillo de alarma, caja, corona y botón. Esfera «JAPAN 4006-7080T», «17 JEWELS» | 17 | Frontal, inclinado unos 15-20° y girado | Alta | Esfera, índices, agujas y colores. No para medir sin corregir la perspectiva |
| `propias/reloj-trasera.jpeg` (2268×4032) | Fondo roscado de seis muescas, corona y botón. «4006-700?», «WATERPROOF», «JAPAN J», número de serie (no se copia aquí) | 17 | Trasera, algo inclinada | Alta | Fondo y caja. Identificación del reloj |
| `propias/boton-fuera.jpeg` (2880×5120) | Botón de las 2 **fuera**, corona, bisel y cristal | 17 | Oblicuo, de cerca | Alta | Forma del botón, de la corona y del cristal |
| `propias/boton-dentro.jpeg` (2880×5120) | Lo mismo, con el botón **dentro** | 17 | Oblicuo, de cerca | Alta | Recorrido del botón |
| `propias/costado-9.jpeg` (2268×4032) | Costado de las 9 | 17 | Perfil, algo picado | Alta | Alturas de la caja, del bisel y del cristal |
| `propias/costado-3.jpeg` (2268×4032) | Costado de las 3, con corona y botón | 17 | Perfil, algo picado | Media | Alturas de la corona, del botón y de la arista |
| `trabajo/audio/audio-tick-reloj.mp4` | Grabación del tictac con el móvil pegado al reloj, 10,5 s | 17 | — | Muy baja: pico de −53 dBFS | Tictac. Solo asoma por encima de 8 kHz, a 5,50 golpes por segundo, que son las 19.800 alternancias por hora |
| `videos/video-1.mp4` | Esfera al sol, la mano la mueve | 17 | Oblicuo, móvil | Media, con reflejos | Brillo de la esfera y del anillo |
| `videos/video-2.mp4` | Esfera inclinándose: pasa de negro a plateado | 17 | Oblicuo, móvil | Media | Comportamiento del acabado metálico |
| `videos/video-3.mp4` | Se gira el anillo con la corona de las 3 a casi las 2, **salta la alarma** y se agota | 17 | Casi frontal | Media | **El más valioso:** sonido y secuencia real de la alarma |

Nombres originales: `reloj-frontal` = «WhatsApp Image… 16.54.13», `reloj-trasera` = «…(1)»; `video-1` = «WhatsApp Video… 16.54.13», `video-2` = «…(1)», `video-3` = «…(2)».

### Vídeos

| Vídeo | Duración | Fps | Imagen | Sonido |
|---|---|---|---|---|
| 1 | 6,40 s | 29,84 | 720×1280 | Inútil: ruido de fondo. No se detecta el tictac |
| 2 | 5,50 s | 30 | 720×1280 | Inútil: ruido de fondo. No se detecta el tictac |
| 3 | 13,50 s | 30 | 720×1280 | **Útil:** alarma completa, unos 39 dB por encima del ruido en la banda de 2,5-12 kHz |

Audio AAC a 62-64 kb/s, comprimido por WhatsApp. Fotogramas nítidos en `trabajo/fotogramas/` (`video-N-fNNN.jpg`, y `v3-tN.jpg` por segundo del vídeo 3).

Medido en el vídeo 3:

- Suena de 2,75 s a unos 11,8 s: **9,0 ± 0,3 s**.
- La cadencia baja de **59 a 32 golpes/s** (±2). El muelle se agota; nadie la para.
- Tonos dominantes: unos 2,0 kHz, de 4,4 a 5,1 kHz, 5,5 kHz y 10,7 kHz.

### Lo que revelan sobre el reloj

- **Le falta el segundero.** Se ve el eje central desnudo. El calibre lo lleva.
- **El disco del día está descentrado en la ventana**: «WED» sale cortado en la foto y en los vídeos.
- La referencia de caja acaba en una cifra borrada; parece 4006-7001 (sin confirmar).
- Fabricación probable: marzo de 1970 (deducido del número de serie, no confirmado).

## 2. Guía técnica y listas de piezas (`trabajo/guia/`)

| Archivo | Qué se ve | Versión | Nitidez | Para qué sirve |
|---|---|---|---|---|
| `plus9time-4006A.pdf`, págs. 1-6 | Funcionamiento y figuras 1-19 | Ambas | Alta (250 ppp) | Mecanismos, orden de fuerzas, posición relativa |
| Íd., págs. 7-17 | Desmontaje y montaje paso a paso | Ambas | Media; fotos pequeñas | Orden de capas, viñetas de perfil |
| Íd., págs. 18-19 | **Foto de cada pieza a tamaño natural**; tornillos a 2:1 | 27 | Media | Medidas en planta. Dientes: ver aviso |
| Íd., págs. 20-21 | Lista de piezas | 27 | Alta | Referencias |
| Íd., pág. 22 | Las tres piezas propias | 17 | Media | Única foto de catálogo de esas piezas |
| Íd., págs. 23-24 | Lista de piezas | 17 | Alta | Referencias |
| `emmywatch-4006A.pdf` | Lo mismo, peor escaneado | Ambas | Baja | Sustituido por el de Plus9Time |

**Aviso:** las fotos del catálogo valen para medir diámetros (1-4 % de desviación), pero no bastan para contar dientes. Ver `PROGRESO.md`.

## 3. Fotos de internet (`trabajo/web/`)

Descargadas de los enlaces de `FUENTES.md` solo para medir. No están en git.

### jpmoeller, 4006-7020, **27 rubíes**, unos 3.500 px (`jpm/`)

| Archivo | Qué se ve | Ángulo | Nitidez | Para qué sirve |
|---|---|---|---|---|
| `22-…0123` | **Lado calendario sin su platina**: alarma, minutería, corona | Cenital | Alta | Referencia principal de esa capa |
| `16-…0108`, `20-…0118` | **Tren de rodaje sin puente**, barrilete y muelle de alarma | Cenital | Alta | Referencia principal del rodaje |
| `12-…0104`, `30-…0135` | Lado puentes sin rotor: rochetes, volante, muelle sonoro | Cenital | Alta | Referencia principal de esa capa |
| `08-…0099`, `09-…0097`, `10-…0098` | Primeros planos de alarma, corrector y corona | Cenital | Alta | Palancas y dientes |
| `14-…0106`, `15-…0107` | Primeros planos de los dos barriletes y sus rubíes | Cenital | Alta | Rubíes que **no** lleva el de 17 |
| `24-…0133` | Platina del calendario: rueda de desbloqueo y rubíes | Cenital | Alta | Calendario; rubíes propios del 27 |
| `11-…0101` | Sin rotor, con el puente automático | Cenital | Alta | Carga automática |
| `04-…0072`, `31-…0136` | Movimiento en caja con rotor | Cenital | Alta | Rotor |
| `06-…0092`, `25-…0134` | Disco de fecha y su guarda | Cenital | Alta | Calendario |
| `07-…0094` | Lado calendario antes de limpiar | Cenital | Media | Repetida de `22` |
| `19-…5727` | Rueda de transmisión de la corona, con un diente roto | Oblicuo | Alta, poco fondo | Forma del diente |
| `23-…0129` | Dedo de fecha de perfil | Lateral | Media | Uno de los pocos perfiles |
| `26-…5730`, `28-…5733`, `29-…5734` | Dorso de la esfera; dentado del anillo de alarma | Oblicuo | Alta | Esfera y anillo |
| `03`, `05`, `17`, `18`, `32` | Exterior, esfera, caja, retenes del anillo | Cenital | Alta | Fase de caja y esfera |
| `01`, `02`, `13`, `21`, `27` | Cabeceras, cronocomparador, campana | – | – | Sin uso |

### Blue Bell, 4006-6029, **17 rubíes**, 800-1.200 px (`blue/`)

| Archivo | Qué se ve | Ángulo | Nitidez | Para qué sirve |
|---|---|---|---|---|
| `07-seiko-4006-movement` | Lado puentes sin rotor | Oblicuo | Media | Puente propio del 17 |
| `12-4006a-calendar`, `25-calendar-side` | Cuatro fases del lado calendario, cada una | Oblicuo | Media | Orden de capas; platina del 17 |
| `13-4006a-alarm-works` | Alarma y corona | Oblicuo | Media | Comprobar que coincide con el 27 |
| `14-4006a-mainsprings`, `19-4006a-assemble` | Platina con muelles; cuatro fases de montaje | Oblicuo | Media | Platina principal |
| `18-4006a-mainspring` | Barrilete abierto con su muelle | Oblicuo | Alta | Dientes del barrilete |
| `20-4006a-balance` | Volante y puente | Oblicuo | Alta | Volante |
| `26-…unlocking-wheel`, `27-…date-finger` | Rueda de desbloqueo, calendario | Oblicuo | Alta | Calendario del 17 |
| `32`, `33`, `06` | En caja, con y sin rotor | Cenital | Media | Rotor «17 JEWELS» |
| `08`, `28`, `31` | Corona, botón y tija; aguja horaria | Oblicuo | Alta | Corona y agujas |
| `10`, `22`, `23`, `37` | Perfiles de caja y del anillo | Lateral | Media | Altura aproximada del exterior |
| Resto | Exterior, óxido, caja azul (otro modelo) | – | – | Sin uso |

### 4006-7021, **17 rubíes**, 800-1.200 px (`b7021/`)

Es el modelo más parecido al propio.

| Archivo | Qué se ve | Ángulo | Nitidez | Para qué sirve |
|---|---|---|---|---|
| `22-bellmatic_20`, `18-…_15`, `28-…_26` | Lado puentes sin rotor | Casi cenital | Media-alta | **Puente 112806** y rochetes del 17 |
| `16-bellmatic_13`, `12-…_10`, `13-…_11` | Platina del calendario por las dos caras | Cenital | Media | **Platina 195806** |
| `17-…_14`, `19-…_16`, `20-…_17` | Platina principal y fases del montaje | Cenital | Media | Platina y capas |
| `05-…_3`, `08-…_6`, `29-…_27` | En caja, con y sin rotor | Cenital | Media | **Rotor 500808** |
| `10-…_8`, `07-…_5` | Movimiento y caja **de perfil** | Lateral | Media | Casi lo único que hay sobre alturas |
| `11`, `15`, `23`, `24` | Calendario por capas | Cenital | Media | Calendario |
| `21-…_19` | Rubíes del antichoque | – | Media | Antichoque |
| `14-alarm-function.gif` | Figura 16 de la guía | – | Media | Repetida |
| `03`, `04`, `09`, `25`-`27`, `30`-`36` | Exterior y caja | Varios | Media | Fase de caja y esfera |
| `01`, `02` | Cabecera y otros relojes | – | – | Sin uso |

## 4. Fotos que faltan, por importancia

Lista de la fase 0, con lo recibido después anotado en las filas 7, 10 y 11.

«Fondo» = basta con abrir el fondo. «Desmontar» = trabajo de relojero; no lo intentes solo para esto.

| N.º | Qué | Cómo | Requiere | Por qué |
|---|---|---|---|---|
| 1 | **Alturas** | Movimiento fuera de la caja, de canto, por cuatro lados, con una regla al lado. Mejor: grosor de cada pieza con calibre | Sacar el movimiento; lo mejor, desmontar | No hay ninguna fuente. Sin esto, toda la altura será estimada |
| 2 | **Tu movimiento** | Cenital, con una regla milimetrada al lado y a su misma altura, rotor en dos posiciones | Fondo | Confirma que es el de 17 y que no le han cambiado piezas. Hoy no hay ni una foto suya |
| 3 | **Piñones y rueda de centro** | Macro cenital de centro, tercera, segundos, escape, minutería y piñón de cañón, por el lado del piñón | Desmontar | Sin sus alas el tren no se cierra |
| 4 | **Puente 112806 y platina 195806** | Cenital, las dos caras, 3.000 px o más | Desmontar | Son propias del 17 y solo hay fotos de 800 px |
| 5 | **Escape** | Macro de áncora, rueda de escape, volante y espiral | Parte con el fondo | El áncora solo se ve en miniatura en el catálogo |
| 6 | **Martillo en marcha** | Vídeo a 240 fps de la alarma con el fondo abierto | Fondo | Recorrido del martillo y golpes por diente |
| 7 | **Sonido limpio** | Nota de voz sin pasar por WhatsApp, a 5 cm, habitación en silencio: alarma con toda la cuerda y 30 s de tictac | Nada | **En parte:** el tictac se grabó el 30-12-2026, muy flojo. El timbre sigue saliendo del vídeo 3, comprimido |
| 8 | **Corona y botón** | Lado calendario en las 3 posiciones de la corona × 2 del botón | Desmontar | Movimiento real de las palancas |
| 9 | **Palanca Magic Lever** | Puente automático por debajo | Quitar rotor y puente | Hoy solo hay catálogo y dibujo |
| 10 | **Exterior** | Frontal, trasera y cuatro perfiles, perpendiculares, con luz difusa y calibre | Nada | **En parte:** hay frontal, trasera, los costados de las 3 y las 9, y el botón. Faltan los perfiles de las 12 y las 6, y medidas con calibre |
| 11 | **Segundero** | Decidir cuál se modela | Nada | Al tuyo le falta. Mientras tanto hay uno inventado, apagado de entrada |

Consejo: envía los archivos originales por cable, AirDrop o nube. WhatsApp los recomprime.
