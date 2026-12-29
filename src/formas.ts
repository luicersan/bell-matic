import { type Cuerpo, type Datos, type Pieza } from './datos';
import { circulo, corona, corta, mueve, radio, rectangulo, type Region, resta, sector, une } from './poligonos';

const VUELTA = 2 * Math.PI, rad = (g: number): number => g * Math.PI / 180;

/** `muelle`: espirales, que la vista enrolla y desenrolla. */
export type Metal = 'laton' | 'acero' | 'niquel' | 'rubi' | 'muelle';
/** Región extruida entre dos alturas, en ejes locales de la pieza. `barrido`: lo que ocupa al moverse. `gira`: parte dentada, que no se vacía. */
export interface Prisma { area: Region; barrido: Region; z0: number; z1: number; metal: Metal; gira?: boolean }
/** Cuerpo de eje horizontal: sus prismas se extruyen a lo largo del eje, con el origen en la posición de la pieza. */
export interface Barra { prismas: Prisma[]; altura: number; angulo: number }
export interface Forma { prismas: Prisma[]; barras: Barra[] }

const polar = (r: number, a: number): { x: number; y: number } => ({ x: r * Math.cos(a), y: r * Math.sin(a) });

/** Contorno de engrane: fondo recto, flanco radial y cabeza ojival. `hueco`: el molde de un dentado interior. */
function perfil(d: Datos, z: number, m: number, clase: 'rueda' | 'pinon' | 'hueco', fase: number): Region {
  const q = d.calibre.perfilDiente, rp = m * z / 2, hueco = clase === 'hueco';
  const re = rp + m * (hueco ? q.pie : q.cabeza).valor, ri = Math.max(rp * 0.45, rp - m * (hueco ? q.cabeza : q.pie).valor);
  const grueso = clase === 'pinon' ? q.grosorPinon.valor : hueco ? Math.PI - q.grosorRueda.valor : q.grosorRueda.valor, medio = grueso * m / 2 / rp;
  const OJIVA = 5, s: Region[number] = [], alto = (h: number): number => (hueco ? medio : medio * Math.sqrt(1 - h * h * 0.94));
  for (let i = 0; i < z; i++) {
    const c = fase + VUELTA * i / z;
    s.push(polar(ri, c - medio));
    for (let k = 0; k <= OJIVA; k++) s.push(polar(rp + (re - rp) * k / OJIVA, c - alto(k / OJIVA)));
    for (let k = OJIVA; k >= 0; k--) s.push(polar(rp + (re - rp) * k / OJIVA, c + alto(k / OJIVA)));
    s.push(polar(ri, c + medio), polar(ri, c + VUELTA / z / 2));
  }
  return [s];
}

/** Rueda de escape: dientes de talón inclinados en el sentido de avance. */
function perfilEscape(d: Datos, z: number, re: number, fase: number): Region {
  const s: Region[number] = [];
  for (let i = 0; i < z; i++) for (const [r = 0, f = 0] of d.calibre.perfilEscape.silueta.valor) s.push(polar(r * re, fase + VUELTA / z * (i + f)));
  return [s];
}

/** Huecos entre brazos, si la rueda los lleva. */
function ventanas(d: Datos, n: number, rLlanta: number, m: number): Region {
  const q = d.calibre.perfilDiente, rCubo = m * q.cubo.valor, medio = m * q.brazo.valor / 2, r: Region = [];
  if (rLlanta - rCubo < 2 * m) return r;
  const de = Math.asin(medio / rLlanta), di = Math.asin(medio / rCubo);
  for (let i = 0; i < n; i++) {
    const a0 = VUELTA * i / n, a1 = VUELTA * (i + 1) / n, p: Region[number] = [];
    for (let k = 0; k <= 24; k++) p.push(polar(rLlanta, a0 + de + (a1 - a0 - 2 * de) * k / 24));
    for (let k = 0; k <= 12; k++) p.push(polar(rCubo, a1 - di - (a1 - a0 - 2 * di) * k / 12));
    r.push(p);
  }
  return r;
}

function engrane(d: Datos, p: Pieza, c: Cuerpo, fase: number): Region {
  const parte = c.parte ?? '', z = p.dientes?.[parte]?.valor, m = p.modulos?.[parte]?.valor;
  if (!z || !m) throw new Error(`${p.ref}: engrane sin dientes o módulo`);
  const escape = p.ref === '251805' && parte === 'rueda';
  let s = escape ? perfilEscape(d, z, z * m / 2, fase) : parte === 'estrella' ? estrella(z, z * m / 2, fase) : perfil(d, z, m, parte === 'pinon' ? 'pinon' : 'rueda', fase);
  const brazos = p.medidas.brazos?.valor;
  if (brazos && parte === 'rueda') {
    const q = d.calibre.perfilDiente, e = d.calibre.perfilEscape;
    s = resta(s, ventanas(d, brazos, escape ? z * m / 2 * e.llanta.valor : m * (z / 2 - q.llanta.valor), escape ? m * e.brazo.valor : m));
  }
  return c.interior ? resta(s, circulo(c.interior)) : s;
}

function estrella(z: number, r: number, fase: number): Region {
  const p: Region[number] = [];
  for (let i = 0; i < z; i++) { const a = fase + VUELTA * i / z; p.push(polar(r, a), polar(r * 0.66, a + VUELTA / z / 2)); }
  return [p];
}

function espiral(c: Cuerpo): Region {
  const { radio: re = 0, interior: ri = 0, vueltas: n = 1, grosor: g = 0 } = c, pasos = Math.ceil(n * 56), a: Region[number] = [], b: Region[number] = [];
  for (let i = 0; i <= pasos; i++) {
    const t = i / pasos, r = ri + g / 2 + (re - ri - g) * t;
    a.push(polar(r + g / 2, VUELTA * n * t)); b.push(polar(r - g / 2, VUELTA * n * t));
  }
  return [[...a, ...b.reverse()]];
}

/** Contorno del catálogo: se lleva su `origen` al eje, se voltea según la cara y se gira. */
function contorno(d: Datos, p: Pieza): Region {
  const k = d.contornos[p.ref]; if (!k) throw new Error(`${p.ref}: sin contorno`);
  const [ox = 0, oy = 0] = p.origen?.valor ?? [], a = rad(p.giro.valor), c = Math.cos(a), s = Math.sin(a);
  const pasa = (v: number[][]): Region => {
    const q = v.map(([x = 0, y = 0]) => { const u = (x - ox) * p.cara, w = y - oy; return { x: c * u - s * w, y: s * u + c * w }; });
    // El volteo y el dibujo pueden invertir el recorrido: se fuerza antihorario
    let area = 0; q.forEach((e, i) => { const f = q[(i + 1) % q.length] ?? e; area += e.x * f.y - f.x * e.y; });
    return [area < 0 ? q.reverse() : q];
  };
  return resta(une(pasa(k.contorno)), une(...k.agujeros.map(pasa)));
}

/** Latón a la vista en las fotos: tercera y segundos (jpm16) y aro del volante (jpm12, b7021-20). Las demás ruedas que se ven son grises. La de centro y el anillo, supuestos. */
const LATON = ['224805', '231660', '241805', '8608991'];
/** Rueda de sierra: la cara recta de cada diente mira hacia atrás, que es por donde la empujan los ganchos. Hondura dibujada: medio paso. */
function sierra(z: number, r: number): Region {
  const paso = VUELTA / z, ri = r * (1 - paso / 2); return [Array.from({ length: z }, (_, i) => [polar(ri, i * paso), polar(r, (i + 1) * paso)]).flat()];
}

function metal(p: Pieza, c: Cuerpo): Metal {
  if (c.rubi || p.capa === 'rubíes') return 'rubi';
  if (c.tipo === 'espiral') return 'muelle';
  if (p.vaciado) return 'niquel';
  return p.ref === '310470' || (c.parte === 'rueda' && LATON.includes(p.ref)) ? 'laton' : 'acero';
}

/** Dientes triangulares hacia dentro, como los del disco de fecha. */
function puntas(n: number, fuera: number, dentro: number, ancho: number, fase: number): Region {
  return Array.from({ length: n }, (_, i) => { const a = fase + VUELTA * i / n, m = Math.asin(ancho / 2 / fuera); return [polar(dentro, a), polar(fuera, a + m), polar(fuera, a - m)].reverse(); });
}

const restaPar = (a: [number, number], b: readonly number[]): [number, number] => [a[0] - (b[0] ?? 0), a[1] - (b[1] ?? 0)];

/** Todos los cuerpos de una unidad, en ejes locales: el origen es su posición y el ángulo cero, el de reposo. */
export function forma(d: Datos, p: Pieza, unidad: number, fase: (parte: string) => number): Forma {
  const f: Forma = { prismas: [], barras: [] }, pv = p.posicion.valor, base = (Array.isArray(pv[0]) ? pv[unidad] : pv) as number[] | undefined;
  const [px = NaN, py = NaN] = base ?? [];
  if (Number.isNaN(px + py)) throw new Error(`${p.ref}: la unidad ${unidad} no tiene posición`);
  const aLocal = ([x = 0, y = 0]: number[]): [number, number] => [x - px, y - py];
  for (const c of p.cuerpos) {
    if (c.unidad !== undefined && c.unidad !== unidad) continue;
    const fijo = c.parte ? p.centros?.[c.parte]?.valor : undefined, [x, y] = c.centro ? aLocal(c.centro) : fijo ? aLocal(fijo) : [0, 0];
    const n = c.parte ? p.dientes?.[c.parte]?.valor ?? 0 : 0, g = c.parte ? fase(c.parte) : 0, r = c.radio ?? 0;
    let area: Region, gira = false;
    switch (c.tipo) {
      case 'disco': {
        // Una rueda con dientes contados pero sin módulo no engrana con otra: es la de sierra
        const zs = p.dientes?.rueda?.valor, borde = zs && !p.modulos?.rueda && !p.cuerpos.some((k) => k.parte === 'rueda' || (k.radio ?? 0) > r);
        area = borde ? sierra(zs, r) : corona(r, c.interior); gira = !!borde; break;
      }
      case 'engrane': area = engrane(d, p, c, g); gira = true; break;
      case 'estrella': area = estrella(n, r, g); gira = true; break;
      case 'puntas': area = puntas(n, c.exterior ?? 0, c.interior ?? 0, c.ancho ?? 0, g); gira = true; break;
      case 'anillo': area = resta(circulo(c.exterior ?? 0), perfil(d, n, p.modulos?.[c.parte ?? '']?.valor ?? 0, 'hueco', g)); gira = true; break;
      case 'brazo': area = resta(rectangulo(c.largo ?? 0, c.ancho ?? 0), circulo(c.interior ?? 0)); gira = true; break;
      case 'espiral': area = espiral(c); gira = true; break;
      case 'contorno': area = contorno(d, p); break;
      case 'arco': area = sector(r, c.interior ?? 0, rad(c.angulos?.[0] ?? 0), rad(c.angulos?.[1] ?? 0)); break;
      case 'placa': { const [u, v] = aLocal(c.desde ?? []), l = Math.hypot(u - x, v - y); area = mueve(une(circulo(r), circulo(r, u - x, v - y), rectangulo(l, 2 * r, (u - x) / 2, (v - y) / 2, Math.atan2(v - y, u - x))), 0, 0); break; }
      // Chapa vertical: ancho a lo largo del eje horizontal, con un agujero en él. En su plano, +y mira a la esfera
      case 'lamina': { const [a = 0, b = 0] = c.z ?? [], h = c.alturaEje ?? 0; area = resta(rectangulo(c.largo ?? 0, b - a, 0, h - (a + b) / 2), circulo(c.interior ?? 0)); break; }
      case 'eje': area = c.corona ? une(...Array.from({ length: n }, (_, i) => sector(r, c.interior ?? r / 2, VUELTA * i / n, VUELTA * (i + 0.5) / n))) : c.parte ? resta(perfil(d, n, 2 * r / (n + 2 * d.calibre.perfilDiente.cabeza.valor), 'rueda', 0), circulo(c.interior ?? 0)) : corona(r, c.interior); break;
      default: throw new Error(`${p.ref}: forma «${c.tipo}» sin implementar`);
    }
    if (c.ranura) area = resta(area, rectangulo(3 * r, c.ranura));
    if (c.recorte) { const [cx = 0, cy = 0, re = 0, ri = 0] = c.recorte, [u, v] = aLocal([cx, cy]); area = corta(area, corona(re, ri, u, v)); }
    if (c.huecos) area = resta(area, c.huecos.flatMap(([re = 0, ri = 0, a = 0, b = 0]) => sector(re, ri, rad(a), rad(b))));
    if (c.muesca) { const [de = 0, w = 0] = c.muesca, a = rad(p.giro.valor); area = resta(area, rectangulo(9, w, (de + 4.5) * Math.cos(a), (de + 4.5) * Math.sin(a), a)); }
    if (c.taladros) area = resta(area, une(...c.taladros.map(([u = 0, v = 0, q = 0]) => circulo(q, ...restaPar(aLocal([u, v]), [x, y])))));
    if (c.tipo === 'eje' || c.tipo === 'lamina') {
      const m = c.desfase ?? 0, l = (c.tipo === 'eje' ? c.largo : c.ancho) ?? 0, altura = c.alturaEje ?? 0, angulo = rad(c.angulo ?? 0);
      let b = f.barras.find((q) => q.altura === altura && q.angulo === angulo); if (!b) f.barras.push(b = { prismas: [], altura, angulo });
      b.prismas.push({ area, barrido: c.tipo === 'eje' ? circulo(r) : area, z0: m - l / 2, z1: m + l / 2, metal: metal(p, c) });
      continue;
    }
    const [z0, z1] = c.z ?? [];
    if (z0 === undefined || z1 === undefined || z1 <= z0) throw new Error(`${p.ref}: altura no válida`);
    gira ||= c.gira ?? false;
    let barrido = gira ? corona(radio(area), c.tipo === 'anillo' ? (p.modulos?.rueda?.valor ?? 0) * n / 2 - 0.25 : c.interior ?? 0) : area;
    // Lo que gira descentrado barre un anillo entero
    if (c.centro && (c.gira || p.ref === '331610')) { const e = Math.hypot(x, y); barrido = mueve(corona(e + r, Math.max(0, e - r)), -x, -y); }
    if (p.capa === 'tubos') barrido = circulo(r); // su agujero sigue libre por debajo del tornillo
    let fin = mueve(barrido, x, y);
    const o = p.oscila?.valor, [a0 = 0, a1 = 0] = o ? [-o, o] : p.recorrido?.valor ?? [], pasos = Math.max(1, Math.ceil(rad(a1 - a0) * radio(fin) / 0.25));
    if (a1 > a0 && !gira) fin = une(...Array.from({ length: pasos + 1 }, (_, k) => mueve(fin, 0, 0, rad(a0 + (a1 - a0) * k / pasos))));
    if (p.desliza) { const w = rad(p.direccion?.valor ?? 0), n = 12, ds = p.desliza.valor, s0 = Math.min(...ds), s1 = Math.max(...ds); fin = une(...Array.from({ length: n + 1 }, (_, k) => { const q = s0 + (s1 - s0) * k / n; return mueve(fin, q * Math.cos(w), q * Math.sin(w)); })); }
    if (p.orbita) fin = une(...Array.from({ length: 12 }, (_, k) => { const w = VUELTA * k / 12, q = p.orbita?.valor ?? 0; return mueve(fin, q * Math.cos(w) - px, q * Math.sin(w) - py); }));
    if (p.arrastre) { const { pivote: [cx = 0, cy = 0], angulos: [b0 = 0, b1 = 0] } = p.arrastre.valor, m = Math.ceil(Math.abs(b1 - b0) / 4); fin = une(...Array.from({ length: m + 1 }, (_, k) => mueve(mueve(mueve(fin, px - cx, py - cy), 0, 0, rad(b0 + (b1 - b0) * k / m)), cx - px, cy - py))); }
    f.prismas.push({ area: mueve(area, x, y), barrido: fin, z0, z1, metal: metal(p, c), gira });
  }
  return f;
}
