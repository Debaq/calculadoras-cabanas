import '../comun/estilo.css';
import '../confort/confort.css';
import './instal.css';
import { $, $$, baja, clon, esc, f, fp, graba, lee, num, suma, toast } from '../comun/util';
import { barra, linea, opciones } from '../comun/app';
import { C, hoja } from '../comun/hoja';
import { Item, ponPrecio, precio, relee } from '../comun/precios';
import { TI } from '../confort/calculo';
import { CLAVE, Casa, guardadas, guardadasV, manual } from '../confort/casas';
import { ART, Art, DEF, EQ, Est, Inst, LIM, Obra, PERM, calcula, materiales } from './calculo';
import { comparte, sigue } from '../comun/actual';
import { ajusta, estufa, instalDe, obraDe } from './guardado';
import { FUE, Fuente, esPropia, fuenteDe } from '../calor/fuente';
import { decide } from '../calor/datos';

/* ========== ESTADO ========== */
interface Todo extends Est { casa: string; man: number[] }
const casas = { ...guardadas(), ...guardadasV() }, g0 = lee('instal'), nuevo = !g0?.art, sano = (g: any): Todo => {
  const o: Todo = { ...clon(DEF), casa: '', man: [8, 6, 2.5] }; if (!g || typeof g != 'object') return o;
  for (const k in LIM) if (typeof g[k] == 'number' && isFinite(g[k])) (o as any)[k] = Math.min(LIM[k][1], Math.max(LIM[k][0], g[k]));
  for (const k in OPC) if (OPC[k].some(x => x[0] == g[k])) (o as any)[k] = g[k];
  for (const k in ART) { const v = g.art?.[k]; if (v >= 0 && v <= 20) o.art[k as Art] = Math.round(v) } for (const k in EQ) { const v = g.eq?.[k]; if (Array.isArray(v) && v.length == 3 && v.every(x => typeof x == 'number' && x >= 0 && x <= 20000)) o.eq[k] = v as [number, number, number] }
  if (typeof g.casa == 'string') o.casa = g.casa; if (Array.isArray(g.man) && g.man.length == 3 && g.man.every((x: unknown) => typeof x == 'number' && x >= 1.5 && x <= 40)) o.man = g.man; return o;
};
const SN: [string, string][] = [['si', 'Sí'], ['no', 'No']], OPC: Record<string, [string, string][]> = {
  ab: [['red', 'Red pública o APR'], ['bomba', 'Estanque con bomba'], ['altura', 'Estanque en altura, sin bomba']], ac: [['calefon', 'Calefón a gas'], ['termo', 'Termo eléctrico'], ['no', 'Sin agua caliente']],
  des: [['red', 'Alcantarillado público'], ['dren', 'Fosa séptica y drenes'], ['pozo', 'Fosa séptica y pozo absorbente'], ['seco', 'Baño seco y drenes para aguas grises']], perm: PERM.map(p => [p[0], p[1]]),
  src: [['red', 'Red eléctrica'], ['solar', 'Propia, sin red: sol, agua o viento']], fsol: SN, fhid: SN, feol: SN, fgen: SN, cfos: SN, cene: SN, cagu: SN, est: Object.entries(FUE)
};
let S = sano(g0), D: Inst, K: Casa, O: Obra, T0 = 0;
/** Lo guardado de las demás casas. */
const por: Record<string, any> = g0?.por && typeof g0.por == 'object' && !Array.isArray(g0.por) ? { ...g0.por } : {}, varias = () => (lee('sitio')?.lote?.length ?? 0) > 1;
if (S.casa != 'M' && !casas[S.casa]) S.casa = Object.keys(casas)[0] ?? 'M'; const va = sigue(S.casa, casas); if (nuevo) S.casa = va;
const casa = () => S.casa == 'M' ? manual(S.man[0], S.man[1], S.man[2], [3, 3, 2, 1]) : casas[S.casa]; K = casa();
const obra = () => { const o = obraDe(S.casa, K); T0 = o.Te; return o };
const HO = comparte(() => S, 'pers');
/** La estufa es la decidida para la casa en cualquiera de las dos páginas. */
function mira() { S.est = fuenteDe(S.casa) ?? S.est } mira();
/** Cambia de casa: guarda la anterior y trae lo de la nueva, o parte con sus personas y su calor. */
function cambia(k: string, v: any = clon(suelta())) { por[S.casa] = v; const g = instalDe(k, { por }); S = sano(g ?? { ...S, pmas: 0, wmas: 0, dmas: 0, cfos: 'si', cene: 'si', amas: 0, qmas: 0, hmas: 0, cagu: 'si' }); S.casa = k; delete por[k]; mira(); K = casa(); if (!g) { ajusta(S, K); estufa(S, obra()) } HO.trae() }
const suelta = () => ({ ...S, m3: D.quema ? +D.m3.toFixed(1) : 0 });
if (va != S.casa) { const { por: _, ...v } = g0; cambia(va, v) }

/* ========== FORMULARIO ========== */
const nume = (k: string, t: string) => `<div class="campo"><label for="n-${k}">${t}</label><input id="n-${k}" type="number" inputmode="decimal" step="any" data-n="${k}" value="${(S as any)[k]}"></div>`, selec = (k: string, t: string) => `<div class="campo ancho"><label for="s-${k}">${t}</label><select id="s-${k}" data-s="${k}">${opciones(OPC[k], (S as any)[k])}</select></div>`;
const sino = (k: string, t: string) => `<div class="campo"><label for="s-${k}">${t}</label><select id="s-${k}" data-s="${k}">${opciones(SN, (S as any)[k])}</select></div>`;
const movil = () => /ruedas|árbol/.test(K.tipo);
function armaForm() {
  $('#fcasa').innerHTML = `<div class="campo ancho"><label for="s-casa">Casa</label><select id="s-casa" data-s="casa">${opciones([...Object.entries(casas).map(([k, x]) => [k, esc(`${x.tipo}: ${x.n}`)]), ['M', 'Otra, con medidas a mano']], S.casa)}</select></div>` + (S.casa == 'M' ? ['Largo (m)', 'Ancho (m)', 'Altura (m)'].map((t, i) => `<div class="campo"><label for="m${i}">${t}</label><input id="m${i}" type="number" inputmode="decimal" step="any" data-m="${i}" value="${S.man[i]}"></div>`).join('') : '') + nume('pers', 'Personas');
  $('#fagua').innerHTML = selec('ab', 'De dónde viene el agua') + (S.ab == 'altura' ? nume('cae', 'Altura del estanque sobre la ducha (m)') : nume('sube', `Altura de la ducha sobre ${S.ab == 'red' ? 'el medidor' : 'la bomba'} (m)`)) + (S.ab == 'red' ? nume('pres', 'Presión en el medidor (metros de agua)') : nume('dias', 'Días de reserva')) + nume('lext', 'Tubería desde la toma hasta la casa (m)') + nume('lint', 'Tubería dentro de la casa (m)') + nume('dot', 'Litros por persona al día') + selec('ac', 'Agua caliente') + (S.ac == 'no' ? '' : nume('tin', 'Agua fría en invierno (°C)')) + (S.ab != 'red' && (S.amas > 0 || varias()) ? nume('amas', 'Consumo de otras casas con este estanque (L al día)') + (S.ab == 'bomba' ? nume('qmas', 'Gasto de esas casas si abren todo (L/min)') + nume('hmas', 'Altura que piden a la bomba (m)') : '') + (S.amas > 0 ? sino('cagu', S.ab == 'bomba' ? 'Comprar estanque y bomba en esta casa' : 'Comprar el estanque en esta casa') : '') : '');
  $('#fart').innerHTML = (Object.keys(ART) as Art[]).map(k => `<div class="campo"><label for="a-${k}">${ART[k].n}</label><input id="a-${k}" type="number" inputmode="numeric" step="1" min="0" data-a="${k}" value="${S.art[k]}"></div>`).join('');
  $('#fdes').innerHTML = selec('des', 'Dónde van las aguas usadas') + (S.des == 'red' ? '' : selec('perm', 'Terreno a 1 m de profundidad') + nume('pozo', 'Distancia al pozo o vertiente de agua (m, 0 = no hay)')) + (S.des == 'pozo' ? nume('dPozo', 'Diámetro del pozo absorbente (m)') : '') + nume('lfosa', `Distancia de la casa a la ${S.des == 'red' ? 'unión con la red' : S.des == 'seco' ? 'zona de drenes' : 'fosa'} (m)`) + (S.des != 'red' && (S.pmas > 0 || varias()) ? nume('pmas', 'Personas de otras casas con la misma fosa') + (S.pmas > 0 ? sino('cfos', 'Comprar la fosa en esta casa') : '') : '');
  $('#fluz').innerHTML = selec('src', 'De dónde viene la luz') + nume('lemp', S.src == 'red' ? 'Distancia al empalme (m)' : 'Distancia del inversor al tablero (m)') + (S.src == 'solar' ? sino('fsol', 'Paneles solares') + (S.fsol == 'si' ? nume('nub', 'Sol de invierno respecto de un día despejado (%)') : '') + sino('fhid', 'Turbina de agua') + (S.fhid == 'si' ? nume('qh', 'Caudal que puedes desviar en la época seca (L/s)') + nume('hh', 'Desnivel entre la toma y la turbina (m)') + nume('lh', 'Largo de la tubería (m)') + nume('lch', 'Distancia de la turbina a las baterías (m)') : '') + sino('feol', 'Turbina de viento') + (S.feol == 'si' ? nume('vv', 'Viento medio en el mes más calmo, a 10 m de altura (m/s)') + nume('hv', 'Altura de la torre (m)') + nume('dr', 'Diámetro del rotor (m)') + nume('leo', 'Distancia de la torre a las baterías (m)') : '') + sino('fgen', 'Generador de respaldo') + (S.fgen == 'si' ? '' : nume('aut', 'Días de batería de reserva')) + (S.wmas > 0 || S.dmas > 0 || varias() ? nume('wmas', 'Consumo de otras casas con estos equipos (Wh al día)') + nume('dmas', 'Potencia de esas casas a la vez (W)') + (S.wmas > 0 ? sino('cene', 'Comprar los equipos en esta casa') : '') : '') : '') + `<div class="tablaeq"><span>Equipo</span><span>Cantidad</span><span>Horas/día</span><span>Watts</span>${Object.entries(EQ).map(([k, e]) => `<b>${e.n}</b>${S.eq[k].map((v, i) => `<input type="number" inputmode="decimal" step="any" min="0" data-e="${k}" data-i="${i}" value="${v}" aria-label="${e.n}, ${['cantidad', 'horas al día', 'watts'][i]}">`).join('')}`).join('')}</div><p class="nota">Horas a plena potencia. Las luces, la bomba y el termo se agregan solos.</p>`;
  $('#fest').innerHTML = selec('est', 'Con qué calientas la casa') + '<p class="nota ancho">Es la misma decisión de <a href="./calefaccion.html">Calefacción</a>, donde puedes comparar.</p>' + (D.comun ? nume('kwe', 'Potencia según fabricante (kW)') : '') + (D.comun || D.quema ? nume('meses', 'Meses de calefacción al año') : '') + (D.comun ? (S.est == 'lena' ? nume('hest', 'Altura de la estufa (m)') + nume('dlat', 'Distancia al muro del costado (m)') + nume('dtras', 'Distancia al muro de atrás (m)') + (O.inc > 2 || O.redondo ? nume('dcum', O.redondo ? 'Distancia del cañón al centro (m)' : 'Distancia del cañón a la línea de la cumbrera (m)') : '') + nume('curvas', 'Curvas de 45° en el cañón') : '') : '');
}

/* ========== DIBUJOS ========== */
const AG = '#2f7fc1', DE = '#8a6a4c';
function esquema(cw: number) {
  const g = hoja(0, 10, -4.2, 2.6, { l: 1, r: 1, t: 1, b: 1 }, cw, true), caja = (x: number, y: number, w: number, h: number, t: string, col: string, s = '') => { g.rc(x, y, w, h, '#fff', col, 1.6); g.tx(x + w / 2, y + h / 2, t, { b: 1, s: .95, dy: s ? -.6 : 0 }); if (s) g.tx(x + w / 2, y + h / 2, s, { s: .85, dy: .7 }) };
  g.ln(0, 0, 10, 0, C.g, 1); g.pl([[3.7, -2], [5.2, -3.1], [6.7, -2]], '#cfd3e2', C.t, 1.4); g.rc(3.9, -2, 2.6, 1.9, '#f7f3ea', C.t, 1.4); g.tx(5.2, -1.35, `${D.arts.length ? suma(D.arts, a => a.c) : 0} artefactos`, { b: 1 }); g.tx(5.2, -.8, `${f(D.Q, 0)} L/min`, { s: .9 });
  const y0 = S.ab == 'altura' ? -3.9 : -1.2; if (D.red) caja(.1, -1.1, 1.7, 1, 'Medidor', AG, `${D.med[0]} mm`); else caja(.1, y0, 1.9, 1.1, `${fp(D.est)} L`, AG, 'Estanque'); if (D.bomba) caja(2.15, -.95, 1.05, .8, `${fp(D.wb)} W`, AG);
  if (S.ab == 'altura') { g.ln(1, -2.8, 1, .5, AG, 2.4); g.ln(1, .5, 4.4, .5, AG, 2.4) } else { g.ln(1, -.1, 1, .5, AG, 2.4); g.ln(1, .5, 4.4, .5, AG, 2.4) } g.ln(4.4, .5, 4.4, -.4, AG, 2.4); g.tx(2.5, .5, `${D.dExt[0]} mm, ${f(S.lext, 0)} m`, { dy: .9, s: .9 });
  g.ln(6, -.4, 6, .5, DE, 3); g.ln(6, .5, 7.2, .8, DE, 3); g.ln(6.2, -2.2, 6.2, -3.6, DE, 2); g.tx(6.35, -3.5, 'Ventilación 75 mm', { a: 'start', s: .85 });
  if (S.des == 'red') { g.ln(7.2, .8, 9.8, 1.3, DE, 3); g.tx(8.3, 1.75, 'A la red pública', { b: 1 }) } else { if (D.fosa) caja(7, .4, 1.8, 1.15, `${fp(D.fosa)} L`, DE, 'Fosa'); const x = D.fosa ? 8.8 : 7.2; if (S.des == 'pozo') { g.ln(x, .9, 9.05, .95, DE, 3); caja(9.05, .4, .95, 1.6, `${f(D.hAbs, 1)} m`, DE) } else { g.ln(x, .85, 9.9, 1.1, DE, 3, [5, 5]); g.tx(8.9, 2, `${fp(D.dren)} m de dren`, { b: 1, s: .95 }) } }
  g.tx(6.6, 1.45, `${D.dCol} mm al 3 %`, { s: .85, a: 'end' }); return g.fin();
}
function canon(cw: number) {
  const R = O.redondo ? Math.sqrt(K.piso / Math.PI) : Math.max(1.6, Math.min(3.2, Math.sqrt(K.piso) / 2)), inc = O.inc * Math.PI / 180, alt = (x: number) => O.redondo ? K.alto * Math.sqrt(Math.max(0, 1 - (x / R) ** 2)) : Math.max(0, K.alto - Math.abs(x) * Math.tan(inc)), w = O.inc > 60 && !O.redondo ? K.alto / Math.tan(inc) : R, x = Math.min(S.dcum, w), top = D.gorro, P = [-1, -.8, -.6, -.4, -.2, 0, .2, .4, .6, .8, 1].map(k => [k * w, -alt(k * w)] as [number, number]);
  const g = hoja(-w - .2, w + .2, -top - .15, .05, { l: 5, r: 5, t: 1.5, b: 2 }, cw, true), a = .13 + .0; g.pl([[-w, 0], ...P, [w, 0]], '#f7f3ea', C.t, 2.4);
  g.rc(x - .3 - .3, -.04, 1.2, .04, '#9aa0b4', C.t, .6); g.rc(x - .3, -S.hest, .6, S.hest - .06, '#4a4f66', C.t, 1.2); g.rc(x - .2, -S.hest * .75, .4, S.hest * .4, '#f2a33c', C.t, .8);
  const h = Math.max(S.hest + .1, D.hTecho - .5); g.rc(x - a / 2, -top + .12, a, top - .12 - S.hest, '#8d92ab', C.t, .9); g.rc(x - .13, -top + .3, .26, top - .3 - h, '#c9ccd8', C.t, 1); g.pl([[x - .2, -top + .12], [x + .2, -top + .12], [x, -top]], '#4a4f66', C.t, 1);
  g.dv(-top, -S.hest, w, 1.2, `${f(D.largo)} de cañón`); g.dv(-K.alto, 0, -w, -1.2); if (top - K.alto > .1) g.dv(-top, -K.alto, -w, -1.2); return g.fin();
}

/* ========== PANELES ========== */
const avisos = (p: string) => D.av.filter(a => a.p == p).map(a => `<li class="${a.n}"><b>${a.n == 'error' ? 'Corregir: ' : 'Revisar: '}</b>${a.t}</li>`).join(''), cw = (id: string) => imprime ? 600 : Math.min(640, Math.max(280, $(id).clientWidth - 50)); let imprime = false;
const NOMDES: Record<string, string> = { red: 'Alcantarillado', dren: 'Fosa y drenes', pozo: 'Fosa y pozo absorbente', seco: 'Baño seco y drenes' };
function aguaHTML() {
  const w = cw('#aguac'); $('#aguac').innerHTML = `<ul class="avisos">${avisos('agua')}</ul><div class="graf">${esquema(w)}</div>
  <div class="grupo"><h3>Agua fría<span>${f(D.Q, 0)} L/min</span></h3>${linea('Consumo al día', `${fp(D.Qd)} L`)}${linea('Gasto si se abre todo', `${fp(D.QI)} L/min`)}${linea('Tubería hasta la casa', `${D.dExt[0]} mm`)}${linea('Tubería dentro de la casa', `${D.dInt[0]} mm`)}${linea('Presión que se pierde', `${f(D.hf, 1)} m`)}${linea('Presión en la ducha', `${f(D.final, 1)} m, mínimo ${D.min}`)}${D.red ? linea('Medidor', `${D.med[0]} mm`) : linea('Estanque', `${fp(D.est)} L`)}${D.bomba ? linea('Bomba', `${f(D.QB, 0)} L/min a ${f(D.Hb, 0)} m`) : ''}${!D.red && S.amas > 0 ? linea('Consumo de todas las casas', `${fp(D.QdT)} L al día`) + (S.cagu == 'no' ? `<p class="nota">${D.bomba ? 'Estanque y bomba se compran' : 'El estanque se compra'} en otra casa.</p>` : '') : ''}${D.est && movil() ? `<p class="nota">El estanque lleno pesa ${fp(D.est)} kg. Va en el suelo, no en la casa.</p>` : ''}</div>
  ${S.ac == 'no' ? '' : `<div class="grupo"><h3>Agua caliente<span>${S.ac == 'termo' ? `${D.vt} L` : `${D.lts} L/min`}</span></h3>${linea('Duchas a la vez', String(D.nd))}${S.ac == 'termo' ? linea('Potencia del termo', `${fp(D.wt)} W`) : linea('Gas para agua caliente', `${f(D.gas, 0)} kg al mes`)}${linea('Energía', `${f(D.kwhAC, 1)} kWh al día`)}<p class="nota">${S.ac == 'termo' ? 'Fíjalo a la estructura: lleno pesa más que su capacidad en litros.' : 'Instálalo afuera o de tiro forzado con ducto al exterior, nunca en baño o dormitorio. Lo conecta un instalador autorizado SEC.'}</p></div>`}
  <div class="grupo"><h3>Desagüe<span>${NOMDES[S.des]}</span></h3>${linea('Carga de los artefactos', `${D.ueh} UEH`)}${linea('Tubo principal', `${D.dCol} mm al 3 %`)}${linea('Lo que baja en el trayecto', `${f(D.cae * 100, 0)} cm`)}${linea('Ventilación', '75 mm, 60 cm sobre el techo')}${D.fosa ? linea('Fosa séptica', `${fp(D.fosa)} L`) : ''}${S.pmas > 0 && S.des != 'red' ? linea('Personas que la usan', String(S.pers + S.pmas)) + (S.cfos == 'no' ? '<p class="nota">Se compra en otra casa.</p>' : '') : ''}${D.dren ? linea('Drenes', `${fp(D.dren)} m en ${D.lin} ${D.lin > 1 ? 'líneas' : 'línea'}`) + linea('Terreno que ocupan', `${f(D.dren / D.lin, 0)} × ${f(Math.max(1, (D.lin - 1) * 2 + .6), 1)} m`) : ''}${D.aAbs ? linea('Pozo absorbente', `Ø ${f(S.dPozo, 1)} × ${f(D.hAbs, 1)} m útiles`) : ''}${S.des == 'red' ? '' : `<p class="nota">${D.dren ? 'Drenes a 50 cm de profundidad o más, en líneas de hasta 20 m separadas 2 m. ' : ''}Retira el lodo cada dos años. El proyecto lo aprueba la Seremi de Salud.</p>`}</div>`;
}
function propiaHTML() {
  const e = (t: string, v: number, d: string) => barra(t, `${f(v / 1000, 1)} kWh al día`, Math.min(1, v / D.WhT), d), h = D.hid, w = D.eol, mm = (s: number) => `${f(s, s % 1 ? 1 : 0)} mm²`;
  return `<div class="grupo"><h3>Energía propia<span>${f((D.ePan + D.eHid + D.eEol) / 1000, 1)} de ${f(D.WhT / 1000, 1)} kWh</span></h3>${S.wmas > 0 ? `<p class="nota">Alimenta también a otras casas: ${f(S.wmas / 1000, 1)} kWh al día.${S.cene == 'no' ? ' Se compra en otra casa.' : ''}</p>` : ''}${D.npan ? e('Sol', D.ePan, 'En el peor mes') : ''}${h ? e('Agua', D.eHid, 'Día y noche, con el caudal de la época seca') : ''}${w ? e('Viento', D.eEol, 'Promedio: varía mucho de un día a otro') : ''}${linea('Batería de litio', `${f(D.bat, 1)} kWh a ${D.vb} V`)}${linea('Reserva', `${f(D.diasBat, D.diasBat % 1 ? 1 : 0)} ${D.diasBat == 1 ? 'día' : 'días'}`)}${linea('Inversor', `${D.inv} kW`)}</div>`
    + (h ? `<div class="grupo"><h3>Turbina de agua<span>${fp(h.w)} W</span></h3>${linea('Desnivel útil', `${f(h.neto, 1)} de ${f(S.hh, 1)} m`)}${linea('Tubería', `${h.t[0]} mm, ${f(S.lh, 0)} m`)}${linea('Cable a las baterías', `${mm(D.cHid!.s)} a ${D.cHid!.v} V`)}<p class="nota">Deja correr parte del agua por el cauce. Usar un río o estero requiere derecho de aprovechamiento de la DGA.</p></div>` : '')
    + (w ? `<div class="grupo"><h3>Turbina de viento<span>${fp(Math.round(w.nom / 50) * 50)} W</span></h3>${linea('Viento a la altura de la torre', `${f(w.vh, 1)} m/s`)}${linea('Potencia media', `${fp(w.w)} W`)}${linea('Cable a las baterías', `${mm(D.cEol!.s)} a ${D.cEol!.v} V`)}<p class="nota">Mide el viento en el lugar antes de comprar: con la mitad del viento sale la octava parte de la energía.</p></div>` : '')
    + (D.kwGen ? `<div class="grupo"><h3>Generador de respaldo<span>${D.kwGen} kW</span></h3>${linea('Bencina para cargar la batería', `${f(D.carga, 1)} L`)}<p class="nota">Con generador basta un día de batería.</p></div>` : '');
}
function luzHTML() {
  $('#luzc').innerHTML = `<ul class="avisos">${avisos('luz')}</ul><div class="grupo desliza"><h3>Circuitos<span>${D.circ.length}</span></h3><table class="compara circ"><thead><tr><th>Circuito</th><th>Carga</th><th>Automático</th><th>Cable</th><th>Largo máximo</th></tr></thead><tbody>${D.circ.map(c => `<tr><td>${c.n}</td><td>${fp(c.w)} W</td><td>${c.aut} A</td><td>${f(c.s, c.s % 1 ? 1 : 0)} mm²</td><td>${f(c.lmax, 0)} m</td></tr>`).join('')}</tbody></table></div>
  <div class="grupo"><h3>Tablero<span>${D.gen} A</span></h3>${linea('Carga simultánea', `${f(D.dem / 1000, 1)} kW, ${f(D.I, 0)} A`)}${linea('Diferenciales de 30 mA', String(D.dif))}${linea(`Cable hasta ${S.src == 'red' ? 'el empalme' : 'el inversor'}`, `${D.sA} mm²`)}${linea('Voltaje que se pierde', `${f(D.cai * 100, 1)} %, máximo 3`)}<p class="nota">Todos los circuitos llevan tierra y diferencial.</p></div>
  <div class="grupo"><h3>Puntos mínimos</h3>${linea('Luces', String(D.cen))}${linea('Enchufes dobles en dormitorios y estar', String(D.enG))}${linea('Enchufes dobles en cocina', '3')}${S.art.lvd ? linea('Enchufe doble en lavadero', '1') : ''}${linea('Enchufe en cada baño, fuera de la ducha', String(K.banos))}</div>
  <div class="grupo"><h3>Consumo<span>${f(D.Wh / 1000, 1)} kWh al día</span></h3>${[...D.eq].sort((a, b) => b.q * b.w * b.h - a.q * a.w * a.h).slice(0, 7).map(x => barra(x.n, `${fp(x.q * x.w * x.h)} Wh`, Math.min(1, x.q * x.w * x.h / D.Wh))).join('')}${linea('Al mes', `${fp(D.Wh * 30 / 1000)} kWh`)}</div>
  ${D.sol ? propiaHTML() : ''}${D.npan ? `<div class="grupo"><h3>Paneles solares<span>${D.npan} de 550 W</span></h3>${linea('Sol útil en invierno', `${f(D.hsp, 1)} horas`)}${linea('Inclinación, mirando al ' + (O.lat < 0 ? 'norte' : 'sur'), `${f(D.inc, 0)}°`)}${linea('Regulador MPPT', `${D.reg} A`)}${linea('Superficie de paneles', `${f(D.npan * 2.6, 0)} m²`)}<p class="nota">Calculado para el peor mes. En verano sobra energía.</p></div>` : ''}<p class="nota">La instalación la ejecuta y declara (TE1) un instalador autorizado por la SEC.</p>`;
}
function estufaHTML() {
  const w = cw('#estufac'); $('#estufac').innerHTML = `<ul class="avisos">${avisos('estufa')}</ul>` + (!D.comun ? `<div class="grupo"><h3>${FUE[S.est as Fuente]}<span>${f(D.nec, 1)} kW</span></h3><p>Es lo que pide la casa en el día más frío, con ${f(T0, 1)} °C afuera.${esPropia(S.est) ? ` Sus medidas, pasos y compras están en <a href="./calefaccion.html">Calefacción</a>.${D.quema ? '' : ' Su consumo ya está sumado en Luz.'}` : ' Elige con qué calentarla o calcula un equipo eléctrico en Luz.'}</p>${D.quema ? linea('Día más frío', `${f(D.kgDia, 0)} kg de leña seca`) + linea('Al año, aproximado', `${f(D.m3, 1)} m³ de leña apilada`) : ''}</div>` : `${D.lena ? `<div class="graf">${canon(Math.min(460, w))}</div>` : ''}
  <div class="grupo"><h3>Potencia<span>${f(D.nec, 1)} kW</span></h3>${barra('Lo que pide la casa', `${f(D.nec, 1)} de ${f(S.kwe, 1)} kW`, D.nec / S.kwe, `Con ${f(T0, 1)} °C afuera y ${TI} °C adentro, según Clima y confort.`)}${linea('Día más frío', `${f(D.kgDia, 0)} kg de ${D.lena ? 'leña seca' : 'pellet'}`)}${linea('Al año, aproximado', D.lena ? `${f(D.m3, 1)} m³ de leña apilada` : `${fp(D.kgAno)} kg`)}</div>
  ${D.lena ? `<div class="grupo"><h3>Cañón<span>${D.dCan} pulgadas</span></h3>${linea('Largo total', `${f(D.largo)} m`)}${linea('Sobresale del techo', `${f(D.sobre)} m${D.sobre > 1.5 ? ', con tensores' : ''}`)}${linea('Doble cañón al cruzar el techo', `${D.dCan + 4} pulgadas`)}</div>
  <div class="grupo"><h3>Distancias mínimas</h3>${linea('Estufa a muro de madera', '30 cm')}${linea('Cañón simple a vigas', '25 cm')}${linea('Doble cañón a madera', '15 cm')}${linea('Base que sobresale de la estufa', '30 cm')}${linea('Muebles, ropa y cortinas', '3 m')}<p class="nota">Son del manual de una estufa chilena. Si el manual de la tuya pide más, manda ese.</p></div>` : '<p class="nota">Sigue el manual para la salida de gases de 80 mm. Necesita electricidad: ya está sumada en Luz.</p>'}
  <div class="grupo"><h3>Antes de encender</h3><ul><li>Pon un detector de humo y monóxido de carbono.</li><li>Deja una entrada de aire fija desde afuera, cerca de la estufa.</li>${D.lena ? '<li>Limpia el cañón al menos una vez al año.</li><li>Usa un cañón solo para la estufa.</li>' : ''}${/Domo|Yurta/.test(K.tipo) ? '<li>Si la cubierta es de lona, usa el paso de cañón del fabricante.</li>' : ''}${/ruedas/.test(K.tipo) ? '<li>Atornilla la estufa al piso y desmonta el cañón exterior antes de viajar.</li>' : ''}<li>Revisa si tu comuna restringe la leña.</li></ul></div>`);
}
let Mat = materiales(S, { piso: 1, alto: 1, dorm: 0, banos: 0, inc: 0, redondo: false, calor: 0, lat: -39 }, calcula(S, { piso: 20, alto: 3, dorm: 1, banos: 1, inc: 0, redondo: false, calor: 1, lat: -39 }));
const cant = (x: Item) => `${f(x.c, Number.isInteger(x.c) ? 0 : 1)} ${x.c == 1 ? x.u.replace(/^(tira|rollo)s/, '$1') : x.u}`, tot = () => suma(Mat.flatMap(g => g.i), x => x.c * precio(x, {})), falta = () => Mat.flatMap(g => g.i).filter(x => !precio(x, {})).length;
function comprasHTML() {
  $('#lista').innerHTML = Mat.map(g => `<div class="grupo"><h3>${g.t}</h3>${g.i.map(x => `<div class="item"><div>${x.nom}${x.det ? `<div class="det">${x.det}</div>` : ''}</div><div class="cant">${cant(x)}</div><div class="precio"><label for="p-${x.id}">Precio unitario</label><input id="p-${x.id}" type="number" inputmode="decimal" min="0" step="any" data-precio="${x.id}" placeholder="Precio" value="${precio(x, {}) || ''}"><output data-imp="${x.id}"></output></div></div>`).join('')}</div>`).join(''); total();
}
function total() { for (const x of Mat.flatMap(g => g.i)) { const e = $(`[data-imp="${x.id}"]`), v = x.c * precio(x, {}); if (e) e.textContent = v ? `$ ${fp(v)}` : '' } const n = falta(); $('#total').textContent = `$ ${fp(tot())}`; $('#faltan').textContent = n ? `Total parcial, faltan ${n} precios` : 'Total'; $<HTMLButtonElement>('#pasa').hidden = !CLAVE[S.casa] }

/* ========== CICLO ========== */
const visible = () => $$('.der .panel').find(p => p.classList.contains('activo'))?.id;
function render(todo = false) {
  K = casa(); O = obra(); D = calcula(S, O); Mat = materiales(S, O, D); const v = visible(), hay = (id: string) => todo || v == id;
  $('#casares').textContent = `${K.tipo}, ${f(K.piso, 0)} m²`; $('#aguares').textContent = OPC.ab.find(x => x[0] == S.ab)![1]; $('#artres').textContent = String(suma(D.arts, a => a.c)); $('#desres').textContent = NOMDES[S.des]; $('#luzres').textContent = OPC.src.find(x => x[0] == S.src)![1]; $('#estres').textContent = D.comun ? `${FUE[S.est as Fuente]}, ${f(S.kwe, 1)} kW` : FUE[S.est as Fuente];
  $('#resumen').innerHTML = [[`${fp(D.Qd)} L`, 'de agua al día'], [D.fosa ? `${fp(D.fosa)} L` : NOMDES[S.des], D.fosa ? 'de fosa séptica' : 'para el desagüe'], [`${f(D.Wh / 1000, 1)} kWh`, `al día, ${D.circ.length} circuitos`], [`${f(D.nec, 1)} kW`, 'de calefacción']].map(([a, b]) => `<div><b>${a}</b><span>${b}</span></div>`).join('');
  $('#avisos').innerHTML = ['agua', 'luz', 'estufa'].map(avisos).join(''); if (hay('agua')) aguaHTML(); if (hay('luz')) luzHTML(); if (hay('estufa')) estufaHTML(); if (hay('compras')) comprasHTML(); graba('instal', { ...suelta(), por });
}
document.addEventListener('input', e => {
  const t = e.target as HTMLInputElement, d = t.dataset;
  if (d.n) { const v = num(t.value, LIM[d.n]); if (v === null) return; (S as any)[d.n] = d.n == 'pers' || d.n == 'curvas' || d.n == 'pmas' ? Math.round(v) : v; render() }
  else if (d.a) { const v = num(t.value, [0, 20]); if (v === null) return; S.art[d.a as Art] = Math.round(v); render() } else if (d.e) { const v = num(t.value, [[0, 50], [0, 24], [0, 15000]][+d.i!]); if (v === null) return; S.eq[d.e][+d.i!] = v; render() } else if (d.m) { const v = num(t.value, [1.5, 40]); if (v === null) return; S.man[+d.m] = v; render() }
  else if (d.precio) { const x = Mat.flatMap(g => g.i).find(x => x.id == d.precio); if (x) { ponPrecio(x, parseFloat(t.value), {}); total() } }
});
document.addEventListener('change', e => {
  const t = e.target as HTMLInputElement, d = t.dataset; if (d.s) { if (d.s == 'casa') cambia(t.value); else (S as any)[d.s] = t.value; if (d.s == 'est') decide(S.casa, S.est as Fuente); render(); armaForm(); $<HTMLSelectElement>('#s-' + d.s).focus() }
  else if (d.n) t.value = String((S as any)[d.n]); else if (d.a) t.value = String(S.art[d.a as Art]); else if (d.e) t.value = String(S.eq[d.e][+d.i!]); else if (d.m) t.value = String(S.man[+d.m]);
});
document.addEventListener('click', e => {
  const b = (e.target as Element).closest<HTMLElement>('button'); if (!b) return;
  if (b.dataset.t) { $$('nav button').forEach(x => x.setAttribute('aria-selected', String(x == b))); $$('.panel').forEach(p => p.classList.toggle('activo', p.id == b.dataset.t)); render(); scrollTo(0, 0); $('.der').scrollTop = 0 }
  else if (b.id == 'imprimir') print();
  else if (b.id == 'csv') { const q = (v: string) => `"${v.replace(/"/g, '""')}"`, n = (v: number) => String(+v.toFixed(2)).replace('.', ','); baja('compras-instalaciones.csv', '\ufeff' + ['Grupo;Material;Cantidad;Unidad;Precio unitario;Total', ...Mat.flatMap(g => g.i.map(x => [q(g.t), q(x.nom), n(x.c), q(x.u), n(precio(x, {})), n(x.c * precio(x, {}))].join(';')))].join('\r\n'), 'text/csv') }
  else if (b.id == 'pasa') { const k = CLAVE[S.casa], g = lee(k); if (!g?.S) return; const v = Math.round(tot()); if (!v) { toast('Escribe algún precio primero'); return } toast(graba(k, { ...g, B: { ...g.B, ins: v } }) ? 'Costo pasado a la casa' : 'No se pudo guardar') }
});
addEventListener('beforeprint', () => { imprime = true; render(true) }); addEventListener('afterprint', () => { imprime = false; render() }); addEventListener('resize', () => render()); addEventListener('storage', e => { if (e.key == 'precios') { relee(); if (visible() == 'compras') comprasHTML() } });
if (nuevo) { ajusta(S, K); estufa(S, obra()) } HO.trae(); addEventListener('input', () => HO.guarda()); render(); armaForm(); if (matchMedia('(min-width:1000px)').matches) $('nav [data-t=agua]').click();
