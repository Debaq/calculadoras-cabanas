import '../comun/estilo.css';
import '../confort/confort.css';
import './resumen.css';
import { $, $$, esc, f, fp, graba, lee, toast } from '../comun/util';
import { linea, opciones } from '../comun/app';
import { relee } from '../comun/precios';
import { ETAPAS, LETRAS, actual, casas, nombre, ruta } from '../comun/actual';
import { aFecha } from '../obra/calculo';
import { Resumen, alDia, guardado, reune, viejas } from './calculo';
let k = '', R: Resumen | null = null;
const FE = new Intl.DateTimeFormat('es-CL', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }), din = (v: number) => `${esc(R!.mon)} ${fp(v)}`.trim(), cuantos = (n: number, a: string, b: string) => `${n} ${n == 1 ? a : b}`;
function elige() { const a = actual(), l = casas(); k = a && guardado(a) ? a : l[0] ?? '' }
function render() {
  R = k ? reune(k) : null; 
  const l = [...new Set([k, ...casas()])].filter(Boolean); $('#fcasa').innerHTML = l.length ? `<div class="campo ancho"><label for="s-casa">Casa</label><select id="s-casa">${opciones(l.map(x => [x, esc(`${LETRAS[x[0]][2]}: ${nombre(x)}`)] as [string, string]), k)}</select></div>` : '';
  if (!R) { $('#resumen').innerHTML = ''; $('#avancec').innerHTML = `<div class="vacio"><p>${k ? 'No se pudo leer esta casa. Ábrela en su calculadora y vuelve.' : 'Todavía no tienes una casa. Elige una para armar el resumen.'}</p><a class="boton fuerte" href="${ruta('casa', k || null)}">${k ? 'Abrir la casa' : 'Elegir una casa'}</a></div>`; $('#presuc').innerHTML = $('#faltac').innerHTML = ''; return }
  const r = R, o = r.obra, V = viejas(r), hechos = r.pasos.filter(x => !x.op && x.ok).length, deb = r.pasos.filter(x => !x.op).length;
  $('#casares').textContent = `${r.tipo}, ${f(r.piso, 0)} m²`;
  $('#resumen').innerHTML = [[din(r.total), r.sin ? 'costo parcial' : 'costo total'], [`${hechos} de ${deb}`, 'pasos con datos'], [o ? f(o.sem, 0) : 'Sin plan', o ? 'semanas de obra' : 'de obra'], [o ? FE.format(aFecha(o.fin)) : 'Sin fecha', 'de término']].map(([a, b]) => `<div><b>${a}</b><span>${b}</span></div>`).join('');
  $('#avancec').innerHTML = ETAPAS.map((e, i) => { const p = r.pasos.filter(x => x.e == i); return p.length ? `<div class="grupo"><h3>${i + 1}. ${e.n}</h3><ul class="pasos2">${p.map(x => `<li><a class="${x.ok ? 'ok' : x.op ? 'op' : ''}" href="${ruta(x.p, k)}"><i aria-hidden="true">${x.ok ? '✓' : ''}</i><b>${x.n}</b><small>${x.d}</small></a></li>`).join('')}</ul></div>` : '' }).join('');
  $('#presuc').innerHTML = `<div class="grupo"><h3>Costo de la casa</h3>${r.l.map(([t, v]) => linea(t, din(v))).join('')}${linea('Total', din(r.total), 'fuerte')}${linea('Costo por m² interior', din(r.total / r.piso))}</div>${r.partes.length ? `<div class="grupo"><h3>Lo que suman las otras páginas</h3>${r.partes.map(p => `<div class="parte"><a href="./${p.p}.html">${p.n}</a><b>${p.v ? din(p.v) : 'Sin precios'}</b><small>${!p.v ? 'Escribe los precios en Compras.' : p.v == p.puesto ? 'Sumado al presupuesto.' : p.puesto ? `En el presupuesto hay ${din(p.puesto)}.` : 'Todavía no está sumado.'}${p.v && p.sin ? ` Faltan ${p.sin} de ${p.tot} precios.` : ''}</small></div>`).join('')}</div>` : ''}${V.length ? '<div class="botones"><button class="boton fuerte" id="aldia">Actualizar el presupuesto</button></div>' : ''}<div class="botones"><button class="boton" id="imprimir">Imprimir o guardar en PDF</button></div>`;
  if ($<HTMLButtonElement>('#aldia') && k.includes(':')) $('#aldia').parentElement!.innerHTML = '<p class="nota">Es una versión guardada. Ábrela en su calculadora para cambiar su presupuesto.</p>';
  const P: [string, string, string][] = []; if (r.mal) P.push(['Resistencia', cuantos(r.mal, 'aviso por corregir en el diseño', 'avisos por corregir en el diseño'), ruta('casa', k)]);
  for (const x of r.pasos) if (!x.op && !x.ok && x.p != 'casa' && x.p != 'modo-obra' && x.p != 'mantencion') P.push([x.n, x.d, ruta(x.p, k)]);
  if (r.sin) P.push(['Precios de la casa', `Faltan ${r.sin} de ${r.tot}. Se escriben en Materiales.`, ruta('casa', k)]); for (const p of r.partes) if (p.sin) P.push([`Precios de ${p.n.toLowerCase()}`, `Faltan ${p.sin} de ${p.tot}. Se escriben en Compras.`, `./${p.p}.html`]);
  if (o && !r.partes.some(p => p.k == 'mo')) P.push(['Valor de la hora', 'Sin él no se calcula la mano de obra. Se escribe en Organizar la obra.', './obra.html']); if (V.length) P.push(['Presupuesto', `${cuantos(V.length, 'parte cambió o no está sumada', 'partes cambiaron o no están sumadas')}. Actualízalo en Presupuesto.`, '#presu']);
  $('#faltac').innerHTML = P.length ? `<div class="grupo"><ul class="pasos2">${P.map(([a, b, u]) => `<li><a href="${u}"><i aria-hidden="true">!</i><b>${a}</b><small>${b}</small></a></li>`).join('')}</ul></div>` : '<p class="vacio">Nada pendiente.</p>';
}
const ve = (t: string) => { $$('nav button').forEach(x => x.setAttribute('aria-selected', String(x.dataset.t == t))); $$('.panel').forEach(p => p.classList.toggle('activo', p.id == t)); scrollTo(0, 0); $('.der').scrollTop = 0 };
document.addEventListener('change', e => { const t = e.target as HTMLSelectElement; if (t.id == 's-casa') { k = t.value; render(); $('#s-casa').focus() } });
document.addEventListener('click', e => {
  const x = e.target as Element, b = x.closest<HTMLElement>('button'); if (x.closest('a[href="#presu"]')) { e.preventDefault(); ve('presu') } else if (b?.dataset.t) ve(b.dataset.t); else if (b?.id == 'imprimir') print();
  else if (b?.id == 'aldia' && R) { const c = LETRAS[k][0], g = lee(c); toast(g?.S && graba(c, { ...g, B: alDia(g.B, R) }) ? 'Presupuesto al día' : 'No se pudo guardar'); render() }
});
addEventListener('storage', () => { relee(); elige(); render() }); addEventListener('pageshow', e => { if (e.persisted) { relee(); elige(); render() } });
elige(); render(); if (matchMedia('(min-width:1000px)').matches) ve('presu');
