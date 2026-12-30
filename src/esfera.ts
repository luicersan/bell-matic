import { BufferAttribute, BufferGeometry, CanvasTexture, CircleGeometry, Color, CylinderGeometry, ExtrudeGeometry, Group, type Material, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial, Path, PlaneGeometry, Shape, ShapeGeometry, SphereGeometry, Vector2 } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import x from '../datos/exterior.json';
import { type Region, trozos, une } from './poligonos';

/**
 * La cara del reloj: esfera cepillada, rótulos, índices aplicados, escala de la alarma, ventana, agujas y aro estriado.
 * Todo sale de datos/exterior.json, medido en la foto frontal; las alturas son estimadas. En datos/, z crece hacia los puentes.
 */
export const VUELTA = 2 * Math.PI, RAD = Math.PI / 180;
/** Lo impreso va pegado a su fondo: de lejos, sin esto, la tarjeta gráfica no distingue cuál está delante. */
const ENCIMA = { polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -24 };
export const plata = new MeshStandardMaterial({ color: 0xf4f1e4, metalness: 0.6, roughness: 0.3 });
const cepillada = new MeshStandardMaterial({ color: 0xf0ecdc, metalness: 0.55, roughness: 0.42 }), pasta = new MeshStandardMaterial({ color: 0x9d9882, metalness: 0, roughness: 0.95 }), filete = new MeshStandardMaterial({ color: 0x3d3b30, metalness: 0.2, roughness: 0.8 }), tinta = new MeshStandardMaterial({ color: 0xe9e7dc, metalness: 0, roughness: 0.7, ...ENCIMA });
type Par = [number, number];
const par = (v: number[]): Par => [v[0] ?? 0, v[1] ?? 0];

export function extruye(f: Shape | Shape[], [z0 = 0, z1 = 0]: number[], bisel = 0, tramos = 72): BufferGeometry {
  const g = new ExtrudeGeometry(f, { depth: z1 - z0 - 2 * bisel, curveSegments: tramos, bevelEnabled: bisel > 0, bevelSize: bisel, bevelThickness: bisel, bevelOffset: -bisel, bevelSegments: 2 }); return g.translate(0, 0, -z1 + bisel);
}
export function redondeado(x0: number, y0: number, x1: number, y1: number, r: number, f: Path = new Shape()): Path {
  f.moveTo(x0 + r, y0).lineTo(x1 - r, y0).absarc(x1 - r, y0 + r, r, -Math.PI / 2, 0).lineTo(x1, y1 - r).absarc(x1 - r, y1 - r, r, 0, Math.PI / 2).lineTo(x0 + r, y1).absarc(x0 + r, y1 - r, r, Math.PI / 2, Math.PI).lineTo(x0, y0 + r).absarc(x0 + r, y0 + r, r, Math.PI, 1.5 * Math.PI); return f;
}
export function corona(re: number, ri: number): Shape { const s = new Shape().absarc(0, 0, re, 0, VUELTA); if (ri) s.holes.push(new Path().absarc(0, 0, ri, 0, VUELTA, true)); return s as Shape; }
const rect = (x0: number, y0: number, x1: number, y1: number): Shape => new Shape([new Vector2(x0, y0), new Vector2(x1, y0), new Vector2(x1, y1), new Vector2(x0, y1)]);
/** Une los trazos de un rótulo, que en los datos se solapan. */
const formas = (contornos: number[][][]): Shape[] => trozos(une(...contornos.map((p): Region => [p.map(([u = 0, v = 0]) => ({ x: u, y: v }))]))).map(([fuera = [], ...agujeros]) => {
  const s = new Shape(fuera.map((p) => new Vector2(p.x, p.y))); s.holes = agujeros.map((h) => new Path(h.map((p) => new Vector2(p.x, p.y)))); return s;
});
/** Superficie facetada: cada cara lleva su propia normal. Los puntos van en datos/, con z hacia los puentes. */
function facetas(caras: [number, number, number][][]): BufferGeometry {
  const v: number[] = [], uv: number[] = [];
  for (const c of caras) for (let i = 1; i + 1 < c.length; i++) for (const p of [c[0], c[i], c[i + 1]]) if (p) { v.push(p[0], p[1], -p[2]); uv.push(p[0], p[1]); }
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(v), 3)); g.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2)); g.computeVertexNormals(); return g;
}
function junta(gs: BufferGeometry[]): BufferGeometry { const g = mergeGeometries(gs.map((k) => (k.index ? k.toNonIndexed() : k))); for (const k of gs) k.dispose(); return g; }
/** Superficie de revolución a partir de puntos [radio, z], de dentro afuera. */
function torno(p: Par[], n = 180): BufferGeometry {
  const c: [number, number, number][][] = [], q = ([r, z]: Par, a: number): [number, number, number] => [r * Math.cos(a), r * Math.sin(a), z];
  for (let k = 0; k + 1 < p.length; k++) for (let i = 0; i < n; i++) { const a = VUELTA * i / n, b = VUELTA * (i + 1) / n, u = p[k] as Par, w = p[k + 1] as Par; c.push([q(u, a), q(w, a), q(w, b), q(u, b)]); }
  return facetas(c);
}

/** Metal cepillado de las 12 a las 6: el brillo se abre a lo ancho y se cierra a lo alto, y cada raya devuelve un poco más o menos de luz. */
function metalDeEsfera(): MeshPhysicalMaterial {
  const [aspereza = 0, anisotropia = 0, cambio = 0] = x.esfera.brillo.valor, [gruesas = 0, finas = 0] = x.esfera.rayas.valor;
  const m = new MeshPhysicalMaterial({ color: new Color(x.esfera.color.valor), metalness: 1, roughness: aspereza, anisotropy: anisotropia });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLocal;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLocal = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vLocal;
float azar2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
// Rayas largas en y y muy finas en x. Se apagan cuando no caben en un píxel, para que no parpadeen
float rayas(vec2 p, float n, float largo) {
  float u = p.x * n, i = floor(u), f = fract(u), nitidez = 1.0 - smoothstep(0.35, 1.1, fwidth(u)); f = f * f * (3.0 - 2.0 * f);
  vec2 v = vec2(p.y / largo + 17.0 * azar2(vec2(i, 3.0)), p.y / largo + 17.0 * azar2(vec2(i + 1.0, 3.0))), w = smoothstep(0.0, 1.0, fract(v)); v = floor(v);
  float a = mix(azar2(vec2(i, v.x)), azar2(vec2(i, v.x + 1.0)), w.x), b = mix(azar2(vec2(i + 1.0, v.y)), azar2(vec2(i + 1.0, v.y + 1.0)), w.y);
  return (mix(a, b, f) - 0.5) * nitidez;
}`).replace('#include <color_fragment>', `#include <color_fragment>
float raya = rayas(vLocal.xy, ${gruesas.toFixed(1)}, 9.0) * 0.32 + rayas(vLocal.xy, ${finas.toFixed(1)}, 5.0) * 0.8 + rayas(vLocal.xy, ${(gruesas / 4).toFixed(1)}, 14.0) * 0.12;
diffuseColor.rgb *= 1.0 + raya * ${(cambio * 3).toFixed(3)};`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
roughnessFactor = clamp(roughnessFactor + raya * ${cambio.toFixed(3)}, 0.1, 1.0);`);
  };
  return m;
}

/** Mancha oscura difuminada con la forma dada, para asentar lo que está por encima de la esfera. */
function sombra(radio: number, lado: number, borroso: number, fuerza: number, pinta: (c: CanvasRenderingContext2D) => void): Mesh {
  const l = document.createElement('canvas'); l.width = l.height = lado; const c = l.getContext('2d'); if (!c) throw new Error('El navegador no permite dibujar en 2D');
  // Se dibuja fuera del lienzo y solo cae dentro su sombra: así el difuminado funciona también en Safari
  const k = lado / 2 / radio; c.shadowColor = `rgba(0,0,0,${fuerza})`; c.shadowBlur = borroso * k * 2; c.shadowOffsetX = 4 * lado; c.setTransform(k, 0, 0, -k, lado / 2 - 4 * lado, lado / 2); c.fillStyle = '#000'; pinta(c);
  const m = new Mesh(new PlaneGeometry(2 * radio, 2 * radio), new MeshBasicMaterial({ map: new CanvasTexture(l), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -8 })); m.renderOrder = 1; return m;
}

export interface Cara { esfera: Group; hora: Group; minuto: Group; segundero: Group; aro: Group; gira(hora: number, minuto: number, sube: number): void }

export function crearCara(): Cara {
  const esfera = new Group(), { ventana: v, indices: ix, minutos: mi, escala: es, manecillas: mn, aro: ar } = x, R = x.esfera.radio.valor, zE = par(x.esfera.z.valor), frente = -zE[0];
  const pon = (g: Group, b: BufferGeometry, mat: Material): Mesh => { const k = new Mesh(b, mat); g.add(k); return k; };
  const [sx = 0, sy = 0, borroso = 0, fuerza = 0] = mn.sombra.valor;

  // ---- esfera
  const [hx0, hx1] = par(v.hueco.valor), hv = v.altoHueco.valor / 2, [eF, eD] = par(v.esquina.valor), plano = corona(R, x.esfera.agujero.valor); const [vx0, vx1] = par(v.x.valor), va = v.alto.valor / 2, k = v.canto.valor, ix0 = vx0 + k, ix1 = vx1 - k, iy = va - k;
  plano.holes.push(redondeado(ix0 - 0.05, -iy - 0.05, ix1 + 0.05, iy + 0.05, eD, new Path())); // el embudo de la ventana pasa por dentro
  pon(esfera, extruye(plano, zE), metalDeEsfera());

  // ---- lo impreso: planos finos, nítidos a cualquier distancia
  const impreso: BufferGeometry[] = [], cinta = (r0: number, r1: number, w: number, grados: number): BufferGeometry => new ShapeGeometry(rect(-w / 2, r0, w / 2, r1)).rotateZ(-grados * RAD);
  for (const t of x.textos) if (!('relieve' in t)) impreso.push(new ShapeGeometry(formas(t.contornos.valor)));
  const [ox = 0, oy = 0, or = 0] = x.emblemas.ojo.valor, grande = formas(x.emblemas.grande.valor); for (const s of grande) s.holes.push(new Path().absarc(ox, oy, or, 0, VUELTA, true)); impreso.push(new ShapeGeometry(grande, 24), new ShapeGeometry(formas(x.emblemas.pequeno.valor)));
  for (let i = 0; i < 60; i++) if (i % 5 && i !== 14 && i !== 16) impreso.push(cinta(mi.interior.valor, mi.exterior.valor, mi.trazo.valor, 6 * i)); // a las 14 y 16 las tapa el marco de la ventana
  pon(esfera, junta(impreso), tinta).position.z = frente + 0.006;
  for (const t of x.textos) if (t.relieve) pon(esfera, extruye(formas(t.contornos.valor), [zE[0] - t.relieve.valor, zE[0]], 0.02), plata);

  // ---- índices: dos carriles, una barra central hundida entre ellos y, en la punta, un hueco con pasta
  const zi = par(ix.z.valor), [cN, c12] = par(ix.carril.valor), carriles: BufferGeometry[] = [], barras: BufferGeometry[] = [], pastas: BufferGeometry[] = [], r0 = ix.interior.valor, r1 = ix.exterior.valor, corte = r1 - ix.hueco.valor;
  const indice = (a: number, c: number, g: number): void => {
    const bi = ix.bisel.valor, m = a - c - ix.ranura.valor, giro = (b: BufferGeometry): BufferGeometry => b.rotateZ(g);
    for (const s of [1, -1]) carriles.push(giro(extruye(rect(r0 + 0.04, s > 0 ? a - c : -a, r1, s > 0 ? a : c - a), zi, bi)));
    carriles.push(giro(extruye(rect(r1 - ix.borde.valor, c - a, r1, a - c), zi, bi / 2)));
    barras.push(giro(extruye(rect(r0, -m, corte, m), [zi[0] + ix.barraZ.valor, zi[1]], bi)));
    pastas.push(giro(new ShapeGeometry(rect(r0 + 0.04, c - a, r1, a - c)).translate(0, 0, -zi[0] - ix.luzZ.valor)));
  };
  for (let i = 0; i < 12; i++) if (i !== 3) indice(ix[i ? 'ancho' : 'ancho12'].valor / 2, i ? cN : c12, (90 - 30 * i) * RAD);
  pon(esfera, junta(carriles), plata); pon(esfera, junta(barras), cepillada); pon(esfera, junta(pastas), pasta);
  const bajo = sombra(R, 1024, borroso, fuerza, (c) => { for (let i = 0; i < 12; i++) if (i !== 3) { c.save(); c.rotate((90 - 30 * i) * RAD); const a = ix[i ? 'ancho' : 'ancho12'].valor / 2; c.fillRect(r0, -a, r1 - r0, 2 * a); c.restore(); } c.fillRect(par(v.x.valor)[0], -v.alto.valor / 2, v.x.valor[1] as number - par(v.x.valor)[0], v.alto.valor);
    c.translate(8 * R, 0); c.clearRect(hx0 - 0.3, -hv - 0.3, hx1 - hx0 + 0.6, 2 * hv + 0.6); }); // por el hueco se ven los discos, sin sombra
  bajo.position.set(sx / 3, sy / 3, frente + 0.004); esfera.add(bajo);

  // ---- escala de la alarma: aro oscuro fijo, una marca cada diez minutos y otra gruesa cada media hora
  const ze = par(es.z.valor), marcas: BufferGeometry[] = [], [m0, m1] = par(es.marca.valor), [fina, gruesa] = par(es.trazo.valor), n = es.marcas.valor;
  pon(esfera, extruye(corona(es.exterior.valor, es.interior.valor), ze), new MeshStandardMaterial({ color: new Color(es.color.valor), metalness: 0.35, roughness: 0.5 }));
  pon(esfera, torno([[es.exterior.valor, ze[0]], [ar.interior.valor, ze[0] - 0.1]]), new MeshStandardMaterial({ color: new Color(es.falda.valor), metalness: 0.5, roughness: 0.5 }));
  for (let i = 0; i < n; i++) if (Math.abs(i / n - 0.25) > 0.021) marcas.push(cinta(m0, m1, i % es.gruesa.valor ? fina : gruesa, 360 * i / n));
  pon(esfera, junta(marcas), new MeshStandardMaterial({ color: 0xc9c8bd, roughness: 0.6, ...ENCIMA })).position.z = -ze[0] + 0.006;

  // ---- ventana: marco plano y un embudo que baja hasta los discos
  const [zv0, zv1] = par(v.z.valor), marco = redondeado(vx0, -va, vx1, va, eF) as Shape, zc = zv0 + v.bisel.valor;
  marco.holes.push(new Path([new Vector2(ix0, -iy), new Vector2(ix0, iy), new Vector2(ix1, iy), new Vector2(ix1, -iy)])); pon(esfera, extruye(marco, [zv0, zE[0]], v.bisel.valor), plata);
  const F: [number, number, number][] = [[ix0, -iy, zc], [ix1, -iy, zc], [ix1, iy, zc], [ix0, iy, zc]], H: [number, number, number][] = [[hx0, -hv, zv1], [hx1, -hv, zv1], [hx1, hv, zv1], [hx0, hv, zv1]];
  pon(esfera, facetas([0, 1, 2, 3].map((i) => { const j = (i + 1) % 4; return [F[i], F[j], H[j], H[i]] as [number, number, number][]; })), cepillada);

  // ---- agujas: bastón de dos vertientes con una ranura de pasta
  type Q = { largo: { valor: number }; cola: { valor: number }; ancho: { valor: number }; z: { valor: number[] }; cubo: { valor: number }; punta?: { valor: number }; luz?: { valor: number[] }; anchoLuz?: { valor: number } };
  const silueta = (q: Q, lado: number): Par[] => { // media aguja, a un lado de la arista
    const a = q.ancho.valor / 2, r = Math.min(q.punta?.valor ?? 0, a * 0.9), p: Par[] = [[0, -q.cola.valor]], arco = (cy: number, g: number): void => { for (let i = 0; i <= 6; i++) { const t = (g + 15 * i) * RAD; p.push([a - r + r * Math.cos(t), cy + r * Math.sin(t)]); } };
    arco(-q.cola.valor + r, -90); arco(q.largo.valor - r, 0); p.push([0, q.largo.valor]); if (q.luz) { const [l0, l1] = par(q.luz.valor), w = (q.anchoLuz?.valor ?? 0) / 2; p.push([0, l1], [w, l1], [w, l0], [0, l0]); }
    return lado > 0 ? p : p.map(([u, t]): Par => [-u, t]).reverse();
  };
  const manecilla = (q: Q): { g: Group; s: Mesh } => {
    const g = new Group(), [u0, u1] = par(q.z.valor), caida = mn.caida.valor, medias = [1, -1].map((s) => { const b = extruye(new Shape(silueta(q, s).map(([a, c]) => new Vector2(a, c))), [u0, u1]), f = b.getAttribute('position'); for (let i = 0; i < f.count; i++) if (f.getZ(i) > -(u0 + u1) / 2) f.setZ(i, f.getZ(i) - caida * Math.abs(f.getX(i)) / (q.ancho.valor / 2)); return b; });
    const m = junta(medias); m.computeVertexNormals(); pon(g, m, plata); pon(g, extruye(corona(q.cubo.valor, mn.eje.valor), [u0 + caida * 0.6, u1 + 0.02], 0.03), plata);
    if (q.luz) { const [l0, l1] = par(q.luz.valor), w = (q.anchoLuz?.valor ?? 0) / 2; const zp = -u0 - mn.hondo.valor - caida * 0.4; pon(g, new ShapeGeometry(rect(-w, l0, w, l1)).translate(0, 0, zp - 0.01), filete); pon(g, new ShapeGeometry(rect(-w + mn.filete.valor, l0 + mn.filete.valor, w - mn.filete.valor, l1 - mn.filete.valor)).translate(0, 0, zp), pasta); }
    const s = sombra(13, 512, borroso, fuerza, (c) => { const a = q.ancho.valor / 2; c.fillRect(-a, -q.cola.valor, 2 * a, q.largo.valor + q.cola.valor); c.beginPath(); c.arc(0, 0, q.cubo.valor, 0, VUELTA); c.fill(); }); return { g, s };
  };
  const h = manecilla(mn.hora), m = manecilla(mn.minuto), segundero = new Group(), aro = new Group(), [aF = 0, aD = 0, aP = 0] = mn.centro.valor, zm = par(mn.minuto.z.valor)[0]; segundero.add(...manecilla(mn.segundo).g.children);
  h.s.position.set(sx * 0.7, sy * 0.7, frente + 0.007); m.s.position.set(sx, sy, frente + 0.008);
  pon(m.g, extruye(corona(aF, aD), [zm - 0.09, zm + 0.1], 0.03), plata); pon(m.g, new CircleGeometry(aD, 32).translate(0, 0, -zm + 0.045), new MeshStandardMaterial({ color: 0x1a1a18, metalness: 0.4, roughness: 0.5 }));
  pon(m.g, new CylinderGeometry(aP, aP, 0.16, 32).rotateX(Math.PI / 2).translate(0, 0, -zm + 0.02), plata); pon(m.g, new SphereGeometry(aP, 32, 12, 0, VUELTA, 0, Math.PI / 2).rotateX(Math.PI / 2).scale(1, 1, 0.4).translate(0, 0, -zm + 0.1), plata);
  esfera.add(h.s, m.s, h.g, m.g, segundero);

  // ---- aro de la alarma: franja inclinada con dientes de moneda y la marca roja encastrada
  const [a0, a1] = par(ar.estriado.valor), za = par(ar.z.valor), baja = ar.inclinacion.valor, hondo = ar.hondo.valor, N = ar.estrias.valor, arriba = (r: number): number => za[0] + baja * (a1 - r) / (a1 - a0), dientes: [number, number, number][][] = [];
  const canto = za[0] + 0.05; pon(aro, torno([[ar.exterior.valor, canto], [ar.exterior.valor, za[1]], [ar.interior.valor, za[1]]]), plata);
  pon(aro, torno([[ar.interior.valor, za[1]], [ar.interior.valor, arriba(a0) + hondo], [a0, arriba(a0) + hondo], [a1, arriba(a1) + hondo * 0.8], [a1, canto], [ar.exterior.valor, canto]]), new MeshStandardMaterial({ color: new Color(ar.fondo.valor), metalness: 0.7, roughness: 0.45 }));
  const [largo = 0, cw = 0, ch = 0] = ar.marca.valor, media = largo / 2 / a1, P = (r: number, a: number, z: number): [number, number, number] => [r * Math.sin(a), r * Math.cos(a), z];
  for (let i = 0; i < N; i++) {
    const a = VUELTA * (i + 0.5) / N, d = VUELTA / N * ar.diente.valor / 2; if (Math.min(a, VUELTA - a) < media + d) continue;
    const z0 = arriba(a0), z1 = arriba(a1), i0 = P(a0, a - d, z0), i1 = P(a0, a + d, z0), e0 = P(a1, a - d, z1), e1 = P(a1, a + d, z1), b = (p: [number, number, number]): [number, number, number] => [p[0], p[1], p[2] + hondo];
    dientes.push([i0, i1, e1, e0], [b(i0), i0, e0, b(e0)], [i1, b(i1), b(e1), e1], [i1, i0, b(i0), b(i1)], [e0, e1, b(e1), b(e0)]);
  }
  pon(aro, facetas(dientes), plata);
  /** Trozo de la franja, en ángulo y en parte del ancho, a `z` por encima de ella. `f` da el borde de dentro en cada punto. */
  const parche = (a: number, f: (t: number) => number, hasta: number, z: number): BufferGeometry => { const c: [number, number, number][][] = [], S = 48, q = (t: number, w: number): [number, number, number] => { const r = a0 + (a1 - a0) * w; return P(r, a * t, arriba(r) - z); }; for (let i = 0; i < S; i++) { const t = -1 + 2 * i / S, u = t + 2 / S; c.push([q(t, f(t)), q(u, f(u)), q(u, hasta), q(t, hasta)]); } return facetas(c); };
  const filo = ar.bordeMarca.valor / (a1 - a0), rojo = new MeshStandardMaterial({ color: new Color(ar.color.valor), roughness: 0.5 });
  pon(aro, parche(media, () => 0, 1, 0), plata); pon(aro, parche(media - ar.bordeMarca.valor / a1, () => filo, 1, 0.012), rojo);
  pon(aro, parche(media * cw, (t) => 1 - ch * Math.min(1, (1 - Math.abs(t)) * 1.15) ** 0.85, 1, 0.024), new MeshStandardMaterial({ color: new Color(ar.colorClaro.valor), roughness: 0.9 }));
  esfera.add(aro);
  return { esfera, hora: h.g, minuto: m.g, segundero, aro, gira(ah, am, sube) { h.g.rotation.z = h.s.rotation.z = ah; h.g.position.z = sube; m.g.rotation.z = m.s.rotation.z = am; } };
}
