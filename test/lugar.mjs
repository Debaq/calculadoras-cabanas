import { chromium } from 'playwright-core';
// Mi terreno de punta a punta, con mapa y alturas reales: node test/lugar.mjs URL carpeta [ancho]
const U=process.argv[2].replace(/\/?$/,'/'),d=process.argv[3],W=+(process.argv[4]||390),b=await chromium.launch({executablePath:'/usr/bin/chromium'}),c=await b.newContext({viewport:{width:W,height:W>900?850:780},deviceScaleFactor:W>900?1:2,isMobile:W<900,hasTouch:W<900,serviceWorkers:'block'}),g=await c.newPage(),er=[];g.setDefaultTimeout(9000);
g.on('pageerror',e=>er.push(e.stack.slice(0,300)));g.on('console',m=>m.type()=='error'&&er.push(m.text().slice(0,200)));
const foto=(n,f=true)=>g.screenshot({path:`${d}/${W}-${n}.png`,fullPage:f}),mide=async n=>{const r=await g.evaluate(()=>[document.documentElement.scrollWidth-innerWidth,(document.body.innerText.match(/NaN|undefined|Infinity/g)||[]).length]);if(r[0]>1||r[1])console.log('MAL',n,r)};
await g.goto(U+'cabana.html');await g.waitForTimeout(300);await g.fill('#nombre','Cabaña prueba');await g.waitForTimeout(500);
await g.goto(U+'lugar.html');await g.evaluate(()=>document.querySelector('#dir').open=true);await g.fill('#coord','-39.3012, -71.9034');await g.press('#coord','Enter');await g.locator('#coord').blur();await g.waitForTimeout(1200);await g.evaluate(()=>scrollTo(0,0));
const m=await g.locator('#mapa').boundingBox();for(const [x,y] of [[.2,.2],[.8,.15],[.85,.8],[.25,.85]]){await g.mouse.click(m.x+m.width*x,m.y+m.height*y);await g.waitForTimeout(350)}
console.log(await g.textContent('#guia'));await g.click('[data-a=cierra]');await g.waitForSelector('[data-a=sigue]');await g.waitForTimeout(900);await foto('1terreno');await mide('terreno');
await g.click('[data-a=sigue]');await g.click('#busca');await g.waitForTimeout(900);await foto('2casa');await mide('casa');
let t=Date.now();await g.click('#busca');console.log('buscar ms',Date.now()-t);
await g.click('nav [data-t=equipos]');await g.click('[data-a=ubica]');await g.click('[data-pon=eol]');await g.waitForTimeout(900);await foto('4equipos');await mide('equipos');
await g.click('nav [data-t=sol]');await g.waitForTimeout(300);await foto('3sol');await mide('sol');await g.click('[data-z=todo]');await g.waitForTimeout(200);await g.locator('#cerro').screenshot({path:`${d}/${W}-3b.png`});
await g.click('[data-z=cerca]');await g.click('#anda');await g.waitForTimeout(900);await g.click('#anda');console.log(await g.textContent('#horat'),await g.textContent('#ahora'));
await g.click('nav [data-t=final]');await foto('5final');await mide('final');await g.click('[data-a=pasatodo]');
console.log(await g.evaluate(()=>{const j=k=>JSON.parse(localStorage.getItem(k)),i=j('instal'),s=j('sitio');return JSON.stringify({desn:j('cabana').S.desn,baja:j('cabana').S.bajaA,src:i.src,fgen:i.fgen,lfosa:i.lfosa,leo:i.leo,ter:j('terreno').lat,az:s.az,kb:localStorage.getItem('sitio').length,lejos:s.lejos.filter((_,i)=>i%9==0),z:[Math.min(...s.malla.z),Math.max(...s.malla.z)],eq:Object.keys(s.eq)})}));
await g.goto(U+'cabana.html');await g.waitForTimeout(400);console.log('cabaña: desn',await g.evaluate(()=>document.querySelector('[data-k=desn]')?.value));await g.goto(U+'instalaciones.html');console.log('instal',await g.evaluate(()=>[document.querySelector('#s-src').value,document.querySelector('#n-leo')?.value]));
await g.goto(U+'lugar.html');await g.waitForTimeout(500);console.log('recarga',await g.textContent('#guia'),er);await b.close()
