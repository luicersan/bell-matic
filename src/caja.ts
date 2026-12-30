import { AdditiveBlending, BufferAttribute, BufferGeometry, CatmullRomCurve3, Color, DoubleSide, Group, LatheGeometry, type Material, Mesh, MeshPhysicalMaterial, MeshStandardMaterial, Path, Shape, ShapeGeometry, Vector2, Vector3 } from 'three';
import x from '../datos/exterior.json';
import { extruye, RAD, VUELTA } from './esfera';
import { circulo, crece, rectangulo, type Region, resta, sector, trozos, une } from './poligonos';

/**
 * La caja: cuerpo con asas, bisel, cristal acrílico, fondo grabado, corona y botón de las 2.
 * Todo sale de datos/exterior.json, medido en fotos propias. En datos/, z crece hacia el fondo; en la escena, hacia la esfera.
 */
export interface Caja { caja: Group; corona: Group; boton: Group }
type Par = [number, number];
type Punto = [number, number, number];

const pulido = new MeshStandardMaterial({ color: 0xd3d5d6, metalness: 1, roughness: 0.17 }), satinado = new MeshStandardMaterial({ color: 0xc9cac8, metalness: 1, roughness: 0.36 }), hueco = new MeshStandardMaterial({ color: 0x8d8c86, metalness: 1, roughness: 0.5 });
const pares = (v: number[][]): Par[] => v.map(([a = 0, b = 0]) => [a, b]);
const mezcla = (a: number, b: number, t: number): number => a + (b - a) * t;

/** Lee una columna de una tabla por su primera, con una curva que no se pasa de los valores dados. */
function lee(t: number[][], a: number, col: number): number {
  const n = t.length, X = (i: number): number => t[i]?.[0] ?? 0, Y = (i: number): number => t[i]?.[col] ?? 0, d = (i: number): number => (Y(i + 1) - Y(i)) / (X(i + 1) - X(i));
  if (a <= X(0)) return Y(0); if (a >= X(n - 1)) return Y(n - 1);
  const m = (i: number): number => { if (i === 0) return 0; if (i === n - 1) return d(n - 2); const p = d(i - 1), q = d(i); return p * q <= 0 ? 0 : 2 * p * q / (p + q); };
  let i = 0; while (a > X(i + 1)) i++; const h = X(i + 1) - X(i), u = (a - X(i)) / h;
  return Y(i) * (1 + 2 * u) * (1 - u) ** 2 + h * m(i) * u * (1 - u) ** 2 + Y(i + 1) * u * u * (3 - 2 * u) - h * m(i + 1) * u * u * (1 - u);
}

/** Paño liso de n × m tramos: las aristas vivas están solo en sus bordes. `f` da puntos de datos/. */
function pano(n: number, m: number, f: (i: number, j: number) => Punto): BufferGeometry {
  const v = new Float32Array((n + 1) * (m + 1) * 3), t: number[] = [], g = new BufferGeometry();
  for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const [a, b, c] = f(i, j); v.set([a, b, -c], (i * (m + 1) + j) * 3); }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j, b = a + m + 1; t.push(a, b, a + 1, b, b + 1, a + 1); }
  g.setIndex(t); g.setAttribute('position', new BufferAttribute(v, 3)); g.computeVertexNormals(); return g;
}
/** Revolución alrededor del eje del reloj. Los puntos [radio, z] van de atrás adelante: así mira hacia fuera. */
const gira = (p: Par[], n = 200): BufferGeometry => new LatheGeometry(p.map(([r, z]) => new Vector2(r, -z)), n).rotateX(Math.PI / 2);
/** Igual, con arista en todos los puntos. */
const tramos = (p: Par[], n = 200): BufferGeometry[] => p.slice(1).map((q, i) => gira([p[i] as Par, q], n));
const formas = (r: Region): Shape[] => trozos(r).map(([f = [], ...h]) => { const s = new Shape(f.map((q) => new Vector2(q.x, q.y))); s.holes = h.map((k) => new Path(k.map((q) => new Vector2(q.x, q.y)))); return s; });

export function crearCaja(zCorona: number, zBoton: number, haciaBoton: number): Caja {
  const c = x.caja, caja = new Group(), pon = (b: BufferGeometry | BufferGeometry[], mat: Material, g = caja): Mesh[] => (Array.isArray(b) ? b : [b]).map((k) => { const m = new Mesh(k, mat); g.add(m); return m; });

  // ---- cuerpo: cada costado es una curva con dos caras, separadas por una arista que llega a la punta de las asas
  const alt = c.alturas.valor, arr = c.arriba.valor, [ch0 = 0, ch1 = 0] = c.chaflan.valor, mete = c.mete.valor, dentro = c.hueco.valor, R = c.nucleo.valor, medio = c.contorno.valor.map(([a = 0, b = 0]): Par => [b, a]), punta = medio[0]?.[1] ?? 0, quiebro = Math.sqrt(R * R - dentro * dentro);
  const curva = new CatmullRomCurve3([...medio, ...medio.slice(0, -1).reverse().map(([a, b]): Par => [a, -b])].map(([a, b]) => new Vector3(a, b, 0)), false, 'centripetal'); curva.arcLengthDivisions = 1200;
  const chaflan = (y: number): number => mezcla(ch0, ch1, (Math.abs(y) / punta) ** 2);
  const desde = (y: number): number => (Math.abs(y) < quiebro ? Math.sqrt(R * R - y * y) : dentro), [rc = 0, xc = 0, rb = 0, xb = 0] = c.rebajes.valor;
  for (const lado of [0, 1]) { // el de las 3, con sus dos rebajes, y el de las 9
    const N = lado ? 160 : 400, M = lado ? 8 : 28, O = curva.getSpacedPoints(N), T = O.map((_, i) => curva.getTangentAt(i / N));
    const pica = ([a, b, z]: Punto): Punto => {
      for (const [r, tope, ang, eje] of [[rc, xc, 0, zCorona], [rb, xb, haciaBoton, zBoton]] as const) {
        const l = a * Math.cos(ang) + b * Math.sin(ang), t = b * Math.cos(ang) - a * Math.sin(ang), d = Math.hypot(t, z - eje); if (lado || l < tope || d > r + 0.35) continue;
        const baja = (l - tope) * (1 - Math.min(1, Math.max(0, (d - r) / 0.35)) ** 2); a -= baja * Math.cos(ang); b -= baja * Math.sin(ang);
      }
      return lado ? [-a, -b, z] : [a, b, z];
    };
    // `s` es lo que el punto se mete hacia dentro desde el contorno
    const borde = (i: number, s: number, z: number): Punto => { const p = O[i] as Vector3, t = T[i] as Vector3, k = Math.min(s, Math.max(0, p.x - dentro) + (Math.abs(t.y) < 0.7 ? s : 0)); return [Math.max(dentro, p.x + t.y * k), p.y - t.x * k, z]; };
    const y = (i: number): number => Math.abs(O[i]?.y ?? 0), canto = (i: number): Punto => borde(i, chaflan(y(i)), 0), flanco = (i: number, j: number): Punto => { const u = j / M, a = u * Math.PI / 2; return borde(i, chaflan(y(i)) * mezcla(1 - u, 1 - Math.sin(a), 0.45), mezcla(lee(alt, Math.abs(canto(i)[1]), 1), lee(alt, y(i), 2), mezcla(u, 1 - Math.cos(a), 0.45))); };
    const bajo = (i: number, j: number): Punto => borde(i, mete * (j / M) ** 1.5, mezcla(lee(alt, y(i), 2), lee(alt, y(i), 3), j / M));
    const cara = (j: number, m: number, k: Punto, z: number): Punto => { const u = j / m, a = Math.min(desde(k[1]), k[0]); return [mezcla(a, k[0], u), k[1], mezcla(z, k[2], u) - 0.12 * Math.sin(Math.PI * u) * (z < k[2] ? 1 : 0)]; };
    pon(pano(N, M, (i, j) => pica(flanco(i, j))), pulido); pon(pano(N, M, (i, j) => pica(bajo(i, j))), pulido);
    pon(pano(N, 8, (i, j) => { const k = flanco(i, 0); return pica(cara(j, 8, k, lee(arr, Math.abs(k[1]), 1))); }), satinado);
    pon(pano(N, 4, (i, j) => { const k = bajo(N - i, M); return pica(cara(j, 4, k, k[2])); }), satinado);
    // Paredes entre las que va la correa
    for (const s of [1, -1]) {
      const f = new Shape(), extremo = s > 0 ? 0 : N, q: Par[] = []; for (let i = 0; i <= 24; i++) { const a = mezcla(quiebro, Math.abs(flanco(extremo, 0)[1]), i / 24); q.push([a, lee(arr, a, 1)]); }
      for (let j = 0; j <= M; j++) { const k = flanco(extremo, j); q.push([Math.abs(k[1]), k[2]]); } for (let j = 1; j <= M; j++) { const k = bajo(extremo, j); q.push([Math.abs(k[1]), k[2]]); } for (let i = 0; i <= 24; i++) { const a = mezcla(punta, quiebro, i / 24); q.push([a, lee(alt, a, 3)]); }
      q.forEach(([a, b], i) => { if (i) f.lineTo(a, b); else f.moveTo(a, b); });
      const g = new ShapeGeometry(f), w = g.getAttribute('position'), e = lado ? -1 : 1; for (let i = 0; i < w.count; i++) w.setXYZ(i, e * dentro, e * s * w.getX(i), -w.getY(i)); g.computeVertexNormals(); const m = pon(g, satinado)[0]; if (m) (m.material = satinado.clone()).side = DoubleSide;
    }
  }
  const cima = arr[0]?.[1] ?? 0, suelo = alt[0]?.[3] ?? 0, [ra = 0, za = 0] = c.aroFondo.valor, paso = c.paso.valor;
  const [rr = 0, zr = 0] = c.ranuraFondo.valor, ba = (ra - rr) / 2; pon(tramos([[paso, zr], [rr, zr]]), hueco); pon([...tramos([[rr, zr], [rr, za]]), ...tramos([[rr, za], [ra - ba, za], [ra, za - ba], [ra, suelo], [R, suelo], [R, cima], [paso, cima]])], pulido);

  // ---- bisel y, por dentro, el canto del cristal: a través de él se ve una franja lisa
  const bi = pares(c.bisel.valor); pon(gira(bi.slice(0, 2)), hueco); pon(gira(bi.slice(1, 3)), pulido); pon(gira(bi.slice(2, 5)), pulido); pon(gira(bi.slice(4, 6)), hueco); pon(gira(bi.slice(5)), pulido);
  const cr = c.cristal, canto = pares(cr.canto.valor), [r1 = 0, z1 = 0] = canto.at(-1) ?? [], [aspereza = 0, fuerza = 0] = cr.brillo.valor, [oCanto = 0, oFranja = 0] = cr.tapa.valor, [f0 = 0, f1 = 0] = cr.franja.valor, sube = cr.cupula.valor;
  const cupula = Array.from({ length: 25 }, (_, i): Par => { const r = r1 * (1 - i / 24); return [r, z1 - sube * (1 - (r / r1) ** 2)]; });
  // Solo suma reflejos a lo que hay debajo: ni lo tapa ni obliga a dibujar la escena dos veces, que en el teléfono pesa
  const reflejo = new MeshPhysicalMaterial({ color: 0x000000, metalness: 0, roughness: aspereza, specularIntensity: fuerza, transparent: true, blending: AdditiveBlending, depthWrite: false });
  const tinte = (color: string, opacity: number): MeshStandardMaterial => new MeshStandardMaterial({ color: new Color(color), metalness: 0.2, roughness: 0.35, transparent: true, opacity, depthWrite: false, side: DoubleSide });
  pon(gira([[f1, cr.franjaZ.valor], [f0, cr.franjaZ.valor]]), tinte(cr.colorFranja.valor, oFranja)).forEach((m) => { m.renderOrder = 4; });
  pon(gira(canto), tinte(cr.tinte.valor, oCanto)).forEach((m) => { m.renderOrder = 5; }); pon([gira(canto), gira(cupula)], reflejo).forEach((m) => { m.renderOrder = 6; });

  // ---- fondo: aro con seis muescas, escalón y centro grabado
  const fo = c.fondo, k = pares(fo.canto.valor), [e0 = 0] = k[0] ?? [], z3 = k.at(-1)?.[1] ?? 0, z2 = k[1]?.[1] ?? 0, r2 = k.at(-1)?.[0] ?? 0, r3 = k.at(-2)?.[0] ?? 0, [mr = 0, mw = 0, mh = 0] = fo.muesca.valor, muescas: Region[] = [];
  // El reloj se ve por detrás con las 12 abajo: ahí el ángulo empieza a contar en las 6
  const ang = (g: number): number => g * RAD - Math.PI / 2; for (let i = 0; i < fo.muescas.valor; i++) { const a = ang(360 * i / fo.muescas.valor + fo.torcida.valor); muescas.push(rectangulo(4, mw, (mr + 2) * Math.cos(a), (mr + 2) * Math.sin(a), a)); }
  const quita = (r: Region): Region => resta(r, une(...muescas)), z4 = z3 - mh;
  pon(extruye(formas(resta(circulo(e0), circulo(r2))), [za, z4]), hueco); pon(extruye(formas(quita(resta(circulo(e0), circulo(r3)))), [z4, z2]), pulido); pon(extruye(formas(quita(resta(circulo(r3), circulo(r2)))), [z4, z3]), pulido);
  const es = pares(fo.escalon.valor), [r5 = 0, z5 = 0] = es.at(-1) ?? []; pon(gira([...es].reverse()), pulido);
  const [cR = 0, w = 0] = fo.circulos.valor, [b0 = 0, b1 = 0, g0 = 0, g1 = 0] = fo.banda.valor, arco = (r: number): Region => sector(r + w / 2, r - w / 2, ang(g0), ang(g1)), tapa = (g: number): Region => rectangulo(b1 - b0 + w, w, (b0 + b1) / 2 * Math.cos(ang(g)), (b0 + b1) / 2 * Math.sin(ang(g)), ang(g));
  const [ox = 0, oy = 0, or = 0] = fo.ojoLogo.valor, trazos = (v: number[][][]): Region => une(...v.map((p): Region => [p.map(([a = 0, b = 0]) => ({ x: a, y: b }))]));
  const grabado = une(resta(circulo(cR + w / 2), circulo(cR - w / 2)), arco(b0), arco(b1), tapa(g0), tapa(g1), trazos(fo.grabados.valor), crece(resta(trazos(fo.logo.valor), circulo(or, ox, oy)), -fo.afina.valor));
  pon(extruye(formas(resta(circulo(r5), grabado)), [z5 - fo.hondo.valor, z5]), new MeshStandardMaterial({ color: 0xcfcfca, metalness: 1, roughness: 0.27 })); pon(gira([[0, z5 - fo.hondo.valor], [r5, z5 - fo.hondo.valor]]), new MeshStandardMaterial({ color: 0x85847c, metalness: 1, roughness: 0.45 }));

  // ---- corona y botón: se construyen de pie y se tumban hacia fuera
  const co = c.corona, bo = c.boton, corona = new Group(), boton = new Group(), tumba = (g: BufferGeometry): BufferGeometry => g.rotateZ(-Math.PI / 2), torno = (p: Par[], n = 72): BufferGeometry => tumba(new LatheGeometry(p.map(([r, l]) => new Vector2(r, l)), n));
  const D = co.estrias.valor, r6 = co.radio.valor, L0 = co.desde.valor, L1 = co.hasta.valor, ch = co.canto.valor, largo: Par[] = [[L0, ch], [L0 + ch, 0], [L1 - ch, 0], [L1 - ch / 3, ch / 3], [L1, ch]]; // estrías anchas de lomo redondo, separadas por surcos estrechos
  pon(pano(D * 12, largo.length - 1, (i, j) => { const a = VUELTA * i / D / 12, [l, menos] = largo[j] as Par, r = r6 - menos - co.hondo.valor * (1 - Math.abs(Math.sin(a * D / 2)) ** 0.7); return [l, r * Math.cos(a), -r * Math.sin(a)]; }), pulido, corona); pon(torno([[r6 - ch, 0], [0, 0]]).translate(L1 - 0.02, 0, 0), pulido, corona);
  pon(torno(pares(co.tapa.valor)).translate(co.hasta.valor, 0, 0), pulido, corona);
  const pb = pares(bo.perfil.valor), cortes = [0, ...bo.pliegues.valor, pb.length - 1]; for (let i = 0; i + 1 < cortes.length; i++) pon(torno(pb.slice(cortes[i], (cortes[i + 1] ?? 0) + 1)).translate(bo.fuera.valor, 0, 0), pulido, boton);
  corona.position.z = -zCorona; boton.position.z = -zBoton; boton.rotation.z = haciaBoton; caja.add(corona, boton);
  return { caja, corona, boton };
}
