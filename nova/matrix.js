'use strict';
// 四种形态共享影片身份与回程状态，只有主动开启的单片预览会请求视频。
function createMatrixDeck(){
 const root=$('#matrix'),vault=$('#vault'),surface=$('#matrixSurface'),tiles=$('#tiles');
 const modes=$$('#modes button'),tease=$('#tease'),program=$('#program');
 const caption=$('#matrixCaption'),count=$('#matrixCount'),fold=$('#matrixToggle'),signature=$('#matrixSignature'),zoomUI=$('#matrixZoom');
 let layout='wall',active=0,expanded=false,previews=false,previewTimer,drag=null,blockedUntil=0;
 let zoom=innerWidth<700?.72:1,pan={x:0,y:0},w=0,h=0,columns=1,gridScroll={wall:0,type:0};
 const cells=[],places=[],clip=make('video','clip');clip.muted=true;clip.playsInline=true;clip.loop=true;clip.preload='none';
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
   const el=cells[i];if(!previews||closed()||view!=='matrix'||player.open||document.hidden||!el||el.inert)return;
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
 function position(i,x,y,width,height,z=0,ry=0,rz=0,show=true){
  const el=cells[i],real=i<films.length;
  places[i]={x,y,width,height};
  el.style.width=width+'px';el.style.height=height+'px';
  el.style.transform=`translate3d(${x}px,${y}px,${z}px) translate(-50%,-50%) rotateY(${ry}deg) rotateZ(${rz}deg)`;
  el.style.zIndex=real?(i===active?100:10):1;
  el.style.visibility=show?'visible':'hidden';el.inert=!real||!show||closed();el.tabIndex=real&&show&&!closed()?0:-1;
  if(real&&show&&!observer)loadCover(el);
 }
 function fitted(f,maxW,maxH,meta=44){
  const ratio=f?.vertical?9/16:f?.square?1:16/9;
  const height=Math.min(maxH-meta,maxW/ratio);return [height*ratio,height+meta];
 }
 function grid(){
  const gap=w<600?11:18,pad=w<600?2:8;
  columns=w<440?2:w<750?3:w<1100?4:5;
  const cw=(w-2*pad-gap*(columns-1))/columns,ch=cw*9/16+(w<600?50:56);
  const rows=Math.ceil(cells.length/columns),height=Math.max(h,pad*2+rows*(ch+gap)-gap);
  tiles.style.height=height+'px';tiles.style.transform='none';
  cells.forEach((el,i)=>position(i,pad+(i%columns+.5)*cw+(i%columns)*gap,pad+(Math.floor(i/columns)+.5)*ch+Math.floor(i/columns)*gap,cw,ch));
 }
 function circle(){
  tiles.style.height=h+'px';tiles.style.transform='none';
  const mobile=w<650,limit=mobile?2:4,n=films.length;
  cells.forEach((el,i)=>{
   const d=i<n?(i-active+n+Math.floor(n/2))%n-Math.floor(n/2):99,k=Math.abs(d),f=films[i];
   if(!k){const [cw,ch]=fitted(f,w*(mobile?.68:.38),h*(mobile?.49:.57),mobile?44:52);position(i,w/2,h/2,cw,ch,30);return}
   if(k>limit){position(i,w/2,h/2,90,72,-160,0,0,false);return}
   let x,y;
   if(mobile){x=w*(d<0?.23:.77);y=h*(k===1?.14:.86)}
   else{const order=d<0?d+4:d+3,a=(order+1)*Math.PI/4;x=w/2+Math.cos(a)*w*.39;y=h/2+Math.sin(a)*h*.365}
   const [cw,ch]=fitted(f,w*(mobile?.33:.145),h*(mobile?.22:.23),mobile?30:35);
   position(i,x,y,cw,ch,-25,-(x-w/2)/w*13,0,true);
  });
 }
 function world(i){const a=i*2.3999632297,r=Math.sqrt(i)*211;return {x:Math.cos(a)*r,y:Math.sin(a)*r*.73}}
 function burst(){
  tiles.style.height=h+'px';
  cells.forEach((el,i)=>{
   const p=world(i),f=films[i],prime=i===active;
   const [cw,ch]=fitted(f,prime?306:196,prime?284:192,prime?48:38);
   position(i,w/2+p.x,h/2+p.y,cw,ch,0,0,prime?0:Math.sin(i*3.1)*6);
  });
  applyPan();
 }
 function applyPan(){
  if(layout!=='burst')return;
  tiles.style.transform=`translate3d(${pan.x}px,${pan.y}px,0) scale(${zoom})`;
  cells.forEach((el,i)=>{
   const p=places[i],x=w/2+(p.x-w/2)*zoom+pan.x,y=h/2+(p.y-h/2)*zoom+pan.y;
   const near=x+p.width*zoom/2>-130&&x-p.width*zoom/2<w+130&&y+p.height*zoom/2>-130&&y-p.height*zoom/2<h+130;
   const on=x+p.width*zoom/2>0&&x-p.width*zoom/2<w&&y+p.height*zoom/2>0&&y-p.height*zoom/2<h;
   el.style.visibility=near?'visible':'hidden';el.inert=!el.novaFilm||!on;el.tabIndex=el.novaFilm&&on?0:-1;
   if(near&&el.novaFilm)loadCover(el);
  });
  $('#matrixScale').textContent=Math.round(zoom*100)+'%';
 }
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
  program.hidden=closed();signature.hidden=!closed();fold.hidden=layout!=='type';zoomUI.hidden=layout!=='burst';
  surface.dataset.scroll=isGrid()?'yes':'no';surface.style.touchAction=layout==='burst'?'none':'pan-y';
  w=surface.clientWidth;h=surface.clientHeight;if(!w||!h)return;
  count.textContent=films.length+' 部作品';
  const tips={wall:['作品总览','滚动浏览全部作品，点选直接放映'],circle:['环绕放映','点周围作品移到中心，再点中心放映'],burst:['空间探索','拖动画面探索，点选聚焦，再点放映'],type:expanded?['展开作品','点选放映，或将作品聚回 YTDX']:['YTDX / 影像签名','展开作品，进入完整片库']};
  caption.querySelector('b').textContent=tips[layout][0];caption.querySelector('span').textContent=tips[layout][1];
  fold.textContent=expanded?'聚回 YTDX':'展开作品';fold.setAttribute('aria-expanded',expanded);signature.setAttribute('aria-expanded',expanded);
  modes.forEach(b=>b.setAttribute('aria-pressed',b.dataset.layout===layout));
  tease.disabled=closed();tease.setAttribute('aria-pressed',previews);tease.textContent=previews?'关闭预览':'动态预览';
  if(isGrid())grid();else{surface.scrollTop=surface.scrollLeft=0;if(layout==='circle')circle();else if(layout==='burst')burst();else aggregate()}
  mark();if(!closed())loadCover(cells[active]);
  words.matrix=closed()?'展开作品进入片库　·　Esc 返回':layout==='burst'?'拖动画面探索　·　滚轮缩放　·　← → 聚焦':isGrid()?'滚动浏览作品　·　方向键选片　·　回车放映':'点周围作品聚焦　·　← → 切片　·　回车放映';
  $('#tips').textContent=words.matrix;
  if(fresh)requestAnimationFrame(()=>requestAnimationFrame(()=>delete root.dataset.entering));
 }
 function reveal(){if(isGrid()&&cells[active])cells[active].scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'})}
 function select(i,focus=false){
  stop();active=(i+films.length)%films.length;
  if(layout==='burst'){const p=world(active);pan={x:-p.x*zoom,y:-p.y*zoom}}
  arrangeWall();reveal();if(focus)cells[active]?.focus({preventScroll:true});preview();
 }
 function step(d){select(active+d,true);sound.cue('slide',d)}
 function setLayout(next){
  if(layout===next){if(layout==='type'&&expanded)toggleAggregate();return}
  if(isGrid())gridScroll[layout]=surface.scrollTop;
  stop();layout=next;drag=null;delete root.dataset.dragging;
  if(next==='type')expanded=false;
  if(next==='burst'){const p=world(active);pan={x:-p.x*zoom,y:-p.y*zoom}}
  arrangeWall();if(isGrid())surface.scrollTop=gridScroll[layout]||0;
  preview();sound.cue('form',next==='circle'||next==='wall'?1:-1);
 }
 function toggleAggregate(){
  if(layout!=='type')return;
  if(expanded)gridScroll.type=surface.scrollTop;
  expanded=!expanded;stop();arrangeWall();if(expanded){surface.scrollTop=gridScroll.type||0;fold.focus({preventScroll:true})}
  else fold.focus({preventScroll:true});sound.cue('form',expanded?1:-1);preview();
 }
 function zoomAt(value,x=w/2,y=h/2){
  const next=Math.min(1.45,Math.max(.27,value)),ratio=next/zoom;
  pan={x:x-w/2-(x-w/2-pan.x)*ratio,y:y-h/2-(y-h/2-pan.y)*ratio};zoom=next;applyPan();
 }
 $('#matrixPlus').onclick=()=>zoomAt(zoom*1.2);$('#matrixMinus').onclick=()=>zoomAt(zoom/1.2);
 $('#matrixReset').onclick=()=>{zoom=w<650?.72:1;const p=world(active);pan={x:-p.x*zoom,y:-p.y*zoom};applyPan()};
 fold.onclick=signature.onclick=toggleAggregate;
 modes.forEach(b=>b.onclick=()=>setLayout(b.dataset.layout));
 $('#mBack').onclick=()=>step(-1);$('#mNext').onclick=()=>step(1);$('#mPlay').onclick=()=>play(films,active);
 tease.onclick=()=>{previews=!previews;tease.setAttribute('aria-pressed',previews);tease.textContent=previews?'关闭预览':'动态预览';preview()};
 surface.ondragstart=e=>e.preventDefault();
 surface.addEventListener('pointerdown',e=>{
  if(view!=='matrix'||!['burst','circle'].includes(layout)||e.button!==0||drag)return;
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,px:pan.x,py:pan.y,moved:false};
 });
 surface.addEventListener('pointermove',e=>{
  if(!drag||drag.id!==e.pointerId)return;
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  if(Math.hypot(dx,dy)<7&&!drag.moved)return;
  if(layout==='circle')return;
  if(!drag.moved){drag.moved=true;stop();surface.setPointerCapture(e.pointerId);root.dataset.dragging='true'}
  pan={x:drag.px+dx,y:drag.py+dy};applyPan();
 });
 function release(e){
  if(!drag||drag.id!==e.pointerId)return;
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y,moved=drag.moved;drag=null;delete root.dataset.dragging;
  if(e.type!=='pointercancel'&&layout==='circle'&&Math.abs(dx)>42&&Math.abs(dx)>Math.abs(dy)*1.2){blockedUntil=performance.now()+220;step(dx<0?1:-1)}
  else if(moved){blockedUntil=performance.now()+220;preview()}
 }
 addEventListener('pointerup',release);addEventListener('pointercancel',release);
 surface.addEventListener('lostpointercapture',e=>{if(drag?.id===e.pointerId){drag=null;delete root.dataset.dragging;stop()}});
 addEventListener('blur',()=>{drag=null;delete root.dataset.dragging;stop()});
 addEventListener('room',()=>{if(view!=='matrix'){drag=null;delete root.dataset.dragging;stop()}});
 surface.addEventListener('wheel',e=>{
  if(view!=='matrix'||layout!=='burst'||e.ctrlKey)return;
  e.preventDefault();stop();const r=surface.getBoundingClientRect();zoomAt(zoom*Math.exp(-Math.max(-.14,Math.min(.14,e.deltaY*.001))),e.clientX-r.left,e.clientY-r.top);
 },{passive:false});
 addEventListener('keydown',e=>{
  if(view!=='matrix'||player.open||e.ctrlKey||e.metaKey||e.altKey||e.target.matches('input,select,textarea'))return;
  if(layout==='type'&&expanded&&e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();toggleAggregate();return}
  if(e.target.closest('#modes,#matrixZoom,#matrixToggle,#matrixSignature'))return;
  let delta={ArrowLeft:-1,ArrowRight:1,ArrowUp:isGrid()?-columns:-1,ArrowDown:isGrid()?columns:1}[e.key];
  if(delta){e.preventDefault();step(delta)}
  else if(e.key==='Home'||e.key==='End'){e.preventDefault();select(e.key==='Home'?0:films.length-1,true)}
  else if(e.key==='Enter'&&(e.target===body||e.target.matches('nav [aria-current]'))){e.preventDefault();closed()?toggleAggregate():play(films,active)}
 },true);
 surface.addEventListener('scroll',()=>{if(isGrid())gridScroll[layout]=surface.scrollTop;if(previews)preview()},{passive:true});
 addEventListener('resize',()=>{if(view==='matrix'){stop();arrangeWall()}});
 addEventListener('before-show',()=>{drag=null;delete root.dataset.dragging;stop()});
 document.addEventListener('visibilitychange',()=>{if(document.hidden){drag=null;delete root.dataset.dragging;stop()}else preview()});
 player.addEventListener('close',()=>{if(view==='matrix'){mark();preview()}});
 function snapshot(){return {layout,active,matrixExpanded:expanded,matrixScroll:surface.scrollTop,matrixZoom:zoom,matrixPan:[pan.x,pan.y]}}
 function restore(s){
  if(!['wall','circle','burst','type'].includes(s.layout))return;
  stop();layout=s.layout;active=Math.max(0,Math.min(Number(s.active)||0,films.length-1));expanded=!!s.matrixExpanded;
  if(Number.isFinite(s.matrixZoom))zoom=Math.min(1.45,Math.max(.27,s.matrixZoom));
  if(Array.isArray(s.matrixPan)&&s.matrixPan.length===2&&s.matrixPan.every(Number.isFinite))pan={x:s.matrixPan[0],y:s.matrixPan[1]};
  arrangeWall();if(isGrid())surface.scrollTop=Number(s.matrixScroll)||0;preview();
 }
 function motionChanged(){
  drag=null;delete root.dataset.dragging;
  if(!motion){previews=false;tease.textContent='动态预览';tease.setAttribute('aria-pressed',false);stop()}
 }
 return {arrangeWall,stop,preview,snapshot,restore,motionChanged};
}
