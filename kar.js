/* OneM yılbaşı: kar yağışı, birikme, süpürme/sallama, kardan adam */
(()=>{
const cv=document.createElement("canvas"),g=cv.getContext("2d");
cv.style.cssText="position:fixed;left:0;top:0;pointer-events:none;z-index:2147483000";
const calm=matchMedia("(prefers-reduced-motion: reduce)").matches,STEP=5,MAXD=8;
const ended=()=>{try{return localStorage.getItem("karBitti")==="1"}catch(e){return false}};
const get=()=>{try{return !ended()&&localStorage.getItem("kar")!=="0"}catch(e){return true}};
let melt=false,drops=[],cover=false;
let spd=1;try{spd=+localStorage.getItem("karHiz")||1}catch(e){}
let on=false,raf=0,W=0,H=0,targets=[],scanAt=0,last=0,mouse=null,prev=null,drag=null,snow=new Map(),flip=false,chunkAt=0,tilt=0,slip=0,holes=[],shot=null,gameAt=0,down=null,throws=[];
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
/* Kar yalnızca tanecik bir yüzeye değdiğinde birikir */
function land(f){
  for(const {k,rad,rect:r} of targets){
    if(!r||f.x<r.left||f.x>r.right)continue;
    const x=f.x-r.left,edge=Math.min(x,r.width-x);
    if(rad>12&&edge<rad*.3)continue;
    const y=r.top+(edge<rad?rad-Math.sqrt(rad*rad-(rad-edge)**2):0);
    if(f.py>=y||f.y<y)continue;
    const a=snow.get(k),i=Math.round(x/STEP),max=Math.min(MAXD,r.width/5);
    for(const [d,v] of [[-2,.4],[-1,1],[0,1.8],[1,1],[2,.4]])if(i+d>=0&&i+d<a.length)a[i+d]=Math.min(max,a[i+d]+v*f.r/1.7);
    return Math.random()<.6; // bazıları süzülüp alttaki yüzeylere de ulaşır
  }
  return false;
}
const c0=()=>{const e=$("#comp");return e&&e.getBoundingClientRect()};
/* Güneş doğunca: karlar erir, su olup akar */
function thaw(c,now,dt){
  for(const {k,rect:r} of targets){
    const a=snow.get(k);if(!r)continue;
    for(let i=0;i<a.length;i++)if(a[i]>0){a[i]=Math.max(0,a[i]-dt*.25);if(Math.random()<dt*.12&&drops.length<250)drops.push({x:r.left+i*STEP,y:r.top,v:20})}
  }
  for(const o of [...men,...balls]){
    const R=o.R||o.r;if(o.R){o.R*=1-dt*.035;o.h*=1-dt*.035}else o.r*=1-dt*.035;
    if(Math.random()<dt*4)drops.push({x:o.x+(Math.random()-.5)*R*1.6,y:c?c.top-R*.5:o.y,v:20});
  }
  men=men.filter(m=>m.R>6);balls=balls.filter(b=>b.r>4);
  g.save();g.shadowBlur=0;g.strokeStyle="rgba(120,190,255,.85)";g.lineWidth=2.5;g.lineCap="round";
  drops=drops.filter(d=>{d.v+=260*dt;d.y+=d.v*dt;line(d.x,d.y,d.x,d.y-Math.min(12,d.v*.04));return d.y<H});
  g.restore();paint();
}
function caps(dt){
  for(const t of targets){
    const {e,k,rad}=t;
    const r=e.getBoundingClientRect(),a=snow.get(k);
    t.rect=null;if(!e.isConnected||!r.width)continue;
    t.rect=r;
    const n=Math.min(a.length,Math.ceil(r.width/STEP)+1),max=Math.min(MAXD,r.width/5),pts=[];
    for(let i=0;i<n;i++){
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
  const cheer=now<m.cheer,pose=m.pose;
  if(!free)m.y=c.top-R+3;
  const x=m.x,y=m.y-(walk?Math.abs(Math.sin(now/90))*4:cheer?Math.abs(Math.sin(now/130))*R*.6:0),hy=y-R*.85-h*.55;
  const lying=now<m.down;
  g.save();
  if(pose&&!free){g.translate(x,y+R);g.rotate(pose.lean);g.translate(-x,-(y+R))}
  if(lying){g.translate(x,y+R-h*.8);g.rotate(1.45*m.side);g.translate(-x,-(y+R))}
  g.strokeStyle="#6b5142";g.lineWidth=Math.max(1.5,R/9);g.lineCap="round";
  const wave=(now+m.phase)%7000<1600;
  const arm=(sd,th)=>{const [hx,hy2]=hand({x,y,R},sd,th);line(x+sd*R*.8,y-R*.2,hx,hy2);line(hx,hy2,hx+sd*Math.cos(th-.7)*R*.3,hy2+Math.sin(th-.7)*R*.3);line(hx,hy2,hx+sd*Math.cos(th+.7)*R*.3,hy2+Math.sin(th+.7)*R*.3)};
  for(const sd of [-1,1])arm(sd,pose&&pose.d===sd?pose.th:cheer?-1.1:wave&&sd>0?-1+Math.sin(now/110)*.35:-.35);
  const sh=g.createRadialGradient(x-R*.4,hy-h*.4,h*.2,x,y-R*.4,R*2.2);sh.addColorStop(0,"#fff");sh.addColorStop(.6,"#eef3fa");sh.addColorStop(1,"#c4d3e8");
  paint();g.fillStyle=sh;g.beginPath();blob(x,y,R,m.s1,1);blob(x,hy,h,m.s2,1);blob(x,y-R*.82,Math.min(h,R)*.6,0,1);g.fill("nonzero");g.shadowBlur=0;
  // her birinin giysisi rastgele: bazıları şapkasız ya da atkısız
  if(!m.style){const pick=n=>Math.random()*n|0,col=()=>`hsl(${pick(360)} 70% ${40+pick(18)}%)`;m.style={hat:pick(5),scarf:pick(3),hc:col(),sc:col(),sc2:col()}}
  const st=m.style;
  if(st.scarf){
    g.strokeStyle=st.sc;g.lineWidth=h*.32;
    line(x-h*.7,hy+h*.78,x,hy+h*.98,x+h*.7,hy+h*.78);line(x+h*.35,hy+h*.95,x+h*.55,hy+h*1.6);
    if(st.scarf===2){g.setLineDash([h*.18,h*.22]);g.strokeStyle=st.sc2;g.lineCap="butt";line(x-h*.7,hy+h*.78,x,hy+h*.98,x+h*.7,hy+h*.78);line(x+h*.35,hy+h*.95,x+h*.55,hy+h*1.6);g.setLineDash([]);g.lineCap="round"}
  }
  const poly=(c,...p)=>{g.fillStyle=c;g.beginPath();p.forEach(([a,b],i)=>g[i?"lineTo":"moveTo"](x+a*h,hy+b*h));g.fill()};
  if(st.hat===1){ // silindir
    poly("#2b3242",[-.95,-.9],[.95,-.9],[.95,-.7],[-.95,-.7]);poly("#2b3242",[-.6,-1.7],[.6,-1.7],[.6,-.85],[-.6,-.85]);poly(st.hc,[-.6,-1.1],[.6,-1.1],[.6,-.9],[-.6,-.9]);
  }else if(st.hat===2){ // ponponlu bere
    g.fillStyle=st.hc;g.beginPath();g.arc(x,hy-h*.55,h*.82,Math.PI,0);g.fill();poly("#eef3fa",[-.9,-.68],[.9,-.68],[.9,-.45],[-.9,-.45]);g.fillStyle="#fff";circle(x,hy-h*1.42,h*.24);
  }else if(st.hat===3){ // sivri Noel şapkası
    poly(st.hc,[-.8,-.6],[.1,-1.8],[1.15,-1.15],[.8,-.6]);poly("#fff",[-.9,-.75],[.9,-.75],[.9,-.5],[-.9,-.5]);g.fillStyle="#fff";circle(x+h*1.18,hy-h*1.1,h*.22);
  }else if(st.hat===4){ // siperli kasket
    g.fillStyle=st.hc;g.beginPath();g.arc(x,hy-h*.6,h*.75,Math.PI,0);g.fill();poly(st.hc,[0,-.75],[1.35,-.68],[1.35,-.52],[0,-.55]);
  }
  const look=(shot&&{x:(shot.a===m?shot.b:shot.a).x,y:hy})||mouse||{x:x+(walk?Math.sign(dx)*99:0),y:hy},an=Math.atan2(look.y-hy,look.x-x);
  const lx=Math.cos(an)*h*.16,ly=Math.sin(an)*h*.16;
  g.fillStyle="#26303a";circle(x-h*.34+lx,hy-h*.18+ly,h*.13);circle(x+h*.34+lx,hy-h*.18+ly,h*.13);
  circle(x,y-R*.3,R*.09);circle(x,y+R*.15,R*.09);
  g.fillStyle="#e8813a";g.beginPath();g.moveTo(x+lx,hy+ly);g.lineTo(x+lx*5.5,hy+h*.16+ly*4);g.lineTo(x+lx,hy+h*.25+ly);g.fill();
  g.restore();
  if(lying){g.fillStyle="#ffd65a";for(let i=0;i<3;i++){const q=now/250+i*2.1;circle(x+m.side*R+Math.cos(q)*R*.7,y-R*.6+Math.sin(q)*R*.25,2.5)}}
}
/* Kartopu savaşı: eğil, yerden kar al, kolu çevir, at; diğeri kaçmak için eğilsin */
const hand=(m,d,th)=>[m.x+d*(m.R*.8+Math.cos(th)*m.R*.95),m.y-m.R*.2+Math.sin(th)*m.R*.95];
function game(c,now,dt){
  for(const m of men)m.pose=null;
  const ready=men.filter(m=>!m.held&&!m.fall&&!(now<m.down));
  if(!shot){
    if(ready.length<2){gameAt=now+3000;return}
    if(now<gameAt)return;
    shot={a:ready[0],b:ready[1],t:0,n:0,total:3+(Math.random()*3|0),s:Math.random()*99,miss:40};
  }
  const {a,b}=shot;
  if(!men.includes(a)||!men.includes(b)||a.fall||b.fall||a.held||b.held){shot=null;return}
  shot.t+=dt;
  const t=shot.t,d=Math.sign(b.x-a.x)||1,br=Math.max(5,a.R*.3),last=shot.n===shot.total-1;
  let th,lean=0;
  if(t<.7){const q=Math.sin(t/.7*Math.PI/2);th=.2+1.2*q;lean=d*.55*q}
  else if(t<1.1){const q=(t-.7)/.4;th=1.4-1.7*q;lean=d*.55*(1-q)}
  else if(t<1.6){const q=(t-1.1)/.5;th=-.3-q*q*6.8;lean=-d*.2*Math.sin(q*Math.PI)}
  else{th=-.3;lean=d*.2*Math.max(0,1-(t-1.6)*3)}
  a.pose={d,th,lean};
  if(t<1.6){if(t>.55){const [x,y]=hand(a,d,th),cs=Math.cos(lean),sn=Math.sin(lean),py=a.y+a.R,ox=x-a.x,oy=y-py;shot.from=[a.x+ox*cs-oy*sn,py+ox*sn+oy*cs];shot.ball=[...shot.from,br,0]}else shot.ball=null;return}
  const p=Math.min(1,(t-1.6)/1.1),[x0,y0]=shot.from,tx=b.x+(last?0:shot.miss),ty=b.y-b.R-(last?b.h*.5:-b.R);
  const x=x0+(tx-x0)*p,y=y0+(ty-y0)*p-Math.sin(p*Math.PI)*Math.min(230,Math.max(50,c.top-90));
  shot.ball=[x,y,br,p*14];
  if(!last&&p>.55)b.pose={d:-d,th:.3,lean:d*.5*Math.sin((p-.55)/.45*Math.PI)};
  if(p<1)return;
  for(let i=0;i<14;i++)puffs.push({x,y,r:1.5+Math.random()*2.5,vx:(Math.random()-.5)*200,vy:-Math.random()*180});
  if(last){b.down=now+4500;b.side=d;a.cheer=now+2200;shot=null;gameAt=now+11000;return}
  shot={a:b,b:a,t:0,n:shot.n+1,total:shot.total,s:Math.random()*99,miss:(Math.random()<.5?-1:1)*(b.R+30)};
}
function frame(now){
  if(!on)return;raf=requestAnimationFrame(frame);
  if(document.hidden)return;
  const dt=Math.min(.05,(now-last)/1000);last=now;
  if(innerWidth!==W||innerHeight!==H)resize();
  if(now>scanAt){scan();findHoles();scanAt=now+600}
  g.clearRect(0,0,W,H);paint();
  for(const f of flip?[]:flakes){
    f.py=f.y;f.y+=f.v*dt*spd;f.x=(f.x+(Math.sin(now/900+f.p)*10+tilt*120)*dt+W)%W;
    if(f.y>H&&!melt){f.y=-5;f.x=Math.random()*W}
    if(!melt&&land(f)){f.y=-5;f.x=Math.random()*W;continue}
    circle(f.x,f.y,f.r);
  }
  puffs=puffs.filter(p=>p.y<H+20&&p.y>-20);
  for(const p of puffs){p.vy+=(flip?-700:700)*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.s?blob(p.x,p.y,p.r,p.s):circle(p.x,p.y,p.r)}
  slip+=Math.abs(tilt)*14*dt;const steps=slip|0;slip-=steps;
  if(steps&&!flip)slide(steps);
  if(melt)thaw(c0(),now,dt);
  if(!flip){caps(dt);if(!melt&&now>chunkAt){chunk();chunkAt=now+3000+Math.random()*4000}}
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
  if(!cover&&br&&br.width){
    if(c)game(c,now,dt);
    // arada sırada gezintiye çıkarlar
    for(const m of men){
      if(!m.roam)m.roam=now+3000+Math.random()*6000;
      const busy=shot&&(shot.a===m||shot.b===m);
      if(busy&&m.roam>now+2000)m.roam=now+Math.random()*800;
      if(now>m.roam&&!m.held&&!m.fall&&!(now<m.down)){
        // atışırken kısa adımlarla yer değiştirir, diğer zaman uzağa yürür
        const min=br.left+m.R,max=Math.max(min,br.right-m.R);
        m.to=busy?Math.max(min,Math.min(max,m.x+(Math.random()-.5)*160)):min+Math.random()*(max-min);
        m.roam=now+(busy?900+Math.random()*1500:7000+Math.random()*10000);
      }
    }
    if(c)bored(now);
    for(const m of men)snowman(m,br,now,dt);
    if(c)flying(c,now,dt);
    if(c&&shot&&shot.ball){const [x,y,r,q]=shot.ball;paint();blob(x,y,r,shot.s,0,q);g.shadowBlur=0}
    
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
    const n=performance.now(),el=Math.max(16,n-(b.t||n-16));b.vx=(x-(b.px??x))/el*1000;b.vy=(y-(b.py??y))/el*1000;b.t=n;b.px=x;b.py=y;
  }return}
  if(on)sweep(x,y);
}
function drop(){
  if(!drag)return;
  if(drag.m){const m=drag.m,el=$("#comp"),r=el.getBoundingClientRect();drag=null;m.held=false;
    if(m.x<r.left||m.x>r.right||m.y-m.R>r.top){m.fall=true;m.vy=0}return}
  const b=drag.b;drag=null;
  const cr=comp();
  if(cr&&b.t&&performance.now()-b.t<150&&b.y<cr.top-b.r-15&&Math.hypot(b.vx,b.vy)>250){
    const k=Math.min(1,1400/Math.hypot(b.vx,b.vy));
    balls=balls.filter(z=>z!==b);throws.push({x:b.x,y:b.y,vx:b.vx*k,vy:b.vy*k,r:b.r,s:b.s,a:0});return;
  }
  b.t=0;b.px=b.py=undefined;
  const o=balls.find(o=>o!==b&&Math.abs(o.x-b.x)<o.r+b.r);
  if(!o)return;
  balls=balls.filter(z=>z!==o&&z!==b);
  const R=Math.max(o.r,b.r),h=Math.min(o.r,b.r,R*.8);
  gameAt=performance.now()+4000;men.push({R,h,x:o.x,to:o.x,y:0,down:0,side:1,s1:(o.r>b.r?o:b).s,s2:(o.r>b.r?b:o).s,phase:Math.random()*7000});if(men.length>5)men.shift();
}
function clearAll(){snow=new Map();balls=[];men=[];throws=[];scanAt=0}
addEventListener("pointerdown",e=>{if(grab(e.clientX,e.clientY))e.preventDefault()},true);
addEventListener("pointermove",e=>{if(e.pointerType==="mouse")move(e.clientX,e.clientY)},true);
addEventListener("pointerup",drop,true);
addEventListener("touchstart",e=>{if(drag)e.preventDefault()},{passive:false,capture:true});
addEventListener("touchmove",e=>{const t=e.touches[0];if(drag){e.preventDefault();move(t.clientX,t.clientY)}else mouse={x:t.clientX,y:t.clientY}},{passive:false,capture:true});
addEventListener("touchend",drop,true);addEventListener("touchcancel",drop,true);
/* Ekranı hızla aşağı kaydırınca karlar uçar */
let tp=null,flown=0;
function fly(scope,f=1){
  if(!on)return;
  for(const {e,k} of targets){
    if(scope&&!scope.contains(e))continue;
    const r=e.getBoundingClientRect(),a=snow.get(k);
    for(let i=0;i<a.length;i++){
      if(a[i]<=1)continue;
      const lost=a[i]*(scope?f*.6:1);a[i]-=lost;
      if(Math.random()<.2+f*.8&&puffs.length<400)puffs.push({x:r.left+Math.min(i*STEP,r.width),y:r.top-a[i],r:1+lost/3,vx:(Math.random()-.5)*220*f,vy:-(30+Math.random()*280)*f});
    }
  }
}
const scroller=n=>{for(;n&&n!==document.body;n=n.parentElement)if(n.id==="msgs"||(n.scrollHeight>n.clientHeight+8&&/auto|scroll/.test(getComputedStyle(n).overflowY)))return n;return null};
function scrolled(node,v){
  const sc=scroller(node),now=performance.now();
  if(!sc||v<.6||now-flown<140)return;flown=now;fly(sc,Math.min(1,(v-.6)/2.4));
}
addEventListener("touchstart",e=>{const t=e.touches[0];tp={x:t.clientX,y:t.clientY,t:e.timeStamp}},{passive:true,capture:true});
addEventListener("touchmove",e=>{
  const t=e.touches[0];if(!tp||drag)return;
  const dt=e.timeStamp-tp.t;if(dt<40)return;
  const dx=t.clientX-tp.x,dy=t.clientY-tp.y;
  if(dy>Math.abs(dx))scrolled(e.target,dy/dt);
  else if(Math.abs(dx)>Math.abs(dy)*1.5&&on)sweep(t.clientX,t.clientY);
  tp={x:t.clientX,y:t.clientY,t:e.timeStamp};
},{passive:true,capture:true});
addEventListener("wheel",e=>{if(e.deltaY<0)scrolled(e.target,-e.deltaY/40)},{passive:true,capture:true});
const shatter=(x,y,r)=>{for(let i=0;i<8+r/2&&puffs.length<400;i++)puffs.push({x,y,r:1+Math.random()*r*.25,vx:(Math.random()-.5)*260,vy:-Math.random()*220})};
/* Havadaki toplar: bizimkiler kardan adamı devirir, onlarınki imlece çarpınca parçalanır */
function flying(c,now,dt){
  throws=throws.filter(t=>{
    t.vy+=900*dt;t.x+=t.vx*dt;t.y+=t.vy*dt;t.a+=t.vx*dt/t.r;
    if(!t.from){
      const m=men.find(m=>!m.fall&&!m.held&&!(now<m.down)&&(Math.hypot(t.x-m.x,t.y-m.y)<t.r+m.R||Math.hypot(t.x-m.x,t.y-(m.y-m.R*.85-m.h*.55))<t.r+m.h));
      if(m){m.down=now+4500;m.side=Math.sign(t.vx)||1;shatter(t.x,t.y,t.r);return false}
    }else if(mouse&&Math.hypot(t.x-mouse.x,t.y-mouse.y)<t.r+14){shatter(t.x,t.y,t.r*2);return false}
    if(t.vy>0&&t.y>c.top-t.r&&t.x>c.left&&t.x<c.right){shatter(t.x,c.top,t.r);return false}
    if(t.y>H+50||t.x<-50||t.x>W+50)return false;
    paint();blob(t.x,t.y,t.r,t.s,0,t.a);g.shadowBlur=0;return true;
  });
}
/* Canı sıkılan kardan adam imlece kartopu atar */
function bored(now){
  for(const m of men){
    if(!m.bored)m.bored=now+6000+Math.random()*8000;
    if(now<m.bored||!mouse)continue;
    if(m.held||m.fall||now<m.down||(shot&&(shot.a===m||shot.b===m))){m.bored=now+3000;continue}
    const q=(now-m.bored)/600,d=Math.sign(mouse.x-m.x)||1;
    if(q<1){m.pose={d,th:1.4-q*q*7.7,lean:d*.2*Math.sin(q*Math.PI)};continue}
    const x=m.x+d*m.R*1.3,y=m.y-m.R,T=.9;
    throws.push({x,y,vx:(mouse.x-x)/T,vy:(mouse.y-y-450*T*T)/T,r:Math.max(5,m.R*.3),s:Math.random()*99,a:0,from:m});
    m.bored=now+9000+Math.random()*12000;
  }
}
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
  if(!flip&&d<-7){fly();flip=true;puffs.forEach(p=>{p.vy=-Math.random()*120;p.vx*=.3})}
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
  if(v&&ended())return;
  try{localStorage.setItem("kar",v?"1":"0")}catch(e){}
  cancelAnimationFrame(raf);on=v;
  if(!v){clearAll();flakes=[];puffs=[];cv.remove();return}
  document.body.appendChild(cv);resize();
  flakes=calm?[]:Array.from({length:Math.min(150,innerWidth/6|0)},()=>({x:Math.random()*W,y:Math.random()*H,r:.8+Math.random()*1.8,v:18+Math.random()*30,p:Math.random()*7}));
  last=performance.now();raf=requestAnimationFrame(frame);
}
window.OneMKar={cover:v=>{cover=v},melt:v=>{melt=v;drops=[];if(!v&&on)set(!ended())},speed:()=>spd,setSpeed:v=>{spd=+v;try{localStorage.setItem("karHiz",v)}catch(e){}},get,set:v=>{set(v);if(v)motion()}};
watch();set(get());
})();

/* Yılbaşı: 23.50'de özel ekranda sayaç ve kardan adam; gece yarısında aynı ekranda güneş doğar */
(()=>{
const test=/[?&]yilbasi=test/.test(location.search),goal=test?Date.now()+15000:new Date(2027,0,1).getTime();
let el=null,dawn=false,timer=0;
const q=x=>el.querySelector(x),kar=()=>window.OneMKar;
const save=k=>{try{if(!test)localStorage.setItem(k,"1")}catch(e){}};
const seen=()=>{try{return !test&&localStorage.getItem("yil2027")}catch(e){return false}};
function show(v){el.style.display=v?"block":"none";kar()&&kar().cover(v)}
function make(){
  el=document.createElement("div");
  el.style.cssText="position:fixed;inset:0;overflow:hidden;z-index:2147482999;font-family:inherit;text-align:center;color:#fff;background:linear-gradient(#05070f,#1b2a55)";
  el.innerHTML=`<style>
  .ya{position:absolute;left:0;right:0}
  #ygok{inset:0;opacity:0;transition:opacity 9s;background:linear-gradient(#3f63b5,#b98bb0 38%,#ff9a62 62%,#ffd98a)}
  #ygun{position:absolute;left:calc(50% - 75px);bottom:-190px;width:150px;height:150px;transition:bottom 13s ease-out}
  #ygun i{position:absolute;border-radius:50%}
  #yisin{inset:-130px;background:repeating-conic-gradient(#fff3b855 0 7deg,#fff0 7deg 22.5deg);-webkit-mask:radial-gradient(#000 25%,#0000 68%);mask:radial-gradient(#000 25%,#0000 68%);animation:ydon 60s linear infinite}
  #yhale{inset:-55px;background:radial-gradient(#ffe9a0 30%,#ffc86055 52%,#ffb04000 70%)}
  #ydisk{inset:0;background:radial-gradient(circle at 42% 38%,#fff 0,#fff3b0 30%,#ffcc4d 68%,#ff9f2e)}
  @keyframes ydon{to{transform:rotate(360deg)}}
  #ytepe{position:absolute;left:0;bottom:0;width:100%;height:40vh}
  #yadam{position:absolute;left:50%;bottom:7vh;height:min(34vh,320px);transform:translateX(-50%);overflow:visible}
  #yadam g{transition:transform 36s ease-in-out 5s}
  #ygovde{transform-origin:110px 250px}#ybas{transform-origin:110px 120px}
  #ysu{transform-origin:110px 250px;transform:scale(.3);opacity:0}
  #yadam #ysu{transition:transform 36s 5s,opacity 8s 5s}
  .dogdu #ygok{opacity:1}.dogdu #ygun{bottom:42%}
  .dogdu #ygovde{transform:scale(1.14,.74)}
  .dogdu #ybas{transform:translate(8px,38px) rotate(13deg)}
  .dogdu #ysu{transform:scale(1.15);opacity:.9}
  </style>
  <div id="ygok" class="ya"></div>
  <div id="ygun"><i id="yisin"></i><i id="yhale"></i><i id="ydisk"></i></div>
  <svg id="ytepe" viewBox="0 0 400 300" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <defs><linearGradient id="yk1" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#cfdcf2"/><stop offset="1" stop-color="#8fa6cf"/></linearGradient>
    <linearGradient id="yk2" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#fff"/><stop offset="1" stop-color="#c3d5ee"/></linearGradient></defs>
    <path d="M0 120C50 60 100 70 150 110S260 40 320 75s60 30 80 25V300H0Z" fill="url(#yk1)"/>
    <g transform="translate(48 120) scale(0.8)"><path d="M0-60L16-30H8L22-6H12L26 18H-26L-12-6H-22L-8-30H-16Z" fill="#2f5d5a"/><path d="M0-60L10-41q-10 7-20 0ZM-13-27q13 9 26 0l5 9q-18 11-36 0Z" fill="#f4f9ff"/><path d="M-4 18h8v10h-8z" fill="#5a4034"/></g><g transform="translate(78 128) scale(0.55)"><path d="M0-60L16-30H8L22-6H12L26 18H-26L-12-6H-22L-8-30H-16Z" fill="#2f5d5a"/><path d="M0-60L10-41q-10 7-20 0ZM-13-27q13 9 26 0l5 9q-18 11-36 0Z" fill="#f4f9ff"/><path d="M-4 18h8v10h-8z" fill="#5a4034"/></g><g transform="translate(338 108) scale(0.9)"><path d="M0-60L16-30H8L22-6H12L26 18H-26L-12-6H-22L-8-30H-16Z" fill="#2f5d5a"/><path d="M0-60L10-41q-10 7-20 0ZM-13-27q13 9 26 0l5 9q-18 11-36 0Z" fill="#f4f9ff"/><path d="M-4 18h8v10h-8z" fill="#5a4034"/></g><g transform="translate(372 122) scale(0.6)"><path d="M0-60L16-30H8L22-6H12L26 18H-26L-12-6H-22L-8-30H-16Z" fill="#2f5d5a"/><path d="M0-60L10-41q-10 7-20 0ZM-13-27q13 9 26 0l5 9q-18 11-36 0Z" fill="#f4f9ff"/><path d="M-4 18h8v10h-8z" fill="#5a4034"/></g>
    <path d="M0 175C70 120 140 140 200 165s130-35 200-5V300H0Z" fill="#e3edfb"/>
    <path d="M0 240C60 200 130 195 200 198s140 8 200 45V300H0Z" fill="url(#yk2)"/>
  </svg>
  <svg id="yadam" viewBox="0 0 220 270" aria-hidden="true">
    <defs><radialGradient id="yk3" cx=".38" cy=".32" r=".75"><stop stop-color="#fff"/><stop offset=".65" stop-color="#eaf2fd"/><stop offset="1" stop-color="#a9c1e4"/></radialGradient></defs>
    <ellipse cx="124" cy="252" rx="80" ry="11" fill="#6f8fc0" opacity=".3"/>
    <g id="ysu"><ellipse cx="110" cy="252" rx="100" ry="14" fill="#8fc8f8"/><ellipse cx="80" cy="249" rx="30" ry="3" fill="#fff" opacity=".7"/></g>
    <g id="ygovde">
      <path d="M62 162L22 140l-16-22M22 140L4 142M158 160l42-28 6-22M200 132l18-2" stroke="#6b4a37" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
      <path d="M110 134c40-2 66 26 64 62-2 37-28 58-65 58-38 0-65-22-63-60 2-36 27-59 64-60z" fill="url(#yk3)"/>
      <g fill="#2a3240"><circle cx="111" cy="166" r="6"/><circle cx="110" cy="190" r="6.5"/><circle cx="111" cy="216" r="6"/></g>
    </g>
    <g id="ybas">
      <path d="M110 60c28 0 47 19 45 45-2 27-20 42-46 42-28 1-47-17-45-44 2-26 20-43 46-43z" fill="url(#yk3)"/>
      <g fill="#2a3240"><circle cx="94" cy="92" r="5.5"/><circle cx="125" cy="92" r="5.5"/><circle cx="90" cy="120" r="3"/><circle cx="99" cy="127" r="3"/><circle cx="110" cy="129" r="3"/><circle cx="121" cy="127" r="3"/><circle cx="130" cy="120" r="3"/></g>
      <g fill="#fff"><circle cx="96" cy="90" r="1.8"/><circle cx="127" cy="90" r="1.8"/></g>
      <g fill="#ff9aa2" opacity=".5"><ellipse cx="80" cy="110" rx="9" ry="5"/><ellipse cx="140" cy="110" rx="9" ry="5"/></g>
      <path d="M108 99q22 2 46 12-24 4-46 1-5-7 0-13z" fill="#f08a2c"/>
      <path d="M68 130q42 26 85-1l5 17q-46 27-93 1zM128 148q14 18 17 42l-19 5q-1-25-12-42z" fill="#d6363f"/>
      <path d="M80 141l-4 14M102 148v15M126 147l3 14M128 172l15-4" stroke="#fff" stroke-width="4" opacity=".55"/>
      <g transform="rotate(-7 110 55)"><ellipse cx="110" cy="66" rx="48" ry="8" fill="#252c3d"/><path d="M82 20q28-8 56 0l-3 46H85z" fill="#333c52"/><path d="M84 50h52l-1 12H85z" fill="#d6363f"/></g>
    </g>
  </svg>
  <div id="ysay" class="ya" style="top:calc(env(safe-area-inset-top,0px) + 8vh)"><div style="font-size:clamp(20px,4vw,32px)">2027\u2019ye kalan süre</div><b style="display:block;font-size:clamp(72px,18vw,180px);line-height:1.1;font-variant-numeric:tabular-nums"></b></div>
  <button id="ykapat" type="button" style="position:absolute;right:16px;top:calc(env(safe-area-inset-top,0px) + 16px);padding:10px 18px;border:0;border-radius:99px;background:#0007;color:#fff;font:inherit">Sohbete dön</button>`;
  document.body.appendChild(el);
  q("#ykapat").onclick=()=>dawn?end():show(false);
  show(true);
}
function end(){
  if(!el)return;el.remove();el=null;
  if(kar()){kar().cover(false);kar().melt(false)}
}
function sunrise(){
  dawn=true;clearInterval(timer);save("yil2027");save("karBitti");
  if(!el)make();show(true);kar()&&kar().melt(true);
  q("#ysay").innerHTML=`<div style="font-size:clamp(34px,8vw,76px);font-weight:800;padding:56px 16px 0;text-shadow:0 2px 18px #5a1e00">Koskoca Bir Yıl Daha</div>`;
  q("#ykapat").textContent="Kapat";
  requestAnimationFrame(()=>requestAnimationFrame(()=>el&&el.classList.add("dogdu")));
  setTimeout(end,60000);
}
function tick(){
  if(dawn)return;
  const left=goal-Date.now();
  if(left<=0){
    if(left>-864e5&&!seen())sunrise();
    else{clearInterval(timer);save("karBitti");if(!test&&kar())kar().set(false)}
    return}
  if(left>6e5)return;
  if(!el)make();
  const n=Math.ceil(left/1000);
  q("b").textContent=String(n/60|0).padStart(2,"0")+":"+String(n%60).padStart(2,"0");
}
timer=setInterval(tick,250);tick();
})();
