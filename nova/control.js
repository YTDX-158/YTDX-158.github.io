'use strict';
const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s));
const pad=n=>String(n).padStart(2,'0'),make=(tag,cls,text='')=>{const e=document.createElement(tag);e.className=cls;e.textContent=text;return e};
const all=films.slice(),player=$('#player'),video=$('video'),body=document.body;
const poster=f=>'stills/'+f.cover+'.webp',source=f=>'videos/'+f.video+'.mp4';
const frameLabel=f=>f.square?'方形':f.vertical?'竖屏':'横屏';
let view='home',filter='all',group=all,idx=0,queue=[],current=0,motion=true,playing=false,bag=[],prevPick=-1;
let magnify=1;const words={limen:'Esc 返回星图',matrix:'滚动浏览全部作品　·　方向键选片　·　回车放映',lab:'实验室　·　Esc 返回',atlas:'滚轮缩放　·　← → 选片　·　点击黑洞穿越',home:'滚轮进入放映舱　↓',reel:'滚轮 / ← → 切片　·　回车播放　·　Esc 返回',index:'选择影片直接放映　·　Esc 返回',bio:'Esc 返回主界面'};
function fx(){optics.pause(!motion);flight.pause(!motion);body.classList.toggle('still',!motion);let btn=$('#motion');btn.textContent=motion?'Ⅱ':'▷';btn.title=motion?'暂停动效':'开启动效';btn.setAttribute('aria-label',btn.title);if(!motion)gsap.globalTimeline.getChildren(false).forEach(a=>a.progress(1))}
$('#motion').onclick=()=>{motion=!motion;fx();dispatchEvent(new Event('motionchange'))};fx();
function tick(){let now=new Date();$('#clock').textContent=[now.getHours(),now.getMinutes(),now.getSeconds()].map(pad).join(':')}
tick();setInterval(tick,1000);
const sound=typeof createSoundstage==='function'?createSoundstage():{cue(){},refresh(){},drag(){},passing(){},celebrate(){}};
if(typeof createSoundstage!=='function')$('#audio').hidden=$('#mixOn').hidden=true;
if(!document.fullscreenEnabled)$('#full').hidden=true;
$('#full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{$('#full').hidden=true}};
document.onfullscreenchange=()=>{let b=$('#full');b.title=document.fullscreenElement?'退出全屏':'进入全屏';b.setAttribute('aria-label',b.title)};
// Compact previews are optional. Unknown covers use the full poster directly.
const previews=new Set(["emei-cover","haoyun-cover","kaiju-cover","shaonian-cover","mori-cover","practice_2025_01-cover","practice_2025_02-cover","practice_2025_03-cover","practice_2025_04-cover","practice_2025_05-cover","practice_2025_06-cover","practice_2025_07-cover","practice_2025_08-cover","practice_2025_09-cover","practice_2025_10-cover","practice_2025_11-cover","practice_2025_12-cover","practice_2025_13-cover","practice_2025_14-cover","practice_2025_15-cover","practice_2025_16-cover","practice_2025_17-cover","practice_2025_18-cover","practice_2025_19-cover","practice_2025_20-cover","practice_2025_21-cover","practice_2025_22-cover","practice_2025_23-cover","practice_2025_24b-cover","practice_2025_24-cover","practice_2025_25-cover","practice_2025_26-cover","practice_2025_27-cover","practice_2025_28-cover","practice_2025_29-cover","practice_2025_30-cover"]);
function artwork(f,lazy=false,compact=false){const img=make('img','');img.alt='';img.draggable=false;img.loading=lazy?'lazy':'eager';img.decoding='async';if(compact&&previews.has(f.cover)){img.onerror=()=>{img.onerror=null;img.src=poster(f)};img.src='nova/'+f.cover+'.webp'}else img.src=poster(f);return img}
const coverObserver=typeof IntersectionObserver==='function'?new IntersectionObserver(entries=>{
 for(const {target,isIntersecting} of entries){
  if(!isIntersecting||!target.isConnected||target.querySelector('img'))continue;
  coverObserver.unobserve(target);target.prepend(artwork(target.novaFilm,false,true));
 }
},{root:$('#index'),rootMargin:'210px 0px'}):null;
function card(f,group,i,cls){const b=make('button',cls+(f.vertical?' portrait':'')),cap=make('span','caption');cap.append(make('strong','',f.title),make('time','',f.duration));b.novaFilm=f;if(cls==='file'&&coverObserver&&group.length>6)coverObserver.observe(b);else b.append(artwork(f,cls==='file',true));b.append(make('span','n',pad(all.indexOf(f)+1)),cap,make('span','icon','▶'));window.paintProgress?.(b,f);b.title=f.title;b.setAttribute('aria-label','播放 '+f.title);b.onclick=()=>play(group,i,b);b.onpointermove=e=>{if(!motion||e.pointerType==='touch')return;const box=b.getBoundingClientRect();b.style.setProperty('--ry',(10*(e.clientX-box.left)/box.width-5)+'deg');b.style.setProperty('--rx',(5-10*(e.clientY-box.top)/box.height)+'deg')};return b}
$('#total').textContent=pad(all.length);$('#quick').append(...picks.slice(0,5).map((f,i)=>card(f,picks,i,'quick')));
const by=(f,k)=>k==='all'||(k==='tall')===!!f.vertical;
function arrange(){const last=group[idx],q=$('#query').value.trim().toLowerCase(),found=(view==='atlas'?films:all).filter(f=>[f.title,f.type,f.credit,f.note].join(' ').toLowerCase().includes(q)&&(view!=='index'||!window.novaIndex||window.novaIndex.match(f)));group=found.filter(f=>by(f,filter));idx=Math.max(0,group.indexOf(last));
 for(const b of $$('[data-filter]')){b.setAttribute('aria-pressed',b.dataset.filter===filter);b.querySelector('b').textContent=pad(found.filter(f=>by(f,b.dataset.filter)).length)}
 if(view==='index'){const files=$('#files');coverObserver?.disconnect();files.replaceChildren(...group.map((f,i)=>card(f,group,i,'file')));files.classList.toggle('only',filter==='tall');$('#empty').hidden=!!group.length;window.novaIndex?.paint(group);$('#index').scrollTop=0;if(motion&&group.length)gsap.fromTo('.file:nth-child(-n+10)',{y:18,opacity:0},{y:0,opacity:1,duration:.32,stagger:.022,clearProps:'transform,opacity',overwrite:true,onComplete:()=>{}})}
 if(view==='reel')rotate(0,true);if(view==='atlas')refreshAtlas()
}
for(const s of $$('.select'))for(const [k,text] of Object.entries({all:'全部',wide:films.some(f=>f.square)?'横屏 / 方形':'横屏',tall:'竖屏'})){const b=make('button','',text);b.dataset.filter=k;b.append(make('b',''));s.append(b);b.onclick=()=>{filter=k;arrange()}}
$('#query').oninput=arrange;$('#reset').onclick=()=>{window.novaIndex?.restore();filter='all';$('#query').value='';arrange();$('#query').focus()};
// 固定可见窗口，片单增长也只实例化最多 5 块放映屏。
const ring=$('#ring');let tiles=new Map();
function rotate(delta=0,reset=false){
 if(!group.length)return;
 if(reset){ring.replaceChildren();tiles.clear()}
 const n=group.length;idx=(idx+delta+n)%n;const f=group[idx],next=new Map(),w=innerWidth,h=innerHeight,phone=w/h<=.8;
 const span=f.vertical?Math.min(w*.223,h*.197):Math.min(w*.43,h*.68);
 const offset=phone?(f.vertical?46:69):Math.min(41,span/w*50+18);
 const ids=n>=5?[-2,-1,0,1,2]:n===4?[-1,0,1,2]:n===3?[-1,0,1]:n===2?[0,1]:[0];
 for(const d of ids){const k=(idx+d+n)%n,g=group[k];let b=tiles.get(g);
  if(!b){b=make('button','panel'+(g.vertical?' portrait':''));b.append(artwork(g,false,true),make('span','icon','▶'));ring.append(b)}
  if(!d&&!b.dataset.full&&previews.has(g.cover)&&!navigator.connection?.saveData){b.dataset.full='1';const full=artwork(g);full.onload=()=>{if(b.isConnected&&b.classList.contains('current'))b.querySelector('img')?.replaceWith(full);else delete b.dataset.full}}
  b.novaFilm=g;window.paintProgress?.(b,g);next.set(g,b);b.classList.toggle('current',d===0);b.setAttribute('aria-label',(d?'切换至 ':'播放 ')+g.title);b.tabIndex=d? -1:0;b.onclick=()=>d?rotate(d):play(group,idx);
  const sign=Math.sign(d),a=Math.abs(d),style=b.style;
  // 横片缩成侧屏，给第二层留出独立的点击区域。
  const outer=phone?33:24;
  const slot=phone?offset:Math.min(offset,36);
  style.setProperty('--side',phone||g.vertical||!a?1:a===1?.64:.48);
  style.setProperty('--dx',sign*(slot+(a-1)*outer)+'vw');style.setProperty('--dz',(-a*(phone?28:19))+'vw');style.setProperty('--rot',(-sign*(a===1?42:56))+'deg');style.setProperty('--o',[1,.92,.5][a]);style.setProperty('--lit',[1,.72,.42][a]);style.zIndex=5-a;
 }
 for(const [g,b] of tiles)if(!next.has(g))b.remove();tiles=next;
 $('#reel').style.setProperty('--spill','hsl('+(f.hue??195)+' 84% 63%)');
 $('#step').textContent=pad(idx+1)+'　/　'+pad(n);$('#name').textContent=f.title;$('#info').textContent=[frameLabel(f),f.duration,f.type,f.credit].filter(Boolean).join('　·　');$('#prior').disabled=$('#after').disabled=n<2;
 if(delta){sound.cue('slide',delta);if(motion){flight.warp(.23);gsap.fromTo('#name,#info',{x:delta*16,opacity:.25},{x:0,opacity:1,duration:.32,overwrite:true})}}
}
$('#prior').onclick=()=>rotate(-1);$('#after').onclick=()=>rotate(1);$('#watch').onclick=()=>play(group,idx);
addEventListener('resize',()=>{if(view==='reel')rotate()});
let grab,block=false;
$('#turntable').ondragstart=e=>e.preventDefault();
addEventListener('pointermove',e=>{if(!grab||!motion)return;ring.style.transform='translate3d('+Math.max(-90,Math.min(90,(e.clientX-grab.x)*.24))+'px,0,0)';ring.style.transition='none'});
function snapBack(){ring.style.transition='transform .36s ease-out';ring.style.transform='translate3d(0,0,0)'}

$('#turntable').addEventListener('pointerdown',e=>{grab={x:e.clientX,y:e.clientY};block=false});
addEventListener('pointerup',e=>{if(grab)snapBack();if(grab&&view==='reel'&&Math.abs(e.clientX-grab.x)>34){rotate(e.clientX<grab.x?1:-1);block=true;setTimeout(()=>block=false,220)}grab=null});
$('#turntable').addEventListener('click',e=>{if(block){e.stopPropagation();e.preventDefault()}},true);
addEventListener('pointercancel',()=>{if(grab)snapBack();grab=null});
// 跨舱素材只在有使用意图后请求，直达链接也走相同入口。
function primeRoom(to){
 if(['reel','index'].includes(to)&&!$('#bay').hasAttribute('src'))$('#bay').src=$('#bay').dataset.src;
 if(['matrix','lab'].includes(to))body.classList.add('hangarReady');
}
function go(to,initial=false){
 if(!['home','index','reel','bio','atlas','matrix','lab','limen'].includes(to)||(!initial&&view===to))return;
 if(inTransit&&!initial)return;
 if(!initial)window.itinerary?.leave();
 primeRoom(to);
 if(!initial&&view==='home'&&motion&&['reel','atlas'].includes(to)&&canDepart()){depart(to);return}
 const origin=view;if(motion&&!initial)window.dispatchEvent(new CustomEvent('departRoom',{detail:{origin,to}}));view=to;body.dataset.view=to;for(const page of $$('.screen'))page.hidden=page.id!==to;
 for(const b of $$('nav button')){if(b.dataset.go===to)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')}
 optics.wake();if(to==='reel'||to==='index'||to==='atlas'){if(to!=='index')$('#query').value='';
  // 首次进入独立片库从代表作开始；重访由 itinerary 恢复各舱的选择和筛选。
  if(origin!==to){filter='all';group=all;idx=0}
  arrange()}
 window.dispatchEvent(new CustomEvent('room',{detail:{origin,to,initial}}));$('#tips').textContent=words[to];sound.refresh();if(initial)return;
 window.itinerary?.entered();
 sound.cue('room');sceneShift(origin,to,false);
 if(document.activeElement===body||document.activeElement.closest('.screen[hidden]'))($('nav button[aria-current]')||$('#returnSky')).focus({preventScroll:true});
}
for(const b of $$('[data-go]'))b.onclick=()=>go(b.dataset.go);
let cooldown=0;addEventListener('wheel',e=>{if(e.ctrlKey||player.open||inTransit||e.target.closest('#quick,#observatory')||performance.now()<cooldown)return;const dy=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY;if(Math.abs(dy)<5)return;if(view==='home'&&dy>0){go('reel');cooldown=performance.now()+950}else if(view==='reel'){rotate(Math.sign(dy));cooldown=performance.now()+490}},{passive:true});
// 触屏不一定把焦点交给按钮，按真实片源找回本次播放的画面。
function sourceCard(f){
 if(view==='atlas')return nearView()?$('#survey'):points.find(p=>p.film===f)?.el;
 if(view==='matrix')return $('#ringFocus').hidden?Array.from($('#tiles').children).find(b=>b.novaFilm===f):$('#ringFocus');
 if(view==='reel')return tiles.get(f);
 if(view==='home')return null;
 return view==='index'?Array.from($('#files').children).find(b=>b.novaFilm===f):null;
}
function play(items,k,trigger){
 if(!items.length)return;window.dispatchEvent(new Event('before-show'));queue=items;current=(k+queue.length)%queue.length;const f=queue[current];
 if(player.open)window.swapFrame?.();
 const opening=!player.open,origin=opening?(trigger===undefined?sourceCard(f):trigger):null;
 if(opening){player.returnTarget=origin;player.entryFilm=f;player.launchBox=null}
 if(opening){player.showModal();sound.refresh()}
 player.style.setProperty('--light','url("'+new URL(poster(f),document.baseURI).href+'")');
 video.pause();player.classList.toggle('tall',!!f.vertical);player.scrollTop=0;
 $('#title').textContent=f.title;$('#credits').textContent=[f.duration,f.type,f.credit].filter(Boolean).join(' · ');$('#notes').textContent=f.note||'';
 $('#prev').disabled=$('#next').disabled=queue.length===1;$('#details').hidden=!f.detail;if(f.detail)$('#details').href='work/'+f.detail+'.html';$('#error').hidden=true;window.dispatchEvent(new CustomEvent('filmchange',{detail:f}));video.poster=poster(f);video.src=source(f);$('#error a').href=video.src;if(motion&&opening&&body.dataset.quality!=='0'){
  const screen=$('#projection').getBoundingClientRect();player.launchBox=screen;
  const src=view==='atlas'&&nearView()?sky.getBoundingClientRect():(origin?.querySelector('.matrixFrame')||origin)?.getBoundingClientRect();
  const visible=src&&src.width&&src.bottom>0&&src.right>0&&src.left<innerWidth&&src.top<innerHeight;
  const box=player.getBoundingClientRect(),sx=visible?Math.min(.9,src.width/Math.max(1,screen.width)):.88;
  const sy=visible&&view==='matrix'?Math.min(.9,src.height/Math.max(1,screen.height)):sx;
  const centerX=box.left+box.width/2,centerY=box.top+box.height/2;
  const x=visible?src.left+src.width/2-centerX-(screen.left+screen.width/2-centerX)*sx:0;
  const y=visible?src.top+src.height/2-centerY-(screen.top+screen.height/2-centerY)*sy:0;
  gsap.fromTo(player,{x,y,opacity:.55,scaleX:sx,scaleY:sy},{x:0,y:0,opacity:1,scaleX:1,scaleY:1,ease:'power3.out',duration:view==='atlas'&&nearView()?.26:.43,clearProps:'opacity,transform',overwrite:true})}
 const start=$('#startFilm');start.hidden=true;
 const begin=()=>video.play().catch(e=>{
  if(!player.open||queue[current]!==f||e.name==='AbortError')return;
  if(e.name==='NotAllowedError')start.hidden=false;else if(video.error)$('#error').hidden=false;
 });
 start.onclick=begin;begin();
}
video.addEventListener('play',()=>$('#startFilm').hidden=true);
$('#next').onclick=()=>play(queue,current+1);$('#prev').onclick=()=>play(queue,current-1);$('#close').onclick=()=>player.close();player.onclick=e=>{let r=player.getBoundingClientRect();if(e.target===player&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))player.close()};
video.onerror=()=>{if(player.open&&video.hasAttribute('src'))$('#error').hidden=false};player.onclose=()=>{if(player.open)return;gsap.killTweensOf(player);player.style.removeProperty('transform');player.style.removeProperty('opacity');video.pause();video.removeAttribute('src');video.removeAttribute('poster');video.load();queue=[];sound.refresh();if(view==='atlas'){selectStar(idx);points.forEach(p=>p.el.classList.toggle('lit',!!p.film&&watched.has(identity(p.film))));resumeOrbit()}};
// 每轮先无重复抽完精选，再留一次全库探索机会。下一部沿用本轮片单。
$('#lucky').onclick=()=>{
 if(!bag.length){
  bag=(picks.length?picks:films).slice();
  for(let i=bag.length-1;i>0;i--){const k=Math.floor(Math.random()*(i+1));[bag[i],bag[k]]=[bag[k],bag[i]]}
  if(bag.length>1&&bag.at(-1)===prevPick)bag.unshift(bag.pop());
  const rest=films.filter(f=>!f.pick);
  if(picks.length&&rest.length)bag.unshift(rest[Math.floor(Math.random()*rest.length)]);
 }
 prevPick=bag.pop();const list=prevPick?.pick?picks:films;play(list,list.indexOf(prevPick));
};
addEventListener('keydown',e=>{if(e.ctrlKey||e.altKey||e.metaKey||player.open)return;if(e.target.matches('input,select')){if(e.key==='Escape')e.target.blur();return}
 if(inTransit){if(['Escape','Enter',' '].includes(e.key)){e.preventDefault();arrive()}return}
 if(e.key==='Escape'){if(body.classList.contains('surveying')){$('#survey').click();return}if(view==='atlas'&&focusDepth>0){resetView();return}if(!$('#observatory').hidden||!$('#coach').hidden){$('#observatory').hidden=$('#coach').hidden=true;$('#phase').setAttribute('aria-expanded','false');return}go(view==='limen'?'atlas':'home');return}
 if(view==='atlas'&&group.length){
  if(['ArrowRight','ArrowLeft'].includes(e.key)){e.preventDefault();selectStar(idx+(e.key==='ArrowRight'?1:-1),true);if(!body.classList.contains('surveying'))points[idx]?.el.focus({preventScroll:true})}
  else if(e.key==='Enter'&&(e.target===body||e.target.matches('nav [aria-current],.starNode[aria-pressed=true]'))){e.preventDefault();play(group,idx)}
 }
 if(view==='reel'){if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();rotate(e.key==='ArrowRight'?1:-1);$('.panel.current').focus({preventScroll:true})}else if(e.key==='Enter'&&(e.target===body||e.target.matches('nav [aria-current]'))){e.preventDefault();play(group,idx)}}});
// 飞行期间只开放跳过，抵达或跳过都复用同一套场景状态。
let inTransit='',journey,noticeTimer,lastDeparture=-Infinity;
// 两条首页路线共享冷却，其他舱室的初访动画仍由 shouldTravel 判断。
function canDepart(){
 const now=performance.now();
 return body.dataset.quality!=='0'&&now-lastChange>=800&&now-lastDeparture>=6000;
}
function depart(to){
 if(inTransit)return;lastDeparture=performance.now();inTransit=to;dispatchEvent(new Event('leaveHome'));body.classList.add('outbound');$('#transit').hidden=false;
 $('#course').textContent=to==='atlas'?'02   /   STELLAR ATLAS':'01   /   ORBITAL CINEMA';
 for(const el of $$('main,header'))el.inert=true;
 $('#skip').focus({preventScroll:true});sound.cue('jump');flight.warp(1.55);
 const path={amount:0};journey=gsap.timeline({onComplete:arrive});
 journey.to(path,{amount:1,duration:1.18,ease:'power1.inOut',onUpdate(){optics.travel=path.amount}},0)
 .to('#home,header,footer',{opacity:0,duration:.32},0)
 .fromTo('#iris',{opacity:0,scale:.04},{opacity:1,scale:1,duration:.85,ease:'power2.in'},.33);
}
function arrive(){
 if(!inTransit)return;const to=inTransit;inTransit='';journey.kill();optics.travel=0;
 for(const el of $$('main,header'))el.inert=false;
 $('#transit').hidden=true;body.classList.remove('outbound');gsap.set('#home,header,footer',{clearProps:'opacity'});
 go(to,true);window.itinerary?.entered();
 $('nav [aria-current]').focus({preventScroll:true});sound.cue('land');cooldown=performance.now()+420;
 sceneShift('home',to,false,true);
}
$('#skip').onclick=arrive;
function announce(text){clearTimeout(noticeTimer);$('#notice').textContent=text;noticeTimer=setTimeout(()=>$('#notice').textContent='',2100)}
const looks=['深空蓝','日冕金','极光绿'];let hue=0;
$('#spectrum').onclick=()=>{hue=(hue+1)%looks.length;body.dataset.color=hue;dispatchEvent(new Event('wave'));announce('光谱　/　'+looks[hue]);optics.flash();sound.cue('color')};
let scans=0;
// 悬停只保留面罩本身的光学响应，键盘与点击仍走同一导航。
$('#beacon').addEventListener('focus',()=>{if(motion&&$('#beacon').matches(':focus-visible'))optics.wake()});
$('.brand').addEventListener('click',()=>{if(++scans%3===0){$('#spectrum').click();announce('隐藏信号　/　'+looks[hue]);if(motion)flight.warp(1.55)}});
// 档案仅用两篇公开详情中已有的成片剧照，未人为模拟调色前后。
const studies=[['tianxia-emei','emei-forest','emei-hero','四人团队 · 米兰设计周三等奖。素材接不上原分镜时，我重新安排镜头顺序，补齐缺失的画面，再完成剪辑和调色。'],['shaonian-yingxiongmeng','shaonian-classroom','shaonian-city','教室日常与幻想场景交替出现。这部 59 秒的短片，从写剧本、画分镜、生成影像到剪辑成片，都由我独立完成。']];
const wipe=$('#wipe');wipe.oninput=()=>$('#frames').style.setProperty('--split',wipe.value+'%');
for(const [key,left,right,detail] of studies){
 const film=films.find(f=>f.detail===key);if(!film)continue;
 const btn=make('button','',film.title);$('#cases').append(btn);btn.onclick=()=>{
  for(const b of $$('#cases button'))b.setAttribute('aria-pressed',b===btn);
  $('#caseName').textContent=film.title;
  const box=$('#frames');box.dataset.status='正在载入剧照…';wipe.disabled=true;
  const pair=[left,right].map((file,i)=>{const img=new Image();img.alt=film.title+' · 成片剧照 '+(i+1);img.src='stills/'+file+'.webp';return img});
  $$('#frames img').forEach((old,i)=>old.replaceWith(pair[i]));
  Promise.all(pair.map(img=>img.decode())).then(()=>{if(pair[0].isConnected){delete box.dataset.status;wipe.disabled=false}},()=>{if(pair[0].isConnected)box.dataset.status='剧照未载入 · 点击片名重试'});
  $('#process').textContent=detail;wipe.value=50;wipe.oninput();$('#casePlay').onclick=()=>play(films,films.indexOf(film));
 };
}
addEventListener('labtab',()=>{if(view==='lab'&&body.dataset.lab==='film'&&!$('#cases [aria-pressed=true]'))$('#cases button')?.click()});
// 以实际开始播放为点亮条件。演示位与真片各自记账，禁止存储时只在本页保留。
const sky=$('#sky'),paths=$('#paths'),pen=paths.getContext('2d'),keyName='ytdx-stars-films';
let watched=new Set();try{watched=new Set(JSON.parse(localStorage.getItem(keyName)||'[]'))}catch{}
const identity=f=>films.includes(f)?f.video:'sample-'+all.indexOf(f);
video.addEventListener('playing',()=>{if(!queue[current])return;watched.add(identity(queue[current]));try{localStorage.setItem(keyName,JSON.stringify([...watched]))}catch{}});
let points=[],bands=[],angle=.4,tilt=.86,dragSky=null,sw=0,sh=0,span=0,orbitFrame=0,orbitTime=0,falling=false;
const skyPresses=new Set();
const skyHome={angle:.4,tilt:.86,zoom:1},axisX=Math.cos(.228),axisY=Math.sin(.228);
let panX=0,panY=0,centerX=0,centerY=0,skyBox,trackX,trackY;
const nearView=()=>body.classList.contains('surveying');
function starSize(){
 if(view!=='atlas')return;
 skyBox=sky.getBoundingClientRect();sw=sky.clientWidth;sh=sky.clientHeight;
 const d=Math.min(2,devicePixelRatio,1800/sw);
 const w=Math.round(sw*d),h=Math.round(sh*d);
 if(paths.width!==w||paths.height!==h){paths.width=w;paths.height=h;pen.setTransform(d,0,0,d,0,0);trackBands=null}
 plot();
}
function alignSky(){
 span=Math.min(sw*.963,sh*1.085)*magnify;
 panX=Math.max(-.28,Math.min(.28,panX));panY=Math.max(-.27,Math.min(.27,panY));
 centerX=sw*(.5+panX);centerY=sh*(.465+panY);
 const diameter=span*.67,c=$('#core');
 if(trackX!==centerX||trackY!==centerY||trackSpan!==span){
  c.style.left=centerX+'px';c.style.top=centerY+'px';c.style.width=diameter*.166+'px';
 }
 // 作品、吸积盘、尘埃、远景只从这一处取相机和旋转相位。
 const cx=(skyBox.left+centerX)/innerWidth,cy=(skyBox.top+centerY)/innerHeight;
 const w=diameter/innerWidth,h=diameter/innerHeight;
 optics.map=[cx-w/2,cy-h/2,w,h,tilt,angle,yaw];
 flight.map=[cx,cy,span/innerWidth,span/innerHeight,tilt,angle,yaw];
}
// 每轨在自己的局部平面公转；yaw 只转相机，近观时 angle 留给自转。
const planes=[{incline:.43,node:.28,drift:.46},{incline:-.27,node:1.48,drift:.12},{incline:-.12,node:.38,drift:-.19}];
let yaw=0,trackYaw,focusDepth=0,orbitClock=0;
const phaseOf=p=>p.a+angle+orbitClock*planes[p.band].drift;
const focal=1.48;
function project(r,a,band=bands.indexOf(r),pitch=tilt){
 const plane=planes[band],node=plane?.node||0,inc=plane?.incline||0;
 const u=r*Math.cos(a-node),v=r*Math.sin(a-node),rise=v*Math.sin(inc),flat=v*Math.cos(inc);
 const c=Math.cos(node+yaw),s=Math.sin(node+yaw),x=c*u-s*flat,along=s*u+c*flat;
 const y=along*Math.cos(pitch)-rise*Math.sin(pitch),z=along*Math.sin(pitch)+rise*Math.cos(pitch);
 const k=1/(1-z/focal);
 return [centerX+span*k*(axisX*x+axisY*y),centerY+span*k*(axisX*y-axisY*x),k,z];
}
// 轨迹与作品取同一投影，前后半圈分开上色；公转时复用路径。
function makeTrack(radius,band){
 const back=new Path2D(),front=new Path2D();let last=project(radius,0,band);
 for(let j=1;j<=144;j++){
  const next=project(radius,j*Math.PI/72,band),path=next[3]+last[3]>0?front:back;
  path.moveTo(last[0],last[1]);path.lineTo(next[0],next[1]);last=next;
 }
 return {back,front};
}
function drawTracks(){
 const colors=['#abdbff','#bdacff','#83eaff'];
 pen.save();pen.setLineDash([]);
 tracks.forEach(({back,front},i)=>{
  pen.strokeStyle=colors[i];pen.lineWidth=.88;pen.globalAlpha=.25;pen.stroke(back);
  pen.lineWidth=1.3;pen.globalAlpha=.69;pen.stroke(front);
 });
 // 暗核和吸积盘内侧遮住后方线条，前景星球仍可从上方经过。
 pen.globalCompositeOperation='destination-out';pen.globalAlpha=1;
 pen.beginPath();pen.arc(centerX,centerY,span*.061,0,Math.PI*2);pen.fill();pen.restore();
}
let visits=[],visitPoints,visitCount;
let tracks,trackTilt,trackSpan,trackBands;
function plot(){if(view!=='atlas'||!skyBox)return;alignSky();
 if(!motion)dispatchEvent(new Event('position3d'));
 pen.clearRect(0,0,sw,sh);
 if(trackBands!==bands||trackTilt!==tilt||trackYaw!==yaw||trackSpan!==span||trackX!==centerX||trackY!==centerY){
  trackX=centerX;trackY=centerY;trackBands=bands;trackTilt=tilt;trackSpan=span;trackYaw=yaw;
  tracks=bands.map(makeTrack);
 }
 drawTracks();
 const active=group.length?points[idx]:null;
 for(const p of points){
  const [x,y,k,z]=project(p.radius,phaseOf(p),p.band);
  const dist=Math.hypot(x-centerX,y-centerY)/span,behind=z<0&&dist<.061;
  p.x=x;p.y=y;p.depth=z;p.k=k*(1+.39*z)*(p.film&&isCore(p.film)?1.13:1);p.shade=(.92+.47*z)*(1-(p===active?0:.35*focusDepth));
  p.el.style.transform='translate3d('+x+'px,'+y+'px,0) translate(-50%,-50%) scale('+p.k+')';
  const layer=p===active&&focusDepth>.5&&z>0?95:Math.round(52+70*z);
  if(p.z!==layer){p.z=layer;p.el.style.zIndex=layer}
  if(p.hidden!==behind){p.hidden=behind;p.el.classList.toggle('eclipsed',behind)}
  const brightness=Math.min(1,p.shade+(p===active?.25:0)).toFixed(2);
  if(p.opacity!==brightness){p.opacity=brightness;p.el.style.setProperty('--distance',brightness)}
 }
 if(active&&!active.hidden){
  const alpha=phaseOf(active);
  pen.save();pen.setLineDash([]);pen.lineWidth=2;pen.strokeStyle='#b2faff';
  let last=active;
  for(let j=1;j<=14;j++){
   const [x,y]=project(active.radius,alpha-j*.025,active.band);
   pen.globalAlpha=(15-j)*.055;pen.beginPath();pen.moveTo(last.x,last.y);pen.lineTo(x,y);pen.stroke();last={x,y};
  }
  pen.restore();
 }
 // 只有换筛选或新片起播才需要重建连线顺序。每个星点只投影一次。
 if(visitPoints!==points||visitCount!==watched.size){
  const byId=new Map();for(const p of points)if(p.film)byId.set(identity(p.film),p);
  visits=Array.from(watched,id=>byId.get(id)).filter(Boolean);visitPoints=points;visitCount=watched.size;
 }
 if(visits.length>1){pen.beginPath();for(const p of visits)pen.lineTo(p.x,p.y);pen.setLineDash([4,4]);pen.strokeStyle='#ffd98a';pen.lineWidth=1.5;pen.stroke()}
}
// 只有按住星图或镜头动画接管时才让出角度。松手后从第一帧起巡航，不补算暂停时间。
function orbit(now){
 orbitFrame=0;if(view!=='atlas'||player.open||document.hidden||!motion){orbitTime=0;return}
 const near=nearView();
 if(skyPresses.size||glide||falling||(near&&!velocity))orbitTime=0;
 else if(!orbitTime||now-orbitTime>=Math.max(velocity?0:31,novaInterval(now))){
  const dt=orbitTime?Math.min(64,now-orbitTime):Math.min(16,now);
  orbitTime=now;
  const decay=Math.exp(-dt/158);
  const inertia=velocity*158*(1-decay);
  if(near)angle+=inertia;else{angle+=.000075*dt;orbitClock+=.000075*dt;if(velocity)yaw+=inertia}
  velocity*=decay;if(Math.abs(velocity)<.000002)velocity=0;
  plot();
 }
 orbitFrame=novaSchedule(orbit);
}
function resumeOrbit(){if(!orbitFrame&&view==='atlas')orbitFrame=novaSchedule(orbit)}
let starPulses=[],lastStar=-Infinity;
function selectStar(i,audible=false){
 if(!group.length)return;if(audible)stopDrift();const target=(i+group.length)%group.length;
 if(audible&&idx===target){focusStar(idx);return}
 for(const pulse of starPulses)pulse.cancel();starPulses=[];idx=target;const f=group[idx];
 points.forEach((p,j)=>{if(p.film)p.el.setAttribute('aria-pressed',j===idx)});
 $('#pick').textContent=f.title;$('#sector').classList.toggle('award',!!f.note?.includes('三等奖'));$('#desc').textContent=[frameLabel(f),f.duration,f.type].join(' · ');
 $('#lensPlay img').src=poster(f);$('#lensPlay').classList.toggle('portrait',!!f.vertical);
 $('#sector').textContent=(f.note?.includes('三等奖')?'✧ ':'')+'STAR  /  '+pad(all.indexOf(f)+1);$('#west').disabled=$('#east').disabled=group.length<2;
 if(audible){
  const now=performance.now(),steady=now-lastStar>330,p=points[idx];lastStar=now;
  if(steady&&motion){
   starPulses.push($('#lensPlay img').animate([{scale:'1.06',opacity:.84},{scale:'1',opacity:1}],{duration:245,easing:'ease-out'}));
   if(!nearView())starPulses.push(p.el.querySelector('b').animate([{scale:'1.14'},{scale:'1'}],{duration:285,easing:'ease-out'}));
  }
  if(steady)sound.cue('star',films.indexOf(f),nearView()?0:p.el.getBoundingClientRect().x/innerWidth*1.6-.8);
  focusStar(idx);
 }
 $('#seen').textContent='已看 '+group.filter(g=>watched.has(identity(g))).length+' / '+group.length;plot();
}
// 空位仅属于星图，不生成虚构的影片、封面、播放地址或观看记录。
function refreshAtlas(){
 stopDrift();focusDepth=0;
 const slots=films.map((film,i)=>({film,id:i+1}));
 // 预留位不指定画幅，仅在全部视图出现；筛选只统计真实作品。
 for(let j=slots.length;j<filmCapacity;j++)slots.push({id:j+1});
 const visible=slots.filter(s=>s.film?by(s.film,filter):filter==='all'),n=visible.length;
 const layer=[Math.round(n*.22),Math.round(n*.33)];layer.push(n-layer[0]-layer[1]);
 bands=[.195,.31,.43];points=[];$('#stars').replaceChildren();sky.classList.add('dense');sky.classList.toggle('crowded',group.length>15);
 // 将前几部实际作品分散在不同轨道，编号和可播放次序仍与真实片单一致。
 const places=layer.flatMap((num,b)=>Array.from({length:num},(_,j)=>({band:b,radius:bands[b],a:j*Math.PI*2/num+b*.71})));
 let step=Math.round(n*.42);const gcd=(a,b)=>b?gcd(b,a%b):a;while(gcd(step,n)!==1)step++;
 visible.forEach(({film,id},i)=>{
  const el=make('button','starNode'),label=pad(id);
  el.append(make('b','',label));el.disabled=!film;
  if(film){
   el.classList.toggle('award',film.note?.includes('三等奖')||false);el.classList.toggle('flagship',isCore(film));el.title=film.title;el.setAttribute('aria-label','星点 '+label+' '+film.title);el.classList.toggle('lit',watched.has(identity(film)));
   window.paintProgress?.(el,film);el.append(make('span','',film.title));el.onclick=()=>{selectStar(i,true)};
  }else el.setAttribute('aria-label','星点 '+label+' 暂无作品');
  $('#stars').append(el);points.push({el,film,...places[(i*step)%n]});
 });
 $('#guide').textContent=group.length+' 部作品　/　'+n+' 星位　·　左右环视　上下倾斜　双击空白复位';
 $('#inspect').hidden=!group.length;starSize();selectStar(idx);resumeOrbit();
}
$('#west').onclick=()=>selectStar(idx-1,true);$('#east').onclick=()=>selectStar(idx+1,true);
$('#launch').onclick=$('#lensPlay').onclick=()=>play(group,idx);
let suppress=false,velocity=0,lastDrag=0,focusTimer,glide;
const deltaArc=a=>Math.atan2(Math.sin(a),Math.cos(a));
function stopDrift(){clearTimeout(focusTimer);glide?.kill();glide=null;velocity=0}
function glideSky(a,t=tilt,z=magnify,x=panX,y=panY,az=yaw,focus=0){
 stopDrift();const o={a:angle,t:tilt,z:magnify,x:panX,y:panY,az:yaw,f:focusDepth};
 const update=()=>{angle=o.a;tilt=o.t;magnify=o.z;panX=o.x;panY=o.y;yaw=o.az;focusDepth=o.f;$('#resetSky').textContent=Math.round(magnify*100)+'%';plot()};
 const end={a:angle+deltaArc(a-angle),t,z,x,y,az:yaw+deltaArc(az-yaw),f:focus};
 if(!motion){Object.assign(o,end);update();return}
 glide=gsap.to(o,{...end,duration:.86,ease:'power3.inOut',onUpdate:update,onComplete:()=>{glide=null;orbitTime=0}});
}
function focusStar(i){
 if(nearView()||!motion||!points[i])return;
 // 先给双击放映留出时间，再把目标转到朝向镜头的一侧。
 focusTimer=setTimeout(()=>{
  if(view!=='atlas'||idx!==i||player.open||nearView())return;
  const p=points[i],offset=phaseOf(p)-angle,target=(p.band===0?.98:1.28)-yaw-offset;
  const scale=sw<560?1.06:1.11,t=.96;
  const [x,y]=project(p.radius,offset+target,p.band,t);
  const fit=(v,bound,limit)=>Math.min(limit,Math.max(-limit,bound-v));
  const dx=(x-centerX)*scale/magnify/sw,dy=(y-centerY)*scale/magnify/sh;
  glideSky(target,t,scale,fit(dx,.12,sw<560?.008:.055),fit(dy,.23,.052),yaw,1);
 },310);
}
function resetView(){if(!nearView())glideSky(skyHome.angle,skyHome.tilt,skyHome.zoom,0,0,0)}
function zoomAt(z,x=centerX,y=centerY,dx=0,dy=0){
 stopDrift();focusDepth=0;const next=Math.max(.7,Math.min(1.46,z)),k=next/magnify;
 panX+=(dx+(1-k)*(x-centerX))/sw;panY+=(dy+(1-k)*(y-centerY))/sh;
 magnify=next;$('#resetSky').textContent=Math.round(next*100)+'%';plot();dispatchEvent(new Event('position3d'));
}
function clearSkyInput(){stopDrift();dragSky=null;skyPresses.clear();orbitTime=0}
for(const ev of ['room','motionchange','before-show','blur'])addEventListener(ev,clearSkyInput);
document.addEventListener('visibilitychange',()=>{if(document.hidden)clearSkyInput()});
sky.addEventListener('pointerdown',e=>{
 if(e.button!==0)return;
 stopDrift();skyPresses.add(e.pointerId);orbitTime=0;
},true);
sky.onpointerdown=e=>{
 if(e.button!==0||!e.isPrimary)return;suppress=false;if(e.target.closest('#core'))return;
 const r=sky.getBoundingClientRect();
 dragSky={id:e.pointerId,x:e.clientX,y:e.clientY,r,a:angle,t:tilt,az:yaw,kind:nearView()?'planet':'orbit'};lastDrag=performance.now();
};
sky.onpointermove=e=>{
 const g=dragSky;if(!g||g.id!==e.pointerId)return;
 const dx=e.clientX-g.x,dy=e.clientY-g.y;if(Math.hypot(dx,dy)<6&&!suppress)return;
 if(!suppress){sky.setPointerCapture(e.pointerId);$('.hoverFilm').hidden=true}
 suppress=true;sound.drag(e);const now=performance.now(),planet=g.kind==='planet';
 const next=(planet?g.a:g.az)+dx/span*4.25;
 velocity=Math.max(-.004,Math.min(.004,(next-(planet?angle:yaw))/Math.max(10,now-lastDrag)));lastDrag=now;
 if(planet)angle=next;else{yaw=next;focusDepth=0}
 tilt=Math.max(.24,Math.min(planet?1.12:1.36,g.t+dy/span*1.42));plot();
};
function releaseSky(e){
 if(!skyPresses.delete(e.pointerId))return;
 if(e.pointerId===dragSky?.id){
  if(e.type==='pointercancel'||!suppress||performance.now()-lastDrag>=95||!motion)velocity=0;
  dragSky=null;
 }
 orbitTime=0;
}
for(const ev of ['pointerup','pointercancel'])window.addEventListener(ev,releaseSky,true);
sky.addEventListener('click',e=>{if(suppress&&e.detail)e.stopPropagation();suppress=false},true);
sky.addEventListener('dblclick',e=>{if(!e.target.closest('button')&&!suppress)resetView()});
window.addEventListener('resize',starSize);document.addEventListener('visibilitychange',resumeOrbit);$('#motion').addEventListener('click',resumeOrbit);
// 兼容旧作品详页和已分享的书签。
function openRoute(){
 const hash=location.hash.slice(1);
 if(inTransit)arrive();
 const target=hash==='films'?'index':hash==='tools'?'bio':hash;
 if(player.open)player.close();
 go(['index','bio','reel','atlas','matrix','lab','limen'].includes(target)?target:'home',true);
 if(hash==='tools')requestAnimationFrame(()=>{if(view==='bio')$('#tools').scrollIntoView({block:'center'})});
}
openRoute();
if(motion&&view==='home'){
 const tl=gsap.timeline();tl.fromTo('#orbit',{opacity:.15},{opacity:1,duration:.68}).from('.intro>*',{opacity:0,x:-40,stagger:.085,duration:.52,clearProps:'opacity,transform'},.08).from('.quick',{opacity:0,y:43,rotateX:-45,stagger:.07,duration:.45,clearProps:'all'},.24);
 const w=$('.word');const key='YTDX';let prog={v:0};tl.to(prog,{v:4,duration:.63,ease:'none',onUpdate(){w.textContent=Array.from(key,(a,i)=>i<prog.v?a:'ZXVYTAH'[Math.floor(Math.random()*7)]).join('')},onComplete(){w.textContent=key}},.1)
}
