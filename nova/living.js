'use strict';
// 当地时钟默认跟随浏览器；手选光照仅在本页有效。
(()=>{
 const phase=$('#phase'),menu=$('#observatory'),bot=$('#guideBot'),label=bot.querySelector('span');
 const phases=['dawn','day','dusk','night'],titles=['晨曦','白昼','落日','极夜'];
 let fixed='auto',eventTimer,eventEnd,lastEvent=-1,lightEvent;
 function skyTime(){
  const now=new Date(),h=now.getHours(),local=h<5?3:h<8?0:h<17?1:h<20?2:3;
  const i=fixed==='auto'?local:phases.indexOf(fixed),code=phases[i];
  $('#localHour').textContent='当地 '+pad(h)+':'+pad(now.getMinutes());
  phase.textContent=titles[i]+'　⌄';
  phase.setAttribute('aria-label','航站天象：'+titles[i]);
  for(const b of $$('#phases button'))b.setAttribute('aria-pressed',b.dataset.phase===fixed);
  if(body.dataset.sun!==code){body.dataset.sun=code;optics.sun=i;sound.solar?.()}
 }
 function showMenu(on){
  menu.hidden=!on;phase.setAttribute('aria-expanded',on);
  if(on){skyTime();$('#coach').hidden=true;const r=phase.getBoundingClientRect();menu.style.left=Math.max(10,Math.min(innerWidth-menu.offsetWidth-10,r.left-19))+'px';menu.style.top=Math.max(10,Math.min(innerHeight-menu.offsetHeight-12,r.bottom+8))+'px'}
 }
 phase.onclick=()=>showMenu(menu.hidden);$('#envClose').onclick=()=>{showMenu(false);phase.focus()};
 addEventListener('pointerdown',e=>{if(!menu.hidden&&!e.target.closest('#observatory,#phase'))showMenu(false)},true);
 addEventListener('resize',()=>{if(!menu.hidden)showMenu(true)});
 for(const b of $$('#phases button'))b.onclick=()=>{fixed=b.dataset.phase;skyTime();sound.cue('color')};
 skyTime();setInterval(skyTime,30000);
 // 一次只接收一个信号；切舱、切后台和主动停止都废弃在途的异步召唤。
 const call=$('#voyager'),caption=call.querySelector('span');
 let serial=0,pending=false,passTimer,nextPass=0;
 // 母舰有独立的航次时钟，普通天象不会重置它。后台和离舱不补播。
 function eligible(){return innerWidth>780&&!navigator.connection?.saveData&&body.dataset.quality!=='0'}
 function occupied(){return !menu.hidden||!$('#coach').hidden||sound.occupied?.()||performance.now()<activeUntil||body.classList.contains('tracking')||!!hand}
 function planPass(retry=false){
  clearTimeout(passTimer);
  if(!home()||!motion||!eligible()||pending)return;
  const wait=nextPass?Math.max(6000,nextPass-performance.now()):8000+Math.random()*4000;
  passTimer=setTimeout(()=>{
   if(!home()||!motion||!eligible()||pending)return;
   if(occupied()||body.dataset.phenomenon){planPass(true);return}
   summon(false);
  },retry?2000:wait);
 }
 function nextFlight(){nextPass=performance.now()+90000+Math.random()*60000;planPass()}
 function clearEvent(){
  ++serial;pending=false;caption.textContent='召唤远航者号';
  clearTimeout(eventEnd);lightEvent?.kill();optics.burst=0;delete body.dataset.phenomenon;delete body.dataset.ambientPass;
  if(optics.voyage!==null){optics.voyage=null;dispatchEvent(new Event('fleetEnd'));rest()}
 }
 function home(){return view==='home'&&!inTransit&&!document.hidden&&!player.open}
 async function summon(manual){
  if(!home())return;
  if(!motion){if(manual)announce('动效已暂停　/　请先开启动效');return}
  clearTimeout(passTimer);clearEvent();const ticket=serial;pending=true;caption.textContent='取消召唤';
  if(manual)announce('正在接通　/　YTDX–01');
  try{await optics.prepare()}catch{
   if(ticket===serial){clearEvent();nextFlight();if(manual)announce('未能接通远航者号　/　稍后再试')}
   return;
  }
  if(ticket!==serial)return;
  if(!home()||!motion||(!manual&&(!eligible()||occupied()))){clearEvent();planPass(true);return}
  pending=false;caption.textContent='结束过境';nextFlight();
  clearTimeout(snooze);if(bot.dataset.mood==='sleep')calm();
  body.dataset.phenomenon='fleet';if(!manual)body.dataset.ambientPass='yes';optics.voyage=performance.now();
  dispatchEvent(new Event('voyager'));if(manual)announce('远航者号　/　正在通过本站');
  eventEnd=setTimeout(clearEvent,22000);
 }
 call.onclick=()=>{
  showMenu(false);phase.focus({preventScroll:true});
  if(pending||optics.voyage!==null){clearEvent();nextFlight();announce('通讯结束　/　恢复巡航')}
  else summon(true);
  schedule();
 };
 function trigger(manual=false){
  if(!home()||(!manual&&!motion))return;
  if(!manual&&(pending||optics.voyage!==null||occupied()))return;
  const cancelled=manual&&pending;
  clearEvent();if(cancelled)nextFlight();
  let n;
  n=manual?(Math.random()<.09?3:Math.floor(Math.random()*3)):Math.floor(Math.random()*2);
  if(n===lastEvent)n=(n+1)%(manual?3:2);
  lastEvent=n;
  const type=['solar','rain','transmission','warp'][n];
  body.dataset.phenomenon=type;
  if(manual)announce(['日冕风暴　/　舷窗已调光','流星雨　/　来自英仙座方向','收到远方信号　·　试试星图中央的黑洞','跃迁尾迹　/　时空短暂弯曲'][n]);
  if(manual)sound.cue(['sunflare','shower','signal','jump'][n],2);
  if(motion){
   if(type==='solar'||type==='transmission'){const a={value:0};lightEvent=gsap.to(a,{value:manual?(n===0?1:.4):.16,duration:1.65,repeat:1,yoyo:true,ease:'sine.inOut',onUpdate(){optics.burst=a.value}})}
   if(type==='warp'){flight.warp(1.8);optics.flash()}
  }
  eventEnd=setTimeout(clearEvent,7100);
 }
 function schedule(){
  clearTimeout(eventTimer);
  if(!home()||!motion)return;
  eventTimer=setTimeout(()=>{if(menu.hidden&&$('#coach').hidden)trigger();schedule()},48000+Math.random()*36000);
 }
 function stopEvents(){clearTimeout(eventTimer);clearTimeout(passTimer);clearEvent()}
 addEventListener('leaveHome',stopEvents);
 $('#lens').addEventListener('webglcontextlost',stopEvents);
 $('#lens').addEventListener('webglcontextrestored',()=>{schedule();planPass()});
 let canAuto=eligible();
 function checkAuto(){if(canAuto!==eligible()){canAuto=eligible();planPass()}}
 addEventListener('resize',checkAuto);addEventListener('resolution',checkAuto);
 navigator.connection?.addEventListener?.('change',checkAuto);planPass();
 $('#eventNow').onclick=()=>{showMenu(false);trigger(true);schedule()};schedule();
 function direct(){if(location.hash==='#voyager'&&home())summon(true)}
 addEventListener('hashchange',direct);
 if(document.readyState==='complete')direct();else addEventListener('load',direct,{once:true});
 // 小仰的触摸区域就是三维模型的追踪锚点；不让松手后的合成点击误开对话。
 let hand,ignoreClick=false,snooze,smile,wakeTimer;
 function mood(name){bot.dataset.mood=name;label.textContent=({sleep:'Z z z',held:'松手！',cross:'哎呀！',happy:'你好！',wake:'我在！'})[name]||'YA–01';dispatchEvent(new Event('position3d'))}
 function calm(){clearTimeout(smile);if(!hand)mood('idle')}
 let lastMove=0;
 function rest(e){
  if(e?.type==='pointermove'&&performance.now()-lastMove<380)return;
  lastMove=performance.now();clearTimeout(snooze);
  if(!motion||player.open||document.hidden||!bot.offsetWidth||optics.voyage!==null)return;
  if(bot.dataset.mood==='sleep'){mood('wake');if(e?.type==='keydown')sound.cue('robot',0);clearTimeout(smile);smile=setTimeout(calm,1150)}
  snooze=setTimeout(()=>{if(!hand&&!player.open&&motion&&$('#coach').hidden&&bot.offsetWidth)mood('sleep')},20000);
 }
 function release(e){
  if(!hand||e&&hand.id!==e.pointerId)return;
  const drag=hand.moved;hand=null;
  if(drag){ignoreClick=true;bot.style.translate='';mood('cross');smile=setTimeout(calm,1200);clearTimeout(wakeTimer);wakeTimer=setTimeout(()=>ignoreClick=false,400)}
  rest();
 }
 bot.addEventListener('pointerdown',e=>{if(e.button!==0||hand)return;ignoreClick=false;hand={x:e.clientX,y:e.clientY,id:e.pointerId,r:bot.getBoundingClientRect()};bot.setPointerCapture(e.pointerId)});
 bot.addEventListener('pointermove',e=>{
  if(!hand||hand.id!==e.pointerId)return;
  const {x,y,r}=hand,dx=e.clientX-x,dy=e.clientY-y;
  if(!hand.moved&&Math.hypot(dx,dy)<8)return;
  if(!hand.moved){hand.moved=true;$('#coach').hidden=true;clearTimeout(smile);mood('held');sound.cue('robot',1)}
  bot.style.translate=Math.max(-r.left,Math.min(innerWidth-r.right,dx))+'px '+Math.max(-r.top,Math.min(innerHeight-r.bottom,dy))+'px';
  sound.drag(e);dispatchEvent(new Event('position3d'));
 });
 for(const ev of ['pointerup','pointercancel','lostpointercapture'])bot.addEventListener(ev,release);
 bot.addEventListener('click',e=>{if(ignoreClick&&e.detail){ignoreClick=false;e.stopImmediatePropagation()}},true);
 bot.addEventListener('click',()=>{mood(bot.dataset.mood);clearTimeout(smile);smile=setTimeout(calm,1450)});
 for(const ev of ['pointerdown','keydown','wheel','pointermove'])addEventListener(ev,rest,{passive:true});rest();
 // 借用真实星位和矩阵位置，保留原控件，所有过场层都不接收点击。
 const bridge=$('#transfer');let edits=[];
 function wipe(){for(const a of edits)a.cancel();edits=[];bridge.replaceChildren()}
 function fly(el,from,to,duration,delay=0){
  const a=el.animate([from,to],{duration,delay,fill:'both',easing:'cubic-bezier(.22,.74,.26,1)'});edits.push(a);a.onfinish=()=>el.remove();
 }
 addEventListener('departRoom',({detail:{origin,to}})=>{
  wipe();if(!motion||!bridge.animate||!shouldTravel(to))return;
  if(origin==='reel'&&to==='atlas'){
   for(const d of [-1,1]){const shutter=make('div','shutter');bridge.append(shutter);shutter.style.clipPath=d<0?'inset(0 0 50%)':'inset(50% 0 0)';fly(shutter,{transform:'scale(1)',opacity:1},{transform:'translateY('+d*66+'%) scale(1.4)',opacity:0},850)}
  }else if(origin==='atlas'&&to==='matrix'||origin==='matrix'&&to==='lab'){
   const map=origin==='atlas';
   $$(map?'.starNode':'.cell').forEach((b,i)=>{
    const r=b.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;
    const piece=make('i',map?'tileLight':'filament');bridge.append(piece);
    const end=map?[(.11+i%8*.11)*innerWidth,(.24+Math.floor(i/8)*.13)*innerHeight]:[innerWidth*.49,innerHeight*.47];
    fly(piece,{transform:'translate('+x+'px,'+y+'px) scale('+(map?.23:1)+')',opacity:.85},{transform:'translate('+end[0]+'px,'+end[1]+'px) rotate('+(map?180:540)+'deg) scale('+(map?1.6:.05)+')',opacity:0},550,i*5);
   });
  }else if(origin==='lab'&&to==='home'){
   const port=make('div','launchPort');bridge.append(port);fly(port,{transform:'scale(1)',opacity:1},{transform:'scale(3.7)',opacity:0},840);sound.cue('flight',-.7);
  }else if(to==='limen'||origin==='limen'){
   const bloom=make('div','eclipseExit');bridge.append(bloom);fly(bloom,{opacity:.88,transform:'scale(.32)'},{opacity:0,transform:'scale(3.3)'},920);
  }
 });
 // 白昼回声：访客的八个音替换示例乐句。丢失焦点、放映、切换页面均停止回放。
 const notes=[0,2,4,7,9,12,14,16],defaultSong=[0,3,4,2,1,5,6,3],record=[],keys=[],start=$('#echoStart'),hint=$('#echoHint');
 let playback,used=false,run=0,loading=false;
 function halt(){run++;loading=false;clearInterval(playback);playback=null;start.textContent='▷　聆听回声';keys.forEach(k=>k.classList.remove('struck'))}
 function strike(i){
  const k=keys[i];k.classList.add('struck');setTimeout(()=>k.classList.remove('struck'),320);
  sound.echo?.(notes[i]);
  if(motion&&body.dataset.quality!=='0'){
   window.novaEcho?.(i);
   const pulse=$('#limen');pulse.style.setProperty('--noteX',12+i*11+'%');
   pulse.classList.remove('resonating');void pulse.offsetWidth;pulse.classList.add('resonating');
  }
 }
 notes.forEach((n,i)=>{
  const b=make('button','', ['E','F♯','G♯','B','C♯','E⁺','F♯⁺','G♯⁺'][i]);keys.push(b);$('#echoKeys').append(b);
  b.onclick=()=>{halt();used=true;if(record.length===8)record.shift();record.push(i);strike(i);hint.textContent=record.map(j=>keys[j].textContent).join('　·　');
   if(record.length===8&&record.every((v,j)=>v===defaultSong[j])){
    hint.textContent='同频成功　·　地平线传来了回声';sound.cue('hidden');
    if(motion){flight.warp(1.52);$('.echoDesk').animate([{filter:'brightness(1)'},{filter:'brightness(1.65)'},{filter:'brightness(1)'}],{duration:1550})}
   }};
 });
 start.onclick=async()=>{
  if(playback||loading){halt();return}
  const id=++run;loading=true;start.textContent='连接声音台…';
  const ready=await sound.arm?.();
  if(id!==run)return;
  if(!ready||view!=='limen'||document.hidden){halt();return}
  loading=false;
  const tune=used?record.slice():defaultSong;let i=0;const step=()=>{
   if(i===tune.length||view!=='limen'||document.hidden){halt();return}strike(tune[i++]);
  };
  start.textContent='Ⅱ　停止回声';step();playback=setInterval(step,440);
 };
 $('#echoReset').onclick=()=>{used=false;halt();record.length=0;hint.textContent='轻触光键，留下一段八音回声'};
 $('#audio').addEventListener('click',halt);
 // 不复制片源，影院开启时保留当前播放位置、音轨及原生控件。
 const theater=$('#theater');let cinema=false;
 function screen(on){cinema=on;player.classList.toggle('auditorium',on);theater.setAttribute('aria-pressed',on);theater.textContent=on?'普通模式':'影院模式';player.scrollTop=0}
 theater.onclick=()=>screen(!cinema);
 for(const ev of ['playing','pause','ended','emptied'])video.addEventListener(ev,()=>player.classList.toggle('dim',!video.paused&&!video.ended));
 function cleanup(){stopEvents();showMenu(false);halt();release();calm();rest();schedule();planPass()}
 addEventListener('room',cleanup);addEventListener('motionchange',()=>{wipe();cleanup()});
 document.addEventListener('visibilitychange',()=>{wipe();cleanup()});
 player.addEventListener('close',()=>{rest();schedule();planPass()});
 addEventListener('before-show',()=>{stopEvents();clearTimeout(snooze);showMenu(false);wipe();halt()});
 // 只使用航站声音台的实际频谱，完全不读取正片图像或音轨。
 let energy=0,meterTimer;
 function meter(){
  const v=sound.level?.()||0;
  if(!v&&!energy)return;
  energy=v?energy*.54+v*.46:0;window.novaPower=energy;optics.energy=energy;
  body.style.setProperty('--energy',energy.toFixed(3));
 }
 function syncMeter(){
  clearInterval(meterTimer);
  if(!document.hidden&&motion&&!player.open&&$('#audio').getAttribute('aria-pressed')==='true'){
   meterTimer=setInterval(meter,66);
  }else if(energy){
   window.novaPower=energy=0;optics.energy=0;body.style.removeProperty('--energy');
  }
 }
 new MutationObserver(syncMeter).observe($('#audio'),{attributes:true,attributeFilter:['aria-pressed']});
 new MutationObserver(syncMeter).observe(player,{attributes:true,attributeFilter:['open']});
 addEventListener('motionchange',syncMeter);document.addEventListener('visibilitychange',syncMeter);syncMeter();
})();
