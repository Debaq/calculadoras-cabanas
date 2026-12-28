import './inicio.css';
import { $, baja, esc, graba, lee } from './comun/util';
import { CLAVES, Copia, abre, cuenta, escribe, funde, junta, MAX, texto } from './comun/respaldo';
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
{ const t = terreno(), e = $('[data-k=lugar] .sigue'); if (hayLugar(t)) { e.textContent = t!.lugar || 'Punto marcado en el mapa'; e.hidden = false } }
const b = $<HTMLButtonElement>('#instalar'); let ev: (Event & { prompt(): Promise<void> }) | null = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); ev = e as typeof ev; b.hidden = false }); b.onclick = async () => { await ev?.prompt(); b.hidden = true }; addEventListener('appinstalled', () => b.hidden = true);
// respaldo: un archivo con todo
const rev = $('#rev'), fecha = (t: string) => new Date(t + 'T12:00').toLocaleDateString('es-CL', { day: 'numeric', month: 'long', year: 'numeric' }), lista = (d: Copia) => `<ul>${cuenta(d).map(x => `<li>${esc(x)}</li>`).join('')}</ul>`; let leido: Copia | null = null;
const ultimo = () => { const u = lee('respaldo'), n = cuenta(junta()).length; $('#ulti').textContent = typeof u == 'string' && /^\d{4}-\d\d-\d\d$/.test(u) ? `Último: ${fecha(u)}` : n ? 'Todavía no haces ninguno' : 'Descargar o cargar todos tus datos'; $<HTMLButtonElement>('#baja').disabled = !n }; ultimo();
$('#baja').onclick = () => { const h = new Date(), f = `${h.getFullYear()}-${String(h.getMonth() + 1).padStart(2, '0')}-${String(h.getDate()).padStart(2, '0')}`; baja(`respaldo-cabanas-${f}.json`, texto(f), 'application/json'); graba('respaldo', f); ultimo() };
$('#sube').onclick = () => $('#arch').click();
$('#arch').onchange = async e => {
  const i = e.target as HTMLInputElement, a = i.files?.[0]; if (!a) return; const r = a.size > MAX ? 'Ese archivo es demasiado grande.' : abre(await a.text()); i.value = ''; leido = typeof r == 'string' ? null : r.d;
  rev.innerHTML = typeof r == 'string' ? `<p>${r}</p>` : `<p><b>Respaldo${r.f ? ` del ${fecha(r.f)}` : ''}</b></p>${lista(r.d)}<p>Reemplaza lo que tengas en este equipo de esa lista. Tus versiones guardadas y los demás precios se conservan.</p><div class="bot"><button id="si" class="fuerte">Cargar</button><button id="no">Cancelar</button></div>`;
};
rev.addEventListener('click', e => {
  const id = (e.target as Element).id; if (id == 'no') { rev.innerHTML = ''; leido = null }
  else if (id == 'si' && leido) { const hay = junta(); if (!escribe(funde(hay, leido))) { rev.innerHTML = '<p>No cabe en este navegador. No se cambió nada.</p>'; return } for (const k of ['actual', 'pasos', ...(leido.terreno ? ['clima'] : [])]) if (!leido[k]) localStorage.removeItem(k); try { sessionStorage.setItem('antes', JSON.stringify(hay)) } catch { sessionStorage.setItem('antes', '') } location.hash = 'respaldo'; location.reload() }
  else if (id == 'atras') { const a = JSON.parse(sessionStorage.getItem('antes') || 'null'); if (a && escribe(a, CLAVES)) { sessionStorage.removeItem('antes'); location.reload() } }
});
try { const a = sessionStorage.getItem('antes'); if (a !== null) rev.innerHTML = `<p>Respaldo cargado.</p>${a ? '<div class="bot"><button id="atras">Deshacer</button></div>' : ''}` } catch { /* sin almacenamiento */ }
if (location.hash == '#respaldo') { const d = $<HTMLDetailsElement>('#respaldo'); d.open = true; d.scrollIntoView() }
