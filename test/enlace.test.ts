import { expect, it } from 'vitest';
import { abreEnlace, empaca } from '../src/comun/enlace';
import { qr } from '../src/comun/qr';
import { CASAS9, K } from '../src/elige/casas';
it('ida y vuelta de todos los modelos, y cabe en un QR', async () => { for (const k of Object.keys(CASAS9) as K[]) for (const m of CASAS9[k].mods as any[]) { const S = CASAS9[k].m.completa(m.s), t = await empaca('x' + k, S); expect(await abreEnlace(t)).toEqual({ app: 'x' + k, S: JSON.parse(JSON.stringify(S)) }); expect(t.length, k + m.id).toBeLessThan(2600); expect(qr('https://ejemplo.github.io/calculadoras/cabana.html#c=' + t)).not.toBeNull() } });
it('rechaza lo que no sirve', async () => { for (const t of ['', 'abc', '<script>', 'AAAAAAAAAAAAAAAA', await empaca('x', [1])]) expect(await abreEnlace(t)).toBeNull(); expect(await abreEnlace(await empaca('x', { a: 'z'.repeat(4e5) }))).toBeNull(); expect(qr('x'.repeat(3000))).toBeNull() });
