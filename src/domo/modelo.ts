import { clon, f, fp, suma } from '../comun/util';
import { compraInt } from '../comun/interior';
import { Otro, Palo0, conPropias, propias } from '../comun/tengo';
import { Compra, PLANCHA, Trozo, planchasTri, repartir, tramos } from '../comun/cortes';
import { CONC, G, Pilote, admisible, pilote } from '../comun/suelo';
import { FUNDA, KW, Lateral, anillo, apoyos, avisosLat, coef, corteTablero, lineas, uLat } from '../comun/lateral';
import { Fijas, corte as enCorte, cuantos, doble, fijas, revFijas } from '../comun/fijaciones';
import { rectangulo, uViga } from '../comun/viga';
import { matPilotes } from '../comun/fundacion';
import { Ladera, apoyosLadera, avisosLadera, corta, ladera, pandeoPoste, paraMateriales } from '../comun/ladera';
import { Reparto, ajustaDis, compraTab, kgTab, piezasTab, reparte } from '../comun/redonda';
import type { Grupo } from '../comun/precios';
import { CORTES, Malla, V3, malla, punto, seccion } from './geometria';
import { Seccion, resuelve, usoBarra } from './estructura';

/* ========== DATOS ========== */
export const STD: Record<string, { n: string; b: number; h: Record<string, number> }> = {
  cl: { n: 'Chile, cepillada seca', b: 41, h: { '2x4': 90, '2x6': 138, '2x8': 185, '2x10': 230 } },
  na: { n: 'Norteamérica', b: 38, h: { '2x4': 89, '2x6': 140, '2x8': 184, '2x10': 235 } },
  eu: { n: 'Europa', b: 45, h: { '2x4': 95, '2x6': 145, '2x8': 195, '2x10': 220 } }
};
export const SECS = ['2x4', '2x6', '2x8', '2x10'], ESP_PISO = .018, SOBRE = .025; // SOBRE: del agujero al extremo del tubo
export const TUBOS = ([[25.4, 1.5], [31.8, 1.5], [38.1, 1.5], [38.1, 2], [50.8, 2], [50.8, 3], [63.5, 3], [76.2, 3]] as const).map(([d, e]) => ({ k: `T${d}-${e}`, n: `Ø ${d.toLocaleString('es')} × ${e.toLocaleString('es')} mm`, d, e, kg: Math.PI * (d - e) * e * .00785 }));
export const esT = (k: string) => k[0] == 'T', TB = (k: string) => TUBOS.find(t => t.k == k)!;
export const NOM = (k: string) => esT(k) ? `tubo ${TB(k).n}` : k;
export const CUB: Record<string, { n: string; rig: boolean; kg: number }> = {
  membrana: { n: 'Membrana de PVC', rig: false, kg: 1 }, poli: { n: 'Policarbonato', rig: true, kg: 2 },
  teja: { n: 'Teja asfáltica sobre tablero', rig: true, kg: 19.5 }, tejuela: { n: 'Tejuela de madera sobre tablero', rig: true, kg: 25.5 }
};
export const AISL: Record<string, { n: string; l: number; d: number }> = {
  no: { n: 'Sin aislamiento', l: 0, d: 0 }, reflec: { n: 'Manta térmica reflectiva', l: 0, d: 0 }, lana: { n: 'Lana mineral', l: .042, d: 14 }, pur: { n: 'Poliuretano proyectado', l: .028, d: 35 }
};
export const FUND: Record<string, string> = { plat: 'Plataforma de madera sobre pilotes', losa: 'Losa de concreto', dados: 'Dado de concreto en cada nodo, sin piso' };
export interface Vent { a: number; p: number } // azimut y ángulo desde la cima del centro del triángulo
export interface Estado {
  nombre: string; cotas: boolean; cotasPl: boolean; D: number; V: number; K: number; muro: number;
  pw: number; ph: number; vent: Vent[]; vidrio: string; dist: string; Dz: number; wb: number;
  sec: string; std: string; hub: number; perno: number; secMuro: string; disp: Record<string, number[]>;
 /** lo que ya se tiene */ stock: Palo0[]; otros: Otro[];
  cub: string; ais: string; eAis: number; forro: number;
  fund: string; borde: number; secPiso: string; sepPiso: number; secMae: string; sepMae: number; sepPil: number; tipoPil: string; dPil: number; base: number; hPil: number; ePil: number; desn: number; bajaA: string; eLosa: number; conc: string;
  suelo: string; qSuelo: number; viento: number; nieve: number; zsis: string; tsis: string; arr: string; clav: string; qPiso: number;
  Fy: number; E: number; fb: number; fc: number; merma: number; hm: number; paq: number; caja: number; rollo: number; dT: number;
}
export const DEF: Estado = {
  nombre: 'Mi domo', cotas: true, cotasPl: true, D: 6, V: 3, K: 5, muro: 0,
  pw: .9, ph: 2.05, vent: [], vidrio: 'pvc', dist: 'libre', Dz: 2.6, wb: 2,
  sec: 'T38.1-1.5', std: 'cl', hub: .04, perno: 12, secMuro: '2x4', disp: { '2x4': [3.2], '2x6': [3.2], '2x8': [3.2], '2x10': [3.2], T: [6] },
  stock: [], otros: [], cub: 'membrana', ais: 'reflec', eAis: .09, forro: 1,
  fund: 'plat', borde: .4, secPiso: '2x6', sepPiso: .6, secMae: '2x8', sepMae: 1.8, sepPil: 1.6, tipoPil: 'concreto', dPil: .25, base: .6, hPil: .4, ePil: .6, desn: 0, bajaA: 'P', eLosa: .1, conc: 'obra',
  suelo: 'nose', qSuelo: 0, viento: .7, nieve: .5, zsis: '3', tsis: 'E', arr: 'si', clav: '150', qPiso: 2.5,
  Fy: 230, E: 8000, fb: 7, fc: 6.5, merma: 10, hm: 1.9, paq: 10, caja: 3, rollo: 30, dT: 18
};
// abanico de ventanas: filas (ángulo desde la cima) y azimuts en grados, con -90 al frente
const W = (...a: [number, number][]): Vent[] => a.map(([z, p]) => ({ a: z * Math.PI / 180, p: p * Math.PI / 180 }));
const CIMA = W([18, 13], [90, 13], [162, 13], [234, 13], [306, 13]);
export const MODELOS: { id: string; n: string; d: string; s: Partial<Estado> }[] = [
  { id: 'glamping', n: 'Glamping', d: 'Tubo y membrana', s: { D: 6, V: 3, K: 5, muro: 0, sec: 'T38.1-1.5', cub: 'membrana', ais: 'reflec', fund: 'plat', borde: .4, vent: [...CIMA, ...W([-130, 65], [-120, 75], [-140, 75], [-60, 65], [-50, 75], [-40, 65])] } },
  { id: 'refugio', n: 'Refugio', d: 'Madera y teja', s: { D: 5, V: 2, K: 3, muro: .9, sec: '2x4', cub: 'teja', ais: 'lana', eAis: .07, fund: 'plat', borde: .3, vidrio: 'dvh', vent: W([18, 21], [162, 21], [0, 65], [180, 65]) } },
  { id: 'casa', n: 'Casa', d: 'Madera, con muro', s: { D: 8, V: 3, K: 4, muro: 1.2, sec: '2x6', cub: 'teja', ais: 'lana', eAis: .1, fund: 'plat', borde: .3, vidrio: 'dvh', secMuro: '2x6', pw: 1, ph: 2.1, vent: [...CIMA, ...W([-150, 65], [-30, 65], [90, 65], [60, 65])] } },
  { id: 'dorm', n: 'Con dormitorio', d: 'Baño y dormitorio al fondo', s: { D: 8, V: 3, K: 4, muro: 1.2, sec: '2x6', cub: 'teja', ais: 'lana', eAis: .1, fund: 'plat', borde: .3, vidrio: 'dvh', secMuro: '2x6', pw: 1, ph: 2.1, dist: 'dorm', Dz: 3, wb: 2.8, vent: [...CIMA, ...W([-150, 65], [-30, 65], [90, 65], [60, 65])] } },
  { id: 'invernadero', n: 'Invernadero', d: 'Policarbonato', s: { D: 5, V: 2, K: 3, muro: 0, sec: 'T31.8-1.5', cub: 'poli', ais: 'no', forro: 0, fund: 'dados', base: .55, qPiso: 2, vent: [] } },
  { id: 'eventos', n: 'Eventos', d: 'Gran espacio', s: { D: 12, V: 4, K: 6, muro: 0, sec: 'T50.8-2', cub: 'membrana', ais: 'reflec', fund: 'losa', borde: .3, pw: 1.8, ph: 2.2, vent: CIMA } }
];
export const completa = (x: Partial<Estado>): Estado => ({ ...clon(DEF), ...x, vent: x.vent ?? [], stock: x.stock ?? [], otros: x.otros ?? [], disp: { ...clon(DEF.disp), ...x.disp } });
export const largos = (S: Estado, k: string) => { const a = [...(S.disp[esT(k) ? 'T' : k] ?? [])].sort((x, y) => x - y); return a.length ? a : esT(k) ? [6] : [3.2] };
export const seccionDe = (S: Estado): Seccion => {
  if (esT(S.sec)) { const t = TB(S.sec); return { tubo: true, d: t.d, e: t.e, b: 0, h: 0, Fy: S.Fy, E: 200000, fb: 0, fc: 0, arriostra: false } }
  const s = STD[S.std]; return { tubo: false, d: 0, e: 0, b: s.b, h: s.h[S.sec], Fy: 0, E: S.E, fb: S.fb, fc: S.fc, arriostra: CUB[S.cub].rig };
};
/** Cara de la malla más cercana a la dirección guardada: así las ventanas sobreviven a un cambio de tamaño o frecuencia. */
export function caraDe(m: Malla, v: Vent): number {
  const d: V3 = [Math.sin(v.p) * Math.cos(v.a), Math.sin(v.p) * Math.sin(v.a), Math.cos(v.p)]; let k = 0, mx = -2;
  m.caras.forEach((c, i) => { const u: V3 = [c.c[0], c.c[1], c.c[2] - m.zc], x = punto(u, d) / Math.hypot(...u); if (x > mx) { mx = x; k = i } }); return k;
}
export const dirDe = (m: Malla, i: number): Vent => { const c = m.caras[i].c, z = c[2] - m.zc; return { a: Math.atan2(c[1], c[0]), p: Math.acos(z / Math.hypot(c[0], c[1], z)) } };

/* ========== CÁLCULO ========== */
export interface Pieza { s: string; nom: string; n: number; l: number; corte: string; paso?: number; alt?: boolean }
export interface Rev { nom: string; u: number; det: string }
export interface Aviso { n: 'error' | 'aviso'; t: string }
export interface Plat { r: number; ym: number[]; cm: number[]; pil: [number, number][]; xv: number[]; cv: number[]; luzM: number; luzP: number; nBorde: number }
export interface Modelo {
  dis: Reparto;
  lat: Lateral; fij: Fijas; lad: Ladera | null;
  g: Malla; av: Aviso[]; vent: Set<number>; aVent: number; aPuerta: number; aCub: number; aMuro: number; aUtil: number; aPiso: number; vol: number; H: number;
  prof: number; cortadas: number; corte: number[]; piezas: Pieza[]; compra: Record<string, Compra>;
  uso: number[]; N: number[]; caso: string[]; uMax: number; kMax: number; uPerno: number; rev: Rev[]; reac: { baja: number; sube: number; lado: number };
  V: number; levNeto: number; empuje: number; pesos: [string, number][]; casa: number; plat: Plat | null; pil: Pilote | null; dado: { h: number; kg: number } | null; losa: { area: number; per: number; vol: number; an: number; al: number } | null;
  napoyo: number; carga: number; presion: number; qAdm: number; uSuelo: number | null; levPil: number; kgBarras: number; calor: { ug: number; w: number; partes: [string, number][] };
}
export const CASOS = ['peso propio y nieve', 'nieve en un solo lado', 'viento', 'viento que levanta', 'viento y nieve', 'sismo'];

function plataforma(S: Estado): Plat {
  const r = S.D / 2 + S.borde, q = r - .25, n = Math.ceil(2 * q / S.sepMae - 1e-6) + 1, luzM = 2 * q / (n - 1), cu = (y: number) => 2 * Math.sqrt(Math.max(0, r * r - y * y));
  const ym = Array.from({ length: n }, (_, i) => -q + i * luzM), cm = ym.map(cu), pil: [number, number][] = []; let luzP = 0;
  ym.forEach((y, i) => { const a = cm[i] / 2 - .15, k = Math.max(2, Math.ceil(2 * a / S.sepPil - 1e-6) + 1); luzP = Math.max(luzP, 2 * a / (k - 1)); for (let j = 0; j < k; j++)pil.push([-a + 2 * a * j / (k - 1), y]) });
  const nv = Math.ceil((2 * r - .1) / S.sepPiso - 1e-6) + 1, xv = Array.from({ length: nv }, (_, i) => -r + .05 + (2 * r - .1) * i / (nv - 1));
  return { r, ym, cm, pil, xv, cv: xv.map(cu), luzM, luzP, nBorde: pil.filter(p => Math.hypot(...p) > r - S.sepMae * .6).length };
}

/** Alto libre bajo la cúpula en un punto: la cara más baja que lo cubre. */
export const altoEn = (g: Malla) => { const c = g.caras.filter(c => c.n[2] > .02).map(k => { const a = -k.n[0] / k.n[2], b = -k.n[1] / k.n[2]; return [a, b, k.c[2] - a * k.c[0] - b * k.c[1]] }); return (x: number, y: number) => { let z = Infinity; for (const p of c) { const h = p[0] * x + p[1] * y + p[2]; if (h < z) z = h } return z } };
/** Alto de los tabiques del domo donde la cúpula lo deja. */
export const HTAB = 2.2;
const divide = (S: Pick<Estado, 'fund' | 'dist' | 'Dz' | 'wb'>, g: Malla) => reparte(S.fund == 'dados' ? { ...S, dist: 'libre' } : S, g.apotema - .06, altoEn(g), Math.min(HTAB, g.H - .1));

export function modelo(S: Estado): Modelo {
  const av: Aviso[] = [], error = (t: string) => av.push({ n: 'error', t }), aviso = (t: string) => av.push({ n: 'aviso', t });
  const g = malla(S.V, S.K, S.D, S.muro, S.pw, S.ph), st = STD[S.std], b = st.b / 1000, h = (k: string) => st.h[k] / 1000, rig = CUB[S.cub].rig, tubo = esT(S.sec), con = S.fund != 'dados';
  const vent = new Set(S.vent.map(v => caraDe(g, v)).filter(i => !g.caras[i].puerta)), aVent = suma([...vent], i => g.caras[i].area);
  // puerta: cuánto se mete la curva del domo a la altura del dintel
  let prof = 0; const yB = g.apotema;
  if (S.ph > S.muro) { const dz = S.ph - g.zc, rr = g.R * g.R - dz * dz - S.pw * S.pw / 4; prof = rr > 0 ? Math.max(0, yB - Math.sqrt(rr)) : Infinity }
  if (S.ph > g.H - .15 || prof > g.apotema * .8) { error('La puerta no cabe en el domo. Baja su altura, agrega un muro de arranque o aumenta el diámetro.'); prof = Math.min(prof, g.apotema * .8) }
  const cortadas = g.barras.filter(x => x.corta && !(x.base && S.ph <= S.muro)).length;
  if (S.pw > g.perim / g.base.length && S.muro > 0) aviso(`La puerta de ${f(S.pw)} m es más ancha que un lado de la base (${f(g.perim / g.base.length)} m) y toma parte de los lados vecinos.`);
  const aPuerta = S.pw * S.ph, muroP = S.pw * Math.min(S.muro, S.ph), aMuro = Math.max(0, g.perim * S.muro - muroP), hueco = suma(g.caras.filter(c => c.puerta), c => c.area) * .5;
  const aCub = Math.max(0, g.area - aVent - (S.ph > S.muro ? Math.min(hueco, S.pw * (S.ph - S.muro) * 1.6) : 0));
  const aUtil = S.hm <= S.muro ? g.aBase : S.hm >= g.H ? 0 : seccion(g, S.hm + 1e-7).area;

  /* --- cargas sobre la cúpula, kN y kPa --- */
  const kgB = tubo ? TB(S.sec).kg : b * h(S.sec) * 500, aisl = AISL[S.ais], kgAis = S.ais == 'reflec' ? .5 : aisl.d * S.eAis, kgFor = S.forro == 2 ? 13 : S.forro ? (rig ? 8 : .5) : 0, gc = (CUB[S.cub].kg + kgAis + kgFor) * G;
  const kgBarras = suma(g.barras, x => x.l) * kgB * (tubo ? 1.03 : 1.06), sec = seccionDe(S), rb = S.D / 2 / g.R;
  const nF = g.nodos.length * 3, D = new Float64Array(nF), casosF: Float64Array[] = [], pCara: Float64Array[] = [];
  g.barras.forEach(x => { for (const i of [x.a, x.b]) D[3 * i + 2] -= kgB * x.l * G / 2 });
  g.caras.forEach(c => c.v.forEach(i => D[3 * i + 2] -= gc * c.area / 3));
  const mu = (nz: number) => nz >= Math.cos(Math.PI / 6) ? 1 : nz <= .5 ? 0 : (60 - Math.acos(nz) * 180 / Math.PI) / 30;
  const ni: number[] = [], caso = (cs0: number, kd: number, ks: (x: number) => number, kw: number, ci: number, az: number) => {
    const F = D.map(x => x * kd), p = new Float64Array(g.caras.length), dx = Math.cos(az), dy = Math.sin(az);
    g.caras.forEach((c, i) => {
      const s = S.nieve * mu(c.n[2]) * ks(c.c[0]) * Math.max(0, c.n[2]); // por m² de cara
      const t = Math.max(-1, Math.min(1, (c.c[0] * dx + c.c[1] * dy) / g.R / rb)), an = Math.acos(-t) / (Math.PI / 2); // 0 barlovento, 1 cima, 2 sotavento
      const w = kw ? kw * S.viento * ((an < 1 ? .8 - 2 * an : -1.2 + 1.2 * (an - 1)) - ci) : 0; // positiva empuja hacia dentro
      p[i] = Math.abs(w + (s + kd * gc) * c.n[2]);
      c.v.forEach(j => { for (let x = 0; x < 3; x++)F[3 * j + x] -= w * c.n[x] * c.area / 3; F[3 * j + 2] -= s * c.area / 3 });
    });
    casosF.push(F); pCara.push(p); ni.push(cs0);
  };
  const no = () => 0;
  caso(0, 1, () => 1, 0, 0, 0); caso(1, 1, x => x > 0 ? 1 : 0, 0, 0, 0);
  for (const az of [Math.PI / 2, Math.PI / 2 + Math.PI / g.base.length, 0]) { caso(2, 1, no, 1, 0, az); caso(3, .6, no, 1, .2, az); caso(4, 1, () => .75, .75, 0, az) }
  // sismo: el peso de cada nodo empuja de costado
  const Csup = coef(S, tubo ? 3 : 5.5), pesoCup = -suma([...D], x => x);
  for (const az of [Math.PI / 2, Math.PI / 2 + Math.PI / g.base.length, 0]) { caso(5, 1, no, 0, 0, az); const F = casosF[casosF.length - 1]; for (let j = 0; j < nF; j += 3) { F[j] -= D[j + 2] * Csup * Math.cos(az); F[j + 1] -= D[j + 2] * Csup * Math.sin(az) } }
  const res = resuelve(g, casosF), uso = g.barras.map(() => 0), N = g.barras.map(() => 0), cs = g.barras.map(() => '');
  const reac = { baja: 0, sube: 0, lado: 0 }; let V = 0, levNeto = -Infinity, empuje = 0, empW = 0, nMax = 0;
  res.forEach((r, k) => {
    g.barras.forEach((x, i) => {
      const w = x.base ? 0 : suma(x.caras, c => pCara[k][c] * g.caras[c].area / 3) / x.l, M = w * x.l * x.l / 8, u = usoBarra(sec, x.l, r.N[i], M);
      nMax = Math.max(nMax, Math.abs(r.N[i])); if (u > uso[i]) { uso[i] = u; N[i] = r.N[i]; cs[i] = CASOS[ni[k]] }
    });
    let v = 0, hx = 0, hy = 0; g.base.forEach(i => { const q = r.reac[i]; v += q[2]; hx += q[0]; hy += q[1]; reac.baja = Math.max(reac.baja, q[2]); reac.sube = Math.max(reac.sube, -q[2]); reac.lado = Math.max(reac.lado, Math.hypot(q[0], q[1])) });
    V = Math.max(V, v); if (ni[k] == 3) levNeto = Math.max(levNeto, -v); empuje = Math.max(empuje, Math.hypot(hx, hy)); if (ni[k] != 5) empW = Math.max(empW, Math.hypot(hx, hy));
  });
  const uMax = Math.max(...uso), kMax = uso.indexOf(uMax), uPerno = nMax / (93 * Math.PI / 4 * S.perno ** 2 / 1000);

  /* --- piezas --- */
  const pz: Pieza[] = [], add = (s: string, nom: string, n: number, l: number, corte = 'Recto', x: Partial<Pieza> = {}) => { if (n > 0 && l > .05) pz.push({ s, nom, n, l: Math.ceil(l * 1000 - 1e-6) / 1000, corte, ...x }) };
  const corte = g.tb.map(t => tubo ? t.l + 2 * SOBRE : t.l - 2 * S.hub);
  g.tb.forEach((t, i) => add(S.sec, `Barra ${t.id}`, t.n, corte[i], tubo ? `Agujeros a ${f(t.l * 1000, 0)} mm entre centros, puntas dobladas ${f(t.ang, 1)}°` : `Extremos a ${f(90 - t.ang, 1)}° (bisel de ${f(t.ang, 1)}°)`));
  if (S.muro > 0) {
    const lad = g.base.map((i, k) => { const p = g.nodos[i].p, q = g.nodos[g.base[(k + 1) % g.base.length]].p; return Math.hypot(p[0] - q[0], p[1] - q[1]) }), gr = new Map<string, number>();
    lad.forEach(l => gr.set(l.toFixed(3), (gr.get(l.toFixed(3)) ?? 0) + 1));
    gr.forEach((n, l) => { add(S.secMuro, 'Solera de muro (1 abajo, 2 arriba)', 3 * n, +l, `Extremos a ${f(90 - 180 / g.base.length, 1)}°`); add(S.secMuro, 'Pie derecho de muro', n * (Math.ceil(+l / .6 - 1e-6) + 1), S.muro - 3 * b) });
  }
  const mp = S.muro > 0 ? S.secMuro : '2x4'; add(mp, 'Jamba del marco de puerta', 4, S.ph); add(mp, 'Dintel del marco de puerta (doble)', 2, S.pw + 4 * b);
  if (prof > .05 && isFinite(prof)) add(mp, 'Largueros del portal', 4, prof + .1, 'Un extremo según la curva del domo');
  const dis = divide(S, g); dis.av.forEach(error); piezasTab(dis, b).forEach(p => add('2x4', p.nom, 1, p.l, p.corte));
  const plat = S.fund == 'plat' ? plataforma(S) : null, lad = plat ? ladera(S, { x0: -plat.r, x1: plat.r, y0: -plat.r, y1: plat.r }, plat.pil.map(([x, y]) => ({ x, y }))) : null;
  if (plat) {
    plat.cm.forEach(l => { add(S.secMae, 'Viga maestra (doble)', 1, l, 'Extremo según el borde', { paso: plat.luzP }); add(S.secMae, 'Viga maestra (doble)', 1, l, 'Extremo según el borde', { paso: plat.luzP, alt: true }) });
    plat.cv.forEach((l, i) => add(S.secPiso, 'Viga de piso', 1, l, 'Extremo según el borde', { paso: plat.luzM, alt: i % 2 == 1 }));
    add(S.secPiso, 'Bloqueo de borde', 2 * (plat.xv.length - 1), Math.PI * plat.r / (plat.xv.length - 1), 'Según el borde');
  }
  const compra: Record<string, Compra> = {}, porS = new Map<string, Trozo[]>();
  pz.forEach(p => {
    const ls = largos(S, p.s), max = ls[ls.length - 1], a = porS.get(p.s) ?? []; porS.set(p.s, a);
    if (p.nom.startsWith('Barra') && p.l > max + 1e-6) error(`La ${p.nom.toLowerCase()} mide ${f(p.l)} m y el largo máximo que marcaste es ${f(max, 1)} m. Una barra de domo no se empalma: sube la frecuencia.`);
    for (let i = 0; i < p.n; i++)tramos(p.l, max, p.paso, p.alt).forEach((l, _, t) => a.push({ l: Math.min(l, max), nom: p.nom + (t.length > 1 ? ' (tramo)' : '') }));
  });
  [...porS].forEach(([s, a]) => { compra[s] = repartir(a, largos(S, s), propias(S.stock)[s]); if (!(S.disp[esT(s) ? 'T' : s] ?? []).length) error(`No marcaste ningún largo para ${NOM(s)}. Márcalo en «Qué tienes disponible».`) });

  /* --- pesos --- */
  const kgMad = suma(pz.filter(p => !/^Barra|tabique|puerta interior/.test(p.nom)), p => p.n * p.l * b * h(p.s) * 500), aPiso = con ? g.aBase : 0, aPlat = plat ? Math.PI * plat.r ** 2 : 0, kgVent = aVent * (S.vidrio == 'dvh' ? 30 : S.vidrio == 'poli' ? 3 : 1);
  const pesos: [string, number][] = [[tubo ? 'Barras de acero' : 'Barras de madera', kgBarras], ['Muro, marco de puerta y plataforma de madera', kgMad * 1.03], ['Cubierta', aCub * CUB[S.cub].kg], ['Aislamiento y revestimiento interior', (aCub + aMuro) * (kgAis + kgFor)], ['Tablero y revestimiento del muro', aMuro * 18.2], ['Ventanas y puerta', kgVent + aPuerta * 30], ['Tablero de piso', aPlat * 11.7], ['Tabiques y puertas interiores', dis.tab.length ? suma(pz.filter(p => /tabique|puerta interior/.test(p.nom)), p => p.n * p.l * b * h(p.s) * 500) + kgTab(dis) : 0]].filter(x => (x[1] as number) > 0) as [string, number][];
  const casa = suma(pesos, x => x[1]);

  /* --- piso, fundación y suelo --- */
  const rev: Rev[] = [{ nom: `Barras ${tubo ? 'de tubo' : 'de madera'}`, u: uMax, det: `La más exigida es la ${g.tb[g.barras[kMax].tipo].id}, con ${f(Math.abs(N[kMax]), 1)} kN de ${N[kMax] < 0 ? 'compresión' : 'tracción'} por ${cs[kMax]}` }];
  if (tubo) rev.push({ nom: `Pernos de ${S.perno} mm`, u: uPerno, det: `Fuerza máxima en una barra: ${f(nMax, 1)} kN` });
  const viga = (nom: string, w: number, l: number, k: string, c: number, lim: number) => { const s = rectangulo(st.b * c, st.h[k], S.fb, S.E); rev.push({ nom, u: uViga(w, l, s.Mr, s.EI, lim), det: `Luz de ${f(l)} m` }) };
  const q = admisible(S), muroKN = suma(pesos.filter(x => /muro|Muro/.test(x[0])), x => x[1]) * G * .5, pLin = (V + muroKN) / g.perim;
  let napoyo = 0, carga = 0, presion = 0, levPil = 0, pil: Pilote | null = null, dado: Modelo['dado'] = null, losa: Modelo['losa'] = null;
  const levN = Math.max(0, levNeto);
  if (plat) {
    viga('Vigas de piso', S.qPiso * (plat.xv[1] - plat.xv[0]), plat.luzM, S.secPiso, 1, 360); viga('Vigas maestras', S.qPiso * plat.luzM + pLin, plat.luzP, S.secMae, 2, 300);
    pil = pilote({ ...S, hPil: lad!.hMax }); napoyo = plat.pil.length;
    carga = S.qPiso * plat.luzM * plat.luzP + pLin * Math.max(plat.luzM, plat.luzP) + pil.kg * G; presion = carga / pil.area;
    levPil = levN / plat.nBorde - .6 * (pil.kg * G + .25 * plat.luzM * plat.luzP / 2);
    if (S.tipoPil == 'concreto' && pil.t > S.ePil - .05) error(`La base de ${f(pil.t)} m de espesor no cabe en ${f(S.ePil)} m de profundidad. Profundiza los pilotes.`);
  } else if (S.fund == 'losa') {
    const r = S.D / 2 + S.borde, an = .3, al = Math.max(.35, S.eLosa + .2), area = Math.PI * r * r, per = 2 * Math.PI * (r - an / 2); losa = { area, per, an, al, vol: area * S.eLosa + per * an * (al - S.eLosa) };
    napoyo = 1; carga = losa.vol * CONC * G + V + muroKN; presion = pLin / an + al * CONC * G + S.qPiso; levPil = levN - .6 * losa.vol * CONC * G;
  } else {
    const al = .4; dado = { h: al, kg: S.base * S.base * al * CONC }; napoyo = g.base.length; carga = reac.baja + muroKN / napoyo + dado.kg * G; presion = carga / S.base ** 2; levPil = reac.sube - .6 * dado.kg * G;
  }
  const uSuelo = q > 0 ? presion / q : null;

  /* --- viento lateral y sismo --- */
  const lat: Lateral = { rev: [], lin: [], tens: 0, largoT: 0 }, usoKN = plat ? .25 * Math.max(0, S.qPiso - .5) * Math.PI * plat.r ** 2 : 0, R2 = plat ? S.arr == 'si' ? 3 : 2 : tubo ? 3 : 5.5, Vsis = coef(S, R2) * (casa * G + usoKN), Vw = KW * (empW + S.viento * S.D * (S.muro + (plat ? lad!.hMax : 0)));
  lat.lin = lineas(S, R2, Vsis, Vw);
  if (S.muro > 0) { const ct = corteTablero(S.clav), Q = coef(S, 5.5) * (pesoCup + muroKN), Wm = KW * (empW + S.viento * S.D * S.muro), k = 2 / g.perim * anillo(g.perim / 2 / Math.PI, S.pw); lat.rev.push({ nom: 'Muro de arranque', u: Math.max(Q / ct.s, Wm / ct.w) * k, det: `Recibe ${f(Math.max(Q, Wm), 1)} kN. El tablero clavado resiste ${f(ct.s, 1)} kN por metro ante sismo`, con: 'Clava el tablero más junto.' }) }
  if (plat && pil) { const kn = (pil.kg - pil.vEnt * 1600) * G, a = apoyosLadera(S, pil, lad!, plat.luzP, { s: Vsis, w: Vw }, napoyo, casa * G / napoyo + kn, S.qPiso * .4 * plat.luzM * plat.luzP + pLin * Math.max(plat.luzM, plat.luzP) * .6 + kn); lat.rev.push(...a.rev, ...pandeoPoste(S, lad!, carga)); lat.tens = a.tens; lat.largoT = a.largoT }
  else if (dado) { const kn = (dado.kg - S.base ** 2 * dado.h * 1600) * G; lat.rev.push(...apoyos({ suelo: S.suelo, qSuelo: S.qSuelo }, { B: S.base, d: S.base, t: dado.h, hondo: dado.h, area: S.base ** 2 }, 0, 1, { s: Vsis, w: Vw }, napoyo, casa * G / napoyo + kn).rev) }
  else if (losa) { const Nl = casa * G + losa.vol * CONC * G; lat.rev.push({ nom: 'Deslizamiento de la losa', u: Math.max(Vw, Vsis) / (.25 * Nl + 15.7 * losa.al ** 2 / 2 * (S.D + 2 * S.borde)), det: 'Roce bajo la losa y tierra contra su borde', con: 'Profundiza el borde o agrega un diente de anclaje bajo la losa.' }) }

  /* --- uniones: nudos con madera entre placas, y placa de base a la madera o a la losa --- */
  const zN = doble(10, 41) * 1.15, zB = enCorte(12, 6, 82, plat ? { placa: true, perp: true } : { placa: true, losa: true }) * 1.15, fij: Fijas = { ...fijas({ V: 0, nCab: 0, v: 0, losa: false, sol: false, Vp: Math.max(Vsis, Vw), nVig: plat ? plat.xv.length * plat.cm.length : 0, Va: Math.max(Vsis, Vw), nAnc: plat ? napoyo : 0 }), bas: cuantos(reac.lado, zB, 2, 6) }, mayor = (n: string, u: number) => { if (u > fij.u) { fij.u = u; fij.det = n } }; mayor('nodo base', reac.lado / zB / 6);
  if (!tubo) { fij.nod = cuantos(nMax, zN, 2, 4); rev.push({ nom: 'Nudos de madera', u: nMax / zN / 4, det: `Fuerza máxima en una barra: ${f(nMax, 1)} kN. ${fij.nod} pernos M10 por punta, hasta 4` }) }
  lat.rev.push(revFijas(fij));

  /* --- calefacción --- */
  const R0 = .17, Rf = S.ais == 'reflec' ? .45 : aisl.l ? S.eAis / aisl.l * (tubo ? .95 : .85) : 0, Rc = R0 + Rf + (CUB[S.cub].kg > 10 ? .14 : S.cub == 'poli' ? .13 : .02) + (S.forro == 2 ? .19 : S.forro ? (rig ? .08 : .1) : 0), U = 1 / Rc, Uv = S.vidrio == 'dvh' ? 2.8 : S.vidrio == 'poli' ? 3.3 : 5.6;
  const partes: [string, number][] = [['Cubierta y muro', (aCub + aMuro) * U], ['Ventanas y puerta', aVent * Uv + aPuerta * 3], ['Piso', g.aBase * (plat ? .8 : .6)], ['Renovación de aire', .34 * (g.vol + g.aBase * S.muro)]], w = suma(partes, x => x[1]) * S.dT;

  /* --- avisos --- */
  av.push(...avisosLat(lat)); if (lad) avisosLadera(S, lad).forEach(aviso); else if (S.desn > .3) aviso(corta(S.desn, S.fund == 'losa' ? 'la losa' : 'poner dados sin piso'));
  rev.filter(r => r.u > 1).forEach(r => aviso(`${r.nom}: ${/^Pernos|^Nudos/.test(r.nom) ? 'quedan cortos' : 'la sección elegida queda corta'} (uso ${f(r.u * 100, 0)} %). ${r.det}.`));
  if (tubo) { const t = TB(S.sec), rg = Math.sqrt((t.d ** 2 + (t.d - 2 * t.e) ** 2)) / 4, la = g.tb[g.tb.length - 1].l * 1000 / rg; if (la > 200) aviso(`Las barras son muy esbeltas (relación ${f(la, 0)}, se recomienda hasta 200). Usa un tubo más grueso o sube la frecuencia.`) }
  if (cortadas) aviso(`La puerta interrumpe ${cortadas} ${cortadas == 1 ? 'barra' : 'barras'}. El marco debe tomar esa fuerza, hasta ${f(Math.max(...g.barras.map((x, i) => x.corta ? Math.abs(N[i]) : 0)), 1)} kN por barra: necesita diseño estructural.`);
  if (levPil > 0) aviso(`Viento: ${S.fund == 'losa' ? 'puede levantar la losa' : `puede levantar cada ${S.fund == 'dados' ? 'dado' : 'pilote del borde'}`} con cerca de ${fp(Math.ceil(levPil / G / 10) * 10)} kg más de lo que retiene el peso. Agranda las bases o usa anclajes calculados.`);
  if (uSuelo === null) error('En suelo blando, orgánico o de relleno no se puede suponer una resistencia. Haz un estudio de suelo y escribe su resultado en «Suelo, viento, nieve y sismo».');
  else if (uSuelo > 1) aviso(`Suelo: la fundación apoya con ${f(presion, 0)} kPa y el terreno admite ${f(q, 0)} kPa. Ensancha las bases o acerca los apoyos.`);
  if (tubo && CUB[S.cub].kg > 10) aviso(`${CUB[S.cub].n} necesita dónde clavar el tablero. Con tubos hay que agregar listones; lo directo es usar barras de madera.`);
  if (!tubo && S.cub == 'membrana') aviso('Con membrana, lija y redondea las aristas de las barras de madera para que no la gasten.');
  if (!tubo && aisl.l && S.ais == 'lana' && S.eAis > h(S.sec) - .02) aviso(`El aislamiento de ${f(S.eAis * 100, 0)} cm no deja los 2 cm de ventilación en barras de ${f(h(S.sec) * 100, 1)} cm. Usa una barra más alta.`);
  if (S.ais == 'no' && S.cub == 'membrana') aviso('Sin aislamiento, la membrana condensa humedad por dentro en las noches frías.');
  if (con && aUtil < .5 * g.aBase) aviso(`Solo ${f(aUtil / g.aBase * 100, 0)} % del piso tiene ${f(S.hm)} m de altura o más. Un muro de arranque de 0,60 a 1,20 m aprovecha mucho mejor el borde.`);
  if (g.H < 2.2) error('La altura interior es insuficiente para habitar el domo.');
  if (S.D > 9 && S.V < 4) aviso('Sobre 9 m de diámetro conviene la frecuencia 4: barras más cortas y livianas.');
  if (S.vent.length && vent.size < S.vent.length) aviso('Algunas ventanas coinciden entre sí o con la puerta y se omitieron.');
  return { fij, dis, lat, lad, g, av, vent, aVent, aPuerta, aCub, aMuro, aUtil, aPiso, vol: g.vol + g.aBase * S.muro, H: g.H, prof: isFinite(prof) ? prof : 0, cortadas, corte, piezas: pz, compra, uso, N, caso: cs, uMax, kMax, uPerno, rev, reac, V, levNeto, empuje, pesos, casa, plat, pil, dado, losa, napoyo, carga, presion, qAdm: q, uSuelo, levPil, kgBarras, calor: { ug: U, w, partes: partes.map(([t, x]) => [t, x * S.dT]) } };
}

/* ========== MATERIALES ========== */
const ENT = ['un', 'kg', 'rollos', 'paquetes', 'sacos', 'planchas'];
export function materiales(S: Estado, M: Modelo): Grupo[] {
  const k = 1 + S.merma / 100, g: Grupo[] = [], G2 = (t: string) => { const o: Grupo = { t, i: [] }; g.push(o); return (id: string, nom: string, c: number, u: string, det = '') => { if (c > 1e-6) o.i.push({ id, nom, c: ENT.includes(u) ? Math.ceil(c - 1e-6) : Math.ceil(c * 10 - 1e-6) / 10, u, det }) } };
  const m = M.g, tubo = esT(S.sec), st = STD[S.std], rig = CUB[S.cub].rig, cm = (x: number) => f(x * 100, 0), P = M.pil, nb = m.base.length, tabl = CUB[S.cub].kg > 10;
  let a = G2('Fundación');
  const conc = (v: number, d: string) => { v *= k; if (S.conc == 'listo') return a('conc', 'Concreto premezclado', v, 'm³', d); a('cem', 'Cemento en sacos de 25 kg', v * 300 / 25, 'sacos', `${d}. Para ${f(v, 1)} m³ de concreto, a 300 kg por m³`); a('are', 'Arena', v * .5, 'm³'); a('gra', 'Grava', v * .8, 'm³') };
  if (P) {
    const pm = paraMateriales(S, M.lad!); matPilotes(a, pm.S, pm.Pz, M.napoyo, k, M.lat, pm.alt);
  } else if (M.losa) {
    const L = M.losa; conc(L.vol, `Losa de ${cm(S.eLosa)} cm con borde de ${cm(L.an)} × ${cm(L.al)} cm`); a('malla', 'Malla electrosoldada', L.area * 1.15, 'm²', 'Con traslape'); a('fe10', 'Barra de acero 10 mm', L.per * 4 * 1.15, 'm', '4 barras en el borde'); a('fe6', 'Barra de acero 6 mm para estribos', L.per / .25 * 1.2, 'm', 'Estribos cada 25 cm');
    a('ripio', 'Ripio compactado', L.area * .15 * k, 'm³', 'Capa de 15 cm'); a('polie', 'Polietileno bajo losa', L.area * 1.15, 'm²'); a('mol', 'Moldaje flexible del borde', 2 * Math.PI * (S.D / 2 + S.borde) * 1.1, 'm');
  } else { conc(S.base ** 2 * M.dado!.h * nb, `${nb} dados de ${cm(S.base)} × ${cm(S.base)} × ${cm(M.dado!.h)} cm`); a('grac', 'Grava compactada bajo los dados', nb * (S.base + .2) ** 2 * .1 * k, 'm³', 'Capa de 10 cm') }
  a('placa', 'Placa de anclaje de nodo base', nb, 'un', `Cada una resiste hasta ${f(M.reac.sube, 1)} kN hacia arriba y ${f(M.reac.lado, 1)} kN de costado`);

  a = G2('Estructura');
  for (const s of [S.sec, ...SECS.filter(x => x != S.sec)]) {
    const c = M.compra[s]; if (!c) continue; const t = esT(s) ? TB(s) : null;
    for (const l of [...new Set(c.bs.map(q => q.cap))].sort((x, y) => x - y)) a(`m${s}-${l}`, `${t ? 'Tubo galvanizado ' + t.n : 'Madera ' + s} de ${f(l, Math.abs(l * 10 - Math.round(l * 10)) > 1e-6 ? 2 : 1)} m`, c.bs.filter(q => q.cap == l && !q.own).length, 'un', t ? `${f(t.kg)} kg/m` : `Sección real ${st.b} × ${st.h[s]} mm`);
  }
  const ni = m.nodos.length - nb;
  if (tubo) { a('per', `Perno de ${S.perno} mm con tuerca de seguridad y 2 golillas`, m.nodos.length * 1.05, 'un', `Uno por nodo. Largo mínimo ${f(Math.ceil((2 * TB(S.sec).e * 6 + 20) / 5) * 5, 0)} mm`); a('zinc', 'Galvanizado en frío para puntas cortadas', m.barras.length * 2 * .008, 'L') }
  else { a('hub', 'Conector metálico de nodo', ni, 'un', `De 5 y 6 brazos, retiro de ${f(S.hub * 1000, 0)} mm. Debe resistir ${f(Math.max(...M.N.map(Math.abs)), 1)} kN por brazo`); a('hubb', 'Conector metálico de nodo base', nb, 'un'); a('pern', 'Perno M10 con tuerca y golillas', m.barras.length * 2 * M.fij.nod!, 'un', `${M.fij.nod} por extremo de barra`) }
  if (M.plat) a('esq', 'Soporte metálico para viga de piso', M.plat.xv.length * 2, 'un');
  a('torn', 'Tornillo estructural', (M.plat ? M.plat.xv.length * M.plat.ym.length * 2 : 0) + suma(M.piezas.filter(p => /muro|puerta|tabique/.test(p.nom)), p => p.n) * 6, 'un');

  a = G2('Cubierta');
  const op = m.caras.filter((_, i) => !M.vent.has(i)), pl = tabl || S.cub == 'poli' ? m.tc.map((t, i) => ({ t, n: op.filter(c => c.tipo == i).length, p: planchasTri(t.lados[0], t.lados[1], t.lados[2]) })) : [];
  const nPl = suma(pl, x => Math.ceil(x.n * x.p.planchas - 1e-6)), union = suma(pl, x => x.n * x.p.union);
  if (S.cub == 'membrana') { a('pvc', 'Membrana de PVC de 850 g/m²', M.aCub * k * 1.08, 'm²', `${f(M.aCub, 1)} m² de superficie, más costuras y borde`); a('ojal', 'Ojetillo y cuerda de tensión', m.perim / .25, 'un', 'Cada 25 cm en el borde inferior') }
  else {
    a(tabl ? 'osb' : 'polic', tabl ? 'Tablero estructural 11 mm (1,22 × 2,44 m), domo' : 'Policarbonato alveolar 8 mm (1,22 × 2,44 m)', nPl, 'planchas', `${op.length} triángulos${pl.some(x => x.p.partes > 1) ? ', algunos en varias partes' : ''}. Ver plantillas en Planos`);
    if (union > .1) a('lisu', tabl ? 'Listón 2x2 para uniones de tablero' : 'Perfil H de unión', union * k, 'm', 'Une las partes de cada triángulo');
    if (tabl) { a('mem', 'Membrana impermeable autoadhesiva', M.aCub * 1.15 / S.rollo, 'rollos', `Rollos de ${f(S.rollo, 0)} m². En un domo toda junta es crítica`); S.cub == 'teja' ? a('tej', 'Teja asfáltica', M.aCub * (k + .05) / S.caja, 'paquetes', `${f(M.aCub, 1)} m² más pérdidas por cortes en triángulo`) : a('tejm', 'Tejuela de madera', M.aCub * (k + .05), 'm²', 'Superficie más pérdidas'); a('clv', 'Clavo para tablero y cubierta', M.aCub * .27, 'kg') }
    else { a('cinta', 'Cinta butílica y tapajunta de aluminio', suma(m.barras, x => x.l) * k, 'm', 'Sobre todas las barras'); a('autop', 'Tornillo con golilla de goma', suma(m.barras, x => x.l) / .3 * 2, 'un', 'Cada 30 cm') }
  }
  a('got', 'Cortagotera de base', m.perim * 1.1, 'm');

  a = G2('Puerta y ventanas'); a('pta', `Puerta exterior de ${f(S.pw)} × ${f(S.ph)} m`, 1, 'un');
  if (M.prof > .05) a('portal', 'Forro y techo del portal de la puerta', (S.pw * M.prof + M.prof * (S.ph - S.muro)) * k, 'm²', `El domo se aleja ${f(M.prof)} m a la altura del dintel`);
  m.tc.forEach((t, i) => { const n = [...M.vent].filter(c => m.caras[c].tipo == i).length, nom = { pvc: 'Ventana de PVC transparente', poli: 'Ventana de policarbonato', dvh: 'Ventana triangular de vidrio doble laminado' }[S.vidrio]!; a(`v${S.vidrio}-${t.barras}`, `${nom}, ${t.id}`, n, 'un', `Lados de ${t.lados.map(l => f(l)).join(', ')} m`) });
  a('sello', 'Sello perimetral de ventanas y puerta', (suma([...M.vent], c => suma([...m.tc[m.caras[c].tipo].lados], x => x)) + 2 * (S.pw + S.ph)) * k, 'm');
  if (M.aMuro > 0) { a = G2('Muro de arranque'); a('osbm', 'Tablero estructural 11 mm (1,22 × 2,44 m), muro', M.aMuro * k / PLANCHA[0] / PLANCHA[1], 'planchas'); a('memm', 'Membrana transpirable', M.aMuro * 1.1, 'm²'); a('sid', 'Revestimiento exterior', M.aMuro * k, 'm²') }

  const aI = M.aCub + M.aMuro; a = G2('Aislamiento e interior');
  if (S.ais == 'reflec') a('aire', 'Manta térmica reflectiva', aI * 1.1, 'm²'); if (S.ais == 'lana') a('aila', `Lana mineral de ${cm(S.eAis)} cm`, aI * 1.08 / S.paq, 'paquetes', `${f(aI, 1)} m², paquetes de ${f(S.paq, 1)} m²`); if (S.ais == 'pur') a('aipu', `Poliuretano proyectado de ${cm(S.eAis)} cm`, aI, 'm²');
  if (S.ais == 'lana') a('bar', 'Barrera de vapor', aI * 1.1, 'm²', 'Cara interior');
  if (S.forro == 2) compraInt(a, { eBarro: 0 }, aI, 0, .6, k); else if (S.forro) rig ? a('rev', 'Revestimiento interior de domo y muro', aI * (k + .05), 'm²') : a('forro', 'Forro textil interior', aI * 1.1, 'm²', 'Tela con tratamiento retardante de llama');
  if (M.plat) { a = G2('Piso'); const A = Math.PI * M.plat.r ** 2; a('ter', 'Tablero de piso 18 mm (1,22 × 2,44 m)', A * (k + .05) / PLANCHA[0] / PLANCHA[1], 'planchas', `Plataforma redonda de ${f(A, 1)} m²`); a('aip', 'Aislamiento de piso', m.aBase * 1.05 / S.paq, 'paquetes'); a('pis', 'Piso terminado', m.aBase * k, 'm²'); a('impb', 'Sello impermeable del borde exterior', (A - m.aBase) * k, 'm²') }
  else if (M.losa) { a = G2('Piso'); a('pis', 'Piso terminado', m.aBase * k, 'm²') }
  if (M.dis.tab.length) { a = G2('Tabiques'); compraTab(a, M.dis, k) }
  return conPropias(g, M.compra, S.otros, s => esT(s) ? 'Tubo galvanizado ' + TB(s).n : `Madera ${s}`);
}

/* ========== CORRECCIÓN AUTOMÁTICA ========== */
export function corrige(S0: Estado): Estado {
  const S = clon(S0), sube = (a: string[], k: string) => a[Math.min(a.length - 1, a.indexOf(k) + 1)], hayS = SECS.filter(k => (S.disp[k] ?? []).length), TK = TUBOS.map(t => t.k);
  const frec = () => { if (S.V >= 4) return false; const alto = S.K / S.V; S.V++; S.K = CORTES[S.V].map(c => c[0]).reduce((a, b) => Math.abs(b / S.V - alto) < Math.abs(a / S.V - alto) ? b : a); return true };
  if (S.fund != 'dados' && S.dist != 'libre') { const g = malla(S.V, S.K, S.D, S.muro, S.pw, S.ph), alt = altoEn(g); ajustaDis(S, g.apotema - .06, d => reparte(d, g.apotema - .06, alt, Math.min(HTAB, g.H - .1)).av) }
  for (let i = 0; i < 90; i++) {
    const M = modelo(S), u = (n: string) => M.rev.find(r => r.nom.startsWith(n))?.u ?? 0, max = Math.max(...largos(S, S.sec)); let c = false;
    const cambia = (k: 'sec' | 'secPiso' | 'secMae', a: string[]) => { const x = sube(a, S[k]); if (x && x != S[k]) { S[k] = x; return c = true } return false };
    if (Math.max(...M.corte) > max && frec()) c = true;
    else if (u('Barras') > 1 && !cambia('sec', esT(S.sec) ? TK : hayS.filter(k => k != '2x10')) && frec()) c = true;
    if (u('Pernos') > 1 && S.perno < 20) { S.perno += S.perno == 10 ? 2 : 4; c = true }
    if (u('Nudos') > 1 && frec()) c = true;
    if (u('Vigas de piso') > 1 && !cambia('secPiso', hayS) && S.sepMae > 1) { S.sepMae = +(S.sepMae - .1).toFixed(2); c = true }
    if (u('Vigas maestras') > 1 && !cambia('secMae', hayS) && S.sepPil > .9) { S.sepPil = +(S.sepPil - .1).toFixed(2); c = true }
    if (M.uSuelo !== null && M.uSuelo > 1 || M.levPil > 0) {
      if (S.fund != 'losa' && S.base < 1.2) { S.base = +(S.base + .05).toFixed(2); c = true } else if (S.fund == 'plat' && M.uSuelo! > 1 && S.sepPil > .9) { S.sepPil = +(S.sepPil - .1).toFixed(2); c = true } else if (S.fund == 'losa' && M.levPil > 0 && S.eLosa < .3) { S.eLosa = +(S.eLosa + .01).toFixed(2); c = true }
    }
    if (M.pil && S.tipoPil == 'concreto' && M.pil.t > S.ePil - .05) { S.ePil = +(M.pil.t + .1).toFixed(2); c = true }
    if (M.av.some(a => a.t.startsWith('La puerta no cabe'))) { if (S.ph > 2) { S.ph = 2; c = true } else if (S.muro < 1.2) { S.muro = +(S.muro + .1).toFixed(2); c = true } }
    if (uLat(M.lat, /^Muro/) > 1 && S.clav != '75') { S.clav = S.clav == '150' ? '100' : '75'; c = true }
    if (uLat(M.lat, FUNDA) > 1) { if (S.fund == 'plat' && S.arr != 'si') { S.arr = 'si'; c = true } else if (S.base < 1.2) { S.base = +(S.base + .05).toFixed(2); c = true } else if (S.fund == 'plat' && S.ePil < 1.2) { S.ePil = +(S.ePil + .1).toFixed(2); c = true } else if (S.fund == 'plat' && S.sepPil > .9) { S.sepPil = +(S.sepPil - .1).toFixed(2); c = true } }
    if (!c) break;
  }
  return S;
}
