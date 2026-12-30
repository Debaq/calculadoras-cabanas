/** Editor de lo que hay en el terreno: cauces, rocas, árboles, cascadas y alturas medidas. El estado es de `ui.ts`. */
import L from 'leaflet';
import { $, esc, f, fp, num, toast } from '../comun/util';
import { Malla, P, aLocal, aMapa, altura, dist } from './calculo';
import { Cosa, MAXK, MAXN, MAXP, Nivel, PARTE, TIPO, Tipo, banda, camina, fuerza, largo, nuevo, planta, rumboAgua } from './cosas';
import { Cota, renumera } from './exacto';
import { mideAlto } from './alto';
export interface CtxE { S(): { lat: number; lon: number; des: P[]; listo: boolean; malla: Malla | null; crudo: Malla | null; cosas: Cosa[]; niv: Nivel[]; cotas: Cota[] }; mapa: L.Map; etapa(): string; bajando(): boolean; midiendo(): boolean; /** `rel`: cambió el relieve o lo que da sombra */ cambia(rel?: boolean): void; exacto(a: string, modo: string): void; para(): void; arbol(): void }
const COL: Record<Tipo, string> = { agua: '#3f9be0', roca: '#8d9096', arbol: '#2f8f4a', caida: '#bfe6ff' }, SIG: Record<Tipo, string> = { agua: '≈', roca: '◆', arbol: '♣', caida: '⇊' }, OTRO: Record<Tipo, string> = { agua: 'Otro cauce', roca: 'Otra roca', arbol: 'Otro árbol', caida: 'Otra cascada' };
export function crea(C: CtxE) {
  const g = L.layerGroup().addTo(C.mapa), gt = L.layerGroup().addTo(C.mapa); let sel = -1, pt = -1, dib = false, pone: Tipo | 'niv' | '' = '', /** medidas que hereda el siguiente */ molde: Cosa | undefined, cam: { id: number; l: [P, number][]; o: { lat: number; lon: number }; luz: any } | null = null;
  const ll = (p: P) => aMapa(C.S(), p) as L.LatLngTuple, xy = (e: L.LatLng): P => aLocal(C.S(), e.lat, e.lng), aqui = () => C.etapa() == 'objetos', ed = () => C.S().cosas[sel];
  const pin = (cl: string, t: string) => L.divIcon({ className: '', html: `<div class="pin eq ${cl}" style="height:26px">${t}</div>`, iconSize: undefined, iconAnchor: [13, 13] });
  /* ---- mapa ---- */
  function dibuja() {
    g.clearLayers(); gt.clearLayers(); const s = C.S(), on = aqui() && !C.midiendo(), lib = !dib && !pone;
    s.cosas.forEach((c, i) => {
      const ya = on && i == sel, est = { color: ya ? '#ffd35c' : c.t == 'agua' ? '#4fb3ff' : '#fff', weight: c.t == 'agua' ? 4 : ya ? 3 : 1.5, fillColor: COL[c.t], fillOpacity: .75, interactive: false };
      // se elige tocando el objeto entero, no solo su nombre; el trazo invisible da el ancho de un dedo
      const toque = (l: L.Path) => l.addTo(g).on('click', () => { if (i != sel) elige(i) }), hit = { opacity: 0, fillOpacity: 0, weight: 30, bubblingMouseEvents: false };
      if (c.t == 'agua') {
        const pol = c.p.length > 1 ? L.polygon(banda(c.p, c.w).map(ll), est).addTo(g) : null; if (on && lib && c.p.length > 1) toque(L.polyline(c.p.map(ll), hit)); if (!ya) { if (on && c.p.length) L.marker(ll(c.p[c.p.length >> 1]), { icon: pin('agua', `${SIG.agua} ${esc(c.n)}`), keyboard: false, interactive: lib }).addTo(g).on('click', () => elige(i)); return }
        const nudo = (p: P, cl: string) => L.marker(ll(p), { icon: L.divIcon({ className: '', html: `<div class="agarra"><div class="pin ${cl}"></div></div>`, iconSize: [36, 36], iconAnchor: [18, 18] }), draggable: !dib, interactive: !dib, keyboard: false }).addTo(g), px = (p: P) => C.mapa.latLngToContainerPoint(ll(p));
        if (!dib && c.p.length < MAXP) c.p.slice(1).forEach((b, j) => { const a = c.p[j]; if (px(a).distanceTo(px(b)) < 64) return; const m = nudo([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], 'entre'), mete = () => { c.p.splice(j + 1, 0, xy(m.getLatLng())); c.w.splice(j + 1, 0, (c.w[j] + c.w[j + 1]) / 2); pt = j + 1; C.cambia(true) }; m.on('click', mete); m.on('drag', () => pol?.setLatLngs(banda([...c.p.slice(0, j + 1), xy(m.getLatLng()), ...c.p.slice(j + 1)], [...c.w.slice(0, j + 1), (c.w[j] + c.w[j + 1]) / 2, ...c.w.slice(j + 1)]).map(ll))); m.on('dragend', mete) });
        c.p.forEach((p, j) => { const m = nudo(p, `nudo${j == pt ? ' ya' : ''}`); m.on('click', () => { pt = j == pt ? -1 : j; C.cambia() }); m.on('drag', () => pol?.setLatLngs(banda(c.p.map((q, k) => k == j ? xy(m.getLatLng()) : q), c.w).map(ll))); m.on('dragend', () => { c.p[j] = xy(m.getLatLng()); pt = j; C.cambia(true) }) }); return;
      }
      if (c.t != 'caida') { L.polygon(planta(c).map(ll), est).addTo(g); if (on && lib) toque(L.polygon(planta(c).map(ll), { ...hit, weight: 8 })) } if (!on) return; const m = L.marker(ll(c.p[0]), { icon: pin(c.t, `${SIG[c.t]} ${esc(c.n)}`), draggable: lib && ya, interactive: lib, keyboard: false, zIndexOffset: ya ? 50 : 0 }).addTo(g); m.on('click', () => { if (!ya) elige(i) }); m.on('dragend', () => { c.p[0] = xy(m.getLatLng()); C.cambia(true) });
    });
    if (on) s.niv.forEach((x, i) => { const m = L.marker(ll(x.p), { icon: pin('niv', i ? `${i + 1}: ${x.z > 0 ? '+' : ''}${f(x.z, 1)}` : '1: 0'), draggable: lib, interactive: lib, keyboard: false }).addTo(g); m.on('dragend', () => { x.p = xy(m.getLatLng()); C.cambia(true) }) }); traza();
  }
  function traza() { gt.clearLayers(); if (cam?.l.length) L.polyline(cam.l.map(x => ll(x[0])), { color: '#ffd35c', weight: 3, dashArray: '4 5', interactive: false }).addTo(gt) }
  C.mapa.on('click', e => {
    if (!aqui() || C.midiendo() || !C.S().listo) return; const p = xy(e.latlng), c = ed(); if (dib && c?.t == 'agua') { if (c.p.length >= MAXP) { toast(`Caben hasta ${MAXP} puntos`); return } c.p.push(p); c.w.push(c.w[c.w.length - 1] ?? c.an); C.cambia(true); return }
    if (pone == 'niv') { ponNivel(p); return } if (!pone) { if (c && !cam) { termina(); sel = pt = -1; C.cambia() } return } const t = pone; pone = ''; agrega(t, p);
  });
  C.mapa.on('zoomend', () => { if (aqui() && !dib && !cam && ed()?.t == 'agua') dibuja() });
  const ponNivel = (p: P) => { const s = C.S(); if (s.niv.length >= MAXN) { toast(`Caben hasta ${MAXN} puntos`); return } const m = s.crudo ?? s.malla; s.niv.push({ p, z: s.niv.length && m ? +(altura(m, p) - altura(m, s.niv[0].p)).toFixed(2) : 0 }); pone = ''; C.cambia(true); toast(s.niv.length == 1 ? 'Punto 1: los demás se miden desde aquí' : 'Punto puesto con la altura del mapa. Corrígela') };
  function agrega(t: Tipo, p?: P) {
    const s = C.S(); if (s.cosas.length >= MAXK) { toast(`Caben hasta ${MAXK}`); return } s.cosas.push({ t, n: nuevo(t, s.cosas), p: p ? [p] : [], w: [], ...PARTE[t], ...(molde?.t == t ? { an: molde.an, la: molde.la, al: molde.al } : {}), az: t == 'caida' && p ? Math.round(rumboAgua(s.cosas, p) ?? 0) : 0 }); sel = s.cosas.length - 1; pt = -1; dib = t == 'agua'; if (t == 'arbol') C.arbol(); C.cambia(true); if (t != 'agua') toast('Puesto. Escribe sus medidas');
  }
  function elige(i: number) { const x = C.S().cosas[i], era = sel == i; if (!era) termina(); sel = era ? -1 : C.S().cosas.indexOf(x); pt = -1; dib = false; C.cambia() }
  /** Un cauce de un solo punto no dice nada: se quita al cerrar. */
  function termina() { dib = false; paraGps(); const s = C.S(); for (let i = s.cosas.length - 1; i >= 0; i--) if (s.cosas[i].t == 'agua' && s.cosas[i].p.length < 2) quita(i) }
  function quita(i: number) { const s = C.S(); s.cosas.splice(i, 1); s.cotas = renumera(s.cotas, 'k', i, -1); if (sel == i) sel = -1; else if (sel > i) sel-- }
  /* ---- GPS caminando ---- */
  function paraGps() { if (!cam) return; navigator.geolocation.clearWatch(cam.id); cam.luz?.release?.().catch(() => {}); cam = null; traza() }
  const camT = () => { if (!cam) return ''; const b = cam.l.filter(x => x[1] <= 15), u = cam.l[cam.l.length - 1]; return !u ? 'Buscando satélites…' : `${fp(largo(camina(cam.l)))} m recorridos, ${b.length} ${b.length == 1 ? 'lectura buena' : 'lecturas buenas'}. Error de ahora: ${f(u[1], 0)} m.${u[1] > 15 ? ' Es mucho: sal a cielo abierto.' : ''}` };
  function anda() {
    if (!navigator.geolocation) { toast('Este equipo no tiene GPS'); return } const { lat, lon } = C.S(), yo = cam = { id: 0, l: [], o: { lat, lon }, luz: null }; dib = false;
    yo.id = navigator.geolocation.watchPosition(p => { if (cam != yo) return; yo.l.push([aLocal(yo.o, p.coords.latitude, p.coords.longitude), p.coords.accuracy] as never); if (yo.l.length > 5000) yo.l.shift(); const o = $('#kgps'); if (o) o.textContent = camT(); traza() }, e => { if (cam != yo || e.code != 1) return; paraGps(); toast('Falta el permiso para usar el GPS'); C.cambia() }, { enableHighAccuracy: true, maximumAge: 0, timeout: 30000 });
    // con la pantalla apagada el navegador deja de leer el GPS
    (navigator as any).wakeLock?.request('screen').then((x: any) => { if (cam == yo) (yo as any).luz = x; else x.release() }, () => {}); C.cambia();
  }
  /* ---- formularios ---- */
  const caja = (k: string, t: string, v: number, d = 2) => `<div class="campo"><label for="k-${k}">${t}</label><input id="k-${k}" type="number" inputmode="decimal" step="any" data-k="${k}" value="${+v.toFixed(d)}"></div>`, bot = (k: string, t: string, cl = '') => `<button type="button" class="boton ${cl}" data-ka="${k}">${t}</button>`;
  const dice = (c: Cosa) => c.t == 'agua' ? c.p.length < 2 ? 'Sin dibujar' : `${fp(largo(c.p))} m de largo, ${Math.min(...c.w) == Math.max(...c.w) ? f(c.w[0], 1) : `de ${f(Math.min(...c.w), 1)} a ${f(Math.max(...c.w), 1)}`} m de ancho` : c.t == 'roca' ? `${f(c.la, 1)} × ${f(c.an, 1)} m, ${f(c.al, 1)} m de alto` : c.t == 'arbol' ? `${f(c.al, 1)} m de alto, copa de ${f(c.an, 1)} m` : `${f(c.al, 1)} m de caída, ${f(c.an, 1)} m de ancho`;
  const haz = (t: string, b: string, x = '') => `<p class="haz" role="status">${t}</p>${x}<div class="botones">${b}</div>`;
  function form(c: Cosa) {
    const nom = `<div class="campo"><label for="k-n">Nombre</label><input id="k-n" type="text" maxlength="40" data-k="n" value="${esc(c.n)}"></div>`, donde = `<div class="botones">${bot('gps', 'Poner donde estoy, con GPS')}${bot('exacto', 'Posición exacta')}</div>`, medir = `<div class="botones">${bot('alto', 'Medir el alto con el celular')}</div>`, fin = `<div class="botones fin">${bot('listo', 'Listo', 'fuerte')}<button type="button" class="boton" data-kn="${c.t}" data-otra>${OTRO[c.t]}</button>${bot('borra', 'Quitar')}</div>`;
    if (cam) return haz('Camina por el centro del cauce, o por una orilla si no puedes. No apagues la pantalla.', bot('usa', 'Terminar el recorrido', 'fuerte') + bot('nogps', 'Cancelar'), `<p id="kgps" role="status">${camT()}</p>`);
    if (dib) return haz(c.p.length ? `Sigue tocando el mapa, aguas abajo. ${c.p.length == 1 ? 'Llevas 1 punto' : `Llevas ${c.p.length} puntos, ${fp(largo(c.p))} m`}.` : 'Toca el mapa donde empieza el agua, arriba. Después toca cada curva, bajando.', c.p.length ? `${c.p.length > 1 ? bot('dibuja', 'Terminar', 'fuerte') : ''}${bot('menos', 'Quitar el último')}` : `${bot('anda', 'Mejor lo camino con GPS')}${bot('borra', 'Cancelar')}`);
    if (c.t == 'agua') return `${caja('w', pt < 0 ? 'Ancho parejo (m)' : `Ancho en el punto ${pt + 1} (m)`, pt < 0 ? c.w[0] : c.w[pt], 2)}${pt < 0 ? '<p class="nota">Arrastra un punto para moverlo o tócalo para darle otro ancho. Con los puntos blancos agregas una curva.</p>' : `<div class="botones">${bot('todo', 'Ancho de todo el cauce')}${c.p.length > 2 ? bot('sinpt', 'Quitar este punto') : ''}</div>`}<div class="botones">${bot('dibuja', 'Seguir dibujando')}${bot('anda', 'Rehacer con GPS')}</div>${nom}${fin}`;
    if (c.t == 'roca') return `${caja('la', 'Largo (m)', c.la)}${caja('an', 'Ancho (m)', c.an)}${caja('al', 'Alto (m)', c.al)}${medir}${caja('az', 'Rumbo del lado largo (°)', c.az)}${nom}${donde}<p class="nota">Cuenta como un bloque con las caras a plomo. Arrástrala en el mapa para moverla.</p>${fin}`;
    if (c.t == 'arbol') return `${caja('al', 'Alto (m)', c.al)}${medir}${caja('an', 'Ancho de la copa (m)', c.an)}${nom}${donde}<p class="nota">Su sombra se cuenta tupida todo el año, también si pierde las hojas.</p>${fin}`;
    return `${caja('al', 'Caída (m)', c.al)}${medir}${caja('an', 'Ancho (m)', c.an)}${caja('az', 'Rumbo del agua (°)', c.az)}${nom}${donde}<p class="nota">Por cada 10 L/s que desvíes daría unos ${fp(fuerza(c.al))} W, si aprovechas la mitad de la energía. El caudal se mide en el estero, en verano.</p>${fin}`;
  }
  const nivHTML = (s: ReturnType<CtxE['S']>, m: Malla) => !s.niv.length ? '' : `<h3>Alturas medidas</h3><p class="nota">El punto 1 es el cero. Los demás dicen cuánto más arriba (+) o abajo (−) están. Lo más exacto es una manguera transparente con agua.</p><div class="grupo">${s.niv.map((x, i) => `<div class="eqf niv"><b>Punto ${i + 1}<small>${i ? `a ${f(dist(x.p, s.niv[0].p), 1)} m del 1. El mapa dice ${f(altura(m, x.p) - altura(m, s.niv[0].p), 1)} m` : 'Referencia'}</small></b>${i ? `<input id="h-${i}" type="number" inputmode="text" step="any" data-h="${i}" value="${+x.z.toFixed(2)}" aria-label="Altura del punto ${i + 1} en metros">` : '<span>0</span>'}<span class="nb">${i ? `<button type="button" class="boton" data-hm="${i}">Medir</button>` : ''}<button type="button" class="boton" data-hg="${i}" aria-label="Posición exacta o GPS del punto ${i + 1}">Ubicar</button><button type="button" class="boton" data-hx="${i}" aria-label="Quitar el punto ${i + 1}">×</button></span></div>`).join('')}</div>${s.niv.length == 1 ? '<p>Agrega otro punto de altura para corregir el relieve.</p>' : ''}`;
  let era = '';
  function pinta() {
    document.body.classList.toggle('andando', !!cam);
    const s = C.S(), z = $('#cosc'); if (!aqui()) { z.innerHTML = ''; dibuja(); return } if (!s.listo || !s.malla) { z.innerHTML = C.bajando() ? '<p>Bajando las alturas del terreno…</p>' : s.listo ? '<p>Faltan las alturas del mapa. Necesitas internet solo esta vez.</p><div class="botones"><button type="button" class="boton fuerte" data-a="alturas">Bajar alturas</button></div>' : '<p>Para poner alturas y objetos falta el deslinde.</p><div class="botones"><button type="button" class="boton fuerte" data-t="medidas">Dibujar el deslinde</button></div>'; dibuja(); return }
    if (sel >= s.cosas.length) sel = -1; const c = ed(), foco = document.activeElement?.id, va = `${pone}|${sel}|${dib}|${!!cam}`;
    z.innerHTML = c ? `<div class="kform">${dib || cam ? '' : `<h3>${esc(c.n)}<small>${dice(c)}</small></h3>`}${form(c)}</div>`
      : pone ? haz(pone == 'niv' ? s.niv.length ? 'Toca el mapa donde mediste la altura.' : 'Toca el mapa en el punto que será el cero, por ejemplo donde irá la casa.' : `Toca el mapa donde está ${pone == 'arbol' ? 'el tronco del árbol' : pone == 'roca' ? 'el centro de la roca' : 'la cascada'}.`, bot('aqui', 'Estoy ahí: usar GPS') + bot('nada', 'Cancelar'))
      : `<p>${s.cosas.length ? 'Toca algo en el mapa para editarlo, o agrega otro.' : '¿Qué hay en tu terreno? Agrega solo lo que tengas.'}</p><div class="pone"><button type="button" class="boton" data-ka="niv"><i>↕</i>Altura</button>${(Object.keys(TIPO) as Tipo[]).map(t => `<button type="button" class="boton" data-kn="${t}"><i>${SIG[t]}</i>${TIPO[t]}</button>`).join('')}</div>${s.cosas.length ? `<div class="grupo">${s.cosas.map((x, i) => `<div class="eqf"><b>${esc(x.n)}<small>${dice(x)}</small></b><button type="button" class="boton" data-ks="${i}" aria-label="Editar ${esc(x.n)}">Editar</button></div>`).join('')}</div>` : ''}${nivHTML(s, s.crudo ?? s.malla)}`;
    if (va != era) { era = va; (z.closest('.hoja') as HTMLElement).scrollTop = 0 } if (foco && /^(k|h)-/.test(foco)) document.getElementById(foco)?.focus({ preventScroll: true }); dibuja();
  }
  /* ---- acciones ---- */
  document.addEventListener('click', e => {
    const b = (e.target as Element).closest<HTMLElement>('button'); if (!b) return; const d = b.dataset, s = C.S(), c = ed(); if (b.id == 'medir') { dib = false; pone = ''; return }
    if (d.ks) { const i = +d.ks; if (i == sel) { termina(); sel = -1; C.cambia() } else elige(i) } else if (d.kn) { C.para(); const t = d.kn as Tipo; molde = d.otra === undefined ? undefined : c; termina(); sel = pt = -1; if (t == 'agua') agrega(t); else { pone = pone == t ? '' : t; C.cambia() } }
    else if (d.hx) { const i = +d.hx; s.niv.splice(i, 1); s.cotas = renumera(s.cotas, 'h', i, -1); const z = s.niv[0]?.z ?? 0; s.niv.forEach(x => { x.z -= z }); C.cambia(true) } else if (d.hg) C.exacto(`h${d.hg}`, 'gps'); else if (d.hm) { const i = +d.hm; mideAlto({ t: `Altura del punto ${i + 1}`, suelo: true, d: dist(s.niv[i].p, s.niv[0].p), listo: h => { const x = C.S().niv[i]; if (x) { x.z = +h.toFixed(2); C.cambia(true) } } }) }
    else if (d.ka == 'niv') { C.para(); termina(); sel = -1; pone = pone == 'niv' ? '' : 'niv'; C.cambia() } else if (d.ka == 'nada') { pone = ''; C.cambia() }
    else if (d.ka == 'aqui' && pone) { const t = pone, p = xy(C.mapa.getCenter()); pone = ''; const n = s.niv.length; if (t == 'niv') { ponNivel(p); if (s.niv.length > n) C.exacto(`h${n}`, 'gps') } else { const k = s.cosas.length; agrega(t, p); if (s.cosas.length > k) C.exacto(`k${k}`, 'gps') } }
    else if (d.ka && c) {
      if (d.ka == 'listo') { termina(); sel = -1; C.cambia(true) } else if (d.ka == 'borra') { paraGps(); dib = false; quita(sel); sel = -1; C.cambia(true); toast('Quitado. Puedes deshacerlo con ↶') } else if (d.ka == 'dibuja') { dib = !dib; pt = -1; C.para(); C.cambia() } else if (d.ka == 'menos') { c.p.pop(); c.w.pop(); C.cambia(true) } else if (d.ka == 'anda') anda(); else if (d.ka == 'nogps') { paraGps(); C.cambia() }
      else if (d.ka == 'usa') { const p = camina(cam?.l ?? []).slice(0, MAXP); if (p.length < 2) { toast('Todavía no hay un recorrido. Camina un poco más'); return } paraGps(); const w = c.w[0] ?? c.an; c.p = p; c.w = p.map(() => w); pt = -1; C.cambia(true); toast(`Cauce de ${fp(largo(p))} m`) }
      else if (d.ka == 'todo') { pt = -1; C.cambia() } else if (d.ka == 'sinpt') { c.p.splice(pt, 1); c.w.splice(pt, 1); pt = -1; C.cambia(true) }
      else if (d.ka == 'gps' || d.ka == 'exacto') C.exacto(`k${sel}`, d.ka == 'gps' ? 'gps' : 'coor'); else if (d.ka == 'alto') { const i = sel; mideAlto({ t: `Alto de ${c.n}`, listo: h => { const x = C.S().cosas[i]; if (x) { x.al = Math.min(120, +h.toFixed(1)); C.cambia(true) } } }) }
    }
  });
  document.addEventListener('change', e => {
    const t = e.target as HTMLInputElement, k = t.dataset.k, c = ed(), s = C.S(); if (t.dataset.h) { const x = s.niv[+t.dataset.h], v = num(t.value, [-500, 500]); if (x && v !== null) x.z = v; C.cambia(true); return } if (!k || !c) return;
    if (k == 'n') { c.n = t.value.trim().slice(0, 40) || c.n; C.cambia(); return } const v = num(t.value, k == 'az' ? [0, 360] : k == 'al' ? [0, 120] : [.1, 200]); if (v !== null) { if (k == 'w') { if (pt < 0) c.w = c.w.map(() => v); else c.w[pt] = v } else c[k as 'an' | 'la' | 'al' | 'az'] = v } C.cambia(true);
  });
  /** Al salir de la pestaña. */
  const sale = () => { pone = ''; termina(); sel = -1 };
  return { pinta, sale, dibuja, dice, ocupado: () => dib || !!pone || !!cam, /** hay algo a medias: la hoja muestra solo eso */ tarea: () => aqui() && (dib || !!pone || !!cam || sel >= 0), /** después de deshacer. Si estaba dibujando un cauce que sigue ahí, sigue dibujando */ limpia: () => { pone = ''; pt = -1; if (dib && ed()?.t == 'agua') return; dib = false; paraGps(); sel = pt = -1 } };
}
