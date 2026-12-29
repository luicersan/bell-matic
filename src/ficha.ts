import type { Dato, Datos, Metal } from './datos';
import { pieza } from './datos';
import { CERTEZAS } from './materiales';

const PARTES: Record<string, string> = { rueda: 'Dientes de la rueda', pinon: 'Dientes del piñón', estrella: 'Puntas de la estrella' };
const MEDIDAS: Record<string, string> = { diametro: 'Diámetro', ancho: 'Ancho', alto: 'Largo', largo: 'Largo', radio: 'Radio', grosor: 'Grosor', rosca: 'Rosca', cana: 'Caña', cabeza: 'Alto de la cabeza', brazos: 'Brazos', diametroBarrilete: 'Diámetro del barrilete' };
const METALES: Record<Metal, string> = { laton: 'latón', acero: 'acero', niquel: 'niquelado', rubi: 'rubí', muelle: 'acero de muelle' };
const nodo = <K extends keyof HTMLElementTagNameMap>(t: K, texto = '', clase = ''): HTMLElementTagNameMap[K] => { const n = document.createElement(t); if (texto) n.textContent = texto; if (clase) n.className = clase; return n; };
const num = (n: number): string => n.toLocaleString('es-ES', { maximumFractionDigits: 2 });

/** Etiqueta de certeza: el color nunca va solo, siempre lleva su palabra. */
export function sello(certeza: keyof typeof CERTEZAS): HTMLElement { const s = nodo('span', certeza, 'sello'); s.style.setProperty('--tono', `#${CERTEZAS[certeza].color.toString(16).padStart(6, '0')}`); s.title = CERTEZAS[certeza].texto; return s; }

export function pintaFicha(caja: HTMLElement, d: Datos, ref: string, elige: (ref: string) => void): void {
  const p = pieza(d, ref), lista = nodo('dl'), fuentes = new Set<string>();
  const fila = (nombre: string, valor: string, x: Dato<unknown>): void => {
    const dd = nodo('dd'); dd.append(nodo('span', valor, 'valor'), sello(x.certeza)); if (x.nota) dd.append(nodo('small', x.nota)); lista.append(nodo('dt', nombre), dd); for (const f of x.fuente.split('+')) fuentes.add(f);
  };
  for (const [k, z] of Object.entries(p.dientes ?? {})) fila(PARTES[k] ?? k, `${z.valor}${z.margen ? ` ± ${z.margen}` : ''}`, z);
  for (const [k, m] of Object.entries(p.medidas)) fila(MEDIDAS[k] ?? k, k === 'brazos' ? String(m.valor) : `${num(m.valor)}${m.margen ? ` ± ${num(m.margen)}` : ''} mm`, m);
  const h = p.altura.valor, [a = 0, b = 0] = (Array.isArray(h[0]) ? h[0] : h) as number[];
  const c0 = p.posicion.valor[0] === 0 && p.posicion.valor[1] === 0;
  fila('Posición', p.posicion.margen ? `± ${num(p.posicion.margen)} mm` : c0 ? 'en el eje central' : p.posicion.certeza === 'estimado' ? 'sin medir' : p.engranaCon?.length ? 'fijada por los engranes' : 'sin margen conocido', p.posicion);
  fila('Forma', d.contornos[ref] ? 'contorno del catálogo' : 'cuerpos sencillos', p.formaCuerpos); if (d.contornos[ref]) fila('Orientación', `${num(p.giro.valor)}°${p.giro.margen ? ` ± ${num(p.giro.margen)}` : ''}`, p.giro);
  fila('Altura', `de ${num(a)} a ${num(b)} mm`, p.altura);
  fila('Metal', METALES[p.metal.valor], p.metal); for (const [k, m] of Object.entries(p.metalPartes ?? {})) fila(k === 'rueda' ? 'Metal de la rueda' : `Metal: ${k}`, METALES[m.valor], m);
  if (p.rubies) fila('Rubíes', String(p.rubies.valor), p.rubies);
  const cab = nodo('header'); cab.append(nodo('h2', p.nombre), nodo('p', `${p.sinReferencia ? 'Sin referencia propia' : /^[A-Z]/.test(p.ref) ? 'Sin referencia en la lista' : `Ref. ${p.ref}`} · ${p.nombreOriginal.valor}${p.cantidad > 1 ? ` · ${p.cantidad} unidades` : ''}`, 'tenue'));
  caja.replaceChildren(cab, nodo('p', p.funcion.valor), lista);
  if (p.engranaCon?.length) { const s = nodo('div', '', 'enlaces'); s.append(nodo('span', 'Engrana con', 'tenue')); for (const r of p.engranaCon) { const n = nodo('button', pieza(d, r).nombre, 'enlace'); n.type = 'button'; n.addEventListener('click', () => elige(r)); s.append(n); } caja.append(s); }
  const det = nodo('details'), ul = nodo('ul'); det.append(nodo('summary', 'Fuentes'), ul); for (const f of fuentes) ul.append(nodo('li', d.fuentes[f] ?? f)); caja.append(det);
}
