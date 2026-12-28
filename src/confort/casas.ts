/** Lee la casa que el usuario ya tiene en las otras calculadoras (mismo navegador) y la reduce a superficies. */
import { suma } from '../comun/util';
import { NAT } from '../comun/natural';
import { completa, modelo } from '../domo/modelo';
import { Lado, amplia, completa as completaR, modelo as modeloR, muroCom } from '../recta/modelo';
import { completa as completaY, modelo as modeloY } from '../yurta/modelo';
import type { Sup } from './calculo';
export interface Casa { n: string; piso: number; vol: number; sup: Sup[]; apoyo: 'ventilado' | 'terreno'; dorm: number; banos: number; /** m² de tabiques, donde se cuentan aparte */ tab?: number; alto: number; tipo: string; /** terminación interior de muros (con espesor en mm) y cielo; muro grueso por fuera (m) y techo vivo */ ter?: { muro: string; e: number; techo: string; nat?: { k: string; e: number; rev: number }; vivo?: boolean } }
const lee = (k: string) => { try { return JSON.parse(localStorage.getItem(k) || 'null')?.S ?? null } catch { return null } };
type Van = { c: string; t: string; w: number; h: number; m?: number };
const vidriada = (v: Van) => v.t != 'puerta' || v.w >= 1.4; // una puerta ancha es un ventanal

export function casaA(S: any): Casa {
  const cat = Math.hypot(S.W / 2, S.H), inc = Math.atan2(S.H, S.W / 2) * 180 / Math.PI, Hi = S.H - .25, La = Math.min(S.La, S.L), wl = Math.max(0, S.W * (1 - S.hl / Hi)), van = S.vanos as Van[];
  const fach = (c: string, az: number): Sup => { const v = van.filter(x => x.c == c); return { t: 'muro', az, inc: 90, area: S.W * S.H / 2, vid: suma(v.filter(vidriada), x => x.w * x.h), pta: suma(v.filter(x => !vidriada(x)), x => x.w * x.h) } };
  const lado = (l: string, az: number): Sup => ({ t: inc > 60 ? 'muro' : 'techo', az, inc, area: cat * S.L, vid: suma((S.clar ?? []).filter((c: any) => c.lado == l) as Van[], c => c.w * c.h), pta: 0 });
  return { n: S.nombre, tipo: 'Casa en A', piso: S.W * S.L * .93 + La * wl, vol: S.W * Hi / 2 * S.L * .9, sup: [fach('F', 0), lado('D', 270), fach('P', 180), lado('I', 90)], apoyo: 'ventilado', dorm: (S.dist == 'dorm' ? 1 : 0) + (La ? 1 : 0) || 1, banos: S.dist == 'libre' ? 0 : 1, alto: S.H, ter: { muro: S.int ?? 'tabla', e: (S.eBarro ?? .04) * 1000, techo: S.rcie ?? 'tabla' } };
}
export function casaC(S: any): Casa {
  const T: Record<string, [number, number]> = { '20': [6.058, 2.591], '20HC': [6.058, 2.896], '40': [12.192, 2.591], '40HC': [12.192, 2.896] }, A = 2.438;
  const M = (S.mods as any[]).map(m => { const [L, H] = T[m.t]; return { x0: m.x, y0: m.y, x1: m.x + (m.r ? L : A), y1: m.y + (m.r ? A : L), n: m.n as number, H, L, r: m.r } }), sup: Sup[] = [], tapa = (a: number, b: number, c: number, d: number) => Math.max(0, Math.min(b, d) - Math.max(a, c));
  // caras: frente -y, atrás +y, derecha +x, izquierda -x (mirando desde el frente)
  M.forEach((m, i) => { for (const [az, eje, val, a, b, letra] of [[0, 'y', m.y0, m.x0, m.x1, m.r ? 'I' : 'F'], [180, 'y', m.y1, m.x0, m.x1, m.r ? 'D' : 'P'], [270, 'x', m.x1, m.y0, m.y1, m.r ? 'P' : 'D'], [90, 'x', m.x0, m.y0, m.y1, m.r ? 'F' : 'I']] as [number, 'x' | 'y', number, number, number, string][]) {
    const otro = suma(M.filter((q, j) => j != i && q.n == m.n), q => { const cara = az == 0 ? q.y1 : az == 180 ? q.y0 : az == 270 ? q.x0 : q.x1; return Math.abs(cara - val) < .05 ? eje == 'y' ? tapa(a, b, q.x0, q.x1) : tapa(a, b, q.y0, q.y1) : 0 });
    const v = (S.vanos as Van[]).filter(q => q.m == i && q.c == letra), area = Math.max(0, b - a - otro) * m.H, vid = suma(v.filter(vidriada), q => q.w * q.h); if (area > .1) sup.push({ t: 'muro', az, inc: 90, area, vid: Math.min(vid, area), pta: suma(v.filter(q => !vidriada(q)), q => q.w * q.h) }) } });
  const sobre = (d: number) => suma(M, m => m.L * A - suma(M.filter(q => q.n == m.n + d), q => tapa(m.x0, m.x1, q.x0, q.x1) * tapa(m.y0, m.y1, q.y0, q.y1)));
  sup.push({ t: 'techo', az: 0, inc: 0, area: sobre(1), vid: 0, pta: 0 }); const rec = (S.mods as any[]).flatMap(m => m.rec ?? []), j = [0, 180, 270, 90].flatMap(az => { const a = sup.filter(s => s.t == 'muro' && s.az == az); return a.length ? [{ ...a[0], area: suma(a, s => s.area), vid: suma(a, s => s.vid), pta: suma(a, s => s.pta) }] : [] });
  return { n: S.nombre, tipo: 'Container', piso: suma(M, m => (m.L - .16) * 2.2), vol: suma(M, m => (m.L - .16) * 2.2 * (m.H - .3)), sup: [...j, ...sup.filter(s => s.t == 'techo')], apoyo: S.tipoPil == 'losa' ? 'terreno' : 'ventilado', dorm: rec.filter((r: any) => r.k == 'dorm').length || 1, banos: rec.filter((r: any) => r.k == 'bano').length, alto: Math.max(...M.map(m => m.n * 2.7 + m.H)), ...(S.lado == 'fuera' ? {} : { ter: { muro: S.int ?? 'tabla', e: (S.eBarro ?? .03) * 1000, techo: S.rcie ?? 'tabla' } }) };
}
export function casaDomo(S0: any): Casa {
  const S = completa(S0), M = modelo(S), g = M.g, G = new Map<string, Sup>(), az = (x: number, y: number) => (Math.round(Math.atan2(-x, -y) * 180 / Math.PI / 45) * 45 + 360) % 360; // frente -y; visto desde arriba, la izquierda (-x) queda a favor del reloj
  const pon = (t: 'muro' | 'techo', a: number, inc: number, area: number, vid: number, pta = 0) => { const k = `${t}${a}-${inc}`, s = G.get(k) ?? { t, az: a, inc, area: 0, vid: 0, pta: 0 }; s.area += area; s.vid += vid; s.pta += pta; G.set(k, s) };
  g.caras.forEach((c, i) => { const inc = Math.acos(c.n[2]) * 180 / Math.PI, ig = inc > 60 ? 75 : inc > 30 ? 45 : 0; pon(inc > 60 ? 'muro' : 'techo', ig ? az(c.n[0], c.n[1]) : 0, ig, c.area, M.vent.has(i) ? c.area : 0) });
  g.base.forEach((i, k) => { if (S.muro > 0) { const p = g.nodos[i].p, q = g.nodos[g.base[(k + 1) % g.base.length]].p; pon('muro', az(p[0] + q[0], p[1] + q[1]), 90, Math.hypot(p[0] - q[0], p[1] - q[1]) * S.muro, 0) } });
  pon('muro', 0, S.muro > 0 ? 90 : 75, 0, S.pw >= 1.4 ? M.aPuerta : 0, S.pw >= 1.4 ? 0 : M.aPuerta);
  return { n: S.nombre, tipo: 'Domo', piso: g.aBase, vol: M.vol, sup: [...G.values()].filter(s => s.area > .05), apoyo: S.fund == 'losa' ? 'terreno' : 'ventilado', dorm: S.dist == 'dorm2' ? 2 : 1, banos: 1, alto: M.H, ...(S.forro == 2 ? { ter: { muro: 'quila', e: 25, techo: 'quila' } } : {}) };
}
/** Una ampliación se suma a la casa que ya está, salvo con `sola`, que deja lo que falta construir. */
export function casaR(S0: any, sola = false): Casa {
  const S = completaR(S0), M = modeloR(S, true), AZ: Record<Lado, number> = { F: 0, D: 270, P: 180, I: 90 }, inc = Math.round(S.pend), an = M.plano ? 1 : M.cos;
  const vid = (v: Van) => M.bod ? v.t != 'puerta' : vidriada(v), muro = (c: Lado): Sup => { const v = S.vanos.filter(q => q.c == c); return { t: 'muro', az: AZ[c], inc: 90, area: M.muros[c].area, vid: suma(v.filter(vid), q => q.w * q.h), pta: suma(v.filter(q => !vid(q)), q => q.w * q.h) } };
  const techo = (az: number, k: number): Sup => ({ t: 'techo', az, inc, area: S.W * S.L * k / an, vid: 0, pta: 0 });
  const K: Casa = { n: S.nombre, tipo: M.bod ? 'Bodega' : M.arb ? 'Casa en el árbol' : M.rue ? 'Tiny house con ruedas' : M.pal ? 'Palafito' : M.troncos ? 'Casa de troncos' : 'Cabaña rectangular', piso: M.aPiso + M.aAlt, vol: M.vol, sup: [...(['F', 'D', 'P', 'I'] as Lado[]).filter(c => muroCom(S, c) == 'no').map(muro), ...(M.dos ? [techo(270, .5), techo(90, .5)] : [techo(270, 1)])], apoyo: M.losa ? 'terreno' : 'ventilado', dorm: M.bod ? 0 : ({ dorm: 1, dorm2: 2 }[S.dist] ?? 0) + (M.La ? 1 : 0) || 1, banos: S.dist == 'libre' ? 0 : 1, alto: M.H, ter: { muro: S.int, e: S.eBarro * 1000, techo: S.rcie, ...(M.nat ? { nat: { k: M.nat.k, e: M.nat.e, rev: NAT[M.nat.k].rev } } : {}), ...(S.cub == 'vivo' ? { vivo: true } : {}) } };
  if (!amplia(S)) return K; const dorm = { dorm: 1, dorm2: 2 }[S.dist] ?? 0; if (sola) return { ...K, tipo: 'Ampliación', dorm };
  const A = casaR(S.ant), sup = A.sup.filter(s => s.t != 'muro' || s.az != 180); for (const s of K.sup) { const o = sup.find(o => o.t == s.t && o.az == s.az && o.inc == s.inc); if (o) { o.area += s.area; o.vid += s.vid; o.pta += s.pta } else sup.push(s) }
  return { ...K, piso: A.piso + K.piso, vol: A.vol + K.vol, sup, dorm: A.dorm + dorm, banos: A.banos + K.banos };
}
export function casaY(S0: any): Casa {
  const S = completaY(S0), M = modeloY(S, true), inc = Math.round(S.pend), vid = [0, 0, 0, 0]; M.ven.forEach(a => vid[((Math.round(-a / (Math.PI / 2)) % 4) + 4) % 4] += M.aVen / M.ven.length);
  return { n: S.nombre, tipo: 'Yurta', piso: M.aPiso, vol: M.vol, sup: [...[0, 90, 180, 270].map((az, i): Sup => ({ t: 'muro', az, inc: 90, area: Math.PI * S.D * S.hm / 4, vid: vid[i], pta: i ? 0 : S.pw * S.ph })), ...[0, 90, 180, 270].map((az): Sup => ({ t: 'techo', az, inc, area: Math.PI * (M.R + M.r0) * (M.R - M.r0) / M.cos / 4, vid: 0, pta: 0 })), { t: 'techo', az: 0, inc: 0, area: M.aCup, vid: M.aCup, pta: 0 }], apoyo: 'ventilado', dorm: S.dist == 'dorm2' ? 2 : 1, banos: 1, alto: M.H, ...(M.dis.area ? { tab: M.dis.area } : {}) };
}
/** Versiones guardadas en cada calculadora, con clave «letra:id». */
export function guardadasV(): Record<string, Casa> {
  const o: Record<string, Casa> = {}; for (const k in CLAVE) if (habitable(k)) try { const v = JSON.parse(localStorage.getItem(CLAVE[k] + '-proy') || 'null'); if (Array.isArray(v)) for (const p of v) if (p?.id && p.S) try { o[`${k}:${p.id}`] = { ...deEstado(k, p.S), n: `${p.n} (versión guardada)` } } catch { /* proyecto de otra versión */ } } catch { /* dañado */ } return o;
}
/** Dónde guarda su proyecto cada calculadora de casas. */
export const CLAVE: Record<string, string> = { A: 'casaA', C: 'casaC', D: 'domo', R: 'cabana', T: 'tiny', B: 'arbol', P: 'palafito', K: 'troncos', Y: 'yurta', G: 'bodega' };
/** Nadie vive en una bodega: no lleva clima, calefacción, agua ni huerta. Cuenta en el terreno y en la obra. */
const habitable = (k: string) => k != 'G';
const LEE: Record<string, (s: any) => Casa> = { A: casaA, C: casaC, D: casaDomo, Y: casaY };
export const manual = (L: number, W: number, H: number, v: number[]): Casa => ({ n: 'Casa a mano', tipo: 'Rectangular', piso: L * W, vol: L * W * H, sup: [...[[0, W], [90, L], [180, W], [270, L]].map(([az, l], i) => ({ t: 'muro' as const, az, inc: 90, area: l * H, vid: Math.min(v[i], l * H), pta: i ? 0 : 1.9 })), { t: 'techo', az: 0, inc: 0, area: L * W, vid: 0, pta: 0 }], apoyo: 'ventilado', dorm: 1, banos: 1, alto: H });
export const deEstado = (k: string, s: any): Casa => (LEE[k] ?? casaR)(s);
export function guardadas(bodega = false): Record<string, Casa> {
  const o: Record<string, Casa> = {}; for (const k in CLAVE) if (bodega || habitable(k)) { const s = lee(CLAVE[k]); if (s) try { o[k] = deEstado(k, s) } catch { /* proyecto de otra versión */ } } return o;
}
