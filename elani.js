// ElAni: görüntülü aramada el hareketleri. Görüntü cihazda işlenir; karşıya yalnızca olaylar gider.
const CDN="https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14";
const MODEL="https://storage.googleapis.com/mediapipe-models/gesture_recognizer/gesture_recognizer/float16/1/gesture_recognizer.task";
const RPS={Closed_Fist:["✊","Taş"],Open_Palm:["✋","Kağıt"],Victory:["✌️","Makas"]};

export function init({getCall,send}){
  const root=document.getElementById("call");
  const el=(tag,cls,html="",to=root)=>{const e=document.createElement(tag);e.className=cls;e.innerHTML=html;to.appendChild(e);return e};
  el("style","",`
.elb{font-weight:700;font-size:12px}.elb.act{background:#ffd23f!important;color:#231a00!important}
.elfx{position:absolute;inset:0;z-index:15;pointer-events:none;display:flex;flex-direction:column;align-items:center;justify-content:center;color:#fff;text-align:center;text-shadow:0 2px 12px #000}
.elfx.slow{box-shadow:inset 0 0 40px 6px rgba(150,110,255,.55)}
.elfx b{font-size:clamp(34px,9vw,72px);animation:elpop .9s cubic-bezier(.2,1.6,.4,1)}.elfx span{font-size:18px}
@keyframes elpop{from{transform:scale(.3);opacity:0}}
.elhr{position:absolute;z-index:6;transform:translate(-50%,-50%);line-height:1;pointer-events:none}
.elhr i{display:block;font-style:normal;animation:elbeat .7s ease-in-out infinite}
@keyframes elbeat{50%{transform:scale(1.15)}}
.elh{position:absolute;inset:0;z-index:18;background:rgba(14,10,30,.96);color:#fff;overflow:auto;padding:calc(env(safe-area-inset-top,0px) + 20px) 20px 30px}
.elh div{max-width:420px;margin:auto}.elh p{display:flex;gap:14px;align-items:center;font-size:15px}.elh i{font-style:normal;font-size:30px;width:52px;flex:none}
.elh button,.elq{border:0;border-radius:14px;background:#ffd23f;color:#231a00;font-weight:700}.elh button{width:100%;padding:13px;font-size:16px}
.elq{position:absolute;z-index:16;right:14px;bottom:calc(env(safe-area-inset-bottom,0px) + 150px);width:40px;height:40px}`,document.head);
  const bar=root.querySelector(".cbar");
  const btn=el("button","cb elb","ElAni",bar);btn.type="button";bar.insertBefore(btn,bar.lastElementChild);
  const fx=el("div","elfx"),q=el("button","elq","?");q.hidden=true;
  const help=el("div","elh",`<div><h2>ElAni nasıl kullanılır?</h2>
<p><i>✋✊</i>Açık elini göster, sonra yumruk yap: zaman yavaşlar ve taş kağıt makas başlar. Sayım bitince elini tut.</p>
<p><i>🤏</i>Orta, yüzük ve serçe parmağın kapalıyken baş ve işaret parmağını aç: parmaklarının olduğu yer büyür. Yaklaştır: küçülür.</p>
<p><i>🫶</i>İki elinle kalp yap (baş parmaklar altta, işaret parmakları üstte birleşsin): ortasında kalp belirir.</p>
<p><i>👏</i>İki elin de görünürken alkışla: alkış sesi gelir.</p>
<p><i>👋</i>Açık elini sağa sola salla: “Hello!” sesi gelir.</p>
<p>Yaptıkların karşı tarafta da görünür. Taş kağıt makas iki kişilik aramada oynanır. Elin iyi ışıkta ve kadrajda olsun.</p>
<button type="button">Anladım</button></div>`);help.hidden=true;

  let on=false,rec=null,loading=null,vid=null,timer=0,ac=null,duel=null,fxT=0;
  let palmAt=0,wave=[],zoom=1,pr=null,far=false,recent=[],cool={};
  const ready=(k,ms)=>{const n=Date.now();if(n-(cool[k]||0)<ms)return false;cool[k]=n;return true};
  const unlock=()=>{ac=ac||new(window.AudioContext||window.webkitAudioContext)();ac.resume();if(window.speechSynthesis)speechSynthesis.speak(new SpeechSynthesisUtterance(""))};
  root.addEventListener("pointerdown",()=>{if(!ac)unlock()});

  function show(big,small="",ms=2200){clearTimeout(fxT);fx.innerHTML=`<b>${big}</b><span>${small}</span>`;if(ms)fxT=setTimeout(()=>fx.innerHTML="",ms)}
  function clap(){
    if(ac){const n=ac.sampleRate*.12,b=ac.createBuffer(1,n,ac.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/n,4);
      [0,.18,.36].forEach(t=>{const s=ac.createBufferSource(),f=ac.createBiquadFilter();s.buffer=b;f.type="bandpass";f.frequency.value=1500;s.connect(f).connect(ac.destination);s.start(ac.currentTime+t)})}
    show("👏");
  }
  function hello(){
    if(window.speechSynthesis){const u=new SpeechSynthesisUtterance("Hello!");u.lang="en-US";u.pitch=1.7;u.rate=.9;speechSynthesis.speak(u)}
    show("👋","Hello!");
  }
  // Büyütme: who=null ise kendi görüntüm, aksi halde o kişinin görüntüsü
  function applyZoom(who,z,x,y){
    const c=getCall();if(!c)return;
    const P=who&&c.peers.get(who),vs=who?[P&&P.el.querySelector("video"),c.stage===who&&document.getElementById("cSv")]:[c.selfEl.querySelector("video"),document.getElementById("cPv")];
    vs.forEach(v=>{
      if(!v||!v.videoWidth)return;
      const W=v.clientWidth,H=v.clientHeight,k=Math.max(W/v.videoWidth,H/v.videoHeight); // object-fit: cover
      let fx_=.5+(x-.5)*v.videoWidth*k/W;const fy=.5+(y-.5)*v.videoHeight*k/H;
      if(v.style.transform.includes("-1"))fx_=1-fx_;
      const t=a=>Math.max(-.5,Math.min(.5,.5-a))*(z-1)*100;
      v.style.transition="scale .15s,translate .15s";v.style.scale=z;v.style.translate=`${t(fx_)}% ${t(fy)}%`;
    });
  }

  // Kalp: iki elin arasında, görüntünün üstünde durur; el ayrılınca kaybolur
  function heart(who,x,y,size){
    const c=getCall();if(!c)return;
    const P=who&&c.peers.get(who),vs=who?[P&&P.el.querySelector("video"),c.stage===who&&document.getElementById("cSv")]:[c.selfEl.querySelector("video"),document.getElementById("cPv")];
    vs.forEach(v=>{
      if(!v||!v.videoWidth||!v.clientWidth)return;
      const W=v.clientWidth,H=v.clientHeight,k=Math.max(W/v.videoWidth,H/v.videoHeight);
      let px=.5+(x-.5)*v.videoWidth*k/W;const py=.5+(y-.5)*v.videoHeight*k/H;
      if(v.style.transform.includes("-1"))px=1-px;
      const e=v._heart||(v._heart=el("div","elhr","<i>❤️</i>",v.parentNode));
      e.style.left=px*100+"%";e.style.top=py*100+"%";e.style.fontSize=Math.max(16,size*v.videoWidth*k)+"px";
      e.hidden=false;clearTimeout(e._t);e._t=setTimeout(()=>e.hidden=true,600);
    });
  }

  // Ağır çekim: canlı kareler biriktirilip 0,4 hızda oynatılır; bitince canlı görüntüye dönülür
  let slowStop=null;
  function slowMo(){
    const list=[...root.querySelectorAll("video")].filter(v=>v!==vid&&v.videoWidth&&v.clientWidth).map(v=>{
      const cv=document.createElement("canvas");cv.width=320;cv.height=Math.round(320*v.videoHeight/v.videoWidth);
      cv.style.cssText="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;pointer-events:none";
      for(const p of ["transform","scale","translate"])cv.style[p]=v.style[p];
      const cx=cv.getContext("2d");cx.drawImage(v,0,0,cv.width,cv.height);v.after(cv);
      return{v,cv,cx,q:[]};
    });
    let live=true;
    const cap=setInterval(()=>list.forEach(o=>createImageBitmap(o.v,{resizeWidth:o.cv.width,resizeHeight:o.cv.height}).then(b=>live?o.q.push(b):b.close()).catch(()=>{})),50);
    const play=setInterval(()=>list.forEach(o=>{const b=o.q.shift();if(b){o.cx.drawImage(b,0,0,o.cv.width,o.cv.height);b.close()}}),125);
    if(ac){const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime;o.frequency.setValueAtTime(420,t);o.frequency.exponentialRampToValueAtTime(50,t+1.2);g.gain.setValueAtTime(.25,t);g.gain.exponentialRampToValueAtTime(.001,t+1.3);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+1.3)}
    slowStop=()=>{slowStop=null;live=false;clearInterval(cap);clearInterval(play);list.forEach(o=>{o.q.forEach(b=>b.close());o.cv.remove()})};
  }

  function startDuel(){
    const c=getCall();if(duel||!c||c.peers.size!==1)return;
    const d=duel={mine:null,theirs:null,open:true};
    fx.classList.add("slow");recent=[];slowMo();
    ["Taş…","Kağıt…","Makas…","Şimdi!"].forEach((w,i)=>setTimeout(()=>duel===d&&show(w,"Elini göster",0),i*1100));
    setTimeout(()=>{
      if(duel!==d)return;
      const n={};recent.filter(r=>Date.now()-r.at<900).forEach(r=>n[r.g]=(n[r.g]||0)+1);
      d.mine=Object.keys(n).sort((a,b)=>n[b]-n[a])[0]||"none";send({t:"el",e:"pick",p:d.mine});result();
      setTimeout(()=>{if(duel===d&&d.open){d.theirs=d.theirs||"none";result()}},3000);
    },4200);
  }
  function result(){
    const d=duel;if(!d||!d.open||!d.mine||!d.theirs)return;d.open=false;slowStop&&slowStop();
    const a=RPS[d.mine],b=RPS[d.theirs],beats={Closed_Fist:"Victory",Victory:"Open_Palm",Open_Palm:"Closed_Fist"};
    const title=!a||!b?"El görünmedi":d.mine===d.theirs?"Berabere":beats[d.mine]===d.theirs?"Kazandın 🎉":"Kaybettin";
    show(title,`Sen ${a?a[0]+" "+a[1]:"?"}, rakip ${b?b[0]+" "+b[1]:"?"}`,3500);
    setTimeout(()=>{if(duel===d)endDuel()},3500);
  }
  function endDuel(){duel=null;slowStop&&slowStop();fx.classList.remove("slow")}

  function analyze(hands,g){
    const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),now=Date.now();
    if(g&&RPS[g]){recent.push({g,at:now});if(recent.length>40)recent.shift()}
    if(duel)return;
    if(hands.length===2){
      const [a,b]=hands,s=(dist(a[0],a[9])+dist(b[0],b[9]))/2,tx=(a[4].x+b[4].x)/2,ty=(a[4].y+b[4].y)/2,ix=(a[8].x+b[8].x)/2,iy=(a[8].y+b[8].y)/2;
      // baş parmaklar altta birleşik, işaret parmakları üstte birleşik, bilekler ayrı
      if(dist(a[4],b[4])<s*.6&&dist(a[8],b[8])<s*.6&&ty-iy>s*.35&&dist(a[0],b[0])>s){
        far=false;
        if(ready("heart",180)){const x=(tx+ix)/2,y=(ty+iy)/2,size=(ty-iy)*.9;heart(null,x,y,size);send({t:"el",e:"heart",x,y,s:size})}
        return;
      }
      const gap=dist(hands[0][9],hands[1][9])/dist(hands[0][0],hands[0][9]);
      if(gap>2.2)far=true;else if(gap<1.1&&far&&ready("clap",900)){far=false;clap();send({t:"el",e:"clap"})}
      return;
    }
    const h=hands[0];if(!h){pr=null;wave=[];return}
    const size=dist(h[0],h[9]),folded=[12,16,20].every(i=>dist(h[i],h[0])<dist(h[i-2],h[0])),idx=dist(h[8],h[0])>dist(h[5],h[0])*1.2;
    if(folded&&idx&&g!=="Closed_Fist"){
      const r=dist(h[4],h[8])/size;
      if(pr!==null&&Math.abs(r-pr)>.04){
        zoom=Math.max(1,Math.min(3,zoom+(r-pr)*1.6));
        const x=(h[4].x+h[8].x)/2,y=(h[4].y+h[8].y)/2;applyZoom(null,zoom,x,y);send({t:"el",e:"zoom",z:zoom,x,y});
      }
      pr=r;return;
    }
    pr=null;
    if(g==="Open_Palm"){
      palmAt=now;wave=wave.filter(p=>now-p.at<1500);wave.push({x:h[0].x+h[12].x-h[0].x,at:now});
      let turns=0,dir=0,last=wave[0].x;
      wave.forEach(p=>{if(Math.abs(p.x-last)>.04){const s=Math.sign(p.x-last);if(dir&&s!==dir)turns++;dir=s;last=p.x}});
      if(turns>=2&&ready("wave",4000)){wave=[];palmAt=0;hello();send({t:"el",e:"wave"})}
    }else if(g==="Closed_Fist"&&now-palmAt<1200&&ready("duel",9000)&&getCall().peers.size===1){
      palmAt=0;send({t:"el",e:"duel"});startDuel();
    }
  }
  let busy=0; // işlenmekte olan karenin gönderilme zamanı (0: boş)
  const got=(l,g)=>{busy=0;if(on&&getCall())analyze(l,g)};
  async function loop(){
    if(!on)return;
    const c=getCall();
    if(c&&c.cam&&c.selfV&&!document.hidden){
      if(vid.srcObject!==c.selfV){vid.srcObject=c.selfV;vid.play().catch(()=>{})}
      if(vid.readyState>=2&&vid.videoWidth&&(!busy||Date.now()-busy>3000))try{await rec.detect(vid)}catch(e){busy=0}
    }
    clearTimeout(timer);timer=setTimeout(loop,rec.wait);
  }
  // Tanıma arka planda (Worker) çalışır: görüntü ve arayüz donmaz
  const WORKER=`let rec;onmessage=async e=>{const m=e.data;
    if(m.cdn){try{self.module={exports:{}};self.exports=self.module.exports;
      (0,eval)(await(await fetch(m.cdn+"/vision_bundle.cjs")).text());
      const V=self.module.exports,files=await V.FilesetResolver.forVisionTasks(m.cdn+"/wasm");
      const make=delegate=>V.GestureRecognizer.createFromOptions(files,{baseOptions:{modelAssetPath:m.model,delegate},runningMode:"VIDEO",numHands:2});
      rec=await make("GPU").catch(()=>make("CPU"));postMessage({ready:1})}catch(x){postMessage({fail:1})}return}
    let l=[],g;try{const r=rec.recognizeForVideo(m.bmp,m.at);l=r.landmarks;g=r.gestures[0]&&r.gestures[0][0].categoryName}catch(x){}
    m.bmp.close();postMessage({l,g})}`;
  function inWorker(){
    return new Promise((ok,no)=>{
      const url=URL.createObjectURL(new Blob([WORKER],{type:"text/javascript"})),w=new Worker(url);
      const fail=()=>{clearTimeout(t);w.terminate();no()},t=setTimeout(fail,30000);
      w.onerror=fail;
      w.onmessage=e=>{
        const m=e.data;
        if(m.fail)return fail();
        if(!m.ready)return got(m.l,m.g);
        clearTimeout(t);
        ok({wait:100,detect:async v=>{
          busy=Date.now();
          const bmp=await createImageBitmap(v,{resizeWidth:320,resizeHeight:Math.round(320*v.videoHeight/v.videoWidth)});
          w.postMessage({bmp,at:performance.now()},[bmp]);
        }});
      };
      w.postMessage({cdn:CDN,model:MODEL});
    });
  }
  // Worker desteklenmeyen tarayıcı için yedek: küçük kare, seyrek tanıma
  async function onPage(){
    const m=await import(CDN+"/vision_bundle.mjs"),files=await m.FilesetResolver.forVisionTasks(CDN+"/wasm");
    const r=await m.GestureRecognizer.createFromOptions(files,{baseOptions:{modelAssetPath:MODEL,delegate:"CPU"},runningMode:"VIDEO",numHands:2});
    const cv=document.createElement("canvas"),cx=cv.getContext("2d");
    return{wait:250,detect:async v=>{
      cv.width=256;cv.height=Math.round(256*v.videoHeight/v.videoWidth);cx.drawImage(v,0,0,cv.width,cv.height);
      const x=r.recognizeForVideo(cv,performance.now());got(x.landmarks,x.gestures[0]&&x.gestures[0][0].categoryName);
    }};
  }
  async function load(){rec=await inWorker().catch(onPage)}
  async function start(mine){
    const c=getCall();if(on||!c)return;
    if(!c.cam)return show("📷","ElAni için kamerayı aç");
    on=true;btn.classList.add("act");q.hidden=false;if(mine){help.hidden=false;send({t:"el",e:"on"})}
    vid=el("video","");vid.muted=true;vid.playsInline=true;vid.style.cssText="position:absolute;width:1px;height:1px;opacity:0;pointer-events:none";
    show("ElAni","Hazırlanıyor…",0);
    try{await(loading=loading||load())}catch(e){loading=null;stop();return show("ElAni açılamadı","İnterneti kontrol edip tekrar dene")}
    if(on){show("✋","ElAni hazır");clearTimeout(timer);loop()}
  }
  function stop(){
    if(on&&getCall()){applyZoom(null,1,.5,.5);send({t:"el",e:"zoom",z:1,x:.5,y:.5})}
    on=false;clearTimeout(timer);busy=0;endDuel();zoom=1;pr=null;fx.innerHTML="";help.hidden=true;q.hidden=true;btn.classList.remove("act");
    if(vid){vid.srcObject=null;vid.remove();vid=null}
  }
  function reset(){stop();root.querySelectorAll("video").forEach(v=>{v.style.scale=v.style.translate=""})}
  btn.onclick=()=>{unlock();on?stop():start(true)};
  q.onclick=()=>help.hidden=false;
  help.querySelector("button").onclick=()=>help.hidden=true;

  function recv(m,uid){
    if(m.e==="on")start(false);
    else if(m.e==="clap")clap();
    else if(m.e==="heart")heart(uid,+m.x,+m.y,Math.min(1,+m.s||.1));
    else if(m.e==="wave")hello();
    else if(m.e==="zoom")applyZoom(uid,Math.max(1,Math.min(3,+m.z||1)),+m.x,+m.y);
    else if(m.e==="duel")startDuel();
    else if(m.e==="pick"&&duel){duel.theirs=String(m.p);result()}
  }
  return{recv,reset};
}
