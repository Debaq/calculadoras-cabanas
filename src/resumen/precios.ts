/** Todos los materiales de un proyecto en una lista sin repetidos, y la planilla para cotizar. Sin DOM. */
import { Grupo, Item, Refe, clave, origen } from '../comun/precios';
/** `p`: precio de la persona; `r`: de referencia, 0 si no hay; `o`: el de referencia con su lugar y fecha; `de`: páginas que lo piden */
export interface Precio { k: string; x: Item; c: number; p: number; r: number; o: Refe | null; de: string[] }
/** Lo que más pesa primero; al final, lo que no tiene precio ni referencia. */
export function lista(l: { de: string; mat: Grupo[]; precio: (x: Item) => number; refe: (x: Item) => Refe | null }[]): Precio[] {
  const m = new Map<string, Precio>(); for (const q of l) for (const x of q.mat.flatMap(g => g.i)) { if (x.own || !(x.c > 0)) continue; const k = clave(x), a = m.get(k), r = q.refe(x); if (a) { a.c += x.c; if (!a.de.includes(q.de)) a.de.push(q.de); a.p ||= q.precio(x); if (!a.r && r) { a.r = r.p; a.o = r } } else m.set(k, { k, x, c: x.c, p: q.precio(x), r: r?.p ?? 0, o: r, de: [q.de] }) }
  return [...m.values()].sort((a, b) => b.c * (b.p || b.r) - a.c * (a.p || a.r) || a.x.nom.localeCompare(b.x.nom, 'es'));
}
const CAB = ['Material', 'Detalle', 'Cantidad', 'Unidad', 'Precio unitario', 'Referencia', 'Origen de la referencia'], q = (v: string) => `"${v.replace(/"/g, '""')}"`;
/** Planilla para mandar a la ferretería. La cantidad usa coma decimal, como Excel en español. */
export const csv = (l: Precio[]) => '\ufeff' + [CAB.join(';'), ...l.map(a => [q(a.x.nom), q(a.x.det ?? ''), String(+a.c.toFixed(2)).replace('.', ','), q(a.x.u), a.p ? String(a.p).replace('.', ',') : '', a.r || '', a.o ? q(origen(a.o)) : ''].join(';'))].join('\r\n');
/** Acepta 5690, 5.690, 5,690, $ 1.234.567 y 5.690,50. Un separador seguido de tres cifras es de miles. */
export function monto(t: string): number | null {
  let s = t.replace(/[$\s\u00a0]|CLP/gi, ''); if (!/^\d[\d.,]*$/.test(s)) return null;
  if (/^\d{1,3}([.,]\d{3})+$/.test(s) && new Set(s.replace(/\d/g, '')).size == 1) s = s.replace(/[.,]/g, ''); else { const i = Math.max(s.lastIndexOf('.'), s.lastIndexOf(',')); if (i >= 0) s = s.slice(0, i).replace(/[.,]/g, '') + '.' + s.slice(i + 1) }
  const v = +s; return isFinite(v) && v > 0 && v < 1e10 ? v : null;
}
function filas(t: string, sep: string): string[][] {
  const o: string[][] = []; let f: string[] = [], c = '', en = false; for (let i = 0; i < t.length; i++) { const h = t[i]; if (en) { if (h == '"') { if (t[i + 1] == '"') { c += '"'; i++ } else en = false } else c += h } else if (h == '"' && !c) en = true; else if (h == sep) { f.push(c); c = '' } else if (h == '\n' || h == '\r') { if (h == '\r' && t[i + 1] == '\n') i++; f.push(c); o.push(f); f = []; c = '' } else c += h }
  if (c || f.length) { f.push(c); o.push(f) } return o;
}
const plano = (s: string) => s.trim().replace(/\s+/g, ' ').toLowerCase();
/** Lee la planilla de vuelta. Solo toma materiales de la lista; `no`: filas con precio que no calzan o no se entienden. */
export function leeCsv(t: string, l: Precio[]): { ok: [Precio, number][]; no: string[] } | null {
  t = t.replace(/^\ufeff/, ''); const c = t.split(/[\r\n]/, 1)[0], sep = [';', '\t', ','].reduce((a, b) => c.split(b).length > c.split(a).length ? b : a), F = filas(t, sep), h = (F.shift() ?? []).map(plano), im = h.indexOf('material'), iu = h.indexOf('unidad'), ip = h.findIndex(x => x.startsWith('precio')); if (im < 0 || ip < 0) return null;
  const M = new Map(l.map(a => [`${plano(a.x.nom)}|${plano(a.x.u)}`, a])), N = new Map<string, Precio | null>(); for (const a of l) { const n = plano(a.x.nom); N.set(n, N.has(n) ? null : a) }
  const ok = new Map<Precio, number>(), no: string[] = []; for (const f of F) { const n = f[im]?.trim(), p = f[ip]?.trim(); if (!n || !p) continue; const v = monto(p), a = iu >= 0 ? M.get(`${plano(n)}|${plano(f[iu] ?? '')}`) : N.get(plano(n)); if (a && v) ok.set(a, v); else no.push(n) } return { ok: [...ok], no };
}
