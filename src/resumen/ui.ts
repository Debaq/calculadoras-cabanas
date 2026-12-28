import '../comun/estilo.css';
import '../confort/confort.css';
import './resumen.css';
import { $, $$, baja, esc, f, fp, graba, lee, toast } from '../comun/util';
import { linea, opciones } from '../comun/app';
import { origen, ponPrecio, relee } from '../comun/precios';
import { FECHA } from '../elige/precios';
import { Precio, csv, leeCsv } from './precios';
import { ETAPAS, LETRAS, actual, casas, nombre, ruta } from '../comun/actual';
import { aFecha } from '../obra/calculo';
import { Resumen, alDia, guardado, reune, viejas } from './calculo';
let k = '', R: Resumen | null = null, todos = false;
const FE = new Intl.DateTimeFormat('es-CL', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }), din = (v: number) => `${esc(R!.mon)} ${fp(v)}`.trim(), cuantos = (n: number, a: string, b: string) => `${n} ${n == 1 ? a : b}`;
function elige() { const a = actual(), l = casas(); k = a && guardado(a) ? a : l[0] ?? '' }
function render() {
  R = k ? reune(k) : null; 
  const l = [...new Set([k, ...casas()])].filter(Boolean); $('#fcasa').innerHTML = l.length ? `<div class="campo ancho"><label for="s-casa">Casa</label><select id="s-casa">${opciones(l.map(x => [x, esc(`${LETRAS[x[0]][2]}: ${nombre(x)}`)] as [string, string]), k)}</select></div>` : '';
  if (!R) { $('#resumen').innerHTML = ''; $('#avancec').innerHTML = `<div class="vacio"><p>${k ? 'No se pudo leer esta casa. Ábrela en su calculadora y vuelve.' : 'Todavía no tienes una casa. Elige una para armar el resumen.'}</p><a class="boton fuerte" href="${ruta('casa', k || null)}">${k ? 'Abrir la casa' : 'Elegir una casa'}</a></div>`; $('#presuc').innerHTML = $('#faltac').innerHTML = $('#preciosc').innerHTML = ''; return }
  const r = R, o = r.obra, V = viejas(r), hechos = r.pasos.filter(x => !x.op && x.ok).length, deb = r.pasos.filter(x => !x.op).length;
  $('#casares').textContent = `${r.tipo}, ${f(r.piso, 0)} m²`;
  $('#resumen').innerHTML = [[din(r.est ?? r.total), r.est ? 'costo estimado' : r.pre.some(a => !a.p) ? 'costo parcial' : 'costo total'], [`${hechos} de ${deb}`, 'pasos con datos'], [o ? f(o.sem, 0) : 'Sin plan', o ? 'semanas de obra' : 'de obra'], [o ? FE.format(aFecha(o.fin)) : 'Sin fecha', 'de término']].map(([a, b]) => `<div><b>${a}</b><span>${b}</span></div>`).join('');
  $('#avancec').innerHTML = ETAPAS.map((e, i) => { const p = r.pasos.filter(x => x.e == i); return p.length ? `<div class="grupo"><h3>${i + 1}. ${e.n}</h3><ul class="pasos2">${p.map(x => `<li><a class="${x.ok ? 'ok' : x.op ? 'op' : ''}" href="${ruta(x.p, k)}"><i aria-hidden="true">${x.ok ? '✓' : ''}</i><b>${x.n}</b><small>${x.d}</small></a></li>`).join('')}</ul></div>` : '' }).join('');
  $('#presuc').innerHTML = `<div class="grupo"><h3>Costo de la casa</h3>${r.l.map(([t, v]) => linea(t, din(v))).join('')}${linea('Total', din(r.total), 'fuerte')}${linea('Costo por m² interior', din(r.total / r.piso))}${r.est ? linea('Estimado con precios de referencia', din(r.est)) + `<p class="nota">Usa tus precios y, donde faltan en la casa y en agua, luz y estufa, precios estimativos de ${FECHA}. En la pestaña Precios está el lugar y la fecha de cada uno. Calefacción natural y huerta suman cuando les pones precio.</p>` : ''}</div>${r.partes.length ? `<div class="grupo"><h3>Lo que suman las otras páginas</h3>${r.partes.map(p => `<div class="parte"><a href="./${p.p}.html">${p.n}</a><b>${p.v ? din(p.v) : 'Sin precios'}</b><small>${!p.v ? 'Escribe los precios en la pestaña Precios.' : p.v == p.puesto ? 'Sumado al presupuesto.' : p.puesto ? `En el presupuesto hay ${din(p.puesto)}.` : 'Todavía no está sumado.'}${p.v && p.sin ? ` Faltan ${p.sin} de ${p.tot} precios.` : ''}</small></div>`).join('')}</div>` : ''}${V.length ? '<div class="botones"><button class="boton fuerte" id="aldia">Actualizar el presupuesto</button></div>' : ''}<div class="botones"><button class="boton" id="imprimir">Imprimir o guardar en PDF</button></div>`;
  if ($<HTMLButtonElement>('#aldia') && k.includes(':')) $('#aldia').parentElement!.innerHTML = '<p class="nota">Es una versión guardada. Ábrela en su calculadora para cambiar su presupuesto.</p>';
  const P: [string, string, string][] = []; if (r.mal) P.push(['Resistencia', cuantos(r.mal, 'aviso por corregir en el diseño', 'avisos por corregir en el diseño'), ruta('casa', k)]);
  for (const x of r.pasos) if (!x.op && !x.ok && x.p != 'casa' && x.p != 'modo-obra' && x.p != 'mantencion') P.push([x.n, x.d, ruta(x.p, k)]);
  const np = r.pre.filter(a => !a.p).length; if (np) P.push(['Precios', `Faltan ${np} de ${r.pre.length}.`, '#precios']);
  if (o && !r.partes.some(p => p.k == 'mo')) P.push(['Valor de la hora', 'Sin él no se calcula la mano de obra. Se escribe en Organizar la obra.', './obra.html']); if (V.length) P.push(['Presupuesto', `${cuantos(V.length, 'parte cambió o no está sumada', 'partes cambiaron o no están sumadas')}. Actualízalo en Presupuesto.`, '#presu']);
  $('#faltac').innerHTML = P.length ? `<div class="grupo"><ul class="pasos2">${P.map(([a, b, u]) => `<li><a href="${u}"><i aria-hidden="true">!</i><b>${a}</b><small>${b}</small></a></li>`).join('')}</ul></div>` : '<p class="vacio">Nada pendiente.</p>';
}
/** La lista se arma al abrir la pestaña o cambiar el filtro: al escribir, las filas se quedan quietas. */
const cant = (a: Precio) => `${f(a.c, Number.isInteger(+a.c.toFixed(2)) ? 0 : 1)} ${esc(a.x.u)}`, imp = (a: Precio) => a.p ? din(a.p * a.c) : '';
let L: Precio[] = [];
function cuentaPre() { if (!R) return; const n = R.pre.filter(a => !a.p).length; $('#npre').textContent = n ? `Faltan ${n} de ${R.pre.length} precios. Están primero los que más pesan en el costo.` : 'Están todos los precios.'; $('#preciosc [data-f=falta]').textContent = `Faltan (${n})` }
function preciosHTML() {
  if (!R) return; L = todos ? R.pre : R.pre.filter(a => !a.p); const ref = L.some(a => a.r);
  $('#preciosc').innerHTML = `<p id="npre" role="status"></p><div class="seg" role="group" aria-label="Qué mostrar"><button data-f="falta" aria-pressed="${!todos}"></button><button data-f="todos" aria-pressed="${todos}">Todos</button></div>
  <details class="cotiza"><summary>Cotizar con una planilla</summary><div class="cuerpo"><p class="nota">Baja la lista, complétala en Excel o mándala a la ferretería, y cárgala de vuelta con la columna «Precio unitario» llena.</p><div class="botones"><button class="boton" id="bajacsv">Bajar planilla</button><button class="boton" id="subecsv">Cargar precios</button><input type="file" id="archcsv" accept=".csv,text/csv,text/plain" hidden></div><div id="leido" role="status"></div></div></details>
  ${ref ? `<p class="nota">«Usar» copia el precio de referencia, con IVA. Son estimativos: cada uno dice el lugar y la fecha. Confírmalos antes de comprar.</p>` : ''}${L.length ? `<div class="grupo">${L.map((a, i) => `<div class="item"><div>${esc(a.x.nom)}<div class="det">${[a.x.det, a.de.join(', ')].filter(Boolean).map(esc).join('. ')}</div>${a.o ? `<div class="det ori">${fp(a.r)}. ${esc(origen(a.o))}</div>` : ''}</div><div class="cant">${cant(a)}</div><div class="precio"><label for="p-${i}">Precio unitario de ${esc(a.x.nom)}</label><input id="p-${i}" type="number" inputmode="decimal" min="0" step="any" data-pre="${i}" placeholder="Precio" value="${a.p || ''}"><output data-imp="${i}">${imp(a)}</output>${a.r && a.r != a.p ? `<button class="usar" data-usa="${i}" aria-label="Usar ${fp(a.r)} en ${esc(a.x.nom)}">Usar ${fp(a.r)}</button>` : ''}</div></div>`).join('')}</div>` : ''}`; cuentaPre();
}
/** Guarda el precio en la lista común. Al borrarlo, también sale el que la casa tenía de antes. */
function pon(a: Precio, v: number) { const c = LETRAS[k][0], g = k.includes(':') ? null : lee(c), P = { ...g?.P }; a.p = v; const ok = ponPrecio(a.x, v, P); if (!v && g?.S && a.x.id in (g.P ?? {})) graba(c, { ...g, P }); return ok }
const ve = (t: string) => { if (t == 'precios') preciosHTML(); $$('nav button').forEach(x => x.setAttribute('aria-selected', String(x.dataset.t == t))); $$('.panel').forEach(p => p.classList.toggle('activo', p.id == t)); scrollTo(0, 0); $('.der').scrollTop = 0 };
document.addEventListener('change', e => { const t = e.target as HTMLSelectElement; if (t.id == 's-casa') { k = t.value; render(); if ($('#precios').classList.contains('activo')) preciosHTML(); $('#s-casa').focus() } else if (t.dataset.pre) { render(); cuentaPre() } else if (t.id == 'archcsv') carga(t as unknown as HTMLInputElement) });
document.addEventListener('input', e => { const t = e.target as HTMLInputElement, a = L[+t.dataset.pre!]; if (!t.dataset.pre || !a) return; const v = parseFloat(t.value.replace(',', '.')); if (!pon(a, v > 0 ? v : 0)) toast('No se pudo guardar'); $(`[data-imp="${t.dataset.pre}"]`).innerHTML = imp(a) });
let leido: [Precio, number][] = [];
async function carga(i: HTMLInputElement) {
  const a = i.files?.[0]; i.value = ''; if (!a || !R) return; let t = ''; if (a.size < 5e6) { const b = await a.arrayBuffer(); try { t = new TextDecoder('utf-8', { fatal: true }).decode(b) } catch { t = new TextDecoder('windows-1252').decode(b) } }
  const r = leeCsv(t, R.pre), n = r?.no.length ?? 0; leido = r?.ok ?? []; $('#leido').innerHTML = !r ? '<p>No encuentro las columnas «Material» y «Precio unitario». Guarda la planilla como CSV y prueba otra vez.</p>' : `<p>${leido.length ? cuantos(leido.length, 'precio leído', 'precios leídos') : 'No hay precios para cargar'}.${n ? ` ${cuantos(n, 'fila no calza', 'filas no calzan')} con tu lista: ${r.no.slice(0, 5).map(esc).join(', ')}${n > 5 ? '…' : ''}.` : ''}</p>${leido.length ? '<div class="botones"><button class="boton fuerte" id="ponlos">Guardar estos precios</button></div>' : ''}`;
}
document.addEventListener('click', e => {
  const x = e.target as Element, b = x.closest<HTMLElement>('button'), h = x.closest('a')?.getAttribute('href'); if (h == '#presu' || h == '#precios') { e.preventDefault(); ve(h.slice(1)) } else if (b?.dataset.t) ve(b.dataset.t); else if (b?.id == 'imprimir') print(); else if (b?.dataset.f) { todos = b.dataset.f == 'todos'; preciosHTML(); $(`[data-f=${b.dataset.f}]`).focus() }
  else if (b?.dataset.usa) { const i = +b.dataset.usa, a = L[i], c = $<HTMLInputElement>(`#p-${i}`); pon(a, a.r); c.value = String(a.r); $(`[data-imp="${i}"]`).innerHTML = imp(a); b.remove(); c.focus({ preventScroll: true }); render(); cuentaPre() }
  else if (b?.id == 'bajacsv' && R) baja('cotizacion.csv', csv(L.length ? L : R.pre), 'text/csv'); else if (b?.id == 'subecsv') $('#archcsv').click(); else if (b?.id == 'ponlos') { for (const [a, v] of leido) pon(a, v); toast(cuantos(leido.length, 'precio guardado', 'precios guardados')); leido = []; render(); preciosHTML() }
  else if (b?.id == 'aldia' && R) { const c = LETRAS[k][0], g = lee(c); toast(g?.S && graba(c, { ...g, B: alDia(g.B, R) }) ? 'Presupuesto al día' : 'No se pudo guardar'); render() }
});
addEventListener('storage', () => { relee(); elige(); render() }); addEventListener('pageshow', e => { if (e.persisted) { relee(); elige(); render() } });
elige(); render(); if (matchMedia('(min-width:1000px)').matches) ve('presu');
