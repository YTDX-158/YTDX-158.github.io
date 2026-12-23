'use strict';
// 新星航站 / 01  声源按操作触发。正片使用独立的原生播放器，不接入这里的混音总线。
function createSoundstage(){
 const cuts={"key0":[0,0.115],"key1":[0.235,0.02422],"key2":[0.37922,0.02594],"lock0":[0.52516,0.21],"lock1":[0.85516,0.21],"lock2":[1.18516,0.18331],"iron0":[1.48847,0.31],"iron1":[1.91847,0.31],"hatch0":[2.34847,0.54],"hatch1":[3.00847,0.54],"radio0":[3.66847,0.52],"radio1":[4.30847,0.52],"warp":[4.94847,1.19],"pass":[6.25847,3],"rail":[9.37847,0.38],"vent":[9.87847,0.58],"gate":[10.57847,0.82],"bell":[11.51847,2.75],"felt":[14.38847,2.75],"cabin":[17.25847,6.4],"silk":[23.77847,6.4]};
 const levels={bed:.51,music:.43,fx:.64,life:.50};
 const labels={bed:'舱内环境',music:'星际配乐',fx:'操作特效',life:'向导通讯'};
 const clamp=(x,lo=-1,hi=1)=>Math.min(hi,Math.max(lo,x));
 const random=(a,b)=>a+Math.random()*(b-a),pitch=n=>2**(n/12);
 const last={},pickers={},voices=new Set(),bus={};
 let ctx,master,bank,loading,active=false,enabled=false,stopTimer,clock,nextBar,bar,nextAir,nextCall,room='',serial=0;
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
 let meter,frequencies;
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
  frequencies=new Uint8Array(meter.frequencyBinCount);limiter.connect(meter);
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
   reverb.buffer=ir;send.gain.value={bed:.09,music:.42,fx:.21,life:.14}[key];
   send.connect(reverb).connect(dry);dry.gain.value=v;dry.connect(master);bus[key]={dry,send};
  }
 }
 // 统一的音量包络、声像移动与限流；在同一音频时钟上安排事件，避免计时器漂移。
 function emit(name,vol,delay=0,rate=1,pan=0,end=pan,layer='fx',length=Infinity,attack=.004,release=.022,tag=''){
  if(!active||!bank||voices.size>=56)return;
  const [offset,span]=cuts[name],d=Math.min(length,span/rate),at=ctx.currentTime+.006+delay;
  const src=ctx.createBufferSource(),g=ctx.createGain(),pos=ctx.createStereoPanner();
  src.buffer=bank;src.playbackRate.value=rate;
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
  src.connect(g).connect(pos);pos.connect(bus[layer].dry);pos.connect(bus[layer].send);
  const voice={src,g,tag,layer};voices.add(voice);
  src.onended=()=>{voices.delete(voice);src.disconnect();g.disconnect();pos.disconnect()};
  src.start(at,offset);src.stop(at+d);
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
  if(now+.22>=nextAir){
   const d=6.4/s.rate;
   emit('cabin',s.air,Math.max(0,nextAir-now),s.rate,bar%2?.23:-.23,0,'bed',d,1,1.35);
   nextAir=Math.max(nextAir,now)+d-1.26;
  }
  if(now+.3>=nextBar){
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
  if(now>=nextCall){
   if(room==='lab'||room==='home'||room==='matrix')emit(pick('radio'),.048,0,.72,.62,.37,'life');
   else if(room==='atlas')chime([19,14],.038,.46,-.55,'life');
   nextCall=now+random(27,49);
  }
 }
 function enter(to){
  if(!active||room===to)return;
  room=to;fade(v=>v.tag==='ship');fade(v=>v.layer==='bed'||v.tag==='pad'||v.tag==='phrase',.78);
  nextAir=ctx.currentTime;nextBar=nextAir+.12;nextCall=nextAir+random(18,34);bar=0;pulse();
 }
 function cue(key,x=0,p=0){
  if(!active||document.hidden||player.open)return;
  const r=random(.94,1.06),d=Math.sign(x)||1;
  switch(key){
   case 'power':
    emit('gate',.24,0,.84);emit('vent',.084,.06,.65,-.55,.52);
    chime([-12,-5,4,14],.164,.158,0,'fx','felt',.12);break;
   case 'hover':if(allow(key,155))emit(pick('key',3),.069,0,1.08*r,x);break;
   case 'tap':if(allow(key,75))emit(pick('lock',3),.146,0,r,x);break;
   case 'jump':
    emit('hatch0',.155,0,1.24,-.36,.23);emit('warp',.39,0,1,-.64,.57,'fx',1.19,.02,.16,'jump');break;
   case 'land':fade(v=>v.tag==='jump',.07);emit('gate',.32);emit('lock2',.15,.081,.8);if(room==='atlas')chime([7,14,19],.12,.14);break;
   case 'room':
    if(room==='limen'){chime([-5,0,7,14],.134,.29);break}
    if(!allow(key,160))break;
    emit('rail',.17,0,.75,-.3,.4);
    if(room==='atlas')chime([7,14,19],.107,.13);
    else if(room==='lab'||room==='reel')emit('hatch0',.19,.03,.96,.31,0);
    else if(room==='matrix')cue('form',1);
    else emit('felt',.128,.09,pitch(room==='home'?0:7));break;
   case 'slide':
    if(!allow(key,102))break;
    emit('rail',.234,0,r,d*.72,-d*.49);emit(pick('lock',3),.123,.22,r,-d*.34);break;
   case 'star':if(allow(key,92))chime([[0,4,7,11,14][x%5]],.205,0,p);break;
   case 'form':{
    if(!allow(key,180))break;
    fade(v=>v.tag==='form',.05);
    const span=motion?.86:.21;
    emit('rail',.214,0,.61,-.75,.75,'fx',span,.014,.066,'form');
    for(let i=0;i<7;i++){
     const a=(i/3-1)*d;
     emit(pick('key',3),.111,i*span/8,.65+i*.124,a,a,'fx',.15,.002,.01,'form');
    }
    emit(pick('iron'),.14,span*.91,.8,0,0,'fx',.31,.004,.05,'form');break;
   }
   case 'gravity':emit('warp',.27,0,.97,.8,-.8);emit('gate',.237,.97,.79);break;
   case 'flight':if(allow(key,2600))emit('pass',x?.235:.115,0,1,x||-.9,x<-.85?.95:x?0:.95,'life',3,.88,1.12,'ship');break;
   case 'unseal':case 'seal':{
    const open=key==='unseal';fade(v=>v.tag==='joint',.04);
    const part=(name,v,t,s,a)=>emit(name,v,t,s,a,-a,'fx',.65,.004,.05,'joint');
    part(pick('iron'),.186,open?0:.31,.85,-.33);part('vent',.179,open?.034:0,open?1.1:1.52,.36);
    part(open?'hatch0':'hatch1',.21,0,1.17,.12);part(pick('lock',3),.17,.24,1.23,.52);break;
   }
   case 'robot':
    if(!allow(key,340))break;
    emit(pick('radio'),.143,0,1.2,.53,.43,'life',.28);
    chime([[7,14],[11,7,4],[4,11,14],[14,19,7,14]][x%4],.196,.081,.4,'life','felt',.038);break;
   case 'scan':if(allow(key,285))chime([7,14],.078,.064,x);break;
   case 'sunflare':emit('vent',.18,0,.72,-.73,.56);chime([-5,2,9],.12,.32,.18);break;
   case 'signal':emit('radio0',.14,0,1.08,-.65,.3,'life');chime([19,14,19],.09,.21,.41);break;
   case 'color':chime([0,7,14],.122,.079,-.24);break;
   case 'hidden':chime([4,7,14,19,16],.17,.117);emit('vent',.11,0,.81,-.6,.6);break;
   case 'shower':
    emit('gate',.2,0,.86);chime([-12,-5,0,4,7,11],.174,.163,0,'fx','felt',.15);
    [19,16,14,11,7,4].forEach((n,i)=>emit('bell',.112,.85+.133*i,pitch(n),.82-i*.28,-.6));break;
  }
 }
 // 手势强度由屏幕距离与采样间隔决定。节流后发短风声，松手自动收尾。
 function drag(e){
  if(!active||!allow('drag',88))return;
  const dt=e.timeStamp-(e.currentTarget._soundAt||0),dx=e.clientX-(e.currentTarget._soundX??e.clientX);
  e.currentTarget._soundX=e.clientX;e.currentTarget._soundAt=e.timeStamp;
  if(dt>360||dt<=0||Math.abs(dx)<2)return;
  const speed=clamp(Math.abs(dx)/dt*.87,.035,1),pan=e.clientX/innerWidth*2-1;
  emit('vent',.044+.096*speed,0,.64+speed*.9,pan,pan+Math.sign(dx)*.3,'fx',.24,.063,.11);
 }
 // 独立的过境声部。中途开声从当前画面续接，未来的声音也纳入退出淡出。
 function voyagerScore(){
  if(!active||optics.voyage===null)return;
  const age=(performance.now()-optics.voyage)/1000,now=ctx.currentTime;
  if(age>=21.8)return;
  fade(v=>v.tag==='ship',.25);
  function spot(at,name,v,speed,pan,end=pan,len=3,up=.012,down=.23){
   if(age<=at)emit(name,v,at-age,speed,pan,end,'fx',len,up,down,'voyager');
  }
  for(const at of [.28,1.53]){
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
 addEventListener('fleetEnd',()=>{if(ctx)fade(v=>v.tag==='voyager',.14)});
 function refresh(){
  if(!ctx)return;
  const run=enabled&&!document.hidden&&!player.open;
  if(!run){
   ++serial;clearInterval(clock);clearTimeout(stopTimer);
   if(active){active=false;fade(()=>true,.033);master.gain.setTargetAtTime(0,ctx.currentTime,.008)}
   stopTimer=setTimeout(()=>{if(!active&&ctx.state==='running')ctx.suspend().catch(()=>{})},95);
   return;
  }
  if(active){enter(view);return}
  clearTimeout(stopTimer);
  const token=++serial;
  Promise.all([ctx.resume(),loadBank()]).then(()=>{
   if(token!==serial||!enabled||document.hidden||player.open)return;
   active=true;master.gain.setTargetAtTime(.92,ctx.currentTime,.067);room='';enter(view);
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
 function toggle(){
  try{if(!ctx)setup()}catch{announce('此浏览器暂不支持航站音效');return}
  enabled=!enabled;powerUp=enabled;pendingKey=null;celebrate=false;render();refresh();
 }
 function playKey(n){
  if(!enabled){toggle();powerUp=false}
  if(!active){pendingKey=n;return}
  chime([n],.31,0,0,'music','felt');
 }
 $('#audio').onclick=$('#mixOn').onclick=toggle;
 document.addEventListener('visibilitychange',refresh);
 window.addEventListener('pageshow',refresh);
 for(const [key,label] of Object.entries(labels)){
  const row=make('label','',label),slider=make('input',''),count=make('output','',Math.round(levels[key]*100));
  slider.type='range';slider.value=count.textContent;slider.setAttribute('aria-label',label);
  slider.oninput=()=>{
   levels[key]=slider.value/100;count.textContent=slider.value;
   if(bus[key])bus[key].dry.gain.setTargetAtTime(levels[key],ctx.currentTime,.017);
  };
  slider.onchange=()=>{if(active&&levels[key]>0)emit({bed:'cabin',fx:'lock0',music:'felt',life:'radio1'}[key],.18,0,1,0,0,key,.63,.01,.1)};
  row.append(slider,count);$('#levels').append(row);
 }
 [0,2,4,7,9,12,14,16].forEach((n,i)=>{
  const key=make('button','',['E','F♯','G♯','B','C♯','E⁺','F♯⁺','G♯⁺'][i]);key.onclick=()=>playKey(n);$('#keys').append(key);
 });
 addEventListener('pointerover',e=>{
  if(!active||e.pointerType!=='mouse')return;
  const b=e.target.closest('nav button,.quick,.file,.select button,#labtabs button,#modes button');
  if(b&&!b.disabled&&!b.contains(e.relatedTarget))cue('hover',e.clientX/innerWidth*1.5-.75);
 });
 addEventListener('click',e=>{
  if(e.target.closest('nav button,.select button,#tease,#motion,#full,#labtabs button,#cases button,#dismiss,#reset,.zoom button,#more,#less,#resetSky,.bioBox a'))cue('tap',e.detail?e.clientX/innerWidth*1.4-.7:0);
 },true);
 return {cue,drag,refresh,level,playKey,
  async arm(){
   if(!enabled){toggle();powerUp=false}
   if(!enabled)return false;
   try{await Promise.all([ctx.resume(),loadBank()]);return active}catch{return false}
  },
  echo(n){if(active)chime([n],.28,0,(n-8)/20,'music','bell');else playKey(n)},
  solar(){if(active&&view==='home'){room='';enter('home')}},
  celebrate(){if(active)cue('shower');else if(enabled)celebrate=true},
  passing(x){if(active&&x>.42&&x<.5&&allow('orbit',25000))cue('flight')}};
}
