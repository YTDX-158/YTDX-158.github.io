'use strict';
// YA–01 · H6. Y-up view above the original Z-up rig. Wings stay in body space.
function buildGuide(T,robot,wake){
 const unit=$('#unit'),bot=$('#guideBot'),panel=$('#expressions');
 const node=parent=>{const g=new T.Group();parent.add(g);return g};
 const rig=node(robot),hull=node(rig),parts=new Map(),wings=[node(hull),node(hull)];
 rig.rotation.x=-Math.PI/2;
 const offset={10:[0,81,24],11:[0,-94,0],12:[0,0,82],20:[0,0,-67],21:[0,0,0],22:[0,-40,21],23:[0,27,26],24:[0,0,-112],25:[0,53,-12],26:[0,0,-148],31:[-85,0,0],32:[85,0,0],41:[-94,0,-28],42:[94,0,-28]};
 for(const [key,delta] of Object.entries(offset)){
  const id=+key,g=node(id>=41?wings[id-41]:hull);g.name='YA-'+id;
  parts.set(id,{g,delta:new T.Vector3(...delta),internal:id>=20&&id<=25});
 }
 const colors=[0xf2f8ff,0x0b1421,0x263344,0x9aaec9,0xff650f,0x48e6ff,0xffb450,0xbdffff,0x193a67,0x040921,0xf9ab4b,0xb96e3e,0x364962].map(c=>new T.Color(c));
 const materials=[new T.MeshStandardMaterial({vertexColors:true,metalness:.27,roughness:.34}),new T.MeshBasicMaterial({vertexColors:true}),new T.MeshStandardMaterial({vertexColors:true,metalness:.52,roughness:.185,envMapIntensity:1.05})];
 const eyeMat=new T.MeshBasicMaterial({color:0xc4ffff,side:T.DoubleSide});
 let lastEye=-1,settled=false,lastSpread=-1,lastWire=false;
 const eyes=[],gaze=node(parts.get(11).g);let track,shapes,ready=false,internal=null,wire=false;
 async function load(name){
  const r=await fetch('nova/ya-'+name+'.bin?v=35');if(!r.ok)throw Error('YA '+name);
  return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
 }
 function unpack(bytes){
  const result=[];
  const data=new DataView(bytes),n=data.getUint32(0,true),layout=JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,4,n)));
  let at=n+4;
  for(const [id,kind,count,len] of layout){
   const pos=new Float32Array(count*3),normal=new Int8Array(count*3),color=new Float32Array(count*3),index=new Uint16Array(len);
   for(let i=0;i<count;i++,at+=10){
    for(let k=0;k<3;k++){pos[3*i+k]=data.getInt16(at+2*k,true)/100;normal[3*i+k]=data.getInt8(at+6+k)}
    colors[data.getUint8(at+9)].toArray(color,3*i);
   }
   for(let i=0;i<len;i++,at+=2)index[i]=data.getUint16(at,true);
   const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(pos,3));geo.setAttribute('normal',new T.BufferAttribute(normal,3,true));geo.setAttribute('color',new T.BufferAttribute(color,3));geo.setIndex(new T.BufferAttribute(index,1));
   result.push([parts.get(id).g,new T.Mesh(geo,materials[kind])]);
  }
  return result;
 }
 function core(){
  if(internal)return;
  internal=load('core').then(bytes=>{
   for(const [g,m] of unpack(bytes))g.add(m);
   unit.dataset.core='ready';lastSpread=-1;wake();
  }).catch(()=>{
   internal=null;unit.dataset.core='missing';
   if(view==='lab')announce('内部组件未载入，仍可查看外壳');wake();
  });
 }
 let anim='',elapsed=0,first=true,spread=0,peek=false,labMode=false,choice='idle',nearAt=-10,over=false;
 const clips={idle:[80,90,0],wake:[48,85,0],curious:[93,142,1],happy:[149,204,2],shy:[211,266,4],cross:[270,328,6],sleep:[351,401,7],held:[64,72,0]};
 const poses={idle:84,wake:68,curious:125,happy:167,shy:253,cross:300,sleep:401,held:68};
 const blinks=[[24,27,30],[94,97,101],[149,154,160],[309,313,316]];

 function face(f){
  if(f>=362)return 8;
  if(f>=283&&f<=328)return f>=312&&f<=314?1:7;
  if(f>=220&&f<=266)return f<244?1:6;
  if(f>=160&&f<=204)return 5;
  if(f>=110&&f<=142)return 4;
  if(f>=65&&f<=78)return 3;
  if(f>=51&&f<=63)return 2;
  for(const [a,b,c] of blinks)if(f>=a&&f<c)return 1;
  return 0;
 }
 const q=robot.quaternion.clone(),r=robot.quaternion.clone(),pos=new T.Vector3(),tmp=new T.Vector3();
 function transform(o,i,a,b,u,blend){
  pos.fromArray(a,i).lerp(tmp.fromArray(b,i),u).multiplyScalar(.01);
  if(!i)pos.z=Math.max(-34,pos.z-178);
  q.fromArray(a,i+3).normalize().slerp(r.fromArray(b,i+3).normalize(),u);
  o.position.lerp(pos,blend);o.quaternion.slerp(q,blend);
 }
 function reset(){choice='idle';elapsed=0;anim='';panel.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed','false'));wake()}
 for(const [key,title] of Object.entries({wake:'发现',curious:'疑惑',happy:'开心',shy:'偷看',cross:'生气',sleep:'休眠'})){
  const b=make('button','',title);b.type='button';b.setAttribute('aria-pressed','false');panel.append(b);
  b.onclick=()=>{if(!ready)return;reset();choice=key;b.setAttribute('aria-pressed','true');sound.cue('robot',clips[key][2]);wake()};
 }
 function mode(ship){panel.hidden=ship;reset()}
 bot.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')over=true});
 bot.addEventListener('pointerleave',()=>over=false);
 addEventListener('room',()=>{if(view==='limen')peek=true;over=false;reset()});
 addEventListener('labtab',reset);
 addEventListener('ya-secret',()=>{peek=true;wake()});
 bot.addEventListener('click',()=>{peek=false;anim='';wake()});
 // 仅在向导真正显示时加载；旧网格保留到新档可用，切页中途完成的请求只填缓存。
 const variants=new Map(),failed=new Set(),moving=[hull,...wings];
 let active='',wanted='',animation=null;
 function initEyes(bytes){
  const [frames,indices,targets]=JSON.parse(new TextDecoder().decode(bytes));track=frames;shapes=targets;
  for(let i=0;i<2;i++){
   const g=new T.BufferGeometry(),attr=new T.BufferAttribute(Float32Array.from(targets[0][i],x=>x/100),3);
   g.setAttribute('position',attr);g.setIndex(indices[i]);const eye=new T.Mesh(g,eyeMat);eye.frustumCulled=false;gaze.add(eye);eyes.push(attr);
  }
 }
 function select(name){
  wanted=name;
  if(active===name)return;
  if(failed.has(name)){
   if(!active)rig.visible=false;
   return;
  }
  animation??=load('motion').then(initEyes);
  if(!variants.has(name)){
   variants.set(name,null);
   Promise.all([load(name).then(unpack),animation]).then(([rows])=>{
    variants.set(name,rows);wake();
   }).catch(()=>{
    failed.add(name);
    if(!active&&wanted===name){rig.visible=false;body.classList.add('yaFlat')}
    else if(wanted===name)announce('精细模型未载入，保留当前视图');
    wake();
   });
  }
  const next=variants.get(name);if(!next)return;
  if(active)for(const [g,m] of variants.get(active))g.remove(m);
  for(const [g,m] of next)g.add(m);
  lastSpread=-1;active=name;rig.visible=true;body.classList.remove('yaFlat');unit.dataset.lod=name;ready=true;body.classList.add('yaReady');
 }
 return {mode,reset,
  retry(){if(unit.dataset.core==='missing')delete unit.dataset.core},
  expansion(request){
   if(request&&active==='lab'&&!internal&&unit.dataset.core!=='missing')core();
   return active==='lab'&&unit.dataset.core==='ready'?request:0;
  },
  wire(on){wire=on;for(const m of [...materials,eyeMat])m.wireframe=on},
  update({lab,dt,time,open,dx,dy}){
   select(lab?'lab':(innerWidth<=700||body.dataset.quality==='0')?'mini':'guide');
   if(!ready)return;
   const changed=labMode!==lab;labMode=lab;
   if(lab&&active==='lab'&&wire&&internal===null&&unit.dataset.core!=='missing')core();
   const mood=bot.dataset.mood||'idle',attention=bot.dataset.interest;
   if(!lab&&first){first=false;nearAt=motion?time:-10;anim='wake';elapsed=0}
   if(!lab&&peek&&motion){peek=false;nearAt=-10;anim='shy';elapsed=0;sound.cue('robot',5)}
   let key=lab?choice:!motion?'idle':mood!=='idle'?mood:anim==='shy'&&elapsed<2.32?'shy':time-nearAt<1.54||attention==='return'?'wake':over||attention==='film'?'curious':'idle';
   if(!clips[key])key='idle';
   if(key!==anim||changed){anim=key;elapsed=0}
   elapsed+=dt;const [start,end]=clips[key];
   const rate=lab?1:key==='happy'?1.5:key==='cross'?1.55:key==='wake'?1.3:1;
   const frame=!motion?poses[key]:key==='idle'?84:Math.min(end,start+elapsed*24*rate);
   const a=Math.floor(frame)-1,blend=(!motion||changed||!unit.dataset.pose)?1:1-Math.exp(-dt*(elapsed<.16?17:36));
   if(!motion||changed||elapsed<.6||(key!=='idle'&&elapsed<(end-start)/24/rate+.6))for(let i=0;i<3;i++)transform(moving[i],i*7,track[a],track[a+1],frame-a-1,blend);
   if(unit.dataset.pose!==key)unit.dataset.pose=key;
   if(!lab&&bot.dataset.pose!==key)bot.dataset.pose=key;
   const blink=motion&&key==='idle'&&time%4.6<.115;
   const shape=blink?1:face(frame),focus=!lab&&key==='idle'&&motion;
   if(shape!==lastEye||!settled){
    lastEye=shape;settled=true;
    for(let i=0;i<2;i++){
    const attr=eyes[i],points=attr.array,target=shapes[shape][i];let dirty=false;
    for(let k=0;k<points.length;k++){
     const value=target[k]/100,delta=value-points[k];if(Math.abs(delta)>.001){points[k]+=delta*(blink?1:blend);dirty=true}
    }
    if(dirty){attr.needsUpdate=true;settled=false}
    }
   }
   gaze.rotation.z+=((focus?dx*.072:0)-gaze.rotation.z)*blend;
   gaze.rotation.x+=((focus?dy*.045:0)-gaze.rotation.x)*blend;
   eyeMat.color.setHex(shape===8?0x689db3:0xc4ffff);
   spread=lab&&active==='lab'&&unit.dataset.core==='ready'?open:0;
   if(spread===lastSpread&&wire===lastWire&&!changed)return;
   lastSpread=spread;lastWire=wire;
   for(const {g,delta,internal} of parts.values()){
    g.visible=!internal||(active==='lab'&&lab&&(spread>.001||wire));g.position.copy(delta).multiplyScalar(spread);
   }
  }};
}
