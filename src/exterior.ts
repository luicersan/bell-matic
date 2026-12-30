import { CanvasTexture, type Group, Mesh, MeshStandardMaterial, PlaneGeometry, RingGeometry, SRGBColorSpace } from 'three';
import x from '../datos/exterior.json';
import type { Modelo } from '../juez/contrato';
import { crearCaja } from './caja';
import { type Datos, dientes, pieza } from './datos';
import { crearCara, RAD, VUELTA } from './esfera';
import type { EstadoReloj } from './simulacion';

/**
 * Lo que rodea al calibre: la cara (esfera.ts), la caja (caja.ts) y los rótulos de los discos. No son piezas del calibre: salen de datos/exterior.json,
 * medido en fotos propias, y no entran en el modelo que mide el juez.
 */
export interface Exterior { esfera: Group; caja: Group; segundero: Group; rotulos: Mesh[]; coloca(e: EstadoReloj): void }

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
  const { esfera, segundero, aro, gira } = crearCara(), eje = (ref: string): number => pieza(d, ref).cuerpos[0]?.alturaEje ?? 0, { caja, corona, boton } = crearCaja(eje('354805'), eje('8999984'), (pieza(d, '8999984').direccion?.valor ?? 0) * RAD);

  // Rótulos de los discos
  const f = pieza(d, '801805').cuerpos, dia = pieza(d, '870805').cuerpos[0], rf = f.find((k) => k.tipo === 'disco'), nd = dientes(d, { ref: '870805', parte: 'rueda' });
  const rotulos = [
    rotulo(m, d, '801805', rf?.radio ?? 0, rf?.interior ?? 0, dientes(d, { ref: '801805', parte: 'rueda' }), (i) => String(i + 1), x.fechas.radio.valor, x.fechas.alto.valor),
    rotulo(m, d, '870805', dia?.radio ?? 0, dia?.interior ?? 0, nd, (i) => x.dias.textos.valor[i % 7] ?? '', x.dias.radio.valor, x.dias.alto.valor, x.dias.ancho.valor),
  ];

  // Entre el borde del disco de la fecha y la ventana queda una rendija oscura
  const borde = (rf?.radio ?? 0) - 0.03, [, hx1 = 0] = x.ventana.hueco.valor, hv = x.ventana.altoHueco.valor / 2; if (hx1 > borde) esfera.add(new Mesh(new PlaneGeometry(hx1 - borde, 2 * hv).translate((hx1 + borde) / 2, 0, -(x.ventana.z.valor[1] ?? 0)), new MeshStandardMaterial({ color: 0x0c0c0b, roughness: 0.9 })));

  m.raiz.add(esfera, caja);
  return {
    esfera, caja, segundero, rotulos,
    coloca(e) {
      gira(e.angulos['271805'] ?? 0, e.angulos['225805'] ?? 0, e.posturas['271805']?.z ?? 0); segundero.rotation.z = e.angulos['241805'] ?? 0; aro.rotation.z = e.angulos['8608991'] ?? 0;
      // La corona va fija a la tija y el botón a su eje: se mueven con ellos
      const t = e.posturas['354805'], b = e.posturas['8999984']; corona.position.x = t?.x ?? 0; corona.rotation.x = t?.bisagra?.giro ?? 0; boton.position.x = b?.x ?? 0; boton.position.y = b?.y ?? 0;
    },
  };
}
