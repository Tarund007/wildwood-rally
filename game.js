'use strict';
const $=id=>document.getElementById(id);
const heroes=[
 ['Volt','Thunder Dash','Zap a rival and surge ahead!','#ffdf20','#ff830b','-12%'],
 ['Flurry','Deep Freeze','Freeze two rivals in their tracks!','#64efff','#1072f4','-9%'],
 ['Vesper','Shadow Blink','Dodge hazards and stun a rival!','#df9fff','#7325d7','-8%'],
 ['Sprig','Vine Snare','Tangle three rivals in vines!','#bbff34','#04ac58','-10%'],
 ['Blaze','Fire Bolt','Send a fireball at the front runner!','#ff9861','#f12922','-8%'],
 ['Bubbles','Bubble Guard','Trap a rival and shield yourself!','#ffabdf','#ee37a1','-12%']
];
const styleFor=i=>'--x:'+([7.1,23,38,56,75,95][i])+'%;--y:'+([26,47,35,41,33,46][i])+'%;--c:'+heroes[i][3];
const icon=id=>'<svg><use href="#'+id+'"/></svg>';
const clamp=(v,l,h)=>Math.min(h,Math.max(l,v));
let selected=0,mode='welcome',race=null, panel='',previousFocus=null,lastFrame,raf,previousMode;
const roles=['Lightning courier','Ice alchemist','Moonlit rogue','Mushroom ranger','Ember smith','Star diver'];
$('wisps').innerHTML=Array.from({length:50},(_,i)=>'<i style="top:'+Math.random()*100+'%;left:'+Math.random()*98+'%;animation-delay:-'+Math.random()*7+'s;animation-duration:'+(4+Math.random()*4)+'s"></i>').join('');
function enter(){
 mode='menu';sound.init();sound.camp();
 $('welcome').hidden=true;$('menu').hidden=false;
}
function home(){
 mode='welcome';sound.stop();$('welcome').hidden=false;$('menu').hidden=true;
}
$('enter').onclick=enter;$('home').onclick=home;

const zones=['Oakfall Ruins','Glowroot Hollow','Sunset Keep','Skyvine Rise'];
const Z=6600,V=Z*3,L=V+5000;
const view=createWorld($('track'),heroes,Z,V,L);
const boxes=[[.093,.075,.186,.666],[.254,.329,.147,.442],[.391,.205,.135,.493],[.55,.289,.158,.419],[.733,.218,.156,.502],[.91,.312,.169,.431]];
$('cards').innerHTML=heroes.map((h,i)=>{
 const [cx,y,w,l]=boxes[i];
 return '<button aria-label="'+h[0]+', '+roles[i]+'" class="hero" style="left:'+((cx-w/2)*100)+'%;top:'+(y*100)+'%;width:'+(w*100)+'%;height:'+l*100+'%"><span>'+h[0]+'</span></button>'
}).join('');
$('embers').innerHTML=Array.from({length:29},()=>'<i style="--start:'+(Math.random()*6-3)+'vw;--end:'+(Math.random()*11-5)+'vw;--life:'+(1.3+Math.random()*2.3)+'s;--delay:-'+Math.random()*4+'s"></i>').join('');
const cards=Array.from($('cards').children);
function choose(i,quiet=false){
 selected=i;
 cards.forEach((el,j)=>el.setAttribute('aria-pressed',String(i===j)));
 $('ability').style.cssText=styleFor(i);
 $('heroName').textContent=heroes[i][0];$('description').textContent=heroes[i][2];
 $('heroName').title=roles[i];
 $('ability').innerHTML=icon('bolt')+heroes[i][1];
 if(!quiet){sound.init();sound.fx('pick')}
}
cards.forEach((el,i)=>el.onclick=()=>choose(i));choose(0,true);
function modal(title,contents,actions,type){
 if(!panel)previousFocus=document.activeElement;
 panel=type;$('shade').hidden=false;
 $('modal').innerHTML='<h2 class="ink" id="modalTitle">'+title+'</h2>'+contents;
 for(const [label,handler,secondary] of actions){
  let el=document.createElement('button');el.className=secondary?'ghost':'cta';el.textContent=label;el.onclick=handler;$('modal').append(el);
 }
 $('modal').querySelector('button').focus({preventScroll:true});
 $('modal').scrollTop=0;
}
function closePanel(){
 $('shade').hidden=true;panel='';
 if(previousFocus&&previousFocus.isConnected)previousFocus.focus({preventScroll:true});
}

function help(){
 const rows=[
  [keyList(0),'Ease back or steer left.'],
  [keyList(1),'Speed up or steer right.'],
  [keyList(2),'Press twice to double jump. Hold to glide. Tap to rise in Skyvine.'],
  [keyList(3),'Punch guards. Punch on the beat in Sunset Keep to dash.'],
  [keyList(4),'Collect a glowing orb, then use your power.'],
  [keyList(5),'Pause the race.']
 ];
 modal('Wildwood Rally','<p>Outrun the other five across all four worlds!</p>'+
  rows.map(([key,text])=>'<div class="guide"><b>'+key+'</b>'+text+'</div>').join('')+
  '<p>On touch screens, tap the race buttons.</p>',[['Let’s go',closePanel],['Controls',controlPanel,true]],'help');
}
function audioPanel(){
 sound.init();
 const keys=['music','effects'];
 modal('Sound',keys.map((key,i)=>'<label class="slider"><b>'+(i?'Effects':'Music')+'</b><input type="range" min="0" max="100" value="'+Math.round(sound.level[key]*100)+'" id="'+key+'Vol"></label>').join(''),[['Done',()=>{sound.fx('pick');if(mode==='paused')pausePanel();else closePanel()}],['Mute all',()=>{keys.forEach(k=>{$(k+'Vol').value=0;sound.set(k,0)});updateSound()},true]],'sound');
 keys.forEach(k=>$(k+'Vol').oninput=e=>{sound.set(k,+e.target.value/100);updateSound()});
}
function updateSound(){$('audio').innerHTML=icon(sound.level.music||sound.level.effects?'speaker':'mute')}
updateSound();$('audio').title='Sound settings';$('audio').setAttribute('aria-label','Sound settings');
$('audio').onclick=audioPanel;$('help').onclick=help;
if(!document.fullscreenEnabled)$('full').hidden=true;
$('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{$('full').hidden=true}};
function showRace(on){
 $('menu').hidden=$('help').hidden=$('audio').hidden=$('settings').hidden=on;
 $('hud').hidden=$('pauseBtn').hidden=!on;$('full').hidden=on||!document.fullscreenEnabled;
}
function exitRace(){
 cancelAnimationFrame(raf);sound.stop();closePanel();enter();race=null;showRace(false);cards[selected].focus({preventScroll:true});
}
function pausePanel(){modal('Time out!', '<p>'+zones[race.zone]+' &nbsp; · &nbsp; '+Math.floor(100*race.me.d/L)+'%</p>',[['Resume',resume],['Restart',start,true],['Controls',controlPanel,true],['Sound',audioPanel,true],['Choose hero',exitRace,true]],'pause')}
function pause(){
 if(mode!=='running'&&mode!=='count')return;
 previousMode=mode;mode='paused';clearHeld();cancelAnimationFrame(raf);sound.stop();pausePanel();
}
function resume(){
 closePanel();mode=previousMode;sound.init();if(mode==='running')sound.play(true);
 lastFrame=performance.now();raf=requestAnimationFrame(frame);
}
$('pauseBtn').onclick=pause;
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
window.addEventListener('blur',pause);

const held=new Set();
function course(){
 const floors=[],things=[];
 const floor=(x,end,y,zone,wood=false)=>floors.push({x,end,y,zone,wood});
 function thing(type,d,y,x=0){things.push({type,d,y,x,mask:0})}
 // Staggered landings, raised bamboo lines and a lower recovery route.
 floor(-1800,1830,609,0);
 floor(2010,3430,569,0);floor(3590,4830,630,0);floor(5030,Z,584,0);
 floor(2610,3010,385,0,true);floor(3790,4320,428,0,true);floor(5540,6010,381,0,true);
 floor(Z,7380,584,1);floor(7570,8380,516,1);floor(8510,9280,651,1);
 floor(9470,10420,548,1);floor(10600,11420,595,1);floor(11590,12300,485,1);floor(12470,Z*2,600,1);
 floor(6940,7310,403,1,true);floor(8320,8910,362,1,true);floor(9160,9530,326,1,true);
 floor(10020,10440,341,1,true);floor(10980,11440,421,1,true);floor(12180,12600,340,1,true);
 floor(Z*2,14500,600,2);floor(14680,16100,556,2);floor(16230,17540,625,2);floor(17750,V+1200,584,2);
 for(let i=0;i<6;i++)floor(13640+i*945,14090+i*945,[391,345,356,416,389,370][i],2,true);
 for(const [d,y] of [[755,528],[1905,376],[2820,314],[3980,357],[4920,411],[5750,304],[6540,512],[7220,321],[8590,284],[9730,463],[11140,340],[11890,402],[12850,513],[13870,306],[15030,470],[15870,275],[16830,550],[18020,504],[19010,356]])thing('orb',d,y);
 for(const [d,y] of [[1290,609],[2940,569],[4440,630],[5780,584],[8010,516],[8950,651],[10130,548],[11080,595],[12870,600],[13910,600],[15370,556],[15810,556],[16600,625],[17180,625],[18140,584],[18600,584],[19340,584]])thing('trap',d,y);
 for(let i=0;i<12;i++){
  const x=[0,-.65,.65,.3,-.62,.64][i%6];
  thing(i%2?'thorn':'orb',V+420+i*382,0,x);
  if(i%3===1)thing('thorn',V+460+i*382,0,x<0?.53:-.51)
 }
 return {floors,things:things.sort((a,b)=>a.d-b.d)}
}
function start(){
 cancelAnimationFrame(raf);sound.stop();closePanel();clearHeld();sound.init();showRace(true);
 const runners=[selected,...heroes.map((_,i)=>i).filter(i=>i!==selected)].map((id,i)=>{
  return {id,d:[0,-148,136,292,-281,437][i],x:[0,-.43,.34,-.75,.75,.02][i],y:609,dx:0,vy:0,
   stride:[4.67,4.42,4.85,4.12,4.71,4.33][id],size:i?43+(id%3):50,airTime:0,wings:0,hurtTime:0,
   base:i?456+Math.random()*23:462,speed:0,step:i*.19,air:false,jumps:0,land:0,aura:0,guard:0,boost:0,hit:0,ready:false,
   cast:0,wait:0,brain:0,finish:0,glide:0,coyote:0,bounce:0,punch:0,recover:0}
 });
 race={...course(),me:runners[0],runners,t:-2.7,bursts:[],links:[],zone:0,place:4,order:runners.slice(),num:0,clock:0,hint:'',hintTTL:0,pan:0,camRise:0,beat:0};
 prepareHUD(race);
 mode='count';$('count').textContent='3';lastFrame=performance.now();view.resize();raf=requestAnimationFrame(frame);
}
$('start').onclick=start;
function hint(msg,time=1.7,kind=''){race.hintKind=kind;race.hint=msg;race.hintTTL=time}
function jump(r){
 if(r.d>=V){
  if(r.glide)return;
  r.glide=1.45;r.boost=Math.max(.58,r.boost);burst(r,'#cbff71');
 }else{
  if(r.jumps>=2||r.vy< -790)return;
  if(r.jumps&&r.y<225)return;
  r.jumpSide=r.jumps?-(r.jumpSide||1):(r.step%1<.35?-1:1);
  if(!r.jumps)r.airTime=0;
  r.vy=r.jumps?-796:-958;r.air=true;r.coyote=0;r.jumps++;
  if(r.jumps===2)burst(r,heroes[r.id][3]);
 }
 if(r===race.me)sound.fx('jump');
}
function burst(r,color){race.bursts.push({r,color,life:.46})}
function stumble(r,duration,by=-1){
 if(r.guard>0||r.hit>0||r.finish)return false;
 r.hurtTime=0;r.hit=duration;r.boost=0;r.guard=duration+(r===race.me?2.35:1.3);r.by=by;
 if(by<0)burst(r,'#ffbe27');
 if(r===race.me&&(by<0||race.weather?.id!==by))sound.fx('hit');
 return true;
}
function cast(r){
 if(!r.ready||r.hit>0||r.finish)return;
 r.ready=false;r.cast=.55;
 const id=r.id,me=r===race.me;
 const others=race.runners.filter(o=>o!==r&&!o.finish&&o.guard<=0).sort((a,b)=>a.d-b.d);
 const front=others.filter(o=>o.d>=r.d);
 const targets=front.concat(others.filter(o=>o.d<r.d).reverse());
 if(id===4)targets.sort((a,b)=>b.d-a.d);
 const count=[1,2,1,3,1,1][id];
 if(me||(!race.weather||race.t>=race.weather.end)&&targets.slice(0,count).includes(race.me)){
  race.weather={id,start:race.t,end:race.t+(me?4.4:2.25)};
  sound.weather(id);
 }
 if(me&&race.hintKind==='fire')race.hintTTL=0;

 let hits=0;
 for(const victim of targets.slice(0,count)){
  if(stumble(victim,[.66,1.04,.6,.72,1.42,.85][id]*(me?1:victim===race.me?.58:.73),id)){
   if(!hits&&race.weather?.id===id&&race.weather.start===race.t)race.weather.victim=victim;
   race.links.push({from:r,to:victim,life:.4});hits++;
  }
 }
 r.boost=Math.max(r.boost,(hits?[1.45,.58,1.19,.79,.81,.78][id]:1.47)*(me?1:.63));
 if(id===2||id===5)r.aura=r.auraLength=r.guard=id===5?4.5:2.1;

}

function punch(r){
 if(r.recover||r.hit)return;
 r.punch=.29;r.recover=.44;sound.fx('swing');
 if(race.zone===2&&race.beat<.255){
  r.boost=Math.max(r.boost,.46);sound.fx('beat');burst(r,'#ffc55b');hint('On beat!',.47)
 }
}
function action(a){
 if(mode!=='running'&&mode!=='count')return;
 if(a==='left'||a==='right'||a==='jump')held.add(a);
 if(mode==='running'){if(a==='jump')jump(race.me);if(a==='fire')cast(race.me);if(a==='punch')punch(race.me)}
}
// Race controls use physical keys. Menu navigation and Escape stay available
// even when a player changes every binding.
const actions=['left','right','jump','punch','fire','pause'];
const names=['Left / slow down','Right / speed up','Jump / glide','Punch','Use power','Pause'];
const factory=()=>({slots:[['ArrowLeft','KeyA'],['ArrowRight','KeyD'],['ArrowUp','KeyW'],['KeyX',''],['Space',''],['KeyP','Escape']],mirror:false});
const storageKey='wildwood.controls.v1';
const supported=/^(Key[A-Z]|Digit[0-9]|Arrow(Left|Right|Up|Down)|Space|Enter|Shift(Left|Right)|Numpad([0-9]|Add|Subtract|Multiply|Divide|Decimal|Enter)|Comma|Period|Slash|Backslash|BracketLeft|BracketRight|Minus|Equal|Semicolon|Quote|Backquote|Home|End|PageUp|PageDown)$/;
function keyName(k){
 const common={ArrowLeft:'←',ArrowRight:'→',ArrowUp:'↑',ArrowDown:'↓',Escape:'Esc',ShiftLeft:'L Shift',ShiftRight:'R Shift',PageUp:'PgUp',PageDown:'PgDn',Comma:',',Period:'.',Slash:'/',Backslash:'\\',BracketLeft:'[',BracketRight:']',Minus:'−',Equal:'=',Semicolon:';',Quote:"'",Backquote:'`'};
 return common[k]||k.replace(/^(Key|Digit)/,'').replace('Numpad','Num ').replace('Multiply','×').replace('Divide','/').replace('Subtract','−').replace('Decimal','.').replace('Add','+')
}
function readLayout(){
 try{
  const data=JSON.parse(localStorage.getItem(storageKey));
  const seen=new Set();
  if(data&&typeof data.mirror==='boolean'&&Array.isArray(data.slots)&&data.slots.length===actions.length&&
    data.slots.every((pair,i)=>Array.isArray(pair)&&pair.length===2&&pair.every((key,j)=>{
     if(i===5&&j===1)return key==='Escape';
     if(!key)return key===''&&j===1;
     if(typeof key!=='string'||!supported.test(key)||seen.has(key))return false;
     seen.add(key);return true
    })))return data
 }catch{}
 return factory()
}
let layout=readLayout(),draft=null,listening=null;
const keys=new Map(),down=new Map();
const hotkey=i=>keyName(layout.slots[i][0]);
const keyList=i=>layout.slots[i].filter(Boolean).map(keyName).join(' / ');
function syncKeys(){
 keys.clear();
 layout.slots.forEach((pair,i)=>pair.forEach(k=>{if(k)keys.set(k,actions[i])}));
 document.querySelectorAll('#hud [data-key]').forEach(el=>el.textContent=hotkey(+el.dataset.key));
 $('bottom').classList.toggle('mirrored',layout.mirror);
 $('pauseBtn').title='Pause ('+keyList(5)+')';
 if(race){race.lastHint=null;updateHUD(race)}
}
syncKeys();
function controlPanel(){
 draft={slots:layout.slots.map(pair=>pair.slice()),mirror:layout.mirror};
 const rows=names.map((name,i)=>'<div class="bindRow"><span>'+name+'</span>'+
   [0,1].map(j=>i===5&&j===1?'<span class="fixedKey" title="Always available">Esc</span>':
   '<button type="button" class="bind" data-slot="'+i+'-'+j+'"></button>').join('')+'</div>').join('');
 modal('Controls','<div class="controlsEditor"><div class="bindRow caps"><span>Keyboard</span><span>Main</span><span>Alt</span></div>'+
   rows+'<div id="bindingNote" role="status" aria-live="polite"></div>'+
   '<label class="touchSwap"><input type="checkbox" id="mirror"><span>Left-handed touch layout<small>Move on the right. Jump and attack on the left.</small></span></label></div>'+
   '<div class="bindActions"><button id="cancelKeys" class="ghost">Cancel</button><button id="resetKeys" class="ghost">Restore defaults</button><button id="saveKeys" class="cta">Save</button></div>',[],'controls');
 for(const button of $('modal').querySelectorAll('.bind')){
  button.onblur=()=>{if(listening===button)paintBindings()};
  button.onclick=()=>{
   if(listening===button){paintBindings();return}
   paintBindings();listening=button;button.classList.add('waiting');button.textContent='…';
   $('bindingNote').textContent='Press a key. Esc cancels.'+(button.dataset.slot.endsWith('-1')?' Backspace clears this alternate.':'')
  }
 }
 $('mirror').onchange=e=>{draft.mirror=e.target.checked;paintBindings()};
 $('cancelKeys').onclick=leaveControls;
 $('resetKeys').onclick=()=>{draft=factory();paintBindings('Defaults restored. Save to apply.')};
 $('saveKeys').onclick=()=>{
  layout={slots:draft.slots.map(pair=>pair.slice()),mirror:draft.mirror};syncKeys();
  try{localStorage.setItem(storageKey,JSON.stringify(layout))}
  catch{paintBindings('Applied for this session. Browser storage is unavailable.');$('cancelKeys').textContent='Done';return}
  sound.init();sound.fx('pick');leaveControls()
 };
 paintBindings()
}
function leaveControls(){
 listening=null;draft=null;
 if(mode==='paused')pausePanel();else closePanel()
}
function paintBindings(message='Select a key, then press its replacement. Shared keys swap.'){
 listening=null;
 for(const b of $('modal').querySelectorAll('.bind')){
  const [i,j]=b.dataset.slot.split('-').map(Number),value=keyName(draft.slots[i][j]);
  b.classList.remove('waiting');b.classList.toggle('unset',!value);
  b.textContent=value||'+';
  b.setAttribute('aria-label',names[i]+(j?' alternate, ':' main, ')+(value||'unassigned'))
 }
 $('mirror').checked=draft.mirror;
 $('bindingNote').textContent=message
}
function rebind(e){
 const code=e.code;
 if(code==='Tab'){paintBindings();return false}
 if(e.metaKey||e.ctrlKey||e.altKey||e.isComposing){
  $('bindingNote').textContent='Choose a single key without Ctrl, Alt or Command.';return true
 }
 e.preventDefault();
 if(e.repeat)return true;
 if(code==='Escape'){paintBindings();return true}
 const [i,j]=listening.dataset.slot.split('-').map(Number);
 const old=draft.slots[i][j];
 if(j===1&&(code==='Backspace'||code==='Delete')){
  draft.slots[i][j]='';paintBindings('Alternate key removed.');return true
 }
 if(!supported.test(code)){
  $('bindingNote').textContent='Try a letter, number, arrow, Shift, Enter or Space.';return true
 }
 if(code===old){paintBindings();return true}
 let message=names[i]+' now uses '+keyName(code)+'.';
 for(let n=0;n<actions.length;n++){
  const col=draft.slots[n].indexOf(code);
  if(col<0)continue;
  if(!old&&col===0){
   $('bindingNote').textContent=keyName(code)+' is the main key for '+names[n]+'. Choose another.';return true
  }
  draft.slots[n][col]=old;
  message=old?'Swapped '+keyName(old)+' and '+keyName(code)+'.':'Moved '+keyName(code)+' to '+names[i]+'.'
 }
 draft.slots[i][j]=code;paintBindings(message);return true
}
$('settings').onclick=controlPanel;
function clearHeld(){down.clear();held.clear()}
function press(source,a){
 if(mode!=='running'&&mode!=='count')return;
 down.set(source,a);action(a)
}
function release(source){
 const a=down.get(source);down.delete(source);
 if(a&&![...down.values()].includes(a))held.delete(a)
}
document.querySelectorAll('[data-do]').forEach(el=>{
 el.onpointerdown=e=>{e.preventDefault();el.setPointerCapture(e.pointerId);press(e.pointerId,el.dataset.do)};
 el.onlostpointercapture=e=>release(e.pointerId)
});
window.addEventListener('keyup',e=>release(e.code));

window.addEventListener('keydown',e=>{
 const k=e.code;
 if(panel){
  if(panel==='controls'){
   if(listening&&rebind(e))return;
   if(k==='Escape'){e.preventDefault();if(!e.repeat)leaveControls();return}
  }
  if(k==='Escape'){if(panel==='pause')resume();else if(panel==='results')exitRace();else if(mode==='paused')pausePanel();else closePanel()}
  if(k==='Tab'){
   const els=[...$('modal').querySelectorAll('button,input')],i=els.indexOf(document.activeElement);
   if((e.shiftKey&&i===0)||(!e.shiftKey&&i===els.length-1)){e.preventDefault();els[e.shiftKey?els.length-1:0].focus()}
  }
  return;
 }
 if(mode==='welcome'){
  if((k==='Enter'||k==='Space')&&document.activeElement===document.body){e.preventDefault();enter()}
  return;
 }
 if(mode==='menu'){
  if(k==='Escape'){home();return}
  if(k.startsWith('Arrow')){
   e.preventDefault();const i=(selected+({ArrowLeft:5,ArrowRight:1,ArrowDown:1,ArrowUp:5}[k]))%6;
   choose(i);cards[i].focus({preventScroll:true});
  }else if(k==='Enter'&&(document.activeElement===document.body||cards.includes(document.activeElement))){e.preventDefault();start()}
  return;
 }
 if(e.metaKey||e.ctrlKey||e.altKey||e.isComposing)return;
 const a=keys.get(k);
 if(!a)return;
 e.preventDefault();if(e.repeat)return;
 if(a==='pause')pause();else press(k,a)
});
const ord=n=>n+(['th','st','nd','rd'][n]||'th');
function ai(r,dt){
 r.brain-=dt;
 if(r.ready){r.wait-=dt;if(r.wait<0)cast(r)}
 if(r.brain>0)return;
 r.brain=.07+.067*Math.random();
 if(r.d>=V){
  const o=race.things.find(o=>o.d>r.d&&o.d<r.d+385);
  if(o&&Math.random()<.43)r.goal=o.type==='orb'?o.x:-o.x;
  if(!r.glide&&Math.random()<.06)jump(r);
  return;
 }
 if(!r.air){
  const edge=r.ground&&r.ground.end-r.d<116&&r.ground.end!==Z&&r.ground.end!==Z*2;
  const trap=race.things.find(o=>o.type==='trap'&&o.d>r.d+20&&o.d<r.d+164&&Math.abs(o.y-r.y)<90);
  const bamboo=race.floors.some(f=>f.wood&&f.x>r.d+90&&f.x<r.d+195);
  if((edge&&Math.random()<.71)||(trap&&Math.random()<.49)||(bamboo&&Math.random()<.26))jump(r)
 }
}
function contacts(r,dt){
 let y0=r.y,old=r.ground;
 r.vy+=dt*1960;
 r.soaring=r===race.me&&r.vy>0&&held.has('jump')&&r.air&&!r.hit;
 if(r.soaring)r.vy=Math.min(r.vy,253);
 r.y+=dt*r.vy;
 let land=null;
 for(const f of race.floors){
  if(f.x>r.d+13||f.end<r.d-12)continue;
  if(y0<=f.y+4&&r.y>=f.y&&r.vy>=0&&(!land||f.y<land.y))land=f;
 }
 if(land){
  if(r.air){
   r.land=.18;
   if(land.wood&&r.lastWood!==land){r.lastWood=land;r.boost=Math.max(r.boost,.47);if(r===race.me)sound.fx('boost')}
  }
  r.y=land.y;r.vy=0;r.air=false;r.ground=land;r.jumps=0;r.coyote=.115;
 }else{
  r.air=true;r.ground=null;
  if(!r.coyote&&r.jumps===0)r.jumps=1;
  if(r.y>727){
   let f=race.floors.find(f=>!f.wood&&f.end>r.d+24);
   if(f){
    if(!r.guard)stumble(r,.71);
    r.y=f.y-50;r.vy=-280;r.jumps=1;r.bounce=.34;
    burst(r,'#ffe486');
   }
  }
 }
 if(r.y<165){r.y=165;r.vy=Math.max(0,r.vy)}
}
function tick(dt){
 const s=race,me=s.me;
 s.t+=dt;
 if(s.t<0){
  const n=Math.ceil(-s.t);
  if(n!==s.num){s.num=n;sound.fx('count');$('count').textContent=n}
  return;
 }
 if(mode==='count'){mode='running';sound.play();sound.fx('go');$('count').textContent='GO!';hint('Jump twice  •  Hold to glide',1.6,'jump')}
 if(s.t>.54&&s.num){$('count').textContent='';s.num=0}
 s.hintTTL=Math.max(0,s.hintTTL-dt);
 s.beat=sound.beat();
 s.camRise+=(clamp((599-me.y)*.246,-14,108)-s.camRise)*dt*5.1;
 s.pan+=((me.boost?-.044:0)-s.pan)*dt*4;
 if(s.t-dt<2.08&&s.t>=2.08)hint(matchMedia('(pointer:coarse)').matches?'Tap the fist to punch':'Punch a guard',1.4,'punch');
 const control=Number(held.has('right'))-Number(held.has('left'));
 for(const r of s.runners){
  if(r.finish)continue;
  const human=r===me,flying=r.d>=V;
  for(const k of ['hit','aura','guard','boost','cast','glide','land','coyote','bounce','punch','recover'])r[k]=Math.max(0,r[k]-dt);
  if(!human)ai(r,dt);
  let offset=human?control*35:clamp((me.d-r.d)*.137,-57,68)+14*Math.sin(1.34*s.t+r.id);
  if(!human)for(const other of s.runners){
    if(r===other||other.finish||Math.abs(other.d-r.d)>125)continue;
    let dir=r.d<other.d?-1:1;
    offset+=dir*(125-Math.abs(other.d-r.d))*.65;
  }
  let target=flying?352+(human?0:offset*.64):r.base+offset;
  target+=(r.boost?147:0);
  r.speed+=((r.hit?target*.35:target)-r.speed)*Math.min(1,dt*13);
  const old=r.d;
  r.d+=r.speed*dt;
  // Set the ground stride in world units. In flight, cadence is independent of speed.
  r.step+=dt*(flying?1.64:r.air?1.25:r.speed/(r.size*r.stride));
  if(r.hit)r.hurtTime+=dt;
  if(r.d>=V){
   const dir=human?control:clamp(((r.goal??r.x)-r.x)*5,-1,1);
   r.dx+=(dir-r.dx)*dt*12;
   r.x=clamp(r.x+r.dx*1.9*dt,-.98,.98);
   r.air=true;r.vy=0;
  }else contacts(r,dt);
  r.airTime=r.air?r.airTime+dt:0;
  r.touchdown=1;
  if(r.air&&!flying&&r.vy>0){
   for(const f of s.floors){
    const gap=f.y-r.y;
    if(gap<0||gap>103)continue;
    const time=gap/(r.vy+42),x=r.d+time*r.speed;
    if(x>f.x-13&&x<f.end+12)r.touchdown=Math.min(r.touchdown,clamp(time/.121,0,1))
   }
  }
  r.wings+=((r.air&&r.soaring?1:0)-r.wings)*Math.min(1,dt*14);
  for(const o of s.things){
   if(o.d<old-25||o.mask&(1<<r.id))continue;
   if(o.type==='trap'&&r.punch&&o.d-r.d<153&&o.d>=r.d-25&&Math.abs(r.y-o.y)<100){
    o.mask|=1<<r.id;r.boost=Math.max(.43,r.boost);burst(r,'#ffac35');
    if(human)sound.fx('beat');
    continue
   }
   if(o.d>r.d+32){if(r.punch&&o.d<r.d+153)continue;break}
   const near=o.d>=V?Math.abs(o.x-r.x)<.245:o.type==='orb'?Math.abs(o.y-(r.y-55))<93:r.y>o.y-58;
   if(!near)continue;
   o.mask|=1<<r.id;
   if(o.type==='orb'){
    if(human)s.orbs++;
    if(!r.ready){
     r.ready=true;r.wait=.68+Math.random()*1.72;burst(r,'#ffdd4c');
     if(human){sound.fx('orb');if(!s.first){s.first=true;hint(matchMedia('(pointer:coarse)').matches?'Power ready! Tap the orb':'Power ready!',2,'fire')}}
    }else r.boost=Math.max(.5,r.boost)
   }else if(stumble(r,.57)&&o.d<V){r.vy=-490;r.air=true}
  }
  if(r.d>=L)r.finish=s.t-(r.d-L)/r.speed;
 }
 for(const list of [s.links,s.bursts])for(let i=list.length-1;i>=0;i--){list[i].life-=dt;if(list[i].life<=0)list.splice(i,1)}
 s.order.sort((a,b)=>a.finish&&b.finish?a.finish-b.finish:b.d-a.d);
 s.place=s.order.indexOf(me)+1;
 const next=Math.min(3,Math.floor(me.d/Z));
 if(next!==s.zone){
  s.zone=next;hint(next===3?'Steer  •  Boost upward':next===2?'Punch on the beat to dash':zones[next],2.3,next===3?'sky':next===2?'punch':'');
  sound.fx(next===3?'final':'go')
 }
 if(me.finish)finish()
}
function finish(){
 mode='finished';sound.stop();sound.fx('finish');
 const me=race.me;
 let best=0;
 try{best=Number(localStorage.getItem('dash.trailBest'));if(!best||best>me.finish)localStorage.setItem('dash.trailBest',me.finish)}catch{}
 const rows=race.order.map((r,i)=>'<div class="rank '+(r===me?'me':'')+'">'+ord(i+1)+'<span class="face" style="'+styleFor(r.id)+'"></span>'+heroes[r.id][0]+(r===me?' (you)':'')+'<i>'+(r.finish?r.finish.toFixed(2)+' s':Math.floor(r.d/L*100)+'%')+'</i></div>').join('');
 modal(race.place===1?'Victory!':ord(race.place)+' place','<p>Wildwood Rally &nbsp; · &nbsp; '+(!best||me.finish<best?'New best!':'Best '+best.toFixed(2)+' s')+'</p>'+rows,[['Race again',start],['Choose hero',exitRace,true]],'results');
}
const panels=['#ff8d30','#59c7ff','#bd79ef','#80da36','#fe7247','#ff84b7'];
const markers=Array.from(document.querySelectorAll('.road b'));
const slots=heroes.map((hero,i)=>{
 const el=document.createElement('div');el.className='slot';
 el.innerHTML='<svg><use href="#h'+i+'"/></svg><i></i>';
 $('order').appendChild(el);return el
});
function prepareHUD(s){
 s.orbs=0;
 s.order.sort((a,b)=>b.d-a.d);
 s.place=s.order.indexOf(s.me)+1;
 $('pin').firstElementChild.setAttribute('href','#h'+s.me.id);
 $('orbGoal').textContent='/ '+s.things.filter(o=>o.type==='orb').length;
 for(let i=0;i<slots.length;i++){
  const slot=slots[i];slot.dataset.hero='';slot.lastElementChild.textContent=i+1
 }
}
function label(el,value){if(el.textContent!==value)el.textContent=value}
function updateHUD(s){
 const me=s.me;
 for(let i=0;i<slots.length;i++){
  const slot=slots[i],id=s.order[i].id;
  if(slot.dataset.hero===String(id))continue;
  slot.dataset.hero=id;slot.classList.toggle('mine',id===me.id);
  slot.style.setProperty('--team',panels[id]);
  slot.querySelector('use').setAttribute('href','#h'+id);
  slot.setAttribute('aria-label',ord(i+1)+' '+heroes[id][0])
 }
 label($('zone'),zones[s.zone]);label($('section'),(s.zone+1)+'/4');
 label($('move'),s.zone===3?'Steer':'Move');label($('howJump'),s.zone===3?'Rise':'Double Jump');
 label($('place'),ord(s.place));label($('collected'),String(s.orbs));
 const tenth=Math.floor(Math.max(0,me.finish||s.t)*10);
 if(s.lastTenth!==tenth){
  const two=n=>String(n).padStart(2,'0');
  label($('timer'),two(Math.floor(tenth/600))+':'+two(Math.floor(tenth/10)%60)+'.'+tenth%10);
  s.lastTenth=tenth
 }
 const progress=me.finish?1:(s.zone+clamp((me.d-s.zone*Z)/(s.zone===3?L-V:Z),0,1))/4;
 $('bar').style.transform='scaleX('+progress.toFixed(5)+')';
 $('pin').style.left=(progress*100).toFixed(3)+'%';
 const lit=me.finish?4:s.zone+1;
 if(s.lastLit!==lit){markers.forEach((m,i)=>m.classList.toggle('lit',i<lit));s.lastLit=lit}
 const tip=$('tip'),msg=s.hintTTL?s.hint:'';
 if(s.lastHint!==msg){
  tip.hidden=!msg;
  const touch=matchMedia('(pointer:coarse)').matches;
  const indices={jump:[2,2],punch:[3],fire:[4],sky:[0,1,2]}[s.hintKind]||[];
  label(tip.firstElementChild,msg);
  tip.lastElementChild.innerHTML=touch?'':indices.map(i=>'<kbd>'+hotkey(i)+'</kbd>').join('');
  s.lastHint=msg
 }
 const key=me.ready?heroes[me.id][1]:'Grab orb';
 if($('powerName').textContent!==key){
  label($('powerName'),key);$('fire').classList.toggle('ready',me.ready);
  $('fire').setAttribute('aria-label',key)
 }
}
function frame(now){
 if(mode!=='count'&&mode!=='running')return;
 const s=race;
 let delta=Math.min((now-lastFrame)/1000,.12);lastFrame=now;
 s.clock+=delta;
 while(delta>0&&mode!=='finished'){let step=Math.min(delta,1/90);tick(step);delta-=step}
 view.draw(s);
 updateHUD(s);
 if(mode!=='finished')raf=requestAnimationFrame(frame);
}
window.addEventListener('resize',()=>{if(race){view.resize();view.draw(race)}});
