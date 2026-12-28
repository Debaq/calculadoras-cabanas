import './inicio.css';
import { $, baja, esc, graba, lee } from './comun/util';
import { CLAVES, Copia, abre, cuenta, escribe, funde, junta, MAX, texto } from './comun/respaldo';
import { ETAPAS, LETRAS, actual, casas, etapas, nombre, pendiente, ponActual, ruta } from './comun/actual';
import { SUELOS } from './comun/suelo';
import { LIMT, ponTerreno, terreno } from './comun/terreno';
import { TSIS, ZSIS } from './comun/lateral';
import { zonaSismica } from './comun/sismo';
import { LUGARES } from './confort/norma';
// muestra el proyecto en curso de cada calculadora
for (const [k, clave] of [['A', 'casaA'], ['C', 'casaC'], ['D', 'domo'], ['R', 'cabana'], ['T', 'tiny'], ['B', 'arbol'], ['P', 'palafito'], ['K', 'troncos'], ['Y', 'yurta'], ['G', 'bodega'], ['E', 'escala'], ['U', 'muebles']]) {
  try { const n = JSON.parse(localStorage.getItem(clave) || 'null')?.S?.nombre, e = $(`[data-k=${k}] .sigue`); if (n) { e.innerHTML = `<span class="oculto">Seguir con </span>${esc(n)}`; e.hidden = false } } catch { /* sin almacenamiento */ }
}
// la casa actual y lo que sigue
function mio() {
  const k = actual(), m = $('#mio'); m.hidden = !k; if (!k) return; const s = pendiente(k), i = etapas(k).findIndex(e => e.l.some(x => x.p == s.p)), l = casas(), t = k == 'M' ? '' : LETRAS[k[0]][2];
  m.innerHTML = `<small>Tu casa actual${t ? `: ${t}` : ''}</small><h2>${esc(nombre(k))}</h2><div class="bot"><a class="fuerte" href="${ruta(s.p, k)}">Seguir: ${s.n}</a>${ruta('casa', k).startsWith('./#') ? '' : `<a href="${ruta('casa', k)}">Ver el diseño</a><a href="./resumen.html">Resumen y costos</a>`}</div><p>Etapa ${i + 1} de 4, ${ETAPAS[i].n.toLowerCase()}.</p>${l.filter(x => x != k).length ? `<label>Cambiar de casa<select id="cambia">${[...new Set([k, ...l])].map(x => `<option value="${esc(x)}">${esc(nombre(x))}${x == 'M' ? '' : ` (${LETRAS[x[0]][2]})`}</option>`).join('')}</select></label>` : ''}`;
}
mio(); $('#mio').addEventListener('change', e => { ponActual((e.target as HTMLSelectElement).value); mio(); $('#cambia').focus() });
// terreno: se escribe una vez y lo usan todas
const nom = (l: typeof LUGARES[0]) => `${l.comuna}${l.lim ? ` (${l.lim})` : ''}`, t = terreno(), v = t ?? { lugar: '', zona: '', suelo: 'nose', qSuelo: 0, viento: .7, nieve: .5, zsis: '3', tsis: 'E' };
const num = (k: 'qSuelo' | 'viento' | 'nieve', et: string) => `<label>${et}<input type="number" inputmode="decimal" step="any" data-t="${k}" value="${v[k]}"></label>`;
const sel = (k: 'zsis' | 'tsis', et: string, o: [string, string][]) => `<label class="ancho">${et}<select data-t="${k}">${o.map(([a, t]) => `<option value="${a}" ${a == v[k] ? 'selected' : ''}>${t}</option>`).join('')}</select></label>`;
$('#fterreno').innerHTML = `<label class="ancho">Comuna de Chile<input list="lugares" data-t="lugar" value="${esc(v.lugar)}" autocomplete="off" placeholder="Escribe el nombre"></label><datalist id="lugares">${[...new Set(LUGARES.map(nom))].sort((a, b) => a.localeCompare(b, 'es')).map(x => `<option value="${esc(x)}">`).join('')}</datalist>
<label class="ancho">Tipo de suelo<select data-t="suelo">${Object.entries(SUELOS).map(([k, s]) => `<option value="${k}" ${k == v.suelo ? 'selected' : ''}>${s.n}</option>`).join('')}</select></label>${num('viento', 'Presión del viento (kPa)')}${num('nieve', 'Nieve sobre el techo (kPa)')}${sel('zsis', 'Zona sísmica', ZSIS)}${sel('tsis', 'Suelo ante sismos', TSIS)}${num('qSuelo', 'Resistencia según estudio, en kPa (0 = la del tipo)')}`;
const zona = () => { const x = terreno(); $('#zonat').textContent = x ? x.zona ? `Zona térmica ${x.zona}, zona sísmica ${x.zsis}. Guardado.` : 'Guardado.' : 'Comuna, suelo, viento y nieve' }; zona();
$('#fterreno').addEventListener('change', e => {
  const i = e.target as HTMLInputElement, k = i.dataset.t as string;
  if (k == 'lugar') { const l = LUGARES.find(x => nom(x) == i.value) ?? LUGARES.find(x => !x.lim && x.comuna.toLowerCase() == i.value.trim().toLowerCase()); if (!l) { $('#zonat').textContent = i.value ? 'No encuentro esa comuna. Elígela de la lista.' : 'Sin comuna.'; if (!i.value) ponTerreno({ lugar: '', zona: '' }); return } i.value = nom(l); const z = zonaSismica(l.comuna); ponTerreno({ lugar: nom(l), zona: l.zona, lat: l.lat, zsis: z }); $<HTMLSelectElement>('[data-t=zsis]').value = z }
  else if (i.tagName == 'SELECT') ponTerreno({ [k]: i.value });
  else { const [a, b] = LIMT[k as keyof typeof LIMT], n = parseFloat(i.value.replace(',', '.')); if (isFinite(n)) ponTerreno({ [k]: Math.min(b, Math.max(a, n)) }); i.value = String(terreno()?.[k as 'viento'] ?? v[k as 'viento']) }
  zona();
});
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
  else if (id == 'si' && leido) { const hay = junta(); if (!escribe(funde(hay, leido))) { rev.innerHTML = '<p>No cabe en este navegador. No se cambió nada.</p>'; return } if (!leido.actual) localStorage.removeItem('actual'); try { sessionStorage.setItem('antes', JSON.stringify(hay)) } catch { sessionStorage.setItem('antes', '') } location.hash = 'respaldo'; location.reload() }
  else if (id == 'atras') { const a = JSON.parse(sessionStorage.getItem('antes') || 'null'); if (a && escribe(a, CLAVES)) { sessionStorage.removeItem('antes'); location.reload() } }
});
try { const a = sessionStorage.getItem('antes'); if (a !== null) rev.innerHTML = `<p>Respaldo cargado.</p>${a ? '<div class="bot"><button id="atras">Deshacer</button></div>' : ''}` } catch { /* sin almacenamiento */ }
if (location.hash == '#respaldo') { const d = $<HTMLDetailsElement>('#respaldo'); d.open = true; d.scrollIntoView() }
