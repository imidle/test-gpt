import {PI,TAU,cos,sin,dist,clamp} from './engine.js';
import {arenas,stops} from './places.js';
import {cars} from './models.js';
import {clock,powers} from './drive.js';

const el=id=>document.getElementById(id);
function set(id,s){const e=el(id);if(e.textContent!==String(s))e.textContent=s}
export class HUD{
 constructor(play){
  this.game=play;this.canvas=el('map');this.ctx=this.canvas.getContext('2d');
  const {town,world,track}=play;
  set('location',arenas[world.id]);el('raceInfo').hidden=town;el('townInfo').hidden=!town;
  const mat=document.createElement('canvas');mat.width=mat.height=380;
  const c=mat.getContext('2d');this.mat=mat;
  const pts=town?[{x:-177,z:-177},{x:177,z:177}]:track.p;
  const axis=key=>[Math.min(...pts.map(p=>p[key])),Math.max(...pts.map(p=>p[key]))];
  let [x0,x1]=axis('x'),[z0,z1]=axis('z'),s=318/Math.max(x1-x0,z1-z0);
  this.x=x=>190+s*(x-(x0+x1)/2);this.y=z=>190+s*(z-(z0+z1)/2);
  if(town){
   c.fillStyle='#152e4d';c.fillRect(30,30,320,320);c.fillStyle='#456683';
   for(let i=-3;i<=3;i++){
    c.fillRect(this.x(56*i)-6,30,12,320);c.fillRect(30,this.y(56*i)-6,320,12)
   }
   c.strokeStyle='#7dabca';c.lineWidth=3;c.strokeRect(30,30,320,320)
  }else{
   c.lineJoin='round';c.beginPath();track.p.forEach((a,i)=>{if(i%3===0)c.lineTo(this.x(a.x),this.y(a.z))});c.closePath();
   c.lineWidth=28;c.strokeStyle='#03112b';c.stroke();c.lineWidth=17;c.strokeStyle='#a8c2dc';c.stroke();
   c.lineWidth=10;c.strokeStyle='#445975';c.stroke();
   for(let a of track.pads){let b=track.at(a.s);c.fillStyle='#29eaff';c.fillRect(this.x(b.x)-4.5,this.y(b.z)-4.5,9,9)}
   c.fillStyle='white';c.fillRect(this.x(0)-16,this.y(0)-3,32,6)
  }
 }
 map(){
  const c=this.ctx,g=this.game,p=g.actor,X=this.x,Y=this.y;
  c.clearRect(0,0,380,380);c.drawImage(this.mat,0,0);
  const marker=(a,size,co,shape=0)=>{
   c.save();c.translate(X(a.x),Y(a.z));c.beginPath();
   if(shape===1){c.rotate(a.h);c.moveTo(0,-size*1.4);c.lineTo(size,size);c.lineTo(0,size*.64);c.lineTo(-size,size);c.closePath()}
   else if(shape===2){c.rotate(PI/4);c.rect(-size/2,-size/2,size,size)}
   else c.arc(0,0,size,0,TAU);
   c.strokeStyle='#061431';c.lineWidth=shape===1?4:2.5;c.stroke();c.fillStyle=co;c.fill();c.restore()
  };
  if(g.town){
   for(const a of g.gems)if(!a.got)marker(a,10.4,'#ffcf30',2);
   for(let o of g.parked)if(o!==p)marker(o,5.8,'#55ebff');
   const goal=stops[g.delivery];c.strokeStyle='#ffde36';c.lineWidth=4;
   c.beginPath();c.arc(X(goal.x),Y(goal.z),14+sin(g.time*4)*3,0,TAU);c.stroke();
   if(g.delivery>0){
    c.setLineDash([6,9]);c.beginPath();c.moveTo(X(p.x),Y(p.z));c.lineTo(X(goal.x),Y(goal.z));c.stroke();c.setLineDash([])
   }
   marker(goal,8,'#ffe951');
  }else for(const a of g.drivers)if(a!==p&&!a.end)marker(a,9.32,'#ff5783');
  marker(p,13.7,g.town?'#fff':'#ffda29',1)
 }
 update(){
  const g=this.game,p=g.actor;
  set('center',g.message);set('alert',g.notice>0?g.note:'');
  el('dash').hidden=g.foot;
  const mouse=document.pointerLockElement?'':'Klik untuk kamera';
  let prompt='';
  if(g.town){
   set('where',p.z>113?'Pesisir selatan':p.x<-60?'Kota lama':p.x>60?'Distrik bisnis':p.z<-70?'Bukit utara':'Taman kota');
   set('collected','◆   '+g.found+' / '+g.gems.length+'  kristal');
   const goal=stops[g.delivery],d=dist(goal,p);
   set('job',g.delivery>0?'Paket '+g.delivery+' / 4   •   '+goal.label+'   '+Math.round(d)+' m':g.done?'Semua paket terkirim':'Misi Express   •   '+Math.round(d)+' m');
   if(d<5.8&&!g.delivery)prompt='F  •  '+(g.done?'Ulangi pengantaran':'Ambil paket');
   else if(g.foot&&g.near)prompt='E  •  Masuk '+cars[g.near.type].name;
   else if(!g.foot&&Math.abs(p.v)<3.3)prompt='E  •  Keluar mobil';
   set('foot',g.foot?'Shift  Lari    /    Spasi  Lompat':'')
  }else{
   set('where',g.world.id?'Neon Bay   /   02':'Valdoria   /   01');set('rank',p.rank);set('lap',p.lap);set('timer',clock(g.elapsed));
   set('foot','');
   if(g.count>0)prompt='W  •  Gas     /     A D  •  Kemudi';
   else if(p.drift>.54)prompt='Lepas Spasi untuk turbo';
  }
  if(!g.foot){
   set('power',p.item!==-1?'E  •  '+powers[p.item]:p.auto>0?'Pilot otomatis':p.boost>0?'TURBO':'');
   set('speed',Math.round(Math.abs(p.v)*3.6));set('fuel',Math.round(p.fuel)+'%');el('bar').style.width=p.fuel+'%';
   el('boostFx').style.opacity=p.boost>0?'1':'0'
  }else el('boostFx').style.opacity='0';
  set('interaction',prompt||(!g.town&&g.elapsed>9?'':mouse));this.map()
 }
}
// Non-musical effects. A looping filtered noise source follows throttle and wheel speed.
export class Sound{
 constructor(){this.on=true}
 wake(){
  if(!this.on)return;
  try{
   if(!this.ctx){
    const C=window.AudioContext||window.webkitAudioContext;if(!C)return;
    const a=this.ctx=new C(),b=this.noise=a.createBuffer(1,a.sampleRate*2,a.sampleRate),d=b.getChannelData(0);
    for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
    const src=a.createBufferSource();src.buffer=b;src.loop=true;
    const low=this.low=a.createBiquadFilter();low.type='lowpass';low.frequency.value=136;low.Q.value=4;
    const gain=this.gain=a.createGain();gain.gain.value=0;
    src.connect(low).connect(gain).connect(a.destination);src.start()
   }
   if(this.ctx.state==='suspended')this.ctx.resume().catch(()=>{})
  }catch{}
 }
 engine(p){
  const a=this.ctx;if(!a||!this.gain)return;
  const v=p?Math.abs(p.v):0;
  this.low.frequency.setTargetAtTime(126+(v*7.7)%237+v*1.56,a.currentTime,.073);
  this.gain.gain.setTargetAtTime((this.on && p) ? 0.094+v*.0036 : 0,a.currentTime,.082)
 }
 fx(name){
  const a=this.ctx;if(!this.on||!a||!this.noise)return;
  const [f,end,duration,level]=({click:[1600,600,.062,.105],boost:[174,1450,.52,.24],bump:[360,83,.2,.39],pickup:[3200,7400,.214,.145]})[name];
  const src=a.createBufferSource(),filter=a.createBiquadFilter(),v=a.createGain(),t=a.currentTime;
  src.buffer=this.noise;filter.type='bandpass';filter.Q.value=1.16;
  filter.frequency.setValueAtTime(f,t);filter.frequency.exponentialRampToValueAtTime(end,t+duration);
  v.gain.setValueAtTime(level,t);v.gain.exponentialRampToValueAtTime(.0001,t+duration);
  src.connect(filter).connect(v).connect(a.destination);src.start();src.stop(t+duration)
 }
}

