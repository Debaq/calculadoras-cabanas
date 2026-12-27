/** Reparte piezas rectangulares en planchas, con cortes derechos de lado a lado. Sin DOM. */
export interface Rec { nom: string; a: number; b: number }
export interface Puesta { nom: string; x: number; y: number; w: number; h: number }
export interface Hoja { ps: Puesta[]; uso: number }
export const PL: [number, number] = [2.44, 1.22], K = .004;
/** Por franjas a lo largo de la plancha: cada franja toma el alto de su primera pieza. Prueba cuatro órdenes y deja el que gasta menos. `null` si una pieza no cabe. */
export function planchas(l: Rec[], [A, B] = PL): Hoja[] | null {
  const cabe = (w: number, h: number) => w <= A + 1e-6 && h <= B + 1e-6; if (l.some(r => !cabe(r.a, r.b) && !cabe(r.b, r.a))) return null; let mejor: Hoja[] | null = null, nota = Infinity;
  for (const tumba of [true, false]) for (const area of [false, true]) {
    const q = l.map(r => { const g = Math.max(r.a, r.b), c = Math.min(r.a, r.b); let [w, h] = tumba ? [g, c] : [c, g]; if (!cabe(w, h)) [w, h] = [h, w]; return { nom: r.nom, w, h } }).sort((x, y) => area ? y.w * y.h - x.w * x.h : y.h - x.h || y.w - x.w);
    const H: { fr: { y: number; h: number; x: number }[]; y: number; ps: Puesta[] }[] = [];
    for (const p of q) {
      let ok = false; busca: for (const o of H) { for (const [w, h] of [[p.w, p.h], [p.h, p.w]]) { const f = o.fr.find(f => h <= f.h + 1e-6 && f.x + w <= A + 1e-6); if (f) { o.ps.push({ nom: p.nom, x: f.x, y: f.y, w, h }); f.x += w + K; ok = true; break busca } } if (o.y + p.h <= B + 1e-6) { o.fr.push({ y: o.y, h: p.h, x: p.w + K }); o.ps.push({ ...p, x: 0, y: o.y }); o.y += p.h + K; ok = true; break } }
      if (!ok) H.push({ fr: [{ y: 0, h: p.h, x: p.w + K }], y: p.h + K, ps: [{ ...p, x: 0, y: 0 }] });
    }
    const r = H.map(o => ({ ps: o.ps, uso: o.ps.reduce((s, p) => s + p.w * p.h, 0) / A / B })), n = H.length + 1 - Math.min(...r.map(o => o.uso)) * .5; if (n < nota) { nota = n; mejor = r }
  }
  return l.length ? mejor : [];
}
