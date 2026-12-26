import './inicio.css';
import { $, esc } from './comun/util';
import { SUELOS } from './comun/suelo';
import { LIMT, ponTerreno, terreno } from './comun/terreno';
import { TSIS, ZSIS } from './comun/lateral';
import { zonaSismica } from './comun/sismo';
import { LUGARES } from './confort/norma';
// muestra el proyecto en curso de cada calculadora
for (const [k, clave] of [['A', 'casaA'], ['C', 'casaC'], ['D', 'domo'], ['R', 'cabana'], ['T', 'tiny'], ['B', 'arbol'], ['P', 'palafito'], ['K', 'troncos'], ['Y', 'yurta'], ['E', 'escala']]) {
  try { const n = JSON.parse(localStorage.getItem(clave) || 'null')?.S?.nombre, e = $(`[data-k=${k}] .sigue`); if (n) { e.innerHTML = `<span class="oculto">Seguir con </span>${esc(n)}`; e.hidden = false } } catch { /* sin almacenamiento */ }
}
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
