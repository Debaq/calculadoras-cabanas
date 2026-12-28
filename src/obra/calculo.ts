/** Organización de la obra: tareas con sus horas, orden, calendario, compras y fletes. No depende de la pantalla.
 *  Los rendimientos son supuestos propios, editables: horas de una persona (HH) por unidad, con práctica básica. */
import { suma } from '../comun/util';
import type { Sis } from '../calor/calculo';
export interface Datos { k: string; n: string; tipo: string; piso: number; muro: number; techo: number; vanos: number; banos: number; dorm: number; /** m² de tabiques de la yurta */ tab?: number; /** la casa no se calienta con leña ni pellet en una estufa comprada: no hay cañón que instalar */ sinEst?: true; /** muro grueso: m², horas por m² y lo que tapa del marco */ nat?: { n: string; q: number; r: number; tapa: number }; apoyos: number; losa: number; kg: number; kgF: number; /** m² de terraza, contrahuellas y metros de baranda */ ter?: number; pel?: number; bar?: number; cont?: number; hu?: Hu; /** cantidad de cada sistema de calefacción elegido */ ca?: Partial<Record<Sis, number>> }
/** Huerta y animales: estanque, m² de bancales y de invernadero, m² de caseta, m de malla, cajones, frutales y m de leñera */
export type Hu = Record<'llu' | 'hue' | 'inv' | 'gal' | 'mal' | 'com' | 'fru' | 'len', number>;
export interface Est { casa: string; man: number[]; ini: string; gente: number; hora: number; dias: string; lluvia: number; plazo: number; valor: number; camion: string; r: Record<string, number>; no: string[]; hecho: string[]; listo: string[]; /** suma la huerta */ hue: boolean; /** suma la calefacción */ cal: boolean; /** lo terminado y lo quitado de las demás casas */ por?: Record<string, { hecho: string[]; no: string[] }> }
export interface Tarea { id: string; n: string; u: string; q: number; r: number; /** personas que caben a la vez */ max: number; /** se detiene con lluvia */ ext: boolean; dep: string[]; /** días corridos de espera al terminar */ cura: number; compra: string }
export interface Prog extends Tarea { hh: number; per: number; a: number; b: number; ini: number; fin: number }
export const LIM: Record<string, [number, number]> = { gente: [1, 12], hora: [2, 12], lluvia: [0, 70], plazo: [0, 60], valor: [0, 1e6] };
export const DIAS: Record<string, { n: string; d: number[] }> = { lv: { n: 'Lunes a viernes', d: [1, 2, 3, 4, 5] }, ls: { n: 'Lunes a sábado', d: [1, 2, 3, 4, 5, 6] }, fs: { n: 'Solo fines de semana', d: [0, 6] }, todos: { n: 'Todos los días', d: [0, 1, 2, 3, 4, 5, 6] } };
export const CAM: Record<string, { n: string; kg: number; m3: number }> = { cta: { n: 'Camioneta (800 kg)', kg: 800, m3: 2.5 }, tres: { n: 'Camión 3/4 (4.000 kg)', kg: 4000, m3: 18 }, diez: { n: 'Camión de 10 toneladas', kg: 10000, m3: 40 } };
const es = (D: Datos, re: RegExp) => re.test(D.tipo);

/** Tareas en orden. Las que quedan con cantidad cero no aparecen. */
export function tareas(D: Datos): Tarea[] {
  const t = (id: string, n: string, u: string, q: number, r: number, max: number, ext: boolean, dep: string[], compra = '', cura = 0): Tarea => ({ id, n, u, q, r, max, ext, dep, cura, compra }), B = Math.max(0, D.banos);
  const lista = (o: Tarea[]) => { const ok = o.filter(x => x.q > 1e-6), ids = new Set(ok.map(x => x.id)); ok.forEach(x => { x.dep = x.dep.filter(d => ids.has(d)) }); return ok };
  if (es(D, /Escalera/)) return lista([t('faena', 'Preparar el terreno y trazar', 'obra', 1, 6, 3, true, []), t('pil', 'Apoyos', 'un', D.apoyos, 4, 3, true, ['faena'], 'Áridos, cemento y postes', D.losa ? 7 : 0), t('piso', 'Vigas de la terraza', 'm²', D.ter ?? 0, 1.2, 4, true, ['pil'], 'Madera de estructura'), t('tab', 'Tablas del piso', 'm²', D.ter ?? 0, .9, 3, true, ['piso'], 'Tablas y tornillos'), t('esc', 'Escalera', 'contrahuella', D.pel ?? 0, 1.8, 2, true, ['piso', 'pil'], 'Zancas y peldaños'), t('bar', 'Barandas', 'm', D.bar ?? 0, 2, 3, true, ['tab', 'esc'], 'Postes, barrotes y pernos'), t('fin', 'Lijado y protector', 'm²', (D.ter ?? 0) + (D.pel ?? 0) * .4 + (D.bar ?? 0) * .6, .35, 3, true, ['bar'], 'Protector para madera')]);
  const ru = es(D, /ruedas/), co = es(D, /Container/), tr = es(D, /troncos/), yu = es(D, /Yurta/), dom = es(D, /Domo/), aA = es(D, /en A/), al = es(D, /árbol|Palafito/), bo = es(D, /Bodega/), env = D.muro + D.techo, base = ru ? 'remo' : D.losa ? 'losa' : 'pil', E = co ? ['mont'] : dom || yu || aA ? ['est'] : ['muro'];
  const o: Tarea[] = [t('faena', ru ? 'Preparar el lugar de trabajo' : bo ? 'Preparar el terreno y trazar' : 'Preparar el terreno, bodega y trazado', 'obra', 1, ru || bo ? 8 : 24, 3, true, []),
    ru ? t('remo', 'Remolque: nivelar, proteger y anclar', 'obra', 1, 16, 2, true, ['faena'], 'Remolque') : D.losa ? t('losa', 'Losa: excavar, moldaje, malla y hormigón', 'm²', D.losa, 2.2, 5, true, ['faena'], 'Áridos, cemento, malla y fierro', 7) : t('pil', al ? 'Apoyos en altura' : 'Pilotes: excavar y hormigonar', 'un', D.apoyos, al ? 9 : 5, 4, true, ['faena'], 'Áridos, cemento, fierro y pilotes', 7)];
  if (co) o.push(t('mont', 'Descarga y montaje de containers', 'un', D.cont ?? 1, 10, 4, true, [base], 'Containers, camión pluma y permisos de paso'), t('corte', 'Cortes, marcos y soldadura', 'm²', D.vanos, 7, 2, true, ['mont'], 'Tubos de acero y soldadura'), t('muro', 'Estructura interior', 'm²', D.muro, .5, 4, false, ['corte'], 'Perfiles o madera de 2x3'), t('techo', 'Sobretecho y sellos', 'm²', D.techo, .9, 3, true, ['corte'], 'Cubierta y sellos'));
  else {
    if (!D.losa) o.push(t('piso', 'Plataforma: vigas y tablero', 'm²', D.piso, 1.5, 4, true, [base], 'Vigas de piso, tableros y soportes')); const pi = D.losa ? base : 'piso';
    if (yu) o.push(t('est', 'Reja, corona y cabios', 'm²', D.piso, 1.6, 4, true, [pi], 'Listones, cabios, corona y cable'), t('techo', 'Forro, aislamiento y lona', 'm²', env, .35, 5, true, ['est'], 'Lona, forro, aislamiento y cúpula'));
    else if (dom) o.push(t('est', 'Cortar barras y armar el domo', 'm²', env, 1.3, 5, true, [pi], 'Barras y nodos'), t('techo', 'Cubierta', 'm²', env, .9, 4, true, ['est'], 'Cubierta y sellos'));
    else if (aA) o.push(t('est', 'Marcos en A y altillo', 'm²', env, 1, 5, true, [pi], 'Madera de los marcos y pernos'), t('techo', 'Tableros, barrera y cubierta', 'm²', D.techo || env * .7, .9, 4, true, ['est'], 'Tableros, barrera y cubierta'));
    else o.push(tr ? t('muro', 'Muros de troncos', 'm²', D.muro, 4.5, 5, true, [pi], 'Troncos secos, barras y sello') : t('muro', 'Muros: armar, levantar y emplacar', 'm²', D.muro, 1.1, 5, true, [pi], 'Madera de muros, tableros y conectores'), t('techo', 'Estructura de techo y cubierta', 'm²', D.techo, 1.7, 4, true, ['muro'], 'Madera de techo, barrera y cubierta'));
  }
  const cer = 'techo'; o.push(t('van', 'Puertas y ventanas', 'm²', D.vanos, yu ? 1.5 : 2.5, 2, true, [cer, ...E], 'Puertas, ventanas y cintas'));
  if (D.nat) o.push(t('nat', `Muro de ${D.nat.n[0].toLowerCase()}${D.nat.n.slice(1)}`, 'm²', D.nat.q, D.nat.r, 4, true, ['cer', 'van'], 'Fardos, adobes, tierra o piedra, amarras y cal'));
  if (!tr && !yu && !dom) o.push(t('ext', 'Revestimiento exterior', 'm²', co ? 0 : Math.max(0, D.muro - (D.nat?.tapa ?? 0)), .9, 3, true, ['van', 'nat'], 'Revestimiento y listones'));
  o.push(t('luz', 'Electricidad', 'm²', D.piso, bo ? .3 : .9, 2, false, [cer, ...E], 'Cables, tablero y artefactos'), t('agua', 'Agua, desagüe y fosa', 'baño', B, 45, 2, true, [base, cer], 'Tuberías, fosa y drenes'));
  if (bo) o.push(t('pint', 'Repisas y remates', 'm²', D.piso, .6, 2, false, ['ext', 'luz'], 'Repisas y protector para madera'));
  else {
  if (!yu) o.push(t('ais', 'Aislamiento y barrera de vapor', 'm²', (tr ? 0 : D.muro) + D.techo, .3, 4, false, ['van', 'luz', 'agua'], 'Aislamiento, barrera y cinta'), t('forro', 'Forro interior y tabiques', 'm²', (tr ? D.techo : env) + D.dorm * 8, .8, 4, false, ['ais'], 'Tableros o tablas interiores'));
  else if (D.tab) o.push(t('forro', 'Tabiques interiores', 'm²', D.tab, 1.2, 3, false, ['van', 'luz', 'agua'], 'Madera de 2x4, planchas y puertas interiores'));
  const ant = yu && !D.tab ? 'van' : 'forro'; o.push(t('bano', 'Baño y cocina', 'baño', B, 50, 2, false, [ant, 'agua'], 'Artefactos, cerámica y muebles'), t('pint', 'Piso terminado, pintura y remates', 'm²', D.piso, 1.8, 3, false, [ant, 'bano', 'ext', 'nat'], 'Piso, pintura y molduras'), t('est2', D.sinEst ? 'Pruebas y limpieza' : 'Estufa, pruebas y limpieza', 'obra', 1, D.sinEst ? 12 : 20, 2, false, ['pint', 'luz'], D.sinEst ? 'Detectores de humo y monóxido' : 'Estufa, cañón y detectores'));
  }
  const H = D.hu; if (H) o.push(t('glen', 'Leñera', 'm', H.len, 4, 2, true, ['faena'], 'Postes, madera y zinc de la leñera'), t('ghue', 'Huerta: bancales, tierra y riego', 'm²', H.hue, 1.2, 3, true, ['faena'], 'Tablas, compost y riego por goteo'), t('ginv', 'Invernadero', 'm²', H.inv, 4, 3, true, ['faena'], 'Postes, madera y cubierta del invernadero'), t('gcom', 'Compostera', 'cajón', H.com, 4, 2, true, ['faena'], 'Tablas y malla fina'),
    t('ggal', 'Gallinero: caseta', 'm²', H.gal, 9, 2, true, ['faena'], 'Madera, zinc y nidos'), t('gmal', 'Gallinero: patio cerrado', 'm', H.mal, .8, 3, true, ['ggal'], 'Malla y postes del gallinero'), t('gllu', 'Agua de lluvia: canaletas y estanque', 'obra', H.llu, 16, 2, true, ['techo'], 'Estanque, canaletas y tubos'), t('gfru', 'Plantar frutales', 'un', H.fru, 1, 3, true, ['faena'], 'Frutales, tutores y compost'));
  // sistemas de calefacción: nombre, unidad, horas por unidad, personas, afuera, de qué dependen y compra
  const C: Record<Sis, [string, string, number, number, boolean, string[], string]> = {
    trombe: ['Muro Trombe', 'm²', 12, 3, true, ['van'], 'Materiales del muro Trombe y su vidrio'], agua: ['Trombe con tambores de agua', 'tambor', 3, 2, false, ['van'], 'Tambores, repisa y vidrio'], aire: ['Colector de aire', 'm²', 4, 2, true, ['van', 'ext'], 'Policarbonato, malla y rejillas'], inver: ['Invernadero adosado', 'm²', 5, 3, true, ['van', 'ext'], 'Madera y cubierta del invernadero adosado'], piso: ['Piso que guarda calor', 'm²', 2.5, 3, false, ['techo'], 'Hormigón y aislante del piso'],
    cohete: ['Estufa cohete con banco', 't', 14, 3, false, ['van'], 'Ladrillo, tambor, ducto y arcilla'], chica: ['Cohete chica para afuera', 'un', 3, 1, true, ['faena'], 'Balde y caños'], rusa: ['Estufa rusa', 't', 12, 2, false, ['van'], 'Ladrillos, refractario y puerta'], campana: ['Estufa de campana', 't', 14, 2, false, ['van'], 'Ladrillos, refractario y puerta'], cocina: ['Muro caliente de la cocina', 't', 12, 2, false, ['van'], 'Cocina a leña y ladrillos'], masa: ['Muro de masa junto a la estufa', 't', 8, 2, false, ['van'], 'Ladrillos para la masa'],
    tubos: ['Tubos enterrados para el aire', 'm', .8, 3, true, ['faena'], 'Tubo liso, pozo, filtro y máquina'], serp: ['Agua caliente con la estufa', 'obra', 20, 2, false, ['van', 'agua'], 'Serpentín, estanque y válvulas'], losa: ['Piso radiante', 'm²', .9, 3, false, ['van', 'ais'], 'Tubo PEX, colector y aislante'], bomba: ['Bomba de calor con aire', 'un', 12, 2, false, ['luz'], 'Bomba de calor e instalador'], geo: ['Tubos en el suelo y bomba de calor', 'm²', .35, 4, true, ['faena'], 'Tubo, colector, bomba de calor y máquina']
  };
  for (const s of Object.keys(D.ca ?? {}) as Sis[]) { const x = C[s]; if (!x) continue; const y = t('k' + s, x[0], x[1], D.ca![s]!, x[2], x[3], x[4], x[5], x[6]), i = o.findIndex(z => z.id == 'pint'); if (s == 'losa' || s == 'piso') { o[i].dep.push(y.id); o.splice(i, 0, y) } else o.push(y) } // lo que va bajo el piso, antes de terminarlo
  return lista(o);
}

/* ---------- fletes de lo que va fuera de la casa ---------- */
/** kg y m³ por unidad de cada tarea. Son supuestos propios; la tierra del lugar no viaja. */
export const CARGA: { hu: Record<keyof Hu, [number, number]>; ca: Record<Sis, [number, number]> } = {
  hu: { llu: [650, 5], hue: [45, .07], inv: [20, .1], gal: [70, .3], mal: [4, .02], com: [45, .2], fru: [16, .06], len: [50, .15] },
  ca: { trombe: [620, .4], agua: [18, .25], aire: [18, .1], inver: [22, .1], piso: [245, .16], cohete: [1000, .65], chica: [20, .05], rusa: [1000, .65], campana: [1000, .65], cocina: [1000, .65], masa: [1000, .65], tubos: [6, .06], serp: [90, .5], losa: [14, .05], bomba: [90, .6], geo: [1.2, .01] }
};
export function carga(D: Datos) { const s = (o: object | undefined, k: Record<string, [number, number]>) => Object.entries(o ?? {}).reduce((a, [i, q]) => k[i] && q > 0 ? { kg: a.kg + q * k[i][0], m3: a.m3 + q * k[i][1] } : a, { kg: 0, m3: 0 }); return { hu: s(D.hu, CARGA.hu), ca: s(D.ca, CARGA.ca) } }

/* ---------- calendario: días como número desde 1970, sin horas ni husos ---------- */
export const aDia = (s: string) => { const [a, m, d] = s.split('-').map(Number), n = Date.UTC(a, m - 1, d) / 864e5; return Number.isFinite(n) ? n : NaN }, aFecha = (n: number) => new Date(n * 864e5), aISO = (n: number) => aFecha(n).toISOString().slice(0, 10);
const FIJOS = new Set(['01-01', '05-01', '05-21', '07-16', '08-15', '09-18', '09-19', '11-01', '12-08', '12-25']);
/** Domingo de Pascua (cálculo gregoriano). */
export const pascua = (y: number) => { const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, g = Math.floor((8 * b + 13) / 25), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), q = h + l - 7 * m + 114; return Date.UTC(y, Math.floor(q / 31) - 1, q % 31 + 1) / 864e5 };
export const feriado = (n: number) => { const p = pascua(aFecha(n).getUTCFullYear()); return FIJOS.has(aISO(n).slice(5)) || n == p - 1 || n == p - 2 };

export function programa(S: Est, D: Datos) {
  const T = tareas(D).filter(t => !S.no.includes(t.id)), ids = new Set(T.map(t => t.id)), sem = DIAS[S.dias].d, d0 = aDia(S.ini), dias: number[] = []; let sig = d0;
  const dia = (i: number) => { while (dias.length <= i) { if (sem.includes(aFecha(sig).getUTCDay()) && !feriado(sig)) dias.push(sig); sig++ } return dias[i] };
  // si se salta una tarea, quien la esperaba pasa a esperar a las anteriores
  const todas = new Map(tareas(D).map(t => [t.id, t])), deps = (t: Tarea): string[] => [...new Set(t.dep.flatMap(d => ids.has(d) ? [d] : deps(todas.get(d)!)))];
  const uso: number[] = [], out: Prog[] = [], fin = new Map<string, Prog>(); // casillas de medio día
  for (const t of T) {
    const r = S.r[t.id] ?? t.r, hh = t.q * r, per = Math.min(S.gente, t.max), n = Math.max(1, Math.ceil(hh / (per * S.hora) / (t.ext ? 1 - S.lluvia / 100 : 1) * 2 - 1e-9)); let a = 0;
    for (const d of deps(t)) { const p = fin.get(d)!; let x = p.b; if (p.cura) while (dia(Math.floor(x / 2)) <= p.fin + p.cura) x = (Math.floor(x / 2) + 1) * 2; a = Math.max(a, x) }
    for (let j = 0; j < n; j++) if ((uso[a + j] ?? 0) + per > S.gente) { a += j + 1; j = -1 }
    for (let j = 0; j < n; j++) uso[a + j] = (uso[a + j] ?? 0) + per; const p: Prog = { ...t, r, hh, per, a, b: a + n, ini: dia(Math.floor(a / 2)), fin: dia(Math.floor((a + n - 1) / 2)) }; out.push(p); fin.set(t.id, p);
  }
  const hh = suma(out, p => p.hh), ult = Math.max(d0, ...out.map(p => p.fin)), pri = Math.min(...out.map(p => p.ini), ult), c = CAM[S.camion], ex = carga(D), kg0 = D.kg + D.kgF, kg = kg0 + ex.hu.kg + ex.ca.kg, m3 = (D.muro + D.techo + D.piso) * .1 + kg0 / 900 + ex.hu.m3 + ex.ca.m3;
  const compras = out.filter(p => p.compra).map(p => ({ id: p.id, t: p.compra, para: p.n, usa: p.ini, pide: p.ini - S.plazo })).sort((a, b) => a.pide - b.pide);
  return { T: out, hh, ini: pri, fin: ult, sem: (ult - pri + 1) / 7, hab: Math.ceil(Math.max(0, ...out.map(p => p.b)) / 2), avance: hh ? suma(out.filter(p => S.hecho.includes(p.id)), p => p.hh) / hh : 0, costo: hh * S.valor, compras, kg, m3, ex, viajes: Math.ceil(Math.max(kg / c.kg, m3 / c.m3) - 1e-9) };
}
export type Plan = ReturnType<typeof programa>;

export interface Tramite { id: string; t: string; d: string; q: string }
export function tramites(D: Datos): Tramite[] {
  const o: Tramite[] = [], p = (id: string, t: string, q: string, d: string) => o.push({ id, t, q, d }), ru = es(D, /ruedas/), esc = es(D, /Escalera/);
  if (ru) p('rem', 'Inscripción y patente del remolque', 'Registro Civil y municipalidad', 'Revisa peso, luces y medidas en «Remolque y camino».');
  else { p('cip', 'Certificado de informaciones previas', 'Dirección de Obras Municipales', 'Dice qué se puede construir en el terreno: distancias a los deslindes, altura y superficie.'); p('dom', 'Permiso de edificación', 'Dirección de Obras Municipales', esc ? 'Pregunta si tu terraza lo necesita o basta un permiso de obra menor.' : 'Se pide antes de empezar, con un arquitecto patrocinante y el cálculo estructural.'); if (!esc) p('rec', 'Recepción definitiva', 'Dirección de Obras Municipales', `Se pide al terminar, antes de ${es(D, /Bodega/) ? 'usarla' : 'habitar'}.`) }
  if (!ru && !esc) p('rur', 'Terreno rural', 'SAG y Seremi de Vivienda', 'Consulta en la Dirección de Obras si tu caso necesita informe favorable.');
  if (es(D, /Palafito/)) p('mar', 'Uso de orilla o cauce', 'Capitanía de Puerto o Dirección General de Aguas', 'Playa, mar y lagos navegables piden concesión marítima. En un río se autoriza la obra en el cauce.');
  if (es(D, /Bodega/)) p('te1', 'Declaración eléctrica TE1', 'Superintendencia de Electricidad y Combustibles', 'Solo si lleva electricidad. La hace un instalador autorizado.'); else if (!esc) { p('san', 'Agua y alcantarillado particular', 'Seremi de Salud', 'Se necesita con pozo, vertiente o fosa séptica.'); p('te1', 'Declaración eléctrica TE1', 'Superintendencia de Electricidad y Combustibles', 'La hace un instalador autorizado.'); p('gas', 'Declaración de gas', 'Superintendencia de Electricidad y Combustibles', 'Solo si usas calefón o cocina con instalación de gas. La hace un instalador autorizado.') }
  p('con', 'Corta de árboles nativos', 'CONAF', 'Solo si vas a cortar o despejar bosque.'); return o;
}
export function herramientas(D: Datos): [string, string[]][] {
  const co = es(D, /Container/), al = es(D, /árbol|Palafito/), tr = es(D, /troncos/), o: [string, string[]][] = [
    ['Seguridad', ['Casco, lentes, guantes y protectores de oído', 'Zapatos de seguridad', 'Botiquín y extintor', ...(es(D, /Escalera|ruedas/) ? [] : ['Arnés con línea de vida para el techo', 'Andamio o escaleras firmes']), ...(al ? ['Plataforma o andamio para trabajar en altura'] : [])]],
    ['Medir y trazar', ['Huincha de 8 m y de 30 m', 'Nivel de burbuja y nivel de manguera o láser', 'Escuadra, plomada y lienza']], ['Terreno y hormigón', D.apoyos || D.losa ? ['Pala, chuzo y carretilla', 'Betonera', ...(D.apoyos ? ['Hoyadora'] : ['Placa compactadora', 'Regla para nivelar'])] : []],
    ['Madera y armado', ['Sierra circular', 'Taladro atornillador con dos baterías', 'Martillo, formón y barreta', 'Prensas', ...(es(D, /Escalera/) ? ['Broca de 12 mm larga'] : ['Ingleteadora', 'Engrapadora', 'Clavadora']), ...(tr ? ['Motosierra', 'Mazo de goma', 'Taladro de vuelta baja con broca larga', 'Tecle'] : []), ...(es(D, /Yurta/) ? ['Taladro de banco para la reja', 'Tensor de cable'] : [])]],
    ['Acero', co || es(D, /Domo/) ? ['Esmeril angular con discos de corte', ...(co ? ['Soldadora, máscara y manta ignífuga'] : ['Taladro de banco', 'Prensa para aplastar tubos']), 'Llaves de torque'] : ['Llaves para pernos']], ['Apoyo', ['Generador o extensión eléctrica gruesa', 'Lonas para tapar materiales', 'Tarros para separar residuos']]];
  return o.filter(x => x[1].length);
}
/** Calendario .ics: un evento de día completo por tarea y uno por compra. */
export function ics(D: Datos, P: Plan) {
  const e = (s: string) => s.replace(/([\\,;])/g, '\\$1').replace(/\r?\n/g, ' '), d = (n: number) => aISO(n).replace(/-/g, ''), ev = (id: string, a: number, b: number, t: string) => ['BEGIN:VEVENT', `UID:${id}-${d(P.ini)}@cabanas.local`, 'DTSTAMP:20260101T000000Z', `DTSTART;VALUE=DATE:${d(a)}`, `DTEND;VALUE=DATE:${d(b + 1)}`, `SUMMARY:${e(t)}`, 'END:VEVENT'];
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Calculadoras de cabanas//ES', ...P.T.flatMap(t => ev('t-' + t.id, t.ini, t.fin, `${D.n}: ${t.n}`)), ...P.compras.flatMap(c => ev('c-' + c.id, c.pide, c.pide, `Comprar: ${c.t}`)), 'END:VCALENDAR'].join('\r\n');
}
