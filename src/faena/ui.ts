import '../comun/estilo.css';
import '../confort/confort.css';
import './faena.css';
import { $, $$, esc, f, fp, baja, graba, lee, toast } from '../comun/util';
import { cant } from '../comun/app';
import { CLAVE, manual } from '../confort/casas';
import { NOM as NOMA } from '../casa-a/modelo.js';
import { NOM as NOMC } from '../container/modelo.js';
import { NOM as NOMD } from '../domo/modelo';
import * as E from '../escala/modelo';
import { K, arma } from '../elige/casas';
import { Datos, Prog, aDia, aFecha, aISO, programa } from '../obra/calculo';
import { sigue } from '../comun/actual';
import { calor, cambiaCasa, deCasa, extras, hoy, huerta, obras, sana as sanaObra } from '../obra/datos';
import type { Grupo } from '../comun/precios';
import { Hoja, Pz, ajusta, horas, medidas, ritmo, cortes, cuando, espera, faltan, listas, materiales, sana } from './calculo';
import { Foto, achica, borra, de, guarda } from './fotos';
import { ficha } from './pasos';
import { Datos as DatosU, deEtapa, uniones } from '../uniones/fichas';
import { compras } from '../gastos/ui';
import { botonesUnion, escuchaUniones } from '../uniones/ver';

const O = obras(), HU = huerta(); let S = sanaObra(lee('obra')); if (S.casa != 'M' && !O[S.casa]) S.casa = Object.keys(O)[0] ?? 'M'; { const k = sigue(S.casa, O); if (k != S.casa) { cambiaCasa(S, k); graba('obra', S) } }
const D: Datos = { ...(S.casa == 'M' ? deCasa('M', { ...manual(S.man[0], S.man[1], S.man[2], [3, 3, 2, 1]), n: 'Mi casa' }) : O[S.casa]), ...extras(S, HU, calor(S.casa)) }, H = hoy(); let P = programa(S, D);
const B = sana(lee('bitacora')); B[S.casa] ??= {}; const hoja = (id: string): Hoja => B[S.casa][id] ??= { ok: [], n: [] };
/** Piezas y materiales de la casa guardada; a mano no hay. */
const casa = (() => { try { const s = lee(S.casa == 'E' ? 'escala' : CLAVE[S.casa])?.S; if (!s) return null; if (S.casa == 'E') { const x = E.completa(s), M = E.modelo(x); return { mat: E.materiales(x, M), pz: M.piezas as Pz[], ct: 0, fij: undefined, area: M.aTer + M.aEsc + M.aDes } } const a = arma(S.casa as K, s, false); return { mat: a.mat as Grupo[], pz: (a.M.piezas ?? []) as Pz[], ct: (a.M.clavosT ?? 0) as number, fij: a.M.fij, area: (a.M.g?.aBase ?? a.M.aPiso + (a.M.aAlt ?? 0)) as number } } catch { return null } })();
const nom = (s: string) => { if (!s) return ''; try { const n = S.casa == 'C' ? (NOMC as any)(s) : S.casa == 'D' ? NOMD(s) : (NOMA as any)(s); return n && n != 'undefined' && s.length > 2 ? `, ${n}` : '' } catch { return '' } };
const FE = new Intl.DateTimeFormat('es-CL', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }), fe = (n: number) => FE.format(aFecha(n)), FC = new Intl.DateTimeFormat('es-CL', { day: 'numeric', month: 'short', timeZone: 'UTC' }), fc = (n: number) => FC.format(aFecha(n));
const DU: DatosU = { mat: casa?.mat ?? [], pz: casa?.pz ?? [], clavosT: casa?.ct, fij: casa?.fij }, U = uniones(DU);
let act = listas(P, S.hecho)[0]?.id ?? P.T[P.T.length - 1]?.id ?? '', fotos: Foto[] = [], sinFotos = false; const url = new Map<number, string>(), dire = (x: Foto) => { let u = url.get(x.id!); if (!u) url.set(x.id!, u = URL.createObjectURL(x.b)); return u };
const avance = () => P.hh ? P.T.filter(t => S.hecho.includes(t.id)).reduce((s, t) => s + t.hh, 0) / P.hh : 0;
const guardaB = () => { if (!graba('bitacora', B)) toast('No queda espacio en este equipo: no se guardó') };

function etapasHTML() {
  $('#casa').textContent = D.n; const L = listas(P, S.hecho).map(t => t.id);
  $('#etapasc').innerHTML = `<div class="barra" role="img" aria-label="${f(avance() * 100, 0)} % terminado"><s style="width:${(avance() * 100).toFixed(1)}%"></s></div><p class="nota">${f(avance() * 100, 0)} % terminado. ${P.T.length - S.hecho.filter(h => P.T.some(t => t.id == h)).length} etapas por hacer.</p><ol class="etapas">${P.T.map((t, i) => { const he = S.hecho.includes(t.id), h = B[S.casa][t.id], nf = fotos.filter(x => x.tarea == t.id).length; return `<li><button data-e="${t.id}" class="${he ? 'he' : L.includes(t.id) ? 'li' : ''}" ${t.id == act ? 'aria-current="step"' : ''}><i>${he ? '✓' : i + 1}</i><span>${t.n}<small>${he ? `Terminada${h?.fin ? ` el ${fc(aDia(h.fin))}` : ''}` : `${fc(t.ini)} a ${fc(t.fin)}`}${h?.n.length ? `, ${h.n.length} ${h.n.length == 1 ? 'nota' : 'notas'}` : ''}${nf ? `, ${nf} ${nf == 1 ? 'foto' : 'fotos'}` : ''}</small></span></button></li>` }).join('')}</ol>`;
}
const casilla = (id: string, t: string, si: boolean) => `<label class="paso"><input type="checkbox" data-ok="${id}" ${si ? 'checked' : ''}><span>${t}</span></label>`;
const mini = (x: Foto) => `<button class="mini" data-foto="${x.id}" aria-label="Ver foto del ${fc(aDia(x.f))}"><img src="${dire(x)}" alt=""></button>`;
function piezasHTML(t: Prog) {
  if (!casa) return `<p class="nota">${S.casa == 'M' ? 'Con medidas a mano no hay lista de piezas. Diseña la casa en su calculadora y elígela en Organizar la obra.' : 'No se pudo leer el proyecto.'}</p>`; const c = cortes(t.id, casa.pz, nom), m = materiales(t.id, casa.mat); if (!c.length && !m.length) return '<p class="nota">Esta etapa no tiene piezas en la lista de la casa.</p>';
  const fila = (a: string, b: string, d = '') => `<div class="linea"><span>${esc(a)}${d ? `<small>${esc(d)}</small>` : ''}</span><span>${b}</span></div>`;
  return (c.length ? `<details ${c.length < 13 ? 'open' : ''}><summary>Cortes <small>${c.length} medidas, ${fp(c.reduce((s, x) => s + x.n, 0))} piezas</small></summary><div class="cuerpo">${c.map(x => fila(x.t, String(x.n), x.c)).join('')}</div></details>` : '') + (m.length ? `<details open><summary>Materiales</summary><div class="cuerpo">${m.map(x => { const q = GA.de(x); return `<div class="linea"><span>${esc(x.nom)}${x.det ? `<small>${esc(x.det)}</small>` : ''}${q ? `<small class="comp">${q}</small>` : ''}</span><span>${cant(x)}</span></div>` }).join('')}</div></details>` : '');
}
function hoyHTML() {
  const t = P.T.find(x => x.id == act); if (!t) { $('#hoyc').innerHTML = '<p class="aviso">No hay etapas. Incluye alguna en Organizar la obra.</p>'; return }
  const i = P.T.indexOf(t), F = ficha(t.id, D), un = deEtapa(U, t.id, P.T.map(x => x.id)), h = hoja(t.id), he = S.hecho.includes(t.id), fal = faltan(P, t, S.hecho), cu = espera(P, t, B[S.casa], H), otras = listas(P, S.hecho).filter(x => x.id != t.id), nr = F.r.filter((_, j) => !h.ok.includes(`r${j}`)).length, mias = fotos.filter(x => x.tarea == t.id), termina = P.T.every(x => S.hecho.includes(x.id));
  $('#hoyc').innerHTML = `${termina ? '<p class="listo">Terminaste todas las etapas.</p>' : ''}<p class="donde">${fe(H)}. Etapa ${i + 1} de ${P.T.length}</p><h2 class="grande">${t.n}</h2>
  <p class="datos">${he ? 'Terminada' : `${cuando(t, H)}`}. ${t.u == 'obra' ? 'Son' : `${f(t.q, Number.isInteger(t.q) ? 0 : 1)} ${t.u},`} unas ${fp(t.hh)} horas de trabajo, ${t.per} ${t.per == 1 ? 'persona' : 'personas'} a la vez.</p>
  ${!he && fal.length ? `<p class="alto">Antes falta terminar: ${fal.map(x => `<button data-e="${x.id}">${x.n.toLowerCase()}</button>`).join(', ')}.</p>` : ''}${!he && cu ? `<p class="alto">El hormigón se puede cargar desde el ${fc(cu)}.</p>` : ''}${!he && t.ext ? '<p class="nota">Es trabajo al aire libre: mira el viento y la lluvia antes de partir.</p>' : ''}
  ${F.ojo ? `<p class="cuida"><b>Cuidado</b>${F.ojo}</p>` : ''}
  <h3>Qué hacer</h3>${F.p.map((x, j) => casilla(`p${j}`, x, h.ok.includes(`p${j}`))).join('')}
  ${un.length ? `<h3>Uniones</h3>${botonesUnion(un)}` : ''}
  <h3>Herramientas</h3><p class="herr">${F.h.map(x => `<span>${x}</span>`).join('')}</p>
  <h3>Piezas y materiales</h3>${piezasHTML(t)}
  <div class="botones"><button class="boton" data-compra="${t.id}">Anotar compra</button></div>
  <h3>Revisa antes de seguir</h3>${F.r.map((x, j) => casilla(`r${j}`, x, h.ok.includes(`r${j}`))).join('')}
  <h3>Horas trabajadas</h3>${(h.hr ?? []).map((x, j) => `<div class="apunte"><p>${x.p} ${x.p == 1 ? 'persona' : 'personas'} por ${f(x.h, Number.isInteger(x.h) ? 0 : 1)} h</p><small>${fc(aDia(x.f))}</small><button data-quitah="${j}" aria-label="Borrar horas">×</button></div>`).join('')}${horas(h) ? `<p class="nota">Van ${f(horas(h), 0)} horas de trabajo de unas ${fp(t.hh)}.</p>` : ''}
  <div class="jorn"><label>Personas<input id="jp" type="number" inputmode="numeric" min="1" max="30" value="${t.per}"></label><label>Horas de cada una<input id="jh" type="number" inputmode="decimal" min="0" max="24" step="any" value="${S.hora}"></label><button class="boton" data-jorn>Anotar horas de hoy</button></div>
  <h3>Fotos y notas</h3><div class="fotos">${mias.map(mini).join('')}<button class="mini mas" data-camara ${sinFotos ? 'disabled' : ''}>+<small>Foto</small></button></div>${sinFotos ? '<p class="nota">Este navegador no deja guardar fotos.</p>' : ''}
  ${h.n.map((x, j) => `<div class="apunte"><p>${esc(x.t)}</p><small>${fc(aDia(x.f))}</small><button data-quita="${j}" aria-label="Borrar nota">×</button></div>`).join('')}
  <label class="nueva" for="nota">Anota algo de hoy</label><textarea id="nota" rows="2" maxlength="1000" placeholder="Qué se hizo, qué falta comprar"></textarea><div class="botones"><button class="boton" data-anota>Guardar nota</button></div>
  <div class="cierre">${he ? `<button class="boton" data-abre>Volver a abrir esta etapa</button>` : `<p class="nota" id="nr">${nr ? `Quedan ${nr} ${nr == 1 ? 'punto' : 'puntos'} por revisar.` : 'Todo revisado.'}</p><button class="boton fuerte" data-cierra>Etapa terminada</button>`}</div>
  ${otras.length ? `<h3>${he ? 'Lo que sigue' : 'También se puede avanzar en'}</h3><div class="botones">${otras.slice(0, 4).map(x => `<button class="boton" data-e="${x.id}">${x.n}</button>`).join('')}</div>` : ''}
  ${'wakeLock' in navigator ? `<label class="luzp"><input type="checkbox" id="luz" ${luz ? 'checked' : ''}>Mantener la pantalla encendida</label>` : ''}`;
}
/** Lo que de verdad tomó cada etapa contra lo previsto. */
function horasHTML() {
  const m = medidas(P, S.hecho, B[S.casa]), k = ritmo(m); if (!m.length) return '';
  return `<h3>Horas reales</h3>${m.map(({ t, real }) => `<div class="linea"><span>${t.n}<small>${f(real / t.q, 2)} h por ${t.u}. Previsto: ${fp(t.hh)} h</small></span><span>${f(real, 0)} h</span></div>`).join('')}<p class="nota">${Math.abs(k - 1) < .03 ? 'Vas al ritmo previsto.' : `Las etapas terminadas tomaron ${f(Math.abs(k - 1) * 100, 0)} % ${k > 1 ? 'más' : 'menos'} de lo previsto.`}</p><div class="botones">${Math.abs(k - 1) < .03 ? '' : '<button class="boton" data-ajusta>Ajustar las etapas que faltan</button>'}<button class="boton" data-hcsv>Descargar horas (CSV)</button></div>`;
}
function avanceHTML() {
  const T = P.T.filter(t => S.hecho.includes(t.id) || B[S.casa][t.id]?.n.length || fotos.some(x => x.tarea == t.id));
  $('#avancec').innerHTML = `<p class="nota">${esc(D.n)}, ${fc(H)}. ${f(avance() * 100, 0)} % terminado.</p>${T.length ? T.map(t => { const h = B[S.casa][t.id]; return `<div class="grupo av"><h3>${t.n}<span>${S.hecho.includes(t.id) ? h?.fin ? `Terminada el ${fc(aDia(h.fin))}` : 'Terminada' : 'En curso'}</span></h3>${(h?.n ?? []).map(x => `<p><small>${fc(aDia(x.f))}</small> ${esc(x.t)}</p>`).join('')}<div class="fotos">${fotos.filter(x => x.tarea == t.id).map(mini).join('')}</div></div>` }).join('') : '<p class="nota">Aquí se juntan las notas, las fotos y las etapas terminadas.</p>'}${horasHTML()}`;
}
const GA = compras({ casa: S.casa, guardada: S.casa == 'E' ? 'escala' : CLAVE[S.casa], mat: casa?.mat ?? [], area: casa?.area ?? 0, mo: Math.round(P.costo), hoy: aISO(H), fecha: x => fc(aDia(x)), etapa: id => P.T.find(t => t.id == id)?.n ?? '', cambia: () => render() });
function gastosHTML() { const ab = $$<HTMLDetailsElement>('.gpar[open]').map(x => x.dataset.g); $('#gastos').innerHTML = GA.panel(); $$<HTMLDetailsElement>('.gpar').forEach(x => { x.open = ab.includes(x.dataset.g) }) }
let luz: any = null, quiere = false;
async function prende() { if (!quiere || document.visibilityState != 'visible') return; try { luz = await (navigator as any).wakeLock.request('screen'); luz.addEventListener('release', () => { luz = null }) } catch { quiere = false; const c = $<HTMLInputElement>('#luz'); if (c) c.checked = false; toast('Este equipo no lo permite ahora') } }
document.addEventListener('visibilitychange', prende);
/** Rearma sin perder lo que se está escribiendo ni las listas abiertas. */
function render() { const n = $<HTMLTextAreaElement>('#nota')?.value ?? '', d = $$<HTMLDetailsElement>('#hoyc details').map(x => x.open), e = $('#hoyc').dataset.e == act; etapasHTML(); hoyHTML(); avanceHTML(); gastosHTML(); $('#hoyc').dataset.e = act; if (e) { const t = $<HTMLTextAreaElement>('#nota'); if (t) t.value = n; $$<HTMLDetailsElement>('#hoyc details').forEach((x, i) => { if (i < d.length) x.open = d[i] }) } else delete document.body.dataset.ocupado }
const abre = (t: string) => { $$('nav button').forEach(x => x.setAttribute('aria-selected', String(x.dataset.t == t))); $$('.panel').forEach(p => p.classList.toggle('activo', p.id == t)); scrollTo(0, 0); $('.der').scrollTop = 0 };
const anota = () => { const t = $<HTMLTextAreaElement>('#nota'), v = t?.value.trim(); if (!v) return false; hoja(act).n.push({ f: aISO(H), t: v }); t.value = ''; delete document.body.dataset.ocupado; guardaB(); return true };
const irA = (id: string) => { if (id != act) anota(); act = id; render(); abre('hoy') };
function marca(id: string, si: boolean) { S = sanaObra(lee('obra') ?? S); if (S.casa == '') S.casa = D.k; S.hecho = si ? [...new Set([...S.hecho, id])] : S.hecho.filter(x => x != id); const h = hoja(id); if (si) h.fin = aISO(H); else delete h.fin; graba('obra', S); guardaB() }
async function trae() { try { fotos = await de(S.casa) } catch { sinFotos = true } render() }
let vista: Foto | undefined; const visor = $<HTMLDialogElement>('#visor');
document.addEventListener('click', async e => {
  const b = (e.target as Element).closest<HTMLElement>('button'); if (!b) return; const d = b.dataset;
  if (d.compra !== undefined) GA.abre({ etapa: d.compra, de: d.compra ? materiales(d.compra, casa?.mat ?? []) : [] }); else if (d.edita) GA.abre({ id: d.edita }); else if (d.gcsv !== undefined) GA.baja();
  else if (d.t) abre(d.t); else if (d.e) irA(d.e); else if (b.id == 'imprimir') print(); else if (d.camara !== undefined) $<HTMLInputElement>('#camara').click();
  else if (d.anota !== undefined) { if (anota()) { render(); toast('Nota guardada') } else $('#nota').focus() } else if (d.quita) { if (b.textContent == '×') { b.textContent = '¿Borrar?'; b.classList.add('seg') } else { hoja(act).n.splice(+d.quita, 1); guardaB(); render() } }
  else if (d.jorn !== undefined) { const p = $<HTMLInputElement>('#jp').valueAsNumber, h = $<HTMLInputElement>('#jh').valueAsNumber; if (!(p >= 1 && p <= 30 && h > 0 && h <= 24)) { toast('Revisa las personas y las horas'); return } (hoja(act).hr ??= []).push({ f: aISO(H), p: Math.round(p), h }); guardaB(); render(); toast('Horas anotadas') }
  else if (d.quitah) { if (b.textContent == '×') { b.textContent = '¿Borrar?'; b.classList.add('seg') } else { hoja(act).hr!.splice(+d.quitah, 1); guardaB(); render() } }
  else if (d.ajusta !== undefined) { S = sanaObra(lee('obra') ?? S); if (S.casa == '') S.casa = D.k; S.r = ajusta(P, S.hecho, B[S.casa], S.r); graba('obra', S); P = programa(S, D); render(); toast('Calendario ajustado a tu ritmo') }
  else if (d.hcsv !== undefined) { const n = (v: number) => String(+v.toFixed(2)).replace('.', ','); baja('horas-obra.csv', '\ufeff' + ['Etapa;Cantidad;Unidad;Horas previstas;Horas reales;Horas por unidad', ...medidas(P, S.hecho, B[S.casa]).map(({ t, real }) => [t.n, n(t.q), t.u, n(t.hh), n(real), n(real / t.q)].join(';'))].join('\r\n'), 'text/csv') }
  else if (d.cierra !== undefined) { anota(); const cura = P.T.find(t => t.id == act)?.cura; marca(act, true); const s = listas(P, S.hecho)[0]; toast(cura ? `Etapa terminada. Espera ${cura} días antes de cargarla` : 'Etapa terminada'); act = s?.id ?? act; render(); abre('hoy') } else if (d.abre !== undefined) { marca(act, false); render() }
  else if (d.foto) { vista = fotos.find(x => x.id == +d.foto!); if (!vista) return; visor.querySelector('img')!.src = dire(vista); visor.querySelector('p')!.textContent = `${P.T.find(t => t.id == vista!.tarea)?.n ?? ''}, ${fc(aDia(vista.f))}`; visor.querySelector('[data-v=borra]')!.textContent = 'Borrar'; visor.showModal() }
  else if (d.v == 'cierra') visor.close(); else if (d.v == 'baja' && vista) { const a = document.createElement('a'); a.href = dire(vista); a.download = `obra-${vista.tarea}-${vista.f}-${vista.id}.jpg`; a.click() }
  else if (d.v == 'borra' && vista) { if (b.textContent == 'Borrar') b.textContent = '¿Borrar la foto?'; else { const i = vista.id!; try { await borra(i) } catch { toast('No se pudo borrar'); return } visor.close(); fotos = fotos.filter(x => x.id != i); URL.revokeObjectURL(url.get(i) ?? ''); url.delete(i); render() } }
});
document.addEventListener('input', e => { if ((e.target as Element).id == 'nota') { if ((e.target as HTMLTextAreaElement).value.trim()) document.body.dataset.ocupado = '1'; else delete document.body.dataset.ocupado } });
document.addEventListener('change', async e => {
  const t = e.target as HTMLInputElement; if (t.dataset.ok) { const h = hoja(act), k = t.dataset.ok; h.ok = t.checked ? [...new Set([...h.ok, k])] : h.ok.filter(x => x != k); guardaB(); const q = $$<HTMLInputElement>('[data-ok^=r]').filter(x => !x.checked).length, n = $('#nr'); if (n) n.textContent = q ? `Quedan ${q} ${q == 1 ? 'punto' : 'puntos'} por revisar.` : 'Todo revisado.' }
  else if (t.id == 'luz') { quiere = t.checked; if (quiere) prende(); else { luz?.release(); luz = null } }
  else if (t.id == 'camara') { const a = [...t.files ?? []], tarea = act; t.value = ''; if (!a.length) return; document.body.dataset.ocupado = '1'; let ok = 0; for (const x of a) try { await guarda({ casa: S.casa, tarea, f: aISO(H), b: await achica(x) }); ok++ } catch { /* se avisa abajo */ } if (!$<HTMLTextAreaElement>('#nota')?.value.trim()) delete document.body.dataset.ocupado; if (ok) navigator.storage?.persist?.().catch(() => { /* el navegador decide */ }); await trae(); toast(ok == a.length ? ok == 1 ? 'Foto guardada' : `${ok} fotos guardadas` : `No se pudieron guardar ${a.length - ok} fotos`) }
});
escuchaUniones($('#hoyc'), () => ({ U, D: DU })); render(); trae();
