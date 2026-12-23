'use strict';
// Y–06 双流道巡航机。X 为航向，Y 为机背，Z 为翼展；同一模型用于巡航、过境和检修。
function buildCruiser(T,ship){
 const ceramic=0xe4edf5,white=0xfaffff,slate=0x3e5372,carbon=0x101929,steel=0x899cb0,amber=0xff5e0b,blue=0x053963,ice=0x65faff;
 const metal=new T.MeshStandardMaterial({vertexColors:true,metalness:.32,roughness:.31,side:T.DoubleSide,flatShading:true});
 const satin=metal.clone(),visor=metal.clone(),nozzles=[];
 satin.metalness=.84;satin.roughness=.25;visor.metalness=.72;visor.roughness=.085;visor.envMapIntensity=2.35;
 const light=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
 const groups=[],plumes=[],bins=new Map();
 function module(x,y,z){const node=new T.Group();ship.add(node);groups.push({node,delta:new T.Vector3(x,y,z)});return node}
 // 组内按材质批处理。几何细节增加时不为每道刻线另开一次绘制。
 function faces(node,c,points,glow=false){
  const mat=glow?light:c===blue?visor:[steel,slate,carbon].includes(c)?satin:metal;
  const key=node.id+':'+mat.id;
  if(!bins.has(key))bins.set(key,{node,mat,p:[],rgb:[]});
  const bin=bins.get(key),color=new T.Color(c);
  for(let i=1;i<points.length-1;i++)for(const u of [points[0],points[i],points[i+1]]){bin.p.push(...u);bin.rgb.push(color.r,color.g,color.b)}
 }
 function join(node,c,a,b,lit){for(let i=0;i<a.length;i++){const j=(i+1)%a.length;faces(node,c,[a[i],a[j],b[j],b[i]],lit)}}
 // 用不等截面放样，避免机头和引擎出现圆球或方块的轮廓。
 function hull(node,c,rings,cz=0,n=10,lit=false){let last;
  for(const [x,y,rz,ry] of rings){const edge=Array.from({length:n},(_,i)=>{const a=(i+.5)*2*Math.PI/n;return [x,y+Math.cos(a)*ry,cz+Math.sin(a)*rz]});
   if(last)join(node,c,last,edge,lit);else faces(node,c,edge.slice().reverse(),lit);last=edge}
  faces(node,c,last,lit);
 }
 function plate(node,c,poly,y,thick=.012,lit=false){const a=poly.map(([x,z])=>[x,y,z]),b=poly.map(([x,z])=>[x,y+thick,z]);faces(node,c,a.slice().reverse(),lit);faces(node,c,b,lit);join(node,c,a,b,lit)}
 const keel=module(0,0,0),cab=module(.08,.36,0),tail=module(-.36,0,0);
 hull(keel,slate,[[-.88,-.015,.21,.118],[-.55,0,.28,.177],[.18,0,.237,.151],[.88,.004,.1,.067],[1.36,.015,.009,.007]]);
 hull(keel,ceramic,[[-.83,.063,.156,.065],[-.47,.067,.238,.138],[.35,.065,.197,.086],[1.12,.052,.049,.043],[1.36,.016,.008,.007]]);
 hull(keel,carbon,[[1.12,.043,.054,.045],[1.38,.015,.009,.008]]);
 hull(keel,amber,[[1.072,.044,.066,.054],[1.133,.043,.058,.046]]);
 hull(cab,carbon,[[-.22,.152,.12,.027],[.025,.178,.175,.116],[.32,.165,.141,.114],[.68,.116,.045,.01]]);
 hull(cab,blue,[[-.19,.17,.101,.019],[.04,.194,.151,.113],[.295,.18,.125,.112],[.61,.137,.04,.009]]);
 for(const x of [.024,.28])hull(cab,steel,[[x,.18,x<.1?.165:.14,.132],[x+.021,.18,x<.1?.16:.137,.132]]);
 hull(tail,carbon,[[-1,0,.155,.132],[-.75,0,.183,.15]]);
 for(let i=0;i<4;i++)hull(tail,i===0?ice:steel,[[-1.014+i*.049,0,.16,.132],[-.996+i*.049,0,.162,.139]],0,12,i===0);
 for(let i=0;i<5;i++)plate(keel,carbon,[[-.72+i*.085,-.081],[-.675+i*.085,-.081],[-.675+i*.085,.081],[-.72+i*.085,.081]],.175+i*.005,.009);
 for(const s of [-1,1]){
  const wing=module(0,-.1,.33*s),jet=module(-.24,.12,s*.21),z=.414*s;
  const skin=(color,xy,y,h,g=false)=>plate(wing,color,xy.map(([x,k])=>[x,k*s]),y,h,g);
  skin(slate,[[.71,.092],[.44,.26],[-.77,1.01],[-1.04,1.06],[-.82,.56],[-.77,.19]],-.044,.083);
  skin(ceramic,[[.61,.145],[.39,.268],[-.8,.994],[-.983,1.026],[-.74,.54],[-.59,.19]],.038,.017);
  skin(amber,[[-.475,.8],[-.74,.967],[-.955,.996],[-.889,.87]],.055,.008);
  skin(carbon,[[-.14,.546],[-.16,.58],[-.786,.69],[-.757,.632]],.056,.007);
  skin(steel,[[-.17,.65],[-.28,.73],[-.85,.819],[-.8,.735]],.055,.01);
  skin(white,[[.81,.092],[.56,.133],[.048,.435],[.025,.36]],.061,.016);
  hull(wing,carbon,[[-1.06,.042,.038,.041],[-.83,.042,.054,.053],[-.58,.036,.013,.015]],s*.984,8);
  hull(wing,s>0?0xff4c28:ice,[[-.815,.047,.052,.056],[-.755,.047,.04,.044]],s*.984,8,true);
  hull(keel,carbon,[[-.62,-.102,.055,.04],[.28,-.086,.052,.034],[.74,-.036,.025,.013]],s*.115,8);
  hull(keel,ice,[[-.33,.045,.016,.018],[.42,.048,.012,.014]],s*.22,6,true);
  hull(jet,carbon,[[-1.068,.01,.119,.109],[-.81,.015,.168,.149],[-.38,.035,.169,.159],[.121,.079,.096,.088]],z,12);
  hull(jet,ceramic,[[-.848,.021,.171,.152],[-.61,.042,.18,.169],[-.27,.061,.151,.144],[.108,.083,.114,.098]],z,12);
  hull(jet,amber,[[-.805,.032,.18,.16],[-.705,.037,.187,.167]],z,12);
  hull(jet,slate,[[.098,.083,.116,.103],[.169,.084,.099,.091]],z,12);
  hull(jet,carbon,[[.166,.084,.087,.076],[.177,.084,.078,.067]],z,12);
  for(let j=0;j<4;j++){
   let k=-1.067+j*.053;hull(jet,j===0?ice:steel,[[k,.012,.132+j*.012,.119+j*.011],[k+.023,.012,.132+j*.012,.119+j*.011]],z,12,j===0);
   k=-.38+j*.082;hull(jet,carbon,[[k,.193-j*.009,.055,.018],[k+.04,.193-j*.009,.055,.018]],z,6);
  }
  // 外倾垂尾、舵面色带与喷管分离，保持侧面剪影。
  const fin=(c,xy,t)=>{const a=xy.map(([x,y])=>[x,y,z+s*(y*.36+t)]),b=a.map(([x,y,k])=>[x,y,k+.028*s]);faces(jet,c,a);faces(jet,c,b.slice().reverse());join(jet,c,a,b)};
  fin(slate,[[-.83,.106],[-1.03,.515],[-.877,.501],[-.375,.13]],0);
  fin(white,[[-.79,.167],[-.98,.48],[-.89,.473],[-.475,.166]],.006);
  fin(amber,[[-.972,.401],[-1.043,.53],[-.88,.515],[-.753,.419]],.012);
  // 翻滚时可见的腹板、导光条、检修盖与成组散热片。
  skin(ceramic,[[.43,.21],[-.61,.88],[-.87,.94],[-.68,.48],[-.49,.21]],-.054,.009);
  skin(amber,[[-.57,.812],[-.743,.924],[-.893,.95],[-.83,.84]],-.061,.006);
  skin(carbon,[[.24,.255],[-.58,.73],[-.735,.77],[-.63,.57]],-.062,.006);
  skin(ice,[[.18,.28],[-.58,.7],[-.65,.718],[-.58,.666]],-.065,.004,true);
  for(let j=0;j<6;j++){
   const x=-.71+.065*j;
   hull(jet,steel,[[x,-.118,.062,.021],[x+.026,-.118,.066,.021]],z,8);
  }
  // 翼面检修缝、警示条、紧固件与进气道涡扇。
  for(let j=0;j<5;j++){
   const x=-.47-j*.057;skin(j%2?amber:carbon,[[x,.705],[x-.031,.709],[x-.061,.768],[x-.03,.764]],.067,.004);
  }
  for(const k of [.615,.834])skin(slate,[[-.81,k],[-.38,k-.073],[-.384,k-.085],[-.807,k-.012]],.064,.004);
  for(let j=0;j<7;j++){
   const x=-.45+j*.115;hull(keel,steel,[[x,.09,.009,.01],[x+.017,.09,.01,.01]],s*(.225-.009*j),6);
  }
  for(let j=0;j<12;j++){
   const blade=(a,r)=>[.18,.084+r*Math.cos(a),z+r*Math.sin(a)];const a=j*Math.PI/6;
   faces(jet,steel,[blade(a,.022),blade(a+.24,.073),blade(a+.48,.071),blade(a+.13,.02)]);
  }
  hull(jet,steel,[[.175,.084,.028,.028],[.204,.084,.01,.01]],z,10);
  const iris=new T.Mesh(new T.CylinderGeometry(.123,.092,.105,16,1,true),new T.MeshStandardMaterial({color:steel,metalness:.77,roughness:.23,side:T.DoubleSide,emissive:0x009acf}));
  iris.rotation.z=-Math.PI/2;iris.position.set(-1.097,.012,z);jet.add(iris);nozzles.push(iris);
  const plume=new T.Mesh(new T.ConeGeometry(.077,1,12),new T.MeshBasicMaterial({color:0x69faff,transparent:true,opacity:.82,blending:T.AdditiveBlending,depthWrite:false}));
  plume.rotation.z=Math.PI/2;plume.position.set(-1.275,.012,z);jet.add(plume);plumes.push(plume);
 }
 for(const {node,mat,p,rgb} of bins.values()){
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));geo.computeVertexNormals();node.add(new T.Mesh(geo,mat));
 }
 return {metal,wire(on){ship.traverse(m=>{if(m.isMesh)m.material.wireframe=on})},pose(open,thrust){
  for(const iris of nozzles){iris.scale.y=1.35-.57*thrust;iris.scale.x=iris.scale.z=.94+.19*thrust;iris.material.emissiveIntensity=thrust*.95}
  for(const {node,delta} of groups)node.position.copy(delta).multiplyScalar(open);
  for(const m of plumes){m.scale.y=thrust;m.position.x=-1.065-thrust/2;m.visible=thrust>0}
 }};
}
