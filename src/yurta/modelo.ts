/** Yurta sobre plataforma: datos, cálculo, materiales y corrección. No depende de la pantalla.
 *  Ejes: el centro en 0,0; el frente (la puerta) mira a -y; z desde el piso terminado. */
import { clon, f, fp, red, suma } from '../comun/util';
import { Compra, repartir, tramos } from '../comun/cortes';
import { G, admisible, hundimiento, pilote } from '../comun/suelo';
import { CF, FUNDA, KW, Lateral, anillo, avisosLat, coef, lineas, uLat } from '../comun/lateral';
import { CORTA, Fijas, corte, cuantos, fijas, revFijas } from '../comun/fijaciones';
import { uViga } from '../comun/viga';
import { Otro, Palo0, conPropias, propias } from '../comun/tengo';
import { NOM, SECS, STD, resiste } from '../comun/secciones';
import { matPilotes } from '../comun/fundacion';
import { apoyosLadera, avisosLadera, ladera, pandeoPoste, paraMateriales } from '../comun/ladera';
import { nieveMu } from '../recta/modelo';
import { Reparto, ajustaDis, compraTab, kgTab, piezasTab, reparte } from '../comun/redonda';
import type { Grupo } from '../comun/precios';
import type { V3 } from '../comun/tres';

export interface Estado {
  nombre: string; cotas: boolean; cotasPl: boolean;
  D: number; hm: number; pend: number; dAro: number; pw: number; ph: number; nVen: number; dist: string; Dz: number; wb: number; col: number; /** piezas por pilar: 2 de 2x4 o 3 de 2x6 */ capCol: number;
  std: string; sepC: number; secCab: string; refz: string; /** reja de listones o de varas de colihue */ rej: string; /** diámetro de la vara, mm */ dCan: number; eList: number; bList: number; ang: number; cable: number; bAro: number; hAro: number; disp: Record<string, number[]>;
 /** lo que ya se tiene */ stock: Palo0[]; otros: Otro[];
  cub: string; ais: string; eAis: number; /** forro del muro: tela o estera de quila partida */ forr: string;
  secPiso: string; sepPiso: number; secMae: string; nb: number; sepPil: number; tipoPil: string; dPil: number; base: number; hPil: number; ePil: number; desn: number; bajaA: string; conc: string; arr: string;
  suelo: string; qSuelo: number; viento: number; nieve: number; zsis: string; tsis: string; qPiso: number; E: number; fb: number; fc: number; merma: number;
}
export const ESP = .018, VUELO = .15, VEN = { w: .8, h: .9, z: .8 };
export const CUB: Record<string, { n: string; kg: number }> = { pvc: { n: 'Lona de PVC de 650 g/m²', kg: .65 }, algodon: { n: 'Lona de algodón impermeabilizada de 500 g/m²', kg: .5 }, acrilica: { n: 'Lona acrílica de 350 g/m²', kg: .35 }, cuero: { n: 'Cuero curtido y engrasado de 3 mm', kg: 3 } };
/** Colihue: rigidez media en entrenudos, MPa (Universidad de Concepción, 2009). Densidad supuesta, kg/m³. */
export const CANA = { E: 6600, d: 650 };
/** Densidad en kg/m³. */
export const AIS: Record<string, { n: string; d: number }> = { fieltro: { n: 'Fieltro de lana de oveja', d: 100 }, lana: { n: 'Lana de oveja en manto', d: 20 }, reflec: { n: 'Aislante reflectante de burbujas', d: 30 }, no: { n: 'Sin aislamiento', d: 0 } };
/** Cable de acero galvanizado 7×19: diámetro en mm y carga de rotura en kN. Se usa un tercio. */
export const CABLE: Record<number, number> = { 5: 18.7, 6: 31.1, 8: 43.6, 10: 64.1 };
const FS = 3;
export const DEF: Estado = {
  nombre: 'Mi yurta', cotas: true, cotasPl: true, D: 6, hm: 2, pend: 30, dAro: 1.2, pw: .9, ph: 1.85, nVen: 2, dist: 'libre', Dz: 2.4, wb: 2, col: 0, capCol: 2,
  std: 'cl', sepC: .5, secCab: '2x4', refz: 'no', rej: 'liston', dCan: 28, eList: 15, bList: 40, ang: 60, cable: 6, bAro: 70, hAro: 140, disp: { LK: [2.4, 3.2], '2x4': [3.2, 4], '2x6': [3.2, 4, 4.8], '2x8': [3.2, 4, 4.8], '2x10': [3.2, 4, 4.8] },
  stock: [], otros: [], cub: 'pvc', ais: 'fieltro', eAis: 20, forr: 'tela',
  secPiso: '2x6', sepPiso: .4, secMae: '2x8', nb: 4, sepPil: 1.8, tipoPil: 'concreto', dPil: .25, base: .6, hPil: .4, ePil: .6, desn: 0, bajaA: 'P', conc: 'obra', arr: 'si',
  suelo: 'nose', qSuelo: 0, viento: .7, nieve: .5, zsis: '3', tsis: 'E', qPiso: 2.5, E: 8000, fb: 7, fc: 6.5, merma: 10
};
export const MODELOS: { id: string; n: string; d: string; s: Partial<Estado> }[] = [
  { id: 'chica', n: 'Chica', d: 'Dormitorio o taller', s: { D: 4.2, hm: 1.8, ph: 1.65, dAro: .9, nVen: 1, nb: 3, bAro: 60, hAro: 120 } },
  { id: 'clasica', n: 'Clásica', d: 'Estar y cama', s: {} },
  { id: 'grande', n: 'Grande', d: 'Casa de un ambiente', s: { D: 8, hm: 2.2, ph: 2, dAro: 1.5, nVen: 3, secCab: '2x6', cable: 8, nb: 5, refz: 'si', hAro: 180 } },
  { id: 'dorm', n: 'Con dormitorio', d: 'Baño y dormitorio al fondo', s: { D: 8, hm: 2.2, ph: 2, dAro: 1.5, nVen: 3, secCab: '2x6', cable: 8, nb: 5, refz: 'si', hAro: 180, dist: 'dorm', Dz: 3, wb: 2.5 } },
  { id: 'nieve', n: 'Cordillera', d: 'Para nieve, con pilares', s: { D: 7, hm: 2.1, ph: 1.9, pend: 33, dAro: 1.4, nVen: 2, secCab: '2x6', refz: 'si', col: 4, nb: 5, sepC: .45, sepPil: 1.6, base: .6, eAis: 40 } }
];
export const completa = (x: Partial<Estado>): Estado => ({ ...clon(DEF), ...x, stock: x.stock ?? [], otros: x.otros ?? [], disp: { ...clon(DEF.disp), ...x.disp } });
export interface Palo { nom: string; s: string; p0: V3; p1: V3; n: number; l: number; et: number; corte: string; paso?: number }
export interface Pieza { s: string; nom: string; n: number; l: number; corte: string; tr?: number[] }
export interface Rev { id: string; nom: string; u: number; det: string }
/** Azimut 0 = frente; crece hacia la derecha vista desde afuera. */
export const pol = (r: number, a: number, z: number): V3 => [r * Math.sin(a), -r * Math.cos(a), z];
/** Compresión admisible (MPa) de una pieza de lado menor `d` y largo `l`, en metros. */
const pandeo = (l: number, d: number, fc: number, E: number) => { const Fe = .5 * E / (l / d) ** 2, q = Fe / fc, k = (1 + q) / 1.6; return fc * (k - Math.sqrt(k * k - q / .8)) };

const ventanas = (S: Estado) => Array.from({ length: S.nVen }, (_, i) => 2 * Math.PI * (i + 1) / (S.nVen + 1)), divide = (S: Estado) => reparte(S, S.D / 2 - .04, () => S.hm, S.hm, ventanas(S).map(a => ({ a, w: VEN.w })));
export function modelo(S: Estado, rapido = false) {
  const st = STD[S.std], b = st.b / 1000, cana = S.rej == 'colihue', Alis = cana ? Math.PI * (S.dCan / 1000) ** 2 / 4 : S.eList * S.bList / 1e6, alto = (k: string) => k == 'LK' ? (cana ? S.dCan : S.bList) / 1000 : st.h[k] / 1000, kgm = (k: string) => k == 'LK' ? Alis * (cana ? CANA.d : 500) : b * alto(k) * 500;
  const av: { n: 'error' | 'aviso'; t: string }[] = [], error = (t: string) => { av.push({ n: 'error', t }) }, aviso = (t: string) => { av.push({ n: 'aviso', t }) };
  const R = S.D / 2, r0 = S.dAro / 2, an = S.pend * Math.PI / 180, tan = Math.tan(an), cos = Math.cos(an), sin = Math.sin(an), sube = (R - r0) * tan, zAro = S.hm + sube, H = zAro + S.hAro / 1000 + .2;
  // número par de cabios, con uno a cada lado de la puerta
  const n = Math.max(8, 2 * Math.round(Math.PI * S.D / S.sepC / 2)), s = Math.PI * S.D / n, a1 = 2 * Math.PI / n, lc = (R - r0) / cos + VUELO, ang = S.ang * Math.PI / 180, aP = S.pw / 2 / R;
  const palos: Palo[] = [], pon = (nom: string, s: string, p0: V3, p1: V3, et: number, x: Partial<Palo> = {}) => { const l = Math.hypot(p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]); if (l > .04) palos.push({ nom, s, p0, p1, n: 1, l, et, corte: 'Recto', ...x }) };
  /* --- plataforma --- */
  const hj = alto(S.secPiso), hMa = alto(S.secMae), Rp = R + .05, zt = S.hPil + ESP + hj + hMa, cuerda = (x: number) => Math.sqrt(Math.max(0, Rp * Rp - x * x)), xj = Array.from({ length: S.nb }, (_, i) => -Rp * .82 + 1.64 * Rp * i / (S.nb - 1)), sepMae = xj[1] - xj[0];
  const pil: { x: number; y: number; luz: number }[] = []; let luzPil = 0;
  xj.forEach(x => { const c = cuerda(x), l = 2 * c - .2, k = Math.max(1, Math.ceil(l / S.sepPil - 1e-6)), u = l / k; luzPil = Math.max(luzPil, u); for (let i = 0; i <= k; i++) pil.push({ x, y: -l / 2 + u * i, luz: u }); pon('Viga maestra (doble)', S.secMae, [x, -c, -ESP - hj - hMa / 2], [x, c, -ESP - hj - hMa / 2], 2, { n: 2, paso: u, corte: 'Extremos según el arco' }) });
  const nj = Math.ceil((2 * Rp - b) / S.sepPiso), ypi = Array.from({ length: nj + 1 }, (_, i) => -Rp + b / 2 + (2 * Rp - b) * i / nj), sj = ypi[1] - ypi[0]; ypi.forEach(y => { const c = cuerda(y); if (c > .15) pon('Viga de piso', S.secPiso, [-c, y, -ESP - hj / 2], [c, y, -ESP - hj / 2], 3, { corte: 'Extremos según el arco', paso: sepMae }) });
  /* --- reja, marco y cabios --- */
  const lLis = S.hm / Math.sin(ang), giro = S.hm / Math.tan(ang) / R, libre = (a: number) => Math.abs(((a + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI) > aP + .02; let nLis = 0;
  for (let i = 0; i < n; i++) for (const d of [1, -1]) { const a = (i + .5) * a1; if (libre(a) || libre(a + d * giro)) nLis++ } // los que tocan la puerta se cortan en ella
  const pLis = { s: 'LK', nom: 'Listón de reja', n: nLis, l: Math.ceil((lLis + .08) * 1000) / 1000, corte: cana ? 'Corta junto a un nudo y perfora 5 mm en cada cruce' : 'Puntas redondeadas y un agujero de 5 mm en cada cruce' }, cruces = Math.round(S.hm / (s / 2 * Math.tan(ang)));
  for (let i = 0; i < n; i++) { const a = (i + .5) * a1; pon('Cabio', S.secCab, pol(R + VUELO * cos, a, S.hm - VUELO * sin), pol(r0, a, zAro), 6, { corte: `Punta a ${f(90 - S.pend, 0)}° para la corona y muesca para el cable` }); if (S.refz == 'si' && libre(a)) pon('Poste de refuerzo', '2x4', pol(R - .06, a, 0), pol(R - .06, a, S.hm), 4) }
  for (const d of [-1, 1]) pon('Marco de puerta', '2x4', pol(R, d * (aP + b / 2 / R), 0), pol(R, d * (aP + b / 2 / R), S.hm), 4, { n: 2 }); pon('Dintel de puerta', '2x6', pol(R, -aP, S.hm - .08), pol(R, aP, S.hm - .08), 4, { n: 2 });
  const secCol = S.capCol == 3 ? '2x6' : '2x4', cols = Array.from({ length: S.col }, (_, i) => (i + .5) / S.col * 2 * Math.PI); cols.forEach(a => pon(`Pilar interior (${S.capCol == 3 ? 'triple' : 'doble'})`, secCol, pol(r0, a, 0), pol(r0, a, zAro - .01), 5, { n: S.capCol }));
  const ven = ventanas(S), perV = Math.PI * S.D - S.pw - S.nVen * VEN.w;
  const dis: Reparto = divide(S); dis.av.forEach(error); piezasTab(dis, b).forEach(p => pon(p.nom, '2x4', p.p0, p.p1, 9, { corte: p.corte }));
  if (dis.y1 < r0 && cols.some(a => dis.tab.some(t => { const [x, y] = pol(r0, a, 0), u = ((x - t.x0) * (t.x1 - t.x0) + (y - t.y0) * (t.y1 - t.y0)) / t.l; return t.p.some(p => Math.abs(p - u) < .5) && Math.abs((x - t.x0) * (t.y1 - t.y0) - (y - t.y0) * (t.x1 - t.x0)) / t.l < .2 }))) aviso('Un pilar interior queda en una puerta. Cambia un poco la zona del fondo.');
  if (S.ph > S.hm - .12) error(`La puerta de ${f(S.ph)} m no cabe en un muro de ${f(S.hm)} m. Sube el muro o baja la puerta.`);
  if (S.dAro > S.D * .35) aviso('La corona es muy grande para este diámetro: pesa más y deja pasar más frío.'); if (perV / Math.max(1, S.nVen + 1) < .4) error('Las ventanas no dejan espacio entre ellas. Quita alguna.');
  if (S.pend < 20) aviso(`Con ${f(S.pend, 0)}° el agua se junta en la lona y el empuje hacia afuera crece mucho. Usa 25° o más.`);

  /* --- lista y compra --- */
  const largos = (s: string) => { const a = [...S.disp[s] ?? []].sort((p, q) => p - q); return a.length ? a : [3.2] }, ag = new Map<string, Pieza>([['k', pLis]]), tro: Record<string, { l: number; nom: string }[]> = {}, sinL = new Set<string>(), corta = new Map<string, number>(); let empalmes = 0;
  const mete = (s: string, nom: string, l: number, c: number, paso?: number, g = 0) => { const ls = largos(s), max = ls[ls.length - 1]; if (!(S.disp[s] ?? []).length) sinL.add(s); if (l > max + 1e-6 && !/^(Viga|Listón|Solera de tab)/.test(nom)) corta.set(`${nom}|${s}`, l); if (!rapido) for (let j = 0; j < c; j++) (l > max + 1e-6 ? tramos(l, max, paso, (g + j) % 2 == 1) : [l]).forEach(q => (tro[s] ??= []).push({ l: Math.min(q, max), nom })); return l > max + 1e-6 ? tramos(l, max, paso) : undefined };
  pLis.l > 0 && mete('LK', pLis.nom, pLis.l, pLis.n) && Object.assign(pLis, { tr: tramos(pLis.l, largos('LK').slice(-1)[0]) });
  palos.forEach((p, i) => { const l = Math.ceil(p.l * 1000 - 1e-6) / 1000, k = `${p.nom}|${p.s}|${l}`, tr = mete(p.s, p.nom, l, p.n, p.paso, i), x = ag.get(k); if (tr && !/tabique/.test(p.nom)) empalmes += (tr.length - 1) * p.n; x ? x.n += p.n : ag.set(k, { s: p.s, nom: p.nom, n: p.n, l, corte: p.corte, tr }) });
  const piezas = [...ag.values()], compra: Record<string, Compra> = {}; if (!rapido) for (const s in tro) compra[s] = repartir(tro[s], largos(s), propias(S.stock)[s]);
  const NM = (k: string) => k == 'LK' ? 'listón de reja' : NOM(k);
  if (sinL.size) error(`No marcaste ningún largo para ${[...sinL].map(NM).join(', ')}. Márcalo en «Qué tienes disponible».`); corta.forEach((l, k) => { const [nom, s] = k.split('|'); aviso(`${nom}: mide ${f(l)} m y el largo máximo que marcaste en ${NM(s)} es ${f(largos(s).slice(-1)[0], 1)} m. Consigue un largo mayor o reduce el diámetro.`) });

  /* --- superficies y pesos --- */
  const aPiso = Math.PI * R * R, aCono = Math.PI * (R / cos + VUELO + r0 / cos) * lc, aMuro = Math.PI * S.D * S.hm - S.pw * S.ph, aVen = S.nVen * VEN.w * VEN.h, aCup = Math.PI * r0 * r0 * 1.15, vol = aPiso * S.hm + Math.PI * sube / 3 * (R * R + R * r0 + r0 * r0), kAis = AIS[S.ais].d * S.eAis / 1000;
  const mad = (re: RegExp) => suma(palos.filter(p => re.test(p.nom)), p => p.l * p.n * kgm(p.s)), lAro = Math.PI * (S.dAro - S.bAro / 1000), kAro = lAro * S.bAro * S.hAro / 1e6 * 600 + aCup * 5;
  const items: [string, number][] = [['Techo: lona y aislamiento', aCono * (CUB[S.cub].kg + kAis)], ['Cabios y corona', mad(/Cabio/) + kAro], ['Reja, marco y refuerzos', pLis.n * pLis.l * kgm('LK') + mad(/refuerzo|Marco|Dintel|Pilar/) + 25], ['Muro: lona y aislamiento', (aMuro - aVen) * (CUB[S.cub].kg + kAis + (S.forr == 'estera' ? 3 : 0)) + aVen * 2], ['Plataforma', mad(/Viga/) + aPiso * 20], ['Instalaciones y cocina', 150], ...(dis.tab.length ? [['Tabiques y puertas interiores', mad(/tabique|puerta interior/) + kgTab(dis)] as [string, number]] : [])];
  const casa = suma(items, x => x[1]), kT = items[0][1] + items[1][1], kM = items[2][1] + items[3][1], kP = suma(items.slice(4), x => x[1]);

  /* --- techo: cono con corona comprimida y cable que toma el empuje --- */
  const rev: Rev[] = [], gT = kT * G / (Math.PI * R * R), pN = S.nieve * nieveMu(S.pend), qMin = tan <= .3 ? 1 - 2.33 * tan : .3, q = gT + Math.max(pN, qMin), w = (r: number) => q * 2 * Math.PI * r / n, NI = 60, dr = (R - r0) / NI, rs = Array.from({ length: NI }, (_, i) => r0 + (i + .5) * dr), pCap = q * Math.PI * r0 * r0 / n;
  const M1 = suma(rs, r => w(r) * dr * (R - r)), Vt = suma(rs, r => w(r) * dr) + pCap, empuje = S.col ? 0 : (M1 + pCap * (R - r0)) / sube, Rar = M1 / (R - r0); // momento respecto del muro y reacción de viga simple en la corona
  let Mx = 0; for (let k = 1; k < NI; k++) { const x = r0 + k * dr; Mx = Math.max(Mx, Rar * (x - r0) - suma(rs.filter(r => r < x), r => w(r) * dr * (x - r))) }
  const Lh = R - r0, qe = 8 * Mx / Lh ** 2, rc = resiste(S.secCab, 1, b, alto(S.secCab), S.fb, S.E), Nc = empuje * cos + (S.col ? 0 : Vt * sin), A = b * alto(S.secCab), fcC = Nc / 1000 / A, FcC = pandeo(lc, alto(S.secCab), S.fc, S.E), uF = uViga(qe * cos * cos, Lh / cos, rc.Mr, rc.EI, 240);
  rev.push({ id: 'cab', nom: 'Cabios', u: Math.max(uF, (fcC / FcC) ** 2 + Mx / rc.Mr), det: `${NOM(S.secCab)}, ${n} de ${f(lc)} m: flexión con compresión de ${fp(Nc / G)} kg` });
  const T = n * empuje / 2 / Math.PI, Tv = KW * .8 * S.viento * R * .3; // el viento también tira del cable
  rev.push({ id: 'cable', nom: 'Cable perimetral', u: Math.max(T, Tv) / (CABLE[S.cable] / FS), det: `Tira ${f(Math.max(T, Tv), 1)} kN y el cable de ${S.cable} mm admite ${f(CABLE[S.cable] / FS, 1)} kN${S.col ? '. Los pilares interiores quitan el empuje' : ''}` });
  /* nieve a un solo lado: sector de 90° que baja a cero en 22,5° por lado (ASCE 7-10, 7.6.1 y 7.6.4). Todos los cabios apuntan al vértice, así que solo su unión rígida con la corona impide que gire */
  const nev = (a: number) => { const g = Math.abs(((a * 180 / Math.PI + 540) % 360) - 180); return g <= 45 ? 1 : g >= 67.5 ? 0 : (67.5 - g) / 22.5 }, thN = Array.from({ length: n }, (_, i) => i * 2 * Math.PI / n), rho = r0 / Lh, rN = (gT + pN) / q, m0 = Rar * pN / q * r0 * suma(thN, a => nev(a) * Math.cos(a)) / ((1 + rho) * suma(thN, a => Math.cos(a) ** 2));
  let M2 = m0; for (let k = 1; k < NI; k++) { const x = r0 + k * dr; M2 = Math.max(M2, rN * (Rar * (x - r0) - suma(rs.filter(r => r < x), r => w(r) * dr * (x - r))) + m0 * (1 - k / NI)) }
  const eN = (a: number) => empuje / q * (gT + pN * (nev(a) + nev(a + Math.PI)) / 2), a2 = 2 / n * suma(thN, a => eN(a) * Math.cos(2 * a)), mOv = Math.abs(a2) * n * r0 / (6 * Math.PI), ladoN = !S.col && pN > 0;
  if (ladoN) rev.push({ id: 'cabn', nom: 'Cabios con nieve a un lado', u: ((eN(0) * cos + Vt * rN * sin) / 1000 / A / FcC) ** 2 + M2 / rc.Mr, det: `Un cuarto del techo cargado. La caja de la corona sujeta cada cabio sin dejarlo girar y toma ${f(m0)} kN·m` });
  const bA = S.bAro / 1000, hA = S.hAro / 1000, th = Math.PI / n, mA = empuje * r0 / 2 * (1 / th - 1 / Math.tan(th)), uA = T / 1000 / (bA * hA) / S.fc + mA / 1000 / (hA * bA * bA / 6) / S.fb, mV = Vt * n / Math.max(1, S.col) * (S.col ? 2 * Math.PI * r0 / S.col : 0) / 10;
  rev.push({ id: 'aro', nom: 'Corona', u: uA + (S.col ? mV / 1000 / (bA * hA * hA / 6) / S.fb : 0), det: `Laminada de ${S.bAro} × ${S.hAro} mm${S.col ? `, sobre ${S.col} pilares` : `, comprimida con ${f(T, 1)} kN`}` });
  if (ladoN) { const N = suma(thN, eN) / 2 / Math.PI; rev.push({ id: 'aron', nom: 'Corona con nieve a un lado', u: N / 1000 / (bA * hA) / S.fc + (mA * eN(0) / empuje + mOv) / 1000 / (hA * bA * bA / 6) / S.fb, det: `La carga despareja la ovala con ${f(mOv)} kN·m` }) }
  /* --- muro --- */
  const Fv = CF * .7 * S.viento * (S.D * S.hm + (S.D + S.dAro) / 2 * sube), Csup = coef(S, 2), Fs = Csup * (kT + kM) * G, Fl = Math.max(KW * Fv, Fs), corteM = Fl / (Math.PI * R) * anillo(R, S.pw), lk = s / 2 / Math.cos(ang), Vm = Vt * (S.col ? .65 : 1), e = cana ? S.dCan / 1000 * Math.sqrt(3) / 2 : S.eList / 1000, NL = (S.refz == 'si' ? 0 : Vm / 2 / Math.sin(ang)) + corteM * s / 2 / Math.cos(ang), Fl1 = pandeo(lk, e, S.fc, cana ? Math.min(CANA.E, S.E) : S.E);
  rev.push({ id: 'reja', nom: 'Listones de la reja', u: NL / 1000 / Alis / Fl1, det: `${cana ? `Colihue de ${S.dCan} mm` : `${S.eList} × ${S.bList} mm`}, cruces cada ${f(lk * 100, 0)} cm: comprime ${fp(NL / G)} kg por carga del techo y empuje de costado` });
  if (S.refz == 'si') rev.push({ id: 'ref', nom: 'Postes de refuerzo', u: Vm / 1000 / (b * alto('2x4')) / pandeo(S.hm, alto('2x4'), S.fc, S.E), det: `Uno bajo cada cabio, carga ${fp(Vm / G)} kg` });
  if (S.col) { const N = Vt * n * .5 / S.col; rev.push({ id: 'pil', nom: 'Pilares interiores', u: N / 1000 / (S.capCol * b * alto(secCol)) / pandeo(zAro, Math.min(S.capCol * b, alto(secCol)), S.fc, S.E), det: `${S.capCol} de ${secCol}, de ${f(zAro)} m, cargan ${fp(N / G)} kg` }) }
  /* --- piso --- */
  const viga = (id: string, nom: string, w: number, l: number, s: string, n: number, lim: number) => { const r = resiste(s, n, b, alto(s), S.fb, S.E); rev.push({ id, nom, u: uViga(w, l, r.Mr, r.EI, lim), det: `${n > 1 ? '2 de ' : ''}${NOM(s)}, luz de ${f(l)} m` }) };
  viga('piso', 'Vigas de piso', S.qPiso * sj, sepMae, S.secPiso, 1, 360); const muroM = (Vm * n + kM * G) / (Math.PI * S.D); viga('mae', 'Vigas maestras', S.qPiso * sepMae + muroM * .5, luzPil, S.secMae, 2, 300);
  /* --- fundación --- */
  const lad = ladera(S, { x0: -Rp, x1: Rp, y0: -Rp, y1: Rp }, pil), Pz = pilote({ ...S, hPil: lad.hMax }), zM = zt + (lad.hMax - S.hPil), npil = pil.length, nBor = 2 * S.nb, qa = Math.max(0, S.qPiso - .5), kn = (Pz.kg - Pz.vEnt * 1600) * G, dP = kP * G / aPiso, N = Math.max((dP + qa) * sepMae * luzPil, (dP + qa) * sepMae * luzPil * .6 + (Math.max(pN, 0) * aPiso + (kT + kM) * G) / nBor) + (S.col ? Vt * n * .5 / Math.max(S.col, 1) * .5 : 0) + kn;
  const res = { casa, fund: paraMateriales(S, lad).Pz.kg * npil, uso: qa * aPiso / G, nieve: pN * aPiso / G, N, s: N / Pz.area, q: admisible(S), u: null as number | null, as: hundimiento(N / Pz.area, Math.sqrt(Pz.area), S.suelo) }; res.u = res.q > 0 ? res.s / res.q : null;
  const lat: Lateral = { rev: [], lin: [], tens: 0, largoT: 0 }, C = coef(S, S.arr == 'si' ? 3 : 2), V = { s: C * (casa + .25 * res.uso) * G, w: KW * Fv }, Mv = Math.max(KW * Fv * (H * .55 + zM), C * (kT * (zAro * .8 + zM) + kM * (S.hm / 2 + zM) + (kP + .25 * res.uso) * zM) * G), tu = 4 * Mv / S.D / nBor, a = apoyosLadera(S, Pz, lad, luzPil, V, npil, casa * G / npil + kn, casa * G / npil + tu + kn);
  lat.rev.push(...a.rev, ...pandeoPoste(S, lad, N)); avisosLadera(S, lad).forEach(aviso); lat.tens = a.tens; lat.largoT = a.largoT; lat.lin = lineas(S, S.arr == 'si' ? 3 : 2, V.s, V.w);
  /* anclaje de la yurta a la plataforma: levanta el viento sobre el cono y vuelca el empuje */
  const nAnc = n, sube1 = KW * .8 * S.viento * aPiso, volc = 4 * KW * Fv * H * .5 / S.D, anc = Math.max(0, (sube1 + volc - .6 * (kT + kM) * G) / nAnc), alza = (sube1 + 4 * KW * Fv * (H * .5 + zM) / S.D) / nBor - .6 * (casa * G / nBor * .8 + Pz.kg * G);
  /* uniones: el fleje toma levante y empuje; los tornillos de la corona, solo levante, porque el cabio apoya en su caja */
  const zF = corte(4, 1.5, 32, { placa: true }) * CORTA, fF = Math.hypot(anc, corteM * 2 * Math.PI * R / n), zC = corte(6, 41, 40) * CORTA * .67, fC = Math.max(0, sube1 / n / 2 - .6 * kT * G / n / 2), fj = fijas({ V: 0, nCab: 0, v: 0, losa: false, sol: false, Vp: Math.max(Fl, KW * Fv) + Csup * kP * G, nVig: ypi.length * xj.length, Va: Math.max(V.s, V.w), nAnc: npil }), uF_ = fF / zF / 10, uC = fC / zC / 4, fij: Fijas = { ...fj, flj: cuantos(fF, zF, 4, 10), cor: cuantos(fC, zC, 2, 4), ...(uF_ > fj.u ? { u: uF_, det: 'muro a plataforma' } : {}) }; if (uC > fij.u) { fij.u = uC; fij.det = 'cabio a corona' } lat.rev.push(revFijas(fij));
  if (alza > 0) aviso(`Viento: puede levantar cada pilote del borde con cerca de ${fp(Math.ceil(alza / G / 10) * 10)} kg más de lo que lo retiene el peso. Usa bases más grandes.`);
  if (S.tipoPil != 'dado' && Pz.t > S.ePil - .05) error(`La base de ${f(Pz.t)} m de espesor no cabe en ${f(S.ePil)} m de profundidad. Profundiza los pilotes.`);
  av.push(...avisosLat(lat)); rev.filter(r => r.u > 1).forEach(r => aviso(`${r.nom}: ${r.id == 'cable' ? 'el cable elegido queda corto' : 'la medida elegida queda corta'} (uso ${f(r.u * 100, 0)} %). ${r.det}.`));
  if (res.u === null) error('En suelo blando, orgánico o de relleno no se puede suponer una resistencia. Haz un estudio de suelo y escribe su resultado en «Suelo, viento, nieve y sismo».'); else if (res.u > 1) aviso(`Suelo: la fundación apoya con ${f(res.s, 0)} kPa y el terreno admite ${f(res.q, 0)} kPa. Ensancha las bases o agrega pilotes.`);
  if (!S.col && pN > 1.5) aviso('Con esta nieve usa pilares bajo la corona: una carga despareja la tuerce y es la falla típica de las yurtas.');
  if (S.ais == 'no') aviso('Sin aislamiento la cubierta gotea por dentro en invierno.');
  return { fij, dis, av, rev, lat, lad, palos, piezas, compra, empalmes, items, res, Pz, npil, pil, R, r0, n, s, a1, aP, giro, lLis, lk, cruces, nLis, lc, H, zAro, sube, tan, cos, sin, ang, b, st, alto, Rp, zt, hj, hMa, xj, ypi, sepMae, sj, luzPil, cuerda, ven, cols, aPiso, aCono, aMuro, aVen, aCup, vol, lAro, T, empuje, anc, nAnc, q, perV, NM, volMad: suma(piezas, p => p.n * p.l * (p.s == 'LK' ? Alis : b * alto(p.s))) };
}
export type Modelo = ReturnType<typeof modelo>;

export function materiales(S: Estado, M: Modelo): Grupo[] {
  const k = 1 + S.merma / 100, g: Grupo[] = [], G2 = (t: string) => { const o: Grupo = { t, i: [] }; g.push(o); return (id: string, nom: string, c: number, u: string, det = '') => { if (c > 1e-9) o.i.push({ id, nom, c: /^(un|kg|rollos|sacos|planchas)$/.test(u) ? Math.ceil(c - 1e-6) : Math.ceil(c * 10 - 1e-6) / 10, u, det }) } };
  let a = G2('Fundación'); const pm = paraMateriales(S, M.lad); matPilotes(a, pm.S, pm.Pz, M.npil, k, M.lat, pm.alt);
  a = G2('Plataforma'); const mad = (re: RegExp) => { for (const s of ['LK', ...SECS]) { const c = M.compra[s]; if (!c || !re.test(s)) continue; for (const l of [...new Set(c.bs.map(q => q.cap))].sort((x, y) => x - y)) a(`m${s}-${l}`, s == 'LK' ? `${S.rej == 'colihue' ? `Vara de colihue o quila de ${S.dCan} mm` : `Listón de ${S.eList} × ${S.bList} mm`} de ${f(l, 1)} m` : `Madera ${s} de ${f(l, 1)} m`, c.bs.filter(q => q.cap == l && !q.own).length, 'un', s == 'LK' ? S.rej == 'colihue' ? 'Madura, seca, derecha y sin grietas. Mide el diámetro en la punta delgada' : 'Veta recta y sin nudos: fresno, raulí o pino seleccionado' : `Sección real ${M.st.b} × ${M.st.h[s]} mm`) } };
  a('ter', 'Tablero de piso 18 mm (1,22 × 2,44 m)', M.aPiso * 1.18 * k / 2.977, 'un', 'El círculo desperdicia cerca de 18 %'); a('aip', 'Aislamiento de piso', M.aPiso * 1.05, 'm²'); a('cant', 'Tablero flexible de 6 mm para el borde', Math.PI * 2 * M.Rp * k, 'm', 'Tapa el canto de la plataforma y recibe la lona'); a('esq', 'Soporte metálico para viga de piso', M.ypi.length * 2, 'un'); a('emp', 'Placa para empalme sobre apoyo', M.empalmes * 2, 'un'); a('pis', 'Piso terminado', M.aPiso * k * 1.05, 'm²');
  a = G2('Madera'); mad(/./);
  a = G2('Corona, cable y uniones'); a('aro', `Corona laminada de Ø ${f(S.dAro)} m, ${S.bAro} × ${S.hAro} mm`, 1, 'un', `Con ${M.n} cajas para los cabios. Terciado marino en capas encoladas o acero`); a('cup', `Cúpula de policarbonato para corona de Ø ${f(S.dAro)} m`, 1, 'un', 'Que se pueda abrir para ventilar'); a('cab', `Cable de acero galvanizado 7×19 de ${S.cable} mm`, (Math.PI * S.D + 1) * 1.05, 'm', 'Con funda plástica, para no cortar la lona'); a('ten', `Tensor y sujetacables para cable de ${S.cable} mm`, 1, 'juego', 'Un tensor, dos guardacabos y seis sujetacables'); a('rem', 'Remache o perno de 5 mm con golillas para reja', M.nLis * M.cruces / 2 * 1.1, 'un', 'Uno por cruce'); a('per', 'Tornillo de 8 mm de cabio a corona', M.n * M.fij.cor!, 'un'); a('flj', 'Fleje galvanizado de muro a plataforma', M.nAnc, 'un', `Uno bajo cada cabio, con ${M.fij.flj} tornillos en la plataforma. Debe resistir ${f(Math.max(.3, M.anc), 1)} kN`);
  a = G2('Cubierta'); a('lot', CUB[S.cub].n, (M.aCono * 1.15 + M.aMuro * 1.1 + Math.PI * S.D * .3) * k, 'm²', `Techo ${f(M.aCono, 1)} m², muro ${f(M.aMuro, 1)} m², faldón y costuras`); if (S.ais != 'no') a('ais', `${AIS[S.ais].n} de ${S.eAis} mm`, (M.aCono + M.aMuro - M.aVen) * 1.08, 'm²', S.ais == 'reflec' ? 'Necesita aire al menos por un lado' : 'Déjalo respirar: sin plástico por fuera'); a('for', 'Tela interior de algodón', (M.aCono + (S.forr == 'estera' ? 0 : M.aMuro)) * 1.1, 'm²', S.forr == 'estera' ? 'Forro del techo' : 'Forro a la vista'); a('esq2', 'Estera de quila o colihue partido, tejida', S.forr == 'estera' ? (M.aMuro - M.aVen) * 1.1 : 0, 'm²', 'Entre la reja y el aislamiento, amarrada a los cruces'); a('cue', 'Cuerda o cinta de 25 mm para amarre', Math.PI * S.D * 4, 'm', 'Tres vueltas de muro y amarres del techo'); a('ojal', 'Ojetillo de bronce de 12 mm', Math.PI * S.D / .25 * 2, 'un', 'Cada 25 cm');
  a = G2('Aberturas'); a(`puerta-${S.pw}-${S.ph}`, `Puerta exterior de ${f(S.pw)} × ${f(S.ph)} m`, 1, 'un'); a('vent', `Ventana de PVC cristal con cierre de ${f(VEN.w)} × ${f(VEN.h)} m`, S.nVen, 'un', 'Con mosquitero y tapa de lona'); a('faj', 'Lona reforzada y chapa para paso de cañón de estufa', 1, 'un', 'Por el muro o el techo, con la distancia que pide el fabricante');
  if (M.dis.tab.length) { a = G2('Tabiques'); compraTab(a, M.dis, k) }
  a = G2('Fijaciones (estimado)'); a('clv', 'Clavo estructural', M.aPiso * .35 + M.volMad * 5, 'kg'); a('torn', 'Tornillo para piso y revestimiento', M.aPiso * 28, 'un');
  return conPropias(g, M.compra, S.otros, s => `Madera ${s}`);
}

export function corrige(S0: Estado): Estado {
  const S = clon(S0), hay = (k: string) => (S.disp[k] ?? []).length > 0, sube = (k: 'secCab' | 'secPiso' | 'secMae') => { const n = SECS.slice(SECS.indexOf(S[k]) + 1).find(hay); if (!n) return false; S[k] = n; return true };
  if (S.ais == 'no') { S.ais = 'fieltro'; S.eAis = DEF.eAis } if (S.ph > S.hm - .12) S.hm = red(S.ph + .12); if (S.pend < 20) S.pend = 25; while (S.nVen && modelo(S, true).av.some(a => /Las ventanas no dejan/.test(a.t))) S.nVen--;
  ajustaDis(S, S.D / 2 - .04, d => divide({ ...S, ...d }).av);
  for (let i = 0; i < 120; i++) {
    const M = modelo(S, true), u = (id: string) => M.rev.find(r => r.id == id)?.u ?? 0; let c = false; const pon = (x: boolean) => { c = x || c }, baja = (k: 'sepC' | 'sepPiso' | 'sepPil', m: number, d: number) => { if (S[k] - d < m - 1e-9) return false; S[k] = red(S[k] - d); return true };
    if (M.av.some(a => /Con esta nieve/.test(a.t))) { S.col = 4; c = true }
    if (Math.max(u('cab'), u('cabn')) > 1) pon(sube('secCab') || baja('sepC', .3, .05) || (!S.col ? (S.col = 4, true) : false));
    if (u('cable') > 1) { const n = Object.keys(CABLE).map(Number).find(x => x > S.cable); if (n) { S.cable = n; c = true } else if (!S.col) { S.col = 4; c = true } }
    if (Math.max(u('aro'), u('aron')) > 1) { if (S.hAro < 240) { S.hAro += 20; c = true } else if (S.bAro < 120) { S.bAro += 10; c = true } else if (S.col && S.col < 8) { S.col += 2; c = true } }
    if (u('reja') > 1) { if (S.refz == 'no') { S.refz = 'si'; c = true } else if (S.rej == 'colihue' ? S.dCan < 40 : S.eList < 25) { S.rej == 'colihue' ? S.dCan += 2 : S.eList += 2; c = true } else pon(baja('sepC', .3, .05)) }
    if (u('pil') > 1) { if (S.capCol < 3) { S.capCol = 3; c = true } else if (S.col < 8) { S.col += 2; c = true } }
    if (u('piso') > 1) pon(S.nb < 7 ? (S.nb++, true) : sube('secPiso') || baja('sepPiso', .3, .05)); if (u('mae') > 1) pon(sube('secMae') || baja('sepPil', 1, .1));
    if (S.tipoPil != 'dado' && M.Pz.t > S.ePil - .05) { S.ePil = red(M.Pz.t + .1); c = true }
    if ((M.res.u ?? 0) > 1 || uLat(M.lat, FUNDA) > 1 || M.av.some(a => /puede levantar/.test(a.t))) { if (S.arr != 'si' && uLat(M.lat, FUNDA) > 1) { S.arr = 'si'; c = true } else if (S.base < (S.tipoPil == 'dado' ? .6 : 1.2) - 1e-9) { S.base = red(S.base + .05); c = true } else if (S.tipoPil == 'dado') { S.tipoPil = 'concreto'; c = true } else if (S.sepPil > 1.05) { S.sepPil = red(S.sepPil - .1); c = true } else if (S.ePil < 1.4) { S.ePil = red(S.ePil + .1); c = true } }
    if (!c) break;
  }
  return modelo(S, true).av.length > modelo(S0, true).av.length ? clon(S0) : S;
}
