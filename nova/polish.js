'use strict';
// 视口、粒子、帧间隔一起调整；自动档只在持续掉帧时降低一级，避免来回跳。
(()=>{
 const menu=$('#quality'),tier=$('#tier'),names=['流畅','均衡','高','极致'];
 let current=-1,stamp=0,frames=0,slow=0,fast=0,check=0;
 const baseline=()=>navigator.connection?.saveData||navigator.deviceMemory<=2?0:matchMedia('(pointer:coarse)').matches||navigator.hardwareConcurrency<=4?1:2;
 function apply(n){
  const auto=menu.value==='auto';tier.textContent=auto?'当前 · '+names[n]:'';
  stamp=0;frames=slow=fast=0;
  if(current!==n){current=n;body.dataset.quality=n;
   window.novaScale=[.56,.76,.94,1][n];window.novaDensity=[.32,.58,.85,1][n];window.novaFrame=[1000/30,1000/40,1000/60,0][n];
   dispatchEvent(new Event('resolution'));
  }
 }
 function monitor(t){
  check=0;if(menu.value!=='auto'||document.hidden||!motion||player.open)return;
  if(!stamp||inTransit){stamp=t;frames=0}else frames++;
  if(t-stamp>=2400){const fps=frames*1000/(t-stamp);stamp=t;frames=0;
   slow=fps<26?slow+1:0;fast=fps>53&&t<activeUntil?fast+1:0;
   if(slow>=2&&current>0)apply(current-1);
   else if(fast>=5&&current<baseline())apply(current+1);
  }
  check=requestAnimationFrame(monitor);
 }
 function start(){cancelAnimationFrame(check);stamp=frames=slow=fast=0;check=requestAnimationFrame(monitor)}
 try{const pref=localStorage.getItem('nova-tier');if(['0','1','2','3'].includes(pref))menu.value=pref}catch{}
 function update(){apply(menu.value==='auto'?baseline():+menu.value);start()}
 menu.onchange=()=>{try{localStorage.setItem('nova-tier',menu.value)}catch{}update();sound.cue('tap')};update();
 document.addEventListener('visibilitychange',start);player.addEventListener('close',start);addEventListener('motionchange',start);addEventListener('room',start);
 // 体感仅在主动打开时取用相对倾角，不保留传感器数据。
 const tiltBtn=$('#tiltSwitch');let origin;
 const orient=e=>{if(e.beta==null||e.gamma==null||!motion||document.hidden||player.open||view!=='home')return;
  origin??=[e.gamma,e.beta];const a=(screen.orientation?.angle||0)*Math.PI/180,x=e.gamma-origin[0],y=e.beta-origin[1];
  const clamp=v=>Math.min(1,Math.max(-1,v/24));
  dispatchEvent(new CustomEvent('parallax',{detail:[clamp(x*Math.cos(a)+y*Math.sin(a)),clamp(y*Math.cos(a)-x*Math.sin(a))]}));
 };
 if(navigator.maxTouchPoints&&window.DeviceOrientationEvent&&isSecureContext)tiltBtn.hidden=false;
 function stop(){removeEventListener('deviceorientation',orient);origin=null;tiltBtn.setAttribute('aria-pressed','false');dispatchEvent(new CustomEvent('parallax',{detail:[0,0]}))}
 tiltBtn.onclick=async()=>{
  if(tiltBtn.matches('[aria-pressed=true]'))return stop();
  if(!motion)return announce('先开启动效，再试体感视差');
  try{if(DeviceOrientationEvent.requestPermission&&await DeviceOrientationEvent.requestPermission()!=='granted')throw Error();
   addEventListener('deviceorientation',orient);tiltBtn.setAttribute('aria-pressed','true');
  }catch{stop();announce('体感未开启，仍可用手指探索')}
 };
 addEventListener('motionchange',()=>{if(!motion)stop()});addEventListener('orientationchange',()=>origin=null);
})();
// 每部影片独立记进度，片源关闭前落盘。连播只遍历当前队列一轮。
(()=>{
 const chain=$('#chain'),restart=$('#restartFilm'),next=$('#upNext'),buffer=$('#buffer');
 let film=null,advance=false,left=0,continuous=false,saved=0,delay,timer,mark=0;
 const feature=$('#showcase'),doubleBill=picks.filter(f=>isCore(f)&&studies.some(s=>s[0]===f.detail));
 const finish=$('#afterFilm'),behind=$('#behind');let restoreChain=null;
 feature.hidden=doubleBill.length<2;
 feature.onclick=()=>{
  restoreChain=continuous;play(doubleBill,0);if(!continuous)chain.click();
 };
 $('#backRoom').onclick=()=>player.close();
 behind.onclick=()=>{
  const target=film;player.returnTarget=null;player.close();go('lab');$('[data-lab=film]').click();
  $$('#cases button').find(b=>b.textContent===target.title)?.click();$('#cases [aria-pressed=true]')?.focus({preventScroll:true});
 };
 $('#retryFilm').onclick=()=>{if(player.open&&film){$('#error').hidden=true;try{saved=Number(localStorage.getItem(key(film)))||0}catch{}video.load();video.play().catch(()=>{if(video.error)$('#error').hidden=false})}};
 const key=f=>'nova-time:'+f.video;
 function remember(){
  if(!film||video.readyState<1||video.seeking||!Number.isFinite(video.duration))return;
  const t=video.currentTime;
  try{if(video.ended||video.duration-t<5||t<3)localStorage.removeItem(key(film));else localStorage.setItem(key(film),Math.floor(t))}catch{}
 }
 function clear(){clearTimeout(delay);clearTimeout(timer);finish.hidden=restart.hidden=next.hidden=buffer.hidden=true;player.classList.remove('quiet')}
 function wait(){clearTimeout(delay);delay=setTimeout(()=>{if(player.open&&!video.paused&&video.readyState<3&&!video.error)buffer.hidden=false},520)}
 function ready(){clearTimeout(delay);buffer.hidden=true}
 let px=0,py=0;
 function lights(e){
  if(e?.type==='pointermove'){
   if(e.pointerType==='mouse'&&Math.hypot(e.clientX-px,e.clientY-py)<7)return;
   px=e.clientX;py=e.clientY;
  }
  player.classList.remove('quiet');clearTimeout(timer);
  if(motion&&!video.paused&&player.classList.contains('auditorium'))timer=setTimeout(()=>{if(!video.paused&&!video.ended)player.classList.add('quiet')},2400)
 }
 for(const name of ['pointermove','pointerdown','keydown','focusin','click'])player.addEventListener(name,lights);
 player.addEventListener('keydown',e=>{
  if(e.defaultPrevented||e.isComposing||e.ctrlKey||e.metaKey||e.altKey||e.shiftKey||e.target.isContentEditable||e.target.closest('input,select,textarea')||document.fullscreenElement)return;
  const k=e.key.toLowerCase();if(!['j','k','l','f'].includes(k))return;
  e.preventDefault();
  if(k==='f'){if(!e.repeat)$('#theater').click();return}
  if(video.error||!video.readyState)return;
  if(k==='k'){if(!e.repeat){if(video.paused)video.play().catch(()=>{});else video.pause()}return}
  if(Number.isFinite(video.duration))video.currentTime=Math.min(video.duration,Math.max(0,video.currentTime+(k==='j'?-5:5)));
 });
 chain.onclick=()=>{continuous=!continuous;left=queue.length-1-(queue===doubleBill?current:0);chain.setAttribute('aria-pressed',continuous);chain.textContent=continuous?'连播中':'连播'};
 addEventListener('before-show',()=>{remember();clear();$('.returnLight')?.remove()});
 addEventListener('filmchange',e=>{
  film=e.detail;if(!advance)left=queue.length-1;advance=false;mark=0;
  if(queue===doubleBill)left=queue.length-current-1;
  $('.screenbar .signal').textContent=queue===doubleBill?'代表作　'+pad(current+1)+' / '+pad(queue.length):'▶　NOW PLAYING';
  chain.disabled=queue.length<2;
  try{saved=Number(localStorage.getItem(key(film)))||0}catch{saved=0}
  wait();
 });
 video.addEventListener('loadedmetadata',()=>{
  if(!film||!saved||saved<3||saved>video.duration-5)return;
  video.currentTime=saved;restart.hidden=false;restart.textContent='已续播 '+Math.floor(saved/60)+':'+pad(saved%60)+'　·　从头播放';
 });
 restart.onclick=()=>{video.currentTime=0;restart.hidden=true;try{localStorage.removeItem(key(film))}catch{}video.play().catch(()=>{})};
 video.addEventListener('timeupdate',()=>{if(Math.abs(video.currentTime-mark)>2){remember();mark=video.currentTime}if(video.currentTime>saved+5)restart.hidden=true});
 for(const ev of ['waiting','stalled'])video.addEventListener(ev,wait);
 for(const ev of ['playing','pause','error','ended'])video.addEventListener(ev,()=>{ready();lights();if(ev==='playing')finish.hidden=next.hidden=true});
 video.addEventListener('ended',()=>{
  remember();if(!player.open||!film||!queue.length)return;
  if(continuous&&left>0&&!document.hidden){left--;advance=true;play(queue,current+1);return}
  finish.hidden=false;behind.hidden=!doubleBill.includes(film);
  const last=queue===doubleBill&&current===queue.length-1;
  finish.querySelector('b').textContent=last?'代表作连映结束':film.credit||'放映结束';
  next.hidden=last||queue.length<2;next.textContent='下一部　▶　'+queue[(current+1)%queue.length].title;
 });
 next.onclick=()=>play(queue,current+1);
 video.addEventListener('pause',remember);addEventListener('pagehide',remember);document.addEventListener('visibilitychange',()=>{if(document.hidden)remember()});
 // 竖片的上、下划片避开底部原生播放控件，不接管双指操作。
 let swipe;
 video.addEventListener('touchstart',e=>{
  const p=e.touches[0],r=video.getBoundingClientRect();
  swipe=player.classList.contains('tall')&&queue.length>1&&e.touches.length===1&&p.clientY<r.bottom-65&&p.clientY>r.top+35?[p.clientX,p.clientY]:null;
 },{passive:true});
 video.addEventListener('touchend',e=>{
  if(!swipe)return;const p=e.changedTouches[0],dx=p.clientX-swipe[0],dy=p.clientY-swipe[1];swipe=null;
  if(Math.abs(dy)>68&&Math.abs(dy)>2*Math.abs(dx)&&player.open&&!document.fullscreenElement){if(e.cancelable)e.preventDefault();play(queue,current+(dy<0?1:-1))}
 },{passive:false});
 video.addEventListener('touchcancel',()=>swipe=null);
 for(const name of ['room','motionchange','resize'])addEventListener(name,()=>{$('.returnLight')?.remove();player.launchBox=null});
 // 原生 close 也能走同一条清理路径；回到原来的星点或片卡。
 let lastExit=-Infinity;
 player.addEventListener('close',()=>{
  if(player.open)return;const rapid=performance.now()-lastExit<3600;lastExit=performance.now();const last=film;remember();clear();film=null;
  if(restoreChain!==null){continuous=restoreChain;restoreChain=null;chain.setAttribute('aria-pressed',continuous);chain.textContent=continuous?'连播中':'连播'}
  swipe=null;
  const target=player.returnTarget;player.returnTarget=null;
  if(target?.isConnected&&target.offsetWidth){
   if(rapid||target.id==='survey'){target.focus({preventScroll:true});return}
   if(motion&&last&&player.entryFilm===last&&body.dataset.quality!=='0'){
    const r=(target.querySelector('.matrixFrame')||target).getBoundingClientRect(),box=player.launchBox;
    if(box?.width&&box.height&&r.bottom>0&&r.top<innerHeight&&r.right>0&&r.left<innerWidth){
     const thumb=artwork(last);thumb.className='returnLight';
     Object.assign(thumb.style,{left:box.left+'px',top:box.top+'px',width:box.width+'px',height:box.height+'px',transformOrigin:'0 0',objectFit:'cover'});
     body.append(thumb);
     const end='translate('+(r.left-box.left)+'px,'+(r.top-box.top)+'px) scale('+r.width/box.width+','+r.height/box.height+')';
     const flightBack=thumb.animate([{transform:'none',opacity:.87},{transform:end,opacity:.8,offset:.88},{transform:end,opacity:0}],{duration:355,easing:'cubic-bezier(.22,.67,.31,1)'});
     flightBack.onfinish=flightBack.oncancel=()=>thumb.remove();
    }
   }
   if(motion)target.animate([{filter:'brightness(1.6)',scale:'1.06'},{filter:'brightness(1)',scale:'1'}],{duration:480,easing:'ease-out'});target.focus({preventScroll:true})}
 },true);
})();
// 制作档案按真实分工展开，两幅图均为成片剧照。
(()=>{
 const steps=window.novaRecords||{};
 const path=$('.pathsInfo'),caption=make('p','stepDetail');caption.setAttribute('aria-live','polite');path.after(caption);
 function show(){const f=films.find(f=>f.title===$('#cases [aria-pressed=true]')?.textContent);if(!f)return;
  let credit=$('#myCredit');if(!credit){credit=make('b','myCredit');credit.id='myCredit';$('#process').before(credit)}credit.textContent='我的分工　/　'+f.credit;path.replaceChildren();const items=steps[f.detail]||[];
  items.forEach(([name,text],i)=>{let b=make('button','',pad(i+1)+'　'+name);path.append(b);
   b.onclick=()=>{for(const el of path.querySelectorAll('button'))el.setAttribute('aria-pressed',el===b);caption.textContent=text;if(motion&&!player.open)caption.animate([{opacity:.2,transform:'translateX(9px)'},{opacity:1,transform:'none'}],{duration:290})};
  });
  path.querySelector('button')?.click();const link=make('a','',f.title+'　/　制作详情 ↗');link.href='work/'+f.detail+'.html';link.target='_blank';link.rel='noopener';$('.dossier a')?.remove();$('.dossier').append(link);
 }
 $('#cases').addEventListener('click',show);show();
})();
// 记录到访区域，不存姓名。激活隐藏舱后可在个人页回看登机牌。
(()=>{
 const routes=['home','reel','atlas','matrix','index','lab','bio','limen'];let visited=new Set();
 try{visited=new Set(JSON.parse(localStorage.getItem('nova-rooms')||'[]').filter(n=>routes.includes(n)))}catch{}
 const pass=make('section','boarding'),code=make('b',''),title=make('strong',''),desc=make('span','');
 const stamps=make('div','stamps');stamps.setAttribute('aria-hidden','true');pass.append(code,title,desc,stamps);$('.bioBox').append(pass);
 function stamp(){const prior=visited.size;visited.add(view);
  try{localStorage.setItem('nova-rooms',JSON.stringify([...visited]))}catch{}
  stamps.replaceChildren(...routes.map((r,i)=>make('i',visited.has(r)?'visited':'',pad(i+1))));
  const full=visited.size===routes.length;pass.classList.toggle('issued',full);
  code.textContent='YTDX   /   '+pad(visited.size)+' — 08';title.textContent=full?'全舱通行 · 星际登机牌':'航站足迹';
  desc.textContent=full?'NOVA　→　白昼回声　 /　已抵达全部八舱':'已到访 '+visited.size+' 个舱室　·　星图中心还有一道门';
  if(full&&prior<8){announce('全舱通行　·　登机牌已收录在「关于我」');sound.cue('hidden')}
 }
 stamp();addEventListener('room',stamp);
 const bot=$('#guideBot');let timer,look,hops=[];
 function react(kind,duration){clearTimeout(timer);bot.dataset.interest=kind;timer=setTimeout(()=>delete bot.dataset.interest,duration)}
 bot.addEventListener('poke',()=>{if(motion)react('film',680)});
 let returnFlight,lastReturn=-Infinity;
 function land(){returnFlight?.cancel();returnFlight=null}
 for(const ev of ['motionchange','room','before-show'])addEventListener(ev,land);
 bot.addEventListener('pointerdown',land);
 player.addEventListener('close',()=>{
  if(!motion||player.open||!bot.offsetWidth||!$('#coach').hidden||body.dataset.quality==='0')return;
  if(performance.now()-lastReturn<45000)return;lastReturn=performance.now();
  land();react('return',720);
  returnFlight=bot.animate([{translate:'38px 45px'},{translate:'-5px -9px',offset:.66},{translate:'0 0'}],{duration:540,easing:'ease-out'});
 });
 for(const node of $$('.quick,#turntable')){
  node.addEventListener('pointerenter',()=>{look=setTimeout(()=>{if(!player.open&&motion&&bot.dataset.mood==='idle'&&node.matches(':hover'))react('film',1700)},1150)});
  node.addEventListener('pointerleave',()=>clearTimeout(look));
 }
 addEventListener('room',()=>{clearTimeout(look);delete bot.dataset.interest;const now=performance.now();hops=hops.filter(t=>now-t<3300);hops.push(now);
  if(hops.length>=4&&motion&&bot.offsetWidth){react('dizzy',1250);hops=[]}
 });
})();
