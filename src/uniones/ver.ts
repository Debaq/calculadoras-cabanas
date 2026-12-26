/** Botones de uniones y su ficha en una ventana. La usan Armado y Modo obra. */
import './uniones.css';
import { esc } from '../comun/util';
import { cant } from '../comun/cantidad';
import { dibujo } from './dibujos';
import { Datos, ORIGEN, Origen, Union, lleva } from './fichas';
export const botonesUnion = (l: Union[]) => l.length ? `<div class="uniones">${l.map(u => `<button data-union="${u.id}">${u.t}</button>`).join('')}</div>` : '';
export function fichaUnion(u: Union, D: Datos, cw: number): string {
  const { m, p } = lleva(u, D), L = [...p.map(([n, q]) => [n, String(q), '']), ...m.map(x => [x.nom, cant(x), x.det])];
  return `<div class="union"><h2>${u.t}</h2><div class="corte">${dibujo(u.id, cw)}</div><ol class="uley">${u.ley.map(x => `<li>${x}</li>`).join('')}</ol>
  <h3>Con qué se une</h3><ul class="ufij">${u.f.map(([t, o]) => `<li><i class="${o}">${o}</i><span>${t}</span></li>`).join('')}</ul>
  <h3>Cómo se hace</h3><ol class="upas">${u.p.map(x => `<li>${x}</li>`).join('')}</ol><p class="umal"><b>Error común</b>${u.mal}</p>
  ${L.length ? `<h3>En tu proyecto</h3>${L.map(([a, b, d]) => `<div class="linea"><span>${esc(a)}${d ? `<small>${esc(d)}</small>` : ''}</span><span>${b}</span></div>`).join('')}` : ''}
  <p class="nota">${[...new Set(u.f.map(x => x[1]))].map((o: Origen) => `<b>${o}:</b> ${ORIGEN[o]}.`).join(' ')}</p></div>`;
}
/** Escucha los botones `data-union` de `caja` y muestra la ficha; se avanza por todas las uniones de la casa. */
export function escuchaUniones(caja: Element, lee: () => { U: Union[]; D: Datos }) {
  caja.addEventListener('click', e => {
    const b = (e.target as Element).closest<HTMLElement>('[data-union]'); if (!b) return; const { U, D } = lee(); let i = U.findIndex(u => u.id == b.dataset.union); if (i < 0) return;
    const d = document.createElement('dialog'); d.className = 'uver'; document.body.append(d);
    const pinta = () => { d.setAttribute('aria-label', U[i].t); d.innerHTML = `<div class="umandos"><button class="boton" data-u="-1" aria-label="Unión anterior" ${i ? '' : 'disabled'}>‹</button><span>${i + 1} de ${U.length}</span><button class="boton" data-u="1" aria-label="Unión siguiente" ${i < U.length - 1 ? '' : 'disabled'}>›</button><button class="boton fuerte" data-u="0">Cerrar</button></div><div class="ucuerpo"></div>`; const c = d.querySelector('.ucuerpo')!; c.innerHTML = fichaUnion(U[i], D, Math.min(520, c.clientWidth || 320)); c.scrollTop = 0 };
    d.onclick = q => { const x = (q.target as Element).closest<HTMLElement>('[data-u]'); if (q.target == d) d.close(); else if (x) { if (x.dataset.u == '0') d.close(); else { i += +x.dataset.u!; pinta() } } };
    d.onclose = () => { d.remove(); b.focus() }; d.showModal(); pinta();
  });
}
