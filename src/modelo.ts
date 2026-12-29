import { Color, Group, Mesh, MeshStandardMaterial } from 'three';
import type { Modelo } from '../juez/contrato';
import { centro, pieza, type Datos } from './datos';
import { geometriaPieza } from './geometria';
import { fases } from './tren';

/** Piezas ya construidas. La fase 2 amplía esta lista hasta cubrir datos/piezas.json. */
export const CONSTRUIDAS = ['205805', '224805', '231660', '241805', '251805'] as const;

const MATERIAL = {
  laton: (): MeshStandardMaterial => new MeshStandardMaterial({ color: new Color(0xd9b25a), metalness: 0.85, roughness: 0.42 }),
  acero: (): MeshStandardMaterial => new MeshStandardMaterial({ color: new Color(0xaab0b8), metalness: 0.85, roughness: 0.45 }),
};

export function crearModelo(d: Datos): Modelo {
  const raiz = new Group();
  const f = fases(d, { ref: '224805', parte: 'pinon' });
  const piezas = CONSTRUIDAS.map((ref) => {
    const p = pieza(d, ref), objeto = new Group();
    objeto.name = ref;
    for (const t of geometriaPieza(d, p, (parte) => f.get(`${ref}/${parte}`) ?? 0)) objeto.add(new Mesh(t.geometria, MATERIAL[t.metal]()));
    const [x, y] = centro(d, { ref, parte: 'rueda' });
    objeto.position.set(x, y, 0);
    raiz.add(objeto);
    return { ref, ejemplar: 0, objeto };
  });
  return {
    raiz, piezas,
    colocar(e) {
      for (const p of piezas) p.objeto.rotation.z = e.angulos[p.ref] ?? 0;
      raiz.updateMatrixWorld(true);
    },
  };
}
