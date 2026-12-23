// 以已有原画为纹理，在浏览器中计算头盔视差、反射和折射。使用屏幕坐标对齐面罩按钮。
const optics=(()=>{
 const canvas=document.querySelector('#lens'), hot=document.querySelector('#beacon');
 const gl=canvas.getContext('webgl',{alpha:true,antialias:false,depth:false,powerPreference:'low-power'});
 let mx=-5,my=-5,gravity=0,energy=0,solar=3,burst=0;
 let frame=0,phase=0,prev=0,turn=0,pitch=0,tx=0,ty=0,lock=0,amount=0,light=0,render,texture,box,center,petite,ready=false,frozen=false;
 const vert=`attribute vec2 p;varying vec2 uv;void main(){uv=vec2(.5+.5*p.x,.5-.5*p.y);gl_Position=vec4(p,0.,1.);}`;
 const frag=`precision highp float;
 varying vec2 uv;uniform sampler2D sky;uniform vec4 rect;uniform vec2 visor,aim,ratio;uniform float t,focus,travel,flash,mode,gravity,energy,solar,burst;
 const vec3 ice=vec3(.16,.8,1.0),pink=vec3(.87,.26,1.0);
 uniform vec2 orbitView;uniform sampler2D hull,rotor;uniform float spinReady;
 uniform vec4 passage; // center.xy, full width, seconds; zero width disables the pass
 float helmet(vec2 q){
  // Both crops share a contour in the 16:9 source space, after head motion.
  if(ratio.x<1.5)q.x=.32+.68*q.x;
  float y=q.y;
  float edge=.709-.135*sqrt(clamp(1.-pow(clamp((.285-y)/.169,0.,1.),2.),0.,1.));
  edge-=.029*smoothstep(.239,.38,y);
  edge+=.026*smoothstep(.478,.615,y);
  float right=.709+.186*sqrt(clamp(1.-pow(clamp((.369-y)/.253,0.,1.),2.),0.,1.));
  float rim=min(min(q.x-edge,right-q.x),y-.116);
  return smoothstep(-.006,.004,max(rim,min(q.x-.84,y-.39)));
 }
 float jet(vec2 p,vec2 port,float w){
  vec2 v=p-port;v.y=v.y*.333+v.x*.117;
  float aft=max(0.,-v.x);
  return exp(-length(v)*19.)*.53+exp(-abs(v.y)/(w+.053*aft)-aft*11.)*smoothstep(-.02,.018,-v.x)*1.54;
 }
 float beacon(vec2 p,vec2 pt){vec2 d=(p-pt)*vec2(3.,1.);return .002/(.001+length(d))+.5*exp(-length(d)*52.);}
 vec3 transit(vec3 skyColor,vec2 q,float glass){
  float age=passage.w,gain=smoothstep(1.9,3.8,age)*(1.-smoothstep(19.5,22.,age));
  vec2 p=(uv-passage.xy)*vec2(1.,ratio.y*3.)/passage.z+.5;
  vec3 bg=skyColor*(1.-.24*gain);
  float nearGlass=exp(-abs(p.x-.132)*6.)*gain;
  bg+=ice*glass*nearGlass*.36;
  if(p.y<0.||p.y>1.||p.x<-.43||p.x>1.)return bg;
  vec4 vessel=texture2D(hull,p);
  if(spinReady>.5&&p.x>.27334&&p.x<.60666){
   vec4 wheel=texture2D(rotor,vec2(3.*p.x-.82,p.y));
   vessel=mix(vessel,wheel,wheel.a);
  }
  float sweep=exp(-abs(p.x-.035*p.y-1.06+(age-5.)*.134)*20.);
  vec3 plate=vessel.rgb*vec3(.72,.83,1.)*(.81+.41*sweep+.17*(1.-p.y));
  plate+=vec3(.18,.34,.47)*sweep;
  float heat=jet(p,vec2(.141,.635),.013)+jet(p,vec2(.105,.574),.012)+jet(p,vec2(.128,.455),.009)+jet(p,vec2(.132,.757),.008);
  vec3 aura=vec3(.09,.5,1.)*heat*(.66+.06*sin(age*16.)+.32*smoothstep(12.,17.,age));
  aura+=vec3(1.,.085,.015)*(.16+.84*pow(max(0.,cos(age*5.)),16.))*(beacon(p,vec2(.603,.113))+beacon(p,vec2(.27,.234)));
  aura+=ice*beacon(p,vec2(.874,.352))*(.5+.4*sin(age*7.));
  aura*=smoothstep(0.,.09,min(p.y,1.-p.y))*smoothstep(-.43,-.26,p.x)*(1.-smoothstep(.95,1.,p.x));
  return mix(bg,mix(bg,plate,vessel.a)+aura,gain*(1.-helmet(q)));
 }
 float hash(vec2 p){vec3 p3=fract(p.xyx*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
 float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
 // 相机沿光筒前进，远近环和射线按深度投影。
 vec3 jump(vec2 p){
  float r=max(length(p),.003), z=.32/r+travel*6., a=atan(p.y,p.x)/6.28318+.5+.08*sin(z*.72+travel*5.);
  float ring=abs(fract(z)-.5), fil=fract(a*144.);
  float ray=pow(abs(fil-.5)*2.,8.)*noise(vec2(floor(a*144.),z*2.));
  vec3 rgb=mix(ice,pink,.5+.5*sin(11.*a+z*.56));
  return rgb*(.22*noise(vec2(89.*a,z))+.8*ray+.01/(ring+.006)*(.2+.8*step(.3,fract(a*14.))))*smoothstep(.04,.21,r)+ice*.027/r;
 }
 // 星图中心的发光盘，按半径差速旋转。
 vec3 core(vec2 p){
  float d=length(p);
  p=mat2(.9741205,.22603,-.22603,.9741205)*p;
  p.y/=cos(orbitView.x);p/=max(.55,1.+p.y*.1675*sin(orbitView.x));
  float r=length(p),a=atan(p.y,p.x)-orbitView.y;
  float spiral=sin(a*2.+3.6*log(r+.018)+t*.22);
  float dust=noise(vec2(spiral*3.+t*.1,r*48.))+noise(vec2(spiral*6.,r*137.-t*.27))*.43;
  vec3 c=mix(ice,pink,.5+.5*sin(a+.4+t*.2));
  float halo=.003/(.004+abs(d-.088))+.12*exp(-d*6.);
  float belt=(.009/(.007+abs(r-.134))+.023/(r+.04))*dust;
  float mask=smoothstep(.077,.092,d);
  return c*(halo+belt*2.4)*mask+vec3(.55,.88,1.)*(.0019/(.0018+abs(d-.088))+.002/(.002+abs(r-.134))*mask)+vec3(.09,.18,.34)*(1.-smoothstep(.015,.085,d));
 }
 void main(){
  if(mode>0.5){vec2 local=(uv-rect.xy)/rect.zw-.5;float d=length(local);
   float spin=(.008+.14*gravity)/(.016+d*d);
   vec2 bend=mat2(cos(spin),sin(spin),-sin(spin),cos(spin))*local;
   vec2 ray=bend*(1.-.0057/(d*d+.002));
   vec3 stars=texture2D(sky,clamp(vec2(.18,.28)+ray*.59,0.,1.)).rgb;
   vec3 lensGlow=stars*(1.-smoothstep(.10,.33,d))*smoothstep(.08,.109,d);
   vec3 ring=core(local/(1.+.068*energy+.45*gravity));
   gl_FragColor=vec4((ring+1.3*lensGlow)*(1.+energy*.31+gravity),1.);return;}
  float push=smoothstep(0.,.56,travel);vec2 q=(uv-rect.xy)/rect.zw;
  q=mix(q,visor+(uv-.5)*.09*vec2(1.,ratio.y),push);
  vec2 v=(q-visor)*vec2(ratio.x,1.);
  float head=1.-smoothstep(.21,.40,length(v-vec2(.088,.032)));
  vec2 drift=vec2(.007*sin(t*.91),.013*sin(t*1.23));
  // 呼吸以胸口为轴；面罩在原画上做小幅转头和俯仰，保持外轮廓稳定。
  float breath=sin(t*1.43)+.19*sin(t*2.86);
  float torso=smoothstep(.48,.77,q.y)*smoothstep(.18,.65,q.x);
  float yaw=(.027*aim.x+.014*sin(t*.49)+.016*focus)*head*(1.-push);
  vec2 axisHead=q-visor-vec2(.05,.17);
  q-=vec2(-axisHead.y,axisHead.x)*yaw;
  q-=(head*(drift*.65+aim*vec2(.019,.014))+vec2(.002*breath,-.0075*breath)*(torso+head*.54)+.004*aim)*(1.-push);
  v=(q-visor)*vec2(ratio.x,1.);
  vec2 lens=mat2(.9,.43,-.43,.9)*v/vec2(.187,.109);
  float mask=1.-smoothstep(.73,1.05,length(lens));
  q-=mask*(aim*.012+drift*.56+vec2(.003*sin(32.*v.y+t),0.));
  vec3 col=texture2D(sky,q).rgb;
  if(q.y<0.)col=mix(col,texture2D(sky,vec2(.07+uv.x*.21,-q.y)).rgb,smoothstep(0.,.045,-q.y));
  if(mask>0.){
  vec2 reflectUV=vec2(.18,.37)+lens*vec2(.11,.107)-aim*.057+vec2(.041*sin(.32*t),.019*cos(.39*t));
  // The three core highlights follow the exact angular phase of their satellites.
  for(int j=0;j<3;j++){
   float a=2.83+float(j)*2.094395+.134*t;
   vec2 spot=vec2(.68*cos(a),.5*sin(a));vec2 d=lens-spot;
   col+=mask*mix(ice,pink,.5+.5*sin(a*3.))*(.15*exp(-18.*dot(d,d))+.34*exp(-47.*length(d)))*smoothstep(-.12,.44,sin(a));
  }
  col+=texture2D(sky,reflectUV).bgr*mask*(.38+.4*focus+energy*.56);
  }
  // 四种光照使用同一份原画，亮度主要作用于轮廓亮部和地平线。
  vec3 sun=solar<.5?vec3(1.,.59,.29):solar<1.5?vec3(.55,.89,1.):solar<2.5?vec3(1.,.25,.13):vec3(.29,.47,1.);
  float warm=solar<.5?.8:solar<1.5?.08:solar<2.5?1.:.02;
  float lum=dot(col,vec3(.21,.72,.07));
  col=mix(col,vec3(lum*1.48,lum*.76,lum*.6)+col*.4,warm*.7);
  vec2 sunPos=solar<.5?vec2(.40,.62):solar<1.5?vec2(.91,.21):solar<2.5?vec2(.41,.64):vec2(.9,.26);
  float dist=length((q-sunPos)*vec2(ratio.x,1.));
  col+=sun*(.015+.027*warm+.015*energy+.115*burst)/(.067+dist)*(.32+.68*smoothstep(.02,.67,lum));
  col+=sun*(.5*burst+energy*.12)*mask;
  if(solar>2.5)col*=vec3(.94,.94,1.05);
  if(passage.z>0.)col=transit(col,q,mask);
  if(mask>0.){
  float line=abs(lens.y+.064*cos(lens.x*3.+t*.7)+.08*aim.y);
  float sweep=abs(fract((lens.x+lens.y*.32)*.21-t*.18)-.5);
  float beam=(.26+.8*focus+3.*travel)*(.04/(.04+line)+.5*exp(-sweep*44.));
  col+=mask*(ice*beam+pink*pow(sweep*2.,8.)*.22);
  }
  float pulse=fract(t*.21+flash*.3);
  col+=ice*.085*exp(-abs(length(v)-pulse*.57)*180.)*(1.-pulse);
  col+=ice*mask*flash+.36*focus*mask*step(.85,fract(uv.y*212.));
  vec2 axis=mat2(.913,.408,-.408,.913)*(((uv-rect.xy)/rect.zw-visor)*vec2(ratio.x,1.)-vec2(.085,.024));
  vec2 belt=axis*vec2(1.,1./.385);float radius=length(belt),ang=atan(belt.y,belt.x);
  float shine=pow(.5+.5*cos(ang*3.-t*1.5),4.);
  float arc=abs(radius-.414);float back=axis.y>0.?1.:smoothstep(.30,.365,length(axis));
  col+=mix(ice,pink,.5+.5*sin(ang*4.+t*.3))*back*(1.-smoothstep(.02,.22,travel))*(.0018/(.0019+arc)*(.38+shine)+.38*exp(-abs(radius-.441)*530.)*step(.6,fract(ang*22.-t*.66)));
  if(travel>.2){vec2 p=(uv-.5)*vec2(1./ratio.y,1.);col=mix(col,jump(p),smoothstep(.2,.56,travel));}
  gl_FragColor=vec4(col,1.);
 }`;
 // Crystal satellites: faceted shell, independently floating core and articulated rails.
 function satellites(){
  const vert=`precision highp float;
   attribute vec3 point,normal;attribute vec4 unit;attribute float kind;
   uniform vec2 pivot,aspect,mouse;uniform float t;
   varying vec4 pigment;varying vec2 coord;varying float part;
   mat2 rot(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
   void main(){
    float seed=unit.x,a=seed+.134*t,z=sin(a),size=unit.y*(1.+.19*z),grade=unit.z;
    float spread=.414+unit.w+.009*sin(t*1.3+seed);
    vec2 pos=rot(-.42)*vec2(spread*cos(a),spread*.383*z);
    float under=length((pos+vec2(.015,-.021))/vec2(.273,.241));
    float show=(z<0.?smoothstep(.88,1.08,under):1.)*(.96+.04*z);
    float hot=1.-smoothstep(.035,.148,length((mouse-pivot)/aspect-pos));
    float beat=sin(t*2.7+seed*7.)*.5+.5;
    vec3 n=normal,v=point;
    vec3 hue=mix(vec3(.12,.94,1.),vec3(.76,.31,1.),.5+.5*sin(seed*4.+.8));
    vec3 edge=mix(hue,vec3(.83,1.,1.),.62);
    coord=point.xy;part=kind;
    if(kind<.5||kind>5.5){
     pigment=vec4(hue*(1.1+hot*.48),.85);v.xy*=2.1+.35*hot;
     if(kind>5.5){v.xy*=.37; pigment=vec4(mix(hue,vec3(1.),.6),.89);}
    }else{
     if(kind>3.5){v.xz*=1.+.27*hot;v.y*=1.+.13*hot;}
     float spin=seed*3.+t*(kind<1.5?-1.34:.7)+.54*hot;
     mat2 yaw=rot(spin),roll=rot(.36*sin(t*.76+seed)+seed*1.8+t*.29),pitch=rot(.29*sin(.86*t+seed));
     v.xz=yaw*v.xz;n.xz=yaw*n.xz;v.yz=pitch*v.yz;n.yz=pitch*n.yz;v.xy=roll*v.xy;n.xy=roll*n.xy;
     float lum=max(0.,dot(n,normalize(vec3(-.55,-.68,.44))));
     float flash=pow(max(0.,dot(n,normalize(vec3(.32,-.54,.74)))),19.);
     float fresnel=pow(1.-abs(n.z),2.);
     vec3 light=vec3(.91,.97,1.)*flash;
     if(kind<1.5)pigment=vec4(mix(hue,vec3(1.),.42+.45*lum)+beat*.23+hot*.55,1.);
     else if(kind<2.5)pigment=vec4(mix(vec3(.025,.055,.24),hue,.19+lum*.74)+fresnel*edge*.69+light,.25+.25*lum+.16*fresnel);
     else if(kind<3.5)pigment=vec4(edge+light,.62+.32*lum);
     else if(kind<4.5)pigment=vec4(vec3(.085,.108,.21)+vec3(.62,.79,.94)*lum+light+fresnel*hue*.34,.98);
     else pigment=vec4(mix(vec3(1.,.58,.15),edge,.38+.32*sin(seed*5.))+hot*.46+beat*.23,1.);
     if(kind>1.5&&n.z<-.001)show=0.;
    }
    pigment.a*=show;
    vec2 q=pivot+(pos+v.xy*size*(1.+.12*hot))*aspect;
    gl_Position=vec4(q.x*2.-1.,1.-2.*q.y,0.,1.);
   }`;
  const frag=`precision highp float;varying vec4 pigment;varying vec2 coord;varying float part;
   void main(){float a=pigment.a;
    if(part<.5||part>5.5){float r=length(coord);a*=min(1.,exp(-4.4*r)+(part>5.5?.55*exp(-53.*abs(coord.y)-3.*r):0.))*(1.-smoothstep(.75,1.,r));}
    gl_FragColor=vec4(pigment.rgb*a,a);
   }`;
  const pr=gl.createProgram();
  for(const [kind,src]of [[gl.VERTEX_SHADER,vert],[gl.FRAGMENT_SHADER,frag]]){let s=gl.createShader(kind);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));gl.attachShader(pr,s)}
  gl.linkProgram(pr);if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(pr));
  const arr=[],tau=Math.PI*2;
  for(let i=0;i<25;i++){
   const major=i<3,minor=i>=9;
   const seed=major?2.83+i*tau/3:minor?i*2.4:2.83+(i-3+Math.floor((i-3)/2)+1)*tau/9;
   const unit=[seed,major?.047:minor?.003+.006*(1+Math.cos(i*8))*.5:.019+.005*Math.sin(i*7),major?1:0,minor?.084*Math.sin(i*9):.018*Math.cos(i*3)];
   function tri(a,b,c,part){
    const [x,y,z]=b.map((v,j)=>v-a[j]),[u,w,t]=c.map((v,j)=>v-a[j]);
    let n=[y*t-z*w,z*u-x*t,x*w-y*u];const h=Math.hypot(...n);if(!h)return;
    const sign=n.reduce((q,v,j)=>q+v*(a[j]+b[j]+c[j]),0)<0?-1:1;
    for(const p of [a,b,c])arr.push(...p,...n.map(v=>sign*v/h),...unit,part);
   }
   if(!minor){tri([-1,-1,0],[1,-1,0],[1,1,0],0);tri([-1,-1,0],[-1,1,0],[1,1,0],0)}
   const sides=major?6:minor?4:5;
   const point=(a,r,y)=>[r*Math.cos(a),y,r*Math.sin(a)];
   function band(a,b,y1,r1,y2,r2,part,twist=0){
    const A=point(a,r1,y1),B=point(b,r1,y1),C=point(b+twist,r2,y2),D=point(a+twist,r2,y2);
    tri(A,B,C,part);tri(C,D,A,part);
   }
   for(let j=0;j<sides;j++){
    const a=j*tau/sides,b=(j+1)*tau/sides;
    for(const k of [-1,1])band(a,b,0,minor?.31:.31,k*(minor?.84:.65),0,1);
   }
   if(minor)continue;
   for(let j=0;j<sides;j++){
    const a=j*tau/sides,b=(j+1)*tau/sides;
    for(const k of [-1,1]){
     band(a,b,0,.54,k*.33,.47,2,k*.15);
     band(a+k*.15,b+k*.15,k*.33,.47,k*1.16,.034,2);
     band(a+k*.15,a+k*.15+.044,k*.33,.478,k*1.16,.045,3);
    }
   }
   for(let j=0;j<sides;j++){
    const a=j*tau/sides,b=(j+1)*tau/sides;
    for(const k of [-1,1]){
     band(a,b,k*.13,.575,k*.217,.56,4);
     band(a,b,k*.126,.58,k*.092,.59,5);
     if(!major)continue;
     const p=a+k*.15;
     band(p-.138,p+.138,k*.215,.58,k*.481,.47,4);
     band(p-.082,p+.082,k*.48,.47,k*1.16,.111,4);
     band(p-.066,p+.066,k*.283,.56,k*.402,.516,5);
     band(a,b,k*1.07,.13,k*1.34,0,5);
     band(a,b,k*.04,.692,k*.085,.692,4);
    }
   }
   tri([-1,-1,0],[1,-1,0],[1,1,0],6);tri([-1,-1,0],[-1,1,0],[1,1,0],6);
  }
  const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(arr),gl.STATIC_DRAW);
  const attr=['point','normal','unit','kind'].map(k=>gl.getAttribLocation(pr,k)),loc=['pivot','aspect','t','mouse'].map(k=>gl.getUniformLocation(pr,k));
  const count=arr.length/11;arr.length=0;
  return ()=>{
   gl.useProgram(pr);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
   attr.forEach((id,i)=>{gl.enableVertexAttribArray(id);gl.vertexAttribPointer(id,[3,3,4,1][i],gl.FLOAT,false,44,[0,12,24,40][i])});
   gl.uniform2f(loc[0],box[0]+center[0]*box[2]+.085*box[3]*innerHeight/innerWidth,box[1]+drop+(center[1]+.024)*box[3]);
   gl.uniform2f(loc[1],box[3]*innerHeight/innerWidth,box[3]);gl.uniform1f(loc[2],phase);gl.uniform2f(loc[3],mx,my);
   gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.drawArrays(gl.TRIANGLES,0,count);
   gl.disable(gl.BLEND);attr.forEach(id=>gl.disableVertexAttribArray(id));
  };
 }
 let hullSet,rotors,loadingHull,loadingRing,uploaded=false,spin,started=null;
 async function frames(name){
  const key=name==='centrifuge'?'novaRotors':name+'Frames';
  if(!window[key])await new Promise((resolve,reject)=>{
   const script=document.createElement('script');script.src='nova/'+name+'.js?v=p27';
   const done=fn=>()=>{clearTimeout(timer);script.remove();fn()};
   const timer=setTimeout(done(reject),30000);script.onload=done(resolve);script.onerror=done(reject);document.head.append(script);
  });
  const urls=window[key];delete window[key];
  if(name==='centrifuge'){
   const depth=new Image();depth.src=urls.depth;await depth.decode();return {...urls,depth};
  }
  return Promise.all(urls.map(url=>{const img=new Image();img.src=url;return img.decode().then(()=>img)}));
 }
 async function prepare(){
  if(!gl||!render||gl.isContextLost())throw Error('WebGL');
  loadingHull??=frames('voyager').then(images=>{hullSet=images}).catch(e=>{loadingHull=null;throw e});
  loadingRing??=frames('centrifuge').then(data=>{rotors=data}).catch(e=>{loadingRing=null;throw e});
  await Promise.all([loadingHull,loadingRing]);
  spin??=window.makeCentrifuge(gl,rotors);
  const deadline=performance.now()+16000;
  while(!ready&&!gl.isContextLost()&&performance.now()<deadline)await new Promise(resolve=>setTimeout(resolve,90));
  if(!ready||gl.isContextLost())throw Error('Sky unavailable');
 }
 function material(unit){
  gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
  for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
 }
 function transit(loc){
  if(started===null){gl.uniform4f(loc.passage,0,0,0,0);return}
  if(!uploaded){
   gl.activeTexture(gl.TEXTURE1);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,hullSet[0]);
   gl.activeTexture(gl.TEXTURE0);uploaded=true;
  }
  gl.uniform1f(loc.spinReady,spin?1:0);
  // Project a straight outbound course. Depth changes both scale and screen velocity.
  const age=(performance.now()-started)/1000,u=(age-2.2)/18.8,aspect=innerHeight/innerWidth;
  const depth=1+.22*(u-.52),progress=u*1.106/depth;
  const span=Math.min(petite?1.62:1.055,aspect*1.56),width=span/depth;
  const x=progress+(progress-.5)*span*.93-.04,y=(petite?.26:.323)-progress*(petite?.05:.109)+.006*pitch;
  gl.uniform4f(loc.passage,x,y,width,age);
 }
 function setup(){
  const program=gl.createProgram();
  for(const [kind,src] of [[gl.VERTEX_SHADER,vert],[gl.FRAGMENT_SHADER,frag]]){
   const sh=gl.createShader(kind);gl.shaderSource(sh,src);gl.compileShader(sh);
   if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));gl.attachShader(program,sh)
  }
  gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);
  const pos=gl.getAttribLocation(program,'p'),loc=Object.fromEntries('rect visor aim ratio t focus travel flash mode gravity energy solar burst orbitView hull rotor passage spinReady'.split(' ').map(k=>[k,gl.getUniformLocation(program,k)]));
  const screenBuffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,screenBuffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);gl.enableVertexAttribArray(pos);gl.vertexAttribPointer(pos,2,gl.FLOAT,false,0,0);
  texture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,texture);
  for(let k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  uploaded=false;spin=null;material(1);material(2);gl.activeTexture(gl.TEXTURE0);
  gl.uniform1i(loc.hull,1);gl.uniform1i(loc.rotor,2);
  const rocks=satellites();
  render=()=>{
   if(started!==null&&rotors){spin??=window.makeCentrifuge(gl,rotors);spin((performance.now()-started)/1000)}
   gl.useProgram(program);gl.bindBuffer(gl.ARRAY_BUFFER,screenBuffer);gl.enableVertexAttribArray(pos);gl.vertexAttribPointer(pos,2,gl.FLOAT,false,0,0);
   const map=document.body.dataset.view==='atlas'&&!document.body.classList.contains('outbound');
   const shift=petite&&started!==null?.11:0;
   drop=frozen||map||amount>0?0:drop+(shift-drop)*.084;
   gl.uniform2f(loc.orbitView,mapBox[4]||.72,mapBox[5]||0);
   gl.uniform4fv(loc.rect,map?mapBox.slice(0,4):[box[0],box[1]+drop,box[2],box[3]]);gl.uniform2fv(loc.visor,center);gl.uniform2f(loc.aim,turn,pitch);gl.uniform2f(loc.ratio,petite?1330/1100:16/9,innerHeight/innerWidth);
   gl.uniform1f(loc.t,phase);gl.uniform1f(loc.focus,lock);gl.uniform1f(loc.travel,amount);gl.uniform1f(loc.flash,light);gl.uniform1f(loc.mode,+map);
   gl.uniform1f(loc.gravity,gravity);gl.uniform1f(loc.energy,energy);gl.uniform1f(loc.solar,solar);gl.uniform1f(loc.burst,burst);
   transit(loc);gl.drawArrays(gl.TRIANGLES,0,3);if(!map&&amount<.18)rocks();canvas.dataset.ready='yes';
  };
 }
 let drop=0,mapBox=[0,0,1,1],src='';
 function measure(){
  const w=innerWidth,h=innerHeight,dpr=Math.min(1.5,devicePixelRatio,1920/w,1450/h)*(window.novaScale||1);
  canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);gl?.viewport(0,0,canvas.width,canvas.height);
  petite=matchMedia('(max-aspect-ratio:4/5)').matches;const narrow=w/h<=1.25;
  const ratio=petite?1330/1100:16/9, bh=petite?.59*h:h, sw=Math.max(w,bh*ratio)*1.04,sh=sw/ratio;
  const x=(w-sw)*(petite?.63:narrow?.62:.54),y=petite?63:(h-sh)*(narrow?.30:.35)+.03*h;
  box=[x/w,y/h,sw/w,sh/h];center=petite?[.468,.38]:[.65,.365];
  const cx=x+sw*center[0],cy=y+sh*center[1];hot.style.left=cx+'px';hot.style.top=cy+'px';document.body.style.setProperty('--cx',cx+'px');document.body.style.setProperty('--cy',cy+'px');
  const key=petite?'visor':w>1920?'wide':'orbit';if(render&&src!==key){src=key;ready=false;delete canvas.dataset.ready;
   const img=new Image();img.onload=()=>{if(key!==src)return;try{gl.bindTexture(gl.TEXTURE_2D,texture);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);ready=true;wake()}catch(err){console.warn(err.message)}};
   if(location.protocol==='file:'){
    // 本地双击时浏览器不允许文件纹理跨源上传，单独加载原图的无损字节封装。
    const tag=document.createElement('script');const local=petite?'visor':'orbit';tag.src='eclipse/'+local+'.js';tag.onload=()=>{img.src=window['local_'+local];delete window['local_'+local];tag.remove()};document.head.append(tag);
    }else{
    const fallback=petite?'prism/visor.webp':'prism/orbit.webp';
    img.onerror=()=>{img.onerror=null;if(key===src)img.src=fallback};
    img.src=petite?'nova/arrival-m.webp':key==='wide'?fallback:'nova/arrival.webp';
   }
  }
  wake();
 }
 const tick=novaClock();
 function run(now){frame=0;if(!ready||!render||document.hidden||document.querySelector('dialog').open)return;
  if(!['home','atlas'].includes(document.body.dataset.view)&&!document.body.classList.contains('outbound'))return;
  if(!frozen&&!tick(now,novaInterval(now))){wake();return}
  const dt=Math.min(.075,(now-prev)*.001);prev=now;if(!frozen){phase+=dt;turn+=(tx-turn)*.082;pitch+=(ty-pitch)*.082;lock+=(Number(hot.matches(':hover,:focus-visible'))-lock)*.1;light=Math.max(0,light-dt*1.7)}
  render();if(!frozen)wake();
 }
 function wake(){if(!frame)frame=requestAnimationFrame(run)}
 addEventListener('parallax',e=>{[tx,ty]=e.detail});
 addEventListener('pointermove',e=>{mx=e.clientX/innerWidth;my=e.clientY/innerHeight;tx=mx*2-1;ty=my*2-1});
 document.addEventListener('pointerleave',()=>{tx=ty=0;mx=my=-5});document.addEventListener('visibilitychange',wake);document.querySelector('dialog').addEventListener('close',wake);
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();ready=false;delete canvas.dataset.ready});canvas.addEventListener('webglcontextrestored',()=>{src='';setup();measure()});
 if(gl)try{setup()}catch(e){console.warn('光学层回退',e.message)}
 addEventListener('resize',measure);addEventListener('resolution',measure);measure();
 return {wake,prepare,set voyage(at){started=at;wake()},get voyage(){return started},set gravity(x){gravity=x;wake()},set sun(x){solar=x;wake()},set energy(x){energy=x},set burst(x){burst=x;wake()},flash(){light=1;wake()},set map(r){mapBox=r;wake()},set travel(v){amount=v;wake()},pause(stop){frozen=stop;if(stop)turn=pitch=light=lock=0;wake()}};
})();
