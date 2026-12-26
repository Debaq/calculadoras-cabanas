import '../comun/estilo.css';
import '../confort/confort.css';
import './obra.css';
import { $, $$, baja, clon, esc, f, fp, graba, lee, num, toast } from '../comun/util';
import { linea, opciones } from '../comun/app';
import { CLAVE, manual } from '../confort/casas';
import { CAM, DIAS, Datos, Est, LIM, Plan, aDia, aFecha, aISO, herramientas, ics, programa, tareas, tramites } from './calculo';
import { deCasa, huerta, obras } from './datos';
const hoy = () => { const d = new Date(); return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5 };
const DEF: Est = { casa: '', man: [8, 6, 2.5], ini: aISO(hoy() + 14), gente: 3, hora: 7, dias: 'lv', lluvia: 20, plazo: 7, valor: 0, camion: 'tres', r: {}, no: [], hecho: [], listo: [], hue: true };
const O = obras(), HU = huerta(), txt = (v: unknown, m: number) => Array.isArray(v) ? v.filter(x => typeof x == 'string' && x.length < 80).slice(0, m) : [];
function sana(g: any): Est { // los datos guardados pueden venir de otra versión
  const o = clon(DEF); if (!g || typeof g != 'object') return o; for (const k in LIM) if (typeof g[k] == 'number' && isFinite(g[k])) (o as any)[k] = Math.min(LIM[k][1], Math.max(LIM[k][0], g[k]));
  if (g.dias in DIAS) o.dias = g.dias; if (g.camion in CAM) o.camion = g.camion; if (typeof g.casa == 'string') o.casa = g.casa; if (/^20\d\d-\d\d-\d\d$/.test(g.ini) && isFinite(aDia(g.ini))) o.ini = aISO(aDia(g.ini)); if (Array.isArray(g.man) && g.man.length == 3 && g.man.every((x: unknown) => typeof x == 'number' && x >= 1.5 && x <= 40)) o.man = g.man;
  if (g.r && typeof g.r == 'object') for (const k of Object.keys(g.r).slice(0, 60)) if (typeof g.r[k] == 'number' && g.r[k] >= 0 && g.r[k] <= 2000) o.r[k] = g.r[k]; if (g.hue === false) o.hue = false; o.no = txt(g.no, 60); o.hecho = txt(g.hecho, 60); o.listo = txt(g.listo, 200); return o;
}
let S = sana(lee('obra')), D: Datos, P: Plan; if (S.casa != 'M' && !O[S.casa]) S.casa = Object.keys(O)[0] ?? 'M';
const conHu = () => HU?.casa == S.casa, datos = (): Datos => ({ ...solo(), ...(S.hue && conHu() ? { hu: HU!.hu } : {}) }), solo = (): Datos => S.casa == 'M' ? deCasa('M', { ...manual(S.man[0], S.man[1], S.man[2], [3, 3, 2, 1]), n: 'Mi casa' }) : O[S.casa];
const FE = new Intl.DateTimeFormat('es-CL', { day: 'numeric', month: 'short', timeZone: 'UTC' }), fe = (n: number) => FE.format(aFecha(n)), rango = (a: number, b: number) => a == b ? fe(a) : `${fe(a)} a ${fe(b)}`;
const nume = (k: string, t: string) => `<div class="campo"><label for="n-${k}">${t}</label><input id="n-${k}" type="number" inputmode="decimal" step="any" data-n="${k}" value="${(S as any)[k]}"></div>`, sel = (k: string, t: string, o: [string, string][]) => `<div class="campo ancho"><label for="s-${k}">${t}</label><select id="s-${k}" data-s="${k}">${opciones(o, (S as any)[k])}</select></div>`;
function armaForm() {
  $('#fcasa').innerHTML = sel('casa', 'Proyecto', [...Object.entries(O).map(([k, x]) => [k, esc(`${x.tipo}: ${x.n}`)] as [string, string]), ['M', 'Otra, con medidas a mano']]) + (S.casa == 'M' ? ['Largo (m)', 'Ancho (m)', 'Altura (m)'].map((t, i) => `<div class="campo"><label for="m${i}">${t}</label><input id="m${i}" type="number" inputmode="decimal" step="any" data-m="${i}" value="${S.man[i]}"></div>`).join('') : '') + (conHu() ? `<label class="suma"><input type="checkbox" data-hue ${S.hue ? 'checked' : ''}>Sumar huerta, lluvia y gallinero</label>` : HU ? '<p class="nota ancho">Tu huerta está calculada para otra casa. Cámbiala en <a href="./huerta.html">Huerta, lluvia y gallinero</a>.</p>' : '');
  $('#fequ').innerHTML = `<div class="campo ancho"><label for="ini">Comienza el</label><input id="ini" type="date" data-ini value="${S.ini}"></div>` + nume('gente', 'Personas trabajando') + nume('hora', 'Horas al día') + nume('lluvia', 'Días perdidos por lluvia (%)') + sel('dias', 'Días de trabajo', Object.entries(DIAS).map(([k, x]) => [k, x.n])) + nume('valor', 'Valor de la hora por persona ($)');
  $('#ffle').innerHTML = sel('camion', 'Transporte', Object.entries(CAM).map(([k, x]) => [k, x.n])) + nume('plazo', 'Comprar con anticipación (días)');
}
function planHTML() {
  const m0 = P.ini, tot = Math.max(1, P.fin - P.ini + 1), pc = (n: number) => `${((n - m0) / tot * 100).toFixed(2)}%`, meses: number[] = [], h = hoy(); for (let n = m0; n <= P.fin; n++) if (aFecha(n).getUTCDate() == 1) meses.push(n); const mes = (n: number) => new Intl.DateTimeFormat('es-CL', { month: 'short', timeZone: 'UTC' }).format(aFecha(n)), cada = Math.ceil(meses.length / 6), eje = meses.filter((_, i) => i % cada == 0);
  $('#planc').innerHTML = `<div class="gantt"><div class="eje"><span></span><div>${!meses.length || (meses[0] - m0) / tot > .15 ? `<i style="left:0">${mes(m0)}</i>` : ''}${eje.map(n => `<i style="left:${pc(n)}">${(P.fin - n) / tot > .08 ? mes(n) : ''}</i>`).join('')}</div></div>${P.T.map(t => { const he = S.hecho.includes(t.id), d = `${t.n}: ${rango(t.ini, t.fin)}, ${fp(t.hh)} horas, ${t.per} ${t.per == 1 ? 'persona' : 'personas'}`; return `<div class="fila${he ? ' hecha' : ''}" title="${d}"><b>${he ? '✓ ' : ''}${t.n}<small>${rango(t.ini, t.fin)}</small></b><div class="pista">${meses.map(n => `<u style="left:${pc(n)}"></u>`).join('')}${h >= P.ini && h <= P.fin ? `<u class="hoy" style="left:${pc(h)}"></u>` : ''}<s style="left:${pc(t.ini)};width:${((t.fin - t.ini + 1) / tot * 100).toFixed(2)}%"></s></div></div>` }).join('')}</div>
  <p class="nota">Descuenta los feriados de fecha fija y Semana Santa. El hormigón espera 7 días antes de cargarlo.${h >= P.ini && h <= P.fin ? ' La línea oscura es hoy.' : ''}</p>`;
}
function tareasHTML() {
  $('#tareasc').innerHTML = `<div class="grupo">${tareas(D).map(t => { const p = P.T.find(x => x.id == t.id), no = !p; return `<div class="tarea${no ? ' no' : ''}"><input type="checkbox" id="h-${t.id}" data-h="${t.id}" ${S.hecho.includes(t.id) ? 'checked' : ''} ${no ? 'disabled' : ''} aria-label="Terminada: ${t.n}"><label for="r-${t.id}">${t.n}</label><input type="number" inputmode="decimal" step="any" min="0" id="r-${t.id}" data-r="${t.id}" value="${+(S.r[t.id] ?? t.r).toFixed(2)}" ${no ? 'disabled' : ''}><div class="nota"><span>${f(t.q, Number.isInteger(t.q) ? 0 : 1)} ${t.u}${p ? `, ${fp(p.hh)} horas, ${rango(p.ini, p.fin)}` : ', no se hará'}</span><span class="hh">h por ${t.u}</span></div><div class="nota"><span>${t.max < S.gente && p ? `Trabajan ${p.per} a la vez` : ''}</span></div><button data-no="${t.id}" aria-label="${no ? 'Incluir' : 'Quitar'}: ${t.n}">${no ? 'Incluir' : 'Quitar'}</button></div>` }).join('')}</div>`;
}
function comprasHTML() {
  const c = CAM[S.camion]; $('#comprasc').innerHTML = `<div class="grupo"><h3>Cuándo comprar</h3>${P.compras.map(x => linea(x.t, `${fe(x.pide)}`) + `<p class="nota">Para ${x.para.toLowerCase()}, desde el ${fe(x.usa)}</p>`).join('')}</div>
  <div class="grupo"><h3>Fletes<span>${P.viajes} ${P.viajes == 1 ? 'viaje' : 'viajes'}</span></h3>${linea('Peso de la construcción', `${fp(D.kg)} kg`)}${linea('Peso de la fundación', `${fp(D.kgF)} kg`)}${linea('Volumen aproximado', `${f(P.m3, 0)} m³`)}${linea(c.n, `${fp(c.kg)} kg o ${f(c.m3, 0)} m³`)}<p class="nota">Cuenta viajes llenos.${/Container/.test(D.tipo) ? ` Los ${D.cont} containers van aparte, en camión pluma.` : ''} ${D.hu ? ' No cuenta el estanque, el ripio ni lo demás de la huerta.' : ''} Revisa que el camión pueda entrar, dar la vuelta y descargar cerca.</p></div>`;
}
function papelesHTML() {
  const ch = (id: string, t: string, d = '') => `<label><input type="checkbox" data-l="${id}" ${S.listo.includes(id) ? 'checked' : ''}><span>${t}${d ? `<span class="det">${d}</span>` : ''}</span></label>`; $('#papelesc').innerHTML = `<div class="grupo lista"><h3>Trámites</h3>${tramites(D).map(t => ch('t-' + t.id, t.t, `${t.q}. ${t.d}`)).join('')}<p class="nota">Es una guía para Chile. Confirma con tu municipalidad, porque cambia según la comuna y el terreno.</p></div>` + herramientas(D).map(([g, l], i) => `<div class="grupo lista"><h3>${g}</h3>${l.map(x => ch(`h-${i}-${x.slice(0, 40)}`, x)).join('')}</div>`).join('');
}
const visible = () => $$('.der .panel').find(p => p.classList.contains('activo'))?.id;
function render(todo = false) {
  D = datos(); P = programa(S, D); const v = visible(), hay = (id: string) => todo || v == id;
  $('#casares').textContent = `${D.tipo}, ${f(D.piso || D.ter || 0, 0)} m²`; $('#equres').textContent = `${S.gente} ${S.gente == 1 ? 'persona' : 'personas'}, ${f(S.hora, S.hora % 1 ? 1 : 0)} h al día`; $('#flres').textContent = `${P.viajes} ${P.viajes == 1 ? 'viaje' : 'viajes'}`;
  $('#resumen').innerHTML = [[f(P.sem, P.sem < 10 ? 1 : 0), 'semanas'], [fe(P.fin), `de ${aFecha(P.fin).getUTCFullYear()}, termina`], [fp(P.hh), 'horas de trabajo'], [`${f(P.avance * 100, 0)} %`, 'terminado'], ...(S.valor ? [[`$ ${fp(P.costo)}`, 'de mano de obra']] : [])].map(([a, b]) => `<div><b>${a}</b><span>${b}</span></div>`).join('');
  const av: string[] = [], mm = P.T.filter(t => t.ext && t.id != 'gfru' && [4, 5, 6, 7].includes(aFecha(t.ini).getUTCMonth())).length; if (!P.T.length) av.push('No queda ninguna tarea. Incluye alguna en Tareas.'); if (S.gente == 1 && !/Escalera/.test(D.tipo)) av.push('Una persona sola no puede levantar muros ni vigas. Consigue ayuda esos días.'); if (mm > 3) av.push(`${mm} tareas al aire libre caen entre mayo y agosto. Parte en primavera o sube los días perdidos por lluvia.`); const fr = P.T.find(t => t.id == 'gfru'); if (fr && ![5, 6, 7].includes(aFecha(fr.ini).getUTCMonth())) av.push(`Los frutales caen el ${fe(fr.ini)}. A raíz desnuda se plantan entre junio y agosto: cómpralos en maceta o quítalos en Tareas.`); $('#avisos').innerHTML = av.map(t => `<li class="aviso">${t}</li>`).join('');
  if (hay('plan')) planHTML(); if (hay('tareas')) tareasHTML(); if (hay('compras')) comprasHTML(); if (hay('papeles')) papelesHTML(); $<HTMLButtonElement>('#pasa').hidden = !(S.casa in CLAVE) && S.casa != 'E'; graba('obra', S);
}
const cambia = (l: string[], id: string, si: boolean) => si ? [...new Set([...l, id])] : l.filter(x => x != id);
document.addEventListener('input', e => {
  const t = e.target as HTMLInputElement, d = t.dataset; if (d.n) { const v = num(t.value, LIM[d.n]); if (v === null) return; (S as any)[d.n] = d.n == 'gente' || d.n == 'plazo' ? Math.round(v) : v; render() } else if (d.m) { const v = num(t.value, [1.5, 40]); if (v === null) return; S.man[+d.m] = v; render() } else if (d.ini !== undefined) { if (/^20\d\d-\d\d-\d\d$/.test(t.value)) { S.ini = t.value; render() } }
});
document.addEventListener('change', e => {
  const t = e.target as HTMLInputElement, d = t.dataset; if (d.s) { (S as any)[d.s] = t.value; if (d.s == 'casa') { S.hecho = []; S.no = [] } render(); if (d.s == 'casa') { armaForm(); $<HTMLSelectElement>('#s-casa').focus() } } else if (d.n) t.value = String((S as any)[d.n]); else if (d.m) t.value = String(S.man[+d.m]);
  else if (d.hue !== undefined) { S.hue = t.checked; render() } else if (d.h) { S.hecho = cambia(S.hecho, d.h, t.checked); render() } else if (d.l) { S.listo = cambia(S.listo, d.l, t.checked); graba('obra', S) } else if (d.r) { const v = num(t.value, [0, 2000]); if (v !== null) S.r[d.r] = v; render() }
});
document.addEventListener('click', e => {
  const b = (e.target as Element).closest<HTMLElement>('button'); if (!b) return;
  if (b.dataset.t) { $$('nav button').forEach(x => x.setAttribute('aria-selected', String(x == b))); $$('.panel').forEach(p => p.classList.toggle('activo', p.id == b.dataset.t)); render(); scrollTo(0, 0); $('.der').scrollTop = 0 }
  else if (b.dataset.no) { const id = b.dataset.no; S.no = cambia(S.no, id, !S.no.includes(id)); S.hecho = S.hecho.filter(x => x != id); render(); $(`[data-no="${id}"]`)?.focus() }
  else if (b.id == 'imprimir') print(); else if (b.id == 'ics') baja('obra.ics', ics(D, P), 'text/calendar'); else if (b.id == 'reini') { S.r = {}; render(); toast('Horas iniciales') }
  else if (b.id == 'csv') { const q = (v: string) => `"${v.replace(/"/g, '""')}"`, n = (v: number) => String(+v.toFixed(2)).replace('.', ','); baja('tareas-obra.csv', '\ufeff' + ['Tarea;Cantidad;Unidad;Horas por unidad;Horas;Personas;Desde;Hasta', ...P.T.map(t => [q(t.n), n(t.q), q(t.u), n(t.r), n(t.hh), t.per, aISO(t.ini), aISO(t.fin)].join(';'))].join('\r\n'), 'text/csv') }
  else if (b.id == 'pasa') { if (!S.valor) { toast('Escribe primero el valor de la hora'); return } const k = S.casa == 'E' ? 'escala' : CLAVE[S.casa], g = lee(k); if (g?.S) toast(graba(k, { ...g, B: { ...g.B, mt: 'fijo', mo: Math.round(P.costo) } }) ? 'Mano de obra pasada a la casa' : 'No se pudo guardar') }
});
addEventListener('beforeprint', () => render(true)); addEventListener('afterprint', () => render());
armaForm(); if (matchMedia('(min-width:1000px)').matches) $('nav [data-t=plan]').click(); render();
