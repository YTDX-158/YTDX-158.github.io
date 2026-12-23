// 片墙有 40 个物理位，未填位不映射影片；只在用户开启时预览当前一部。
(()=>{
 const vault=$('#vault'),tiles=$('#tiles'),modes=$$('#modes button'),tease=$('#tease');
 let layout='wall',active=0,drag=null,blocked=false,previews=false,delay=0,px=0,py=0;
 const clip=make('video','clip');clip.muted=true;clip.playsInline=true;clip.loop=true;clip.preload='none';
 const slots=Array.from({length:Math.max(40,films.length)},(_,i)=>{
  const f=films[i],el=make(f?'button':'div','cell'+(f?'':' spare'));
  if(f){el.append(artwork(f),make('strong','',f.title));el.classList.toggle('vertical',!!f.vertical);el.setAttribute('aria-label','播放 '+f.title);el.onclick=()=>{if(!blocked){active=i;arrangeWall();play(films,i)}}}
  else el.setAttribute('aria-hidden','true');el.append(make('em','',pad(i+1)));tiles.append(el);return el;
 });
 function stop(){clearTimeout(delay);clip.pause();clip.removeAttribute('src');clip.remove();clip.load()}
 function preview(){stop();if(view!=='matrix'||!previews||player.open||document.hidden||layout==='type')return;
  delay=setTimeout(()=>{const f=films[active];slots[active].append(clip);clip.src=source(f);clip.play().catch(e=>{if(e.name!=='AbortError'){announce('预览暂不可用，可直接播放');stop()}})},260)
 }
 // 40 块玻璃屏按四个字母骨架排列。
 const letters=[[[0,0],[1,1],[2,2],[3,1],[4,0],[2,3],[2,4],[2,5],[2,6]],[[0,0],[1,0],[2,0],[3,0],[4,0],[2,1],[2,2],[2,3],[2,4],[2,5],[2,6]],[[0,0],[0,1.5],[0,3],[0,4.5],[0,6],[1.5,0],[3,1],[3.5,3],[3,5],[1.5,6]],[[0,0],[1,1.5],[2,3],[3,4.5],[4,6],[4,0],[3,1.5],[1,4.5],[0,6],[2,3.3]]].flatMap((arr,i)=>arr.map(([x,y])=>[x+i*6-11,y-3]));
 function arrangeWall(){
  if(view!=='matrix')return;
  const w=vault.clientWidth,h=vault.clientHeight,mobile=w<h*.96,n=films.length;
  tiles.dataset.mode=layout;
  modes.forEach(b=>b.setAttribute('aria-pressed',b.dataset.layout===layout));
  slots.forEach((el,i)=>{
   let real=i<n,d=real?(i-active+n+Math.floor(n/2))%n-Math.floor(n/2):i-n;
   let x=0,y=0,z=0,rx=0,ry=0,rz=0,width=0,height=0;
   const k=Math.abs(d),a=i*2.39996,side=Math.sign(d);
   if(layout==='type'){
    const [cx,cy]=letters[(i*13)%40],unit=Math.min(w/25,h/9);x=cx*unit;y=cy*unit;z=0;width=unit*1.09;height=unit*(Math.abs(cx)>0.1&&cx<0?1.09:1.51);
   }else if(!real){
    const col=d%10,row=Math.floor(d/10);x=((col+.5)/10-.5)*w*1.3;y=(row-1.5)*h*.313;z=-260;ry=-x/w*65;width=w*.114;height=h*.225;
    if(layout!=='wall'){x=Math.cos(a)*w*(.38+.17*Math.sin(i));y=Math.sin(a)*h*.53;rz=layout==='circle'?0:Math.sin(a)*28}
   }else if(layout==='circle'){
    const phi=d*2*Math.PI/n;x=Math.sin(phi)*w*(mobile?.37:.352);y=-h*(1-Math.cos(phi))*.196+h*.18;z=(Math.cos(phi)-1)*150;ry=-Math.sin(phi)*39;width=w*(mobile?.43:.256);height=h*(mobile?.31:.43);
   }else if(layout==='burst'){
    const phi=d*2*Math.PI/Math.max(4,n-1)+(d>0?-.81:.81);x=d?Math.cos(phi)*w*.339:0;y=d?Math.sin(phi)*h*.40:0;z=-k*35;rz=d?side*(k===1?11:-9):0;ry=d?-side*22:0;width=w*(mobile?(d?.34:.56):(d?.205:.32));height=h*(d?.32:.47);
   }else{
    const step=mobile?.295:.213;x=d*w*step;y=(k*.046-.03)*h;z=-k*(mobile?68:115);ry=side*(k===1?-26:-44);width=w*(mobile?(d?.30:.48):(d?.208:.286));height=h*(mobile?(d?.32:.5):(d?.425:.535));
    if(mobile&&k>1){x=side*w*.234;y=h*.33;width=w*.39;height=h*.21;ry=-side*16;z=-54}
   }
   if(real&&!films[i].vertical&&layout!=='type')height=Math.min(height,width*.76);
   if(real&&films[i].vertical&&layout!=='type'){width=Math.min(width,height*.685);height=Math.min(height*1.1,width*1.76)}
   if(real&&layout!=='type'&&k>2&&layout!=='circle'){x=side*w*(.54+k*.016);z=-k*74;y=(k%4-1.5)*h*.226}
   el.classList.toggle('prime',i===active);el.style.width=width+'px';el.style.height=height+'px';el.style.transform='translate(-50%,-50%) translate3d('+x+'px,'+y+'px,'+z+'px) rotateY('+ry+'deg) rotateX('+rx+'deg) rotateZ('+rz+'deg)';el.style.zIndex=real?100-k:1;
  });
  $('#mPlay b').textContent=films[active].title;$('#mPlay span').textContent='▶　'+films[active].duration+'　 /　'+pad(active+1)+' · '+pad(n);
  tease.disabled=layout==='type';
 }
 function step(d){active=(active+d+films.length)%films.length;arrangeWall();preview();tone(150,435,.12)}
 $('#mBack').onclick=()=>step(-1);$('#mNext').onclick=()=>step(1);$('#mPlay').onclick=()=>play(films,active);
 modes.forEach(b=>b.onclick=()=>{layout=b.dataset.layout;arrangeWall();preview();tone(197,780,.24);if(motion)flight.warp(.28)});
 tease.onclick=()=>{previews=!previews;tease.setAttribute('aria-pressed',previews);tease.textContent=previews?'关闭预览':'动态预览';preview()};
 vault.ondragstart=e=>e.preventDefault();vault.onpointerdown=e=>{drag=e.clientX;blocked=false};
 vault.onpointermove=e=>{if(!motion||e.pointerType==='touch')return;px=e.clientX/innerWidth-.5;py=e.clientY/innerHeight-.5;tiles.style.transform='rotateY('+px*9+'deg) rotateX('+-py*6+'deg)'};
 vault.onpointerleave=()=>tiles.style.transform='';
 addEventListener('pointerup',e=>{if(drag!==null&&Math.abs(e.clientX-drag)>30){blocked=true;step(e.clientX<drag?1:-1);setTimeout(()=>blocked=false,180)}drag=null});
 addEventListener('pointercancel',()=>drag=null);
 addEventListener('resize',arrangeWall);addEventListener('before-show',stop);player.addEventListener('close',preview);document.addEventListener('visibilitychange',preview);
 addEventListener('keydown',e=>{if(view!=='matrix'||player.open||e.metaKey||e.ctrlKey||e.altKey)return;if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();step(e.key==='ArrowLeft'?-1:1);$('#mPlay').focus()}else if(e.key==='Enter'&&(e.target===body||e.target.matches('nav [aria-current]'))){e.preventDefault();play(films,active)}});
// 星图的真实球体与 DOM 选择器共用投影，灰位永远不装载片源。
 function zoom(next){magnify=Math.max(.7,Math.min(1.38,next));$('#resetSky').textContent=Math.round(magnify*100)+'%';starSize();dispatchEvent(new Event('position3d'))}
 $('#more').onclick=()=>zoom(magnify+.12);$('#less').onclick=()=>zoom(magnify-.12);$('#resetSky').onclick=()=>zoom(1);
 sky.addEventListener('wheel',e=>{if(e.ctrlKey)return;e.preventDefault();zoom(magnify-Math.sign(e.deltaY)*.09)},{passive:false});
 let hover=make('div','hoverFilm');hover.hidden=true;sky.append(hover);
 $('#stars').onpointerover=e=>{let target=e.target.closest('.starNode:enabled');if(!target||e.pointerType==='touch')return;const p=points.find(p=>p.el===target);if(!p)return;hover.replaceChildren(artwork(p.film),make('span','',p.film.title+' · '+p.film.duration));hover.hidden=false;hover.style.left=Math.min(sw-170,Math.max(5,p.x-80))+'px';hover.style.top=(p.y>135?p.y-128:p.y+35)+'px'};
 $('#stars').onpointerout=()=>hover.hidden=true;sky.addEventListener('pointerdown',()=>hover.hidden=true);addEventListener('room',()=>hover.hidden=true);
 $('#stars').addEventListener('dblclick',e=>{if(e.target.closest('button:enabled')){if(motion)flight.warp(.89);play(group,idx)}});
 let falling=false;$('#core').onclick=()=>{if(falling)return;falling=true;announce('事件视界　/　引力反转');tone(620,46,.93);if(!motion){angle+=Math.PI;plot();falling=false;return}
  flight.warp(1.6);const spin={a:angle};gsap.to(spin,{a:angle+Math.PI*2,duration:1.46,ease:'power3.inOut',onUpdate(){angle=spin.a;if(view==='atlas')plot()},onComplete(){falling=false}});
  gsap.fromTo('#sky,#models',{scale:1},{scale:.24,opacity:.16,repeat:1,yoyo:true,duration:.68,ease:'power2.inOut',clearProps:'transform,opacity'});
 };
 let birth=new Set();try{const ids=JSON.parse(localStorage.getItem('nova-catalog'));if(ids)for(const f of films)if(!ids.includes(f.video))birth.add(f.video)}catch{}
 function recordStars(){for(const p of points){if(p.film&&birth.delete(p.film.video))p.el.classList.add('born')}
  try{if(!birth.size)localStorage.setItem('nova-catalog',JSON.stringify(films.map(f=>f.video)))}catch{}}
 const pathInfo=make('div','pathsInfo');$('#studio').append(pathInfo);
 function steps(){const independent=$('#cases button:nth-child(2)')?.getAttribute('aria-pressed')==='true';pathInfo.replaceChildren();
 for(const step of independent?['剧本','分镜','影像生成','成片剪辑']:['重组叙事','补齐镜头','剪辑','调色'])pathInfo.append(make('span','',step));
 const a=make('a','',independent?'独立创作　/　制作详情 ↗':'米兰设计周三等奖　/　制作详情 ↗');a.href='work/'+(independent?'shaonian-yingxiongmeng':'tianxia-emei')+'.html';a.target='_blank';a.rel='noopener';pathInfo.append(a)}
 $('#cases').addEventListener('click',steps);steps();
 const route=[['home','点头盔可飞入星图。要我带你看悬浮片墙吗？','去矩阵','matrix'],['matrix','试试“聚合”，40 块屏幕会拼成 YTDX。','进入星图','atlas'],['atlas','拖动星系，双击亮星放映。黑洞里也藏着东西。','去放映舱','reel'],['lab','在这里能查看我的机体构造，也可以试着弹一段旋律。','回主界面','home'],['reel','拖动选片，或用方向键切换。','看制作档案','lab'],['index','可以搜索片名和制作分工。','去星图','atlas'],['bio','在实验室里有两部作品的资料。','去实验室','lab']];
 const coach=$('#coach'),guideBot=$('#guideBot');let taps=0;
 guideBot.onclick=()=>{const [,tip,cta,to]=route.find(r=>r[0]===view)||route[0];taps++;coach.hidden=false;$('#coach p').textContent=taps%4===0?'收到，收到！我的天线还在。键盘输入 YTDX 试试。':tip;$('#lead').textContent=cta+'　↗';$('#lead').onclick=()=>{coach.hidden=true;if(view==='reel')choose('film');go(to)};tone(700,1040,.17)};
 $('#dismiss').onclick=()=>coach.hidden=true;
 let secret='';addEventListener('keydown',e=>{if(player.open||e.target.matches('input')||e.ctrlKey||e.altKey||e.metaKey||e.key.length!==1)return;secret=(secret+e.key.toUpperCase()).slice(-4);if(secret==='YTDX'){body.dataset.color=body.dataset.color==='3'?0:3;dispatchEvent(new Event('wave'));announce(body.dataset.color==='3'?'隐藏光谱　/　樱桃红':'已恢复深空蓝');tone(264,1320,.41)}});
 // 连续空闲触发慢速镜头；活动时立即恢复。
 let rest;function busy(){body.classList.remove('drift');clearTimeout(rest);rest=setTimeout(()=>{if(view==='home'&&motion&&!player.open&&!document.hidden)body.classList.add('drift')},23000)}
 for(const key of ['pointermove','pointerdown','keydown','wheel','motionchange'])addEventListener(key,busy,{passive:true});busy();
 for(let i=0;i<7;i++){let streak=make('i','');streak.style.cssText='top:'+((i*13)%56)+'%;left:'+(12+i*15)+'%;animation-delay:'+(-i*4.3)+'s;animation-duration:'+(13+i*1.82)+'s';$('#comets').append(streak)}
 function flare(){if(!motion)return;const cloud=$('#shards');cloud.replaceChildren();for(let i=0;i<35;i++){
  const shard=make('i','');shard.style.left=(i%7)*15+'%';shard.style.top=Math.floor(i/7)*20+'%';cloud.append(shard)
 }gsap.fromTo(cloud.children,{opacity:.75,scale:1,rotateY:0},{opacity:0,scale:.12,rotateY:145,x:()=>Math.random()*300-150,y:()=>Math.random()*300-150,stagger:.007,duration:.42,ease:'power2.out',onComplete:()=>cloud.replaceChildren()})}
 addEventListener('wave',()=>{if(!motion)return;const ripple=make('div','ripple'),r=$('#spectrum').getBoundingClientRect();ripple.style.left=r.x+15+'px';ripple.style.top=r.y+18+'px';body.append(ripple);ripple.onanimationend=()=>ripple.remove()});
 // 将档案和实际工具项目放回各自的页面。
 $('#labstage').append($('#studio'));const fileLink=make('button','glass','查看创作实验室　↗');$('.bioBox h3').before(fileLink);fileLink.onclick=()=>{choose('film');go('lab')};
 function choose(mode){body.dataset.lab=mode;for(const [kind,id] of [['film','studio'],['drone','hang'],['sound','mixer']])$('#'+id).hidden=kind!==mode;
  for(const b of $$('[data-lab]'))if(b.tagName==='BUTTON')b.setAttribute('aria-pressed',b.dataset.lab===mode);
  $('#labstage').scrollTop=0;dispatchEvent(new Event('labtab'));tone(260,610,.155)}
 for(const b of $$('#labtabs button'))b.onclick=()=>choose(b.dataset.lab);choose('drone');
// 合成器在用户主动开启后工作。播放器打开时沿用主控制器的整个声场暂停逻辑。
 const seq={home:[0,4,7,11,14,7],matrix:[0,12,7,16,14,9],atlas:[12,7,0,14,11,7],reel:[0,7,12,15,7],bio:[0,4,7,9],lab:[0,7,16,14],index:[7,4,0,7]};
 let beat=0;
 function note(n,velocity=.032,length=1.55){if(!ac||muted||player.open||document.hidden||mix.music===0)return;
  const now=ac.currentTime,env=ac.createGain(),pan=ac.createStereoPanner();pan.pan.value=Math.sin(n*.97)*.38;
  env.gain.setValueAtTime(.00001,now);env.gain.exponentialRampToValueAtTime(Math.max(.00002,mix.music*velocity),now+.046);env.gain.exponentialRampToValueAtTime(.00001,now+length);env.connect(pan);pan.connect(ac.destination);
  for(const d of [-4,4]){const osc=ac.createOscillator();osc.type='sine';osc.frequency.value=164.81*2**(n/12);osc.detune.value=d;osc.connect(env);osc.start(now);osc.stop(now+length+.03)}
 }
 setInterval(()=>{if(!muted&&!player.open&&!document.hidden){const s=seq[view];note(s[beat++%s.length],.018,2.43)}},1450);
 for(const [key,name] of [['bed','深空底音'],['fx','界面反馈'],['music','星际旋律']]){
  const row=make('label','',name),slider=make('input',''),count=make('output','',Math.round(100*mix[key]));slider.type='range';slider.value=count.textContent;
  slider.oninput=()=>{mix[key]=slider.value/100;count.textContent=slider.value;updateSound()};slider.onchange=()=>key==='music'?note(12):tone(440,880,.15);row.append(slider,count);$('#levels').append(row);
 }
 const syncAudio=()=>$('#mixOn').textContent=muted?'开启音效':'关闭音效';$('#mixOn').onclick=()=>$('#audio').click();$('#audio').addEventListener('click',()=>{syncAudio();if(!muted)note(7)});
 [0,2,4,7,9,12,14,16].forEach((n,i)=>{let key=make('button','', ['E','F♯','G♯','B','C♯','E⁺','F♯⁺','G♯⁺'][i]);key.onclick=()=>{if(muted)$('#audio').click();note(n,.092,1.85)};$('#keys').append(key)});
 function room(ev){coach.hidden=true;busy();stop();if(view==='matrix'){arrangeWall();preview()}
  if(view==='atlas'){zoom(1);recordStars()}
  if(ev&&!ev.detail.initial){beat=0;note(seq[view][0],.046);if(view==='index'||view==='matrix')flare()}
  if(view==='lab')choose(body.dataset.lab||'drone');
 }
 addEventListener('room',room);room();
 addEventListener('motionchange',()=>{tiles.style.transform='';if(!motion){previews=false;tease.textContent='动态预览';tease.setAttribute('aria-pressed',false);stop()}});
 player.addEventListener('close',()=>{if(films.length&&films.every(f=>watched.has(f.video))&&!body.classList.contains('allSeen')){body.classList.add('allSeen');announce('已访问全部作品　/　流星雨');if(motion)flight.warp(1.5)}});
})();
