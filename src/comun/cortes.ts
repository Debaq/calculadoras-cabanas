import { suma } from './util';
/** Reparto de piezas en los largos que se venden. Común a todas las casas. */
export const SIERRA = 0.004;
export interface Trozo { l: number; nom: string }
/** `own`: tira que el usuario ya tiene y no se compra. */
export interface Tira<T = Trozo> { cap: number; uso: number; ps: T[]; own?: boolean }
export interface Compra<T = Trozo> { bs: Tira<T>[]; tot: number; totC: number; util: number }

/** Parte una pieza larga en tramos. Con `paso`, los empalmes caen sobre los apoyos. */
export function tramos(l: number, max: number, paso?: number, alterna = false): number[] {
  if (l <= max + 1e-6) return [l];
  if (paso) {
    const n = Math.max(1, Math.round(l / paso)), u = l / n, k = Math.floor((max + 1e-6) / u);
    if (k >= 1) {
      const o: number[] = []; let q = n, g = alterna && k > 1 ? Math.floor(k / 2) : k;
      while (q > 0) { const c = Math.min(g, q); o.push(c * u); q -= c; g = k }
      return o;
    }
  }
  const q = Math.ceil(l / max - 1e-6);
  return Array(q).fill(l / q);
}

/** Parte una pieza larga dejando la unión cerca del extremo, donde se exige menos. Con `paso`, cae sobre los apoyos. */
export function empalma(p: { l: number; paso?: number; alt?: boolean; min?: number }, max: number): number[] & { apoyo?: boolean } {
  if (p.paso) {
    const n = Math.round(p.l / p.paso), u = p.l / n, k = Math.floor((max + 1e-6) / u);
    if (k >= 1) { const o: number[] & { apoyo?: boolean } = []; let q = n, g = p.alt && k > 1 ? Math.max(1, Math.floor(k / 2)) : k; while (q > 0) { const c = Math.min(g, q); o.push(c * u); q -= c; g = k } o.apoyo = true; return o }
  }
  const q = Math.ceil(p.l / max - 1e-6), o = Array(q - 1).fill(max), mn = Math.min(max / 2, p.min || .6); let z = p.l - (q - 1) * max;
  if (z < mn) { z = mn; o[q - 2] = p.l - (q - 2) * max - mn } o.push(z); return o;
}

/** Primer ajuste decreciente: usa primero lo que ya se tiene, prueba cada largo comercial y se queda con la compra menor. */
export function repartir<T extends { l: number }>(piezas: T[], largos: number[], propio: number[] = []): Compra<T> {
  largos = [...largos].sort((a, b) => a - b); const ps = [...piezas].sort((a, b) => b.l - a.l), max = largos[largos.length - 1]; let mejor: Omit<Compra<T>, 'util'> | null = null;
  for (const cap of largos) {
    const bs: Tira<T>[] = [], st = [...propio];
    for (const p of ps) {
      let t = bs.find(q => q.uso + SIERRA + p.l <= q.cap + 1e-6);
      if (!t) { const i = st.findIndex(l => l >= p.l - 1e-6); t = i >= 0 ? { cap: st.splice(i, 1)[0], own: true, uso: -SIERRA, ps: [] } : { cap: p.l > cap + 1e-6 ? max : cap, uso: -SIERRA, ps: [] }; bs.push(t) }
      t.ps.push(p); t.uso += SIERRA + p.l;
    }
    bs.forEach(q => { if (!q.own) q.cap = largos.find(l => l >= q.uso - 1e-6) || max });
    const totC = suma(bs.filter(q => !q.own), q => q.cap), tot = suma(bs, q => q.cap);
    if (!mejor || totC < mejor.totC - 1e-6) mejor = { bs, tot, totC };
  }
  return { ...mejor!, util: suma(ps, p => p.l) };
}

export const PLANCHA: [number, number] = [1.22, 2.44];
/** Cuántos triángulos de lados a, b, c caben por plancha, alternándolos cabeza abajo en franjas. */
export function porPlancha(a: number, b: number, c: number, [P, Q] = PLANCHA): number {
  let mejor = 0;
  for (const [x, y, z] of [[a, b, c], [b, c, a], [c, a, b]]) {
    const s = (x + y + z) / 2, h = 2 * Math.sqrt(Math.max(0, s * (s - x) * (s - y) * (s - z))) / x;
    let d = (x * x + y * y - z * z) / (2 * x); d = Math.min(d, x - d); // pie de la altura, al lado corto
    if (d < -1e-9) continue; d = Math.max(0, d);
    for (const [ancho, largo] of [[P, Q], [Q, P]]) {
      let n = 0;
      for (let k = 1; k < 400; k++) { if ((k % 2 ? (k + 1) / 2 * x : k / 2 * x + d) > largo + 1e-9) break; n = k }
      mejor = Math.max(mejor, n * Math.floor((ancho + 1e-9) / h));
    }
  }
  return mejor;
}
/** Planchas por triángulo, con el número de partes en que hay que dividirlo (1 = entero). */
export function planchasTri(a: number, b: number, c: number, pl = PLANCHA): { planchas: number; partes: number; union: number } {
  const n = porPlancha(a, b, c, pl);
  if (n) return { planchas: 1 / n, partes: 1, union: 0 };
  // en dos, por la altura sobre el lado mayor
  const [x, y, z] = [a, b, c].sort((p, q) => q - p), s = (x + y + z) / 2, h = 2 * Math.sqrt(s * (s - x) * (s - y) * (s - z)) / x, d = (x * x + y * y - z * z) / (2 * x);
  const n1 = porPlancha(d, h, y, pl), n2 = porPlancha(x - d, h, z, pl);
  if (n1 && n2) return { planchas: 1 / n1 + 1 / n2, partes: 2, union: h };
  // en cuatro, por los puntos medios
  const r = planchasTri(a / 2, b / 2, c / 2, pl);
  return { planchas: 4 * r.planchas, partes: 4 * r.partes, union: (a + b + c) / 2 + 4 * r.union };
}
