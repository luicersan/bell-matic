# Progreso

## Estado

- **Fase 0 (qué tenemos): terminada.** Decisiones tomadas el 29-12-2026.
- Fase 1 (datos y juez): sin empezar. No hay código del visor.

## Repositorio

El contenido de `bell-matic-3d/` se subió a la raíz, donde estaba `.git`. Se quitaron `SPEC.md` y `fuentes-4006a.md` de la raíz tras comprobar que eran idénticos, byte a byte, a los de la subcarpeta. Fotos y vídeos están en `referencias/`, con nombres nuevos (equivalencias en `INVENTARIO.md`).

`trabajo/` no está en git: 85 MB con las dos guías, las fotos de los tres blogs, fotogramas, audio y `medicion/`. Para repetir las mediciones: Python con `opencv-python-headless`, `numpy`, `scipy`, `pillow` y `pymupdf`. No hay ffmpeg en el sistema; se usó el de `imageio-ffmpeg`.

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

## Prueba de medición

Métodos: **A**, periodicidad del borde desenrollado (FFT); **B**, detección diente a diente; **C**, vueltas de fase; y revisión a ojo de las tiras. Código: `trabajo/medicion/dientes.py`.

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

Fuera de la prueba, provisionales: rueda de horas 36, tercera 64 (tiene un tramo tapado), barrilete 71 ± 1 (unos 13 dientes interpolados).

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

## Pendiente de decidir

1. Qué segundero se modela. No bloquea la fase 1.
2. «Límites» del juez: aclarar que 31,2 × 7,15 mm no incluye esfera, aro de alarma, tija ni botón. Se cierra en la fase 1, con las tolerancias.
3. Regla propuesta para los dientes: dos fotos reales, o una foto y una ecuación.

## Intentado sin éxito

- Tictac en los vídeos 1 y 2: no aparece.
- Dientes de la rueda de centro: tapada en las macros e ilegible en el catálogo.
- Dientes publicados de este calibre: ninguno encontrado.
