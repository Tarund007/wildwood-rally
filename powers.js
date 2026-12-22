'use strict';
// Cached brush textures are shared between the terrain, air, projectiles and hit effects.
// World positions are kept in course coordinates. Only the final draw is in screen space.
function createElements(c,g,position,reduced,img,plates){
 const {sin,cos,PI,abs,min,max,pow,sqrt}=Math,tau=PI*2;
 const clamp=v=>min(1,max(0,v)),smooth=v=>(v=clamp(v),v*v*(3-2*v)),fract=v=>v-Math.floor(v);
 let seed=27109;
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 function texture(w,h,fn){
  const bitmap=typeof OffscreenCanvas!=='undefined'&&typeof OffscreenCanvas.prototype.transferToImageBitmap==='function';
  const el=bitmap?new OffscreenCanvas(w,h):document.createElement('canvas');
  if(!bitmap){el.width=w;el.height=h}
  fn(el.getContext('2d'),w,h);return bitmap?el.transferToImageBitmap():el
 }
 function gradient(k,h,...colors){
  const m=k.createLinearGradient(0,0,0,h);colors.forEach((v,i)=>m.addColorStop(i/(colors.length-1),v));return m
 }
 function haze(hex){
  return texture(124,124,k=>{
   const m=k.createRadialGradient(62,62,0,62,62,62);
   for(const [stop,alpha] of [[0,'ff'],[.18,'bf'],[.42,'61'],[.71,'16'],[1,'00']])m.addColorStop(stop,hex+alpha);
   k.fillStyle=m;k.fillRect(0,0,124,124)
  })
 }
 function paint(k,col,edge,w=1){
  if(col){k.fillStyle=col;k.fill()}
  if(edge){k.strokeStyle=edge;k.lineWidth=w;k.stroke()}
 }
 function dot(k,x,y,r,col){k.beginPath();k.arc(x,y,r,0,tau);paint(k,col)}
 function stamp(k,im,x,y,w,h=w){k.drawImage(im,x-w*.5,y-h*.5,w,h)}
 function spin(k,im,x,y,w,h,r){
  k.save();k.translate(x,y);k.rotate(r);stamp(k,im,0,0,w,h);k.restore()
 }
 const palettes=[null,
  ['#24467fc4','#98e9ff47','#c3efff6e','#cbffff','#71ddff'],
  ['#0e0427fa','#23094abe','#7136a055','#d4a2ff','#973dfa'],
  ['#203b1a98','#bbeb4a17','#26700d66','#fff383','#b6f332'],
  ['#490e22d6','#83221381','#ff681458','#ffde80','#ff4811'],
  ['#062c61d9','#00a9c56a','#009dc383','#96ffff','#2aecff']
 ];
 const halos=palettes.map(p=>p&&haze(p[4])),white=haze('#fffdf2'),ink=haze('#10042a');
 const washes=palettes.map(p=>p&&texture(4,512,(k,w,h)=>{
  k.fillStyle=gradient(k,h,p[0],p[1],p[2]);k.fillRect(0,0,w,h)
 }));
 const flecks=Array.from({length:108},()=>[rand(),rand(),rand(),rand()]);
 const leaf=texture(64,32,k=>{
  k.beginPath();k.moveTo(0,17);k.quadraticCurveTo(28,-11,63,12);k.quadraticCurveTo(37,46,0,17);
  paint(k,gradient(k,32,'#f6ff81','#81c31a','#125828'));
  k.beginPath();k.moveTo(1,17);k.quadraticCurveTo(28,20,60,12);paint(k,null,'#fff39bab',1.7)
 });
 const flower=texture(48,48,k=>{
  k.translate(24,24);
  for(let i=0;i<6;i++){k.rotate(PI/3);k.beginPath();k.ellipse(0,-10,7.4,12,0,0,tau);paint(k,'#ff84aa','#fff4d9',1.7)}
  dot(k,0,0,7,'#ffcb27');dot(k,-2,-2,3,'#fffdd2')
 });
 const petal=texture(32,18,k=>{
  k.beginPath();k.moveTo(0,12);k.bezierCurveTo(2,-4,28,-1,31,11);k.quadraticCurveTo(12,22,0,12);paint(k,gradient(k,17,'#fff','#ffb8cc','#ed537b'))
 });
 const ice=texture(72,184,k=>{
  function facet(points,fill,edge){
   k.beginPath();for(let j=0;j<points.length;j+=2)k.lineTo(points[j],points[j+1]);k.closePath();paint(k,fill,edge,1.35)
  }
  facet([2,57,41,1,70,63,57,182,12,182],gradient(k,184,'#ffffff','#87eaffdd','#287edcda','#b2ffffab'),'#e2ffff');
  facet([2,57,41,1,24,70,13,178],'#ecffffcc');
  facet([24,70,41,1,70,63],'#9aeaff99','#ffffff');
  facet([24,70,70,63,57,182,37,174],'#247fcb52','#a9fffeee');
  facet([9,119,62,86,65,73],'#ffffff7c');
  facet([18,160,54,138,30,140],'#baffff9d')
 });
 const snow=texture(48,48,k=>{
  k.translate(24,24);k.beginPath();
  for(let i=0;i<6;i++){
   k.rotate(PI/3);k.moveTo(0,0);k.lineTo(0,22);k.moveTo(-6,17);k.lineTo(0,10);k.lineTo(6,17)
  }paint(k,null,'#f5ffff',2.9)
 });
 const pearl=texture(256,256,k=>{
  k.translate(128,128);
  const rim=k.createRadialGradient(0,0,0,0,0,123);
  for(const [q,col] of [[0,'#2cbbfe04'],[.67,'#26ceff18'],[.85,'#39ebe629'],[.94,'#31adff75'],[.988,'#beffffb6'],[1,'#35ffff23']])rim.addColorStop(q,col);
  const edge=k.createConicGradient(.7,0,0);
  ['#a9ffef','#f4a6ff','#80c8ff','#afffff','#fff8ef','#67a2e7','#8dffff'].forEach((col,i)=>edge.addColorStop(i/6,col));
  k.beginPath();k.arc(0,0,122,0,tau);paint(k,rim,edge,2.55);
  k.lineCap='round';
  for(const [r,a,b,w,col] of [[111,3.36,4.5,12,'#b1fdff61'],[111,3.62,4.19,6,'#ffffff'],[112,4.33,4.46,5,'#fff'],[115,.37,1.54,7,'#ffc8fa97'],[114,.75,1.15,3,'#fff'],[117,5.28,6.1,5,'#55f4ff9c']]){
   k.beginPath();k.arc(0,0,r,a,b);paint(k,null,col,w)
  }
  dot(k,-60,-76,7.1,'#fff');dot(k,-74,-58,3.5,'#f9ffff');dot(k,98,36,4,'#b0ffff')
 });
 const bubbles=texture(48,48,k=>k.drawImage(pearl,0,0,48,48));
 const ember=texture(48,48,k=>{
  stamp(k,halos[4],24,24,48);k.beginPath();k.ellipse(24,24,3.7,8,.14,0,tau);paint(k,'#ffe770')
 });
 // Layered billows and a pale core give each flame an asymmetric silhouette.
 const flames=Array.from({length:8},(_,j)=>texture(96,168,k=>{
  const u=tau*j/8;
  k.translate(48,163);
  for(let i=0;i<3;i++){
   const w=35-i*8,h=(146-i*33)*(1+.065*sin(u*2)),wave=20*sin(u+i*.24);
   k.beginPath();k.moveTo(0,0);k.bezierCurveTo(-1.65*w,-.14*h,-w*.25+wave,-.53*h,-w*.74+wave,-.64*h);
   k.quadraticCurveTo(-w*.13+wave,-.59*h,-.12*w,-.48*h);k.bezierCurveTo(-wave*.64,-h*.76,w*.42+wave,-.81*h,wave*.71,-h);
   k.bezierCurveTo(w*1.23+wave,-.66*h,w*.06,-.48*h,w*.77,-.35*h);
   k.quadraticCurveTo(w*1.49,-.07*h,0,0);
   paint(k,gradient(k,-h,...[['#ff9218fa','#ff4a00de','#fa210836'],['#fff8a9','#ffae00ef','#ff650069'],['#fffef0','#ffed4a','#ffcd2244']][i]))
  }
 }));
 const vortex=texture(352,352,k=>{
  k.translate(176,176);
  stamp(k,ink,0,0,352);stamp(k,ink,0,0,260);
  for(let j=0;j<55;j++){
   const a=rand()*tau,r=53+rand()*84;
   k.rotate(a);
   k.beginPath();k.moveTo(0,-r);k.bezierCurveTo(r*.7,-r,1.23*r,-.19*r,r*.48,r*.49);
   k.bezierCurveTo(r*.91,-.36*r,r*.53,-r*.82,0,-r);
   paint(k,['#8540ff6b','#b75fff56','#260950bd','#5010bb89','#d9c2ff55'][j%5])
  }
  stamp(k,ink,0,0,211)
 });
 // Short repeating strips are placed in world space. Clip against the ends
 // of each platform so roots, ice and surf never grow across a gap.
 const strips=[null];
 for(let id=1;id<=5;id++)strips.push(texture(1280,256,k=>{
  k.scale(2,2);

  if(id===1){
   k.beginPath();k.moveTo(0,77);
   for(let i=0;i<=640;i+=8)k.lineTo(i,72+sin(i*.09817)*2-rand()*3);
   k.lineTo(640,89);k.lineTo(0,89);paint(k,gradient(k,93,'#74dfff00','#a1edfe','#ffffff','#74e9ff00'));
   for(let i=0;i<98;i++){
    const x=rand()*640,len=4+pow(rand(),3)*38;
    k.beginPath();k.moveTo(x-5,76);k.lineTo(x,76+len);k.lineTo(x+4,77);paint(k,'#8ce8ffb8','#edffffad',.9)
   }
   for(let n=0;n<9;n++){
    const x=25+rand()*580;
    for(let i=-2;i<=2;i++)spin(k,ice,x+6*i,67,7+rand()*9,16+rand()*30,i*.24)
   }
  }else if(id===3){
   for(let i=0;i<159;i++){
    const x=rand()*640,y=81+sin(x*.0589)*3;
    spin(k,leaf,x,y,18+rand()*23,9+rand()*10,rand()*tau);
    if(i%9===0)stamp(k,flower,x,y-5,10+rand()*13)
   }
   for(let j=0;j<7;j++){
    const x=rand()*620;
    for(let i=0;i<6;i++)spin(k,leaf,x+sin(i*3)*5,85+i*6,15-i,10-i*.86,i%2?-2.29:-.91)
   }
  }else{
   for(let i=0;i<20;i++)stamp(k,halos[id],i*32+16,78,116,42+rand()*31);
   if(id===4)for(let j=0;j<178;j++){
    const x=rand()*640,y=74+rand()*11;
    dot(k,x,y,rand()*2.1,j%3?'#ffb321cc':'#fffbc58d')
   }
   if(id===5){
    for(let i=0;i<4;i++){
     k.beginPath();for(let x=0;x<=640;x+=3)k.lineTo(x,76+3*sin(x*PI/80+i)+2*sin(x*PI/20-i));
     paint(k,null,i%2?'#c1ffffae':'#fffdff91',1.46)
    }
   }
   if(id===2)for(let j=0;j<32;j++)stamp(k,ink,rand()*640,77,111,26+rand()*34)
  }
 }));
 const fog=texture(320,140,k=>{
  for(let i=0;i<29;i++)stamp(k,white,54+rand()*212,46+rand()*50,62+rand()*67,44+rand()*44)
 });
 const rays=texture(840,440,k=>{
  for(let i=0;i<21;i++){
   const x=rand()*670+155,w=4+rand()*44;
   k.beginPath();k.moveTo(x,0);k.lineTo(x+w,0);k.lineTo(x+w-160,440);k.lineTo(x-250,440);
   paint(k,gradient(k,440,'#fff69347','#dcff8c00'))
  }
 });
 const fire=img('combustion.webp'),tide=img('refraction.webp');
 function sheet(k,x,y,width,height,offset){
  if(!fire.naturalWidth||height<=1)return;
  const frame=Math.floor((step*27+offset)%36);
  k.drawImage(fire,frame%6*192,Math.floor(frame/6)*128,192,128,x-width*.5,y-height*.91,width,height)
 }
 const eclipse=texture(320,320,k=>{
  stamp(k,halos[2],160,160,320);stamp(k,halos[2],160,160,255);
  dot(k,160,160,73,'#e1cbff');dot(k,164,157,71,'#210f3f');stamp(k,white,115,216,47)
 });
 const flare=texture(368,120,k=>{
  stamp(k,white,184,60,368,7);stamp(k,white,184,60,171,19);stamp(k,white,184,60,60,60)
 });
 let w,h,t,amt,id,age,dir,zone,up,player,base,distance,step,pausedMotion;
 const light={color:0xffffff,power:0,x:0,y:0,sky:0,id:-1};
 function start(s,W,H,anchor,viewY){
  w=W;h=H;zone=s.zone;up=zone===3;player=s.me;distance=player.d;base=viewY;
  pausedMotion=reduced.matches;
  dir=anchor-distance;t=s.clock;step=t*(pausedMotion?.31:1);
  const p=s.weather;id=p&&s.t<p.end?p.id:0;
  age=id?s.t-p.start:0;amt=id?smooth(age*3.36)*smooth((p.end-s.t)*1.47):0;
  light.sky=amt;light.id=id;light.power=0;
  if(!id)return;
  const tone=palettes[id],impact=position(p.victim||player);
  light.x=impact.x;light.y=impact.y-64;light.color=parseInt(tone[4].slice(1),16);
  light.power=(.32*amt+.94*Math.exp(-abs(age-.21)*4))*(pausedMotion?.57:1);
  c.save();c.globalAlpha=amt;c.drawImage(washes[id],0,0,w,h);
  const x=w*(.62+.12*sin(step*.72)),height=up?h*.43:base+395;
  if(id===1){
   for(let j=0;j<4;j++){
    const p=fract(j*.267-step*.158);
    c.globalAlpha=amt*.24*sin(p*PI);stamp(c,fog,p*(w+500)-250,height-140+96*sin(j*8+t),812,188)
   }
  }else if(id===2){
   const mx=w*.736-26*sin(step*.38),my=h*(zone===1?.297:.245);
   c.globalAlpha=amt*(zone===1?.45:.92);stamp(c,eclipse,mx,my,zone===1?162:263);
   c.globalAlpha=amt*.39;stamp(c,halos[2],mx+26*sin(step),my+51,417,93);
   stamp(c,ink,mx+54*cos(step*.62),my+63,523,69);
   c.globalAlpha=amt*.51;stamp(c,halos[2],x,height+70,w,403)
  }else if(id===3){
   c.globalAlpha=amt*(zone===1?.51:.93);stamp(c,rays,x,h*.27,w*1.64,h*.9);
   c.globalAlpha=amt*.44;stamp(c,halos[3],x-140,height,w,600)
  }else if(id===4){
   c.globalAlpha=amt*.55;stamp(c,halos[4],x,height+60,w*1.43,720);
   for(let j=0;j<3;j++){
    c.globalAlpha=.27*amt;stamp(c,ink,w*(j*.49+.08*sin(step+j)),104+48*sin(j+step*.4),w*.8,501)
   }
  }else{
   c.globalAlpha=amt*.64;
   if(tide.naturalWidth){
    stamp(c,tide,w*.5+65*sin(step*.68),h*.17,w*1.26,h*.48);
    c.globalAlpha=amt*.26;stamp(c,tide,w*.45-38*sin(step),h*.18,w*1.21,h*.56)
   }
   c.globalAlpha=amt*.41;stamp(c,halos[5],x,height+148,w*1.57,587)
  }
  c.restore()
 }
 function floor(f){
  if(!amt)return;
  const l=f.x+dir,r=f.end+dir,y=f.y+base;
  if(l>w||r<0||y>h+140)return;
  const left=max(l,-32),right=min(r,w+32);
  c.save();c.globalAlpha=amt*.88;
  const strip=strips[id];
  for(let b=l+640*Math.floor((left-l)/640);b<right;b+=640){
   const begin=max(b,left),span=min(b+640,right)-begin;
   if(span>0)c.drawImage(strip,2*(begin-b),0,span*2,256,begin,y-78,span,128)
  }
  const spacing=[0,162,145,171,117,130][id];
  for(let j=max(0,Math.floor((left-l)/spacing));l+j*spacing<right;j++){
   const [u,v,z]=flecks[(j+f.zone*19)%108],x=l+(j+.18+.6*u)*spacing;
   if(x>right-8||x<left-30)continue;
   const pulse=sin(step*4+j*2.5);
   if(id===1){
    c.globalAlpha=amt*.36;stamp(c,fog,x+32*pulse,y-13-7*v,243,63)
   }else if(id===2){
    c.globalAlpha=.57*amt;stamp(c,halos[2],x,y-5+4*pulse,148,44);
    stamp(c,ink,x,y-6,212,55+27*v);
    c.globalAlpha=.29*amt;stamp(c,halos[2],x+22*pulse,y-17-13*v,124+u*71,22+v*29)
   }else if(id===3){
    c.globalAlpha=amt;const len=(23+z*31)*amt;
    sprout(c,x,y,15*pulse,len,v)
   }else if(id===4){
    c.globalAlpha=.74*amt;stamp(c,halos[4],x,y-10,128,81);
    sheet(c,x,y,116+u*85,amt*(65+z*76+pulse*15),j*17);
   }else{
    const p=fract(step*.83+v*5);
    c.globalAlpha=amt*(1-p);stamp(c,bubbles,x+9*pulse,y-8-p*55,12+18*u);
    stamp(c,white,x,y,157,12);
    const rad=9+46*p;
    c.beginPath();c.ellipse(x,y,rad,rad*.175,0,0,tau);paint(c,null,'#c0ffffaf',1.45)
   }
  }
  c.restore()
 }
 function sprout(k,x,y,dx,len,v){
  k.beginPath();k.moveTo(x,y);k.quadraticCurveTo(x-10,y-len*.62,x+dx,y-len);
  paint(k,null,'#376919',4);paint(k,null,'#b8e73d',1.5);
  spin(k,leaf,x-8+dx*.32,y-len*.49,22,11,.62);
  spin(k,leaf,x+3+dx*.45,y-len*.66,24,11,-.59);
  const size=(14+10*v)*clamp(len/24);
  stamp(k,flower,x+dx,y-len,size)
 }
 function air(){
  if(!amt)return;
  // Near particles pass in front of the runners. Distant ones scroll more slowly.
  const n=[0,92,59,62,78,36][id];
  c.save();g.save();
  for(let j=0;j<n;j++){
   const [u,v,q,r]=flecks[j],k=q>.74?g:c;
   let m=step*(.46+q*.75),x=w*fract(u-distance*.000068*q+.023*sin(m*2+v*29)),y=h*fract(v+m*.16);
   k.globalAlpha=amt*(.31+q*.64);
   if(id===1){
    x=w*fract(u-m*.19+sin(m*2+v*7)*.046);y=(h+44)*fract(v+m*.37)-22;
    if(j%6===0)spin(k,snow,x,y,9+q*13,9+q*13,m+v);
    else stamp(k,white,x,y,5+q*10)
   }else if(id===2){
    const f=fract(v-m*.13);y=f*h;k.globalAlpha*=sin(f*PI);
    stamp(k,halos[2],x,y,12+q*28);stamp(k,white,x,y,2+q*5)
   }else if(id===3){
    const len=11+q*19;
    spin(k,j%4===0?leaf:petal,x,y,len,len*(.12+.45*abs(cos(m*4+v))),r*8+sin(m*3))
   }else if(id===4){
    const f=fract(v+m*.32);y=h*(1-f);
    k.globalAlpha*=sin(f*PI);spin(k,ember,x,y,8+q*14,16+q*20,.45*sin(t+j))
   }else{
    y=(h+55)*fract(v-m*.19)-27;const d=5+q*q*30;
    stamp(k,bubbles,x,y,d,d*(1+.09*sin(m*6+j)))
   }
  }
  g.restore();c.restore()
 }
 function vine(k,x0,y0,x1,y1,bend,growth,thick,flowers){
  const dx=x1-x0,dy=y1-y0;
  const span=Math.hypot(dx,dy),n=max(2,min(14,Math.floor(span/27)));
  k.beginPath();k.moveTo(x0,y0);
  for(let j=1;j<=18;j++){
   const p=j*growth/18;
   k.lineTo(x0+p*dx,y0+p*dy+bend*sin(PI*p)+4*sin(p*9))
  }
  k.lineCap='round';k.lineJoin='round';
  paint(k,null,'#244515',thick+2.2);paint(k,null,'#66ae20',thick);paint(k,null,'#d4f455',thick*.31);
  for(let j=1;j<=n*growth;j++){
   const p=j/n,side=j%2?1:-1;
   const x=x0+p*dx,y=y0+p*dy+bend*sin(PI*p)+4*sin(p*9);
   const theta=Math.atan2(dy+bend*PI*cos(PI*p),dx)+side*.94;
   spin(k,leaf,x+cos(theta)*9,y+sin(theta)*9,24,12,theta);
   if(flowers&&j%4===0)stamp(k,flower,x,y,14)
  }
 }
 function projectile(a,b,which,life){
  const f=clamp((.4-life)/.39),originX=a.x+27,originY=a.y-86,dx=b.x-originX,dy=b.y-81-originY;
  if(min(a.x,b.x)>w+180||max(a.x,b.x)<-180||abs(dx)>2*w)return;
  const height=min(153,43+abs(dx)*.21);
  const head=1-pow(1-clamp(f*1.64),2);
  const x=originX+dx*head,y=originY+dy*head-height*sin(PI*head);
  const angle=Math.atan2(dy-height*PI*cos(PI*head),dx);
  c.save();g.save();
  const fade=1-smooth((f-.52)/.48);
  c.globalAlpha=g.globalAlpha=fade;
  if(which===3){
   // Tangling roots follow the platform before climbing the rival.
   vine(c,a.x,a.y-24,b.x,b.y-32,min(24,abs(dx)*.08),head,5,false)
  }else{
   const k=which===2?c:g;
   for(let i=13;i>=0;i--){
    const p=head-i*.031;if(p<0)continue;
    const s=1-i/14,xx=originX+dx*p,yy=originY+dy*p-height*sin(PI*p);
    const jitter=(1-s)*sin(i*64+t*24)*21;
    k.globalAlpha=fade*(.26+.74*s);
    if(which===1){
     stamp(k,halos[1],xx,yy+jitter,40*s+14);
     if(i%2===0)spin(k,ice,xx,yy+jitter,8*s+4,28*s+7,angle+PI*.5)
    }else if(which===2){
     stamp(k,ink,xx,yy+jitter,87*s+37);stamp(k,halos[2],xx,yy+jitter,48*s+16)
    }else if(which===4){
     stamp(k,halos[4],xx,yy+jitter*.65,62*s+31);
     spin(k,flames[(i+Math.floor(19*step))%8],xx,yy+jitter*.66,36*s,76*s,angle-PI*.5)
    }else{
     stamp(k,halos[5],xx,yy+jitter,33*s+16);stamp(k,bubbles,xx,yy+jitter,20*s+5)
    }
   }
   if(which===2)spin(k,vortex,x,y,134,146,t*4);
   if(which===4){stamp(k,white,x,y,46);stamp(k,flare,x,y,95,33)}
   if(which===5)stamp(k,pearl,x,y,53)
  }
  g.restore();c.restore()
 }
 function hit(q){
  const r=q.r,which=r.hit?r.by:r.aura>0?r.id:0;
  if(!(which>0))return;
  const {x,y,size}=q,age=r.hit?r.hurtTime:r.auraLength-r.aura;
  const force=r.hit?smooth((age-.056)*6.7)*smooth(r.hit*6.8):smooth(age*5)*smooth(r.aura*5);
  const cy=y-size*1.65,phase=step*4+r.id;
  c.save();g.save();c.globalAlpha=g.globalAlpha=force;
  if(which===1){
   stamp(c,halos[1],x,cy,244,298);
   for(let j=-3;j<=3;j++){
    const len=(size*3.62-abs(j)*16+25*sin(j*11+r.id*42))*smooth(force*(.82+.26*cos(j*2+r.id)));
    spin(c,ice,x+j*19,y-len*.46,41,len,j*.138+.069*cos(r.id+j))
   }
   g.globalAlpha=force*.38;stamp(g,halos[1],x,cy,194,227);
   g.globalAlpha=force*.89;
   for(let j=-2;j<=2;j++){
    const len=(52+17*abs(j)+14*sin(9*j))*force;
    spin(g,ice,x+j*20,y-len*.46,28,len,j*.153)
   }
   stamp(g,flare,x,y-12,169,45);
   if(r.hit<.32)for(let j=0;j<12;j++){
    const [u,v]=flecks[j],p=1-r.hit/.32;
    spin(g,ice,x+(u-.5)*(77+p*152),y-34-90*v-96*p+120*p*p,10,26,phase+j)
   }
  }else if(which===2){
   const blink=pow(abs(sin(phase*1.4)),3);
   const width=force*(r.hit?211+18*blink:164+15*blink);
   if(r.hit)spin(c,vortex,x,cy,width*1.22,width*1.22,-step*2.1);
   else stamp(c,halos[2],x-36,cy,width*1.7,width);
   c.globalAlpha=force*.81;
   for(let j=0;j<4;j++)stamp(c,ink,x-43-j*24,cy+sin(j+phase)*29,119-j*13);
   g.globalAlpha=force*(r.hit?.65:.38);
   for(let j=0;j<3;j++){
    const p=phase*.65+j*2.08;
    g.beginPath();g.ellipse(x,cy,width*.35,width*.49,-.37,p,p+1.28);
    paint(g,null,'#8226ff64',6);paint(g,null,'#f5c8ff',1.7);
    stamp(g,halos[2],x+cos(p)*width*.35,cy+sin(p)*width*.42,32)
   }
   stamp(g,flare,x,y-11,145,48)
  }else if(which===3){
   stamp(c,halos[3],x,y-47,147,134);
   for(let i=0;i<3;i++){
    const yy=y-9-i*25+sin(phase*.75+i)*4,bend=i%2?12:-10,dir=(i+r.id)%2?1:-1;
    vine(c,x-43*dir,yy,x+43*dir,yy-22,-23,force,8,false);
    vine(g,x+43*dir,yy,x-43*dir,yy-14,bend,clamp(2.5*force-i*.73),6,i===1)
   }
   sprout(g,x-47,y-8,9*sin(phase),49*force,.37);
   sprout(g,x+46,y-3,9*cos(phase),69*force,.73)
  }else if(which===4){
   stamp(c,halos[4],x,cy,290,270);
   const kick=1+max(0,.44-age)*1.15;
   sheet(c,x-18,y,271,249*force*kick,7);
   sheet(g,x+39,y,123,113*force*kick,18);
   sheet(g,x-42,y,104,93*force*kick,32);
   stamp(g,halos[4],x,y-22,172,80);stamp(g,flare,x,y-28,133,55);
   for(let j=0;j<16;j++){
    const [u,v]=flecks[j],p=fract(v+step*.9);
    g.globalAlpha=force*(1-p);
    spin(g,ember,x+(u-.5)*143-p*34,y-40-p*149,18,30,phase+j)
   }
  }else{
   const rad=(size*2.08+3*sin(phase))*force;
   const other=position(player,true);
   const squeeze=r.hit&&player.id===5&&player.aura?clamp((166-Math.hypot(other.x-x,other.y-y))/166):0;
   const rx=rad*(1+.048*sin(phase*1.7)-.19*squeeze),ry=rad*(1-.042*sin(phase*1.7)+.07*squeeze);
   c.globalAlpha=.69*force;stamp(c,halos[5],x,cy,rx*2.6,ry*2.5);
   // Sky and ground reflections travel in opposite directions on the film.
   g.save();g.translate(x,cy);g.scale(rx||.01,ry||.01);
   g.beginPath();g.arc(0,0,.95,0,tau);g.clip();
   g.globalAlpha=.12*force;
   if(plates[zone].naturalWidth)stamp(g,plates[zone],sin(phase*.25)*.19,-.58,2.6,1.29);
   g.globalAlpha=.46*force;if(tide.naturalWidth)stamp(g,tide,sin(phase)*.19,-.55,2.49,.86);
   stamp(g,white,-.07,.84,2.22,.32);g.restore();
   spin(g,pearl,x,cy,rx*2.13,ry*2.13,.14*sin(phase));
   for(let i=0;i<11;i++){
    const [u,v]=flecks[i],p=fract(v+step*.78);
    g.globalAlpha=force*(1-p);
    stamp(g,bubbles,x+cos(i*2.44)*(rx+15+u*18),cy+sin(i*2.44)*ry-p*47,8+u*15)
   }
  }
  c.restore();g.restore()
 }
 const textures=[white,ink,leaf,flower,petal,ice,snow,pearl,bubbles,ember,vortex,fog,rays,tide,eclipse,flare,fire,...flames,...strips.slice(1),...washes.slice(1),...halos.slice(1)];
 return {start,floor,air,projectile,hit,light,textures}
}

