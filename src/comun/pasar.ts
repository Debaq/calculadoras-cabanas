/** Pasar todo a otro equipo sin internet: uno muestra una tira de códigos QR y el otro la lee con la cámara. */
import './compartir.css';
import { Junta, reparte } from './cuadros';
import { acotado, alzado, dosAguas, traza, vineta } from './lamina';
import { qr, qrSVG } from './qr';
import { junta, texto } from './respaldo';
import { cierra } from './terrenos';
import { mio } from './versiones';
const RITMO = 200, LENTO = 500, pausa = (ms: number) => new Promise(r => setTimeout(r, ms)), hoy = () => { const h = new Date(); return `${h.getFullYear()}-${String(h.getMonth() + 1).padStart(2, '0')}-${String(h.getDate()).padStart(2, '0')}` };
function ventana(t: string, h: string) { const d = document.createElement('dialog'); d.className = 'compa pasar'; d.setAttribute('aria-label', t); d.innerHTML = `<div class="lamina"><h2>${t}</h2>${h}</div>`; d.onclose = () => d.remove(); d.addEventListener('click', e => { if ((e.target as Element).closest('[data-cierra]')) d.close() }); document.body.append(d); d.showModal(); d.scrollTop = 0; return d }
const CIERRA = (t: string) => `<button type="button" data-cierra>${t}</button>`;
/** Lo que se manda: sin las calculadoras que solo se abrieron ni las versiones anteriores del terreno. */
export function paquete() { const q = mio(), d = { ...q.d }; for (const k in d) if (!k.startsWith('t:') && q.t[k] === 0) delete d[k]; const x = cierra({ ...q, d }); return texto(hoy(), x.d, { m: q.m, t: x.t }) }
export async function envia() {
  const c = await reparte(paquete()); if (!c) { ventana('Pasar a otro equipo', `<p>Es demasiado para la cámara. Usa «Descargar todo» y carga ese archivo en el otro equipo.</p><div class="bot">${CIERRA('Cerrar')}</div>`); return }
  // todos del tamaño del más largo, para que el código no salte
  const lado = Math.max(...c.map(x => qr(x)!.length)), m = c.map(x => qr(x, (lado - 17) / 4)!), app = new URL('./', location.href).href + '#recibir';
  const d = ventana('Pasar a otro equipo', `<p>En el otro, toca «Recibir» en Inicio y encuadra esta lámina con la cámara.</p>${acotado('<canvas id="tira" role="img" aria-label="Código para leer con la cámara del otro equipo"></canvas>')}${dosAguas() ? alzado(true) : ''}${vineta(junta())}<p class="dato">${c.length == 1 ? 'Un código' : `${c.length} códigos, cerca de ${Math.max(3, Math.ceil(c.length * RITMO / 1000 * 2))} segundos`}. Las fotos de la obra no pasan.</p><div class="bot"><button type="button" class="fuerte" data-cierra>Listo</button>${c.length > 1 ? '<button type="button" id="lento" aria-pressed="false">Más lento</button>' : ''}</div><details><summary>El otro no tiene la app</summary><p>Lee este código con la cámara del teléfono para abrirla. Necesita internet esa primera vez. Si ya la instalaste, ábrela desde su ícono.</p>${qrSVG(app)}</details>`);
  let ritmo = RITMO; d.querySelector<HTMLElement>('#lento')?.addEventListener('click', e => { const b = e.target as HTMLElement; ritmo = ritmo == RITMO ? LENTO : RITMO; b.setAttribute('aria-pressed', String(ritmo == LENTO)) });
  const cual = d.querySelector('#cual')!, l = d.querySelector<HTMLCanvasElement>('#tira')!, x = l.getContext('2d')!, n = lado + 8, pinta = (k: number) => { const p = Math.max(2, Math.floor(l.clientWidth * (devicePixelRatio || 1) / n)); l.width = l.height = n * p; x.fillStyle = '#fff'; x.fillRect(0, 0, n * p, n * p); x.fillStyle = '#000'; m[k].forEach((f, y) => f.forEach((v, z) => { if (v) x.fillRect((z + 4) * p, (y + 4) * p, p, p) })) };
  const luz = await navigator.wakeLock?.request('screen').catch(() => null), orden = m.map((_, i) => i);
  // cada vuelta en otro orden: si la cámara va al mismo paso, no se pierde siempre el mismo
  while (d.open) { for (let j = 0; j < orden.length && d.open; j++) { pinta(orden[j]); cual.textContent = `${orden[j] + 1} / ${m.length}`; await pausa(ritmo) } for (let i = orden.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [orden[i], orden[j]] = [orden[j], orden[i]] } } luz?.release().catch(() => { });
}
/** Se alternan: según lo grande que se vea el código, alguna medida lo lee mejor. */
const LADOS = [480, 640, 400, 560, 320];
const motivo = (e: unknown) => { const n = (e as Error)?.name; return n == 'NotAllowedError' ? 'La app no tiene permiso para usar la cámara. Actívalo en los ajustes del navegador, o usa un respaldo en archivo.' : ['NotFoundError', 'OverconstrainedError', 'TypeError'].includes(n) ? 'Este equipo no tiene una cámara disponible. Usa un respaldo en archivo.' : 'La cámara no abrió. Cierra otras apps que la usen y prueba otra vez.' };
/** Entrega el texto cuando llegaron todos los cuadros. */
export async function recibe(llega: (t: string) => void) {
  const d = ventana('Recibir de otro equipo', `<p>En el otro, toca «Pasar a otro equipo» en Inicio y encuadra su lámina.</p>${acotado('<video id="ojo" playsinline muted aria-label="Lo que ve la cámara"></video>')}${alzado(false)}<p class="dato" id="van" role="status">Abriendo la cámara…</p><div class="bot">${CIERRA('Cancelar')}<button type="button" id="otra" hidden>Cambiar cámara</button></div>`), v = d.querySelector<HTMLVideoElement>('#ojo')!, van = d.querySelector('#van')!, otra = d.querySelector<HTMLButtonElement>('#otra')!, cual = d.querySelector('#cual')!; v.muted = true;
  let frente = false, f: MediaStream | null = null, turno = 0; const apaga = () => { f?.getTracks().forEach(t => t.stop()); f = null }, falla = (e: unknown) => { apaga(); v.hidden = true; van.textContent = motivo(e); van.setAttribute('role', 'alert') }; d.addEventListener('close', apaga);
  const abre = async () => { apaga(); const t = ++turno, s = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: frente ? 'user' : 'environment', width: { ideal: 1280 }, height: { ideal: 960 } } }); if (t != turno || !d.open) { s.getTracks().forEach(x => x.stop()); return } f = s; v.srcObject = s; await v.play().catch(() => { }); otra.hidden = (await navigator.mediaDevices.enumerateDevices()).filter(x => x.kind == 'videoinput').length < 2 };
  otra.onclick = () => { frente = !frente; abre().catch(falla) };
  try {
    const [{ default: lee }] = await Promise.all([import('jsqr'), abre()]); if (!d.open) { apaga(); return } van.textContent = 'Busco el código…';
    const l = document.createElement('canvas'), x = l.getContext('2d', { willReadFrequently: true })!, j = new Junta(); l.width = l.height = 640; x.imageSmoothingQuality = 'high'; let n = 0, ult = performance.now();
    while (d.open) {
      await new Promise(r => requestAnimationFrame(r)); if (!f) continue; if (performance.now() - ult > 8000) van.textContent = j.van ? `Van ${j.van} de ${j.total}. Vuelve a encuadrar. Si cuesta, toca «Más lento» en el otro.` : 'Todavía no lo veo. Acerca o aleja un poco y sube el brillo del otro.';
      const a = Math.min(v.videoWidth, v.videoHeight); if (!a || v.readyState < 2) continue; const L = LADOS[n++ % LADOS.length]; x.drawImage(v, (v.videoWidth - a) / 2, (v.videoHeight - a) / 2, a, a, 0, 0, L, L); const q = lee(x.getImageData(0, 0, L, L).data, L, L, { inversionAttempts: 'dontInvert' }); if (!q?.binaryData.length) continue;
      const r = j.ve(Uint8Array.from(q.binaryData)); if (r == 'repetido') continue; if (r != 'nuevo') { ult = performance.now(); van.textContent = r == 'ajeno' ? 'Ese código no es para esto. Busca la lámina de «Pasar a otro equipo».' : 'El otro equipo tiene otra versión de la app. Actualiza los dos y prueba otra vez.'; continue }
      ult = performance.now(); van.textContent = `Van ${j.van} de ${j.total}`; cual.textContent = `${j.van} / ${j.total}`; traza(d, j.van / j.total); if (!j.lista) continue; const t = await j.texto(); if (t === null) { traza(d, 0); continue } d.classList.add('lista'); v.pause(); apaga(); van.textContent = 'Completo'; navigator.vibrate?.(60); await pausa(900); if (!d.open) return; d.close(); llega(t); return;
    }
  } catch (e) { falla(e) }
}
