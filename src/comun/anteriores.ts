/** Lista de versiones guardadas de una parte, o de todas, con botones para volver y borrar. */
import { cerrada, esc, graba } from './util';
import { escribe } from './respaldo';
import { ficha, guardada, mio, nombreDe, vuelta } from './versiones';
export const cuando = (s: number) => { const d = new Date(s * 1000), h = d.toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit', hour12: false }); return d.toDateString() == new Date().toDateString() ? `hoy a las ${h}` : `${d.toLocaleDateString('es-CL', { day: 'numeric', month: 'short', year: 'numeric' })}, ${h}` };
/** `botones`: clase de los botones de la página. `cambia` avisa cuántas quedan. */
export function anteriores(el: HTMLElement, p: string | undefined, clase: string, cambia: (n: number) => void = () => { }) {
  const pinta = (aviso = '') => {
    const l = mio().vs.filter(v => !p || v.p == p); cambia(l.length);
    el.innerHTML = `${aviso && `<p role="alert">${aviso}</p>`}${l.map(v => { const x = ficha(v.p, v.d); return `<div class="ver"><div><b>${esc(v.n || cuando(v.f))}</b><small>${[p ? '' : esc(nombreDe(v.p, v.d)), v.n ? `Del ${cuando(v.f)}`.replace('Del hoy', 'De hoy') : '', esc(x)].filter(Boolean).join('. ')}</small></div><div class="bot botones"><button type="button" class="${clase}" data-volver="${v.id}">Volver a esta</button><button type="button" class="${clase}" data-olvida="${v.id}">Borrar</button></div></div>` }).join('')}`;
  };
  el.addEventListener('click', e => {
    const b = (e.target as Element).closest<HTMLElement>('button'), d = b?.dataset; if (!b || !d) return;
    if (d.volver) { const r = vuelta(mio(), d.volver); if (!r) pinta(); else if (escribe(r.d, r.borra)) { cerrada.si = true; location.reload() } else pinta('No cabe en este navegador. No se cambió nada.') }
    else if (d.olvida) { if (d.ok) { graba('versiones', mio().vs.filter(v => v.id != d.olvida)); pinta() } else { d.ok = '1'; b.textContent = 'Toca otra vez para borrar' } }
  });
  pinta(); return { pinta, /** Guarda cómo está ahora esa parte */ guarda(n: string): boolean { const q = mio(); if (!p || !q.d[p]) return false; const ok = graba('versiones', guardada(q.vs, p, q.d, n)); pinta(); return ok } };
}
