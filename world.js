'use strict';
function createWorld(canvas,heroes,Z,V,L){
 const c=canvas.getContext('2d',{alpha:false}),gl=document.createElement('canvas'),fx=document.createElement('canvas'),g=fx.getContext('2d');
 for(const el of [gl,fx]){el.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none';canvas.parentNode.insertBefore(el,$('menu'))}
 let cast;try{cast=window.createCast(gl)}catch(e){console.warn('WebGL unavailable',e)}
 const img=file=>{let i=new Image();i.src=window.gameAssets?.[file]||'assets/'+file;i.decode().catch(()=>{});return i};
 const plates=['ruins','grotto','castle','vine'].map(n=>img(n+'.png')),terrain=img('floor.png'),props=img('scenery.png');
 const fallback=!cast&&heroes.map((_,i)=>img('run'+i+'.webp'));
 const {cos,sin,PI}=Math,tau=PI*2,lim=(x,l,h)=>Math.min(h,Math.max(l,x)),mix=(x,y,v)=>x+(y-x)*v;
 const brushes=new Map();
 const bitmap=typeof OffscreenCanvas!=='undefined'&&typeof OffscreenCanvas.prototype.transferToImageBitmap==='function';
 const finishTexture=tex=>bitmap?tex.transferToImageBitmap():tex;
 const makeTexture=(w,h)=>bitmap?new OffscreenCanvas(w,h):surface(w,h);
 function halo(color){
  if(brushes.has(color))return brushes.get(color);
  const tex=makeTexture(128,128),k=tex.getContext('2d');
  const grad=k.createRadialGradient(64,64,0,64,64,64);
  grad.addColorStop(0,color);grad.addColorStop(1,color.slice(0,7)+'00');k.fillStyle=grad;k.fillRect(0,0,128,128);
  const brush=finishTexture(tex);brushes.set(color,brush);return brush
 }
 const pollen=surface(96,32);
 for(let m=0;m<3;m++){
  const k=pollen.getContext('2d');
  if(m===2)k.drawImage(halo('#ffe95d99'),65,1,30,30);
  oval(k,16+32*m,16,m===2?2.4:12,m===2?2.4:12,m?'#fff7a3a0':'#fffece85')
 }
 let logicalW,logicalH,shade,W,H,origin,clock,anchor,zone,lift,up,zoom,viewY,scale;
 const visible=[],enemies=[];
 function resize(){
  const w=innerWidth,h=innerHeight,ratio=Math.min(1.65,devicePixelRatio,Math.sqrt(1900000/(w*h)));
  const px=Math.round(w*ratio),py=Math.round(h*ratio);
  H=Math.max(810,945*h/w);W=H*w/h;
  scale=px/W;
  if(canvas.width===px&&canvas.height===py&&fx.width===px&&fx.height===py&&logicalW===W&&logicalH===H)return;
  logicalW=W;logicalH=H;
  for(const el of [canvas,fx]){el.width=px;el.height=py}
  for(const ctx of [c,g])ctx.setTransform(scale,0,0,scale,0,0);
  shade=g.createLinearGradient(0,0,0,H);
  shade.addColorStop(0,'#100f224d');shade.addColorStop(.22,'#11132800');shade.addColorStop(.76,'#11132600');shade.addColorStop(1,'#07101cbb');
  if(cast)cast.resize(px,py,W,H);
 }
 const shapes=[[0,0,508,503],[516,132,501,323],[1044,0,478,508],[8,513,492,509],[524,513,485,510],[1025,679,511,252]];
 function drawProp(k,x,bottom,w,flip=false,angle=0,ctx=c){
  if(!props.naturalWidth||x+w/2<0||x-w/2>W)return;
  const crop=shapes[k],h=w*crop[3]/crop[2];
  ctx.save();ctx.translate(x,bottom);if(flip)ctx.scale(-1,1);if(angle)ctx.rotate(angle);
  ctx.drawImage(props,...crop,-w/2,-h,w,h);ctx.restore()
 }
 function oval(ctx,x,y,w,h,color){
  ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y,w,h,0,0,tau);ctx.fill()
 }
 function path(ctx,col,n,...points){
  ctx.lineCap='round';ctx.lineJoin='round';ctx.lineWidth=n;ctx.strokeStyle=col;ctx.beginPath();ctx.moveTo(points[0],points[1]);
  for(let i=2;i<points.length;i+=2)ctx.lineTo(points[i],points[i+1]);ctx.stroke()
 }
 function glow(ctx,x,y,r,color){
  ctx.drawImage(halo(color),x-r,y-r,r*2,r*2)
 }
 const sparks=new Map();
 function spark(color){
  if(sparks.has(color))return sparks.get(color);
  const tex=makeTexture(32,32);star(tex.getContext('2d'),16,16,15,color);
  const img=finishTexture(tex);sparks.set(color,img);return img
 }
 function star(ctx,x,y,r,col,n=4,rot=0){
  ctx.fillStyle=col;ctx.beginPath();
  for(let j=0;j<n*2;j++){
    const a=PI*j/n+rot-PI/2,d=j%2?r*.42:r;
    ctx.lineTo(x+cos(a)*d,y+sin(a)*d)
  }
  ctx.closePath();ctx.fill()
 }
 function label(ctx,t,x,y,size,color='white'){
  ctx.font=size+'px Lilita';ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineJoin='round';ctx.strokeStyle='#1c1526';ctx.lineWidth=size*.19;ctx.strokeText(t,x,y);ctx.fillStyle=color;ctx.fillText(t,x,y)
 }
 const orbCanvas=document.createElement('canvas');orbCanvas.width=orbCanvas.height=152;
 {
  const k=orbCanvas.getContext('2d');
  glow(k,76,76,76,'#ffcf13ff');glow(k,76,76,51,'#fff294ff');
  const grad=k.createRadialGradient(67,58,3,76,77,39);
  for(const [i,col] of [[0,'#fffde2'],[.42,'#ffd332'],[.79,'#ef7101'],[.95,'#ffe864'],[1,'#fff9cd']])grad.addColorStop(i,col);
  oval(k,76,76,38,38,grad);star(k,76,76,25,'#fffcdb',5,.26);oval(k,55,56,7,4,'white')
 }
 function orb(x,y,sz=96){
  c.drawImage(orbCanvas,x-sz/2,y-sz/2,sz,sz);
  for(let i=0;i<3;i++){const a=i*tau/3+clock*3;star(c,x+28*cos(a),y+28*sin(a),3+sin(clock*6+i)*2,'#fffacc')}
 }
 function hazard(x,y,air,idx){
  c.save();c.translate(x,y+(air?4*sin(clock*4+idx):-31));c.rotate(.12*sin(idx+clock*6));
  oval(c,0,24,51,12,'#19102175');
  const spikes=air?12:7;
  for(let j=0;j<spikes;j++){
   const a=air?tau*j/spikes:PI+j*PI/(spikes-1);
   c.save();c.rotate(a+PI*.5);
   c.beginPath();c.moveTo(-12,-16);c.quadraticCurveTo(-6,-38,4,-57);c.lineTo(11,-16);c.closePath();
   const grd=c.createLinearGradient(0,-52,0,-19);grd.addColorStop(0,'#ffe6a4');grd.addColorStop(.35,'#f75538');grd.addColorStop(1,'#712141');c.fillStyle=grd;c.fill();c.restore();
  }
  const fill=c.createRadialGradient(10,-18,0,-3,2,38);fill.addColorStop(0,'#b56577');fill.addColorStop(.45,'#5a294a');fill.addColorStop(1,'#160f22');
  oval(c,0,0,37,34,fill);
  for(let k of [-1,1]){
   c.save();c.translate(12*k,-1);c.rotate(-.34*k);oval(c,0,0,10,7,'#ffdb50');oval(c,-2,0,3,6,'#261229');c.restore()
  }
  path(c,'#ce8293',3,-7,14,0,11,7,14);c.restore()
 }
 function backdrop(s,z){
  const im=plates[z];if(!im.naturalWidth)return;
  const aspect=im.naturalWidth/im.naturalHeight;
  const h=Math.max(H*(z===3?1.45:1.04),W/aspect*1.22),w=h*aspect;
  const p=lim((origin-z*Z+500)/(z===3?5900:Z+1000),0,1);
  const x=z===3?-(w-W)*(.5+.085*sin(p*5)):-(w-W)*p;
  c.drawImage(im,x,z===3?-(h-H)*(1-p):-(h-H)*.45,w,h);
 }
 function midground(z){
  const phase=origin*.28;
  c.save();c.globalAlpha=.71;
  if(z!==3){
   const stride=z===2?984:1260;
   for(let n=Math.floor(phase/stride)-1;n*stride-phase<W+640;n++){
    const x=n*stride-phase;
    if(z===2)drawProp(3,x+185,viewY+685,375+79*sin(n),n%2===0);
    else{
     drawProp(z===0&&n%2===0?0:2,x+146,viewY+708,455+85*sin(n),n%2!==0);
     drawProp(1,x+340,viewY+660,317,true);
     if(z===1)drawProp(4,x+820,viewY+715,726,true)
    }
   }
  }else{
   for(let side of [-1,1]){
    const x=W/2+side*W*.41;
    for(let j=-2;j<=1;j++)drawProp(4,x+side*75*sin(j*3.2),H*.77+j*704+(lift*.48%704),754,side>0)
   }
  }
  c.restore()
 }
 function worldX(d){return anchor+d-origin}
 function ground(f){
  const x=worldX(f.x),w=f.end-f.x,y=f.y+viewY;
  if(x>W+20||x+w< -20)return;
  if(f.wood){
   if(f.zone!==2){drawProp(5,x+w/2,y+w*.478,w+14);return}
  }
  if(!terrain.naturalWidth)return;
  const [sy,hh,top]=[[24,227,52],[278,210,33],[514,197,31],[735,206,48]][f.zone];
  const height=f.wood?98:278,sy0=y-top/hh*height;
  const pieces=Math.ceil(w/1700);
  for(let i=0;i<pieces;i++){
   let len=w/pieces,left=x+i*len;
   if(left>W+30||left+len< -30)continue;
   const srcW=Math.min(1618,Math.max(525,len*hh/height));
   const pad=f.wood?11:25;
   c.drawImage(terrain,7,sy,1618,hh,left-pad,sy0,len+2*pad,height);
  }
  if(!f.wood){
   const dark=c.createLinearGradient(0,y+84,0,y+165);
   dark.addColorStop(0,'#0a101400');dark.addColorStop(1,['#101512','#081612','#241726'][f.zone]);
   c.fillStyle=dark;c.fillRect(x+3,y+84,w-6,Math.max(0,H-y-84));
   if(f.zone<2){
    for(let j=0;j<w-70;j+=356){
     drawProp(1,x+j+50,y+4,127+43*sin(f.x+j),j%2===1);
    }
   }
  }
 }
 function position(r,me){
  const flying=origin>=V;
  const left=r.d<V;
  let x=worldX(r.d),y=r.y+viewY;
  if(flying){x=W*.5+r.x*Math.min(394,W*.38);y=H*.62+origin-r.d+sin(clock*5+r.id)*7}
  else if(!left)y-=Math.min(520,r.d-V);
  return {r,x,y,me,fly:flying||!left,z:me?230:40-r.id*119,size:r.size}
 }
 function shadow(q,s){
  const {r,x,y,me,size}=q;
  if(q.fly)return;
  let ground=9999;
  for(const f of s.floors)if(r.d>=f.x&&r.d<=f.end&&f.y>=r.y-1)ground=Math.min(ground,f.y);
  if(ground===9999)return;
  const height=ground-r.y,gy=ground+viewY;
  // Soft cast shadow to the left of the sun and a contact patch under the planted foot.
  const opacity=lim(1-height/340,.075,1);
  c.globalAlpha=opacity;
  c.save();c.translate(x-19,gy+1);c.scale(1,.138);glow(c,-9,0,size*2.28,'#140b16e8');c.restore();
  if(height<35){
   const phase=(r.step*2)%1;
   const pressure=r.speed>1?lim(1.45-3.1*Math.abs(phase-.2),0,1):.95;
   c.globalAlpha=pressure*opacity;
   c.save();c.translate(x+(r.speed>1?( .1-phase*.5)*size*r.stride:0),gy);c.scale(1,.2);
   glow(c,0,0,size*.62,'#0e0915ff');c.restore();
  }
  c.globalAlpha=1;
  if(!r.air&&r.speed>50){
   // Dirt releases in small bursts at toe-off, then lingers over the track.
   const n=r.step*2-.41,step=Math.floor(n);
   const color=elements.light.sky>.4?['','#ccefff','#7a50c9','#c7eb7f','#e27333','#90f5ff'][elements.light.id]:zone===2?'#eea161':zone===1?'#94b497':'#dac092';
   for(let j=0;j<5;j++){
    const phase=n-step+j*.058,spread=sin(13.14*step+j*83);
    const px=x-size*(.57+phase*r.stride*.54),py=gy-3-phase*(16+spread*10);
    c.globalAlpha=.29*(1-phase*.73);
    glow(c,px,py,8+phase*(22+9*spread),color+'dd');
    if(j<3&&phase<.84){
     g.globalAlpha=.77*(1-phase);
     oval(g,px+12,gy-4-phase*(1-phase)*(110+spread*58),2.4,1.7,zone===1?'#bbcf59':'#b39451')
    }
   }
   c.globalAlpha=g.globalAlpha=1
  }
 }
 function renderActor(q,s){
  const {x,y,size,r,fly,me}=q,h=size*3.47;
  if(r.punch>0){
   const k=r.punch/.29;
   g.save();g.globalAlpha=k;g.lineCap='round';
   g.beginPath();g.ellipse(x+38,y-72,93,71,-.42,-1.33,1.42);g.strokeStyle='#ffce52';g.lineWidth=13*k;g.stroke();
   g.strokeStyle='white';g.lineWidth=6*k;g.stroke();g.restore()
  }
  if((r.boost||r.bounce)&&!r.cast){
   for(let j=0;j<8;j++){
    const a=(j/8+clock*2.4)%1;
    c.globalAlpha=(1-a)*.9;
    const dx=fly?sin(j*12)*33:-a*149,dy=fly?a*146:sin(j*12)*30;
    path(c,j%2?heroes[r.id][3]:'#fff8b1',3,x+dx,y-h*.44+dy,x+dx+(fly?0:34),y-h*.44+dy-(fly?27:0))
   }
   c.globalAlpha=1
  }
  if(!cast){
   const frame=r.hit?39:fly?38:r.punch||r.cast?37:r.soaring?36:r.air?(r.vy< -280?33:r.vy<280?34:35):r.speed<4?32:Math.floor(r.step*32)%32,im=fallback[r.id];
   if(im.naturalWidth)c.drawImage(im,200*(frame%8),256*Math.floor(frame/8),200,256,x-size*2.12,y-size*4.72,size*4,size*5.12)
  }
  elements.hit(q);
  if(r.hit&&r.by<0)for(let j=0;j<3;j++)star(g,x+cos(j*2.09+clock*8)*39,y-h-4+sin(j*2.09+clock*8)*7,9,'#ffdf61',5);
  if(me){
   const ty=y-h-23+4*sin(clock*5);
   g.save();g.beginPath();g.moveTo(x-14,ty-8);g.lineTo(x+14,ty-8);g.lineTo(x,ty+10);g.closePath();
   const grad=g.createLinearGradient(x,ty-8,x,ty+10);
   grad.addColorStop(0,'#fff6a4');grad.addColorStop(1,'#ffc228');
   g.lineJoin='round';g.shadowColor='#ffb922';g.shadowBlur=8;g.strokeStyle='#a85408';g.lineWidth=3.2;g.stroke();
   g.fillStyle=grad;g.fill();g.shadowBlur=0;g.lineWidth=1;g.strokeStyle='#fff398';g.stroke();g.restore();
  }
 }
 // Reusable storm textures. Generate branches once so a return stroke lights
 // the same channel instead of redrawing a different tree on each frame.
 function randomStream(seed){
  let n=seed>>>0;
  return ()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296}
 }
 function surface(w,h){
  const el=document.createElement('canvas');el.width=w;el.height=h;return el
 }
 function cloudBank(){
  const w=480,h=128,el=surface(w,h),ctx=el.getContext('2d'),im=ctx.createImageData(w,h);
  const rand=randomStream(91137),noise=Float32Array.from({length:65536},rand);
  function layer(x,y){
   const i=Math.floor(x),j=Math.floor(y);
   let a=x-i,b=y-j;a=a*a*(3-2*a);b=b*b*(3-2*b);
   const n=i+j*256;
   return mix(mix(noise[n],noise[n+1],a),mix(noise[n+256],noise[n+257],a),b)
  }
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const n=(x+y*w)*4,v=y/h;
   let sum=0;
   for(let f=1,k=.6;f<=32;f*=2,k*=.56)sum+=k*layer(x*f/80,y*f/40);
   const crest=lim((sum-.32)*1.78,0,1);
   const light=13+34*(1-crest)+19*v;
   im.data[n]=light*.57;im.data[n+1]=light*.86;im.data[n+2]=light+25;
   im.data[n+3]=235*lim((1.12-v*1.58+crest*.61)*1.62,0,1)*lim((1-v)*4,0,1)
  }
  ctx.putImageData(im,0,0);return el
 }
 function channel(seed){
  const rand=randomStream(seed),el=makeTexture(960,800),ctx=el.getContext('2d');
  const shoots=[],trunk=[];
  // Split the channel at irregular intervals and displace perpendicular to its axis.
  function trace(list,x,y,u,v,depth,rough){
   if(!depth){list.push([u,v]);return}
   const a=.36+rand()*.28,k=(rand()+rand()-1)*rough;
   const m=mix(x,u,a)+(v-y)*k,n=mix(y,v,a)-(u-x)*k;
   trace(list,x,y,m,n,depth-1,rough*.94);
   trace(list,m,n,u,v,depth-1,rough*.94)
  }
  function branch(x,y,l,dir,rank){
   const list=[[x,y]],ang=dir*(.38+rand()*.86);
   trace(list,x,y,x+sin(ang)*l,y+cos(ang)*l,rank===1?6:4,.4);
   shoots.push({list,rank});
   if(rank===1)for(let j=0;j<3;j++){
    const [u,v]=list[10+Math.floor(rand()*37)];
    branch(u,v,l*(.13+.32*rand()),j===0?-dir:dir,2)
   }
  }
  const start=238+rand()*65;
  trunk.push([start,-5]);trace(trunk,start,-5,480,786,8,.348);
  for(let i=0;i<12;i++){
   const n=Math.floor(13+(i+rand())*18.3),[x,y]=trunk[n];
   const dir=trunk[n+3][0]>x?-1:1;
   branch(x,y,(76+rand()*188)*(1-n/378),dir,1)
  }
  function strokes(list,count,width,shade){
   const step=(list.length-1)/count;
   ctx.strokeStyle=shade;ctx.lineCap=ctx.lineJoin='round';
   for(let j=0;j<count;j++){
    ctx.lineWidth=width*(1-.79*j/count);ctx.beginPath();ctx.moveTo(...list[j*step]);
    for(let m=1;m<=step;m++)ctx.lineTo(...list[j*step+m]);
    ctx.stroke()
   }
  }
  for(const {list,rank} of shoots){
   const long=rank===1;
   if(long)strokes(list,4,4.3,'#5773ff4a');
   strokes(list,4,long?1.84:1.05,long?'#94b8ffe6':'#879cffb8');
   strokes(list,4,long?.99:.61,long?'#f7ffff':'#cee7ffb0')
  }
  // Soft optical bloom is baked at several radii, off the per-frame render path.
  for(const [width,tint] of [[46,'#3858ff10'],[22,'#4965ff21'],[10,'#7896ff47'],[5,'#a7dfff9c']]){
   strokes(trunk,1,width,tint)
  }
  strokes(trunk,1,2.85,'#f9ffff');
  const blur=surface(240,200),b=blur.getContext('2d');
  b.drawImage(el,0,0,240,200);
  ctx.globalCompositeOperation='lighter';
  ctx.filter='blur(8px)';ctx.drawImage(blur,0,0,960,800);
  ctx.filter='blur(25px)';ctx.drawImage(blur,0,0,960,800);
  ctx.filter='none';ctx.globalCompositeOperation='source-over';
  strokes(trunk,1,2.15,'white');
  return {el:finishTexture(el),start}
 }
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const clouds=cloudBank(),channels=[];
 function warm(){
  if(channels.length>=6)return;
  const bolt=channel(39283+channels.length*16807);channels.push(bolt);pending.push(bolt.el);
  if(channels.length<6)setTimeout(warm,90)
 }
 setTimeout(warm,60);
 const rainRand=randomStream(3441);
 const drops=Array.from({length:194},()=>[rainRand(),rainRand(),rainRand()]);
 // Batch rain by depth. Each band shares its stroke and wind velocity.
 const showers=Array.from({length:6},(_,i)=>drops.filter(d=>Math.floor(d[2]*6)===i));
 const storm={strength:0,light:0,x:0,y:0,age:0};
 let active=null;
 function beginStorm(s){
  const w=s.weather;
  storm.strength=0;storm.light=0;storm.stroke=null;
  if(!w||w.id!==0||s.t>=w.end){active=null;return}
  const t=s.t-w.start;
  storm.strength=lim(Math.min(t*4.8,(w.end-s.t)*1.27),0,1);
  if(w!==active){
   active=w;
   const rand=randomStream(39+Math.floor(1000*w.start));
   const index=Math.floor(rand()*6);
   storm.events=[.095,1.38+.39*rand(),3.06+.45*rand()].map((at,i)=>({
    at,index:(index+i*2+Math.floor(rand()*2))%6,side:i===1?-1:1,
    focus:[.64,.19,.81][i]+(rand()-.5)*.13,primary:i===0,
    power:i===0?1:i===1?.73:.89,skew:.81+rand()*.4
   }))
  }
  const ev=storm.events.find(e=>t>=e.at-.094&&t<e.at+.66);
  if(!ev)return;
  const age=t-ev.at;
  if(ev.width!==W||ev.height!==H||ev.up!==up){
   ev.up=up;ev.width=W;ev.height=H;
   ev.d=origin+ev.focus*W-anchor;ev.floor=null;ev.victim=null;
   if(ev.primary&&w.victim){
    const q=position(w.victim,w.victim===s.me);
    if(q.x>10&&q.x<W-10&&q.y>170&&q.y<H+100)ev.victim=w.victim
   }
   if(!ev.victim&&!up){
    // Snap to the nearest actual platform. The camera can then move past it.
    let best=Infinity;
    for(const f of s.floors){
     if(f.x>=V||f.y+viewY<215)continue;
     const d=lim(ev.d,f.x+36,f.end-36),score=Math.abs(d-ev.d)+f.y*.18;
     if(score>=best)continue;
     best=score;ev.floor=f;ev.contact=d
    }
   }
   ev.startX=ev.victim?position(ev.victim).x:ev.floor?worldX(ev.contact):ev.focus*W;
   ev.side=ev.startX<W*.32?-1:ev.startX>W*.68?1:ev.side
  }
  let x=ev.focus*W,y=H+210;
  if(ev.victim){
   const q=position(ev.victim,ev.victim===s.me);
   x=q.x+7;y=q.y-q.size*2.64
  }else if(ev.floor){x=worldX(ev.contact);y=ev.floor.y+viewY}
  if(y<40||x< -180||x>W+180)return;
  const leader=lim(1+age/.094,0,1);
  const fade=age<0?.44*leader:Math.exp(-age*6.1)+.45*Math.exp(-Math.abs(age-.136)*32);
  const intensity=(reduced.matches?.46:1)*lim((w.end-s.t)*5,0,1);
  const light=age<0?leader*.12:Math.exp(-age*5.9)+.18*Math.exp(-Math.abs(age-.128)*24);
  if(!channels.length)warm();
  storm.stroke=ev;storm.age=age;storm.x=x;storm.y=y;storm.reveal=leader;
  storm.light=lim(light*ev.power*intensity,0,1);
  storm.brightness=lim(fade*ev.power*(reduced.matches?.6:1)*lim((w.end-s.t)*5,0,1),0,1)
 }
 function stormSky(){
  const a=storm.strength,ev=storm.stroke;
  if(!a&&!ev)return;
  c.save();
  const tint=c.createLinearGradient(0,0,0,H);
  const tone=['#102644','#0b1930','#35244f','#133252'][zone];
  tint.addColorStop(0,tone+'ed');tint.addColorStop(.52,tone+'99');tint.addColorStop(1,tone+'49');
  c.globalAlpha=a;c.fillStyle=tint;c.fillRect(0,0,W,H);
  c.globalAlpha=a*(zone===1?.61:.85);
  c.drawImage(clouds,-W*(.17+.055*sin(clock*.23)),-H*.05,W*1.32,H*.41);
  if(ev&&storm.light>.025){
   c.globalCompositeOperation='lighter';c.globalAlpha=storm.light;
   glow(c,storm.x,storm.y*.43,Math.min(630,H*.72),['#4882d987','#427bcd92','#8463d495','#62aee883'][zone])
  }
  c.restore()
 }
 function stormStrike(){
  const {stroke:ev,x,y,age,light,reveal,brightness,strength}=storm;
  if(strength){
   c.save();c.globalAlpha=.25*strength;c.fillStyle='#0d2146';c.fillRect(0,0,W,H);c.restore()
  }
  if(!ev||brightness<.009)return;
  const {el,start}=channels[ev.index%channels.length];
  const sy=(y+18)/786,sx=lim(sy,.38,1.15)*ev.skew*ev.side;
  // The tip is locked to the hit, while the high end of the bolt moves
  // more slowly with the distant cloud layer.
  const drift=lim((ev.startX-x)*.68,-175,175);
  const top=x+(start-480)*sx+drift;
  c.save();c.globalCompositeOperation='lighter';
  c.globalAlpha=light*.81;
  glow(c,top,H*.068,Math.min(H*.52,435),'#758fffaa');
  glow(c,top,40,152,'#a7d7ff9a');
  c.save();
  if(age<0){c.beginPath();c.rect(0,0,W,(y+4)*reveal);c.clip()}
  c.translate(x,y);c.transform(sx,0,-drift/786,sy,0,0);c.globalAlpha=brightness;
  c.drawImage(el,-480,-786);c.restore();
  if(age>=0&&y<H+120){
   c.globalAlpha=light*(ev.floor?.66:.78);
   glow(c,x,y,201,'#436effc4');glow(c,x,y,87,'#75baffeb');
   glow(c,x,y,32,'#dfffffff');glow(c,x,y,14,'#fffffffe');
   if(ev.floor){
    c.save();c.translate(x,y);c.scale(1,.116);glow(c,0,0,198,'#769dffb4');
    glow(c,0,0,89,'#d6f6fff8');c.restore()
   }
   if(!reduced.matches)for(let i=0;i<25;i++){
    const [u,v,r]=drops[i],speed=(u-.5)*516,upward=55+v*229;
    const px=x+age*speed,py=y-age*upward+age*age*480;
    if(py>y+4)continue;
    c.globalAlpha=lim((1-age*2.63)*(.6+r),0,1);
    path(c,i%3?'#a5eaff':'#edeaff',.69+1.2*r,px,py,px-speed*.018,py+(upward-960*age)*.018)
   }
  }
  c.restore()
 }
 function stormRain(){
  const {strength:a,light}=storm;
  if(!a)return;
  g.save();
  const drift=clock*(reduced.matches?.31:1);
  g.strokeStyle='#c4e4ff';g.lineCap='round';
  for(let i=0;i<showers.length;i++){
   const depth=(i+.5)/showers.length;
   g.globalAlpha=a*(.1+.29*depth)+light*.15;
   g.lineWidth=.48+.74*depth;g.beginPath();
   for(const [u,v,r] of showers[i]){
    const d=drift*(.62+.93*r);
    const y=((v+d)%1)*(H+65)-40,x=((u-d*.157)%1+1)%1*W;
    const len=7+23*r;
    g.moveTo(x,y);g.lineTo(x-len*.157*W/H,y+len)
   }
   g.stroke()
  }
  g.restore()
 }

 // Bake the reusable lights before the opening countdown.
 for(const col of ['#140b16e8','#0e0915ff','#eea161dd','#94b497dd','#dac092dd','#ccefffdd','#7a50c9dd','#c7eb7fdd','#e27333dd','#90f5ffdd'])halo(col);
 for(const col of ['#4882d987','#427bcd92','#8463d495','#62aee883','#758fffaa','#a7d7ff9a','#436effc4','#75baffeb','#dfffffff','#fffffffe','#769dffb4','#d6f6fff8','#559fff96','#699bffab'])halo(col);
 for(const col of ['#fffbe6','#ffdd4c','#ffac35','#ffbe27','#ffc55b','#ffe486','#cbff71',...heroes.map(h=>h[3])])spark(col);
 const elements=createElements(c,g,position,reduced,img,plates);
 function spells(s){
  for(const {from,to,life} of s.links){
   const a=position(from),b=position(to),id=from.id;
   if(id===0){
    // Local discharge follows the opponent even if a different power controls the sky.
    const t=.4-life,energy=lim(life*3.7,0,1);
    g.save();g.globalCompositeOperation='lighter';g.globalAlpha=energy*.54;
    glow(g,a.x+32,a.y-83,50,'#559fff96');
    glow(g,b.x,b.y-78,84,'#699bffab');
    for(let i=0;i<4;i++){
     const offset=t*3+i*PI*.5,radius=b.size*(.88+.55*t);
     g.beginPath();
     for(let j=0;j<21;j++){
      const angle=offset+j*.049,span=radius*(1+.102*sin(i+j*1.76+Math.floor(t*20)*1.33)+.066*cos(i*17+j*j));
      g.lineTo(b.x+cos(angle)*span,b.y-75+sin(angle)*span*1.42)
     }
     g.lineCap='round';g.strokeStyle='#739aff95';g.lineWidth=3.8;g.stroke();
     g.strokeStyle='#dcf8ff';g.lineWidth=1.23;g.stroke()
    }
    g.restore();continue
   }
   elements.projectile(a,b,id,life)
  }
  for(const b of s.bursts){
   const q=position(b.r),f=1-b.life/.46;
   g.globalAlpha=1-f;
   const warm=spark(b.color),pale=spark('#fffbe6');
   for(let j=0;j<14;j++){
    g.save();g.translate(q.x+cos(j*2.42)*f*103,q.y-60+sin(j*2.42)*f*105);g.rotate(j);
    g.drawImage(j%2?warm:pale,-7.5,-7.5,15,15);g.restore()
   }
   g.globalAlpha=1
  }
 }
 const pending=[...brushes.values(),...sparks.values(),...elements.textures];
 let warmed=0;
 function preflight(){
  // Upload a few effects per countdown frame before drawing the opaque backdrop.
  // Nothing from this pass is composited over the race.
  for(let j=0;j<3&&warmed<pending.length;j++){
   const tile=pending[warmed++];
   if(tile instanceof HTMLImageElement&&!tile.naturalWidth)continue;
   c.drawImage(tile,0,0,32,32);g.drawImage(tile,0,0,32,32)
  }
  
 }
 function draw(s){
  if(s.t<0&&warmed<pending.length)preflight();
  origin=s.me.d;clock=s.clock;zone=s.zone;anchor=W*(.375+s.pan);viewY=(H-810)*.58+s.camRise;lift=Math.max(0,origin-V);up=zone===3;
  if(!reduced.matches){
   const roll=up?-.65*s.me.dx:1.02*sin(origin*.0024)+s.pan*8;
   const z=1.045+Math.min(1,s.clock*.23)*.014+.012*sin(origin*.0015);
   const camera='scale('+z.toFixed(4)+') rotate('+roll.toFixed(3)+'deg)';
   gl.style.transform=canvas.style.transform=fx.style.transform=camera;
  }
  g.clearRect(0,0,W,H);
  if(s.t<0||!plates[zone].naturalWidth){c.fillStyle='#142337';c.fillRect(0,0,W,H)}backdrop(s,zone);
  const cross=lim((origin%Z)/330,0,1);
  if(zone&&cross<1){c.globalAlpha=1-cross;backdrop(s,zone-1);c.globalAlpha=1}
  midground(zone);
  beginStorm(s);stormSky();elements.start(s,W,H,anchor,viewY);
  c.globalAlpha=1-storm.strength*.83-elements.light.sky*.72;
  for(let j=0;j<78;j++){
   const x=W*((j*.31337+10-origin*.000027)%1),y=(j*.7383*H+16000+sin(clock+j)*25+lift*.47)%H;
   const r=1.7+1.5*cos(clock*3+j*3);
   const n=j%5===0?2:j%3?1:0,d=n===2?25+r*1.6:r*2.67;
   c.drawImage(pollen,32*n,0,32,32,x-d*.5,y-d*.5,d,d)
  }
  c.globalAlpha=1;
  if(!up)for(const f of s.floors){ground(f);elements.floor(f)}
  if(up){
   const yy=H*.62+origin-L;
   if(yy> -72)for(let i=0;i<32;i++){c.fillStyle=i%2?'#fff4ca':'#473440';c.fillRect(W/2-400+i*25,yy,25,15)}
  }
  stormStrike();
  enemies.length=0;
  for(const o of s.things){
   if((o.d>=V)!==up||o.mask&(1<<s.me.id))continue;
   const x=up?W*.5+o.x*Math.min(394,W*.38):worldX(o.d),y=up?H*.62+origin-o.d:o.y+viewY;
   if(x< -80||x>W+80||y< -100||y>H+100)continue;
   if(o.type==='orb')orb(x,y+sin(clock*3+o.d)*8);
   else if(cast){
    if(!up)oval(c,x,y,48,9,'#29111d7c');
    enemies.push({x,y,air:up})
   }else hazard(x,y,up,o.d)
  }
  visible.length=0;
  for(const r of s.runners){
   const q=position(r,r===s.me);
   if(q.x< -125||q.x>W+125||q.y< -60||q.y>H+180)continue;
   visible.push(q);shadow(q,s);
  }
  for(const q of visible)renderActor(q,s);
  if(cast)cast.draw(visible,clock,zone,storm,enemies,elements.light);
  spells(s);
  if(zone===2){
   const t=1-s.beat*2;
   const x=W/2;
   for(let i=-2;i<=2;i++)star(g,x+i*35,H*.23,(i===0?13:7)+t*8,t>.49?'#ffed83':'#91512d',4);
  }
  if(!up&&zone!==2){
   for(let i=-1;i<W/430+2;i++){
    const x=i*430-(origin*1.32%430);drawProp(1,x,H+120,385,i%2===1,0,g)
   }
  }
  g.fillStyle=shade;g.fillRect(0,0,W,H);stormRain();elements.air()
 }
 return {resize,draw}
}
