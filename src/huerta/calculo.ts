/** Agua de lluvia, huerta, invernadero, gallinero, compostera, frutales y leñera. Sin DOM. */
import type { Grupo, Item } from '../comun/precios';
import { STD } from '../comun/secciones';
import { f, fp, suma } from '../comun/util';
import { Lugar, ZONA, cuando, porLat } from './siembra';

/* ========== CLIMA ========== */
/** Lluvia y evapotranspiración diarias en décimas de mm, desde el 1 de enero de `ano`. */
export interface Clima { n: string; lat: number; ano: number; ll: number[]; et: number[]; hel: number[]; /** temperatura media por mes; falta en lo guardado antes de tenerla */ tm?: number[] }
/** Mes (0 a 11) de cada día de la serie. */
export const mesDe = (ano: number, i: number) => new Date(Date.UTC(ano, 0, 1 + i)).getUTCMonth();
const LL = [100, 75, 169, 298, 324, 547, 370, 380, 330, 186, 171, 94], ET = [149, 126, 90, 52, 37, 25, 30, 41, 57, 90, 110, 143], DM = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
/** Sin datos bajados: el reparto por mes de Pucón, llevado a los mm al año que se escriban, con lluvia cada tres días. */
export function supuesto(mm: number, lat = -39.3): Clima {
  const ll: number[] = [], et: number[] = [], T = suma(LL, x => x), g = (i: number) => lat < 0 ? i : (i + 6) % 12; for (let m = 0; m < 12; m++) for (let d = 0; d < DM[m]; d++) { const k = Math.floor((DM[m] + 2) / 3); ll.push(d % 3 ? 0 : LL[g(m)] * mm / T / k * 10); et.push(ET[g(m)] / DM[m] * 10) }
  return { n: '', lat, ano: 2023, ll, et, hel: [0, 0, 0, 0, 2, 2, 4, 3, 1, 0, 0, 0].map((_, i, a) => a[g(i)]) };
}
export function porMes(c: Clima) { const ll = Array(12).fill(0), et = Array(12).fill(0), n = Math.max(1, c.ll.length / 365.25); c.ll.forEach((p, i) => { const m = mesDe(c.ano, i); ll[m] += p / 10 / n; et[m] += c.et[i] / 10 / n }); return { ll: ll as number[], et: et as number[], ano: suma(ll, x => x) as number } }

/* ========== ESTADO ========== */
export interface Est {
  casa: string; man: number[]; lugar: string; /** zona de siembra si no se baja el clima */ zona: string; mm: number; clima: Clima | null; hace: Record<Mod, boolean>;
  pers: number; aTecho: number; techo: string; est: number; lcasa: number;
  pct: number; cul: string[]; ancho: number; largo: number; frut: number; cub: string; nieve: number; viento: number;
  gal: number; m2g: number; par: string; lena: number; mer: number;
}
export type Mod = 'llu' | 'hue' | 'inv' | 'gal' | 'com' | 'fru' | 'len';
export const MOD: Record<Mod, string> = { llu: 'Juntar agua de lluvia', hue: 'Huerta', inv: 'Invernadero', gal: 'Gallinero', com: 'Compostera', fru: 'Frutales', len: 'Leñera' };
export const DEF: Est = { casa: '', man: [8, 6, 2.5], lugar: '', zona: 'pucon', mm: 2000, clima: null, hace: { llu: true, hue: true, inv: true, gal: true, com: true, fru: true, len: true }, pers: 2, aTecho: 0, techo: '', est: 0, lcasa: 0, pct: 50, cul: ['papa', 'lechuga', 'acelga', 'zanahoria', 'cebolla', 'ajo', 'haba', 'arveja', 'poroto', 'repollo', 'betarraga', 'zapallo', 'zapallito', 'tomate', 'pepino'], ancho: 1.2, largo: 5, frut: 4, cub: 'poli', nieve: .5, viento: .7, gal: 6, m2g: 4, par: 'madera', lena: 0, mer: 10 };
export const LIM: Record<string, [number, number]> = { mm: [10, 6000], pers: [1, 20], aTecho: [0, 1000], est: [0, 100000], lcasa: [0, 200], pct: [5, 100], ancho: [.6, 1.5], largo: [1, 20], frut: [0, 200], nieve: [0, 8], viento: [.2, 3], gal: [1, 100], m2g: [1, 30], lena: [0, 60], mer: [0, 30] };
/** Parte de la lluvia que llega al estanque. FAO: techos 0,75 a 0,95, plástico 0,90, teja 0,75. Paja: supuesto. */
export const TECHO: Record<string, { n: string; c: number }> = { liso: { n: 'Metal o lona', c: .9 }, teja: { n: 'Teja asfáltica o tejuela', c: .75 }, paja: { n: 'Paja', c: .5 } };
/** Litros por m² que se botan en cada lluvia: lavan el techo. */
export const PRIMERAS = 1;
export const ESTANQUES = [500, 1000, 2000, 3400, 5400, 10000, 15000, 20000, 30000];

/* ========== LLUVIA ========== */
/** Reserva de agua útil en el suelo del bancal (mm) y rendimiento del riego por goteo. */
const SUELO = 30, GOTEO = .85;
export interface Sim { cub: number; seco: number; cap: number[]; uso: number[]; sobra: number; total: number }
/** Estanque de `V` litros día por día. `fijo`: L al día de animales y casa. `riego`: m² al aire libre; `bajo`: m² bajo techo. */
export function simula(c: Clima, A: number, C: number, V: number, fijo: number, riego: number, bajo: number): Sim {
  let t = V, s = SUELO, ped = 0, dio = 0, seco = 0, sobra = 0; const n = Math.max(1, c.ll.length / 365.25), cap = Array(12).fill(0), uso = Array(12).fill(0);
  c.ll.forEach((x, i) => {
    const p = x / 10, e = c.et[i] / 10, m = mesDe(c.ano, i), ent = Math.max(0, p - PRIMERAS) * A * C; cap[m] += ent / n; s = Math.min(SUELO, s + p) - e; const falta = Math.max(0, -s); s = Math.max(0, s);
    const d = fijo + (falta * riego + e * bajo) / GOTEO, u = Math.min(t + ent, d); t = t + ent - u; if (t > V) { sobra += (t - V) / n; t = V } ped += d; dio += u; uso[m] += d / n; if (d - u > .02 * d + .01) seco++;
  });
  return { cub: ped ? dio / ped : 1, seco: seco / n, cap, uso, sobra, total: suma(cap, x => x) };
}
/** El más chico que cubre 95 %, o el último antes de que agrandarlo deje de servir. */
export function recomienda(g: (V: number) => number) { const c = ESTANQUES.map(g); for (let i = 0; i < c.length; i++) if (c[i] >= .95 || i == c.length - 1 || c[c.length - 1] - c[i] < .03) return ESTANQUES[i]; return ESTANQUES[0] }

/* ========== HUERTA ========== */
/** kg por m² y por temporada, kg por persona al año. Los meses salen de `siembra.ts`. */
export interface Cultivo { n: string; r: number; k: number; inv?: boolean }
export const CUL: Record<string, Cultivo> = {
  papa: { n: 'Papa', r: 2.5, k: 50 }, lechuga: { n: 'Lechuga', r: 2.5, k: 6 }, acelga: { n: 'Acelga', r: 4, k: 8 }, zanahoria: { n: 'Zanahoria', r: 3, k: 9 },
  cebolla: { n: 'Cebolla', r: 3, k: 12 }, ajo: { n: 'Ajo', r: .8, k: 1 }, haba: { n: 'Haba', r: 1.2, k: 4 }, arveja: { n: 'Arveja', r: .8, k: 3 },
  poroto: { n: 'Poroto verde', r: 1.2, k: 5 }, repollo: { n: 'Repollo y kale', r: 4, k: 6 }, betarraga: { n: 'Betarraga', r: 3, k: 4 }, zapallo: { n: 'Zapallo de guarda', r: 2, k: 10 }, zapallito: { n: 'Zapallo italiano', r: 4, k: 6 },
  frutilla: { n: 'Frutilla', r: 1.5, k: 4 }, tomate: { n: 'Tomate', r: 6, k: 18, inv: true }, pimenton: { n: 'Pimentón', r: 3, k: 3, inv: true }, pepino: { n: 'Pepino', r: 5, k: 3, inv: true }
};
/** Clima para la siembra: el que se bajó, o el de la zona elegida. */
export const lugarDe = (S: Est): Lugar => S.clima?.tm ? { lat: S.clima.lat, tm: S.clima.tm, hel: S.clima.hel } : S.clima ? porLat(S.clima.lat) : ZONA[S.zona] ?? ZONA.pucon;

/* ========== INVERNADERO ========== */
/** Dos aguas a 35° de 3 m de ancho. Elige pie derecho y cabio 2x4 o 2x6 y la separación según nieve y viento. */
export const INV = { w: 3, hm: 1.8, pend: 35 };
export function invernadero(area: number, nieve: number, viento: number) {
  const l = Math.max(2, Math.ceil(area * 1.5 / INV.w * 2) / 2), R = Math.PI / 180, cos = Math.cos(INV.pend * R), lc = INV.w / 2 / cos, mu = (60 - INV.pend) / 30, H = INV.hm + INV.w / 2 * Math.tan(INV.pend * R);
  const usa = (s: string, sep: number) => { const b = STD.cl.b / 1000, h = STD.cl.h[s] / 1000, w = b * h * h / 6 * 7 * 1.15 * 1000, q = nieve * mu * cos * cos + .1, cab = q * sep * lc ** 2 / 8, pie = viento * .8 * sep * INV.hm ** 2 / 2; return { cab: cab / w, pie: pie / w } };
  let s = '2x4', sep = 1, u = usa(s, sep), ok = false; busca: for (const x of ['2x4', '2x6']) for (const y of [1, .8, .6, .5]) { const v = usa(x, y); s = x; sep = y; u = v; if (Math.max(v.cab, v.pie) <= 1) { ok = true; break busca } }
  const n = Math.ceil(l / sep - 1e-6) + 1, par = l / (n - 1), F = viento * par * INV.w / 2, vHoyo = Math.max(.02, F / .9 / (24)); // el concreto de cada poste compensa el levantamiento
  return { l, w: INV.w, H, lc, s, sep: par, n, u, ok, vHoyo, cubre: 2 * (lc + .1) * l + 2 * INV.hm * l + 2 * INV.w * (INV.hm + H) / 2 };
}

/* ========== TODO JUNTO ========== */
export interface Casa { n: string; aTecho: number; techo: string; lena: number }
/** Gallinas: 100 g de alimento, 0,25 L de agua y 0,6 huevos al día (INTA). */
export const GAL = { come: .1, bebe: .25, pone: .6, dorm: 4, percha: .25, nido: 4 };
/** Compost: residuos de cocina por persona (kg/día) y densidad suelta (kg/L), supuestos. Mitad verde y mitad café, 6 meses (Ministerio del Medio Ambiente). */
export const COM = { cocina: .35, dens: .5, baja: .5, queda: .35 };
export function calcula(S: Est, K: Casa) {
  const c = S.clima ?? supuesto(S.mm), M = porMes(c), h = S.hace, A = S.aTecho || K.aTecho, C = TECHO[S.techo || K.techo] ?? TECHO.liso;
  const L = lugarDe(S), elige = Object.entries(CUL).filter(([k, x]) => S.cul.includes(k) && (x.inv ? h.inv : h.hue)).map(([k, x]) => ({ id: k, ...x, m2: S.pers * x.k * S.pct / 100 / x.r, kg: S.pers * x.k * S.pct / 100 }));
  const sie = cuando(elige, L), cul = elige.filter((_, i) => sie[i].s.includes(true)); // lo que no madura aquí no ocupa terreno
  const aHue = suma(cul.filter(x => !x.inv), x => x.m2), aInv = suma(cul.filter(x => x.inv), x => x.m2), nB = aHue ? Math.ceil(aHue / S.ancho / S.largo - 1e-6) : 0, fil = Math.max(1, Math.round(Math.sqrt(nB * (S.largo + .6) / (S.ancho + .4)))), col = Math.ceil(nB / fil);
  const hue = { n: nB, fil, col, area: nB * S.ancho * S.largo, w: fil * (S.ancho + .4) + .4, l: col * (S.largo + .6) + .6 }, inv = aInv ? invernadero(aInv, S.nieve, S.viento) : null;
  const ng = h.gal ? S.gal : 0, nf = h.fru ? S.frut : 0, fijo = ng * GAL.bebe + S.lcasa * S.pers, riego = (h.hue ? aHue : 0) + nf * 3, bajo = aInv, sim = (V: number) => simula(c, A, C.c, V, fijo, riego, bajo), rec = recomienda(V => sim(V).cub), V = S.est || rec, llu = { A, C: C.c, V, rec, ...sim(V), fijo, riego, bajo, tabla: ESTANQUES.map(v => ({ v, cub: sim(v).cub })), primer: A * PRIMERAS, d: V <= 1000 ? 1.1 : V <= 3400 ? 1.6 : V <= 10000 ? 2.3 : 3 };
  const gw = ng > 10 ? 2 : 1.5, gl = Math.max(1.2, Math.ceil(ng / GAL.dorm / gw * 10 - 1e-6) / 10), cw = Math.max(gl, 3), cl = Math.max(2, Math.ceil(ng * S.m2g / cw * 2) / 2), gal = ng ? { n: ng, w: gw, l: gl, cw, cl, patio: cw * cl, malla: 2 * cl + 2 * cw - gl, percha: Math.max(gl, ng * GAL.percha), nidos: Math.ceil(ng / GAL.nido), huevos: ng * GAL.pone * 7, come: ng * GAL.come * 30 } : null;
  const verde = S.pers * COM.cocina + ng * .1 + (h.hue ? aHue : 0) * 1.5 / 365, dia = verde / COM.dens * 2, vol = dia * 90 * COM.baja, lado = [.8, 1, 1.2, 1.5].find(x => x ** 3 * 2 / 3 * 1000 >= vol) ?? 1.5, nC = 2 * Math.ceil(vol / (lado ** 3 * 2 / 3 * 1000) - 1e-9), da = dia * 365 * COM.queda * .6, com = h.com ? { verde, lado, n: nC, kg: da, m2: da / 3, cafe: verde / COM.dens * 7 } : null;
  const m3 = S.lena || K.lena, len = h.len && m3 > 0 ? { m3, l: Math.max(1.2, Math.ceil(m3 / 1.8 / .8 * 10 - 1e-6) / 10), p: .8, h: 1.8 } : null;
  return { L, sie, c, M, cul, hue, aHue, inv, aInv, llu, gal, com, nf, len, K };
}
export type Res = ReturnType<typeof calcula>;
/** Medidas para ponerlos en «Mi terreno» (m). */
export type Tam = Partial<Record<'hue' | 'inv' | 'gal' | 'com' | 'est' | 'len', [number, number]>>;
export const tam = (S: Est, R: Res): Tam => ({ ...(R.hue.n ? { hue: [R.hue.w, R.hue.l] } : {}), ...(R.inv ? { inv: [R.inv.w, R.inv.l] } : {}), ...(R.gal ? { gal: [R.gal.cw, R.gal.cl + R.gal.w] } : {}), ...(R.com ? { com: [R.com.lado * R.com.n, R.com.lado] } : {}), ...(S.hace.llu ? { est: [R.llu.d, R.llu.d] } : {}), ...(R.len ? { len: [R.len.l, R.len.p] } : {}) }) as Tam;
export function avisos(S: Est, R: Res): string[] {
  const o: string[] = []; if (S.hace.llu && !S.clima) o.push('La lluvia es un supuesto. Pon tu lugar en Mi terreno para usar la tuya.'); { const no = R.sie.filter(x => !x.s.includes(true)); if (no.length) o.push(`En tu zona no se da${no.length > 1 ? 'n' : ''} ${no.map(x => x.n.toLowerCase()).join(', ')}. No ocupa${no.length > 1 ? 'n' : ''} terreno en el cálculo.`) } if (S.hace.llu && !R.llu.A) o.push('Falta la superficie del techo que junta agua.'); if (S.hace.llu && R.llu.A && R.llu.cub < .8) o.push(`El estanque cubre ${f(R.llu.cub * 100, 0)} % del agua que piden. Suma otro techo, riega menos o cuenta con el pozo.`);
  if (S.hace.llu && S.lcasa > 0) o.push('El agua de techo sirve para inodoro, lavado y riego. Para beber hay que filtrarla y desinfectarla.'); if (R.inv && !R.inv.ok) o.push('Con esa nieve o viento el invernadero no resiste ni con 2x6 cada 50 cm. Hazlo más angosto o bota la nieve.'); if (R.gal && S.m2g < 2) o.push('Con menos de 2 m² por gallina el patio queda pelado. Divídelo en dos y ve rotando.'); if (R.com && R.gal && R.com.kg > 0 && R.gal.n > 20) o.push('Con tantas gallinas, composta el guano aparte y déjalo madurar seis meses.');
  return o;
}
const ENT = /^(un|kg|rollos|sacos|planchas)$/;
export function materiales(S: Est, R: Res): Grupo[] {
  const g: Grupo[] = [], k = 1 + S.mer / 100, G2 = (t: string) => { const i: Item[] = []; g.push({ t, i }); const p = t.slice(0, 3).toLowerCase(); return (id: string, nom: string, c: number, u: string, det = '') => { if (c > 1e-9) i.push({ id: `${p}-${id}`, nom, c: ENT.test(u) ? Math.ceil(c - 1e-6) : Math.ceil(c * 10 - 1e-6) / 10, u, det }) } };
  if (S.hace.llu && R.llu.A) { const L = R.llu, a = G2('Agua de lluvia'), nb = Math.max(1, Math.ceil(L.A / 50)); a('est', `Estanque de ${fp(L.V)} L`, 1, 'un', 'Cerrado y opaco, para que no crezcan algas'); a('can', 'Canaleta', 2 * Math.sqrt(L.A * 1.3) * k, 'm', 'Con 0,5 % de caída. Descuenta la que ya tengas'); a('baj', 'Tubo PVC de 75 mm para bajadas', nb * 4 * k, 'm', `${nb} ${nb == 1 ? 'bajada' : 'bajadas'}`); a('fil', 'Malla contra hojas en cada bajada', nb, 'un'); a('pri', `Bidón de ${fp(Math.ceil(L.primer / 20) * 20)} L para las primeras aguas`, 1, 'un', '1 L por m² de techo. Se vacía solo por un agujero de 4 mm'); a('rip', 'Ripio compactado bajo el estanque', L.d ** 2 * 1.3 * .15, 'm³'); a('lla', 'Llave de bola y conexión de 25 mm', 2, 'un'); a('reb', 'Tubo PVC de 75 mm para el rebalse', 6, 'm', 'Lejos de la fundación') }
  if (R.hue.n) { const a = G2('Huerta'), H = R.hue; a('tab', 'Tabla de 25 × 150 mm para bancales', H.n * 2 * (S.ancho + S.largo) * k, 'm', `${H.n} bancales de ${f(S.ancho)} × ${f(S.largo)} m. Sin impregnar con cobre`); a('est', 'Estaca de 2x2 de 50 cm', H.n * 2 * (Math.ceil(S.largo / 1.5) + 1), 'un'); a('com', 'Compost o guano maduro', H.area * 3, 'kg', '3 kg por m² al año, entre los 2 y 5 que da la FAO'); a('got', 'Cinta de goteo con gotero cada 20 cm', H.n * S.largo * Math.round(S.ancho / .4) * k, 'm', 'Una línea cada 40 cm'); a('man', 'Manguera de 16 mm', H.fil * (S.ancho + .4) * H.col + 10, 'm'); a('mal', 'Malla de 1 m de alto contra gallinas y conejos', 2 * (H.w + H.l) * k, 'm') }
  if (R.inv) { const a = G2('Invernadero'), I = R.inv, sep = f(I.sep); a('pie', `Pie derecho ${I.s} impregnado de 2,50 m`, 2 * I.n, 'un', `Cada ${sep} m, enterrado 70 cm`); a('cab', `Cabio ${I.s} de ${f(Math.ceil((I.lc + .15) * 10) / 10, 1)} m`, 2 * I.n, 'un'); a('sol', `Madera 2x4 para soleras, cumbrera y tirantes`, (3 * I.l + I.n / 2 * I.w + 2 * I.w) * k, 'm'); a('fre', 'Madera 2x4 para frentes, puerta y ventanas', 16 * k, 'm'); S.cub == 'poli' ? a('pol', 'Polietileno de 200 micrones con filtro UV', I.cubre * 1.15, 'm²', 'Dura cerca de tres años') : a('pol', 'Policarbonato alveolar de 6 mm', I.cubre * k, 'm²'); a('lis', S.cub == 'poli' ? 'Listón de 1x2 para sujetar el plástico' : 'Perfil y tornillos con golilla para policarbonato', I.n * 2 * (I.lc + INV.hm) * k, 'm'); a('hor', 'Hormigón para los postes', 2 * I.n * I.vHoyo, 'm³', 'Contra el levantamiento del viento'); a('gra', 'Conector metálico de cabio', 4 * I.n, 'un'); a('got', 'Cinta de goteo con gotero cada 20 cm', R.aInv / .4 * k, 'm') }
  if (R.gal) { const a = G2('Gallinero'), g = R.gal, pm = 2 * (g.w + g.l) * 1.9; a('mad', 'Madera 2x3 para la caseta', (4 * 2.3 + 4 * (g.w + g.l) + Math.ceil(2 * (g.w + g.l) / .6) * 1.8 + Math.ceil(g.l / .6 + 1) * (g.w + .5)) * k, 'm', `Caseta de ${f(g.w)} × ${f(g.l)} m, 40 cm sobre el suelo`); S.par == 'quila' ? (a('par', 'Vara de quila o colihue de 25 mm', pm / .025 * k, 'm', 'Paradas y juntas'), a('pap', 'Fieltro asfáltico bajo las varas', pm * 1.1, 'm²', 'Corta el viento')) : a('par', 'Tabla de 19 mm para muros', pm * k, 'm²'); a('pis', 'Tablero de piso de 15 mm', g.w * g.l * k, 'm²'); a('tec', 'Plancha de zinc para techo', (g.w + .5) * (g.l + .4) * k, 'm²'); a('nid', 'Nido de 35 × 35 × 35 cm', g.nidos, 'un', 'Uno cada 4 gallinas, más bajo que las perchas'); a('per', 'Percha redondeada de 40 mm', g.percha, 'm', '25 cm por gallina, a 60 cm del piso'); a('mal', 'Malla hexagonal galvanizada de 25 mm, de 2,10 m de alto', g.malla * 1.05, 'm', '1,80 m a la vista y 30 cm enterrada contra zorros y perros'); a('pos', 'Poste impregnado de 2,50 m', Math.ceil(g.malla / 2) + 2, 'un', 'Cada 2 m'); a('tap', 'Malla para tapar el patio', g.patio * 1.05, 'm²', 'Contra peucos y visones'); a('pue', 'Bisagras y cierre a prueba de zorros', 2, 'juegos'); a('com', 'Comedero y bebedero', Math.ceil(g.n / 10), 'juegos', 'Colgados a la altura del lomo'); a('vir', 'Viruta seca para la cama', g.w * g.l * .15, 'm³', '15 cm. Repón lo húmedo'); a('gal', 'Gallina ponedora', g.n, 'un') }
  if (R.com) { const a = G2('Compostera'), c = R.com; a('tab', 'Tabla de 25 × 100 mm', (3 * c.n + 1) * c.lado * Math.ceil(c.lado / .12) * k, 'm', `${c.n} cajones de ${f(c.lado, 1)} m por lado, con 2 cm entre tablas`); a('pos', 'Poste de 2x2 para las esquinas', (2 * c.n + 2) * (c.lado + .3), 'm'); a('mal', 'Malla fina de alambre de 10 mm bajo los cajones', c.n * c.lado ** 2 * 1.2, 'm²', 'Contra ratones'); a('tap', 'Tapa de zinc o tablero', c.n * c.lado ** 2 * k, 'm²') }
  if (R.nf) { const a = G2('Frutales'); a('arb', 'Frutal injertado', R.nf, 'un', 'Mezcla manzano, ciruelo, cerezo y guindo; lleva dos variedades de cada uno'); a('tut', 'Tutor de 2 m', R.nf, 'un'); a('com', 'Compost o guano maduro', R.nf * 10, 'kg', '10 kg por hoyo'); a('mal', 'Malla para proteger el tronco', R.nf, 'un', 'Contra liebres') }
  if (R.len) { const a = G2('Leñera'), l = R.len, n = Math.ceil(l.l / 1.5 - 1e-6) + 1; a('pos', 'Poste impregnado de 4 pulgadas y 2,50 m', 2 * n, 'un', `Para ${f(l.m3, 1)} m³: ${f(l.l)} m de largo, ${f(l.p)} de fondo y ${f(l.h)} de alto`); a('vig', 'Madera 2x4', (4 * l.l + 2 * n * (l.p + .6)) * k, 'm'); a('tec', 'Plancha de zinc para techo', (l.l + .4) * (l.p + .7) * k, 'm²'); a('pal', 'Pallet o tarima para el piso', l.l * l.p / 1.2, 'un', 'La leña no toca el suelo'); a('tor', 'Tornillo de 6 × 90 mm', 8 * n, 'un') }
  return g.filter(x => x.i.length);
}
