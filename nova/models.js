// 单个透明三维视口：向导、舰艇、星图和实验室共用模型与资源。
function mountModels(){
 const T=window.THREE,canvas=$('#models'),bot=$('#guideBot'),unit=$('#unit'),shipHit=$('#skiff');
 let renderer;
 try{renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'})}catch{body.classList.add('flat');return}
 const scene=new T.Scene(),cam=new T.OrthographicCamera(0,1,1,0,.1,3000);cam.position.set(0,0,1500);
 const group3=parent=>{const obj=new T.Group();parent.add(obj);return obj},robot=group3(scene),ship=group3(scene),orbs=group3(scene);
 const coat=(color,metalness=.42,roughness=.26)=>new T.MeshStandardMaterial({color,metalness,roughness}),glow=color=>new T.MeshBasicMaterial({color});
 const shell=coat(0xe9f7ff,.32),alloy=coat(0x556789,.65),carbon=coat(0x090e26,.52),tangerine=coat(0xff6422,.2),screen=coat(0x061225,.66,.115),neon=glow(0x70faff),gold=glow(0xffb548);
 const mesh=(parent,geo,mat,x,y,z)=>{const m=new T.Mesh(geo,mat);m.position.set(x,y,z);parent.add(m);return m};
 const ballGeo=new T.SphereGeometry(1,32,20),smallGeo=new T.SphereGeometry(1,16,10),planetGeo=new T.SphereGeometry(1,18,12),detailGeo=new T.SphereGeometry(1,48,32),boxGeo=new T.BoxGeometry(),ball=(g,m,x,y,z,w,h,d)=>{let a=mesh(g,Math.max(w,h,d)<.4?smallGeo:ballGeo,m,x,y,z);a.scale.set(w,h,d);return a},block=(g,m,x,y,z,w,h,d)=>{let a=mesh(g,boxGeo,m,x,y,z);a.scale.set(w,h,d);return a},halo=(g,m,x,y,z,r,t)=>mesh(g,new T.TorusGeometry(r,t,6,44),m,x,y,z);
 scene.add(new T.HemisphereLight(0xf2f7ff,0x384577,1.65));
 for(const [c,x,y,z,i] of [[0xffffff,-4,6,5,3.2],[0x62eaff,5,1,-2,5],[0xff843d,-3,0,-3,6]]){let l=new T.DirectionalLight(c,i);l.position.set(x,y,z);scene.add(l)}
 // 使用随站点提供的缩小原画作反射源，直射光在低画质和离线时仍能独立照明。
 const engineLight=new T.PointLight(0x36dcff,0,0,0);scene.add(engineLight);
 let env;
 function reflection(){
  const detailed=Number(body.dataset.quality||2)>0;
  if(detailed&&!env&&location.protocol!=='file:'){
   env=new T.TextureLoader().load('nova/reflect.webp',texture=>{
    texture.mapping=T.EquirectangularReflectionMapping;texture.colorSpace=T.SRGBColorSpace;reflection();wake();
   });
  }
  scene.environment=detailed&&env?.image?env:null;scene.environmentIntensity=.82;
 }
 addEventListener('resolution',reflection);
 const parts=[],arms=[];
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
  const wing=piece(s*1.13,-.34,0);arms.push(wing);
  halo(ear,alloy,s*1.17,0,0,.309,.026).rotation.y=Math.PI/2;
  for(let j=0;j<4;j++)block(ear,j===0?gold:carbon,1.205*s,.16-j*.084,.07,.025,.038,.142);
  ball(wing,shell,1.185*s,-.49,.14,.166,.35,.182).rotation.z=s*.64;
  ball(wing,neon,1.326*s,-.721,.14,.08,.094,.098);
 }
 block(base,tangerine,0,-.816,.507,.063,.185,.063);ball(base,alloy,0,-.614,0,.546,.263,.505);halo(base,neon,0,-.804,0,.31,.039).rotation.x=1.57;
 block(antenna,carbon,0,.82,-.12,.042,.27,.048);ball(antenna,gold,0,1,-.12,.096,.096,.096);
 const ring=halo(antenna,tangerine,0,.82,-.12,.56,.024);ring.rotation.x=1.37;
 const vessel=buildCruiser(T,ship);vessel.pose(0,.38);
 let inspectShip=false,shipOpen=0;
 // 掠过时粒子留在航迹内，同一条轨迹供近景和翻滚复用。
 const wakeGeo=new T.BufferGeometry(),wakeCoords=new Float32Array(64*3);
 wakeGeo.setAttribute('position',new T.BufferAttribute(wakeCoords,3));
 const dust=new T.Points(wakeGeo,new T.PointsMaterial({color:0x9febff,size:2.2,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
 dust.frustumCulled=false;scene.add(dust);
 let debut=motion&&view==='home',rollAt=-10,dodge=-10,fromX=.45,near=0,bank=0;
 const aim=new T.Vector3(),smooth=t=>t*t*(3-2*t),clamp=t=>Math.min(1,Math.max(0,t));
 bot.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'&&motion&&Math.hypot(e.movementX,e.movementY)>14)dodge=clock3});
 function resetPass(){debut=false;follow=0;rollAt=-10;near=bank=0;body.classList.remove('tracking');dust.visible=false;engineLight.intensity=0}
 for(const ev of ['room','motionchange','before-show'])addEventListener(ev,resetPass);
 const escorts=Array.from({length:2},()=>{const craft=ship.clone();scene.add(craft);craft.visible=false;return craft});
 addEventListener('fleetEnd',wake);
 addEventListener('voyager',()=>{resetPass();wake()});
 const wire=$('#wire'),explode=$('#explode');let separation=0,turn=.2,nod=.09,grip,follow=0,ptx=0,pty=0,blink=0,clock3=0,raf=0,prev=0,dirty=true;
 const pressed=(el,v)=>el.setAttribute('aria-pressed',String(v));
 function lines(on){vessel.wire(on);robot.traverse(o=>{if(o.isMesh)o.material.wireframe=on});pressed(wire,on)}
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
 shipHit.onclick=()=>{
  if(!motion){if(!inspectShip)swap.click();$('[data-lab=drone]').click();go('lab');return}
  if(follow>clock3){if(clock3-rollAt>1.15){rollAt=clock3;follow=Math.max(follow,clock3+1.9);sound.cue('scan',.4)}return}
  debut=false;fromX=ship.position.x/innerWidth;follow=clock3+4.8;body.classList.add('tracking');
  announce('巡航机　/　Y–06');sound.cue('flight',-.92);wake();
 };
 // 每部真片对应一颗旋转球体，空位继续由无交互的灰点表示。
 const survey=$('#survey'),planetSlots=new Map();let approach=0,lastPoints,dragTurn=0,dragTilt=0;
 let planets;
 function makePlanet(f,i){
  const obj=group3(orbs),color=[0xffa338,0x4ac7ff,0xff76bc,0x6bffe0,0x9474ff][i%5];
  const mat=new T.ShaderMaterial({uniforms:{pigment:{value:new T.Color(color)},seed:{value:i*7.8},kind:{value:i%8},detail:{value:0},weather:{value:0}},vertexShader:`varying vec3 pos,n;void main(){pos=position;n=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`varying vec3 pos,n;uniform vec3 pigment;uniform float seed,kind,detail,weather;
   float strata(vec3 p){return sin(p.y+sin(p.z*1.3+seed)+sin(p.x*.9+p.y*.3));}
   void main(){
    vec3 v=normalize(n);float sunlight=dot(v,normalize(vec3(-.61,.64,.42)));
    float gas=sin(40.*pos.y+1.3*strata(pos*6.)+.45*strata(pos*19.));
    float land=strata(pos*6.)+.46*strata(pos*18.)+.24*strata(pos*43.)+.13*strata(pos*100.);
    float cloud=0.,ocean=0.;
    if(detail>0.){
     vec3 q=normalize(pos);float t=weather*.037;
     vec3 air=vec3(mat2(cos(t),sin(t),-sin(t),cos(t))*q.xz,q.y).xzy;
     float folds=strata(q*28.+land*1.4)+.47*strata(q*74.+gas)+.22*strata(q*164.);
     land+=detail*.29*folds;
     if(kind==1.||kind==6.){
      cloud=detail*smoothstep(.6,1.56,strata(air*9.)+.53*strata(air*26.)+.28*strata(air*71.));
      ocean=detail*(1.-smoothstep(-.11,.04,land))*(1.-smoothstep(.56,.9,q.y*q.y));
     }
     if(kind==3.||kind==0.||kind==5.){
      float vortex=length((air-vec3(.25,-.23,.94))*vec3(1.,2.4,1.));
      float eye=1.-smoothstep(.06,.37,vortex);
      gas=mix(gas,sin(40.*q.y+1.65*strata(air*6.)+.32*folds+eye*4.)+.44*eye*cos(49.*vortex-t*4.),detail);
     }
    }
    vec3 albedo=mix(pigment*.41,min(pigment*1.45+.32,vec3(1.)),.5+.23*land+.18*gas);
    if(kind==1. || kind==6.)albedo=mix(vec3(.016,.076,.23),pigment,smoothstep(-.1,.1,land))+.49*smoothstep(.65,1.,pos.y*pos.y+.26*land);
    if(kind==2. || kind==7.)albedo=mix(pigment*.17,vec3(.97,.84,1.),smoothstep(-1.,1.,land));
    if(kind==3.)albedo=mix(vec3(.018,.1,.15),pigment,.44+.53*gas);
    if(kind==4.)albedo=vec3(.19,.1,.28)+.12*land;
    albedo=mix(albedo,vec3(.86,.94,1.),.83*cloud);
    float rim=pow(1.-max(0.,v.z),2.7);
    vec3 c=albedo*(.085+.94*max(0.,sunlight))+.22*pow(max(0.,dot(v,normalize(vec3(-.38,.4,.82)))),18.)+rim*mix(pigment,vec3(.65,.91,1.),.59);
    if(kind==4.)c+=vec3(1.,.31,.038)*(1.-smoothstep(.012,.108,abs(land)));
    c+=.64*ocean*(1.-cloud)*pow(max(0.,dot(v,normalize(vec3(-.37,.39,.84)))),96.);
    c+=detail*rim*vec3(.31,.62,.9)*smoothstep(-.56,.43,sunlight);
    gl_FragColor=vec4(c,1.);}`});
  const globe=mesh(obj,planetGeo,mat,0,0,0);
  if(f.detail||i%8===5){
   const hoop=halo(obj,i===0?gold:neon,0,0,0,1.38,.028);hoop.rotation.set(1.27,.3,.4);
   halo(obj,alloy,0,0,0,1.29,.018).rotation.copy(hoop.rotation);
  }
  const moon=i%8!==4&&ball(obj,i%8===2?tangerine:alloy,1.32,.46,.12,i%8===2?.32:.12,i%8===2?.32:.12,i%8===2?.32:.12);
  return {obj,globe,f,moon,spin:.13+(i*7%11)*.014};
 }
 function resize(){renderer.setPixelRatio(Math.min(1.8,devicePixelRatio,2100/innerWidth)*(window.novaScale||1));renderer.setSize(innerWidth,innerHeight,false);cam.right=innerWidth;cam.bottom=-innerHeight;cam.top=0;cam.updateProjectionMatrix();wake()}
 function wake(){dirty=true;if(!raf)raf=requestAnimationFrame(draw)}
 const tick=novaClock();
 function draw(now){raf=0;if(document.hidden||player.open)return;
  if(!dirty&&motion&&!tick(now,novaInterval(now))){raf=requestAnimationFrame(draw);return}
  let dt=Math.min((now-prev)*.001,.08);prev=now;if(motion)clock3+=dt;
  const lab=view==='lab'&&body.dataset.lab==='drone',map=view==='atlas';
  const docked=lab&&inspectShip,cruise=view==='home'&&!inTransit;
  robot.visible=lab?!inspectShip:bot.offsetWidth>0;ship.visible=(cruise&&optics.voyage===null)||docked;orbs.visible=map;
  if(!lab&&vessel.metal.wireframe)lines(false);
  if(cruise){
   const tint=({dawn:0xffe1c4,dusk:0xffbea4,night:0xb6d5ff})[body.dataset.sun]||0xe9f7ff;
   shell.color.setHex(tint);
  }else shell.color.setHex(0xe9f7ff);
  const age=optics.voyage===null?-1:(now-optics.voyage)/1000;
  for(const [i,craft] of escorts.entries()){
   const u=(age-13.75-i*.94)/(i?1.48:1.78);
   craft.visible=cruise&&motion&&u>=0&&u<1;
   // Both ships fly away from us. Project their positions and spans through
   // the same depth so apparent speed and size diminish together.
   const w=innerWidth,h=innerHeight,depth=1+(i?.53:.36)*u;
   const q=u*(i?1.53:1.36)/depth,x=1.41*q-.205;
   const bend=i?.058:.032,climb=i?.158:.102;
   const y=(w/h<.9?.081:0)+(i?.321:.221)-climb*q+bend*Math.sin(q*Math.PI);
   const pitch=Math.atan2((climb-bend*Math.PI*Math.cos(q*Math.PI))*h,1.41*w);
   craft.position.set(w*x,-h*y,35+10*i);
   craft.scale.setScalar(Math.min(w,h)*(i?.079:.049)/depth);
   craft.rotation.set((i?.54:.43)+.23*Math.sin(q*Math.PI),.28+.38*q,pitch,'ZYX');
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
    if(fleet&&!held&&!asleep&&$('#coach').hidden){
     const attention=smooth(clamp((age-3)/2))*smooth(clamp((19-age)/2));
     const gaze=Math.atan2(optics.shipX(age)-x/innerWidth,.72);
     robot.rotation.y+=(gaze-robot.rotation.y)*attention;robot.rotation.x+=(-.49-robot.rotation.x)*attention;
     robot.rotation.z+=.09*attention*gaze;
    }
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
   const watch=motion&&cruise&&!held&&!asleep&&!bot.dataset.interest&&body.dataset.phenomenon!=='fleet'&&$('#coach').hidden;
   const startled=motion&&!lab&&clock3-dodge<.49&&!held?Math.sin((clock3-dodge)*6.4):0;
   const wave=motion&&!lab&&(bot.dataset.interest==='return'||clock3<2.8&&bot.dataset.returning==='yes');
   if(watch){
    const track=near||Math.max(0,1-Math.abs(ship.position.x/innerWidth-.61)*3.9);
    robot.rotation.y+=(Math.atan2(ship.position.x-x,innerWidth*.51)-robot.rotation.y)*track;
    robot.rotation.x+=(-.48-robot.rotation.x)*track;
    if(track>.55)eyes.forEach(eye=>{eye.scale.y=.236;eye.position.y=.063});
   }
   if(!watch||near<.45)eyes.forEach(eye=>eye.position.y=.015);
   robot.rotation.z-=startled*.29;robot.position.x-=startled*scale*.26;
   for(const [i,arm] of arms.entries()){
    const sign=i?1:-1;
    arm.rotation.z=!lab&&motion?sign*(wave&&i?.48+.24*Math.sin(10*clock3):held?.27:near*.22+.035*Math.sin(3*clock3)):0;
   }
   const target=lab?separation:0;for(const {p,shift}of parts)p.position.lerp(aim.copy(shift).multiplyScalar(target),motion?.135:1);
   if(!lab&&shell.wireframe)lines(false);
  }
  if(docked){
   const r=unit.getBoundingClientRect(),scale=Math.min(r.width/3.85,r.height/3.58);
   shipOpen+=(separation-shipOpen)*(motion?.14:1);
   vessel.pose(shipOpen,0);ship.position.set(r.x+r.width*.5,-r.y-r.height*.5,50);
   ship.scale.setScalar(scale);ship.rotation.set(nod,turn,.14,'YXZ');
  }else if(cruise&&ship.visible){
   const w=innerWidth,h=innerHeight,span=follow-clock3,phone=w/h<.9;
   const a=(clock3*.028+.44)%1,move=motion&&span>0,phase=clamp((clock3-rollAt)/1.15);
   if(clock3>4||body.dataset.quality==='0')debut=false;
   const opening=debut&&motion?Math.pow(Math.sin(Math.PI*clamp((clock3-.6)/3.4)),2)*.52:0;
   near=move?smooth(clamp(Math.min(span,4.8-span)*1.32)):opening;
   bank=move?Math.PI*2*smooth(phase):0;
   if(!move&&follow)resetPass();
   const glide=a*1.32-.16,center=(phone?.48:.605)+.035*Math.sin((3.8-span)*1.32);
   const x=w*((move&&span>2?fromX:glide)*(1-near)+(debut?.68:center)*near);
   const y=h*(.196+.038*Math.cos(a*6.28)+near*(phone?.044:.103));
   const distance=1+.24*(glide-.5);
   const scale=Math.min(w,h)*(.05/distance+(phone?.149:.107)*near);
   if(motion)sound.passing(x/w,near);
   ship.position.set(x,-y,10);ship.rotation.set(.48+.1*Math.sin(clock3*.4)+near*.21+bank,.32+.19*glide-near*.54*Math.cos(span*1.16),Math.atan2(.239*h*Math.sin(a*6.28),1.32*w)+.16*near,'ZYX');ship.scale.setScalar(scale);
   const boost=.37+.27*(window.novaPower||0)+.07*Math.sin(clock3*15)+.2*near+.37*Math.sin(phase*Math.PI);
   vessel.pose(0,boost);
   if(near){
    engineLight.position.copy(aim.set(-1.23,.18,.29).applyEuler(ship.rotation).multiplyScalar(scale)).add(ship.position);
    engineLight.distance=scale*.86;engineLight.intensity=boost*4;
    dust.visible=body.dataset.quality!=='0';
    if(dust.visible){
     for(let i=0;i<64;i++){
      const u=(i*.618+clock3*(1.2+i%5*.11))%1,s=i%2?1:-1;
      aim.set(-1.18-u*(1.4+boost),.018+u*.24*Math.sin(i*51),s*.414+u*.29*Math.cos(i*31)).applyEuler(ship.rotation).multiplyScalar(scale).add(ship.position).toArray(wakeCoords,i*3);
     }
     wakeGeo.attributes.position.needsUpdate=true;dust.material.opacity=near*.68;
    }
   }
   shipHit.style.transform='translate('+x+'px,'+y+'px) translate(-50%,-50%)';
  }
  if(!cruise||!near){dust.visible=false;engineLight.intensity=0}
  if(map){
   planets??=films.map(makePlanet);
   if(lastPoints!==points){lastPoints=points;planetSlots.clear();for(const p of points)if(p.film)planetSlots.set(p.film,p)}
   const r=sky.getBoundingClientRect(),close=body.classList.contains('surveying');
   if(close){
    dragTurn=deltaArc(angle-(sky.surveyOrigin??angle));dragTilt=tilt;
   }
   approach=motion?clamp(approach+dt*(close?2.8:-3.8)):Number(close);
   const u=smooth(approach),compact=group.length>15&&r.width<620;
   for(const {obj,f,globe,moon,spin} of planets){
    const p=planetSlots.get(f),selected=f===group[idx];obj.visible=!!p&&(!close||selected);if(!obj.visible)continue;
    const k=selected?u:0,rad=(innerWidth<700?11:16)*p.k*(selected?1.22:compact?.68:1);
    obj.position.set(r.x+p.x*(1-k)+r.width*.5*k,-r.y-p.y*(1-k)-r.height*.49*k+Math.min(32,r.height*.05)*4*k*(1-k),40+60*k);
    obj.scale.setScalar(rad*(1-k)+Math.min(r.width,r.height)*(innerWidth<700?.228:.257)*k);
    globe.geometry=k>.08?detailGeo:selected?ballGeo:planetGeo;
    globe.rotation.y=clock3*spin+dragTurn*k;
    globe.material.uniforms.detail.value=body.dataset.quality==='0'?0:k;
    globe.material.uniforms.weather.value=clock3;
    obj.rotation.z=-.228;obj.rotation.x=(tilt-.72)*.72*(1-k)+(dragTilt-.72)*1.4*k;
    if(moon){moon.visible=selected||!compact;const a=.1+clock3*spin*.39;moon.position.set(1.39*Math.cos(a),.46*Math.cos(a)+.35*Math.sin(a),1.39*Math.sin(a))}
   }
   if(!survey.hidden)survey.disabled=!group.length;
  }else approach=0;
  renderer.render(scene,cam);dirty=false;if(motion&&(robot.visible||ship.visible||age>=0||map))raf=requestAnimationFrame(draw);
 }
 for(const event of ['room','motionchange','position3d','labtab','resize3d'])addEventListener(event,wake);
 document.addEventListener('visibilitychange',wake);player.addEventListener('close',wake);addEventListener('resize',resize);addEventListener('resolution',resize);addEventListener('scroll',wake,true);
 new ResizeObserver(wake).observe(unit);reflection();resize();body.classList.add('has3d');
}
// 引擎迟到时仍可先导航和放映；下载异常时保留二维星点和文字入口。
if(window.THREE)mountModels();
else {
 const engine=$('#engine');
 engine.addEventListener('load',mountModels,{once:true});
 addEventListener('load',()=>{if(!window.THREE)body.classList.add('flat')},{once:true});
}
