/** Casa en A: láminas en SVG. */
import { hoja as lienzo } from '../comun/hoja';
import { lineaSuelo } from '../comun/hoja';
import { f } from '../comun/util';
import { M, S } from './estado.js';
import { ACERO, ESP_PISO, esA } from './modelo.js';

export const colS=(k,a=C.p)=>esA(k)?'#c3ced4':a;
export const C={t:'#14302b',g:'#8aa09a',tz:'#1b57c4',p:'#e2bb74',p2:'#8d6526',v:'#cfe3ee',m:'#eef3f1',s:'#cbbf9f'};
/** Lienzo común con los colores de esta casa. */
const hoja = (x0, x1, y0, y1, pad, cw) => lienzo(x0, x1, y0, y1, pad, cw, S.cotasPl, C, false);
export function cama(g,x,y,w,l,dir){ // dir: cabecera arriba 'a' o derecha 'd'
  g.rc(x,y,w,l,'#fff',C.g,1);
  if(dir=='a'){for(const i of [0,1])g.rc(x+w*(.08+i*.46),y+l*.05,w*.38,l*.16,C.m,C.g,.8);g.ln(x,y+l*.3,x+w,y+l*.3,C.g,.8)}
  else{for(const i of [0,1])g.rc(x+w*.79,y+l*(.08+i*.46),w*.16,l*.38,C.m,C.g,.8);g.ln(x+w*.7,y,x+w*.7,y+l,C.g,.8)}
}
export function planta(cw){
  const {W,L,T}=S,m=M,v=y=>L-y,g=hoja(-W/2,W/2,-S.at,L+Math.max(T,S.af),{l:5,r:5,t:3.2,b:3.4},cw),wi=m.Wi/2,e=m.h(S.secPan);
  if(T>0){g.rc(-W/2,v(0),W,T,'#f6f0e3',C.p2,1);for(let y=.14;y<T;y+=.14)g.ln(-W/2,v(-y),W/2,v(-y),C.s,.5)}
  g.rc(-W/2,0,W,L,'#fff',C.t,1);
  g.rc(-W/2,0,W/2-wi,L,C.m,C.g,.6);g.rc(wi,0,W/2-wi,L,C.m,C.g,.6);
  m.ys.forEach(y=>{for(const s of [-1,1])g.rc(s*W/2,v(y+m.b*S.capas),-s*(W/2-wi),m.b*S.capas,colS(S.secPar),C.p2,.6)});
  // límite de altura útil
  const xu=m.anchoInt(S.hm)/2;for(const s of [-1,1])g.ln(s*xu,v(e),s*xu,v(L-e),C.g,.8,[5,4]);
  // muros con vanos
  for(const c of ['F','P']){
    const y0=c=='F'?0:L-e;g.rc(-wi,v(y0+e),2*wi,e,C.t,C.t,.6);
    S.vanos.filter(q=>q.c==c&&(q.t=='puerta'||q.z<1.7)).forEach(q=>{
      const x=q.x-q.w/2;g.rc(x,v(y0+e),q.w,e,'#fff',C.t,.8);
      if(q.t=='puerta'){const dob=q.w>1.2,r=dob?q.w/2:q.w,yb=c=='F'?e:L-e,dn=c=='F'?-1:1,sw=c=='F'?1:0;
        g.pa(`M ${x} ${v(yb)} L ${x} ${v(yb)+dn*r} A ${r} ${r} 0 0 ${sw} ${x+r} ${v(yb)}`.replace(/ 0 0 (\d) /,(_,s)=>` 0 0 ${s/100} `),'none',C.t,.9);
        if(dob)g.pa(`M ${x+q.w} ${v(yb)} L ${x+q.w} ${v(yb)+dn*r} A ${r} ${r} 0 0 ${(1-sw)/100} ${x+r} ${v(yb)}`,'none',C.t,.9)}
      else{g.rc(x,v(y0+e),q.w,e,C.v,C.t,.8);g.ln(x,v(y0+e/2),x+q.w,v(y0+e/2),C.t,.8)}
    });
  }
  const yz=L-m.Dz,t=.11;let cocX=null,cocY=0;
  if(m.zonas){
    const yb=v(L-e);
    // ducha, inodoro, lavamanos
    const xd=m.xdiv,sx=xd-t/2-.82;g.rc(sx,yb+.03,.8,.8,'#fff',C.g,1);g.ln(sx,yb+.03,sx+.8,yb+.83,C.g,.6);g.ln(sx+.8,yb+.03,sx,yb+.83,C.g,.6);
    const xi=Math.max(-wi+.62,sx-.35);if(sx-xi>.25){g.rc(xi-.19,yb+.03,.38,.18,'#fff',C.g,1);g.ci(xi,yb+.42,.19,'#fff',C.g,1)}
    if(m.Dz>1.7){g.rc(xi-.28,v(yz)-t/2-.44,.5,.4,'#fff',C.g,1);g.ci(xi-.03,v(yz)-t/2-.24,.13,C.m,C.g,.8)}
    if(S.dist=='dorm'){const lb=1.9,wbd=1.4,xb=wi-.3-lb;if(xb>xd+.15&&m.Dz>1.8)cama(g,xb,yb+Math.max(.05,(m.Dz-e-wbd)/2-.15),lb,wbd,'d')}
    // tabiques con puertas de 0,80
    const p1=xd-.1-.8,p2=xd+.1;
    for(const [a,b] of [[-wi,p1],[p1+.8,p2],[p2+.8,wi]])if(b>a)g.rc(a,v(yz)-t/2,b-a,t,C.t,C.t,.5);
    g.rc(xd-t/2,yb,t,m.Dz-e,C.t,C.t,.5);
    for(const [x,s] of [[p1,0],[p2,0]]){const Y=v(yz);g.pa(`M ${x} ${Y} L ${x} ${Y-.8} A 0.8 0.8 0 0 0.01 ${x+.8} ${Y}`,'none',C.t,.9)}
    cocX=p2+.95;cocY=v(yz)+t/2;
  }else{cocX=.3;cocY=v(L-e)}
  const cocF=wi-.9/m.tan;if(cocF-cocX>1.1){g.rc(cocX,cocY,cocF-cocX,.6,'#fff',C.g,1);g.rc(cocX+.12,cocY+.12,.42,.34,C.m,C.g,.8);
    for(const i of [0,1])for(const j of [0,1])g.ci(cocF-.45+i*.25,cocY+.18+j*.24,.08,'none',C.g,.8)}
  // estar
  const libre=(m.La?Math.min(m.yAlt,L-m.Dz):L-m.Dz);
  if(libre>2.3){const xs=wi-.85;g.rc(xs-.5,v(e+.5)-1.8,.85,1.8,'#fff',C.g,1);g.rc(xs+.13,v(e+.5)-1.8,.22,1.8,C.m,C.g,.8);g.ln(xs-.5,v(e+.5)-.9,xs+.13,v(e+.5)-.9,C.g,.8);g.rc(xs-1.25,v(e+.5)-1.35,.45,.9,'#fff',C.g,1)}
  if(m.La){
    g.ln(-wi,v(m.yAlt),wi,v(m.yAlt),C.t,1,[9,3,2,3]);
    const x=S.xEsc-m.anEsc/2,y0=v(m.yTop);g.rc(x,y0,m.anEsc,m.run,'#fff',C.t,1);
    for(let i=1;i<m.pel;i++)g.ln(x,y0+m.run*i/m.pel,x+m.anEsc,y0+m.run*i/m.pel,C.t,.6);
    g.ln(S.xEsc,y0+m.run,S.xEsc,y0+.12,C.t,1);g.pl([[S.xEsc,y0+.04],[S.xEsc-.07,y0+.2],[S.xEsc+.07,y0+.2]],C.t,null);g.tx(S.xEsc,y0+m.run,'Sube',{dy:.85,s:.85});
    if(m.yAlt>.4)g.tx(-wi,v(m.yAlt),'Borde del altillo',{a:'start',dy:.8,s:.8});
  }
  m.clar.filter(c=>c.z<S.hl||!m.La||c.y<m.yAlt).forEach(c=>planClar(g,c,v));
  // nombres
  if(m.zonas){const ym=v(yz)-m.Dz*.42,xb=(-wi+m.xdiv)/2+.05;g.tx(xb,ym,'Baño',{b:1});g.tx(xb,ym,f((m.xdiv+wi)*m.Dz,1)+' m²',{dy:1.1,s:.85});
    const cama_=S.dist=='dorm'&&wi-2.2>m.xdiv+.15&&m.Dz>1.8,xo=cama_?wi-2.2+.67:(m.xdiv+wi)/2;const yo=cama_?m.h(S.secPan)+Math.max(.05,(m.Dz-m.h(S.secPan)-1.4)/2-.15)+.6:ym;g.tx(xo,yo,S.dist=='dorm'?'Dormitorio':'Bodega',{b:1,s:.88});g.tx(xo,yo,f((wi-m.xdiv)*m.Dz,1)+' m²',{dy:1.1,s:.85})}
  const ye=v(Math.max(.9,libre*.55)),xe=-wi*.62;g.tx(xe,ye,'Estar',{b:1});g.tx(xe,ye,f(m.Wi*(L-m.Dz),1)+' m²',{dy:1.1,s:.85});
  if(T>.6)g.tx(0,v(-T/2),`Terraza ${f(W*T,1)} m²`,{b:1});
  g.rc(-W/2,-S.at,W,m.LR,'none',C.g,.8,[3,3]);
  g.dh(-wi,wi,-S.at,-1,f(m.Wi)+' interior');g.dh(-W/2,W/2,L+Math.max(T,S.af),1);
  g.dv(0,L,-W/2,-1.7);if(T>0)g.dv(L,L+T,-W/2,-1.7);
  if(m.zonas){g.dv(0,v(yz),W/2,1.2);g.dv(v(yz),L,W/2,1.2)}
    return g.fin();
}
export function plantaAlt(cw){
  const {W,L}=S,m=M,v=y=>L-y,w=m.wl/2,g=hoja(-W/2,W/2,0,L,{l:5,r:3,t:3.2,b:3.4},cw);
  g.rc(-W/2,0,W,L,C.m,C.g,.8,[4,3]);
  m.ys.forEach(y=>{for(const s of [-1,1])g.rc(s*W/2,v(y+m.b),-s*(W/2-w),m.b,'#f3e3c3',C.s,.5)});
  if(m.yAlt>.02){g.rc(-w,v(m.yAlt),2*w,m.yAlt,'#fff',C.g,.8);g.ln(-w,v(m.yAlt),w,L,C.g,.5);g.ln(w,v(m.yAlt),-w,L,C.g,.5);if(m.yAlt>1.2)g.tx(0,v(m.yAlt*.28),'Vacío a planta baja',{s:.9})}
  g.rc(-w,0,2*w,m.La,'#fff',C.t,1.6);
  const xu=m.anchoInt(S.hl+S.hm)/2;if(xu>.1)for(const s of [-1,1])g.ln(s*xu,0,s*xu,m.La,C.g,.8,[5,4]);
  const bw=Math.min(1.6,m.wl-.5);if(bw>=.9&&m.La>2.3)cama(g,-bw/2,.2,bw,2,'a');
  const x=S.xEsc-m.anEsc/2,y0=v(m.yTop);g.rc(x,y0,m.anEsc,m.run,'#fff',C.t,1);for(let i=1;i<m.pel;i++)g.ln(x,y0+m.run*i/m.pel,x+m.anEsc,y0+m.run*i/m.pel,C.t,.5);
  if(m.hueco)g.rc(x,y0,m.anEsc,m.run,'none',C.t,2);
  else for(const [a,b] of [[-w,x],[x+m.anEsc,w]])if(b>a){g.ln(a,v(m.yAlt),b,v(m.yAlt),C.t,3)}
  m.clar.filter(c=>c.zt>S.hl).forEach(c=>planClar(g,c,v));
  g.tx(S.xEsc,y0+m.run,'Baja',{dy:.8,s:.85});
  g.tx(0,Math.min(m.La*.78,m.La-.3),`Altillo ${f(m.aAlt,1)} m²`,{b:1});
  g.dh(-w,w,0,-1);g.dh(-W/2,W/2,L,1);g.dv(0,m.La,-W/2,-1.7);if(m.yAlt>.3)g.dv(m.La,L,-W/2,-1.7);
  return g.fin();
}
export function base(g,x0,x1,baja=()=>0){ // terreno: cuánto bajó en cada punto del dibujo
  const z=ZT();if(M.lad.desn){lineaSuelo(g,x0,x1,u=>z+baja(u),C.t,C.g);return}g.ln(x0,z,x1,z,C.t,1.8);for(let x=x0;x<x1-.05;x+=.3)g.ln(x+.12,z,x,z+.12,C.g,.7);
}
export const ZT=()=>ESP_PISO+M.h(S.secPiso)+M.h(S.secMae)+S.hPil; // profundidad del terreno bajo el piso
export function parPoly(s,z0=0){const m=M,W=S.W;return[[s*W/2,0],[s*m.b/2,-(S.H-m.b/2*m.tan)],[s*m.b/2,-(S.H-m.b/2*m.tan-m.d/m.cos)],[s*m.Wi/2,0]]}
export function dibPil(g,x,z0,zt,bajo){ // z0: bajo la viga; zt: terreno
  const P=M.cg.P,col=S.tipoPil=='madera'?C.p:'#cfd6d3',b=P.B/2;
  if(S.tipoPil=='dado'){const y=zt+.15;if(P.post>0)g.rc(x-.045,z0,.09,y-.4-z0,C.p,C.t,.8);if(bajo)g.rc(x-b-.1,y,2*b+.2,.1,'#ddd6c4',C.g,.7);g.pl([[x-.1,y-.4],[x+.1,y-.4],[x+b,y],[x-b,y]],col,C.t,.8);return}
  if(bajo){if(S.tipoPil=='madera')g.rc(x-b,zt,2*b,S.ePil,'#e3e7e5',C.g,.7);else g.rc(x-b,zt+S.ePil-P.t,2*b,P.t,'#cfd6d3',C.t,.8)}
  g.rc(x-P.d/2,z0,P.d,zt-z0+(bajo?Math.max(0,S.ePil-P.t):0),col,C.t,.8);
}
export function corte(cw){
  const {W,H}=S,m=M,zt=ZT(),lb=x=>m.lad.baja(x,S.L/2),zm=Math.max(lb(-W/2),lb(W/2)),g=hoja(-W/2-.35,W/2+.35,-H,zt+zm+S.ePil,{l:4.6,r:4.8,t:1.5,b:3.4},cw),hp=m.h(S.secPiso),hm=m.h(S.secMae);
  base(g,-W/2-.35,W/2+.35,lb);
  for(let i=0;i<S.nb;i++){const x=-W/2+.08+i*(W-.16)/(S.nb-1);dibPil(g,x,ESP_PISO+hp+hm,zt+lb(x),true);g.rc(x-m.b,ESP_PISO+hp,2*m.b,hm,colS(S.secMae),C.t,.8)}
  g.rc(-W/2,ESP_PISO,W,hp,colS(S.secPiso,'#efd6a4'),C.t,.9);g.rc(-W/2,0,W,ESP_PISO,C.p2,C.t,.6);
  if(m.La){const z=m.zbAlt,a=m.anchoExt(z)/2,b=m.anchoExt(z+m.dj)/2;g.pl([[-a,-z],[a,-z],[b,-z-m.dj],[-b,-z-m.dj]],colS(S.secAlt,'#efd6a4'),C.t,.9);g.rc(-m.wl/2,-S.hl,m.wl,ESP_PISO,C.p2,C.t,.5)}
  {const z=m.zt,h=m.h(m.sTir),a=m.anchoExt(z)/2,b=m.anchoExt(z+h)/2;g.pl([[-a,-z],[a,-z],[b,-z-h],[-b,-z-h]],colS(m.sTir,'#efd6a4'),C.t,.9)}
  for(const s of [-1,1])g.pl(parPoly(s),colS(S.secPar),C.t,1.2);
  {const pr=m.piezas.find(p=>p.nom=='Par');if(pr.tr){const lc=m.lc.Par/2,P=(s,u,dd)=>[s*(W/2-u*m.cos-dd*m.sin),-(u*m.sin-dd*m.cos)];for(const s of [-1,1]){let u=0;const t=s<0?pr.tr:[...pr.tr].reverse();t.slice(0,-1).forEach(l=>{u+=l;const a=Math.max(m.d/m.tan,u-lc),b=Math.min(m.Lp-m.d*m.tan,u+lc);g.pl([P(s,a,.02),P(s,b,.02),P(s,b,m.d-.02),P(s,a,m.d-.02)],colS(S.secPar,'#c99a4b'),C.t,.9);g.ln(...P(s,u,0),...P(s,u,m.d),C.t,1.4,[3,2])})}}}
  g.rc(-m.b/2,-(H-.02),m.b,m.d,C.p2,C.t,.9);
  // persona de 1,70 m como referencia
  const px=-m.Wi*.16;if(m.altInt(px-.2)>1.75){g.ci(px,-1.58,.11,C.g,null);g.pa(`M ${px-.2} -1.38 L ${px+.2} -1.38 L ${px+.15} -0.75 L ${px+.12} 0 L ${px-.12} 0 L ${px-.15} -0.75 Z`,C.g,C.g,.5)}
  // ángulo
  const r=.95,ax=-W/2;g.pa(`M ${ax+r} 0 A ${r} ${r} 0 0 0 ${ax+r*m.cos} ${-r*m.sin}`,'none',C.tz,1);g.tx(ax+r*.98*Math.cos(m.th/2)+.28,-r*Math.sin(m.th/2)-.1,f(m.grados,1)+'°',{c:C.tz,b:1});
  // largo del par
  const off=2*g.fs/100,nx=m.sin,ny=-m.cos,p=[W/2+nx*off*.55,ny*off*.55],q=[nx*off*.55,-H+ny*off*.55];g.ln(...p,...q,C.tz,.9);
  g.tx((p[0]+q[0])/2+nx*.7*g.fs/100,(p[1]+q[1])/2+ny*.7*g.fs/100,`Par ${f(m.Lp)}`,{c:C.tz,r:m.grados});
  g.dv(-H,0,-W/2-.35,-1);if(m.La){const xx=m.Wi*.2;g.ln(xx,0,xx,-m.zbAlt,C.tz,.9);g.tx(xx-.75*g.fs/100,-m.zbAlt/2,f(m.zbAlt)+' libre',{c:C.tz,r:-90});
    g.dv(-S.hl,0,W/2+.35,1.2)}
  g.dv(0,zt+lb(W/2),W/2+.35,1.2);g.dh(-W/2,W/2,zt+zm+S.ePil,1);
  return g.fin();
}
export function fachada(c,cw){
  const {W,H}=S,m=M,sx=c=='F'?1:-1,zt=ZT(),pf=m.lad.perfil(c),g=hoja(-W/2-.35,W/2+.35,-H,zt+m.lad.desn,{l:4.6,r:4.6,t:1.5,b:3.6},cw),ent=vistaFach[c]=='entramado',vs=S.vanos.filter(v=>v.c==c),e=.1;
  base(g,-W/2-.35,W/2+.35,pf);if(m.lad.desn)m.lad.vistos(c).forEach(p=>dibPil(g,p.u,ESP_PISO+m.h(S.secPiso)+m.h(S.secMae),ESP_PISO+m.h(S.secPiso)+m.h(S.secMae)+p.h));
  for(let i=0;i<S.nb;i++){const x=-W/2+.08+i*(W-.16)/(S.nb-1);if(!m.lad.desn)dibPil(g,x,ESP_PISO+m.h(S.secPiso)+m.h(S.secMae),zt);g.rc(x-m.b,ESP_PISO+m.h(S.secPiso),2*m.b,m.h(S.secMae),colS(S.secMae),C.t,.7)}
  g.rc(-W/2,0,W,ESP_PISO+m.h(S.secPiso),'#efd6a4',C.t,.9);
  if(ent){
    const a=m.b/m.cos,wi=m.Wi/2;for(const s of [-1,1]){g.pl(parPoly(s),colS(S.secPar,'#efe0c0'),C.g,.7);g.pl([[s*wi,0],[0,-m.Hi],[0,-m.Hi+a],[s*(wi-m.b/m.sin),0]],colS(S.secPan),C.t,.7)}
    g.rc(-wi,-m.b,2*wi,m.b,colS(S.secPan),C.t,.7);
    m.entr[c].forEach(p=>g.rc(sx*p.x-m.b/2,-p.z1,m.b,p.z1-p.z0,colS(S.secPan),C.t,.7));
    vs.forEach(v=>{const x=sx*v.x-v.w/2,hd=m.h(S.secPan);g.rc(x-m.b,-(v.z+v.h+hd),v.w+2*m.b,hd,colS(S.secPan,C.p2),C.t,.7);if(v.z>0)g.rc(x,-v.z,v.w,m.b,colS(S.secPan),C.t,.7);
      g.rc(x,-(v.z+v.h),v.w,v.h,'#fff',C.t,.7);if(v.w<.7)return;g.tx(x+v.w/2,-(v.z+v.h/2),f(v.w)+' ×',{c:C.tz,s:.85,dy:-.5});g.tx(x+v.w/2,-(v.z+v.h/2),f(v.h),{c:C.tz,s:.85,dy:.5})});
  }else{
    g.pl([[-W/2,0],[0,-H],[W/2,0]],'#f0dfbb',C.t,1);
    for(let x=0;x<W/2-e/m.sin;x+=.16)for(const s of x?[-1,1]:[1]){const z=(W/2-x)*m.tan-e/m.cos;if(z>0)g.ln(s*x,0,s*x,-z,C.s,.7)}
    for(const s of [-1,1])g.pl([[s*W/2,0],[0,-H],[0,-H+e*1.6/m.cos],[s*(W/2-e*1.6/m.sin),0]],C.t,C.t,.8);
    vs.forEach(v=>{const x=sx*v.x-v.w/2;g.rc(x-.05,-(v.z+v.h+.05),v.w+.1,v.h+(v.z>0?.1:.05),'#fff',C.t,.9);g.rc(x,-(v.z+v.h),v.w,v.h,C.v,C.t,.9);
      if(v.w>1.2||v.t!='puerta')g.ln(x+v.w/2,-(v.z+v.h),x+v.w/2,-v.z,C.t,1);
      if(v.t=='puerta')g.ci(x+(v.w>1.2?v.w/2+.09:.09),-(v.z+1),.03,C.t,null)});
    // niveles de vanos
    vs.forEach(v=>{const x=sx*v.x,y=-(v.z+v.h/2);if(v.w>=1)g.tx(x,y,`${f(v.w)} × ${f(v.h)}`,{c:C.tz,s:.82});else{g.tx(x,y,f(v.w)+' ×',{c:C.tz,s:.75,dy:-.42});g.tx(x,y,f(v.h),{c:C.tz,s:.75,dy:.42})}});
  }
  g.dv(-H,0,-W/2-.35,-1);g.dv(0,zt+pf(-W/2),-W/2-.35,-1);if(m.lad.desn)g.dv(0,zt+pf(W/2),W/2+.35,m.La?2.2:1);if(m.La)g.dv(-S.hl,0,W/2+.35,1.2,f(S.hl)+' altillo');g.dh(-W/2,W/2,zt+m.lad.desn,1.1);
  return g.fin();
}
export function planClar(g,c,v){const s=c.lado=='D'?1:-1,a=s*M.anchoExt(c.z)/2,z=s*M.anchoExt(c.zt)/2,y=v(c.y+c.w/2);g.rc(a,y,z-a,c.w,'none','#3f7d9b',1.1,[4,2]);g.ln(a,y,z,y+c.w,'#3f7d9b',.6);g.ln(z,y,a,y+c.w,'#3f7d9b',.6)}
export function lateral(cw,lado='D'){
  const {L,H,T}=S,m=M,zt=ZT(),q=lado=='D'?1:-1,A=-Math.max(T,S.af),Z=L+S.at,x0=Math.min(q*A,q*Z),x1=Math.max(q*A,q*Z),pf=m.lad.perfil(lado),zb=zt+m.lad.desn,g=hoja(x0,x1,-H,zb,{l:4.2,r:1.5,t:3.8,b:5.4},cw),z0=ESP_PISO+m.h(S.secPiso)+m.h(S.secMae);
  base(g,x0,x1,pf);if(m.lad.desn)m.lad.vistos(lado).forEach(p=>dibPil(g,p.u,z0,z0+p.h));else
  for(let i=0;i<m.npl;i++)dibPil(g,q*(-T+.08+i*(m.Lpl-.16)/(m.npl-1)),z0,zt);
  g.rc(-q*T,0,q*m.Lpl,z0,'#efd6a4',C.t,.9);g.ln(-q*T,ESP_PISO+m.h(S.secPiso),q*L,ESP_PISO+m.h(S.secPiso),C.t,.7);
  g.rc(-q*S.af,-H,q*m.LR,H+.03,'#dfe7e4',C.t,1.3);
  if(S.cub=='metal'){const n=Math.ceil(m.LR/S.anchoPanel-1e-6);for(let i=1;i<n;i++)g.ln(q*(-S.af+i*S.anchoPanel),-H,q*(-S.af+i*S.anchoPanel),.03,C.t,.8)}
  else for(let z=.2;z<H;z+=.2)g.ln(-q*S.af,-z,q*Z,-z,C.g,.6);
  g.rc(-q*S.af,-H-.02,q*m.LR,.14,C.t,C.t,.6);
  m.clar.filter(c=>c.lado==lado).forEach(c=>{const x=q*c.y-c.w/2;g.rc(x-.05,-c.zt-.05,c.w+.1,c.zt-c.z+.1,'#fff',C.t,.9);g.rc(x,-c.zt,c.w,c.zt-c.z,C.v,C.t,.9);g.tx(q*c.y,-c.z,f(c.z),{c:C.tz,s:.85,dy:1})});
  g.dh(-q*S.af,q*Z,-H,-1);if(T>0)g.dh(-q*T,0,zb,1.1);g.dh(0,q*L,zb,1.1);if(T>0)g.dh(-q*T,q*L,zb,2.1);g.dv(-H,zt+pf(x0),x0,-1);
  g.tx(-q*S.af,-H,'Frente',{a:q>0?'start':'end',dy:-1.0,s:.85});
  return g.fin();
}
export function fundacion(cw){
  const {W,L,T}=S,m=M,v=y=>L-y,g=hoja(-W/2,W/2,0,L+T,{l:5,r:3,t:3.2,b:3.4},cw),rb=m.cg.P.B/2;
  g.rc(-W/2,0,W,m.Lpl,'none',C.t,1);
  m.yj.forEach(y=>g.rc(-W/2,v(y+m.b),W,m.b,'#f3e3c3',C.s,.5));
  for(let i=0;i<S.nb;i++){const x=-W/2+.08+i*(W-.16)/(S.nb-1);g.rc(x-m.b,0,2*m.b,m.Lpl,colS(S.secMae),C.p2,.8);
    for(let j=0;j<m.npl;j++){const y=v(-T+.08+j*(m.Lpl-.16)/(m.npl-1));if(S.tipoPil=='madera')g.ci(x,y,rb,'none',C.g,.9);else g.rc(x-rb,y-rb,2*rb,2*rb,'none',C.g,.9);g.ci(x,y,Math.max(.08,m.cg.P.d/2),C.t,'#fff',1)}}
  if(m.lad.desn)m.lad.p.forEach(p=>g.tx(p.x,v(p.y),f(p.h),{dy:-1.1,s:.85,b:1}));
  if(T>0)g.ln(-W/2,L,W/2,L,C.t,1,[8,4]);
  const xs=i=>-W/2+.08+i*(W-.16)/(S.nb-1),yp=j=>v(-T+.08+j*(m.Lpl-.16)/(m.npl-1));
  g.dh(xs(0),xs(1),0,-1);g.dh(-W/2,W/2,L+T,1);g.dv(yp(1),yp(0),-W/2,-.8);g.dv(0,m.Lpl,-W/2,-1.9);
  g.tx(W/2+1.5*g.fs/100,m.Lpl/2,`Vigas de piso cada ${f(m.sj)}`,{r:-90,s:.95});
  return g.fin();
}
export function detallePar(cw){
  const m=M,d=m.d,a=Math.max(.7,d/m.tan+.45),c=Math.max(.7,d*m.tan+.4),gap=.16,tot=a+gap+c,g=hoja(0,tot,0,d,{l:1.5,r:1.5,t:4.2,b:5.9},cw),z=d*.09;
  g.pl([[0,0],[a,0],[a-z,d*.35],[a+z,d*.65],[a,d],[d/m.tan,d]],colS(S.secPar),C.t,1.4);
  const s=a+gap;g.pl([[s,0],[tot,0],[tot-d*m.tan,d],[s,d],[s+z,d*.65],[s-z,d*.35]],colS(S.secPar),C.t,1.4);
  g.dh(0,tot,0,-1.1,`Borde exterior ${f(m.Lp,3)}`);
  g.ln(0,0,0,d,C.tz,.8,[4,3]);g.ln(tot,0,tot,d,C.tz,.8,[4,3]);
  g.tx(0,d,`Apoyo: ${f(90-m.grados,1)}°`,{a:'start',c:C.tz,b:1,dy:1.2});g.tx(tot,d,`Cumbrera: ${f(m.grados,1)}°`,{a:'end',c:C.tz,b:1,dy:1.2});
  g.tx(0,d,'desde la escuadra',{a:'start',c:C.tz,s:.9,dy:2.3});g.tx(tot,d,'desde la escuadra',{a:'end',c:C.tz,s:.9,dy:2.3});
  g.tx(a*.62,d/2,esA(S.secPar)?`C ${ACERO[S.secPar].n}: ${ACERO[S.secPar].h} mm`:`${S.secPar}: ${m.st.b} × ${m.st.h[S.secPar]} mm`,{s:.9});
  const pr=m.piezas.find(p=>p.nom=='Par');if(pr.tr)g.tx(tot/2,d,`${pr.tr.length} tramos: ${pr.tr.map(l=>f(l)).join(' + ')}`,{dy:5,s:.95});
  g.tx(tot/2,d,`Cantidad: ${2*m.n*S.capas} piezas`,{dy:3.7,b:1});
  return g.fin();
}
export const vistaFach={F:'acabado',P:'acabado'};
const NOTA={'Planta baja':()=>`El frente está abajo. Entre las líneas punteadas hay ${f(S.hm)} m de altura o más.`,'Planta de altillo':()=>`Entre las líneas punteadas hay ${f(S.hm)} m de altura o más.`,
  'Corte transversal':()=>`${M.n} marcos cada ${f(M.sep)} m. La figura mide 1,70 m.`,'Fundación y piso':()=>`${M.npil} pilotes con base de ${f(M.cg.P.B)} m. La línea discontinua separa casa y terraza.${M.lad.desn?' El número junto a cada pilote es cuánto sobresale del suelo, en metros.':''}`,'Fachada posterior':()=>'Vista desde atrás, por eso se invierte la posición de las ventanas.'};
const pieFach=c=>`<div class="seg" data-f="${c}"><button data-v="acabado" aria-pressed="${vistaFach[c]=='acabado'}">Acabado</button><button data-v="entramado" aria-pressed="${vistaFach[c]=='entramado'}">Entramado</button></div>`;
export function laminas(){
  const L=[['Planta baja',planta]];if(M.La)L.push(['Planta de altillo',plantaAlt]);
  L.push(['Corte transversal',corte],['Fachada frontal',w=>fachada('F',w),'F'],['Fachada posterior',w=>fachada('P',w),'P'],['Vista lateral derecha',w=>lateral(w,'D')],...(M.clar.some(c=>c.lado=='I')?[['Vista lateral izquierda',w=>lateral(w,'I')]]:[]),['Fundación y piso',fundacion],['Plantilla de corte del par',detallePar]);
  return L.map(([t,d,c])=>({t,d,nota:NOTA[t]?.(),pie:c&&pieFach(c)}));
}
