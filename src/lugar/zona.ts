/** El lugar donde se construye: punto, comuna, zonas, clima y datos del suelo. Es la única página donde se escriben. */
import { $, cerrada, esc, f, fp, suma, toast } from '../comun/util';
import { opciones } from '../comun/app';
import { ACC, ARB, LIMT, NADA, ORIP, OrigenP, Terreno, cuesta, hayLugar, ponTerreno, terreno } from '../comun/terreno';
import { baja, busca, clima, guardaClima } from '../comun/clima';
import { claveL, comunaDe, escrita, quien } from '../comun/comuna';
import { SUELOS } from '../comun/suelo';
import { TSIS, ZSIS } from '../comun/lateral';
import { zonaSismica } from '../comun/sismo';
import { LUGARES, Lugar, ZONAS } from '../confort/norma';
let turno = 0, estado: '' | 'baja' | 'mal' = '', /** la persona pidió cambiar la comuna */ cambiando = false, /** no se encontró la que escribió */ falla = '';
/** Llegó otra consulta después, o se cambió de terreno y la página se está recargando. */
const viejo = (id: number) => id != turno || cerrada.si;
const km = (a: number, b: number, c: number, d: number) => Math.hypot(a - c, (b - d) * Math.cos(a * Math.PI / 180)) * 111.2, avisa = (n: number, t = 'Guardado') => toast(n ? `${t}. ${n == 1 ? 'Tu casa quedó al día' : `${n} casas quedaron al día`}` : t);
const deL = (l: Lugar): Partial<Terreno> => ({ lugar: claveL(l), zona: l.zona, zsis: zonaSismica(l.comuna) });
/** Fija el punto y trae su comuna, su altura y su clima. A menos de 2 km de lo que ya hay solo corrige el punto. `exacta`: la persona eligió la franja de altura de la comuna. */
export async function fija(lat: number, lon: number, com?: Lugar, exacta = false) {
  const t = terreno(), igual = !!t && t.lon !== null && km(t.lat, t.lon, lat, lon) < 2; if (igual && !com && (t.lugar && clima() || estado == 'baja')) { ponTerreno({ lat, lon }); return }
  if (!igual) { localStorage.removeItem('clima'); ponTerreno({ lat, lon, alt: null, pend: null, baja: null, pd: '', ...(com ? deL(com) : { lugar: '', zona: '' }) }) } else ponTerreno({ lat, lon, ...(com ? deL(com) : {}) }); const id = ++turno; estado = 'baja'; pinta();
  // la comuna llega en un segundo y el clima puede tardar veinte: no la hace esperar
  const qp = com ? Promise.resolve([] as string[]) : quien(lat, lon); qp.then(no => { if (viejo(id) || com || !no.length || terreno()?.lugar) return; const l = comunaDe(no, terreno()?.alt ?? null, lon); ponTerreno(l ? deL(l) : { lugar: no[0] }); pinta(); form() }, () => { });
  const [q, c] = await Promise.allSettled([qp, baja(lat, lon)]); if (viejo(id)) return; const alt = c.status == 'fulfilled' ? c.value.alt : terreno()?.alt ?? null, no = q.status == 'fulfilled' ? q.value : [], l = com ? (exacta ? com : escrita(com.comuna, alt, lon) ?? com) : comunaDe(no, alt, lon);
  const n = ponTerreno({ alt, ...(l ? deL(l) : no.length ? { lugar: no[0] } : {}) }); if (c.status == 'fulfilled') guardaClima({ ...c.value.c, n: l?.comuna ?? no[0] ?? 'Tu terreno' }); estado = c.status == 'fulfilled' && terreno()!.lugar ? '' : 'mal'; pinta(); form(); if (n) avisa(n, 'Lugar guardado');
}
/** Comuna escrita a mano. Sin punto en el mapa se busca el de la comuna; si no hay internet queda la comuna sola. */
async function comuna(t: string, conDes: boolean) {
  const a = terreno(); if (!t.trim()) { ponTerreno({ lugar: '', zona: '' }); pinta(); return } const l = escrita(t, a?.alt ?? null, a?.lon ?? null); if (!l) { falla = t; pinta(); return } falla = ''; cambiando = false;
  avisa(ponTerreno({ ...deL(l), ...(a?.lon == null ? { lat: l.lat } : {}) })); form(); pinta(); if (conDes) return; const id = ++turno; estado = 'baja'; pinta();
  try { const p = await busca(l.comuna); if (viejo(id)) return; if (p && (a?.lon == null || km(a.lat, a.lon, p.lat, p.lon) > 60)) { centra?.(p.lat, p.lon); await fija(p.lat, p.lon, l, claveL(l) == t); return } estado = clima() ? '' : 'mal' } catch { if (viejo(id)) return; estado = clima() ? '' : 'mal' } pinta();
}
let centra: ((lat: number, lon: number) => void) | null = null;
/** Lo que se sabe del lugar. */
export function pinta() {
  const t = terreno(), c = clima(), hay = hayLugar(t), v = t ?? NADA, i0 = document.querySelector<HTMLInputElement>('#z-lugar'), foco = !!i0 && i0 == document.activeElement, escrito = foco ? i0.value : '', busca = estado == 'baja', pide = cambiando || foco || !!falla || !busca && !t?.lugar;
  $('#zonat').textContent = `Viento ${f(v.viento)} y nieve ${f(v.nieve)} kPa. Zona sísmica ${v.zsis}${v.zona ? ` y térmica ${v.zona}` : ''}`;
  $('#dlugar').innerHTML = `<div class="grupo"><h3>${esc(t?.lugar || (busca ? 'Buscando la comuna…' : hay ? 'Punto en el mapa' : 'Dónde queda'))}${t?.alt == null ? '' : `<span>${fp(t.alt)} m sobre el mar</span>`}</h3>${c ? `<p>${f(c.T[0], 0)} °C en enero y ${f(c.T[6], 0)} °C en julio. ${fp(suma(c.ll, x => x) / c.ll.length * 365.25 / 10)} mm de lluvia y ${f(suma(c.hel, x => x), 0)} heladas al año.</p><p class="nota">Promedio de ${c.ano} a ${c.ano + 4}, de <a href="https://open-meteo.com/">Open-Meteo</a>.</p>` : hay ? `<p>${busca ? 'Bajando su clima. Puede tardar medio minuto: sigue mientras tanto.' : 'Falta bajar su clima. Necesitas internet solo esta vez.'}</p>` : '<p>Escribe la comuna, o márcalo en el mapa del paso 1.</p>'}${pide ? `<div class="campo ancho"><label for="z-lugar">Comuna de Chile</label><input id="z-lugar" data-z="lugar" list="lugares" value="${esc(foco ? escrito : falla || (t?.lugar ?? ''))}" autocomplete="off" placeholder="Escribe el nombre"></div>${falla ? '<p class="ojo" role="alert">No encuentro esa comuna. Elígela de la lista.</p>' : ''}` : ''}<div class="botones">${hay && !c && !busca ? '<button type="button" class="boton fuerte" id="bajac">Bajar el clima</button>' : ''}${pide || !t?.lugar ? '' : '<button type="button" class="boton" id="otrac">Cambiar la comuna</button>'}</div></div>`; if (foco) { const i = $<HTMLInputElement>('#z-lugar'); i.focus({ preventScroll: true }) }
}
const num = (k: keyof typeof LIMT, et: string, v: Terreno) => `<div class="campo"><label for="z-${k}">${et}</label><input id="z-${k}" type="number" inputmode="decimal" step="any" data-z="${k}" value="${v[k] ?? ''}"></div>`, sel = (k: keyof Terreno, et: string, o: [string, string][], v: Terreno) => `<div class="campo ancho"><label for="z-${k}">${et}</label><select id="z-${k}" data-z="${k}">${opciones(o, v[k])}</select></div>`;
const rumbo = (t: Terreno) => { const r = /baja al \w+/.exec(cuesta(t.pend, t.baja)); return r ? `B${r[0].slice(1)}. ` : '' }, origen = (t: Terreno) => t.pend === null ? 'Sale del mapa cuando marcas el punto o cierras el deslinde.' : rumbo(t) + ORIP[t.pd];
function form() {
  const v = terreno() ?? NADA; $('#fter').innerHTML = `${sel('suelo', 'Tipo de suelo', Object.entries(SUELOS).map(([k, s]) => [k, s.n]), v)}${num('pend', 'Pendiente (%)', v)}<p class="nota ancho" id="z-pd">${origen(v)}</p>${sel('arboles', 'Árboles grandes', Object.entries(ARB), v)}${v.arboles == 'no' ? '' : num('alto', 'Alto de los árboles (m)', v) + '<p class="nota ancho">Con el alto se descuenta la sombra de los del deslinde. En 0 no se cuenta.</p>'}<label class="marca ancho"><input type="checkbox" id="z-agua" data-z="agua" ${v.agua ? 'checked' : ''}>Está en la orilla de agua o se inunda</label>${sel('acc', 'Cómo se llega', Object.entries(ACC), v)}<div class="campo ancho"><label for="z-otras">Otras cosas del terreno</label><textarea id="z-otras" data-z="otras" rows="3" maxlength="600" placeholder="Rocas, vertiente, cables, servidumbre, construcciones">${esc(v.otras)}</textarea></div><p class="nota ancho">Lo que escribas sale en el resumen. No cambia los cálculos.</p>`; $('#fzona').innerHTML = `<p class="nota ancho">La app parte con estos. Cámbialos solo si tienes un estudio o te los dio un profesional. Tus casas los siguen, salvo donde les pusiste otro.</p>${num('viento', 'Presión del viento (kPa)', v)}${num('nieve', 'Nieve sobre el techo (kPa)', v)}${sel('zsis', 'Zona sísmica', ZSIS, v)}${sel('tsis', 'Suelo ante sismos', TSIS, v)}${sel('zona', 'Zona térmica', [...(v.zona ? [] : [['', 'Sin elegir']] as [string, string][]), ...Object.keys(ZONAS).map(z => [z, `Zona ${z}`] as [string, string])], v)}${num('qSuelo', 'Resistencia según estudio, en kPa (0 = la del tipo)', v)}`;
}
/** `des`: si ya hay deslinde, el punto no se mueve con la comuna. */
export function arranca(des: () => boolean, mueve: (lat: number, lon: number) => void, cambia: () => void) {
  centra = mueve; const dl = document.createElement('datalist'); dl.id = 'lugares'; dl.innerHTML = [...new Set(LUGARES.map(claveL))].sort((a, b) => a.localeCompare(b, 'es')).map(x => `<option value="${esc(x)}">`).join(''); $('#zona').after(dl); form(); pinta();
  for (const c of ['#dlugar', '#fter', '#fzona']) $(c).addEventListener('change', e => {
    const i = e.target as HTMLInputElement, k = i.dataset.z as keyof Terreno; if (k == 'lugar') { comuna(i.value, des()); return }
    if (k == 'pend') { const n = parseFloat(i.value.replace(',', '.')); avisa(ponTerreno(isFinite(n) ? { pend: Math.min(200, Math.max(0, n)), pd: 'mano' } : { pend: null, baja: null, pd: '' })); form(); pinta(); cambia(); return }
    if (k == 'arboles' || k == 'alto' || k == 'agua') { const n = parseFloat(i.value.replace(',', '.')); if (k != 'alto' || isFinite(n)) avisa(ponTerreno(k == 'agua' ? { agua: i.checked } : k == 'alto' ? { alto: Math.min(50, Math.max(0, n)) } : { arboles: i.value as Terreno['arboles'] })); form(); pinta(); cambia(); document.getElementById(i.id)?.focus({ preventScroll: true }); return }
    if (k in LIMT) { const [a, b] = LIMT[k as keyof typeof LIMT], n = parseFloat(i.value.replace(',', '.')); if (isFinite(n)) avisa(ponTerreno({ [k]: Math.min(b, Math.max(a, n)) })); i.value = String((terreno() ?? NADA)[k]) } else avisa(ponTerreno({ [k]: i.value })); pinta();
  });
  $('#dlugar').addEventListener('click', e => { const t = terreno(); const id = (e.target as Element).id; if (id == 'otrac') { cambiando = true; pinta(); $<HTMLInputElement>('#z-lugar').select(); return } if (id != 'bajac' || !t) return; if (t.lon !== null) fija(t.lat, t.lon); else comuna(t.lugar, false) });
  // quedó a medias la vez anterior
  const t0 = terreno(); if (t0 && t0.lon !== null && (!clima() || !t0.lugar)) fija(t0.lat, t0.lon);
  if (location.hash == '#zona') { const d = $<HTMLDetailsElement>('#zona'); d.open = true; d.scrollIntoView() }
}
export const repinta = () => { form(); pinta() };
/** Pendiente en % y rumbo hacia donde baja. La que escribió la persona se conserva. */
export function pendiente([pend, baja]: [number, number], pd: OrigenP) {
  const t = terreno(); if (!t || t.pd == 'mano' || t.pend === pend && t.baja === baja && t.pd == pd) return; ponTerreno({ pend, baja, pd }); const i = document.querySelector<HTMLInputElement>('#z-pend'); if (i && i != document.activeElement) i.value = String(pend); $('#z-pd').textContent = origen(terreno()!); pinta();
}
