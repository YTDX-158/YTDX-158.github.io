// 片墙与星图共用总容量，未填位不指定画幅；只在用户开启时预览当前一部。
(()=>{
 const vault=$('#vault'),tiles=$('#tiles'),modes=$$('#modes button'),tease=$('#tease');
 let layout='wall',active=0,drag=null,blocked=false,previews=false,delay=0,px=0,py=0;
 const clip=make('video','clip');clip.muted=true;clip.playsInline=true;clip.loop=true;clip.preload='none';
 let slots;
 function populate(){
  if(slots)return;
  slots=Array.from({length:Math.max(filmCapacity,films.length)},(_,i)=>{
   const f=films[i],el=make(f?'button':'div','cell'+(f?'':' spare'));
   if(f){
    el.novaFilm=f;window.paintProgress?.(el,f);el.append(make('strong','',f.title));el.classList.toggle('vertical',!!f.vertical);
    el.setAttribute('aria-label','播放 '+f.title);el.onclick=()=>{if(!blocked){active=i;arrangeWall();play(films,i)}};
    el.addEventListener('pointerenter',e=>{if(previews&&e.pointerType==='mouse'&&i!==active)preview(i)});
    el.addEventListener('pointerleave',e=>{if(previews&&e.pointerType==='mouse'&&i!==active)preview()});
   }else el.setAttribute('aria-hidden','true');
   el.append(make('em','',pad(i+1)));tiles.append(el);return el;
  });
 }
 function stop(){clearTimeout(delay);if(!clip.hasAttribute('src'))return;clip.pause();clip.removeAttribute('src');clip.remove();clip.load()}
 const canPreview=()=>view==='matrix'&&previews&&!player.open&&!document.hidden&&layout!=='type';
 function preview(item=active){stop();if(!canPreview())return;
  delay=setTimeout(()=>{if(!canPreview()||slots[item].inert)return;const f=films[item];slots[item].append(clip);clip.src=source(f);clip.play().catch(e=>{if(e.name!=='AbortError'){announce('预览暂不可用，可直接播放');stop()}})},260)
 }
 // 40 块玻璃屏按四个字母骨架排列。
 const letters=[[[0,0],[1,1],[2,2],[3,1],[4,0],[2,3],[2,4],[2,5],[2,6]],[[0,0],[1,0],[2,0],[3,0],[4,0],[2,1],[2,2],[2,3],[2,4],[2,5],[2,6]],[[0,0],[0,1.5],[0,3],[0,4.5],[0,6],[1.5,0],[3,1],[3.5,3],[3,5],[1.5,6]],[[0,0],[1,1.5],[2,3],[3,4.5],[4,6],[4,0],[3,1.5],[1,4.5],[0,6],[2,3.3]]].flatMap((arr,i)=>arr.map(([x,y])=>[x+i*6-11,y-3]));
 // 远处只放空壳；急速连翻时只为停稳后的相邻卡预取。字形模式下每个格子都可见。
 function loadCover(el){if(el.novaFilm&&!el.querySelector('img'))el.prepend(artwork(el.novaFilm,false,true))}
 let warmTimer;
 function arrangeWall(){
  if(view!=='matrix')return;
  populate();
  const w=vault.clientWidth,h=vault.clientHeight,mobile=w<h*.96,n=films.length;
  const radius=layout==='circle'?4:2;
  clearTimeout(warmTimer);
  if(layout!=='type'&&n>2*radius+1&&!navigator.connection?.saveData){
   warmTimer=setTimeout(()=>{
    if(view!=='matrix'||document.hidden||player.open)return;
    for(const d of [-1,1])loadCover(slots[(active+d*(radius+1)+n)%n]);
   },220);
  }
  const switched=tiles.dataset.mode!==layout;
  tiles.dataset.mode=vault.dataset.form=layout;
  if(switched&&motion&&body.dataset.quality!=='0'){
   const floor=vault.querySelector('.projector');floor.getAnimations().forEach(a=>a.cancel());
   floor.animate([{opacity:.25},{opacity:1}],{duration:750});
  }
  modes.forEach(b=>b.setAttribute('aria-pressed',b.dataset.layout===layout));
  slots.forEach((el,i)=>{
   let real=i<n,d=real?(i-active+n+Math.floor(n/2))%n-Math.floor(n/2):i-n;
   let x=0,y=0,z=0,rx=0,ry=0,rz=0,width=0,height=0;
   const k=Math.abs(d),a=i*2.39996,side=Math.sign(d);
   if(layout==='type'){
    const [cx,cy]=letters[(i*13)%letters.length],unit=Math.min(w/25,h/9);x=cx*unit;y=cy*unit;z=0;width=unit*1.09;height=unit*(Math.abs(cx)>0.1&&cx<0?1.09:1.51);
    // 超出字形骨架的卡片分割原格，保留笔画外轮廓，不再覆盖前面的卡片。
    const parts=Math.ceil((slots.length-i%letters.length)/letters.length);
    if(parts>1){height/=parts;y+=(Math.floor(i/letters.length)-(parts-1)/2)*height}
   }else if(!real){
    const col=d%10,row=Math.floor(d/10);x=((col+.5)/10-.5)*w*1.3;y=(row-1.5)*h*.313;z=-260;ry=-x/w*65;width=w*.114;height=h*.225;
    if(layout!=='wall'){x=Math.cos(a)*w*(.38+.17*Math.sin(i));y=Math.sin(a)*h*.53;rz=layout==='circle'?0:Math.sin(a)*28}
   }else if(layout==='circle'){
    const phi=d*2*Math.PI/Math.min(n,9);x=Math.sin(phi)*w*(mobile?.37:.352);y=-h*(1-Math.cos(phi))*.196+h*.18;z=(Math.cos(phi)-1)*150;ry=-Math.sin(phi)*39;width=w*(mobile?.43:.256);height=h*(mobile?.31:.43);
    if(!mobile&&n>5){x=Math.sin(phi)*w*.404;y=Math.cos(phi)*h*.345;z=(Math.cos(phi)-1)*65;ry=-Math.sin(phi)*23;width=w*(d?.167:.215);height=h*(d?.209:.262)}
    if(mobile){x=Math.sin(phi)*w*.345;y=-Math.cos(phi)*h*.328;z=(Math.cos(phi)-1)*64;width=w*(d?.37:.55);height=h*(d?.218:.26)}
   }else if(layout==='burst'){
    const phi=d*Math.PI/2+(d>0?-.81:.81);x=d?Math.cos(phi)*w*.339:0;y=d?Math.sin(phi)*h*.40:0;z=-k*35;rz=d?side*(k===1?11:-9):0;ry=d?-side*22:0;width=w*(mobile?(d?.34:.56):(d?.205:.32));height=h*(d?.32:.47);
    if(mobile&&d){x=Math.sign(Math.cos(phi))*w*.25;y=Math.sign(Math.sin(phi))*h*.308;width=w*.39;height=h*.224;rz=side*(k===1?8:-6);ry=-side*14}
   }else{
    const step=mobile?.295:.213;x=d*w*step;y=(k*.046-.03)*h;z=-k*(mobile?68:115);ry=side*(k===1?-26:-44);width=w*(mobile?(d?.30:.48):(d?.208:.286));height=h*(mobile?(d?.32:.5):(d?.425:.535));
    if(mobile){
     x=side*w*.255;y=k===1?-h*.323:k===2?h*.329:0;z=d?-48:0;
     width=w*(d?.435:.755);height=h*(d?.265:.315);ry=-side*13;rx=d?(k===1?-7:7):0;
    }
   }
   if(real&&mobile&&layout==='circle'&&n>5){
    const phi=d*2*Math.PI/Math.min(n,9);x=Math.sin(phi)*w*.33;y=-Math.cos(phi)*h*.363;width=w*(d?.288:.41);height=h*(d?.177:.208);
   }
   if(real&&!films[i].vertical&&layout!=='type')height=Math.min(height,width*.76);
   if(real&&films[i].vertical&&layout!=='type'){width=Math.min(width,height*.685);height=Math.min(height*1.1,width*1.76)}
   if(real&&layout!=='type'&&k>2&&layout!=='circle'){x=side*w*(.54+k*.016);z=-k*74;y=(k%4-1.5)*h*.226}
   if(switched&&real&&k<3&&motion&&body.dataset.quality!=='0'){
    el.animate([{opacity:.6},{opacity:1}],{duration:480,delay:k*55});
   }
   el.classList.toggle('prime',i===active);el.style.width=width+'px';el.style.height=height+'px';el.style.transform='translate(-50%,-50%) translate3d('+x+'px,'+y+'px,'+z+'px) rotateY('+ry+'deg) rotateX('+rx+'deg) rotateZ('+rz+'deg)';el.style.zIndex=real?100-k:1;
   // 片库变大时只绘制当前窗口，聚合仍保留全部位置。
   const outside=real&&layout!=='type'&&k>radius;
   if(real&&!outside)loadCover(el);
   el.style.visibility=outside?'hidden':'';el.inert=outside||layout==='type';
  });
  $('#mPlay b').textContent=films[active].title;$('#mPlay span').textContent='▶　'+films[active].duration+'　 /　'+pad(active+1)+' · '+pad(n);
  tease.disabled=layout==='type';
 }
 function step(d){active=(active+d+films.length)%films.length;arrangeWall();preview();sound.cue('slide',d)}
 $('#mBack').onclick=()=>step(-1);$('#mNext').onclick=()=>step(1);$('#mPlay').onclick=()=>play(films,active);
 modes.forEach(b=>b.onclick=()=>{if(layout===b.dataset.layout)return;layout=b.dataset.layout;arrangeWall();preview();sound.cue('form',layout==='circle'||layout==='wall'?1:-1);if(motion)flight.warp(.28)});

 tease.onclick=()=>{previews=!previews;tease.setAttribute('aria-pressed',previews);tease.textContent=previews?'关闭预览':'动态预览';preview()};
 vault.ondragstart=e=>e.preventDefault();vault.onpointerdown=e=>{drag=e.clientX;blocked=false};
 vault.onpointermove=e=>{if(!motion||e.pointerType==='touch')return;px=e.clientX/innerWidth-.5;py=e.clientY/innerHeight-.5;tiles.style.transform='rotateY('+px*9+'deg) rotateX('+-py*6+'deg)'};
 vault.onpointerleave=()=>tiles.style.transform='';
 addEventListener('pointerup',e=>{if(drag!==null&&Math.abs(e.clientX-drag)>30){blocked=true;step(e.clientX<drag?1:-1);setTimeout(()=>blocked=false,180)}drag=null});
 addEventListener('pointercancel',()=>drag=null);
 addEventListener('resize',arrangeWall);addEventListener('before-show',stop);player.addEventListener('close',()=>preview());document.addEventListener('visibilitychange',()=>preview());
 addEventListener('keydown',e=>{if(view!=='matrix'||player.open||e.metaKey||e.ctrlKey||e.altKey)return;if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();step(e.key==='ArrowLeft'?-1:1);$('#mPlay').focus()}else if(e.key==='Enter'&&(e.target===body||e.target.matches('nav [aria-current]'))){e.preventDefault();play(films,active)}});
// 星图的真实球体与 DOM 选择器共用投影，灰位永远不装载片源。
 // Two fingers control both centroid and scale without inheriting a one-finger fling.
 const fingers=new Map();let pinch;
 function touchPose(){
  const [[a,b],[c,d]]=[...fingers.values()],r=sky.getBoundingClientRect();
  return {x:(a+c)/2-r.left,y:(b+d)/2-r.top,d:Math.max(10,Math.hypot(c-a,d-b))};
 }
 sky.addEventListener('pointerdown',e=>{
  if(e.pointerType!=='touch'||nearView())return;fingers.set(e.pointerId,[e.clientX,e.clientY]);
  if(fingers.size===2){pinch=touchPose();dragSky=null;suppress=true;stopDrift();for(const id of fingers.keys())sky.setPointerCapture(id)}
 },true);
 sky.addEventListener('pointermove',e=>{
  if(!fingers.has(e.pointerId))return;fingers.set(e.pointerId,[e.clientX,e.clientY]);
  if(pinch&&fingers.size===2){const p=touchPose();zoomAt(magnify*p.d/pinch.d,pinch.x,pinch.y,p.x-pinch.x,p.y-pinch.y);pinch=p}
 },true);
 for(const ev of ['pointerup','pointercancel'])addEventListener(ev,e=>{fingers.delete(e.pointerId);pinch=fingers.size===2?touchPose():null});
 for(const ev of ['room','blur','motionchange','before-show'])addEventListener(ev,()=>{fingers.clear();pinch=null});
 $('#more').onclick=()=>zoomAt(magnify+.12);$('#less').onclick=()=>zoomAt(magnify-.12);$('#resetSky').onclick=resetView;
 sky.addEventListener('wheel',e=>{
  if(e.ctrlKey||nearView())return;e.preventDefault();const r=sky.getBoundingClientRect();
  zoomAt(magnify*Math.exp(-Math.max(-.12,Math.min(.12,e.deltaY*(e.deltaMode?.025:.001)))),e.clientX-r.left,e.clientY-r.top);
  sound.cue('scan',0);
 },{passive:false});
 let hover=make('div','hoverFilm');hover.hidden=true;sky.append(hover);
 $('#stars').onpointerover=e=>{let target=e.target.closest('.starNode:enabled');if(!target||dragSky||e.pointerType==='touch')return;const p=points.find(p=>p.el===target);if(!p)return;hover.replaceChildren(artwork(p.film,false,true),make('span','',p.film.title+' · '+p.film.duration));hover.hidden=false;hover.style.left=Math.min(sw-170,Math.max(5,p.x-80))+'px';hover.style.top=(p.y>135?p.y-128:p.y+35)+'px'};
 $('#stars').onpointerout=()=>hover.hidden=true;sky.addEventListener('pointerdown',()=>hover.hidden=true);addEventListener('room',()=>hover.hidden=true);
 $('#stars').addEventListener('dblclick',e=>{if(e.target.closest('button:enabled')){if(motion)flight.warp(.89);play(group,idx)}});
 // 中央引力井：用已有星位做向心运动，缩短动效时直接抵达。
 let collapse;
 $('#core').onclick=()=>{
  if(collapse)return;stopDrift();window.itinerary?.leave();
  if(!motion){go('limen');return}
  sound.cue('gravity');flight.warp(1.6);const start=angle;
  const fall={v:0};
  falling=true;collapse=gsap.timeline({onComplete(){if(view==='atlas'){angle=start;go('limen')}}})
   .to(fall,{v:1,duration:.91,ease:'power2.in',onUpdate(){angle=start+fall.v*3;optics.gravity=fall.v;plot()}})
   .to('#sky',{scale:.04,opacity:.08,duration:.84,ease:'power3.in'},0)
   .to('#models',{opacity:0,duration:.4},0);
 };
 addEventListener('room',()=>{if(collapse){collapse.kill();collapse=null;falling=false;optics.gravity=0;gsap.set('#sky,#models',{clearProps:'transform,opacity'})}});
 let birth=new Set();try{const ids=JSON.parse(localStorage.getItem('nova-catalog'));if(ids)for(const f of films)if(!ids.includes(f.video))birth.add(f.video)}catch{}
 function recordStars(){for(const p of points){if(p.film&&birth.delete(p.film.video))p.el.classList.add('born')}
  try{if(!birth.size)localStorage.setItem('nova-catalog',JSON.stringify(films.map(f=>f.video)))}catch{}}
 const pathInfo=make('div','pathsInfo');$('#studio').append(pathInfo);
 // 档案按钮由 polish.js 依据当前作品生成。
 const route=[['home','点头盔可飞入星图。要我带你看悬浮片墙吗？','去矩阵','matrix'],['matrix','试试“聚合”，40 块屏幕会拼成 YTDX。','进入星图','atlas'],['atlas','拖动星系，双击亮星放映。黑洞里也藏着东西。','去放映舱','reel'],['lab','在这里能查看我的机体构造，也可以试着弹一段旋律。','回主界面','home'],['reel','拖动选片，或用方向键切换。','看制作档案','lab'],['index','可以搜索片名和制作分工。','去星图','atlas'],['bio','在实验室里有两部作品的资料。','去实验室','lab']];
 const coach=$('#coach'),guideBot=$('#guideBot');let taps=0,lastPoke=-Infinity;
 // 避开模型轮廓、悬浮移位和底部铭牌。以实际锚点选边，切屏同步重排。
 function placeCoach(){
  if(coach.hidden)return;
  if(!guideBot.offsetWidth){coach.hidden=true;return}
  const r=guideBot.getBoundingClientRect(),gap=Math.max(18,Math.ceil(r.width*.21)),pad=12;
  const w=coach.offsetWidth,h=coach.offsetHeight;
  const x=Math.min(innerWidth-w-pad,Math.max(pad,r.right-w)),y=Math.min(innerHeight-h-pad,Math.max(pad,r.top+(r.height-h)/2));
  const left=r.left-w-gap,above=r.top-gap-h;
  const safe=$('header').getBoundingClientRect().bottom+8;
  const keep=view==='home'?$$('h1,.actions,#phase,.matrixLink,#beacon span,.role,.docktitle,#showcase'):[];
  const boxes=keep.filter(b=>b.offsetWidth).map(b=>b.getBoundingClientRect());
  const options=[[left,y],[x,above],[x,safe],[pad,safe],[x,r.bottom+gap],[left,above],[pad,above],[left,innerHeight-h-pad]];
  for(const b of boxes)options.push([x,b.top-h-9],[b.right+10,y],[x,b.bottom+9]);
  let best=Infinity;
  for(const [a,b] of options){
   const u=Math.max(pad,Math.min(innerWidth-w-pad,a)),v=Math.max(pad,Math.min(innerHeight-h-pad,b));
   const space=Math.max(r.left-u-w,u-r.right,r.top-v-h,v-r.bottom);
   const overlap=boxes.reduce((sum,k,i)=>sum+(i===0?20:i===1?8:1)*Math.max(0,Math.min(k.right,u+w)-Math.max(k.left,u))*Math.max(0,Math.min(k.bottom,v+h)-Math.max(k.top,v)),0);
   const cost=Math.max(0,gap-space)*1e7+Math.max(0,safe-v)*2000+overlap;
   if(cost<best){best=cost;coach.style.left=u+'px';coach.style.top=v+'px'}
   if(!cost)break;
  }
 }
 const resizeCoach=new ResizeObserver(placeCoach);resizeCoach.observe(guideBot);resizeCoach.observe(coach);
 addEventListener('resize',placeCoach);guideBot.addEventListener('transitionend',placeCoach);
 let previous,hiddenRoom=false;
 try{
  guideBot.dataset.returning=localStorage.getItem('nova-last')?'yes':'no';
  hiddenRoom=JSON.parse(localStorage.getItem('nova-rooms')||'[]').includes('limen');
  previous=films.find(f=>f.video===localStorage.getItem('nova-last'));
 }catch{}
 addEventListener('room',()=>{if(view==='limen')hiddenRoom=true});
 video.addEventListener('playing',()=>{if(queue[current]){previous=queue[current];try{localStorage.setItem('nova-last',previous.video)}catch{}}});
 guideBot.onclick=()=>{const [,tip,cta,to]=route.find(r=>r[0]===view)||route[0];taps++;coach.hidden=false;guideBot.dataset.mood=taps%4===0?'cross':'happy';$('#coach p').textContent=taps%4===0?'别戳啦，天线要歪了！星图中央的黑洞藏着第八舱。':tip;$('#lead').textContent=cta+'　↗';$('#lead').onclick=()=>{coach.hidden=true;const archive=view==='reel';go(to);if(archive)choose('film')};if(view==='home'&&taps%4===1&&previous){
   let resume=false;try{resume=Number(localStorage.getItem('nova-time:'+previous.video))>=3}catch{}
   $('#coach p').textContent='上次放映：《'+previous.title+'》';$('#lead').textContent=resume?'接着看　▶':'再看一次　▶';
   $('#lead').onclick=()=>{coach.hidden=true;play(films,films.indexOf(previous))};
  }else if(taps%4===2&&hiddenRoom){
   $('#coach p').textContent='还记得那片日出吗？回声琴在等你。';$('#lead').textContent='回到第八舱　↗';$('#lead').onclick=()=>{coach.hidden=true;go('limen')};
  }
  placeCoach();const now=performance.now();
  if(now-lastPoke>1100)sound.cue('robot',taps%4===0?6:taps%4===3?3:2);else guideBot.dispatchEvent(new Event('poke'));
  lastPoke=now};
 $('#dismiss').onclick=()=>coach.hidden=true;
 let secret='';addEventListener('keydown',e=>{if(player.open||e.target.matches('input')||e.ctrlKey||e.altKey||e.metaKey||e.key.length!==1)return;secret=(secret+e.key.toUpperCase()).slice(-4);if(secret==='YTDX'){dispatchEvent(new Event('ya-secret'));body.dataset.color=body.dataset.color==='3'?0:3;dispatchEvent(new Event('wave'));announce(body.dataset.color==='3'?'隐藏光谱　/　樱桃红':'已恢复深空蓝');sound.cue('hidden')}});
 // 连续空闲触发慢速镜头；活动时立即恢复。
 let rest;function busy(){body.classList.remove('drift');clearTimeout(rest);rest=setTimeout(()=>{if(view==='home'&&motion&&!player.open&&!document.hidden)body.classList.add('drift')},23000)}
 for(const key of ['pointermove','pointerdown','keydown','wheel','motionchange'])addEventListener(key,busy,{passive:true});busy();
 for(let i=0;i<7;i++){let streak=make('i','');streak.style.cssText='top:'+((i*13)%56)+'%;left:'+(12+i*15)+'%;animation-delay:'+(-i*4.3)+'s;animation-duration:'+(13+i*1.82)+'s';$('#comets').append(streak)}
 function flare(){if(!motion)return;const cloud=$('#shards');cloud.replaceChildren();for(let i=0;i<35;i++){
  const shard=make('i','');shard.style.left=(i%7)*15+'%';shard.style.top=Math.floor(i/7)*20+'%';cloud.append(shard)
 }gsap.fromTo(cloud.children,{opacity:.75,scale:1,rotateY:0},{opacity:0,scale:.12,rotateY:145,x:()=>Math.random()*300-150,y:()=>Math.random()*300-150,stagger:.007,duration:.42,ease:'power2.out',onComplete:()=>cloud.replaceChildren()})}
 addEventListener('wave',()=>{if(!motion)return;const ripple=make('div','ripple'),r=$('#spectrum').getBoundingClientRect();ripple.style.left=r.x+15+'px';ripple.style.top=r.y+18+'px';body.append(ripple);ripple.onanimationend=()=>ripple.remove()});
 // 将档案和实际工具项目放回各自的页面。
 $('#labstage').append($('#studio'));const fileLink=make('button','glass','查看创作实验室　↗');$('.journey').append(fileLink);fileLink.onclick=()=>{go('lab');choose('film')};
 function choose(mode){body.dataset.lab=mode;for(const [kind,id] of [['film','studio'],['drone','hang'],['sound','mixer']])$('#'+id).hidden=kind!==mode;
  for(const b of $$('[data-lab]'))if(b.tagName==='BUTTON')b.setAttribute('aria-pressed',b.dataset.lab===mode);
  $('#labstage').scrollTop=0;dispatchEvent(new Event('labtab'))}
 for(const b of $$('#labtabs button'))b.onclick=()=>choose(b.dataset.lab);choose('drone');
 addEventListener('keepRoom',({detail:s})=>{
  if(view==='matrix'){s.layout=layout;s.active=active}
 });
 addEventListener('resumeRoom',({detail:s})=>{
  if(view==='matrix'&&s.layout){layout=s.layout;active=Math.min(s.active,films.length-1);arrangeWall();preview()}
  if(view==='lab'&&s.lab){choose(s.lab);if(s.lab==='film')$$('#cases button').find(b=>b.textContent===s.caseName)?.click();$('#labstage').scrollTop=s.stage||0}
 });
 function room(ev){coach.hidden=true;busy();stop();if(view==='matrix'){arrangeWall();preview()}
  if(view==='atlas'){panX=panY=0;magnify=1;$('#resetSky').textContent='100%';starSize();recordStars()}
  if(ev&&!ev.detail.initial&&shouldTravel(view)&&view==='index')flare()
  if(view==='lab')choose(body.dataset.lab||'drone');
 }
 addEventListener('room',room);room();
 addEventListener('motionchange',()=>{tiles.style.transform='';if(!motion){previews=false;tease.textContent='动态预览';tease.setAttribute('aria-pressed',false);stop()}});
 player.addEventListener('close',()=>{if(films.length&&films.every(f=>watched.has(f.video))&&!body.classList.contains('allSeen')){body.classList.add('allSeen');announce('已访问全部作品　/　流星雨');sound.celebrate();if(motion)flight.warp(1.5)}});
})();
