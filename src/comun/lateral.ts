/** Viento lateral y sismo, común a todas las casas. Fuerzas en kN, medidas en m, presiones en kPa. */
import { G, Pilote, admisible } from './suelo';
import { f, fp } from './util';
export interface DatosSismo { zsis: string; tsis: string }
export const ZSIS: [string, string][] = [['3', 'Zona 3 (costa, la más exigente)'], ['2', 'Zona 2 (valle central)'], ['1', 'Zona 1 (cordillera e islas)']];
export const TSIS: [string, string][] = [['E', 'Sin estudio (se usa tipo E)'], ['D', 'Tipo D, según estudio'], ['C', 'Tipo C, según estudio'], ['B', 'Tipo B, según estudio'], ['A', 'Tipo A, roca']];
export const ARR: [string, string][] = [['no', 'No'], ['si', 'Sí, en cruz y en ambos sentidos']];
export const CLAV: [string, string][] = [['150', 'Cada 15 cm en los bordes'], ['100', 'Cada 10 cm en los bordes'], ['75', 'Cada 7,5 cm en los bordes']];
// NCh433 Of.1996 mod. 2009 con DS 61: tablas 6.2 y 6.3, y coeficiente máximo de la tabla 6.4
export const A0: Record<string, number> = { 1: .2, 2: .3, 3: .4 }, SS: Record<string, number> = { A: .9, B: 1, C: 1.05, D: 1.2, E: 1.3 };
const CMAX: Record<number, number> = { 2: .9, 3: .6, 4: .55, 5.5: .4 };
/** Fracción del peso que empuja de costado. Las casas bajas y rígidas toman el máximo de la norma. */
export const coef = (S: DatosSismo, R: 2 | 3 | 4 | 5.5) => CMAX[R] * SS[S.tsis] * A0[S.zsis];
/** El viento de cálculo se reduce a nivel de servicio; CF: suma de presión y succión con factor de ráfaga. */
export const KW = .6, CF = 1.1;
// Tablero estructural de 11 mm con clavo de 3,3 × 64 mm: SDPWS 2015, tabla 4.3A, factor de seguridad 2 y pino radiata (G = 0,45)
const PLF: Record<string, [number, number]> = { 150: [480, 670], 100: [700, 980], 75: [900, 1260] };
/** Corte admisible de un muro con tablero clavado, kN por metro de muro. */
export const corteTablero = (clav: string) => { const [s, w] = PLF[clav].map(x => x * .014594 / 2 * .95); return { s, w } };
// Empuje lateral admisible del suelo por metro de profundidad (kPa/m) y roce: IBC, tabla 1806.2
const PASIVO: Record<string, number> = { roca: 62.8, grava: 31.4, arena: 23.6, arcilla: 15.7, nose: 15.7, blando: 15.7 }, ROCE: Record<string, number> = { roca: .35, grava: .35, arena: .25, arcilla: .25, nose: .25, blando: .25 };
export interface RevLat { nom: string; u: number; det: string; con: string }
export interface Lateral { rev: RevLat[]; lin: [string, string][]; tens: number; largoT: number }
export const TENSOR = 10; // kN por tensor de 12 mm con sus uniones
/**
 * Apoyos aislados que reciben el empuje. Trabajan como poste enterrado (IBC 1807.3.2.1) o como base que no debe volcar; vale el que resista más.
 * V: empuje total por sismo y por viento; n: apoyos; N: peso permanente por apoyo; Nmax: carga del más exigido durante el sismo.
 */
export function apoyos(S: { suelo: string; qSuelo: number; arr?: string; tipoPil?: string }, P: Pick<Pilote, 'B' | 'd' | 't' | 'hondo' | 'area'>, hPil: number, luz: number, V: { s: number; w: number }, n: number, N: number, Nmax = N): { rev: RevLat[]; tens: number; largoT: number } {
  const q = admisible(S) * 1.33, arr = S.arr == 'si', H = Math.max(V.s, V.w) / n, porque = V.s >= V.w ? 'sismo' : 'viento', e = P.hondo, h = arr ? 0 : hPil, rev: RevLat[] = [];
  if (q > 0) {
    const dado = S.tipoPil == 'dado', bm = S.tipoPil == 'madera' ? P.B : (P.d * Math.max(0, e - P.t) + P.B * Math.min(P.t, e)) / e, p = PASIVO[S.suelo], poste = dado ? 0 : e * e / (e + 1.09 * h) * (2 * p * e / 3) * bm / 2.34;
    const B = Math.sqrt(P.area), Bp = Math.min(B, N / (B * q)), base = N * Math.min(B / 3, (B - Bp) / 2) / (h + e), cap = Math.max(poste, base, .01), roce = ROCE[S.suelo] * N + p * e * e / 2 * bm, us = Nmax / P.area / q;
    rev.push({ nom: 'Apoyos ante el empuje de costado', u: H / cap, det: `Cada uno recibe ${f(H, 1)} kN por ${porque} y resiste ${f(cap, 1)} kN sin volcarse`, con: arr || hPil < .05 ? 'Ensancha o profundiza las bases, o agrega apoyos.' : 'Pon tensores cruzados entre los apoyos, ensancha las bases o profundízalas.' });
    rev.push({ nom: 'Deslizamiento de las bases', u: H / roce, det: `El roce y la tierra alrededor resisten ${f(roce, 1)} kN por apoyo`, con: 'Profundiza las bases o agrega apoyos.' });
    rev.push({ nom: 'Suelo durante el sismo', u: us, det: `${f(Nmax / P.area, 0)} de ${f(q, 0)} kPa. En un sismo se admite un tercio más`, con: 'Ensancha las bases o agrega apoyos.' });
    if (!arr && S.tipoPil == 'madera') rev.push({ nom: 'Flexión del pilote de madera', u: H * h / (3.5 * (P.d / .15) ** 3), det: `Sobresale ${f(h)} m del suelo`, con: 'Pon tensores cruzados entre los pilotes.' });
  }
  const largoT = Math.hypot(luz, hPil), tens = arr ? 4 * Math.max(2, Math.ceil(Math.max(V.s, V.w) / (TENSOR * luz / largoT))) : 0;
  return { rev, tens, largoT };
}
/** Líneas comunes del panel. */
export const lineas = (S: DatosSismo & { viento: number }, R: 2 | 3 | 4 | 5.5, Fs: number, Fw: number): [string, string][] => [
  ['Zona sísmica y suelo', `${S.zsis}, tipo ${S.tsis}`], ['Parte del peso que empuja en un sismo', `${f(coef(S, R) * 100, 0)} %`], ['Empuje de costado por sismo', `${fp(Math.round(Fs / G / 10) * 10)} kg`],
  ['Empuje de costado por viento', `${fp(Math.round(Fw / G / 10) * 10)} kg`], ['Viento de cálculo', `${f(S.viento)} kPa, cerca de ${f(Math.sqrt(S.viento * 1000 / .613) * 3.6, 0)} km/h`]];
/** Muro que resiste en un sentido, en su posición y con su rigidez. */
export interface Linea { d: 'x' | 'y'; p: number; k: number }
/** Parte del empuje en el sentido `dir` que recibe cada muro bajo un techo rígido, con el giro. `c`: dónde actúa; `ac`: corrimiento accidental a cada lado. */
export function giro(E: Linea[], dir: 'x' | 'y', c: number, ac: number): number[] {
  const cr = (d: string) => { const a = E.filter(e => e.d == d), k = a.reduce((s, e) => s + e.k, 0); return k > 0 ? a.reduce((s, e) => s + e.k * e.p, 0) / k : 0 }, C = { x: cr('x'), y: cr('y') }, J = E.reduce((s, e) => s + e.k * (e.p - C[e.d]) ** 2, 0), K = E.reduce((s, e) => s + (e.d == dir ? e.k : 0), 0);
  return E.map(e => Math.max(...[c - ac, c + ac].map(x => Math.abs((e.d == dir && K > 0 ? e.k / K : 0) + (J > 0 ? (x - C[dir]) * e.k * (e.p - C[e.d]) / J : 0)))));
}
/** Muro redondo con puerta: cuánto sube el corte máximo por el hueco, el centro corrido y 10 % de excentricidad accidental. */
export const anillo = (R: number, pw: number) => { const p = 2 * Math.PI * R; return (1 + (.2 * R + R * pw / (p - pw)) / 2 / R) / (1 - pw / p) };
export const avisosLat = (L: Lateral) => L.rev.filter(r => r.u > 1).map(r => ({ n: 'aviso' as const, t: `Viento y sismo. ${r.nom}: ${f(r.u * 100, 0)} % de lo admisible. ${r.con}` }));
export const uLat = (L: Lateral, re = /./) => Math.max(0, ...L.rev.filter(r => re.test(r.nom)).map(r => r.u));
export const FUNDA = /^(Pandeo|Apoyos|Deslizamiento|Suelo|Flexión del pilote)/;
