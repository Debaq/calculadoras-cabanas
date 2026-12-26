import type { Item } from './precios';
import { f } from './util';
export const cant = (x: Item) => `${f(x.c, Number.isInteger(x.c) ? 0 : 1)} ${x.u}`;
