/* OneM yılbaşı: kar yağışı, birikme, süpürme/sallama, kardan adam */
(()=>{
const cv=document.createElement("canvas"),g=cv.getContext("2d");
cv.style.cssText="position:fixed;left:0;top:0;pointer-events:none;z-index:2147483000";
const calm=matchMedia("(prefers-reduced-motion: reduce)").matches,STEP=5,MAXD=8;
const get=()=>{try{return localStorage.getItem("kar")!=="0"}catch(e){return true}};
let on=false,raf=0,W=0,H=0,targets=[],scanAt=0,last=0,mouse=null,prev=null,drag=null,snow=new Map(),flip=false,chunkAt=0,tilt=0,slip=0,holes=[],shot=null,gameAt=0,down=null;
let flakes=[],balls=[],men=[],puffs=[];
const $=s=>document.querySelector(s);
const comp=()=>{const e=$("#comp"),r=e&&e.getBoundingClientRect();return r&&r.width&&!e.hidden&&hit(e,r)?r:null};
function hit(e,r){const x=r.left+r.width/2,y=r.top+Math.min(4,r.height/2),h=document.elementFromPoint(x,y);return !!h&&(e===h||e.contains(h))}
function resize(){const d=devicePixelRatio||1;W=innerWidth;H=innerHeight;cv.width=W*d;cv.height=H*d;cv.style.width=W+"px";cv.style.height=H+"px";g.setTransform(d,0,0,d,0,0)}
function scan(){
  targets=[];
  for(const e of document.querySelectorAll("#comp,#msgs .m,.av,button")){
    const r=e.getBoundingClientRect();
    if(r.width<18||r.bottom<0||r.top>H||!hit(e,r))continue;
    const k=e.tagName+e.className.toString().split(" ")[0]+"|"+(e.id||JSON.stringify(e.dataset)+(e.textContent||"").trim().slice(0,24)||e.innerHTML.slice(0,60))+"|"+Math.round(r.width/10);
    if(!snow.has(k))snow.set(k,new Float32Array(Math.ceil(r.width/STEP)+1));
    const rad=Math.min(parseFloat(getComputedStyle(e).borderTopLeftRadius)||0,r.width/2,r.height/2);
    const pct=getComputedStyle(e).borderTopLeftRadius.includes("%");
    targets.push({e,k,rad:pct?Math.min(r.width,r.height)/2:rad});
    if(targets.length>70)break;
  }
}
function findHoles(){
  const c=$("#comp"),cr=c&&c.getBoundingClientRect();holes=[];if(!cr||!cr.width)return;
  for(const b of document.querySelectorAll("button")){const r=b.getBoundingClientRect();
    if(r.width&&r.width<90&&r.top<cr.top-2&&r.bottom>cr.top+2&&hit(b,r))holes.push({x:r.left+r.width/2,y:r.top+r.height/2,r:Math.max(r.width,r.height)/2+3})}
}
function caps(dt){
  for(const {e,k,rad} of targets){
    const r=e.getBoundingClientRect(),a=snow.get(k);
    if(!e.isConnected||!r.width)continue;
    const n=Math.min(a.length,Math.ceil(r.width/STEP)+1),max=Math.min(MAXD,r.width/5),pts=[];
    for(let i=0;i<n;i++){
      if(Math.random()<dt*.14)a[i]=Math.min(max,a[i]+.5+Math.random()*.6);
      const x=Math.min(i*STEP,r.width),edge=Math.min(x,r.width-x);
      const y=edge<rad?rad-Math.sqrt(rad*rad-(rad-edge)**2):0;
      const d=y>rad*.3&&rad>12?0:((a[i-1]||a[i])+a[i]*2+(a[i+1]||a[i]))/4*Math.min(1,.25+edge/10);
      pts.push([r.left+x,r.top+y,d]);
    }
    g.save();
    if(e.id==="comp"&&holes.length){g.beginPath();g.rect(0,0,W,H);for(const q of holes){g.moveTo(q.x+q.r,q.y);g.arc(q.x,q.y,q.r,0,7)}g.clip("evenodd")}
    g.beginPath();
    pts.forEach(([x,y,d],i)=>i?g.lineTo(x,y-d):g.moveTo(x,y-d));
    for(let i=pts.length-1;i>=0;i--){const [x,y,d]=pts[i];g.lineTo(x,y+Math.min(2,d))}
    g.fill();g.restore();
  }
}
function slide(n){
  for(const {e,k} of targets){
    const a=snow.get(k),r=e.getBoundingClientRect(),len=Math.min(a.length,Math.ceil(r.width/STEP)+1);
    for(let j=0;j<n;j++){
      const out=tilt<0?a[0]:a[len-1];
      if(tilt<0){a.copyWithin(0,1,len);a[len-1]=0}else{a.copyWithin(1,0,len-1);a[0]=0}
      if(out>1&&puffs.length<300)puffs.push({x:tilt<0?r.left:r.right,y:r.top,r:1+out/4,vx:tilt*90,vy:0});
    }
  }
}
function circle(x,y,r){g.beginPath();g.arc(x,y,r,0,7);g.fill()}
function blob(x,y,r,s,add,rot=0){
  if(!add)g.beginPath();
  for(let i=0;i<=48;i++){const t=i/48*6.2832,q=r*(1+.055*Math.sin(2*t+s*1.7)+.035*Math.sin(3*t+s*2.9)+.015*Math.sin(5*t+s*4.3));
    g[i?"lineTo":"moveTo"](x+Math.cos(t+rot)*q,y+Math.sin(t+rot)*q)}
  g.closePath();if(!add)g.fill();
}
function line(...p){g.beginPath();g.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);g.stroke()}
function paint(){g.fillStyle="#f4f7fb";g.shadowColor="rgba(40,70,110,.45)";g.shadowBlur=3}
function snowman(m,c,now,dt){
  const R=m.R,h=m.h,free=m.held||m.fall;
  if(m.fall){m.vy+=900*dt;m.y+=m.vy*dt}
  const dx=m.to-m.x,walk=!free&&Math.abs(dx)>1;
  if(walk)m.x+=Math.sign(dx)*Math.min(Math.abs(dx),45*dt);
  if(!free)m.x=Math.max(c.left+R,Math.min(c.right-R,m.x));
  const x=m.x,y=free?m.y:(m.y=c.top-R+3)-(walk?Math.abs(Math.sin(now/90))*4:0),hy=y-R*.85-h*.55;
  const lying=now<m.down;
  g.save();
  if(lying){g.translate(x,y+R-h*.8);g.rotate(1.45*m.side);g.translate(-x,-(y+R))}
  g.strokeStyle="#6b5142";g.lineWidth=Math.max(1.5,R/9);g.lineCap="round";
  const wave=(now+m.phase)%7000<1600||(shot&&shot.a===m&&shot.p<.25);
  line(x-R*.8,y-R*.2,x-R*1.6,y-R*.45);
  if(wave)line(x+R*.8,y-R*.2,x+R*1.35,y-R*.8,x+R*(1.45+Math.sin(now/110)*.35),y-R*1.55);
  else line(x+R*.8,y-R*.2,x+R*1.6,y-R*.45);
  paint();g.beginPath();blob(x,y,R,m.s1,1);blob(x,hy,h,m.s2,1);blob(x,y-R*.82,Math.min(h,R)*.6,0,1);g.fill("nonzero");g.shadowBlur=0;
  const look=(shot&&{x:(shot.a===m?shot.b:shot.a).x,y:hy})||mouse||{x:x+(walk?Math.sign(dx)*99:0),y:hy},an=Math.atan2(look.y-hy,look.x-x);
  const lx=Math.cos(an)*h*.16,ly=Math.sin(an)*h*.16;
  g.fillStyle="#26303a";circle(x-h*.34+lx,hy-h*.18+ly,h*.13);circle(x+h*.34+lx,hy-h*.18+ly,h*.13);
  circle(x,y-R*.3,R*.09);circle(x,y+R*.15,R*.09);
  g.fillStyle="#e8813a";g.beginPath();g.moveTo(x+lx,hy+ly);g.lineTo(x+lx*5.5,hy+h*.16+ly*4);g.lineTo(x+lx,hy+h*.25+ly);g.fill();
  g.restore();
}
/* İki kardan adam kartopu oynar: birkaç atış ıskalar, sonuncusu devirir */
function game(c,now,dt){
  const ready=men.filter(m=>!m.held&&!m.fall&&!(now<m.down));
  if(!shot){
    if(ready.length<2){gameAt=now+4000;return}
    if(now<gameAt)return;
    shot={a:ready[0],b:ready[1],p:0,n:0,total:3+(Math.random()*3|0),miss:40};
  }
  const {a,b}=shot;
  if(!men.includes(a)||!men.includes(b)||a.fall||b.fall||a.held||b.held){shot=null;return}
  shot.p+=dt/1.1;
  const last=shot.n===shot.total-1,p=Math.min(1,shot.p),tx=b.x+(last?0:shot.miss);
  const y0=c.top-a.R*2,top=Math.min(260,Math.max(60,c.top-90));
  const x=a.x+(tx-a.x)*p,y=y0-Math.sin(p*Math.PI)*top+(last?0:p*p*a.R*2);
  paint();blob(x,y,7,shot.n+2,0,p*12);g.shadowBlur=0;
  if(p<1)return;
  for(let i=0;i<9;i++)puffs.push({x,y,r:2,vx:(Math.random()-.5)*160,vy:-Math.random()*150});
  if(last){b.down=now+4000;b.side=b.x>a.x?1:-1;shot=null;gameAt=now+12000;return}
  shot={...shot,a:b,b:a,p:0,n:shot.n+1,miss:(Math.random()<.5?-1:1)*(35+Math.random()*30)};
}
function frame(now){
  if(!on)return;raf=requestAnimationFrame(frame);
  if(document.hidden)return;
  const dt=Math.min(.05,(now-last)/1000);last=now;
  if(innerWidth!==W||innerHeight!==H)resize();
  if(now>scanAt){scan();findHoles();scanAt=now+600}
  g.clearRect(0,0,W,H);paint();
  for(const f of flip?[]:flakes){
    f.y+=f.v*dt;f.x=(f.x+(Math.sin(now/900+f.p)*10+tilt*120)*dt+W)%W;
    if(f.y>H){f.y=-5;f.x=Math.random()*W}
    circle(f.x,f.y,f.r);
  }
  puffs=puffs.filter(p=>p.y<H+20&&p.y>-20);
  for(const p of puffs){p.vy+=(flip?-700:700)*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.s?blob(p.x,p.y,p.r,p.s):circle(p.x,p.y,p.r)}
  slip+=Math.abs(tilt)*14*dt;const steps=slip|0;slip-=steps;
  if(steps&&!flip)slide(steps);
  if(!flip&&now-flown>1500){caps(dt);if(now>chunkAt){chunk();chunkAt=now+3000+Math.random()*4000}}
  const c=flip?null:comp();
  if(c){
    if(drag&&drag.grow)drag.b.r=Math.min(48,drag.b.r+18*dt);
    for(const b of balls){
      if(b!==(drag&&drag.b)){const mv=tilt*70*dt,nx=Math.max(c.left+b.r,Math.min(c.right-b.r,b.x+mv));b.a+=(nx-b.x)/b.r;b.x=nx;b.y=c.top-b.r+3}
      paint();blob(b.x,b.y,b.r,b.s,0,b.a);g.shadowBlur=0;
      g.fillStyle="#d3deea";for(const [o,d] of [[0,.55],[2.3,.4],[4.1,.65]])circle(b.x+Math.cos(b.a+o)*b.r*d,b.y+Math.sin(b.a+o)*b.r*d,b.r*.09);
    }
  }
  const base=$("#comp"),br=base&&!base.hidden&&base.getBoundingClientRect();
  if(br&&br.width){
    for(const m of men)snowman(m,br,now,dt);
    if(c)game(c,now,dt);
    men=men.filter(m=>!(m.fall&&m.y>H+80));
  }
  g.shadowBlur=0;
}
function sweep(x,y){
  for(const {e,k} of targets){
    const r=e.getBoundingClientRect(),a=snow.get(k);
    if(y<r.top-28||y>r.top+24||x<r.left-20||x>r.right+20)continue;
    for(let i=0;i<a.length;i++)if(Math.abs(r.left+i*STEP-x)<20&&a[i]>0){
      a[i]=0;if(Math.random()<.15)flakes.push({x,y:r.top,r:2,v:140,p:0,tmp:1});
    }
  }
  flakes=flakes.filter(f=>!f.tmp||f.y<H-10);
}
/* Mesaj kutusunun üstündeki kardan top yap (basılı tut), sürükleyip diğerine bırak */
function grab(x,y){
  if(!on)return false;
  const c=comp();if(!c)return false;
  const m=men.find(m=>!m.fall&&x>m.x-m.R-8&&x<m.x+m.R+8&&y<c.top+8&&y>m.y-m.R-m.h*2);
  if(m){m.held=true;m.down=0;drag={m,dy:m.y-y};return true}
  let b=balls.find(b=>Math.hypot(b.x-x,b.y-y)<b.r+10);
  if(b){drag={b,grow:true,x,y};return true}
  if(x<c.left||x>c.right||y<c.top-44||y>c.top+6)return false;
  b={x,y,r:8,s:Math.random()*99,a:0};balls.push(b);if(balls.length>6)balls.shift();
  drag={b,grow:true,x,y};return true;
}
function move(x,y){
  mouse={x,y};
  if(drag&&drag.m){drag.m.x=drag.m.to=x;drag.m.y=y+drag.dy;return}
  if(drag){if(drag.grow&&Math.hypot(x-drag.x,y-drag.y)>22)drag.grow=false;if(!drag.grow){
    const b=drag.b,c=comp();
    // karın üstünde yuvarlandıkça büyür; yukarı kaldırınca büyümez
    if(c&&x>=c.left&&x<=c.right&&y>c.top-b.r*2-20&&y<c.top+40){b.r=Math.min(48,b.r+Math.abs(x-b.x)*.04);b.y=c.top-b.r+3}else b.y=y;
    b.a+=(x-b.x)/b.r;b.x=x;
  }return}
  if(on)sweep(x,y);
}
function drop(){
  if(!drag)return;
  if(drag.m){const m=drag.m,el=$("#comp"),r=el.getBoundingClientRect();drag=null;m.held=false;
    if(m.x<r.left||m.x>r.right||m.y-m.R>r.top){m.fall=true;m.vy=0}return}
  const b=drag.b;drag=null;
  const o=balls.find(o=>o!==b&&Math.abs(o.x-b.x)<o.r+b.r);
  if(!o)return;
  balls=balls.filter(z=>z!==o&&z!==b);
  const R=Math.max(o.r,b.r),h=Math.min(o.r,b.r,R*.8);
  gameAt=performance.now()+4000;men.push({R,h,x:o.x,to:o.x,y:0,down:0,side:1,s1:(o.r>b.r?o:b).s,s2:(o.r>b.r?b:o).s,phase:Math.random()*7000});if(men.length>5)men.shift();
}
function clearAll(){snow=new Map();balls=[];men=[];scanAt=0}
addEventListener("pointerdown",e=>{if(grab(e.clientX,e.clientY))e.preventDefault()},true);
addEventListener("pointermove",e=>{if(e.pointerType==="mouse")move(e.clientX,e.clientY)},true);
addEventListener("pointerup",drop,true);
addEventListener("touchstart",e=>{if(drag)e.preventDefault()},{passive:false,capture:true});
addEventListener("touchmove",e=>{const t=e.touches[0];if(drag)e.preventDefault();move(t.clientX,t.clientY)},{passive:false,capture:true});
addEventListener("touchend",drop,true);addEventListener("touchcancel",drop,true);
/* Ekranı hızla aşağı kaydırınca karlar uçar */
let tp=null,flown=0;
function fly(){
  const now=performance.now();if(!on||now-flown<700)return;flown=now;
  for(const {e,k} of targets){
    const r=e.getBoundingClientRect(),a=snow.get(k);
    for(let i=0;i<a.length;i++){
      if(a[i]>1&&puffs.length<400)puffs.push({x:r.left+Math.min(i*STEP,r.width),y:r.top-a[i]/2,r:1.5+a[i]/4,vx:(Math.random()-.5)*260,vy:-80-Math.random()*260});
    }
  }
  snow=new Map();scanAt=0;
}
addEventListener("touchstart",e=>{const t=e.touches[0];tp={x:t.clientX,y:t.clientY,t:e.timeStamp}},{passive:true,capture:true});
addEventListener("touchmove",e=>{
  const t=e.touches[0];if(!tp||drag)return;
  const dt=e.timeStamp-tp.t;if(dt<50)return;
  const dx=t.clientX-tp.x,dy=t.clientY-tp.y;
  if(dy/dt>.9&&dy>Math.abs(dx)*1.3)fly();
  tp={x:t.clientX,y:t.clientY,t:e.timeStamp};
},{passive:true,capture:true});
addEventListener("wheel",e=>{if(e.deltaY<-70)fly()},{passive:true,capture:true});
/* Arada bir biriken karın bir parçası topak halinde düşer */
function chunk(){
  const ok=targets.filter(t=>{const a=snow.get(t.k);return a&&a.some(v=>v>4)});
  if(!ok.length)return;
  const {e,k}=ok[Math.random()*ok.length|0],a=snow.get(k),r=e.getBoundingClientRect();
  const full=[...a.keys()].filter(i=>a[i]>4),i0=full[Math.random()*full.length|0],n=4+(Math.random()*7|0);
  let cnt=0;for(let i=i0;i<Math.min(a.length,i0+n);i++){if(a[i]>1)cnt++;a[i]=0}
  puffs.push({x:r.left+Math.min((i0+n/2)*STEP,r.width),y:r.top,r:Math.min(13,4+cnt),vx:(Math.random()-.5)*20,vy:0,s:1+Math.random()*9});
}
/* Cihaz ters tutulunca karlar yere dökülür, yağış durur */
const ios=/iP(hone|ad|od)/.test(navigator.userAgent)||(/Mac/.test(navigator.userAgent)&&navigator.maxTouchPoints>1);
addEventListener("devicemotion",e=>{
  const a=e.accelerationIncludingGravity;if(!on||!a||a.y==null)return;
  const k=ios?1:-1,x=a.x*k,y=a.y*k;
  if(!down){if(Math.hypot(x,y)<5)return;down=Math.abs(x)>Math.abs(y)?[Math.sign(x),0]:[0,Math.sign(y)]}
  const d=x*down[0]+y*down[1],side=-x*down[1]+y*down[0];
  tilt=Math.abs(side)<1.2?0:Math.max(-1,Math.min(1,side/5));
  if(!flip&&d<-7){flown=0;fly();flip=true;puffs.forEach(p=>{p.vy=-Math.random()*120;p.vx*=.3})}
  else if(flip&&d>-2){flip=false;puffs=[]}
});
addEventListener("orientationchange",()=>{down=null;tilt=0;flip=false});
function motion(){const D=window.DeviceMotionEvent;if(D&&D.requestPermission)D.requestPermission().catch(()=>{})}
addEventListener("click",motion,{once:true,capture:true});
/* Yeni mesaj: bizimki sağa, karşıdan gelen sola yürütür */
let seen="",chat="";
function watch(){
  const box=$("#msgs");if(!box)return;
  new MutationObserver(()=>{
    const l=[...box.querySelectorAll(".m:not(.typ)")].pop();if(!l)return;
    const name=($("#hnm")||{}).textContent||"",sig=l.textContent,me=l.classList.contains("me");
    if(name===chat&&sig!==seen&&l.classList.contains("a"))men.forEach(m=>m.to=m.x+(me?70:-70));
    chat=name;seen=sig;
  }).observe(box,{childList:true,subtree:true});
}
function set(v){
  try{localStorage.setItem("kar",v?"1":"0")}catch(e){}
  cancelAnimationFrame(raf);on=v;
  if(!v){clearAll();flakes=[];puffs=[];cv.remove();return}
  document.body.appendChild(cv);resize();
  flakes=calm?[]:Array.from({length:Math.min(90,innerWidth/9|0)},()=>({x:Math.random()*W,y:Math.random()*H,r:.8+Math.random()*1.8,v:18+Math.random()*30,p:Math.random()*7}));
  last=performance.now();raf=requestAnimationFrame(frame);
}
window.OneMKar={get,set:v=>{set(v);if(v)motion()}};
watch();set(get());
})();
