'use strict';
// 新星航站 / 01  声源按操作触发。正片使用独立的原生播放器，不接入这里的混音总线。
function createSoundstage(){
 const cuts={"key0":[0,0.115],"key1":[0.235,0.02422],"key2":[0.37922,0.02594],"lock0":[0.52516,0.21],"lock1":[0.85516,0.21],"lock2":[1.18516,0.18331],"iron0":[1.48847,0.31],"iron1":[1.91847,0.31],"hatch0":[2.34847,0.54],"hatch1":[3.00847,0.54],"radio0":[3.66847,0.52],"radio1":[4.30847,0.52],"warp":[4.94847,1.19],"pass":[6.25847,3],"rail":[9.37847,0.38],"vent":[9.87847,0.58],"gate":[10.57847,0.82],"bell":[11.51847,2.75],"felt":[14.38847,2.75],"cabin":[17.25847,6.4],"silk":[23.77847,6.4]};
 // YA–01 I3 A1 晶露短尾。切点以 48 kHz 采样计；保留空间轨，不再加航站混响。
 const yaCuts=[[0,39984],[44784,62064],[111648,31958],[148406,36624],[189830,48144],[242774,24312],[271886,38064],[314750,86064]];
 let yaBank,yaLoading;
 function loadYa(){
  if(yaBank||yaLoading)return;
  yaLoading=fetch('nova/ya-a1.mp3?v=34').then(r=>{if(!r.ok)throw Error('YA');return r.arrayBuffer()})
   .then(bytes=>ctx.decodeAudioData(bytes)).then(b=>{if(b.duration>=8.35)yaBank=b})
   .catch(()=>{}).finally(()=>yaLoading=null);
 }
 const modes={comfort:['舒适',.35,.28,.49,.31],immersive:['沉浸',.51,.43,.64,.50],focus:['专注',0,0,.38,0]};
 const levels={bed:0,music:0,fx:0,life:0},channels=Object.keys(levels);
 let mode='comfort',duck=1,majorUntil=0,stream,tail,solo,soloUntil=0;
 const sliders={},bursts=new Map();
 function setMix(id){mode=id;channels.forEach((k,i)=>levels[k]=modes[id][i+1])}
 setMix(mode);
 try{
  const s=JSON.parse(localStorage.getItem('nova-mix'));
  if(s&&Object.hasOwn(modes,s.mode)&&channels.every(k=>Number.isFinite(s[k])&&s[k]>=0&&s[k]<=1)){
   mode=s.mode;for(const k of channels)levels[k]=s[k];
  }
 }catch{}
 function saveMix(){try{localStorage.setItem('nova-mix',JSON.stringify({mode,...levels}))}catch{}}
 function mix(factor=duck){
  duck=factor;
  for(const key of channels)if(bus[key])bus[key].dry.gain.setTargetAtTime(levels[key]*(key==='fx'?1:duck),ctx.currentTime,duck<1?.065:.32);
 }
 function density(name,gap){
  const now=performance.now(),b=bursts.get(name)||{at:-Infinity,count:0};
  b.count=now-b.at<gap?b.count+1:0;b.at=now;bursts.set(name,b);return [1,.56,.25][b.count]||0;
 }
 function priority(ms){
  majorUntil=performance.now()+ms;endFlow();fade(v=>['ui','ship','robot','event'].includes(v.tag),.055);
  mix(.36);
 }
 function busy(){return (optics.voyage!==null&&mode!=='focus'&&(!body.dataset.ambientPass||mode==='immersive'))||performance.now()<majorUntil}

 const labels={bed:'舱内环境',music:'星际配乐',fx:'操作特效',life:'向导通讯'};
 const clamp=(x,lo=-1,hi=1)=>Math.min(hi,Math.max(lo,x));
 const random=(a,b)=>a+Math.random()*(b-a),pitch=n=>2**(n/12);
 const last={},pickers={},voices=new Set(),bus={};
 let ctx,master,bank,loading,active=false,enabled=true,stopTimer,clock,nextBar,bar,nextAir,nextCall,room='',serial=0;
 // 各区域共享 E 调动机；和声走向、疏密、声像和舱内气流随区域变化。
 const score={
  limen: {pace:8.6,air:.048,rate:.94,roots:[0,-5,0,-7],steps:[19,11,14],spark:.4},
  home:  {pace:5.9,air:.126,rate:.91,roots:[0,-5,-3,-7],steps:[7,14,16,11,7],spark:1},
  reel:  {pace:5.4,air:.145,rate:.72,roots:[-3,-5,0,-7],steps:[0,7,11,4],spark:.75},
  atlas: {pace:6.8,air:.083,rate:1.21,roots:[0,-7,-3,-5],steps:[19,14,23,16,26],spark:.9},
  matrix:{pace:4.2,air:.092,rate:1.05,roots:[-3,0,-7,0],steps:[0,12,7,14,4,7],spark:.8},
  index: {pace:7.2,air:.08,rate:.96,roots:[0,-5,-7,-5],steps:[7,4,2],spark:.48},
  lab:   {pace:4.9,air:.15,rate:.83,roots:[-3,-7,0,-5],steps:[7,2,14,9],spark:.63},
  bio:   {pace:7,air:.066,rate:.84,roots:[0,-5,-3,0],steps:[4,11,7,2],spark:.56}
 };
 let meter,frequencies,output,splitter,scopes;
 // Passive taps: never route a second signal to the speakers.
 function inspectMix(bins,peaks){
  if(!active||!meter||!enabled)return false;
  if(!splitter){
   splitter=ctx.createChannelSplitter(2);output.connect(splitter);
   scopes=[0,1].map(i=>{const analyser=ctx.createAnalyser();analyser.fftSize=512;splitter.connect(analyser,i);return [analyser,new Float32Array(512)]});
  }
  meter.getByteFrequencyData(bins);
  scopes.forEach(([scope,data],i)=>{scope.getFloatTimeDomainData(data);let max=0;for(const x of data)max=Math.max(max,Math.abs(x));peaks[i]=max});
  return ctx.sampleRate;
 }
 function releaseMix(){if(splitter){output.disconnect(splitter);splitter.disconnect();splitter=scopes=null}}

 function level(){
  if(!active||!meter)return 0;
  meter.getByteFrequencyData(frequencies);
  let value=0;for(let i=1;i<15;i++)value+=frequencies[i];
  return clamp((value/14-12)/140,0,1);
 }
 function setup(){
  ctx=new AudioContext({latencyHint:'interactive'});
  master=ctx.createGain();master.gain.value=0;
  const limiter=ctx.createDynamicsCompressor();
  limiter.threshold.value=-12;limiter.knee.value=8;limiter.ratio.value=9;limiter.attack.value=.003;limiter.release.value=.21;
  master.connect(limiter).connect(ctx.destination);
  meter=ctx.createAnalyser();meter.fftSize=1024;meter.smoothingTimeConstant=.73;
  frequencies=new Uint8Array(meter.frequencyBinCount);limiter.connect(meter);output=limiter;
  // 两声道早期反射和短混响；各通道保留独立的音量控制。
  const ir=ctx.createBuffer(2,Math.floor(ctx.sampleRate*1.68),ctx.sampleRate);
  for(let c=0;c<2;c++){
   const data=ir.getChannelData(c);let a=0;
   for(let i=0;i<data.length;i++){
    const t=i/ctx.sampleRate;a=.78*a+.22*random(-1,1);
    data[i]=t<.021?0:a*Math.exp(-4.5*t);
   }
   for(const t of [.031,.052,.089])data[Math.floor((t+c*.01)*ctx.sampleRate)]+=.7;
  }
  for(const [key,v] of Object.entries(levels)){
   const dry=ctx.createGain(),send=ctx.createGain(),reverb=ctx.createConvolver();
   reverb.buffer=ir;send.gain.value={bed:.07,music:.31,fx:.095,life:.08}[key];
   send.connect(reverb).connect(dry);dry.gain.value=v;dry.connect(master);bus[key]={dry,send};
  }
 }
 // 统一的音量包络、声像移动与限流；在同一音频时钟上安排事件，避免计时器漂移。
 function emit(name,vol,delay=0,rate=1,pan=0,end=pan,layer='fx',length=Infinity,attack=.004,release=.022,tag=''){
  if(!active||!bank||!levels[layer]||voices.size>=48||mode==='focus'&&groupTag==='event')return;
  if(!tag&&groupTag)tag=groupTag;
  const [offset,span]=tag==='robot'?yaCuts[name].map(n=>n/48000):cuts[name],d=Math.min(length,span/rate),at=ctx.currentTime+.006+delay;
  const src=ctx.createBufferSource(),g=ctx.createGain(),pos=ctx.createStereoPanner();
  src.buffer=tag==='robot'?yaBank:bank;src.playbackRate.value=rate;
  // 飞越时靠近升调，掠过中线后降调；平均速率保持原切点。
  if(tag==='ship'||(tag==='voyager'&&name==='pass')){
   src.playbackRate.setValueAtTime(rate*1.065,at);
   src.playbackRate.linearRampToValueAtTime(rate*1.045,at+d*.37);
   src.playbackRate.linearRampToValueAtTime(rate*.955,at+d*.63);
   src.playbackRate.linearRampToValueAtTime(rate*.935,at+d);
  }
  pos.pan.setValueAtTime(clamp(pan),at);pos.pan.linearRampToValueAtTime(clamp(end),at+d);
  const rise=Math.min(attack,d*.42),tail=Math.min(release,d*.48);
  g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(vol,at+rise);
  g.gain.setValueAtTime(vol,at+d-tail);g.gain.linearRampToValueAtTime(0,at+d);
  const range=tag==='ship'?ctx.createGain():null;
  src.connect(g).connect(pos);const out=range?pos.connect(range):pos;out.connect(bus[layer].dry);if(tag!=='robot')out.connect(bus[layer].send);
  const voice={src,g,pos,tag,layer,range};voices.add(voice);
  src.onended=()=>{voices.delete(voice);src.disconnect();g.disconnect();pos.disconnect();range?.disconnect()};
  src.start(at,offset);src.stop(at+d);return voice;
 }
 function fade(test,d=.09){
  const now=ctx.currentTime;
  for(const v of voices)if(test(v)&&!v.fading){
   v.fading=true;const p=v.g.gain;
   if(p.cancelAndHoldAtTime)p.cancelAndHoldAtTime(now);else{const level=p.value;p.cancelScheduledValues(now);p.setValueAtTime(level,now)}
   p.linearRampToValueAtTime(0,now+d);v.src.stop(now+d+.002);
  }
 }
 function allow(key,ms){
  const now=performance.now();if(now-(last[key]??-Infinity)<ms)return false;last[key]=now;return true;
 }
 function pick(key,n=2){const next=((pickers[key]??-1)+1+Math.floor(Math.random()*(n-1)))%n;pickers[key]=next;return key+next}
 function chime(notes,v,gap,pan=0,layer='fx',kind='bell',start=0){
  notes.forEach((n,i)=>emit(kind,v*(1-i*.07),start+gap*i,pitch(n),pan+.24*Math.sin(i*2),pan,layer,2.8,.006,.2));
 }
 function pulse(){
  if(!active)return;
  const now=ctx.currentTime,base=score[room];
  const phase=document.body.dataset.sun;
  const s=room==='home'?{...base,...({dawn:{steps:[4,7,11,14,16],pace:6.7},day:{rate:1.13,pace:5.1},dusk:{steps:[11,7,4,2],rate:.78},night:{air:.084,pace:7.3,spark:.75}}[phase])}:base;
  if(levels.bed&&now+.22>=nextAir){
   const d=6.4/s.rate;
   emit('cabin',s.air,Math.max(0,nextAir-now),s.rate,bar%2?.23:-.23,0,'bed',d,1,1.35);
   nextAir=Math.max(nextAir,now)+d-1.26;
  }
  if(levels.music&&now+.3>=nextBar){
   const start=Math.max(0,nextBar-now),root=s.roots[bar%4],length=s.pace+1.35;
   for(const [n,pan,v] of [[root,-.36,.115],[root+7,.39,.067],[root-12,.06,.075]]){
    // 长音用低八度拉伸，交叠柔和过渡，避免听见拼接处。
    emit('silk',v,start,pitch(n-12),pan,-pan,'music',length,1.4,1.8,'pad');
   }
   const timing=room==='matrix'?[0,.25,.375,.75]:room==='atlas'?[.08,.59,.74]:[.12,.38,.68];
   timing.forEach((p,i)=>{
    if(i&&Math.random()<(room==='matrix'?.14:.37))return;
    const n=s.steps[(i+bar*2)%s.steps.length];
    emit(room==='atlas'?'bell':'felt',random(.073,.119)*s.spark,start+p*s.pace,pitch(n),random(-.56,.56),0,'music',3.4,.017,.35,'phrase');
   });
   nextBar=Math.max(nextBar,now)+s.pace;bar++;
  }
  if(!busy()&&duck!==1)mix(1);
  if(now>=nextCall&&!busy()&&mode==='immersive'&&!stream&&performance.now()-(last.confirm??-Infinity)>1800){
   if((room==='lab'||room==='home')&&!document.querySelector('#expressions [aria-pressed=true]')&&yaBank)cue('robot',5);
   else if(room==='atlas')chime([19,14],.038,.46,-.55,'life');
   nextCall=now+random(27,49);
  }
 }
 function enter(to){
  if(!active||room===to)return;
  room=to;endFlow();delete last.slide;fade(v=>['ship','ui','robot','event'].includes(v.tag));fade(v=>v.layer==='bed'||v.tag==='pad'||v.tag==='phrase',.78);
  nextAir=ctx.currentTime;nextBar=nextAir+.12;nextCall=nextAir+random(18,34);bar=0;pulse();
 }
 let groupTag='',quietLanding=false;
 function cue(key,x=0,p=0){
  if(!active||document.hidden||player.open)return;
  // 穿越声与到达声成对限频，视觉可单独重播。
  if(key==='jump'&&x===0){
   quietLanding=!allow('departure',12000);
   if(quietLanding)return;
  }
  if(key==='land'&&quietLanding){quietLanding=false;return}
  if(key==='robot'&&(!levels.life||!yaBank||mode==='focus'||speaking)){if(!yaBank)loadYa();return}
  if(key==='hover'&&mode!=='immersive')return;
  if(key==='room'&&!allow('navigation',920))return;
  const now=performance.now(),major=['room','jump','land','gravity'].includes(key);
  if(major){
   if(key==='room'&&room==='limen'&&now<majorUntil)return;
   fade(v=>['route','jump','form','joint'].includes(v.tag),.055);
   priority(key==='jump'?1280:key==='gravity'?1170:530);
   if(!allow('transfer',410)&&key!=='land')return;
   if(mode==='focus'||(key==='room'&&now-last.landing<300)){
    if(key!=='land')emit('lock0',.14,0,.84,0,0,'fx',.16,.01,.06,'route');return;
   }
   if(key==='land')last.landing=now;
  }else if(busy()||now<soloUntil&&['hover','robot','scan','tap'].includes(key))return;
  if(mode==='focus'&&!major&&!['tap','star','seal','unseal','form'].includes(key))return;
  if(key==='slide'){
   // A slow device can split one scroll into several short bursts. Do not replay the attack.
   const repeat=!stream&&now-(last.slide??-Infinity)<1750;last.slide=now;
   if(!repeat)flow(key,.64,-Math.sign(x)*.53);return;
  }
  if(['tap','hover','star','scan','color','form','seal','unseal','robot'].includes(key)){
   const name=key==='seal'||key==='unseal'?'joint':key;
   const gain=density(name,key==='robot'?1900:key==='hover'?630:460);
   if(!gain||stream||!allow(name+'-ui',({hover:380,tap:175,star:235,scan:365,robot:1150,form:320})[key]||220))return;
   if(key==='hover'&&now-(last.confirm??-Infinity)<400)return;
   if(key!=='hover')last.confirm=now;
   fade(v=>v.tag==='ui'||v.tag==='form'||v.tag==='joint'||v.tag==='robot',.035);
   if(key==='robot'){
    const i=yaCuts[x]?x:0,pan=room==='lab'?-.12:.3;
    emit(i,.78*gain,0,1,pan,pan,'life',Infinity,.001,.012,'robot');return;
   }
   const [name1,v,rate,pan,d]=({hover:[pick('key',3),.052,1.03,x,.085],tap:[pick('lock',3),.135,.98,x,.16],star:['bell',.175,pitch([0,4,7,11,14][x%5]),p,.51],scan:['felt',.119,1.36,x,.4],color:['felt',.16,1.49,0,.47],form:['rail',.17,.86,x*.5,.32],seal:['hatch1',.17,1,0,.39],unseal:['hatch0',.17,1,0,.42]})[key];
   emit(name1,v*gain,0,rate,pan,key==='form'?-pan:pan,'fx',d,.006,d*.44,'ui');return;
  }
  if(key==='flight'){
   if(stream||!allow('flight',2600))return;
   solo=emit('pass',x?.22:.095,0,1,x||-.9,.95,'life',3,.88,1.12,'ship');return;
  }
  if(!major){if(stream||!allow('event',1300))return;soloUntil=now+1280;fade(v=>v.tag==='event',.06)}
  groupTag=major?'route':'event';try{perform(key,x,p)}finally{groupTag=''}
 }
 function perform(key,x,p){
  switch(key){
   case 'power':
    emit('gate',.24,0,.84);emit('vent',.084,.06,.65,-.55,.52);
    chime([-12,-5,4,14],.164,.158,0,'fx','felt',.12);break;
   case 'jump':
    emit('hatch0',.155,0,1.24,-.36,.23);emit('warp',.39,0,1,-.64,.57,'fx',1.19,.02,.16,'jump');break;
   case 'land':fade(v=>v.tag==='jump',.07);emit('gate',.32);emit('lock2',.15,.081,.8);if(room==='atlas')chime([7,14,19],.12,.14);break;
   case 'room':
    if(room==='limen'){chime([-5,0,7,14],.134,.29);break}
    if(!allow(key,160))break;
    emit('rail',.17,0,.75,-.3,.4);
    if(room==='atlas')chime([7,14,19],.107,.13);
    else if(room==='lab'||room==='reel')emit('hatch0',.19,.03,.96,.31,0);
    else if(room==='matrix')emit('iron0',.11,.12,.92);
    else emit('felt',.128,.09,pitch(room==='home'?0:7));break;
   case 'gravity':emit('warp',.27,0,.97,.8,-.8);emit('gate',.237,.97,.79);break;
   case 'sunflare':emit('vent',.18,0,.72,-.73,.56);chime([-5,2,9],.12,.32,.18);break;
   case 'signal':emit('radio0',.14,0,1.08,-.65,.3,'life');chime([19,14,19],.09,.21,.41);break;

   case 'hidden':chime([4,7,14,19,16],.17,.117);emit('vent',.11,0,.81,-.6,.6);break;
   case 'shower':
    emit('gate',.2,0,.86);chime([-12,-5,0,4,7,11],.174,.163,0,'fx','felt',.15);
    [19,16,14,11,7,4].forEach((n,i)=>emit('bell',.112,.85+.133*i,pitch(n),.82-i*.28,-.6));break;
  }
 }
 // One gesture owns one filtered cabin loop. Never queue multiple landing sounds.
 function endFlow(lock=false){
  clearTimeout(tail);if(!stream)return;
  const old=stream;stream=null;fade(v=>v===old,.082);
  if(lock&&active&&!busy()&&mode!=='focus')emit('lock2',.077,0,.9,old.side,0,'fx',.15,.009,.06,'ui');
 }
 function flow(kind,speed,side){
  if(!active||!levels.fx||busy()||mode==='focus')return;
  if(stream&&stream.kind!==kind)endFlow();
  if(!stream){
   fade(v=>v.tag==='ui',.04);
   if(kind==='slide')emit('rail',.102,0,.93,side*.45,0,'fx',.24,.018,.11,'ui');
   const src=ctx.createBufferSource(),g=ctx.createGain(),pos=ctx.createStereoPanner();
   src.buffer=bank;src.loop=true;src.loopStart=cuts.cabin[0]+.6;src.loopEnd=cuts.cabin[0]+5.7;
   g.gain.value=0;src.connect(g).connect(pos).connect(bus.fx.dry);
   const v=stream={src,g,pos,tag:'flow',kind};voices.add(v);
   src.onended=()=>{voices.delete(v);src.disconnect();g.disconnect();pos.disconnect()};src.start(0,src.loopStart);
  }
  const at=ctx.currentTime;stream.side=clamp(side);
  stream.src.playbackRate.setTargetAtTime(.79+.91*speed,at,.055);
  stream.pos.pan.setTargetAtTime(stream.side,at,.056);
  const amp=stream.g.gain;
  if(amp.cancelAndHoldAtTime)amp.cancelAndHoldAtTime(at);else amp.cancelScheduledValues(at);
  amp.setTargetAtTime(.041+.105*speed,at,.055);
  if(kind==='slide')amp.setTargetAtTime(.013,at+.15,.105);
  clearTimeout(tail);tail=setTimeout(()=>endFlow(kind==='slide'),kind==='slide'?660:130);
 }
 function drag(e){
  if(!active||!allow('drag',38))return;
  const el=e.currentTarget,dt=e.timeStamp-(el._soundAt||0),dx=e.clientX-(el._soundX??e.clientX);
  el._soundX=e.clientX;el._soundAt=e.timeStamp;
  if(dt>360||dt<=0||Math.abs(dx)<2)return;
  flow('drag',clamp(Math.abs(dx)/dt*.87,.035,1),e.clientX/innerWidth*2-1);
 }
 for(const name of ['pointerup','pointercancel'])addEventListener(name,()=>{if(stream?.kind==='drag')endFlow()});
 // 独立的过境声部。中途开声从当前画面续接，未来的声音也纳入退出淡出。
 let scoredVoyage=null;
 function voyagerScore(){
  if(!active||optics.voyage===null)return;
  const age=(performance.now()-optics.voyage)/1000,now=ctx.currentTime;
  if(age>=21.8||mode==='focus'||(body.dataset.ambientPass&&mode!=='immersive'))return;
  // 同一航次中途开声仍可续接，反复手动取消再召唤不重复起音。
  if(scoredVoyage!==optics.voyage){
   if(!allow('flyby',12000))return;
   scoredVoyage=optics.voyage;
  }
  priority(500);mix(.24);fade(v=>v.tag==='route'||v.tag==='jump',.09);
  fade(v=>v.tag==='ship',.25);
  function spot(at,name,v,speed,pan,end=pan,len=3,up=.012,down=.23){
   if(age<=at){
     // 声像取实际投影位置，尾部在主舰中心之后通过。护航机仍各自横穿画面。
     const cabin=name==='cabin'||name==='silk';
     const side=t=>clamp((optics.shipX(t,name==='cabin'?.27:.53)-.5)*1.65);
     if(cabin){pan=side(at);end=side(at+Math.min(len,cuts[name][1]/speed))}
     emit(name,v*(mode==='comfort'?.81:1),at-age,speed,pan,end,'fx',len,up,down,'voyager');
    }
  }
  for(const at of mode==='immersive'?[.28,1.53]:[.28]){
   spot(at,'radio0',.12,1.23,-.55,-.36,.21);
   spot(at+.03,'bell',.105,1.49,-.33,-.18,.85,.012,.39);
  }
  spot(3.1,'cabin',.32,.54,-.9,.05,11,3,3);
  spot(5.9,'gate',.18,.52,-.62,-.41);
  spot(8.1,'silk',.17,.58,-.5,.6,10,2,3);
  spot(10.7,'iron0',.094,.48,-.41,-.12);
  spot(11.8,'cabin',.43,.62,-.22,.94,10,3,3.4);
  spot(13.71,'pass',.33,1.61,-.96,.96,1.85,.55,.78);
  spot(14.65,'pass',.29,1.91,-.96,.96,1.56,.46,.64);
  spot(15.9,'vent',.14,.35,.22,.8,2,.48,.7);
  // 低频组，极小的拍频让机舱在舰尾经过时共振。
  for(const [hz,peak] of [[55,.15],[55.57,.075],[82.41,.063],[110,.043],[164.81,.018]]){
   const src=ctx.createOscillator(),pos=ctx.createStereoPanner(),g=ctx.createGain();
   const time=t=>now+Math.max(0,t-age),start=time(2.3),end=time(22);
   src.frequency.setValueAtTime(hz*(1.027-.0026*age),start);src.frequency.linearRampToValueAtTime(hz*.97,end);
   pos.pan.setValueAtTime(-.68+.065*age,start);pos.pan.linearRampToValueAtTime(.78,end);
   g.gain.setValueAtTime(0,start);
   if(age>2.3)g.gain.linearRampToValueAtTime(peak*Math.min(1,(age-2.3)/9,(22-age)/5),now+.1);
   for(const [t,v] of [[7,.39],[12,.77],[14,.58],[17,1],[19,.66],[22,0]])if(t>age+.11)g.gain.linearRampToValueAtTime(peak*v,time(t));
   src.connect(g).connect(pos).connect(bus.fx.dry);
   const voice={src,g,tag:'voyager',layer:'fx'};voices.add(voice);
   src.onended=()=>{voices.delete(voice);src.disconnect();g.disconnect();pos.disconnect()};
   src.start(start);src.stop(end);
  }
 }
 addEventListener('voyager',voyagerScore);
 addEventListener('fleetEnd',()=>{if(ctx){fade(v=>v.tag==='voyager',.14);mix(1)}});
 function refresh(){
  if(!ctx)return;
  const run=enabled&&!document.hidden&&!player.open;
  if(!run){
   ++serial;endFlow();majorUntil=soloUntil=0;clearInterval(clock);clearTimeout(stopTimer);
   if(active){active=false;fade(()=>true,.033);master.gain.setTargetAtTime(0,ctx.currentTime,.008)}
   stopTimer=setTimeout(()=>{if(!active&&ctx.state==='running')ctx.suspend().catch(()=>{})},95);
   return;
  }
  if(active){enter(view);return}
  clearTimeout(stopTimer);
  loadYa();
  const token=++serial;
  Promise.all([ctx.resume(),loadBank()]).then(()=>{
   if(token!==serial||!enabled||document.hidden||player.open)return;
   active=true;mix(1);master.gain.setTargetAtTime(.91,ctx.currentTime,powerUp?.07:.25);room='';enter(view);
   clock=setInterval(pulse,172);voyagerScore();
   if(powerUp){powerUp=false;cue('power')}
   if(celebrate){celebrate=false;cue('shower')}
   if(pendingKey!==null){playKey(pendingKey);pendingKey=null}
  }).catch(()=>{if(token!==serial)return;enabled=false;render();refresh();announce('声音未能加载，请再次开启')});
 }
 function loadBank(){
  if(bank)return bank;
  if(!loading)loading=(async()=>{
   const tag=document.createElement('script');tag.src='nova/samples.js';
   try{
    await new Promise((resolve,reject)=>{tag.onload=resolve;tag.onerror=reject;document.head.append(tag)});
   }finally{tag.remove()}
   const bytes=Uint8Array.from(atob(window.novaSamples),c=>c.charCodeAt(0));delete window.novaSamples;
   const b=await ctx.decodeAudioData(bytes.buffer);
   if(b.duration<30.1)throw Error('audio incomplete');bank=b;
  })().finally(()=>loading=null);
  return loading;
 }
 let powerUp=false,celebrate=false,pendingKey=null;
 function render(){
  const el=$('#audio');el.setAttribute('aria-pressed',enabled);el.title=enabled?'关闭音效':'开启音效';el.setAttribute('aria-label',el.title);
  $('#audio b').textContent=enabled?'ON':'OFF';$('#mixOn').textContent=el.title;
 }
 function ensureContext(){
  try{if(!ctx)setup();return true}catch{enabled=false;render();announce('此浏览器暂不支持航站音效');return false}
 }
 function toggle(){
  const next=!enabled;if(next&&!ensureContext())return;
  enabled=next;powerUp=enabled;pendingKey=null;celebrate=false;render();refresh();
 }
 // 默认开启，首次真实操作才接通音频；手动关闭后不会被其他操作重新打开。
 function wakeSound(e){
  if(!e.isTrusted||!enabled||player.open||e.target.closest?.('#audio,#mixOn')||ctx?.state==='running')return;
  if(ensureContext())refresh();
 }
 for(const name of ['pointerdown','touchend','keydown','click'])addEventListener(name,wakeSound,{capture:true,passive:true});
 function playKey(n){
  if(!enabled){toggle();powerUp=false}
  if(!enabled)return;
  if(!ctx){if(!ensureContext())return;refresh()}
  if(!active){pendingKey=n;return}
  chime([n],.31,0,0,mode==='focus'?'fx':'music','felt');
 }
 $('#audio').onclick=$('#mixOn').onclick=toggle;
 document.addEventListener('visibilitychange',refresh);
 window.addEventListener('pageshow',refresh);
 const presets=make('div','presets');presets.setAttribute('role','group');presets.setAttribute('aria-label','声音预设');$('#levels').before(presets);
 function markMix(){$('#mixer').dataset.mode=mode;for(const b of presets.children)b.setAttribute('aria-pressed',b.dataset.mode===mode)}
 for(const [id,[title]] of Object.entries(modes)){
  const b=make('button','',title);b.dataset.mode=id;b.onclick=()=>{
   if(mode===id)return;
   setMix(id);saveMix();markMix();mix(duck);
   if(active&&mode!=='immersive'&&body.dataset.ambientPass){fade(v=>v.tag==='voyager',.12);mix(1)}
   for(const k of channels){const [s,o]=sliders[k];s.value=o.textContent=Math.round(levels[k]*100)}
   if(mode==='focus'&&active){endFlow();fade(v=>!['ui','route'].includes(v.tag),.085)}
   if(active&&mode!=='focus'){room='';enter(view)}
  };presets.append(b);
 }markMix();
 for(const [key,label] of Object.entries(labels)){
  const row=make('label','',label),slider=make('input',''),count=make('output','',Math.round(levels[key]*100));
  slider.type='range';slider.value=count.textContent;slider.setAttribute('aria-label',label);
  sliders[key]=[slider,count];slider.oninput=()=>{
   levels[key]=slider.value/100;count.textContent=slider.value;
   mix();
  };
  slider.onchange=()=>{saveMix();if(active&&!busy()&&levels[key]>0&&allow('sample',490)){if(key==='life')cue('robot',0);else emit({bed:'cabin',fx:'lock0',music:'felt'}[key],.14,0,1,0,0,key,.38,.02,.12,'ui')}};
  row.append(slider,count);$('#levels').append(row);
 }
 [0,2,4,7,9,12,14,16].forEach((n,i)=>{
  const key=make('button','',['E','F♯','G♯','B','C♯','E⁺','F♯⁺','G♯⁺'][i]);key.onclick=()=>playKey(n);$('#keys').append(key);
 });
 let hoverTimer;
 addEventListener('pointerover',e=>{
  clearTimeout(hoverTimer);if(!active||mode!=='immersive'||e.pointerType!=='mouse')return;
  const b=e.target.closest('nav button,.quick,.file,.select button,#labtabs button,#modes button');
  if(!b||b.disabled||b.matches('[aria-current],[aria-pressed=true]'))return;
  const pan=e.clientX/innerWidth*1.5-.75;
  hoverTimer=setTimeout(()=>{if(b.matches(':hover'))cue('hover',pan)},165);
 });
 addEventListener('pointerdown',()=>clearTimeout(hoverTimer),true);
 addEventListener('click',e=>{
  if(!e.isTrusted)return;
  const b=e.target.closest('.select button,#tease,#motion,#full,#labtabs button,#cases button,#dismiss,#reset,.zoom button,#more,#less,#resetSky,.bioBox a');
  if(b&&!b.matches('[aria-pressed=true]:is(.select button,#labtabs button,#cases button)'))cue('tap',e.detail?e.clientX/innerWidth*1.4-.7:0);
 },true);
 render();
 let speaking=false;
 return {dialogue(on){speaking=!!on;if(speaking&&active)fade(v=>v.tag==='robot',.035)},cue,drag,refresh,level,inspectMix,releaseMix,playKey,occupied:()=>!!stream||performance.now()-(last.confirm??-Infinity)<1300,
  async arm(){
   if(!enabled){toggle();powerUp=false}
   if(!enabled||!ensureContext())return false;
   refresh();
   try{await Promise.all([ctx.resume(),loadBank()]);return active}catch{return false}
  },
  echo(n){if(active)chime([n],.28,0,(n-8)/20,mode==='focus'?'fx':'music','bell');else playKey(n)},
  solar(){if(active&&view==='home'){room='';enter('home')}},
  celebrate(){if(active)cue('shower');else if(enabled)celebrate=true},
  passing(x,near=0){
   if(!active||busy()||mode==='focus')return;
   if(mode==='immersive'&&!stream&&performance.now()-(last.confirm??-Infinity)>1300&&!near&&x>.42&&x<.5&&allow('orbit',25000))cue('flight');
   if(!solo||!voices.has(solo)||solo.fading||!allow('flypan',40))return;
   solo.pos.pan.setTargetAtTime(clamp(x*2-1),ctx.currentTime,.055);
   solo.src.playbackRate.setTargetAtTime(1.09-.18*clamp(x,0,1)+near*.08,ctx.currentTime,.07);
   solo.range.gain.setTargetAtTime(.52+.36*(1-clamp(Math.abs(x-.5)*2,0,1))+.32*near,ctx.currentTime,.06);
  }};
}
