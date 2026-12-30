# Bell-Matic 3D

Visor web en 3D del Seiko Bell-Matic de calibre 4006A, versión de 17 rubíes: un automático con alarma mecánica. Se puede poner en marcha, desmontar por capas, armar la alarma y oírla.

**[Abrir el visor](https://luicersan.github.io/bell-matic/)**

[![El visor, con la caja puesta](docs/visor.png)](https://luicersan.github.io/bell-matic/)

## Qué se puede hacer

- Ver el movimiento en marcha, pausarlo, frenarlo o acelerarlo.
- Desmontarlo por capas y aislar cualquier pieza, con su ficha: referencia, función, dientes y medidas.
- Usar la corona en sus tres posiciones y el botón de las 2: dar cuerda, elegir la hora de la alarma, armarla y callarla.
- Seguir recorridos guiados por el rodaje, el escape, la carga automática, la alarma y el calendario.

## Qué es fiel y qué no

Cada dato dice cuánto hay que fiarse de él: **documentado**, **medido**, **deducido** o **estimado**. El visor puede colorear las piezas según esa certeza.

- Los dientes del rodaje salen de contarlos en fotos y de cuadrarlos con las relaciones del reloj.
- La esfera y la caja están medidas en fotos de un reloj real.
- **Las alturas de las piezas del movimiento son estimadas**, y también muchas de sus formas.
- El segundero es inventado: al reloj fotografiado le falta. Está apagado de entrada.
- El timbre y el tictac son sintetizados.

Los límites conocidos están en [docs/PROGRESO.md](docs/PROGRESO.md) y las fuentes, en [docs/FUENTES.md](docs/FUENTES.md).

## Ponerlo en marcha

Hace falta Node.js 18 o posterior.

```bash
npm install
npm run dev      # abrir el visor en local
npm run build    # generar el sitio estático en dist/
npm test         # pruebas de la simulación
npm run juez     # comprobación completa del modelo; necesita Google Chrome
```

`npm run juez` compara también los datos con los de la última etiqueta aprobada, así que avisa si han cambiado desde entonces.

## Cómo está organizado

| Carpeta | Contenido |
|---|---|
| `datos/` | Medidas, dientes y posiciones, con su certeza y su fuente |
| `src/` | Simulación, geometría e interfaz |
| `juez/` | Comprobaciones: engranajes, choques, alarma, calendario y certeza |
| `herramientas/` | Generador de los datos y scripts de medición |
| `docs/` | Fuentes, inventario, progreso y revisión |

Las fotos, los vídeos y las guías con los que se midió no están en el repositorio.

El código lo ha escrito Claude, de Anthropic, dirigido por el autor del proyecto. `CLAUDE.md` y `docs/PROMPTS.md` contienen las instrucciones que siguió.

## Aviso

Proyecto personal y sin ánimo de lucro. No tiene relación con Seiko ni cuenta con su aprobación. «Seiko» y «Bell-Matic», sus logotipos y los diseños originales pertenecen a sus titulares.

## Licencia

El código se publica con licencia [MIT](LICENSE). La licencia no cubre las marcas, los logotipos ni los diseños de terceros que aparecen en el modelo.

El visor usa [three.js](https://github.com/mrdoob/three.js) y [three-mesh-bvh](https://github.com/gkjohnson/three-mesh-bvh), con licencia MIT, y [clipper2-ts](https://www.npmjs.com/package/clipper2-ts), con licencia BSL-1.0.
