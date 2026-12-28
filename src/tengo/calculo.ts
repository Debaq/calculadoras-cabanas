/** Construir con lo que hay: prueba casas, tamaños y secciones, y se queda con la que deja menos por comprar. Sin DOM. */
import { Otro, Palo0, sanaOtros, sanaStock } from '../comun/tengo';
import { SECS } from '../comun/secciones';
import { clon, suma } from '../comun/util';
import { TUBOS, esT } from '../domo/modelo';
import { elige } from '../elige/calculo';
import { Armada, CASAS9, K, arma } from '../elige/casas';
import { APARTE, refe } from '../elige/precios';
export interface Est { mad: Palo0[]; otros: Otro[]; m2: number; /** kPa, de Mi terreno */ nieve: number }
export const SEC0 = [...SECS, ...TUBOS.map(t => t.k), 'TR'], vale = (s: string) => SEC0.includes(s);
export const DEF: Est = { mad: [], otros: [], m2: 0, nieve: 0 }, TAM = [10, 15, 20, 28, 38, 50];
/** Parte de la madera que basta tener para decir que la casa alcanza. */
export const ALCANZA = .8;
export function sana(g: any): Est { return { mad: sanaStock(g?.mad, vale), otros: sanaOtros(g?.otros), m2: typeof g?.m2 == 'number' && g.m2 >= 6 ? Math.min(150, g.m2) : 0, nieve: 0 } }
const V = SECS, P = ['2x4', '2x6'], CAMPOS: Partial<Record<K, [string, string[]][]>> = {
  R: [['secMuro', P], ['secTecho', V], ['secPiso', V], ['secMae', V], ['secCum', V]], T: [['secMuro', P], ['secTecho', V], ['secPiso', V], ['secMae', V]], K: [['secTecho', V], ['secPiso', V], ['secMae', V]],
  A: [['secPar', V], ['secPan', P], ['secPiso', V], ['secAlt', V], ['secMae', V]], Y: [['secCab', V], ['secPiso', V], ['secMae', V]], D: [['sec', [...TUBOS.map(t => t.k), ...V]], ['secPiso', V], ['secMae', V]]
};
/** Las casas que se pueden armar con maderas o tubos. Troncos, solo si hay troncos. */
export const casas = (S: Est): K[] => (['R', 'A', 'T', 'Y', 'D', 'K'] as K[]).filter(k => k != 'K' || S.mad.some(x => x.s == 'TR' && x.n > 0));
export interface Prop { k: K; n: string; url: string; mod: string; piso: number; S: any; /** metros de madera y tubo: del montón y en total */ mlP: number; ml: number; abP: number; ab: number; tabP: number; tab: number; /** parte del valor de los materiales que ya se tiene */ parte: number; sobra: Palo0[]; comprar: [string, number, string][]; falta: number }
/** Pone las puertas y ventanas que hay en los huecos más parecidos, sin mover su borde de arriba. */
export function calza(vanos: any[], otros: Otro[]) {
  const l = otros.filter(o => o.k == 'puerta' || o.k == 'ventana').flatMap(o => Array(Math.min(20, o.n)).fill(o) as Otro[]), par: { o: number; v: number; d: number }[] = [];
  l.forEach((o, i) => vanos.forEach((v, j) => { const d = Math.abs(o.w - v.w) + Math.abs(o.h - v.h); if (v.t == o.k && Math.abs(o.w - v.w) <= .6 && Math.abs(o.h - v.h) <= .6) par.push({ o: i, v: j, d }) })); const uo = new Set<number>(), uv = new Set<number>();
  for (const q of par.sort((a, b) => a.d - b.d)) { if (uo.has(q.o) || uv.has(q.v)) continue; uo.add(q.o); uv.add(q.v); const v = vanos[q.v], o = l[q.o]; if (v.t != 'puerta') v.z = Math.round(Math.max(.1, v.z + v.h - o.h) * 100) / 100; v.w = o.w; v.h = o.h }
}
function mide(k: K, mod: string, a: Armada, S: Est): Prop {
  const it = a.mat.flatMap(g => g.i).filter(x => !APARTE.test(x.nom)), v = (x: typeof it[0]) => x.c * (refe(x)?.p ?? 0), own = it.filter(x => x.own), com = it.filter(x => !x.own), C = Object.entries(a.M.compra) as [string, any][], tab = (l: typeof it) => suma(l.filter(x => /^Tablero (estructural 11|(estructural )?de piso 18)/.test(x.nom)), x => x.c), ab = (l: typeof it) => suma(l.filter(x => /(puerta|ventana)-[\d.]+-[\d.]+$/.test(x.id)), x => x.c), P = suma(own, v), falta = suma(com, v);
  const sobra = S.mad.map(x => ({ ...x })); for (const [s, c] of C) for (const b of c.bs) if (b.own) { const x = sobra.find(q => q.s == s && q.n > 0 && Math.abs(q.l - b.cap) < 1e-6); if (x) x.n-- }
  return { k, n: CASAS9[k].n, url: CASAS9[k].url, mod, piso: a.K.piso, S: a.S, mlP: suma(C, ([, c]) => suma(c.bs.filter((b: any) => b.own), (b: any) => suma(b.ps, (p: any) => p.l))), ml: suma(C, ([, c]) => suma(c.bs, (b: any) => suma(b.ps, (p: any) => p.l))), abP: ab(own), ab: ab(it), tabP: tab(own), tab: tab(it), parte: P / Math.max(1, P + falta), sobra: sobra.filter(x => x.n > 0), comprar: com.filter(x => /^(Madera|Tubo galvanizado|Tronco|Listón de|Tablero|Puerta ext|Ventana)/.test(x.nom)).map(x => [x.nom, x.c, x.u]), falta };
}
export function una(k: K, S: Est, m2: number): Prop | null {
  const e = elige(k, { m2, pend: 0, agua: false, mueve: false, nieve: S.nieve }), s = CASAS9[k].m.completa(clon(e.s)), hay = new Set(S.mad.filter(x => x.n > 0).map(x => x.s)); s.stock = S.mad.filter(x => k == 'D' || !esT(x.s) && (k == 'K' || x.s != 'TR')); s.otros = clon(S.otros); if (Array.isArray(s.vanos)) calza(s.vanos, S.otros);
  const prueba = (q: any) => { try { const a = arma(k, q); return a.mal ? null : mide(k, e.mod.n, a, S) } catch { return null } }; let m = prueba(s), base = s;
  if (typeof s.pw == 'number') for (const o of S.otros) if (o.k == 'puerta' && o.n > 0 && Math.abs(o.w - s.pw) <= .4 && Math.abs(o.h - s.ph) <= .4) { const q = { ...clon(base), pw: o.w, ph: o.h }, r = prueba(q); if (r && (!m || r.falta < m.falta - 1)) { m = r; base = q } }
  for (const [c, l] of CAMPOS[k] ?? []) { if (c == 'secAlt' && !(s.La > 0)) continue; for (const x of l) if (hay.has(x) && x != base[c]) { const q = { ...clon(base), [c]: x }, r = prueba(q); if (r && (!m || r.falta < m.falta - 1)) { m = r; base = q } } } return m;
}
export const madera = (p: Prop) => p.ml ? p.mlP / p.ml : 0;
/** Con tamaño pedido, ese. Sin él, la más grande a la que le alcanza la madera; si ninguna, la que mejor la aprovecha. */
export function busca(k: K, S: Est): Prop | null {
  if (S.m2) return una(k, S, S.m2); let m: Prop | null = null; const vistos = new Set<string>();
  for (const t of TAM) { const p = una(k, S, t); if (!p) continue; const id = p.piso.toFixed(1); if (vistos.has(id)) continue; vistos.add(id); const a = madera(p) >= ALCANZA; if (!m || a || madera(m) < ALCANZA && madera(p) > madera(m)) m = p; else if (madera(m) >= ALCANZA) break } return m;
}
export const ordena = (l: Prop[]) => [...l].sort((a, b) => b.parte - a.parte);
