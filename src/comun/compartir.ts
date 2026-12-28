/** Ventanas para compartir un proyecto por enlace o QR y para abrir el que llega. */
import './compartir.css';
import { esc, pedido, toast } from './util';
import { abreEnlace, empaca } from './enlace';
import { qrSVG } from './qr';
const ventana = (h: string, t: string) => { const d = document.createElement('dialog'); d.className = 'compa'; d.setAttribute('aria-label', t); d.innerHTML = `<h2>${t}</h2>${h}`; d.onclose = () => d.remove(); document.body.append(d); d.showModal(); return d };
export async function comparte(app: string, S: { nombre: string }) {
  let u = ''; try { u = `${location.origin}${location.pathname}#c=${await empaca(app, S)}` } catch { toast('Este navegador no puede armar el enlace. Usa la copia en archivo'); return }
  const q = qrSVG(u), d = ventana(`<p>${q ? 'Escanea el código con la cámara del otro teléfono o manda el enlace.' : 'Manda este enlace.'} Lleva las medidas de «${esc(S.nombre)}», sin precios, notas ni fotos.</p>${q}<input id="enl" readonly aria-label="Enlace" value="${u}"><div class="botones"><button class="boton fuerte" data-copia>Copiar enlace</button>${'share' in navigator ? '<button class="boton" data-manda>Enviar</button>' : ''}<button class="boton" data-cierra>Cerrar</button></div>`, 'Compartir proyecto');
  d.onclick = async e => { const b = (e.target as Element).closest<HTMLElement>('button')?.dataset; if (!b) return; if (b.cierra !== undefined) d.close(); else if (b.manda !== undefined) navigator.share({ title: S.nombre, url: u }).catch(() => { }); else { const i = d.querySelector<HTMLInputElement>('#enl')!; let ok = false; try { await navigator.clipboard.writeText(u); ok = true } catch { i.select(); try { ok = document.execCommand('copy') } catch { /* no disponible */ } } toast(ok ? 'Enlace copiado' : 'Copia el enlace a mano'); if (ok) d.close() } };
}
/** Revisa si la dirección trae un proyecto; `ficha` lo valida y lo describe, `abrir` lo carga. Desde la comparación (`#e`) abre sin preguntar si no hay nada que reemplazar. */
export async function recibe<E>(app: string, lee: (S: Record<string, unknown>) => E, ficha: (S: E) => string, hay: boolean, abrir: (S: E) => void) {
  const m = /^#([cme])=(.+)$/.exec(location.hash); if (!m) return; history.replaceState(null, '', location.pathname + location.search); const g = await abreEnlace(m[2]); if (!g || g.app != app) { toast('Ese enlace no trae un proyecto de esta calculadora'); return } let S: E, t = ''; try { S = lee(g.S); t = ficha(S) } catch { toast('Ese enlace no trae un proyecto de esta calculadora'); return }
  const pone = () => { pedido.si = true; abrir(S); if (m[1] != 'c') dispatchEvent(new Event('elegida')) }; if (m[1] == 'e' && !hay) { pone(); return }
  const d = ventana(`<p><b>${t}</b></p>${hay ? '<p>El que tienes ahora queda guardado en Proyectos.</p>' : ''}<div class="botones"><button class="boton fuerte" data-si>Abrir</button><button class="boton" data-no>Ahora no</button></div>`, m[1] == 'e' ? 'Usar esta casa' : m[1] == 'm' ? 'Casa con lo que hay' : 'Te compartieron un proyecto'); d.onclick = e => { const b = (e.target as Element).closest<HTMLElement>('button')?.dataset; if (!b) return; d.close(); if (b.si !== undefined) pone() };
}
