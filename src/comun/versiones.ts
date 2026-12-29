/** Versiones de cada parte del proyecto: saber cuál copia es más nueva al pasar datos entre equipos y poder volver a una anterior. Sin DOM.
 *  Cada parte lleva la lista de revisiones por las que pasó. Si la última de aquí está en la lista de la que llega, la que llega viene después; al revés, va atrás; si ninguna contiene a la otra, cambió en los dos lados. */
import { CARGAS } from './terreno';
import { CASAS, CLAVES, Copia, Marca, OTROS, Paquete, Version, acompana, junta } from './respaldo';
import { f as nf, fp, graba, lee, toques } from './util';
/** El terreno son tres claves que van siempre juntas. Las demás partes son una sola. */
export const clavesDe = (p: string) => p == 'terreno' ? ['terreno', 'sitio', 'clima'] : [p];
/** Se unen sin preguntar. */
const CALLADAS = (p: string) => p == 'actual' || p == 'pasos' || p.endsWith('-proy');
export const PARTES = CLAVES.filter(k => k != 'sitio' && k != 'clima');
export const nombreDe = (p: string, d?: Copia) => p in CASAS ? `${CASAS[p]}${d?.[p]?.S?.nombre ? `: ${d[p].S.nombre}` : ''}` : p == 'hogar' ? 'Personas y frente de la casa' : OTROS[p] ?? p;
const orden = (x: any): any => Array.isArray(x) ? x.map(orden) : x && typeof x == 'object' ? Object.fromEntries(Object.keys(x).sort().filter(k => x[k] !== undefined).map(k => [k, orden(x[k])])) : x;
/** Resumen de 53 bits (cyrb53, de bryc, dominio público). */
function resumen(t: string): string { let a = 0xdeadbeef, b = 0x41c6ce57; for (let i = 0; i < t.length; i++) { const c = t.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677) } a = Math.imul(a ^ a >>> 16, 2246822507) ^ Math.imul(b ^ b >>> 13, 3266489909); b = Math.imul(b ^ b >>> 16, 2246822507) ^ Math.imul(a ^ a >>> 13, 3266489909); return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36) }
const sin = (o: any, ...ks: string[]) => Object.fromEntries(Object.entries(o ?? {}).filter(([k]) => !ks.includes(k)));
const UNI = ['casa', 'man', 'c', 'az', 'medi', 'esq', 'cer', 'suyo', 'pro'];
/** Lo que vale de una parte: sin lo que se baja o calcula solo, lo que es de la vista, ni lo que cada página copia de otra. */
function vale(p: string, d: Copia): unknown {
  if (p == 'terreno') { const t = d.terreno, s = d.sitio, l = Array.isArray(s?.lote) && s.lote.length > 0; /* sin lugar en el mapa, la casa es solo la actual */ return [t && (t.pd == 'mano' ? sin(t, 'alt') : sin(t, 'alt', 'pend', 'baja', 'pd')), s && sin(s, 'lote', 'malla', 'crudo', 'lejos', 'ops', 'mes', 'hora', 'act', 'ver', 'coor', 'nor', 'decl', ...(l ? UNI : [])), l && s.lote.map((u: any) => u?.c ? u : sin(u, 'casa'))] }
  const x = d[p]; if (p in CASAS && x?.S) { const t = d.terreno; return { ...x, S: { ...sin(x.S, 'cotas', 'cotasPl'), ...Object.fromEntries(CARGAS.filter(k => t && t[k] !== undefined && x.S[k] === t[k]).map(k => [k, 'terreno'])) } } }
  if (['confort', 'calor', 'huerta', 'instal'].includes(p)) { const f = (o: any) => sin(o, 'pers', 'frente'); return { ...f(x), ...(x?.por && typeof x.por == 'object' ? { por: Object.fromEntries(Object.entries(x.por).map(([k, v]) => [k, f(v)])) } : {}) } }
  return x;
}
export const huella = (p: string, d: Copia) => resumen(JSON.stringify(orden(vale(p, d))) ?? '');
const hay = (p: string, d: Copia) => clavesDe(p).some(k => d[k] !== undefined);
/** La persona puso algo ahí; abrir la página no cuenta. */
export function tocada(p: string, q: Pick<Paquete, 'd' | 't'>): boolean {
  if (!hay(p, q.d)) return false; if (p != 'terreno') return q.t[p] !== 0; const s = q.d.sitio; return !!q.d.terreno && q.t.terreno !== 0 || !!s && (s.des?.length > 0 || s.cosas?.length > 0 || s.niv?.length > 0 || !!s.c);
}
const nueva = () => Math.random().toString(36).slice(2, 9).padEnd(7, '0'), une = (a: string[], b: string[]) => [...a.filter(x => !b.includes(x)), ...b].slice(-40);
/** Pone una revisión nueva en cada parte que cambió desde la última vez que se miró. */
export function marca(q: Paquete): Paquete { const m = { ...q.m }; for (const p of PARTES) if (hay(p, q.d)) { const h = huella(p, q.d); if (m[p]?.h != h || !m[p].r.length) m[p] = { h, r: une(m[p]?.r ?? [], [nueva()]) } } return { ...q, m } }
/** Lo guardado en este equipo, con sus marcas al día. */
export function mio(): Paquete { const q = marca({ d: junta(), ...acompana({ m: lee('marcas'), vs: lee('versiones') }), t: toques() }); graba('marcas', q.m); return q }
/** `viene`: la de afuera es más nueva o aquí no hay; `mia`: la de aquí es más nueva; `choca`: cambió en los dos lados. */
export type Estado = 'viene' | 'mia' | 'choca';
export interface Dif { p: string; e: Estado }
/** Dos listas de precios se unen solas si ningún material tiene dos precios. */
const seUnen = (a: Copia, b: Copia) => Object.keys(b).every(k => a[k] === undefined || a[k] === b[k]);
function estado(p: string, a: Paquete, b: Paquete): Estado | 'igual' {
  if (!hay(p, b.d)) return 'igual'; if (!hay(p, a.d)) return 'viene'; const x = a.m[p]?.r ?? [], y = b.m[p]?.r ?? []; if (huella(p, a.d) == huella(p, b.d) || x.length && x.at(-1) == y.at(-1)) return 'igual';
  if (!CALLADAS(p)) { if (!tocada(p, b)) return 'igual'; if (!tocada(p, a)) return 'viene' } return x.length && y.includes(x.at(-1)!) ? 'viene' : y.length && x.includes(y.at(-1)!) ? 'mia' : 'choca';
}
/** Partes distintas, de las que se le muestran a la persona. */
export const compara = (a: Paquete, b: Paquete): Dif[] => PARTES.filter(p => !CALLADAS(p)).flatMap(p => { const e = estado(p, a, b); return e == 'igual' || e == 'viene' && !tocada(p, b) || e == 'choca' && p == 'precios' && seUnen(a.d.precios, b.d.precios) ? [] : [{ p, e }] });
/** Las casas que seguían al terreno viejo siguen al nuevo. */
function sigue(g: any, de: any, a: any): any { const ks = g?.S && de && a ? CARGAS.filter(k => de[k] !== undefined && a[k] !== undefined && g.S[k] === de[k] && a[k] !== de[k]) : []; return ks.length ? { ...g, S: { ...g.S, ...Object.fromEntries(ks.map(k => [k, a[k]])) } } : g }
const MAXV: Record<string, number> = { terreno: 10 }, parte = (p: string, d: Copia): Copia => Object.fromEntries(clavesDe(p).filter(k => d[k] !== undefined).map(k => [k, d[k]]));
/** Agrega una versión y deja las últimas: diez del terreno y tres de cada otra parte. */
export function guardada(vs: Version[], p: string, d: Copia, n: string, f = Math.floor(Date.now() / 1000)): Version[] { let c = 0; const l = [{ id: nueva(), p, n: n.slice(0, 60), f, d: parte(p, d) }, ...vs]; return l.filter(v => v.p != p || ++c <= (MAXV[p] ?? 3)) }
const fecha = (s: number) => new Date(s * 1000).toLocaleDateString('es', { day: 'numeric', month: 'short', year: 'numeric' });
/** Une lo que llega con lo de aquí. `elige` dice, por parte, si queda la de afuera; sin elegir se queda la más nueva, y si cambió en los dos, la de aquí. La que se descarta queda como versión. Devuelve lo que hay que escribir y borrar. */
export function mezcla(a: Paquete, b: Paquete, elige: Record<string, boolean> = {}, ahora = Math.floor(Date.now() / 1000)): { d: Copia; borra: string[] } {
  const d: Copia = { ...a.d }, m = { ...a.m }, t = { ...a.t }, nuevas = new Set<string>(); let vs = [...a.vs]; const ids = new Set(vs.map(v => v.id)); for (const v of [...b.vs].reverse()) if (!ids.has(v.id)) vs = guardada(vs, v.p, v.d, v.n, v.f).map((x, i) => i ? x : { ...x, id: v.id }); vs.sort((x, y) => y.f - x.f);
  const toma = (p: string) => { for (const k of clavesDe(p)) { if (b.d[k] === undefined) { delete d[k]; delete t[k] } else { d[k] = b.d[k]; if (b.t[k] === undefined) delete t[k]; else t[k] = b.t[k] } } }, aparta = (p: string, q: Paquete, n: string) => { if (p in CASAS) { const S = q.d[p].S; d[p + '-proy'] = [...(d[p + '-proy'] ?? []), { id: 'v' + nueva(), n: `${S.nombre || CASAS[p]}, ${n.toLowerCase()}`.slice(0, 60), f: fecha(ahora), S, cmp: false }]; nuevas.add(p + '-proy') } else vs = guardada(vs, p, q.d, n, ahora) };
  // las versiones de cada casa primero: después se les suma la que se descarte
  for (const p of PARTES.filter(CALLADAS).concat(PARTES.filter(p => !CALLADAS(p)))) {
    const e = estado(p, a, b), x = a.m[p]?.r ?? [], y = b.m[p]?.r ?? []; if (!hay(p, b.d)) continue;
    if (e == 'igual') { if (y.length && huella(p, a.d) == huella(p, b.d)) m[p] = { h: '', r: une(x, y) }; continue }
    if (CALLADAS(p)) {
      if (e == 'mia') continue; if (e == 'viene' || p == 'actual') toma(p); else { nuevas.add(p); if (p == 'pasos') d.pasos = Object.fromEntries([...new Set([...Object.keys(a.d.pasos), ...Object.keys(b.d.pasos)])].map(k => [k, [...new Set([a.d.pasos[k], b.d.pasos[k]].flatMap(v => Array.isArray(v) ? v : []))]])); else { const mias = new Set(b.d[p].map((v: any) => v.id)); d[p] = [...b.d[p], ...a.d[p].filter((v: any) => !mias.has(v?.id))] } } m[p] = { h: '', r: une(x, y) }; continue;
    }
    const suya = elige[p] ?? e == 'viene', elegida = e == 'choca' || suya != (e == 'viene'); if (!suya && !elegida) continue;
    if (p == 'precios' && e != 'viene') { if (!seUnen(a.d.precios, b.d.precios)) aparta(p, suya ? a : b, suya ? 'La que había' : 'La que llegó'); d.precios = suya ? { ...a.d.precios, ...b.d.precios } : { ...b.d.precios, ...a.d.precios } }
    else { if (elegida) aparta(p, suya ? a : b, suya ? 'La que había' : 'La que llegó'); else if (p == 'terreno' && tocada(p, a)) aparta(p, a, 'Antes de traer la nueva'); if (suya) toma(p) }
    if (elegida) nuevas.add(p); m[p] = { h: '', r: une(x, y) };
  }
  for (const k of Object.keys(CASAS)) if (d[k]) d[k] = sigue(d[k], (d[k] === b.d[k] ? b : a).d.terreno, d.terreno);
  for (const p in m) if (hay(p, d)) { const h = huella(p, d); if (nuevas.has(p) || !m[p].r.length || m[p].h && m[p].h != h) m[p] = { h, r: une(m[p].r, [nueva()]) }; else m[p] = { h, r: m[p].r } } else delete m[p];
  return { d: { ...d, marcas: m, toques: t, versiones: vs }, borra: CLAVES.filter(k => a.d[k] !== undefined && d[k] === undefined) };
}
/** Vuelve a una versión; lo que había queda guardado como otra. */
export function vuelta(a: Paquete, id: string, ahora = Math.floor(Date.now() / 1000)): { d: Copia; borra: string[] } | null {
  const v = a.vs.find(x => x.id == id); if (!v) return null; const d: Copia = { ...a.d }; for (const k of clavesDe(v.p)) if (v.d[k] === undefined) delete d[k]; else d[k] = v.d[k];
  const vs = tocada(v.p, a) && huella(v.p, a.d) != huella(v.p, v.d) ? guardada(a.vs, v.p, a.d, 'Antes de volver a otra', ahora) : a.vs; for (const k of Object.keys(CASAS)) if (d[k]) d[k] = sigue(d[k], a.d.terreno, d.terreno);
  return { d: { ...d, marcas: marca({ ...a, d }).m, toques: { ...a.t, ...Object.fromEntries(clavesDe(v.p).filter(k => d[k] !== undefined).map(k => [k, ahora])) }, versiones: vs.some(x => x.id == id) ? vs : [...vs, v] }, borra: CLAVES.filter(k => a.d[k] !== undefined && d[k] === undefined) };
}
/** Lo principal de una parte, para reconocerla. */
export function ficha(p: string, d: Copia): string {
  if (p != 'terreno') { const c = p in CASAS ? d[p]?.S : null, x = [c?.W, c?.L, c?.D].filter(v => typeof v == 'number'); return x.length ? `${x.map(v => nf(v, [0, 1, 2].find(n => x.every(y => Math.abs(y * 10 ** n - Math.round(y * 10 ** n)) < 1e-6)) ?? 2)).join(' × ')} m` : '' } const s = d.sitio, q: number[][] = Array.isArray(s?.des) ? s.des : [], m = Math.abs(q.reduce((t, a, i) => { const b = q[(i + 1) % q.length]; return t + a[0] * b[1] - b[0] * a[1] }, 0) / 2), c = Array.isArray(s?.cosas) ? s.cosas.length : 0, n = Array.isArray(s?.niv) ? s.niv.length : 0;
  return [String(d.terreno?.lugar ?? ''), m >= 1 ? `${fp(m)} m²` : 'sin deslinde', c ? `${c} ${c == 1 ? 'objeto' : 'objetos'}` : '', n ? `${n} ${n == 1 ? 'altura' : 'alturas'}` : ''].filter(Boolean).join(', ');
}
export const cambio = (p: string, q: Paquete) => Math.max(0, ...clavesDe(p).filter(k => k != 'clima').map(k => q.t[k] ?? 0));
export type { Marca };
