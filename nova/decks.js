'use strict';
// Facets only affect the index and its playback queue.
window.novaIndex=(()=>{
 const shelf=$('#index'),files=$('#files'),kind=$('#kind'),duty=$('#duty'),duration=$('#spanPick');
 const seconds=f=>f.duration.split(':').reduce((t,s)=>60*t+Number(s),0);
 const roles={'独立创作':/独立/,'团队协作':/团队|协作/,'剪辑':/剪辑/,'调色':/调色/};
 for(const name of new Set(all.map(f=>f.type).filter(Boolean)))kind.add(new Option(name,name));
 for(const [name,re] of Object.entries(roles))if(all.some(f=>re.test([f.credit,f.note].join(' '))))duty.add(new Option(name,name));
 const tabs=$$('.collections button');let collection='all';
 function choose(key){
  collection=key;
  for(const b of tabs)b.setAttribute('aria-pressed',b.dataset.set===key);
 }
 for(const b of tabs)b.onclick=()=>{choose(b.dataset.set);arrange()};
 function match(f){
  if(collection==='picks'&&!f.pick||collection==='practice'&&f.type!=='剪辑练习')return false;
  const s=seconds(f);
  return (!kind.value||kind.value===f.type)&&(!duty.value||roles[duty.value].test([f.credit,f.note].join(' ')))&&
   (!duration.value||duration.value===(s<60?'short':s<180?'mid':'long'));
 }
 function paint(items){
  const t=items.reduce((a,f)=>a+seconds(f),0),v=items.filter(f=>f.vertical).length,s=items.filter(f=>f.square).length;
  $('#totalLine').textContent=items.length+' / '+all.length+' 部　·　横屏 '+(items.length-v-s)+'　竖屏 '+v+(s?'　方形 '+s:'')+'　·　总时长 '+Math.floor(t/60)+':'+pad(t%60);
  files.classList.toggle('compact',items.length<=6);
  for(const card of files.children){const f=card.novaFilm;
   card.querySelector('.caption').append(make('small','', [f.type,f.credit==='剪辑'&&f.type==='剪辑练习'?'':f.credit].filter(Boolean).join(' · ')));
  }
 }
 function format(mode){shelf.dataset.format=mode==='list'?'list':'grid';for(const b of $$('.formats button'))b.setAttribute('aria-pressed',b.dataset.format===shelf.dataset.format)}
 for(const b of $$('.formats button'))b.onclick=()=>format(b.dataset.format);
 for(const el of [kind,duty,duration])el.onchange=arrange;
 $('#clearAll').onclick=()=>{$('#query').value='';filter='all';restore();arrange()};
 function snapshot(){return [kind.value,duty.value,duration.value,shelf.dataset.format,collection]}
 function restore([type='',role='',time='',mode=shelf.dataset.format,set='all']=[]){choose(set);kind.value=type;duty.value=role;duration.value=time;format(mode)}
 format('grid');return {match,paint,snapshot,restore};
})();
if(view==='index')arrange();
(()=>{
 const card=$('.identity');card.onpointermove=e=>{if(!motion||e.pointerType!=='mouse')return;const box=card.getBoundingClientRect();card.style.setProperty('--glint',100-(e.clientX-box.left)/box.width*100+'%')};
})();
// Stereo peak and logarithmic spectrum, capped at 20 Hz and disabled outside this panel.
(()=>{
 const deck=$('#mixer'),rack=$('.bands'),dials=$$('.mixDials span'),peaks=new Float32Array(2),bins=new Uint8Array(512);
 const bars=Array.from({length:36},()=>{const b=make('i','');rack.append(b);return b});
 let timer;
 function draw(){
  const rate=sound.inspectMix?.(bins,peaks);if(!rate)return;
  const edge=i=>Math.min(bins.length,Math.round(60*Math.pow(16000/60,i/bars.length)*1024/rate));
  bars.forEach((b,i)=>{let v=0;const a=edge(i),end=Math.max(a+1,edge(i+1));for(let k=a;k<end;k++)v=Math.max(v,bins[k]||0);b.style.transform='scaleY('+Math.max(.025,v/255)+')'});
  dials.forEach((d,i)=>d.style.setProperty('--peak',Math.max(0,Math.min(100,100+40*Math.log10(peaks[i]||1e-6)))+'%'));
 }
 function sync(){
  const run=view==='lab'&&!deck.hidden&&!document.hidden&&!player.open&&motion&&body.dataset.quality!=='0'&&$('#audio').getAttribute('aria-pressed')==='true'&&sound.inspectMix;
  if(run&&!timer){timer=setInterval(draw,50);return}
  if(!run&&timer){clearInterval(timer);timer=null;sound.releaseMix?.();bars.forEach(b=>b.style.transform='');dials.forEach(d=>d.style.removeProperty('--peak'))}
 }
 const change=new MutationObserver(sync);
 for(const [el,attr] of [[$('#audio'),'aria-pressed'],[player,'open'],[body,'data-quality']])change.observe(el,{attributes:true,attributeFilter:[attr]});
 for(const ev of ['labtab','motionchange','room','pageshow'])addEventListener(ev,sync);
 document.addEventListener('visibilitychange',sync);sync();
})();
// Trace only the latest eight strikes. Playback and touch share the same visual path.
(()=>{
 const room=$('#limen'),veil=make('div','aurora');veil.setAttribute('aria-hidden','true');room.prepend(veil);
 const colors=['#55e7ff','#7ba8ff','#b48bff','#ec92ff','#ff96aa','#ffb762','#ffe88a','#78fcd9'];
 let timer;
 function reset(){clearTimeout(timer);veil.replaceChildren();room.classList.remove('resonating')}
 window.novaEcho=i=>{
  if(view!=='limen'||player.open||document.hidden||!motion||body.dataset.quality==='0')return;
  const prev=veil.lastElementChild,dot=make('i',''),x=7+12*i,y=[62,38,56,22,42,31,55,26][i];
  dot.style.left=x+'%';dot.style.top=y+'%';dot.style.color=colors[i];dot.dataset.note=i;
  if(prev&&Number(prev.dataset.note)!==i){
   const dx=(parseFloat(prev.style.left)-x)*veil.clientWidth/100,dy=(parseFloat(prev.style.top)-y)*veil.clientHeight/100;
   const line=make('b','');line.style.width=Math.hypot(dx,dy)+'px';line.style.transform='rotate('+Math.atan2(dy,dx)+'rad)';dot.append(line);
  }
  veil.append(dot);if(veil.childElementCount>8){veil.firstChild.remove();veil.firstChild.replaceChildren()}
  clearTimeout(timer);timer=setTimeout(reset,3500);
 };
 for(const name of ['room','motionchange','before-show','resize'])addEventListener(name,reset);
 document.addEventListener('visibilitychange',reset);$('#echoReset').addEventListener('click',reset);$('#echoStart').addEventListener('click',reset,true);
})();
