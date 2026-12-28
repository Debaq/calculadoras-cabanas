/** El lugar donde se construye: punto, comuna, zonas, clima y datos del suelo. Es la única página donde se escriben. */
import { $, esc, f, fp, suma, toast } from '../comun/util';
import { linea, opciones } from '../comun/app';
import { ACC, LIMT, NADA, TER, Terreno, hayLugar, ponTerreno, terreno } from '../comun/terreno';
import { baja, busca, clima, guardaClima } from '../comun/clima';
import { claveL, comunaDe, escrita, quien } from '../comun/comuna';
import { SUELOS } from '../comun/suelo';
import { TSIS, ZSIS } from '../comun/lateral';
import { zonaSismica } from '../comun/sismo';
import { LUGARES, Lugar, ZONAS } from '../confort/norma';
let turno = 0, estado: '' | 'baja' | 'mal' = '';
const km = (a: number, b: number, c: number, d: number) => Math.hypot(a - c, (b - d) * Math.cos(a * Math.PI / 180)) * 111.2, avisa = (n: number, t = 'Guardado') => toast(n ? `${t}. ${n == 1 ? 'Tu casa quedó al día' : `${n} casas quedaron al día`}` : t);
const deL = (l: Lugar): Partial<Terreno> => ({ lugar: claveL(l), zona: l.zona, zsis: zonaSismica(l.comuna) });
/** Fija el punto y trae su comuna, su altura y su clima. A menos de 2 km de lo que ya hay solo corrige el punto. `exacta`: la persona eligió la franja de altura de la comuna. */
export async function fija(lat: number, lon: number, com?: Lugar, exacta = false) {
  const t = terreno(), igual = !!t && t.lon !== null && km(t.lat, t.lon, lat, lon) < 2; if (igual && t.lugar && clima() && !com) { ponTerreno({ lat, lon }); return }
  if (!igual) { localStorage.removeItem('clima'); ponTerreno({ lat, lon, alt: null, ...(com ? deL(com) : { lugar: '', zona: '' }) }) } else ponTerreno({ lat, lon, ...(com ? deL(com) : {}) }); const id = ++turno; estado = 'baja'; pinta();
  const [q, c] = await Promise.allSettled([com ? [] : quien(lat, lon), baja(lat, lon)]); if (id != turno) return; const alt = c.status == 'fulfilled' ? c.value.alt : terreno()?.alt ?? null, no = q.status == 'fulfilled' ? q.value : [], l = com ? (exacta ? com : escrita(com.comuna, alt, lon) ?? com) : comunaDe(no, alt, lon);
  const n = ponTerreno({ alt, ...(l ? deL(l) : no.length ? { lugar: no[0] } : {}) }); if (c.status == 'fulfilled') guardaClima({ ...c.value.c, n: l?.comuna ?? no[0] ?? 'Tu terreno' }); estado = c.status == 'fulfilled' && terreno()!.lugar ? '' : 'mal'; pinta(); form(); if (n) avisa(n, 'Lugar guardado');
}
/** Comuna escrita a mano. Sin punto en el mapa se busca el de la comuna; si no hay internet queda la comuna sola. */
async function comuna(t: string, conDes: boolean) {
  const a = terreno(); if (!t.trim()) { ponTerreno({ lugar: '', zona: '' }); pinta(); return } const l = escrita(t, a?.alt ?? null, a?.lon ?? null); if (!l) { $('#dlugar').innerHTML = '<p class="ojo">No encuentro esa comuna. Elígela de la lista.</p>'; return }
  avisa(ponTerreno({ ...deL(l), ...(a?.lon == null ? { lat: l.lat } : {}) })); form(); pinta(); if (conDes) return; const id = ++turno; estado = 'baja'; pinta();
  try { const p = await busca(l.comuna); if (id != turno) return; if (p && (a?.lon == null || km(a.lat, a.lon, p.lat, p.lon) > 60)) { centra?.(p.lat, p.lon); await fija(p.lat, p.lon, l, claveL(l) == t); return } estado = clima() ? '' : 'mal' } catch { if (id == turno) estado = clima() ? '' : 'mal' } pinta();
}
let centra: ((lat: number, lon: number) => void) | null = null;
/** Lo que se sabe del lugar. */
export function pinta() {
  const t = terreno(), c = clima(); $('#zonat').textContent = !t ? 'Sin escribir' : `${TER[t.ter].toLowerCase()}, viento ${f(t.viento)} y nieve ${f(t.nieve)} kPa`;
  $('#dlugar').innerHTML = !hayLugar(t) ? `<p>${estado == 'baja' ? 'Buscando la comuna y su clima…' : 'Busca tu lugar arriba o toca el mapa. Con eso salen la comuna, las zonas de la norma y el clima para toda la app.'}</p>` : `<div class="grupo"><h3>${esc(t!.lugar || 'Punto en el mapa')}${t!.alt === null ? '' : `<span>${fp(t!.alt)} m sobre el mar</span>`}</h3>${linea('Zona térmica', t!.zona || 'Sin comuna')}${linea('Zona sísmica', t!.zsis)}${c ? linea('Media en enero y en julio', `${f(c.T[0], 0)} y ${f(c.T[6], 0)} °C`) + linea('Lluvia al año', `${fp(suma(c.ll, x => x) / c.ll.length * 365.25 / 10)} mm`) + linea('Heladas al año', f(suma(c.hel, x => x), 0)) + `<p class="nota">Clima de ${c.ano} a ${c.ano + 4}, de <a href="https://open-meteo.com/">Open-Meteo</a>. Lo usan Calefacción, Huerta y la comparación de casas.</p>` : `<p>${estado == 'baja' ? 'Bajando el clima de los últimos cinco años…' : 'Falta bajar su clima. Necesitas internet solo esta vez.'}</p>${estado == 'baja' ? '' : '<div class="botones"><button class="boton fuerte" id="bajac">Bajar el clima</button></div>'}`}</div>`;
}
const num = (k: keyof typeof LIMT, et: string, v: Terreno) => `<div class="campo"><label for="z-${k}">${et}</label><input id="z-${k}" type="number" inputmode="decimal" step="any" data-z="${k}" value="${v[k]}"></div>`, sel = (k: keyof Terreno, et: string, o: [string, string][], v: Terreno) => `<div class="campo ancho"><label for="z-${k}">${et}</label><select id="z-${k}" data-z="${k}">${opciones(o, v[k])}</select></div>`;
function form() {
  const v = terreno() ?? NADA; $('#fzona').innerHTML = `<div class="campo ancho"><label for="z-lugar">Comuna de Chile</label><input id="z-lugar" data-z="lugar" list="lugares" value="${esc(v.lugar)}" autocomplete="off" placeholder="Escribe el nombre"></div>${sel('ter', 'Cómo es el terreno', Object.entries(TER), v)}${sel('acc', 'Cómo se llega', Object.entries(ACC), v)}${sel('suelo', 'Tipo de suelo', Object.entries(SUELOS).map(([k, s]) => [k, s.n]), v)}${num('viento', 'Presión del viento (kPa)', v)}${num('nieve', 'Nieve sobre el techo (kPa)', v)}${sel('zsis', 'Zona sísmica', ZSIS, v)}${sel('tsis', 'Suelo ante sismos', TSIS, v)}${sel('zona', 'Zona térmica', [...(v.zona ? [] : [['', 'Sin elegir']] as [string, string][]), ...Object.keys(ZONAS).map(z => [z, `Zona ${z}`] as [string, string])], v)}${num('qSuelo', 'Resistencia según estudio, en kPa (0 = la del tipo)', v)}<p class="nota ancho">El viento, la nieve y el suelo no salen del mapa: son valores de partida. Tus casas siguen estos datos, salvo donde les pusiste otro.</p>`;
}
/** `des`: si ya hay deslinde, el punto no se mueve con la comuna. */
export function arranca(des: () => boolean, mueve: (lat: number, lon: number) => void) {
  centra = mueve; const dl = document.createElement('datalist'); dl.id = 'lugares'; dl.innerHTML = [...new Set(LUGARES.map(claveL))].sort((a, b) => a.localeCompare(b, 'es')).map(x => `<option value="${esc(x)}">`).join(''); $('#zona').append(dl); form(); pinta();
  $('#fzona').addEventListener('change', e => {
    const i = e.target as HTMLInputElement, k = i.dataset.z as keyof Terreno; if (k == 'lugar') { comuna(i.value, des()); return }
    if (k in LIMT) { const [a, b] = LIMT[k as keyof typeof LIMT], n = parseFloat(i.value.replace(',', '.')); if (isFinite(n)) avisa(ponTerreno({ [k]: Math.min(b, Math.max(a, n)) })); i.value = String((terreno() ?? NADA)[k]) } else avisa(ponTerreno({ [k]: i.value })); pinta();
  });
  $('#dlugar').addEventListener('click', e => { const t = terreno(); if ((e.target as Element).id != 'bajac' || !t) return; if (t.lon !== null) fija(t.lat, t.lon); else comuna(t.lugar, false) });
  if (location.hash == '#zona') { const d = $<HTMLDetailsElement>('#zona'); d.open = true; d.scrollIntoView() }
}
/** Con las alturas del deslinde se sabe si está en pendiente. Orilla y bosque los dice la persona. */
export function pendiente(p: number) { const t = terreno(); if (t && (t.ter == 'plano' || t.ter == 'cerro')) { ponTerreno({ ter: p > .12 ? 'cerro' : 'plano' }); form(); pinta() } }
