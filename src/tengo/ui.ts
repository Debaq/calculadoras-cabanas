import '../comun/estilo.css';
import '../confort/confort.css';
import '../elige/elige.css';
import './tengo.css';
import { $, $$, esc, f, fp, graba, lee, num, suma } from '../comun/util';
import { linea, opciones } from '../comun/app';
import { empaca } from '../comun/enlace';
import { OTRO, Otro } from '../comun/tengo';
import { SECS } from '../comun/secciones';
import { CLAVE } from '../confort/casas';
import { TUBOS } from '../domo/modelo';
import { ALCANZA, Prop, busca, casas, madera, ordena, sana } from './calculo';
/** Nombre con que cada calculadora reconoce sus proyectos. */
const APP: Partial<Record<Prop['k'], string>> = { R: 'cabana-rectangular', T: 'tiny-house', K: 'casa-troncos', A: 'casa-en-A', Y: 'yurta', D: 'domo' };
const S = sana(lee('tengo')); let L: Prop[] = [], turno = 0, vieja = true;
const NS: [string, string][] = [...SECS.map(s => [s, `Madera ${s}`] as [string, string]), ...TUBOS.map(t => [t.k, `Tubo ${t.n}`] as [string, string]), ['TR', 'Tronco']], NOMS = Object.fromEntries(NS), pl = (n: number, a: string, b: string) => `${fp(n)} ${n == 1 ? a : b}`;
const guarda = () => { graba('tengo', S); vieja = true; $('#mres').textContent = suma(S.mad, x => x.n) ? pl(suma(S.mad, x => x.n), 'pieza', 'piezas') + `, ${f(suma(S.mad, x => x.n * x.l), 0)} m` : 'Nada anotado'; $('#ores').textContent = suma(S.otros, x => x.n) ? pl(suma(S.otros, x => x.n), 'pieza', 'piezas') : 'Nada anotado'; $('#bres').textContent = S.m2 ? `${f(S.m2, 0)} m²` : 'La más grande que alcance' };
const caja = (l: 'mad' | 'otros', i: number, p: string, t: string, v: number, e = false) => `<label>${t}<input type="number" inputmode="${e ? 'numeric' : 'decimal'}" step="${e ? 1 : 'any'}" min="0" data-l="${l}" data-i="${i}" data-p="${p}" value="${v}"></label>`, fila = (l: 'mad' | 'otros', i: number, sel: string, c: string) => `<div class="tfila" data-fila="${l}-${i}">${sel}<button type="button" class="quitar" data-quita="${l}-${i}" aria-label="Quitar fila ${i + 1}">×</button><div class="tcaj">${c}</div></div>`;
function arma() {
  $('#fmad').innerHTML = S.mad.map((x, i) => fila('mad', i, `<label>Pieza<select data-l="mad" data-i="${i}" data-p="s">${opciones(NS, x.s)}</select></label>`, caja('mad', i, 'l', 'Largo (m)', x.l) + caja('mad', i, 'n', 'Cantidad', x.n, true))).join('') + `<div class="botones"><button type="button" class="boton" data-mas="mad">Agregar madera o tubo</button></div><p class="nota ancho">Anota solo piezas sanas y derechas. En madera usada, saca clavos y descuenta las puntas rajadas.</p>`;
  $('#fotr').innerHTML = S.otros.map((x, i) => fila('otros', i, `<label>Qué es<select data-l="otros" data-i="${i}" data-p="k">${opciones(Object.entries(OTRO), x.k)}</select></label>`, (x.k[0] == 't' ? '' : caja('otros', i, 'w', 'Ancho (m)', x.w) + caja('otros', i, 'h', 'Alto (m)', x.h)) + caja('otros', i, 'n', x.k[0] == 't' ? 'Planchas de 1,22 × 2,44 m' : 'Cantidad', x.n, true))).join('') + `<div class="botones"><button type="button" class="boton" data-mas="otros">Agregar puerta, ventana o tablero</button></div>`;
  $('#fbus').innerHTML = `<div class="campo"><label for="m2">Superficie (m²)</label><input id="m2" type="number" inputmode="decimal" step="any" min="0" placeholder="libre" value="${S.m2 || ''}"></div><label class="marca"><input type="checkbox" id="nieve" ${S.nieve ? 'checked' : ''}>Se acumula nieve en el techo</label>`; guarda();
}
const LIMS: Record<string, [number, number]> = { l: [.3, 15], n: [0, 999], w: [.3, 4], h: [.3, 3] };
function tarjeta(p: Prop, i: number) {
  const b = (t: string, a: number, c: number, d: string) => c > 0 ? `<span>${t}</span><u><s style="width:${Math.min(100, a / c * 100).toFixed(0)}%"></s></u><b>${d}</b>` : '', al = madera(p) >= .995, casi = madera(p) >= ALCANZA, nada = !p.mlP && !p.abP && !p.tabP;
  return `<article class="casa" data-casa="${p.k}"><h3><i>${i + 1}</i>${p.n}</h3><p class="mod">A partir del modelo ${esc(p.mod)}, ${f(p.piso, 0)} m²</p><span class="sello${al ? '' : ' pasa'}">${al ? 'Tu madera alcanza' : casi ? 'Tu madera casi alcanza' : nada ? 'No usa nada de tu lista' : 'Falta madera'}</span>
  <div class="med">${b('Madera', p.mlP, p.ml, `${f(p.mlP, 0)} de ${f(p.ml, 0)} m`)}${b('Aberturas', p.abP, p.ab, `${p.abP} de ${p.ab}`)}${b('Tableros', p.tabP, p.tab, `${p.tabP} de ${p.tab}`)}</div>
  <p>Ya tienes el ${f(p.parte * 100, 0)} % de los materiales, según su valor.</p>
  <details><summary>Qué falta comprar y qué sobra</summary><h4>Falta</h4>${p.comprar.map(([n, c, u]) => linea(n, `${fp(c)} ${u}`)).join('') || '<p>Nada de estructura ni aberturas.</p>'}<p class="nota">Aparte van fundación, cubierta, aislamiento, terminaciones y uniones. La lista completa está en su calculadora.</p>${p.sobra.length ? `<h4>Sobra</h4>${p.sobra.map(x => linea(`${NOMS[x.s]} de ${f(x.l, 2)} m`, `${x.n} un`)).join('')}` : ''}</details>
  <div class="botones"><button class="boton" data-abre="${p.k}">Abrir esta casa</button></div></article>`;
}
const pinta = (falta = 0) => { $('#propc').innerHTML = (falta ? `<p class="nota">Probando tamaños y secciones: ${falta === 1 ? 'queda 1 casa' : `quedan ${falta} casas`}.</p>` : `<p class="nota">Primero las que aprovechan más lo que tienes. Todas pasan el cálculo de estructura con los datos de partida: revísalas con los de tu terreno.</p>`) + (ordena(L).map(tarjeta).join('') || (falta ? '' : '<p class="aviso">Ninguna casa resultó con esas condiciones. Cambia la superficie.</p>')) };
const abre = (t: string) => { $$('nav button').forEach(x => x.setAttribute('aria-selected', String(x.dataset.t == t))); $$('.panel').forEach(p => p.classList.toggle('activo', p.id == t)); scrollTo(0, 0); $('.der').scrollTop = 0; if (t == 'prop' && vieja) corre() };
/** Una casa por vuelta, para que la pantalla siga respondiendo. */
function corre() {
  const t = ++turno; vieja = false; L = []; if (!suma(S.mad, x => x.n) && !suma(S.otros, x => x.n)) { $('#propc').innerHTML = '<p class="aviso">Anota primero lo que tienes.</p>'; return } const l = casas(S);
  const paso = () => { if (t != turno) return; pinta(l.length); if (!l.length) return; setTimeout(() => { if (t != turno) return; const p = busca(l.shift()!, S); if (p) L.push(p); paso() }, 20) }; paso();
}
document.addEventListener('input', e => {
  const t = e.target as HTMLInputElement, d = t.dataset; if (t.id == 'm2') { const v = t.value ? num(t.value, [6, 150]) : 0; if (v === null) return; S.m2 = v } else if (t.id == 'nieve') S.nieve = t.checked; else if (d.l) { const o = (S as any)[d.l][+d.i!], p = d.p!; if (!o) return; if (p == 's' || p == 'k') { o[p] = t.value; if (p == 'k') { arma(); $<HTMLSelectElement>(`[data-l=otros][data-i="${d.i}"][data-p=k]`)?.focus() } } else { const v = num(t.value, LIMS[p]); if (v === null) return; o[p] = p == 'n' ? Math.round(v) : v } } else return; guarda();
});
document.addEventListener('change', e => { const t = e.target as HTMLInputElement, d = t.dataset; if (d.l && LIMS[d.p!]) t.value = String((S as any)[d.l][+d.i!]?.[d.p!] ?? ''); else if (t.id == 'm2') t.value = S.m2 ? String(S.m2) : '' });
document.addEventListener('click', async e => {
  const b = (e.target as Element).closest<HTMLElement>('button'); if (!b) return; const d = b.dataset;
  if (d.t) abre(d.t); else if (b.id == 'busca') { vieja = true; abre('prop') }
  else if (d.mas) { if (d.mas == 'mad') { const u = S.mad.at(-1); if (S.mad.length < 30) S.mad.push({ s: u?.s ?? '2x4', l: u?.l ?? 3.2, n: 10 }) } else if (S.otros.length < 30) S.otros.push({ k: 'ventana', w: 1, h: 1, n: 1 } satisfies Otro); arma(); $(`[data-fila=${d.mas}-${(S as any)[d.mas].length - 1}] select`)?.focus() }
  else if (d.quita) { const [l, i] = d.quita.split('-'); (S as any)[l].splice(+i, 1); arma(); $(`[data-mas=${l}]`)?.focus() }
  else if (d.abre) { const p = L.find(x => x.k == d.abre); if (!p) return; const g = lee(CLAVE[p.k])?.S; location.href = `./${p.url}.html#m=${await empaca(APP[p.k]!, { ...p.S, nombre: g?.nombre ? `${p.S.nombre} con lo que hay`.slice(0, 60) : p.S.nombre })}` }
});
arma(); if (matchMedia('(min-width:1000px)').matches) abre('prop');
