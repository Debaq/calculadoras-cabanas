import '../comun/estilo.css';
import '../confort/confort.css';
import './elige.css';
import { $, $$, clon, esc, f, fp, graba, lee, num } from '../comun/util';
import { linea, opciones } from '../comun/app';
import { ponPrecio, precio, relee, origen } from '../comun/precios';
import { termica } from '../confort/termica';
import { base, deCasa } from '../obra/datos';
import { DIAS } from '../obra/calculo';
import { ACC, DEF, EXP, Est, Fuentes, JUSTO, LIM, PRI, Precio, Res, compara, elige } from './calculo';
import { K as Letra, CASAS9, arma as armaCasa } from './casas';
import { PUCON, parecido } from '../calor/climas';
import { clima } from '../comun/clima';
import { copiaCargas, describe, nieveT, terreno } from '../comun/terreno';
import { lugarHTML } from '../comun/milugar';
import { empaca } from '../comun/enlace';
import { APP } from './casas';
import { FECHA } from './precios';
const F: Fuentes = { precio: x => precio(x, {}), termica, datos: (k, c, S) => deCasa(k, c, base(k, S)) }, tiene = (o: object, k: unknown) => typeof k == 'string' && Object.hasOwn(o, k);
function sana(g: any): Est { const o = clon(DEF); if (!g || typeof g != 'object') return o; for (const k in LIM) if (typeof g[k] == 'number' && isFinite(g[k])) (o as any)[k] = Math.min(LIM[k][1], Math.max(LIM[k][0], g[k])); o.gente = Math.round(o.gente); for (const [k, d] of [['exp', EXP], ['prio', PRI], ['dias', DIAS]] as const) if (tiene(d, g[k])) (o as any)[k] = g[k]; for (const k of ['vive', 'mueve'] as const) if (typeof g[k] == 'boolean') o[k] = g[k]; return o }
/** Dónde: todo sale de Mi terreno. */
function donde(o: Est): Est { const t = terreno(), c = clima(); o.pend = t ? t.pend : 0; o.bosque = t?.arboles == 'todo'; o.agua = !!t?.agua; o.acc = t?.acc ?? 'camion'; o.nieve = nieveT(); o.clima = c ? { n: c.n, lat: c.lat, ano: c.ano, T: c.T, H: c.H } : t?.lat ? parecido(t.lat) : PUCON; return o }
let S = donde(sana(lee('elige'))), L: Res[] = [];
const M = (v: number) => v >= 1e6 ? `$ ${f(v / 1e6, 1)} millones` : `$ ${fp(v)}`;
const nume = (k: string, t: string) => `<div class="campo"><label for="n-${k}">${t}</label><input id="n-${k}" type="number" inputmode="decimal" step="any" data-n="${k}" value="${(S as any)[k]}"></div>`, sel = (k: string, t: string, o: [string, string][]) => `<div class="campo ancho"><label for="s-${k}">${t}</label><select id="s-${k}" data-s="${k}">${opciones(o, (S as any)[k])}</select></div>`, si = (k: string, t: string) => `<label class="marca"><input type="checkbox" data-c="${k}" ${(S as any)[k] ? 'checked' : ''}>${t}</label>`, ents = (o: Record<string, string>) => Object.entries(o);
function arma() {
  $('#fnec').innerHTML = nume('plata', 'Presupuesto ($)') + nume('m2', 'Superficie que buscas (m²)') + sel('prio', 'Lo que más te importa', ents(PRI)) + si('vive', 'Vivir ahí todo el año') + si('mueve', 'Poder moverla después');
  $('#fdon').innerHTML = lugarHTML(`${terreno() ? describe(terreno()!) : ''}. ${ACC[S.acc]}. ${clima() ? 'Con su clima' : `Falta bajar su clima: se usa el de ${S.clima!.n}`}${S.nieve ? ` y nieve de ${f(S.nieve, 1)} kPa` : ''}.`, `un terreno plano, con entrada para camión y el clima de ${S.clima!.n}`, true);
  $('#fqui').innerHTML = nume('gente', 'Personas trabajando') + nume('hora', 'Horas al día') + sel('dias', 'Días de trabajo', Object.entries(DIAS).map(([k, x]) => [k, x.n])) + sel('exp', 'Experiencia', Object.entries(EXP).map(([k, x]) => [k, x.n])) + nume('valor', 'Pago por hora y persona ($)') + '<p class="nota ancho">Deja el pago en 0 si trabajan ustedes.</p>';
  $('#fsum').innerHTML = nume('ins', 'Baño, cocina, agua, fosa y estufa ($)') + nume('luz', 'Electricidad por m² ($)') + nume('imp', 'Imprevistos (%)') + '<p class="nota ancho">Son estimados. Cámbialos por tus cotizaciones. No se cuentan el terreno, los permisos ni los fletes.</p>';
}
function tarjeta(r: Res, i: number, x: { t: number; s: number; l: number }) {
  const b = (t: string, v: number, d: string) => `<span>${t}</span><u><s style="width:${Math.max(3, Math.min(100, v * 100)).toFixed(0)}%"></s></u><b>${d}</b>`, dif = ['', 'Muy fácil', 'Fácil', 'Media', 'Difícil', 'Muy difícil'][r.dif], falta = r.total - S.plata;
  const est = r.grupo == 2 ? '<span class="sello no">No va en tu caso</span>' : S.plata <= 0 ? '' : Math.abs(falta) <= S.plata * JUSTO ? '<span class="sello">Justo en tu presupuesto</span>' : r.grupo ? `<span class="sello pasa">Te faltan ${M(falta)}</span>` : `<span class="sello">Alcanza y sobran ${M(-falta)}</span>`;
  return `<article class="casa${r.grupo == 2 ? ' fuera' : ''}" data-casa="${r.k}"><h3>${r.grupo == 2 ? '' : `<i>${i + 1}</i>`}${r.n}</h3><p class="mod">Modelo ${esc(r.mod)}${r.mide ? ` con ${r.mide}` : ''}, ${f(r.piso, 0)} m²</p>${est}
  <div class="med">${b('Costo', r.total / x.t, M(r.total))}${b('Plazo', r.sem / x.s, `${f(r.sem, 0)} semanas`)}${b('Dificultad', r.dif / 5, dif)}${b('Leña al año', r.lena / x.l, `${fp(Math.round(r.lena / 50) * 50)} kg`)}</div>
  <ul class="porq">${[...r.notas].sort((a, c) => 'no bien ojo'.indexOf(a.n) - 'no bien ojo'.indexOf(c.n)).map(n => `<li class="${n.n}">${n.t}</li>`).join('')}</ul><p class="nota">${r.porque}</p>
  <details><summary>De dónde sale el costo</summary>${linea('Materiales', M(r.mat))}${r.mano ? linea('Mano de obra', M(r.mano)) : ''}${linea('Baño, cocina, agua y electricidad', M(r.inst))}${linea('Imprevistos', M(r.imp))}${linea('Horas de trabajo', fp(r.hh))}${linea('Costo por m²', `$ ${fp(r.total / r.piso)}`)}<p class="nota">Lo que más pesa: ${[...r.items].sort((a, c) => c.v - a.v).slice(0, 4).map(q => `${q.x.nom.toLowerCase()} (${M(q.v)})`).join('; ')}.</p><p class="nota">El ${f(r.tienda * 100, 0)} % de los materiales usa precios tuyos o de tienda. El resto es estimado.</p>${r.sinPrecio.length ? `<p class="nota">Sin precio: ${r.sinPrecio.map(esc).join(', ')}.</p>` : ''}</details>
  <div class="botones"><button class="boton${i ? '' : ' fuerte'}" data-abre="${r.k}">Usar esta: ${r.k == 'A' ? 'casa en A' : r.n.toLowerCase()} de ${f(r.piso, 0)} m²</button></div></article>`;
}
function ordenHTML() {
  const x = { t: Math.max(...L.map(r => r.total)), s: Math.max(...L.map(r => r.sem)), l: Math.max(...L.map(r => r.lena), 1) }, g = [0, 1, 2].map(i => L.filter(r => r.grupo == i)); let n = 0; const t = (r: Res) => tarjeta(r, n++, x);
  $('#ordenc').innerHTML = `<p class="nota">Orden: ${PRI[S.prio].toLowerCase()}. Todas con ${S.gente} ${S.gente == 1 ? 'persona' : 'personas'} y la estructura calculada${S.nieve ? ' con nieve' : ''}.</p>${!g[0].length ? `<p class="aviso">${g[1].length ? `Ninguna entra en ese presupuesto. La más barata cuesta ${M(Math.min(...g[1].map(r => r.total)))}. Prueba con menos m².` : 'Ninguna va con esas condiciones. Cambia el terreno, el acceso o «Poder moverla».'}</p>` : ''}${g[0].map(t).join('')}${g[1].length ? `<h3 class="sub">Pasan tu presupuesto</h3>${g[1].map(t).join('')}` : ''}${g[2].length ? `<h3 class="sub">No van en tu caso</h3>${g[2].map(t).join('')}` : ''}
  <p class="nota">Es una comparación para decidir, no una cotización. Precios estimativos de ${FECHA}, en pesos chilenos con IVA. La leña es seca, para tener 19 °C adentro con las capas de partida de cada casa. El plazo descuenta un 20 % de días de lluvia. La dificultad es criterio nuestro.</p>`;
}
let P: Precio[] = [];
function preciosHTML() {
  const m = new Map<string, Precio & { mx: number; en: string[] }>(); for (const r of L) for (const i of r.items) { const c = `${i.x.nom}|${i.x.u}|${i.p}`, o = m.get(c); if (o) { o.mx = Math.max(o.mx, i.v / r.mat); if (!o.en.includes(r.n)) o.en.push(r.n) } else m.set(c, { ...i, mx: i.v / r.mat, en: [r.n] }) }
  const l = [...m.values()].sort((a, b) => b.mx - a.mx), fila = (q: typeof l[0], i: number) => `<div class="pre"><label for="p-${i}">${q.x.nom}</label><input id="p-${i}" type="number" inputmode="decimal" min="0" step="any" data-p="${i}" placeholder="${q.de == 'tuyo' ? '' : fp(q.p)}" value="${q.de == 'tuyo' ? q.p : ''}"><small>$ por ${({ un: 'unidad', sacos: 'saco', paquetes: 'paquete', planchas: 'plancha', rollos: 'rollo' } as Record<string, string>)[q.x.u] ?? q.x.u}. ${q.r ? `${fp(q.p)}. ${origen(q.r)}` : 'Precio tuyo'}. Hasta ${f(q.mx * 100, 0)} % en ${q.en.length > 2 ? `${q.en.length} casas` : q.en.join(' y ').toLowerCase()}</small></div>`; P = l;
  const n = { a: l.filter(q => q.de == 'tuyo').length, b: l.filter(q => q.de == 'tienda').length, c: l.filter(q => q.de == 'estimado').length };
  $('#preciosc').innerHTML = `<p class="nota">Escribe los de tu zona: valen en toda la app. Los demás son estimativos: cada uno dice de dónde sale y su fecha. Primero van los que más pesan.</p><div class="grupo">${linea('Tuyos', String(n.a))}${linea('Estimativos, vistos en tienda', String(n.b))}${linea('Estimativos, cálculo propio', String(n.c))}</div><div class="grupo">${l.slice(0, 30).map(fila).join('')}</div><details><summary>Los demás (${l.length > 30 ? l.length - 30 : 0})</summary><div class="cuerpo">${l.slice(30).map((q, i) => fila(q, i + 30)).join('')}</div></details>`;
}
const visible = () => $$('.der .panel').find(p => p.classList.contains('activo'))?.id;
function render(todo = false) {
  L = compara(S, F); const v = visible(), ok = L.filter(r => r.grupo == 0);
  $('#nres').textContent = `${M(S.plata)}, ${f(S.m2, 0)} m²`; $('#dres').textContent = terreno()?.lugar || 'Sin terreno'; $('#qres').textContent = `${S.gente} ${S.gente == 1 ? 'persona' : 'personas'}, ${DIAS[S.dias].n.toLowerCase()}`; $('#sres').textContent = M(S.ins + S.luz * S.m2) + ` y ${f(S.imp, 0)} % de imprevistos`;
  const b = $('[data-ir=orden]'); if (b) b.textContent = ok.length ? `Ver resultado: ${ok.length} ${ok.length == 1 ? 'casa te sirve' : 'casas te sirven'}` : 'Ver resultado';
  if (todo || v == 'orden') ordenHTML(); if (v == 'precios') preciosHTML(); { const { pend: _, bosque: _b, agua: _g, acc: _a, clima: _c, nieve: _n, ...x } = S; graba('elige', x) }
}
let esp = 0; const luego = () => { clearTimeout(esp); esp = window.setTimeout(() => render(), 250) };
const abre = (t: string) => { $$('nav button').forEach(x => x.setAttribute('aria-selected', String(x.dataset.t == t))); $$('.panel').forEach(p => p.classList.toggle('activo', p.id == t)); render(); scrollTo(0, 0); $('.der').scrollTop = 0 };
document.addEventListener('input', e => { const t = e.target as HTMLInputElement, k = t.dataset.n; if (!k) return; const v = num(t.value, LIM[k]); if (v === null) return; (S as any)[k] = k == 'gente' ? Math.round(v) : v; luego() });
document.addEventListener('change', e => {
  const t = e.target as HTMLInputElement, d = t.dataset; if (d.s) { (S as any)[d.s] = t.value; render() } else if (d.c) { (S as any)[d.c] = t.checked; render() } else if (d.n) t.value = String((S as any)[d.n]);
  else if (d.p) { const q = P[+d.p]; if (!q) return; const v = num(t.value, [0, 1e9]) ?? 0; ponPrecio(q.x, v, {}); relee(); const r = document.activeElement?.id, ab = $<HTMLDetailsElement>('#preciosc details')?.open, y = $('.der').scrollTop, w = scrollY; render(); if (ab) $<HTMLDetailsElement>('#preciosc details').open = true; $('.der').scrollTop = y; scrollTo(0, w); if (r) document.getElementById(r)?.focus({ preventScroll: true }) }
});
/** Abre la casa tal como se comparó: modelo, medida y cargas del terreno. */
async function abreCasa(k: Letra) { const e = elige(k, S), a = armaCasa(k, copiaCargas({ ...clon(e.s) }, terreno())), n = `${CASAS9[k].n} de ${f(a.K.piso, 0)} m²`; location.href = `./${CASAS9[k].url}.html#e=${await empaca(APP[k], { ...a.S, nombre: n })}` }
document.addEventListener('click', e => { const b = (e.target as Element).closest<HTMLElement>('button'); if (!b) return; if (b.dataset.t || b.dataset.ir) abre((b.dataset.t || b.dataset.ir)!); else if (b.dataset.abre) abreCasa(b.dataset.abre as Letra); else if (b.id == 'imprimir') print() });
addEventListener('beforeprint', () => render(true));
arma(); if (matchMedia('(min-width:1000px)').matches) abre('orden'); else render();
