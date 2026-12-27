/** Domo geodésico: formulario, ventanas, resumen y guía. */
import { DISTR, guiaTab } from '../comun/redonda';
import '../comun/estilo.css';
import './domo.css';
import { $, $$, clon, f, fp } from '../comun/util';
import { ARR, CLAV, TSIS, ZSIS } from '../comun/lateral';
import { G, SUELOS } from '../comun/suelo';
import { BAJA, MAX, T_BAJA, T_DESN, pasoLadera } from '../comun/ladera';
import { notaTengo, sanaOtros, sanaStock } from '../comun/tengo';
import { Etapa, agregaLargo, avisosHTML, barra, calculadora, cambiaLargo, campoHTML, deLista, formulario, largosHTML, lateralHTML, linea } from '../comun/app';
import type { Grupo } from '../comun/precios';
import { CORTES } from './geometria';
import { AISL, CUB, DEF, Estado, FUND, MODELOS, Modelo, NOM, SECS, STD, TUBOS, caraDe, completa, corrige, dirDe, esT, materiales, modelo } from './modelo';
import { laminas, mapa, tinte } from './planos';
import { Modo, camara, dibuja, escena } from './vista3d';

let S: Estado, M: Modelo, capa: Modo = 'terminada';

/* ========== FORMULARIO ========== */
type Op = [string | number, string][];
type Campo = [string, string, number | (() => Op), number?, number?, boolean?];
interface Sec { t: string; abierto?: boolean; disp?: boolean; res: () => string; c?: () => Campo[] }
const op = (o: Record<string, { n: string } | string>): (() => Op) => () => Object.entries(o).map(([k, v]) => [k, typeof v == 'string' ? v : v.n]);
const mad = (a = SECS): (() => Op) => () => a.map(k => [k, k + ' pulgadas' + ((S.disp[k] ?? []).length ? '' : ' (no disponible)')]);
const FORM: Sec[] = [
  { t: 'Tamaño y forma', abierto: true, res: () => `Ø ${f(S.D)} m, ${f(M.H)} m de alto, frecuencia ${S.V}`, c: () => [
    ['D', 'Diámetro de la base', 3, 16, .1, true], ['V', 'Frecuencia (más alta: barras más cortas y más piezas)', () => [[2, '2, simple'], [3, '3, intermedia'], [4, '4, fina']]], ['K', 'Cuánto de la esfera se usa', () => CORTES[S.V]], ['muro', 'Muro de arranque (0 = sin muro)', 0, 2, .05, true]] },
  { t: 'Puerta y vidrios', res: () => `Puerta de ${f(S.pw)} × ${f(S.ph)} m`, c: () => [['pw', 'Ancho de la puerta', .6, 3, .05], ['ph', 'Alto de la puerta', 1.8, 2.6, .05], ['vidrio', 'Material de las ventanas', () => [['pvc', 'PVC transparente'], ['poli', 'Policarbonato'], ['dvh', 'Vidrio doble laminado']]], ['hm', 'Altura mínima para contar área útil', 1.2, 2.2, .05]] },
  { t: 'Distribución', res: () => S.fund == 'dados' ? 'Necesita piso' : DISTR[S.dist], c: () => S.fund == 'dados' ? [] : [['dist', 'Distribución', () => Object.entries(DISTR)], ...(S.dist != 'libre' ? [['Dz', 'Fondo de la zona de atrás', 1.2, 5, .1], ['wb', 'Ancho del baño', 1.2, 3, .1]] as Campo[] : [])] },
  { t: 'Barras y nodos', res: () => `${M.g.barras.length} de ${NOM(S.sec)}`, c: () => [['sec', 'Barras', () => [...TUBOS.map(t => [t.k, `Tubo ${t.n}`] as [string, string]), ...['2x4', '2x6', '2x8'].map(k => [k, `Madera ${k}`] as [string, string])]],
    ...(esT(S.sec) ? [['perno', 'Perno de cada nodo', () => [[10, '10 mm'], [12, '12 mm'], [16, '16 mm'], [20, '20 mm']]], ['Fy', 'Fluencia del acero (MPa)', 180, 420, 5]] as Campo[] : [['hub', 'Retiro del conector en cada extremo (m)', 0, .15, .001]] as Campo[]), ['std', 'Medida real de la madera', op(STD)], ['secMuro', 'Madera del muro', mad(['2x4', '2x6'])], ...(S.muro > 0 ? [['clav', 'Clavos del tablero del muro', () => CLAV] as Campo] : [])] },
  { t: 'Cubierta, aislamiento e interior', abierto: true, res: () => `${CUB[S.cub].n}. ${AISL[S.ais].n}`, c: () => [['cub', 'Cubierta', op(CUB)], ['ais', 'Aislamiento', op(AISL)], ...(AISL[S.ais].l ? [['eAis', 'Espesor del aislamiento (m)', .03, .25, .01] as Campo] : []), ['forro', 'Revestimiento interior', () => [[1, 'Tabla o tela'], [2, 'Varas de quila o colihue'], [0, 'Sin revestimiento']]]] },
  { t: 'Fundación y piso', res: () => FUND[S.fund] + (S.desn ? `, terreno que baja ${f(S.desn)} m` : ''), c: () => [['desn', T_DESN, 0, MAX, .05, true], ...(S.desn ? [['bajaA', T_BAJA, () => BAJA]] as Campo[] : []), ['fund', 'Tipo de fundación', op(FUND)], ...(S.fund != 'dados' ? [['borde', 'Borde exterior alrededor del domo', .1, 3, .05] as Campo] : []),
    ...(S.fund == 'plat' ? [['secPiso', 'Vigas de piso', mad()], ['sepPiso', 'Separación entre vigas de piso', .3, .61, .01], ['secMae', 'Vigas maestras (dobles)', mad()], ['sepMae', 'Separación máxima entre vigas maestras', .8, 3.5, .1], ['sepPil', 'Separación máxima entre pilotes', .8, 3.5, .1], ['tipoPil', 'Pilotes', () => [['concreto', 'Concreto vaciado en obra'], ['madera', 'Madera impregnada en concreto']]], ['dPil', 'Diámetro del pilote de concreto', .15, .6, .01], ['base', 'Ancho de la base de apoyo', .3, 1.5, .05], ['hPil', 'Altura sobre el terreno, en su parte más alta', .2, 3, .05], ['ePil', 'Profundidad enterrada, con la base', .3, 2, .05], ['arr', 'Tensores entre pilotes', () => ARR]] as Campo[] : S.fund == 'losa' ? [['eLosa', 'Espesor de la losa (m)', .08, .3, .01]] as Campo[] : [['base', 'Ancho de cada dado', .3, 1.5, .05]] as Campo[]), ['conc', 'Concreto', () => [['obra', 'Mezclado en obra'], ['listo', 'Premezclado']]]] },
  { t: 'Suelo, viento, nieve y sismo', res: () => SUELOS[S.suelo].n, c: () => [['suelo', 'Tipo de suelo donde apoya', op(SUELOS)], ['qSuelo', 'Resistencia según estudio de suelo, en kPa (0 = usar la del tipo)', 0, 1000, 5], ['viento', 'Presión del viento (kPa)', .2, 3, .05], ['nieve', 'Nieve sobre el techo (kPa)', 0, 8, .05], ['zsis', 'Zona sísmica', () => ZSIS], ['tsis', 'Suelo ante sismos', () => TSIS]] },
  { t: 'Qué tienes disponible', disp: true, res: () => `Tubo hasta ${f(Math.max(0, ...S.disp.T), 1)} m, madera hasta ${f(Math.max(0, ...SECS.flatMap(k => S.disp[k])), 1)} m` },
  { t: 'Cargas y rendimientos', res: () => `Pérdidas ${S.merma} %`, c: () => [['merma', 'Pérdidas por cortes (%)', 0, 40, 1], ['paq', 'Aislamiento: m² por paquete', 1, 50, .1], ['caja', 'Teja asfáltica: m² por paquete', 1, 10, .1], ['rollo', 'Membrana: m² útiles por rollo', 5, 100, 1], ['qPiso', 'Carga total de piso (kPa)', 1, 6, .1], ['dT', 'Diferencia de temperatura con el exterior (°C)', 5, 50, 1], ['E', 'Rigidez de la madera, E (MPa)', 4000, 16000, 100], ['fb', 'Flexión admisible (MPa)', 3, 25, .1], ['fc', 'Compresión admisible (MPa)', 3, 25, .1]] }
];
const val = (k: string) => (S as unknown as Record<string, string | number>)[k], pon = (k: string, v: string | number) => { (S as unknown as Record<string, string | number>)[k] = v };
const NUMSEL = new Set(['V', 'K', 'perno', 'forro']);
const armaForm = () => formulario(FORM, g => g.disp ? `<p class="nota">Marca los largos que puedes conseguir, en metros.</p>${largosHTML('T', 'Tubo', S.disp.T ?? [], [3, 6])}${SECS.map(k => largosHTML(k, k, S.disp[k] ?? [], [2.4, 3.2, 4, 4.8, 6])).join('')}${notaTengo(S)}` : g.c!().map(c => campoHTML(c, val(c[0]))).join(''));
function modelosHTML() {
  $('#modelos').innerHTML = MODELOS.map(m => { const d = { ...DEF, ...m.s }, r = d.D * 2.3, h = d.muro * 4.6, ig = d.D == S.D && d.V == S.V && d.K == S.K && d.muro == S.muro && d.cub == S.cub && d.dist == S.dist, e = d.K / d.V / 1.5, al = r * e; return `<button data-mo="${m.id}" aria-pressed="${ig}"><svg viewBox="-32 -34 64 36" aria-hidden="true"><path d="M${-r} 0V${-h}C${-r} ${-h - al * 1.33} ${r} ${-h - al * 1.33} ${r} ${-h}V0Z" fill="#c3d36a" stroke="#25294a" stroke-width="2" stroke-linejoin="round"/>${h ? `<path d="M${-r} ${-h}H${r}" stroke="#25294a" stroke-width="1.5"/>` : ''}</svg>${m.n}<small>Ø ${d.D} m, ${m.d.toLowerCase()}</small></button>` }).join('');
}
function ventanasHTML() {
  const m = M.g, q = mapa(m), pts = m.nodos.map(n => q(n.p)), r = Math.max(...pts.map(p => Math.hypot(...p))), s = $<SVGSVGElement>('#edvent'), foco = (document.activeElement as HTMLElement)?.dataset?.cara;
  s.setAttribute('viewBox', `${-r - .05} ${-r - .05} ${2 * r + .1} ${2 * r + .3}`);
  s.innerHTML = m.caras.map((c, i) => `<polygon points="${c.v.map(j => pts[j].map(x => x.toFixed(3)).join()).join(' ')}" ${c.puerta ? 'class="puerta"' : `data-cara="${i}" tabindex="0" role="button" aria-label="Triángulo ${i + 1}" aria-pressed="${M.vent.has(i)}"`}/>`).join('') + `<text x="0" y="${r + .17}">Frente</text>`;
  if (foco) s.querySelector<SVGElement>(`[data-cara="${foco}"]`)?.focus();
  $('#ventres').textContent = M.vent.size ? `${M.vent.size} ${M.vent.size == 1 ? 'triángulo' : 'triángulos'}, ${f(M.aVent, 1)} m² (${f(M.aVent / M.g.aBase * 100, 0)} % del piso)` : 'Ninguna';
}
const sinRepetir = (S: Estado) => { const m = modelo(S); S.vent = [...m.vent].map(i => dirDe(m.g, i)); return S };
const DATOS: (keyof Estado)[] = ['nombre', 'cotas', 'cotasPl', 'std', 'disp', 'stock', 'otros', 'merma', 'paq', 'caja', 'rollo', 'suelo', 'qSuelo', 'viento', 'nieve', 'zsis', 'tsis', 'dT', 'E', 'fb', 'fc', 'Fy', 'conc', 'tipoPil', 'hm'];
const desdeModelo = (s: Partial<Estado>) => corrige(sinRepetir(completa({ ...Object.fromEntries(DATOS.map(k => [k, clon(S[k])])), ...clon(s) })));

/* ========== RESUMEN Y REVISIÓN ========== */
const pc = (u: number) => `${f(u * 100, 0)} %`;
function resumen() {
  const m = M, g = m.g;
  $('#resumen').innerHTML = [[f(g.aBase, 1) + ' m²', 'de planta'], [f(m.aUtil, 1) + ' m²', `con altura de ${f(S.hm)} m o más`], [f(m.H) + ' m', 'de alto en el centro'], [f(m.vol, 0) + ' m³', 'de volumen interior'], [`${g.barras.length} barras`, `${g.tb.length} largos distintos`], [`${g.nodos.length} nodos`, `${g.base.length} en la base`], [f(g.area, 1) + ' m²', 'de superficie del domo'], [f(m.casa / 1000, 1) + ' t', 'pesa, sin la fundación']].map(([a, b]) => `<div><b>${a}</b><span>${b}</span></div>`).join('');
  $('#avisos').innerHTML = avisosHTML(m.av);
  $('#zcorrige').hidden = !(m.rev.some(r => r.u > 1) || (m.uSuelo ?? 0) > 1 || m.levPil > 0 || m.lat.rev.some(r => r.u > 1) || m.av.some(a => /no cabe|no se empalma/.test(a.t)));
  FORM.forEach((g, i) => { const e = $(`[data-res="${i}"]`); if (e) e.textContent = g.res() });
  const mx = Math.max(...m.rev.map(r => r.u)); $('#revres').textContent = mx > 1 ? 'Hay piezas que quedan cortas' : `Uso máximo ${f(mx * 100, 0)} %`;
  lateralHTML(m.lat); $('#revision').innerHTML = m.rev.map(r => barra(r.nom, pc(r.u), r.u, r.det)).join('') + `<p class="nota">Se calcula la fuerza en cada barra del domo completo, con nodos articulados, para peso, nieve pareja y en un lado, y viento y sismo en tres direcciones. No cubre el pandeo global de la cúpula, los conectores ni la zona de la puerta.</p>`;
  $('#pesores').textContent = `${f(m.casa / 1000, 1)} t${m.uSuelo === null ? '' : `, suelo al ${f(m.uSuelo * 100, 0)} %`}`;
  $('#peso').innerHTML = m.pesos.map(([t, v]) => linea(t, `${fp(v)} kg`)).join('') + linea('Total sin fundación', `${fp(m.casa)} kg`, 'fuerte') + `<h3>Suelo</h3>${m.uSuelo === null ? '<p>Falta la resistencia del suelo.</p>' : barra('Presión sobre el suelo', pc(m.uSuelo), m.uSuelo, `${f(m.presion, 0)} de ${f(m.qAdm, 0)} kPa admisibles`)}<h3>Viento</h3>` + linea('Empuje total de costado', `${fp(m.empuje / G)} kg`) + linea('Tirón máximo por anclaje de nodo', `${fp(m.reac.sube / G)} kg`) + linea('Fuerza lateral máxima por anclaje', `${fp(m.reac.lado / G)} kg`);
  $('#calres').textContent = `Cerca de ${f(m.calor.w / 1000, 1)} kW`; $('#calorc').innerHTML = m.calor.partes.map(([t, w]) => linea(t, `${fp(w)} W`)).join('') + linea('Potencia necesaria', `${f(m.calor.w / 1000, 1)} kW`, 'fuerte') + `<p class="nota">Para mantener ${S.dT} °C de diferencia con el exterior. Transmitancia de la cubierta: ${f(m.calor.ug)} W/m²K. El detalle de capas, humedad y ventilación está en <a href="./confort.html">Clima y confort</a>.</p>`;
}

function leyenda() { $('#leyenda').innerHTML = capa == 'tipos' ? M.g.tb.map((t, i) => `<span><i style="background:${tinte(i)}"></i>${t.id} ${f(t.l)} m</span>`).join('') : capa == 'esfuerzo' ? '<span><i style="background:#26925c"></i>Holgada</span><span><i style="background:#e4aa1e"></i>Exigida</span><span><i style="background:#c42822"></i>Al límite</span>' : capa == 'dentro' ? 'Muebles de ejemplo, para ver el tamaño.' : '' }

/* ========== GUÍA ========== */
interface Paso { t: string; p: string[]; ojo?: string; pz: RegExp | null; mat: string[] }
function guia(mat: Grupo[]): Etapa[] {
  const m = M.g, tubo = esT(S.sec), F = m.niveles, g: Paso[] = [], cuenta = (fil: (b: typeof m.barras[0]) => boolean) => m.tb.map((t, i) => [t.id, m.barras.filter(b => b.tipo == i && fil(b)).length] as [string, number]).filter(x => x[1]).map(([t, n]) => `${n} ${t}`).join(', ');
  const sp = S.fund;
  g.push({ t: 'Trazado y fundación', p: ['Clava una estaca en el centro y marca con cordel el círculo de la base.', ...(sp == 'plat' ? [`Traza ${M.plat!.ym.length} líneas cada ${f(M.plat!.luzM)} m y marca los ${M.napoyo} pilotes según la lámina de fundación.`, `Excava a ${f(S.ePil)} m, compacta el fondo y vacía los pilotes a plomo.`, ...pasoLadera(M.lad!), 'Nivela todas las cabezas a la misma altura.', ...(M.lat.tens ? [`Cruza ${M.lat.tens} tensores de acero de 12 mm entre pilotes, en X y en ambos sentidos.`] : [])] : sp == 'losa' ? ['Retira la capa vegetal y compacta 15 cm de ripio.', 'Arma el moldaje curvo, extiende el polietileno, la malla y las barras del borde.', `Deja insertos los ${m.base.length} anclajes en su posición exacta y vacía la losa.`] : [`Marca los ${m.base.length} nodos de la base sobre el círculo de Ø ${f(S.D)} m.`, 'Compacta 10 cm de grava y vacía un dado en cada nodo, con su anclaje.', 'Nivela todos los dados entre sí.'])], ojo: 'La base debe quedar plana: 1 cm de desnivel ya complica el cierre de la cúpula.', pz: null, mat: ['cem', 'conc', 'anc', 'placa'] });
  g.push({ t: S.fund == 'plat' ? 'Plataforma' : S.fund == 'losa' ? 'Fraguado de la losa' : 'Replanteo de la base', p: S.fund == 'plat' ? ['Arma cada viga maestra con dos piezas y ubica los empalmes sobre pilotes.', `Coloca las vigas de piso cada ${f(M.plat!.xv[1] - M.plat!.xv[0])} m.`, 'Pon el aislamiento, atornilla el tablero y recorta el borde redondo con un cordel fijo al centro.'] : ['Mantén húmedo el concreto 7 días antes de cargarlo.', 'Comprueba con cordel la distancia entre cada par de anclajes.'], pz: /Viga|Bloqueo/, mat: ['ter', 'esq'] });
  if (S.muro > 0) g.push({ t: 'Muro de arranque', p: [`Arma ${m.base.length} paneles de ${f(S.muro)} m de alto. Los extremos llevan bisel de ${f(180 / m.base.length, 1)}°.`, 'Une los paneles entre sí y ánclalos al piso.', 'Coloca la segunda solera superior montada sobre las uniones: ese anillo recibe el empuje del domo.'], ojo: 'Mide el anillo terminado antes de seguir. Debe calzar con la primera fila de barras.', pz: /muro/, mat: ['osbm'] });
  for (let k = 0; k <= F; k++) { // fila base y luego cada nivel hacia arriba
    if (!k) g.push({ t: 'Anillo de base', p: [`Corta y marca todas las barras con su letra: ${m.tb.map(t => `${t.n} ${t.id}`).join(', ')}.`, `Fija el anillo de base: ${cuenta(b => b.base)}.`, 'Compara el orden con el mapa de armado.'], ojo: tubo ? 'Presenta los pernos sin apretar: la cúpula necesita juego hasta cerrar.' : 'Deja los conectores sin apretar del todo hasta cerrar la cúpula.', pz: /^Barra/, mat: ['per', 'hub', 'hubb', 'pern'] });
    else if (k < F) { const sel = cuenta(b => !b.base && b.nivel == F - k + 1); if (sel) g.push({ t: `Fila ${k}`, p: [`Coloca ${sel}.`, k == 1 ? 'Arma primero los triángulos apoyados en la base y une sus puntas con las barras horizontales.' : 'Une los triángulos de esta fila y cierra el anillo antes de subir.', 'Usa puntales provisorios donde la fila se incline hacia dentro.'], pz: null, mat: [] }) }
    else g.push({ t: 'Cierre y puerta', p: [`Coloca las últimas barras: ${cuenta(b => b.nivel <= 1)}.`, 'Aprieta todos los nodos desde la base hacia arriba.', `Instala el marco de la puerta y su portal, y después corta las ${M.cortadas} barras marcadas.`], ojo: 'No cortes ninguna barra antes de que el marco esté fijo al piso y a los nodos vecinos.', pz: /puerta(?! interior)|portal/, mat: ['pta', 'portal'] });
  }
  const t = S.cub == 'membrana'; g.push({ t: 'Cubierta', p: t ? ['Protege cada nodo con una tapa de goma.', 'Sube la membrana doblada con cuerdas por ambos lados y céntrala.', 'Tensa el borde inferior de forma pareja, alternando lados opuestos.'] : [`Corta ${m.tc.length} tipos de triángulo con las plantillas y numéralos.`, 'Instala desde abajo hacia arriba, con 3 mm de separación entre bordes.', S.cub == 'poli' ? 'Sella todas las juntas y deja los canales del panel hacia abajo.' : 'Coloca la membrana desde abajo y luego la cubierta, con cada fila montada sobre la anterior.'], ojo: 'Trabaja sin viento y con arnés.', pz: null, mat: ['pvc', 'osb', 'polic', 'mem', 'tej', 'tejm', 'cinta'] });
  g.push({ t: 'Ventanas e interior', p: [...(S.forro == 2 ? ['Pon las varas de quila por triángulo, paralelas a un lado, y fíjalas con amarras o tornillos finos.'] : []), M.vent.size ? `Instala las ${M.vent.size} ventanas y sella su perímetro.` : 'Agrega al menos una abertura alta y una baja para ventilar.', S.ais == 'no' ? 'Revisa filtraciones con agua antes de ocupar.' : 'Revisa filtraciones con agua y después instala el aislamiento.', S.forro ? 'Termina con el revestimiento interior y el piso.' : 'Termina el piso.'], pz: null, mat: ['sello', 'aire', 'aila', 'aipu', 'rev', 'forro', 'quin', 'coli', 'pis'] });
  if (M.dis.tab.length) { const x = guiaTab(M.dis); g.push({ t: 'Tabiques', p: x.p, pz: /tabique|puerta interior/, mat: x.m }) }
  return g.map((e, i) => {
    const ag = new Map<string, number>(); if (e.pz) M.piezas.filter(p => e.pz!.test(p.nom)).forEach(p => { const k = `${p.nom}, ${f(p.l, 3)} m`; ag.set(k, (ag.get(k) ?? 0) + p.n) });
    return { n: i + 1, t: e.t, p: e.p, ojo: e.ojo, zz: [...ag].map(([k, n]) => [k, String(n)] as [string, string]), ii: deLista(mat, e.mat) };
  });
}

/* ========== CICLO ========== */
const campos = () => FORM.flatMap(g => g.c?.() ?? []), LIM = (k: string) => campos().find(c => c[0] == k);
/** Un respaldo es un archivo externo: solo se aceptan claves conocidas, con su tipo y dentro de los límites. */
function sana(x: Partial<Estado>): Estado {
  const base = S, n = clon(DEF); S = n; const nu = (v: unknown, a: number, b: number, d: number) => typeof v == 'number' && isFinite(v) ? Math.min(b, Math.max(a, v)) : d, src = x as Record<string, unknown>;
  try {
    for (const k of ['V', 'sec', 'cub', 'ais', 'fund', 'K', 'dist']) { const c = LIM(k)!, o = (c[2] as () => Op)(); if (o.some(q => q[0] === src[k])) pon(k, src[k] as string); else if (k == 'K') n.K = CORTES[n.V][0][0] }
    FORM.flatMap(g => g.c?.() ?? []).forEach(c => { const k = c[0]; if (typeof c[2] == 'number') pon(k, nu(src[k], c[2], c[3]!, val(k) as number)); else if (c[2]().some(q => q[0] === src[k])) pon(k, src[k] as string) });
    n.nombre = String(x.nombre ?? n.nombre).slice(0, 60); n.vent = (Array.isArray(x.vent) ? x.vent : []).slice(0, 200).map(v => ({ a: nu(v?.a, -7, 7, 0), p: nu(v?.p, 0, 3.2, 0) }));
    n.stock = sanaStock(x.stock, s => s in n.disp || TUBOS.some(t => t.k == s)); n.otros = sanaOtros(x.otros);
    for (const k in n.disp) if (Array.isArray(x.disp?.[k])) n.disp[k] = x.disp![k].filter(v => typeof v == 'number' && v >= 1 && v <= 15).slice(0, 12); return n;
  } finally { S = base }
}
const m2 = (x: number) => f(x, 1) + ' m²', inicial = () => sinRepetir(completa(clon(MODELOS[0].s)));
/** Qué cambió la corrección automática, con las palabras del formulario. */
const difiere = (n: Estado) => campos().filter(c => (n as unknown as Record<string, unknown>)[c[0]] !== val(c[0])).map(c => { const x = (o: unknown) => typeof c[2] == 'function' && c[0] != 'K' ? c[2]().find(q => q[0] == o)?.[1] ?? o : typeof o == 'number' ? o.toLocaleString('es') : o; return `${c[1].replace(/ \(.*/, '')}: ${x(val(c[0]))} → ${x((n as unknown as Record<string, unknown>)[c[0]])}` });
const app = calculadora<Estado, Modelo>({
  clave: 'domo', app: 'domo', archivos: { copia: 'respaldo-domo.json', csv: 'materiales-domo.csv' },
  S: () => S, pon: s => { S = s }, M: () => M, calcula: () => { M = modelo(S) }, inicial, completa, sana, modelo, materiales, area: m => m.g.aBase,
  armaForm, muestra() { resumen(); modelosHTML(); ventanasHTML(); leyenda() },
  laminas: () => laminas(S, M), guia,
  cortes: () => ({ compra: M.compra, orden: [S.sec, ...SECS.filter(k => k != S.sec)], piezas: M.piezas, nom: NOM, clave: p => p.nom + p.l + (p as typeof M.piezas[0]).corte, nota: p => (p as typeof M.piezas[0]).corte, tinte: n => { const i = M.g.tb.findIndex(t => n == `Barra ${t.id}`); return i < 0 ? '' : `;background:${tinte(i)};color:#fff` }, rotulo: n => n.startsWith('Barra') ? n.slice(6) + ' ' : '' }),
  camara, pitchMax: 1.3, escena: m => escena(S, M, m as Modo), pinta: (cv, c, k) => dibuja(cv, S, M, c, k), capa: () => String(capa), ponCapa: c => { capa = c as Modo; leyenda() },
  titulo: () => `${S.nombre}: domo Ø ${f(S.D)} m, altura ${f(M.H)} m`, ficha: s => `Ø ${f(s.D)} m, frecuencia ${s.V}`,
  filas: [['Diámetro', x => x.S.D, x => f(x) + ' m'], ['Altura', x => x.m.H, x => f(x) + ' m'], ['Planta', x => x.m.g.aBase, m2, 'max'], ['Área útil', x => x.m.aUtil, m2, 'max'], ['Barras', x => x.m.g.barras.length, fp, 'min'], ['Largos distintos', x => x.m.g.tb.length, fp, 'min'], ['Uso máximo', x => x.m.uMax * 100, x => f(x, 0) + ' %', 'min'], ['Peso', x => x.m.casa, x => fp(x) + ' kg', 'min'], ['Calefacción', x => x.m.calor.w / 1000, x => f(x, 1) + ' kW', 'min']],
  corrige(s) { const n = corrige(s); return { S: n, cambios: difiere(n), avisos: modelo(n).av.length } },
  sinArreglo: 'Los avisos que quedan dependen de cambiar el tamaño, la puerta o los largos disponibles.',
  modelos(id) { const m = MODELOS.find(x => x.id == id)!; return { S: desdeModelo(m.s), tit: `Modelo ${m.n} cargado.` } }
});
const REHACE = new Set(['V', 'fund', 'ais', 'sec', 'cub', 'dist']); // campos que cambian qué otros campos se muestran
$('#form').addEventListener('input', e => {
  const t = e.target as HTMLInputElement, k = t.dataset.k; if (!k) return;
  if (t.tagName == 'SELECT') { pon(k, NUMSEL.has(k) ? +t.value : t.value); if (k == 'V') { const c = CORTES[S.V].map(x => x[0]); if (!c.includes(S.K)) S.K = c[c.length > 1 ? 1 : 0] } if (REHACE.has(k)) { M = modelo(S); app.armaForm() } }
  else { const L = LIM(k)!, n = parseFloat(t.value.replace(',', '.')), a = val(k); if (!isFinite(n)) return; pon(k, Math.min(L[3]!, Math.max(L[2] as number, n))); if (k == 'desn' && !a != !val(k)) { M = modelo(S); app.armaForm(); $<HTMLInputElement>(`#form input[type=${t.type}][data-k=${k}]`)?.focus() } else $$<HTMLInputElement>(`#form [data-k="${k}"]`).forEach(o => { if (o != t) o.value = String(val(k)) }) }
  app.limpia(); app.actualiza();
});
$('#form').addEventListener('change', e => { const t = e.target as HTMLInputElement, k = t.dataset.k; if (t.dataset.otro) { if (agregaLargo(S.disp, t.dataset.otro, t.value)) { app.armaForm(); app.actualiza() } } else if (k && t.type == 'number') t.value = String(val(k)) });
$('#form').addEventListener('click', e => { const b = (e.target as Element).closest<HTMLElement>('[data-dk]'); if (!b) return; cambiaLargo(S.disp, b.dataset.dk!, +b.dataset.l!); app.armaForm(); app.actualiza() });
const cambiaVent = (i: number) => { S.vent = [...M.vent].map(j => dirDe(M.g, j)); if (M.vent.has(i)) S.vent = S.vent.filter(v => caraDe(M.g, v) != i); else S.vent.push(dirDe(M.g, i)); app.actualiza() };
$('#edvent').addEventListener('click', e => { const c = (e.target as SVGElement).dataset.cara; if (c) cambiaVent(+c) });
$('#edvent').addEventListener('keydown', e => { const c = (e.target as SVGElement).dataset.cara; if (c && (e.key == 'Enter' || e.key == ' ')) { e.preventDefault(); cambiaVent(+c) } });
$('#medidas').addEventListener('click', e => {
  const a = (e.target as Element).closest<HTMLElement>('button')?.dataset.ac;
  if (a == 'cima') { const c = M.g.caras.flatMap((c, i) => c.nivel == 1 ? [i] : []); S.vent = [...new Set([...M.vent, ...c])].map(i => dirDe(M.g, i)); app.actualiza() }
  else if (a == 'sinvent') { S.vent = []; app.actualiza() }
});
app.arranca();
