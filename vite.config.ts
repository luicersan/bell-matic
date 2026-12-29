import { gzipSync } from 'node:zlib';
import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';
import { datos } from './src/datos';
import { curvas } from './src/mecanismos';
import { construye } from './src/modelo';
import { empaqueta } from './src/paquete';

/** Calcula la geometría una vez y la sirve ya hecha: /modelo.bin, comprimido. */
function modelo(): Plugin {
  let hecho: Buffer | undefined; const haz = (): Buffer => hecho ??= gzipSync(empaqueta(construye(datos), curvas(datos)), { level: 9 });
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
