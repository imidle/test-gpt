// Small WebGL 2 renderer. World units are metres, +Y is up and the car faces -Z.
export const PI=Math.PI, TAU=PI*2, sin=Math.sin,cos=Math.cos;
export const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), lerp=(a,b,t)=>a+(b-a)*t;
export const angle=a=>Math.atan2(sin(a),cos(a)), mixAngle=(a,b,t)=>a+angle(b-a)*t;
export const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export function rng(seed){return ()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)}
const sub=(a,b)=>a.map((x,i)=>x-b[i]);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const norm=a=>{const len=Math.hypot(...a)||1;return a.map(x=>x/len)};
export function mult(a,b){
 const m=new Float32Array(16);
 for(let i=0;i<16;i+=4)for(let j=0;j<4;j++)m[i+j]=a[j]*b[i]+a[j+4]*b[i+1]+a[j+8]*b[i+2]+a[j+12]*b[i+3];
 return m
}
export function pose(x=0,y=0,z=0,h=0,p=0,r=0,s=1){
 const a=cos(h),b=sin(h),c=cos(p),d=sin(p),e=cos(r),f=sin(r);
 // Ry(-heading) * Rx(pitch) * Rz(roll)
 return new Float32Array([(a*e-b*d*f)*s,c*f*s,(b*e+a*d*f)*s,0,(-a*f-b*d*e)*s,c*e*s,(-b*f+a*d*e)*s,0,-b*c*s,-d*s,a*c*s,0,x,y,z,1])
}
const I=pose();
const point=(m,[x,y,z])=>[x*m[0]+y*m[4]+z*m[8]+m[12],x*m[1]+y*m[5]+z*m[9]+m[13],x*m[2]+y*m[6]+z*m[10]+m[14]];
const colors=new Map();
function rgb(col){
 if(Array.isArray(col))return col;
 if(!colors.has(col)){const n=typeof col=='string'?parseInt(col.replace('#',''),16):col;colors.set(col,[(n>>16&255)/255,(n>>8&255)/255,(n&255)/255])}
 return colors.get(col)
}
export const shade=(c,k)=>rgb(c).map(t=>t*k);
// Materials: 0 matte, 1 light, 2 paint, 3 glass, 4 track, 5 tower, 6 water,
// 7 paving, 8 sign, 9 radial shadow, 10 halo, 11 grass, 12 chrome, 13 cobbles.
export class Batch{
 constructor(){this.v=[];this.m=I}
 at(x,y,z,h,fn,p=0,r=0,s=1){const old=this.m;this.m=mult(old,pose(x,y,z,h,p,r,s));fn(this);this.m=old;return this}
 face(pts,c,k=0,uv=null){
  const a=pts.map(q=>point(this.m,q)),n=norm(cross(sub(a[1],a[0]),sub(a[2],a[0]))),co=rgb(c);
  const u=uv||[[0,0],[1,0],[1,1],[0,1]];
  for(const j of a.length==3?[0,1,2]:[0,1,2,0,2,3])this.v.push(...a[j],...n,...co,k,...u[j]);
  return this
 }
 box(x,y,z,w,h,d,c,k=0){
  const x0=x-w/2,x1=x+w/2,y0=y-h/2,y1=y+h/2,z0=z-d/2,z1=z+d/2,
   a=[x0,y0,z0],b=[x1,y0,z0],e=[x0,y1,z0],f=[x1,y1,z0],g=[x0,y0,z1],l=[x1,y0,z1],m=[x0,y1,z1],n=[x1,y1,z1];
  this.face([a,e,f,b],c,k).face([g,l,n,m],c,k).face([a,g,m,e],c,k).face([b,f,n,l],c,k).face([e,m,n,f],c,k).face([a,b,l,g],c,k);return this
 }
 floor(x,y,z,w,d,c,k=0){
  return this.face([[x-w/2,y,z-d/2],[x+w/2,y,z-d/2],[x+w/2,y,z+d/2],[x-w/2,y,z+d/2]],c,k)
 }
 // Connect polygonal cross sections. Used for vehicle panels, cloth, towers and hair.
 hull(rings,c,k=0,caps=true){
  const n=rings[0].length;
  for(let j=1;j<rings.length;j++)for(let i=0;i<n;i++){
   const a=rings[j-1],b=rings[j],l=(i+1)%n;
   this.face([a[i],a[l],b[l],b[i]],c,k)
  }
  if(caps)for(const a of [rings[0],rings.at(-1)])for(let j=1;j<n-1;j++)this.face([a[0],a[j],a[j+1]],c,k);
  return this
 }
 lathe(x,y,z,list,c,k=0,n=12,off=0,caps=true){
  return this.hull(list.map(([dy,w,d=w,dx=0,dz=0])=>Array.from({length:n},(_,i)=>[x+dx+cos(TAU*i/n+off)*w,y+dy,z+dz+sin(TAU*i/n+off)*d])),c,k,caps)
 }
 cyl(x,y,z,r,h,c,k=0,n=12,top=r){return this.lathe(x,y,z,[[-h/2,r],[h/2,top]],c,k,n)}
 oval(x,y,z,w,h,d,c,k=0,n=10,t=6){
  return this.lathe(x,y,z,Array.from({length:t+1},(_,i)=>{let a=(i/t-.5)*PI;return [h*sin(a),w*cos(a),d*cos(a)]}),c,k,n,0,false)
 }
 beam(a,b,w,c,k=0,d=w){
  const l=sub(b,a),len=Math.hypot(...l),mid=a.map((v,i)=>(v+b[i])/2);
  return this.at(...mid,Math.atan2(l[0],-l[2]),o=>o.box(0,0,0,w,d,len,c,k),Math.atan2(l[1],Math.hypot(l[0],l[2])))
 }
 // Text is normally visible from +Z.
 sign(id,x,y,z,w,h,tint=0xffffff){
  const i=labels.indexOf(id);if(i<0)return this;
  const a=(i%4)/4,b=Math.floor(i/4)/8;
  return this.face([[x-w/2,y+h/2,z],[x+w/2,y+h/2,z],[x+w/2,y-h/2,z],[x-w/2,y-h/2,z]],tint,8,[[a,b],[a+.25,b],[a+.25,b+.125],[a,b+.125]])
 }
}
const labels=['RUSHLINE','07','23','81','VALDORIA','NEON BAY','PORTO VISTA','START','PIT STOP','EXPRESS','ARCADE','MOTEL','TURBO','CAFE','AURORA','SKYLINE','NOVA','ION','PIER 8','MARKET','HOTEL','R','RALLY','PORTO','GO!','?','DELIVERY','FINISH','GARAGE','COURSE 01','COURSE 02','VISTA'];
function atlas(gl){
 const el=document.createElement('canvas');el.width=2048;el.height=1024;
 const c=el.getContext('2d');c.textAlign='center';c.textBaseline='middle';c.fillStyle='white';
 labels.forEach((s,i)=>{c.font='italic 1000 110px Arial, sans-serif';c.fillText(s,(i%4)*512+256,Math.floor(i/4)*128+70,480)});
 const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,el);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
}
const common=`#version 300 es
precision highp float;
precision highp int;
uniform vec3 eye, lightDir, fogColor;
uniform float tick, night, fogDist;
float hash(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
float noise(vec2 p){vec2 f=fract(p);f=f*f*(3.-2.*f);p=floor(p);return mix(mix(hash(p),hash(p+vec2(1.,0.)),f.x),mix(hash(p+vec2(0.,1.)),hash(p+vec2(1.,1.)),f.x),f.y);}
`;
const vertex=`#version 300 es
precision highp float;
precision highp int;
layout(location=0) in vec3 pos;
layout(location=1) in vec3 normal;
layout(location=2) in vec3 color;
layout(location=3) in float kind;
layout(location=4) in vec2 uv;
uniform mat4 model,vp;
out vec3 P,N,C;
flat out int K;
out vec2 U;
void main(){
 vec4 world=model*vec4(pos,1.);P=world.xyz;N=mat3(model)*normal;C=color;U=uv;K=int(kind+.5);gl_Position=vp*world;
}`;
const fragment=common+`
in vec3 P,N,C;
flat in int K;
in vec2 U;
out vec4 outColor;
uniform sampler2D lettering;
uniform vec3 tint;
uniform float opacity;
void main(){
 vec3 V=eye-P;float depth=length(V);V=normalize(V);
 vec3 n=normalize(N);if(dot(n,V)<0.)n=-n;
 float diff=max(0.,dot(n,lightDir)), up=n.y*.5+.5;
 vec3 amb=mix(vec3(.37,.39,.54),vec3(.81,.87,.98),up);
 amb=mix(amb,amb*vec3(.65,.59,.85),night);
 vec3 sun=mix(vec3(.49,.42,.29),vec3(.33,.31,.56),night);
 vec3 base=C*tint;
 vec3 col=base*(amb+sun*diff);
 float alpha=opacity;
 if(K==1){col=base;}
 if(K==2||K==3||K==12){
   vec3 R=reflect(-V,n);
   float rim=pow(1.-max(0.,dot(n,V)),3.);
   float spec=pow(max(0.,dot(n,normalize(lightDir+V))),42.);
   float band=smoothstep(.0,.07,R.y)-smoothstep(.23,.39,R.y);
   float line=1.-smoothstep(.01,.065,abs(R.y-.68));
   vec3 sky=mix(vec3(.49,.75,1.),vec3(.35,.42,.95),night);
   if(K==2)col=col*(.85+.22*up)+sky*(.17*band+.08*line+.29*rim)+spec*.8;
   if(K==3)col=base*(.62+max(R.y,0.)*.45)+sky*(.09+.27*band+.13*line+.45*rim)+spec*.6;
   if(K==12)col=mix(base*.42,base*1.12,smoothstep(-.05,.03,R.y))+sky*(.25*band+.24*rim)+spec;
 }
 if(K==4||K==7||K==11||K==13){
   vec2 st=P.xz;
   float grain=hash(floor(st*28.));
   float weather=noise(st*.51)-.5;
   col*=1.+weather*.094+(grain-.5)*.10*(1.-smoothstep(8.,38.,depth));
   if(K==7||K==13){
    vec2 tile=st*(K==13?vec2(1.1,1.85):vec2(.6));tile.x+=mod(floor(tile.y),2.)*.5;
    vec2 edge=abs(fract(tile)-.5);
    float seam=smoothstep(.456,.492,max(edge.x,edge.y));
    col*=1.+((hash(floor(tile))-.5)*.125-seam*.22)*(1.-smoothstep(15.,58.,depth));
   }
   if(K==4&&night>.5){
     float shine=pow(1.-clamp(n.y*V.y,0.,1.),2.)*noise(st*vec2(.31,.11));
     col+=mix(vec3(.02,.45,.62),vec3(.62,.04,.44),noise(st*.08))*shine*.36;
   }
   if(K==11)col*=.95+.22*noise(st*.18);
 }
 if(K==5&&abs(n.y)<.5){
   vec2 q=vec2((P.x+P.z)*.7,P.y*.47);
   float v=hash(floor(q));vec2 f=fract(q);
   float edge=max(abs(f.x-.5)*1.4,abs(f.y-.5)*1.7);
   vec3 pane=mix(vec3(.04,.14,.26),vec3(.01,.055,.16),night);
   pane+=mix(vec3(.45,.89,1.),vec3(1.,.39,.62),step(.85,v))*step(.56,v)*(.4+.6*v);
   if(night<.5)pane=mix(vec3(.13,.28,.42),vec3(.58,.85,.93),v*.88);
   col=mix(col,pane,1.-smoothstep(.42,.49,edge));
 }
 if(K==6){
   float wave=noise(P.xz*vec2(.42,1.54)+vec2(tick*.57,tick*.33));
   col=mix(base,fogColor,.22*wave+.2*(1.-V.y))+vec3(.35,.41,.43)*smoothstep(.77,.84,wave);
 }
 if(K==8){if(texture(lettering,U).a<.45)discard;col=base;}
 if(K==9||K==10){
   float d=length((U-.5)*2.);
   alpha*=K==9?1.-smoothstep(.28,1.,d):pow(1.-min(1.,d),2.);
   col=base;
 }
 float fog=smoothstep(fogDist*.12,fogDist,depth);
 col=mix(col,fogColor,fog);
 outColor=vec4(col,alpha);
}`;
const skyVS=`#version 300 es
out vec2 pos;
void main(){pos=vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.;gl_Position=vec4(pos,.99999,1.);}`;
const skyFS=common+`
in vec2 pos;out vec4 result;
uniform vec3 rightV,upV,frontV,topColor;
void main(){
 vec3 d=normalize(frontV+rightV*pos.x+upV*pos.y);
 float t=max(.0,d.y);
 vec3 c=mix(fogColor,topColor,smoothstep(.0,.68,pow(t,.8)));
 float r=distance(d,lightDir);
 if(night<.5){
   vec2 q=d.xz/(.035+t)*2.3+vec2(tick*.011,0.);
   float cloud=noise(q)*.61+noise(q*2.65)*.25+noise(q*5.8)*.14;
   c=mix(c,vec3(1.,.978,.938),smoothstep(.545,.71,cloud)*smoothstep(.01,.18,t)*.92);
   c+=vec3(1.,.79,.44)*(.29*exp(-r*5.)+1.-smoothstep(.064,.067,r));
 }else{
   float star=step(.997,hash(floor(d.xy*380.+d.z*100.)));
   c+=star*smoothstep(.16,.4,t)*.64;
   c+=vec3(1.,.14,.42)*exp(-r*6.)*.8;
   if(r<.128&&fract(t*58.)>.2)c=mix(vec3(1.,.1,.48),vec3(1.,.75,.32),smoothstep(.09,.35,t));
 }
 result=vec4(c,1.);
}`;
function program(gl,vs,fs){
 const p=gl.createProgram();
 for(const [type,src] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
  const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);
  if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
  gl.attachShader(p,s);gl.deleteShader(s)
 }
 gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
 const u={};for(let i=0;i<gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i++){const key=gl.getActiveUniform(p,i).name;u[key]=gl.getUniformLocation(p,key)}
 return {p,u}
}
export class Engine{
 constructor(canvas){
  const gl=canvas.getContext('webgl2',{antialias:true,alpha:true,premultipliedAlpha:false});
  if(!gl)throw Error('WebGL 2 tidak tersedia. Aktifkan akselerasi grafis di peramban.');
  this.gl=gl;this.canvas=canvas;this.main=program(gl,vertex,fragment);this.sky=program(gl,skyVS,skyFS);atlas(gl);
  gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.clearColor(0,0,0,0);
  this.resolution=1
 }
 mesh(b){
  const gl=this.gl,vao=gl.createVertexArray(),buf=gl.createBuffer();
  gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buf);
  const data=new Float32Array(b.v);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
  let off=0;[3,3,3,1,2].forEach((n,i)=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,48,off);off+=4*n});
  gl.bindVertexArray(null);return {vao,n:data.length/12,free:()=>{gl.deleteBuffer(buf);gl.deleteVertexArray(vao)}}
 }
 begin(eye,at,degrees,time,theme){
  const gl=this.gl,c=this.canvas,dpr=Math.min(devicePixelRatio||1,1.65)*this.resolution;
  let w=Math.max(1,Math.round(c.clientWidth*dpr)),h=Math.max(1,Math.round(c.clientHeight*dpr));
  if(c.width!=w||c.height!=h){c.width=w;c.height=h}
  gl.viewport(0,0,w,h);gl.depthMask(true);gl.disable(gl.BLEND);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  const aspect=w/h,f=1/Math.tan(degrees*PI/360),near=.075,far=680;
  const z=norm(sub(eye,at)),x=norm(cross([0,1,0],z)),y=cross(z,x);
  const view=[x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,eye),-dot(y,eye),-dot(z,eye),1];
  const vp=mult([f/aspect,0,0,0,0,f,0,0,0,0,(far+near)/(near-far),-1,0,0,2*far*near/(near-far),0],view);
  const night=theme===1,garage=theme===-1;
  const light=norm(garage?[-.48,.8,-.36]:night?[.48,.24,-.79]:[.43,.72,-.51]);
  const fog=rgb(night?0x533589:theme===2?0xffe7c4:0xc7edfc);
  this.far=garage?1000:night?270:345;this.eye=eye;this.front=z.map(v=>-v);this.cone=Math.sqrt((1+aspect*aspect)/(1+aspect*aspect+f*f));
  const set=({p,u})=>{gl.useProgram(p);gl.uniform3fv(u.lightDir,light);gl.uniform3fv(u.fogColor,fog);gl.uniform1f(u.night,+night);gl.uniform1f(u.tick,time)};
  if(!garage){
   set(this.sky);const u=this.sky.u;
   gl.uniform3fv(u.topColor,rgb(night?0x090d30:theme===2?0x419fe4:0x348bea));
   gl.uniform3fv(u.rightV,x.map(v=>v*aspect/f));gl.uniform3fv(u.upV,y.map(v=>v/f));gl.uniform3fv(u.frontV,this.front);
   gl.bindVertexArray(null);gl.disable(gl.DEPTH_TEST);gl.drawArrays(gl.TRIANGLES,0,3);gl.enable(gl.DEPTH_TEST)
  }
  set(this.main);const u=this.main.u;
  gl.uniform3fv(u.eye,eye);gl.uniform1f(u.fogDist,this.far);gl.uniformMatrix4fv(u.vp,false,vp)
 }
 visible(x,y,z,r){
  const v=[x-this.eye[0],y-this.eye[1],z-this.eye[2]],d=Math.hypot(...v);
  return d<this.far+r&&dot(v,this.front)>-r&&Math.hypot(...cross(v,this.front))<=this.cone*d+r
 }
 draw(mesh,m=I,tint=0xffffff,alpha=1){
  const gl=this.gl,u=this.main.u;
  gl.uniformMatrix4fv(u.model,false,m);gl.uniform3fv(u.tint,rgb(tint));gl.uniform1f(u.opacity,alpha);
  gl.bindVertexArray(mesh.vao);gl.drawArrays(gl.TRIANGLES,0,mesh.n)
 }
 blend(mode=1){
  const gl=this.gl;
  if(!mode){gl.disable(gl.BLEND);gl.depthMask(true);return}
  gl.enable(gl.BLEND);gl.depthMask(false);gl.blendFuncSeparate(gl.SRC_ALPHA,mode===2?gl.ONE:gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA)
 }
}

