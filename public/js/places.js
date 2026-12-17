import {Batch,PI,TAU,pose,sin,cos,clamp,lerp,angle,dist,rng,shade} from './engine.js';
export const arenas=['Valdoria','Neon Bay','Porto Vista'];
const cream=0xffedbf,white=0xf5f6ff,wood=0x654039,slate=0x46425d,blue=0x1749bc,cyan=0x2ceaff,pink=0xff3aa7,yellow=0xffcb32;
export const wrap=(x,n)=>((x%n)+n)%n;
const routes=[
 [[0,0],[0,-77],[24,-122],[86,-128],[129,-98],[141,-42],[191,-8],[236,-27],[278,-21],[301,22],[275,74],[200,88],[154,134],[93,149],[47,124],[55,73],[12,48]],
 [[0,0],[0,-94],[45,-139],[128,-140],[169,-108],[177,-56],[139,-25],[83,-7],[78,38],[117,57],[194,24],[256,16],[296,56],[289,118],[242,169],[165,181],[100,150],[35,139],[-15,104],[-29,59]]
];
// Arc-length lookup keeps physics, opponents, road edges and the map in sync.
export class Circuit{
 constructor(id){
  const keys=routes[id],get=i=>keys[wrap(i,keys.length)];
  const smooth=(a,b,c,d,t)=>b+.5*t*((c-a)+t*((2*a-5*b+4*c-d)+t*(3*b-3*c+d-a)));
  let raw=[],len=0;
  for(let j=0;j<=keys.length*100;j++){
   let i=Math.floor(j/100),t=j/100-i;
   const f=q=>smooth(get(i-1)[q],get(i)[q],get(i+1)[q],get(i+2)[q],t);
   let a={x:f(0),z:f(1)};
   if(j)len+=dist(raw.at(-1),a);
   a.s=len;raw.push(a)
  }
  this.N=Math.round(len);this.p=[];this.width=10.5;
  let j=1;
  for(let i=0;i<this.N;i++){
   let s=i/this.N*len;while(raw[j].s<s)j++;
   const a=raw[j-1],b=raw[j],r=(s-a.s)/(b.s-a.s);
   this.p.push({x:lerp(a.x,b.x,r),z:lerp(a.z,b.z,r)})
  }
  this.p.forEach((p,i)=>{const a=this.p[wrap(i-1,this.N)],b=this.p[(i+1)%this.N];p.h=Math.atan2(b.x-a.x,a.z-b.z)});
  this.pads=[.041,.237,.457,.664,.895].map((r,i)=>({s:Math.round(r*this.N),lane:(i%3-1)*4}));
  this.items=[];
  for(const r of [.116,.337,.55,.772])for(let n=-1;n<=1;n++){
   const s=Math.round(r*this.N);this.items.push({...this.at(s,n*5.4),s,cool:0})
  }
 }
 at(s,d=0){
  const i=Math.floor(s),r=s-i,a=this.p[wrap(i,this.N)],b=this.p[wrap(i+1,this.N)];
  const h=a.h+angle(b.h-a.h)*r;
  return {x:lerp(a.x,b.x,r)+d*cos(h),z:lerp(a.z,b.z,r)+d*sin(h),h}
 }
 nearest(o,prev){
  const start=prev==null?0:Math.round(prev)-17,end=prev==null?this.N:start+35;
  let best=Infinity,s=start;
  for(let i=start;i<end;i++){
   let a=this.p[wrap(i,this.N)],b=this.p[wrap(i+1,this.N)],x=b.x-a.x,z=b.z-a.z;
   const t=clamp(((o.x-a.x)*x+(o.z-a.z)*z)/(x*x+z*z),0,1);
   const dd=(o.x-a.x-t*x)**2+(o.z-a.z-t*z)**2;
   if(dd<best){best=dd;s=i+t}
  }
  const p=this.at(s);
  return {...p,s,d:Math.sqrt(best),lane:(o.x-p.x)*cos(p.h)+(o.z-p.z)*sin(p.h)}
 }
}
function tree(b,r,style=0,urban=false){
 const h=2.6+r()*2.7;
 // Low-profile, faceted shade under the canopy.
 b.lathe(-h*.18,urban ? .024 : -.041,h*.24,[[0,.525*h,.57*h],[.005,.51*h,.55*h]],urban?0x597f47:0x507d37,0,10);
 b.cyl(0,h*.46,0,h*.095,h*.92,wood,0,6,h*.062);
 if(style===1){
  for(let i=0;i<3;i++)b.cyl(0,h*(.73+.361*i),0,h*(.56-i*.085),h*.895,[0x175a51,0x247660,0x399569][i],0,8,.035)
 }else{
  const c=[0x5fa844,0x34904b,0x8db538,0xff9c37,0xfd797f][style===2?4:Math.floor(r()*4)];
  b.oval(0,h*1.24,0,h*.641,h*.69,h*.59,c,0,8,5);
  b.oval(h*.336,h*.976,h*.17,h*.42,h*.435,h*.415,shade(c,1.12),0,7,4)
 }
}
function cottage(b,r){
 let h=4+r()*5,w=3.7+r()*1.4,col=[0xeab451,0xde784b,0xffddac,0xffead0,0xb4d2d6][Math.floor(r()*5)],roof=r()>.5?0xa93e32:0x393f68;
 b.box(0,h/2,0,w*2,h,8,col);
 b.box(0,.532,0,2*w+.11,1.06,8.11,0x998680);
 for(let s of [-1,1]){
  b.face([[-w,h,s*4],[w,h,s*4],[0,h+3.97,s*4]],cream);
  b.beam([0,h+4.1,s*4.13],[s*w,h,s*4.13],.244,wood);
  b.beam([0,h+4.1,s*4.13],[-s*w,h,s*4.13],.244,wood);
  b.face([[0,h+4.25,-4.5],[0,h+4.25,4.5],[s*(w+.62),h-.52,4.5],[s*(w+.62),h-.52,-4.5]],roof);
  b.box(s*w,h/2,0,.25,h,8.22,wood);
  b.box(0,h,s*4.044,w*2,.257,.25,wood);
  b.box(0,h+1.87,s*4.044,.312,3.94,.251,wood);
  b.box(0,1.432,s*4.048,1.914,2.865,.19,wood);
  for(let l of [-1,1]){
   b.box(l*(w-.36),h/2,s*4.03,.245,h,.18,wood);
   b.box(l*1.22,h/2,s*4.03,.202,h,.183,wood);
   for(let y=2.34;y<h-.54;y+=2.93){
    b.box(l*w*.62,y,s*4.09,1.364,1.621,.213,0x273853);
    b.box(l*w*.62,y,s*4.204,.12,1.63,.07,cream);
    b.box(l*w*.62,y,s*4.204,1.37,.099,.076,cream)
   }
  }
 }
 b.box(1.64,h+2,1,1.096,5.72,1.28,0x8c6256);
 b.box(0,3.49,0,2*w+.22,.285,8.274,wood)
}
function turret(b,h,w){
 b.cyl(0,h*.5,0,w,h,0xb3ab9e,0,12,w*.86);
 b.cyl(0,h-.81,0,w*1.04,2.14,0xe2d7bc);
 for(let j=0;j<10;j++)b.at(0,0,0,j*TAU/10,a=>{
  a.box(0,h+.61,w*.91,1.272,1.512,.76,0xdac9ae);
  a.box(0,h-4.69,w*.872,.69,2.486,.497,0x3c3c51)
 });
 b.cyl(0,h+w,0,w*1.16,w*2.43,0x3c5681,0,12,.032);
 b.cyl(0,h+w*2.54,0,.124,4.978,wood,0,6);
 b.face([[0,h+w*2.54,0],[0,h+w*2.54+2.42,0],[4.27,h+w*2.54+1.32,0]],0xe7294e,1)
}
function tower(b,r,h,w,night){
 let c=night?[0x302350,0x1c2751,0x301937,0x2c305d]:[0xffdec4,0xede8df,0x529db4,0xe69c78];
 let neon=night?[cyan,pink,0xb570ff,yellow][Math.floor(r()*4)]:0xfff5e7;
 let base=c[Math.floor(r()*4)];
 b.box(0,h*.5,0,w,h,w,base,5);
 b.box(0,h+1.67,0,w*.725,3.343,w*.74,base);
 b.box(0,h,0,w+.38,.548,w+.38,neon,night?1:0);
 for(let s of [-1,1]){
  b.box(s*(w/2),h*.5,w*.5,.395,h,.36,neon,night?1:0);
  b.box(s*(w/2),h*.5,-w*.5,.395,h,.36,base);
 }
 if(night){
  for(let i=0;i<3;i++)b.box(0,h*.69+i*.92,0,w+.37,.22,w+.378,neon,1);
  b.cyl(0,h+5,0,.156,8,slate,0,6);b.cyl(0,h+9,0,.278,.963,pink,1,6)
 }
 const signs=night?['PIT STOP','ARCADE','MOTEL','TURBO','AURORA','SKYLINE','NOVA','ION']:['CAFE','MARKET','HOTEL','GARAGE','PORTO','VISTA'];
 const sign=signs[Math.floor(r()*signs.length)];
 for(let s of [-1,1])b.at(0,0,0,s>0?0:PI,a=>{
  a.box(0,2.34,w*.5+.091,w*.67,4.68,.282,0x1d3048,3);
  a.box(0,5.53,w*.5+.394,w*.931,2.34,.502,night?0x160f39:blue);
  a.sign(sign,0,5.53,w*.5+.66,w*.84,1.734,neon);
  a.box(0,4.24,w*.5+.816,w,.243,1.726,neon,night?1:0)
 })
}
function arch(b,night,id){
 const c=night?cyan:cream;
 for(let side of [-1,1]){
  b.box(side*10.41,3.86,0,1.12,7.72,1.33,night?0x271e47:wood);
  b.box(side*10.42,3.77,.71,.423,7.54,.265,night?pink:yellow,1);
  if(!night)b.cyl(side*10.385,8.848,0,1.46,3.163,0x992b37,0,8,.01)
 }
 b.box(0,6.853,0,22.014,2.266,1.598,night?0x23194d:blue);
 b.box(0,8.043,0,22.137,.25,1.784,c,1);
 b.box(0,5.72,0,22.137,.235,1.784,night?pink:yellow,1);
 for(let s of [-1,1])b.at(0,0,0,s<0?PI:0,a=>{
  a.sign(id,0,6.88,.814,10.4,1.858,c);
  for(let side of [-1,1])for(let j=0;j<7;j++)for(let i=0;i<3;i++)
   a.box(side*(6.485+j*.569),6.302+i*.55,.812,.571,.552,.026,(j+i)%2==0?white:0x161931,1)
 })
}
function lamp(b,neon=false){
 b.cyl(0,3.163,0,.135,6.326,slate,0,7,.086);
 b.box(0,6.331,.729,.195,.218,1.618,slate);
 b.box(0,6.18,1.298,.521,.196,1.367,neon?cyan:cream,1)
}
function fountain(b){
 b.cyl(0,.43,0,6,.82,cream,0,32);b.cyl(0,.86,0,5.54,.078,0x339bd4,6,32);
 b.cyl(0,1.91,0,1.039,2.188,0xfff1ce,0,12,.649);
 b.cyl(0,3.12,0,1.142,.901,cream,0,20,2.394);
 b.cyl(0,3.603,0,2.29,.13,0x209aed,6,24);
 b.oval(0,4.73,0,.637,1.484,.656,0x56cfff,6);
 for(let j=0;j<10;j++)b.at(0,0,0,j*TAU/10,o=>{
  o.beam([0,3.52,2],[0,.932,3.014],.142,0x6cdaff,1);
  o.beam([0,.93,4.751],[0,3.548,2.005],.108,0x9fecff,1)
 })
}
export const gems=[[-13,14],[23,-55],[-76,-114],[-112,55],[160,0],[62,85],[-164,-22],[0,-161],[121,-164],[-61,160],[164,118],[-29,-37]].map(([x,z])=>({x,z}));
export const stops=[{x:-7,z:-15,label:'EXPRESS'},{x:117,z:-109,label:'MARKET'},{x:-107,z:-115,label:'CAFE'},{x:-113,z:105,label:'PIER 8'},{x:113,z:105,label:'HOTEL'}];
export class Place{
 constructor(g,id){
  this.g=g;this.id=id;this.r=rng(6009+id);this.groups=[];this.tiles=new Map();this.walls=[];
  this.fixed=new Batch();this.skyline();
  if(id<2)this.race();else this.city();
  this.base=g.mesh(this.fixed);this.fixed=null;
  for(const t of this.tiles.values())this.flush(t);this.tiles.clear()
 }
 flush(t){if(t.b.v.length)this.groups.push({x:t.x,z:t.z,r:t.r,y:t.y,mesh:this.g.mesh(t.b)});t.b=new Batch()}
 tile(x,z,tall=false){
  const i=Math.floor(x/46),j=Math.floor(z/46),k=i+','+j+','+tall;
  let t=this.tiles.get(k);
  if(!t){t={x:i*46+23,z:j*46+23,r:tall?101:55,y:tall?43:6,b:new Batch()};this.tiles.set(k,t)}
  if(t.b.v.length>104000)this.flush(t);
  return t.b
 }
 prop(x,z,h,fn,tall=false,y=0){this.tile(x,z,tall).at(x,y,z,h,fn)}
 free(){this.base.free();for(let o of this.groups)o.mesh.free();this.wheel?.free()}
 draw(time){
  const g=this.g;g.draw(this.base);
  for(const o of this.groups)if(g.visible(o.x,o.y,o.z,o.r))g.draw(o.mesh);
  if(this.wheel)g.draw(this.wheel,pose(144,19,144,-.55,0,time*.098))
 }
 skyline(){
  const {fixed:b,r,id}=this;
  if(id===2){
   b.floor(0,-.924,0,1410,1410,0x1d9fc1,6);
   b.box(0,-1.54,0,354,3.02,354,0x838696);
   b.floor(0,-.023,0,354,354,0xdacbab,7)
  }else b.floor(137,-.053,0,1440,1440,id===0?0x80b44c:0x161539,id===0?11:7);
  if(id===1)return;
  for(let i=0;i<62;i++){
   const a=i*TAU/62,l=id===0?278+r()*87:310+r()*54,h=35+r()*78;
   const x=(id===0?142:0)+l*cos(a),z=l*sin(a);
   if(id===2&&i%11<5)continue;
   b.lathe(x,-3,z,[[0,42+r()*42],[h*.59,30],[h*.71,24],[h,.18]],i%3===0?0x688a87:0x739097,0,7);
   if(h>82)b.cyl(x,h*.858-3,z,23,h*.29,0xfff4eb,0,7,.15)
  }
 }
 race(){
  const {id,r}=this,T=this.track=new Circuit(id),night=id===1,N=T.N,W=T.width;
  const pt=(s,l,y)=>{let a=T.at(s,l);return [a.x,y,a.z]};
  for(let j=0;j<N;j+=2){
   const p=T.at(j),b=this.tile(p.x,p.z),end=Math.min(j+2,N);
   const strip=(l,r,y,c,k=0)=>b.face([pt(j,l,y),pt(j,r,y),pt(end,r,y),pt(end,l,y)],c,k);
   strip(-W,W,0,night?0x303057:0x88776b,night?4:13);
   if(j%10<5)strip(-.098,.098,.018,night?0x8fb9ff:cream,1);
   for(let s of [-1,1]){
    const check=j%8<4;
    const edge=night?(s>0?pink:cyan):(check?0xe44937:white);
    strip(s*(W-1.16),s*W,.016,edge,night?1:0);
    strip(s*(W-1.394),s*(W-1.266),.022,cream,1);
    const rail=(l,lo,hi,c,k)=>b.face([pt(j,s*l,lo),pt(j,s*l,hi),pt(end,s*l,hi),pt(end,s*l,lo)],c,k);
    rail(W,-.07,.79,night?0x222041:wood,0);rail(W-.01,.49,.693,night?edge:cream,night?1:0);
    strip(s*W,s*(W+.48),.79,night?edge:wood,night?1:0);
    if(j%6===0){const q=T.at(j,s*(W+.09));b.at(q.x,0,q.z,q.h,a=>a.box(0,.476,0,.427,1.063,.497,night?0x211e4b:wood))}
   }
  }
  for(let j=0;j<24;j++)for(let i=0;i<3;i++)this.fixed.face([pt(i*.78,(j-12)*.779,.031),pt(i*.78,(j-11)*.779,.031),pt((i+1)*.78,(j-11)*.779,.031),pt((i+1)*.78,(j-12)*.779,.031)],(i+j)%2?white:0x121428);
  for(const pad of T.pads){
   let p=T.at(pad.s,pad.lane);
   this.prop(p.x,p.z,p.h,a=>{
    a.floor(0,.032,0,4.96,5.83,night?0xc336ff:0xff7632,1);
    for(let s of [-1,1])for(let j=-1;j<=1;j++)a.beam([2.27*s,.046,1.63*j+.58],[0,.046,1.63*j-.566],.418,white,1,.012)
   })
  }
  for(let i=0;i<3;i++){
   const q=T.at(i*N/3);this.prop(q.x,q.z,q.h,a=>arch(a,night,i===0?'RUSHLINE':i===1?(night?'NEON BAY':'VALDORIA'):'TURBO'))
  }
  for(let j=6;j<N;j+=14){
   const q=T.at(j),bend=angle(T.at(j+22).h-q.h),sign=bend>0?1:-1;
   if(Math.abs(bend)>.36){
    const a=T.at(j,-11.12*sign);this.prop(a.x,a.z,a.h+sign*.46,b=>{
     b.box(0,2.049,0,4.49,2.27,.299,night?0x151541:0x39323f);
     for(let i=-1;i<=1;i++)for(let s of [-1,1])b.beam([i*1.315-sign*.49,2.062+s*.829,.18],[i*1.315+sign*.396,2.062,.18],.375,night?cyan:yellow,1,.277)
    })
   }else for(const s of [-1,1]){
    const a=T.at(j,s*11.61);
    this.prop(a.x,a.z,a.h+s*PI/2,b=>{
     if(night)lamp(b,true);
     else{
      b.cyl(0,3.22,0,.12,6.44,wood,0,6);
      b.box(0,5.24,.13,1.626,2.554,.149,j%4?blue:0xd53445);b.sign('R',0,5.274,.222,3.64,1.389,white)
     }
    })
   }
  }
  // Keep scenery clear of every section, including the inside of hairpins.
  for(let x=-92;x<400;x+=night?22:14)for(let z=-229;z<252;z+=night?22:14){
   const a={x:x+r()*6,z:z+r()*6},p=T.nearest(a);
   if(p.d<18||p.d>137)continue;
   if(!night&&[[59,-61],[222,29],[93,98]].some(([x,z])=>Math.abs(a.x-x)<25&&Math.abs(a.z-z)<23))continue;
   const h=p.h+(p.lane>0?PI/2:-PI/2);
   if(night){
    const w=10+r()*9;if(p.d<w*.73+12)continue;
    this.prop(a.x,a.z,h,b=>tower(b,r,18+r()*87,w,true),true)
   }else if(p.d<47&&r()>.57){
    this.prop(a.x,a.z,h,b=>cottage(b,r))
   }else if(r()>.44){
    this.prop(a.x,a.z,0,b=>tree(b,r,r()>.42?1:0))
   }
  }
  if(!night){
   for(const [x,z] of [[59,-61],[222,29],[93,98]]){
    this.prop(x,z,0,b=>{
     b.box(0,7,0,32,14,26,0xb8aaa0);
     for(let s of [-1,1])for(let t of [-1,1])b.at(s*15,0,t*12,0,o=>turret(o,20+r()*7,4.68));
     turret(b,31,7.1)
    },true)
   }
   for(let i=0;i<9;i++){
    const p=T.at(i*N/9,42+(i%2)*-87);this.prop(p.x,p.z,0,b=>{
     const y=27+r()*21;
     b.oval(0,y,0,4,5.7,4,[blue,0xef4138,yellow][i%3],2,12);
     b.cyl(0,y-1.1,0,4.146,.896,cream);
     b.box(0,y-7,0,1.923,1.481,1.923,wood)
    },true)
   }
  }else{
   for(let i=0;i<7;i++){
    let a=T.at(.18*N+i*6);
    this.prop(a.x,a.z,a.h,b=>{for(const s of [-1,1])b.box(10.55*s,5.192,0,.676,10.384,.765,cyan,1);b.box(0,10.48,0,21.86,.479,.812,i%2?pink:cyan,1)})
   }
  }
 }

 wall(x,z,w,d){this.walls.push({x,z,w:w/2,d:d/2})}
 city(){
  const {r}=this;
  for(let i=-3;i<=3;i++){
   const p=i*56;
   const b=this.fixed;
   b.floor(p,0,0,14.5,350,0x51596b,4);
   b.floor(0,.002,p,350,14.5,0x51596b,4);
   for(let j=-168;j<168;j+=4){
    if(Math.abs(j%56)<9||Math.abs(j%56)>47)continue;
    b.floor(p,.021,j,.159,2.43,white);b.floor(j,.021,p,2.43,.159,white)
   }
   for(let j=-3;j<=3;j++){
    for(let l=-3;l<=3;l++)for(let s of [-1,1]){
     b.floor(p+l*1.663,.026,j*56+s*8,.784,2.04,white);
     b.floor(p+s*8,.026,j*56+l*1.663,2.04,.784,white)
    }
   }
  }
  const noBuild=[...stops,...gems];
  for(let i=0;i<6;i++)for(let j=0;j<6;j++){
   let x=-140+i*56,z=-140+j*56;
   const park=(i+j)%5===0||(Math.abs(x)===28&&Math.abs(z)===28)||(i===5&&j===5);
   const can=(a,c,w)=>!noBuild.some(p=>Math.abs(p.x-a)<w+2&&Math.abs(p.z-c)<w+2);
   if(park){
    const b=this.tile(x,z);b.floor(x,.003,z,35,35,0x83bd56,11);
    b.floor(x,.017,z,4,35,0xe3d6bb,7);b.floor(x,.017,z,35,4,0xe3d6bb,7);
    if(z===140&&x===140)this.ferris();
    else if(can(x,z,6)){this.prop(x,z,0,fountain);this.wall(x,z,10.5,10.5)}
    for(const s of [-1,1])for(const t of [-1,1]){
     let a=x+s*12,c=z+t*12;
     if(can(a,c,2)){this.prop(a,c,0,m=>tree(m,r,i%3===0?2:0,true));this.wall(a,c,.876,.876)}
     b.box(x+s*5,.518,z+t*8,1.249,.325,3.5,wood);
     b.box(x+s*5.49,.854,z+t*8,.189,.861,3.5,wood);
     this.wall(x+s*5,z+t*8,1.2,3.42)
    }
   }else{
    const old=i<2,coast=j===5;
    for(let a of [-1,1])for(let c of [-1,1]){
     const u=x+a*9.35,v=z+c*9.35,small=old||coast,w=small?10:15.55;
     if(!can(u,v,w/2))continue;
     this.prop(u,v,c===1?0:PI,b=>{
      if(small)cottage(b,r);else tower(b,r,9+r()*(i===4?43:24),w,false)
     },true);
     this.wall(u,v,w,small?8.35:w);
    }
    for(let s of [-1,1]){
     if(can(x+s*16,z,2)){this.prop(x+s*16,z,0,b=>tree(b,r,j%2,true));this.wall(x+s*16,z,.96,.96)}
    }
   }
   for(let s of [-1,1]){
    const a=x+18.7*s,c=z+18.7*s;
    this.prop(a,c,s>0?0:PI,b=>lamp(b));this.wall(a,c,.34,.34)
   }
  }
  // Sea wall and coastal landmarks
  for(let j=0;j<4;j++)this.fixed.at(0,0,0,j*PI/2,a=>{
   a.box(0,.25,176,353,.638,1.136,white);
   for(let i=-173;i<177;i+=7)a.box(i,.746,176,.429,1.499,.461,blue);
   a.box(0,1.34,176,354,.185,.158,blue)
  });
  this.prop(-208,117,0,b=>{
   b.cyl(0,.211,0,19,5.2,0x908681,0,11,14);
   for(let j=0;j<6;j++)b.cyl(0,5.2+j*4,0,5.6-j*.43,4.11,j%2?white:0xef4846,0,12,5.2-j*.43);
   b.cyl(0,27.6,0,4.1,1.09,slate);b.cyl(0,29.733,0,2.61,3.4,cream,1);b.cyl(0,32.457,0,3.919,2.498,0xeb413e,0,12,.056)
  },true);
  for(let j=0;j<12;j++){
   let a=j*TAU/12;
   this.prop(224*cos(a),224*sin(a),a,b=>{
    b.cyl(0,-.618,0,4.51,2.224,wood,0,8,5);
    b.cyl(0,7,0,.124,14.4,slate);
    b.face([[0,14,0],[0,2,0],[6.73,2,0]],j%3?white:yellow)
   })
  }
  for(let s of stops)this.prop(s.x,s.z,0,b=>{
   b.cyl(0,.04,0,2.45,.049,blue,0,24);
   b.box(0,3.767,0,4.716,1.08,.135,blue);b.sign(s.label,0,3.77,.077,4.464,.927,white);
   b.at(0,0,0,PI,a=>a.sign(s.label,0,3.77,.077,4.464,.927,white))
  })
 }
 ferris(){
  this.prop(144,144,-.55,b=>{
   for(const s of [-1,1])for(let t of [-1,1])b.beam([s*7,0,t*3.1],[0,19,t*1.21],.737,white)
  },true);
  this.wall(144,144,17,14);
  const b=new Batch();
  for(let i=0;i<24;i++){
   b.at(0,0,0,0,a=>{
    a.box(0,16.81,0,4.559,.469,.861,white);
    if(i%2===0){a.box(0,8.4,0,.226,16.8,.351,blue);a.oval(0,16.809,0,1.334,1.331,1.844,[0xee3d55,yellow,blue][(i/2)%3],2)}
   },0,i*TAU/24)
  }
  b.oval(0,0,0,2.84,2.84,1.902,yellow,2);this.wheel=this.g.mesh(b)
 }
 resolve(o,r){
  const limit=175.5-r;let hit=Math.abs(o.x)>limit||Math.abs(o.z)>limit;
  o.x=clamp(o.x,-limit,limit);o.z=clamp(o.z,-limit,limit);
  for(const a of this.walls){
   let dx=o.x-a.x,dz=o.z-a.z,px=a.w+r-Math.abs(dx),pz=a.d+r-Math.abs(dz);
   if(px<=0||pz<=0)continue;
   if(px<pz)o.x+=(dx>=0?px:-px);else o.z+=(dz>=0?pz:-pz);hit=true
  }
  return hit
 }
 // Shorten the chase camera when an obstacle lies between it and the character.
 camera(x,z,tx,tz){
  let limit=1;
  const dx=tx-x,dz=tz-z;
  for(let a of this.walls){
   if(a.w<1.1&&a.d<1.1)continue;
   const ax=(a.x-a.w-.22-x)/(dx||.00001),bx=(a.x+a.w+.22-x)/(dx||.00001);
   const az=(a.z-a.d-.22-z)/(dz||.00001),bz=(a.z+a.d+.22-z)/(dz||.00001);
   const low=Math.max(Math.min(ax,bx),Math.min(az,bz)),high=Math.min(Math.max(ax,bx),Math.max(az,bz));
   if(low<high&&low>0)limit=Math.min(limit,low)
  }
  return Math.max(.19,limit)
 }
}

