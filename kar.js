/* OneM yılbaşı: kar yağışı, birikme, süpürme/sallama, kardan adam */
(()=>{
const cv=document.createElement("canvas"),g=cv.getContext("2d");
cv.style.cssText="position:fixed;left:0;top:0;pointer-events:none;z-index:2147483000";
const calm=matchMedia("(prefers-reduced-motion: reduce)").matches,STEP=5,MAXD=11;
const get=()=>{try{return localStorage.getItem("kar")!=="0"}catch(e){return true}};
let on=false,raf=0,W=0,H=0,targets=[],scanAt=0,last=0,mouse=null,prev=null,drag=null,snow=new WeakMap();
let flakes=[],balls=[],men=[];
const $=s=>document.querySelector(s);
const comp=()=>{const e=$("#comp"),r=e&&e.getBoundingClientRect();return r&&r.width&&!e.hidden&&hit(e,r)?r:null};
function hit(e,r){const x=r.left+r.width/2,y=r.top+Math.min(4,r.height/2),h=document.elementFromPoint(x,y);return !!h&&(e===h||e.contains(h))}
function resize(){const d=devicePixelRatio||1;W=innerWidth;H=innerHeight;cv.width=W*d;cv.height=H*d;cv.style.width=W+"px";cv.style.height=H+"px";g.setTransform(d,0,0,d,0,0)}
function scan(){
  targets=[];
  for(const e of document.querySelectorAll("#comp,#msgs .m,.av,button")){
    const r=e.getBoundingClientRect();
    if(r.width<18||r.bottom<0||r.top>H||!hit(e,r))continue;
    if(!snow.has(e))snow.set(e,new Float32Array(Math.ceil(r.width/STEP)+1));
    const rad=Math.min(parseFloat(getComputedStyle(e).borderTopLeftRadius)||0,r.width/2,r.height/2);
    const pct=getComputedStyle(e).borderTopLeftRadius.includes("%");
    targets.push({e,rad:pct?Math.min(r.width,r.height)/2:rad});
    if(targets.length>70)break;
  }
}
function caps(dt){
  for(const {e,rad} of targets){
    const r=e.getBoundingClientRect(),a=snow.get(e);
    if(!e.isConnected||!r.width)continue;
    const n=Math.min(a.length,Math.ceil(r.width/STEP)+1),max=Math.min(MAXD,r.width/5),pts=[];
    for(let i=0;i<n;i++){
      if(Math.random()<dt*1.2)a[i]=Math.min(max,a[i]+.5+Math.random()*.6);
      const x=Math.min(i*STEP,r.width),edge=Math.min(x,r.width-x);
      const y=edge<rad?rad-Math.sqrt(rad*rad-(rad-edge)**2):0;
      const d=((a[i-1]||a[i])+a[i]*2+(a[i+1]||a[i]))/4*Math.min(1,.25+edge/10);
      pts.push([r.left+x,r.top+y,d]);
    }
    g.beginPath();
    pts.forEach(([x,y,d],i)=>i?g.lineTo(x,y-d):g.moveTo(x,y-d));
    for(let i=pts.length-1;i>=0;i--){const [x,y,d]=pts[i];g.lineTo(x,y+Math.min(2,d))}
    g.fill();
  }
}
function circle(x,y,r){g.beginPath();g.arc(x,y,r,0,7);g.fill()}
function line(...p){g.beginPath();g.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);g.stroke()}
function paint(){g.fillStyle="#f4f7fb";g.shadowColor="rgba(40,70,110,.45)";g.shadowBlur=3}
function snowman(m,c,now,dt){
  const R=m.R,h=m.h,dx=m.to-m.x,walk=Math.abs(dx)>1;
  if(walk)m.x+=Math.sign(dx)*Math.min(Math.abs(dx),45*dt);
  m.x=Math.max(c.left+R,Math.min(c.right-R,m.x));
  const x=m.x,y=c.top-R+3-(walk?Math.abs(Math.sin(now/90))*4:0),hy=y-R-h*.65;
  g.strokeStyle="#6b5142";g.lineWidth=Math.max(1.5,R/9);g.lineCap="round";
  const wave=(now+m.phase)%7000<1600;
  line(x-R*.8,y-R*.2,x-R*1.6,y-R*.45);
  if(wave)line(x+R*.8,y-R*.2,x+R*1.35,y-R*.8,x+R*(1.45+Math.sin(now/110)*.35),y-R*1.55);
  else line(x+R*.8,y-R*.2,x+R*1.6,y-R*.45);
  paint();circle(x,y,R);circle(x,hy,h);g.shadowBlur=0;
  const look=mouse||{x:x+(walk?Math.sign(dx)*99:0),y:hy},an=Math.atan2(look.y-hy,look.x-x);
  const lx=Math.cos(an)*h*.16,ly=Math.sin(an)*h*.16;
  g.fillStyle="#26303a";circle(x-h*.34+lx,hy-h*.18+ly,h*.13);circle(x+h*.34+lx,hy-h*.18+ly,h*.13);
  circle(x,y-R*.3,R*.09);circle(x,y+R*.15,R*.09);
  g.fillStyle="#e8813a";g.beginPath();g.moveTo(x+lx,hy+ly);g.lineTo(x+lx*5.5,hy+h*.16+ly*4);g.lineTo(x+lx,hy+h*.25+ly);g.fill();
}
function frame(now){
  if(!on)return;raf=requestAnimationFrame(frame);
  if(document.hidden)return;
  const dt=Math.min(.05,(now-last)/1000);last=now;
  if(innerWidth!==W||innerHeight!==H)resize();
  if(now>scanAt){scan();scanAt=now+600}
  g.clearRect(0,0,W,H);paint();
  for(const f of flakes){
    f.y+=f.v*dt;f.x+=Math.sin(now/900+f.p)*10*dt;
    if(f.y>H){f.y=-5;f.x=Math.random()*W}
    circle(f.x,f.y,f.r);
  }
  caps(dt);
  const c=comp();
  if(c){
    if(drag&&drag.grow)drag.b.r=Math.min(24,drag.b.r+14*dt);
    for(const b of balls){paint();circle(b.x,b===(drag&&drag.b)?b.y:(b.y=c.top-b.r+3),b.r)}
    for(const m of men)snowman(m,c,now,dt);
  }
  g.shadowBlur=0;
}
function sweep(x,y){
  for(const {e} of targets){
    const r=e.getBoundingClientRect(),a=snow.get(e);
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
  let b=balls.find(b=>Math.hypot(b.x-x,b.y-y)<b.r+10);
  if(b){drag={b,grow:false};return true}
  if(x<c.left||x>c.right||y<c.top-30||y>c.top+2)return false;
  b={x,y,r:7};balls.push(b);if(balls.length>6)balls.shift();
  drag={b,grow:true,x,y};return true;
}
function move(x,y){
  mouse={x,y};
  if(drag){if(drag.grow&&Math.hypot(x-drag.x,y-drag.y)>10)drag.grow=false;if(!drag.grow){drag.b.x=x;drag.b.y=y}return}
  if(on)sweep(x,y);
}
function drop(){
  if(!drag)return;const b=drag.b;drag=null;
  const o=balls.find(o=>o!==b&&Math.abs(o.x-b.x)<o.r+b.r);
  if(!o)return;
  balls=balls.filter(z=>z!==o&&z!==b);
  const R=Math.max(o.r,b.r),h=Math.min(o.r,b.r,R*.8);
  men.push({R,h,x:o.x,to:o.x,phase:Math.random()*7000});if(men.length>5)men.shift();
}
function clearAll(){snow=new WeakMap();balls=[];men=[];scanAt=0}
addEventListener("pointerdown",e=>{if(grab(e.clientX,e.clientY))e.preventDefault()},true);
addEventListener("pointermove",e=>{if(e.pointerType==="mouse")move(e.clientX,e.clientY)},true);
addEventListener("pointerup",drop,true);
addEventListener("touchstart",e=>{if(drag)e.preventDefault()},{passive:false,capture:true});
addEventListener("touchmove",e=>{const t=e.touches[0];if(drag)e.preventDefault();move(t.clientX,t.clientY)},{passive:false,capture:true});
addEventListener("touchend",drop,true);addEventListener("touchcancel",drop,true);
let shake=0;
addEventListener("devicemotion",e=>{const a=e.acceleration;if(on&&a&&Math.hypot(a.x||0,a.y||0,a.z||0)>18&&Date.now()-shake>1000){shake=Date.now();clearAll()}});
function motion(){const D=window.DeviceMotionEvent;if(on&&D&&D.requestPermission)D.requestPermission().catch(()=>{})}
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
  if(!v){clearAll();flakes=[];cv.remove();return}
  document.body.appendChild(cv);resize();
  flakes=calm?[]:Array.from({length:Math.min(90,innerWidth/9|0)},()=>({x:Math.random()*W,y:Math.random()*H,r:.8+Math.random()*1.8,v:18+Math.random()*30,p:Math.random()*7}));
  last=performance.now();raf=requestAnimationFrame(frame);
}
window.OneMKar={get,set:v=>{set(v);motion()}};
watch();set(get());
})();
