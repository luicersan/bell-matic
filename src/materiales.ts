import { Color, type IUniform, MeshStandardMaterial } from 'three';
import type { Certeza } from './datos';
import type { Metal } from './formas';

const METALES: Record<Metal, { color: number; metalness: number; roughness: number }> = {
  laton: { color: 0xd9ab55, metalness: 0.95, roughness: 0.3 },
  acero: { color: 0xb9bec5, metalness: 0.95, roughness: 0.28 },
  niquel: { color: 0xc2beb2, metalness: 0.95, roughness: 0.42 },
  rubi: { color: 0xc0143f, metalness: 0.05, roughness: 0.12 },
  muelle: { color: 0x8d97a5, metalness: 0.9, roughness: 0.3 },
};
/** De más a menos segura: de azul frío a naranja. */
export const CERTEZAS: Record<Certeza, { color: number; texto: string }> = {
  documentado: { color: 0x4a90e2, texto: 'Lo dice Seiko o una fuente técnica' },
  medido: { color: 0x3cc4ae, texto: 'Leído en fotos o en el vídeo' },
  deducido: { color: 0xf0c24b, texto: 'Calculado a partir de otros datos' },
  estimado: { color: 0xe8694a, texto: 'Elegido para que encaje' },
};

/** Giro de los dos extremos de una espiral respecto a su pieza, en radianes. */
export interface Torsion { dentro: IUniform<number>; fuera: IUniform<number>; radios: IUniform<[number, number]> }

/** Cepillado fino: rayas concéntricas en ruedas y ejes, y rectas en platina y puentes. Solo cambia el brillo. */
export function material(metal: Metal): MeshStandardMaterial {
  const { color, ...resto } = METALES[metal], m = new MeshStandardMaterial({ color: new Color(color), ...resto });
  m.userData.metal = metal; if (metal === 'rubi') return m;
  const torsion: Torsion | undefined = metal === 'muelle' ? { dentro: { value: 0 }, fuera: { value: 0 }, radios: { value: [0, 1] } } : undefined;
  if (torsion) m.userData.torsion = torsion;
  m.customProgramCacheKey = () => metal === 'muelle' ? 'muelle' : metal === 'niquel' ? 'recto' : 'circular';
  m.onBeforeCompile = (s) => {
    if (torsion) {
      s.uniforms.tDentro = torsion.dentro; s.uniforms.tFuera = torsion.fuera; s.uniforms.tRadios = torsion.radios;
      const gira = 'float tT = clamp((length(position.xy) - tRadios.x) / (tRadios.y - tRadios.x), 0.0, 1.0); float tA = mix(tDentro, tFuera, tT); mat2 tM = mat2(cos(tA), sin(tA), -sin(tA), cos(tA));';
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float tDentro; uniform float tFuera; uniform vec2 tRadios;')
        .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>\n${gira}\nobjectNormal.xy = tM * objectNormal.xy;`)
        .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.xy = tM * transformed.xy;');
      return;
    }
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLocal;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLocal = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vLocal;
float azar1(float x) { return fract(sin(x * 127.1) * 43758.5453); }
float raya(float x) { float i = floor(x), f = fract(x); return mix(azar1(i), azar1(i + 1.0), f * f * (3.0 - 2.0 * f)) - 0.5; }`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
float eje = ${metal === 'niquel' ? 'vLocal.x * 0.96 + vLocal.y * 0.28' : 'length(vLocal.xy)'};
// De lejos las rayas caben en menos de un píxel: se apagan para que no parpadeen
float lejos = 1.0 - smoothstep(0.02, 0.09, fwidth(eje));
roughnessFactor = clamp(roughnessFactor + (raya(eje * 26.0) * 0.6 + raya(eje * 9.0) * 0.4) * 0.22 * lejos, 0.08, 1.0);`);
  };
  return m;
}
