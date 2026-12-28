/** La casa guardada, lista para ponerla en el terreno: medidas en planta, ventanas y dibujo 3D real. */
import * as RM from '../recta/modelo';
import { escena as escenaR } from '../recta/vista3d';
import * as YM from '../yurta/modelo';
import { escena as escenaY } from '../yurta/vista3d';
import * as DM from '../domo/modelo';
import { escena as escenaD } from '../domo/vista3d';
import { alturaPiso } from '../domo/planos';
import * as AM from '../casa-a/modelo.js';
import { ponM as ponMA, ponS as ponSA } from '../casa-a/estado.js';
import { arma3D as armaA } from '../casa-a/vista3d.js';
import * as CM from '../container/modelo.js';
import { ponM as ponMC, ponS as ponSC } from '../container/estado.js';
import { arma3D as armaC } from '../container/vista3d.js';
import { CLAVE, Casa, deEstado, guardadas, manual } from '../confort/casas';
import { f, graba, lee } from '../comun/util';
import { CASAS } from '../comun/respaldo';
import type { Cara, V3 } from '../comun/tres';
import type { Caida, Muro2, P, Vano } from './calculo';

export interface Puesta3 extends Casa { k: string; w: number; l: number; /** centro de la planta en ejes de la casa */ cx: number; cy: number; caja: [number, number, number, number]; redonda: boolean; vanos: Vano[]; /** tabiques */ tabs?: Muro2[]; /** las ventanas están donde dice la casa y se conoce su techo */ real?: boolean; /** acepta terreno inclinado en su cálculo */ inclina: boolean; /** caras y profundidad del terreno bajo el piso en el punto más alto */ arma(q: Caida | null): { caras: Cara[]; base: number } }
const vidrio = (v: any) => v.t != 'puerta' || v.w >= 1.4, puntos = (c: Cara): V3[] => 'p' in c ? c.p : [c.a, c.b];
const fondo = (caras: Cara[]) => Math.max(0, -Math.min(0, ...caras.flatMap(c => puntos(c).map(p => p[2]))));
/** Una ventana por lado con el vidrio que tenga, cuando la casa no guarda posiciones. */
const porLado = (K: Casa, w: number, l: number, cx: number, cy: number): Vano[] => K.sup.filter(s => s.vid > .05 && s.inc > 60).map(s => { const a = s.az * Math.PI / 180, n: P = [-Math.sin(a), -Math.cos(a)], h = 1.2; return { x: cx + n[0] * w / 2, y: cy + n[1] * l / 2, n, w: Math.min(s.vid / h, Math.abs(n[0]) > .7 ? l : w), z: .9, h } });
function bloque(x0: number, x1: number, y0: number, y1: number, H: number): Cara[] {
  const q = (p: V3[], n: V3, col: number[], ni = 2): Cara => ({ p, n, col, ni }), m = [222, 196, 150], z = -.4;
  return [q([[x0, y0, z], [x1, y0, z], [x1, y0, H], [x0, y0, H]], [0, -1, 0], m), q([[x1, y0, z], [x1, y1, z], [x1, y1, H], [x1, y0, H]], [1, 0, 0], m), q([[x1, y1, z], [x0, y1, z], [x0, y1, H], [x1, y1, H]], [0, 1, 0], m), q([[x0, y1, z], [x0, y0, z], [x0, y0, H], [x0, y1, H]], [-1, 0, 0], m), q([[x0, y0, H], [x1, y0, H], [x1, y1, H], [x0, y1, H]], [0, 0, 1], [120, 124, 134], 3), q([[-.5 + (x0 + x1) / 2, y0 - .02, 0], [.5 + (x0 + x1) / 2, y0 - .02, 0], [.5 + (x0 + x1) / 2, y0 - .02, 2], [-.5 + (x0 + x1) / 2, y0 - .02, 2]], [0, -1, 0], [150, 98, 56], 2.1)];
}
const enLadera = (S: any, q: { desn: number; baja: string } | null) => q ? { ...S, desn: Math.min(4, q.desn), bajaA: q.baja } : S;
const tabA = (m: any): Muro2[] => { if (!m.zonas) return []; const h = m.hTab, a = m.anchoInt(0) , y = m.L ?? 0; return [{ a: [-a / 2, y - m.Dz], b: [a / 2, y - m.Dz], h }, { a: [m.xdiv, y - m.Dz], b: [m.xdiv, y], h: Math.min(h, m.altInt(m.xdiv)) }] };
export const casas = () => guardadas(true);
const proyectos = (k: string): any[] => { const v = lee(CLAVE[k] + '-proy'); return Array.isArray(v) ? v.filter(p => p?.id && p.S) : [] };
/** Versiones guardadas en cada calculadora, con clave «letra:id». */
export const versiones = (): Record<string, string> => Object.fromEntries(Object.keys(CLAVE).flatMap(k => proyectos(k).map(p => [`${k}:${p.id}`, `${CASAS[CLAVE[k]]}: ${p.n} (versión guardada)`])));
const estadoR = (clave: string) => { const [k, id] = clave.split(':'), s = !'RTBPKG'.includes(k) ? null : id ? proyectos(k).find(p => String(p.id) == id)?.S : lee(CLAVE[k])?.S; return s ? RM.completa(s) : null };
export type Mc = 'no' | 'pone' | 'usa';
/** Muros compartidos que cuenta el proyecto de esta casa. */
export const murosCom = (clave: string): Record<'I' | 'D', string> => { const S = estadoR(clave); return { I: S ? RM.muroCom(S, 'I') : 'no', D: S ? RM.muroCom(S, 'D') : 'no' } };
/** Por qué el costado `la` de `a` y el opuesto de `b` no pueden ser un solo muro; vacío si pueden. */
export function porQueNo(a: string, b: string, la: 'I' | 'D'): string {
  const A = estadoR(a), B = estadoR(b), lb = la == 'I' ? 'D' : 'I'; if (A?.ant || B?.ant) return 'una de las dos tiene una ampliación'; if (!A || !B || !RM.comparte(A) || !RM.comparte(B)) return RM.esBodega(A ?? {}) || RM.esBodega(B ?? {}) ? 'una bodega lleva su propio muro' : 'solo pueden las casas de marco sobre pilotes o losa, sin muro grueso'; if (a == b) return 'las dos usan el mismo proyecto. Guarda una como versión en su calculadora y elígela aquí';
  const ha = RM.altoMuro(A, la, 0), hb = RM.altoMuro(B, lb, 0); if (Math.abs(A.L - B.L) > .05 || Math.abs(A.T - B.T) > .05) return `tienen que medir lo mismo de largo y de terraza (${f(A.L)} y ${f(A.T)} m contra ${f(B.L)} y ${f(B.T)} m)`; if (Math.abs(ha - hb) > .05) return `ese muro mide ${f(ha)} m de alto en una y ${f(hb)} m en la otra`;
  if (Math.abs(RM.grueso(A) - RM.grueso(B)) > .001) return 'los muros tienen distinto grueso'; const n = A.vanos.filter(v => v.c == la).length + B.vanos.filter(v => v.c == lb).length; return n ? `en ese muro hay ${n} ${n == 1 ? 'abertura' : 'aberturas'}. Muévelas a otro lado en su calculadora` : '';
}
/** Escribe en el proyecto o la versión quién construye el muro de un costado. */
export function ponMuro(clave: string, c: 'I' | 'D', v: Mc): boolean {
  const [k, id] = clave.split(':'), d = { [c == 'I' ? 'mcI' : 'mcD']: v }; if (id) { const l = proyectos(k), p = l.find(p => String(p.id) == id); return !!p && graba(CLAVE[k] + '-proy', l.map(q => q == p ? { ...p, S: { ...p.S, ...d } } : q)) }
  const g = lee(CLAVE[k]); return !!g?.S && graba(CLAVE[k], { ...g, S: { ...g.S, ...d } });
}
/** `clave`: letra de la calculadora, «letra:id» de una versión, o M con medidas a mano. */
export function trae(clave: string, man: number[]): Puesta3 { return { ...arma(clave, man), k: clave } }
function arma(clave: string, man: number[]): Puesta3 {
  const [k, id] = clave.split(':'); let S0: any = null, K: Casa | null = null; try { S0 = k == 'M' ? null : id ? proyectos(k).find(p => String(p.id) == id)?.S : lee(CLAVE[k])?.S; if (S0) { K = deEstado(k, S0); if (id) K.n = proyectos(k).find(p => String(p.id) == id).n } } catch { /* proyecto de otra versión */ }
  if (K) try {
    if ('RTBPKG'.includes(k)) {
      const S = RM.entera(RM.completa(S0)), { W, L } = S, M0 = RM.modelo(S, true), T = M0.T, inclina = S.apoyo != 'ruedas';
      const vanos = S.vanos.filter(v => M0.bod ? v.t != 'puerta' : vidrio(v)).map((v): Vano => v.c == 'F' ? { x: v.x - W / 2, y: 0, n: [0, -1], w: v.w, z: v.z, h: v.h } : v.c == 'P' ? { x: v.x - W / 2, y: L, n: [0, 1], w: v.w, z: v.z, h: v.h } : { x: v.c == 'I' ? -W / 2 : W / 2, y: v.x, n: [v.c == 'I' ? -1 : 1, 0], w: v.w, z: v.z, h: v.h });
      return { ...K, k, w: W, l: L + T, cx: 0, cy: (L - T) / 2, caja: [-W / 2, W / 2, 0, L], redonda: false, vanos, real: true, tabs: M0.tab.map(t => ({ a: [t.x0, t.y0], b: [t.x1, t.y1], h: M0.hTab })), inclina, arma(q) { const s = inclina && q ? { ...S, desn: Math.min(4, q.desn), bajaA: q.baja } : S, M = RM.modelo(s, true); return { caras: escenaR(s, M, 'terminada'), base: M.zt } } };
    }
    if (k == 'A') { const S = AM.completa(S0) as any; return { ...K, k, w: S.W, l: S.L + S.T, real: true, tabs: tabA({ ...AM.modelo(S), L: S.L }), cx: 0, cy: (S.L - S.T) / 2, caja: [-S.W / 2, S.W / 2, 0, S.L], redonda: false, inclina: true, vanos: S.vanos.filter(vidrio).map((v: any): Vano => ({ x: v.x, y: v.c == 'F' ? 0 : S.L, n: [0, v.c == 'F' ? -1 : 1], w: v.w, z: v.z, h: v.h })), arma(q) { const s = enLadera(S, q), m = AM.modelo(s); ponSA(s); ponMA(m); return { caras: armaA('cubierta') as Cara[], base: AM.ESP_PISO + m.h(s.secPiso) + m.h(s.secMae) + s.hPil } } } }
    if (k == 'C') { const S = CM.completa(S0) as any, M = CM.modelo(S) as any, x0 = Math.min(...M.mods.map((m: any) => m.x0)), x1 = Math.max(...M.mods.map((m: any) => m.x1)), y0 = Math.min(...M.mods.map((m: any) => m.y0)), y1 = Math.max(...M.mods.map((m: any) => m.y1)), w = x1 - x0, l = y1 - y0, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2; return { ...K, k, w, l, cx, cy, caja: [x0, x1, y0, y1], redonda: false, inclina: true, vanos: porLado(K, w, l, cx, cy), arma(q) { const s = enLadera(S, q); ponSC(s); ponMC(CM.modelo(s)); const caras = armaC('fuera') as Cara[]; return { caras, base: s.tipoPil == 'losa' ? fondo(caras) : s.hPil } } } }
    const D = k == 'D' ? DM.completa(S0) : YM.completa(S0), d = D.D, dis = k == 'D' ? DM.modelo(D as DM.Estado).dis : YM.modelo(D as YM.Estado, true).dis; return { ...K, k, real: k == 'Y', tabs: dis.tab.map(t => ({ a: [t.x0, t.y0], b: [t.x1, t.y1], h: Math.min(...t.u.map(u => u[1]).filter(h => h > 1), dis.hT) })), w: d, l: d, cx: 0, cy: 0, caja: [-d / 2, d / 2, -d / 2, d / 2], redonda: true, inclina: true, vanos: porLado(K, d, d, 0, 0), arma(q) { const s = enLadera(D as any, q); if (k == 'D') return { caras: escenaD(s, DM.modelo(s), 'terminada'), base: alturaPiso(s) }; const m = YM.modelo(s, true); return { caras: escenaY(s, m, 'terminada'), base: m.zt } } };
  } catch { /* proyecto de otra versión: se usa un bloque */ }
  const [l, w, h] = K ? [Math.sqrt(K.piso * 1.4), Math.sqrt(K.piso / 1.4), K.alto] : man, B = K ?? manual(l, w, h, [3, 3, 2, 1]);
  return { ...B, k, w, l, cx: 0, cy: l / 2, caja: [-w / 2, w / 2, 0, l], redonda: false, inclina: false, vanos: porLado(B, w, l, 0, l / 2), arma: () => ({ caras: bloque(-w / 2, w / 2, 0, l, h), base: .4 }) };
}
