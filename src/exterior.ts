import { BoxGeometry, type BufferGeometry, CanvasTexture, CircleGeometry, Color, CylinderGeometry, DoubleSide, ExtrudeGeometry, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, Path, RingGeometry, Shape, SRGBColorSpace, Vector3 } from 'three';
import x from '../datos/exterior.json';
import type { Modelo } from '../juez/contrato';
import { type Datos, dientes, pieza } from './datos';
import type { EstadoReloj } from './simulacion';

/**
 * Esfera, agujas, aro de alarma, caja y rótulos. No son piezas del calibre: salen de datos/exterior.json,
 * medido en una foto propia, y no entran en el modelo que mide el juez.
 */
export interface Exterior { esfera: Group; caja: Group; segundero: Group; rotulos: Mesh[]; coloca(e: EstadoReloj): void }

const VUELTA = 2 * Math.PI, RAD = Math.PI / 180;
const plata = new MeshStandardMaterial({ color: 0xd9d8d2, metalness: 0.75, roughness: 0.32 }), acero = new MeshStandardMaterial({ color: 0xc3c7cb, metalness: 0.9, roughness: 0.22 });
const crema = new MeshStandardMaterial({ color: 0xd6d4b4, metalness: 0, roughness: 0.8 });

/** Extruye entre dos alturas de datos/, donde z crece hacia los puentes. */
function extruye(f: Shape, [z0 = 0, z1 = 0]: number[], bisel = 0): BufferGeometry {
  const g = new ExtrudeGeometry(f, { depth: z1 - z0 - 2 * bisel, curveSegments: 72, bevelEnabled: bisel > 0, bevelSize: bisel, bevelThickness: bisel, bevelOffset: -bisel, bevelSegments: 2 }); return g.translate(0, 0, -z1 + bisel);
}
function redondeado(x0: number, y0: number, x1: number, y1: number, r: number, f: Path = new Shape()): Path {
  f.moveTo(x0 + r, y0).lineTo(x1 - r, y0).absarc(x1 - r, y0 + r, r, -Math.PI / 2, 0).lineTo(x1, y1 - r).absarc(x1 - r, y1 - r, r, 0, Math.PI / 2).lineTo(x0 + r, y1).absarc(x0 + r, y1 - r, r, Math.PI / 2, Math.PI).lineTo(x0, y0 + r).absarc(x0 + r, y0 + r, r, Math.PI, 1.5 * Math.PI); return f;
}
function corona(re: number, ri: number): Shape { const s = new Shape().absarc(0, 0, re, 0, VUELTA); if (ri) s.holes.push(new Path().absarc(0, 0, ri, 0, VUELTA, true)); return s as Shape; }

/** Dibuja en un cuadrado de lado 2·radio, en mm, con el origen en el eje y la y hacia arriba. */
function lamina(radio: number, lado: number, pinta: (c: CanvasRenderingContext2D) => void): CanvasTexture {
  const l = document.createElement('canvas'); l.width = l.height = lado; const c = l.getContext('2d'); if (!c) throw new Error('El navegador no permite dibujar en 2D');
  c.scale(lado / 2 / radio, lado / 2 / radio); c.translate(radio, radio); c.textAlign = 'center'; c.textBaseline = 'middle'; pinta(c);
  const t = new CanvasTexture(l); t.colorSpace = SRGBColorSpace; t.anisotropy = 8; return t;
}
const letra = (c: CanvasRenderingContext2D, alto: number, estilo = '600'): void => { c.font = `${estilo} ${alto * 1.38}px "Helvetica Neue", Arial, sans-serif`; };

/** Cara impresa de un disco: gira con su pieza. */
function rotulo(m: Modelo, d: Datos, ref: string, re: number, ri: number, n: number, texto: (i: number) => string, r: number, alto: number): Mesh {
  const t = lamina(re, 2048, (c) => {
    c.fillStyle = '#eceae3'; c.fillRect(-re, -re, 2 * re, 2 * re); c.fillStyle = '#16181a'; letra(c, alto, '700');
    // El primero queda a las 3 y los siguientes van en sentido horario, para que el disco avance en el antihorario
    for (let i = 0; i < n; i++) { c.save(); c.rotate(VUELTA * i / n); c.fillText(texto(i), r, 0.04 * alto); c.restore(); }
  });
  const g = new RingGeometry(ri, re, 128), malla = new Mesh(g, new MeshStandardMaterial({ map: t, roughness: 0.75, metalness: 0 })), p = pieza(d, ref), q = g.getAttribute('position'), uv = g.getAttribute('uv');
  for (let i = 0; i < q.count; i++) uv.setXY(i, q.getX(i) / re / 2 + 0.5, q.getY(i) / re / 2 + 0.5);
  malla.position.z = -(p.altura.valor[0] as number) + 0.004; malla.name = ref; m.piezas.find((k) => k.ref === ref)?.objeto.add(malla); return malla;
}

export function crearExterior(d: Datos, m: Modelo): Exterior {
  const esfera = new Group(), caja = new Group(), segundero = new Group(), aro = new Group(), pon = (g: Group, b: BufferGeometry, mat: MeshStandardMaterial | MeshBasicMaterial): Mesh => { const k = new Mesh(b, mat); g.add(k); return k; };
  const { ventana: v, indices: ix, minutos: mi, manecillas: mn, aro: ar, caja: cj } = x, R = x.esfera.radio.valor, zE = x.esfera.z.valor;

  // Esfera con su ventana
  const [vx0 = 0, vx1 = 0] = v.x.valor, [hx0 = 0, hx1 = 0] = v.hueco.valor, hv = v.altoHueco.valor / 2, plano = corona(R, x.esfera.agujero.valor), [ev = 0, eh = 0] = v.esquina.valor, medioB = v.barra.valor / 2, [luzL = 0, luzP = 0] = ix.luz.valor;
  plano.holes.push(redondeado(hx0, -hv, hx1, hv, eh, new Path()));
  pon(esfera, extruye(plano, zE), new MeshStandardMaterial({ color: new Color(x.esfera.color.valor), metalness: 0.25, roughness: 0.62 }));
  const marco = redondeado(vx0, -v.alto.valor / 2, vx1, v.alto.valor / 2, ev) as Shape; marco.holes.push(redondeado(hx0, -hv, hx1, hv, eh, new Path())); pon(esfera, extruye(marco, ix.z.valor, v.bisel.valor), plata);
  const barra = redondeado(v.corte.valor - medioB, -hv, v.corte.valor + medioB, hv, medioB / 6) as Shape; pon(esfera, extruye(barra, v.zBarra.valor), plata);
  for (let i = 0; i < 12; i++) {
    if (i === 3) continue; // ahí está la ventana
    const a = ix[i === 0 ? 'ancho12' : 'ancho'].valor / 2, f = redondeado(ix.interior.valor, -a, ix.exterior.valor, a, ix.esquina.valor) as Shape, k = pon(esfera, extruye(f, ix.z.valor, ix.bisel.valor), plata), g = (90 - 30 * i) * RAD; k.rotation.z = g;
    const l = pon(esfera, new BoxGeometry(luzL, a, 0.02), crema); l.position.set(Math.cos(g) * (ix.exterior.valor - luzP), Math.sin(g) * (ix.exterior.valor - luzP), -(ix.z.valor[0] ?? 0) + 0.005); l.rotation.z = g;
  }
  const [fina = 0, gruesa = 0] = mi.trazo.valor, [m0 = 0, m1 = 0] = mi.marcasEsfera.valor;
  const impresa = lamina(R, 2048, (c) => {
    c.fillStyle = '#dcdcd4'; c.strokeStyle = '#dcdcd4';
    for (const t of x.textos) {
      const alto = t.alto.valor; letra(c, alto, `${t.cursiva ? 'italic ' : ''}${t.relieve ? '700' : '600'}`);
      if (!t.arco) { c.letterSpacing = `${alto * 0.12}px`; c.fillText(t.texto, 0, -t.y.valor); c.letterSpacing = '0px'; continue; }
      const [antes = '', despues = ''] = t.texto.split(' - '), rr = -t.y.valor, paso = alto * 0.95 / rr;
      for (const [s, a0] of [[antes, 7.5 * RAD + antes.length * paso], [`-${despues}`, -6 * RAD]] as const) [...s].forEach((k, i) => { c.save(); c.rotate(a0 - i * paso); c.fillText(k, 0, rr); c.restore(); });
    }
    c.lineWidth = fina; for (let i = 0; i < 60; i++) if (i % 5) { c.save(); c.rotate(VUELTA * i / 60); c.beginPath(); c.moveTo(0, -R + m0); c.lineTo(0, -R + m1); c.stroke(); c.restore(); }
  });
  const cara = pon(esfera, new CircleGeometry(R, 96), new MeshBasicMaterial({ map: impresa, transparent: true, depthWrite: false })); cara.position.z = -(zE[0] ?? 0) + 0.006; cara.renderOrder = 1;
  const oscuro = lamina(mi.exterior.valor, 1536, (c) => { c.fillStyle = '#23252a'; c.fillRect(-20, -20, 40, 40); c.strokeStyle = '#e4e4de'; for (let i = 0; i < 60; i++) { c.lineWidth = i % 5 ? fina : gruesa; c.save(); c.rotate(VUELTA * i / 60); c.beginPath(); c.moveTo(0, -mi.exterior.valor); c.lineTo(0, -mi.interior.valor); c.stroke(); c.restore(); } });
  const gm = extruye(corona(mi.exterior.valor, mi.interior.valor), mi.z.valor), qm = gm.getAttribute('position'), um = gm.getAttribute('uv'); for (let i = 0; i < qm.count; i++) um.setXY(i, qm.getX(i) / mi.exterior.valor / 2 + 0.5, qm.getY(i) / mi.exterior.valor / 2 + 0.5);
  pon(esfera, gm, new MeshStandardMaterial({ map: oscuro, roughness: 0.6 }));

  // Aro de alarma: gira con la pieza 8608991
  const re = ar.exterior.valor, ri = ar.interior.valor + 0.05, zA = ar.z.valor; pon(aro, extruye(corona(re, ri), zA, ar.bisel.valor), plata);
  const n = ar.estrias.valor, [eAncho = 0, eAlto = 0] = ar.estria.valor, estrias = new InstancedMesh(new BoxGeometry(re - ri - 0.3, eAncho, eAlto), plata, n), mt = new Matrix4();
  for (let i = 0; i < n; i++) estrias.setMatrixAt(i, mt.makeRotationZ(VUELTA * i / n).setPosition(Math.cos(VUELTA * i / n) * (re + ri) / 2, Math.sin(VUELTA * i / n) * (re + ri) / 2, -(zA[0] ?? 0)));
  aro.add(estrias);
  const [tw = 0, th = 0] = ar.triangulo.valor, [cw = 0, ch = 0] = ar.trianguloClaro.valor, [s0 = 0, s1 = 0] = ar.zMarca.valor, z0 = zA[0] ?? 0, triangulo = (w: number, h: number, base: number): Shape => new Shape().moveTo(-w / 2, base).lineTo(w / 2, base).lineTo(0, base - h).closePath() as Shape;
  pon(aro, extruye(redondeado(-tw / 2, ri + 0.05, tw / 2, Math.min(re - 0.05, ri + th), 0.1) as Shape, [z0 - s0, z0]), new MeshStandardMaterial({ color: new Color(ar.color.valor), roughness: 0.55 }));
  pon(aro, extruye(triangulo(tw * cw, th * ch, Math.min(re, ri + th) - 0.15), [z0 - s0 - s1, z0 - s0]), crema); esfera.add(aro);

  // Agujas
  const manecilla = (q: { largo: { valor: number }; cola: { valor: number }; ancho: { valor: number }; z: { valor: number[] }; cubo: { valor: number }; luz?: { valor: number[] } }): Group => {
    const g = new Group(), a = q.ancho.valor / 2, [u0 = 0, u1 = 0] = q.z.valor; pon(g, extruye(redondeado(-a, -q.cola.valor, a, q.largo.valor, Math.min(a * 0.6, 0.3)) as Shape, [u0, u1], Math.min(0.05, a / 3)), plata); pon(g, extruye(corona(q.cubo.valor, mn.eje.valor), [u0 - 0.02, u1]), plata);
    if (q.luz) pon(g, extruye(redondeado(-a * 0.45, q.luz.valor[0] ?? 0, a * 0.45, q.luz.valor[1] ?? 0, 0.05) as Shape, [u0 - 0.012, u0]), crema); return g;
  };
  const hora = manecilla(mn.hora), minuto = manecilla(mn.minuto);
  segundero.add(...manecilla(mn.segundo).children); esfera.add(hora, minuto, segundero);

  // Rótulos de los discos
  const f = pieza(d, '801805').cuerpos, dia = pieza(d, '870805').cuerpos[0], rf = f.find((k) => k.tipo === 'disco'), nd = dientes(d, { ref: '870805', parte: 'rueda' });
  const rotulos = [
    rotulo(m, d, '801805', rf?.radio ?? 0, rf?.interior ?? 0, dientes(d, { ref: '801805', parte: 'rueda' }), (i) => String(i + 1), x.fechas.radio.valor, x.fechas.alto.valor),
    rotulo(m, d, '870805', dia?.radio ?? 0, dia?.interior ?? 0, nd, (i) => x.dias.textos.valor[i % 7] ?? '', x.dias.radio.valor, x.dias.alto.valor),
  ];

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
      hora.rotation.z = e.angulos['271805'] ?? 0; hora.position.z = e.posturas['271805']?.z ?? 0; minuto.rotation.z = e.angulos['225805'] ?? 0; segundero.rotation.z = e.angulos['241805'] ?? 0; aro.rotation.z = e.angulos['8608991'] ?? 0;
    },
  };
}
