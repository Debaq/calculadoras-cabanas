/** Balance de calor por mes, sistemas de sol y estufas de masa. Sin DOM. */
import { f, suma } from '../comun/util';
import { Sup, declin, sol } from '../confort/calculo';
import type { Casa } from '../confort/casas';
import { FUE, Fuente, quema } from './fuente';

/* ========== CLIMA Y SOL ========== */
/** T: temperatura media del mes, °C. H: sol sobre suelo plano, kWh/m² al día. */
export interface Clima { n: string; lat: number; ano: number; T: number[]; H: number[] }
/** Pucón, 2021 a 2025, Open-Meteo. Es el punto de partida mientras no se baje el clima propio. */
export const PUCON: Clima = { n: 'Pucón', lat: -39.28, ano: 2021, T: [17.8, 18.3, 15.4, 12.3, 9.1, 7.7, 6.6, 7.6, 8.9, 11.3, 13.9, 16.5], H: [7.64, 6.81, 4.72, 2.96, 2.09, 1.3, 1.75, 2.47, 3.55, 5.31, 6.42, 7.61] };
export const DM = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31], MES = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'], NMES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const TIPICO = [17, 47, 75, 105, 135, 162, 198, 228, 258, 288, 318, 344], R = Math.PI / 180, lim = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
/** `p`: cuánto sale; `g`: espacio entre el alero y el vidrio; `h`: alto del vidrio. */
export interface Alero { p: number; g: number; h: number }
/** Sol medio sobre un plano, kWh/m² al día, a partir del medido en suelo plano. Difusa mensual de Erbs y reparto por hora de Collares-Pereira y Rabl; cielo parejo y suelo que refleja 20 %. */
export function enPlano(lat: number, m: number, H: number, az: number, inc: number, o: { tapa?: (az: number) => number; alero?: Alero } = {}) {
  const n = TIPICO[m], dt = .25, a = az * R, b = inc * R, N = [Math.sin(b) * Math.sin(a), Math.sin(b) * Math.cos(a), Math.cos(b)], P: { v: number[]; alt: number; az: number; w: number }[] = []; for (let h = dt / 2; h < 24; h += dt) { const s = sol(lat, n, h); if (s.alt > 0) P.push({ ...s, w: (h - 12) * 15 * R }) }
  if (!P.length || H <= 0) return 0; const ws = Math.acos(lim(-Math.tan(lat * R) * Math.tan(declin(n) * R), -1, 1)), H0 = 1.367 * (1 + .033 * Math.cos(2 * Math.PI * n / 365)) * suma(P, x => x.v[2]) * dt, k = lim(H / H0, .1, .8);
  const fd = lim(ws <= 81.4 * R ? 1.391 - 3.56 * k + 4.189 * k ** 2 - 2.137 * k ** 3 : 1.311 - 3.022 * k + 3.427 * k ** 2 - 1.821 * k ** 3, .1, 1), Hd = H * fd, ca = .409 + .5016 * Math.sin(ws - 60 * R), cb = .6609 - .4767 * Math.sin(ws - 60 * R), sd = suma(P, x => x.v[2]), st = suma(P, x => (ca + cb * Math.cos(x.w)) * x.v[2]); let D = 0;
  for (const x of P) {
    const dir = Math.max(0, H * (ca + cb * Math.cos(x.w)) * x.v[2] / st - Hd * x.v[2] / sd), c = N[0] * x.v[0] + N[1] * x.v[1] + N[2] * x.v[2]; if (c <= 0 || o.tapa && x.alt < o.tapa(x.az)) continue; let luz = 1;
    if (o.alero && o.alero.p > 0) { const q = Math.cos((x.az - az) * R); luz = 1 - lim((o.alero.p * Math.tan(x.alt * R) / Math.max(q, .01) - o.alero.g) / o.alero.h, 0, 1) } D += dir * c / Math.max(x.v[2], .05) * luz;
  }
  return D + Hd * (1 + Math.cos(b)) / 2 + .2 * H * (1 - Math.cos(b)) / 2;
}

/* ========== BALANCE ========== */
/** Cambio que un sistema produce en la casa: dH en W/K, g en kWh al día por mes, cm en Wh/K. */
export interface Efecto { dH: number; g: number[]; cm: number }
export interface Base { H: number; sol: number[]; int: number; cm: number; Ti: number; c: Clima }
export interface Mes { pierde: number; sol: number; int: number; sis: number; falta: number }
/** Método mensual de ISO 13790: la parte del calor gratis que sirve depende de la inercia de la casa. kWh al mes. */
export function balance(B: Base, E: Efecto[] = []): Mes[] {
  const H = Math.max(1, B.H + suma(E, e => e.dH)), cm = B.cm + suma(E, e => e.cm), a = 1 + cm / H / 15;
  return DM.map((d, m) => { const L = H * 24 * d * Math.max(0, B.Ti - B.c.T[m]) / 1000, sis = suma(E, e => e.g[m]) * d, s = B.sol[m] * d, i = B.int * d, G = s + i + sis; if (L <= 0) return { pierde: 0, sol: 0, int: 0, sis: 0, falta: 0 }; const y = G / L, u = y <= 0 ? 1 : Math.abs(y - 1) < 1e-6 ? a / (a + 1) : (1 - y ** a) / (1 - y ** (a + 1)); return { pierde: L, sol: s * u, int: i * u, sis: sis * u, falta: Math.max(0, L - G * u) } });
}
export const anual = (b: Mes[]) => suma(b, x => x.falta);

/* ========== ESTADO ========== */
export type Sol = 'trombe' | 'agua' | 'aire' | 'inver' | 'piso';
export type Est1 = 'cohete' | 'chica' | 'rusa' | 'campana' | 'cocina' | 'masa';
/** Agua, aire y tierra. */
export type Otr = 'tubos' | 'serp' | 'losa' | 'bomba' | 'geo';
export type Sis = Sol | Est1 | Otr;
/** Los que cambian el balance de la casa. */
export type Efe = Sol | 'tubos';
export const SOL: Record<Sol, string> = { trombe: 'Muro Trombe', agua: 'Trombe con tambores de agua', aire: 'Colector de aire', inver: 'Invernadero adosado', piso: 'Piso que guarda calor' };
export const EST: Record<Est1, string> = { cohete: 'Estufa cohete con banco', chica: 'Cohete chica para afuera', rusa: 'Estufa rusa', campana: 'Estufa de campana', cocina: 'Cocina a leña con muro caliente', masa: 'Estufa común con masa' };
export const OTR: Record<Otr, string> = { tubos: 'Tubos enterrados para el aire', serp: 'Agua caliente con la estufa', losa: 'Piso radiante con agua', bomba: 'Bomba de calor con aire', geo: 'Bomba de calor con el suelo' };
export const NOM: Record<Sis, string> = { ...SOL, ...EST, ...OTR };
/** Calor que da el terreno: W por m² con tubos tendidos y W por metro de perforación. VDI 4640, 1.800 horas al año. */
export const TIE: Record<string, { n: string; m2: number; ml: number }> = { seca: { n: 'Arena o grava seca', m2: 10, ml: 20 }, humeda: { n: 'Tierra o arcilla húmeda', m2: 25, ml: 42 }, agua: { n: 'Arena o grava con agua', m2: 40, ml: 72 } };
/** Calor entregado por cada kWh eléctrico en el año. Punto medio entre lo medido en Alemania y en el Reino Unido. */
export const SPF = { bomba: 2.7, geo: 3.3 };
/** k en W/mK, d en kg/m³, c en kJ/kgK. */
export const MASA: Record<string, { n: string; k: number; d: number; c: number }> = { hormigon: { n: 'Hormigón', k: 1.63, d: 2400, c: .9 }, ladrillo: { n: 'Ladrillo macizo', k: .7, d: 1800, c: .84 }, adobe: { n: 'Adobe', k: .8, d: 1700, c: .9 }, piedra: { n: 'Piedra', k: 2.3, d: 2600, c: .84 } };
export interface Est { casa: string; /** con qué se calienta la casa; sin valor, no está decidido */ fu?: Fuente; man: number[]; lugar: string; clima: Clima | null; Ti: number; pers: number; frente: number; a: number; mat: string; e: number; vid: 'simple' | 'dvh'; sel: 'negro' | 'selec'; fondo: number; cub: 'alv' | 'poli'; ap: number; mer: number; hace: Sis[]; sol: Sol; est: Est1; otr: Otr; tl: number; tp: number; tie: string }
export const DEF: Est = { casa: '', man: [8, 6, 2.5], lugar: '', clima: null, Ti: 19, pers: 2, frente: 0, a: 6, mat: 'hormigon', e: 25, vid: 'dvh', sel: 'negro', fondo: 2, cub: 'alv', ap: 12, mer: 10, hace: [], sol: 'trombe', est: 'cohete', otr: 'tubos', tl: 30, tp: 2, tie: 'humeda' };
export const LIM: Record<string, [number, number]> = { Ti: [12, 24], pers: [0, 20], frente: [0, 359], a: [1, 40], e: [10, 41], fondo: [1, 4], ap: [2, 200], mer: [0, 30], tl: [10, 80], tp: [1, 4] };

/* ========== SISTEMAS DE SOL ========== */
/** Parte del cálculo ideal que se cuenta. Con 0,6 el modelo repite el 13 % medido en Zion. */
export const AJUSTE = .6;
/** Muro oscuro tras un vidrio: parte del sol que llega adentro y W/m²K que pierde. Rm: resistencia del muro. */
export function pared(Rm: number, dvh: boolean, selec: boolean, tau = dvh ? .75 : .85) { const Ue = 1 / (.04 + (selec ? .35 : .17) + (dvh ? .17 : 0)), Ui = 1 / (Rm + .13); return { g: tau * (selec ? .9 : .95) * Ui / (Ui + Ue) * AJUSTE, U: 1 / (1 / Ue + 1 / Ui) } }
/** Horas que tarda el calor en cruzar. NREL da 8 a 10 h para 20 cm de hormigón; los demás se escalan por su difusividad. */
export const retardo = (mat: string, cm: number) => { const x = MASA[mat], h = MASA.hormigon; return 9 * cm / 20 * Math.sqrt(h.k / h.d / h.c / (x.k / x.d / x.c)) };
/** Alero que tapa todo el vidrio al mediodía del verano, y lo que tapa en el del invierno. Solo si mira al sol del mediodía. */
export function alero(lat: number, az: number, h: number, g = .2) {
  const t = (n: number) => { const s = sol(lat, n, 12), c = Math.cos((s.az - az) * R); return c > .2 ? Math.tan(s.alt * R) / c : 0 }, sur = lat < 0, tv = t(sur ? 355 : 172), ti = t(sur ? 172 : 355), dif = Math.abs(((az - (sur ? 0 : 180) + 540) % 360) - 180); if (dif > 45 || tv <= 0) return null;
  const p = Math.ceil((h + g) / tv * 20 - 1e-6) / 20; return { p, g, h, inv: lim((p * ti - g) / h, 0, 1) };
}
export interface Muro { az: number; libre: number; largo: number; alto: number }
/** El muro que mejor mira al sol del mediodía. */
export function alSol(K: Casa, lat: number, frente: number): Muro | null {
  const n = lat < 0 ? 0 : 180, d = (s: Sup) => Math.abs(((frente + s.az - n + 540) % 360) - 180), M = K.sup.filter(s => s.t == 'muro' && s.inc > 80 && s.area > 1).sort((a, b) => d(a) - d(b)), s = M[0]; if (!s) return null; const pl = Math.min(K.alto, 2.4); return { az: (frente + s.az + 360) % 360, libre: Math.max(0, s.area - s.vid - s.pta), largo: s.area / pl, alto: pl };
}
export interface Amb { K: Casa; H: number; Umuro: number; Uven: number; gven: number; Te: number; lat: number; tapa?: (az: number) => number }
const liviana = (t: string) => t == 'Tiny house con ruedas' || t == 'Casa en el árbol', redonda = (t: string) => t == 'Domo' || t == 'Yurta';
/** Por qué no conviene en esta casa; vacío si se puede. */
export function noCabe(s: Sis, K: Pick<Casa, 'tipo' | 'apoyo'>): string {
  const t = K.tipo, peso = liviana(t) ? `${t == 'Casa en el árbol' ? 'Una casa en el árbol' : 'Una casa con ruedas'} no lleva tanto peso` : t == 'Palafito' ? 'Los pilotes tendrían que cargar todo este peso' : '';
  if (s == 'tubos' || s == 'geo') return t == 'Tiny house con ruedas' ? 'La casa se mueve y esto queda enterrado' : t == 'Casa en el árbol' ? 'Habría que cavar entre las raíces del árbol' : ''; if (s == 'serp') return liviana(t) ? 'El estanque lleno pesa demasiado para esta casa' : '';
  if (s == 'aire' || s == 'chica' || s == 'bomba' || s == 'losa') return ''; if (s == 'inver') return liviana(t) || t == 'Palafito' ? 'Necesita apoyarse en el suelo, junto a la casa' : redonda(t) ? 'Necesita un muro recto' : ''; if (peso) return peso;
  if (s == 'trombe') return redonda(t) ? 'Necesita un muro recto' : t == 'Container' ? 'El muro del container es de acero. Usa los tambores de agua o el colector' : ''; if (s == 'piso') return K.apoyo == 'terreno' ? '' : 'Va sobre una losa en el suelo, y tu casa tiene piso ventilado'; return '';
}
export interface Dim { [k: string]: number }
export interface Res { B: Base; b: Mes[]; bS: Mes[]; muro: Muro | null; ale: ReturnType<typeof alero>; sm: number[]; ef: Record<Efe, Efecto>; efV: Efecto; aho: Record<Efe, { ano: number; peor: number }>; ahoV: { ano: number; peor: number }; peor: number; kWp: number; kWm: number; dim: Record<Sis, Dim>; sis: Sis[]; c: Clima; A: Amb }
export const PCI = 4, REN = .7, PPEL = 4.8, RPEL = .87;
/** Calor útil: gas licuado, 12,8 kWh/kg con 80 % de rendimiento (supuesto); parafina, 5,5 kW con 0,622 L/h según la ficha de una Toyotomi FF-55. */
export const UGAS = 12.8 * .8, UPAR = 5.5 / .622;
/** Leña seca apilada, kg por m³. */
export const APILA = 450;
/** kg de leña seca al 20 % para entregar esos kWh. */
export const lena = (kwh: number) => kwh / (PCI * REN);
/** Lo que gasta cada fuente para entregar esos kWh. */
export const gasto = (f: Fuente, kwh: number): [number, string] => quema(f) ? [lena(kwh), 'kg de leña seca'] : f == 'pellet' ? [kwh / (PPEL * RPEL), 'kg de pellet'] : f == 'gas' ? [kwh / UGAS, 'kg de gas'] : f == 'paraf' ? [kwh / UPAR, 'L de parafina'] : f == 'elec' ? [kwh, 'kWh de electricidad'] : f == 'bomba' || f == 'geo' ? [kwh / SPF[f], 'kWh de electricidad'] : [kwh, 'kWh que faltan'];
const espejo = (c: Clima): Clima => ({ ...c, T: c.T.map((_, i) => c.T[(i + 6) % 12]), H: c.H.map((_, i) => c.H[(i + 6) % 12]) });

export function calcula(S: Est, A: Amb): Res {
  const { K, lat } = A, c = S.clima ?? (lat > 0 ? espejo(PUCON) : PUCON), tapa = A.tapa, doce = (g: (m: number) => number) => DM.map((_, m) => g(m)), plano = (az: number, inc: number, al?: Alero) => doce(m => enPlano(lat, m, c.H[m], az, inc, { tapa, alero: al }));
  const vid = K.sup.filter(s => s.vid > 0).map(s => ({ s, q: plano(S.frente + s.az, s.inc) })), B: Base = { H: A.H, sol: doce(m => suma(vid, x => x.s.vid * .8 * A.gven * x.q[m])), int: (S.pers * 60 + K.piso * 2) * 24 / 1000, cm: K.piso * (K.apoyo == 'terreno' || K.tipo == 'Casa de troncos' ? 165 : 110) / 3.6, Ti: S.Ti, c };
  const muro = alSol(K, lat, S.frente), az = muro?.az ?? (lat < 0 ? 0 : 180), hm = muro?.alto ?? 2, ale = alero(lat, az, hm), sm = plano(az, 90, ale ?? undefined), a = S.a, x = MASA[S.mat], dvh = S.vid == 'dvh', sel = S.sel == 'selec';
  const tras = (p: { g: number; U: number }, q = sm): Efecto => ({ dH: a * (p.U - A.Umuro), g: q.map(v => v * a * .9 * p.g), cm: 0 }), ef = {} as Record<Efe, Efecto>;
  ef.trombe = tras(pared(S.e / 100 / x.k, dvh, sel)); ef.agua = tras(pared(.01, dvh, sel)); const abierto = plano(az, 90); ef.aire = { dH: 0, g: abierto.map(v => v * a * .35), cm: 0 };
  // invernadero sin calefacción entre la casa y afuera: su temperatura media sale del equilibrio
  { const L = a / 1.8, p = S.fondo, sube = .6, lt = Math.hypot(p, sube), inc = Math.atan(sube / p) / R, tau = S.cub == 'alv' ? .7 : .8, Uv = S.cub == 'alv' ? 3.3 : 5.8, aMuro = L * 2.4, Hiu = aMuro * A.Umuro, vol = L * p * 2.1, Hue = (a + L * lt + 2 * p * 2.1) * Uv + .34 * vol, fr = plano(az, 90), te = plano(az, inc), q = fr.map((v, m) => (v * a + te[m] * L * lt) * tau * .8); ef.inver = { dH: -Hiu + Hiu * Hue / (Hiu + Hue), g: q.map(v => v * (.2 + .8 * Hiu / (Hiu + Hue))), cm: 0 } }
  ef.piso = { dH: 0, g: Array(12).fill(0), cm: S.ap * .1 * 2400 * .9 / 3.6 * .8 }; const efV: Efecto = { dH: a * (A.Uven - A.Umuro), g: abierto.map(v => v * a * .8 * A.gven), cm: 0 };
  const tb = tubos(S, K, c); ef.tubos = { dH: 0, g: tb.g, cm: 0 };
  const b = balance(B), peor = b.reduce((k, v, i) => v.falta > b[k].falta ? i : k, 0), t0 = anual(b), ah = (e: Efecto) => { const q = balance(B, [e]); return { ano: t0 - anual(q), peor: b[peor].falta - q[peor].falta } }, aho = Object.fromEntries((Object.keys(ef) as Efe[]).map(k => [k, ah(ef[k])])) as Res['aho'];
  const sis = S.hace.filter(s => !noCabe(s, K)), bS = balance(B, sis.filter((s): s is Efe => s in ef).map(s => ef[s])), kWp = A.H * Math.max(0, S.Ti - A.Te) / 1000, kWm = b[peor].falta / DM[peor] / 24;
  return { B, b, bS, muro, ale, sm, ef, efV, aho, ahoV: ah(efV), peor, kWp, kWm, dim: { ...medidas(S, A, kWp, hm, ale), ...otros(S, A, kWp, c, tb, peor, bS) }, sis, c, A };
}

/* ========== AGUA, AIRE Y TIERRA ========== */
/** Temperatura del suelo a `z` metros: la onda del año se achica y se atrasa al bajar. Suelo húmedo, 0,05 m² al día. */
export function suelo(T: number[], z: number, m: number) {
  const M = suma(T, x => x) / 12, w = (i: number) => 2 * Math.PI * i / 12, a = suma(T.map((t, i) => t * Math.cos(w(i))), x => x) / 6, b = suma(T.map((t, i) => t * Math.sin(w(i))), x => x) / 6, k = z * Math.sqrt(Math.PI / (365 * .05)); return M + Math.exp(-k) * (a * Math.cos(w(m) - k) + b * Math.sin(w(m) - k));
}
const DT = .2;
/** Aire nuevo que entra por un tubo liso de 20 cm. `ef`: parte de la diferencia con el suelo que alcanza a tomar. */
function tubos(S: Est, K: Casa, c: Clima) {
  const Q = Math.round(lim(K.piso * K.alto * .4, 50, 200) / 5) * 5, v = Q / 3600 / (Math.PI * DT * DT / 4), Re = v * DT / 1.4e-5, h = .023 * Re ** .8 * .7 ** .3 * .025 / DT, U = 1 / (1 / h + DT / 2 * Math.log((DT / 2 + .25) / (DT / 2)) / 1.5), ef = 1 - Math.exp(-U * Math.PI * DT * S.tl / (.34 * Q)), Tg = DM.map((_, m) => suelo(c.T, S.tp, m));
  return { Q, v, ef, Tg, g: Tg.map((t, m) => .34 * Q * ef * Math.max(0, Math.min(S.Ti, t) - c.T[m]) * 24 / 1000) };
}
/** Largo máximo de un circuito de 16 mm según cuánto entrega el piso (Uponor). */
export const circuito = (q: number) => q <= 50 ? 100 : q <= 70 ? 80 : 60;
function otros(S: Est, A: Amb, kWp: number, c: Clima, tb: ReturnType<typeof tubos>, peor: number, bS: Mes[]): Record<Otr, Dim> {
  const { K } = A, o = {} as Record<Otr, Dim>, ano = anual(bS), mes = bS[peor].falta;
  o.tubos = { l: S.tl, d: DT, z: S.tp, Q: tb.Q, v: tb.v, ef: tb.ef, tg: tb.Tg[peor], ta: c.T[peor], sale: c.T[peor] + tb.ef * (tb.Tg[peor] - c.T[peor]), frio: A.Te + tb.ef * (tb.Tg[peor] - A.Te), gana: tb.g[peor], baja: S.tl * .04, exc: S.tl * S.tp * .5, vent: .025 * 24 };
  { const p = Math.max(1, S.pers), L = p * 40, Tf = Math.max(2, suma(c.T, x => x) / 12), E = L * 1.163 * (55 - Tf) / 1000, P = E / 6, est = Math.max(300, p * 60), a = P / 10; o.serp = { L, Tf, E, P, est, a, l: a / (Math.PI * .022), lena: E / PCI / REN, kg: est * 1.25 } }
  { const area = K.piso * .8, q = kWp * 1000 / area, humedo = K.apoyo == 'terreno' ? 1 : 0, max = 8.92 * Math.max(0, 29 - S.Ti) ** 1.1, ts = S.Ti + (q / 8.92) ** (1 / 1.1), s = q <= 50 ? .2 : .15, tubo = area / s, lc = circuito(q), n = Math.max(1, Math.ceil(tubo / lc)); o.losa = { area, q, max, ts, s, tubo, n, lc: tubo / n, ida: ts + q * (humedo ? .1 : .16) + 2.5, cau: kWp * 1000 / 1.163 / 5, humedo, e: humedo ? .06 : 0, kg: area * (humedo ? 120 : 12), ok: q <= max ? 1 : 0, est: Math.ceil(kWp * 50 / 50) * 50 } }
  o.bomba = { kW: kWp, spf: SPF.bomba, ano: ano / SPF.bomba, mes: mes / SPF.bomba, el: kWp / 2 };
  { const t = TIE[S.tie] ?? TIE.humeda, qf = kWp * 1000 * (1 - 1 / SPF.geo), area = qf / t.m2, tubo = area / .7; o.geo = { kW: kWp, spf: SPF.geo, ano: ano / SPF.geo, mes: mes / SPF.geo, qf, area, tubo, n: Math.max(1, Math.ceil(tubo / 100)), z: 1.3, exc: area * 1.3, perf: qf / t.ml, np: Math.max(1, Math.ceil(qf / t.ml / 100)) } }
  return o;
}

/* ========== MEDIDAS ========== */
/** Peter van den Berg y Yasin Gach: diámetro de la torre, leña por carga, potencia media con dos fuegos al día y superficie interior de la campana. Las dos últimas superficies se extrapolan con la sección. */
export const BATCH = [[125, 3.5, 1.1, 3.7], [150, 6, 1.9, 5.3], [175, 9.5, 2.9, 7.2], [200, 14.2, 4.4, 9.4], [230, 21.6, 6.7, 12.4], [250, 27.8, 8.6, 14.7]];
/** Calor que devuelve una masa al enfriarse 40 °C, kWh. */
export const guarda = (kg: number, c = .84) => kg * c * 40 / 3600;
function medidas(S: Est, A: Amb, kWp: number, hm: number, ale: ReturnType<typeof alero>): Record<Sol | Est1, Dim> {
  const o = {} as Record<Sol | Est1, Dim>, a = S.a, x = MASA[S.mat], e = S.e / 100, { K } = A, dia = kWp * 24, techo = Math.min(K.alto, 2.4);
  { const l = a / hm, kg = a * e * x.d, m = kg / l, z = e + .2; o.trombe = { l, h: hm, e, kg, m, pm2: e * x.d, z, sue: (m + z * .6 * 2400) / z / 1e4, ret: retardo(S.mat, S.e), vol: a * e, rej: Math.max(100, a * 100), nr: Math.max(1, Math.round(l)), guarda: guarda(kg, x.c) / 4, ale: ale?.p ?? 0 } }
  { const fil = Math.max(1, Math.floor(hm / .9)), col = Math.max(1, Math.round(a / (.6 * hm))), n = fil * col; o.agua = { n, fil, col, l: col * .6, h: hm, L: n * 200, kg: n * 217, p: fil * 217 / .255 / 1e4, guarda: n * 200 * 4.18 * 10 / 3600, ale: ale?.p ?? 0 } }
  { const h = Math.min(2, hm), w = a / h, p = Math.max(.05, Math.ceil(h / 15 * 100) / 100), rej = w * p / 2; o.aire = { w, h, p, rej, nr: Math.max(1, Math.ceil(w / .6)), caudal: a * 71, kg: a * 18 } }
  { const l = a / 1.8, p = S.fondo, lt = Math.hypot(p, .6); o.inver = { l, p, lt, h0: 2.4, h1: 1.8, piso: l * p, vid: a + l * lt + 2 * p * 2.1, vent: l * p * .2, mar: Math.ceil(l / .8) + 1 } }
  o.piso = { a: S.ap, e: .1, kg: S.ap * 240, vol: S.ap * .1, guarda: S.ap * 240 * .9 * 5 / 3600 };
  { const g = K.piso > 60 || kWp > 5, d = g ? .2 : .15; o.cohete = { d, boca: g ? 18 : 12.5, boca2: g ? 18 : 15, tam: g ? 200 : 100, dt: g ? 57 : 45, tapaA: g ? 5 : 4, tapaB: g ? 7.5 : 5, duc: g ? 9 : 6, kg: g ? 5000 : 3000, torre: 1, dist: .5, lad: g ? 100 : 75, ais: g ? .5 : .4, largo: g ? 9 : 6, fondo: g ? .55 : .5, lena: dia / PCI / REN, guarda: guarda(g ? 5000 : 3000) } }
  o.chica = { bal: 20, carga: 15, lc: .3, sal: 10, ls: 1.5 };
  { const sup = kWp / .5, h = Math.min(2.1, techo - .3), an = .8, l = Math.max(1, (sup - 2 * an * h) / (2 * h + an)), v = l * an * h, lad = Math.ceil(v * 530 / 10) * 10; o.rusa = { l, an, h, sup: 2 * (l + an) * h + l * an, lad, kg: v * 1400, lena: dia / PCI / REN / 2, z: .2, guarda: guarda(v * 1400) } }
  { const q = BATCH.find(r => r[2] >= kWp) ?? BATCH[BATCH.length - 1], D = q[0] / 1000, b = .7234 * D, h = Math.max(1.3, Math.min(1.9, techo - .5)); let w = .4; while (2 * (w + 1.15 * w) * h + 1.15 * w * w < q[3] && w < 3) w += .01; const p = 1.15 * w, gr = .23, we = w + gr, pe = p + gr, m3 = we * pe * (h + .12) - w * p * h; o.campana = { D, lena: q[1], kW: q[2], isa: q[3], an: 2 * b, al: 3 * b, fo: 4.5 * b, pa: .5 * b, ph: 2.2 * b, to: 9 * b, aire: Math.PI * D * D / 4 * .25 * 1e4, w: we, p: pe, h: h + .12, kg: m3 * 1800 + 150, lad: Math.ceil(m3 * 530 / 10) * 10, ref: Math.ceil((2 * b + 9 * b) * 90 / 5) * 5, ok: q[2] >= kWp ? 1 : 0, guarda: guarda(m3 * 1800) } }
  { const sup = Math.max(4, Math.min(16, kWp / .5)), h = Math.min(2, techo - .3), l = sup / 2 / h, v = l * h * .38; o.cocina = { l, h, e: .38, sup, kW: sup * .5, lad: Math.ceil(v * 400 / 10) * 10, kg: v * 1250, can: 177, guarda: guarda(v * 1250) } }
  { const kg = Math.max(300, Math.round(kWp * 24 * .25 / guarda(1) / 50) * 50), v = kg / 1800; o.masa = { kg, l: v / (.12 * 1.6), h: 1.6, e: .12, lad: Math.ceil(v * 530 / 10) * 10, guarda: guarda(kg) } }
  return o;
}
/** Avisos que dependen de los números de esta casa. */
export function avisos(S: Est, r: Res): string[] {
  const o: string[] = [], n = r.muro; if (!S.clima) o.push('El balance usa el clima de Pucón. Baja el de tu zona en Balance.'); if (S.hace.some(s => ['trombe', 'agua', 'aire', 'inver'].includes(s))) { if (!n) o.push('Esta casa no tiene un muro recto al sol: el sistema va apoyado afuera.'); else { const u = suma(S.hace.filter(s => ['trombe', 'agua', 'aire', 'inver'].includes(s)), s => s == 'inver' ? r.dim.inver.l * 2.4 : S.a); if (u > n.libre + .05) o.push(`Lo que elegiste ocupa ${f(u, 1)} m² y el muro al sol tiene ${f(n.libre, 1)} m² libres.`) } if (n && !r.ale) o.push('Ese muro no mira al sol del mediodía: rinde menos y un alero no lo tapa en verano. Usa una cortina por fuera.') }
  if (S.hace.includes('losa')) { if (!r.dim.losa.ok) o.push(`El piso radiante tendría que entregar ${f(r.dim.losa.q, 0)} W/m² y con el piso a 29 °C da ${f(r.dim.losa.max, 0)}. Aísla más o suma otra fuente.`); if (!S.hace.some(s => s == 'bomba' || s == 'geo' || s == 'serp')) o.push('El piso radiante solo reparte calor: necesita una caldera, una bomba de calor o una estufa con serpentín.') }
  { const q = [S.fu ?? 'no', ...S.hace].some(quema); if (S.fu && S.hace.includes('masa') && S.fu != 'lena') o.push(`La masa va junto a una estufa a leña de fierro y elegiste ${FUE[S.fu].toLowerCase()}.`); if (S.fu && S.hace.includes('serp') && !q) o.push('El agua caliente con la estufa necesita una estufa a leña.') }
  if (S.hace.includes('bomba') && S.hace.includes('geo')) o.push('Elegiste dos bombas de calor. Cada una está medida para toda la casa.');
  for (const s of S.hace) { const q = noCabe(s, r.A.K); if (q) o.push(`${NOM[s]}: ${q[0].toLowerCase()}${q.slice(1)}. No se cuenta.`) } if (S.hace.includes('campana') && !r.dim.campana.ok) o.push(`La campana más grande de la tabla da ${f(r.dim.campana.kW, 1)} kW y la casa pide ${f(r.kWp, 1)}.`); if (S.hace.includes('cohete') && r.A.K.piso > 120) o.push('Sobre 120 m² en zona muy fría, el manual dice que una cohete puede no bastar.'); return o;
}
