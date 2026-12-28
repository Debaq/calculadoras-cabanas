/** Agua, desagüe, electricidad y estufa. Sin DOM.
 *  RIDAA (DS MOP 50): art. 52, 88, 97 y anexos 3, 5, 6-B. DS 236 de 1926: art. 8, 9, 25, 59, 60. SEC: RIC 03 (5.1.3, tabla 3.1), RIC 10 (5.1.3.5, 5.2). */
import { f, suma } from '../comun/util';
import { DIAS, radiacion } from '../confort/calculo';
import { SPF } from '../calor/calculo';
import { quema } from '../calor/fuente';
export interface Aviso { n: 'error' | 'aviso'; t: string; p: 'agua' | 'luz' | 'estufa' }
/** Lo que interesa de la casa. `calor`: W perdidos en el día frío de diseño. `inc`: pendiente del techo; `redondo`: domo. */
export interface Obra { piso: number; alto: number; dorm: number; banos: number; inc: number; redondo: boolean; calor: number; lat: number }

/* ========== AGUA ========== */
export const ART = {
  ino: { n: 'Inodoro', q: 10, cal: 0, ueh: 3, d: 100 }, lav: { n: 'Lavamanos', q: 8, cal: 1, ueh: 1, d: 38 }, duc: { n: 'Ducha', q: 10, cal: 1, ueh: 2, d: 50 }, tin: { n: 'Tina', q: 15, cal: 1, ueh: 3, d: 50 },
  lvp: { n: 'Lavaplatos', q: 12, cal: 1, ueh: 3, d: 50 }, lvd: { n: 'Lavadora o lavadero', q: 15, cal: 0, ueh: 3, d: 50 }, rie: { n: 'Llave de riego 13 mm', q: 20, cal: 0, ueh: 0, d: 0 }
};
export type Art = keyof typeof ART;
/** [diámetro nominal, interior] en mm: polietileno PE100 PN16 afuera, PPR PN20 adentro. */
export const TEXT = [[20, 16], [25, 20.4], [32, 26.2], [40, 32.6], [50, 40.8]], TINT = [[20, 13.2], [25, 16.6], [32, 21.2], [40, 26.6]];
export const qmp = (qi: number) => qi <= 0 ? 0 : Math.min(qi, 1.7391 * qi ** .6891);
/** Velocidad (m/s) y pérdida por metro (Hazen-Williams, C 150). Q en L/min, d en mm. */
export const vel = (q: number, d: number) => q / 60000 / (Math.PI * (d / 1000) ** 2 / 4), roce = (q: number, d: number) => 10.67 * (q / 60000) ** 1.852 / (150 ** 1.852 * (d / 1000) ** 4.87);
const mayor = (v: number, t: number[]) => t.find(x => x >= v - 1e-9) ?? Math.ceil(v / t[t.length - 1]) * t[t.length - 1];
export const PERM: [string, string, number][] = [['0', 'Grava y arena gruesa sueltas', 5], ['1', 'Arena fina o trumao', 10], ['2', 'Arena con limo', 15], ['3', 'Limo', 20], ['4', 'Limo con arcilla', 25]];
export const MED = [[13, 3, 50], [19, 5, 80], [25, 7, 117], [38, 20, 333]];

/* ========== ELECTRICIDAD ========== */
export const V = 220, BAR = [[1.5, 10], [2.5, 16], [4, 25], [6, 32], [10, 50], [16, 63]], AUT = [10, 16, 20, 25, 32, 40, 50, 63], RHO = .018;
/** c: circuito al que va; 'solo' = circuito propio. w en W, h = horas al día a plena potencia. */
export const EQ: Record<string, { n: string; w: number; q: number; h: number; c: 'gen' | 'coc' | 'lvd' | 'solo' }> = {
  refri: { n: 'Refrigerador', w: 120, q: 1, h: 8, c: 'coc' }, herv: { n: 'Hervidor', w: 2000, q: 1, h: .25, c: 'coc' }, micro: { n: 'Microondas', w: 1200, q: 1, h: .2, c: 'coc' }, note: { n: 'Computador', w: 60, q: 1, h: 4, c: 'gen' }, tele: { n: 'Televisor', w: 80, q: 1, h: 3, c: 'gen' }, inter: { n: 'Internet', w: 12, q: 1, h: 24, c: 'gen' }, cel: { n: 'Cargador de celular', w: 10, q: 2, h: 2, c: 'gen' },
  lvd: { n: 'Lavadora', w: 500, q: 1, h: .7, c: 'lvd' }, seca: { n: 'Secador de pelo', w: 1800, q: 0, h: .1, c: 'gen' }, enci: { n: 'Encimera eléctrica', w: 3500, q: 0, h: 1, c: 'solo' }, horno: { n: 'Horno eléctrico', w: 2000, q: 0, h: .4, c: 'solo' }, clima: { n: 'Aire acondicionado', w: 1200, q: 0, h: 6, c: 'solo' }, calef: { n: 'Calefactor eléctrico', w: 2000, q: 0, h: 5, c: 'solo' }
};
export interface Circ { n: string; w: number; i: number; aut: number; s: number; lmax: number }
/** Largo máximo del circuito para perder 2 % con el automático a plena carga: deja 3 % al alimentador y 5 % en total. */
export function circuito(n: string, w: number, min = 16): Circ { const i = w / V, aut = AUT.find(a => a >= Math.max(min, i) - 1e-9) ?? 63, s = BAR.find(b => b[1] >= aut)![0]; return { n, w, i, aut, s, lmax: .02 * V * s / (2 * RHO * aut) } }

/** Turbinas. Tubos PE100 PN10 [nominal, interior] en mm. Rendimientos supuestos: de agua a cable 50 %; viento con distribución de Rayleigh y 20 % en total; 15 % se pierde en batería e inversor. */
export const TTUR = [[50, 44], [63, 55.4], [75, 66], [90, 79.2], [110, 96.8], [160, 141]], RHID = .5, REOL = .2, RBAT = .85, LKWH = .45;
export function hidro(q: number, h: number, l: number) {
  const t = TTUR.find(x => vel(q * 60, x[1]) <= 3 && l * roce(q * 60, x[1]) <= .1 * h) ?? TTUR[TTUR.length - 1], hf = l * roce(q * 60, t[1]), neto = Math.max(0, h - hf), w = 9.81 * q * neto * RHID;
  return { t, hf, neto, w, wh: w * 24 };
}
/** `v`: viento medio a 10 m de altura (m/s); `h`: altura de la torre; `d`: diámetro del rotor. */
export function eolica(v: number, h: number, d: number) {
  const vh = v * (h / 10) ** .2, a = Math.PI * d * d / 4, nom = .5 * 1.225 * a * 11 ** 3 * .3, w = Math.min(.4 * nom, .5 * 1.225 * a * 1.91 * vh ** 3 * REOL);
  return { vh, a, nom, w, wh: w * 24 };
}
/** Cable de la turbina a las baterías, con 5 % de pérdida. Si a voltaje de batería no alcanza ninguno, la turbina genera en 220 V. */
export function cableTur(w: number, l: number, vb: number) {
  const s = (v: number) => [2.5, 4, 6, 10, 16, 25, 35].find(x => 2 * RHO * l * w / v / x / v <= .05 && w / v <= ({ 2.5: 20, 4: 28, 6: 36, 10: 50, 16: 68, 25: 89, 35: 110 } as Record<number, number>)[x]), b = s(vb);
  return b ? { s: b, v: vb } : { s: s(V) ?? 35, v: V };
}

/* ========== ESTADO ========== */
export interface Est {
  pers: number; art: Record<Art, number>; ab: string; dot: number; dias: number; pres: number; sube: number; cae: number; lext: number; lint: number; ac: string; tin: number;
  des: string; perm: string; lfosa: number; pozo: number; dPozo: number;
  src: string; lemp: number; eq: Record<string, [number, number, number]>; nub: number; aut: number;
  /** fuentes propias, sin red: sol, agua, viento y generador */ fsol: string; fhid: string; feol: string; fgen: string; qh: number; hh: number; lh: number; lch: number; vv: number; hv: number; dr: number; leo: number;
  est: string; kwe: number; hest: number; dlat: number; dtras: number; dcum: number; curvas: number; meses: number;
  /** otras casas con la misma fosa o la misma energía: personas, Wh al día y W a la vez; y si lo compartido se compra en esta casa */ pmas: number; wmas: number; dmas: number; cfos: string; cene: string;
  /** otras casas con el mismo estanque o bomba: L al día, L/min si abren todo, y la mayor altura (m) que piden a la bomba */ amas: number; qmas: number; hmas: number; cagu: string;
}
export const DEF: Est = {
  pers: 2, art: { ino: 1, lav: 1, duc: 1, tin: 0, lvp: 1, lvd: 1, rie: 1 }, ab: 'red', dot: 150, dias: 3, pres: 14, sube: 3, cae: 8, lext: 30, lint: 10, ac: 'calefon', tin: 8,
  des: 'dren', perm: '1', lfosa: 10, pozo: 0, dPozo: 1.5, src: 'red', lemp: 30, eq: Object.fromEntries(Object.entries(EQ).map(([k, e]) => [k, [e.q, e.h, e.w]])), nub: 50, aut: 2,
  fsol: 'si', fhid: 'no', feol: 'no', fgen: 'no', qh: 3, hh: 12, lh: 80, lch: 60, vv: 4.5, hv: 12, dr: 2.5, leo: 30,
  est: 'lena', kwe: 5.5, hest: .78, dlat: .4, dtras: .4, dcum: 0, curvas: 0, meses: 6, pmas: 0, wmas: 0, dmas: 0, cfos: 'si', cene: 'si', amas: 0, qmas: 0, hmas: 0, cagu: 'si'
};
export const LIM: Record<string, [number, number]> = { pers: [1, 20], dot: [30, 450], dias: [1, 30], pres: [4, 60], sube: [0, 40], cae: [0, 60], lext: [0, 500], lint: [2, 60], tin: [2, 20], lfosa: [1, 100], pozo: [0, 1000], dPozo: [.8, 3], lemp: [1, 300], nub: [10, 100], aut: [1, 7], qh: [.1, 60], hh: [1, 100], lh: [2, 1000], lch: [1, 1000], vv: [1, 12], hv: [4, 30], dr: [.8, 7], leo: [1, 500], kwe: [2, 25], hest: [.4, 1.5], dlat: [0, 5], dtras: [0, 5], dcum: [0, 10], curvas: [0, 6], meses: [1, 12], pmas: [0, 200], wmas: [0, 500000], dmas: [0, 200000], amas: [0, 100000], qmas: [0, 5000], hmas: [0, 300] };

export function calcula(S: Est, K: Obra) {
  const av: Aviso[] = [], av1 = (p: Aviso['p'], t: string, n: Aviso['n'] = 'aviso') => av.push({ n, t, p }), seco = S.des == 'seco', arts = (Object.keys(ART) as Art[]).map(k => ({ k, ...ART[k], c: seco && k == 'ino' ? 0 : S.art[k] })).filter(a => a.c > 0);
  // ---- agua fría ----
  const QI = suma(arts, a => a.c * a.q), Q = qmp(QI), Qd = S.pers * S.dot, kCal = S.ac == 'calefon' ? 2 : 0, red = S.ab == 'red', bomba = S.ab == 'bomba', min = bomba ? 7 : 4;
  let med = MED.find(m => m[2] >= Q && m[1] >= Qd / 1000) ?? MED[3], e = TEXT.findIndex(t => vel(Q, t[1]) <= 2.5), i = TINT.findIndex(t => vel(Q, t[1]) <= 2); if (e < 0) e = TEXT.length - 1; if (i < 0) i = TINT.length - 1;
  const perd = () => 1.2 * (S.lext * roce(Q, TEXT[e][1]) + S.lint * roce(Q, TINT[i][1])) + kCal + (red ? .036 * (Q / med[1]) ** 2 : 0), disp = red ? S.pres - S.sube : S.cae, tope = bomba ? 6 : 0;
  while (red && disp - perd() < min && med[0] < 25) med = MED[MED.indexOf(med) + 1]; // un medidor más grande pierde menos presión
  // con bomba basta que el roce sea razonable; sin ella, los tubos crecen hasta que alcance la presión
  while ((bomba ? perd() - kCal > tope : disp - perd() < min) && (e < TEXT.length - 1 || i < TINT.length - 1)) { if (e < TEXT.length - 1 && (S.lext * roce(Q, TEXT[e][1]) >= S.lint * roce(Q, TINT[i][1]) || i == TINT.length - 1)) e++; else i++ }
  const hf = perd(), final = bomba ? min : disp - hf, QdT = Qd + (red ? 0 : S.amas), QB = red ? Q : qmp(QI + S.qmas), Hb0 = bomba ? min + S.sube + hf : 0, Hb = bomba ? Math.max(Hb0, S.hmas) : 0, wb = bomba ? mayor(QB / 60000 * 9810 * Hb / .4, [370, 550, 750, 1100, 1500, 2200]) : 0;
  if (Q && !bomba && final < min) av1('agua', `La ducha queda con ${f1(Math.max(0, final))} m de presión y se piden ${min} m. ${red ? 'Agrega estanque y bomba.' : `Sube el estanque ${f1(min - final)} m o agrega una bomba.`}`, 'error');
  const est = red ? 0 : mayor(QdT * S.dias, [500, 1000, 1200, 2000, 2400, 3400, 5400, 10000]);
  // ---- agua caliente ----
  const nd = Math.min(2, S.art.duc + S.art.tin) || (S.art.lav + S.art.lvp ? 1 : 0), q38 = nd * 8, kwc = q38 * 4.186 * (38 - S.tin) / 60, lts = mayor(kwc / (25 * 4.186 / 60), [5, 7, 10, 13, 16, 20, 24]), kwhAC = S.pers * 40 * 4.186 * (38 - S.tin) / 3600, vt = mayor(S.pers * 40 * (38 - S.tin) / (60 - S.tin) * 1.15, [30, 50, 80, 100, 150, 200, 300]), wt = vt <= 100 ? 1500 : 2000, gas = kwhAC * 30 / (12.8 * .8);
  // ---- desagüe ----
  const ueh = suma(arts, a => a.c * a.ueh), dCol = arts.some(a => a.k == 'ino') || ueh > 125 ? 110 : 75, pF = S.pers + S.pmas, QF = pF * S.dot, Qs = QF * (seco ? .7 : 1), fosa = S.des == 'dren' || S.des == 'pozo' ? mayor(QF + pF * 100, [2000, 2500, 3500, 5000, 7500, 10000]) : 0, mpp = PERM[+S.perm][2];
  const dren = S.des == 'dren' ? pF * mpp : seco ? Math.ceil(pF * mpp * .7) : 0, lin = Math.ceil(dren / 20), aAbs = S.des == 'pozo' ? Math.max(1, QF / 500) : 0, hAbs = aAbs ? Math.max(1.5, Math.ceil(aAbs / (Math.PI * S.dPozo) * 10) / 10) : 0, cae = S.lfosa * .03;
  if (S.des == 'pozo' && S.perm != '0') av1('agua', 'El pozo absorbente solo se permite en grava y arena sueltas, salvo en sectores rurales poco poblados que apruebe la Seremi de Salud. Usa drenes.');
  if (S.des != 'red' && S.pozo > 0 && S.pozo < 20) av1('agua', `La infiltración queda a ${f1(S.pozo)} m del pozo de agua. Aléjala a 20 m o más.`, 'error');
  // ---- electricidad ----
  const est9 = Math.max(6, K.piso - 9 * K.dorm - 3.5 * K.banos - 5), rec: [string, number][] = [...Array.from({ length: K.dorm }, () => ['Dormitorio', 9] as [string, number]), ['Estar', est9], ['Cocina', 5], ...Array.from({ length: K.banos }, () => ['Baño', 3.5] as [string, number])];
  const cen = suma(rec, r => r[1] > 10 ? 2 : 1), enG = suma(rec.filter(r => /Dor|Est/.test(r[0])), r => Math.ceil(4 * Math.sqrt(r[1]) / 8)), lvd = S.art.lvd > 0, eq = Object.entries(S.eq).filter(([k, x]) => k in EQ && x[0] > 0 && (k != 'lvd' || lvd)).map(([k, x]) => ({ k, n: EQ[k].n, c: EQ[k].c, q: x[0], h: x[1], w: x[2] })), sum = (c: string) => suma(eq.filter(x => x.c == c), x => x.q * x.w);
  eq.push({ k: 'luz', n: 'Luces LED', c: 'gen', q: cen, h: 4, w: 9 }); const term = S.ac == 'termo';
  if (term) eq.push({ k: 'termo', n: 'Termo eléctrico', c: 'solo', q: 1, h: kwhAC * 1.15 * 1000 / wt, w: wt }); if (bomba && S.cagu != 'no') eq.push({ k: 'bomba', n: 'Bomba de agua', c: 'solo', q: 1, h: Math.max(.2, QdT / Math.max(1, QB) / 60), w: wb }); if (S.est == 'pellet') eq.push({ k: 'pellet', n: 'Estufa a pellet', c: 'gen', q: 1, h: 10, w: 100 }); if (S.est == 'bomba' || S.est == 'geo') eq.push({ k: 'bcalor', n: 'Bomba de calor', c: 'solo', q: 1, h: 12, w: Math.ceil(K.calor / SPF[S.est] / 100) * 100 }); // 12 h a plena potencia: la mitad del día más frío, supuesto
  const wLuz = cen * 9, wGen = sum('gen') - wLuz, wCoc = sum('coc'), wLvd = sum('lvd'), junta = !lvd || wCoc + wLvd <= V * 16, circ = [circuito('Iluminación', wLuz, 10), ...(wGen > V * 16 ? [circuito('Enchufes dormitorios', wGen / 2), circuito('Enchufes estar', wGen / 2)] : [circuito('Enchufes', wGen)]), ...(junta ? [circuito(lvd ? 'Cocina y lavadora' : 'Cocina', wCoc + wLvd)] : [circuito('Cocina', wCoc), circuito('Lavadora', wLvd)]), ...eq.filter(x => x.c == 'solo').map(x => circuito(x.n, x.q * x.w))];
  const alum = wLuz + wGen + wCoc + wLvd, fijo = sum('solo'), dem = Math.min(3000, alum) + Math.max(0, alum - 3000) * .35 + fijo, I = dem / V, gen = [25, 32, 40, 50, 63].find(a => a >= I) ?? 63; let sA = [4, 6, 10, 16, 25, 35].find(s => (BAR.find(b => b[0] == s)?.[1] ?? 80) >= gen)!; const cai = (s: number) => 2 * RHO * S.lemp * Math.max(I, 1) / s / V; while (cai(sA) > .03 && sA < 35) sA = [4, 6, 10, 16, 25, 35][[4, 6, 10, 16, 25, 35].indexOf(sA) + 1];
  if (S.src == 'red' && I > 40) av1('luz', `La casa pide ${f1(I)} A a la vez y un empalme monofásico corriente da 40 A. Baja equipos eléctricos o pide otro empalme.`); if (cai(sA) > .03) av1('luz', `Con ${f1(S.lemp)} m hasta el empalme se pierde ${f1(cai(sA) * 100)} % de voltaje y el máximo es 3 %. Acerca el empalme.`, 'error');
  circ.filter(c => c.i > 63).forEach(c => av1('luz', `${c.n}: ${f1(c.i)} A son demasiados para un circuito.`, 'error'));
  const dif = Math.ceil(circ.length / 3), Wh = suma(eq, x => x.q * x.w * x.h);
  // ---- energía propia ----
  const WhT = Wh + S.wmas, demT = dem + S.dmas, sol = S.src == 'solar', inc = Math.min(70, Math.abs(K.lat) + 15), hsp = radiacion(K.lat, K.lat < 0 ? DIAS.invierno : DIAS.verano, K.lat < 0 ? 0 : 180, inc).E * S.nub / 100, hid = sol && S.fhid == 'si' ? hidro(S.qh, S.hh, S.lh) : null, eol = sol && S.feol == 'si' ? eolica(S.vv, S.hv, S.dr) : null, eHid = (hid?.wh ?? 0) * RBAT, eEol = (eol?.wh ?? 0) * RBAT, resto = Math.max(0, WhT - eHid - eEol), npan = sol && S.fsol == 'si' ? Math.max(hid || eol ? 0 : 1, Math.ceil(resto / (hsp * .7) / 550)) : 0, wp = npan * 550, ePan = wp * hsp * .7, falta = sol ? Math.max(0, resto - ePan) : 0, wFte = wp + (hid?.w ?? 0) + (eol?.nom ?? 0), vb = wFte <= 1100 ? 24 : 48, grupo = sol && S.fgen == 'si', diasBat = grupo || eHid >= WhT ? Math.min(1, S.aut) : S.aut, bat = sol ? Math.ceil(WhT * diasBat / (.8 * .92) / 100) / 10 : 0, inv = sol ? mayor(demT * 1.25 / 1000, [1, 2, 3, 5, 6, 8, 10, 12]) : 0, reg = npan ? mayor(wp / vb, [20, 30, 40, 50, 60, 80, 100]) : 0;
  const cHid = hid && cableTur(hid.w, S.lch, vb), cEol = eol && cableTur(eol.nom, S.leo + S.hv, vb), kwGen = grupo ? mayor(demT * 1.25 / 1000, [1, 2, 3, 5, 6, 8, 10, 12]) : 0, litros = grupo ? falta / 1000 / RBAT * LKWH : 0, carga = grupo ? bat / RBAT * LKWH : 0;
  if (falta > 1) av1('luz', grupo ? `El generador tendría que cubrir ${f1(falta / 1000)} kWh todos los días, cerca de ${f1(litros)} L de bencina. Suma otra fuente.` : `Faltan ${f1(falta / 1000)} de ${f1(WhT / 1000)} kWh al día. Agrega paneles, agranda la turbina o baja el consumo.`, grupo ? 'aviso' : 'error');
  if (hid && hid.hf > .2 * S.hh) av1('luz', `En la tubería de la turbina se pierden ${f1(hid.hf)} de ${f1(S.hh)} m de desnivel. Usa menos caudal o acorta la tubería.`);
  if (hid && hid.w < 50) av1('luz', `La turbina de agua daría solo ${f0(hid.w)} W. Con ese caudal y desnivel no conviene.`);
  if (eol && eol.vh < 4) av1('luz', `A la altura de la torre el viento medio es de ${f1(eol.vh)} m/s. Con menos de 4 m/s una turbina rinde muy poco.`);
  if (npan) { const g = eq.filter(x => /termo|enci|horno|calef|clima|bcalor/.test(x.k) && x.q * x.w * x.h > .2 * Wh); if (g.length) av1('luz', `Con paneles solares, ${lista(g.map(x => x.n.toLowerCase()))} se ${g.length > 1 ? 'llevan' : 'lleva'} ${f0(suma(g, x => x.q * x.w * x.h) / Wh * 100)} % de la energía. Hazlo con gas o leña.`); if (npan > 12) av1('luz', `Necesitas ${npan} paneles. Baja el consumo${grupo ? '' : ' o suma otra fuente para el invierno'}.`) }
  // ---- estufa ----
  const nec = K.calor / 1000, lena = S.est == 'lena', comun = lena || S.est == 'pellet', dCan = S.kwe < 7 ? 5 : 6, R = Math.sqrt(K.piso / Math.PI), hTecho = Math.max(S.hest + .5, K.redondo ? K.alto * Math.sqrt(Math.max(0, 1 - (S.dcum / R) ** 2)) : K.alto - S.dcum * Math.tan(K.inc * Math.PI / 180)), gorro0 = K.inc > 60 && !K.redondo ? Math.min(K.alto + .6, hTecho + 1.5) : K.alto + .6, gorro = Math.max(gorro0, S.hest + 4), largo = gorro - S.hest, sobre = gorro - hTecho;
  if (comun) {
    if (S.kwe < nec) av1('estufa', `La estufa da ${f1(S.kwe)} kW y la casa pide ${f1(nec)} kW en el día más frío. Elige una más grande o aísla más.`); else if (S.kwe > Math.max(4, nec * 2.5)) av1('estufa', `La estufa da ${f1(S.kwe)} kW y la casa pide solo ${f1(nec)} kW. Trabajará ahogada y ensuciará el cañón: elige una más chica.`);
    if (lena) { const d = Math.min(S.dlat, S.dtras); if (d < .3) av1('estufa', `La estufa queda a ${f0(d * 100)} cm del muro. Deja 30 cm o más si es de madera.`, 'error'); if (S.curvas > 2) av1('estufa', 'Usa dos curvas de 45° como máximo: más curvas frenan el humo y juntan hollín.', 'error'); if (!K.redondo && K.alto - S.dcum * Math.tan(K.inc * Math.PI / 180) < S.hest + .5) av1('estufa', 'El techo queda muy bajo sobre la estufa. Acércala a la cumbrera.', 'error') }
  }
  const kwh = nec * 24, kgDia = quema(S.est) ? kwh / (4 * .7) : S.est == 'pellet' ? kwh / (4.8 * .87) : 0, kgAno = kgDia * 30 * S.meses * .5;
  return { arts, QI, Q, Qd, QdT, QB, Hb0, med, hf, final, min, Hb, wb, dExt: TEXT[e], dInt: TINT[i], est, nd, kwc, lts, vt, wt, gas, kwhAC, ueh, dCol, Qs, fosa, dren, lin, aAbs, hAbs, cae, rec, cen, enG, eq, circ, dem, I, gen, sA, cai: cai(sA), dif, Wh, WhT, sol, hsp, inc, npan, wp, vb, bat, inv, reg, hid, eol, eHid, eEol, ePan, falta, diasBat, cHid, cEol, kwGen, litros, carga, nec, lena, comun, quema: quema(S.est), dCan, hTecho, gorro, largo, sobre, kgDia, kgAno, m3: kgAno / 450, av, bomba, red, seco };
}
export type Inst = ReturnType<typeof calcula>;
const n = (d: number) => (x: number) => f(x, d), f1 = n(1), f0 = n(0), lista = (a: string[]) => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' y ' + a[a.length - 1];

/* ========== COMPRAS ========== */
import type { Grupo, Item } from '../comun/precios';
export function materiales(S: Est, K: Obra, D: Inst): Grupo[] {
  const G: Grupo[] = [], g = (t: string) => { const i: Item[] = []; G.push({ t, i }); return (id: string, nom: string, c: number, u: string, det = '') => { if (c > 0) i.push({ id: 'in-' + id, nom, c, u, det }) } }, cal = suma(D.arts.filter(a => a.cal), a => a.c), tiras = (m: number, l: number) => Math.ceil(m / l - 1e-9);
  let a = g('Agua'); a('pe', `Tubería de polietileno PE100 PN16 de ${D.dExt[0]} mm`, Math.ceil(S.lext * 1.05), 'm', 'Desde la toma hasta la casa, enterrada'); a('ppf', `Tubo PPR PN20 de ${D.dInt[0]} mm`, tiras(S.lint * 1.1 + 2 * D.arts.length, 4), 'tiras de 4 m', 'Agua fría'); if (S.ac != 'no') a('ppc', 'Tubo PPR PN20 de 20 mm para agua caliente', tiras(S.lint + 2 * cal, 4), 'tiras de 4 m', 'Con aislante en todo el largo'); a('fit', 'Codos, tes y uniones PPR', 6 * D.arts.length, 'un', 'Estimado'); a('llp', 'Llave de paso', D.arts.length + 1, 'un'); a('est', `Estanque de agua de ${f0(D.est)} L`, D.est && S.cagu != 'no' ? 1 : 0, 'un', `${f0(D.est)} kg lleno: ponlo sobre el terreno`); a('bom', `Bomba con presurizador de ${f0(D.wb)} W`, D.bomba && S.cagu != 'no' ? 1 : 0, 'un', `Debe dar ${f0(D.QB)} L/min a ${f0(D.Hb)} m`); a('fil', 'Filtro de sedimentos', D.red || S.cagu == 'no' ? 0 : 1, 'un'); if (S.ac == 'calefon') a('cal', `Calefón de ${D.lts} L/min, tiro forzado`, 1, 'un', 'Con certificación SEC'); if (S.ac == 'termo') a('ter', `Termo eléctrico de ${D.vt} L`, 1, 'un', 'Con válvula de seguridad');
  a = g('Artefactos'); for (const x of D.arts) a('a' + x.k, x.n, x.c, 'un'); a('seco', 'Inodoro seco compostero', D.seco ? Math.max(1, S.art.ino) : 0, 'un');
  a = g('Desagüe'); const d1 = S.lfosa + 4; const dv = K.alto + 1.1, une = D.dCol == 75; a('col', `Tubo PVC sanitario de ${D.dCol} mm`, tiras(d1 + (une ? dv : 0), 6), 'tiras de 6 m', une ? 'Colector al 3 % y ventilación' : 'Pendiente de 3 %'); a('t50', 'Tubo PVC sanitario de 50 mm', tiras(3 * D.arts.filter(x => x.d == 50 || x.d == 38).length, 6), 'tiras de 6 m'); a('ven', 'Tubo PVC sanitario de 75 mm', une ? 0 : tiras(dv, 6), 'tiras de 6 m', 'Ventilación, 60 cm sobre el techo'); a('sif', 'Sifón', suma(D.arts.filter(x => x.d && x.k != 'ino'), x => x.c), 'un'); a('cam', 'Cámara de inspección', S.des == 'red' ? 1 : 2, 'un'); const cf = S.cfos != 'no'; a('fos', `Fosa séptica de ${f0(D.fosa)} L`, D.fosa && cf ? 1 : 0, 'un'); a('dre', 'Tubo de drenaje perforado de 110 mm', cf ? D.dren : 0, 'm'); a('gra', 'Grava limpia para infiltración', !cf ? 0 : D.dren ? Math.ceil(D.dren * .6 * .3 * 10) / 10 : D.hAbs ? Math.ceil(Math.PI * (S.dPozo + .3) * .3 * D.hAbs * 10) / 10 : 0, 'm³'); a('geo', 'Geotextil', D.dren && cf ? Math.ceil(D.dren * .8) : 0, 'm²'); a('gsa', 'Trampa de grasa', S.des == 'red' ? 0 : 1, 'un', 'A la salida del lavaplatos');
  a = g('Electricidad'); const cab: Record<string, number> = {}; for (const c of D.circ) { const m = 3 * (c.n == 'Iluminación' ? 6 * D.cen : /Ench/.test(c.n) ? 7 * D.enG : 12); cab[c.s] = (cab[c.s] ?? 0) + m; } for (const [s, m] of Object.entries(cab)) a('c' + s, `Cable libre de halógenos de ${s.replace('.', ',')} mm²`, Math.ceil(m / 10) * 10, 'm', 'Fase, neutro y tierra'); a('tub', 'Tubo conduit libre de halógenos de 20 mm', tiras(suma(Object.values(cab), x => x) / 3, 3), 'tiras de 3 m'); const cu: Record<number, number> = {}; D.circ.forEach(c => cu[c.aut] = (cu[c.aut] ?? 0) + 1); for (const [x, q] of Object.entries(cu)) a('u' + x, `Automático de ${x} A curva C`, q, 'un'); a('gen', `Automático general bipolar de ${D.gen} A`, 1, 'un'); a('dif', `Diferencial de ${D.gen <= 25 ? 25 : D.gen <= 40 ? 40 : 63} A y 30 mA`, D.dif, 'un', 'Uno cada tres circuitos'); a('tab', `Tablero de ${mayor(2 + D.circ.length + 2 * D.dif + 2, [12, 18, 24, 36, 48])} módulos`, 1, 'un'); a('enc', 'Enchufe doble de 10/16 A', D.enG + 3 + K.banos + (S.art.lvd ? 1 : 0), 'un'); a('int', 'Interruptor', D.cen, 'un'); a('luz', 'Luz LED', D.cen, 'un'); a('caj', 'Caja de derivación', D.enG + 3 + K.banos + 2 * D.cen, 'un'); a('ali', `Cable de alimentador de ${D.sA} mm²`, Math.ceil(S.lemp * 1.1) * 3, 'm', 'Fase, neutro y tierra, desde la conexión'); a('tie', 'Barra de tierra con conector', 1, 'un');
  if (D.sol && S.cene != 'no') { a = g('Energía propia'); a('pan', 'Panel solar de 550 W', D.npan, 'un'); a('bat', 'Batería de litio LiFePO4', D.bat, 'kWh', `De ${D.vb} V`); a('inv', `Inversor de onda pura de ${D.inv} kW`, 1, 'un'); a('reg', `Regulador MPPT de ${D.reg} A`, D.npan ? 1 : 0, 'un'); a('spd', 'Protecciones y desconectores de corriente continua', 1, 'juego'); a('sop', 'Soporte para panel', D.npan, 'un');
    if (D.hid && D.cHid) { a = g('Turbina de agua'); a('tur', `Turbina con generador de ${f0(Math.ceil(D.hid.w / 50) * 50)} W a ${D.cHid.v} V`, 1, 'un', `Para ${f1(S.qh)} L/s y ${f1(D.hid.neto)} m de desnivel útil: ${D.hid.neto < 10 ? 'hélice o flujo cruzado' : D.hid.neto < 25 ? 'Turgo o flujo cruzado' : 'Pelton o Turgo'}`); a('tco', `Tubería de polietileno PE100 PN10 de ${D.hid.t[0]} mm`, Math.ceil(S.lh * 1.05), 'm', 'De la toma a la turbina'); a('tom', 'Toma con rejilla y desarenador', 1, 'un'); a('vco', `Válvula de compuerta para tubo de ${D.hid.t[0]} mm`, 1, 'un', 'Ciérrala lento, para no golpear la tubería'); a('man', 'Manómetro', 1, 'un', 'Junto a la turbina: avisa si la toma se tapa'); a('rhi', `Regulador para turbina de agua de ${D.vb} V con resistencia de descarga`, 1, 'un', 'Quema lo que sobra con la batería llena, para que la turbina no se acelere'); a('chi', `Cable de ${String(D.cHid.s).replace('.', ',')} mm² de la turbina a las baterías`, Math.ceil(S.lch * 1.1) * 3, 'm', 'Dos conductores y tierra') }
    if (D.eol && D.cEol) { a = g('Turbina de viento'); a('aer', `Aerogenerador de Ø ${f1(S.dr)} m, cerca de ${f0(Math.round(D.eol.nom / 50) * 50)} W a ${D.cEol.v} V`, 1, 'un'); a('tor', `Torre abatible de ${f1(S.hv)} m`, 1, 'un', 'Más alta que árboles y techos cercanos'); a('vie', 'Tensor de acero galvanizado con anclaje', S.hv > 12 ? 8 : 4, 'un', S.hv > 12 ? 'Dos niveles de cuatro' : 'Un nivel de cuatro'); a('dad', 'Dado de concreto para la torre y sus anclajes', 5, 'un', 'Los calcula el fabricante de la torre'); a('reo', `Regulador para aerogenerador de ${D.vb} V con freno y resistencia de descarga`, 1, 'un'); a('ceo', `Cable de ${String(D.cEol.s).replace('.', ',')} mm² de la turbina a las baterías`, Math.ceil((S.leo + S.hv) * 1.1) * 3, 'm', 'Dos conductores y tierra'); a('par', 'Pararrayos y descargador de sobretensión', 1, 'juego') }
    if (D.kwGen) { a = g('Generador de respaldo'); a('gru', `Generador a bencina de ${D.kwGen} kW`, 1, 'un', 'Al aire libre y lejos de ventanas: su humo tiene monóxido'); a('cab', `Cargador de baterías de ${D.vb} V`, 1, 'un', 'O un inversor que ya lo traiga'); a('tra', 'Conmutador de transferencia', 1, 'un') } }
  if (D.comun || D.quema) { a = g(D.comun ? 'Estufa' : 'Detectores'); if (D.lena) { const int = D.hTecho - S.hest - .5; a('esl', `Estufa a leña de ${f1(S.kwe)} kW`, 1, 'un', 'Con certificación SEC'); a('can', `Cañón de ${D.dCan}" en tramos de 1 m`, Math.ceil(D.largo / .95), 'un'); a('dob', `Doble cañón de ${D.dCan + 4}" en tramos de 1 m`, Math.ceil((D.largo - Math.max(0, int)) / .95), 'un', 'Desde 50 cm bajo el techo hacia arriba'); a('lan', 'Lana mineral para el doble cañón', 1, 'rollos'); a('gor', `Gorro de ${D.dCan}"`, 1, 'un'); a('emb', 'Embudillo para techo', 1, 'un'); a('cur', `Curva de 45° de ${D.dCan}"`, S.curvas, 'un'); a('ten', 'Tensores para el cañón', D.sobre > 1.5 ? 3 : 0, 'un'); a('bas', 'Base incombustible', 1, 'un', 'Que sobresalga 30 cm de la estufa por cada lado') } else if (D.comun) { a('esp', `Estufa a pellet de ${f1(S.kwe)} kW`, 1, 'un', 'Con certificación SEC'); a('cpe', 'Kit de salida de gases de 80 mm', 1, 'un', 'El que indica el fabricante') } a('det', 'Detector de humo y monóxido de carbono', 1 + (K.dorm > 1 ? 1 : 0), 'un') }
  return G.filter(x => x.i.length);
}
