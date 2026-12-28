import '../comun/estilo.css';
import '../confort/confort.css';
import './cuidado.css';
import { $, $$, baja, esc, graba, lee, toast } from '../comun/util';
import { opciones } from '../comun/app';
import { terreno } from '../comun/terreno';
import { guardadas } from '../confort/casas';
import { Fila, OPC, Rasgos, SI, agenda, ics } from './calculo';
import { sigue } from '../comun/actual';
import { rasgos, sana } from './datos';
const G = guardadas(), S = sana(lee('cuidado')), NOM = { techo: 'Techo', ext: 'Muros por fuera', apoyo: 'Apoyo', estufa: 'Estufa', des: 'Desagüe' }; if (S.casa != 'M' && !G[S.casa]) S.casa = Object.keys(G)[0] ?? 'M'; S.casa = sigue(S.casa, G);
const d0 = new Date(), hoy = `${d0.getFullYear()}-${String(d0.getMonth() + 1).padStart(2, '0')}-${String(d0.getDate()).padStart(2, '0')}`, norte = (terreno()?.lat ?? -1) > 0;
const R = (): Rasgos => ({ ...rasgos(S.casa), ...S.r[S.casa] }), hecho = () => S.hecho[S.casa] ??= {}, casa = () => S.casa == 'M' ? 'Mi casa' : G[S.casa].n, guarda = () => { if (!graba('cuidado', S)) toast('No queda espacio en este equipo: no se guardó') };
const FM = new Intl.DateTimeFormat('es-CL', { month: 'long', year: 'numeric', timeZone: 'UTC' }), FD = new Intl.DateTimeFormat('es-CL', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }), mes = (s: string) => FM.format(Date.parse(s)), cada = (n: number) => n == 1 ? 'cada mes' : n == 12 ? 'cada año' : n % 12 ? `cada ${n} meses` : `cada ${n / 12} años`;
const fila = (x: Fila, todo = false) => `<div class="cui ${x.e}"><b>${x.n}<small>${x.e == 'atrasada' ? 'Atrasada, tocaba en ' : x.e == 'mes' ? 'Este mes, ' : ''}${mes(x.f)}</small><small>${cada(x.cada)[0].toUpperCase() + cada(x.cada).slice(1)}${x.q ? `. ${x.q}` : ''}${hecho()[x.id] ? `. Última vez: ${FD.format(Date.parse(hecho()[x.id]))}` : ''}</small></b>${todo && hecho()[x.id] ? `<button class="boton" data-quita="${x.id}" aria-label="Quitar la fecha: ${x.n}">Quitar fecha</button>` : `<button class="boton" data-hecho="${x.id}" aria-label="Hecha hoy: ${x.n}">Hecha hoy</button>`}<p>${x.d}</p></div>`;
function form() {
  const r = R(); $('#fcasa').innerHTML = `<div class="campo ancho"><label for="s-casa">Casa</label><select id="s-casa">${opciones([...Object.entries(G).map(([k, x]) => [k, esc(`${x.tipo}: ${x.n}`)] as [string, string]), ['M', 'Otra casa']], S.casa)}</select></div>` + (Object.keys(NOM) as (keyof typeof NOM)[]).map(k => `<div class="campo ancho"><label for="r-${k}">${NOM[k]}</label><select id="r-${k}" data-r="${k}">${opciones(OPC[k], r[k])}</select></div>`).join('') + SI.map(([k, t]) => `<label class="suma"><input type="checkbox" data-si="${k}" ${r[k] ? 'checked' : ''}>${t}</label>`).join('');
}
function render() {
  const l = agenda(R(), hecho(), hoy, norte), ya = l.filter(x => x.e == 'atrasada' || x.e == 'mes'), pr = l.filter(x => x.e == 'pronto'), lu = l.filter(x => x.e == 'luego'), gr = [...new Set(l.map(x => x.g))], b = (t: string, a: Fila[]) => a.length ? `<div class="grupo"><h3>${t}<span>${a.length}</span></h3>${a.map(x => fila(x)).join('')}</div>` : '';
  $('#resumen').innerHTML = [[ya.length, ya.length == 1 ? 'tarea para ahora' : 'tareas para ahora'], [pr.length, 'en los próximos dos meses'], [l.length, 'en total']].map(([a, t]) => `<div><b>${a}</b><span>${t}</span></div>`).join('');
  $('#agendac').innerHTML = (ya.length ? '' : '<p class="listo">Nada pendiente este mes.</p>') + b('Ahora', ya) + b('Próximos dos meses', pr) + b('Más adelante', lu); $('#todoc').innerHTML = gr.map(g => `<div class="grupo"><h3>${g}</h3>${l.filter(x => x.g == g).map(x => fila(x, true)).join('')}</div>`).join('');
}
document.addEventListener('change', e => { const t = e.target as HTMLInputElement, d = t.dataset; if (t.id == 's-casa') { S.casa = t.value; form(); $('#s-casa').focus() } else if (d.r) (S.r[S.casa] ??= {} as any)[d.r as 'techo'] = t.value; else if (d.si) ((S.r[S.casa] ??= {}) as any)[d.si] = t.checked; else return; guarda(); render() });
document.addEventListener('click', e => {
  const b = (e.target as Element).closest<HTMLElement>('button'), d = b?.dataset; if (!b || !d) return; if (d.t) { $$('nav button').forEach(x => x.setAttribute('aria-selected', String(x == b))); $$('.panel').forEach(p => p.classList.toggle('activo', p.id == d.t)); scrollTo(0, 0); $('.der').scrollTop = 0 }
  else if (d.hecho) { hecho()[d.hecho] = hoy; guarda(); render(); toast('Anotada') } else if (d.quita) { delete hecho()[d.quita]; guarda(); render(); toast('Fecha quitada') } else if (b.id == 'ics') baja('cuidar-la-casa.ics', ics(agenda(R(), hecho(), hoy, norte), casa()), 'text/calendar'); else if (b.id == 'imprimir') print();
});
form(); render(); if (matchMedia('(min-width:1000px)').matches) $('nav [data-t=agenda]').click();
