/** Terreno en pendiente bajo una casa sobre apoyos sueltos. Metros; frente en y0, derecha en x1. */
import { DatosPilote, G, Pilote, pilote } from './suelo';
import { RevLat, apoyos } from './lateral';
import { f, fp, suma } from './util';
export type Lado = 'F' | 'P' | 'I' | 'D';
export interface Pend { /** cuánto baja el terreno a lo largo de la casa */ desn: number; bajaA: string }
export interface Caja { x0: number; x1: number; y0: number; y1: number }
type Pto = { x: number; y: number };
export const BAJA: [string, string][] = [['P', 'Hacia atrás'], ['F', 'Hacia el frente'], ['I', 'Hacia la izquierda'], ['D', 'Hacia la derecha']], HACIA: Record<string, string> = { P: 'atrás', F: 'el frente', I: 'la izquierda', D: 'la derecha' };
export const T_DESN = 'Cuánto baja el terreno a lo largo de la casa (m)', T_BAJA = 'Hacia dónde baja', MAX = 4;
export interface Ladera extends Pend {
  inclin: number; /** metros que bajó el terreno en un punto, desde el lado más alto */ baja(x: number, y: number): number;
  /** lo mismo al pie de la fachada `c`, según la posición horizontal del dibujo */ perfil(c: Lado): (u: number) => number;
  p: (Pto & { h: number })[]; hMax: number; hMin: number; hProm: number; /** apoyos vistos desde `c`, del más lejano al más cercano */ vistos(c: Lado): { u: number; h: number }[];
}
/** `pts`: los apoyos. Con `desn` 0 todos miden `hPil`. */
export function ladera(S: Pend & { hPil: number }, c: Caja, pts: Pto[], plano = false): Ladera {
  const desn = plano ? 0 : S.desn || 0, a = S.bajaA, W = c.x1 - c.x0, L = c.y1 - c.y0, baja = (x: number, y: number) => !desn ? 0 : desn * (a == 'P' ? (y - c.y0) / L : a == 'F' ? (c.y1 - y) / L : a == 'D' ? (x - c.x0) / W : (c.x1 - x) / W);
  const p = pts.map(q => ({ x: q.x, y: q.y, h: S.hPil + baja(q.x, q.y) })), hs = p.map(q => q.h), u: Record<Lado, (q: Pto) => number> = { F: q => q.x, P: q => -q.x, D: q => q.y, I: q => -q.y }, lejos: Record<Lado, (q: Pto) => number> = { F: q => q.y, P: q => -q.y, D: q => -q.x, I: q => q.x };
  return { desn, bajaA: a, inclin: desn / (/[ID]/.test(a) ? W : L), baja, perfil: l => v => l == 'F' ? baja(v, c.y0) : l == 'P' ? baja(-v, c.y1) : l == 'D' ? baja(c.x1, v) : baja(c.x0, -v), p, hMax: desn && hs.length ? Math.max(...hs) : S.hPil, hMin: desn && hs.length ? Math.min(...hs) : S.hPil, hProm: desn && hs.length ? suma(hs, x => x) / hs.length : S.hPil, vistos: l => [...p].sort((m, n) => lejos[l](n) - lejos[l](m)).map(q => ({ u: u[l](q), h: q.h })) };
}
/** Empuje de costado con apoyos de distinto alto. `P`, `N` y `Nmax` son del pilote más alto. El corto pesa menos, y sin tensores, por rígido, recibe casi todo. */
export function apoyosLadera(S: Parameters<typeof apoyos>[0] & DatosPilote, P: Parameters<typeof apoyos>[1], la: Ladera, luz: number, V: { s: number; w: number }, n: number, N: number, Nmax = N): ReturnType<typeof apoyos> {
  if (!la.desn || la.p.length < 2) return apoyos(S, P, la.hMax, luz, V, n, N, Nmax);
  const Nc = Math.max(0, N - (pilote({ ...S, hPil: la.hMax }).kg - pilote({ ...S, hPil: la.hMin }).kg) * G); if (S.arr == 'si') return apoyos(S, P, la.hMax, luz, V, n, Nc, Nmax);
  const r = la.p.map(q => (q.h + P.hondo) ** -3), t = suma(r, x => x), corto = apoyos(S, P, la.hMin, luz, V, t / Math.max(...r), Nc, Nmax), largo = apoyos(S, P, la.hMax, luz, V, t / Math.min(...r), N, Nmax);
  return { ...largo, rev: largo.rev.map(x => { const y = corto.rev.find(z => z.nom == x.nom); return y && y.u > x.u ? { ...y, det: y.det + '. Es el pilote más corto, que por rígido recibe más' } : x }) };
}
/** Pandeo del poste de madera más alto. N en kN; E y fc en MPa. */
export function pandeoPoste(S: { tipoPil: string; E: number; fc?: number; dMad?: number }, la: Ladera, N: number): RevLat[] {
  if (!la.desn || !/madera|dado/.test(S.tipoPil)) return []; const d = S.tipoPil == 'dado' ? .09 : (S.dMad ?? .15) * .886, fc = S.fc ?? 7, q = .5 * S.E / (la.hMax / d) ** 2 / fc, k = (1 + q) / 1.6;
  return [{ nom: 'Pandeo del pilote más alto', u: N / (d * d * 1000 * fc * (k - Math.sqrt(k * k - q / .8))), det: `Sobresale ${f(la.hMax)} m y carga ${fp(N / .00981)} kg`, con: 'Acerca los pilotes o usa concreto.' }];
}
export function avisosLadera(S: { tipoPil?: string }, la: Ladera): string[] {
  if (!la.desn) return []; const o: string[] = [];
  if (la.inclin > 1 / 3) o.push(`El terreno baja ${f(la.inclin * 100, 0)} %. Sobre 33 % un especialista debe revisar que la ladera no se deslice.`);
  if (S.tipoPil == 'dado') o.push('En pendiente un dado superficial se corre ladera abajo. Usa pilotes enterrados.'); return o;
}
export const corta = (desn: number, que: string) => `El terreno baja ${f(desn)} m: ${que} pide cortar una plataforma pareja y contener el corte. Con pilotes no hace falta mover tierra.`;
/** Lo que necesita la lista de materiales: medidas del pilote medio y el alto de cada uno. */
export function paraMateriales<T extends DatosPilote>(S: T, la: Ladera): { S: T; Pz: Pilote; alt?: { h: number; n: number }[] } { const s = la.desn ? { ...S, hPil: la.hProm } : S; return { S: s, Pz: pilote(s), alt: la.desn ? la.p.map(q => ({ h: q.h, n: 1 })) : undefined } }
/** Paso de la guía de armado. */
export const pasoLadera = (la: Ladera) => la.desn ? [`Pasa el nivel con manguera: el terreno baja ${f(la.desn)} m hacia ${HACIA[la.bajaA]}. Los pilotes sobresalen de ${f(la.hMin)} a ${f(la.hMax)} m: el alto de cada uno está en la lámina de fundación.`] : [];
