/** Física de la envolvente: transmitancia, condensación, sol, luz, aire y humedad. */
import { suma } from '../comun/util';

/* ========== CAPAS ========== */
export interface Mat { n: string; l: number; mu: number; R?: number; sd?: number; ais?: boolean; e: number }
const m = (n: string, l: number, mu: number, e: number, x: Partial<Mat> = {}): Mat => ({ n, l, mu, e, ...x });
// μ y Sd: biblioteca ISO 10456 del manual técnico MINVU. λ: valores habituales; el rótulo del producto manda.
export const MATS: Record<string, Mat> = {
  lana: m('Lana mineral o de vidrio', .042, 1, 90, { ais: true }), oveja: m('Lana de oveja', .046, 1, 90, { ais: true }), celulosa: m('Celulosa proyectada', .042, 2, 90, { ais: true }), eps: m('Poliestireno expandido', .038, 60, 50, { ais: true }), xps: m('Poliestireno extruido', .034, 150, 50, { ais: true }), pur: m('Poliuretano proyectado', .028, 60, 50, { ais: true }), pir: m('Panel PIR', .024, 60, 50, { ais: true }), corcho: m('Corcho', .042, 10, 50, { ais: true }), paja: m('Fardo de paja', .06, 2, 350, { ais: true }),
  osb: m('Tablero OSB', .13, 50, 11), tercia: m('Terciado', .13, 200, 12), pino: m('Madera de pino', .12, 50, 20), tejuela: m('Tejuela de madera', .13, 50, 20), junq: m('Techo de paja o junquillo', .07, 2, 300), yeso: m('Yeso cartón', .25, 10, 12.5), fibro: m('Fibrocemento', .23, 50, 8), barro: m('Revoque de barro', .8, 10, 30), quila: m('Varas de quila o colihue', .13, 5, 25), adobe: m('Adobe', .8, 10, 300), tapial: m('Tierra apisonada', 1.1, 10, 350), piedra: m('Piedra con mortero', 2.3, 50, 400), sustrato: m('Sustrato con plantas', 1, 5, 100), hormigon: m('Hormigón armado', 1.63, 130, 120), acero: m('Plancha de acero', 50, 1e6, 2), asfalto: m('Teja asfáltica', .7, 50000, 4), pvc: m('Membrana de PVC', .17, 50000, .8), poli: m('Policarbonato alveolar', .05, 5000, 8),
  lona: m('Lona impermeable', 0, 0, .6, { R: 0, sd: 10 }), respira: m('Membrana transpirable', 0, 0, .5, { R: 0, sd: .2 }), polie: m('Barrera de vapor de polietileno', 0, 0, .2, { R: 0, sd: 50 }), papel: m('Fieltro asfáltico', 0, 0, 1, { R: 0, sd: 2 }), alu: m('Manta reflectiva de aluminio', 0, 0, 4, { R: .1, sd: 1500 }), camara: m('Cámara de aire sin ventilar', 0, 0, 20, { R: .16, sd: .02 }), ventil: m('Cámara ventilada (lo que sigue no cuenta)', 0, 0, 25, { R: 0, sd: 0 })
};
export interface Capa { m: string; e: number; x?: boolean } // e en mm, de adentro hacia afuera; x: la atraviesa la estructura
export interface Elem { capas: Capa[]; est: string; frac: number }
export const EST: Record<string, { n: string; l: number; frac: number }> = { no: { n: 'Sin estructura que la cruce', l: 0, frac: 0 }, madera: { n: 'Madera', l: .13, frac: 12 }, acero: { n: 'Perfil de acero', l: 50, frac: .3 } };
export type TipoE = 'techo' | 'muro' | 'piso';
export const RSI: Record<TipoE, number> = { techo: .1, muro: .13, piso: .17 }, RSE = .04, TI = 19;
const Rc = (c: Capa, l?: number) => l && c.x ? c.e / 1000 / l : MATS[c.m].R ?? c.e / 1000 / MATS[c.m].l;
const Sd = (c: Capa, est?: boolean) => est && c.x ? c.e / 1000 * 50 : MATS[c.m].sd ?? c.e / 1000 * MATS[c.m].mu;
export const activas = (E: Elem) => { const i = E.capas.findIndex(c => c.m == 'ventil'); return i < 0 ? E.capas : E.capas.slice(0, i) };
export interface ResU { U: number; Rt: number; err: number }
/** Método de los límites superior e inferior para capas con estructura intercalada (NCh853 / ISO 6946). */
export function transmitancia(E: Elem, t: TipoE): ResU {
  const cs = activas(E), f = E.est == 'no' ? 0 : E.frac / 100, l = EST[E.est].l || 1, s = RSI[t] + RSE, A = s + suma(cs, c => Rc(c)), B = s + suma(cs, c => Rc(c, l));
  const sup = 1 / ((1 - f) / A + f / B), inf = s + suma(cs, c => { const a = Rc(c), b = Rc(c, l); return !c.x || !f ? a : a > 0 && b > 0 ? 1 / ((1 - f) / a + f / b) : 0 }), Rt = (sup + inf) / 2;
  return { Rt, U: 1 / Rt, err: (sup - inf) / 2 / Rt };
}
export const psat = (T: number) => T >= 0 ? 610.5 * Math.exp(17.269 * T / (237.3 + T)) : 610.5 * Math.exp(21.875 * T / (265.5 + T));
export const rocio = (p: number) => { const x = Math.log(p / 610.5); return x >= 0 ? 237.3 * x / (17.269 - x) : 265.5 * x / (21.875 - x) };
export interface Punto { x: number; T: number; ps: number; pv: number; sd: number }
export interface Cond { puntos: Punto[]; Tsi: number; hrs: number; moho: boolean; sup: boolean; inter: number[]; inst: boolean; exento: boolean }
/** Condensación superficial e intersticial (Glaser, NCh1973) en una sección. `est`: sección que pasa por la estructura. */
export function condensa(E: Elem, t: TipoE, Te: number, HRe: number, HRi: number, est = false): Cond {
  let cs = activas(E); const l = est ? EST[E.est].l : undefined, inf = (c: Capa) => MATS[c.m].mu >= 1e6;
  const exento = cs.length > 0 && inf(cs[0]); // revestimiento interior impermeable: solo se revisa la superficie
  const Rtot = RSI[t] + RSE + suma(cs, c => Rc(c, l)), q = (TI - Te) / Rtot, Tsi = TI - q * RSI[t], pi = psat(TI) * HRi / 100, pe = psat(Te) * HRe / 100, hrs = pi / psat(Tsi);
  if (t == 'techo' && cs.length > 1 && inf(cs[cs.length - 1]) && ['papel', 'respira'].includes(cs[cs.length - 2].m)) cs = cs.slice(0, -1); // cubierta impermeable sobre barrera hidrófuga
  const sdT = suma(cs, c => Sd(c, est)) || 1; let x = 0, T = Tsi, sd = 0; const P: Punto[] = [{ x, T, ps: psat(T), pv: pi, sd }];
  cs.forEach(c => { const n = MATS[c.m].R === undefined && c.e >= 20 ? 6 : 1; for (let i = 0; i < n; i++) { x += Math.max(c.e, 1) / n; T -= q * Rc(c, l) / n; sd += Sd(c, est) / n; P.push({ x, T, ps: psat(T), pv: pi + (pe - pi) * sd / sdT, sd }) } });
  const inter = exento ? [] : P.flatMap((p, i) => i && p.pv > p.ps * 1.0005 ? [i] : []);
  return { puntos: P, Tsi, hrs, sup: hrs > 1, moho: hrs > .8, inter, inst: inter.length > 0, exento };
}
/** Espesor mínimo del aislante principal (mm, de 5 en 5) para no pasar de U. */
export function espesorPara(E: Elem, t: TipoE, U: number): number | null {
  const i = principal(E); if (i < 0) return null;
  for (let e = 10; e <= 400; e += 5) { const F = { ...E, capas: E.capas.map((c, k) => k == i ? { ...c, e } : c) }; if (transmitancia(F, t).U <= U + 1e-9) return e } return null;
}
export const principal = (E: Elem) => { let k = -1, R = 0; activas(E).forEach((c, i) => { if (MATS[c.m].ais && Rc(c) >= R) { k = i; R = Rc(c) } }); return k };

/* ========== SOL ========== */
export interface Sup { t: 'muro' | 'techo'; az: number; inc: number; area: number; vid: number; pta: number } // az: grados desde el frente, a favor del reloj; inc: 90 vertical, 0 horizontal
const R = Math.PI / 180;
export const DIAS = { invierno: 172, equinoccio: 265, verano: 355 }; // 21 de junio, 22 de septiembre, 21 de diciembre
export const declin = (n: number) => 23.45 * Math.sin(2 * Math.PI * (284 + n) / 365);
export function sol(lat: number, n: number, h: number) {
  const f = lat * R, d = declin(n) * R, H = (h - 12) * 15 * R, e = -Math.cos(d) * Math.sin(H), no = Math.sin(d) * Math.cos(f) - Math.cos(d) * Math.sin(f) * Math.cos(H), u = Math.sin(f) * Math.sin(d) + Math.cos(f) * Math.cos(d) * Math.cos(H);
  return { v: [e, no, u] as [number, number, number], alt: Math.asin(u) / R, az: (Math.atan2(e, no) / R + 360) % 360 };
}
export const largoDia = (lat: number, n: number) => { const c = -Math.tan(lat * R) * Math.tan(declin(n) * R); return c <= -1 ? 24 : c >= 1 ? 0 : 2 * Math.acos(c) / R / 15 };
/** Energía de un día despejado sobre un plano, kWh/m². az desde el norte geográfico. También horas con sol directo. `luz`: parte del plano sin sombra para un rumbo y una altura del sol. */
export function radiacion(lat: number, n: number, az: number, inc: number, tapa?: (az: number) => number, luz?: (az: number, alt: number) => number) {
  const a = az * R, b = inc * R, N = [Math.sin(b) * Math.sin(a), Math.sin(b) * Math.cos(a), Math.cos(b)]; let E = 0, horas = 0; const dt = .25;
  for (let h = dt / 2; h < 24; h += dt) {
    const s = sol(lat, n, h); if (s.alt <= 0) continue; const AM = 1 / (s.v[2] + .50572 * (s.alt + 6.07995) ** -1.6364), I = 1353 * .7 ** (AM ** .678), dif = .1 * I, c = tapa && s.alt < tapa(s.az) ? 0 : N[0] * s.v[0] + N[1] * s.v[1] + N[2] * s.v[2];
    E += (I * Math.max(0, c) * (luz && c > 0 ? luz(s.az, s.alt) : 1) + dif * (1 + Math.cos(b)) / 2 + .2 * (I * s.v[2] + dif) * (1 - Math.cos(b)) / 2) * dt / 1000; if (c > .02) horas += dt;
  }
  return { E, horas };
}
export const ganancia = (S: Sup[], lat: number, n: number, frente: number, g: number) => suma(S.filter(s => s.vid > 0), s => s.vid * .8 * g * radiacion(lat, n, frente + s.az, s.inc).E); // 20 % de marco
export function giros(S: Sup[], lat: number, g: number) { return Array.from({ length: 24 }, (_, i) => ({ az: i * 15, inv: ganancia(S, lat, DIAS.invierno, i * 15, g), ver: ganancia(S, lat, DIAS.verano, i * 15, g) })) }

/* ========== AIRE Y HUMEDAD ========== */
/** Caudales de la planilla NCh3309 del manual técnico MINVU: 7 L/s dormitorio principal, 3,5 los demás; baño 10 L/s; cocina 5 renovaciones por hora. */
export function ventilacion(dorm: number, banos: number, volCoc: number) {
  const entra = dorm > 0 ? 7 + 3.5 * (dorm - 1) : 7, coc = 5 * volCoc / 3.6, sale = 10 * banos + coc; return { entra, coc, sale, Q: Math.max(entra, sale), cm2: dorm > 0 ? 28 + 14 * (dorm - 1) : 28 };
}
/** Humedad interior estable: el vapor que se produce sale con el aire. G en g/h, Q en m³/h. */
export function humedad(G: number, Q: number, Te: number, HRe: number, Ti = TI) {
  const den = (T: number, p: number) => p / (461.5 * (T + 273.15)) * 1000, p = (den(Te, psat(Te) * HRe / 100) * (Te + 273.15) / (Ti + 273.15) + G / Q) / 1000 * 461.5 * (Ti + 273.15); return { hr: Math.min(100, p / psat(Ti) * 100), hrLibre: p / psat(Ti) * 100, rocio: rocio(p) };
}
/** Tiro térmico entre una abertura baja y otra alta de igual área libre. Área en m², resultado en m³/h. */
export const tiro = (A: number, dh: number, Ti: number, Te: number) => A <= 0 || dh <= 0 || Ti <= Te ? 0 : .6 * A / Math.SQRT2 * Math.sqrt(2 * 9.81 * dh * (Ti - Te) / (Ti + 273.15)) * 3600;
/** Factor de luz diurna medio (%), fórmula BRE con reflectancia interior media de 0,5. */
export const luzMedia = (S: Sup[], aInt: number, tv: number) => suma(S, s => s.vid * .8 * tv * (s.inc >= 60 ? 65 : 90 + (60 - s.inc) / 60 * 60)) / (aInt * (1 - .25));
