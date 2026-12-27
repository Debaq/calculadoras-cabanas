// Corre todos los recorridos de navegador sobre dist: node test/recorridos.mjs [carpeta de capturas] [solo,estos]
// Necesita `npm run build` antes y Chromium en /usr/bin/chromium. El que falla se repite una vez, solo.
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync } from 'node:fs';
import { availableParallelism, tmpdir } from 'node:os';
import { join } from 'node:path';
const PU = 4391, U = `http://localhost:${PU}`, dir = process.argv[2] || mkdtempSync(join(tmpdir(), 'recorridos-')), solo = process.argv[3]?.split(','), N = Math.max(2, Math.min(8, availableParallelism() >> 1)); mkdirSync(dir, { recursive: true });
const L = [['recta'], ['muebles'], ['natural'], ['calor'], ['etapa6'], ['tengo'], ['simple', 'arbol,palafito,troncos,escaleras,muebles'], ['simple', 'cabana,tiny,yurta'], ['faena', dir, '360'], ['uniones', dir, '360'], ['huerta', dir, '360'], ['compartir', dir, '360'], ['compartir', dir, '1300'], ['calor3d'], ['gastos', dir, '360'], ['elige', dir, '360'], ['instal'], ['lateral'], ['lugar', dir, '390'], ['varias', dir, '360'], ['varias', dir, '1300'], ['interaccion'], ['comun'], ['acceso'], ['respaldo'], ['offline'], ['version', null]].filter(x => !solo || solo.includes(x[0]));
const corre = ([n, ...a]) => new Promise(fin => { const t = Date.now(), args = a[0] === null ? [`test/${n}.mjs`, dir] : [`test/${n}.mjs`, U, a[0] ?? dir, ...a.slice(1)], p = spawn(process.execPath, args, { stdio: ['ignore', 'pipe', 'pipe'] }); let s = ''; p.stdout.on('data', d => s += d); p.stderr.on('data', d => s += d); const r = setTimeout(() => p.kill('SIGKILL'), 240000); p.on('close', c => { clearTimeout(r); fin({ c, s, t: Math.round((Date.now() - t) / 1000) }) }) });
const sirve = spawn(process.execPath, ['node_modules/vite/bin/vite.js', 'preview', '--port', String(PU), '--strictPort'], { stdio: 'ignore' }); let caido = false; sirve.on('exit', () => { caido = true }); process.on('exit', () => sirve.kill());
for (let i = 0; ; i++) { if (caido || i > 60) { console.log(`No se pudo abrir ${U}. ¿Está ocupado el puerto o falta npm run build?`); process.exit(1) } try { if ((await fetch(U)).ok) break } catch { /* todavía no */ } await new Promise(r => setTimeout(r, 250)) }
const cola = [...L], malos = []; let mal = 0; const dice = (x, r, e = '') => console.log(`${r.c ? 'FALLA' : 'ok   '} ${x[0]}${typeof x[1] == 'string' && x[1] != dir ? ' ' + x[1] : x[2] ? ' ' + x[2] : ''}, ${r.t} s${e}`);
await Promise.all(Array.from({ length: N }, async () => { for (let x; x = cola.shift();) { const r = await corre(x); dice(x, r, r.c ? ', se repite' : ''); if (r.c) { malos.push(x); console.log(r.s.split('\n').filter(l => l && !/^ok/.test(l)).slice(0, 6).join('\n')) } } }));
for (const x of malos) { const r = await corre(x); dice(x, r); if (r.c) { mal++; console.log(r.s.split('\n').filter(l => !/^ok/.test(l)).slice(0, 25).join('\n')) } }
console.log(mal ? `${mal} con fallas` : `${L.length} recorridos bien`); process.exit(mal ? 1 : 0);
