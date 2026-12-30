import { BoxGeometry, type BufferGeometry, CanvasTexture, CylinderGeometry, DoubleSide, Group, InstancedMesh, Matrix4, Mesh, MeshStandardMaterial, Path, PlaneGeometry, RingGeometry, Shape, SRGBColorSpace, Vector3 } from 'three';
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import x from '../datos/exterior.json';
import type { Modelo } from '../juez/contrato';
import { type Datos, dientes, pieza } from './datos';
import { corona, crearCara, extruye, RAD, VUELTA } from './esfera';
import type { EstadoReloj } from './simulacion';

/**
 * Lo que rodea al calibre: la cara (esfera.ts), los rótulos de los discos y la caja. No son piezas del calibre: salen de datos/exterior.json,
 * medido en una foto propia, y no entran en el modelo que mide el juez.
 */
export interface Exterior { esfera: Group; caja: Group; segundero: Group; rotulos: Mesh[]; coloca(e: EstadoReloj): void }

const acero = new MeshStandardMaterial({ color: 0xc3c7cb, metalness: 0.9, roughness: 0.22 });

/** Dibuja en un cuadrado de lado 2·radio, en mm, con el origen en el eje y la y hacia arriba. */
function lamina(radio: number, lado: number, pinta: (c: CanvasRenderingContext2D) => void): CanvasTexture {
  const l = document.createElement('canvas'); l.width = l.height = lado; const c = l.getContext('2d'); if (!c) throw new Error('El navegador no permite dibujar en 2D');
  c.scale(lado / 2 / radio, lado / 2 / radio); c.translate(radio, radio); c.textAlign = 'center'; c.textBaseline = 'middle'; pinta(c);
  const t = new CanvasTexture(l); t.colorSpace = SRGBColorSpace; t.anisotropy = 8; return t;
}
const letra = (c: CanvasRenderingContext2D, alto: number, estilo = '600'): void => { c.font = `${estilo} ${alto * 1.38}px "Helvetica Neue", Arial, sans-serif`; };

/** Cara impresa de un disco: gira con su pieza. */
function rotulo(m: Modelo, d: Datos, ref: string, re: number, ri: number, n: number, texto: (i: number) => string, r: number, alto: number, ancho?: number): Mesh {
  const t = lamina(re, 2048, (c) => {
    c.fillStyle = '#e8e2cf'; c.fillRect(-re, -re, 2 * re, 2 * re); c.fillStyle = '#16181a'; letra(c, alto, '700');
    // El primero queda a las 3 y los siguientes van en sentido horario, para que el disco avance en el antihorario
    for (let i = 0; i < n; i++) { c.save(); c.rotate(VUELTA * i / n); c.fillText(texto(i), r, 0.04 * alto, ancho); c.restore(); }
  });
  const g = new RingGeometry(ri, re, 128), malla = new Mesh(g, new MeshStandardMaterial({ map: t, roughness: 0.75, metalness: 0, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.22 })), p = pieza(d, ref), q = g.getAttribute('position'), uv = g.getAttribute('uv');
  for (let i = 0; i < q.count; i++) uv.setXY(i, q.getX(i) / re / 2 + 0.5, q.getY(i) / re / 2 + 0.5);
  malla.position.z = -(p.altura.valor[0] as number) + 0.004; malla.name = ref; m.piezas.find((k) => k.ref === ref)?.objeto.add(malla); return malla;
}

export function crearExterior(d: Datos, m: Modelo): Exterior {
  const { esfera, segundero, aro, gira } = crearCara(), caja = new Group(), pon = (g: Group, b: BufferGeometry, mat: MeshStandardMaterial): Mesh => { const k = new Mesh(g === caja ? toCreasedNormals(b, 0.2) : b, mat); g.add(k); return k; }, cj = x.caja;

  // Rótulos de los discos
  const f = pieza(d, '801805').cuerpos, dia = pieza(d, '870805').cuerpos[0], rf = f.find((k) => k.tipo === 'disco'), nd = dientes(d, { ref: '870805', parte: 'rueda' });
  const rotulos = [
    rotulo(m, d, '801805', rf?.radio ?? 0, rf?.interior ?? 0, dientes(d, { ref: '801805', parte: 'rueda' }), (i) => String(i + 1), x.fechas.radio.valor, x.fechas.alto.valor),
    rotulo(m, d, '870805', dia?.radio ?? 0, dia?.interior ?? 0, nd, (i) => x.dias.textos.valor[i % 7] ?? '', x.dias.radio.valor, x.dias.alto.valor, x.dias.ancho.valor),
  ];

  // Entre el borde del disco de la fecha y la ventana queda una rendija oscura
  const borde = (rf?.radio ?? 0) - 0.03, [, hx1 = 0] = x.ventana.hueco.valor, hv = x.ventana.altoHueco.valor / 2; if (hx1 > borde) pon(esfera, new PlaneGeometry(hx1 - borde, 2 * hv).translate((hx1 + borde) / 2, 0, -(x.ventana.z.valor[1] ?? 0)), new MeshStandardMaterial({ color: 0x0c0c0b, roughness: 0.9 }));

  // Caja: costados curvos que acaban en cuatro asas, corona y botón
  const w = cj.ancho.valor / 2, h = cj.alto.valor / 2, bi = cj.bisel.valor, [c0 = 0, c1 = 0] = cj.z.valor, cuerpo = new Shape(), hueco = cj.hueco.valor, dentro = cj.asas.dentro.valor, fuera = cj.asas.fuera.valor;
  const cuerpoR = bi + 1, y0 = Math.sqrt(cuerpoR ** 2 - dentro ** 2), lado = (y: number): number => w - (w - fuera) * (y / h) ** 2, PASOS = 40, contorno: [number, number][] = [];
  for (let i = -PASOS; i <= PASOS; i++) contorno.push([lado(h * i / PASOS), h * i / PASOS]); // costado de las 3
  contorno.push([dentro, h]); const aT = Math.atan2(y0, dentro); for (let i = 0; i <= PASOS; i++) { const a = aT + (Math.PI - 2 * aT) * i / PASOS; contorno.push([cuerpoR * Math.cos(a), cuerpoR * Math.sin(a)]); } contorno.push([-dentro, h]);
  for (const [px, py] of [...contorno]) contorno.push([-px, -py]);
  contorno.forEach(([px, py], i) => { if (i) cuerpo.lineTo(px, py); else cuerpo.moveTo(px, py); });
  cuerpo.closePath(); cuerpo.holes.push(new Path().absarc(0, 0, hueco, 0, VUELTA, true));
  const [b0 = 0, b1 = 0, b2 = 0] = cj.arista.valor, [k0 = 0, k1 = 0] = cj.cuerpoZ.valor, [fr = 0, fz = 0] = cj.fondo.valor, [v0 = 0, v1 = 0] = cj.cristal.valor;
  pon(caja, extruye(cuerpo, [c0 + k0, c1 - k1], b0), acero); pon(caja, extruye(corona(bi, hueco), [c0, c0 + cj.aroEsfera.valor], b1), acero); pon(caja, extruye(corona(hueco + fr, 0), [c1 - fz, c1], b2), acero);
  const cristal = pon(caja, extruye(corona(hueco, 0), [c0 + v0, c0 + v1]), new MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.08, roughness: 0.05, metalness: 0, depthWrite: false, side: DoubleSide })); cristal.renderOrder = 5;
  const mando = ([r = 0, l = 0]: number[], lejos: number, grados: number, z: number, dientesMando: number): void => {
    const g = new Group(), k = new Mesh(new CylinderGeometry(r, r, l, 48).rotateZ(Math.PI / 2), acero); g.add(k);
    if (dientesMando) { const e = cj.estriaCorona.valor, im = new InstancedMesh(new BoxGeometry(l * 0.9, e, e), acero, dientesMando), q = new Matrix4(); for (let i = 0; i < dientesMando; i++) { const a = VUELTA * i / dientesMando; im.setMatrixAt(i, q.makeRotationX(a).setPosition(new Vector3(0, r * Math.cos(a), r * Math.sin(a)))); } g.add(im); }
    const a = grados * RAD; g.position.set(Math.cos(a) * (lejos + l / 2), Math.sin(a) * (lejos + l / 2), -z); g.rotation.z = a; caja.add(g);
  };
  mando(cj.corona.valor, cj.coronaX.valor, 0, pieza(d, '354805').cuerpos[0]?.alturaEje ?? 0, cj.estriasCorona.valor);
  mando(cj.boton.valor, cj.botonMontado.valor, pieza(d, '8999984').direccion?.valor ?? 0, pieza(d, '8999984').cuerpos[0]?.alturaEje ?? 0, 0);
  m.raiz.add(esfera, caja);
  return {
    esfera, caja, segundero, rotulos,
    coloca(e) {
      gira(e.angulos['271805'] ?? 0, e.angulos['225805'] ?? 0, e.posturas['271805']?.z ?? 0); segundero.rotation.z = e.angulos['241805'] ?? 0; aro.rotation.z = e.angulos['8608991'] ?? 0;
    },
  };
}
