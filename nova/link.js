'use strict';
// A history entry describes a room. A player adds just one entry, even during a playlist.
window.itinerary=(()=>{
 const get=()=>history.state?.nova26;
 const rooms=new Map();let restoring=false,here=location.href;
 function write(state,url,push=false){
  try{history[push?'pushState':'replaceState']({nova26:state},'',url);here=location.href}catch{}
 }
 function snapshot(){
  const snap={room:view,facets:view==='index'?window.novaIndex?.snapshot():undefined,filter,query:$('#query').value,selected:group[idx]?.video,angle,tilt,magnify,panX,panY,yaw,focusDepth,orbitClock,
   near:body.classList.contains('surveying'),scroll:$('#'+view).scrollTop,lab:body.dataset.lab,
   caseName:$('#cases [aria-pressed=true]')?.textContent,stage:$('#labstage').scrollTop};
  dispatchEvent(new CustomEvent('keepRoom',{detail:snap}));return snap;
 }
 function leave(){
  if(restoring||get()?.film)return;
  const snap=snapshot();rooms.set(view,snap);write(snap,'#'+view);
 }
 function resume(s){
  if(!s||s.room!==view)return;
  if(['atlas','index','reel'].includes(view)){
   if(view==='index')window.novaIndex?.restore(s.facets);
   filter=s.filter||'all';$('#query').value=view==='index'?s.query||'':'';arrange();
   const at=group.findIndex(f=>f.video===s.selected);if(at>=0)idx=at;
   if(view==='reel')rotate(0);
   if(view==='atlas'){
    stopDrift();angle=s.angle;tilt=s.tilt;yaw=s.yaw||0;orbitClock=s.orbitClock||0;focusDepth=s.focusDepth||0;magnify=s.magnify;panX=s.panX||0;panY=s.panY||0;orbitTime=0;
    $('#resetSky').textContent=Math.round(magnify*100)+'%';starSize();selectStar(idx);
   }
  }
  dispatchEvent(new CustomEvent('resumeRoom',{detail:s}));$('#'+view).scrollTop=s.scroll||0;
 }
 function entered(){
  if(restoring)return;resume(rooms.get(view));write(snapshot(),'#'+view,!get()?.film);
 }
 function movie(f){
  if(restoring)return;
  const prior=get();if(!prior?.film)leave();
  write({...get(),film:f.video,list:queue.map(g=>g.video)},'#film/'+encodeURIComponent(f.video),!prior?.film);
 }
 function restore(s){
  if(!s)return;
  const from=view;restoring=true;
  try{
   if(inTransit)arrive();
   if(view!==s.room){rooms.set(from,snapshot());go(s.room,true);resume(s);sceneShift(from,view,true)}
   if(s.film){
    const list=(s.list||[]).map(k=>films.find(f=>f.video===k)).filter(Boolean),k=list.findIndex(f=>f.video===s.film);
    if(k>=0)play(list,k);
   }else if(player.open)player.close();
  }finally{restoring=false;here=location.href}
 }
 function open(){
  here=location.href;
  if(location.hash.startsWith('#film/')){
   const n=films.findIndex(f=>'#film/'+encodeURIComponent(f.video)===location.hash);
   if(player.open)player.close();
   if(n<0){go('index',true);write(snapshot(),'#index');announce('未找到该作品，已打开作品索引');return}
   go('reel',true);filter='all';arrange();idx=n;rotate(0);write(snapshot(),'#reel');play(films,n);return;
  }
  openRoute();write(snapshot(),location.href);
 }
 addEventListener('popstate',e=>{if(e.state?.nova26)restore(e.state.nova26)});
 addEventListener('hashchange',()=>{if(location.href!==here)open()});
 addEventListener('filmchange',e=>movie(e.detail));
 player.addEventListener('close',()=>{if(!player.open&&get()?.film)history.back()});
 // Save edits before browser Back, so Forward restores the latest selection too.
 let checkpoint;
 function scheduleSave(){
  if(player.open||restoring||inTransit)return;
  clearTimeout(checkpoint);checkpoint=setTimeout(()=>{
   if(!player.open&&!inTransit&&!restoring&&get()?.room===view&&!get()?.film)write(snapshot(),location.href);
  },1150);
 }
 for(const ev of ['click','input','keyup','pointerup','wheel','scroll'])addEventListener(ev,scheduleSave,{capture:true,passive:true});
 addEventListener('pagehide',()=>{clearTimeout(checkpoint);if(!player.open)write(snapshot(),location.href)});
 function boot(){
  if(get()){const s=get();if(s.room===view)resume(s);restore(s)}else if(location.hash.startsWith('#film/'))open();else write(snapshot(),location.href);
 }
 return {leave,entered,boot};
})();
// Transitions are visual only. Never hold the destination controls for a repeat visit.
const arrivals=new Set([view]);let lastChange=-Infinity;const shifts=new Set();
function clearShifts(){for(const a of shifts)a.cancel();shifts.clear();$('#passageFx')?.replaceChildren()}
function sweep(el,frames,ms,delay=0){
 if(!motion||!el?.animate)return;
 const a=el.animate(frames,{duration:ms,delay,easing:'cubic-bezier(.21,.75,.26,1)',fill:'backwards'});
 shifts.add(a);a.onfinish=a.oncancel=()=>shifts.delete(a);return a;
}
function shouldTravel(to){return !arrivals.has(to)&&body.dataset.quality!=='0'&&performance.now()-lastChange>=800}
function sceneShift(from,to,back=false,land=false){
 clearShifts();const now=performance.now(),quick=now-lastChange<800||body.dataset.quality==='0'||(arrivals.has(to)&&!land);
 const ms=quick?185:arrivals.has(to)||back||land?395:560;arrivals.add(to);lastChange=now;
 if(!motion||from===to)return;
 const root=$('#passageFx'),reverse=to==='home'||back,theme=reverse?from:to;
 if(quick){sweep($('#'+to),[{opacity:.72},{opacity:1}],165);return}
 sweep($('#'+to),[{opacity:.28,transform:reverse?'scale(1.075)':'scale(.964)'},{opacity:1,transform:'none'}],Math.min(ms,430));
 if(!land)flight.warp(.47);
 sweep($('.world'),[{transform:reverse?'scale(.96)':'scale(1.16)'},{transform:'none'}],ms);
 const line=(cls,frames,d=ms,lag=0)=>{
  const piece=make('i',cls);root.append(piece);const a=sweep(piece,frames,d,lag);
  if(a)a.onfinish=()=>{shifts.delete(a);piece.remove()};return piece;
 };
 if(theme==='reel'){
  for(const d of [-1,1])line('blastDoor',[{transform:'translateX(0)',opacity:.96},{transform:'translateX('+d*104+'%)',opacity:.35}],ms).style.left=d<0?'0':'50%';
 }else if(theme==='atlas'||theme==='limen'){
  const ring=theme==='atlas'?'lensArc':'sunArc';
  line(ring,[{transform:'scale('+(reverse?1.3:.16)+')',opacity:0},{opacity:.82,offset:.28},{transform:'scale('+(reverse?.12:1.5)+')',opacity:0}]);
 }else if(theme==='matrix'){
  if(from!=='atlas')for(let i=0;i<20;i++){
   const piece=line('bit',[{opacity:.65,transform:'scale(.15) rotate(28deg)'},{opacity:0,transform:'scale(1)'}],ms*.63,i*ms*.015);
   piece.style.left=(i%5*20)+'%';piece.style.top=(Math.floor(i/5)*25)+'%';
  }
 }else{
  line(theme==='lab'?'sweepGrid':'sweepLine',[{transform:'translateY(-10%)',opacity:0},{opacity:.83,offset:.23},{transform:'translateY(106vh)',opacity:0}]);
  if(to==='bio')line('identityScan',[{transform:'translateY(5vh)',opacity:0},{opacity:.8,offset:.26},{transform:'translateY(85vh)',opacity:0}],530);
  const items=to==='bio'?$$('.bioBox article,.bioBox h3'):to==='lab'?$$('#labtabs button'):[];
  items.slice(0,7).forEach((el,i)=>sweep(el,[{opacity:0,transform:'translateX(18px)'},{opacity:1,transform:'none'}],ms*.55,i*32));
 }
}
for(const e of ['before-show','motionchange','leaveHome'])addEventListener(e,clearShifts);
// Stable public film links; video keys are checked against the local catalog.
(()=>{
 const share=$('#shareFilm'),box=$('#shareLink');let reset;
 function clearShare(){clearTimeout(reset);share.textContent='复制链接';box.hidden=true}
 share.onclick=async()=>{
  const f=queue[current];if(!f)return;clearShare();
  const url='https://ytdx-158.github.io/#film/'+encodeURIComponent(f.video);
  try{await navigator.clipboard.writeText(url);if(player.open&&queue[current]===f){share.textContent='已复制';reset=setTimeout(clearShare,1750)}}
  catch{if(player.open&&queue[current]===f){box.value=url;box.hidden=false;box.focus();box.select()}}
 };
 addEventListener('filmchange',clearShare);player.addEventListener('close',clearShare);
})();
// A play is a visit; only reaching the end earns a complete ring.
(()=>{
 const progress=new Map();
 try{for(const f of films){const p=Number(localStorage.getItem('nova-progress:'+f.video));if(p>0&&p<=1)progress.set(f.video,p)}}catch{}
 function draw(el,f){
  if(!el||!f)return;const p=progress.get(f.video)||0;
  if(!el.classList.contains('starNode')&&!el.querySelector('.novaMark'))el.append(make('i','novaMark'));
  el.classList.toggle('complete',p===1);el.classList.toggle('inProgress',p>0&&p<1);
  el.style.setProperty('--seenPart',(100*p).toFixed(1)+'%');
  if(p)el.setAttribute('aria-description',p===1?'已看完':'已看 '+Math.round(p*100)+'%');else el.removeAttribute('aria-description');
 }
 function update(){
  $$('.quick,.file,.cell:not(.spare),.panel').forEach(el=>draw(el,el.novaFilm));
  for(const p of points)draw(p.el,p.film);
 }
 function record(done=false){
  const f=queue[current];if(!f||!Number.isFinite(video.duration)||video.seeking||video.readyState<1)return;
  const p=done||video.ended?1:video.currentTime<3?0:Math.min(.99,Math.floor(100*video.currentTime/video.duration)/100);
  if(progress.get(f.video)===p||progress.get(f.video)===1)return;
  progress.set(f.video,p);try{localStorage.setItem('nova-progress:'+f.video,p)}catch{}
 }
 video.addEventListener('ended',()=>record(true),true);video.addEventListener('timeupdate',()=>record());
 addEventListener('before-show',()=>record());player.addEventListener('close',()=>{record();update()},true);
 addEventListener('room',update);addEventListener('pagehide',()=>record());
 window.paintProgress=draw;update();
})();
// Keep the native video and its controls intact. Animate only the surrounding screen.
(()=>{
 const frame=$('#projection');let prior,veil,resize,timeout;
 function remove(){clearTimeout(timeout);veil?.remove();veil=null;resize?.cancel();resize=null}
 window.swapFrame=()=>{
  remove();if(!motion||body.dataset.quality==='0')return;
  prior=frame.getBoundingClientRect();veil=make('div','filmVeil');veil.setAttribute('aria-hidden','true');frame.append(veil);
 };
 addEventListener('filmchange',e=>{
  if(!motion||body.dataset.quality==='0')return;
  if(!prior){
   const open=view==='atlas'?['circle(4% at 50% 50%)','circle(76% at 50% 50%)']:view==='reel'?['inset(47% 0)','inset(0)']:['inset(12% 12% round 14px)','inset(0 round 0px)'];
   if(view==='atlas')sweep(frame,[{boxShadow:'0 0 66px 12px #94faffb0'},{boxShadow:'0 0 0 0 transparent'}],490);
   sweep(frame,[{clipPath:open[0]},{clipPath:open[1]}],view==='matrix'?240:370);return;
  }
  const old=prior;prior=null;
  if(veil)veil.style.backgroundImage='url("'+poster(e.detail)+'")';
  requestAnimationFrame(()=>{
   if(!player.open||!veil)return;
   const r=frame.getBoundingClientRect();if(r.width&&r.height)resize=sweep(frame,[{transform:'scale('+old.width/r.width+','+old.height/r.height+')'},{transform:'none'}],295);
  });
  timeout=setTimeout(remove,1600);
 });
 function ready(){if(!veil)return;const target=veil;veil=null;const a=sweep(target,[{opacity:1},{opacity:0}],195);if(a)a.finished.then(()=>target.remove(),()=>target.remove());else target.remove()}
 for(const event of ['playing','error','pause','canplay'])video.addEventListener(event,()=>{if(event!=='pause'||video.paused&&video.readyState>2)ready()});
 player.addEventListener('close',()=>{prior=null;remove()});
})();

// Pointer feedback is local to the control. The hit area stays in place.
if(matchMedia('(hover:hover) and (pointer:fine)').matches){
 for(const b of $$('.actions button,nav button,#watch,#labtabs button,#modes button,#lensPlay')){
  const glow=make('i','edgeSpark');glow.setAttribute('aria-hidden','true');b.append(glow);
  b.addEventListener('pointermove',e=>{
   if(!motion||body.dataset.quality==='0'||e.pointerType!=='mouse')return;
   const r=b.getBoundingClientRect(),u=(e.clientX-r.x)/r.width,v=(e.clientY-r.y)/r.height;
   glow.style.left=100*u+'%';glow.style.top=100*v+'%';
   glow.style.translate=(u-.5)*4+'px '+(v-.5)*4+'px';
  });
 }
}
window.itinerary.boot();
