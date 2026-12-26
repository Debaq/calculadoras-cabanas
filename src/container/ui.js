/** Casa container: formulario, editor de posición, resumen y guía. */
import { CIELO, IDS_INT, INT, pares, pasosInt } from '../comun/interior';
import '../comun/estilo.css';
import './container.css';
import { agregaLargo, avisosHTML, calculadora, cambiaLargo, campoHTML, deLista, formulario, largosHTML, lateralHTML, muestraCampo, opciones } from '../comun/app';
import { ARR, TSIS, ZSIS } from '../comun/lateral';
import { G as G9, SUELOS } from '../comun/suelo';
import { BAJA, MAX, T_BAJA, T_DESN, pasoLadera } from '../comun/ladera';
import { $, $$, clon, f, fp, num, red, suma, toast } from '../comun/util';
import { M, S, ponM, ponS } from './estado.js';
import { A, AI, AISL, COLOR, Cu, DEF, DISP, FAM, K, MED, MODELOS, NOM, Pa, Pu, R, REC, REC0, TC, TIPOS, Vb, Ve, completa, corrige, desdeModelo, difiere, frente, materiales, modelo, nomC, txMods } from './modelo.js';
import { laminas } from './planos.js';
import { arma3D, camara, dibuja } from './vista3d.js';

const nInp=(attr,v,t,neg)=>`<label>${t}<input type="number" inputmode="${neg?'text':'decimal'}" step="any" ${attr} value="${v}"></label>`;
const FORM=[
 {t:'Containers y ambientes',mods:true,res:(S,M)=>`${S.mods.length} ${S.mods.length==1?'container':'containers'}, ${f(M.aPiso+M.aAlt,1)} m² interiores`},
 {t:'Pasos entre containers',pasos:true,res:S=>S.pasos.length?`${S.pasos.length} ${S.pasos.length==1?'abertura':'aberturas'}`:'Ninguno'},
 {t:'Espacios techados entre containers',cub:true,res:(S,M)=>M.cubs.length?`${M.cubs.length}, ${f(suma(M.cubs,c=>c.area),1)} m² bajo techo`:'Ninguno'},
 {t:'Materiales a la vista',abierto:true,res:S=>[['Muros',S.lado=='dentro'?S.int:'tabla'],['cielo',S.lado=='dentro'?S.rcie:'tabla'],['tabiques',S.rtab]].filter(x=>x[1]!='tabla').map(x=>`${x[0]} de ${x[1]=='barro'?'quincha':'quila'}`).join(', ').replace(/^./,c=>c.toUpperCase())||'Plancha por dentro',c:[
  ['int','Muros por dentro',pares(INT)],['rcie','Cielo',pares(CIELO)],['rtab','Tabiques, por las dos caras',pares(INT)],['eBarro','Espesor del barro, si usas quincha (m)',.02,.06,.005]]},
 {t:'Puertas y ventanas',vanos:true,res:S=>{const p=S.vanos.filter(v=>v.t=='puerta').length,q=S.vanos.filter(v=>v.t=='ventana').length;return `${p} ${p==1?'puerta exterior':'puertas exteriores'}, ${q} ${q==1?'ventana':'ventanas'}`}},
 {t:'Qué tienes disponible',disp:true,res:S=>Object.keys(DISP).map(k=>`${k=='T'?'tubo':k=='G'?'perfil':'madera'} ${(S.disp[k]||[]).map(l=>l.toLocaleString('es')).join(' y ')||'sin largos'}${S.disp[k]?.length?' m':''}`).join(', ').replace(/^./,c=>c.toUpperCase())},
 {t:'Aislamiento e interior',res:(S,M)=>`${AISL[S.ais].n} de ${f(S.eAis*100,0)} cm, altura libre ${f(M.hfMin)} m`,c:[
  ['ais','Aislante',Object.entries(AISL).map(([k,v])=>[k,v.n])],['eAis','Espesor del aislante (m)',.03,.2,.01],['lado','Dónde va',[['dentro','Por dentro, el metal queda a la vista'],['fuera','Por fuera, con revestimiento exterior']]],
  ['str','Estructura interior',[['acero','Perfiles galvanizados'],['madera','Madera']]],['hmin','Altura mínima exigida (m)',2,2.6,.05]]},
 {t:'Techo y color',res:S=>`${S.techo=='sobre'?'Sobretecho ventilado':'Sin sobretecho'}, ${COLOR[S.color][0].toLowerCase()}`,c:[
  ['techo','Cubierta',[['sobre','Sobretecho inclinado y ventilado'],['nada','Solo el techo del container']]],['pend','Pendiente del sobretecho (%)',3,30,1],['alero','Alero (m)',0,1.2,.05],['color','Color exterior',Object.entries(COLOR).map(([k,v])=>[k,v[0]])]]},
 {t:'Fundación y suelo',res:(S,M)=>S.tipoPil=='losa'?'Losa bajo toda la casa':`${M.ap.length} apoyos, base de ${f(S.base)} m${S.desn?`, terreno que baja ${f(S.desn)} m`:''}`,c:[
  ['desn',T_DESN,0,MAX,.05,'r'],['bajaA',T_BAJA,BAJA],
  ['tipoPil','Tipo de fundación',TIPOS],['dPil','Grosor del pilar (m)',.2,.6,.01],['base','Ancho de la base (m)',.3,1.5,.05],['hPil','Altura libre bajo el container, donde el terreno está más alto (m)',.1,1.5,.05],['ePil','Profundidad enterrada, con la base (m)',.3,2,.05],
  ['conc','Concreto',[['obra','Mezclado en obra'],['listo','Premezclado']]],['suelo','Tipo de suelo',Object.entries(SUELOS).map(([k,v])=>[k,v.n])],['qSuelo','Resistencia según estudio, en kPa (0 = la del tipo)',0,1000,5],['arr','Tensores entre apoyos',ARR]]},
 {t:'Cargas y pérdidas',res:S=>`Pérdidas ${S.merma} %`,c:[['qPiso','Uso del piso (kPa)',1,6,.1],['viento','Presión del viento (kPa)',.2,3,.05],['nieve','Nieve (kPa)',0,8,.05],['zsis','Zona sísmica',ZSIS],['tsis','Suelo ante sismos',TSIS],['merma','Pérdidas por cortes (%)',0,30,1]]}
];
function modsHTML(){
  return S.mods.map((m,i)=>`<div class="modu"><div class="mcab"><b>Container ${i+1}</b>${S.mods.length>1?`<button type="button" class="quitar" data-mq="${i}" aria-label="Quitar container ${i+1}">×</button>`:''}</div>
  <div class="dos"><label>Tamaño<select data-md="${i}" data-p="t">${opciones(Object.entries(TC).map(([k,v])=>[k,v.n]),m.t)}</select></label><label>Piso<select data-md="${i}" data-p="n">${opciones([[0,'Primero'],[1,'Segundo'],[2,'Tercero']],m.n)}</select></label>
  <label>Orientación<select data-md="${i}" data-p="r">${opciones([[0,'A lo largo'],[1,'Girado 90°']],m.r)}</select></label><label>Lado para circular<select data-md="${i}" data-p="cir">${opciones([['D',nomC(m,'D').replace('lado ','').replace(/^./,c=>c.toUpperCase())],['I',nomC(m,'I').replace('lado ','').replace(/^./,c=>c.toUpperCase())]],m.cir)}</select></label>
  ${m.n?`<label class="ancho2">Donde no hay container debajo<select data-md="${i}" data-p="pil">${opciones([[0,'Sobresale en voladizo'],[1,'Poner pilares hasta el suelo']],m.pil?1:0)}</select></label>`:''}${nInp(`data-md="${i}" data-p="x"`,red(m.x),'Posición a la derecha (m)',1)}${nInp(`data-md="${i}" data-p="y"`,red(m.y),'Posición hacia atrás (m)',1)}</div>
  <div class="amb"><span class="nota">Ambientes, desde el ${m.r?'extremo izquierdo':'extremo frontal'}</span>${m.rec.map((r,j)=>{const u=j==m.rec.length-1;return `<div class="ambf"><select data-rm="${i},${j}" data-p="k" aria-label="Ambiente ${j+1}">${opciones(Object.entries(REC),r.k)}</select>${u?`<span class="resto" data-resto="${i}">el resto</span>`:`<input type="number" inputmode="decimal" step="any" data-rm="${i},${j}" data-p="l" value="${r.l}" aria-label="Largo en metros">`}<button type="button" class="quitar" data-rq="${i},${j}" aria-label="Quitar ambiente" ${m.rec.length<2?'disabled':''}>×</button>
    <div class="chips"><button type="button" class="chip" data-rt="${i},${j},pas" aria-pressed="${!!r.pas}">Con pasillo al lado</button>${u?'':`<select data-rm="${i},${j}" data-p="ab" aria-label="Separación con el ambiente siguiente">${opciones([[0,'Tabique con puerta'],[2,'Tabique cerrado'],[1,'Abierto al siguiente']],r.ab)}</select>`}</div></div>`}).join('')}<button type="button" class="boton" data-ra="${i}">Agregar ambiente</button></div></div>`).join('')+
  `<p class="nota">Agrega y mueve containers en «Armar con el dedo», más arriba.</p>`;
}
function pasosHTML(){
  const pares=(M?.con||[]).map(c=>[`${c.a.i},${c.b.i}`,`${c.a.i+1} y ${c.b.i+1}`]);
  return `<p class="nota">Son las aberturas en los muros que se tocan. La posición se mide desde el comienzo del tramo que comparten.</p>`+S.pasos.map((p,i)=>`<div class="vano"><div class="fila"><label>Une los containers<select data-pa="${i}" data-p="ab">${opciones(pares.some(x=>x[0]==`${p.a},${p.b}`)?pares:[[`${p.a},${p.b}`,`${p.a+1} y ${p.b+1}`],...pares],`${p.a},${p.b}`)}</select></label><label>Tipo<select data-pa="${i}" data-p="p">${opciones([[0,'Abierto'],[1,'Con puerta']],p.p)}</select></label><button type="button" class="quitar" data-qp="${i}" aria-label="Quitar paso ${i+1}">×</button></div><div class="cuatro" style="grid-template-columns:1fr 1fr">${nInp(`data-pa="${i}" data-p="x"`,p.x,'Centro (m)')}${nInp(`data-pa="${i}" data-p="w"`,p.w,'Ancho (m)')}</div></div>`).join('')+(pares.length?`<div class="botones"><button type="button" class="boton" data-ac="maspaso">Agregar paso</button></div>`:'<p>Para unir ambientes necesitas dos containers que se toquen.</p>');
}
function cubHTML(){
  const ps=[];S.mods.forEach((_,i)=>S.mods.forEach((_,j)=>{if(j>i&&M.mods[i].n==M.mods[j].n&&frente(M.mods[i],M.mods[j]))ps.push([`${i},${j}`,`${i+1} y ${j+1}`])}));const ci=[['abierto','Abierto'],['vidrio','Ventanal'],['muro','Muro']];
  return `<p class="nota">Techa el espacio que queda entre dos containers enfrentados, a menos de 8 m. El techo se apoya en ambos.</p>`+S.cub.map((c,i)=>{const k=`${c.a},${c.b}`;return `<div class="vano"><div class="fila"><label>Entre los containers<select data-cu="${i}" data-p="ab">${opciones(ps.some(x=>x[0]==k)?ps:[[k,`${c.a+1} y ${c.b+1}`],...ps],k)}</select></label><label>Uso<select data-cu="${i}" data-p="uso">${opciones([['terraza','Terraza'],['interior','Sala cerrada'],['cochera','Cochera']],c.uso)}</select></label><button type="button" class="quitar" data-qk="${i}" aria-label="Quitar espacio ${i+1}">×</button></div>
  <div class="cuatro" style="grid-template-columns:1fr 1fr">${nInp(`data-cu="${i}" data-p="ini"`,c.ini,'Comienza a (m)')}${nInp(`data-cu="${i}" data-p="lar"`,c.lar,'Largo (m)')}<label>Frente<select data-cu="${i}" data-p="fr">${opciones(ci,c.fr)}</select></label><label>Fondo<select data-cu="${i}" data-p="fo">${opciones(ci,c.fo)}</select></label></div></div>`}).join('')+(ps.length?'<div class="botones"><button type="button" class="boton" data-ac="mascub">Agregar espacio techado</button></div>':'<p>Primero pon dos containers enfrentados, con un espacio entre ellos.</p>');
}
function vanosHTML(){
  return `<p class="nota">La posición es la distancia desde la esquina hasta el centro de la abertura.</p>`+S.vanos.map((v,i)=>{const m=S.mods[v.m]||S.mods[0];return `<div class="vano"><div class="fila"><label>Tipo<select data-v="${i}" data-p="t">${opciones([['puerta','Puerta'],['ventana','Ventana'],['abierto','Abertura libre']],v.t)}</select></label><label>Container<select data-v="${i}" data-p="m">${opciones(S.mods.map((_,j)=>[j,`Container ${j+1}`]),v.m)}</select></label><button type="button" class="quitar" data-q="${i}" aria-label="Quitar abertura ${i+1}">×</button></div>
  <label style="margin-bottom:8px">Muro<select data-v="${i}" data-p="c">${opciones(['D','I','F','P'].map(c=>[c,nomC(m,c).replace(/^./,x=>x.toUpperCase())]),v.c)}</select></label><div class="cuatro">${[['w','Ancho'],['h','Alto'],['z','Desde piso'],['x','Posición']].map(([p,t])=>nInp(`data-v="${i}" data-p="${p}"`,v[p],t)).join('')}</div></div>`}).join('')+`<div class="botones"><button type="button" class="boton" data-ac="mas">Agregar abertura</button></div>`;
}
let fam=null;
function modelosHTML(){
  const fir=s=>JSON.stringify([s.mods.map(m=>[m.t.slice(0,2),red(m.x),red(m.y),m.r,m.n]),(s.cub||[]).map(c=>c.uso)]),act=fir(S),mio=MODELOS.find(m=>fir(m.s)==act);if(!fam)fam=mio?mio.f:'suelo';
  $('#modelos').innerHTML=`<div class="seg fams">${FAM.map(([k,t])=>`<button type="button" data-fam="${k}" aria-pressed="${k==fam}">${t}</button>`).join('')}</div><div class="modelos">${MODELOS.filter(m=>m.f==fam).map(mo=>{const ms=mo.s.mods.map(m=>({...m,w:m.r?TC[m.t].L:A,h:m.r?A:TC[m.t].L})),x0=Math.min(...ms.map(m=>m.x)),x1=Math.max(...ms.map(m=>m.x+m.w)),y0=Math.min(...ms.map(m=>m.y)),y1=Math.max(...ms.map(m=>m.y+m.h)),e=Math.max(15.2,y1-y0+1),cx=(x0+x1)/2,cy=-(y0+y1)/2,Y=m=>-(m.y+m.h);
    const cu=(mo.s.cub||[]).map(c=>{const a=ms[c.a],b=ms[c.b],p=a.x+a.w,q=b.x;return `<rect x="${p}" y="${-(a.y+c.ini+c.lar)}" width="${q-p}" height="${c.lar}" fill="${c.uso=='terraza'?'#e8d3a8':c.uso=='interior'?'#cfe3ee':'#d5dbde'}" stroke="#1c2b33" stroke-width=".18" stroke-dasharray=".5 .3"/>`}).join('');
    const co=mo.s.mods.some(m=>m.pil)?ms.filter(m=>m.pil).map(m=>[[m.x+m.w-.5,m.y+.5],[m.x+m.w-.5,m.y+m.h-.5]].map(([x,y])=>`<circle cx="${x}" cy="${-y}" r=".45" fill="#b0621b"/>`).join('')).join(''):'';
    return `<button type="button" data-mo="${mo.id}" aria-pressed="${mo==mio}"><svg viewBox="${cx-e/2} ${cy-e/2} ${e} ${e}" aria-hidden="true">${cu}${[...ms].sort((a,b)=>a.n-b.n).map(m=>{const al=m.n&&ms.some(q=>q!==m&&!q.n&&Math.abs(q.x-m.x)<.1&&Math.abs(q.y-m.y)<.1)?.55:0;return `<rect x="${m.x+al}" y="${Y(m)-al}" width="${m.w}" height="${m.h}" fill="${m.n?'#e9b45f':'#9db4c2'}" fill-opacity="${m.n?.92:1}" stroke="#1c2b33" stroke-width=".22"/>`}).join('')}${co}</svg>${mo.n}<small>${mo.d}</small></button>`}).join('')}</div>`;
}
/* ---------- editor con el dedo ---------- */
let sel=0;
let vista=null;
function editor(){
  sel=Math.min(sel,S.mods.length-1);const b=M.bb,ms=M.mods,mg=2.2;
  if(!vista){const w=Math.max(16,b.x1-b.x0+2*mg),h=Math.max(16,b.y1-b.y0+2*mg);vista=[(b.x0+b.x1)/2-w/2,-(b.y0+b.y1)/2-h/2,w,h]}
  const g=[];for(let x=Math.ceil(vista[0]);x<vista[0]+vista[2];x++)g.push(`<path d="M${x} ${vista[1]}v${vista[3]}" stroke="#d3dce0" stroke-width=".03"/>`);for(let y=Math.ceil(vista[1]);y<vista[1]+vista[3];y++)g.push(`<path d="M${vista[0]} ${y}h${vista[2]}" stroke="#d3dce0" stroke-width=".03"/>`);
  $('#editor').setAttribute('viewBox',vista.join(' '));
  $('#editor').innerHTML=g.join('')+M.cubs.map(c=>`<rect x="${c.x0}" y="${-c.y1}" width="${c.x1-c.x0}" height="${c.y1-c.y0}" fill="${c.uso=='terraza'?'#ecd9b0':c.uso=='interior'?'#cfe3ee':'#dfe4e6'}" stroke="#1c2b33" stroke-width=".04" stroke-dasharray=".25 .15"/>`).join('')+[...ms].sort((a,b)=>a.n-b.n||(a.i==sel)-(b.i==sel)).map(m=>`<g data-i="${m.i}" style="cursor:grab"><rect x="${m.x0}" y="${-m.y1}" width="${m.x1-m.x0}" height="${m.y1-m.y0}" fill="${['#9db4c2','#e9b45f','#c98a8a'][m.n]}" fill-opacity="${m.n?.8:1}" stroke="${m.i==sel?'#1b57c4':'#1c2b33'}" stroke-width="${m.i==sel?.18:.06}"/><text x="${(m.x0+m.x1)/2}" y="${-(m.y0+m.y1)/2-(m.n?(m.r?0:2.4):0)}" font-size="1.1" font-weight="700" text-anchor="middle" dominant-baseline="central" fill="#1c2b33" pointer-events="none">${m.i+1}</text></g>`).join('')+M.cols.map(p=>`<circle cx="${p.x}" cy="${-p.y}" r=".22" fill="#b0621b" stroke="#1c2b33" stroke-width=".05"/>`).join('');
  const m=ms[sel];$('#edsel').innerHTML=`<b>Container ${sel+1}</b>, ${m.T.n}, ${['primer','segundo','tercer'][m.n]} piso`;$('#edbaja').disabled=!m.n;$('#edsube').disabled=m.n>1;$('#edquita').disabled=ms.length<2;
}
function edita(k){
  app.recuerda();const m=S.mods[sel],w=q=>q.r?TC[q.t].L:A,h=q=>q.r?A:TC[q.t].L,i=S.mods.length,n0=S.mods.filter(q=>q.n==m.n),x1=Math.max(...n0.map(q=>q.x+w(q)));let tx='';
  const luz=(j,c='D')=>{const L=TC[S.mods[j].t].L;S.vanos.push(Ve(j,'F',MED),Ve(j,'P',MED));if(L>8)S.vanos.push(Vb(j,c=='D'?'I':'D',4.6))};
  const rec=t=>TC[t].L>8?REC0():[R('dorm',3),R('estudio',2.5)];
  if(k=='gira'){const cx=m.x+w(m)/2,cy=m.y+h(m)/2;m.r=m.r?0:1;m.x=red(cx-w(m)/2);m.y=red(cy-h(m)/2);tx='Container girado.'}
  if(k=='sube')m.n++,tx='Container subido un piso.';if(k=='baja')m.n--,tx='Container bajado un piso.';
  if(k=='quita'){const s=q=>q>sel?q-1:q;S.mods.splice(sel,1);S.vanos=S.vanos.filter(v=>v.m!=sel).map(v=>({...v,m:s(v.m)}));for(const l of ['pasos','cub'])S[l]=S[l].filter(p=>p.a!=sel&&p.b!=sel).map(p=>({...p,a:s(p.a),b:s(p.b)}));sel=0;tx='Container quitado.'}
  if(k=='lado'){S.mods.push({...K(m.t,m.x+w(m),m.y,rec(m.t),{cir:'I'}),r:m.r,n:m.n});if(n0.some(q=>q!==m&&q.x<S.mods[i].x+w(S.mods[i])-.05&&q.x+w(q)>S.mods[i].x+.05))S.mods[i].x=x1;S.vanos.push(Ve(i,m.r?'I':'F',m.r?2:MED),Ve(i,'P',MED));const M2=modelo(S,true),c=M2.con.find(c=>c.b.i==i);if(c)S.pasos.push(Pa(c.a.i,i,red((c.j-c.i)*(c.j-c.i>6?.7:.5)),Math.min(2,red(c.j-c.i-.9)),0));tx='Container agregado al lado.'}
  if(k=='techo'){const t=m.r?'40HC':m.t;S.mods.push(K(t,x1+3.5,m.y,rec(t),{cir:'I',n:m.n}));luz(i,'I');S.vanos.push(Pu(i,'I',TC[t].L>8?7.4:4.4,1.4));if(!m.r)S.cub.push(Cu(S.mods.findIndex(q=>q.n==m.n&&Math.abs(q.x+w(q)-x1)<.01),i,'terraza',0,red(h(S.mods[i])),'abierto','abierto'));tx='Container agregado con espacio techado al medio.'}
  if(k=='encima'){if(m.n>1){toast('La app calcula hasta tres pisos');return}S.mods.push({...K(m.t,m.x,m.y,rec(m.t),{n:m.n+1}),r:m.r});luz(i);S.vanos.push(Pu(i,'D',TC[m.t].L>8?4.8:4.4,.9,2.05));tx='Container agregado encima.'}
  if(k=='cruza'){if(m.n>1){toast('La app calcula hasta tres pisos');return}const x0=Math.min(...n0.map(q=>q.x)),y0=Math.min(...n0.map(q=>q.y)),y1=Math.max(...n0.map(q=>q.y+h(q))),r1=m.r?0:1,an=m.r?y1-y0:x1-x0,solo=an<6,L=TC['40HC'].L;
    S.mods.push({...K('40HC',r1?(solo?x0:red((x0+x1)/2-L/2)):red(m.x+w(m)/2-A/2),r1?red(m.y+h(m)*.62):(solo?y0:red((y0+y1)/2-L/2)),REC0(),{n:m.n+1,cir:'I',pil:solo?1:0}),r:r1});luz(i,'I');S.vanos.push(Ve(i,'I',7.4,1.4,1.2,.9),Pu(i,'F',MED,.9,2.05));S.vanos=S.vanos.filter(v=>!(v.m==i&&v.c=='F'&&v.t=='ventana'));tx='Container agregado encima, cruzado.'}
  if(['lado','techo','encima','cruza'].includes(k))sel=i;const c=corrige(S),li=difiere(S,c);ponS(c);vista=null;app.render();app.armaForm();resumen();app.muestraCambios(tx+(li.length?' También se ajustó:':''),li);
}
function pesoHTML(){
  const c=M.cg,kg=x=>fp(Math.round(x/10)*10)+' kg',L=(t,v,cl='')=>`<div class="linea ${cl}"><span>${t}</span><span>${v}</span></div>`,uso=(t,v,u)=>`<div class="uso ${u>1?'pasa':''}"><div class="cab"><span>${t}</span><span class="val">${v}</span></div><div class="riel"><i style="width:${Math.min(100,u*100)}%"></i></div></div>`;
  $('#pesores').textContent=`${f(c.total/1000,1)} t en total con uso y nieve`;
  const lg=Math.max(...M.mods.map(m=>m.L));
  $('#peso').innerHTML=c.items.filter(x=>x[1]>1).map(([t,v])=>L(t,kg(v))).join('')+L('Casa terminada',kg(c.casa),'fuerte')+L(M.losa?'Losa de concreto':`${M.ap.length} apoyos con su base`,kg(c.fund))+L('Personas, muebles y uso',kg(c.uso))+(c.nieve?L('Nieve',kg(c.nieve)):'')+L('Todo sobre el suelo',kg(c.total),'fuerte')+
   `<h3>Suelo</h3>`+(c.u===null?'<p class="nota">Con este tipo de suelo no se puede estimar sin un estudio.</p>':uso(`Presión: ${f(c.s,0)} de ${f(c.q,0)} kPa admisibles`,f(c.u*100,0)+' %',c.u)+uso(`Hundimiento inmediato: ${f(c.as,1)} mm, límite habitual 25 mm`,f(c.as/25*100,0)+' %',c.as/25))+L('Levantamiento por viento o sismo',c.lev>0?kg(c.lev/G9)+' por apoyo':'Compensado')+
   `<h3>Llegada del container</h3>`+L('Largo que debe entrar al terreno',f(lg)+' m más el camión')+L('Peso vacío a levantar',kg(c.grua))+L('Peso si llega terminado',kg(c.kgMax))+
   `<h3>Aislamiento</h3>`+L('Pérdida de calor por muros y cielo',`${f(M.U)} W/m²K`)+`<p class="nota">Valor teórico, sin contar los puentes de frío de la estructura metálica. Menos es mejor. Supone suelo parejo y seco y no considera el hundimiento lento de las arcillas. Confirma la resistencia con un estudio de suelo.</p>`;
}
const LIM={};
const LV={w:[.3,10],h:[.3,2.6],z:[0,2.3],x:[0,12.2]};
const pega=i=>{const m=S.mods[i],w=q=>q.r?TC[q.t].L:A,h=q=>q.r?A:TC[q.t].L;S.mods.forEach((q,j)=>{if(j==i)return;for(const v of [q.x,q.x+w(q),q.x-w(m),q.x+w(q)-w(m)])if(Math.abs(m.x-v)<.06)m.x=v;for(const v of [q.y,q.y+h(q),q.y-h(m),q.y+h(q)-h(m)])if(Math.abs(m.y-v)<.06)m.y=v})};
function dispHTML(){return `<p class="nota">Marca los largos que puedes conseguir, en metros. La app corta con esos.</p>${Object.entries(DISP).map(([k,[t,ls]])=>largosHTML(k,t,S.disp[k]||[],ls,true)).join('')}`}
function armaForm(){
  ponM(modelo(S)); // la lista de pasos depende de qué containers se tocan
  formulario(FORM,g=>g.mods?modsHTML():g.pasos?pasosHTML():g.cub?cubHTML():g.disp?dispHTML():g.vanos?vanosHTML():g.c.map(c=>campoHTML(c,S[c[0]])).join(''));
}
function resumen(){
  const m=M,c=m.cg;$('#resumen').innerHTML=[[f(m.aPiso+m.aAlt,1)+' m²','interiores útiles'],[f(m.hfMin)+' m','altura libre interior'],[f(AI-2*m.eI)+' m','ancho interior'],[fp(c.grua)+' kg','container vacío más pesado, para la grúa'],[f(c.casa/1000,1)+' t','pesa la casa terminada'],m.losa?[f(m.aLo,1)+' m²','de losa']:[`${m.ap.length} apoyos`,`hasta ${f(c.N/G9/1000,1)} t cada uno`],...(m.cubs.length?[[f(suma(m.cubs,q=>q.area),1)+' m²','techados entre containers']]:[])].map(([a,b])=>`<div><b>${a}</b><span>${b}</span></div>`).join('');
  $('#avisos').innerHTML=avisosHTML(m.av);
  $('#zcorrige').hidden=!m.av.length;modelosHTML();editor();$$('[data-res]').forEach(e=>e.textContent=FORM[e.dataset.res].res(S,m));
  $$('[data-resto]').forEach(e=>{const q=m.mods[e.dataset.resto];if(!q)return;const a=q.amb[q.amb.length-1];e.textContent=a?`${f(a.u1-a.u0)} m, el resto`:'el resto'});
  $('#capas3d').innerHTML=[['fuera','Por fuera'],...Array.from({length:m.pisos},(_,i)=>['dentro'+i,m.pisos==1?'Por dentro':`Piso ${i+1}`])].map(([k,t])=>`<button data-c="${k}" aria-pressed="${k==capa}">${t}</button>`).join('');
  muestraCampo('bajaA',S.desn>0);for(const k of ['dPil','base','ePil'])muestraCampo(k,S.tipoPil!='losa');muestraCampo('pend',S.techo=='sobre');muestraCampo('alero',S.techo=='sobre');for(const k of ['int','rcie'])muestraCampo(k,S.lado=='dentro');muestraCampo('eBarro',S.rtab=='barro'||S.lado=='dentro'&&S.int=='barro');
  $('#refres').textContent=`${m.refz.length} aberturas, ${fp(m.kgT)} kg de tubo`;
  lateralHTML(m.lat);$('#refuer').innerHTML=`<p class="nota">Dintel mínimo que cumple resistencia y deformación con techo y nieve. Jambas y borde inferior: tubo de 50 × 50 × 3 mm.</p><div class="desliza"><table class="compara"><thead><tr><th>Abertura</th><th>Ancho</th><th>Dintel</th></tr></thead><tbody>${m.refz.map(r=>`<tr><td>${r.k.t=='paso'?`Paso ${r.k.paso+1}`:r.k.t=='puerta'?'Puerta':r.k.t=='ventana'?'Ventana':'Abertura'}, container ${r.m.i+1}</td><td>${f(r.w)} m</td><td>${r.t?r.t.n:'Dividir con un pilar'}</td></tr>`).join('')}</tbody></table></div>${m.mods.filter(q=>q.n&&q.pts.length).map(q=>{const p=q.pts.filter(p=>!p.esq&&!p.col).length,c=q.pts.filter(p=>p.col).length;return p||c||Math.max(...q.vol)>.2?`<p><b>Container ${q.i+1}, en altura:</b> ${[c?`${c} pilares libres`:'',p?`${p} pilares dentro de los muros de abajo`:''].filter(Boolean).join(' y ')}${p||c?`, en tubo de ${q.poste.n}`:'apoya en esquinas'}${Math.max(...q.vol)>.2?`. Sobresale hasta ${f(Math.max(...q.vol))} m`:''}.</p>`:''}).join('')}${m.cubs.map((c,i)=>`<p><b>Espacio techado ${i+1}:</b> vigas de techo de ${c.vig.n} cada 1,20 m${c.vip?` y vigas de piso de ${c.vip.n} cada 60 cm`:''}, para ${f(c.w)} m de ancho.</p>`).join('')}<p class="nota">El peso baja por los cuatro pilares de esquina, pero las planchas laterales dan rigidez: cada corte debilita la caja. Es un prediseño. No revisa viento lateral, sismo ni soldaduras, y un profesional debe calcularlo antes de cortar.</p>`;
}
function guia(Mat){
  const m=M,z=m.Pz,b=m.bb,X=b.x1-b.x0,Y=b.y1-b.y0,ids=(...a)=>a,mm=p=>Mat.flatMap(g=>g.i).filter(x=>p.test(x.id)).map(x=>x.id),mu=m.mods.length>1;
  const g=[
  {n:1,t:'Terreno y fundación',p:['Confirma en la municipalidad qué permiso necesitas y qué distancias debes dejar al vecino.','Comprueba que el camión y la grúa pueden entrar y estacionar en suelo firme.',`Marca un rectángulo de ${f(X)} × ${f(Y)} m. Las dos diagonales deben medir ${f(Math.hypot(X,Y))} m.`,m.losa?`Compacta, pon grava y malla, y vacía la losa de ${f(m.aLo,1)} m² con los bordes reforzados.`:`Excava ${m.ap.length} apoyos de ${f(S.base)} × ${f(S.base)} m a ${f(S.ePil)} m de profundidad${S.tipoPil=='prefab'?', vacía las bases y asienta los pilares a plomo':' y vacía bases y pilares con su armadura'}.`,...pasoLadera(m.lad),'Deja embebidas las placas de apoyo y nivélalas todas a la misma altura.'],ojo:'Deja aire bajo el container. Si toca la tierra, el piso de acero se oxida y no se puede revisar.',i:ids('ppre','cem','conc','are','gra','grac','mal','pol','mold','fe10','fe6','pla')},
  {n:2,t:'Elegir el container',p:['Revísalo por dentro con la puerta cerrada: no debe entrar luz por ningún punto.','Mira esquinas, vigas inferiores y techo. Descarta golpes en los pilares y óxido que atraviese la plancha.','Comprueba que esté a escuadra y que las puertas cierren bien.','Pide la placa de identificación y pregunta qué carga llevó y con qué se trató el piso.'],ojo:'El piso original suele tener pesticidas. Séllalo con epóxico o cámbialo antes de habitar. Evita containers que llevaron químicos.',i:mm(/^c(20|40)/)},
  {n:3,t:'Traslado y montaje',p:[`La grúa debe levantar al menos ${fp(m.cg.grua)} kg a la distancia real desde el camión hasta el lugar.`,'Se iza siempre desde las cuatro esquinas.','Apoya cada esquina sobre su placa, corrige el nivel con suplementos de acero y suelda o aperna.',...(m.lat.tens?[`Cruza ${m.lat.tens} tensores de acero de 12 mm entre apoyos vecinos, en X y en ambos sentidos.`]:[]),...(m.pil.length||m.cols.length?[`Antes de subir el container de arriba, suelda los ${m.pil.length+m.cols.length} pilares de refuerzo en los puntos marcados en los planos.`]:[]),...(m.pisos>1?['Baja el container superior sobre sus puntos de apoyo y suéldalos todos antes de soltar la grúa.']:[])],ojo:'Nadie debe quedar bajo la carga. No se trabaja con viento fuerte ni cerca de líneas eléctricas.',i:ids('flete','uni','plp','tens')},
  {n:4,t:'Refuerzos y cortes',p:[...(m.con.length?['Suelda entre sí los containers que se tocan: por arriba, por abajo y en las esquinas.']:[]),...(m.cubs.length?['Suelda las vigas de techo y de piso del espacio entre containers.']:[]),'Marca cada abertura desde los planos, a 20 cm o más de los pilares.','Suelda primero el marco de tubo y corta la plancha después.','Lima los bordes y pinta con zinc cada corte y cada soldadura el mismo día.'],ojo:'Nunca cortes los pilares ni las vigas de las esquinas. Abre un hueco a la vez. Al cortar pintura antigua, usa máscara con filtro para humos metálicos y trabaja al aire libre.',i:[...mm(/^mT/),'dis','ele','zin','tapj']},
  {n:5,t:'Puertas y ventanas',p:['Mide cada abertura ya soldada antes de encargar las ventanas.','Instala con el borde inferior inclinado hacia fuera.','Sella todo el contorno por fuera y rellena el espacio con espuma por dentro.',...(m.con.length?['Coloca los tapajuntas entre containers y séllalos.']:[])],ojo:'Prueba con manguera antes de aislar. Después, una filtración queda escondida.',i:[...mm(/^(puerta|ventana)-/),'sel']},
  {n:6,t:'Techo',p:m.aTe?['Suelda los soportes a la viga superior, no a la plancha del techo.',`Fija las costaneras y los paneles con ${f(S.pend,0)} % de pendiente.`,'Deja abiertos los costados para que circule el aire, con malla contra insectos.','Instala canaleta y bajada lejos de los apoyos.']:['Quita el óxido y sella todas las uniones del techo.','Rellena las zonas hundidas donde se junta agua.','Aplica una membrana o pintura impermeable de color claro.'],ojo:'El techo del container es delgado y se deforma al pisarlo. Camina sobre tablones apoyados en las vigas y usa arnés.',i:ids('pan','cos','sop','tor','can','panc','cosc','cumc','tapc')},
  {n:7,t:'Instalaciones y aislamiento',p:['Conecta toda la estructura metálica a tierra.','Pasa electricidad y agua por la estructura interior, protegidas donde crucen metal.',S.lado=='dentro'?`Aplica ${f(S.eAis*100,0)} cm de aislante sobre toda la plancha, sin dejar metal a la vista.`:`Fija ${f(S.eAis*100,0)} cm de aislante por fuera y cúbrelo con el revestimiento.`,...(S.lado=='dentro'&&S.ais!='pur'?['Coloca la barrera de vapor por dentro y sella sus uniones.']:[]),'Aísla el piso por debajo antes de cerrar los costados.'],ojo:'El acero frío hace gotear la humedad del aire. Cualquier punto sin aislar se convierte en goteo, óxido y moho. Haz revisar las instalaciones antes de tapar.',i:[...mm(/^mC40|^mU40|^mW2/),'ais','aisp','bar','ele2','agu','rex']},
  {n:8,t:'Interior',p:['Levanta los tabiques y cierra muros y cielo.',...pasosInt(S,S.rtab=='quila'||S.lado=='dentro'&&[S.int,S.rcie].includes('quila'),S.rtab=='barro'||S.lado=='dentro'&&S.int=='barro'),'Sella el piso original y coloca el piso terminado.','Instala baño, cocina y puertas interiores.','Pon extractor en baño y cocina, y una entrada de aire en cada dormitorio.'],ojo:'Un container es casi hermético. Sin ventilación se acumulan humedad y gases: no uses estufas de llama abierta e instala detectores de humo y monóxido de carbono.',i:['terc','aisc','ciec','vidc','murc','pisc',...mm(/^mC60|^mU60|^mW3/),...IDS_INT,'yes','yeh','ait','epo','pis','gua','pin','pint','ban','coc']},
  {n:9,t:'Exterior y terminaciones',p:[S.lado=='dentro'?'Lija el óxido, aplica anticorrosivo y dos manos de esmalte. Un color claro calienta menos.':'Termina el revestimiento y sus esquinas.',...(m.aDk?['Coloca las tablas de la terraza con 5 mm de separación.']:[]),...(m.pisos>1?['Instala la escalera exterior con descanso y baranda.']:[]),'Aleja el agua de lluvia de los apoyos.','Cada año, revisa sellos y retoca los puntos de óxido.'],ojo:null,i:['lij','ant','pex','deck',...mm(/^esc/)]}];
  g.forEach(e=>{e.zz=[];e.ii=deLista(Mat,e.i)});return g;
}
/** Limpia un proyecto que viene de un archivo: solo claves conocidas, con su tipo y dentro de los límites. */
function sana(x){const n=completa({});for(const k in DEF){if(typeof DEF[k]=='number'&&isFinite(x[k]))n[k]=LIM[k]?num(x[k],LIM[k]):+x[k];else if(typeof DEF[k]=='boolean')n[k]=!!x[k]}
      FORM.forEach(g=>(g.c||[]).forEach(c=>{if(Array.isArray(c[2])&&c[2].some(o=>o[0]==x[c[0]]))n[c[0]]=x[c[0]]}));n.nombre=String(x.nombre||'').slice(0,60);
      for(const k in DEF.disp)if(Array.isArray(x.disp?.[k]))n.disp[k]=[...new Set(x.disp[k].map(Number).filter(v=>v>=1&&v<=15))].slice(0,12).sort((a,b)=>a-b);
      const pos=v=>num(v,[-40,40])??0,L=x.mods.slice(0,12).filter(m=>TC[m.t]);if(!L.length)throw 0;n.mods=L.map(m=>({t:m.t,x:pos(m.x),y:pos(m.y),r:m.r?1:0,n:Math.round(num(m.n,[0,2])??0),cir:m.cir=='I'?'I':'D',pil:m.pil?1:0,rec:(m.rec||[]).slice(0,12).filter(r=>REC[r.k]).map(r=>R(r.k,num(r.l,[.5,12])??3,{ab:[0,1,2].includes(r.ab)?r.ab:0,pas:r.pas?1:0}))})).map(m=>m.rec.length?m:{...m,rec:[R('estar',3)]});
      const idx=v=>Number.isInteger(v)&&v>=0&&v<L.length,v=(o,ks)=>Object.fromEntries(ks.map(k=>[k,num(o[k],LV[k])??1]));n.vanos=(x.vanos||[]).slice(0,60).filter(o=>idx(o.m)&&'IDFP'.includes(o.c)).map(o=>({m:o.m,c:o.c,t:['puerta','abierto'].includes(o.t)?o.t:'ventana',...v(o,['w','h','z','x'])}));n.pasos=(x.pasos||[]).slice(0,30).filter(o=>idx(o.a)&&idx(o.b)&&o.a!=o.b).map(o=>({a:o.a,b:o.b,p:o.p?1:0,...v(o,['w','x'])}));n.cub=(x.cub||[]).slice(0,12).filter(o=>idx(o.a)&&idx(o.b)&&o.a!=o.b).map(o=>({a:o.a,b:o.b,uso:['interior','cochera'].includes(o.uso)?o.uso:'terraza',ini:num(o.ini,[0,12])??0,lar:num(o.lar,[1,12.2])??4,fr:['vidrio','muro'].includes(o.fr)?o.fr:'abierto',fo:['vidrio','muro'].includes(o.fo)?o.fo:'abierto'}));return n}
let capa='fuera';
FORM.forEach(g=>(g.c||[]).forEach(c=>{if(typeof c[2]=='number')LIM[c[0]]=[c[2],c[3]]}));
const id=x=>x,ton=x=>f(x/1000,1)+' t';
const app=calculadora({
  clave:'casaC',app:'casa-container',archivos:{copia:'casas-container.json',csv:'materiales-casa-container.csv'},
  S:()=>S,pon:ponS,M:()=>M,inicial:()=>clon(DEF),completa,sana,modelo,materiales,area:m=>m.aPiso+m.aAlt,
  calcula(){ponM(modelo(S));if(capa.startsWith('dentro')&&+capa.slice(6)>=M.pisos)capa='fuera'},
  armaForm,muestra(){resumen();pesoHTML()},alCambiar(){vista=null;fam=null},
  laminas,guia,
  cortes:()=>Object.keys(M.compra).length?{compra:M.compra,orden:Object.keys(M.compra),piezas:M.piezas,nom:NOM,col:'Pieza',nota:p=>p.tr?`Se arma con ${p.tr.map(l=>f(l)).join(' + ')} m`:'',intro:M.emp?`<p class="nota">${M.emp} uniones en soleras y piezas largas. Altérnalas para que no queden alineadas.</p>`:''}:null,
  camara,pitchMax:1.4,escena:arma3D,pinta:(cv,c,k)=>dibuja(cv,c,k,capa),capa:()=>capa,ponCapa:c=>{capa=c;camara.pitch=c=='fuera'?.42:.85},
  titulo:()=>`${S.nombre}: ${txMods(S)}, ${f(M.aPiso+M.aAlt,1)} m² interiores`,ficha:txMods,
  filas:[['Containers',x=>txMods(x.S),id],['Área interior',x=>x.m.aPiso+x.m.aAlt,x=>f(x,1)+' m²','max'],['Altura libre',x=>x.m.hfMin,x=>f(x)+' m','max'],['Acero de refuerzo',x=>x.m.kgT,x=>fp(x)+' kg','min'],['Peso de la casa',x=>x.m.cg.casa,ton,'min'],['Apoyos',x=>x.m.losa?'Losa':x.m.ap.length,id],['Sobretecho',x=>x.m.aTe,x=>x?f(x,1)+' m²':'No']],
  corrige(s){const c=corrige(s);return{S:c,cambios:difiere(s,c),avisos:modelo(c).av.length}},
  sinArreglo:'Los avisos que quedan dependen de cambiar la distribución, el tamaño de una abertura o los largos disponibles.',
  modelos(k){sel=0;const mo=MODELOS.find(x=>x.id==k);return{S:desdeModelo(mo,S),tit:`Modelo ${mo.n} cargado: ${mo.d.toLowerCase()}.`}}
});
(()=>{const e=$('#editor');let a=null;const pt=v=>{const k=e.getScreenCTM().inverse();return[v.clientX*k.a+k.e,-(v.clientY*k.d+k.f)]};
  e.addEventListener('pointerdown',v=>{const g=v.target.closest('[data-i]');if(!g)return;v.preventDefault();sel=+g.dataset.i;const p=pt(v),m=S.mods[sel];a={dx:p[0]-m.x,dy:p[1]-m.y,x:m.x,y:m.y,mov:0};e.setPointerCapture(v.pointerId);editor()});
  e.addEventListener('pointermove',v=>{if(!a)return;const p=pt(v),m=S.mods[sel],w=q=>q.r?TC[q.t].L:A,h=q=>q.r?A:TC[q.t].L;let x=Math.round((p[0]-a.dx)*10)/10,y=Math.round((p[1]-a.dy)*10)/10,bx=.35,by=.35;
    S.mods.forEach((q,j)=>{if(j==sel)return;for(const c of [q.x,q.x+w(q),q.x-w(m),q.x+w(q)-w(m),q.x+w(q)/2-w(m)/2]){const d=Math.abs(p[0]-a.dx-c);if(d<bx){bx=d;x=c}}for(const c of [q.y,q.y+h(q),q.y-h(m),q.y+h(q)-h(m),q.y+h(q)/2-h(m)/2]){const d=Math.abs(p[1]-a.dy-c);if(d<by){by=d;y=c}}});
    if(x==m.x&&y==m.y)return;if(!a.mov)app.recuerda();a.mov=1;m.x=Math.max(-40,Math.min(40,x));m.y=Math.max(-40,Math.min(40,y));ponM(modelo(S,true));editor()});
  const fin=()=>{if(!a)return;const mv=a.mov;a=null;if(mv){vista=null;app.render();app.armaForm();resumen();app.muestraCambios('Container movido.',[])}};e.addEventListener('pointerup',fin);e.addEventListener('pointercancel',fin)})();
$('#form').addEventListener('input',e=>{const t=e.target,d=t.dataset;
  if(d.k){let v=t.value;if(LIM[d.k]){v=num(v,LIM[d.k]);if(v===null)return}S[d.k]=v}
  else if(d.md){const m=S.mods[d.md];if(d.p=='x'||d.p=='y'){const n=num(t.value,[-40,40]);if(n===null)return;m[d.p]=n;pega(+d.md)}else m[d.p]=['n','r','pil'].includes(d.p)?+t.value:t.value;if(['t','r','n','cir','pil'].includes(d.p)){pega(+d.md);vista=null;app.limpia();app.render();app.armaForm();resumen();return}vista=null}
  else if(d.rm){const [i,j]=d.rm.split(',').map(Number),r=S.mods[i].rec[j];if(d.p=='l'){const n=num(t.value,[.5,12]);if(n===null)return;r.l=n}else if(d.p=='ab')r.ab=+t.value;else r.k=t.value}
  else if(d.pa){const p=S.pasos[d.pa];if(d.p=='ab')[p.a,p.b]=t.value.split(',').map(Number);else if(d.p=='p')p.p=+t.value;else{const n=num(t.value,d.p=='w'?[.6,11]:[0,12.2]);if(n===null)return;p[d.p]=n}}
  else if(d.cu){const c=S.cub[d.cu];if(d.p=='ab')[c.a,c.b]=t.value.split(',').map(Number);else if(d.p=='ini'||d.p=='lar'){const n=num(t.value,d.p=='ini'?[0,12]:[1,12.2]);if(n===null)return;c[d.p]=n}else{c[d.p]=t.value;if(d.p=='uso'){const x=t.value=='interior'?'vidrio':'abierto';c.fr=c.fo=x;app.limpia();app.render();app.armaForm();resumen();return}}}
  else if(d.v){const o=S.vanos[d.v];if(LV[d.p]){const n=num(t.value,LV[d.p]);if(n===null)return;o[d.p]=n}else if(d.p=='m'){o.m=+t.value;app.limpia();app.render();app.armaForm();resumen();return}else o[d.p]=t.value}
  else return;app.limpia();app.actualiza()});
$('#form').addEventListener('change',e=>{const t=e.target,d=t.dataset;if(d.otro){if(agregaLargo(S.disp,d.otro,t.value)){app.armaForm();app.actualiza()}return}
  if(d.k&&LIM[d.k])t.value=S[d.k];else if(d.v&&LV[d.p]&&S.vanos[d.v])t.value=S.vanos[d.v][d.p];else if(d.md&&'xy'.includes(d.p)&&S.mods[d.md])t.value=red(S.mods[d.md][d.p])});
$('#form').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if(d.dk){cambiaLargo(S.disp,d.dk,+d.l)}
  else if(d.rt){const [i,j,k]=d.rt.split(','),r=S.mods[i].rec[j];r[k]=r[k]?0:1}
  else if(d.ra){const r=S.mods[d.ra].rec,u=M.mods[d.ra].amb.slice(-1)[0];if(u)r[r.length-1].l=red(Math.max(.8,(u.u1-u.u0)/2));r.push(R('dorm',3))}
  else if(d.rq){const [i,j]=d.rq.split(',').map(Number);if(S.mods[i].rec.length>1)S.mods[i].rec.splice(j,1)}
  else if(d.mq){sel=+d.mq;edita('quita');return}
  else if(d.qk)S.cub.splice(+d.qk,1);
  else if(d.ac=='mascub'){const p=M.mods.flatMap((a,i)=>M.mods.slice(i+1).map(b=>[a,b])).find(([a,b])=>a.n==b.n&&frente(a,b)&&!S.cub.some(c=>c.a==a.i&&c.b==b.i))||[M.mods[S.cub[0].a],M.mods[S.cub[0].b]],g=frente(...p);S.cub.push(Cu(p[0].i,p[1].i,'terraza',0,red(g.j-g.i),'abierto','abierto'))}
  else if(d.ac=='maspaso'){const c=M.con[0];S.pasos.push({a:c.a.i,b:c.b.i,x:red((c.j-c.i)/2),w:Math.min(2.4,red(c.j-c.i-.5)),p:0})}
  else if(d.qp)S.pasos.splice(+d.qp,1);else if(d.q)S.vanos.splice(+d.q,1);
  else if(d.ac=='mas')S.vanos.push({m:0,c:'D',t:'ventana',w:1,h:1,z:1,x:1.5});else return;
  app.limpia();app.render();app.armaForm();resumen()});
$('#deditor').addEventListener('click',e=>{const b=e.target.closest('[data-ed]');if(b)edita(b.dataset.ed)});
$('#medidas').addEventListener('click',e=>{const b=e.target.closest('[data-fam]');if(b){fam=b.dataset.fam;modelosHTML()}});
app.arranca();
