/** Teclado y lector de pantalla, igual en todas las páginas: pestañas con flechas, zonas que se desplazan y nombre de los dibujos. */
const nav = document.querySelector<HTMLElement>('nav[role=tablist]'), tabs = () => [...nav?.querySelectorAll<HTMLElement>('[role=tab]') ?? []], seVe = (x: HTMLElement) => x.offsetWidth > 0;
/** Con Tab se llega solo a la pestaña elegida; entre ellas se pasa con flechas. */
function turno() { const v = tabs().filter(seVe), a = v.find(x => x.getAttribute('aria-selected') == 'true') ?? v[0]; for (const x of tabs()) { const n = x == a ? 0 : -1; if (x.tabIndex != n) x.tabIndex = n } }
if (nav) {
  for (const b of tabs()) { const p = document.getElementById(b.dataset.t ?? ''); if (!p) continue; b.id ||= `t-${b.dataset.t}`; b.setAttribute('aria-controls', p.id); p.setAttribute('role', 'tabpanel'); p.setAttribute('aria-labelledby', b.id) }
  nav.addEventListener('keydown', e => { const v = tabs().filter(seVe), i = v.indexOf(document.activeElement as HTMLElement), j = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: v.length - 1 }[e.key]; if (i < 0 || j === undefined) return; e.preventDefault(); const b = v[(j + v.length) % v.length]; b.click(); b.focus() });
  new MutationObserver(turno).observe(nav, { subtree: true, attributeFilter: ['aria-selected'] }); addEventListener('resize', turno); turno();
}
function repasa() {
  for (const x of document.querySelectorAll<HTMLElement>('.der,.desliza')) { const s = seVe(x) && (x.scrollHeight > x.clientHeight + 1 && getComputedStyle(x).overflowY != 'visible' || x.scrollWidth > x.clientWidth + 1); if (s != x.hasAttribute('tabindex')) s ? x.tabIndex = 0 : x.removeAttribute('tabindex') }
  // el dibujo toma el título de su lámina o de su sección
  for (const x of document.querySelectorAll('svg[role=img]:not([aria-label])')) { let t = ''; for (let p = x.parentElement; p && p != document.body && !t; p = p.parentElement) t = p.querySelector('h2,h3,h4,summary,figcaption')?.textContent?.trim() ?? ''; x.setAttribute('aria-label', t ? `Dibujo: ${t}` : 'Dibujo') }
}
let pide = 0; const luego = () => { pide ||= requestAnimationFrame(() => { pide = 0; repasa() }) }; new MutationObserver(luego).observe(document.body, { subtree: true, childList: true, attributeFilter: ['class', 'open'] }); addEventListener('resize', luego); luego();
export { };
