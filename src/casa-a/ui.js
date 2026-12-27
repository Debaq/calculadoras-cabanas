/** Casa en A: formulario, resumen y guía. */
import { CIELO, IDS_INT, INT, pares, pasosInt } from '../comun/interior';
import { notaTengo, sanaOtros } from '../comun/tengo';
import '../comun/estilo.css';
import { agregaLargo, avisosHTML, barra, calculadora, cambiaLargo, campoHTML, deLista, formulario, largosHTML, lateralHTML, muestraCampo } from '../comun/app';
import { ARR, CLAV, TSIS, ZSIS } from '../comun/lateral';
import { G as G9, SUELOS } from '../comun/suelo';
import { BAJA, MAX, T_BAJA, T_DESN, pasoLadera } from '../comun/ladera';
import { $, $$, clon, f, fp, num, red, suma } from '../comun/util';
import { M, S, ponM, ponS } from './estado.js';
import { ACERO, CLAVES, DEF, ETQ, JUEGOS, LARGOS, MODELOS, NOM, SECS, STD, TIPOS, VIGASA, comparaPilotes, completa, conJuego, corrige, desdeModelo, difiere, esA, hay, juegoDe, materiales, modelo } from './modelo.js';
import { laminas, vistaFach } from './planos.js';
import { arma3D, camara, dibuja } from './vista3d.js';

const sec=(a=SECS,b=VIGASA)=>[...a.map(k=>[k,k+' pulgadas'+(hay(S,k)?'':' (no disponible)'),'Madera']),...b.map(k=>[k,ACERO[k].n+(hay(S,k)?'':' (no disponible)'),'Acero galvanizado'])];
const FORM=[
 {t:'Tamaño de la casa',abierto:true,res:(S,M)=>`${f(S.W)} × ${f(S.L)} m, ${f(S.H)} m de alto`,c:[
  ['W','Ancho de la base',3.5,10,.1,'r'],['H','Altura hasta la cumbrera',3,9,.05,'r'],['L','Largo',3,16,.1,'r'],['_60']]},
 {t:'Qué tienes disponible',disp:true,res:S=>{const mx=a=>Math.max(0,...a.flatMap(k=>S.disp[k]||[])),t=[];if(mx(SECS))t.push(`madera hasta ${f(mx(SECS),1)} m`);if(mx(VIGASA))t.push(`acero hasta ${f(mx(VIGASA),1)} m`);const n=suma(S.stock,x=>x.n);if(n)t.push(`${n} piezas que ya tienes`);const x=t.join(', ')||'sin largos marcados';return x[0].toUpperCase()+x.slice(1)}},
 {t:'Materiales a la vista',abierto:true,res:S=>[['Techo',S.rcie],['fachadas',S.int],['tabiques',S.rtab]].filter(x=>x[1]!='tabla').map(x=>`${x[0]} de ${x[1]=='barro'?'quincha':'quila'}`).join(', ').replace(/^./,c=>c.toUpperCase())||'Tabla o plancha por dentro',c:[
  ['rcie','Techo por dentro',pares(CIELO)],['int','Fachadas por dentro',pares(INT)],['rtab','Tabiques, por las dos caras',pares(INT)],['eBarro','Espesor del barro, si usas quincha (m)',.02,.06,.005]]},
 {t:'Altillo y distribución',res:(S,M)=>M.La>0?`Altillo de ${f(M.wl)} × ${f(M.La)} m`:'Sin altillo',c:[
  ['La','Largo del altillo, se ajusta al marco más cercano (0 = sin altillo)',0,16,.1],['hl','Altura del piso del altillo',2.1,4.5,.05],['xEsc','Escalera: distancia al eje central',-2.5,2.5,.05],
  ['dist','Zona posterior',[['dorm','Baño + dormitorio'],['bodega','Baño + bodega'],['libre','Sin divisiones']]],
  ['Dz','Profundidad de la zona posterior',1.4,8,.1],['wb','Ancho del baño a nivel de piso',1.4,6,.1],['hm','Altura mínima para contar área útil',1.2,2.2,.05]]},
 {t:'Puertas y ventanas',vanos:true,res:S=>{const p=S.vanos.filter(v=>v.t=='puerta').length,q=S.vanos.length-p;return `${p} ${p==1?'puerta exterior':'puertas exteriores'}, ${q} ${q==1?'ventana':'ventanas'}`}},
 {t:'Ventanas de techo',clar:true,res:(S,M)=>S.clar.length?`${S.clar.length} ${S.clar.length==1?'ventana':'ventanas'}${M.clar.some(c=>c.cort.length)?', con pares cortados':', entre pares'}`:'Ninguna'},
 {t:'Estructura',res:(S,M)=>`${M.n} marcos de ${S.capas==2?'doble ':''}${NOM(S.secPar)} cada ${f(M.sep)} m`,c:[
  ['_mat'],
  ['std','Medida real de la madera',Object.entries(STD).map(([k,v])=>[k,v.n])],
  ['secPar','Pares (piezas inclinadas)',sec],['capas','Piezas por par',[[1,'Simple'],[2,'Doble']]],['sep','Separación máxima entre marcos',.3,1.5,.05],
  ['secPiso','Vigas de piso',sec],['secAlt','Vigas del altillo',sec],['capasAlt','Piezas por viga de altillo',[[1,'Simple'],[2,'Doble']]],['secPan','Entramado de fachadas',()=>sec(['2x4','2x6'],['A4','A6a'])],['clav','Clavos del tablero de techo',CLAV]]},
 {t:'Fundación',res:(S,M)=>`${M.npil} pilotes en ${S.nb} líneas${S.desn?`, terreno que baja ${f(S.desn)} m`:''}`,c:[
  ['desn',T_DESN,0,MAX,.05,'r'],['bajaA',T_BAJA,BAJA],
  ['tipoPil','Tipo de pilote',TIPOS],['dPil','Grosor del pilote de concreto (diámetro o lado)',.15,.6,.01],['base','Ancho de la base de apoyo',.3,1.5,.05],
  ['conc','Concreto',[['obra','Mezclado en obra'],['listo','Premezclado']]],['nb','Líneas de vigas maestras',2,7,1],['secMae','Vigas maestras (dobles)',sec],['sepPil','Separación máxima entre pilotes',1,3.5,.1],
  ['hPil','Altura sobre el terreno, en su parte más alta',.2,3,.05],['ePil','Profundidad enterrada, con la base',.3,2,.05],['arr','Tensores entre pilotes',ARR]]},
 {t:'Suelo, viento, nieve y sismo',res:S=>SUELOS[S.suelo].n+(S.qSuelo>0?`, ${f(S.qSuelo,0)} kPa según estudio`:''),c:[
  ['suelo','Tipo de suelo donde apoya',()=>Object.entries(SUELOS).map(([k,v])=>[k,v.n])],['qSuelo','Resistencia según estudio de suelo, en kPa (0 = usar la del tipo)',0,1000,5],
  ['viento','Presión del viento (kPa)',.2,3,.05],['nieve','Nieve sobre el techo (kPa)',0,8,.05],['zsis','Zona sísmica',ZSIS],['tsis','Suelo ante sismos',TSIS]]},
 {t:'Techo y terraza',res:S=>({metal:'Panel metálico',teja:'Teja asfáltica',madera:'Tejuela de madera',paja:'Paja, junquillo, totora u hojas'})[S.cub]+(S.T>0?`, terraza de ${f(S.T)} m`:''),c:[
  ['cub','Cubierta',[['metal','Panel metálico'],['teja','Teja asfáltica'],['madera','Tejuela de madera'],['paja','Paja, junquillo, totora u hojas']]],
  ['anchoPanel','Ancho útil del panel metálico',.3,1.2,.01],['af','Alero frontal',0,1.5,.05],['at','Alero posterior',0,1.5,.05],['T','Profundidad de la terraza (0 = sin terraza)',0,5,.1]]},
 {t:'Cargas y rendimientos',res:S=>`Pérdidas ${S.merma} %`,c:[
  ['merma','Pérdidas por cortes (%)',0,30,1],['rollo','Membrana: m² útiles por rollo',5,100,1],['paq','Aislamiento: m² por paquete',1,50,.1],['caja','Teja asfáltica: m² por paquete',1,10,.1],
  ['qPiso','Carga total de piso (kPa)',1,6,.1],['qAlt','Carga total de altillo (kPa)',1,6,.1],['qTecho','Viento o nieve + peso del techo (kPa)',.3,6,.1],
  ['E','Rigidez de la madera, E (MPa)',4000,16000,100],['fb','Flexión admisible (MPa)',3,25,.1]]}
];
function campo(c){
  const k=c[0];
  if(k=='_60')return `<div class="botones"><button class="boton" data-ac="60">Usar triángulo de 60°</button></div><p class="nota">Con 60° los pares miden casi lo mismo que la base y se aprovecha mejor la madera.</p>`;
  if(k=='_mat'){const j=juegoDe(S);return `<div class="campo ancho"><span>Material</span><div class="seg" id="juego">${Object.entries(JUEGOS).map(([i,x])=>`<button type="button" data-juego="${i}" aria-pressed="${i==j}">${x.n}</button>`).join('')}</div><p class="nota">Mixta: pares, altillo y paredes de acero, con piso y vigas maestras de madera. Al elegir, la app ajusta las medidas.</p></div>`}
  return campoHTML(c,S[k]);
}
function vanosHTML(){
  return `<p class="nota">La posición es la distancia del centro de la abertura al eje de la casa, vista desde el frente: negativa a la izquierda, positiva a la derecha.</p>`+S.vanos.map((v,i)=>`<div class="vano"><div class="fila"><label>Tipo<select data-v="${i}" data-p="t"><option value="puerta" ${v.t=='puerta'?'selected':''}>Puerta</option><option value="ventana" ${v.t!='puerta'?'selected':''}>Ventana</option></select></label><label>Fachada<select data-v="${i}" data-p="c"><option value="F" ${v.c=='F'?'selected':''}>Frontal</option><option value="P" ${v.c=='P'?'selected':''}>Posterior</option></select></label><button class="quitar" data-q="${i}" aria-label="Quitar abertura ${i+1}">×</button></div><div class="cuatro">${[['w','Ancho'],['h','Alto'],['z','Desde piso'],['x','Posición']].map(([p,t])=>`<label>${t}<input type="number" inputmode="${p=='x'?'text':'decimal'}" step="any" data-v="${i}" data-p="${p}" value="${v[p]}"></label>`).join('')}</div></div>`).join('')+`<div class="botones"><button class="boton" data-ac="mas">Agregar abertura</button></div>`;
}
function clarHTML(){
  return `<p class="nota">Si el ancho cabe entre dos pares, no hay que cortar estructura y la app centra la ventana en ese espacio. Con tu separación actual caben hasta <b data-libre></b> m.</p>`+S.clar.map((v,i)=>`<div class="vano"><div class="fila" style="grid-template-columns:1fr 44px"><label>Lado, visto desde el frente<select data-cl="${i}" data-p="lado"><option value="I" ${v.lado=='I'?'selected':''}>Izquierdo</option><option value="D" ${v.lado=='D'?'selected':''}>Derecho</option></select></label><button class="quitar" data-qc="${i}" aria-label="Quitar ventana de techo ${i+1}">×</button></div><div class="cuatro">${[['w','Ancho'],['h','Largo'],['z','Desde piso'],['y','Del frente']].map(([p,t])=>`<label>${t}<input type="number" inputmode="decimal" step="any" data-cl="${i}" data-p="${p}" value="${v[p]}"></label>`).join('')}</div></div>`).join('')+`<div class="botones"><button class="boton" data-ac="masclar">Agregar ventana de techo</button></div>`;
}
function modelosHTML(){
  $('#modelos').innerHTML=MODELOS.map(mo=>{const d={...DEF,...mo.s},w=d.W*4.6,h=d.H*4.6,ig=['W','H','L'].every(k=>Math.abs(d[k]-S[k])<.001)&&(d.La>0)==(S.La>0);
    return `<button data-mo="${mo.id}" aria-pressed="${ig}" title="${mo.d}"><svg viewBox="-22 -36 44 38" aria-hidden="true"><path d="M${-w/2} 0 0 ${-h} ${w/2} 0Z" fill="#e2bb74" stroke="#14302b" stroke-width="2" stroke-linejoin="round"/>${d.La?`<path d="M${-w/2*(1-d.hl/d.H)} ${-d.hl*4.6}H${w/2*(1-d.hl/d.H)}" stroke="#14302b" stroke-width="1.5"/>`:''}</svg>${mo.n}<small>${d.W.toLocaleString('es')} × ${d.L.toLocaleString('es')} m</small></button>`}).join('');
}
function pesoHTML(){
  const c=M.cg,kg=x=>fp(Math.round(x/10)*10)+' kg',L=(t,v,cl='')=>`<div class="linea ${cl}"><span>${t}</span><span>${v}</span></div>`,uso=(t,v,u)=>`<div class="uso ${u>1?'pasa':''}"><div class="cab"><span>${t}</span><span class="val">${v}</span></div><div class="riel"><i style="width:${Math.min(100,u*100)}%"></i></div></div>`;
  $('#pesores').textContent=`${f(c.total/1000,1)} t en total con uso y nieve`;
  const cp=comparaPilotes(S,M);
  $('#peso').innerHTML=c.items.map(([t,v])=>L(t,kg(v))).join('')+L('Casa vacía',kg(c.casa),'fuerte')+L(`${M.npil} pilotes con su base`,kg(c.fund))+L('Personas, muebles y uso',kg(c.uso))+(c.nieve?L('Nieve sobre el techo',kg(c.nieve)):'')+L('Todo sobre el suelo',kg(c.total),'fuerte')+
  `<h3>Apoyo de cada pilote</h3>`+L('Pilote de borde más cargado',kg(c.borde/G9))+(c.centro?L('Pilote central',kg(c.centro/G9)):'')+
  (c.u===null?'<p class="nota">Con este tipo de suelo no se puede estimar sin un estudio.</p>':uso(`Presión: ${f(c.s,0)} de ${f(c.q,0)} kPa admisibles`,f(c.u*100,0)+' %',c.u)+uso(`Hundimiento inmediato: ${f(c.as,1)} mm, límite habitual 25 mm`,f(c.as/25*100,0)+' %',c.as/25)+L('Diferencia entre borde y centro',f(c.dif,1)+' mm'))+
  L('Levantamiento por viento o sismo en el borde',c.lev>0?kg(c.lev/G9)+' por pilote':'Compensado')+
  `<h3>Comparación de pilotes</h3><p class="nota">Base mínima para que tu suelo resista, con la misma cantidad de pilotes.</p><div class="desliza"><table class="compara"><thead><tr><th></th><th>Base</th><th>Peso c/u</th><th>Concreto</th><th>Fundación</th><th>Peso contra el viento</th></tr></thead><tbody>${cp.map(x=>`<tr><td>${{madera:'Madera en concreto',concreto:'Vaciado en obra',prefab:'Prefabricado',dado:'Dado superficial'}[x.k]}${x.k==S.tipoPil?' (el tuyo)':''}</td>${x.ok?`<td>${f(x.B)} m</td><td>${fp(x.c.P.kg)} kg</td><td>${x.c.P.vConc?f(x.c.P.vConc*M.npil,1)+' m³':'No lleva'}</td><td>${f(x.c.fund/1000,1)} t</td><td>${x.c.lev>0?`Faltan ${fp(Math.ceil(x.c.lev/G9/10)*10)} kg`:'Alcanza'}</td>`:'<td colspan="5">No alcanza en este suelo</td>'}</tr>`).join('')}</tbody></table></div>
  <p class="nota">Es una estimación. Supone suelo parejo y seco y no considera el hundimiento lento de las arcillas, que puede seguir por años y ser mucho mayor. No cuenta el roce lateral del pilote. La base debe quedar bajo la capa vegetal y bajo la profundidad de helada. Antes de construir, confirma la resistencia con un estudio de suelo.</p>`;
  muestraCampo('bajaA',S.desn>0);muestraCampo('dPil',['concreto','prefab'].includes(S.tipoPil));muestraCampo('ePil',S.tipoPil!='dado');muestraCampo('conc',S.tipoPil!='dado');
}
function comparaMat(){
  if(!$('#dmat').open)return;
  const act=juegoDe(S),vs=Object.entries(JUEGOS).map(([j,x])=>{const n=j==act?S:conJuego(S,j),m=modelo(n),q=app.presupuesto(materiales(n,m),m),p=m.piezas.find(p=>p.nom=='Par'),cs=Object.values(m.compra);return{j,n:x.n,S:n,m,q,p,co:suma(cs,c=>c.bs.filter(b=>!b.own).length),so:1-suma(cs,c=>c.util)/suma(cs,c=>c.tot)}});
  const fila=(t,g)=>`<tr><td>${t}</td>${vs.map(v=>`<td>${g(v)}</td>`).join('')}</tr>`;
  $('#cmat').innerHTML=`<div class="desliza"><table class="compara"><thead><tr><th></th>${vs.map(v=>`<th>${v.n}${v.j==act?' (la tuya)':''}</th>`).join('')}</tr></thead><tbody>`+
    fila('Pares',v=>`${v.S.capas==2?'Doble ':''}${NOM(v.S.secPar)}`)+fila('Separación',v=>f(v.m.sep)+' m')+fila('Cada par',v=>v.p.tr?`${v.p.tr.length} tramos`:'Una pieza')+fila('Empalmes con refuerzo',v=>v.m.empEst)+fila('Empalmes sobre apoyo',v=>v.m.empalmes-v.m.empEst)+fila('Piezas a comprar',v=>v.co)+fila('Madera',v=>v.m.volumen?f(v.m.volumen,1)+' m³':'No lleva')+fila('Acero',v=>v.m.kgAcero?fp(v.m.kgAcero)+' kg':'No lleva')+fila('Sobrante',v=>f(v.so*100,0)+' %')+fila('Peso de la casa',v=>f(v.m.cg.casa/1000,1)+' t')+fila('Costo total',v=>v.q.total?app.din(v.q.total):'Sin precios')+fila('Precios que faltan',v=>v.q.falta)+fila('Avisos',v=>v.m.av.length)+fila('',v=>v.j==act?'':`<button class="boton" data-usa="${v.j}">Usar</button>`)+'</tbody></table></div><p class="nota">Cada opción está ajustada para pasar la misma revisión preliminar. El acero necesita uniones, arriostramiento y aislamiento propios, que debe definir el cálculo estructural.</p>';
}
const LIM={};
const LV={w:[.3,5],h:[.3,5],z:[0,8],x:[-4.5,4.5],y:[0,16]};
function dispHTML(){
  const fila=(k,t)=>largosHTML(k,t,S.disp[k]||[],LARGOS[esA(k)?'a':'m']);
  const op=(sel)=>CLAVES.map(k=>`<option value="${k}" ${k==sel?'selected':''}>${esA(k)?NOM(k)[0].toUpperCase()+NOM(k).slice(1):'Madera '+k}</option>`).join('');
  return `<p class="nota">Marca los largos que puedes conseguir, en metros. La app corta y empalma solo con esos. Si dejas una medida sin marcar, no la usa al corregir.</p><h3>Madera</h3>${['2x2',...SECS].map(k=>fila(k,k)).join('')}<h3>Acero galvanizado</h3>${Object.keys(ACERO).map(k=>fila(k,(ACERO[k].u?'U ':'C ')+ACERO[k].n)).join('')}
  <h3>Piezas que ya tienes</h3><p class="nota">Se usan primero y se descuentan de la compra.</p>${S.stock.map((x,i)=>`<div class="vano"><div class="fila" style="grid-template-columns:1fr 44px"><label>Pieza<select data-st="${i}" data-p="s">${op(x.s)}</select></label><button type="button" class="quitar" data-qs="${i}" aria-label="Quitar pieza ${i+1}">×</button></div><div class="cuatro" style="grid-template-columns:1fr 1fr"><label>Largo (m)<input type="number" inputmode="decimal" step="any" data-st="${i}" data-p="l" value="${x.l}"></label><label>Cantidad<input type="number" inputmode="numeric" step="1" data-st="${i}" data-p="n" value="${x.n}"></label></div></div>`).join('')}<div class="botones"><button type="button" class="boton" data-ac="masst">Agregar pieza que ya tengo</button></div>${S.otros.length?notaTengo({stock:[],otros:S.otros}).replace('<h3>Lo que ya tienes</h3>','<h3>Puertas, ventanas y tableros</h3>'):''}`;
}
function armaForm(){formulario(FORM,g=>g.disp?dispHTML():g.vanos?vanosHTML():g.clar?clarHTML():g.c.map(campo).join(''))}
function resumen(){
  const m=M;$('#resumen').innerHTML=[[f(m.aPiso+m.aAlt,1)+' m²','interiores, con altillo'],[f(m.aPisoUtil+m.aAltUtil,1)+' m²',`con altura de ${f(S.hm)} m o más`],[f(m.grados,1)+'°','inclinación del techo'],[f(m.Lp)+' m','largo de cada par'],[f(m.aTecho,1)+' m²','de cubierta'],m.kgAcero?[m.volumen?`${f(m.volumen,1)} m³ + ${fp(m.kgAcero)} kg`:`${fp(m.kgAcero)} kg`,m.volumen?'de madera y de acero':'de acero']:[f(m.volumen,2)+' m³','de madera estructural'],[f(m.cg.casa/1000,1)+' t','pesa la casa, sin pilotes ni uso'],[f(m.cg.N/G9/1000,1)+' t','carga máxima por pilote']].map(([a,b])=>`<div><b>${a}</b><span>${b}</span></div>`).join('');
  $('#avisos').innerHTML=avisosHTML(m.av);
  $('#zcorrige').hidden=!m.av.length;modelosHTML();$$('[data-libre]').forEach(e=>e.textContent=f(Math.floor(m.libre*100+1e-6)/100));
  $$('[data-res]').forEach(e=>e.textContent=FORM[e.dataset.res].res(S,m));
  const mal=m.rev.filter(r=>r.u>1).length;$('#revres').textContent=mal?`${mal} por ajustar`:'Dentro de los límites orientativos';
  lateralHTML(m.lat);$('#revision').innerHTML=m.rev.map(r=>barra(`${r.nom}, luz ${f(r.l)} m`,`${f(r.u*100,0)} %`,r.u)).join('')+`<p class="nota">Compara flexión y deformación con cargas uniformes sobre un tramo simple. La madera debe ser de grado estructural: gran parte del pino cepillado de tienda se vende como no estructural. En acero supone que el tablero sujeta los perfiles y no revisa pandeo ni aplastamiento en apoyos. No revisa uniones ni compresión. El empuje de costado está en «Viento y sismo». ${mal?'</p><div class="botones"><button class="boton fuerte" data-corrige>Corregir por mí</button></div><p class="nota">':''}Antes de construir, un profesional debe calcular la estructura según la norma local.</p>`;
}
function guia(Mat){
  const m=M,diag=Math.hypot(S.W,m.Lpl),kg=2*m.Lp*S.capas*m.kgm(S.secPar)+m.anchoExt(m.zt)*m.kgm(m.sTir)+(m.La?m.anchoExt(m.zbAlt)*S.capasAlt*m.kgm(S.secAlt):0),pPar=m.piezas.find(p=>p.nom=='Par'),ac=esA(S.secPar);
  const g=[
  {n:1,t:'Trazado y pilotes',p:[`Marca un rectángulo de ${f(S.W)} × ${f(m.Lpl)} m con estacas y cordel.`,`Comprueba la escuadra: las dos diagonales deben medir ${f(diag)} m.`,`Marca ${S.nb} líneas de ${m.npl} pilotes, cada ${f(m.luzPil)} m.`,...({madera:[`Excava hoyos de ${f(S.base)} m de diámetro y ${f(S.ePil)} m de profundidad.`,'Coloca los pilotes a plomo y vierte el concreto alrededor.'],concreto:[`Excava a ${f(S.ePil)} m y compacta el fondo.`,`Vacía las bases de ${f(S.base)} × ${f(S.base)} m con su parrilla y las barras verticales esperando.`,'Coloca los tubos de molde a plomo, con la armadura dentro, rellena y vibra el concreto.'],prefab:[`Excava a ${f(S.ePil)} m, compacta el fondo y vacía las bases de ${f(S.base)} × ${f(S.base)} m.`,`Asienta los pilotes prefabricados a plomo sobre la base. Cada uno pesa cerca de ${fp(m.cg.P.kgPieza)} kg.`,'Rellena alrededor en capas de 15 cm bien compactadas.'],dado:['Retira toda la capa vegetal y compacta el suelo firme.','Extiende y compacta 10 cm de grava bajo cada dado.',`Asienta y nivela los dados. Cada uno pesa cerca de ${fp(m.cg.P.kgPieza)} kg.`]})[S.tipoPil],...pasoLadera(m.lad),`Corta o nivela todas las cabezas a la misma altura.`],ojo:S.tipoPil=='dado'?'Un dado superficial se mueve si el suelo se congela o se ablanda, y no sujeta la casa contra el viento.':'La profundidad depende del suelo y de la helada del lugar. Espera el fraguado antes de cargar los pilotes. Si al excavar aparece agua, relleno o tierra oscura con raíces, detente y consulta.',z:[],i:['pil','ppre','dado','grac','post','mold','conc','cem','are','gra','fe10','fe6','anc']},
  {n:2,t:'Vigas maestras',p:['Arma cada viga con dos piezas clavadas o apernadas entre sí.','Ubica los empalmes sobre un pilote y altérnalos entre las dos piezas.','Fija cada viga a los pilotes con anclaje metálico.',...(m.lat.tens?[`Cruza ${m.lat.tens} tensores de acero de 12 mm entre pilotes, en X y en los cuatro costados. Apriétalos por igual.`]:[]),'Revisa el nivel en ambos sentidos.'],ojo:'Corrige aquí cualquier desnivel: después se multiplica en toda la casa.',z:['Viga maestra (doble)'],i:['anc','tens']},
  {n:3,t:'Piso',p:[`Coloca las vigas de piso cada ${f(m.sj)} m, alineadas con los marcos.`,'Cierra los lados con las piezas de borde e instala los bloqueos.','Pon una malla o tablero inferior y el aislamiento entre vigas.','Pega y atornilla el tablero de piso, con las juntas alternadas.'],ojo:'Protege el tablero de la lluvia hasta cerrar el techo.',z:['Viga de piso','Borde lateral de piso','Bloqueo entre vigas de piso'],i:['esq','aip','ter']},
  {n:4,t:'Marcos en A',p:[...(pPar.tr?[`Arma cada par con ${pPar.tr.length} tramos (${pPar.tr.map(l=>f(l)).join(' + ')} m) sobre una superficie plana, con ${ac?'el perfil de refuerzo atornillado':'una cubrejunta apernada por lado'}. Invierte los tramos en marcos vecinos.`]:[]),...(ac?['Corta los perfiles con tijera eléctrica o sierra para metal, no con disco abrasivo, que quema el galvanizado.']:[]),'Corta un par con la plantilla de la lámina de corte, pruébalo y úsalo de molde para los demás.',`Arma los ${m.n} marcos acostados sobre el piso, con el tirante${m.La?' y las vigas del altillo donde correspondan':''}.`,'Levanta el primer marco en un extremo, aplómalo y sujétalo con diagonales al piso.',`Levanta los demás cada ${f(m.sep)} m y únelos con tablas provisorias.`,'Instala la cumbrera y los conectores definitivos.',...(m.clar.length?['Coloca los cabezales de las ventanas de techo.']:[])],ojo:`Cada marco pesa cerca de ${fp(Math.round(kg/5)*5)} kg. Levántalos entre varias personas o con equipo, sin viento, y no quites las diagonales provisorias hasta fijar el tablero del techo.`,z:['Par','Cubrejunta','Refuerzo de empalme','Par de alero','Refuerzo de par','Cumbrera','Tirante superior','Viga de altillo','Cabezal de ventana de techo'],i:['pcu','ppi','per','autop']},
  ...(m.La?[{n:5,t:'Altillo y escalera',p:['Atornilla el tablero de piso sobre las vigas del altillo.',`Arma la escalera con ${m.pel-1} peldaños, a 55° de pendiente.`,'Instala una baranda provisoria en el borde antes de seguir trabajando arriba.'],ojo:'Una escalera de 55° es empinada. Algunas normas la aceptan solo para altillos: consulta la de tu zona.',z:['Zanca de escalera','Peldaño'],i:['ter','bara']}]:[]),
  {n:6,t:'Entramado de fachadas',p:['Fija las soleras al piso y a los marcos de los extremos.','Coloca los pies derechos cada 60 cm, cortados con el ángulo del techo.','Arma los vanos con jambas y dinteles dobles.','Clava el tablero exterior y recorta las aberturas.'],ojo:'Mide las puertas y ventanas reales antes de armar los vanos y deja 1 a 2 cm de holgura por lado.',z:['Solera inferior','Solera inclinada','Pie derecho','Jamba de vano','Dintel de vano (doble)','Alféizar'],i:['osbf']},
  {n:7,t:'Techo',p:[`Clava el tablero estructural desde abajo hacia arriba, con las juntas alternadas. Clavos cada ${S.clav=='75'?'7,5':S.clav/10} cm en los bordes y cada 30 cm al centro: el techo es el que frena el sismo a lo largo.`,'Extiende la membrana en franjas horizontales, desde abajo, con cada franja montada sobre la anterior.',S.cub=='metal'?'Fija los listones y luego los paneles, empezando por el extremo opuesto al viento dominante.':S.cub=='paja'?'Pon listones cada 30 cm y amarra los atados desde abajo, cada hilada montada sobre los amarres de la anterior.':'Fija los listones y la cubierta desde abajo hacia arriba.',...(m.clar.length?['Instala las ventanas de techo con su kit de tapajuntas antes de completar la cubierta alrededor.']:[]),'Termina con los remates laterales y la cumbrera.'],ojo:'Con esta inclinación no se puede caminar sobre el techo. Usa andamio, línea de vida y arnés.',z:[],i:['osbt','rig','mem',...Mat.flatMap(g=>g.i).filter(x=>x.id.startsWith('lis2')).map(x=>x.id),'pan','tor','tej','cla','tejm','clm','paj','ama','got','rem','cum','tap',...Mat.flatMap(g=>g.i).filter(x=>x.id.startsWith('vt-')).map(x=>x.id)]},
  {n:8,t:'Puertas, ventanas y revestimiento',p:['Cubre las fachadas con membrana y dóblala hacia dentro de cada abertura.','Instala puertas y ventanas niveladas y sella el contorno.','Coloca el revestimiento exterior con una cámara de aire detrás.'],ojo:'El borde inferior de cada ventana debe poder drenar: no lo selles por completo.',z:[],i:[...Mat.flatMap(g=>g.i).filter(x=>/^(puerta|ventana)-/.test(x.id)).map(x=>x.id),'mol','mem','sid']},
  {n:9,t:'Interior',p:[...(m.zonas?['Levanta los tabiques interiores.']:[]),'Pasa las instalaciones de electricidad y agua antes de cerrar.','Coloca el aislamiento entre pares y en las fachadas, sin comprimirlo.',...pasosInt(S,[S.int,S.rcie,S.rtab].includes('quila'),[S.int,S.rtab].includes('barro')),'Instala la barrera de vapor por el lado interior y sella sus uniones.','Termina con revestimientos, puertas, piso y barandas.'],ojo:'Haz revisar y probar las instalaciones antes de cubrirlas. Instala detectores de humo y de monóxido de carbono.',z:['Pie derecho de tabique','Solera de tabique'],i:[...IDS_INT,'ait','aif','bar','rev','tab','pint','pis']},
  {n:10,t:S.T>0?'Terraza y terminaciones':'Terminaciones',p:[...(S.T>0?['Coloca las tablas de la terraza con 5 mm de separación.']:[]),'Protege la madera exterior con aceite o barniz.','Aleja el agua de lluvia de los pilotes.','Revisa pernos y conectores después del primer año: la madera se contrae al secarse.'],ojo:null,z:[],i:['dec','bart']}];
  g.forEach(e=>{
    e.zz=e.z.map(n=>{const a=m.piezas.filter(p=>p.nom==n);if(!a.length)return null;const ls=new Set(a.map(p=>p.l)),c=suma(a,p=>p.n);return[`${n}, ${NOM(a[0].s)}${ls.size==1?` de ${f(a[0].l)} m`:', varios largos'}${a[0].tr?', en tramos':''}`,c+' un']}).filter(Boolean);
    e.ii=deLista(Mat,e.i,['ter','mem'])});
  return g;
}
/** Limpia un proyecto que viene de un archivo: solo claves conocidas, con su tipo y dentro de los límites. */
function sana(x){const n=completa({});for(const k in DEF){if(typeof DEF[k]=='number'&&isFinite(x[k]))n[k]=LIM[k]?num(x[k],LIM[k]):+x[k];else if(typeof DEF[k]=='boolean')n[k]=!!x[k]}
      const op=(k,o)=>{if(o.includes(x[k]))n[k]=x[k]};op('std',Object.keys(STD));for(const k of ['secPar','secPiso','secAlt','secMae'])op(k,[...SECS,...VIGASA]);op('secPan',['2x4','2x6','A4','A6a']);for(const k in DEF.disp)if(Array.isArray(x.disp?.[k]))n.disp[k]=[...new Set(x.disp[k].map(Number).filter(v=>v>=1&&v<=15))].slice(0,12).sort((a,b)=>a-b);n.stock=(Array.isArray(x.stock)?x.stock:[]).slice(0,30).filter(o=>CLAVES.includes(o.s)).map(o=>({s:o.s,l:num(o.l,[.3,15])??3.2,n:Math.round(num(o.n,[0,999])??0)}));n.otros=sanaOtros(x.otros);op('dist',['dorm','bodega','libre']);op('cub',['metal','teja','madera','paja']);op('tipoPil',TIPOS.map(t=>t[0]));op('suelo',Object.keys(SUELOS));op('conc',['obra','listo']);op('bajaA',['P','F','I','D']);op('capas',[1,2]);op('capasAlt',[1,2]);n.nb=Math.round(n.nb);n.nombre=String(x.nombre||'').slice(0,60);n.largos=String(x.largos||DEF.largos).slice(0,80);
      const v=(o,ks)=>Object.fromEntries(ks.map(k=>[k,num(o[k],LV[k])??1]));n.vanos=(x.vanos||[]).slice(0,30).map(o=>({c:o.c=='P'?'P':'F',t:o.t=='puerta'?'puerta':'ventana',...v(o,['w','h','z','x'])}));n.clar=(x.clar||[]).slice(0,30).map(o=>({lado:o.lado=='I'?'I':'D',...v(o,['w','h','z','y'])}));return n}
let capa='estructura',tcm=0;
FORM.forEach(g=>(g.c||[]).forEach(c=>{ETQ[c[0]]=c[1];if(typeof c[2]=='number')LIM[c[0]]=[c[2],c[3]]}));
const m2=x=>f(x,1)+' m²',id=x=>x;
const app=calculadora({
  clave:'casaA',app:'casa-en-A',archivos:{copia:'casas-en-A.json',csv:'materiales-casa-en-A.csv'},
  S:()=>S,pon:ponS,M:()=>M,calcula:()=>ponM(modelo(S)),inicial:()=>clon(DEF),completa,sana,modelo,materiales,area:m=>m.aPiso+m.aAlt,
  armaForm,muestra(){resumen();pesoHTML();clearTimeout(tcm);tcm=setTimeout(comparaMat,250)},
  laminas,guia,etapaPiezas:'Piezas de la estructura',
  cortes:()=>({compra:M.compra,orden:CLAVES,piezas:M.piezas,nom:NOM,clave:p=>p.nom+p.l+p.corte,nota:p=>p.corte+(p.emp?`. Se arma con ${p.tr.map(l=>f(l)).join(' + ')} m${p.tr.apoyo?', unidos sobre apoyo':''}`:''),
    intro:M.empalmes?`<div class="grupo"><h3>Empalmes<span>${M.empalmes}</span></h3><p class="nota">${M.empalmes-M.empEst?`${M.empalmes-M.empEst} quedan sobre un apoyo. `:''}${M.empEst?`${M.empEst} quedan al aire y llevan refuerzo: dos cubrejuntas en madera, un perfil de refuerzo en acero, con un largo de 6 veces la altura de la pieza. Es una medida supuesta para calcular material: la definitiva sale del cálculo estructural. `:''}Invierte los tramos en marcos vecinos para que las uniones no queden alineadas.</p></div>`:''}),
  camara,pitchMax:1.2,escena:arma3D,pinta:dibuja,capa:()=>capa,ponCapa:c=>{capa=c},
  titulo:()=>`${S.nombre}: ${f(S.W)} × ${f(S.L)} m, altura ${f(S.H)} m`,ficha:s=>`${f(s.W)} × ${f(s.L)} m, ${f(s.H)} m de alto`,
  filas:[['Base',x=>`${f(x.S.W)} × ${f(x.S.L)} m`,id],['Altura',x=>x.S.H,x=>f(x)+' m'],['Área interior',x=>x.m.aPiso+x.m.aAlt,m2,'max'],['Área útil',x=>x.m.aPisoUtil+x.m.aAltUtil,m2,'max'],['Largo del par',x=>x.m.Lp,x=>f(x)+' m'],['Marcos',x=>x.m.n,id],['Pilotes',x=>x.m.npil,id],['Peso de la casa',x=>x.m.cg.casa/1000,x=>f(x,1)+' t','min'],['Carga por pilote',x=>x.m.cg.N/G9/1000,x=>f(x,1)+' t','min'],['Madera',x=>x.m.volumen,x=>f(x,2)+' m³','min'],['Acero',x=>x.m.kgAcero,x=>fp(x)+' kg','min'],['Empalmes con refuerzo',x=>x.m.empEst,id,'min'],['Cubierta',x=>x.m.aTecho-x.m.aClar,m2,'min']],
  corrige(s){const c=corrige(s);return{S:c.S,cambios:difiere(s,c.S),avisos:modelo(c.S).av.length}},
  sinArreglo:'Los avisos que quedan dependen de cambiar el ancho, la altura, la distribución o los largos que marcaste como disponibles.',
  modelos(k){const mo=MODELOS.find(x=>x.id==k);return{S:desdeModelo(mo,S),tit:`Modelo ${mo.n} cargado: ${mo.d.toLowerCase()}.`}}
});
$('#dmat').addEventListener('toggle',comparaMat);
$('#dmat').addEventListener('click',e=>{const j=e.target.dataset?.usa;if(j){const n=conJuego(S,j);app.aplica(n,`Estructura ${JUEGOS[j].n.toLowerCase()}. Medidas ajustadas:`,difiere(S,n));$('#cambios').scrollIntoView({block:'center'})}});
$('#form').addEventListener('input',e=>{
  const t=e.target,d=t.dataset;
  if(d.k){let v=t.value;if(LIM[d.k]){v=num(v,LIM[d.k]);if(v===null)return;if(d.k=='nb')v=Math.round(v)}else if(d.k=='capas'||d.k=='capasAlt')v=+v;S[d.k]=v;if(S.tipoPil=='dado'&&S.base>.6){S.base=.6;if(d.k!='base')$('#i-base').value=.6}
    $$(`#form [data-k="${d.k}"]`).forEach(o=>{if(o!==t)o.value=v})}
  else if(d.st){const o=S.stock[d.st];if(d.p=='s')o.s=t.value;else{const n=num(t.value,d.p=='l'?[.3,15]:[0,999]);if(n===null)return;o[d.p]=d.p=='n'?Math.round(n):n}}
  else if(d.otro)return;
  else if(d.v||d.cl){const o=d.v?S.vanos[d.v]:S.clar[d.cl];if(LV[d.p]){const n=num(t.value,LV[d.p]);if(n===null)return;o[d.p]=n}else o[d.p]=t.value}
  app.limpia();app.actualiza();
});
$('#form').addEventListener('change',e=>{const t=e.target,d=t.dataset;if(d.otro){if(agregaLargo(S.disp,d.otro,t.value)){app.armaForm();app.actualiza()}return}if(d.st&&d.p!='s'){if(S.stock[d.st])t.value=S.stock[d.st][d.p];return}
  if(d.k&&LIM[d.k])t.value=S[d.k];else if((d.v||d.cl)&&LV[d.p])t.value=(d.v?S.vanos[d.v]:S.clar[d.cl])[d.p]});
$('#form').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
  if(b.dataset.juego){const n=conJuego(S,b.dataset.juego),x=JUEGOS[b.dataset.juego].n;app.aplica(n,`Estructura ${x.toLowerCase()}. Medidas ajustadas:`,difiere(S,n));return}
  if(b.dataset.dk){cambiaLargo(S.disp,b.dataset.dk,+b.dataset.l)}
  else if(b.dataset.ac=='masst')S.stock.push({s:'2x4',l:3.2,n:1});
  else if(b.dataset.qs)S.stock.splice(+b.dataset.qs,1);
  else if(b.dataset.ac=='60')S.H=Math.floor(S.W/2*Math.sqrt(3)*1000)/1000;
  else if(b.dataset.ac=='mas')S.vanos.push({c:'F',t:'ventana',w:.6,h:.6,z:1,x:1.4});
  else if(b.dataset.ac=='masclar'){const w=Math.min(.5,Math.floor(M.libre*20)/20)||.5,u=S.clar.filter(c=>c.lado=='D').length>S.clar.filter(c=>c.lado=='I').length?'I':'D';S.clar.push({lado:u,w,h:1,z:M.La?red(S.hl+.7):1.2,y:red(M.La?(M.yAlt+S.L)/2:S.L/2)})}
  else if(b.dataset.q)S.vanos.splice(+b.dataset.q,1);
  else if(b.dataset.qc)S.clar.splice(+b.dataset.qc,1);
  app.limpia();
  app.armaForm();app.actualiza()});
$('#laminas').addEventListener('click',e=>{const b=e.target.closest('[data-v]');if(b){vistaFach[b.parentNode.dataset.f]=b.dataset.v;app.dibujaPlanos()}});
app.arranca();
