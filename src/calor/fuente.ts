/** Con qué se calienta cada casa: una sola decisión para toda la app. Se guarda en `calor`, casa por casa. Sin DOM. */
import { lee } from '../comun/util';
export type Fuente = 'lena' | 'pellet' | 'gas' | 'paraf' | 'elec' | 'cohete' | 'rusa' | 'campana' | 'cocina' | 'bomba' | 'geo' | 'no';
export const FUE: Record<Fuente, string> = { lena: 'Estufa a leña de fierro', pellet: 'Estufa a pellet', gas: 'Calefactor a gas con salida afuera', paraf: 'Estufa a parafina con salida afuera', elec: 'Calefactores eléctricos', cohete: 'Estufa cohete con banco', rusa: 'Estufa rusa', campana: 'Estufa de campana', cocina: 'Cocina a leña con muro caliente', bomba: 'Bomba de calor con aire', geo: 'Bomba de calor con el suelo', no: 'Sin calefacción' };
/** Las que se construyen o compran en Calefacción. Las demás van en Agua, luz y estufa. */
export const PROPIAS = ['cohete', 'rusa', 'campana', 'cocina', 'bomba', 'geo'] as const;
export const esPropia = (f: unknown): f is typeof PROPIAS[number] => (PROPIAS as readonly unknown[]).includes(f);
/** Las que se compran en Agua, luz y estufa. */
export const deInstal = (f: unknown) => esFuente(f) && f != 'no' && !esPropia(f);
export const esFuente = (f: unknown): f is Fuente => typeof f == 'string' && Object.hasOwn(FUE, f);
export const quema = (f: string) => ['lena', 'cohete', 'rusa', 'campana', 'cocina'].includes(f);
const obj = (g: any) => !!g && typeof g == 'object' && !Array.isArray(g);
/** Lo guardado de una casa: la que se mira va arriba y las demás en `por`. */
export const suyo = (k: string, g: any): any => !obj(g) ? null : g.casa == k ? g : obj(g.por) && Object.hasOwn(g.por, k) && obj(g.por[k]) ? g.por[k] : null;
/** Calefacción de una casa. El clima bajado es uno para todas. */
export function calorDe(k: string, g: any = lee('calor')): any { const x = suyo(k, g); return !x ? null : x == g ? g : { ...x, casa: k, clima: g.clima, lugar: g.lugar } }
/** Lo decidido, o nada. Sin decisión guardada vale la primera fuente marcada en Calefacción y, si no hay, la estufa de Agua, luz y estufa. Con `est0` esa casa todavía no la elige. */
export function fuenteDe(k: string, g: any = lee('calor'), i: any = lee('instal')): Fuente | null {
  const C = suyo(k, g), h: unknown[] = Array.isArray(C?.hace) ? C.hace : []; if (esFuente(C?.fu) && (!esPropia(C.fu) || h.includes(C.fu))) return C.fu;
  const p = h.find(esPropia); if (p) return p; const x = suyo(k, i), e = x?.est; return !x?.est0 && esFuente(e) ? e : null;
}
/** Cambia la fuente: sale la anterior de lo que se va a hacer y entra la nueva. Lo demás queda como apoyo. */
export function conFuente<H extends string>(hace: H[], antes: Fuente | undefined, f: Fuente): H[] { const l = hace.filter(x => x != antes && x != f); return esPropia(f) ? [f as unknown as H, ...l] : l }
