// Sunny Bay. Original 156 bpm synth-pop cue with an alternate bridge and final sprint.
const sound=(()=>{
 let a, music, effects,noise, index=0,next=0,playing=false,fast=false;
 const level={music:.56,effects:.79};
 try{for(const key in level){let l=localStorage.getItem('dash.'+key);if(l!==null)level[key]=Math.max(0,Math.min(+l,1))}}catch{}
 function set(key,value){
  level[key]=value;
  try{localStorage.setItem('dash.'+key,value)}catch{}
  if(a)(key==='music'?music:effects).gain.setTargetAtTime(value,a.currentTime,.025);
 }
 function init(){
  if(a){if(a.state==='suspended')a.resume();return}
  if(!window.AudioContext)return;
  a=new AudioContext(); const mix=a.createDynamicsCompressor();
  mix.threshold.value=-13;mix.ratio.value=5;mix.knee.value=12;mix.attack.value=.004;mix.release.value=.15;
  mix.connect(a.destination);
  for(const key in level){
    const g=a.createGain();g.gain.value=level[key];g.connect(mix);
    if(key==='music')music=g;else effects=g;
  }
  noise=a.createBuffer(1,a.sampleRate*.3,a.sampleRate);
  const samples=noise.getChannelData(0);for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;
  setInterval(schedule,45);
 }
 function note(f,d,v,type='sine',end=f,t=a.currentTime,bus=effects,attack=.009){
  const o=a.createOscillator(),g=a.createGain();o.type=type;
  o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(end,t+d*.83);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+attack);g.gain.exponentialRampToValueAtTime(.0001,t+d);
  o.connect(g);g.connect(bus);o.start(t);o.stop(t+d+.005);
 }
 function hiss(t,d,vol,hz,bus=music){
  const src=a.createBufferSource(),f=a.createBiquadFilter(),g=a.createGain();src.buffer=noise;
  f.type='highpass';f.frequency.value=hz;
  g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);
  src.connect(f);f.connect(g);g.connect(bus);src.start(t);src.stop(t+d);
 }
 const Hz=n=>440*2**((n-69)/12);
 const chords=[[38,54,57,61],[33,52,57,61],[40,56,59,64],[37,52,56,61],[38,54,57,61],[33,52,57,61],[40,56,59,64],[42,57,61,64]];
 const lead=[
 [78,0,0,76,0,73,0,69,0,73,0,76,78,0,81,0],
 [80,0,76,0,0,73,0,69,0,0,0,71,73,0,76,0],
 [76,0,0,71,0,68,0,71,0,76,0,78,80,0,83,0],
 [81,0,80,0,78,0,76,0,73,0,0,0,0,73,76,0],
 [78,0,0,76,0,73,0,69,0,73,0,76,78,0,81,0],
 [85,0,0,83,0,81,0,80,0,76,0,0,0,73,0,76],
 [83,0,80,0,0,76,0,71,0,76,0,78,80,0,76,0],
 [78,0,0,81,0,80,0,78,0,0,0,0,73,0,76,0]];
 function step(n,t){
  const s=n%16,b=(n>>4)%8,bridge=!fast&&((n>>4)%16>=8),ch=chords[b];
  if(s%4===0&&(!bridge||s%8===0)||s===14&&b%2===1){
   note(152,.29,.6,'sine',34,t,music,.002);note(90,.19,.28,'sine',46,t+.026,music);
  }
  if(s%8===4||b===7&&s>=13){
   hiss(t,.19,.225,1300);hiss(t+.022,.12,.14,1000);note(255,.146,.15,'triangle',126,t,music);
  }
  if(s%2===0||fast||s===15)hiss(t,s%4===2?.122:.047,s%4===2?.12:.052,6700);
  if(s===0&&b%4===0)hiss(t,.29,.16,3000);
  if([0,3,6,8,10,14].includes(s)){
   const f=Hz(ch[0]+(s===6||s===14?12:0));
   note(f,.32,.36,'triangle',f,t,music);note(f/2,.3,.21,'sine',f/2,t,music);
  }
  if([2,7,10,14].includes(s))for(let i=1;i<4;i++){
    let f=Hz(ch[i]);note(f,.27,.078,'triangle',f,t,music);
    note(f*2,.22,.028,'sawtooth',f*2.004,t,music,.026);
  }
  let pitch=lead[b][s];
  if(bridge)pitch=s%2===0?ch[1+(s/2%3)]+12:0;
  if(pitch){
   let f=Hz(pitch);
   note(f,.294,.128,'triangle',f,t,music);
   note(f*.998,.23,.038,'square',f,t,music);
   note(f,.28,.041,'sine',f,t+.27,music);
   if(fast)note(f/2,.32,.088,'triangle',f/2,t,music);
  }
  if(fast&&s%2)note(Hz(ch[(s%3)+1]+12),.17,.047,'sine',Hz(ch[(s%3)+1]+12),t,music);
 }
 function schedule(){
  if(!playing||!a)return;
  if(next<a.currentTime-.05)next=a.currentTime+.01;
  while(next<a.currentTime+.16){if(level.music>0)step(index,next);index++;next+=15/(fast?170:156)}
 }
 function play(resume=false){if(!a)return;playing=true;if(!resume){index=0;fast=false}next=a.currentTime+.02;schedule()}
 function fx(key){
  if(!a||!level.effects)return;
  let t=a.currentTime;
  const seq=(ns,d,v=.17)=>ns.forEach((n,i)=>note(Hz(n),d*2.5,v,'triangle',Hz(n),t+i*d));
  switch(key){
   case 'pick':seq([69,76],.055);break;
   case 'swing':hiss(t,.17,.2,740,effects);note(216,.13,.18,'triangle',91);break;
   case 'beat':note(207,.21,.38,'sine',51);seq([76,81],.048,.18);break;
   case 'count':note(494,.26,.26,'square');break;
   case 'go':seq([69,73,76,81],.057,.33);break;
   case 'orb':seq([81,88,93],.062,.22);break;
   case 'jump':note(254,.24,.25,'triangle',920);break;
   case 'zap':hiss(t,.26,.3,2300,effects);note(1260,.36,.15,'sawtooth',117);seq([73,80,85],.048);break;
   case 'boost':hiss(t,.29,.22,1200,effects);note(115,.48,.27,'triangle',830);break;
   case 'hit':note(322,.34,.29,'triangle',58);hiss(t,.23,.32,380,effects);break;
   case 'final':seq([73,76,81,85],.12,.24);fast=true;break;
   case 'finish':seq([69,73,76,81,0,81,83,85,88,93],.115,.29);break;
  }
 }
 function weather(id){
  if(!a||!level.effects)return;
  const t=a.currentTime;
  if(id===0){
   // Sharp discharge followed by uneven, low-passed rolling echoes.
   hiss(t+.094,.083,.195,1640,effects);
   hiss(t+.157,.14,.08,780,effects);
   note(139,.36,.32,'sine',42,t+.117,effects,.004);
   for(const [delay,vol,cut,dur] of [[.111,.57,2080,.246],[.18,.63,615,.48],[.32,.78,280,.61],[.58,.69,205,.88],[.96,.44,161,.83],[1.24,.32,118,.77]]){
    const src=a.createBufferSource(),f=a.createBiquadFilter(),g=a.createGain(),when=t+delay;
    src.buffer=noise;src.loop=true;src.playbackRate.value=.88-delay*.38;
    f.type='lowpass';f.frequency.setValueAtTime(cut,when);f.frequency.exponentialRampToValueAtTime(72,when+dur);
    g.gain.setValueAtTime(0,when);g.gain.linearRampToValueAtTime(vol,when+delay*.07);
    g.gain.exponentialRampToValueAtTime(.0001,when+dur);
    src.connect(f);f.connect(g);g.connect(effects);src.start(when);src.stop(when+dur)
   }
   return
  }
  function sweep(at,start,end,duration,vol,res=1.2){
   const src=a.createBufferSource(),f=a.createBiquadFilter(),g=a.createGain(),when=t+at;
   src.buffer=noise;src.loop=true;src.playbackRate.value=.84+at*.63;
   f.type='bandpass';f.Q.value=res;
   f.frequency.setValueAtTime(start,when);f.frequency.exponentialRampToValueAtTime(end,when+duration);
   g.gain.setValueAtTime(0,when);g.gain.linearRampToValueAtTime(vol,when+minAttack(duration));
   g.gain.exponentialRampToValueAtTime(.0001,when+duration);
   src.connect(f);f.connect(g);g.connect(effects);src.start(when);src.stop(when+duration)
  }
  function minAttack(d){return Math.min(.064,d*.17)}
  if(id===1){
   sweep(0,760,6800,.84,.28);
   for(const [i,f] of [1520,2260,3040,1890,3020,4520].entries()){
    note(f,.42,.065,'sine',f*1.018,t+.113+i*.037);
    hiss(t+.113+i*.037,.074,.055,5400,effects)
   }
  }else if(id===2){
   sweep(0,134,3320,.48,.31,2);sweep(.146,2700,88,.85,.27);
   note(466,.59,.19,'sine',59,t+.143);
   note(233,.93,.11,'triangle',55,t+.28)
  }else if(id===3){
   for(let i=0;i<6;i++){
    const delay=.04+i*.053;
    sweep(delay,1030+151*i,440,.31,.14,1.1);
    note(324+i*42,.18,.106,'triangle',128+i*31,t+delay)
   }
  }else if(id===4){
   sweep(0,240,2950,.34,.32,.6);sweep(.15,1280,76,1.05,.56,.54);
   note(153,.45,.31,'sine',41,t+.17);
   for(let j=0;j<9;j++)hiss(t+.22+j*.091,.038,.073,2700+j*113,effects)
  }else if(id===5){
   sweep(.08,280,2810,.55,.14);
   for(const [i,f] of [226,438,319,755,486,1200,691,966].entries()){
    note(f,.174,.123,'sine',f*2.21,t+.035+i*.072,effects,.008)
   }
  }

 }
 let timer;
 function camp(){
  if(!a)return;
  clearInterval(timer);
  let n=0;
  const tune=[74,78,81,85,83,81,78,0,73,76,81,83,81,76,73,0,71,74,78,81,83,81,78,74,69,73,76,81,80,76,73,0];
  const pluck=()=>{
   const f=tune[n%32],t=a.currentTime;
   if(level.music&&f){
    note(Hz(f-12),.86,.142,'triangle',Hz(f-12),t,music);
    note(Hz(f),.64,.078,'sine',Hz(f),t+.012,music);
    if(n%4===0)note(Hz([38,33,35,33][Math.floor(n/8)%4]),1.45,.18,'triangle',Hz([38,33,35,33][Math.floor(n/8)%4]),t,music)
   }
   if(level.effects&&Math.random()<.4)hiss(t,.09,.03,1800,effects);
   n++;
  };
  pluck();timer=setInterval(pluck,235)
 }
 function beat(){
  if(!a)return 1;
  const phase=(index-(next-a.currentTime)*(fast?170:156)/15)/4;
  return Math.abs(phase-Math.round(phase))
 }
 return {init,set,level,play,fx,weather,camp,beat,stop(){playing=false;clearInterval(timer)}};
})();
