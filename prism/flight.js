// 视差、轨迹与穿越：GPU 在三维空间内投影粒子，同一条路径上做速度拉伸。
// Keep the refresh monitor uncapped; only the individual renderers coast when idle.
let activeUntil=performance.now()+5500;
function renewScene(){activeUntil=performance.now()+5000}
for(const type of ['pointermove','pointerdown','keydown','wheel','room','motionchange','parallax','resolution','visibilitychange'])
 addEventListener(type,renewScene,{passive:true});
function novaInterval(now,ambient=false){
 const min=window.novaFrame??15,b=document.body;
 if(b.classList.contains('outbound'))return min;
 if(b.dataset.phenomenon)return ambient?Math.max(31,min):min;
 if(now<activeUntil||b.classList.contains('tracking')||b.classList.contains('surveying'))return min;
 if(ambient&&now-activeUntil>25000)return Math.max(min,1000/15);
 return Math.max(min,ambient?50:1000/24);
}
// Carry fractional frame time across refreshes: a 120/165 Hz panel need not
// wait an extra full refresh on every frame. Never catch up after a pause.
function novaClock(){
 let due=0,step=-1;
 return (now,ms)=>{
  if(step!==ms||now-due>ms){step=ms;due=now}
  if(now+.55<due)return false;
  due+=ms;return true;
 };
}
// 四个场景共用一个浏览器帧。各层沿用自己的时钟和唤醒条件，下一帧的工作单独排队。
const novaSchedule=(()=>{
 let pending=[],running=[],scheduled=false;
 function dispatch(now){
  scheduled=false;
  const batch=pending;pending=running;running=batch;
  for(const draw of batch){
   try{draw(now)}catch(error){queueMicrotask(()=>{throw error})}
  }
  batch.length=0;
 }
 return draw=>{
  if(!scheduled){scheduled=true;requestAnimationFrame(dispatch)}
  pending.push(draw);return true;
 };
})();
const flight=(()=>{
 const tick=novaClock();
 const $=s=>document.querySelector(s),canvas=$('#space'),root=document.documentElement;
 let skyView=null;
 let gl,draw=null,stopped=false,run=0,t=0,speed=0,burst=0,last=0,x=0,y=0,tx=0,ty=0,down=false;
 const cursor=$('#cursor'),xy=$('#xy'),track=Array.from({length:10},(_,i)=>{const p=document.createElement('u');$('#trail').append(p);return {p,x:-100,y:-100}});
 function setup(){
 gl=canvas.getContext('webgl',{alpha:true,antialias:false,depth:false,powerPreference:'low-power'});if(!gl)return;
  const vertex=`precision highp float;
 attribute vec4 a;uniform float dist,phase,warp,aspect,dpr;uniform vec2 pointer;
 uniform vec4 plane;uniform vec3 orbitView;
 varying float value;varying float color;
 void main(){
  if(plane.z>0.){
   // 星图用屏幕向下的 Y，最后再转到 WebGL 坐标。恒星只闪烁，不沿 Z 轴扑向镜头。
   vec2 uv;float tilt=orbitView.x,turn=orbitView.y;
   float lit=.84+.16*sin(phase*1.22+a.x*15.);
   if(a.w<.52){
    uv=a.yz;
    value=lit*(.21+.54*a.w);gl_PointSize=max(1.,(.83+2.2*a.w)*dpr);
   }else{
    bool nearDust=a.w>.747;
    float r=nearDust?.118+.393*a.y:.16+1.10*a.y;
    float arm=a.x+orbitView.z*(nearDust?1.:.34)+turn*(nearDust?.69:.105);
    float v=sin(arm)*r,u=cos(arm)*r;
    float rise=(a.z-.5)*(nearDust?.115:.24);
    float k=1./(1.-(v*sin(tilt)+rise*cos(tilt))*(nearDust?.676:.21));
    vec2 q=mat2(.9741205,-.22603,.22603,.9741205)*vec2(u,v*cos(tilt)-rise*sin(tilt));
    uv=plane.xy+plane.zw*k*q;
    value=lit*(nearDust?.69:.29)*(.55+.45*a.z);
    gl_PointSize=clamp((1.13+1.77*a.z*a.z)*dpr*k,1.,4.5);
   }
   color=a.w;gl_Position=vec4(uv.x*2.-1.,1.-uv.y*2.,0.,1.);return;
  }
  float z=0.04+fract(a.z-dist*(0.6+a.w*.65));
 float angle=a.x+.03*sin(phase*.19+a.y*5.)+.018*phase+.12*warp;
 float r=.055+1.8*a.y*a.y;
 vec2 p=vec2(cos(angle),sin(angle))*r;
 p+=pointer*.045*(1.-z);p/=z;p.x/=aspect;
 gl_Position=vec4(p,0.,1.);
 gl_PointSize=clamp((.65+a.w*a.w*1.8)*dpr/(z+.19)*(1.+warp*3.),1.,26.);
 value=(.48+.38*sin(phase*1.5+4.9*angle+7.*a.w))*(1.-smoothstep(.72,1.04,z))*smoothstep(.06,.16,z);
 color=a.w;}`;
 const fragment=`precision highp float;varying float color;varying float value;uniform float warp;uniform vec2 view;
 void main(){vec2 p=gl_PointCoord-.5;vec2 v=normalize(gl_FragCoord.xy-view*.5+vec2(.01));v.y=-v.y;
 float l=dot(p,v);float d=length(vec2(l,(p.x*v.y-p.y*v.x)*(1.+6.*warp)));
 float a=(1.-smoothstep(0.,.5,d))*value;
 vec3 rgb=mix(vec3(.27,.83,1.),vec3(.82,.43,1.),step(.73,color));
 gl_FragColor=vec4(rgb*a,a);}`;
 const prog=gl.createProgram();for(const [kind,src] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){const shader=gl.createShader(kind);gl.shaderSource(shader,src);gl.compileShader(shader);if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));gl.attachShader(prog,shader)}
 gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));gl.useProgram(prog);
 const n=innerWidth<750?1050:2600,buf=new Float32Array(n*4);for(let i=0;i<n*4;i++)buf[i]=Math.random()*(i%4===0?6.283:1);
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,buf,gl.STATIC_DRAW);
 const attr=gl.getAttribLocation(prog,'a');gl.enableVertexAttribArray(attr);gl.vertexAttribPointer(attr,4,gl.FLOAT,false,0,0);
 gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.clearColor(0,0,0,0);
 const loc=Object.fromEntries(['view','phase','aspect','pointer','dist','dpr','warp','plane','orbitView'].map(k=>[k,gl.getUniformLocation(prog,k)]));
// 径向穿越线只在镜头加速时绘制；起点和终点使用同一粒子的深度。
 const ray=gl.createProgram();for(const [type,src] of [[gl.VERTEX_SHADER,vertex.replace('attribute vec4 a;','attribute vec4 a;attribute float tail;').replace('p/=z;','p/=(z+warp*tail*.125);').replaceAll('color=a.w;', 'value*=warp*(1.-tail)*.88;color=a.w;')],[gl.FRAGMENT_SHADER,'precision highp float;varying float value;varying float color;void main(){vec3 c=mix(vec3(.28,.86,1.),vec3(.9,.34,1.),step(.72,color));gl_FragColor=vec4(c*value,value);}']]){
  const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));gl.attachShader(ray,s)
 }
 gl.bindAttribLocation(ray,attr,'a');gl.linkProgram(ray);if(!gl.getProgramParameter(ray,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(ray));
 const rl=Object.fromEntries(['phase','dist','pointer','warp','aspect','dpr'].map(k=>[k,gl.getUniformLocation(ray,k)]));
 const normalBuffer=gl.getParameter(gl.ARRAY_BUFFER_BINDING),tails=gl.getAttribLocation(ray,'tail'),rayBuffer=gl.createBuffer(),pairs=new Float32Array(10*n);
 for(let i=0;i<n;i++)for(let a=0;a<=1;a++){pairs.set(buf.subarray(4*i,4*i+4),i*10+a*5);pairs[10*i+a*5+4]=a}
 gl.bindBuffer(gl.ARRAY_BUFFER,rayBuffer);gl.bufferData(gl.ARRAY_BUFFER,pairs,gl.STATIC_DRAW);gl.bindBuffer(gl.ARRAY_BUFFER,normalBuffer);
 function rays(){gl.useProgram(ray);gl.uniform1f(rl.phase,t);gl.uniform1f(rl.warp,burst);gl.uniform1f(rl.dist,speed);gl.uniform2f(rl.pointer,x,-y);gl.uniform1f(rl.aspect,innerWidth/innerHeight);gl.uniform1f(rl.dpr,1);gl.bindBuffer(gl.ARRAY_BUFFER,rayBuffer);gl.enableVertexAttribArray(tails);gl.vertexAttribPointer(attr,4,gl.FLOAT,false,20,0);gl.vertexAttribPointer(tails,1,gl.FLOAT,false,20,16);gl.drawArrays(gl.LINES,0,n*2);gl.disableVertexAttribArray(tails);gl.useProgram(prog);gl.bindBuffer(gl.ARRAY_BUFFER,normalBuffer);gl.vertexAttribPointer(attr,4,gl.FLOAT,false,0,0)}
 function size(){let dpr=Math.min(devicePixelRatio,1.3,1800/innerWidth)*(window.novaScale||1);canvas.width=innerWidth*dpr;canvas.height=innerHeight*dpr;gl.viewport(0,0,canvas.width,canvas.height);gl.uniform2f(loc.view,canvas.width,canvas.height);gl.uniform1f(loc.dpr,dpr);gl.uniform1f(loc.aspect,innerWidth/innerHeight)}
 addEventListener('resolution',size);addEventListener('resize',size);size();draw=()=>{gl.clear(gl.COLOR_BUFFER_BIT);gl.uniform1f(loc.phase,t);gl.uniform1f(loc.dist,speed);gl.uniform1f(loc.warp,burst);const map=document.body.dataset.view==='atlas';
 if(map&&skyView){gl.uniform4f(loc.plane,skyView[0],skyView[1],skyView[2],skyView[3]);gl.uniform3f(loc.orbitView,skyView[4],skyView[5],skyView[6]||0)}
 else gl.uniform4f(loc.plane,0,0,0,0);
 gl.uniform2f(loc.pointer,x,-y);gl.drawArrays(gl.POINTS,0,Math.round(n*(window.novaDensity||1)));if(burst>.02&&!map)rays()};canvas.dataset.ready='true';
 }
 try{setup()}catch(e){console.warn('Particle fallback:',e.message)}
 let mx=-100,my=-100;
 addEventListener('pointermove',e=>{if(stopped||e.pointerType==='touch')return;mx=e.clientX;my=e.clientY;tx=mx/innerWidth*2-1;ty=my/innerHeight*2-1;xy.textContent='X '+String(Math.round(mx)).padStart(4,'0')+'　Y '+String(Math.round(my)).padStart(4,'0');cursor.classList.toggle('hot',!!e.target.closest('button,a,input'));cursor.style.opacity=1});
 addEventListener('parallax',e=>{[tx,ty]=e.detail});
 document.addEventListener('pointerleave',()=>{cursor.style.opacity=0;tx=ty=0;mx=my=-100});
 const frame=now=>{if(stopped||document.hidden||$('#player').open){run=0;return}run=novaSchedule(frame);if(!tick(now,burst>.02?(window.novaFrame??15):novaInterval(now,true)))return;
 const dt=Math.min(.08,(now-last)/1000);last=now;t+=dt;speed+=dt*(.024+burst*1.85);burst=Math.max(0,burst-dt*1.35);
 x+=(tx-x)*.072;y+=(ty-y)*.072;
 if(Math.abs(x-tx)+Math.abs(y-ty)>.0001){root.style.setProperty('--px',(-x*12).toFixed(2)+'px');root.style.setProperty('--py',(-y*9).toFixed(2)+'px')}
 if(Math.abs(mx-track[9].x)+Math.abs(my-track[9].y)>.01||Math.abs(mx-track[0].x)+Math.abs(my-track[0].y)>.01){let sx=mx,sy=my;for(let i=0;i<track.length;i++){let a=track[i];a.x+=(sx-a.x)*.44;a.y+=(sy-a.y)*.44;sx=a.x;sy=a.y;a.p.style.transform='translate3d('+sx+'px,'+sy+'px,0) scale('+(1-i*.09)+')';a.p.style.opacity=Math.min(.7,Math.hypot(mx-sx,my-sy)/40)}cursor.style.transform='translate3d('+track[0].x+'px,'+track[0].y+'px,0)'}
 if(draw)draw();};
 const wake=()=>{if(!stopped&&!run)run=novaSchedule(frame)};document.addEventListener('visibilitychange',wake);$('#player').addEventListener('close',wake);
 return {wake,set map(v){skyView=v},warp:(v=1)=>{burst=v},pause:v=>{stopped=v;if(v){burst=0;root.style.setProperty('--px','0px');root.style.setProperty('--py','0px')}else wake()}};
})();
