import { gzipSync } from 'node:zlib';
import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';
import { datos } from './src/datos';
import { curvas } from './src/mecanismos';
import { construye } from './src/modelo';
import { desempaqueta, empaqueta } from './src/paquete';

/** Calcula la geometría una vez y la sirve ya hecha: /modelo.bin, comprimido. */
function modelo(): Plugin {
  let hecho: Buffer | undefined; const haz = (): Buffer => {
    if (hecho) return hecho; const obra = construye(datos), b = empaqueta(obra, curvas(datos)), vuelta = desempaqueta(b.slice().buffer).obra;
    // Lo que se ve tiene que ser lo que juzga el juez: si el paquete se aparta de la geometría, no se compila
    obra.unidades.forEach((u, i) => { u.mallas.forEach((m, j) => {
      const p = m.geometria.getAttribute('position'), g = vuelta.unidades[i]?.mallas[j]?.geometria, q = g?.getAttribute('position'), n = g?.getIndex(); let peor = n?.count === p.count ? 0 : Infinity;
      if (q && n) for (let k = 0; k < p.count; k++) peor = Math.max(peor, Math.abs(p.getX(k) - q.getX(n.getX(k))), Math.abs(p.getY(k) - q.getY(n.getX(k))), Math.abs(p.getZ(k) - q.getZ(n.getX(k))));
      if (!(peor < 0.001)) throw new Error(`modelo.bin no coincide con la geometría en ${u.ref}: ${peor} mm`);
    }); });
    return hecho = gzipSync(b, { level: 9 });
  };
  return {
    name: 'modelo',
    configureServer(s) { s.middlewares.use('/modelo.bin', (_, r) => { r.setHeader('Content-Type', 'application/octet-stream'); r.end(haz()); }); },
    generateBundle() { this.emitFile({ type: 'asset', fileName: 'modelo.bin', source: haz() }); },
  };
}

export default defineConfig({
  base: './',
  plugins: [modelo()],
  build: { target: 'es2022', chunkSizeWarningLimit: 1500 },
  test: { include: ['tests/**/*.test.ts'] },
});
