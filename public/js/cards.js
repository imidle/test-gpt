import {rng} from './engine.js';
import {arenas} from './places.js';
// Compact vector illustrations for the three arena selectors.
const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
const rect=(x,y,w,h,c)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+c+'"/>';
function castle(){
 const r=rng(110);
 function tower(x,y,s){return `<g transform="translate(${x} ${y}) scale(${s})">
 <path fill="#fff3c1" d="M-18 0h36v103h-36z"/><path fill="#b8827b" d="M4 0h14v103H4z"/>
 <path fill="#e04934" d="M-24 0 0-52 24 0"/><path fill="#812e45" d="M0-52 24 0H7"/>
 <path fill="#ffdeb0" d="M-21 0h42v7h-42z"/><path fill="#c44945" d="M0-52v-17l26 6-25 5v6"/>
 ${repeat(3,i=>rect(-11+i*10,13,4,11,'#544266'))}<path fill="#93606d" d="M-20 31h40v3h-40z"/>
 ${repeat(2,i=>rect(-9+i*13,43,5,15,'#383a64'))}</g>`}
 return `<circle cx="461" cy="61" r="46" fill="#ffe792"/>
 <path d="M0 97L142 73 193 100 268 35 355 95 438 65 500 95 600 40V205H0" fill="#6dadbf"/>
 <path fill="#e5f5ee" d="M234 65L268 35 307 66 266 51 256 60 258 52"/>
 <path fill="#518a91" d="M50 163L174 83 213 129 295 73 343 110 479 99 554 86 600 124V205H50"/>
 ${tower(361,79,.73)}${tower(416,67,.92)}${tower(492,101,.78)}
 ${rect(350,104,143,56,'#d79d82')}${repeat(13,i=>rect(346+i*12,96,8,14,'#ffe8aa'))}
 ${tower(384,110,.72)}${tower(460,90,.73)}
 <path fill="#623956" d="M406 168v-29a14 14 0 0 1 28 0v29"/>
 <path fill="#88b643" d="M80 188Q241 112 401 151Q521 132 600 169V205H80"/>
 <path fill="#eed196" d="M411 146H428Q459 166 390 175T469 205H278Q279 175 391 164T411 146"/>
 ${repeat(26,i=>{let x=i<13?148+r()*162:484+r()*135,y=r()*30+147;return '<path transform="translate('+x+' '+y+') scale('+(.6+r())+')" fill="'+(i%2?'#144f50':'#297147')+'" d="M-18 20L-6 0H-13L0-32 15 0H7L21 20Z"/>'})}`
}
function neon(){
 const r=rng(124);
 return `<circle cx="401" cy="91" r="72" fill="url(#orb)"/>
 ${repeat(8,i=>rect(330,90+i*9,141,1+i*.48,'#9b348c'))}
 ${repeat(3,j=>repeat(16,i=>{
  let x=i*40+r()*17-18,w=30+r()*47,h=Math.floor(42+r()*116)*(1-Math.max(0,1-Math.abs(x-387)/147)*.72)+j*9;
  let y=181-h,c=i%3?'#ff338d':'#26def2',base=['#603399','#32135b','#140e38'][j];
  return rect(x,y,w,h,base)+rect(x+5,y-9,w*.53,10,base)+rect(x+7,y-28,2,27,c)+rect(x,y,w,3,c)+rect(x+w-3,y,3,h,c)+repeat(Math.floor(h/9),k=>rect(x+5,y+k*9+5,r()*w*.68,2,i%3?'#994ae3':'#1b83de'))
 }))}
 <path fill="#212268" d="M358 139H428L600 205H150z"/><path fill="#3be7ff" d="M370 139L279 205H245Z M406 139L478 205H511Z"/>
 <path fill="#ee378e" d="M350 139L130 205H206ZM434 139L534 205H600Z"/>
 <path fill="#b878ff" d="M365 149h48l6 2h-64zM341 162h91l7 3H334zM315 184h139l10 6H305z"/>
 <path stroke="#fa378e" stroke-width="4" fill="none" d="M308 142V78H464V145"/><path stroke="#66faff" stroke-width="2" d="M310 77H466"/>
 <path fill="#090e29" d="M450 0h30v137h-30z"/>${repeat(4,i=>'<path fill="#ff539f" d="M455 '+(24+i*21)+'l8 7 10-7v7l-10 8-8-8z"/>')}`
}
function port(){
 const r=rng(699);
 return `<circle cx="419" cy="74" r="53" fill="#fff9bc"/>
 <path fill="#9176a9" d="M120 137L190 78 253 94 324 55 410 124 543 76 600 131v60H120z"/>
 ${repeat(16,i=>{const h=r()*64+19,x=145+i*28,y=145-h;return rect(x,y,29,h,i%3?'#b67789':'#db8e78')+repeat(4,k=>rect(x+2,y+5+k*8,20,3,'#fac09a'))})}
 ${rect(0,139,600,61,'#239bbc')}${repeat(36,i=>rect(220+r()*362,142+r()*57,r()*48,2,'#7dd4de'))}
 <path fill="#fecc9f" d="M450 136H600V200H229Q366 158 480 150Z"/>
 <g transform="translate(383 99)" stroke="#864668" stroke-width="3"><path d="M-28 51 0 0 28 51" stroke-width="6"/><circle r="51"/><circle r="47" stroke="#fa935e"/>
 ${repeat(12,i=>'<g transform="rotate('+i*30+')"><path d="M0 0V-50"/><circle cy="-50" r="5" fill="#e34c56"/></g>')}</g>
 <path fill="#3b294c" d="M510 210q33-96-14-156l8-2q53 57 23 158"/>
 ${repeat(7,i=>'<path transform="translate(501 55) rotate('+(-154+43*i)+')" d="M0 0Q28-42 84 4Q27-16 0 7" fill="#234653"/>')}
 <path fill="#243857" d="M418 202L501 171 600 162v40Z"/>`
}
function art(id){
 let [a,b]=[['#39b8fd','#fff0bd'],['#130c4b','#c52cb1'],['#ff886b','#ffe5a8']][id];
 return `<svg class="art" viewBox="0 0 600 200" preserveAspectRatio="xMidYMid slice">
 <defs><linearGradient id="sky${id}" x1="0" x2="0" y1="0" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>
 ${id===1?'<linearGradient id="orb" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#ffc341"/><stop offset=".7" stop-color="#f2388e"/></linearGradient>':''}</defs>
 <path fill="url(#sky${id})" d="M0 0h600v200H0z"/>
 ${id!==1?'<path fill="#fffcf1" opacity=".82" d="M145 45q16-19 47-11 35-41 79-5l72 11zM421 63l59-13q34-33 71-13l49 26z"/>':''}
 ${[castle,neon,port][id]()}</svg>`
}
export function cards(node,choose){
 arenas.forEach((name,i)=>{
  const b=document.createElement('button');b.className='card';
  b.innerHTML=art(i)+'<span class="mode"><svg><use href="#'+(i===2?'world':'flag')+'"/></svg>'+(i===2?'OPEN WORLD':'SIRKUIT 0'+(i+1))+'</span><strong>'+name+'</strong><span class="mark"><svg><use href="#check"/></svg></span>';
  b.onclick=()=>choose(i);node.appendChild(b)
 })
}

