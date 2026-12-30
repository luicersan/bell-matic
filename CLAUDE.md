# Bell-Matic 3D

Visor web 3D del calibre Seiko 4006A, versión de 17 rubíes, fiel al real.
Los requisitos están en `SPEC.md` y las fuentes en `docs/FUENTES.md`. Lee ambos al empezar.

## Reglas

- Responde y documenta en español.
- No inventes datos. Todo valor lleva su certeza: documentado, medido, deducido o estimado.
- Los datos de las piezas viven en `datos/`. No escribas medidas ni dientes sueltos en el código.
- `referencias/` es de solo lectura. No subas su contenido a git ni lo uses como textura: solo sirve para medir y comparar.
- Los fotogramas, recortes y conversiones van a `trabajo/`.
- No puedes ver un vídeo directamente: extrae fotogramas con ffmpeg y míralos.
- Mira las capturas que generes antes de dar algo por terminado.
- Haz un commit por cada avance que funcione. No hagas push.
- Mantén `docs/PROGRESO.md` al día: qué está hecho, qué falta y qué se intentó sin éxito. Una sesión nueva debe poder continuar solo con eso.
- Trabaja únicamente dentro de esta carpeta. No uses SSH ni unidades de red.

## Energía

Antes de una tarea larga sin nadie delante, evita que el equipo se suspenda, y déjalo como estaba al acabar:

1. Mira el valor actual: `powercfg /query SCHEME_CURRENT SUB_SLEEP STANDBYIDLE`. Si ya es 0 con corriente, no toques nada.
2. Apunta el valor original, en segundos, en `trabajo/energia-original.txt`. Si el archivo ya existe, una sesión anterior se cortó: restaura primero ese valor.
3. Desactiva solo la suspensión con corriente: `powercfg /setacvalueindex SCHEME_CURRENT SUB_SLEEP STANDBYIDLE 0` y `powercfg /setactive SCHEME_CURRENT`. No cambies la de batería.
4. Antes de terminar, aunque algo haya fallado, restaura el valor original con las mismas órdenes, compruébalo con la consulta del paso 1 y borra el archivo.

## Probar en el iPhone

Luis revisa el visor en su iPhone 17. Tras cada cambio que se note en el visor, y sin que lo pida:

1. Compila con `npm run build` y mira capturas con tamaño de iPhone 17 (402 × 874 puntos, densidad 3).
2. Busca la IP de la wifi (`Get-NetIPAddress -AddressFamily IPv4`) y sirve solo `dist/`, en segundo plano: `npx vite preview --host <IP> --port 4173 --strictPort`. No sirvas la carpeta del proyecto ni toques el cortafuegos.
3. Comprueba que esa dirección responde con lo recién compilado y dásela a Luis al terminar.
4. Déjalo abierto hasta que Luis diga que ya lo ha visto. Si ya había uno abierto, basta con recompilar. Cierra solo el que hayas abierto tú.
