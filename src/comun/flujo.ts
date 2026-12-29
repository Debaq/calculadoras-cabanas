/** Lo que une las páginas: menú de etapas en el encabezado, la casa actual y el paso que sigue. */
import { LETRAS, actual, etapas, marca, nombre, ponActual, ruta, siguiente } from './actual';
import { completa } from './clima';
import { $, $$, esc, toast } from './util';
const pag = location.pathname.split('/').pop()!.replace(/\.html$/, ''), letra = Object.keys(LETRAS).find(k => LETRAS[k][1] == pag && k != 'E'), cab = $('header'), elige = () => $<HTMLSelectElement>('#s-casa'), aca = () => letra ? 'casa' : pag == 'lugar' ? ({ '#casa': 'ubicar', '#equipos': 'equipos' } as Record<string, string>)[location.hash] ?? 'lugar' : pag;
if (!actual()) { const k = letra ?? (pag == 'lugar' ? '' : elige()?.value); if (k && k != 'M') ponActual(k) } // la casa nueva se guarda un momento después
const h1 = cab.querySelector('h1'), sub = document.createElement('small'), men = document.createElement('button'), dia = document.createElement('dialog'), av = document.createElement('div');
if (h1) h1.append(sub);
men.type = 'button'; men.className = 'etapas'; men.textContent = 'Etapas'; men.setAttribute('aria-haspopup', 'dialog'); cab.append(men);
dia.className = 'etd'; dia.setAttribute('aria-label', 'Etapas del proyecto'); document.body.append(dia);
men.onclick = () => {
  const k = actual(); dia.innerHTML = `<div class="etcab"><div><small>Casa actual</small><b>${k ? esc(nombre(k)) : 'Todavía no eliges'}</b></div><button type="button" class="boton">Cerrar</button></div><a class="boton res" href="./resumen.html"${pag == 'resumen' ? ' aria-current="page"' : ''}>Resumen y presupuesto</a>${etapas(k).map((e, i) => `<h2>${i + 1}. ${e.n}</h2><ul>${e.l.map(x => `<li><a href="${ruta(x.p, k)}"${x.p == aca() && (!letra || letra == k?.[0]) ? ' aria-current="page"' : ''}>${x.n}${x.op ? '<small>Opcional</small>' : ''}</a></li>`).join('')}</ul>`).join('')}<a class="boton" href="./">Inicio</a>`;
  dia.querySelector('button')!.onclick = () => dia.close(); dia.querySelectorAll('a').forEach(a => { a.onclick = () => dia.close() }); dia.showModal();
};
dia.onclick = e => { if (e.target == dia) dia.close() };
/** Al final de Medidas y de la última pestaña. */
const pies = (pag == 'lugar' ? [] : [$('#medidas'), $$('.der>.panel').at(-1)]).filter(Boolean).map(p => { const d = document.createElement('div'); d.className = 'botones paso'; const v = p!.querySelector('.version'); v ? v.before(d) : p!.append(d); return d });
function pinta() {
  const k = actual(), s = siguiente(aca(), k), v = elige()?.value, mia = pag == 'lugar' ? null : v && nombre(v) ? v : k;
  sub.textContent = mia && !['elige', 'con-lo-que-hay'].includes(pag) ? nombre(mia) : ''; for (const d of pies) d.innerHTML = s ? `<a class="boton fuerte" href="${ruta(s.p, k)}">Siguiente: ${s.n}</a>` : '';
  if (letra) { av.hidden = !k || k == letra; av.innerHTML = av.hidden ? '' : `<p>Estás viendo otro diseño. Tu casa actual es <b>${esc(nombre(k!))}</b>.</p><button type="button" class="boton">Usar esta como casa actual</button>`; const b = av.querySelector('button'); if (b) b.onclick = () => { ponActual(letra); pinta() } }
}
// abrir una página no decide nada: cuenta cambiar un dato o seguir al paso que viene
const suya = () => { const v = elige()?.value; return pag != 'lugar' && v && nombre(v) ? v : actual() }, cuenta = () => { const k = suya(); if (k && !letra) marca(k, aca()) };
for (const t of ['input', 'change']) document.addEventListener(t, e => { const x = e.target as HTMLElement; if (pag != 'lugar' && x.id != 's-casa' && x.closest('.panel')) cuenta() });
for (const d of pies) d.addEventListener('click', e => { if ((e.target as Element).closest('a')) cuenta() });
// sin casa, estas páginas calculan una de ejemplo
if (['confort', 'calefaccion', 'instalaciones', 'huerta', 'obra', 'modo-obra', 'mantencion'].includes(pag) && !actual()) { const a = document.createElement('div'); a.className = 'otra'; a.id = 'ejemplo'; a.setAttribute('role', 'status'); a.innerHTML = '<p>Todavía no eliges tu casa. Estos números son de una de ejemplo.</p><a class="boton fuerte" href="./#casas">Elegir mi casa</a>'; $('#medidas').prepend(a); document.addEventListener('change', () => { if (actual()) a.remove() }) }
// el clima sigue bajando aunque se haya salido de Mi terreno; si la página no se ha tocado, se pone al día sola
if (pag != 'lugar') { let usada = false; for (const t of ['input', 'change']) document.addEventListener(t, () => { usada = true }, { once: true }); completa().then(si => { if (!si) return; if (!usada && !document.querySelector('dialog[open]')) location.reload(); else if ($('#toast')) toast('Llegó el clima de tu terreno. Se usa al abrir la página de nuevo') }) }
if (letra) addEventListener('elegida', () => { ponActual(letra); pinta() });
if (letra) { av.className = 'otra'; av.setAttribute('role', 'status'); const r = $('#resumen'); r ? r.before(av) : $('#medidas').prepend(av) }
if (pag != 'lugar') document.addEventListener('change', e => { const t = e.target as HTMLSelectElement; if (t.id == 's-casa') { ponActual(t.value); pinta() } });
pinta();
