/** Ventana para medir un alto con el celular: por ángulos, con la cámara o el canto, o por la sombra. */
import { $, esc, f, num } from '../comun/util';
import { opciones } from '../comun/app';
import { altoDe, mira, porSombra } from './cosas';
/** `suelo`: cuánto más arriba o abajo está un punto que otro. `d`: distancia que ya se sabe por el mapa. */
export interface Pide { t: string; suelo?: boolean; d?: number; listo(h: number): void }
type Ori = DeviceOrientationEvent & { requestPermission?: unknown };
export function mideAlto(o: Pide) {
  const w = document.createElement('dialog'); w.className = 'alto'; w.setAttribute('aria-label', o.t); let modo = 'cel', cam: MediaStream | null = null, video = false, l: { a: number; t: number }[] = [], hay = false, h: number | null = null;
  const X: Record<string, string> = { d: o.d ? o.d.toFixed(1) : '', a: '', b: '', s: '', v: '', sv: '' }, ca = (k: string, t: string) => `<div class="campo"><label for="al-${k}">${t}</label><input id="al-${k}" type="text" inputmode="${k == 'a' || k == 'b' ? 'text' : 'decimal'}" autocomplete="off" data-al="${k}" value="${X[k]}"></div>`;
  const angulo = () => { const n = Date.now(), v = l.filter(x => n - x.t < 600); return v.length ? v.reduce((s, x) => s + x.a, 0) / v.length : null };
  const oye = (e: Event) => { const { beta, gamma } = e as Ori; if (beta === null || gamma === null) return; hay = true; l.push({ a: mira(beta, gamma, video), t: Date.now() }); if (l.length > 80) l.shift(); const q = $('#al-vivo'); if (q) q.textContent = `${f(angulo()!, 1)}°` };
  const apaga = () => { cam?.getTracks().forEach(t => t.stop()); cam = null; video = false; removeEventListener('deviceorientation', oye); l = [] };
  function cuenta() {
    const n = (k: string, a: number, b: number) => X[k].trim() ? num(X[k], [a, b]) : null; let t = ''; h = null;
    if (modo == 'sombra') { const s = n('s', .01, 500), v = n('v', .01, 20), sv = n('sv', .01, 100); if (s && v && sv) { h = porSombra(s, v, sv); t = `Mide <b>${f(h, 1)} m</b>.` } else t = 'Escribe las tres medidas.' }
    else { const d = n('d', .1, 500), a = n('a', -85, 85), b = o.suelo ? 0 : n('b', -85, 85); if (d && a !== null && b !== null) { const r = altoDe(d, a, b, !o.suelo); h = r.h; t = o.suelo ? `Está <b>${f(Math.abs(h), 2)} m más ${h < 0 ? 'abajo' : 'arriba'}</b>. Puede errar unos ${f(r.e, 1)} m.` : h > 0 ? `Mide <b>${f(h, 1)} m</b>. Puede errar unos ${f(r.e, 1)} m.` : 'La punta tiene que quedar más arriba que la base.'; if (!o.suelo && h <= 0) h = null } else t = o.suelo ? 'Falta la distancia o el ángulo.' : 'Faltan la distancia o los ángulos.' }
    $('#al-res').innerHTML = t; $<HTMLButtonElement>('#al-usa').disabled = h === null; $('#al-usa').textContent = h === null ? 'Usar esta medida' : `Usar ${f(h, o.suelo ? 2 : 1)} m`;
  }
  function pinta() {
    const activo = hay || !!cam; w.innerHTML = `<h2>${esc(o.t)}</h2>${o.suelo ? '' : `<div class="campo ancho"><label for="al-modo">Cómo</label><select id="al-modo">${opciones([['cel', 'Apuntando con el celular'], ['sombra', 'Por la sombra, con sol']], modo)}</select></div>`}`
      + (modo == 'sombra' ? `<p>Para una vara derecha al lado, en suelo plano. Mide las dos sombras al mismo tiempo.</p>${ca('s', 'Largo de su sombra (m)')}${ca('v', 'Alto de la vara (m)')}${ca('sv', 'Sombra de la vara (m)')}`
        : `${video ? '' : `<ol>${(o.suelo ? ['Párate en el punto 1. En el otro punto pon una marca a la altura de tus ojos, o a alguien de tu porte.', 'Escribe la distancia en horizontal.', 'Apunta a la marca y toca «Marcar».'] : ['Aléjate hasta ver la base y la punta. Lo mejor es estar a una distancia parecida a su alto.', 'Mide con huincha hasta su base y escríbela.', 'Apunta a la base y márcala. Desde el mismo lugar, apunta a la punta y márcala.']).map(x => `<li>${x}</li>`).join('')}</ol>`}${ca('d', 'Distancia (m)')}
        <div id="al-vista" ${video ? '' : 'hidden'}><video id="al-video" autoplay playsinline muted></video><i></i></div><p id="al-dice" role="status">${activo ? `${video ? 'Pon la cruz sobre el punto.' : 'Mira por el canto largo del celular, como por una regla, con la parte de arriba hacia el punto.'} Ángulo: <b id="al-vivo">sin lectura</b>` : ''}</p>
        <div class="botones">${activo ? `${o.suelo ? '' : '<button type="button" class="boton" data-al="base">Marcar la base</button>'}<button type="button" class="boton" data-al="punta">${o.suelo ? 'Marcar' : 'Marcar la punta'}</button>` : '<button type="button" class="boton" data-al="cam">Apuntar con la cámara</button><button type="button" class="boton" data-al="canto">Apuntar con el canto</button>'}</div>${ca('a', o.suelo ? 'Ángulo a la marca (°, hacia abajo −)' : 'Ángulo a la punta (°)')}${o.suelo ? '' : ca('b', 'Ángulo a la base (°, hacia abajo −)')}`)
      + '<p id="al-res" role="status"></p><div class="botones"><button type="button" class="boton fuerte" id="al-usa">Usar esta medida</button><button type="button" class="boton" data-al="cierra">Cancelar</button></div>'; if (cam) $<HTMLVideoElement>('#al-video').srcObject = cam; cuenta();
  }
  async function parte(conCam: boolean) {
    const D = (window as any).DeviceOrientationEvent; let mal = ''; try { if (typeof D?.requestPermission == 'function' && await D.requestPermission() != 'granted') mal = 'Falta el permiso para usar el sensor.' } catch { mal = 'Falta el permiso para usar el sensor.' } if (!D) mal = 'Este equipo no tiene sensor de inclinación.';
    if (!mal && conCam) { try { const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }); if (!w.isConnected) { s.getTracks().forEach(t => t.stop()); return } cam = s; video = true } catch { mal = 'No se pudo abrir la cámara. Prueba apuntando con el canto.' } } if (mal) { $('#al-dice').textContent = mal; return }
    if (!w.isConnected) return; hay = !cam; pinta(); hay = false; addEventListener('deviceorientation', oye); setTimeout(() => { if (!w.isConnected || hay) return; apaga(); pinta(); $('#al-dice').textContent = 'Este equipo no entrega su inclinación. Escribe los ángulos si los mides con otra cosa, o escribe el alto directo.' }, 2500);
  }
  w.addEventListener('input', e => { const t = e.target as HTMLInputElement; if (t.dataset.al) { X[t.dataset.al] = t.value; cuenta() } e.stopPropagation() });
  w.addEventListener('change', e => { const t = e.target as HTMLSelectElement; if (t.id == 'al-modo') { apaga(); hay = false; modo = t.value; pinta(); $('#al-modo').focus() } e.stopPropagation() });
  w.addEventListener('click', e => {
    e.stopPropagation(); const b = (e.target as Element).closest<HTMLElement>('button'); if (!b) return; const k = b.dataset.al; if (b.id == 'al-usa') { const v = h; w.close(); if (v !== null) o.listo(v) } else if (k == 'cierra') w.close(); else if (k == 'cam' || k == 'canto') parte(k == 'cam');
    else if (k == 'base' || k == 'punta') { const a = angulo(); if (a === null) { $('#al-dice').textContent = 'Todavía no hay lectura. Espera un momento.'; return } const c = k == 'base' ? 'b' : 'a'; X[c] = f(a, 1); $<HTMLInputElement>(`#al-${c}`).value = X[c]; cuenta() }
  });
  w.onclose = () => { apaga(); w.remove() }; document.body.append(w); pinta(); w.showModal();
}
