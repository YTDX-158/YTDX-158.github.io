// 单个透明三维视口：向导、舰艇、星图和实验室共用模型与资源。
function mountModels(){
 const T=window.THREE,canvas=$('#models'),bot=$('#guideBot'),unit=$('#unit'),shipHit=$('#skiff');
 let renderer;
 try{renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'})}catch{body.classList.add('flat');return}
 const scene=new T.Scene(),cam=new T.OrthographicCamera(0,1,1,0,.1,3000);cam.position.set(0,0,1500);
 const group3=parent=>{const obj=new T.Group();parent.add(obj);return obj},robot=group3(scene),ship=group3(scene),orbs=group3(scene);
 const coat=(color,metalness=.42,roughness=.26)=>new T.MeshStandardMaterial({color,metalness,roughness}),glow=color=>new T.MeshBasicMaterial({color});
 const shell=coat(0xe9f7ff,.32),alloy=coat(0x556789,.65),carbon=coat(0x090e26,.52),tangerine=coat(0xff6422,.2),screen=coat(0x061225,.25,.16),neon=glow(0x70faff),gold=glow(0xffb548);
 const mesh=(parent,geo,mat,x,y,z)=>{const m=new T.Mesh(geo,mat);m.position.set(x,y,z);parent.add(m);return m};
 const ballGeo=new T.SphereGeometry(1,40,24),boxGeo=new T.BoxGeometry(),ball=(g,m,x,y,z,w,h,d)=>{let a=mesh(g,ballGeo,m,x,y,z);a.scale.set(w,h,d);return a},block=(g,m,x,y,z,w,h,d)=>{let a=mesh(g,boxGeo,m,x,y,z);a.scale.set(w,h,d);return a},halo=(g,m,x,y,z,r,t)=>mesh(g,new T.TorusGeometry(r,t,10,64),m,x,y,z);
 scene.add(new T.HemisphereLight(0xf2f7ff,0x384577,1.65));
 for(const [c,x,y,z,i] of [[0xffffff,-4,6,5,3.2],[0x62eaff,5,1,-2,5],[0xff843d,-3,0,-3,6]]){let l=new T.DirectionalLight(c,i);l.position.set(x,y,z);scene.add(l)}
 const parts=[];
 function piece(x,y,z){const p=group3(robot);parts.push({p,shift:new T.Vector3(x,y,z)});return p}
 const hull=piece(0,0,0),glass=piece(0,0,1.1),base=piece(0,-.66,0),antenna=piece(0,.53,0);
 ball(hull,shell,0,0,0,.91,.73,.71);ball(glass,alloy,0,-.01,.33,.862,.617,.54);ball(glass,neon,0,-.012,.387,.823,.579,.511);ball(glass,screen,0,-.015,.427,.817,.564,.5);
 const eyes=[];
 for(const s of [-1,1]){
  const ear=piece(.72*s,0,0);ball(ear,carbon,.883*s,0,0,.23,.53,.48);ball(ear,tangerine,.99*s,0,0,.22,.48,.46);
  halo(ear,neon,s*1.15,0,0,.242,.026).rotation.y=Math.PI/2;
  const fin=block(ear,shell,1.09*s,.42,-.15,.15,.66,.23);fin.rotation.z=-s*.45;
  block(ear,tangerine,1.225*s,.706,-.15,.153,.11,.235).rotation.z=-s*.45;
  eyes.push(ball(glass,neon,s*.278,.015,.908,.087,.198,.044));
  for(let i=0;i<3;i++)block(ear,carbon,s*(.97+i*.038),-.17,.425,.018,.114,.034).rotation.z=-.34;
  block(base,tangerine,s*.095,-.656,.537,.06,.26,.07).rotation.z=-s*.79;
  const wing=piece(s*1.13,-.34,0);ball(wing,shell,1.185*s,-.49,.14,.166,.35,.182).rotation.z=s*.64;
  ball(wing,neon,1.326*s,-.721,.14,.08,.094,.098);
 }
 block(base,tangerine,0,-.816,.507,.063,.185,.063);ball(base,alloy,0,-.614,0,.546,.263,.505);halo(base,neon,0,-.804,0,.31,.039).rotation.x=1.57;
 block(antenna,carbon,0,.82,-.12,.042,.27,.048);ball(antenna,gold,0,1,-.12,.096,.096,.096);
 const ring=halo(antenna,tangerine,0,.82,-.12,.56,.024);ring.rotation.x=1.37;
 const vessel=buildCruiser(T,ship);vessel.pose(0,.38);
 let inspectShip=false,shipOpen=0;
 const squad=Array.from({length:4},()=>{const craft=ship.clone();scene.add(craft);craft.visible=false;return craft});
 let fleetStart=-99;
 addEventListener('fleetEnd',()=>{fleetStart=-99;wake()});
 addEventListener('convoy',()=>{fleetStart=clock3;wake()});
 const wire=$('#wire'),explode=$('#explode');let separation=0,turn=.2,nod=.09,grip,follow=0,ptx=0,pty=0,blink=0,clock3=0,raf=0,prev=0,dirty=true;
 const pressed=(el,v)=>el.setAttribute('aria-pressed',String(v));
 function lines(on){vessel.metal.wireframe=on;robot.traverse(o=>{if(o.isMesh)o.material.wireframe=on});pressed(wire,on)}
 function split(on){separation=+on;pressed(explode,on);sound.cue(on?'unseal':'seal');wake()}
 wire.onclick=()=>{lines(!shell.wireframe);sound.cue('scan',-.23);wake()};explode.onclick=()=>split(!separation);$('#spin').onclick=()=>{turn=inspectShip?-.52:.2;nod=inspectShip?.84:.09;lines(false);split(false)};lines(false);pressed(explode,false);
 const swap=$('#switchCraft');
 swap.onclick=()=>{
  inspectShip=!inspectShip;shipOpen=0;
  const label=$('.spec h2');label.replaceChildren(document.createTextNode(inspectShip?'巡航机 ':'小仰 '),make('small','',inspectShip?'Y–06':'YA–01'));
  $('.spec .signal').textContent=inspectShip?'YTDX　/　UNIT 06':'YTDX　/　UNIT 01';
  $('.spec p').textContent=inspectShip?'双流道轨道巡航机':'航站引导员';
  swap.textContent=inspectShip?'查看小仰':'查看巡航机';
  $('#spin').click();wake();
 };
 unit.onpointerdown=e=>{grip=[turn,nod,e.clientX,e.clientY];unit.setPointerCapture(e.pointerId)};
 unit.onpointermove=e=>{if(grip){sound.drag(e);turn=grip[0]+(e.clientX-grip[2])*.013;nod=Math.max(-1.3,Math.min(1.3,grip[1]+(e.clientY-grip[3])*.011));wake()}};
 unit.onlostpointercapture=()=>grip=null;unit.onkeydown=e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){turn+=e.key==='ArrowRight'?.25:-.25;e.preventDefault();wake()}};
 addEventListener('pointermove',e=>{ptx=e.clientX;pty=e.clientY});bot.addEventListener('click',()=>{blink=clock3+.43;wake()});
 shipHit.onclick=()=>{follow=clock3+4.8;announce('巡航机　/　Y–06');sound.cue('flight',ship.position.x/innerWidth*1.6-.8||.1);wake()};
 // 每部真片对应一颗旋转球体，空位继续由无交互的灰点表示。
 const planets=films.map((f,i)=>{
  const obj=group3(orbs),color=[0xffa338,0x4ac7ff,0xff76bc,0x6bffe0,0x9474ff][i%5];
  const mat=new T.ShaderMaterial({uniforms:{pigment:{value:new T.Color(color)},seed:{value:i*7.8}},vertexShader:`varying vec3 pos,n;void main(){pos=position;n=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`varying vec3 pos,n;uniform vec3 pigment;uniform float seed;
   void main(){vec3 v=normalize(n);float light=max(0.,dot(v,normalize(vec3(-.63,.58,.48))));
    float cloud=sin(32.*pos.y+3.*sin(pos.z*4.+seed+pos.x*2.)+2.*sin(7.*pos.x+pos.y*4.));
    float edge=pow(1.-max(0.,v.z),2.);vec3 c=mix(pigment,vec3(1.),.24+.18*cloud)*(.18+light*.98)+edge*vec3(.53,.86,1.);
    gl_FragColor=vec4(c,1.);}`});
  const globe=mesh(obj,ballGeo,mat,0,0,0);
  if(f.detail){const hoop=halo(obj,i===0?gold:neon,0,0,0,1.38,.047);hoop.rotation.set(1.27,.3,.4);ball(obj,neon,1.47,.38,0,.118,.118,.118)}
  return {obj,globe,f};
 });
 function resize(){renderer.setPixelRatio(Math.min(1.8,devicePixelRatio,2100/innerWidth)*(window.novaScale||1));renderer.setSize(innerWidth,innerHeight,false);cam.right=innerWidth;cam.bottom=-innerHeight;cam.top=0;cam.updateProjectionMatrix();wake()}
 function wake(){dirty=true;if(!raf)raf=requestAnimationFrame(draw)}
 function draw(now){raf=0;if(document.hidden||player.open)return;
  if(!dirty&&motion&&now-prev<(window.novaFrame||0)){raf=requestAnimationFrame(draw);return}
  let dt=Math.min((now-prev)*.001,.06);prev=now;if(motion)clock3+=dt;
  const lab=view==='lab'&&body.dataset.lab==='drone',map=view==='atlas';
  const docked=lab&&inspectShip,cruise=view==='home'&&!inTransit;
  robot.visible=lab?!inspectShip:bot.offsetWidth>0;ship.visible=cruise||docked;orbs.visible=map;
  if(!lab&&vessel.metal.wireframe)lines(false);
  const elapsed=(clock3-fleetStart)/6.8;
  for(const [i,craft] of squad.entries()){
   craft.visible=cruise&&motion&&elapsed>=0&&elapsed<1;
   if(!craft.visible)continue;
   const u=elapsed*1.66-.22-i*.076;
   craft.position.set(innerWidth*u,-innerHeight*(.235-.095*u+.037*i+.014*Math.sin(u*5)),15-i);
   craft.scale.setScalar(Math.min(innerWidth,innerHeight)*(i===0?.074:.031));craft.rotation.set(.62,.07,.13);
  }
  if(robot.visible){
   const rect=(lab?unit:bot).getBoundingClientRect(),x=rect.x+rect.width*.5,y=rect.y+rect.height*.5;
   const scale=Math.min(rect.width,rect.height)/(lab?5.35:3.05);
   robot.position.set(x,-y+(motion&&!grip?Math.sin(clock3*1.84)*scale*.078:0),70);robot.scale.setScalar(scale);
   const dx=motion?(ptx-x)/innerWidth:0,dy=motion?(pty-y)/innerHeight:0;
   robot.rotation.set(lab?nod:dy*.51,lab?turn:dx*.92,lab?0:.064*Math.cos(clock3*1.3));
   for(const [i,eye] of eyes.entries()){eye.scale.y=(motion&&(clock3%4.3<.12||clock3<blink))?.035:.198;eye.position.x=(i-.5)*.556+(lab?0:dx*.087)}
   const mood=lab?'':bot.dataset.mood,asleep=mood==='sleep',held=mood==='held';
   if(motion&&!lab){
    const curious=bot.dataset.interest==='film',fleet=body.dataset.phenomenon==='fleet';
    if(curious){robot.rotation.z-=.26;robot.position.x-=scale*.19;robot.rotation.x+=.22}
    if(fleet){robot.rotation.y=(elapsed-.5)*1.52;robot.rotation.x-=.4}
    if(bot.dataset.interest==='dizzy')robot.rotation.z+=.41*Math.sin(clock3*11);
    robot.rotation.x+=asleep?.46:held?-.32:0;
    robot.rotation.z+=held?.31*Math.sin(clock3*21):mood==='cross'?.15*Math.sin(clock3*16):mood==='happy'?.16*Math.sin(clock3*7):0;
    robot.position.y+=scale*(asleep?-.18:held?.13*Math.sin(clock3*13):mood==='happy'?.23*Math.abs(Math.sin(clock3*5)):0);
   }
   for(const [i,eye] of eyes.entries()){
    const side=i?1:-1;
    eye.rotation.z=mood==='cross'?-.77*side:mood==='happy'?.39*side:0;
    eye.scale.x=asleep?.125:held?.12:.087;
    if(asleep)eye.scale.y=.018;else if(mood==='cross')eye.scale.y=.125;
   }
   antenna.rotation.z=held?.25*Math.sin(clock3*19):asleep?.25:.02*Math.sin(clock3*2);
   neon.color.setHex(mood==='cross'?0xff6633:asleep?0x7589ad:0x70faff);
   const target=lab?separation:0;for(const {p,shift}of parts)p.position.lerp(shift.clone().multiplyScalar(target),motion?.135:1);
   if(!lab&&shell.wireframe)lines(false);
  }
  if(docked){
   const r=unit.getBoundingClientRect(),scale=Math.min(r.width/3.85,r.height/3.58);
   shipOpen+=(separation-shipOpen)*(motion?.14:1);
   vessel.pose(shipOpen,0);ship.position.set(r.x+r.width*.5,-r.y-r.height*.5,50);
   ship.scale.setScalar(scale);ship.rotation.set(nod,turn,.14,'YXZ');
  }else if(cruise){
   const w=innerWidth,h=innerHeight,span=follow-clock3;
   const a=(clock3*.028+.44)%1,t=motion?Math.min(1,Math.max(0,span*1.45),Math.max(0,(4.8-span)*1.45)):0,zoom=t*t*(3-2*t);
   const x=w*((a*1.32-.16)*(1-zoom)+zoom*.59),y=h*(.196+.038*Math.cos(a*6.28)+zoom*.103),scale=Math.min(w,h)*(.056+.128*zoom);
   if(motion&&!zoom)sound.passing(x/w);
   ship.position.set(x,-y,10);ship.rotation.set(.71+.14*Math.sin(clock3*.4)+zoom*.23,-.28+zoom*.46*Math.cos(span*1.16),.14+.13*zoom,'YXZ');ship.scale.setScalar(scale);
   vessel.pose(0,.4+.32*(window.novaPower||0)+.09*Math.sin(clock3*15));
   shipHit.style.transform='translate('+x+'px,'+y+'px) translate(-50%,-50%)';
  }
  if(map){const r=sky.getBoundingClientRect();for(const {obj,f,globe} of planets){let p=points.find(g=>g.film===f);obj.visible=!!p;if(!p)continue;
   obj.position.set(r.x+p.x,-r.y-p.y,40);obj.scale.setScalar((innerWidth<700?11:16)*p.k*(f===group[idx]?1.22:1));globe.rotation.y=clock3*.53;obj.rotation.z=-.31;
  }}
  renderer.render(scene,cam);dirty=false;if(motion&&(robot.visible||ship.visible||map))raf=requestAnimationFrame(draw);
 }
 for(const event of ['room','motionchange','position3d','labtab','resize3d'])addEventListener(event,wake);
 document.addEventListener('visibilitychange',wake);player.addEventListener('close',wake);addEventListener('resize',resize);addEventListener('resolution',resize);addEventListener('scroll',wake,true);
 new ResizeObserver(wake).observe(unit);resize();body.classList.add('has3d');
}
// 引擎迟到时仍可先导航和放映；下载异常时保留二维星点和文字入口。
if(window.THREE)mountModels();
else {
 const engine=$('#engine');
 engine.addEventListener('load',mountModels,{once:true});
 addEventListener('load',()=>{if(!window.THREE)body.classList.add('flat')},{once:true});
}
