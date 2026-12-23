/* Main Character: a crayon role playing game.
   World units: x left/right (0 = middle), y down. The journey runs up the page, so
   progress p = -y. Every sprite sheet holds three redrawn frames side by side ("boil"). */
const $=id=>document.getElementById(id), cv=$('cv'), c=cv.getContext('2d');
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), hyp=Math.hypot, PI=Math.PI;
const ART={};
const NAMES='mouse eye tree1 tree2 rock cheese crumb button t_trees t_rock t_cheese t_road road1 road2 paper crayon'.split(' ');
const seeded=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};

/* ---------- chapters ---------- */
const CH=[
 {name:'Up the road',len:2700,amp:120,gap:185,roll:0,walk:0,talk:['Morning, little one. The cheese is at the top of this road.','Walk around the trees. You can hop over rocks, we don’t mind.','See a hole in the ground? It’s a shortcut. A dark one, with good crumbs in it.','My pebble rolled off somewhere up there. If you find it, take it to my sister. She sits beside the cheese.']},
 {name:'Loose stones',len:3500,amp:150,gap:170,roll:3,walk:0,talk:['You again! Mind yourself today. My cousins have learned to roll.','Wait for them to pass, or hop right over.','And the pebble has wandered off again. You know who to take it to.']},
 {name:'The wood wakes up',len:4300,amp:165,gap:158,roll:0,walk:3,talk:['Did you hear feet last night? It was the trees.','You can’t hop a tree. Watch which way it’s shuffling, then go behind it.','The pebble followed them. Of course it did.']},
 {name:'Everything moves',len:5100,amp:175,gap:150,roll:4,walk:4,talk:['Rolling cousins, walking trees. I’m the only one sitting still.','Take your time. The cheese isn’t going anywhere.','The pebble might be. Keep an eye out.']},
 {name:'The big cheese',len:6000,amp:180,gap:138,roll:3,walk:4,talk:['This is the longest road there is, and the biggest cheese.','You were a very small mouse when we met. Look at you now.','One last pebble. Then go and eat.']}];
const PERKS={heart:['Bigger heart','One more heart, and all of them filled'],paws:['Quick paws','Walk faster'],nose:['Good nose','Crumbs come to you from further away'],hop:['Springy legs','Hop higher and further']};
const need=l=>5+l*3, HW=84, EDGE=430;

/* ---------- saved journey ---------- */
const fresh=()=>({ch:0,lv:1,xp:0,crumbs:0,buttons:0,pebbles:0,naps:0,perks:{heart:0,paws:0,nose:0,hop:0}});
let S=fresh(), mute=false;
try{const o=JSON.parse(localStorage.getItem('main-character'));if(o&&CH[o.ch])S={...S,...o,perks:{...S.perks,...o.perks}};mute=localStorage.getItem('main-character-mute')==='1'}catch(e){}
const save=()=>{try{localStorage.setItem('main-character',JSON.stringify(S))}catch(e){}};

/* ---------- pencil sounds ---------- */
let ac,noise;
function wake(){if(ac){if(ac.state==='suspended')ac.resume();return}
 try{ac=new(window.AudioContext||window.webkitAudioContext)();noise=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}catch(e){ac=null}}
function scratch(f,len,vol){if(!ac||mute)return;const s=ac.createBufferSource(),b=ac.createBiquadFilter(),g=ac.createGain(),t=ac.currentTime;s.buffer=noise;b.type='bandpass';b.Q.value=1.4;b.frequency.setValueAtTime(f,t);b.frequency.linearRampToValueAtTime(f*1.5,t+len);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+.012);g.gain.exponentialRampToValueAtTime(.0008,t+len);s.connect(b).connect(g).connect(ac.destination);s.start(t,Math.random()*.5,len+.05)}
function note(f,at=0,len=.16,vol=.09){if(!ac||mute)return;const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+at;o.type='triangle';o.frequency.value=f;g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0008,t+len);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+len+.02)}
const tune=(...n)=>n.forEach((f,i)=>note(f,i*.11,.26));

/* ---------- building a chapter ---------- */
let G=null, mode='title', clock=0;
function build(i){
 const C=CH[i],R=seeded(77+i*131),r=(a,b)=>a+(b-a)*R();
 const ph=r(0,6),w1=2*PI/r(860,980),w2=2*PI/r(1500,1900);
 const ease=p=>clamp((p-120)/420,0,1)*clamp((C.len-60-p)/420,0,1);
 const f=p=>ease(p)*(Math.sin(p*w1+ph)*C.amp+Math.sin(p*w2)*C.amp*.4);
 const nx=p=>{const d=(f(p+4)-f(p-4))/8;return 1/hyp(1,d)}; // turns sideways distance into road distance
 const obs=[],mov=[],crumbs=[],deco=[],keep=[];
 const add=(t,x,p,s=1,o={})=>{const k={t,x,y:-p,s,rock:t==='rock',flip:R()<.5,o:R()*9|0,...o};k.rx=(k.rock?29:17)*s;k.ry=(k.rock?14:9)*s;obs.push(k);return k};
 const tree=()=>R()<.5?'tree1':'tree2';
 const start=170,end=C.len;
 keep.push([f(start)+118,start,90],[-122,end-150,90]);
 // things on the road
 let side=R()<.5?1:-1,n=0;
 const pp=end*r(.42,.56);
 // mouse holes: each pair is joined by a tunnel
 const holes=[],hole=(q,other)=>{const h=end*q,sd=f(h)>0?-1:1,k={x:f(h)+sd*142,y:-h,p:h,rim:ring(0,0,37,17)};holes.push(k);keep.push([k.x,h,88],[f(h)+sd*95,h,70]);if(other){k.to=other;other.to=k;k.end=true}else for(const j of[70,102])crumbs.push({x:f(h)+sd*j,y:-h});return k};
 hole(.37,hole(.19));if(i>1)hole(.86,hole(.64));
 for(let p=430;p<end-330;p+=C.gap*r(.9,1.12)){
  if(Math.abs(p-pp)<75||holes.some(h=>Math.abs(p-h.p)<72))continue;
  n++;side=R()<.72?-side:side;const x=f(p),k=nx(p),wide=1/k;
  if(C.roll&&n%C.roll===0){mov.push(add('rock',x,p,.95,{move:'roll',cx:x,span:150,v:r(80,105)+i*9,ph:r(0,6)}));keep.push([x,p,205]);crumbs.push({x,y:-p})}
  else if(C.walk&&n%C.walk===1){mov.push(add(tree(),x,p,1,{move:'walk',cx:x,span:56*wide,v:r(30,40)+i*5,ph:r(0,6)}));keep.push([x,p,120])}
  else if(i&&R()<.24){add(tree(),x-72*wide,p,r(.85,1));add(tree(),x+72*wide,p+r(-8,8),r(.85,1));crumbs.push({x,y:-p})}
  else{const off=side*r(20,52)*wide;add(R()<.52?'rock':tree(),x+off,p,r(.85,1.05));
   if(R()<.8){const q=-side*42;for(let j=-1;j<2;j++)if(R()<.72)crumbs.push({x:f(p+j*38)+q/nx(p+j*38),y:-(p+j*38)})}}
 }
 // the wandering pebble, just off the road
 const ps=f(pp)>0?-1:1;const pebble={x:f(pp)+ps*175,y:-pp};keep.push([pebble.x,pp,95],[f(pp)+ps*115,pp,95]);
 // woods and boulders either side
 for(let p=-460;p<end+620;p+=62)for(let x=-800;x<=800;x+=88){
  const X=x+r(-30,30),P=p+r(-24,24),d=Math.abs(X-f(P))*nx(P);
  if(d<HW+34||keep.some(k=>hyp(X-k[0],P-k[1])<k[2])||(P>end-110&&hyp(X,P-end)<330))continue;
  if(P<330&&P>-160&&Math.abs(X)<205)continue;
  const thick=Math.abs(X)>EDGE-30?.8:d>200?.42:.3;
  if(R()<thick)add(R()<.8?tree():'rock',X,P,r(.8,1.12));else if(R()<.6)deco.push({x:X,y:-P,k:R()*3|0});
 }
 for(const m of mov)for(let j=obs.length-1;j>=0;j--){const o=obs[j];if(o!==m&&Math.abs(o.y-m.y)<44&&Math.abs(o.x-m.cx)<m.span+46)obs.splice(j,1)}
 // road edges, walked once and reused
 const edges=[-1,1].map(s=>{const a=[];for(let p=-520;p<=end-70;p+=11){const d=(f(p+4)-f(p-4))/8,L=hyp(1,d);a.push([f(p)+s*HW/L,-p-s*HW*d/L*-1])}return a});
 return{i,C,f,nx,holes,buttons:0,obs,mov,crumbs,deco,pebble,edges,has:false,given:false,met:false,sisMet:false,bits:[],
  old:{x:f(start)+118,y:-start},sis:{x:-122,y:-(end-150)},goal:{x:0,y:-end,bite:0},safe:60,
  m:{x:0,y:-60,vx:0,vy:0,kx:0,ky:0,z:0,hop:0,cd:0,inv:0,face:1,rot:0,step:0,hp:maxHp()},cam:{x:0,y:-60},shake:0,win:0,t:0}
}
const ring=(x,y,a,b,n=26)=>Array.from({length:n+1},(_,i)=>{const t=i/n*2*PI-PI/2,w=1+Math.sin(i*2.3)*.035;return[x+Math.cos(t)*a*w,y+Math.sin(t)*b*w]});

/* ---------- underground ---------- */
const UW=62; // half the width of a tunnel
// A tunnel is a small world of its own, shaped like a chapter so the same step and draw code runs it.
function dig(top,a,b){
 const R=seeded(991+top.i*57+Math.round(a.p)),r=(x,y)=>x+(y-x)*R(),i=top.i,len=clamp((b.p-a.p)*.85,760,1200);
 const ph=r(0,6),w=2*PI/r(430,540),ease=p=>clamp(p/160,0,1)*clamp((len-p)/160,0,1),f=p=>ease(p)*Math.sin(p*w+ph)*(80+i*8),nx=p=>{const d=(f(p+4)-f(p-4))/8;return 1/hyp(1,d)};
 const pockets=[{x:0,p:0,r:70},{x:0,p:len,r:74}],crumbs=[],roots=[],falls=[],step=len/(4+(len>950?1:0));let sd=R()<.5?1:-1;
 for(let p=step*.8,n=0;p<len-120;p+=step,n++){sd=-sd;const k={x:f(p)+sd*(43/nx(p)+36),p,r:66,side:sd};pockets.push(k);for(let j=0;j<4;j++)crumbs.push({x:k.x+Math.cos(j*1.6)*24+sd*8,y:-(p+Math.sin(j*1.6)*22)-6});k.last=true}
 const deep=pockets[pockets.length-1-(R()*2|0)],prize={x:deep.x+deep.side*10,y:-deep.p};for(let j=crumbs.length-1;j>=0;j--)if(hyp(crumbs[j].x-prize.x,crumbs[j].y-prize.y)<34)crumbs.splice(j,1);
 const gap=140-i*8;let s2=1;
 for(let p=150,n=0;p<len-110;p+=gap*r(.85,1.15),n++){
  if(n%2===0){const near=pockets.find(k=>k.side&&Math.abs(k.p-p)<85);s2=near?-near.side:-s2;roots.push({p,side:s2,len:r(64,76),v:r(1.1,1.5)+i*.12,ph:r(0,6),x:f(p)+s2*(UW+6)/nx(p),y:-p})}
  else falls.push({x:f(p)+r(-24,24),y:-p,t:-1})
  crumbs.push({x:f(p+gap*.5),y:-(p+gap*.5)})}
 // walls: keep only the parts of each outline that aren't inside another space
 const inC=(x,p,m=0)=>p>0&&p<len&&Math.abs(x-f(p))*nx(p)<UW-m,inP=(x,p,no)=>pockets.some(k=>k!==no&&hyp(x-k.x,p-k.p)<k.r-1),walls=[];
 const runs=(pts,hid)=>{let q=[];for(const v of pts){if(hid(v[0],-v[1])){if(q.length>1)walls.push(q);q=[]}else q.push(v)}if(q.length>1)walls.push(q)};
 const sides=[-1,1].map(k=>{const v=[];for(let p=0;p<=len;p+=9){const d=(f(p+4)-f(p-4))/8,L=hyp(1,d);v.push([f(p)+k*UW/L,-p+k*UW*d/L])}return v});
 sides.forEach(v=>runs(v,(x,p)=>inP(x,p)));const rings=pockets.map(k=>{const v=ring(k.x,-k.p,k.r,k.r,44);runs(v,(x,p)=>inC(x,p,1)||inP(x,p,k));return v});
 // nudges the mouse back into the open part of the tunnel
 const fit=m=>{const g=19;let best=null,bd=1e9;const p=clamp(-m.y,0,len),d=(m.x-f(p))*nx(p),c0=clamp(d,-UW+g,UW-g);const t=[[f(p)+c0/nx(p),-p]];for(const k of pockets){const dx=m.x-k.x,dy=m.y+k.p,l=hyp(dx,dy),q=Math.min(l,k.r-g);t.push(l?[k.x+dx/l*q,-k.p+dy/l*q]:[m.x,m.y])}for(const[x,y]of t){const e=hyp(x-m.x,y-m.y);if(e<bd){bd=e;best=[x,y]}}if(bd>.01)[m.x,m.y]=best};
 const far={x:1e6,y:1e6,bite:0};
 return{under:true,top,a,b,i,C:{len},f,nx,fit,sides,rings,walls,roots,falls,prize,holes:[{x:0,y:0,to:a},{x:0,y:-len,to:b,end:true}],glow:185-i*8,
  obs:[],mov:[],deco:[],crumbs,bits:[],rubble:[],old:far,sis:far,goal:far,pebble:far,met:true,sisMet:true,given:true,has:top.has,safe:0,m:top.m,cam:{x:0,y:0},shake:0,win:0,t:0}
}
const rootPts=k=>{const e=k.len*(.48+.52*(.5+.5*Math.sin(G.t*k.v+k.ph))),n=8;return Array.from({length:n+1},(_,i)=>{const u=i/n;return[k.x-k.side*e*u,k.y+Math.sin(u*5+k.ph+G.t*.8)*7*u+u*u*8]})};
function stepUnder(dt){const o=G,m=o.m;o.fit(m);
 if(Math.random()<dt*.35)note(900+Math.random()*700,0,.22,.018);
 for(const k of o.roots){k.pts=rootPts(k);if(!m.inv&&m.z<=9&&Math.abs(k.y-m.y)<60){const q=k.pts.find(v=>Math.abs(v[0]-m.x)<18&&Math.abs(v[1]-m.y+3)<11);if(q){hurt(m.x-q[0]-k.side*12,m.y-q[1]);if(mode!=='play')return}}}
 for(const k of o.falls){if(k.t<0){if(!k.done&&m.y-k.y<120&&m.y-k.y>-30){k.t=0;scratch(260,.5,.25)}continue}
  k.t+=dt;if(k.t>=1){k.t=-1;k.done=true;o.shake=Math.max(o.shake,.6);puff(k.x,k.y-8,12);scratch(300,.22,.7);for(let j=0;j<4;j++)o.rubble.push([k.x+(Math.random()-.5)*44,k.y+(Math.random()-.5)*18,6+Math.random()*7]);
   if(!m.inv&&((m.x-k.x)/40)**2+((m.y-k.y)/24)**2<1){hurt(m.x-k.x,m.y-k.y);if(mode!=='play')return}}}
 if(!o.gotPrize&&hyp(m.x-o.prize.x,m.y-10-o.prize.y)<30){o.gotPrize=true;o.top.buttons++;S.buttons++;S.xp+=4;m.hp=Math.min(maxHp(),m.hp+1);tune(523,784,1046,1318);puff(o.prize.x,o.prize.y-10,12);hud();hint('A lost button! +1 heart',2.8)}
}
// the page closes in around the mouse, then opens somewhere else
let iris=null;
const swap=fn=>{mode='iris';iris={t:0,fn};scratch(500,.35,.35);note(260,0,.3,.05);note(180,.12,.3,.05)};
function useHole(){const o=G,m=o.m;let near=null;for(const h of o.holes)if(hyp(m.x-h.x,(m.y-h.y)*1.5)<30)near=h;
 if(!near){if(!o.holes.some(h=>hyp(m.x-h.x,m.y-h.y)<58))o.latch=false;
  if(!o.under&&!o.hintHole&&o.holes.some(h=>hyp(m.x-h.x,m.y-h.y)<150)){o.hintHole=1;hint('A mouse hole! Walk in',2.8)}return}
 if(o.latch||m.hop>0)return;
 swap(()=>{let g;if(o.under){g=o.top;g.has=o.has;g.safe=Math.max(g.safe,near.to.p);m.x=near.to.x;m.y=near.to.y}
  else{const a=near.end?near.to:near,b=near.end?near:near.to;g=a.dug=a.dug||dig(o,a,b);g.has=o.has;const e=g.holes[near.end?1:0];m.x=e.x;m.y=e.y;g.safe=near.end?g.C.len:0;if(!S.dark){S.dark=1;hint('Hop the roots, dodge shadows',4)}}
  G=g;g.latch=true;Object.assign(m,{vx:0,vy:0,kx:0,ky:0,inv:1.2});g.cam.x=m.x;g.cam.y=m.y})}
const maxHp=()=>3+S.perks.heart, hopLen=()=>.54*(1+.17*S.perks.hop);

/* ---------- controls ---------- */
const keys={},stick={id:null,x:0,y:0,dx:0,dy:0};
cv.addEventListener('pointerdown',e=>{wake();if(mode!=='play')return;if(stick.id===null){stick.id=e.pointerId;stick.x=e.clientX;stick.y=e.clientY;stick.dx=stick.dy=0;try{cv.setPointerCapture(e.pointerId)}catch(x){}}else hop()});
cv.addEventListener('pointermove',e=>{if(e.pointerId!==stick.id)return;let x=e.clientX-stick.x,y=e.clientY-stick.y,l=hyp(x,y);if(l>52){stick.x+=x*(1-52/l);stick.y+=y*(1-52/l);x*=52/l;y*=52/l}stick.dx=x/52;stick.dy=y/52});
const letGo=e=>{if(!e||e.pointerId===stick.id){stick.id=null;stick.dx=stick.dy=0}};
cv.addEventListener('pointerup',letGo);cv.addEventListener('pointercancel',letGo);
const DIR={ArrowUp:'u',KeyW:'u',ArrowDown:'d',KeyS:'d',ArrowLeft:'l',KeyA:'l',ArrowRight:'r',KeyD:'r'};
addEventListener('keydown',e=>{if(DIR[e.code]){keys[DIR[e.code]]=1;if(mode==='play')e.preventDefault()}if(e.code==='Space'&&mode==='play'){e.preventDefault();if(!e.repeat)hop()}});
addEventListener('keyup',e=>{if(DIR[e.code])keys[DIR[e.code]]=0});
addEventListener('blur',()=>{for(const k in keys)keys[k]=0;letGo()});
$('hop').addEventListener('pointerdown',e=>{e.preventDefault();wake();hop()});
document.addEventListener('contextmenu',e=>e.preventDefault());
function hop(){const m=G.m;if(mode!=='play'||m.hop>0||m.cd>0||G.win)return;m.hop=hopLen();G.hopped=1;scratch(900,.16,.35);note(330,0,.1,.05);note(495,.05,.1,.05)}

/* ---------- one step of the world ---------- */
function step(dt){
 const m=G.m,o=G;o.t+=dt;
 for(const k of o.mov){const w=k.v/k.span,s=Math.sin(o.t*w+k.ph);k.px=k.x;k.x=k.cx+s*k.span;k.turn=(k.turn||0)+(k.x-k.px)/30}
 for(const b of o.bits){b.x+=b.vx*dt;b.y+=b.vy*dt;b.vy+=240*dt;b.l-=dt}o.bits=o.bits.filter(b=>b.l>0);
 o.shake=Math.max(0,o.shake-dt*3);
 if(o.win){winStep(dt);return}
 let ix=(keys.r?1:0)-(keys.l?1:0)+stick.dx,iy=(keys.d?1:0)-(keys.u?1:0)+stick.dy,l=hyp(ix,iy);if(l>1){ix/=l;iy/=l}else if(l<.14)ix=iy=0;
 const sp=168*(1+.1*S.perks.paws)*(m.hop>0?1.15:1),q=1-Math.exp(-dt*13);
 m.vx+=(ix*sp-m.vx)*q;m.vy+=(iy*sp-m.vy)*q;m.kx*=Math.exp(-dt*6);m.ky*=Math.exp(-dt*6);
 m.x=clamp(m.x+(m.vx+m.kx)*dt,-EDGE,EDGE);m.y=clamp(m.y+(m.vy+m.ky)*dt,-o.C.len-120,60);
 pose(m,dt);
 m.cd=Math.max(0,m.cd-dt);m.inv=Math.max(0,m.inv-dt);
 if(m.hop>0){const T=hopLen();m.hop-=dt;const u=clamp(1-m.hop/T,0,1);m.z=Math.sin(u*PI)*(44+7*S.perks.hop);if(m.hop<=0){m.hop=m.z=0;m.cd=.22;scratch(300,.09,.3)}}
 if(o.under){stepUnder(dt);if(mode!=='play')return}
 // bumps
 if(!m.inv)for(const k of o.obs){if(Math.abs(k.y-m.y)>40)continue;const dx=m.x-k.x,dy=m.y-k.y;if(k.rock&&m.z>10)continue;
  if((dx/(k.rx+17))**2+(dy/(k.ry+8))**2<1){hurt(dx,dy);break}}
 if(mode!=='play')return;
 // crumbs
 const reach=30+34*S.perks.nose;
 for(const b of o.crumbs){if(b.got)continue;const dx=m.x-b.x,dy=m.y-12-b.y,d=hyp(dx,dy);if(d<26){b.got=1;S.crumbs++;S.xp++;puff(b.x,b.y-14,4);note(620+(S.xp%5)*70,0,.12,.07);scratch(2400,.05,.15);hud()}else if(d<reach){b.x+=dx/d*300*dt;b.y+=dy/d*300*dt}}
 if(S.xp>=need(S.lv)){S.xp-=need(S.lv);levelUp('Level '+(S.lv+1));return}
 const near=(a,d)=>hyp(m.x-a.x,m.y-a.y)<d;
 if(!o.has&&!o.given&&near(o.pebble,34)){o.has=true;tune(392,523,659);puff(o.pebble.x,o.pebble.y-10,8);hint('You found the pebble',2.6)}
 if(!o.met&&near(o.old,96)){o.met=true;say('Old rock',o.C.talk)}
 if(near(o.sis,96)&&m.hop<=0){
  if(o.has){o.has=false;o.given=true;S.pebbles++;say('Sister rock',['My pebble! You carried it all this way?','Then you’ve earned this. Go on, the cheese is right there.'],()=>levelUp('A gift from the rock'))}
  else if(!o.sisMet&&!o.given){o.sisMet=true;say('Sister rock',['No pebble with you? Never mind, little one.','The cheese is right there.'])}}
 if(!o.under){const p=-m.y,mark=Math.floor(p/(o.C.len/4))*(o.C.len/4);if(mark>o.safe&&p<o.C.len-250)o.safe=mark}
 if(o.i===0&&o.met){if(!o.hintHop&&o.obs.some(k=>k.rock&&k.y<m.y&&m.y-k.y<150&&Math.abs(k.x-m.x)<60)&&!o.hopped){o.hintHop=1;hint('Tap Hop to jump over rocks',3.2)}}
 useHole();if(mode!=='play')return;
 if(near(o.goal,92)){o.win=.001;o.from=[m.x,m.y];m.hop=m.z=0;letGo();$('hop').hidden=true;tune(523,659,784,1046)}
}
function pose(m,dt){const v=hyp(m.vx,m.vy);if(Math.abs(m.vx)>14)m.face=m.vx>0?1:-1;
 // the drawing already looks uphill, so tilt from that angle
 let t=0;if(v>20){const a=Math.atan2(-m.vy,Math.abs(m.vx)+30);t=-(clamp(a,-.75,1.25)-.42)*.75}
 m.rot+=(t-m.rot)*(1-Math.exp(-dt*10));const a=m.step;m.step+=v*dt/26;if(Math.floor(a)!==Math.floor(m.step)&&m.z<=0)scratch(1500+Math.random()*700,.045,.1)}
function puff(x,y,n){for(let i=0;i<n;i++){const a=Math.random()*7,v=50+Math.random()*90;G.bits.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-70,l:.35+Math.random()*.35,a:Math.random()*3})}}
function hurt(dx,dy){const m=G.m,l=hyp(dx,dy)||1;m.hp--;m.inv=1.5;m.kx=dx/l*330;m.ky=dy/l*330;m.hop=m.z=0;G.shake=1;puff(m.x,m.y-20,12);scratch(420,.24,.7);note(150,0,.2,.12);try{navigator.vibrate&&navigator.vibrate(40)}catch(e){}hud();
 if(m.hp<=0){S.naps++;save();card('mid',`<h2>Time for a nap</h2><p>The mouse curls up ${G.under?'in a warm corner of the tunnel':'at the side of the road'}. The cheese will keep.</p><div class="foot"><button class="go">Wake up</button></div>`,()=>{revive();resume()})}}
function revive(){const o=G,m=o.m;o.latch=true;let p=o.safe;const ok=p=>!o.obs.some(k=>hyp((k.cx??k.x)-o.f(p),k.y+p)<(k.move?k.span+50:58));while(!ok(p)&&p>60)p-=12;Object.assign(m,{x:o.f(p),y:-p,vx:0,vy:0,kx:0,ky:0,hp:maxHp(),inv:2,z:0,hop:0});o.cam.x=m.x;o.cam.y=m.y;hud()}
function winStep(dt){const o=G,m=o.m,a=o.win;o.win+=dt;const tx=-96,ty=o.goal.y+26;m.inv=0;
 if(o.win<.9){const u=o.win/.9;m.x=o.from[0]+(tx-o.from[0])*u;m.y=o.from[1]+(ty-o.from[1])*u;m.z=Math.abs(Math.sin(u*PI*2))*22;m.face=1;m.rot=0}
 else{m.z=Math.abs(Math.sin(o.win*9))*6;[1.2,1.75,2.3].forEach((t,i)=>{if(a<t&&o.win>=t){o.goal.bite=i+1;puff(-40+i*30,o.goal.y-80,14);scratch(700,.16,.7);scratch(1900,.1,.5)}});
  if(o.win>3.1){mode='card';done()}}}

/* ---------- words ---------- */
let after=null;
function card(cls,html,next){mode='card';letGo();after=next;$('veil').className=cls;$('card').className=cls==='mid'?'':'talk';$('card').innerHTML=html;$('veil').hidden=false;$('hop').hidden=true;hint();const b=$('card').querySelector('button');if(b)b.focus({preventScroll:true})}
function resume(){$('veil').hidden=true;$('hop').hidden=false;mode='play'}
$('card').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||!after)return;wake();scratch(1200,.08,.3);const n=after;after=null;n(b.dataset.k)});
function say(who,lines,next){const go=i=>{scratch(500+i*90,.12,.25);card('',`<div><h2>${who}</h2><p>${lines[i]}</p></div><div class="foot"><button class="line">${i<lines.length-1?'Go on':next?'Thank you':'Off I go'}</button></div>`,()=>i<lines.length-1?go(i+1):next?next():resume())};go(0)}
function levelUp(title){S.lv++;tune(392,494,587,784);const ks=Object.keys(PERKS).filter(k=>S.perks[k]<4).sort(()=>Math.random()-.5).slice(0,3);
 if(!ks.length){G.m.hp=maxHp();hud();resume();return}
 card('mid',`<h2>${title}</h2><p>The mouse feels a little braver. Pick one:</p>${ks.map(k=>`<button class="pick" data-k="${k}"><b>${PERKS[k][0]}</b>${PERKS[k][1]}</button>`).join('')}`,k=>{S.perks[k]++;if(k==='heart')G.m.hp=maxHp();G.m.inv=Math.max(G.m.inv,.8);hud();resume()})}
function done(){const last=S.ch===CH.length-1,g=G.crumbs.filter(b=>b.got).length,line=`${g} of ${G.crumbs.length} crumbs. ${G.given?'Pebble delivered.':'The pebble is still out there.'} ${G.buttons} of ${G.holes.length/2} lost ${G.holes.length>2?'buttons':'button'} found underground.`;
 if(last)card('mid',`<h2>The mouse got the cheese</h2><p>Five roads, level ${S.lv}, ${S.crumbs} crumbs, ${S.pebbles} of 5 pebbles, ${S.buttons} of 8 buttons and ${S.naps} ${S.naps===1?'nap':'naps'}. A true main character.</p><div class="foot"><button class="go">Back to the start</button></div>`,()=>{S=fresh();save();home()});
 else{S.ch++;save();card('mid',`<h2>Cheese!</h2><p>${line}</p><p>Next: ${CH[S.ch].name}</p><div class="foot"><button class="go">Keep walking</button></div>`,begin)}}
let hintT=0;function hint(t,s=0){const e=$('hint').firstElementChild;e.hidden=!t;e.textContent=t||'';hintT=s}
function hud(){const m=G.m,n=maxHp();$('hearts').innerHTML=Array.from({length:n},(_,i)=>`<i class="${i<m.hp?'':'no'}"></i>`).join('');$('hearts').setAttribute('aria-label',`${m.hp} of ${n} hearts`);$('lv').textContent='Level '+S.lv;$('xp').firstElementChild.style.width=S.xp/need(S.lv)*100+'%'}
function begin(){iris=null;G=build(S.ch);$('title').hidden=true;$('hud').hidden=false;resume();hud();size();hint(S.ch?`Chapter ${S.ch+1}: ${CH[S.ch].name}`:matchMedia('(pointer:coarse)').matches?'Drag anywhere to walk':'Arrow keys or drag to walk, space to hop',S.ch?2.6:99);save()}
function home(){mode='title';G=null;iris=null;$('veil').hidden=true;$('hud').hidden=$('hop').hidden=true;hint();$('title').hidden=false;$('fresh').hidden=!S.ch;$('play').textContent=S.ch?'Keep walking':'Find the cheese'}
$('play').onclick=()=>{wake();begin()};$('fresh').onclick=()=>{wake();S=fresh();begin()};
const showMute=()=>{$('wav').setAttribute('d',mute?'M20 11l7 8M27 11l-7 8':'M20 10q4 5 0 10M24 7q6 8 0 16');$('snd').setAttribute('aria-label',mute?'Turn sound on':'Turn sound off')};
$('snd').onclick=()=>{wake();mute=!mute;showMute();try{localStorage.setItem('main-character-mute',mute?'1':'0')}catch(e){}};

/* ---------- drawing ---------- */
const poly=v=>{v.forEach((q,i)=>i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1]));c.closePath()};
function drawHole(h){c.save();c.translate(h.x,h.y);shade(0,2,35,15,1);shade(3,5,31,11,1);shade(-2,6,26,9,.9);stroke(h.rim,'road1',17);c.drawImage(tufts[0],-58,-22,24,24);c.drawImage(tufts[2],34,-18,24,24);c.restore()}
function drawTunnel(o){
 c.fillStyle=paper;c.beginPath();poly([...o.sides[0],...[...o.sides[1]].reverse()]);c.fill();for(const v of o.rings){c.beginPath();poly(v);c.fill()}
 for(const v of o.walls){stroke(v,'road2',30);stroke(v,'road1',17)}
 for(const q of o.rubble)spr('rock',q[0],q[1],q[2]*1.6);
 for(const h of o.holes){c.save();c.translate(h.x,h.y-4);const n=12;for(let i=0;i<n;i++){c.save();c.rotate(i/n*2*PI+Math.sin(clock*.6)*.1);c.drawImage(ART.road1,50+i*30,0,40,44,27+boil(i),-8,17,16);c.restore()}c.restore();c.save();c.strokeStyle=crayon;c.lineWidth=2.5;c.beginPath();c.ellipse(h.x,h.y-4,21,15,0,0,7);c.stroke();c.restore()}
 for(const k of o.falls)if(k.t>=0){const u=clamp(k.t,0,1);shade(k.x,k.y,12+u*24,6+u*11,.25+u*.45)}
}
function drawFalls(o){for(const k of o.falls)if(k.t>.55){const u=(k.t-.55)/.45;spr('rock',k.x,k.y+8-(1-u*u)*330,58,{rot:u*1.2-1.2,piv:.7})}}
// darkness is scribbled over everything except where the mouse and the way out give light
let dark;
function drawDark(o,L,T,vw,vh){dark=dark||document.createElement('canvas');const q=1,w=Math.ceil(W*q),h=Math.ceil(H*q);if(dark.width!==w||dark.height!==h){dark.width=w;dark.height=h}
 const g=dark.getContext('2d'),s=Z*q,b=boil();g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='source-over';g.globalAlpha=1;g.fillStyle='#123f8f';g.fillRect(0,0,w,h);g.setTransform(s,0,0,s,-L*s,-T*s);g.globalAlpha=.55;g.fillStyle=crayon;g.fillRect(L,T,vw,vh);
 g.globalCompositeOperation='destination-out';g.fillStyle='#000';
 const lamp=(x,y,R)=>{for(const[k,a]of[[1.16,.3],[1.05,.45],[.93,1]]){g.globalAlpha=a;g.beginPath();for(let i=0;i<40;i++){const t=i/40*2*PI,z=R*k*(1+Math.sin(i*2.7+b*2+k*9)*.03+Math.sin(i*5.1+b)*.02);g.lineTo(x+Math.cos(t)*z,y+Math.sin(t)*z)}g.fill()}};
 lamp(o.m.x,o.m.y-20,o.glow);for(const h of o.holes)lamp(h.x,h.y-4,54);if(!o.gotPrize)lamp(o.prize.x,o.prize.y-12,17);
 c.save();c.setTransform(1,0,0,1,0,0);c.drawImage(dark,0,0,cv.width,cv.height);c.restore()}
function drawIris(){const k=iris.t<.38?1-iris.t/.38:(iris.t-.38)/.42,R=hyp(W,H)*clamp(k,0,1)**1.6,o=G,x=(o.m.x-o.cam.x)*Z+W/2,y=(o.m.y-20-o.cam.y)*Z+H*.62;
 c.setTransform(D,0,0,D,0,0);for(const e of[1.06,1]){c.globalAlpha=e>1?1:.6;c.fillStyle=e>1?'#123f8f':crayon;c.beginPath();c.rect(0,0,W,H);for(let i=0;i<=44;i++){const t=-i/44*2*PI,z=R*e*(1+Math.sin(i*3.1+boil()*2)*.04);i?c.lineTo(x+Math.cos(t)*z,y+Math.sin(t)*z):c.moveTo(x+Math.cos(t)*z,y+Math.sin(t)*z)}c.fill('evenodd')}c.globalAlpha=1}
let frameDt=.016,W=1,H=1,D=1,Z=1,crayon,paper,tufts=[];
function size(){D=Math.min(devicePixelRatio||1,2.5);W=innerWidth;H=innerHeight;cv.width=W*D;cv.height=H*D;Z=clamp(Math.min(W/400,H/600),.55,1.9)}
addEventListener('resize',size);
const boil=o=>calm?0:(Math.floor(clock*6)+(o||0))%3;
// draw a sheet frame standing on its base line (y = feet)
function spr(n,x,y,h,o={}){const im=ART[n],w=im.width/3,s=h/im.height;c.save();c.translate(x,y);if(o.rot)c.rotate(o.rot);c.scale((o.flip?-1:1)*(o.sx||1),o.sy||1);if(o.a!=null)c.globalAlpha=o.a;c.drawImage(im,boil(o.o)*w,0,w,im.height,-w*s/2,-h*(o.piv||.95),w*s,h);c.restore()}
// lay a real crayon stroke along a line of points
function stroke(pts,tex,th,from=0,to=pts.length-1,tip=1){const im=ART[tex],k=im.height/th;let L=from*11*k;const b=boil(from&1);for(let i=Math.max(0,from);i<Math.min(to,pts.length-1);i++){const[a,e]=pts[i],[x,y]=pts[i+1],d=hyp(x-a,y-e);const w=Math.max(1,d*k),span=im.width-w-2;let s=(i*11*k)%(2*span);if(s>span)s=2*span-s;c.save();c.translate(a,e+Math.sin(i*.9+b*2.1)*.5);c.rotate(Math.atan2(y-e,x-a));const t=th*(1-(1-tip)*i/(pts.length-1));c.drawImage(im,s,0,w,im.height,-.4,-t/2,d+.9,t);c.restore()}}
function shade(x,y,rx,ry,a){c.save();c.globalAlpha=a;c.fillStyle=crayon;c.beginPath();c.ellipse(x,y,rx,ry,0,0,7);c.fill();c.restore()}
function face(x,y,g,s,sad){for(const k of[-1,1])c.drawImage(ART.eye,x+k*g-s/2,y-s/2,s,s);if(sad!=null){c.save();c.strokeStyle=crayon;c.lineWidth=s*.24;c.lineCap='round';c.beginPath();if(sad)c.arc(x,y+s*1.15,s*.5,PI*1.15,PI*1.85);else c.arc(x,y+s*.35,s*.55,.35,PI-.35);c.stroke();c.restore()}}
function makeTufts(){for(let k=0;k<3;k++){const t=document.createElement('canvas');t.width=60;t.height=60;const g=t.getContext('2d');[-.5,0,.45].forEach((a,i)=>{g.save();g.translate(30+(i-1)*9,56);g.rotate(a-PI/2+k*.12);g.drawImage(ART.road1,40+k*130+i*40,0,40,44,0,-11,22+(i===1?14:4)+k*3,22);g.restore()});tufts.push(t)}}
let cheeseCv;
function cheese(x,y,h,bite){if(!bite){spr('cheese',x,y,h);return}
 const im=ART.cheese,w=im.width/3;cheeseCv=cheeseCv||document.createElement('canvas');if(cheeseCv.width!==w|0)cheeseCv.width=w;cheeseCv.height=im.height;const g=cheeseCv.getContext('2d');g.drawImage(im,boil()*w,0,w,im.height,0,0,w,im.height);
 const B=[[128,60],[150,120],[128,185],[190,30],[212,95],[205,170],[270,20],[285,100],[280,180]].slice(0,bite*3);
 g.globalCompositeOperation='source-atop';g.fillStyle='#1454be';for(const[a,b]of B){g.beginPath();g.arc(a,b,48,0,7);g.fill()}
 g.globalCompositeOperation='destination-out';for(const[a,b]of B){g.beginPath();g.arc(a,b,41,0,7);g.fill()}g.globalCompositeOperation='source-over';
 const s=h/im.height;c.drawImage(cheeseCv,x-w*s/2,y-h*.95,w*s,h)}
function mouse(m,h,has){const bob=m.z>0?0:Math.abs(Math.sin(m.step*PI))*3.5;if(m.z>0)shade(m.x,m.y-3,30-m.z*.2,8,.35);if(m.inv>0&&!calm&&Math.floor(m.inv*11)%2)return;
 const q=m.z>0?1.05:1+Math.sin(m.step*PI*2)*.03;spr('mouse',m.x,m.y-m.z-bob,h,{flip:m.face<0,rot:m.rot*m.face,sx:q,sy:2-q,piv:.93});if(has)spr('rock',m.x-m.face*16,m.y-m.z-bob-h*.68,17,{rot:-.2})}
function label(n,x,y,h){const im=ART[n];c.drawImage(im,x-im.width*h/im.height/2,y,im.width*h/im.height,h)}

function draw(){
 const s=Z*D,o=G,m=o.m,vw=W/Z,vh=H/Z,k=o.cam;
 const lim=Math.max(0,EDGE+40-vw/2);const e1=1-Math.exp(-frameDt*8);k.x+=(clamp(m.x,-lim,lim)-k.x)*e1;k.y+=((o.win?o.goal.y+60:m.y)-k.y)*e1;
 const sh=calm?0:o.shake*5,L=k.x-vw/2+Math.sin(clock*71)*sh,T=k.y-vh*.62+Math.cos(clock*83)*sh,Rr=L+vw,B=T+vh;
 c.setTransform(s,0,0,s,-L*s,-T*s);c.fillStyle=paper;c.fillRect(L,T,vw,vh);if(o.under){c.fillStyle=crayon;c.fillRect(L,T,vw,vh);drawTunnel(o)}
 for(const d of o.deco)if(d.y>T-20&&d.y<B+30&&d.x>L-20&&d.x<Rr+20)c.drawImage(tufts[d.k],d.x-12,d.y-24,24,24);
 if(!o.under){for(const h of o.holes)if(h.y>T-40&&h.y<B+40)drawHole(h);
 const a=Math.floor((-B-60+520)/11),b=Math.ceil((-T+60+520)/11);stroke(o.edges[0],'road1',24,Math.max(0,a),b);stroke(o.edges[1],'road2',24,Math.max(0,a),b);
 if(o.i===0){label('t_road',-2,-6,34);label('t_rock',o.old.x+4,o.old.y+6,24)}
 label('t_cheese',o.goal.x,o.goal.y+22,34)}
 const list=[];const see=(y,x,f,up=170)=>{if(y>T-10&&y-up<B&&x>L-150&&x<Rr+150)list.push([y,f])};
 for(const q of o.obs)see(q.y,q.x,()=>{
  if(q.move==='roll'){const h=60;c.save();c.translate(q.x,q.y-h*.42);c.rotate(q.turn||0);spr('rock',0,0,h,{piv:.5,o:q.o});c.restore();return}
  if(q.rock){spr('rock',q.x,q.y+9,60*q.s,{flip:q.flip,o:q.o});return}
  const hid=m.y<q.y&&m.y>q.y-150*q.s&&Math.abs(m.x-q.x)<48;q.a=(q.a??1)+((hid?.42:1)-(q.a??1))*.15;
  if(q.move){const w=Math.sin(o.t*7+q.ph);spr(q.t,q.x,q.y+6,150,{rot:calm?0:w*.07,sy:1+w*.02,a:q.a,o:q.o});c.globalAlpha=q.a;face(q.x+w*3,q.y-78,8,12,true);c.globalAlpha=1}
  else spr(q.t,q.x,q.y+6,150*q.s,{flip:q.flip,o:q.o,a:q.a})});
 if(o.under){for(const k of o.roots)if(k.pts)see(k.y+8,k.x,()=>{stroke(k.pts,'road1',46,0,8,.35);stroke(k.pts,'road2',34,0,8,.3);for(const j of[3,5]){const[x,y]=k.pts[j];stroke([[x,y],[x-k.side*6,y+8],[x-k.side*8,y+17]],'road1',17,0,2,.5)}});if(!o.gotPrize)see(o.prize.y,o.prize.x,()=>spr('button',o.prize.x,o.prize.y+Math.sin(clock*3)*3,30,{rot:Math.sin(clock*2)*.2}))}
 const br=Math.sin(clock*2)*.015;
 for(const[q,n]of[[o.old,!o.met],[o.sis,!o.given]])see(q.y,q.x,()=>{spr('rock',q.x,q.y+8,84,{sy:1+br,sx:1-br});face(q.x+3,q.y-38,13,14,false);if(n)for(let i=-1;i<2;i++)shade(q.x+i*11,q.y-92+Math.sin(clock*4+i)*3,3.4,3.4,1)});
 if(!o.has&&!o.given)see(o.pebble.y,o.pebble.x,()=>{const y=o.pebble.y-Math.abs(Math.sin(clock*3))*6;spr('rock',o.pebble.x,y,26);face(o.pebble.x+1,y-12,5,6);c.save();c.translate(o.pebble.x,o.pebble.y-12);for(let i=0;i<7;i++){c.rotate(2*PI/7);c.drawImage(ART.road1,60+i*50,0,24,44,24+boil(i),-7,10,14)}c.restore()});
 for(const q of o.crumbs)if(!q.got)see(q.y,q.x,()=>spr('crumb',q.x,q.y+Math.sin(clock*3+q.x)*2,27,{o:q.y|0?Math.abs(q.y|0)%3:0}));
 see(o.goal.y+10,0,()=>cheese(o.goal.x,o.goal.y+16,190,o.goal.bite),260);
 see(m.y+(o.win?20:0),m.x,()=>mouse(m,60,o.has));
 list.sort((x,y)=>x[0]-y[0]);for(const q of list)q[1]();
 for(const q of o.bits){c.save();c.translate(q.x,q.y);c.rotate(q.a);c.globalAlpha=clamp(q.l*4,0,1);c.drawImage(ART.road1,80+q.a*60,0,20,44,-6,-7,12,14);c.restore()}
 if(o.under){drawFalls(o);drawDark(o,L,T,vw,vh)}
 if(stick.id!==null&&mode==='play'){c.setTransform(D,0,0,D,0,0);c.save();c.globalAlpha=.5;c.strokeStyle=crayon;c.lineWidth=4;c.beginPath();c.ellipse(stick.x,stick.y,52,50,.3,0,7);c.stroke();c.restore();shade(stick.x+stick.dx*52,stick.y+stick.dy*52,20,19,.75)}
 $('map').querySelector('i').style.left=clamp(o.under?(o.a.p+(o.b.p-o.a.p)*clamp(-m.y/o.C.len,0,1))/o.top.C.len:-m.y/o.C.len,0,1)*(100-9)+'%';$('hop').classList.toggle('wait',m.hop>0||m.cd>0);if(iris)drawIris();
}
// the cover: the four drawings, composed on one sheet
function cover(){
 c.setTransform(D,0,0,D,0,0);c.fillStyle=paper;c.fillRect(0,0,W,H);
 const u=Math.min(W,H*.62,560),x0=W/2,yb=H*.79;const e=[[],[]];
 for(let i=0;i<=60;i++){const t=i/60,p=1-(1-t)**1.5,y=H*1.02+(H*.455-H*1.02)*p,x=x0+Math.sin(t*5.2+.5)*u*.2*(1-t*.35)+u*.2*t,w=u*(.36*(1-p)+.085);e[0].push([x-w,y]);e[1].push([x+w,y])}
 stroke(e[0],'road1',22);stroke(e[1],'road2',22);
 cheese(x0+u*.13,H*.485,u*.3,0);
 const t=(n,x,y,h,f)=>spr(n,x0+x*u,y*H,h*u,{flip:f,o:Math.abs(x*9|0)});
 t('tree2',-.36,.49,.3);t('tree1',.44,.52,.34);t('tree1',-.47,.6,.42,1);t('rock',.4,.625,.15);t('tree2',.5,.735,.46,1);t('rock',-.41,.7,.19,1);
 if(W>H*.8){t('tree1',-.95,.62,.42);t('tree2',.95,.66,.44);t('tree2',-1.3,.75,.5,1);t('tree1',1.35,.8,.5);t('rock',-.8,.85,.2);t('rock',.85,.9,.2,1)}
 const st=Math.sin(clock*2.4);spr('mouse',x0-u*.02,yb-Math.max(0,st)*5,u*.36,{sx:1+st*.012,sy:1-st*.012});
}
let prev=0;
function frame(t){const dt=Math.min(.04,(t-prev)/1000||0);prev=t;clock+=dt;frameDt=dt;
 if(hintT>0&&mode==='play'){hintT-=dt;if(hintT<=0||(hintT>50&&hyp(G.m.x,G.m.y+60)>40))hint()}
 if(iris){iris.t+=dt;if(iris.t>=.38&&iris.fn){const n=iris.fn;iris.fn=null;n()}if(iris.t>=.8){iris=null;if(mode==='iris')mode='play'}}
 if(mode==='play'){step(dt)}if(G)draw();else cover();
 if(!calm&&G){const f=boil()*50+'%';$('hearts').style.setProperty('--f',f);for(const i of $('hearts').children)i.style.backgroundPositionX=f}
 requestAnimationFrame(frame)}
Promise.all(NAMES.map(n=>new Promise((ok,no)=>{const i=new Image;i.onload=()=>{ART[n]=i;ok()};i.onerror=no;i.src='art/'+n+'.png'}))).then(()=>{
 crayon=c.createPattern(ART.crayon,'repeat');if(crayon.setTransform)crayon.setTransform(new DOMMatrix().scale(.35));paper=c.createPattern(ART.paper,'repeat');if(paper.setTransform)paper.setTransform(new DOMMatrix().scale(.7));
 makeTufts();size();showMute();home();requestAnimationFrame(frame)});
