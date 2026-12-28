/** Muestra la versión y mantiene la app al día: la nueva toma el control al instalarse y la página se recarga cuando no molesta. */
import './acceso';
import { toast } from './util';
declare const VERSION: { commit: string; fecha: string };
const CADA = 30 * 60e3, QUIETO = 5e3, REPO = 'https://github.com/Debaq/calculadoras-cabanas'; let pendiente = false, uso = Date.now();
function pie() {
  if (!VERSION.commit) return; const p = document.createElement('p'), a = document.createElement('a'); p.className = 'version'; p.style.cssText = 'margin:14px 0 6px;font-size:13px;text-align:center'; a.href = `${REPO}/commit/${VERSION.commit}`; a.style.cssText = 'color:#5b607c;display:inline-block;padding:6px 4px'; a.textContent = `Versión ${VERSION.commit} · ${VERSION.fecha}`; p.append(a); (document.querySelector('[data-version]') ?? document.querySelector('footer') ?? document.querySelector('#medidas') ?? document.querySelector('.panel') ?? document.body).append(p);
}
/** Descargando datos, eligiendo un respaldo o con una ventana abierta no se recarga nunca; con la app a la vista, tampoco mientras se usa. */
const ocupado = () => !!document.querySelector('dialog[open],[data-ocupado],.tarea,#rev #si') || document.visibilityState == 'visible' && (Date.now() - uso < QUIETO || !!document.activeElement?.matches('input:not([type=checkbox]):not([type=range]),select,textarea'));
const panel = () => document.querySelector<HTMLElement>('.der'), detalles = () => [...document.querySelectorAll('details')];
function recarga() {
  if (!pendiente || ocupado()) return; pendiente = false;
  try { sessionStorage.setItem('volver', JSON.stringify({ p: location.pathname, t: document.querySelector<HTMLElement>('nav [aria-selected=true]')?.dataset.t, y: scrollY, d: panel()?.scrollTop ?? 0, a: detalles().map(x => x.open) })) } catch { /* sin almacenamiento */ } location.reload();
}
/** Tras actualizar, vuelve a la pestaña y al punto en que estaba. */
function vuelve() {
  try {
    const g = JSON.parse(sessionStorage.getItem('volver') || 'null'); sessionStorage.removeItem('volver'); if (g?.p != location.pathname) return;
    const D = detalles(); if (Array.isArray(g.a) && g.a.length == D.length) D.forEach((x, i) => x.open = !!g.a[i]); if (/^\w+$/.test(g.t)) document.querySelector<HTMLElement>(`nav [data-t=${g.t}]`)?.click();
    requestAnimationFrame(() => { scrollTo(0, +g.y || 0); const d = panel(); if (d) d.scrollTop = +g.d || 0 }); if (document.querySelector('#toast')) toast('App actualizada');
  } catch { /* sin almacenamiento */ }
}
async function vigila() {
  try {
    const sw = navigator.serviceWorker; let habia = !!sw.controller; // en la primera visita también cambia el control, pero no hay nada que recargar
    sw.addEventListener('controllerchange', () => { pendiente = habia; habia = true; recarga() }); for (const e of ['pointerdown', 'pointermove', 'keydown', 'input', 'scroll', 'wheel']) addEventListener(e, () => { uso = Date.now() }, { passive: true, capture: true }); document.addEventListener('visibilitychange', recarga); setInterval(recarga, 1000);
    const reg = await sw.register('./sw.js', { scope: './', updateViaCache: 'none' }), busca = () => { if (document.visibilityState == 'visible') reg.update().catch(() => { /* sin internet, a la próxima */ }) }; document.addEventListener('visibilitychange', busca); addEventListener('online', busca); setInterval(busca, CADA);
  } catch { /* sin HTTPS o bloqueado: la app funciona igual, solo con internet */ }
}
pie(); addEventListener('load', () => { vuelve(); if (import.meta.env.PROD && 'serviceWorker' in navigator) vigila() });
