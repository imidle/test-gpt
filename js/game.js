import {Engine,clamp,sin,cos,PI} from './engine.js';
import {Models,cars} from './models.js';
import {Place,arenas} from './places.js';
import {Play,clock} from './drive.js';
import {cards} from './cards.js';
import {HUD,Sound} from './hud.js';

const $=id=>document.getElementById(id),view=$('view'),keys=new Set(),audio=new Sound();
const prefs={
 get(k,fallback){try{return JSON.parse(localStorage.getItem('rushline.'+k))??fallback}catch{return fallback}},
 set(k,v){try{localStorage.setItem('rushline.'+k,JSON.stringify(v))}catch{}}
};
let g,models,play,hud,mode='garage',box='',drag=null,previous=0,acc=0;
let track=clamp(Math.floor(Number(prefs.get('arena',0))||0),0,2);
let car=clamp(Math.floor(Number(prefs.get('car',0))||0),0,2);
let yaw=0,displayTime=0,settle=0;
let seconds=0,frames=0;
// Scale the 3D buffer only. Text and controls keep their native resolution.
function adaptResolution(dt){
 seconds+=dt;frames++;
 if(seconds<2.4)return;
 const rate=frames/seconds;
 if(rate<38)g.resolution=Math.max(.64,g.resolution-.12);
 else if(rate>55)g.resolution=Math.min(1,g.resolution+.06);
 seconds=frames=0
}
audio.on=prefs.get('sound',true);
function error(e){
 mode='error';audio.engine(null);release();$('loading').hidden=false;
 $('loadText').textContent='Game tidak dapat dimuat. '+(e?.message||e)+' Muat ulang atau coba peramban lain dengan WebGL 2.';
 console.error(e)
}
function select(t=track,c=car){
 track=(t+3)%3;car=(c+3)%3;const info=cars[car];
 prefs.set('arena',track);prefs.set('car',car);
 Array.from($('cards').children).forEach((btn,i)=>btn.setAttribute('aria-pressed',String(i===track)));
 $('verb').textContent=track===2?'Mulai jelajah':'Mulai balap';
 $('carName').textContent=info.name;$('bigNo').textContent=info.no;
 $('index').textContent=info.tag+'   /   0'+(car+1)+' – 03';
 $('stats').innerHTML=['Kecepatan','Akselerasi','Kendali'].map((s,i)=>'<div class="stat"><div class="caption">'+s+'<b>'+info.stats[i]+'</b></div><div class="track"><i style="width:'+info.stats[i]+'%"></i></div></div>').join('');
 const best=prefs.get('best'+track,0);
 $('best').innerHTML=track===2?'Karakter &nbsp; <b>Rin</b>':best?'Rekor terbaik &nbsp;<b>'+clock(best)+'</b>':'3 lap &nbsp; / &nbsp; 6 pembalap';
 settle=.31;yaw=0
}
function showCar(dt){
 displayTime+=dt;settle=Math.max(0,settle-dt);
 const h=-.87+.117*sin(displayTime*.57)+yaw+settle**2*3.15;
 const asp=view.clientWidth/Math.max(1,view.clientHeight);
 const d=7.28,height=2.125,half=Math.max(1.755,3.19/Math.max(.32,asp));
 const fov=2*Math.atan(half/Math.hypot(d,height))*180/PI;
 g.begin([sin(h)*d,height+.72,-cos(h)*d],[0,.72,0],fov,displayTime,-1);
 models.vehicle({type:car,x:0,z:0,h:0,steer:-.284,spin:.282},displayTime,true)
}
function release(){
 drag=null;keys.clear();
 if(document.pointerLockElement===view)document.exitPointerLock()
}
function lock(){
 if(mode!=='play'||document.pointerLockElement===view||!view.requestPointerLock)return;
 try{const p=view.requestPointerLock();p?.catch?.(()=>{})}catch{}
}
function resetTime(){previous=performance.now();acc=0}
function start(){
 if(mode!=='garage'||box)return;
 mode='load';audio.wake();release();$('menu').hidden=true;$('loading').hidden=false;
 $('loadText').textContent='Menyiapkan '+arenas[track]+'…';
 document.body.appendChild(view);document.body.className='playing';
 requestAnimationFrame(()=>requestAnimationFrame(()=>{
  try{
   const world=new Place(g,track);
   play=new Play(world,car,keys,audio);hud=new HUD(play);$('hud').hidden=false;
   $('loading').hidden=true;view.focus();mode='play';resetTime()
  }catch(e){error(e)}
 }))
}
function garage(){
 release();audio.engine(null);hide();play?.world.free();play=null;hud=null;
 $('hud').hidden=true;$('menu').hidden=false;$('mount').appendChild(view);document.body.className='garage';
 mode='garage';g.resolution=1;seconds=frames=0;select();resetTime()
}
function restart(){
 release();hide();play.reset();hud=new HUD(play);mode='play';view.focus();resetTime()
}
function hide(){
 box='';$('overlay').hidden=true;$('actions').replaceChildren()
}
function resume(){
 if(mode!=='paused')return;
 hide();mode='play';keys.clear();view.focus();resetTime()
}
function close(){
 if(box==='help'){
  if(mode==='paused')pause();else hide()
 }else if(box==='pause')resume();
 else if(box==='result')garage()
}
function panel(kind,title,subtitle,html,actions){
 release();audio.engine(null);box=kind;
 $('eyebrow').textContent=subtitle;$('headline').textContent=title;$('content').innerHTML=html;
 const node=$('actions');node.replaceChildren();
 actions.forEach(([title,fn],i)=>{
  let b=document.createElement('button');b.textContent=title;b.onclick=fn;if(!i)b.className='primary';node.appendChild(b)
 });
 $('overlay').hidden=false;$('panel').scrollTop=0;
 if(document.activeElement instanceof HTMLElement)document.activeElement.blur()
}
function pause(){
 if(mode!=='play'&&mode!=='paused')return;
 mode='paused';
 panel('pause','Jeda',arenas[track],'<p>'+ (play.town?'Porto Vista &nbsp; • &nbsp; '+play.found+' / 12 kristal':'Lap '+play.player.lap+' / 3 &nbsp; • &nbsp; '+clock(play.elapsed))+'</p>',[
 ['Lanjutkan',resume],['Kontrol & cara main',help],['Mulai ulang',restart],['Kembali ke garasi',garage]])
}
function help(){
 const list=[
  ['W / S','Gas atau maju / rem lalu mundur'],['A / D','Belok atau bergerak ke samping'],
  ['Mouse','Klik layar lalu gerakkan atau seret'],['Roda mouse / C','Zoom / atur ulang kamera'],
  ['Shift','Nitro di mobil, lari saat berjalan'],['Spasi','Drift saat belok / lompat saat berjalan'],
  ['E','Pakai item / masuk atau keluar mobil'],['F','Ambil paket di Express'],
  ['R','Kembali ke jalan'],['P / Esc','Jeda atau lanjutkan'],['M','Aktifkan atau matikan suara']
 ];
 panel('help','Kontrol','RUSHLINE',list.map(([k,v])=>'<div class="row"><b>'+k+'</b><span>'+v+'</span></div>').join('')+
 '<p><strong>Balap</strong> &nbsp; Selesaikan 3 lap. Ambil kotak bertanda tanya untuk mendapat nitro super, gelombang yang memperlambat lawan, atau pilot otomatis. Tekan E untuk memakainya. Lepaskan drift setelah muncul percikan biru untuk melesat.</p>'+
 '<p><strong>Jelajah</strong> &nbsp; Mainkan Rin, kumpulkan 12 kristal, dan ikuti lingkaran kuning di peta untuk misi kurir. Titik biru menandai mobil yang bisa kamu kendarai. Berhenti sebelum keluar.</p>'+
 '<p>Jika kursor terkunci, tekan Esc untuk melepasnya. Tekan P untuk menjeda kapan saja.</p>',[['Kembali',close]])
}
function result(){
 mode='result';const p=play.player,old=prefs.get('best'+track,0),record=!old||p.end<old;
 if(record)prefs.set('best'+track,p.end);
 let html='<p>Waktu &nbsp;<strong>'+clock(p.end)+'</strong> &nbsp; '+(record?'Rekor baru!':'Rekor '+clock(old))+'<br>Lap tercepat &nbsp;'+clock(Math.min(...play.times))+'</p>';
 play.order.forEach((o,i)=>html+='<div class="row"><b>'+(i+1)+' &nbsp; '+(o===p?'<strong>KAMU</strong>':o.name)+'</b>'+cars[o.type].name+'<span>'+(o.end?clock(o.end):'Di lintasan')+'</span></div>');
 panel('result',p.rank===1?'Juara pertama!':'Posisi '+p.rank+' / 6',arenas[track]+' • FINIS',html,[['Balap lagi',restart],['Kembali ke garasi',garage]])
}
function icon(){const on=audio.on;$('audio').querySelector('use').setAttribute('href',on?'#speaker':'#silent');$('audio').setAttribute('aria-pressed',String(on))}
function toggleSound(){audio.on=!audio.on;prefs.set('sound',audio.on);icon();if(audio.on)audio.wake();else audio.engine(null)}
$('audio').onclick=toggleSound;$('guide').onclick=help;$('pause').onclick=pause;$('closeBox').onclick=close;
$('prev').onclick=()=>select(track,car-1);$('next').onclick=()=>select(track,car+1);$('play').onclick=start;
$('screen').onclick=async()=>{
 try{
  if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()
 }catch{$('screen').title='Layar penuh tidak tersedia. Gunakan F11.'}
};
$('overlay').addEventListener('click',e=>{if(e.target===$('overlay'))close()});
document.addEventListener('pointerdown',e=>{
 if(e.target.closest('button')){audio.wake();audio.fx('click')}
},true);
window.addEventListener('keydown',e=>{
 const key=e.code;
 if(e.ctrlKey||e.metaKey||e.altKey||mode==='load'||mode==='error')return;
 if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(key)&&!(e.target instanceof HTMLButtonElement&&key==='Space'))e.preventDefault();
 if(e.repeat)return;
 if(key==='KeyM'){toggleSound();return}
 if(box){
  if(key==='Escape'||(box==='pause'&&key==='KeyP')){e.preventDefault();close()}
  else if(key==='Enter'&&!(e.target instanceof HTMLButtonElement)){e.preventDefault();$('actions').firstChild?.click()}
  return
 }
 if(mode==='garage'){
  if(key==='Enter'&&e.target instanceof HTMLButtonElement&&e.target.matches(':focus-visible')&&!e.target.matches('.card,#next,#prev'))return;
  if(key==='Enter'){e.preventDefault();start();return}
  if(key==='ArrowLeft'||key==='ArrowRight')select(track,car+(key==='ArrowLeft'?-1:1));
  if(key==='ArrowUp'||key==='ArrowDown')select(track+(key==='ArrowUp'?-1:1));
  return
 }
 if(mode!=='play')return;
 if(key==='KeyP'||key==='Escape'){e.preventDefault();pause();return}
 keys.add(key);play.press(key)
});
window.addEventListener('keyup',e=>keys.delete(e.code));
view.addEventListener('pointerdown',e=>{
 if(e.button!==0)return;
 drag={x:e.clientX,y:e.clientY};view.setPointerCapture?.(e.pointerId);
 if(mode==='play'){audio.wake();lock()}
});
document.addEventListener('pointermove',e=>{
 if(!drag&&!document.pointerLockElement)return;
 if(document.pointerLockElement===view)return;
 if(!drag)return;
 const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
 drag.x=e.clientX;drag.y=e.clientY;
 if(mode==='garage'&&!box)yaw+=dx*.011;
 if(mode==='play')play.look(dx,dy)
});
document.addEventListener('mousemove',e=>{if(document.pointerLockElement===view&&mode==='play')play.look(e.movementX,e.movementY)});
window.addEventListener('pointerup',()=>drag=null);window.addEventListener('pointercancel',()=>drag=null);
view.addEventListener('wheel',e=>{
 if(mode==='play'){e.preventDefault();play.zoom=clamp(play.zoom+e.deltaY*.001,.62,1.85)}
},{passive:false});
window.addEventListener('blur',()=>{keys.clear();drag=null;if(mode==='play')pause()});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='play')pause()});
view.addEventListener('webglcontextlost',e=>{e.preventDefault();error(Error('Konteks grafis terputus.'))});
function animate(now){
 let dt=clamp((now-previous)*.001,0,.08);previous=now;
 try{
  if(mode==='garage')showCar(dt);
  else if(mode==='play'){
   adaptResolution(dt);acc+=dt;
   while(acc>=1/100&&!play.finished){play.frame(.01);acc-=.01}
   play.render(g,models);hud.update();audio.engine(play.foot||play.count>0?null:play.player);
   if(play.finished)result()
  }
 }catch(e){error(e);return}
 if(mode!=='error')requestAnimationFrame(animate)
}
try{
 $('mount').appendChild(view);g=new Engine(view);models=new Models(g);cards($('cards'),i=>select(i));select();icon();resetTime();requestAnimationFrame(animate)
}catch(e){error(e)}

