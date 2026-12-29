import './inicio.css';
import { $, $$, baja, esc, graba, lee } from './comun/util';
import { APARTE, CLAVES, MAX, Paquete, abre, cuenta, escribe, foto, junta, texto } from './comun/respaldo';
import { Dif, cambio, compara, ficha, mezcla, mio as guardado, nombreDe } from './comun/versiones';
import { anteriores, cuando } from './comun/anteriores';
import { cierra, expande, lista } from './comun/terrenos';
import { hayCuadros } from './comun/cuadros';
import { envia, recibe } from './comun/pasar';
import { ETAPAS, LETRAS, actual, casas, conLugar, etapas, nombre, pendiente, ponActual, ruta } from './comun/actual';
import { hayLugar, terreno } from './comun/terreno';
// muestra el proyecto en curso de cada calculadora
for (const [k, clave] of [['A', 'casaA'], ['C', 'casaC'], ['D', 'domo'], ['R', 'cabana'], ['T', 'tiny'], ['B', 'arbol'], ['P', 'palafito'], ['K', 'troncos'], ['Y', 'yurta'], ['G', 'bodega'], ['E', 'escala'], ['U', 'muebles']]) {
  try { const n = JSON.parse(localStorage.getItem(clave) || 'null')?.S?.nombre, e = $(`[data-k=${k}] .sigue`); if (n) { e.innerHTML = `<span class="oculto">Seguir con </span>${esc(n)}`; e.hidden = false } } catch { /* sin almacenamiento */ }
}
// la casa actual y lo que sigue
function mio() {
  const k = actual(), m = $('#mio'); if (!k) { const t = conLugar(); m.innerHTML = `<small>${t ? 'Sigue por aquí' : 'Empieza por aquí'}</small><h2>${t ? 'Elige tu casa' : 'Dónde vas a construir'}</h2><div class="bot"><a class="fuerte" href="./${t ? 'elige' : 'lugar'}.html">${t ? '¿Qué casa me conviene?' : 'Poner mi terreno'}</a>${t ? '<a href="#casas">Ya sé cuál quiero</a>' : ''}</div><p>${t ? 'Compara las nueve con tu presupuesto y tu terreno.' : 'De ahí salen el clima, las zonas de la norma y las cargas para todas las casas.'}</p>`; return } const s = pendiente(k), i = etapas(k).findIndex(e => e.l.some(x => x.p == s.p)), l = casas(), t = k == 'M' ? '' : LETRAS[k[0]][2];
  m.innerHTML = `<small>Tu casa actual${t ? `: ${t}` : ''}</small><h2>${esc(nombre(k))}</h2><div class="bot"><a class="fuerte" href="${ruta(s.p, k)}">Seguir: ${s.n}</a>${ruta('casa', k).startsWith('./#') ? '' : `<a href="${ruta('casa', k)}">Ver el diseño</a><a href="./resumen.html">Resumen y costos</a>`}</div><p>Etapa ${i + 1} de ${ETAPAS.length}, ${ETAPAS[i].n.toLowerCase()}.</p>${l.filter(x => x != k).length ? `<label>Cambiar de casa<select id="cambia">${[...new Set([k, ...l])].map(x => `<option value="${esc(x)}">${esc(nombre(x))}${x == 'M' ? '' : ` (${LETRAS[x[0]][2]})`}</option>`).join('')}</select></label>` : ''}`;
}
mio(); $('#mio').addEventListener('change', e => { ponActual((e.target as HTMLSelectElement).value); mio(); $('#cambia').focus() });
{ const t = terreno(), e = $('[data-k=lugar] .sigue'); const l = lista(); if (hayLugar(t) || l.length > 1) { const o = l.find(x => x.act), n = l.length - 1; e.textContent = `${l.length > 1 && o ? o.n : t?.lugar || 'Punto marcado en el mapa'}${n > 0 ? ` y ${n} ${n == 1 ? 'terreno' : 'terrenos'} más` : ''}`; e.hidden = false } }
const b = $<HTMLButtonElement>('#instalar'); let ev: (Event & { prompt(): Promise<void> }) | null = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); ev = e as typeof ev; b.hidden = false }); b.onclick = async () => { await ev?.prompt(); b.hidden = true }; addEventListener('appinstalled', () => b.hidden = true);
// respaldo: un archivo con todo
const rev = $('#rev'), fecha = (t: string) => new Date(t + 'T12:00').toLocaleDateString('es-CL', { day: 'numeric', month: 'long', year: 'numeric' }); let leido: Paquete | null = null;
const ultimo = () => { const u = lee('respaldo'), n = cuenta(junta()).length; $('#ulti').textContent = typeof u == 'string' && /^\d{4}-\d\d-\d\d$/.test(u) ? `Último: ${fecha(u)}` : n ? 'Todavía no haces ninguno' : 'Con la cámara o en un archivo'; $<HTMLButtonElement>('#baja').disabled = $<HTMLButtonElement>('#pasa').disabled = !n }; ultimo();
$('#baja').onclick = () => { const h = new Date(), f = `${h.getFullYear()}-${String(h.getMonth() + 1).padStart(2, '0')}-${String(h.getDate()).padStart(2, '0')}`; baja(`respaldo-cabanas-${f}.json`, texto(f, undefined, (q => ({ m: q.m, t: cierra(q).t, vs: q.vs }))(guardado())), 'application/json'); graba('respaldo', f); ultimo() };
$('#sube').onclick = () => $('#arch').click();
/** Lo que llega se compara parte por parte: lo más nuevo se toma solo y se pregunta por lo que cambió en los dos lados o por lo que aquí es más nuevo. */
function revisa(q: Paquete, tit: string) {
  leido = q; const a = guardado(), l = compara(a, q), viene = l.filter(x => x.e == 'viene'), duda = l.filter(x => x.e != 'viene'), lado = (x: Dif, suya: boolean) => { const o = suya ? q : a, c = cambio(x.p, o); return `<label><input type="radio" name="d-${x.p}" value="${suya ? 1 : 0}" ${x.e == 'mia' && !suya ? 'checked' : ''}><span><b>${suya ? 'La que llega' : 'La de aquí'}</b><small>${[c ? `Cambió ${cuando(c)}` : '', esc(ficha(x.p, o.d))].filter(Boolean).join('. ')}</small></span></label>` }, choca = duda.some(x => x.e == 'choca');
  const previas = q.vs.filter(v => !a.vs.some(x => x.id == v.id)).length, casas = Object.keys(q.d).filter(k => k.endsWith('-proy')).reduce((n, k) => n + q.d[k].filter((v: any) => !(a.d[k] ?? []).some((x: any) => x?.id == v.id)).length, 0), nv = previas + casas, nada = !l.length && !nv;
  rev.innerHTML = `<p><b>${tit}</b></p>${nada ? '<p>Ya tienes lo mismo aquí. No hay nada que cargar.</p>' : ''}${viene.length || nv ? `<p>Se agrega o se pone al día:</p><ul>${viene.map(x => `<li>${esc(nombreDe(x.p, q.d))}</li>`).join('')}${nv ? `<li>${nv} ${nv == 1 ? 'versión guardada' : 'versiones guardadas'}</li>` : ''}</ul>` : ''}${duda.length ? `<p>${choca ? 'Elige con cuál quedarte. La otra queda guardada como versión.' : 'Aquí tienes algo más nuevo. Se conserva, salvo que elijas la que llega.'}</p>${duda.length > 1 ? '<div class="bot"><button type="button" data-todas="0">Todas las de aquí</button><button type="button" data-todas="1">Todas las que llegan</button></div>' : ''}${duda.map(x => `<fieldset><legend>${esc(nombreDe(x.p, x.p in a.d ? a.d : q.d))}<small>${x.e == 'choca' ? 'Cambió en los dos lados' : 'La de aquí es más nueva'}</small></legend>${lado(x, false)}${lado(x, true)}</fieldset>`).join('')}` : ''}<div class="bot">${nada ? '' : '<button id="si" class="fuerte">Cargar</button>'}<button id="no">${nada ? 'Cerrar' : 'Cancelar'}</button></div>`; falta();
}
const elegidas = () => Object.fromEntries($$<HTMLInputElement>('#rev input:checked').map(i => [i.name.slice(2), i.value == '1'])), falta = () => { const b = $<HTMLButtonElement>('#si'); if (b) b.disabled = $$('#rev fieldset').some(x => !x.querySelector(':checked')) };
$('#arch').onchange = async e => {
  const i = e.target as HTMLInputElement, a = i.files?.[0]; if (!a) return; const r = a.size > MAX ? 'Ese archivo es demasiado grande.' : abre(await a.text()); i.value = ''; if (typeof r == 'string') { leido = null; rev.innerHTML = `<p>${r}</p>` } else revisa(expande(r), `Respaldo${r.f ? ` del ${fecha(r.f)}` : ''}`);
};
rev.addEventListener('change', falta);
rev.addEventListener('click', e => {
  const b = e.target as HTMLElement, id = b.id; if (id == 'no') { rev.innerHTML = ''; leido = null }
  else if (b.dataset.todas) { $$<HTMLInputElement>(`#rev input[value="${b.dataset.todas}"]`).forEach(i => { i.checked = true }); falta() }
  else if (id == 'si' && leido) { const hay = foto(), r = mezcla(guardado(), leido, elegidas()); if (!leido.d.pasos && !Object.keys(r.d.pasos ?? {}).length) { delete r.d.pasos; r.borra.push('pasos') } if (!escribe(r.d, r.borra)) { rev.innerHTML = '<p>No cabe en este navegador. No se cambió nada.</p>'; return } try { sessionStorage.setItem('antes', JSON.stringify(hay)) } catch { sessionStorage.setItem('antes', '') } location.hash = 'respaldo'; location.reload() }
  else if (id == 'atras') { const a = JSON.parse(sessionStorage.getItem('antes') || 'null'); if (a && escribe(a, [...CLAVES, ...APARTE])) { sessionStorage.removeItem('antes'); location.reload() } }
});
try { const a = sessionStorage.getItem('antes'); if (a !== null) rev.innerHTML = `<p>Datos cargados.</p>${a ? '<div class="bot"><button id="atras">Deshacer</button></div>' : ''}` } catch { /* sin almacenamiento */ }
anteriores($('#previas'), undefined, '', n => { $('#dprevias').hidden = !n; $('#nprevias').textContent = String(n) });
// con la cámara: uno muestra los códigos y el otro los lee
const lector = () => recibe(t => { const r = abre(t); if (typeof r == 'string') rev.innerHTML = `<p>${r}</p>`; else revisa(expande(r), 'Llegó del otro equipo'); $<HTMLDetailsElement>('#respaldo').open = true; rev.scrollIntoView({ block: 'center' }) });
if (hayCuadros()) { $('#pasa').onclick = () => envia(); $('#recibe').onclick = lector; const porHash = () => { const h = location.hash; if (h != '#pasar' && h != '#recibir') return; history.replaceState(null, '', location.pathname + location.search); const d = $<HTMLDetailsElement>('#respaldo'); d.open = true; d.scrollIntoView(); if (h == '#recibir') lector(); else if (!$<HTMLButtonElement>('#pasa').disabled) envia() }; porHash(); addEventListener('hashchange', porHash) } else $('#camara').hidden = true;
if (location.hash == '#respaldo') { const d = $<HTMLDetailsElement>('#respaldo'); d.open = true; d.scrollIntoView() }
