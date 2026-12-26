/** Instala el service worker y avisa cuando hay una versión nueva descargada. La versión nueva espera hasta que se toque el botón o se cierre la app. */
const CSS = `#version{position:fixed;left:12px;right:12px;bottom:calc(72px + env(safe-area-inset-bottom));z-index:60;max-width:440px;margin:0 auto;display:flex;align-items:center;gap:10px;padding:10px 12px 10px 16px;border-radius:10px;background:#25294a;color:#fff;font:15px/1.3 system-ui,sans-serif;box-shadow:0 4px 18px #0005}#version span{flex:1}#version button{min-height:44px;border:0;border-radius:7px;padding:0 14px;font:inherit;cursor:pointer;background:none;color:#fff}#version .si{background:#fff;color:#25294a;font-weight:600}@media print{#version{display:none}}`;
function avisa(reg: ServiceWorkerRegistration) {
  if (document.getElementById('version')) return;
  const e = document.createElement('style'), d = document.createElement('div'); e.textContent = CSS; document.head.append(e); d.id = 'version'; d.setAttribute('role', 'status'); d.innerHTML = '<span>Hay una versión nueva.</span><button class="luego">Después</button><button class="si">Actualizar</button>'; document.body.append(d);
  d.querySelector<HTMLButtonElement>('.luego')!.onclick = () => d.remove();
  d.querySelector<HTMLButtonElement>('.si')!.onclick = () => { const w = reg.waiting; if (!w) { location.reload(); return } navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), { once: true }); w.postMessage({ type: 'SKIP_WAITING' }) };
}
async function instala() {
  try {
    const sw = navigator.serviceWorker, reg = await sw.register('./sw.js', { scope: './' });
    if (reg.waiting && sw.controller) avisa(reg); // quedó pendiente de una visita anterior
    const sigue = (n: ServiceWorker | null) => n?.addEventListener('statechange', () => { if (n.state == 'installed' && sw.controller) avisa(reg) }); // sin controlador es la primera instalación
    sigue(reg.installing); reg.addEventListener('updatefound', () => sigue(reg.installing));
    const busca = () => { if (document.visibilityState == 'visible') reg.update().catch(() => { /* sin internet */ }) }; document.addEventListener('visibilitychange', busca); setInterval(busca, 36e5);
  } catch { /* sin HTTPS o bloqueado: la app funciona igual, solo con internet */ }
}
if (import.meta.env.PROD && 'serviceWorker' in navigator) addEventListener('load', instala);
