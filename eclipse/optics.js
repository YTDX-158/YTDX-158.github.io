// 以已有原画为纹理，在浏览器中计算头盔视差、反射和折射。使用屏幕坐标对齐面罩按钮。
const optics=(()=>{
 const canvas=document.querySelector('#lens'), hot=document.querySelector('#beacon');
 const gl=canvas.getContext('webgl',{alpha:true,antialias:false,depth:false,powerPreference:'low-power'});
 let gravity=0,energy=0,solar=3,burst=0;
 let frame=0,phase=0,prev=0,turn=0,pitch=0,tx=0,ty=0,lock=0,amount=0,light=0,render,texture,box,center,petite,ready=false,frozen=false;
 const vert=`attribute vec2 p;varying vec2 uv;void main(){uv=vec2(.5+.5*p.x,.5-.5*p.y);gl_Position=vec4(p,0.,1.);}`;
 const frag=`precision highp float;
 varying vec2 uv;uniform sampler2D sky;uniform vec4 rect;uniform vec2 visor,aim,ratio;uniform float t,focus,travel,flash,mode,gravity,energy,solar,burst;
 const vec3 ice=vec3(.16,.8,1.0),pink=vec3(.87,.26,1.0);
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
  p=mat2(.97,.24,-.24,.97)*p;
  float d=length(p), r=length(p*vec2(1.,3.2)),a=atan(p.y*3.2,p.x);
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
  vec2 reflectUV=vec2(.18,.37)+lens*vec2(.11,.107)-aim*.057+vec2(.041*sin(.32*t),.019*cos(.39*t));
  col+=texture2D(sky,reflectUV).bgr*mask*(.38+.4*focus+energy*.56);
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
  float line=abs(lens.y+.064*cos(lens.x*3.+t*.7)+.08*aim.y);
  float sweep=abs(fract((lens.x+lens.y*.32)*.21-t*.18)-.5);
  float beam=(.26+.8*focus+3.*travel)*(.04/(.04+line)+.5*exp(-sweep*44.));
  col+=mask*(ice*beam+pink*pow(sweep*2.,8.)*.22);
  float pulse=fract(t*.21+flash*.3);
  col+=ice*.085*exp(-abs(length(v)-pulse*.57)*180.)*(1.-pulse);
  col+=ice*mask*flash+.36*focus*mask*step(.85,fract(uv.y*212.));
  vec2 axis=mat2(.913,.408,-.408,.913)*(((uv-rect.xy)/rect.zw-visor)*vec2(ratio.x,1.)-vec2(.085,.024));
  vec2 belt=axis*vec2(1.,1./.385);float radius=length(belt),ang=atan(belt.y,belt.x);
  float shine=pow(.5+.5*cos(ang*3.-t*1.5),4.);
  float arc=abs(radius-.47);float back=axis.y>0.?1.:smoothstep(.30,.365,length(axis));
  col+=mix(ice,pink,.5+.5*sin(ang*4.+t*.3))*back*(1.-smoothstep(.02,.22,travel))*(.0018/(.0019+arc)*(.38+shine)+.38*exp(-abs(radius-.496)*530.)*step(.6,fract(ang*22.-t*.66)));
  if(travel>.2){vec2 p=(uv-.5)*vec2(1./ratio.y,1.);col=mix(col,jump(p),smoothstep(.2,.56,travel));}
  gl_FragColor=vec4(col,1.);
 }`;
 // 实时八面晶体模型：世界坐标绕轴运行，各面根据旋转法线取反光。
 function satellites(){
  const vert=`precision highp float;
   attribute vec3 point,normal;attribute vec2 seed;
   varying vec3 reflection;varying float visible;
   uniform vec2 pivot,aspect;uniform float t;
   mat2 rot(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
   void main(){
    float a=seed.x+.134*t, z=sin(a), spread=.47+.034*sin(seed.x*11.);
    vec2 pos=rot(-.42)*vec2(spread*cos(a),spread*.385*z);
    mat2 spin=rot(t*.85+seed.x*8.),tilt=rot(seed.x+t*.54);
    vec3 n=normal, v=point;v.xz=spin*v.xz;n.xz=spin*n.xz;v.xy=tilt*v.xy;n.xy=tilt*n.xy;
    float bright=max(0.,dot(n,normalize(vec3(-.7,-.54,.3))));
    reflection=mix(vec3(.07,.21,.57),vec3(.29,.94,1.),bright)+vec3(.85,.14,.92)*max(0.,n.x)+pow(bright,5.);
    visible=(z<0. ? smoothstep(.30,.365,length(pos)):1.)*(.85+.14*z);
    vec2 q=pivot+(pos+v.xy*seed.y*(1.+.26*z))*aspect;
    gl_Position=vec4(q.x*2.-1.,1.-2.*q.y,0.,1.);
   }`;
  const frag=`precision highp float;varying vec3 reflection;varying float visible;
   void main(){gl_FragColor=vec4(reflection*visible,visible);}`;
  const pr=gl.createProgram();
  for(const [kind,src]of [[gl.VERTEX_SHADER,vert],[gl.FRAGMENT_SHADER,frag]]){let s=gl.createShader(kind);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));gl.attachShader(pr,s)}
  gl.linkProgram(pr);if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(pr));
  const arr=[];
  for(let i=0;i<18;i++)for(let y of [-1,1])for(let x of [-1,1])for(let z of [-1,1]){
   const face=[[x*.53,0,0],[0,y*1.53,0],[0,0,z*.53]];if(x*y*z<0)face.reverse();
   for(let p of face)arr.push(...p,x*.686,y*.238,z*.686,i*6.283185/18,.006+.026*Math.pow(.5+.5*Math.sin(i*5.73),4));
  }
  const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(arr),gl.STATIC_DRAW);
  const attr=['point','normal','seed'].map(k=>gl.getAttribLocation(pr,k)),loc=['pivot','aspect','t'].map(k=>gl.getUniformLocation(pr,k));
  return ()=>{
   gl.useProgram(pr);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
   attr.forEach((id,i)=>{gl.enableVertexAttribArray(id);gl.vertexAttribPointer(id,i===2?2:3,gl.FLOAT,false,32,i*12)});
   gl.uniform2f(loc[0],box[0]+center[0]*box[2]+.085*box[3]*innerHeight/innerWidth,box[1]+(center[1]+.024)*box[3]);
   gl.uniform2f(loc[1],box[3]*innerHeight/innerWidth,box[3]);gl.uniform1f(loc[2],phase);
   gl.enable(gl.CULL_FACE);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.drawArrays(gl.TRIANGLES,0,arr.length/8);
   gl.disable(gl.BLEND);gl.disable(gl.CULL_FACE);attr.forEach(id=>gl.disableVertexAttribArray(id));
  };
 }
 function setup(){
  const program=gl.createProgram();
  for(const [kind,src] of [[gl.VERTEX_SHADER,vert],[gl.FRAGMENT_SHADER,frag]]){
   const sh=gl.createShader(kind);gl.shaderSource(sh,src);gl.compileShader(sh);
   if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));gl.attachShader(program,sh)
  }
  gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);
  const pos=gl.getAttribLocation(program,'p'),loc=Object.fromEntries('rect visor aim ratio t focus travel flash mode gravity energy solar burst'.split(' ').map(k=>[k,gl.getUniformLocation(program,k)]));
  const screenBuffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,screenBuffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);gl.enableVertexAttribArray(pos);gl.vertexAttribPointer(pos,2,gl.FLOAT,false,0,0);
  texture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,texture);
  for(let k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  const rocks=satellites();
  render=()=>{
   gl.useProgram(program);gl.bindBuffer(gl.ARRAY_BUFFER,screenBuffer);gl.enableVertexAttribArray(pos);gl.vertexAttribPointer(pos,2,gl.FLOAT,false,0,0);
   const map=document.body.dataset.view==='atlas'&&!document.body.classList.contains('outbound');
   gl.uniform4fv(loc.rect,map?mapBox:box);gl.uniform2fv(loc.visor,center);gl.uniform2f(loc.aim,turn,pitch);gl.uniform2f(loc.ratio,petite?1330/1100:16/9,innerHeight/innerWidth);
   gl.uniform1f(loc.t,phase);gl.uniform1f(loc.focus,lock);gl.uniform1f(loc.travel,amount);gl.uniform1f(loc.flash,light);gl.uniform1f(loc.mode,+map);
   gl.uniform1f(loc.gravity,gravity);gl.uniform1f(loc.energy,energy);gl.uniform1f(loc.solar,solar);gl.uniform1f(loc.burst,burst);
   gl.drawArrays(gl.TRIANGLES,0,3);if(!map&&amount<.18)rocks();canvas.dataset.ready='yes';
  };
 }
 let mapBox=[0,0,1,1],src='';
 function measure(){
  const w=innerWidth,h=innerHeight,dpr=Math.min(1.5,devicePixelRatio,1920/w,1450/h)*(window.novaScale||1);
  canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);gl?.viewport(0,0,canvas.width,canvas.height);
  petite=matchMedia('(max-aspect-ratio:4/5)').matches;const narrow=w/h<=1.25;
  const ratio=petite?1330/1100:16/9, bh=petite?.59*h:h, sw=Math.max(w,bh*ratio)*1.04,sh=sw/ratio;
  const x=(w-sw)*(petite?.63:narrow?.62:.54),y=petite?63:(h-sh)*(narrow?.30:.35)+.03*h;
  box=[x/w,y/h,sw/w,sh/h];center=petite?[.468,.38]:[.65,.365];
  const cx=x+sw*center[0],cy=y+sh*center[1];hot.style.left=cx+'px';hot.style.top=cy+'px';document.body.style.setProperty('--cx',cx+'px');document.body.style.setProperty('--cy',cy+'px');
  const key=petite?'visor':'orbit';if(render&&src!==key){src=key;ready=false;delete canvas.dataset.ready;
   const img=new Image();img.onload=()=>{if(key!==src)return;try{gl.bindTexture(gl.TEXTURE_2D,texture);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);ready=true;wake()}catch(err){console.warn(err.message)}};
   if(location.protocol==='file:'){
    // 本地双击时浏览器不允许文件纹理跨源上传，单独加载原图的无损字节封装。
    const tag=document.createElement('script');tag.src='eclipse/'+key+'.js';tag.onload=()=>{img.src=window['local_'+key];delete window['local_'+key];tag.remove()};document.head.append(tag);
   }else img.src='prism/'+key+'.webp';
  }
  wake();
 }
 function run(now){frame=0;if(!ready||!render||document.hidden||document.querySelector('dialog').open)return;
  if(!['home','atlas'].includes(document.body.dataset.view)&&!document.body.classList.contains('outbound'))return;
  if(!frozen&&now-prev<(window.novaFrame||0)){wake();return}
  const dt=Math.min(.05,(now-prev)*.001);prev=now;if(!frozen){phase+=dt;turn+=(tx-turn)*.082;pitch+=(ty-pitch)*.082;lock+=(Number(hot.matches(':hover,:focus-visible'))-lock)*.1;light=Math.max(0,light-dt*1.7)}
  render();if(!frozen)wake();
 }
 function wake(){if(!frame)frame=requestAnimationFrame(run)}
 addEventListener('parallax',e=>{[tx,ty]=e.detail});
 addEventListener('pointermove',e=>{tx=e.clientX/innerWidth*2-1;ty=e.clientY/innerHeight*2-1});
 document.addEventListener('pointerleave',()=>tx=ty=0);document.addEventListener('visibilitychange',wake);document.querySelector('dialog').addEventListener('close',wake);
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();ready=false;delete canvas.dataset.ready});canvas.addEventListener('webglcontextrestored',()=>{src='';setup();measure()});
 if(gl)try{setup()}catch(e){console.warn('光学层回退',e.message)}
 addEventListener('resize',measure);addEventListener('resolution',measure);measure();
 return {wake,set gravity(x){gravity=x;wake()},set sun(x){solar=x;wake()},set energy(x){energy=x},set burst(x){burst=x;wake()},flash(){light=1;wake()},set map(r){mapBox=r;wake()},set travel(v){amount=v;wake()},pause(stop){frozen=stop;if(stop)turn=pitch=light=lock=0;wake()}};
})();
