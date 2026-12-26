/** Escaleras y terrazas de madera: datos, cálculo, materiales y corrección. No depende de la pantalla.
 *  Ejes: x de izquierda a derecha; la casa queda en y = 0 y la terraza avanza hacia -y; z desde el terreno (o el piso de abajo). */
import { clon, f, fp, red, suma } from '../comun/util';
import { Compra, repartir, tramos } from '../comun/cortes';
import { G, admisible, hundimiento, pilote } from '../comun/suelo';
import { FUNDA, Lateral, avisosLat, coef, lineas, uLat } from '../comun/lateral';
import { uViga } from '../comun/viga';
import { SECS, STD, resiste } from '../comun/secciones';
import { apoyosLadera, avisosLadera, ladera } from '../comun/ladera';
import { matPilotes } from '../comun/fundacion';
import type { Grupo } from '../comun/precios';
import type { V3 } from '../comun/tres';
export interface Estado {
  nombre: string; cotas: boolean; cotasPl: boolean;
  que: string; W: number; F: number; /** alto del piso donde el terreno está más arriba */ h: number; /** cuánto baja el terreno bajo la terraza y hacia dónde */ desn: number; bajaA: string; lado: string; esc: string; xE: number;
  aEsc: number; huella: number; cMax: number; forma: string; dDes: number; zanca: string; secZan: string; nZan: number; ePel: number; contra: string;
  secPiso: string; sepPiso: number; eTab: number; bTab: number; secMae: string; nFil: number; vol: number; sepPil: number; bar: string; /** barrotes de madera o de quila */ bal: string; hBar: number; std: string; disp: Record<string, number[]>;
  tipoPil: string; dPil: number; base: number; ePil: number; conc: string; arr: string; dMad: number;
  suelo: string; qSuelo: number; viento: number; nieve: number; zsis: string; tsis: string; qUso: number; qEsc: number; E: number; fb: number; fc: number; merma: number;
}
/** OGUC 4.2.7 y 4.2.11: medidas exigidas a balcones, terrazas y escaleras de evacuación. */
export const OGUC = { sinBaranda: 1, bar: .95, barEsc: .85, paso: .125, fuerza: .4905, huella: .28, cMax: .18, cMin: .13, libre: 2.1 };
/** Perno M12 de costado en madera, y golpe de una persona sobre un peldaño (kN). */
export const PERNO = 2.2, PISADA = 1.35, TIPOZ: Record<string, string> = { cremallera: 'Recortada: los peldaños van encima', cajon: 'Entera: los peldaños van entre las zancas' };
export const DEF: Estado = {
  nombre: 'Mi terraza', cotas: true, cotasPl: true, que: 'ambas', W: 4.8, F: 3, h: .9, desn: 0, bajaA: 'F', lado: 'casa', esc: 'F', xE: 2.4,
  aEsc: 1.2, huella: .3, cMax: .175, forma: 'recta', dDes: 1.1, zanca: 'cajon', secZan: '2x10', nZan: 3, ePel: 45, contra: 'no',
  secPiso: '2x6', sepPiso: .4, eTab: 28, bTab: 120, secMae: '2x8', nFil: 1, vol: .6, sepPil: 1.8, bar: 'si', bal: 'madera', hBar: 1.1, std: 'cl', disp: { '2x4': [3.2, 4], '2x6': [3.2, 4, 4.8], '2x8': [3.2, 4, 4.8], '2x10': [3.2, 4, 4.8], '4x4': [3.2] },
  tipoPil: 'madera', dPil: .25, base: .5, ePil: .9, conc: 'obra', arr: 'no', dMad: .15,
  suelo: 'nose', qSuelo: 0, viento: .7, nieve: .5, zsis: '3', tsis: 'E', qUso: 2.5, qEsc: 3, E: 8000, fb: 7, fc: 6.5, merma: 10
};
export const MODELOS: { id: string; n: string; d: string; s: Partial<Estado> }[] = [
  { id: 'terraza', n: 'Terraza', d: 'Apoyada en la casa', s: { que: 'ambas', W: 4.8, F: 3, h: .9, lado: 'casa', esc: 'F', xE: 2.4 } },
  { id: 'mirador', n: 'Mirador', d: 'Suelta, con descanso', s: { que: 'ambas', W: 3.6, F: 3.6, h: 2.4, lado: 'suelta', esc: 'D', xE: 1.8, forma: 'descanso', aEsc: 1, nFil: 2, vol: .3, arr: 'si', base: .6, ePil: .9, dMad: .2, secPiso: '2x8' } },
  { id: 'gradas', n: 'Escalera', d: 'Exterior recta', s: { que: 'esc', h: 1.6, aEsc: 1.2, forma: 'recta' } },
  { id: 'interior', n: 'Interior', d: 'A un segundo piso', s: { que: 'int', h: 2.7, aEsc: .9, huella: .28, forma: 'L', contra: 'si' } }
];
export const completa = (x: Partial<Estado>): Estado => ({ ...clon(DEF), ...x, disp: { ...clon(DEF.disp), ...x.disp } });
export interface Palo { nom: string; s: string; p0: V3; p1: V3; up: V3; n: number; l: number; et: number; corte: string; paso?: number; b: number; h: number }
export interface Pieza { s: string; nom: string; n: number; l: number; corte: string; tr?: number[] }
/** Un tramo recto de escalera: parte abajo en `o`, avanza en `d` y sube `n` contrahuellas. */
export interface Tramo { o: V3; d: [number, number]; n: number }
const pandeo = (l: number, d: number, fc: number, E: number) => { const Fe = .5 * E / (l / d) ** 2, q = Fe / fc, k = (1 + q) / 1.6; return fc * (k - Math.sqrt(k * k - q / .8)) };

/** Costado de una zanca: s avanza desde la nariz del primer peldaño, z desde el apoyo del tramo. */
export function perfil(cre: boolean, n: number, c: number, g: number, hz: number, eP: number): [number, number][] {
  const m = c / g, k = Math.hypot(c, g) / g, top = (s: number) => c - eP + s * m + (cre ? 0 : eP + .015 * k), bot = (s: number) => top(s) - hz * k, s0 = cre ? 0 : -.04, sm = (n - 1) * g, sb = -bot(0) / m, P: [number, number][] = [];
  if (sb > s0) P.push([Math.min(sb, sm), 0], [s0, 0]); else P.push([s0, bot(s0)]);
  if (cre) for (let i = 0; i < n - 1; i++) P.push([i * g, (i + 1) * c - eP], [(i + 1) * g, (i + 1) * c - eP]); else P.push([s0, top(s0)], [Math.min(sm, (n * c - top(0)) / m), n * c], [sm, n * c]);
  P.push([sm, Math.max(0, bot(sm))]); return P;
}
export function modelo(S: Estado, rapido = false) {
  const st = STD[S.std], b = st.b / 1000, alto = (k: string) => k == '4x4' ? .09 : st.h[k] / 1000, an = (k: string) => k == '4x4' ? .09 : b, kgm = (k: string) => an(k) * alto(k) * 500;
  const av: { n: 'error' | 'aviso'; t: string }[] = [], error = (t: string) => { av.push({ n: 'error', t }) }, aviso = (t: string) => { av.push({ n: 'aviso', t }) }, rev: { id: string; nom: string; u: number; det: string }[] = [];
  const inte = S.que == 'int', ter = S.que == 'ter' || S.que == 'ambas', esc = S.que != 'ter', casa1 = S.lado == 'casa', { W, F, h } = S, palos: Palo[] = [], Z: V3 = [0, 0, 1];
  const pon = (nom: string, s: string, p0: V3, p1: V3, up: V3, et: number, x: Partial<Palo> = {}) => { const l = Math.hypot(p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]); if (l > .04) palos.push({ nom, s, p0, p1, up, n: 1, l, et, corte: 'Recto', b: an(s), h: alto(s), ...x }) };
  const viga = (id: string, nom: string, w: number, l: number, s: string, n: number, lim: number, x = '') => { const r = resiste(s, n, b, alto(s), S.fb, S.E); rev.push({ id, nom, u: uViga(w, l, r.Mr, r.EI, lim), det: `${n > 1 ? `${n} de ` : ''}${s}, luz de ${f(l)} m${x}` }) };

  /* --- escalera --- */
  const g = S.huella, L = S.forma == 'L', la0 = ladera({ desn: ter ? S.desn : 0, bajaA: S.bajaA, hPil: 0 }, { x0: -W / 2, x1: W / 2, y0: -F, y1: 0 }, []), baja = la0.baja;
  // el tramo de arriba llega al borde de la terraza (o a la casa); el descanso va entre ambos
  const lad = ter ? S.esc : 'F', bo: V3 = lad == 'F' ? [S.xE - W / 2, ter ? -F : 0, h] : [lad == 'D' ? W / 2 : -W / 2, -S.xE, h], ds: [number, number] = lad == 'F' ? [0, 1] : [lad == 'D' ? -1 : 1, 0]; // hacia dónde se sube al final
  /** `nC` contrahuellas que suben `hE`. */
  const arma = (nC: number, hE: number) => {
    const c = hE / nC, conDes = S.forma != 'recta' && nC > 3, n1 = conDes ? Math.ceil(nC / 2) : 0, n2 = nC - n1, z0 = h - hE, tramosE: Tramo[] = []; let desc = null as { x0: number; x1: number; y0: number; y1: number; z: number } | null;
    const r2 = (n2 - 1) * g; tramosE.push({ o: [bo[0] - ds[0] * r2, bo[1] - ds[1] * r2, h - n2 * c], d: ds, n: n2 });
    if (conDes) { const z = z0 + n1 * c, q = tramosE[0].o, pr = L ? S.aEsc : S.dDes, m: [number, number] = [q[0] - ds[0] * pr / 2, q[1] - ds[1] * pr / 2], lx = ds[0] ? pr : S.aEsc, ly = ds[0] ? S.aEsc : pr; desc = { x0: m[0] - lx / 2, x1: m[0] + lx / 2, y0: m[1] - ly / 2, y1: m[1] + ly / 2, z }; const r1 = (n1 - 1) * g;
      if (L) { const d1: [number, number] = [ds[1], -ds[0]]; tramosE.push({ o: [m[0] - d1[0] * (S.aEsc / 2 + r1), m[1] - d1[1] * (S.aEsc / 2 + r1), z0], d: d1, n: n1 }) } else tramosE.push({ o: [q[0] - ds[0] * (pr + r1), q[1] - ds[1] * (pr + r1), z0], d: ds, n: n1 }) }
    return { nC, c, conDes, n1, n2, z0, tramosE, desc };
  };
  // en pendiente el pie cae más abajo o más arriba según cuánto avanza la escalera
  let hE = h, nC = Math.max(1, Math.ceil(h / S.cMax - 1e-9)); if (esc && la0.desn) { let ok = false; for (let n = 1; n <= 60 && !ok; n++) { const o = arma(n, h).tramosE.slice(-1)[0].o, x = h + baja(o[0], o[1]); if (x > .02 && x / n <= S.cMax + 1e-9) { ok = true; hE = x; nC = n } } if (!ok) error('El terreno baja tan rápido como la escalera y nunca la alcanza. Bájala por otro lado.') }
  const E0 = esc ? arma(nC, hE) : { nC: 0, c: 0, conDes: false, n1: 0, n2: 0, z0: 0, tramosE: [] as Tramo[], desc: null }, { c, conDes, n1, n2, z0, tramosE, desc } = E0, blondel = 2 * c + g; nC = E0.nC;
  const run = esc ? tramosE.reduce((a, t) => a + (t.n - 1) * g, 0) + (desc ? L ? S.aEsc : S.dDes : 0) : 0, hz = alto(S.secZan), hip = Math.hypot(c, g), garg = S.zanca == 'cremallera' ? hz - c * g / hip : hz, ePel = S.ePel / 1000, nZ = S.zanca == 'cajon' ? 2 : S.nZan, luzP = S.aEsc / (nZ - 1), luzZ = esc ? Math.max(...tramosE.map(t => t.n)) * hip : 0;
  if (esc) {
    for (const t of tramosE) if (t.n > 1) { const la: [number, number] = [t.d[1], -t.d[0]], up = [-t.d[0] * c / hip, -t.d[1] * c / hip, g / hip] as V3, baja = S.zanca == 'cremallera' ? hz / 2 : hz / 2 - .03;
      for (let i = 0; i < nZ; i++) { const k = -S.aEsc / 2 + b / 2 + (S.aEsc - b) * i / (nZ - 1), a: V3 = [t.o[0] + la[0] * k, t.o[1] + la[1] * k, t.o[2]], q = (s: number, z: number): V3 => [a[0] + t.d[0] * s + up[0] * -baja, a[1] + t.d[1] * s + up[1] * -baja, a[2] + z + up[2] * -baja]; pon('Zanca', S.secZan, q(0, c - ePel), q((t.n - 1) * g, t.n * c - ePel), up, 5, { l: (() => { const u = perfil(S.zanca == 'cremallera', t.n, c, g, hz, ePel).map(([s, z]) => (s * g + z * c) / hip); return Math.max(...u) - Math.min(...u) })(), corte: S.zanca == 'cremallera' ? 'Con recortes de la plantilla' : `Extremos a ${f(Math.atan(c / g) * 180 / Math.PI, 0)}°` }) } }
    { const lz = luzZ * g / hip, R = resiste(S.secZan, 1, b, Math.max(.02, garg), S.fb, S.E); rev.push({ id: 'zan', nom: 'Zancas', u: uViga(S.qEsc * S.aEsc / (nZ == 2 ? 2 : nZ - 1), lz, R.Mr, R.EI, 360), det: '' }); const r = rev[rev.length - 1]; r.det = `${nZ} de ${S.secZan}, luz horizontal de ${f(luzZ * g / hip)} m${S.zanca == 'cremallera' ? `, quedan ${f(garg * 100, 1)} cm de madera bajo el recorte` : ''}` }
    if (S.zanca == 'cremallera' && garg < .125) aviso(`El recorte deja solo ${f(garg * 100, 1)} cm de madera en la zanca y conviene dejar 12,5 cm. Usa una pieza más alta o zancas enteras.`);
    const I = g * ePel ** 3 / 12, Wp = g * ePel ** 2 / 6; rev.push({ id: 'pel', nom: 'Peldaños', u: Math.max(PISADA * luzP / 4 / (Wp * S.fb * 1000), PISADA * 1000 * (luzP * 1000) ** 3 / (48 * S.E * I * 1e12) / (luzP * 1000 / 240)), det: `De ${S.ePel} mm, ${f(luzP)} m entre zancas, con ${fp(PISADA / G)} kg al centro` });
    if (g < OGUC.huella - 1e-9 || c > OGUC.cMax + 1e-9 || c < OGUC.cMin - 1e-9 && nC > 1 && hE / (nC - 1) <= OGUC.cMax + 1e-9) aviso(`Huella ${f(g * 100, 1)} y contrahuella ${f(c * 100, 1)} cm. La referencia de la OGUC es huella de 28 cm o más y contrahuella entre 13 y 18 cm.`);
    if (blondel < .6 - 1e-9 || blondel > .64 + .005) aviso(`Dos contrahuellas más una huella suman ${f(blondel * 100, 0)} cm. El paso cómodo queda entre 60 y 64 cm: cambia la huella.`);
    if (S.aEsc < .8) aviso('Con menos de 80 cm de ancho cuesta subir muebles.'); if (S.forma == 'recta' && nC > 18) aviso(`Son ${nC} contrahuellas seguidas. Agrega un descanso.`);
    if (ter) { const m = lad == 'F' ? W : F, x = S.xE; if (x - S.aEsc / 2 < -1e-6 || x + S.aEsc / 2 > m + 1e-6) error('La escalera se sale del borde de la terraza. Muévela o hazla más angosta.') }
  }
  /* --- terraza --- */
  const eT = S.eTab / 1000, hj = alto(S.secPiso), hMa = alto(S.secMae), zV = h - eT - hj / 2, zM = h - eT - hj - hMa, nFil = ter ? casa1 ? S.nFil : Math.max(2, S.nFil) : 0, fil = Array.from({ length: nFil }, (_, i) => casa1 ? -(F - S.vol) * (i + 1) / nFil : -S.vol - (F - 2 * S.vol) * i / (nFil - 1)), luzV = ter ? casa1 ? (F - S.vol) / nFil : (F - 2 * S.vol) / (nFil - 1) : 0;
  const nPx = ter ? Math.max(1, Math.ceil((W - .3) / S.sepPil - 1e-6)) : 0, luzPil = ter ? (W - .3) / nPx : 0, xs = ter ? Array.from({ length: nPx + 1 }, (_, i) => -W / 2 + .15 + luzPil * i) : [], pil: { x: number; y: number; h: number }[] = ter ? fil.flatMap(y => xs.map(x => ({ x, y, h: zM + baja(x, y) }))) : [], nV = ter ? Math.ceil((W - b) / S.sepPiso) : 0, sj = ter ? (W - b) / nV : 0;
  if (ter) {
    if (zM < .08) error(`Con ${f(h)} m de alto no caben el piso y sus vigas: faltan ${f(.08 - zM)} m. Usa vigas más bajas o sube la terraza.`); if (F - S.vol * (casa1 ? 1 : 2) < .5) error('El volado es muy largo para el fondo de la terraza.');
    fil.forEach(y => pon('Viga maestra (doble)', S.secMae, [-W / 2, y, zM + hMa / 2], [W / 2, y, zM + hMa / 2], Z, 2, { n: 2, paso: luzPil })); if (casa1) pon('Larguero apernado a la casa', S.secPiso, [-W / 2, -b / 2, zV], [W / 2, -b / 2, zV], Z, 2);
    for (let i = 0; i <= nV; i++) pon('Viga de piso', S.secPiso, [-W / 2 + b / 2 + sj * i, -F + b, zV], [-W / 2 + b / 2 + sj * i, -b, zV], Z, 3, { paso: luzV }); pon('Borde', S.secPiso, [-W / 2, -F + b / 2, zV], [W / 2, -F + b / 2, zV], Z, 3); if (!casa1) pon('Borde', S.secPiso, [-W / 2, -b / 2, zV], [W / 2, -b / 2, zV], Z, 3);
    viga('piso', 'Vigas de piso', S.qUso * sj, luzV, S.secPiso, 1, 360, S.vol > .05 ? ` y volado de ${f(S.vol)} m` : ''); if (S.vol > .05) { const r = resiste(S.secPiso, 1, b, hj, S.fb, S.E); rev.push({ id: 'vol', nom: 'Volado', u: Math.max(S.qUso * sj * S.vol ** 2 / 2 / r.Mr, S.qUso * sj * (S.vol * 1000) ** 4 / (8 * r.EI) / (S.vol * 1000 / 180)), det: `${S.secPiso} pasa ${f(S.vol)} m más allá de la viga` }) }
    const wM = S.qUso * (casa1 ? nFil == 1 ? F * F / 2 / (F - S.vol) : luzV : F / nFil * 1.1); viga('mae', 'Vigas maestras', wM, luzPil, S.secMae, 2, 300);
    const It = eT ** 3 / 12 * (S.bTab / 1000), Wt = eT * eT / 6 * (S.bTab / 1000); rev.push({ id: 'tab', nom: 'Tablas del piso', u: Math.max(PISADA * sj * 1000 / 5 / (Wt * S.fb * 1e6), PISADA * 1000 * (sj * 1000) ** 3 / (66 * S.E * It * 1e12) / (sj * 1000 / 240)) * .7, det: `${S.eTab} × ${S.bTab} mm sobre vigas cada ${f(sj)} m, repartiendo la pisada con la tabla vecina` });
  }
  /* descanso: marco sobre cuatro postes */
  if (desc) { const d = desc, z = d.z - ePel - alto('2x6') / 2, zp = d.z - ePel - alto('2x6'); for (const y of [d.y0 + b / 2, d.y1 - b / 2]) pon('Marco de descanso', '2x6', [d.x0, y, z], [d.x1, y, z], Z, 5); const m = Math.max(2, Math.ceil((d.x1 - d.x0) / .4)); for (let i = 0; i <= m; i++) { const x = d.x0 + b / 2 + (d.x1 - d.x0 - b) * i / m; pon('Marco de descanso', '2x6', [x, d.y0 + b, z], [x, d.y1 - b, z], Z, 5) } for (const x of [d.x0 + .08, d.x1 - .08]) for (const y of [d.y0 + .08, d.y1 - .08]) inte ? pon('Poste de descanso', '4x4', [x, y, 0], [x, y, zp], [1, 0, 0], 5) : pil.push({ x, y, h: zp + baja(x, y) }) }

  /* --- barandas: recorridos con su largo --- */
  type Rec = { a: V3; b: V3; inc: boolean }; const recs: Rec[] = [], hCae = h + la0.desn, pide = hCae > OGUC.sinBaranda;
  if (S.bar == 'si') {
    if (ter) { const hue = esc ? { l: lad, a: S.xE - S.aEsc / 2, b: S.xE + S.aEsc / 2 } : null, m = (l: string, L: number, p: (u: number) => V3) => { const t: [number, number][] = hue?.l == l ? [[0, hue.a], [hue.b, L]] : [[0, L]]; t.forEach(([a, b]) => { if (b - a > .08) recs.push({ a: p(a), b: p(b), inc: false }) }) }, e = .05; m('F', W, u => [u - W / 2, -F + e, h]); m('D', F, u => [W / 2 - e, -u, h]); m('I', F, u => [-W / 2 + e, -u, h]); if (!casa1) m('P', W, u => [u - W / 2, -e, h]) }
    if (esc) for (const t of tramosE) if (t.o[2] - z0 + t.n * c > .6) { const la: [number, number] = [t.d[1], -t.d[0]]; for (const s of [-1, 1]) { const k = s * (S.aEsc / 2 - .045); recs.push({ a: [t.o[0] + la[0] * k, t.o[1] + la[1] * k, t.o[2] + c], b: [t.o[0] + la[0] * k + t.d[0] * (t.n - 1) * g, t.o[1] + la[1] * k + t.d[1] * (t.n - 1) * g, t.o[2] + t.n * c], inc: true }) } }
    if (desc) { const d = desc, q = L ? [ds[1], -ds[0]] : null, z = d.z, la: [number, number] = [ds[1], -ds[0]], mx = (d.x0 + d.x1) / 2, my = (d.y0 + d.y1) / 2, A = S.aEsc / 2 - .045, Pd = (L ? S.aEsc : S.dDes) / 2; const lado = (s: number) => recs.push({ a: [mx + la[0] * A * s - ds[0] * Pd, my + la[1] * A * s - ds[1] * Pd, z], b: [mx + la[0] * A * s + ds[0] * Pd, my + la[1] * A * s + ds[1] * Pd, z], inc: false }); if (q) { lado(1); recs.push({ a: [mx - ds[0] * (Pd - .045) - la[0] * Pd, my - ds[1] * (Pd - .045) - la[1] * Pd, z], b: [mx - ds[0] * (Pd - .045) + la[0] * Pd, my - ds[1] * (Pd - .045) + la[1] * Pd, z], inc: false }) } else { lado(1); lado(-1) } }
  }
  const postes: V3[] = []; let lBar = 0, nBal = 0, sepB = 0; const hB = (r: Rec) => r.inc ? Math.max(OGUC.barEsc, S.hBar - .15) : S.hBar;
  recs.forEach(r => { const l = Math.hypot(r.b[0] - r.a[0], r.b[1] - r.a[1], r.b[2] - r.a[2]), lh = Math.hypot(r.b[0] - r.a[0], r.b[1] - r.a[1]), n = Math.max(1, Math.ceil(l / 1.5 - 1e-6)), hb = hB(r); sepB = Math.max(sepB, l / n); lBar += l; nBal += Math.max(0, Math.ceil(lh / (OGUC.paso + .03 - .01)) - 1 - (n - 1));
    for (let i = 0; i <= n; i++) { const p: V3 = [0, 1, 2].map(k => r.a[k] + (r.b[k] - r.a[k]) * i / n) as V3; if (!postes.some(q => Math.hypot(q[0] - p[0], q[1] - p[1], (q[2] - p[2]) / 3) < .16)) { postes.push(p); pon('Poste de baranda', '4x4', [p[0], p[1], p[2] - .18], [p[0], p[1], p[2] + hb], [1, 0, 0], 6) } }
    pon('Pasamanos', '2x4', [r.a[0], r.a[1], r.a[2] + hb], [r.b[0], r.b[1], r.b[2] + hb], [r.b[1] == r.a[1] ? 0 : 1, r.b[1] == r.a[1] ? 1 : 0, 0], 6); pon('Riel de baranda', '2x4', [r.a[0], r.a[1], r.a[2] + .1], [r.b[0], r.b[1], r.b[2] + .1], Z, 6) });
  if (S.bar != 'si' && pide) error(`Con ${f(hCae)} m de altura la baranda es obligatoria: la OGUC la pide desde 1 m.`);
  if (recs.length) { const Mb = OGUC.fuerza * sepB * S.hBar; rev.push({ id: 'bar', nom: 'Postes de baranda', u: Mb / (.09 ** 3 / 6 * S.fb * 1.33 * 1000), det: `4x4 cada ${f(sepB)} m, con 50 kg por metro empujando arriba. Cada uno necesita 2 pernos de 12 mm` }) }

  /* --- lista y compra --- */
  const largos = (s: string) => { const a = [...S.disp[s] ?? []].sort((p, q) => p - q); return a.length ? a : [3.2] }, ag = new Map<string, Pieza>(), tro: Record<string, { l: number; nom: string }[]> = {}, sinL = new Set<string>(), corta = new Map<string, number>(); let empalmes = 0;
  palos.forEach((p, i) => { const l = Math.ceil(p.l * 1000 - 1e-6) / 1000, k = `${p.nom}|${p.s}|${l}`, ls = largos(p.s), max = ls[ls.length - 1], tr = l > max + 1e-6 ? tramos(l, max, p.paso) : undefined, x = ag.get(k); if (!(S.disp[p.s] ?? []).length) sinL.add(p.s); if (tr) { empalmes += (tr.length - 1) * p.n; if (!/^(Viga|Borde|Larguero|Pasamanos|Riel)/.test(p.nom)) corta.set(`${p.nom}|${p.s}`, Math.max(l, corta.get(`${p.nom}|${p.s}`) ?? 0)) } x ? x.n += p.n : ag.set(k, { s: p.s, nom: p.nom, n: p.n, l, corte: p.corte, tr }); if (!rapido) for (let j = 0; j < p.n; j++) (tr ? tramos(l, max, p.paso, (i + j) % 2 == 1) : [l]).forEach(q => (tro[p.s] ??= []).push({ l: Math.min(q, max), nom: p.nom })) });
  const piezas = [...ag.values()], compra: Record<string, Compra> = {}; if (!rapido) for (const s in tro) compra[s] = repartir(tro[s], largos(s)); if (sinL.size) error(`No marcaste ningún largo para ${[...sinL].join(', ')}. Márcalo en «Qué tienes disponible».`); corta.forEach((l, k) => { const [nom, s] = k.split('|'); aviso(`${nom}: mide ${f(l)} m y el largo máximo que marcaste en ${s} es ${f(largos(s).slice(-1)[0], 1)} m. No conviene empalmarla: agrega un descanso o consigue un largo mayor.`) });

  /* --- pesos y fundación --- */
  const nPel = tramosE.reduce((a, t) => a + t.n - 1, 0), aTer = ter ? W * F : 0, aDes = desc ? (desc.x1 - desc.x0) * (desc.y1 - desc.y0) : 0, kPal = (re: RegExp) => suma(palos.filter(p => re.test(p.nom)), p => p.l * p.n * kgm(p.s)), items = ([['Terraza', kPal(/maestra|piso|Borde|Larguero/) + aTer * eT * 500], ['Escalera', kPal(/Zanca|descanso/) + nPel * S.aEsc * (g + .02) * ePel * 500 + aDes * ePel * 500], ['Barandas', kPal(/baranda|Pasamanos/) + nBal * hBalKg]] as [string, number][]).filter(x => x[1] > 0), casa = suma(items, x => x[1]);
  const npil = pil.length, hP = Math.max(.05, ...pil.map(p => p.h)), sP = { ...S, hPil: hP }, ldr = { ...la0, p: pil, hMax: hP, hMin: Math.max(.05, Math.min(hP, ...pil.map(p => p.h))) }, Pz = pilote(sP), pn = S.nieve, qMay = Math.max(S.qUso - .4, pn), kn = (Pz.kg - Pz.vEnt * 1600) * G, dT = ter ? items[0][1] * G / aTer : 0;
  const trib = ter ? (casa1 ? nFil == 1 ? F * F / 2 / (F - S.vol) : luzV : F / nFil) * luzPil : 0, rEsc = esc ? S.qEsc * S.aEsc * luzZ * g / hip / 2 : 0, N = Math.max((dT + qMay) * trib + (ter && esc ? rEsc / 2 : 0), desc ? (S.qEsc * aDes + 2 * rEsc) / 4 : 0) + kn, res = { casa, fund: Pz.kg * npil, uso: ((S.qUso - .4) * aTer + (esc ? S.qEsc * S.aEsc * run * .5 : 0)) / G, nieve: pn * aTer / G, N, s: N / Pz.area, q: admisible(S), u: null as number | null, as: hundimiento(N / Pz.area, Math.sqrt(Pz.area), S.suelo) }; res.u = npil ? res.q > 0 ? res.s / res.q : null : 0;
  const lat: Lateral = { rev: [], lin: [], tens: 0, largoT: 0 }, C = coef(S, S.arr == 'si' ? 3 : 2), Fs = C * (casa + .25 * res.uso) * G, Fw = .6 * 1.1 * S.viento * Math.max(W, F) * .4; lat.lin = lineas(S, S.arr == 'si' ? 3 : 2, Fs, Fw);
  if (npil) { const a = apoyosLadera(sP, Pz, ldr, luzPil || 1, { s: casa1 && ter ? Fs / 2 : Fs, w: Fw }, npil, casa * G / npil + kn, casa * G / npil * 1.5 + .25 * qMay * trib + kn); lat.rev.push(...a.rev); lat.tens = a.tens; lat.largoT = a.largoT;
    if (/madera|dado/.test(S.tipoPil) && hP > .3) { const d = S.tipoPil == 'dado' ? .09 : S.dMad * .886; rev.push({ id: 'pos', nom: 'Postes', u: (N - kn) / 1000 / (d * d) / pandeo(hP, d, S.fc, S.E), det: `Sobresalen ${f(hP)} m y cargan ${fp((N - kn) / G)} kg` }) }
    if (S.tipoPil != 'dado' && Pz.t > S.ePil - .05) error(`La base de ${f(Pz.t)} m de espesor no cabe en ${f(S.ePil)} m de profundidad. Profundiza los apoyos.`); if (res.u === null) error('En suelo blando, orgánico o de relleno no se puede suponer una resistencia. Haz un estudio de suelo y escribe su resultado.'); else if (res.u > 1) aviso(`Suelo: la fundación apoya con ${f(res.s, 0)} kPa y el terreno admite ${f(res.q, 0)} kPa. Ensancha las bases o agrega apoyos.`) }
  const vLar = ter && casa1 ? (dT + qMay) * F / 2 : 0, sPer = vLar ? Math.min(.6, Math.floor(PERNO * 2 / vLar * 20) / 20) : 0, nPer = vLar ? 2 * (Math.ceil(W / sPer) + 1) : 0; // de a dos, uno sobre otro
  if (vLar && sPer < .2) aviso('El larguero necesita pernos demasiado juntos. Agrega una fila de postes junto a la casa.');
  av.push(...avisosLat(lat)); avisosLadera(S, ldr).forEach(aviso); rev.filter(r => r.u > 1).forEach(r => aviso(`${r.nom}: la medida elegida queda corta (uso ${f(r.u * 100, 0)} %). ${r.det}.`));
  return { av, rev, lat, palos, piezas, compra, empalmes, items, res, Pz, npil, pil, ter, esc, inte, nZ, casa1, lad, nC, c, g, hE, z0, ldr, blondel, conDes, n1, n2, L, tramosE, desc, run, garg, hip, hz, luzP, luzZ, nPel, ePel, eT, hj, hMa, zV, zM, fil, xs, luzV, luzPil, sj, nV, recs, postes, lBar, nBal, hB, pide, aTer, aDes, aEsc: esc ? run * S.aEsc : 0, sPer, nPer, vLar, st, b, alto, hP, volMad: suma(palos, p => p.l * p.n * an(p.s) * alto(p.s)) + aTer * eT + (nPel * S.aEsc * g + aDes) * ePel };
}
const hBalKg = .9 * .03 * .03 * 500;
export type Modelo = ReturnType<typeof modelo>;

export function materiales(S: Estado, M: Modelo): Grupo[] {
  const k = 1 + S.merma / 100, G1: Grupo[] = [], G2 = (t: string) => { const o: Grupo = { t, i: [] }; G1.push(o); return (id: string, nom: string, c: number, u: string, det = '') => { if (c > 1e-9) o.i.push({ id, nom, c: /^(un|kg|sacos)$/.test(u) ? Math.ceil(c - 1e-6) : Math.ceil(c * 10 - 1e-6) / 10, u, det }) } };
  let a = G2('Fundación'); if (M.npil) { const hs = M.pil.map(p => ({ h: p.h, n: 1 })), pro = suma(hs, x => x.h) / hs.length, var1 = Math.max(...hs.map(x => x.h)) - Math.min(...hs.map(x => x.h)) > .05, Q = { ...S, hPil: var1 ? pro : M.hP }; matPilotes(a, Q, pilote(Q), M.npil, k, M.lat, var1 ? hs : undefined) } if (M.esc && !M.inte) a('zapa', 'Dado o losa de apoyo al pie de la escalera', 1, 'un', `De ${f(S.aEsc + .2)} × 0,40 × 0,20 m de concreto`);
  a = G2('Madera'); for (const s of ['4x4', ...SECS]) { const c = M.compra[s]; if (c) for (const l of [...new Set(c.bs.map(q => q.cap))].sort((x, y) => x - y)) a(`m${s}-${l}`, `Madera ${s} ${M.inte ? 'seca' : 'impregnada'} de ${f(l, 1)} m`, c.bs.filter(q => q.cap == l).length, 'un', s == '4x4' ? 'Sección real 90 × 90 mm' : `Sección real ${M.st.b} × ${M.st.h[s]} mm`) }
  a('tab', `Tabla de terraza de ${S.eTab} × ${S.bTab} mm`, M.aTer / ((S.bTab + 5) / 1000) * k, 'm', `${f(M.aTer, 1)} m² con 5 mm de separación`); a('pel', `Tablón para peldaños de ${S.ePel} mm`, (M.nPel * S.aEsc * (M.g + .02) + M.aDes) * k, 'm²', M.nPel ? `${M.nPel} peldaños de ${f(S.aEsc)} × ${f(M.g + .02)} m${M.desc ? ' y el descanso' : ''}` : ''); a('ctr', 'Tabla de 19 mm para contrahuellas', S.contra == 'si' ? M.nC * S.aEsc * M.c * k : 0, 'm²'); a(S.bal == 'quila' ? 'balq' : 'bal', S.bal == 'quila' ? 'Vara de quila o colihue de 30 mm, para barrotes' : 'Barrote de 30 × 30 mm', M.nBal * (S.hBar - .15) * k, 'm', `${M.nBal} barrotes con ${f(OGUC.paso * 100, 1)} cm libres como máximo`);
  a = G2('Uniones y fijaciones'); a('lar', 'Perno o tirafondo de 12 mm con golilla, larguero a la casa', M.nPer, 'un', `De a dos, cada ${f(M.sPer)} m, a la estructura del piso y no al revestimiento`); a('cha', 'Forro metálico sobre el larguero', M.casa1 && M.ter ? S.W * 1.1 : 0, 'm', 'Impide que el agua entre a la casa'); a('esq', 'Soporte metálico para viga de piso', M.ter ? (M.nV + 1) * (M.casa1 ? 1 : 0) : 0, 'un'); a('esz', 'Soporte metálico para zanca', M.esc ? M.nZ * M.tramosE.length : 0, 'un'); a('ang', 'Ángulo de apoyo para peldaño', S.zanca == 'cajon' ? M.nPel * 2 : 0, 'un'); a('pba', 'Perno M12 con golillas para poste de baranda', M.postes.length * 2, 'un'); a('emp', 'Placa para empalme sobre apoyo', M.empalmes * 2, 'un'); a('tin', 'Tornillo inoxidable o galvanizado para terraza', M.aTer * 40 + M.nPel * 3 * M.nZ + M.nBal * 2, 'un', 'Dos por tabla en cada viga'); a('clv', 'Clavo estructural', M.volMad * 5, 'kg'); a('ace', 'Aceite o protector para madera exterior', (M.aTer + M.aDes + M.nPel * S.aEsc * M.g + M.lBar) * 2 / 9, 'L', 'Dos manos, 9 m² por litro'); a('cin', 'Cinta antideslizante para peldaños', M.nPel * S.aEsc, 'm');
  return G1.filter(x => x.i.length);
}

export function corrige(S0: Estado): Estado {
  const S = clon(S0), hay = (k: string) => (S.disp[k] ?? []).length > 0, sube = (k: 'secPiso' | 'secMae' | 'secZan') => { const n = SECS.slice(SECS.indexOf(S[k]) + 1).find(hay); if (!n) return false; S[k] = n; return true }, baja = (k: 'sepPiso' | 'sepPil', m: number, d: number) => { if (S[k] - d < m - 1e-9) return false; S[k] = red(S[k] - d); return true };
  const ter = S.que == 'ter' || S.que == 'ambas', hE = modelo(S, true).hE; if (S.desn && ter && S.tipoPil == 'dado') S.tipoPil = 'madera';
  if (S.h + (ter ? S.desn : 0) > OGUC.sinBaranda) S.bar = 'si'; S.hBar = Math.max(OGUC.bar, S.hBar);
  if (S.que != 'ter') { if (S.cMax > OGUC.cMax || hE / Math.ceil(hE / S.cMax - 1e-9) < OGUC.cMin) S.cMax = OGUC.cMax; if (S.desn && ter) { let m = 9; const q = clon(S); for (const cm of [S.cMax, .18, .17, .16, .15, .14]) for (let i = 0; i <= 16; i++) { q.cMax = cm; q.huella = red(OGUC.huella + i * .005); const M = modelo(q, true), d = Math.abs(M.blondel - .62) + (M.c < OGUC.cMin ? 1 : 0); if (d < m - 1e-9 && (m > .02 || d > .02)) { m = d; S.huella = q.huella; S.cMax = cm } } } else for (let i = 0; i < 3; i++) { const c = S.h / Math.max(1, Math.ceil(S.h / S.cMax - 1e-9)), g = Math.min(.36, Math.max(OGUC.huella, S.huella)); S.huella = red(2 * c + g < .6 ? .6 - 2 * c + .004 : 2 * c + g > .64 ? Math.max(OGUC.huella, .64 - 2 * c) : g) } if (S.que == 'ambas') { const m = S.esc == 'F' ? S.W : S.F; S.aEsc = Math.min(S.aEsc, m); S.xE = red(Math.min(m - S.aEsc / 2, Math.max(S.aEsc / 2, S.xE))) } }
  for (let i = 0; i < 120; i++) {
    const M = modelo(S, true), u = (id: string) => M.rev.find(r => r.id == id)?.u ?? 0; let c = false; const pon = (x: boolean) => { c = x || c };
    if (M.av.some(a => /volado es muy/.test(a.t)) && S.vol > .05) { S.vol = red(Math.max(0, S.vol - .1)); c = true }
    if (M.av.some(a => /no caben el piso/.test(a.t))) { const i = SECS.indexOf(S.secMae), j = SECS.indexOf(S.secPiso); if (i > 0) { S.secMae = SECS[i - 1]; S.sepPil = red(Math.max(1, S.sepPil - .2)); c = true } else if (j > 0) { S.secPiso = SECS[j - 1]; if (S.nFil < 4) S.nFil++; c = true } if (c) continue }
    if (u('piso') > 1) pon((M.zM > .13 && sube('secPiso')) || (S.nFil < 4 && (S.nFil++, true)) || baja('sepPiso', .3, .05)); if (u('vol') > 1) { S.vol = red(S.vol - .1); c = true } if (u('mae') > 1) pon((M.zM > .13 && sube('secMae')) || baja('sepPil', 1, .1)); if (u('tab') > 1) { if (S.eTab < 40) { S.eTab += 4; c = true } else pon(baja('sepPiso', .3, .05)) }
    if (u('zan') > 1 || M.av.some(a => /El recorte deja/.test(a.t))) { if (sube('secZan')) c = true; else if (S.zanca == 'cremallera') { S.zanca = 'cajon'; S.nZan = 2; c = true } else if (S.forma == 'recta' && M.nC > 3) { S.forma = 'descanso'; c = true } else if (S.nZan < 4) { S.nZan++; c = true } }
    if (M.av.some(a => /^Zanca: mide|contrahuellas seguidas/.test(a.t)) && S.forma == 'recta') { S.forma = 'descanso'; c = true }
    if (u('pel') > 1) { if (S.zanca == 'cremallera' && S.nZan < 4) { S.nZan++; c = true } else if (S.ePel < 60) { S.ePel += 4; c = true } }
    if (M.av.some(a => /larguero necesita/.test(a.t)) && S.nFil < 4) { S.lado = 'suelta'; S.nFil = Math.max(2, S.nFil); c = true }
    if (u('pos') > 1) { if (S.tipoPil == 'dado') { S.tipoPil = 'madera'; c = true } else if (S.dMad < .3) { S.dMad = red(S.dMad + .05); c = true } else pon(baja('sepPil', 1, .1)) }
    if (M.npil && S.tipoPil != 'dado' && M.Pz.t > S.ePil - .05) { S.ePil = red(M.Pz.t + .1); c = true }
    if (M.npil && ((M.res.u ?? 0) > 1 || uLat(M.lat, FUNDA) > 1)) { if (S.arr != 'si' && uLat(M.lat, FUNDA) > 1 && S.h > .8) { S.arr = 'si'; c = true } else if (S.base < (S.tipoPil == 'dado' ? .6 : 1.2) - 1e-9) { S.base = red(S.base + .05); c = true } else if (S.tipoPil == 'dado') { S.tipoPil = 'madera'; c = true } else if (S.ePil < 1.6) { S.ePil = red(S.ePil + .1); c = true } else pon(baja('sepPil', 1, .1)) }
    if (!c) break;
  }
  return modelo(S, true).av.length > modelo(S0, true).av.length ? clon(S0) : S;
}
