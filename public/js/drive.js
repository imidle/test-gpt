import {PI,TAU,pose,angle,cos,sin,mixAngle,lerp,clamp,dist,rng} from './engine.js';
import {cars} from './models.js';
import {wrap,stops,gems} from './places.js';
const driverNames=['KAI','MIKA','NICO','LEX','SORA'];
export const powers=['Nitro super','Gelombang','Pilot otomatis'];
export const clock=v=>{
 const cs=Math.floor(Math.max(0,v)*100),d=n=>String(n).padStart(2,'0');
 return d(Math.floor(cs/6000))+':'+d(Math.floor(cs/100)%60)+'.'+d(cs%100)
};
function vehicle(type,x=0,z=0,h=0){
 return {x,z,h,type,y:0,spin:0,steer:0,v:0,boost:0,fuel:100,drift:0,slip:0,slow:0,auto:0,item:-1,hit:0}
}
const routes=[
 [[-164,-164],[52,-164],[52,52],[-164,52]],
 [[-52,-108],[108,-108],[108,108],[-52,108]],
 [[-108,60],[164,60],[164,164],[-108,164]],
 [[60,-164],[164,-164],[164,-4],[60,-4]]
];
export class Play{
 constructor(place,type,keys,sound){
  this.world=place;this.type=type;this.keys=keys;this.sound=sound;
  this.town=place.id===2;this.track=place.track;this.random=rng(34563);
  this.particles=[];this.elapsed=0;this.time=0;this.view=0;this.zoom=1;this.tilt=.28;this.manual=0;this.note='';this.notice=0;
  this.reset()
 }
 reset(){
  this.particles=[];this.elapsed=0;this.time=0;this.finished=false;this.foot=this.town;this.message='';this.notice=0;this.manual=0;
  if(this.town){
   this.girl={x:1.3,z:5.24,h:0,y:0,vy:0,step:0,v:0};
   this.parked=[vehicle(this.type,3.55,2),vehicle((this.type+1)%3,-3.7,-4.5,PI),vehicle((this.type+2)%3,4.5,-10.53)];
   for(let [x,z,h] of [[59,79,0],[-61,-36,PI],[-115,12,0],[166,-74,PI],[-74,116,PI/2],[135,-60,-PI/2],[-46,-171,PI/2]])
    this.parked.push(vehicle(this.parked.length%3,x,z,h));
   this.player=this.parked[0];
   this.traffic=[];
   routes.forEach((path,j)=>{
    for(let i=0;i<3;i++){
     const a=path[i],b=path[i+1],car=vehicle((i+j)%3,lerp(a[0],b[0],.35+j*.09),lerp(a[1],b[1],.35+j*.09),Math.atan2(b[0]-a[0],a[1]-b[1]));
     Object.assign(car,{path,target:i+1,v:7+j*.97,pace:7+j*.97});this.traffic.push(car)
    }
   });
   this.gems=gems.map(o=>({...o,got:false}));this.found=0;this.delivery=0;this.done=false;this.near=null;
   this.count=0;this.say('Dekati mobil dan tekan E untuk masuk',5);
  }else{
   const T=this.track;this.player=vehicle(this.type);
   this.drivers=[];this.count=3.35;this.times=[];this.lastLap=0;this.pad=-1;
   for(let i=0;i<6;i++){
    const lane=i%2===0?-2.6:2.6,s=-4-Math.floor(i/2)*5.82;
    const c=i===5?this.player:vehicle((i+this.type+1)%3);
    Object.assign(c,T.at(s,lane),{s,lane,rank:i+1,baseLane:((i*3)%5-2)*2.25,pace:30.6-i*.98,name:i===5?'KAMU':driverNames[i],lap:1,end:0});
    this.drivers.push(c)
   }
   for(let item of T.items)item.cool=0
  }
  this.view=this.actor.h;this.tilt=this.foot ? 0.214:.296;this.zoom=1;this.last=0;this.cameraFov=61
 }
 get actor(){return this.foot?this.girl:this.player}
 say(message,duration=2.1){this.note=message;this.notice=duration}
 look(dx,dy){
  this.view=angle(this.view+dx*.0045);this.tilt=clamp(this.tilt+dy*.0032,.045,1.09);
  this.manual=1.55
 }
 recenter(){this.view=this.actor.h;this.manual=0;this.tilt=this.foot ? 0.214:.296;this.zoom=1}
 emit(o,c,n=5){
  const rand=this.random;
  for(let j=0;j<n;j++)this.particles.push({x:o.x+rand()-.5,y:(o.y||0)+.36,z:o.z+rand()-.5,vx:rand()*6-3,vy:2+rand()*4,vz:rand()*6-3,c,l:.36+rand()*.39})
 }
 press(key){
  if(this.count>0||this.finished)return;
  const p=this.player;
  switch(key){
   case 'KeyC':this.recenter();break;
   case 'KeyR':
    if(!this.town){
     Object.assign(p,this.track.at(p.s),{v:0,slip:0,boost:0,drift:0,auto:0,lane:0});this.say('Kembali ke lintasan')
    }else{
     const o=this.actor;
     const targets=[[0,11],[56,21],[-56,-20],[112,44],[-112,41],[0,-83],[0,79],[56,-137],[-56,135]];
     let spot=targets.find(([x,z])=>this.parked.every(c=>o===c||Math.hypot(c.x-x,c.z-z)>5))||[0,0];
     Object.assign(o,{x:spot[0],z:spot[1],v:0,y:0,vy:0,h:0,slip:0,boost:0});this.say('Kembali ke jalan')
    }
    this.recenter();break;
   case 'Space':
    if(this.foot&&this.girl.y===0)this.girl.vy=5.16;
    break;
   case 'KeyE':
    if(this.town)this.switchRide();
    else if(p.item!==-1){
     const item=p.item;this.say(powers[item]+'!',1.35);
     if(item===0){p.boost=2.44;p.fuel=100}
     if(item===1){
      const all=this.drivers.filter(c=>c!==p&&!c.end).sort((a,b)=>Math.abs(a.s-p.s)-Math.abs(b.s-p.s));
      for(let o of all.slice(0,3)){o.slow=3.33;this.emit(o,0xaa70ff,12)}
      this.pulse=.6
     }
     if(item===2)p.auto=3.85;
     this.sound.fx('boost');p.item=-1
    }
    break;
   case 'KeyF':
    if(this.town&&dist(this.actor,stops[0])<5.8&&(this.delivery===0||this.done)){
     this.delivery=1;this.done=false;this.startDelivery=this.elapsed;this.sound.fx('pickup');this.say('Antar paket ke MARKET • ikuti penanda kuning')
    }
  }
 }
 switchRide(){
  if(this.foot){
   if(!this.near){this.say('Dekati salah satu mobil yang diparkir');return}
   this.player=this.near;this.foot=false;this.recenter();this.say(cars[this.player.type].name+' • E untuk keluar')
  }else{
   const p=this.player;
   if(Math.abs(p.v)>3.3){this.say('Rem hingga mobil berhenti');return}
   for(const [side,back] of [[-2.12,0],[2.12,0],[0,3.17],[0,-3.17]]){
    const pos={x:p.x+cos(p.h)*side-sin(p.h)*back,z:p.z+sin(p.h)*side+cos(p.h)*back};
    if(this.world.resolve(pos,.35)||this.parked.some(c=>dist(c,pos)<1.76))continue;
    p.v=0;p.boost=0;p.slip=0;p.drift=0;p.steer=0;
    Object.assign(this.girl,pos,{h:p.h,y:0,vy:0,v:0});this.foot=true;this.near=p;this.recenter();return
   }
   this.say('Parkir di tempat yang lebih lapang')
  }
 }
 frame(dt){
  this.time+=dt;this.notice-=dt;this.manual-=dt;
  if(this.count>0){
   this.count-=dt;
   if(this.count<=0)this.sound.fx('boost');
   this.message=this.count>3?'':this.count>0?Math.ceil(this.count):'GO!';
  }else{
   this.elapsed+=dt;this.message=(!this.town&&this.elapsed<.74)?'GO!':'';
   if(this.foot)this.walk(dt);else this.drive(dt);
   if(this.town)this.explore(dt);else this.race(dt);
   for(let a of this.particles){a.x+=a.vx*dt;a.y+=a.vy*dt;a.z+=a.vz*dt;a.vy-=10*dt;a.l-=dt}
   this.particles=this.particles.filter(a=>a.l>0)
  }
  if(!this.foot&&this.manual<=0)this.view=mixAngle(this.view,this.player.h,1-Math.exp(-8.56*dt));
  this.cameraFov=lerp(this.cameraFov,this.foot?57:60+Math.abs(this.player.v)*.158+(this.player.boost>0?6:0),1-Math.exp(-6*dt));
 }
 drive(dt){
  const p=this.player,D=cars[p.type],K=this.keys,T=this.track;
  const throttle=+K.has('KeyW'),brake=+K.has('KeyS');
  let turn=K.has('KeyD')-K.has('KeyA');
  p.boost=Math.max(0,p.boost-dt);p.auto=Math.max(0,p.auto-dt);p.hit-=dt;
  const drifting=K.has('Space')&&turn!==0&&p.v>8.5&&!p.auto;
  if(drifting){
   p.drift=Math.min(2.1,p.drift+dt);p.fuel=Math.min(100,p.fuel+13*dt);
   if(this.random()<dt*33)this.emit({x:p.x-sin(p.h),z:p.z+cos(p.h)},p.drift>.61?0x37efff:0xffcb6a,2)
  }else if(p.drift>0){
   if(p.drift>.54){p.boost=Math.max(p.boost,.285+p.drift*.391);this.sound.fx('boost')}
   p.drift=0
  }
  const nitro=(K.has('ShiftLeft')||K.has('ShiftRight'))&&p.fuel>0&&p.v>2;
  if(nitro){
   if(!p.boost)this.sound.fx('boost');
   p.boost=Math.max(p.boost,.13);p.fuel=Math.max(0,p.fuel-dt*36)
  }else if(!K.has('ShiftLeft')&&!K.has('ShiftRight'))p.fuel=Math.min(100,p.fuel+dt*(this.town?7:3.96));
  const boost=p.boost>0;
  if(brake)p.v-=dt*(p.v>0?35:11.2);
  else if(throttle||boost||p.auto)p.v+=dt*D.acc*(boost?1.76:1);
  else p.v=Math.sign(p.v)*Math.max(0,Math.abs(p.v)-dt*(5.7+Math.abs(p.v)*.087));
  const cap=D.top*(this.town ? 0.864:1)*(boost?1.33:1)*(drifting ? 0.895:1);
  if(p.v>cap)p.v=Math.max(cap,p.v-46*dt);
  p.v=clamp(p.v,-11,D.top*1.33);
  p.steer=lerp(p.steer,turn,1-Math.exp(-13*dt));
  let rate=D.turn*clamp(Math.abs(p.v)*.136,0,1)*(1-.325*clamp(Math.abs(p.v)/D.top,0,1))*(drifting?1.405:1);
  if(T&&p.auto>0){
   const a=T.at(p.s+9.2),h=Math.atan2(a.x-p.x,p.z-a.z);
   p.h=mixAngle(p.h,h,1-Math.exp(-dt*13));p.v=Math.max(p.v,38);
  }else{
   p.h=angle(p.h+dt*p.steer*rate*Math.sign(p.v));
   if(T&&p.v>0){
    const h=T.at(p.s+Math.min(7,p.v*.15)).h,delta=angle(h-p.h);
    if(Math.abs(delta)<1.13)p.h+=delta*dt*(turn ? 0.86:2.45)
   }
  }
  p.slip=lerp(p.slip,drifting?turn*.285:0,1-Math.exp(-dt*6.3));
  p.x+=sin(p.h-p.slip)*p.v*dt;p.z-=cos(p.h-p.slip)*p.v*dt;p.spin-=p.v*dt/.419;
  if(boost&&this.random()<dt*32)this.emit({x:p.x-sin(p.h)*2,z:p.z+cos(p.h)*2},0x6deaff,1)
 }
 race(dt){
  const T=this.track,p=this.player,N=T.N;
  this.pulse=Math.max(0,(this.pulse||0)-dt);
  const a=T.nearest(p,p.s);p.s=a.s;p.lane=a.lane;
  if(a.d>T.width-1.215){
   let side=Math.sign(a.lane);
   p.lane=side*(T.width-1.25);
   p.x=a.x+cos(a.h)*p.lane;p.z=a.z+sin(a.h)*p.lane;
   if(p.hit<=0){
    this.sound.fx('bump');p.v*=.73;p.hit=.46;this.emit(p,0xffab54)
   }
   const forward=Math.cos(p.h-a.h)>=0,aim=a.h+(forward?0:PI);
   p.h=mixAngle(p.h,aim-side*.12*Math.sign(p.v||1)*(forward?1:-1),Math.min(1,dt*16))
  }
  const local=wrap(p.s,N);
  const hit=T.pads.findIndex(q=>Math.abs(q.s-local)<3.2&&Math.abs(q.lane-a.lane)<3.22);
  if(hit>=0&&hit!==this.pad&&p.v>0){p.boost=1.18;p.fuel=Math.min(100,p.fuel+15);this.sound.fx('boost');this.say('Turbo!',.82)}
  this.pad=hit;
  for(let o of T.items){
   o.cool-=dt;
   if(o.cool<=0&&p.item===-1&&dist(o,p)<2.03){
    p.item=Math.floor(this.random()*powers.length);o.cool=7.6;this.sound.fx('pickup');this.emit(o,0x3fe9ff,10);this.say('E  •  '+powers[p.item],1.75)
   }
  }
  if(p.s>=N*p.lap){
   this.times.push(this.elapsed-this.lastLap);this.lastLap=this.elapsed;
   if(p.lap<3){p.lap++;this.say(p.lap===3?'Lap terakhir!':'Lap 2 / 3');this.sound.fx('pickup')}
   else{p.end=this.elapsed;this.finished=true}
  }
  if(Math.abs(angle(p.h-a.h))>2.11&&Math.abs(p.v)>1&&!p.auto)this.message='Putar balik';
  for(let i=0;i<5;i++){
   const c=this.drivers[i];if(c.end)continue;
   const steer=angle(T.at(c.s+16).h-T.at(c.s+2).h);
   c.slow=Math.max(0,c.slow-dt);
   const catchup=clamp((p.s-c.s)*.018,-1.85,2.51);
   const target=(c.pace+catchup)*(1-.47*Math.min(.9,Math.abs(steer)))*(c.slow>0 ? 0.444:1);
   c.v=lerp(c.v,target,1-Math.exp(-dt*1.25));
   const desired=c.baseLane+1.36*sin(i*2+c.s*.029)+steer*1.7;
   c.lane=lerp(c.lane,desired,dt*1.96);
   c.s+=c.v*dt;c.spin-=c.v*dt/.417;c.steer=clamp(steer,-1,1);
   Object.assign(c,T.at(c.s,c.lane));
   if(dist(p,c)<2.375&&Math.abs(p.s-c.s)<3.42){
    const d=Math.sign(p.lane-c.lane)||1;
    c.lane=clamp(c.lane-d*dt*7,-7.7,7.7);
    p.x+=cos(a.h)*d*dt*3;p.z+=sin(a.h)*d*dt*3
   }
   if(c.s>=N*3){c.end=this.elapsed;c.v=0}
  }
  this.order=[...this.drivers].sort((a,b)=>a.end&&b.end?a.end-b.end:a.end?-1:b.end?1:b.s-a.s);
  this.order.forEach((o,i)=>o.rank=i+1)
 }
 walk(dt){
  const K=this.keys,o=this.girl;
  const f=K.has('KeyW')-K.has('KeyS'),s=K.has('KeyD')-K.has('KeyA');
  const move=f||s,run=K.has('ShiftLeft')||K.has('ShiftRight');
  o.v=lerp(o.v,move?(run?7.82:3.84):0,1-Math.exp(-dt*16));
  if(move)o.h=mixAngle(o.h,this.view+Math.atan2(s,f),1-Math.exp(-dt*22));
  o.x+=sin(o.h)*o.v*dt;o.z-=cos(o.h)*o.v*dt;
  o.step+=dt*o.v*(run?1.82:2.55);
  o.vy-=dt*11.65;o.y=Math.max(0,o.y+o.vy*dt);if(o.y===0)o.vy=0;
  for(const c of this.parked){
   let dx=o.x-c.x,dz=o.z-c.z,u=dx*cos(c.h)+dz*sin(c.h),v=-dx*sin(c.h)+dz*cos(c.h);
   if(Math.abs(u)<1.45&&Math.abs(v)<2.36){
    if(1.45-Math.abs(u)<2.36-Math.abs(v))u=1.45*Math.sign(u||1);else v=2.36*Math.sign(v||1);
    o.x=c.x+u*cos(c.h)-v*sin(c.h);o.z=c.z+u*sin(c.h)+v*cos(c.h)
   }
  }
 }
 explore(dt){
  const p=this.actor;
  let hit=this.world.resolve(p,this.foot ? 0.32:1.53);
  if(this.foot){
   this.near=null;let best=4.54;
   for(const c of this.parked){let d=dist(c,p);if(d<best){this.near=c;best=d}}
  }else{
   for(let c of this.parked)if(c!==p&&dist(c,p)<3.24){
    const a=Math.atan2(p.x-c.x,p.z-c.z);p.x=c.x+sin(a)*3.24;p.z=c.z+cos(a)*3.24;hit=true
   }
   if(hit&&p.hit<=0){
    if(Math.abs(p.v)>5){this.sound.fx('bump');this.emit(p,0xffbb5c)}
    p.boost=0;p.hit=.3;p.v*=-.195
   }
  }
  for(let c of this.traffic){
   const [x,z]=c.path[c.target],d=Math.hypot(x-c.x,z-c.z);
   if(d<.326){c.target=(c.target+1)%4;continue}
   const h=Math.atan2(x-c.x,c.z-z);
   const blocked=o=>{let a=o.x-c.x,b=o.z-c.z,front=a*sin(h)-b*cos(h);return front>=0&&front<6&&Math.abs(a*cos(h)+b*sin(h))<2.26};
   c.v=blocked(p)||this.parked.some(blocked)?0:c.pace;
   c.h=mixAngle(c.h,h,Math.min(1,dt*8.723));
   c.x+=sin(h)*c.v*dt;c.z-=cos(h)*c.v*dt;c.spin-=c.v*dt/.42;
   if(dist(c,p)<(this.foot?1.76:2.96)){
    let a=Math.atan2(p.x-c.x,p.z-c.z),l=this.foot?1.79:3;
    p.x=c.x+sin(a)*l;p.z=c.z+cos(a)*l;
    if(!this.foot&&p.hit<=0){p.v*=.375;p.hit=.35}
   }
  }
  this.world.resolve(p,this.foot ? 0.32:1.53);
  for(const gem of this.gems)if(!gem.got&&dist(gem,p)<2.24){
   gem.got=true;this.found++;this.emit(gem,0xffd822,17);this.sound.fx('pickup');
   this.say(this.found===this.gems.length?'Semua kristal ditemukan!':'Kristal  '+this.found+' / '+this.gems.length)
  }
  if(!this.done&&this.delivery>0&&dist(p,stops[this.delivery])<4.33){
   this.delivery++;this.emit(p,0x48f7ed,19);this.sound.fx('pickup');
   if(this.delivery===stops.length){
    this.done=true;this.delivery=0;this.say('Semua paket terkirim • '+clock(this.elapsed-this.startDelivery),5)
   }else this.say('Terkirim! Tujuan berikutnya • '+stops[this.delivery].label,3)
  }
 }
 render(g,m){
  const p=this.actor,h=this.view,t=this.time,foot=this.foot;
  let d=this.zoom*(foot?3.82:7.62+Math.abs(p.v)*.028),rise=sin(this.tilt)*d,flat=cos(this.tilt)*d;
  const dx=-sin(h)*flat,dz=cos(h)*flat;
  const shrink=this.town?this.world.camera(p.x,p.z,p.x+dx,p.z+dz):1;
  let eye=[p.x+dx*shrink,(foot?1.28+p.y:1.272)+rise*shrink+(1-shrink)*.92,p.z+dz*shrink],
      lead=foot ? 0.33:3.67*shrink,cam=[p.x+sin(h)*lead,foot?1.072+p.y*.7:1.03,p.z-cos(h)*lead];
  if(!foot&&!this.town&&this.count>0){
   const lift=clamp((this.count-1)/2.35,0,1);
   eye[1]+=lift*3.2;eye[2]+=lift*3.8
  }
  g.begin(eye,cam,this.cameraFov,t,this.world.id);this.world.draw(t);
  if(this.town){
   for(let o of [...this.parked,...this.traffic])if(g.visible(o.x,1,o.z,3.17))m.vehicle(o,t);
   if(foot)m.girl(p,t);
   for(let a of this.gems)if(!a.got&&g.visible(a.x,1,a.z,1)){
    g.draw(m.gem,pose(a.x,1.171+.18*sin(t*2+a.x),a.z,t*2));
    g.draw(m.ring,pose(a.x,.119,a.z,0,0,0,.813),0xffbc27)
   }
   const q=stops[this.delivery];
   g.draw(m.ring,pose(q.x,.112,q.z,t*.44,0,0,2.42),0xffcc28);
   g.draw(m.gem,pose(q.x,5.64+.37*sin(t*3),q.z,t*2,0,0,1.66));
  }else{
   for(const o of this.drivers)if(o===this.player||(!o.end&&g.visible(o.x,1,o.z,3.26))){
    m.vehicle(o,t);
    if(o.slow>0)g.draw(m.ring,pose(o.x,1.76,o.z,t*6,0,0,.881),0xbd76ff)
   }
   for(const a of this.track.items)if(a.cool<=0&&g.visible(a.x,1,a.z,2)){
    g.draw(m.crate,pose(a.x,1.13+.185*sin(t*3+a.x),a.z,t*1.95,.242,.115,1.255))
   }
   if(this.pulse>0)g.draw(m.ring,pose(p.x,.43,p.z,t,0,0,2+(1-this.pulse/.6)*31),0xc655ff);
  }
  for(let a of this.particles)g.draw(m.spark,pose(a.x,a.y,a.z,0,0,0,a.l*.27),a.c)
 }
}

