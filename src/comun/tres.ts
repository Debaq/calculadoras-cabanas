/** Vista 3D en un canvas, sin librerías: caras planas ordenadas por fondo y cotas legibles. Común a todas las casas. */
export type V3 = [number, number, number];
/** `ni`: capa de dibujo; `enc`: adelanta la cara; `frente`: pasa atrás cuando se mira desde el fondo. */
export type Cara = { ni: number; /** capa cuando se mira desde el fondo */ tras?: number; enc?: number; frente?: boolean; /** sentido en que la pieza queda fuera de la casa: pasa atrás si mira al lado contrario de la cámara */ fuera?: [number, number]; tenue?: boolean; /** es de la casa que ya estaba, en una ampliación; 2 si es de la anterior a esa */ ant?: number } & ({ p: V3[]; col: number[]; n: number[]; dim?: boolean; fino?: boolean } | { a: V3; b: V3; col: number[]; w: number; corta?: boolean });
export interface Cota3 { a: V3; b: V3; t: string; ref?: [V3, V3][]; /** solo el texto, sin línea */ solo?: boolean }
export interface Camara { yaw: number; pitch: number }
export interface Escena {
  cen: V3; D: number; /** puntos que deben caber */ pts: V3[]; sombra: V3[]; piso: string; cot: Cota3[]; margen: [number, number];
  luz?: [number, number]; borde?: string; bordeFino?: string; grueso?: number; velo?: number[]; radio?: number; redondo?: boolean; /** hacia dónde está la luz */ li?: V3;
}
export function pinta(cv: HTMLCanvasElement, caras: Cara[], cam: Camara, e: Escena) {
  const r = cv.getBoundingClientRect(); if (!r.width) return;
  const dpr = Math.min(2, window.devicePixelRatio || 1), an = Math.floor(r.width * dpr), al = Math.floor(r.height * dpr); if (cv.width != an || cv.height != al) { cv.width = an; cv.height = al } // cambiar el tamaño obliga a rehacer el lienzo
  const c = cv.getContext('2d')!, cy = Math.cos(cam.yaw), sy = Math.sin(cam.yaw), cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch), [x0, y0, zc] = e.cen, D = e.D;
  const proy = (p: V3): V3 => { const x = p[0] - x0, y = p[1] - y0, z = p[2] - zc, a = x * cy - y * sy, b = x * sy + y * cy, q = b * cp - z * sp, k = D / (D + q); return [a * k, (z * cp + b * sp) * k, q] };
  const pq = [...e.pts, ...e.cot.flatMap(q => [q.a, q.b])].map(proy), lim = (i: number) => [Math.min(...pq.map(q => q[i])), Math.max(...pq.map(q => q[i]))], [ax, bx] = lim(0), [ay, by] = lim(1), mg = e.margen;
  const k = Math.min((r.width - 2 * mg[0]) / (bx - ax), (r.height - 2 * mg[1]) / (by - ay)), ox = r.width / 2 - (ax + bx) / 2 * k, oy = r.height / 2 + (ay + by) / 2 * k;
  c.setTransform(dpr, 0, 0, dpr, 0, 0); c.lineJoin = 'miter'; c.lineCap = 'butt'; c.setLineDash([]); c.clearRect(0, 0, r.width, r.height);
  const pt = (q: V3): [number, number] => [ox + q[0] * k, oy - q[1] * k], traza = (q: V3[]) => { c.beginPath(); q.forEach((a, i) => i ? c.lineTo(...pt(a)) : c.moveTo(...pt(a))) };
  c.fillStyle = e.piso; traza(e.sombra.map(proy)); c.fill();
  const li = e.li ?? [-.45, -.62, .64], [l0, l1] = e.luz ?? [.72, .34], borde = e.borde ?? 'rgba(20,48,43,.38)', fino = e.bordeFino ?? 'rgba(20,48,43,.2)', velo = e.velo ?? [214, 223, 219], atras = cy < 0, out: { f: Cara; q: V3[]; z: number; ni: number }[] = [];
  for (const f of caras) {
    const q = 'p' in f ? f.p.map(proy) : [proy(f.a), proy(f.b)];
    if ('p' in f) { let ar = 0; for (let i = 0; i < q.length; i++) { const a = q[i], b = q[(i + 1) % q.length]; ar += a[0] * b[1] - b[0] * a[1] } if (ar <= 0) continue }
    out.push({ f, q, z: q.reduce((s, a) => s + a[2], 0) / q.length - (f.enc || 0) * .6, ni: f.tras !== undefined && atras ? f.tras : f.frente && atras ? 1.5 : f.fuera && f.fuera[0] * sy + f.fuera[1] * cy > 0 ? .65 : f.ni });
  }
  out.sort((a, b) => a.ni - b.ni || b.z - a.z); if (e.redondo) c.lineJoin = 'round';
  for (const { f, q, z } of out) {
    if ('p' in f) { const cl = f.dim ? f.col.map((v, i) => v * .35 + velo[i] * .65) : f.col, l = l0 + l1 * Math.max(-.6, f.n[0] * li[0] + f.n[1] * li[1] + f.n[2] * li[2]); c.fillStyle = `rgb(${cl.map(v => Math.min(255, v * l) | 0)})`; c.strokeStyle = f.dim || f.fino ? fino : borde; c.lineWidth = e.grueso ?? .6; traza(q); c.closePath(); c.fill(); c.stroke() }
    else { const le = Math.max(0, Math.min(.68, .34 + z / (e.radio ?? 5) * .4)) + (f.tenue ? .2 : 0); c.strokeStyle = `rgb(${f.col.map(v => v + (228 - v) * Math.min(.8, le) | 0)})`; c.lineWidth = Math.max(1.6, f.w * k); c.lineCap = 'round'; c.setLineDash(f.corta ? [5, 5] : []); traza(q); c.stroke(); c.setLineDash([]) }
  }
  const azul = '#1b57c4', puestas: number[][] = [], P2 = (p: V3) => pt(proy(p)), L2 = (a: number[], b: number[], w: number, da: number[] = []) => { c.setLineDash(da); c.lineWidth = w; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke() };
  c.strokeStyle = azul; c.lineCap = 'butt';
  e.cot.forEach(q => { if (q.solo) return; const a = P2(q.a), b = P2(q.b); (q.ref || []).forEach(([m, n]) => L2(P2(m), P2(n), .8, [3, 3])); L2(a, b, 1.5); const an = Math.atan2(b[1] - a[1], b[0] - a[0]) + Math.PI / 4, dx = Math.cos(an) * 5, dy = Math.sin(an) * 5; for (const x of [a, b]) L2([x[0] - dx, x[1] - dy], [x[0] + dx, x[1] + dy], 2) });
  c.setLineDash([]); c.font = '700 12.5px system-ui,-apple-system,Roboto,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
  e.cot.forEach(q => {
    const a = P2(q.a), b = P2(q.b); if (!q.solo && Math.hypot(a[0] - b[0], a[1] - b[1]) < 14) return; const w = c.measureText(q.t).width / 2 + 3;
    for (const t of q.solo ? [0, -16, 16, -32, 32, -48] : [.5, .35, .65, .22, .78]) { // busca un lugar libre a lo largo de la cota
      const x = Math.max(w, Math.min(r.width - w, a[0] + (b[0] - a[0]) * t)), y = Math.max(8, Math.min(r.height - 8, q.solo ? a[1] + t : a[1] + (b[1] - a[1]) * t));
      if (puestas.some(o => Math.abs(o[0] - x) < o[2] + w && Math.abs(o[1] - y) < 15)) continue;
      puestas.push([x, y, w]); c.strokeStyle = '#fff'; c.lineWidth = 5; c.strokeText(q.t, x, y); c.fillStyle = azul; c.fillText(q.t, x, y); break;
    }
  });
}
/** Girar con el dedo o el mouse. La inclinación solo cambia con mouse, para no estorbar el desplazamiento de la página. */
export function girable(cv: HTMLCanvasElement, cam: Camara, max: number, otra: () => void) {
  let a: number[] | null = null, pide = false;
  cv.addEventListener('pointerdown', e => { a = [e.clientX, e.clientY, cam.yaw, cam.pitch]; cv.setPointerCapture(e.pointerId) });
  cv.addEventListener('pointermove', e => { if (!a) return; cam.yaw = a[2] + (e.clientX - a[0]) * .01; if (e.pointerType == 'mouse') cam.pitch = Math.max(.03, Math.min(max, a[3] + (e.clientY - a[1]) * .008)); if (!pide) { pide = true; requestAnimationFrame(() => { pide = false; otra() }) } });
  for (const t of ['pointerup', 'pointercancel']) cv.addEventListener(t, () => a = null);
  cv.tabIndex = 0; cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', `${(cv.getAttribute('aria-label') ?? 'Vista en tres dimensiones.').replace(/ Desliza.*/, '')} Desliza o usa las flechas para girarla.`);
  cv.addEventListener('keydown', e => { const y = { ArrowLeft: -.12, ArrowRight: .12 }[e.key] ?? 0, p = { ArrowUp: .08, ArrowDown: -.08 }[e.key] ?? 0; if (!y && !p) return; e.preventDefault(); cam.yaw += y; cam.pitch = Math.max(.03, Math.min(max, cam.pitch + p)); otra() });
}
