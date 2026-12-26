/** Viga de un tramo con carga pareja: uso (1 = límite) por flexión o por deformación, lo que mande. w en kN/m, l en m, Mr en kN·m, EI en N·mm², flecha máxima l/lim. */
export const uViga = (w: number, l: number, Mr: number, EI: number, lim: number) => Math.max(w * l * l / 8 / Mr, 5 * w * (l * 1000) ** 4 / (384 * EI) / (l * 1000 / lim));
/** Sección rectangular de madera, medidas en mm y tensiones en MPa. */
export const rectangulo = (b: number, h: number, fb: number, E: number) => ({ Mr: b * h * h / 6 * fb / 1e6, EI: E * b * h ** 3 / 12 });
