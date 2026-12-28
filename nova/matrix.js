'use strict';
// 三种形态共享影片身份与回程状态，只有主动开启的单片预览会请求视频。
function createMatrixDeck(){
 const root=$('#matrix'),vault=$('#vault'),surface=$('#matrixSurface'),tiles=$('#tiles');
 const modes=$$('#modes button'),tease=$('#tease'),program=$('#program');
 const caption=$('#matrixCaption'),count=$('#matrixCount'),fold=$('#matrixToggle'),signature=$('#matrixSignature'),focus=$('#ringFocus');
 let layout='wall',active=0,expanded=false,previews=false,previewTimer,drag=null,blockedUntil=0;
 let w=0,h=0,columns=1,gridScroll={wall:0,type:0};
 const cells=[],clip=make('video','clip');clip.muted=true;clip.playsInline=true;clip.loop=true;clip.preload='none';
 const isGrid=()=>layout==='wall'||layout==='type'&&expanded;
 const closed=()=>layout==='type'&&!expanded;
 const observer=typeof IntersectionObserver==='function'?new IntersectionObserver(entries=>{
  if(view!=='matrix')return;
  for(const e of entries)if(e.isIntersecting)loadCover(e.target);
 },{root:surface,rootMargin:'150px'}):null;
 function loadCover(el){
  if(!el?.novaFilm||el.querySelector('img'))return;
  el.querySelector('.matrixFrame').prepend(artwork(el.novaFilm,false,true));
 }
 function populate(){
  if(cells.length)return;
  for(let i=0;i<Math.max(filmCapacity,films.length);i++){
   const f=films[i],el=make(f?'button':'div','cell'+(f?'':' spare')),frame=make('span','matrixFrame');
   if(f){
    el.novaFilm=f;el.dataset.index=i;el.title=f.title;
    frame.append(make('span','matrixFormat',frameLabel(f)),make('span','matrixStart','▶'));
    const meta=make('span','matrixMeta');meta.append(make('em','',pad(i+1)),make('strong','',f.title),make('small','',f.duration+' · '+f.type));
    el.append(frame,meta);window.paintProgress?.(el,f);
    el.onclick=()=>{
     if(performance.now()<blockedUntil)return;
     if(isGrid()||i===active){active=i;mark();play(films,i)}else select(i);
    };
    el.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'&&previews)preview(i)});
    el.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse'&&previews)preview()});
    observer?.observe(el);
   }else{
    el.setAttribute('aria-hidden','true');el.append(frame,make('span','matrixSpare','待新作'));
   }
   tiles.append(el);cells.push(el);
  }
 }
 function stop(){
  clearTimeout(previewTimer);if(!clip.hasAttribute('src'))return;
  clip.pause();clip.removeAttribute('src');clip.remove();clip.load();
 }
 function preview(i=active){
  stop();if(!previews||closed()||view!=='matrix'||player.open||document.hidden)return;
  previewTimer=setTimeout(()=>{
   const el=layout==='circle'&&i===active?focus:cells[i];if(!previews||closed()||view!=='matrix'||player.open||document.hidden||!el||el.inert)return;
   const r=el.getBoundingClientRect(),s=surface.getBoundingClientRect();
   if(r.bottom<s.top||r.top>s.bottom||r.right<s.left||r.left>s.right)return;
   el.querySelector('.matrixFrame').append(clip);clip.src=source(films[i]);
   clip.play().catch(e=>{if(e.name!=='AbortError'){stop();announce('预览暂不可用，可直接播放')}});
  },320);
 }
 function mark(){
  cells.forEach((el,i)=>{if(!el.novaFilm)return;el.classList.toggle('prime',i===active);el.setAttribute('aria-pressed',i===active);el.setAttribute('aria-label',(isGrid()||i===active?'播放 ':'聚焦 ')+films[i].title)});
  const f=films[active];$('#mPlay b').textContent=f.title;$('#mPlay span').textContent='▶ '+f.duration+'　 /　'+pad(active+1)+' · '+pad(films.length);
 }
 function position(i,x,y,width,height){
  const el=cells[i],real=i<films.length;
  if(layout!=='circle')el.style.opacity='';
  el.style.width=width+'px';el.style.height=height+'px';
  el.style.transform=`translate3d(${x}px,${y}px,0) translate(-50%,-50%)`;
  el.style.zIndex=real?(i===active?100:10):1;
  el.inert=!real||closed();el.tabIndex=el.inert?-1:0;
  if(real&&!observer)loadCover(el);
 }
 function fitted(f,maxW,maxH){
  const ratio=f.vertical?9/16:f.square?1:16/9,height=Math.min(maxH,maxW/ratio);return [height*ratio,height];
 }
 function grid(){
  const gap=w<600?11:18,pad=w<600?2:8;
  columns=w<440?2:w<750?3:w<1100?4:5;
  const cw=(w-2*pad-gap*(columns-1))/columns,ch=cw*9/16+(w<600?50:56);
  const rows=Math.ceil(cells.length/columns),height=Math.max(h,pad*2+rows*(ch+gap)-gap);
  tiles.style.height=height+'px';tiles.style.transform='none';
  cells.forEach((el,i)=>position(i,pad+(i%columns+.5)*cw+(i%columns)*gap,pad+(Math.floor(i/columns)+.5)*ch+Math.floor(i/columns)*gap,cw,ch));
 }
 // 两条镜像椭圆共用弧长表。按封面宽高折算间距，避免卡片在两端挤成一叠。
 const half=filmCapacity/2,steps=360,tau=Math.PI*2;
 let phase=0,track,raf=0,last=0,hover=false;
 function circle(){
  tiles.style.height=h+'px';tiles.style.transform='none';
  const tall=h>w*1.06,long=tall?h:w,short=tall?w:h;
  const size=Math.min(126,long*.067,short*(tall?.131:.16));
  const a=(long-size*(tall?.84:1.26))/2,b=(short-size*(tall?1.27:.84))/2;
  const rise=b*.714,depth=b*.70,arc=[0];
  let u=a,v=rise;
  for(let j=1;j<=steps;j++){
   const t=j*tau/steps,x=a*Math.cos(t),y=rise*Math.cos(t)+depth*Math.sin(t);
   arc.push(arc[j-1]+Math.hypot((x-u)*(tall?1.6:1),(y-v)*(tall?1:1.6)));u=x;v=y;
  }
  track={a,rise,depth,tall,arc,slots:[]};
  // 两条斜椭圆在长轴、短轴各交两次。光点独立于缩略图，不参与命中。
  const cross=a*depth/Math.hypot(rise,depth),tracks=$('#twinTracks');
  tracks.style.setProperty('--cross-x',(tall?depth:cross)+'px');
  tracks.style.setProperty('--cross-y',(tall?cross:depth)+'px');
  // 两环轮流分配作品，余位在各自轨道上等距留白。
  const order=[[],[]],empty=[];
  for(let ring=0;ring<2;ring++){
   const gaps=half-Math.ceil((films.length-ring)/2);
   for(let j=0;j<half;j++){
    const slot=j+ring*half;
    if(Math.floor((j+1)*gaps/half)>Math.floor(j*gaps/half))empty.push(slot);else order[ring].push(slot);
   }
  }
  $$('#twinTracks i').forEach((el,i)=>{
   el.style.width=2*a+'px';el.style.height=2*depth+'px';
   el.style.transform='translate(-50%,-50%) rotate('+(tall?90:0)+'deg) skewY('+Math.atan2(i?-rise:rise,a)+'rad)';
  });
  cells.forEach((el,i)=>{
   const ratio=films[i]?.vertical?.5625:films[i]?.square?1:16/9;
   const ch=size*(ratio<1?.84:ratio===1?.68:.58);
   position(i,0,0,ch*ratio,ch);
   const slot=i<films.length?order[i%2][i>>1]:empty[i-films.length];
   track.slots.push({slot,width:ch*ratio,height:ch});el.dataset.ring=slot<half?'a':'b';loadCover(el);
  });
  placeRing();focusFilm();spin();
 }
 function focusFilm(){
  const f=films[active],frame=focus.querySelector('.matrixFrame');
  const [cw,ch]=fitted(f,w*(track.tall?.303:.182),h*(track.tall?.203:.294));
  focus.style.width=cw+'px';focus.style.height=ch+'px';
  if(focus.novaFilm===f)return;
  focus.novaFilm=f;focus.setAttribute('aria-label','播放 '+f.title);frame.replaceChildren(artwork(f,false,true));
  if(motion)frame.animate([{opacity:.25,transform:'scale(1.1)'},{opacity:1,transform:'scale(1)'}],{duration:380,easing:'ease-out'});
 }
 function placeRing(){
  const {a,rise,depth,tall,arc,slots}=track;
  for(let i=0;i<cells.length;i++){
   const p=slots[i],sign=p.slot<half?1:-1;
   const d=((p.slot+phase+(sign<0?.5:0))%half)/half*arc[steps];
   let lo=0,hi=steps;
   while(hi-lo>1){const m=(hi+lo)>>1;if(arc[m]<d)lo=m;else hi=m}
   const t=(lo+(d-arc[lo])/(arc[hi]-arc[lo]))*tau/steps;
   const z=Math.sin(t),u=a*Math.cos(t),v=sign*(rise*Math.cos(t)+depth*z);
   p.x=w/2+(tall?-v:u);p.y=h/2+(tall?u:v);p.k=.89+.11*z;p.z=z;
  }
  // 交点处沿两封面中心连线各退半步，保持缩略图可点；只用缓存尺寸，不读取布局。
  for(let i=0;i<slots.length;i++)for(let j=i+1;j<slots.length;j++){
   const p=slots[i],q=slots[j],dx=p.x-q.x,dy=p.y-q.y;
   if(Math.abs(dx)>140||Math.abs(dy)>110)continue;
   const dist=Math.hypot(2*dx/(p.width*p.k+q.width*q.k),2*dy/(p.height*p.k+q.height*q.k));
   if(dist>=1.07||dist===0)continue;
   const shift=(1.07/dist-1)/2;
   p.x+=dx*shift;p.y+=dy*shift;q.x-=dx*shift;q.y-=dy*shift;
  }
  for(let i=0;i<cells.length;i++){
   const el=cells[i],{x,y,z,k}=slots[i];
   el.style.transform='translate3d('+x.toFixed(2)+'px,'+y.toFixed(2)+'px,0) translate(-50%,-50%) scale('+k.toFixed(3)+')';
   const layer=i===active?99:Math.round(20+10*z);
   if(el.style.zIndex!==String(layer))el.style.zIndex=layer;
   if(i<films.length)el.style.opacity=i===active?'1':(.8+.19*z).toFixed(2);
  }
 }
 function freeze(){cancelAnimationFrame(raf);raf=last=0}
 function spin(){
  if(!raf&&motion&&view==='matrix'&&layout==='circle'&&!document.hidden&&!player.open&&!drag&&!hover)raf=requestAnimationFrame(tick);
 }
 function tick(now){
  raf=0;if(!last)last=now;
  if(now-last>=Math.max(30,novaInterval(now))){phase=(phase+Math.min(80,now-last)/5200)%half;last=now;placeRing()}
  spin();
 }
 focus.onclick=()=>{if(performance.now()>=blockedUntil)play(films,active)};
 surface.addEventListener('pointerover',e=>{
  if(layout!=='circle'||e.pointerType!=='mouse')return;
  hover=!!e.target.closest('.cell,#ringFocus');if(hover)freeze();else spin();
 });
 surface.addEventListener('pointerleave',()=>{hover=false;spin()});
 const letters=[[[0,0],[1,1],[2,2],[3,1],[4,0],[2,3],[2,4],[2,5],[2,6]],[[0,0],[1,0],[2,0],[3,0],[4,0],[2,1],[2,2],[2,3],[2,4],[2,5],[2,6]],[[0,0],[0,1.5],[0,3],[0,4.5],[0,6],[1.5,0],[3,1],[3.5,3],[3,5],[1.5,6]],[[0,0],[1,1.5],[2,3],[3,4.5],[4,6],[4,0],[3,1.5],[1,4.5],[0,6],[2,3.3]]];
 function aggregate(){
  tiles.style.height=h+'px';tiles.style.transform='none';
  const mobile=w<650,unit=mobile?Math.min(w*.82/11,h*.76/14):Math.min(w*.85/23,h*.60/6);
  const points=letters.flatMap((arr,g)=>arr.map(([x,y])=>mobile?[x+(g%2)*7-5.5,y+Math.floor(g/2)*8-7]:[x+g*6-11,y-3]));
  cells.forEach((el,i)=>{
   const [x,y]=points[i%points.length];position(i,w/2+x*unit,h/2+y*unit,unit*.94,unit*.94);
   if(el.novaFilm)loadCover(el);
  });
 }
 function arrangeWall(){
  if(view!=='matrix')return;
  const fresh=!cells.length;if(fresh)root.dataset.entering='true';
  populate();root.dataset.formation=layout;root.dataset.expanded=expanded?'true':'false';
  tiles.dataset.mode=vault.dataset.form=layout;
  program.hidden=closed();signature.hidden=!closed();fold.hidden=layout!=='type';focus.hidden=layout!=='circle';
  surface.dataset.scroll=isGrid()?'yes':'no';surface.style.touchAction=layout==='circle'?'none':'pan-y';
  w=surface.clientWidth;h=surface.clientHeight;if(!w||!h)return;
  count.textContent=films.length+' 部作品';
  const tips={wall:['作品总览','滚动浏览全部作品，点选直接放映'],circle:['双轨放映','拖动星环，点选作品，再点中央放映'],type:expanded?['展开作品','点选放映，或将作品聚回 YTDX']:['YTDX / 影像签名','展开作品，进入完整片库']};
  caption.querySelector('b').textContent=tips[layout][0];caption.querySelector('span').textContent=tips[layout][1];
  fold.textContent=expanded?'聚回 YTDX':'展开作品';fold.setAttribute('aria-expanded',expanded);signature.setAttribute('aria-expanded',expanded);
  modes.forEach(b=>b.setAttribute('aria-pressed',b.dataset.layout===layout));
  tease.disabled=closed();tease.setAttribute('aria-pressed',previews);tease.textContent=previews?'关闭预览':'动态预览';
  if(isGrid())grid();else{surface.scrollTop=surface.scrollLeft=0;if(layout==='circle')circle();else aggregate()}
  mark();if(!closed())loadCover(cells[active]);
  words.matrix=closed()?'展开作品进入片库　·　Esc 返回':isGrid()?'滚动浏览作品　·　方向键选片　·　回车放映':'拖动转环　·　← → 切片　·　回车放映';
  $('#tips').textContent=words.matrix;
  if(fresh)requestAnimationFrame(()=>requestAnimationFrame(()=>delete root.dataset.entering));
 }
 function reveal(){if(isGrid()&&cells[active])cells[active].scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'})}
 function select(i,moveFocus=false){
  stop();active=(i+films.length)%films.length;
  if(layout==='circle'){mark();placeRing();focusFilm()}else{arrangeWall();reveal()}
  if(moveFocus)cells[active]?.focus({preventScroll:true});preview();
 }
 function step(d){select(active+d,true);sound.cue('slide',d)}
 function setLayout(next){
  if(layout===next){if(layout==='type'&&expanded)toggleAggregate();return}
  if(isGrid())gridScroll[layout]=surface.scrollTop;
  leave();layout=next;
  if(next==='type')expanded=false;
  arrangeWall();if(isGrid())surface.scrollTop=gridScroll[layout]||0;
  preview();sound.cue('form',next==='circle'||next==='wall'?1:-1);
 }
 function toggleAggregate(){
  if(layout!=='type')return;
  if(expanded)gridScroll.type=surface.scrollTop;
  expanded=!expanded;stop();arrangeWall();if(expanded){surface.scrollTop=gridScroll.type||0;fold.focus({preventScroll:true})}
  else fold.focus({preventScroll:true});sound.cue('form',expanded?1:-1);preview();
 }
 fold.onclick=signature.onclick=toggleAggregate;
 modes.forEach(b=>b.onclick=()=>setLayout(b.dataset.layout));
 $('#mBack').onclick=()=>step(-1);$('#mNext').onclick=()=>step(1);$('#mPlay').onclick=()=>play(films,active);
 tease.onclick=()=>{previews=!previews;tease.setAttribute('aria-pressed',previews);tease.textContent=previews?'关闭预览':'动态预览';preview()};
 surface.ondragstart=e=>e.preventDefault();
 surface.addEventListener('pointerdown',e=>{
  if(view!=='matrix'||layout!=='circle'||e.button!==0||drag)return;
  freeze();drag={id:e.pointerId,x:e.clientX,y:e.clientY,phase,moved:false};
 });
 surface.addEventListener('pointermove',e=>{
  if(!drag||drag.id!==e.pointerId)return;
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  if(Math.hypot(dx,dy)<7&&!drag.moved)return;
  if(!drag.moved){drag.moved=true;stop();surface.setPointerCapture(e.pointerId);root.dataset.dragging='true'}
  const travel=track.tall&&Math.abs(dy)>Math.abs(dx)?dy:dx;
  phase=((drag.phase-travel*half/Math.max(w,h))%half+half)%half;placeRing();
 });
 function release(e){
  if(!drag||drag.id!==e.pointerId)return;
  if(drag.moved){blockedUntil=performance.now()+220;preview();hover=false}
  drag=null;delete root.dataset.dragging;spin();
 }
 function leave(){drag=null;hover=false;delete root.dataset.dragging;freeze();stop()}
 addEventListener('pointerup',release);addEventListener('pointercancel',release);
 surface.addEventListener('lostpointercapture',release);
 addEventListener('blur',leave);addEventListener('focus',spin);
 addEventListener('room',()=>{if(view!=='matrix')leave()});
 addEventListener('keydown',e=>{
  if(view!=='matrix'||player.open||e.ctrlKey||e.metaKey||e.altKey||e.target.matches('input,select,textarea'))return;
  if(layout==='type'&&expanded&&e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();toggleAggregate();return}
  if(e.target.closest('#modes,#matrixToggle,#matrixSignature'))return;
  let delta={ArrowLeft:-1,ArrowRight:1,ArrowUp:isGrid()?-columns:-1,ArrowDown:isGrid()?columns:1}[e.key];
  if(delta){e.preventDefault();step(delta)}
  else if(e.key==='Home'||e.key==='End'){e.preventDefault();select(e.key==='Home'?0:films.length-1,true)}
  else if(e.key==='Enter'&&(e.target===body||e.target.matches('nav [aria-current]'))){e.preventDefault();closed()?toggleAggregate():play(films,active)}
 },true);
 surface.addEventListener('scroll',()=>{if(isGrid())gridScroll[layout]=surface.scrollTop;if(previews)preview()},{passive:true});
 addEventListener('resize',()=>{if(view==='matrix'){stop();arrangeWall()}});
 addEventListener('before-show',leave);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)leave();else{spin();preview()}});
 player.addEventListener('close',()=>{if(view==='matrix'){mark();spin();preview()}});
 function snapshot(){return {layout,active,matrixExpanded:expanded,matrixScroll:surface.scrollTop,matrixPhase:phase,matrixFilm:films[active]?.video}}
 function restore(s){
  const next=s.layout==='burst'?'wall':s.layout;
  if(!['wall','circle','type'].includes(next))return;
  leave();layout=next;
  const at=films.findIndex(f=>f.video===s.matrixFilm);
  active=at>=0?at:Math.max(0,Math.min(Number(s.active)||0,films.length-1));expanded=!!s.matrixExpanded;
  if(Number.isFinite(s.matrixPhase))phase=(s.matrixPhase%half+half)%half;
  arrangeWall();if(isGrid())surface.scrollTop=Number(s.matrixScroll)||0;preview();
 }
 function motionChanged(){
  drag=null;delete root.dataset.dragging;
  if(motion)spin();else{freeze();previews=false;tease.textContent='动态预览';tease.setAttribute('aria-pressed',false);stop()}
 }
 return {arrangeWall,stop,preview,snapshot,restore,motionChanged};
}
