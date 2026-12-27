/** Muebles y altillos: datos, piezas, resistencia, materiales y corrección. No depende de la pantalla.
 *  Cada pieza es una caja con su medida real: de esa lista salen el 3D, los planos, los cortes y las compras.
 *  Ejes: x de izquierda a derecha, centrado; la espalda del mueble queda en y = 0 y el frente avanza hacia -y; z desde el piso. */
import { clon, f, red, suma } from '../comun/util';
import { Compra, repartir } from '../comun/cortes';
import { resiste } from '../comun/secciones';
import { uViga } from '../comun/viga';
import { G } from '../comun/suelo';
import type { Lateral } from '../comun/lateral';
import type { Grupo } from '../comun/precios';
import { OGUC } from '../escala/modelo';
import { Hoja, Rec, planchas } from './planchas';
export type Que = 'cama' | 'litera' | 'meson' | 'mesa' | 'banca' | 'estante' | 'altillo';
export const QUE: Record<Que, string> = { cama: 'Cama', litera: 'Camarote', meson: 'Mesón', mesa: 'Mesa', banca: 'Banca', estante: 'Estante', altillo: 'Altillo' };
export interface Estado {
  nombre: string; cotas: boolean; cotasPl: boolean; que: string;
  /** colchón: ancho, largo y alto */ cA: number; cL: number; cH: number; /** alto donde apoya el colchón, abajo y arriba */ hB: number; hA: number; cab: string; secL: string;
  mW: number; mF: number; mH: number; mRep: number; mTapa: string;
  sW: number; sF: number; sH: number; bW: number; bF: number; bH: number; cub: string;
  eW: number; eF: number; eH: number; eRep: number; eDiv: number; kgm: number;
  aW: number; aF: number; aH: number; lado: string; secV: string; secM: string; sepV: number; aPos: number; qAlt: number;
  techo: number; fondo: string; esp: string; std: string; disp: Record<string, number[]>;
  suelo: string; qSuelo: number; viento: number; nieve: number; zsis: string; tsis: string; E: number; fb: number; merma: number;
}
export const DEF: Estado = {
  nombre: 'Mi mueble', cotas: true, cotasPl: true, que: 'cama', cA: 1.5, cL: 2, cH: .2, hB: .35, hA: 1.6, cab: 'si', secL: '2x6',
  mW: 1.8, mF: .6, mH: .9, mRep: 1, mTapa: 'doble', sW: 1.6, sF: .8, sH: .75, bW: 1.4, bF: .35, bH: .45, cub: 'tablero',
  eW: 1.2, eF: .3, eH: 1.8, eRep: 4, eDiv: 1, kgm: 35, aW: 2.4, aF: 2, aH: 2.1, lado: 'muro', secV: '2x6', secM: '2x8', sepV: .4, aPos: 2, qAlt: 2,
  techo: 2.4, fondo: 'si', esp: '18', std: 'cl', disp: { '1x4': [3.2], '2x2': [3.2], '2x3': [3.2], '2x4': [3.2, 4], '2x6': [3.2, 4], '2x8': [3.2, 4], '4x4': [3.2] },
  suelo: 'nose', qSuelo: 0, viento: .7, nieve: .5, zsis: '3', tsis: 'E', E: 8000, fb: 7, merma: 10
};
export const MODELOS: { id: string; n: string; d: string; s: Partial<Estado> }[] = [
  { id: 'cama', n: 'Cama', d: 'Dos plazas', s: { que: 'cama', cA: 1.5, cL: 2 } }, { id: 'litera', n: 'Camarote', d: 'Una plaza', s: { que: 'litera', cA: .9, cL: 2, cH: .15, hB: .3 } },
  { id: 'meson', n: 'Mesón', d: 'De cocina', s: { que: 'meson' } }, { id: 'mesa', n: 'Mesa', d: 'Seis personas', s: { que: 'mesa' } }, { id: 'banca', n: 'Banca', d: 'Tres personas', s: { que: 'banca' } },
  { id: 'estante', n: 'Estante', d: 'Libros o ropa', s: { que: 'estante' } }, { id: 'altillo', n: 'Altillo', d: 'Para dormir', s: { que: 'altillo', cA: 1.5, cH: .2, techo: 4 } }
];
export const completa = (x: Partial<Estado>): Estado => ({ ...clon(DEF), ...x, disp: { ...clon(DEF.disp), ...x.disp } });
/** Medida real de la madera cepillada, en mm. */
const REAL: Record<string, Record<string, [number, number]>> = {
  cl: { '1x4': [19, 90], '2x2': [41, 41], '2x3': [41, 65], '2x4': [41, 90], '2x6': [41, 138], '2x8': [41, 185], '4x4': [90, 90] },
  na: { '1x4': [19, 89], '2x2': [38, 38], '2x3': [38, 64], '2x4': [38, 89], '2x6': [38, 140], '2x8': [38, 184], '4x4': [89, 89] },
  eu: { '1x4': [20, 95], '2x2': [45, 45], '2x3': [45, 70], '2x4': [45, 95], '2x6': [45, 145], '2x8': [45, 195], '4x4': [95, 95] }
};
export const ESC = Object.keys(REAL.cl);
/** 16 CFR 1213.3: baranda sobre el colchón y abertura para subir. La separación entre tablas es más estricta que la guía. */
export const CAMAROTE = { sobre: .13, desde: .76, abre: .38, hueco: .075, edad: 6 };
/** Supuestos: persona en kN; al sentarse de golpe pesa el doble en vigas; en listones el colchón la reparte en 0,60 × 0,40 m; rigidez y flexión del terciado en MPa, y cuánto crece la flecha con carga permanente. */
export const SUP = { persona: 1, golpe: 2, Et: 6000, ft: 6, lenta: 2, ancho: .6, largo: .4 };
export interface Caja { nom: string; s: string; x0: number; x1: number; y0: number; y1: number; z0: number; z1: number; et: number }
export interface Pieza { s: string; nom: string; n: number; l: number; corte: string }
const RIEL = .06, HOL = .01, ESCALA = .36;

export function modelo(S: Estado, _rapido = false) {
  const R = REAL[S.std] ?? REAL.cl, b = R['2x4'][0] / 1000, an = (s: string) => R[s][1] / 1000, t1 = R['1x4'][0] / 1000, p4 = an('4x4'), eT = +S.esp / 1000, que = S.que as Que;
  const av: { n: 'error' | 'aviso'; t: string }[] = [], error = (t: string) => { av.push({ n: 'error', t }) }, aviso = (t: string) => { av.push({ n: 'aviso', t }) }, rev: { id: string; nom: string; u: number; det: string }[] = [];
  const cj: Caja[] = [], pon = (nom: string, s: string, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, et: number) => { if (x1 - x0 > .004 && y1 - y0 > .004 && z1 - z0 > .004) cj.push({ nom, s, x0, x1, y0, y1, z0, z1, et }) };
  /** Tablero acostado, partido si no cabe en una plancha. `ap`: apoyos donde puede ir la unión. */
  const tapa = (nom: string, x0: number, x1: number, y0: number, y1: number, z: number, e: number, et: number, ap: number[] = []) => {
    const c = [x0], lim = y1 - y0 > 1.22 ? 1.22 : 2.44; while (x1 - c[c.length - 1] > lim + 1e-6) { const u = c[c.length - 1], m = ap.filter(a => a > u + .3 && a <= u + lim + 1e-6), q = m.length ? m[m.length - 1] : u + lim; c.push(x1 - q < .15 ? q - .2 : q) } c.push(x1);
    const d = y1 - y0 > 2.44 ? [y0, (y0 + y1) / 2, y1] : [y0, y1]; for (let i = 1; i < c.length; i++) for (let j = 1; j < d.length; j++) pon(nom, 'T' + Math.round(e * 1000), c[i - 1], c[i], d[j - 1], d[j], z, z + e, et);
  };
  const viga = (id: string, nom: string, w: number, l: number, s: string, n: number, lim = 300, acostada = false) => { const [c, h] = R[s].map(v => v / 1000), r = acostada ? resiste('2x4', n, h, c, S.fb, S.E) : resiste('2x4', n, c, h, S.fb, S.E); rev.push({ id, nom, u: uViga(w, l, r.Mr, r.EI, lim), det: `${n > 1 ? `${n} de ` : ''}${s}, luz de ${f(l)} m` }) };
  const plancha = (id: string, nom: string, q: number, l: number, e: number, lim = 200) => { const r = resiste('2x4', 1, 1, e, SUP.ft, SUP.Et); rev.push({ id, nom, u: uViga(q, l, r.Mr, r.EI, lim), det: `Terciado de ${f(e * 1000, 0)} mm, luz de ${f(l)} m` }) };
  let W = 0, F = 0, H = 0, uso = 0, patas = 4; const zs: number[] = [], P2 = SUP.persona * SUP.golpe;
  /** Marco de cama: largueros en x, cabeceros en y, listones de lado a lado. `z`: donde apoya el colchón. */
  const marco = (z: number, X: number, Y: number, xa: number, ya: number, et: number, central: boolean, largo: 'x' | 'y') => {
    const luz = (largo == 'x' ? Y : X) / (central ? 2 : 1), sl = luz > 1.03 ? '2x4' : '1x4', hr = an(S.secL), zt = z + RIEL, zl = z - R[sl][0] / 1000, P = (nom: string, s: string, u0: number, u1: number, v0: number, v1: number, z0: number, z1: number, e: number) => largo == 'x' ? pon(nom, s, u0, u1, v0, v1, z0, z1, e) : pon(nom, s, v0, v1, u0, u1, z0, z1, e), [U0, L, V0, A] = largo == 'x' ? [xa, X, ya, Y] : [ya, Y, xa, X];
    return { hr, zt, zl, P, U0, L, V0, A, listones() { const an4 = an(sl), Mr = resiste('2x4', 1, an4, z - zl, S.fb, S.E).Mr, Mo = SUP.persona / 2 * (luz / 2 - SUP.largo / 4), paso = Math.max(an4 + .02, Math.min(an4 + .06, Mr * .98 * SUP.ancho / Mo)), n = Math.max(2, Math.ceil((L - an4) / paso - 1e-9) + 1), p = (L - an4) / (n - 1); for (let i = 0; i < n; i++) P('Listón', sl, U0 + i * p, U0 + i * p + an4, V0, V0 + A, zl, z, et + 1); viga('lis', 'Listones', 8 * Mo * p / SUP.ancho / luz ** 2, luz, sl, 1, 100, true) } };
  };

  if (que == 'cama') {
    const A = S.cA + 2 * HOL, L = S.cL + 2 * HOL, cen = A > 1.1, pan = S.cab == 'si' ? eT : 0; W = A + 2 * b; F = L + 2 * b + pan; H = S.cab == 'si' ? Math.max(1, S.hB + S.cH + .35) : S.hB + RIEL; const m = marco(S.hB, A, L, -A / 2, -pan - b - L, 1, cen, 'y'), y0 = -F, y1 = -pan, zr = Math.max(.02, m.zt - m.hr);
    for (const s of [-1, 1]) pon('Larguero de cama', S.secL, s < 0 ? -W / 2 : W / 2 - b, s < 0 ? -W / 2 + b : W / 2, y0, y1, m.zt - m.hr, m.zt, 1); for (const y of [y0, y1 - b]) pon('Cabecero de cama', S.secL, -A / 2, A / 2, y, y + b, m.zt - m.hr, m.zt, 1);
    for (const x of [-A / 2, A / 2 - p4]) for (const y of [y0 + b, y1 - b - p4]) pon('Pata', '4x4', x, x + p4, y, y + p4, 0, m.zl, 1);
    for (const x of [-A / 2, A / 2 - b]) pon('Apoyo de listones', '2x2', x, x + b, y0 + b + p4, y1 - b - p4, m.zl - an('2x2'), m.zl, 1);
    if (cen) { const h = an('2x4'); pon('Viga central', '2x4', -b / 2, b / 2, y0 + b, y1 - b, m.zl - h, m.zl, 1); pon('Pata central', '4x4', -p4 / 2, p4 / 2, (y0 + y1) / 2 - p4 / 2, (y0 + y1) / 2 + p4 / 2, 0, m.zl - h, 1); patas = 5; viga('cen', 'Viga central', P2 * 2 / L, L / 2, '2x4', 1) }
    m.listones(); if (pan) tapa_v('Respaldo', -W / 2, W / 2, 0, H); viga('lar', 'Largueros', P2 * (cen ? 1.2 : 1) / L, L - 2 * p4, S.secL, 1); uso = (cen ? 2 : 1) * SUP.persona; zs.push(S.hB); if (zr <= .02) error('El larguero toca el piso. Sube la cama o usa madera más baja.');
  } else if (que == 'litera') {
    const L = S.cL + 2 * HOL, A = S.cA + 2 * HOL; W = L + 2 * p4; F = A + 2 * p4; const g = S.hA + S.cH + CAMAROTE.sobre + .03; H = g; const X0 = -L / 2, X1 = L / 2, YF = -F + p4, YB = -p4;
    for (const x of [-W / 2, X1]) for (const y of [-F, YB]) pon('Poste de camarote', '4x4', x, x + p4, y, y + p4, 0, g, 1);
    for (const [k, z] of [S.hB, S.hA].entries()) {
      const m = marco(z, L, A, X0, YF, 1 + k, false, 'x'); if (z < m.hr - RIEL) error('El larguero de abajo toca el piso. Sube la cama de abajo.');
      for (const y of [YF - b, YB]) pon('Larguero de cama', S.secL, X0, X1, y, y + b, m.zt - m.hr, m.zt, 1 + k); for (const x of [X0 - b, X1]) pon('Cabecero de cama', S.secL, x, x + b, YF, YB, m.zt - m.hr, m.zt, 1 + k);
      for (const y of [YF, YB - b]) pon('Apoyo de listones', '2x2', X0, X1, y, y + b, m.zl - an('2x2'), m.zl, 1 + k); m.listones(); zs.push(z);
    }
    viga('lar', 'Largueros', P2 / L, L, S.secL, 1); const z0 = S.hA + RIEL, a4 = an('1x4'), n = Math.max(1, Math.ceil((g - z0) / (a4 + CAMAROTE.hueco) - 1e-9)), p = (g - z0) / n, xe = X0 + ESCALA, yo = YF - b;
    for (let i = 1; i <= n; i++) { const z = z0 + i * p; pon('Tabla de baranda', '1x4', xe - an('2x3'), X1, yo, yo + t1, z - a4, z, 4); pon('Tabla de baranda', '1x4', X0, X1, YB, YB + t1, z - a4, z, 4); for (const x of [X0 - t1, X1]) pon('Tabla de baranda', '1x4', x, x + t1, YF, YB, z - a4, z, 4) }
    const w3 = an('2x3'); for (const x of [X0, xe - w3]) pon('Larguero de escala', '2x3', x, x + w3, yo - b, yo, 0, g, 4); const ne = Math.ceil(z0 / .28), pe = z0 / ne; for (let i = 1; i < ne; i++) pon('Peldaño', '2x2', X0 + w3, xe - w3, yo - b, yo, i * pe - b, i * pe, 4);
    uso = 2 * SUP.persona; const li = S.hA + RIEL - an(S.secL) - S.hB - S.cH; if (li < .75) aviso(`Entre el colchón de abajo y la cama de arriba quedan ${f(li)} m. Con menos de 0,75 m no te sientas.`); const arr = S.techo - S.hA - S.cH; if (arr < .75) aviso(`Sobre el colchón de arriba quedan ${f(arr)} m hasta el techo. Deja 0,75 m o más.`);
    aviso(`La cama de arriba es para una sola persona de más de ${CAMAROTE.edad} años. Usa un colchón de ${f(S.cH * 100, 0)} cm o más bajo: con uno más alto la baranda no alcanza.`);
  } else if (que == 'meson') {
    W = S.mW; F = S.mF; H = S.mH; const eC = S.mTapa == 'doble' ? 2 * eT : eT, w3 = an('2x3'), n = Math.max(2, Math.ceil((W - w3) / .95 - 1e-9) + 1), p = (W - w3) / (n - 1), zt = H - eC, yf = -F + .02, xs = Array.from({ length: n }, (_, i) => -W / 2 + i * p), nv = Math.min(3, S.mRep), fo = S.fondo == 'si' ? .009 : 0; patas = 2 * n;
    for (const x of xs) { for (const y of [yf, -fo - b]) pon('Pata', '2x3', x, x + w3, y, y + b, 0, zt - w3, 1); pon('Travesaño', '2x3', x, x + b, yf + b, -fo - b, zt - w3, zt, 1) }
    for (const y of [yf, -fo - b]) pon('Viga de mesón', '2x3', -W / 2, W / 2, y, y + b, zt - w3, zt, 1);
    for (let i = 0; i < nv; i++) { const z = .12 + (zt - w3 - .12) * i / nv; for (const x of xs) pon('Travesaño', '2x3', x, x + b, yf + b, -fo - b, z, z + w3, 2); tapa('Repisa', -W / 2, W / 2, yf + b, -fo - b, z + w3, eT, 3, xs.slice(1).map(x => x + b / 2)); zs.push(z + w3 + eT) }
    if (nv) plancha('rep', 'Repisas', S.kgm * G / F * SUP.lenta, p, eT); for (let i = 0; i < (S.mTapa == 'doble' ? 2 : 1); i++) tapa('Cubierta', -W / 2, W / 2, -F, 0, zt + i * eT, eT, 3, xs.slice(1).map(x => x + b / 2)); if (fo) tapa_v('Fondo', -W / 2, W / 2, 0, zt, .009); uso = W; viga('mes', 'Vigas del mesón', .5 + .2, p, '2x3', 1); plancha('cub', 'Cubierta', 2, F - 2 * b, eT); if (H < .85 || H > .95) aviso('El alto cómodo para cocinar va de 0,85 a 0,95 m: unos 15 cm bajo el codo.'); if (F < .55) aviso('Con menos de 0,55 m de fondo no cabe un lavaplatos corriente.');
  } else if (que == 'mesa' || que == 'banca') {
    const M = que == 'mesa'; [W, F, H] = M ? [S.sW, S.sF, S.sH] : [S.bW, S.bF, S.bH]; const tab = S.cub == 'tablero', n6 = Math.max(1, Math.round(F / (an('2x6') + .004))), eC = tab ? eT : b, vo = M ? .06 : .03, sf = '2x4', hf = an(sf), z = H - eC, sp = M ? '4x4' : '2x3', pw = an(sp), pd = M ? p4 : b; if (!tab) F = n6 * an('2x6') + (n6 - 1) * .004;
    const x0 = -W / 2 + vo, x1 = W / 2 - vo, y0 = -F + vo, y1 = -vo, tr = Math.max(1, Math.ceil((x1 - x0 - pw) / (M ? 2 : 1.5) - 1e-9)), pp = (x1 - x0 - pw) / tr, xp = Array.from({ length: tr + 1 }, (_, i) => x0 + i * pp); patas = 2 * tr + 2; for (const x of xp) for (const y of [y0, y1 - pd]) pon('Pata', sp, x, x + pw, y, y + pd, 0, z, 1);
    for (const x of xp.slice(0, -1)) for (const y of [y0, y1 - b]) pon('Faldón largo', sf, x + pw, x + pp, y, y + b, z - hf, z, 1); for (const x of [x0, x1 - b]) pon('Faldón corto', sf, x, x + b, y0 + pd, y1 - pd, z - hf, z, 1);
    const lt = pp - pw, nt = Math.max(0, Math.ceil(lt / .7) - 1); for (const xi of xp.slice(0, -1)) for (let i = 1; i <= nt; i++) { const x = xi + pw + lt * i / (nt + 1); pon('Travesaño', sf, x - b / 2, x + b / 2, y0 + b, y1 - b, z - hf, z, 1) }
    if (!M) for (const x of xp.map(x => x + (pw - b) / 2)) pon('Amarre de patas', '2x3', x, x + b, y0 + pd, y1 - pd, .1, .1 + an('2x3'), 1);
    if (tab) tapa('Cubierta', -W / 2, W / 2, -F, 0, z, eT, 3); else for (let i = 0; i < n6; i++) pon('Tabla de cubierta', '2x6', -W / 2, W / 2, -F + i * (an('2x6') + .004), -F + i * (an('2x6') + .004) + an('2x6'), z, H, 3);
    const per = Math.max(1, Math.floor(W / (M ? .6 : .45))); uso = M ? .5 * W * F * 2 : per * SUP.persona; viga('fal', 'Faldones largos', M ? 1 : (per + 1) * SUP.persona / W / 2, lt, sf, 1); if (tab) plancha('cub', 'Cubierta', M ? 1.5 : P2 / .45 / F, Math.min(lt / (nt + 1), F), eT); if (M) aviso(`Caben ${per * 2 + (F >= .75 ? 2 : 0)} personas con 60 cm cada una.`); if (M && (H < .7 || H > .78)) aviso('El alto cómodo para comer va de 0,70 a 0,78 m.'); if (!M && (H < .4 || H > .48)) aviso('El alto cómodo para sentarse va de 0,40 a 0,48 m.');
  } else if (que == 'estante') {
    W = S.eW; F = S.eF; H = S.eH; const fo = S.fondo == 'si' ? .009 : 0, d = S.eDiv + 1, u = (W - (d + 1) * eT) / d, n = Math.max(2, S.eRep); for (let i = 0; i <= d; i++) { const x = -W / 2 + i * (u + eT), m = i && i < d; pon(m ? 'División' : 'Costado', 'T' + S.esp, x, x + eT, -F, -fo, 0, H - (m ? eT : 0), 1) }
    for (let i = 0; i < d; i++) { const x = -W / 2 + eT + i * (u + eT); for (let j = 0; j < n; j++) { const z = j == n - 1 ? H - eT : .06 + (H - eT - .06) * j / (n - 1); pon('Repisa', 'T' + S.esp, x, x + u, -F, -fo, z, z + eT, 2); if (!i && j < n - 1) zs.push(z + eT) } } cj.forEach(c => { if (c.nom == 'División') c.z1 = H }); 
    if (fo) tapa_v('Fondo', -W / 2, W / 2, 0, H, .009); else aviso('Sin fondo el estante se ladea. Pon el fondo o una diagonal por atrás.'); plancha('rep', 'Repisas', S.kgm * G / F * SUP.lenta, u, eT); uso = S.kgm * G * (W - (d + 1) * eT) * n; patas = d + 1;
    if (H > 2.4) error('El costado no sale de una plancha de 2,44 m. Baja el alto a 2,40 m.'); if (H > .8) aviso('Afírmalo al muro con dos escuadras: un sismo o un niño colgado lo botan.');
  } else {
    W = S.aW; F = S.aF; const h = S.aH, vj = an(S.secV), vm = Math.max(vj, an(S.secM)), sm = an(S.secM) >= vj ? S.secM : S.secV, zp = h - eT, bar = h > OGUC.sinBaranda, mu = S.lado != 'suelto', tres = S.lado == 'tres', np = Math.max(2, S.aPos), pf = -F; H = h + (bar ? OGUC.bar : 0);
    const nj = Math.ceil((W - b) / S.sepV - 1e-9), sj = (W - b) / nj, xj = Array.from({ length: nj + 1 }, (_, i) => -W / 2 + i * sj), y1 = mu ? -b : -2 * b, y0 = pf + 2 * b;
    for (const y of [pf, pf + b]) pon('Viga del frente', sm, -W / 2, W / 2, y, y + b, zp - vm, zp, 1); if (mu) pon('Larguero al muro', S.secV, -W / 2, W / 2, -b, 0, zp - vj, zp, 1); else for (const y of [-2 * b, -b]) pon('Viga de atrás', sm, -W / 2, W / 2, y, y + b, zp - vm, zp, 1);
    const xp = Array.from({ length: np }, (_, i) => -W / 2 + (W - p4) * i / (np - 1)); for (const x of xp) { pon('Poste', '4x4', x, x + p4, pf, pf + p4, 0, zp - vm, 1); if (!mu) pon('Poste', '4x4', x, x + p4, -p4, 0, 0, zp - vm, 1) } patas = np * (mu ? 1 : 2);
    for (const x of xj) pon('Viga de altillo', S.secV, x, x + b, y0, y1, zp - vj, zp, 2); tapa('Piso', -W / 2, W / 2, -F, 0, zp, eT, 3, xj.slice(1).map(x => x + b / 2));
    const q = S.qAlt + .25, lm = (W - p4) / (np - 1), Np = q * W * F / 2 / (np - 1) * (np > 2 ? 1 : .5); viga('vig', 'Vigas de altillo', q * sj, y1 - y0, S.secV, 1); viga('mae', 'Viga del frente', q * F / 2, lm, sm, 2); plancha('pis', 'Piso', q, sj, eT, 300); uso = S.qAlt * W * F;
    { const N = Np, l = zp - vm, r = l / p4, Fe = .5 * S.E / r ** 2, k = Fe / S.fb, c = (1 + k) / 1.6, fc = S.fb * (c - Math.sqrt(c * c - k / .8)); rev.push({ id: 'pos', nom: 'Postes', u: N / (p4 * p4 * 1000 * fc), det: `4x4, ${f(l)} m de alto, ${f(N / G, 0)} kg` }) }
    if (bar) { const zb = h + OGUC.bar, ab = .6, lados: [number, number, number, number][] = [[-W / 2 + ab, pf, W / 2, pf + b]]; if (!tres) lados.push([-W / 2, pf + b, -W / 2 + b, mu ? 0 : -b], [W / 2 - b, pf + b, W / 2, mu ? 0 : -b]); if (!mu) lados.push([-W / 2, -b, W / 2, 0]); const w4 = an('2x4'), w2 = an('2x2');
      for (const [x0, ya, x1, yb] of lados) { const ex = x1 - x0 > yb - ya, l = ex ? x1 - x0 : yb - ya, B = (nom: string, s: string, u0: number, u1: number, z0: number, z1: number) => ex ? pon(nom, s, x0 + u0, x0 + u1, ya, yb, z0, z1, 4) : pon(nom, s, x0, x1, ya + u0, ya + u1, z0, z1, 4), np = Math.max(1, Math.ceil(l / 1.2 - 1e-9)); for (let i = 0; i <= np; i++) { const u = (l - w4) * i / np; B('Poste de baranda', '2x4', u, u + w4, h, zb - b) } const v = (l - w4) / np, nt = Math.min(np, Math.ceil(l / 2.4)); for (let i = 0; i < nt; i++) { const c = (k: number) => k == 0 ? 0 : k == nt ? l : Math.round(k * np / nt) * v + w4 / 2; B('Pasamanos', '2x2', c(i), c(i + 1), zb - b, zb) } for (let i = 0; i < np; i++) { B('Riel de baranda', '2x2', i * v + w4, (i + 1) * v, h + .08, h + .08 + w2); const n = Math.ceil((v - w4 - OGUC.paso) / (OGUC.paso + w2) - 1e-9), g = (v - w4 - n * w2) / (n + 1); for (let j = 0; j < n; j++) { const u = i * v + w4 + g + j * (g + w2); B('Barrote', '2x2', u, u + w2, h + .08 + w2, zb - b) } } }
      if (S.lado == 'suelto') aviso('Suelto, con puros postes, se mueve de lado. Fíjalo a un muro o agrega diagonales en dos costados.') }
    const w4 = an('2x4'), xe = [-W / 2 + .04, -W / 2 + .6 - w4], ne = Math.ceil(h / .28), top = h + (bar ? .9 : 0); for (const x of xe) pon('Larguero de escala', '2x4', x, x + w4, pf - b, pf, 0, top, 4); for (let i = 1; i < ne; i++) pon('Peldaño', '2x3', xe[0] + w4, xe[1], pf - b, pf, i * h / ne - an('2x3'), i * h / ne, 4);
    const aj = zp - vm, ar = S.techo - h; zs.push(h); if (aj < 1.9) aviso(`Bajo la viga quedan ${f(aj)} m: se pasa agachado.`); if (ar < .95) aviso(`Sobre el altillo quedan ${f(ar)} m hasta el techo. Para sentarse hacen falta 0,95 m, y 2 m para estar de pie.`);
    if (mu) aviso('El larguero va atornillado a los pies derechos del muro, no al revestimiento.'); aviso(`${np > 2 ? 'El poste más cargado' : 'Cada poste'} baja ${f(Np / G, 0)} kg al piso: tiene que caer sobre una viga o un apoyo de la casa.`);
  }
  function tapa_v(nom: string, x0: number, x1: number, z0: number, z1: number, e = eT) { const n = Math.ceil((x1 - x0) / (z1 - z0 > 1.22 ? 1.22 : 2.44) - 1e-6); for (let i = 0; i < n; i++) pon(nom, 'T' + Math.round(e * 1000), x0 + (x1 - x0) * i / n, x0 + (x1 - x0) * (i + 1) / n, -e, 0, z0, z1, 5) }
  /* piezas, compra y planchas */
  const dim = (c: Caja) => [c.x1 - c.x0, c.y1 - c.y0, c.z1 - c.z0].sort((p, q) => q - p), pz = new Map<string, Pieza>(), rec: Record<string, (Rec & { n: number })[]> = {};
  for (const c of cj) { const [l, a] = dim(c); if (c.s[0] == 'T') { const L = rec[c.s] ??= [], q = L.find(r => r.nom == c.nom && Math.abs(r.a - l) < 6e-4 && Math.abs(r.b - a) < 6e-4); if (q) q.n++; else L.push({ nom: c.nom, a: l, b: a, n: 1 }) } else { const k = `${c.s}|${c.nom}|${l.toFixed(3)}`, q = pz.get(k); if (q) q.n++; else pz.set(k, { s: c.s, nom: c.nom, n: 1, l: +l.toFixed(3), corte: 'Recto' }) } }
  const piezas = [...pz.values()], compra: Record<string, Compra<{ l: number; nom: string }>> = {}; for (const s of ESC) { const L = S.disp[s] ?? [], p = piezas.filter(q => q.s == s); if (!p.length) continue; const mx = Math.max(0, ...L); if (!L.length) { error(`Marca qué largos de ${s} consigues.`); continue } const lar = p.find(q => q.l > mx + 1e-6); if (lar) { error(`${lar.nom}: mide ${f(lar.l)} m y el largo mayor de ${s} es ${f(mx)} m.`); continue } compra[s] = repartir(p.flatMap(q => Array.from({ length: q.n }, () => ({ l: q.l, nom: q.nom }))), L) }
  const corta: Record<string, Hoja[]> = {}; for (const k in rec) { const r = planchas(rec[k].flatMap(q => Array.from({ length: q.n }, () => q))); if (r) corta[k] = r; else error(`${rec[k].find(q => q.a > 2.44 || q.b > 1.22)?.nom ?? 'Una pieza'} no cabe en una plancha de 1,22 × 2,44 m.`) }
  for (const r of rev) if (r.u > 1) error(`${r.nom}: ${r.det}. Queda corta.`);
  const vol = (c: Caja) => (c.x1 - c.x0) * (c.y1 - c.y0) * (c.z1 - c.z0), volMad = suma(cj.filter(c => c.s[0] != 'T'), vol), kgM = volMad * 500, kgT = suma(cj.filter(c => c.s[0] == 'T'), vol) * 600, casa = kgM + kgT;
  const lat: Lateral = { rev: [], lin: [], tens: 0, largoT: 0 };
  return { av, rev, lat, cj, piezas, compra, rec, corta, W, F, H, zs, eT, b, patas, uso, volMad, area: W * F, m2: suma(Object.values(rec).flat(), r => r.a * r.b * r.n), sup: suma(cj, c => { const [a, d, e] = dim(c); return 2 * (a * d + a * e + d * e) }), items: [['Madera', kgM], ['Terciado', kgT]] as [string, number][], res: { casa, fund: 0, uso: uso / G, nieve: 0, N: (casa * G + uso) / patas, s: 0, q: 0, u: null as number | null, as: 0 }, npil: 0 };
}
export type Modelo = ReturnType<typeof modelo>;

export function materiales(S: Estado, M: Modelo): Grupo[] {
  const k = 1 + S.merma / 100, g: Grupo[] = [], G2 = (t: string) => { const o: Grupo = { t, i: [] }; g.push(o); return (id: string, nom: string, c: number, u: string, det = '') => { if (c > 1e-9) o.i.push({ id, nom, c: /^(un|planchas)$/.test(u) ? Math.ceil(c - 1e-6) : Math.ceil(c * 10 - 1e-6) / 10, u, det }) } }, n = (re: RegExp) => suma(M.piezas.filter(p => re.test(p.nom)), p => p.n);
  let a = G2('Madera'); for (const s of ESC) { const c = M.compra[s]; if (c) for (const l of [...new Set(c.bs.map(q => q.cap))].sort((x, y) => x - y)) a(`u${s}-${l}`, `Madera ${s} cepillada seca de ${f(l, 1)} m`, c.bs.filter(q => q.cap == l).length, 'un', `Sección real ${REAL[S.std][s].join(' × ')} mm`) }
  a = G2('Tableros'); for (const t of Object.keys(M.corta).sort()) a('u' + t, `Terciado de pino de ${t.slice(1)} mm, 1,22 × 2,44 m`, M.corta[t].length, 'planchas', `${suma(M.rec[t], r => r.n)} piezas. Los cortes están en Planos`);
  a = G2('Uniones y fijaciones'); const ml = suma(Object.values(M.rec).flat(), r => 2 * (r.a + r.b) * r.n), fin = n(/Listón|Tabla de baranda|Barrote/); a('ut70', 'Tornillo para madera de 5 × 70 mm', (suma(M.piezas, p => p.n) - fin) * 4 * k, 'un', 'Cuatro por pieza, con guía de 3 mm'); a('ut35', 'Tornillo para madera de 4 × 40 mm', (fin * 4 + ml / .2) * k, 'un', 'Listones, tablas y borde de los tableros cada 20 cm');
  const pe = S.que == 'litera' ? n(/Larguero de cama|Cabecero de cama/) * 4 : S.que == 'altillo' ? n(/^Poste$/) * 2 : S.que == 'cama' ? 8 : 0; a('up8', 'Perno coche M8 con golilla y tuerca', pe, 'un', S.que == 'altillo' ? 'Dos por poste, a la viga' : 'Dos por unión de larguero y pata'); if (S.que == 'altillo') { a('usv', 'Soporte metálico para viga', n(/Viga de altillo/) * 2, 'un'); a('utm', 'Tirafondo de 8 × 120 mm con golilla', S.lado == 'suelto' ? 0 : Math.ceil(S.aW / .4) * 2 + 2, 'un', 'Dos en cada pie derecho del muro') } a('ues', 'Escuadra metálica de 50 mm', S.que == 'estante' ? 2 : S.que == 'mesa' || S.que == 'banca' ? 8 : S.que == 'cama' && n(/central/) ? 4 : S.que == 'litera' ? n(/Tabla de baranda/) * 2 : 0, 'un');
  a = G2('Terminación'); a('uco', 'Cola para madera', M.piezas.length ? Math.max(.25, M.m2 * .05) : M.m2 * .05, 'L'); a('uli', 'Pliego de lija, granos 80, 120 y 180', Math.ceil(M.sup / 3), 'un'); a('uba', 'Aceite o barniz al agua, dos manos', M.sup * 2 / 11, 'L', `${f(M.sup, 1)} m² por mano`); return g.filter(x => x.i.length);
}

export function corrige(S0: Estado): Estado {
  const S = clon(S0), sube = (k: 'secL' | 'secV' | 'secM') => { const l = ['2x4', '2x6', '2x8'], i = l.indexOf(S[k]); if (i < 0 || i > 1) return false; S[k] = l[i + 1]; return true }; if (S.que == 'estante') { S.eH = Math.min(2.4, S.eH); if (S.eH > .8) S.fondo = 'si' }
  for (let i = 0; i < 40; i++) {
    const M = modelo(S, true), u = (id: string) => M.rev.find(r => r.id == id)?.u ?? 0; let c = false; if (M.av.some(a => /toca el piso/.test(a.t))) { S.hB = red(S.hB + .05); c = true } if (u('lar') > 1) c = sube('secL') || c; if (u('vig') > 1) c = sube('secV') || S.sepV > .3 && (S.sepV = red(S.sepV - .05), true) || c; if (u('mae') > 1) c = sube('secM') || S.aPos < 4 && (S.aPos++, true) || c;
    if (u('pis') > 1) { if (S.esp != '18') { S.esp = '18'; c = true } else if (S.sepV > .3) { S.sepV = red(S.sepV - .05); c = true } } if (u('rep') > 1 || u('cub') > 1) { if (S.esp != '18') { S.esp = '18'; c = true } else if (S.que == 'estante' && S.eDiv < 4) { S.eDiv++; c = true } else if (S.que == 'mesa' || S.que == 'banca') { if (S.cub != 'madera') { S.cub = 'madera'; c = true } } }
    if (M.av.some(a => /entre el colchón de abajo/i.test(a.t)) && S.hA + S.cH + .8 < S.techo) { S.hA = red(S.hA + .05); c = true } if (!c) break;
  }
  const nota = (s: Estado) => modelo(s, true).av.reduce((n, a) => n + (a.n == 'error' ? 100 : 1), 0); return nota(S) > nota(S0) ? clon(S0) : S;
}
