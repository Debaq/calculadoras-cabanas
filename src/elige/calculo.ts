/** ¿Qué casa me conviene?: compara las nueve casas con los mismos m², precios, equipo y clima. No depende de la pantalla. */
import type { Refe, Item } from '../comun/precios';
import { clon, suma } from '../comun/util';
import { Clima, DEF as CALOR, anual, calcula, lena } from '../calor/calculo';
import { PUCON } from '../calor/climas';
import { ACC, Acceso, CERRO } from '../comun/terreno';
import { VENT } from '../confort/base';
import type { Casa } from '../confort/casas';
import type { Termica } from '../confort/termica';
import { Datos, Est as Obra, programa, tareas } from '../obra/calculo';
import { CASAS9, K, Mod, arma, estira } from './casas';
import { APARTE, refe } from './precios';

export { ACC };
export type Exper = 'nada' | 'algo' | 'mucha';
export type Prio = 'costo' | 'plazo' | 'facil' | 'lena';
export interface Est { plata: number; m2: number; /** de aquí a `nieve` sale de Mi terreno */ /** pendiente en % */ pend: number | null; bosque: boolean; agua: boolean; acc: Acceso; clima: Clima | null; /** kPa; 0 si no se acumula */ nieve: number; gente: number; hora: number; dias: string; exp: Exper; vive: boolean; mueve: boolean; valor: number; ins: number; luz: number; imp: number; prio: Prio }
export const DEF: Est = { plata: 20000000, m2: 35, pend: null, bosque: false, agua: false, acc: 'camion', clima: null, nieve: 0, gente: 3, hora: 7, dias: 'ls', exp: 'algo', vive: true, mueve: false, valor: 0, ins: 3000000, luz: 25000, imp: 10, prio: 'costo' };
const cerro = (S: Pick<Est, 'pend'>) => (S.pend ?? 0) > CERRO;
export const LIM: Record<string, [number, number]> = { plata: [0, 1e10], m2: [6, 150], gente: [1, 12], hora: [2, 12], valor: [0, 1e6], ins: [0, 1e9], luz: [0, 1e7], imp: [0, 60] };
export const EXP: Record<Exper, { n: string; q: number }> = { nada: { n: 'Nunca hemos construido', q: 1.5 }, algo: { n: 'Hemos hecho cosas', q: 1 }, mucha: { n: 'Alguien es maestro', q: .8 } };
export const PRI: Record<Prio, string> = { costo: 'Que cueste menos', plazo: 'Terminar antes', facil: 'Que sea fácil', lena: 'Gastar poca leña' };
/** Dificultad de 1 a 5 y su motivo. Es criterio propio. */
export const DIF: Record<K, [number, string]> = {
  Y: [2, 'Piezas livianas y repetidas. La corona y la lona piden cuidado.'], R: [2, 'Muros y techo de entramado, lo más conocido y con más ayuda a mano.'], A: [3, 'Pocas piezas distintas, pero marcos largos y pesados que se levantan entre varios.'], T: [3, 'Chica, pero cada kilo y cada centímetro cuentan.'],
  C: [4, 'Pide saber soldar y cortar acero, y un camión pluma.'], D: [4, 'Cortes en ángulo exactos y muchas juntas que sellar.'], K: [4, 'Troncos pesados, encuentros a mano y muros que bajan al secarse.'], P: [4, 'Trabajo en altura y apoyos largos bien arriostrados.'], B: [4, 'Todo se hace en altura y depende de la salud del árbol.']
};

/** El modelo más parecido en tamaño, alargado o acortado hacia los m² pedidos mientras su estructura resista. */
export function elige(k: K, S: Pick<Est, 'm2' | 'pend' | 'agua' | 'mueve' | 'nieve'>): { mod: Mod; s: any; mide: string } {
  const I = CASAS9[k]; let l = I.mods; const solo = (...ids: string[]) => { l = l.filter(m => ids.includes(m.id)) }, saca = (...ids: string[]) => { l = l.filter(m => !ids.includes(m.id)) };
  if (k == 'P') solo(S.agua ? 'marea' : cerro(S) ? 'ladera' : 'crecida'); if (k == 'T') { if (S.mueve) solo('ruedas', 'mini', 'ruedas8'); else solo('fija', 'patio') } if (k == 'C') saca('pilares', 'puente', 'voladizo'); if (k == 'Y' && !S.nieve) saca('nieve');
  const con = (m: Mod) => S.nieve ? { ...m.s, nieve: Math.max(S.nieve, m.s.nieve ?? 0) } : m.s, lej = (a: number) => Math.abs(Math.log(S.m2 / a)), t = l.map(m => { const s = con(m), a = I.casa(I.m.completa(clon(s))).piso; return { m, s, a, d: lej(a) } }).sort((a, b) => a.d - b.d);
  let r = { mod: t[0].m, s: t[0].s, mide: '', d: t[0].d }; if (!I.mide || r.d < .04) return r;
  for (const x of t.slice(0, 2)) { const q = Math.min(1.5, Math.max(.6, S.m2 / x.a)); for (const z of [q, q + (1 - q) * .3, q + (1 - q) * .6]) { if (lej(x.a * z) >= r.d - .01) break; const s = estira(k, x.s, z), a = arma(k, s), d = lej(a.K.piso); if (a.mal || d >= r.d) continue; r = { mod: x.m, s, mide: `${I.mide == 'L' ? 'largo' : 'diámetro'} ${String(s[I.mide]).replace('.', ',')} m`, d }; break } }
  return r;
}
export interface Nota { n: 'no' | 'ojo' | 'bien'; t: string }
/** Qué ayuda y qué estorba en este caso. `no` la deja fuera. */
export function notas(k: K, S: Est, piso: number, banos: number): Nota[] {
  const o: Nota[] = [], p = (n: Nota['n'], t: string) => o.push({ n, t }), d = DIF[k][0];
  if (k == 'B' && !S.bosque) p('no', 'Necesita árboles grandes y sanos donde quieres construir.'); if (k == 'B' && S.bosque) p('bien', 'Aprovecha los árboles que tienes.');
  if (S.agua) { if (k == 'P') p('bien', 'Es la única de la lista pensada para agua y crecidas.'); else p(k == 'B' ? 'ojo' : 'no', k == 'B' ? 'Mide hasta dónde sube el agua.' : 'Sus apoyos no están calculados para agua ni crecidas.') }
  if (cerro(S)) { if (k == 'P') p('bien', 'Los postes largos salvan la pendiente sin mover tierra.'); else if (k == 'C') p('ojo', 'El camión pluma necesita un lugar plano y firme al lado.'); else if (k == 'T') p('ojo', S.mueve ? 'El remolque necesita un lugar plano y camino para llegar.' : 'Hay que hacer una plataforma plana o usar pilotes largos.'); else if (k != 'B') p('ojo', 'Sus apoyos quedan de distinto alto. Escribe cuánto baja tu terreno en su calculadora y ella da el largo de cada uno.') }
  if (S.pend !== null && !cerro(S) && !S.agua && k == 'P') p('ojo', 'En terreno plano y seco pagas altura que no necesitas.'); if (S.bosque && k != 'B') p('ojo', 'Deja distancia a los árboles que puedan caer o quemarse.');
  if (S.acc != 'camion') { if (k == 'C') p('no', 'Sin camión grande no se puede llevar el container.'); if (k == 'K') p(S.acc == 'pie' ? 'no' : 'ojo', S.acc == 'pie' ? 'Los troncos pesan demasiado para llevarlos a mano.' : 'Los troncos piden varios viajes y una forma de levantarlos.'); if (k == 'T' && S.mueve) p('no', 'El remolque no tiene por dónde entrar.'); if (k == 'Y') p('bien', 'Todas sus piezas caben en una camioneta.') }
  if (S.acc == 'pie' && !['C', 'K', 'Y'].includes(k) && !(k == 'T' && S.mueve)) p('ojo', 'Hay que acarrear a mano madera, tableros y cemento.');
  if (S.mueve) { if (k == 'T') p('bien', 'Va sobre ruedas.'); else if (k == 'Y') p('bien', 'Se desarma y se lleva; la plataforma se queda.'); else if (k == 'C') p('ojo', 'Se puede mover con camión pluma, sin la terminación entre containers.'); else p('no', 'No se puede mover.') }
  if (S.gente < 3 && ['A', 'K'].includes(k)) p('ojo', S.gente == 1 ? 'Una persona sola no puede levantar sus piezas.' : 'Entre dos cuesta levantar sus piezas: pide ayuda o usa un tecle.'); if (S.gente == 1 && !['A', 'K', 'Y'].includes(k)) p('ojo', 'Una persona sola necesita ayuda para levantar muros o piezas grandes.');
  if (S.exp == 'nada' && d >= 4) p('ojo', 'Es difícil para una primera construcción.'); if (S.exp == 'nada' && d == 2) p('bien', 'Buena para una primera construcción.');
  if (S.vive) { if (k == 'Y') p('ojo', 'Para vivir todo el año, la lona se cambia cada cierto tiempo y el fieltro no puede mojarse.'); if (k == 'C') p('ojo', 'El acero condensa: el aislamiento va pegado y sin huecos.'); }
  if (!banos) p('ojo', 'El modelo no trae baño dibujado. Su costo sí está contado: falta ubicarlo.');
  if (S.nieve && ['Y', 'D'].includes(k)) p('ojo', k == 'Y' ? 'Con nieve hay que barrer el techo parejo.' : 'Con nieve, revisa los sellos cada año.');
  if (chica({ piso }, S.m2)) p('ojo', 'Es más chica de lo que pides.'); if (piso > S.m2 * 1.2) p('ojo', 'Es más grande de lo que pides.'); return o;
}
export interface Precio { x: Item; p: number; de: 'tuyo' | 'tienda' | 'estimado'; /** el de referencia, con su lugar y fecha */ r: Refe | null; v: number }
export interface Res { k: K; n: string; url: string; mod: string; mide: string; piso: number; banos: number; tipo: string; mat: number; mano: number; inst: number; imp: number; total: number; hh: number; sem: number; dif: number; porque: string; lena: number; notas: Nota[]; grupo: 0 | 1 | 2; sinPrecio: string[]; items: Precio[]; tienda: number }
export interface Fuentes { precio(x: Item): number; termica(k: string, K: Casa, partida?: boolean): Termica; datos(k: string, c: Casa, S: any): Datos }
/** Pasarse en menos de esto no cambia la decisión: el costo es un estimado. */
export const JUSTO = .01;
const cache = new Map<string, { a: ReturnType<typeof arma>; mod: Mod; mide: string }>();
export function una(k: K, S: Est, F: Fuentes): Res {
  const id = JSON.stringify([k, S.m2, cerro(S), S.agua, S.mueve, S.nieve]); let c = cache.get(id); if (!c) { const e = elige(k, S); c = { a: arma(k, e.s), mod: e.mod, mide: e.mide }; if (cache.size > 150) cache.clear(); cache.set(id, c) }
  const { a, mod, mide } = c, piso = a.K.piso, banos = a.K.banos, sinPrecio: string[] = [], items: Precio[] = [];
  for (const x of a.mat.flatMap(g => g.i)) { if (x.own || APARTE.test(x.nom)) continue; const p = F.precio(x), r = p ? null : refe(x); if (!p && !r) { sinPrecio.push(x.nom); continue } items.push({ x, p: p || r!.p, de: p ? 'tuyo' : r!.l ? 'tienda' : 'estimado', r, v: x.c * (p || r!.p) }) }
  const D = { ...F.datos(k, a.K, a.S), banos: Math.max(1, banos) }, q = EXP[S.exp].q, r: Record<string, number> = {}; for (const t of tareas(D)) r[t.id] = t.r * q; const P = programa({ casa: k, man: [], ini: '2027-10-04', gente: S.gente, hora: S.hora, dias: S.dias, lluvia: 20, plazo: 0, valor: 0, camion: 'tres', r, no: [], hecho: [], listo: [], hue: false, cal: false } satisfies Obra, D);
  const T = F.termica(k, a.K, true), C = S.clima ?? PUCON, b = calcula({ ...CALOR, clima: C }, { K: a.K, H: T.H, Umuro: T.U.muro.U, Uven: VENT[T.ven].U, gven: VENT[T.ven].g, Te: T.Te, lat: C.lat });
  const mat = suma(items, i => i.v), mano = P.hh * S.valor, inst = S.luz * piso + S.ins, imp = (mat + mano + inst) * S.imp / 100, total = mat + mano + inst + imp, no = notas(k, S, piso, banos);
  return { k, n: CASAS9[k].n, url: CASAS9[k].url, mod: mod.n, mide, piso, banos, tipo: a.K.tipo, mat, mano, inst, imp, total, hh: P.hh, sem: P.sem, dif: DIF[k][0], porque: DIF[k][1], lena: lena(anual(b.b)), notas: no, grupo: no.some(x => x.n == 'no') ? 2 : total > S.plata * (1 + JUSTO) && S.plata > 0 ? 1 : 0, sinPrecio, items, tienda: mat ? suma(items.filter(i => i.de != 'estimado'), i => i.v) / mat : 0 };
}
const POR: Record<Prio, (r: Res) => number> = { costo: r => r.total, plazo: r => r.sem, facil: r => r.dif * 1e4 + r.hh, lena: r => r.lena };
/** Le falta más de un quinto de los m² pedidos. */
export const chica = (r: Pick<Res, 'piso'>, m2: number) => r.piso < m2 * .8;
/** Primero las que se pueden hacer con esa plata, después las que se pasan y al final las que no van; dentro de cada grupo, las del tamaño pedido y por lo que más importa. */
export const ordena = (l: Res[], p: Prio, m2 = 0) => [...l].sort((a, b) => a.grupo - b.grupo || +chica(a, m2) - +chica(b, m2) || POR[p](a) - POR[p](b));
export const compara = (S: Est, F: Fuentes) => ordena((Object.keys(CASAS9) as K[]).map(k => una(k, S, F)), S.prio, S.m2);
