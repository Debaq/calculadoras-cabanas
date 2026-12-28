/** Muebles de ejemplo de las cabañas, según su distribución. */
import { anota, calorEn, sinEstufa } from '../comun/calor3d';
import { Fijo, Hueco, Mueble, Rect, TipoM, amuebla } from '../comun/muebles';
import type { Estado, Modelo } from './modelo';
/** Con qué se llena una bodega, para ver cuánto cabe. */
const BODEGA: Record<string, TipoM[]> = { herra: ['banco', 'estante', 'cajas', 'estante'], apila: ['estante', 'estante', 'cajas', 'banco', 'cajas'], lena: ['lena', 'lena', 'lena'], pesado: ['cajas', 'cajas', 'cajas', 'estante', 'banco'] };
export const letra = (M: Modelo) => M.bod ? 'G' : M.arb ? 'B' : M.rue ? 'T' : M.pal ? 'P' : M.troncos ? 'K' : 'R';
export function muebles(S: Estado, M: Modelo): Mueble[] {
  const { em, L, W, y1 } = M, w = W / 2 - em, e = .045, d = S.dist, todo: Rect = { x0: -w, x1: w, y0: M.amp ? 0 : em, y1: L - em }, out: Mueble[] = [], pasos: Rect[] = [];
  S.vanos.filter(v => v.t == 'puerta').forEach(v => { const a = v.x - v.w / 2, b = v.x + v.w / 2, k = .85; pasos.push(v.c == 'F' ? { x0: a - W / 2, x1: b - W / 2, y0: 0, y1: em + k } : v.c == 'P' ? { x0: a - W / 2, x1: b - W / 2, y0: L - em - k, y1: L } : v.c == 'I' ? { x0: -W / 2, x1: -w + k, y0: a, y1: b } : { x0: w - k, x1: W / 2, y0: a, y1: b }) });
  M.tab.forEach(t => { if (t.p === undefined) return; const k = .75; pasos.push(t.x0 == t.x1 ? { x0: t.x0 - k, x1: t.x0 + k, y0: t.p - .42, y1: t.p + .42 } : { x0: t.p - .42, x1: t.p + .42, y0: t.y0 - k, y1: t.y0 + k }) });
  if (M.esc) pasos.push({ x0: M.esc.x - .32, x1: M.esc.x + .32, y0: M.yAlt - M.esc.run - .5, y1: M.yAlt + .1 });
  const hu = (R: Rect): Hueco[] => S.vanos.filter(v => v.t != 'puerta').flatMap(v => { const lat = v.c == 'I' || v.c == 'D', toca = v.c == 'F' ? !M.amp && R.y0 < em + .1 : v.c == 'P' ? R.y1 > L - em - .1 : v.c == 'I' ? R.x0 < -w + .1 : R.x1 > w - .1, c = v.x - (lat ? 0 : W / 2); return toca ? [{ lado: v.c, a: c - v.w / 2, b: c + v.w / 2, z: v.z }] : [] });
  const pta = S.vanos.find(v => v.t == 'puerta'), ent: [number, number] = pta ? pta.c == 'F' ? [pta.x - W / 2, 0] : pta.c == 'P' ? [pta.x - W / 2, L] : [pta.c == 'I' ? -w : w, pta.x] : [0, 0], bajo = (_: number, y: number) => M.La && y > M.yAlt - .1 ? M.zAltB : M.dos ? S.hm : Math.min(M.muros.I.alt(L / 2), M.muros.D.alt(L / 2));
  const cal = calorEn(letra(M)), pon = (R: Rect, q: (TipoM | Fijo)[], x: Rect[] = [], p = ent) => out.push(...amuebla(R, q, { pasos: [...pasos, ...x], huecos: hu(R), puerta: p, techo: bajo }));
  const estar0: TipoM[] = M.amp ? ['cama', 'ropero', 'sofa', 'comedor'] : !/dorm/.test(d) && !M.La ? M.aPiso < 14 ? ['cama', 'meson', 'refri', 'estufa', 'comedor'] : ['meson', 'cama', 'refri', 'comedor', 'sofa', 'estufa'] : ['meson', 'refri', 'sofa', 'comedor', 'estufa'], estar: (TipoM | Fijo)[] = [...cal.p, ...estar0.filter(t => t != 'estufa' || !sinEstufa(cal))], bano: TipoM[] = ['ducha', 'inodoro', 'lavamanos'], cama: TipoM[] = ['cama', 'ropero', 'velador'], xb = -W / 2 + em + S.wb, tp = M.tab.find(t => t.p !== undefined && t.y0 == t.y1)?.p ?? 0, fondo: [number, number] = [tp, y1];
  if (M.bod) pon(todo, BODEGA[S.guarda] ?? BODEGA.herra);
  else if (d == 'libre') pon(todo, estar);
  else if (d == 'bano') { pon({ ...todo, y1: y1 - e }, estar); pon({ ...todo, y0: y1 + e }, bano, [], fondo) }
  else if (d == 'dorm') { pon({ ...todo, y1: y1 - e }, estar); pon({ ...todo, y0: y1 + e, x1: xb - e }, bano, [], [xb, y1]); pon({ ...todo, y0: y1 + e, x0: xb + e }, cama, [], fondo) }
  else { const b: Rect = { x0: w - S.wb, x1: w, y0: y1 - 1.9, y1 }; pon({ ...todo, y1: y1 - e }, estar, [{ x0: b.x0 - e, x1: w, y0: b.y0 - e, y1 }, { x0: b.x0 - .85, x1: b.x0, y0: b.y0 + .5, y1: b.y0 + 1.4 }, { x0: -W / 4 - .45, x1: -W / 4 + .45, y0: y1 - .8, y1 }]); pon({ x0: b.x0 + e, x1: w, y0: b.y0 + e, y1: y1 - e }, bano, [], [b.x0, y1 - .95]); pon({ ...todo, y0: y1 + e, x1: -e }, cama, [{ x0: -W / 4 - .42, x1: -W / 4 + .42, y0: y1, y1: y1 + .75 }], [-W / 4, y1]); pon({ ...todo, y0: y1 + e, x0: e }, cama, [], [W / 4, y1]) }
  // en el altillo, solo donde se puede estar sentado
  if (M.La && !M.bod) { const lib = (x: number) => Math.min(M.bajo(x), M.H) - S.hl, xs = Array.from({ length: 41 }, (_, i) => -w + 2 * w * i / 40).filter(x => lib(x) > .75); if (xs.length > 1) out.push(...amuebla({ x0: xs[0], x1: xs[xs.length - 1], y0: Math.max(M.yAlt, em) + .5, y1: L - em }, ['cama'], { z: S.hl, puerta: [0, M.yAlt], huecos: hu({ ...todo }).map(v => ({ ...v, z: v.z - S.hl })) })) }
  anota(cal, out); return out;
}
