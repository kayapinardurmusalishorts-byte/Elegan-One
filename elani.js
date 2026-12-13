// ElAni v2: görüntülü aramada el hareketleri ve animasyonları.
// Görüntü cihazda işlenir; karşıya yalnızca el noktaları ve olaylar gider. El iskeleti hiçbir yerde çizilmez.
const CDN="https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14";
const MODEL="https://storage.googleapis.com/mediapipe-models/gesture_recognizer/gesture_recognizer/float16/1/gesture_recognizer.task";
const RPS={Closed_Fist:["✊","Taş"],Open_Palm:["✋","Kağıt"],Victory:["✌️","Makas"]};
const MOBILE=/Android|iPhone|iPad|Mobile/i.test((typeof navigator!=="undefined"&&navigator.userAgent)||"");
const U=.75,DENS=MOBILE?.7:1,MAXP=MOBILE?420:800,CHH=720; // CHH: efekt uzayının yüksekliği (genişlik = yükseklik × görüntü oranı)

// Parmak numaraları: 1 baş, 2 işaret, 3 orta, 4 yüzük, 5 serçe. f=filtre, p=ayar, e=parçacık efekti
const COMBOS={
'1':{n:'Mozaik',f:'mosaic',p:16,e:'sparkle'},'2':{n:'Büyüteç',f:'magnify',p:1.8,e:'comet'},'3':{n:'Siyah Beyaz',f:'gray',e:'bubbles'},
'4':{n:'Sepya',f:'sepia',e:'petals'},'5':{n:'Soğuk Ton',f:'cool',e:'dust'},'12':{n:'Neon',f:'neon',p:0,e:'stars'},
'13':{n:'Tarama Çizgileri',f:'scan',p:0,e:'hearts'},'14':{n:'Glitch',f:'rgbsplit',p:7,e:'rings'},'15':{n:'Dikey Ayna',f:'flipv',e:'orbit'},
'23':{n:'Bulanık',f:'blur',p:10,e:'lightning'},'24':{n:'Duoton Pembe',f:'duotone',p:0,e:'smoke'},'25':{n:'Isı Kamerası',f:'thermal',e:'embers'},
'34':{n:'Parlama',f:'bloom',e:'snow'},'35':{n:'Gece Görüşü',f:'night',e:'rain'},'45':{n:'Renk Döngüsü',f:'hue',e:'prism'},
'123':{n:'Negatif',f:'negative',e:'aura'},'124':{n:'Sepya Alan',f:'sepia',e:'beams'},'125':{n:'Güçlü Glitch',f:'rgbsplit',p:16,e:'laser'},
'134':{n:'Spot Işığı',f:'spot',e:'galaxy'},'135':{n:'Neon Yeşil',f:'neon',p:1,e:'matrix'},'145':{n:'Gökkuşağı',f:'rainbow',e:'neontrail'},
'234':{n:'Büyüteç Alan',f:'magnify',p:1.5,e:'ripple'},'235':{n:'Mozaik Alan',f:'mosaic',p:12,e:'portal'},'245':{n:'Duoton Mavi',f:'duotone',p:1,e:'confetti'},
'345':{n:'Retro Tarama',f:'scan',p:1,e:'glitchbars'},'1234':{n:'Vintage',f:'vintage',e:'fire'},'1235':{n:'Glitch (tam ekran)',f:'rgbsplit',p:12,e:'electric'},
'1245':{n:'Renk Döngüsü (tam ekran)',f:'hue',e:'sunbeams'},'1345':{n:'Siyah Beyaz (tam ekran)',f:'gray',e:'plasma'},'2345':{n:'Negatif (tam ekran)',f:'negative',e:'frost'},
'12345':{n:'Işıltı',f:'bloom',e:'gold'}};
const EN={sparkle:'Işıltı',comet:'Kuyruklu Yıldız',bubbles:'Baloncuk',petals:'Yaprak',dust:'Toz',stars:'Yıldız',hearts:'Kalp',rings:'Halka',orbit:'Yörünge',lightning:'Şimşek',smoke:'Duman',embers:'Kor',snow:'Kar',rain:'Yağmur',prism:'Prizma',aura:'Aura',beams:'Işın',laser:'Lazer',galaxy:'Galaksi',matrix:'Matrix',neontrail:'Neon İz',ripple:'Dalga',portal:'Portal',confetti:'Konfeti',glitchbars:'Parazit',fire:'Ateş',electric:'Elektrik',sunbeams:'Güneş Işığı',plasma:'Plazma',frost:'Buz',gold:'Altın Tozu'};

// İki el özel hareketleri. L/R: sol/sağ elde açık parmaklar ('' = yumruk). geo: konuma göre seçilir
const SP=[
{id:'blast',n:'Patlama ve Ateş',k:'Bir elde 2, diğerinde 2-3',L:'2',R:'23',snd:'boom'},{id:'bridge',n:'Şimşek Köprüsü',k:'2 + 2',L:'2',R:'2',snd:'zap'},
{id:'camera',n:'Vizör ve Fotoğraf',k:'1-2 + 1-2, 1 sn bekle: fotoğraf çeker',L:'12',R:'12',snd:'click'},{id:'bam',n:'Çarpışma Dalgası',k:'Yumruk + yumruk',L:'',R:'',snd:'boom'},
{id:'confetti2',n:'Konfeti Yağmuru',k:'2-3 + 2-3',L:'23',R:'23',snd:'magic'},{id:'zap',n:'Elektrik',k:'2-5 + 2-5',L:'25',R:'25',snd:'zap'},
{id:'orb',n:'Enerji Topu',k:'İki açık el, orta mesafe',L:'12345',R:'12345',snd:'magic',geo:1},{id:'firework',n:'Havai Fişek',k:'İki açık el, birbirinden uzak',L:'12345',R:'12345',snd:'boom',geo:1},
{id:'pray',n:'Dua Işığı',k:'İki avuç birleşsin',L:'12345',R:'12345',snd:'chime',geo:1},{id:'heart2',n:'Büyük Kalp',k:'İki elle kalp yap',snd:'chime',geo:1},
{id:'charge',n:'Enerji Toplama',k:'Bir yumruk + bir açık el',L:'',R:'12345',snd:'magic'},{id:'inferno',n:'Cehennem Ateşi',k:'1-2-3-4 + 1-2-3-4',L:'1234',R:'1234',snd:'boom'},
{id:'blizzard',n:'Kar Fırtınası',k:'2-3-4-5 + 2-3-4-5',L:'2345',R:'2345',snd:'whoosh'},{id:'storm',n:'Yıldırım Fırtınası',k:'1-2-3-5 + 1-2-3-5',L:'1235',R:'1235',snd:'zap'},
{id:'matrixrain',n:'Matrix Yağmuru',k:'1-3-4-5 + 1-3-4-5',L:'1345',R:'1345',snd:'magic'},{id:'disco',n:'Disko',k:'1-2-4-5 + 1-2-4-5',L:'1245',R:'1245',snd:'magic'},
{id:'galaxy2',n:'Galaksi',k:'1-3-4 + 1-3-4',L:'134',R:'134',snd:'chime'},{id:'sakura',n:'Sakura',k:'1-2-4 + 1-2-4',L:'124',R:'124',snd:'chime'},
{id:'bubbles2',n:'Baloncuk Bulutu',k:'1-3-5 + 1-3-5',L:'135',R:'135',snd:'pop'},{id:'aurora',n:'Kutup Işıkları',k:'1-4-5 + 1-4-5',L:'145',R:'145',snd:'chime'},
{id:'rainfall',n:'Sağanak',k:'3-5 + 3-5',L:'35',R:'35',snd:'whoosh'},{id:'hearts2',n:'Kalp Yağmuru',k:'1-3 + 1-3',L:'13',R:'13',snd:'chime'},
{id:'stars2',n:'Yıldızlı Gökyüzü',k:'1-4 + 1-4',L:'14',R:'14',snd:'chime'},{id:'sunrise',n:'Gün Doğumu',k:'1-5 + 1-5',L:'15',R:'15',snd:'chime'}];
const SPN={},SPK={};
SP.forEach(s=>{SPN[s.id]=s;if(s.L!==undefined&&!s.geo){SPK[s.L+"|"+s.R]=s.id;SPK[s.R+"|"+s.L]=s.id}});
// Tek el / çift el hareketleri
const MOT={
swR:{n:'Sağa Savurma',how:'Elini hızla sağa savur',snd:'whoosh'},swL:{n:'Sola Savurma',how:'Elini hızla sola savur',snd:'whoosh'},
swU:{n:'Yukarı Savurma',how:'Elini hızla yukarı savur',snd:'whoosh'},swD:{n:'Aşağı Vuruş',how:'Elini hızla aşağı indir',snd:'boom'},
circle:{n:'Daire Çizme',how:'Elinle havada daire çiz',snd:'magic'},wave:{n:'El Sallama',how:'Açık elini sağa sola salla',snd:'whoosh'},
shake:{n:'Titreme',how:'Yumruk veya parmaklarla elini sars',snd:'zap'},push:{n:'İtme',how:'Elini kameraya doğru it',snd:'boom'},
pull:{n:'Çekme',how:'Elini kameradan hızla geri çek',snd:'low'},burst:{n:'Patlama',how:'Yumruğu birden aç',snd:'boom'},
implode:{n:'Toplama',how:'Açık eli birden yumruk yap',snd:'low'},strobe:{n:'Disko Işığı',how:'Parmaklarını çok hızlı aç kapat',snd:'zap'},
countup:{n:'Güç Artışı',how:'1, 1-2, 1-2-3, 1-2-3-4, 1-2-3-4-5 sırayla aç',snd:'magic'},countdown:{n:'Geri Sayım',how:'5 parmak açıkken sırayla kapat',snd:'low'},
hold2:{n:'Şarj',how:'Bir kombinasyonu 2 sn sabit tut',snd:'chime'},hold4:{n:'Tam Şarj',how:'Bir kombinasyonu 4 sn sabit tut',snd:'boom'},
clap:{n:'Alkış',how:'İki açık eli birbirine vur',snd:null},dclap:{n:'Çift Alkış',how:'1 sn içinde iki kez alkışla',snd:null},
spread:{n:'Perde',how:'Birleşik iki eli hızla aç',snd:'whoosh'}};

// ---------- yardımcılar
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),mid=(a,b)=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2});
const cen=arr=>{let x=0,y=0;arr.forEach(p=>{x+=p.x;y+=p.y});return{x:x/arr.length,y:y/arr.length}};
const rnd=(a,b)=>a+Math.random()*(b-a),pick=a=>a[(Math.random()*a.length)|0],clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const hueNow=(now,off)=>"hsl("+((((now/6)+(off||0))%360)|0)+",100%,60%)",randColor=()=>"hsl("+((Math.random()*360)|0)+",90%,60%)";
const hrgb=h=>[0,8,4].map(n=>{const k=(n+h/30)%12;return Math.round(255*(.5-.5*Math.max(-1,Math.min(k-3,9-k,1))))}).join(",");
function hull(pts){
  const p=pts.slice().sort((a,b)=>a.x-b.x||a.y-b.y);if(p.length<3)return p;
  const cr=(o,a,b)=>(a.x-o.x)*(b.y-o.y)-(a.y-o.y)*(b.x-o.x),lo=[],up=[];
  for(let i=0;i<p.length;i++){while(lo.length>=2&&cr(lo[lo.length-2],lo[lo.length-1],p[i])<=0)lo.pop();lo.push(p[i])}
  for(let i=p.length-1;i>=0;i--){while(up.length>=2&&cr(up[up.length-2],up[up.length-1],p[i])<=0)up.pop();up.push(p[i])}
  up.pop();lo.pop();return lo.concat(up);
}
const TIPS=[4,8,12,16,20],BASES=[2,5,9,13,17];
function fingerState(P,s){
  const f=[dist(P[4],P[5])>.6*s&&dist(P[4],P[17])>dist(P[3],P[17])*1.03];
  for(let i=1;i<5;i++)f.push(dist(P[4*i+4],P[0])>dist(P[4*i+2],P[0])*1.1);
  return f;
}
function mkHand(P,f,key){
  const s=dist(P[0],P[9])||1,raw=f.map((v,k)=>v?String(k+1):"").join("");
  return{P,s,f,raw,key,c:cen([P[0],P[5],P[9],P[13],P[17]]),n:raw.length};
}
const openIdx=H=>[0,1,2,3,4].filter(i=>H.f[i]);
const handPoints=H=>{const o=[];openIdx(H).forEach(i=>o.push(H.P[TIPS[i]],H.P[BASES[i]]));return o};
function safeHull(pts,H){const h=hull(pts);if(h.length<3){const c=cen(pts.length?pts:[H.c]);return{circle:true,x:c.x,y:c.y,r:H.s*.8}}return{pts:h}}
function regionFor(H){
  const k=H.key;if(k.length===4)return{full:true};if(k.length===5)return safeHull(H.P,H);
  if(k.length===1){const t=H.P[TIPS[parseInt(k,10)-1]];return{circle:true,x:t.x,y:t.y,r:H.s*.8}}
  return safeHull(handPoints(H),H);
}
function unionRegion(A,B,key){if(key.length===4)return{full:true};if(key.length===5)return safeHull(A.P.concat(B.P),A);return safeHull(handPoints(A).concat(handPoints(B)),A)}
const tipsOf=H=>{const t=openIdx(H).map(j=>H.P[TIPS[j]]);return t.length?t:[H.c]};
function bboxOfP(P){let x1=1e9,y1=1e9,x2=-1e9,y2=-1e9;P.forEach(p=>{x1=Math.min(x1,p.x);y1=Math.min(y1,p.y);x2=Math.max(x2,p.x);y2=Math.max(y2,p.y)});return{x:x1,y:y1,w:x2-x1,h:y2-y1}}
function heartGeo(A,B,s,dW){
  return A.key!==""&&B.key!==""&&dist(A.P[8],B.P[8])<.7*s&&dist(A.P[4],B.P[4])<.8*s&&(A.P[8].y+B.P[8].y)/2<(A.P[4].y+B.P[4].y)/2-.2*s&&dW>.9*s;
}
function pickTwo(A,B,CW){
  const a=A.key,b=B.key,s=(A.s+B.s)/2,dW=dist(A.c,B.c);
  if(heartGeo(A,B,s,dW))return"heart2";
  if(a==="12345"&&b==="12345"){
    if(dist(A.P[9],B.P[9])<.8*s&&dW<1.6*s)return"pray";
    if(dW>.6*CW)return"firework";
    if(dW>1.6*s)return"orb";
    return"";
  }
  return SPK[a+"|"+b]||"";
}
const singleTitle=k=>k===""?"Şok Halkası":COMBOS[k].n+" · "+EN[COMBOS[k].e];

// ---------- çizim bağlamı (her hedef video için Layer.draw ayarlar)
const X={ctx:null,CW:960,CH:720,V:null,flip:false};
const tmpCache={};
function getTmp(key,w,h){
  let t=tmpCache[key];if(!t){const c=document.createElement("canvas");t=tmpCache[key]={c,x:c.getContext("2d")}}
  if(t.c.width!==w||t.c.height!==h){t.c.width=w;t.c.height=h}else t.x.clearRect(0,0,w,h);
  return t;
}
function grab(t,x,y,w,h,dw,dh){const k=X.V.videoHeight/X.CH;t.x.drawImage(X.V,x*k,y*k,w*k,h*k,0,0,dw,dh)}
function pathR(R,keep){
  const c=X.ctx;if(!keep)c.beginPath();
  if(R.full)c.rect(0,0,X.CW,X.CH);
  else if(R.circle){c.moveTo(R.x+R.r,R.y);c.arc(R.x,R.y,R.r,0,6.283)}
  else{R.pts.forEach((p,i)=>i?c.lineTo(p.x,p.y):c.moveTo(p.x,p.y));c.closePath()}
}
function clipR(R,fn){const c=X.ctx;c.save();pathR(R);c.clip();fn();c.restore()}
function bbox(R){
  let x1,y1,x2,y2;const{CW,CH}=X;
  if(R.full){x1=0;y1=0;x2=CW;y2=CH}
  else if(R.circle){x1=R.x-R.r;y1=R.y-R.r;x2=R.x+R.r;y2=R.y+R.r}
  else{x1=1e9;y1=1e9;x2=-1e9;y2=-1e9;R.pts.forEach(p=>{x1=Math.min(x1,p.x);y1=Math.min(y1,p.y);x2=Math.max(x2,p.x);y2=Math.max(y2,p.y)})}
  x1=clamp(Math.floor(x1),0,CW-2);y1=clamp(Math.floor(y1),0,CH-2);x2=clamp(Math.ceil(x2),x1+2,CW);y2=clamp(Math.ceil(y2),y1+2,CH);
  return{x:x1,y:y1,w:x2-x1,h:y2-y1};
}
const fillAll=()=>X.ctx.fillRect(0,0,X.CW,X.CH);
function toGray(){const c=X.ctx;c.globalCompositeOperation="saturation";c.fillStyle="#808080";fillAll()}
function grade(op,color,alpha){const c=X.ctx;c.save();c.globalCompositeOperation=op;c.globalAlpha=alpha==null?1:alpha;c.fillStyle=color;fillAll();c.restore()}
const FILTERS={
  negative(R){clipR(R,()=>{const c=X.ctx;c.globalCompositeOperation="difference";c.fillStyle="#fff";fillAll()})},
  gray(R){clipR(R,toGray)},
  sepia(R){clipR(R,()=>{toGray();const c=X.ctx;c.globalCompositeOperation="multiply";c.fillStyle="#f0c890";fillAll()})},
  cool(R){clipR(R,()=>{const c=X.ctx;c.globalCompositeOperation="multiply";c.fillStyle="#8cb4ff";fillAll();c.globalCompositeOperation="screen";c.fillStyle="rgba(0,30,90,0.3)";fillAll()})},
  neon(R,now,p){const b=bbox(R),col=p?["#00f5ff","#39ff14"]:["#ff2bd6","#00e5ff"];
    clipR(R,()=>{const c=X.ctx,g=c.createLinearGradient(b.x,b.y,b.x+b.w,b.y+b.h);g.addColorStop(0,col[0]);g.addColorStop(1,col[1]);c.fillStyle=g;
      c.globalCompositeOperation="overlay";fillAll();fillAll();c.globalCompositeOperation="screen";c.globalAlpha=.25;fillAll()})},
  scan(R,now,p){clipR(R,()=>{const c=X.ctx;c.globalCompositeOperation="multiply";c.fillStyle=p?"#bfffbf":"#fff";fillAll();
    c.globalCompositeOperation="source-over";c.fillStyle="rgba(0,0,0,0.45)";const st=Math.max(3,5*U),off=(now/40)%st;for(let y=-st+off;y<X.CH;y+=st)c.fillRect(0,y,X.CW,st*.45)})},
  rgbsplit(R,now,p){const b=bbox(R),sh=(p||6)*U*(1+.4*Math.sin(now/120)),cr=getTmp("crop",b.w,b.h);grab(cr,b.x,b.y,b.w,b.h,b.w,b.h);
    clipR(R,()=>{const c=X.ctx;c.fillStyle="#000";c.fillRect(b.x,b.y,b.w,b.h);
      [["#ff0000",-sh],["#00ff00",0],["#0000ff",sh]].forEach(ch=>{const t2=getTmp("chan",b.w,b.h);t2.x.drawImage(cr.c,0,0);
        t2.x.globalCompositeOperation="multiply";t2.x.fillStyle=ch[0];t2.x.fillRect(0,0,b.w,b.h);t2.x.globalCompositeOperation="source-over";
        c.globalCompositeOperation="lighter";c.drawImage(t2.c,b.x+ch[1],b.y)})})},
  flipv(R){const b=bbox(R),cr=getTmp("crop",b.w,b.h);grab(cr,b.x,b.y,b.w,b.h,b.w,b.h);
    clipR(R,()=>{const c=X.ctx;c.translate(0,b.y*2+b.h);c.scale(1,-1);c.drawImage(cr.c,b.x,b.y)})},
  mosaic(R,now,p){const b=bbox(R),bs=Math.max(4,(p||14)*U),tw=Math.max(2,Math.ceil(b.w/bs)),th=Math.max(2,Math.ceil(b.h/bs)),t=getTmp("tiny",tw,th);
    grab(t,b.x,b.y,b.w,b.h,tw,th);clipR(R,()=>{const c=X.ctx;c.imageSmoothingEnabled=false;c.drawImage(t.c,0,0,tw,th,b.x,b.y,b.w,b.h)})},
  blur(R,now,p){const b=bbox(R),d=Math.max(3,(p||10)*U),tw=Math.max(2,Math.ceil(b.w/d)),th=Math.max(2,Math.ceil(b.h/d)),t=getTmp("tiny",tw,th);
    grab(t,b.x,b.y,b.w,b.h,tw,th);clipR(R,()=>{const c=X.ctx;c.imageSmoothingEnabled=true;c.imageSmoothingQuality="high";c.drawImage(t.c,0,0,tw,th,b.x,b.y,b.w,b.h)})},
  magnify(R,now,p){const z=p||1.7,b=bbox(R),cr=getTmp("crop",b.w,b.h);grab(cr,b.x,b.y,b.w,b.h,b.w,b.h);
    clipR(R,()=>X.ctx.drawImage(cr.c,0,0,b.w,b.h,b.x-b.w*(z-1)/2,b.y-b.h*(z-1)/2,b.w*z,b.h*z))},
  spot(R){const c=X.ctx;c.save();c.beginPath();c.rect(0,0,X.CW,X.CH);pathR(R,true);c.fillStyle="rgba(0,0,0,0.72)";c.fill("evenodd");c.restore()},
  thermal(R){const b=bbox(R);clipR(R,()=>{toGray();const c=X.ctx;c.globalCompositeOperation="color";const g=c.createLinearGradient(0,b.y,0,b.y+b.h);
    ["#1d4ed8","#06b6d4","#22c55e","#facc15","#ef4444"].forEach((k,i)=>g.addColorStop(i/4,k));c.fillStyle=g;fillAll()})},
  bloom(R){const b=bbox(R),tw=Math.max(2,Math.ceil(b.w/8)),th=Math.max(2,Math.ceil(b.h/8)),t=getTmp("tiny",tw,th);grab(t,b.x,b.y,b.w,b.h,tw,th);
    clipR(R,()=>{const c=X.ctx;c.imageSmoothingEnabled=true;c.imageSmoothingQuality="high";c.globalCompositeOperation="lighter";
      c.globalAlpha=.65;c.drawImage(t.c,0,0,tw,th,b.x,b.y,b.w,b.h);c.globalAlpha=.3;c.drawImage(t.c,0,0,tw,th,b.x,b.y,b.w,b.h)})},
  night(R){clipR(R,()=>{toGray();const c=X.ctx;c.globalCompositeOperation="multiply";c.fillStyle="#5cff5c";fillAll();c.globalCompositeOperation="screen";c.fillStyle="rgba(0,80,0,0.35)";fillAll()})},
  duotone(R,now,p){const b=bbox(R),col=p?["#2563eb","#22d3ee"]:["#ff2d95","#ffb300"];
    clipR(R,()=>{toGray();const c=X.ctx,g=c.createLinearGradient(b.x,b.y,b.x+b.w,b.y+b.h);g.addColorStop(0,col[0]);g.addColorStop(1,col[1]);
      c.globalCompositeOperation="multiply";c.fillStyle=g;fillAll();c.globalCompositeOperation="screen";c.fillStyle="rgba(40,0,60,0.3)";fillAll()})},
  rainbow(R,now){const b=bbox(R),off=(now/14)%b.w;
    clipR(R,()=>{const c=X.ctx,g=c.createLinearGradient(b.x+off-b.w,b.y,b.x+off+b.w,b.y+b.h*.4);for(let i=0;i<=12;i++)g.addColorStop(i/12,"hsl("+((i*60)%360)+",100%,55%)");
      c.globalCompositeOperation="color";c.globalAlpha=.8;c.fillStyle=g;fillAll();c.globalCompositeOperation="lighter";c.globalAlpha=.14;fillAll()})},
  vintage(R){FILTERS.sepia(R);const c=X.ctx;c.save();const g=c.createRadialGradient(X.CW/2,X.CH/2,X.CH*.25,X.CW/2,X.CH/2,X.CH*.75);
    g.addColorStop(0,"rgba(0,0,0,0)");g.addColorStop(1,"rgba(0,0,0,0.65)");c.fillStyle=g;fillAll();c.restore()},
  hue(R,now){clipR(R,()=>{const c=X.ctx;c.globalCompositeOperation="hue";c.fillStyle="hsl("+((now/12)%360)+",100%,50%)";fillAll()})}
};
function glow(c,x,y,r,rgb,a){const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,"rgba("+rgb+","+a+")");g.addColorStop(1,"rgba("+rgb+",0)");c.fillStyle=g;c.beginPath();c.arc(x,y,r,0,6.283);c.fill()}
function heartPath(c,cx,cy,sz){c.beginPath();c.moveTo(cx,cy+sz*.9);c.bezierCurveTo(cx-sz*1.4,cy-sz*.1,cx-sz*.6,cy-sz*1.1,cx,cy-sz*.3);c.bezierCurveTo(cx+sz*.6,cy-sz*1.1,cx+sz*1.4,cy-sz*.1,cx,cy+sz*.9);c.closePath()}
function starPath(c,cx,cy,r,rot){c.beginPath();for(let i=0;i<10;i++){const a=rot+i*Math.PI/5-Math.PI/2,rr=i%2?r*.45:r;i?c.lineTo(cx+Math.cos(a)*rr,cy+Math.sin(a)*rr):c.moveTo(cx+Math.cos(a)*rr,cy+Math.sin(a)*rr)}c.closePath()}
const ADD={d:1,f:1,s:1,l:1};
function drawParticles(L){
  const c=X.ctx;c.save();c.textAlign="center";c.textBaseline="middle";c.lineCap="round";c.lineJoin="round";
  L.parts.forEach(p=>{
    if(ADD[p.t])return;const k=p.age/p.max;c.globalAlpha=Math.max(0,k<.7?1:1-(k-.7)/.3);
    switch(p.t){
      case"r":c.strokeStyle=p.col;c.lineWidth=1.6*U;c.beginPath();c.arc(p.x,p.y,p.size,0,6.283);c.stroke();break;
      case"p":c.fillStyle=p.col;c.save();c.translate(p.x,p.y);c.rotate(p.rot);c.beginPath();c.ellipse(0,0,p.size,p.size*.5,0,0,6.283);c.fill();c.restore();break;
      case"q":c.fillStyle=p.col;c.save();c.translate(p.x,p.y);c.rotate(p.rot);c.fillRect(-p.size,-p.size*.5,p.size*2,p.size);c.restore();break;
      case"h":c.fillStyle=p.col;heartPath(c,p.x,p.y,p.size);c.fill();break;
      case"x":c.fillStyle=p.col;c.font="700 "+p.size+"px monospace";c.save();c.translate(p.x,p.y);if(X.flip)c.scale(-1,1);c.fillText(p.ch||"0",0,0);c.restore();break;
      case"m":glow(c,p.x,p.y,p.size*(1+k*1.8),p.col,.35*(1-k));break;
    }
  });
  c.globalCompositeOperation="lighter";
  L.parts.forEach(p=>{
    if(!ADD[p.t])return;const k=p.age/p.max;
    if(p.t==="f"){const col=k<.25?"255,240,170":k<.55?"255,150,40":"220,50,20";c.globalAlpha=1;c.fillStyle="rgba("+col+","+((1-k)*.55).toFixed(3)+")";c.beginPath();c.arc(p.x,p.y,Math.max(1,p.size*(1-.55*k)),0,6.283);c.fill();return}
    c.globalAlpha=Math.max(0,k<.7?1:1-(k-.7)/.3);
    if(p.t==="d"){c.fillStyle=p.col;c.beginPath();c.arc(p.x,p.y,p.size,0,6.283);c.fill()}
    else if(p.t==="s"){c.fillStyle=p.col;starPath(c,p.x,p.y,p.size,p.rot);c.fill()}
    else{c.strokeStyle=p.col;c.lineWidth=p.size;c.beginPath();c.moveTo(p.x,p.y);c.lineTo(p.x-p.vx*.05,p.y-p.vy*.05);c.stroke()}
  });
  c.globalAlpha=1;
  L.blasts.forEach(b=>{const k=b.age/b.max;glow(c,b.x,b.y,b.r*(.4+k),"255,170,60",(1-k)*.9)});
  L.rings.forEach(r=>{const k=r.age/r.max;c.globalAlpha=1-k;c.strokeStyle=r.color;c.lineWidth=7*U*(1-k)+1;c.beginPath();c.arc(r.x,r.y,r.rmax*k,0,6.283);c.stroke()});
  L.bolts.forEach(b=>{const a=1-b.age/b.max;[[b.w*3,b.color,.4],[b.w,"#ffffff",1]].forEach(st=>{c.globalAlpha=a*st[2];c.strokeStyle=st[1];c.lineWidth=st[0];
    c.beginPath();c.moveTo(b.pts[0].x,b.pts[0].y);for(let i=1;i<b.pts.length;i++)c.lineTo(b.pts[i].x,b.pts[i].y);c.stroke()})});
  c.restore();
}
function drawSweeps(L,now){
  const c=X.ctx,CW=X.CW,CH=X.CH;
  L.sweeps.forEach(sw=>{
    const p=(now-sw.t0)/1000,dur=sw.k==="reveal"?2.2:sw.k==="close"?1.4:.7;if(p>=dur)return;const q=p/dur;let g;c.save();
    if(sw.k==="x"){const x=sw.d>0?q*CW*1.4-CW*.2:CW*1.2-q*CW*1.4;g=c.createLinearGradient(x-CW*.2,0,x+CW*.2,0);
      g.addColorStop(0,"rgba(255,255,255,0)");g.addColorStop(.5,"rgba(190,230,255,0.55)");g.addColorStop(1,"rgba(255,255,255,0)");
      c.globalCompositeOperation="lighter";c.fillStyle=g;c.fillRect(x-CW*.2,0,CW*.4,CH)}
    else if(sw.k==="y"){const y=sw.d>0?q*CH*1.4-CH*.2:CH*1.2-q*CH*1.4;g=c.createLinearGradient(0,y-CH*.2,0,y+CH*.2);
      g.addColorStop(0,"rgba(255,255,255,0)");g.addColorStop(.5,"rgba(190,230,255,0.55)");g.addColorStop(1,"rgba(255,255,255,0)");
      c.globalCompositeOperation="lighter";c.fillStyle=g;c.fillRect(0,y-CH*.2,CW,CH*.4)}
    else if(sw.k==="curtain"){c.globalCompositeOperation="lighter";c.fillStyle="rgba(255,255,255,"+(.5*(1-q))+")";const w2=CW*.5*q;c.fillRect(CW/2-w2-6*U,0,6*U,CH);c.fillRect(CW/2+w2,0,6*U,CH)}
    else if(sw.k==="reveal"){const rq=Math.min(1,p/1.2),ra=p>1.2?1-(p-1.2)/1:1;c.beginPath();c.rect(0,CH*(1-rq),CW,CH*rq);c.clip();
      g=c.createLinearGradient(0,0,CW,CH);for(let k=0;k<=6;k++)g.addColorStop(k/6,"hsl("+((k*60+now/10)%360)+",100%,55%)");
      c.globalAlpha=.4*Math.max(0,ra);c.fillStyle=g;fillAll()}
    else if(sw.k==="close"){g=c.createRadialGradient(CW/2,CH/2,0,CW/2,CH/2,CH*(.9-q*.75));g.addColorStop(0,"rgba(0,0,0,0)");g.addColorStop(1,"rgba(0,0,0,0.88)");c.fillStyle=g;fillAll()}
    c.restore();
  });
}

// ---------- parmak uçlarından çıkan efektler
const mkE=(H,i,now)=>({H,i,now,tips:tipsOf(H),c:H.c,s:H.s,bb:bboxOfP(H.P)});
const tk=(L,E,name,ms)=>L.tick(name+E.i,ms,E.now);
const ER={
  sparkle(L,E){if(tk(L,E,"sparkle",60)){const t=pick(E.tips);L.emit("s",t.x,t.y,1,{speed:50,g:20,life:.9,size:7,color:"#fde68a"})}},
  comet(L,E){if(tk(L,E,"comet",18))E.tips.forEach(t=>L.emit("d",t.x,t.y,1,{speed:20,drag:2,life:.6,size:5,color:"#bae6fd"}))},
  bubbles(L,E){if(tk(L,E,"bub",90)){const t=pick(E.tips);L.emit("r",t.x,t.y,1,{angle:-1.57,spread:.6,speed:70,g:-20,life:1.8,size:rnd(8,18),color:"rgba(186,230,253,0.9)",jx:6})}},
  petals(L,E){if(tk(L,E,"pet",90)){const t=pick(E.tips);L.emit("p",t.x,t.y,1,{angle:-1.2,spread:2,speed:60,g:70,life:2.2,size:7,color:pick(["#fbcfe8","#f9a8d4","#fda4af"])})}},
  dust(L,E){if(tk(L,E,"dust",40)){const t=pick(E.tips);L.emit("d",t.x,t.y,1,{speed:30,g:-10,life:1.4,size:2.4,color:"#fcd34d",jx:8,jy:8})}},
  stars(L,E){if(tk(L,E,"stars",80))L.emit("s",E.c.x+rnd(-1.4,1.4)*E.s,E.c.y+rnd(-1.4,1.4)*E.s,1,{speed:40,life:1,size:10,color:"hsl("+((rnd(40,60))|0)+",100%,75%)"})},
  hearts(L,E){if(tk(L,E,"hearts",150)){const t=pick(E.tips);L.emit("h",t.x,t.y,1,{angle:-1.57,spread:.8,speed:130,g:-30,life:1.6,size:9,color:pick(["#fb7185","#f43f5e","#fda4af"])})}},
  rings(L,E){if(tk(L,E,"rings",350))L.addRing(E.c.x,E.c.y,E.s*2.2,"#ffffff")},
  orbit(L,E){L.imm.push(c=>{c.save();c.globalCompositeOperation="lighter";for(let k=0;k<8;k++){const a=E.now/300+k*Math.PI/4;glow(c,E.c.x+Math.cos(a)*E.s*1.2,E.c.y+Math.sin(a)*E.s*1.2,11*U,"255,255,255",.9)}c.restore()})},
  lightning(L,E){if(tk(L,E,"lg",100)){const t=pick(E.tips);L.addBolt(t.x,t.y,t.x+rnd(-1,1)*E.s*1.6,t.y-rnd(.4,2)*E.s,"#c4b5fd",3)}},
  smoke(L,E){if(tk(L,E,"smk",50)){const t=pick(E.tips);L.emit("m",t.x,t.y,1,{angle:-1.57,spread:.5,speed:45,g:-15,life:1.6,size:12,color:"160,160,170"})}},
  embers(L,E){if(tk(L,E,"emb",40)){const t=pick(E.tips);L.emit("d",t.x,t.y,1,{angle:-1.57,spread:1.4,speed:50,g:-50,life:1.8,size:2.2,color:pick(["#fb923c","#fde047","#ef4444"])})}},
  snow(L,E){if(tk(L,E,"snow",35))L.emit("d",E.c.x+rnd(-2,2)*E.s,E.c.y-2*E.s,1,{angle:1.57,spread:.5,speed:50,g:30,life:2.2,size:2.4,color:"#ffffff"})},
  rain(L,E){if(tk(L,E,"rain",30))L.emit("l",E.c.x+rnd(-2,2)*E.s,E.c.y-2*E.s,1,{angle:1.57,spread:.1,speed:500,g:600,life:.6,size:2,color:"rgba(147,197,253,0.9)"})},
  prism(L,E){if(tk(L,E,"prism",30))E.tips.forEach((t,j)=>L.emit("d",t.x,t.y,1,{speed:130,life:.8,size:3.5,color:hueNow(E.now,j*60)}))},
  aura(L,E){L.imm.push(c=>{c.save();c.globalCompositeOperation="lighter";glow(c,E.c.x,E.c.y,E.s*(1.5+.15*Math.sin(E.now/200)),hrgb((E.now/12)%360),.28);c.restore()})},
  beams(L,E){if(tk(L,E,"beam",50))E.tips.forEach(t=>L.emit("l",t.x,t.y,1,{angle:-1.57,spread:.1,speed:700,life:.3,size:3,color:"rgba(255,240,180,0.9)"}))},
  laser(L,E){if(tk(L,E,"laser",140)){const t=pick(E.tips);L.addBolt(t.x,t.y,rnd(0,L.CW),rnd(0,L.CH*.6),"#f43f5e",2)}},
  galaxy(L,E){if(tk(L,E,"gal",22)){const a=E.now/180+rnd(0,6.28),r=E.s*rnd(.3,1.2);L.emit("d",E.c.x+Math.cos(a)*r,E.c.y+Math.sin(a)*r,1,{angle:a+1.57,spread:0,speed:90,drag:1,life:1.2,size:2.6,color:"hsl("+((rnd(220,300))|0)+",90%,70%)"})}},
  matrix(L,E){if(tk(L,E,"mat",50))L.emit("x",E.c.x+rnd(-2.5,2.5)*E.s,E.c.y-2.5*E.s,1,{angle:1.57,spread:0,speed:200,life:1.6,size:16,color:"#4ade80",ch:pick("01ABCDEF".split(""))})},
  neontrail(L,E){if(tk(L,E,"nt",14))E.tips.forEach((t,j)=>L.emit("d",t.x,t.y,1,{speed:0,life:.9,size:6,color:hueNow(E.now,j*50)}))},
  ripple(L,E){if(tk(L,E,"rip",260)){const t=pick(E.tips);L.addRing(t.x,t.y,E.s*1.1,"#7dd3fc")}},
  portal(L,E){
    L.imm.push(c=>{c.save();c.globalCompositeOperation="lighter";c.strokeStyle="#a78bfa";c.lineWidth=5*U;c.setLineDash([14*U,10*U]);c.lineDashOffset=-E.now/30;
      c.beginPath();c.arc(E.c.x,E.c.y,E.s*1.5,0,6.283);c.stroke();c.strokeStyle="#f0abfc";c.lineDashOffset=E.now/25;c.beginPath();c.arc(E.c.x,E.c.y,E.s*1.75,0,6.283);c.stroke();c.restore()});
    if(tk(L,E,"portal",80)){const a=rnd(0,6.28);L.emit("s",E.c.x+Math.cos(a)*E.s*1.5,E.c.y+Math.sin(a)*E.s*1.5,1,{speed:30,life:.8,size:6,color:"#e9d5ff"})}
  },
  confetti(L,E){if(tk(L,E,"conf",45)){const t=pick(E.tips);L.emit("q",t.x,t.y,1,{angle:-1.57,spread:1.6,speed:320,g:420,life:1.5,size:6,color:randColor})}},
  glitchbars(L,E){L.imm.push(c=>{if(Math.random()>.55){c.save();c.fillStyle=pick(["rgba(255,0,80,0.35)","rgba(0,255,200,0.35)","rgba(255,255,255,0.3)"]);
    c.fillRect(E.bb.x-E.s*.3,E.bb.y+rnd(0,E.bb.h),E.bb.w+E.s*.6,rnd(3,12)*U);c.restore()}})},
  fire(L,E){if(tk(L,E,"fire",20)){E.tips.forEach(t=>L.emit("f",t.x,t.y,2,{angle:-1.57,spread:.7,speed:150,g:-180,life:.7,size:15,jx:4}));
    L.emit("f",E.c.x,E.c.y,1,{angle:-1.57,spread:.9,speed:120,g:-160,life:.8,size:18,jx:14})}},
  electric(L,E){if(tk(L,E,"el",90)){const pool=E.tips.concat([E.c]),a=pick(pool),b=pick(pool);if(a!==b)L.addBolt(a.x,a.y,b.x,b.y,"#a5f3fc",2.5)}},
  sunbeams(L,E){L.imm.push(c=>{c.save();c.globalCompositeOperation="lighter";c.strokeStyle="rgba(253,224,71,0.5)";c.lineWidth=5*U;c.lineCap="round";
    for(let k=0;k<12;k++){const a=k*Math.PI/6+E.now/1200;c.beginPath();c.moveTo(E.c.x+Math.cos(a)*E.s,E.c.y+Math.sin(a)*E.s);c.lineTo(E.c.x+Math.cos(a)*E.s*3,E.c.y+Math.sin(a)*E.s*3);c.stroke()}
    glow(c,E.c.x,E.c.y,E.s*1.2,"253,224,71",.3);c.restore()})},
  plasma(L,E){
    const cc=E.tips.length>1?cen(E.tips):E.c,r=E.s*(.5+.08*Math.sin(E.now/90));
    L.imm.push(c=>{c.save();c.globalCompositeOperation="lighter";glow(c,cc.x,cc.y,r*1.6,"56,189,248",.45);glow(c,cc.x,cc.y,r,"255,255,255",.95);c.restore()});
    if(tk(L,E,"pl",90)){const t=pick(E.tips);L.addBolt(cc.x,cc.y,t.x,t.y,"#67e8f9",2.5)}
  },
  frost(L,E){L.imm.push(c=>{c.save();c.globalCompositeOperation="lighter";glow(c,E.c.x,E.c.y,E.s*1.6,"125,211,252",.2);c.restore()});
    if(tk(L,E,"frost",40)){const t=pick(E.tips);L.emit("s",t.x,t.y,1,{speed:40,g:15,life:1.2,size:5,color:"#e0f2fe"})}},
  gold(L,E){L.imm.push(c=>{c.save();c.globalCompositeOperation="lighter";glow(c,E.c.x,E.c.y,E.s*1.5,"253,224,71",.2);c.restore()});
    if(tk(L,E,"gold",40)){const t=pick(E.tips);L.emit("d",t.x,t.y,2,{speed:60,g:-20,life:1.4,size:2.6,color:"#fde047",jx:8,jy:8});if(Math.random()<.3)L.emit("s",t.x,t.y,1,{speed:40,life:1,size:7,color:"#fff7c2"})}}
};
const FULL={full:true};

// ---------- Layer: bir kişinin (ben ya da karşı taraf) el durumu, parçacıkları ve çizimi
let ENV={snd(){},photo(){},send(){},duelReady:()=>false,targets:()=>[],on:()=>false};
class Layer{
  constructor(who){
    this.who=who;this.local=!who;this.A=4/3;this.CH=CHH;this.CW=Math.round(CHH*4/3);
    this.parts=[];this.bolts=[];this.rings=[];this.blasts=[];this.sweeps=[];this.imm=[];this.flt=[];
    this.T={hue:0,strobe:0,glitch:0,wave:0};this.flash=0;this.shake=0;
    this.tg=[];this.cur=[];this.hs=[];this.emptyAt=0;this.seen=0;this.sp="";this.lastSp="";this.title="";
    this.stab=[{raw:null,t0:0,key:null},{raw:null,t0:0,key:null}];this.mt=[null,null];this.dw=[];this.lastClap=0;this.lt={};
    this.camHold=0;this.camActive=false;this.chg=0;this.chgActive=false;this.sent=0;this.sentEmpty=true;this.drawn=false;this.cvs=[];
  }
  tick(k,ms,now){if(!this.lt[k]||now-this.lt[k]>=ms){this.lt[k]=now;return true}return false}
  fl(R,f,p){this.flt.push({R,f,p})}
  fn(run){this.flt.push({R:FULL,run})}
  emit(type,x,y,n,o){
    o=o||{};const cnt=n===1?(Math.random()<DENS?1:0):Math.max(1,Math.round(n*DENS));
    for(let i=0;i<cnt&&this.parts.length<MAXP;i++){
      const a=o.angle!=null?o.angle+(Math.random()-.5)*(o.spread==null?.8:o.spread):Math.random()*6.283,sp=(o.speed||100)*U*(.3+Math.random()*.9);
      this.parts.push({t:type,x:x+rnd(-1,1)*(o.jx||0)*U,y:y+rnd(-1,1)*(o.jy||0)*U,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,g:(o.g==null?0:o.g)*U,drag:o.drag||0,
        age:0,max:(o.life||1)*(.7+Math.random()*.6),size:(o.size||3)*U*(.7+Math.random()*.6),col:typeof o.color==="function"?o.color():(o.color||"#fff"),rot:Math.random()*6.283,vr:rnd(-4,4),ch:o.ch});
    }
  }
  addBolt(x1,y1,x2,y2,color,wd){
    const pts=[{x:x1,y:y1}],n=9,dx=x2-x1,dy=y2-y1,len=Math.hypot(dx,dy)||1,nx=-dy/len,ny=dx/len;
    for(let i=1;i<n;i++){const t=i/n,j=(Math.random()-.5)*len*.14;pts.push({x:x1+dx*t+nx*j,y:y1+dy*t+ny*j})}
    pts.push({x:x2,y:y2});if(this.bolts.length<60)this.bolts.push({pts,age:0,max:.16,color:color||"#a5f3fc",w:(wd||3)*U});
  }
  addRing(x,y,rmax,color){if(this.rings.length<40)this.rings.push({x,y,rmax,color,age:0,max:.7})}
  blast(x,y,s,fire){
    this.addRing(x,y,s*4,"#ffd27a");this.addRing(x,y,s*2.6,"#ff7a1a");this.addRing(x,y,s*1.4,"#ffffff");
    this.emit("d",x,y,90,{speed:560,g:380,life:1.1,size:3.2,color:()=>pick(["#ffd27a","#ff9a2a","#ff4d1a","#ffffff"])});
    if(fire)this.emit("f",x,y,70,{speed:380,g:-120,life:.9,size:20});
    this.blasts.push({x,y,r:s*3.2,age:0,max:.7});this.flash=Math.max(this.flash,.55);this.shake=Math.max(this.shake,.45);
  }
  setLocal(tg){this.tg=tg.slice().sort((a,b)=>a[0].x-b[0].x).map(p=>({p,key:null}));if(!tg.length){if(!this.emptyAt)this.emptyAt=performance.now()}else this.emptyAt=0}
  setRemote(h,sp){
    const now=performance.now();this.seen=now;this.sp=sp||"";
    this.tg=(Array.isArray(h)?h:[]).slice(0,2).filter(o=>o&&Array.isArray(o.p)).map(o=>{const p=[];for(let i=0;i+1<o.p.length&&p.length<21;i+=2)p.push({x:o.p[i]/1000,y:o.p[i+1]/1000});return{p,key:typeof o.k==="string"?o.k:null}}).filter(o=>o.p.length===21);
    if(!this.tg.length){if(!this.emptyAt)this.emptyAt=now}else this.emptyAt=0;
  }
  // normalleştirilmiş noktalar -> efekt uzayı (yumuşatılmış)
  build(now,dt){
    if(!this.tg.length){if(this.emptyAt&&now-this.emptyAt>250)this.cur=[]}
    else if(this.cur.length!==this.tg.length)this.cur=this.tg.map(h=>({p:h.p.map(q=>({x:q.x,y:q.y})),key:h.key}));
    else{const a=1-Math.exp(-dt*18);this.cur.forEach((hp,i)=>{const t=this.tg[i];for(let k=0;k<21;k++){hp.p[k].x+=(t.p[k].x-hp.p[k].x)*a;hp.p[k].y+=(t.p[k].y-hp.p[k].y)*a}hp.key=t.key})}
    const hs=this.cur.map(hp=>{
      const P=hp.p.map(q=>({x:q.x*this.CW,y:q.y*this.CH})),s=dist(P[0],P[9])||1;
      if(this.local)return mkHand(P,fingerState(P,s),null);
      return mkHand(P,[1,2,3,4,5].map(n=>!!hp.key&&hp.key.indexOf(String(n))>=0),hp.key);
    });
    if(this.local){
      hs.forEach((H,i)=>{const st=this.stab[i];if(H.raw!==st.raw){st.raw=H.raw;st.t0=now}if(now-st.t0>=90)st.key=st.raw;H.key=st.key});
      for(let z=hs.length;z<2;z++)this.stab[z]={raw:null,t0:0,key:null};
    }
    this.hs=hs;
  }
  // yerel el: özel hareket seçimi, hareket algılama ve karşıya gönderme
  decide(now){
    const hs=this.hs;this.detect(hs,now);
    const ready=hs.filter(H=>H.key!==null);
    this.sp=ready.length===2?pickTwo(hs[0],hs[1],this.CW):"";
    if(now-this.sent>=90){
      if(this.cur.length){
        this.sent=now;this.sentEmpty=false;
        ENV.send({t:"el",e:"f",h:this.cur.map((hp,i)=>{const p=[];hp.p.forEach(q=>p.push(Math.round(q.x*1000),Math.round(q.y*1000)));
          return{p,k:hs[i]?hs[i].key:null}}),sp:this.sp});
      }else if(!this.sentEmpty){this.sentEmpty=true;this.sent=now;ENV.send({t:"el",e:"f",h:[],sp:""})}
    }
  }
  // ---- hareket algılama
  cd(m,name,ms,now){if(m.cd[name]&&now-m.cd[name]<ms)return false;m.cd[name]=now;return true}
  posAgo(m,now,ms){for(let i=0;i<m.pos.length;i++)if(now-m.pos[i].t<=ms)return m.pos[i];return null}
  track(H,i,now){
    let m=this.mt[i];if(!m||now-m.lt>400)m=this.mt[i]={pos:[],keys:[],lt:now,cd:{},h2:false,h4:false};
    m.lt=now;m.pos.push({x:H.c.x,y:H.c.y,s:H.s,t:now});while(m.pos.length&&now-m.pos[0].t>4300)m.pos.shift();
    if(H.key!==null&&(!m.keys.length||m.keys[m.keys.length-1].k!==H.key)){m.keys.push({k:H.key,t:now});m.h2=false;m.h4=false}
    while(m.keys.length&&now-m.keys[0].t>5000)m.keys.shift();
    const s=H.s,ev=[];let p0=this.posAgo(m,now,320);
    if(p0){const dx=H.c.x-p0.x,dy=H.c.y-p0.y,dd=Math.hypot(dx,dy);
      if(dd>2.4*s&&this.cd(m,"swipe",650,now)){
        // kamera ham görüntüsünde sola giden el, ekranda (ayna görünümde) sağa gider
        if(Math.abs(dx)>Math.abs(dy)*1.4)ev.push(dx<0?"swR":"swL");else if(Math.abs(dy)>Math.abs(dx)*1.4)ev.push(dy<0?"swU":"swD");
      }}
    p0=this.posAgo(m,now,380);
    if(p0&&p0.s>0){const ratio=H.s/p0.s;if(ratio>1.4&&this.cd(m,"pp",800,now))ev.push("push");else if(ratio<.7&&this.cd(m,"pp",800,now))ev.push("pull")}
    const rec=m.pos.filter(p=>now-p.t<=1000);
    if(rec.length>12){
      const cc=cen(rec);let tot=0,rad=0,pa=Math.atan2(rec[0].y-cc.y,rec[0].x-cc.x);
      rec.forEach(p=>{const a=Math.atan2(p.y-cc.y,p.x-cc.x);let da=a-pa;while(da>Math.PI)da-=6.283;while(da<-Math.PI)da+=6.283;tot+=da;pa=a;rad+=dist(p,cc)});
      if(Math.abs(tot)>5.2&&rad/rec.length>.5*s&&this.cd(m,"circle",1200,now))ev.push("circle");
      let rev=0,dir=0,minx=1e9,maxx=-1e9,lx=rec[0].x;
      rec.forEach(p=>{minx=Math.min(minx,p.x);maxx=Math.max(maxx,p.x);const dxx=p.x-lx;if(Math.abs(dxx)>.12*s){const sd=dxx>0?1:-1;if(dir&&sd!==dir)rev++;dir=sd;lx=p.x}});
      if(rev>=4&&(maxx-minx)>.5*s&&this.cd(m,"wv",1500,now))ev.push(H.key==="12345"?"wave":"shake");
    }
    const n=m.keys.length;
    if(n>=2){const a=m.keys[n-2],b=m.keys[n-1];
      if(a.k===""&&b.k==="12345"&&b.t-a.t<700&&now-b.t<100&&this.cd(m,"bi",900,now))ev.push("burst");
      if(a.k==="12345"&&b.k===""&&b.t-a.t<700&&now-b.t<100&&this.cd(m,"bi",900,now))ev.push("implode");}
    if(m.keys.filter(k=>now-k.t<=1500).length>=7&&this.cd(m,"strobe",3000,now))ev.push("strobe");
    const sq=m.keys.filter(k=>now-k.t<=4500),sub=seq=>{let j=0;for(let i=0;i<sq.length&&j<seq.length;i++)if(sq[i].k===seq[j])j++;return j===seq.length};
    if(sq.length&&now-sq[sq.length-1].t<250){
      if(sub(["1","12","123","1234","12345"])&&this.cd(m,"cnt",3000,now))ev.push("countup");
      if(sub(["12345","1234","123","12","1"])&&this.cd(m,"cnt",3000,now))ev.push("countdown");
    }
    if(H.key){const lastT=m.keys.length?m.keys[m.keys.length-1].t:now,held=now-lastT,pOld=this.posAgo(m,now,1900),still=pOld&&dist(pOld,H.c)<.35*s;
      if(held>2000&&still&&!m.h2){m.h2=true;ev.push("hold2")}if(held>4000&&still&&!m.h4){m.h4=true;ev.push("hold4")}}
    return ev;
  }
  detect(hs,now){
    hs.forEach((H,i)=>{if(H.key===null)return;this.track(H,i,now).forEach(n=>{if(n==="implode"&&ENV.duelReady())return;this.fireLocal(n,H.c,H.s,now)})});
    if(hs.length===2&&hs[0].key!==null&&hs[1].key!==null){
      const A=hs[0],B=hs[1],s=(A.s+B.s)/2,dW=dist(A.c,B.c),cm=mid(A.c,B.c);
      this.dw.push({d:dW,t:now});while(this.dw.length&&now-this.dw[0].t>500)this.dw.shift();
      let maxD=0,minD=1e9;this.dw.forEach(x=>{maxD=Math.max(maxD,x.d);minD=Math.min(minD,x.d)});
      const openish=A.n>=4&&B.n>=4;
      if(openish&&dW<1.7*s&&maxD>3.2*s&&this.tick("clap",600,now)){this.fireLocal(now-this.lastClap<1000?"dclap":"clap",cm,s,now);this.lastClap=now}
      else if(openish&&dW>4*s&&minD<1.5*s&&this.tick("spread",900,now))this.fireLocal("spread",cm,s,now);
    }else this.dw=[];
  }
  fireLocal(n,c,s,now){
    this.fire(n,c,s,now);
    ENV.send({t:"el",e:"m",n,x:+(c.x/this.CW).toFixed(3),y:+(c.y/this.CH).toFixed(3),s:+(s/this.CH).toFixed(3)});
  }
  fire(n,c,s,now){
    const M=MOT[n];if(!M)return;if(M.snd)ENV.snd(M.snd);const mx=Math.max(this.CW,this.CH),T=this.T,each=(k,f)=>{for(let i=0;i<k;i++)f(i)};
    switch(n){
      case"swR":case"swL":{const d=n==="swR"?1:-1;this.sweeps.push({k:"x",d:-d,t0:now}); // ham görüntüde sağ el sola gider
        each(26,i=>this.emit("l",c.x,c.y+rnd(-2,2)*s,1,{angle:d>0?Math.PI:0,spread:.06,speed:rnd(900,1800),life:.5,size:rnd(2,4),color:hueNow(now,i*14)}));break}
      case"swU":case"swD":{const d=n==="swU"?-1:1;this.sweeps.push({k:"y",d,t0:now});
        each(26,i=>this.emit("l",c.x+rnd(-2,2)*s,c.y,1,{angle:d>0?1.57:-1.57,spread:.06,speed:rnd(900,1800),life:.5,size:rnd(2,4),color:hueNow(now,i*14)}));
        if(n==="swD"){this.shake=Math.max(this.shake,.3);this.addRing(c.x,c.y,s*3,"#fff")}break}
      case"circle":T.hue=now+1600;this.addRing(c.x,c.y,s*3,"#c4b5fd");
        each(40,i=>{const a=i/40*6.283;this.emit("d",c.x+Math.cos(a)*s*1.2,c.y+Math.sin(a)*s*1.2,1,{angle:a+1.8,spread:0,speed:260,drag:1.2,life:1.2,size:3.5,color:hueNow(now,i*9)})});break;
      case"wave":T.wave=now+1400;break;
      case"shake":T.glitch=now+700;this.shake=Math.max(this.shake,.4);break;
      case"push":this.addRing(c.x,c.y,mx*.9,"#fff");this.addRing(c.x,c.y,mx*.6,"#93c5fd");this.shake=Math.max(this.shake,.35);
        each(30,()=>this.emit("l",c.x,c.y,1,{speed:1000,life:.4,size:3,color:"#e0f2fe"}));break;
      case"pull":each(40,()=>{const a=rnd(0,6.283),R=s*5;this.emit("d",c.x+Math.cos(a)*R,c.y+Math.sin(a)*R,1,{angle:a+Math.PI,spread:0,speed:R/.5,life:.5,size:3,color:"#bae6fd"})});break;
      case"burst":this.blast(c.x,c.y,s,true);break;
      case"implode":each(50,()=>{const a=rnd(0,6.283),R=s*4;this.emit("d",c.x+Math.cos(a)*R,c.y+Math.sin(a)*R,1,{angle:a+Math.PI,spread:0,speed:R/.4,life:.4,size:3,color:"#fde68a"})});this.flash=Math.max(this.flash,.25);break;
      case"strobe":T.strobe=now+1400;break;
      case"countup":this.sweeps.push({k:"reveal",t0:now});break;
      case"countdown":this.sweeps.push({k:"close",t0:now});break;
      case"hold2":this.addRing(c.x,c.y,s*2.5,"#fde68a");this.addRing(c.x,c.y,s*1.6,"#fff");this.emit("d",c.x,c.y,30,{speed:220,life:1,size:3,color:"#fde68a"});break;
      case"hold4":this.addRing(c.x,c.y,s*5,"#fff");this.addRing(c.x,c.y,s*3.5,"#fde68a");this.addRing(c.x,c.y,s*2,"#fb923c");
        this.emit("d",c.x,c.y,60,{speed:420,g:100,life:1.2,size:3,color:randColor});this.flash=Math.max(this.flash,.6);this.shake=Math.max(this.shake,.3);break;
      case"clap":this.addRing(c.x,c.y,s*3,"#fff");this.shake=Math.max(this.shake,.3);this.emit("d",c.x,c.y,30,{speed:380,g:200,life:.9,size:3,color:"#fde68a"});break;
      case"dclap":this.addRing(c.x,c.y,s*4,"#fff");this.addRing(c.x,c.y,s*2.4,"#fde68a");this.shake=Math.max(this.shake,.4);this.flash=Math.max(this.flash,.3);
        each(60,()=>this.emit("q",c.x,c.y,1,{angle:-1.57,spread:3,speed:420,g:500,life:1.8,size:6,color:randColor}));break;
      case"spread":this.sweeps.push({k:"curtain",t0:now});this.emit("d",c.x,c.y,40,{speed:500,life:.8,size:3,color:"#fff"});break;
    }
  }
  // ---- iki el özel animasyonları
  special(id,A,B,now){
    const s=(A.s+B.s)/2,cm=mid(A.c,B.c),dW=dist(A.c,B.c),CW=this.CW,CH=this.CH,each=(k,f)=>{for(let i=0;i<k;i++)f(i)};
    const lg=(c,fn)=>{c.save();c.globalCompositeOperation="lighter";fn(c);c.restore()};
    switch(id){
      case"blast":{const one=A.key==="2"?A:B,two=one===A?B:A,tips=[one.P[8],two.P[8],two.P[12]],mp=mid(one.P[8],mid(two.P[8],two.P[12]));
        this.imm.push(c=>lg(c,()=>glow(c,mp.x,mp.y,s*(.6+.1*Math.sin(now/70)),"255,150,40",.55)));
        if(this.tick("blastf",24,now))tips.forEach(t=>this.emit("f",t.x,t.y,2,{angle:-1.57,spread:.7,speed:150,g:-180,life:.7,size:15,jx:4}));
        if(this.tick("blastx",1400,now)){this.blast(mp.x,mp.y,s,true);ENV.snd("boom")}break}
      case"bridge":this.imm.push(c=>lg(c,()=>{glow(c,A.P[8].x,A.P[8].y,26*U,"196,181,253",.8);glow(c,B.P[8].x,B.P[8].y,26*U,"196,181,253",.8)}));
        if(this.tick("bridge",40,now))this.addBolt(A.P[8].x,A.P[8].y,B.P[8].x,B.P[8].y,"#c4b5fd",3);break;
      case"camera":{this.camActive=true;if(!this.camHold)this.camHold=now;
        const pts=[A.P[4],A.P[8],B.P[4],B.P[8]],xs=pts.map(p=>p.x),ys=pts.map(p=>p.y),x1=Math.min(...xs),x2=Math.max(...xs),y1=Math.min(...ys),y2=Math.max(...ys);
        const L=Math.min(x2-x1,y2-y1)*.25+10,prog=clamp((now-this.camHold)/1200,0,1);
        this.imm.push(c=>{c.save();c.strokeStyle="#fff";c.lineWidth=4*U;c.lineCap="round";
          [[x1,y1,1,1],[x2,y1,-1,1],[x1,y2,1,-1],[x2,y2,-1,-1]].forEach(k=>{c.beginPath();c.moveTo(k[0]+k[2]*L,k[1]);c.lineTo(k[0],k[1]);c.lineTo(k[0],k[1]+k[3]*L);c.stroke()});
          c.fillStyle="rgba(255,255,255,0.9)";c.fillRect(x1,y2+10*U,(x2-x1)*prog,4*U);c.restore()});
        if(prog>=1&&this.tick("shot",3000,now)){if(this.local){ENV.photo();this.flash=Math.max(this.flash,.7)}this.camHold=now+600}break}
      case"bam":
        if(dW<2.4*s){if(this.tick("bam",900,now)){this.addRing(cm.x,cm.y,s*4,"#fff");this.addRing(cm.x,cm.y,s*2.5,"#93c5fd");
          this.emit("d",cm.x,cm.y,40,{speed:460,g:300,life:1,size:3,color:randColor});this.flash=Math.max(this.flash,.3);this.shake=Math.max(this.shake,.3)}}
        else if(this.tick("bamc",350,now)){this.emit("d",A.c.x,A.c.y,4,{speed:120,size:3,color:"#93c5fd"});this.emit("d",B.c.x,B.c.y,4,{speed:120,size:3,color:"#93c5fd"})}break;
      case"confetti2":if(this.tick("cf2",40,now))each(3,()=>this.emit("q",rnd(0,CW),-10,1,{angle:1.57,spread:.8,speed:160,g:220,life:4,size:6,color:randColor}));break;
      case"zap":if(this.tick("zap",120,now))[A,B].forEach(H=>[8,20].forEach(j=>this.addBolt(H.P[j].x,H.P[j].y,H.P[j].x+rnd(-1,1)*H.s,H.P[j].y-H.s*rnd(1,2.5),"#fde047",3)));break;
      case"orb":{const r=clamp(dW*.2,20*U,140*U)*(1+.08*Math.sin(now/80));
        this.imm.push(c=>lg(c,()=>{glow(c,cm.x,cm.y,r*2,"56,189,248",.4);glow(c,cm.x,cm.y,r,"255,255,255",.95)}));
        if(this.tick("orb",60,now)){this.addBolt(A.P[9].x,A.P[9].y,cm.x,cm.y,"#67e8f9",3);this.addBolt(B.P[9].x,B.P[9].y,cm.x,cm.y,"#67e8f9",3);this.emit("d",cm.x,cm.y,3,{speed:160,size:2.5,color:"#a5f3fc"})}break}
      case"firework":if(this.tick("fw",380,now))this.emit("d",rnd(.15*CW,.85*CW),rnd(.1*CH,.5*CH),40,{speed:330,g:220,life:1.4,size:3.2,color:randColor});break;
      case"pray":this.imm.push(c=>lg(c,()=>glow(c,cm.x,cm.y,s*2,"253,224,71",.4)));
        if(this.tick("pray",60,now))this.emit("d",cm.x,cm.y,2,{angle:-1.57,spread:1.4,speed:120,g:-40,life:1.6,size:2.6,color:"#fde68a",jx:20});
        if(this.tick("prayr",700,now))this.addRing(cm.x,cm.y,s*3,"#fde68a");break;
      case"heart2":{const hc=mid(mid(A.P[8],B.P[8]),mid(A.P[4],B.P[4])),hs=Math.max(dW*.45,40*U),beat=1+.06*Math.sin(now/110);
        this.imm.push(c=>{lg(c,()=>glow(c,hc.x,hc.y,hs*1.8,"244,63,94",.35));c.save();const g=c.createLinearGradient(hc.x,hc.y-hs,hc.x,hc.y+hs);
          g.addColorStop(0,"rgba(251,113,133,0.92)");g.addColorStop(1,"rgba(225,29,72,0.92)");c.fillStyle=g;heartPath(c,hc.x,hc.y,hs*beat);c.fill();c.restore()});
        if(this.tick("heart2",120,now))this.emit("h",hc.x,hc.y,2,{speed:220,g:-30,life:1.4,size:12,color:pick(["#fb7185","#f43f5e","#fda4af"])});break}
      case"charge":{this.chgActive=true;const op=A.key==="12345"?A:B;if(!this.chg)this.chg=now;
        const pr=clamp((now-this.chg)/2000,0,1),rr=op.s*(.15+1.05*pr);
        this.imm.push(c=>lg(c,()=>{glow(c,op.c.x,op.c.y,rr*1.8,"56,189,248",.4);glow(c,op.c.x,op.c.y,rr,"255,255,255",.95)}));
        if(this.tick("charge",30,now)){const an=rnd(0,6.28);this.emit("d",op.c.x+Math.cos(an)*rr*2.2,op.c.y+Math.sin(an)*rr*2.2,1,{angle:an+Math.PI,speed:260,life:.35,size:3,color:"#bae6fd"})}
        if(pr>=1&&this.tick("chargeF",2200,now)){this.blast(op.c.x,op.c.y,op.s,false);this.chg=now;ENV.snd("boom")}break}
      case"inferno":this.fn(()=>grade("multiply","#ff9a60",.8));
        this.imm.push(c=>lg(c,()=>{const g=c.createLinearGradient(0,X.CH,0,X.CH*.35);g.addColorStop(0,"rgba(255,90,20,0.6)");g.addColorStop(1,"rgba(255,90,20,0)");c.fillStyle=g;fillAll()}));
        if(this.tick("inf",14,now))each(5,()=>this.emit("f",rnd(0,CW),CH+8,1,{angle:-1.57,spread:.35,speed:rnd(260,420),g:-140,life:1.3,size:26}));
        this.shake=Math.max(this.shake,.1);break;
      case"blizzard":this.fn(()=>grade("multiply","#a8c8ff",.85));
        if(this.tick("bliz",25,now))each(4,()=>this.emit("d",rnd(0,CW),-10,1,{angle:1.4,spread:.6,speed:110,g:35,life:6,size:2.6,color:"#fff"}));break;
      case"storm":this.fn(()=>grade("multiply","#8a8fa3",.85));
        if(this.tick("storm",260,now)){const bx=rnd(.1*CW,.9*CW);this.addBolt(bx,0,bx+rnd(-90,90),rnd(.5,.9)*CH,"#c4b5fd",4);this.flash=Math.max(this.flash,.3);ENV.snd("zap")}break;
      case"matrixrain":this.fn(()=>grade("multiply","#40ff70",.85));
        if(this.tick("mrain",40,now))each(3,()=>this.emit("x",rnd(0,CW),-10,1,{angle:1.57,spread:0,speed:240,life:3,size:18,color:"#4ade80",ch:pick("01ABCDEF".split(""))}));break;
      case"disco":this.fl(FULL,"hue");
        if(this.tick("disco",100,now))each(3,()=>this.emit("l",rnd(0,CW),CH,1,{angle:-1.57,spread:.5,speed:800,life:.5,size:4,color:hueNow(now,rnd(0,360))}));break;
      case"galaxy2":this.fn(()=>grade("multiply","#4a5aa8",.8));
        this.imm.push(c=>lg(c,()=>glow(c,X.CW/2,X.CH/2,Math.min(X.CW,X.CH)*.3,"167,139,250",.35)));
        if(this.tick("gx",18,now)){const ga=now/160+rnd(0,6.28),gr=rnd(.05,.45)*Math.min(CW,CH);this.emit("d",CW/2+Math.cos(ga)*gr,CH/2+Math.sin(ga)*gr,1,{angle:ga+1.57,spread:0,speed:130,drag:.8,life:1.8,size:2.5,color:"hsl("+((rnd(220,300))|0)+",90%,70%)"})}break;
      case"sakura":this.fn(()=>grade("screen","rgba(255,190,220,0.25)"));
        if(this.tick("sak",40,now))this.emit("p",rnd(0,CW),-10,1,{angle:1.57,spread:.9,speed:60,g:40,life:6,size:8,color:pick(["#fbcfe8","#f9a8d4","#fff1f2"])});break;
      case"bubbles2":if(this.tick("bub2",60,now))this.emit("r",rnd(0,CW),CH+10,1,{angle:-1.57,spread:.4,speed:90,g:-10,life:6,size:rnd(10,26),color:"rgba(186,230,253,0.9)"});break;
      case"aurora":this.imm.push(c=>{c.save();c.globalCompositeOperation="lighter";c.lineCap="round";
        for(let kk=0;kk<3;kk++)[36,20,8].forEach((lw,li)=>{c.strokeStyle="hsla("+((120+kk*60+now/30)%360)+",90%,60%,"+(.1+li*.05)+")";c.lineWidth=lw*U;c.beginPath();
          for(let x=0;x<=X.CW;x+=12){const y=X.CH*(.18+.07*kk)+Math.sin(x/90+now/700+kk)*30*U;x?c.lineTo(x,y):c.moveTo(x,y)}c.stroke()});c.restore()});break;
      case"rainfall":this.fn(()=>grade("multiply","#9db8d9",.85));
        if(this.tick("rainf",20,now))each(5,()=>this.emit("l",rnd(0,CW),-10,1,{angle:1.45,spread:.1,speed:700,g:500,life:1,size:2,color:"rgba(190,220,255,0.9)"}));break;
      case"hearts2":if(this.tick("h2",100,now))this.emit("h",rnd(0,CW),CH+10,1,{angle:-1.57,spread:.4,speed:140,g:-20,life:5,size:rnd(10,22),color:pick(["#fb7185","#f43f5e","#fda4af","#e11d48"])});break;
      case"stars2":this.fn(()=>grade("multiply","#8fa0d8",.6));
        if(this.tick("st2",50,now))this.emit("s",rnd(0,CW),rnd(0,CH),1,{speed:5,life:2,size:rnd(5,12),color:"#fff7c2"});break;
      case"sunrise":this.imm.push(c=>{const W=X.CW,H=X.CH;c.save();c.globalCompositeOperation="screen";const g=c.createRadialGradient(W/2,H*.1,0,W/2,H*.1,H*.9);
        g.addColorStop(0,"rgba(255,200,90,0.6)");g.addColorStop(1,"rgba(255,200,90,0)");c.fillStyle=g;fillAll();
        c.globalCompositeOperation="lighter";c.strokeStyle="rgba(255,230,150,0.2)";c.lineWidth=24*U;
        for(let kk=0;kk<14;kk++){const a=Math.PI*.1+kk*Math.PI*.8/13+Math.sin(now/2000)*.05;c.beginPath();c.moveTo(W/2,H*.1);c.lineTo(W/2+Math.cos(a)*H,H*.1+Math.sin(a)*H);c.stroke()}c.restore()});break;
    }
  }
  // ---- kare: efektleri üret, fiziği ilerlet, çiz
  run(now){
    this.imm=[];this.flt=[];this.camActive=false;this.chgActive=false;
    const hs=this.hs,ready=hs.filter(H=>H.key!==null),T=this.T;let title="";
    if(ready.length===2){
      const A=hs[0],B=hs[1],sp=this.sp;
      if(sp&&SPN[sp]){this.special(sp,A,B,now);title=SPN[sp].n;if(sp!==this.lastSp&&this.local)ENV.snd(SPN[sp].snd)}
      else{
        const names=[];
        if(A.key!==""){const cb=COMBOS[A.key];this.fl(unionRegion(A,B,A.key),cb.f,cb.p);names.push(cb.n)}
        if(B.key!==""){const em=COMBOS[B.key].e;ER[em](this,mkE(A,0,now));ER[em](this,mkE(B,1,now));names.push(EN[em])}
        title=names.join(" · ");
      }
      this.lastSp=sp;
    }else{
      this.lastSp="";
      hs.forEach((H,i)=>{
        if(H.key===null)return;
        if(H.key===""){if(this.tick("fist"+i,600,now))this.addRing(H.c.x,H.c.y,H.s*2,"#fff");if(!title)title="Şok Halkası";return}
        const cb=COMBOS[H.key];if(!cb)return;this.fl(regionFor(H),cb.f,cb.p);ER[cb.e](this,mkE(H,i,now));if(!title)title=singleTitle(H.key);
      });
    }
    if(!this.camActive)this.camHold=0;if(!this.chgActive)this.chg=0;
    if(now<T.hue)this.fl(FULL,"hue");
    if(now<T.glitch)this.fl(FULL,"rgbsplit",14);
    if(now<T.strobe)this.fl(FULL,((now/90)|0)%2?"negative":"hue");
    if(now<T.wave)this.imm.push(c=>{c.save();c.globalCompositeOperation="lighter";c.lineWidth=6*U;c.lineCap="round";
      for(let k=0;k<3;k++){c.strokeStyle="hsla("+((now/8+k*100)%360)+",100%,60%,0.6)";c.beginPath();
        for(let x=0;x<=X.CW;x+=10){const y=X.CH*(.35+.15*k)+Math.sin(x/50+now/120+k*2)*40*U;x?c.lineTo(x,y):c.moveTo(x,y)}c.stroke()}c.restore()});
    this.title=title;
  }
  step(dt,now){
    const ps=this.parts;
    for(let i=ps.length-1;i>=0;i--){const p=ps[i];p.age+=dt;if(p.age>=p.max){ps.splice(i,1);continue}
      if(p.drag){const d=Math.max(0,1-p.drag*dt);p.vx*=d;p.vy*=d}p.vy+=p.g*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.rot+=p.vr*dt}
    [this.bolts,this.rings,this.blasts].forEach(a=>{for(let i=a.length-1;i>=0;i--){a[i].age+=dt;if(a[i].age>=a[i].max)a.splice(i,1)}});
    for(let i=this.sweeps.length-1;i>=0;i--){const sw=this.sweeps[i];if((now-sw.t0)/1000>=(sw.k==="reveal"?2.2:sw.k==="close"?1.4:.7))this.sweeps.splice(i,1)}
    if(this.flash>0)this.flash-=dt*2.2;if(this.shake>0)this.shake-=dt*1.8;
  }
  busy(now){
    const T=this.T;
    return this.hs.length>0||this.parts.length>0||this.bolts.length>0||this.rings.length>0||this.blasts.length>0||this.sweeps.length>0||this.flash>0||this.shake>0||now<Math.max(T.hue,T.glitch,T.strobe,T.wave);
  }
  // video üstüne oturan çizim katmanı ve efekt uzayından ekrana dönüşüm
  prep(v){
    let cv=v._elc;
    if(!cv){cv=v._elc=document.createElement("canvas");cv.className="elc";cv.style.cssText="position:absolute;pointer-events:none;z-index:7";v.parentNode.appendChild(cv)}
    const W=v.clientWidth,H=v.clientHeight,vw=v.videoWidth,vh=v.videoHeight,d=Math.min(window.devicePixelRatio||1,MOBILE?1:1.5);
    if(!W||!H||!vw||!vh)return null;
    const bw=Math.round(W*d),bh=Math.round(H*d);
    if(cv.width!==bw||cv.height!==bh){cv.width=bw;cv.height=bh}
    const st=cv.style;st.display="";st.left=v.offsetLeft+"px";st.top=v.offsetTop+"px";st.width=W+"px";st.height=H+"px";
    st.scale=v.style.scale||"";st.translate=v.style.translate||"";st.transition=v.style.transition||"";
    const k=Math.max(W/vw,H/vh),f=(vh/this.CH)*k*d,ox=(W/2-vw*k/2)*d,oy=(H/2-vh*k/2)*d,flip=(v.style.transform||"").indexOf("-1")>=0;
    return{v,cv,x:cv.getContext("2d"),a:flip?-f:f,d:f,e:flip?bw-ox:ox,g:oy,flip,bw,bh,dpr:d};
  }
  draw(t,now){
    const c=t.x;X.ctx=c;X.CW=this.CW;X.CH=this.CH;X.V=t.v;X.flip=t.flip;
    c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,t.bw,t.bh);
    const sx=this.shake>0?rnd(-1,1)*this.shake*14*t.dpr:0,sy=this.shake>0?rnd(-1,1)*this.shake*14*t.dpr:0;
    c.setTransform(t.a,0,0,t.d,t.e+sx,t.g+sy);
    let full=false;
    const base=R=>{if(full)return;if(R.full){full=true;c.drawImage(t.v,0,0,X.CW,X.CH)}else clipR(R,()=>c.drawImage(t.v,0,0,X.CW,X.CH))};
    this.flt.forEach(e=>{if(e.f!=="spot")base(e.R);if(e.f)FILTERS[e.f](e.R,now,e.p);else e.run()});
    c.globalCompositeOperation="source-over";c.globalAlpha=1;
    this.imm.forEach(fn=>fn(c));
    drawParticles(this);drawSweeps(this,now);
    if(this.flash>0){c.setTransform(1,0,0,1,0,0);c.fillStyle="rgba(255,255,255,"+Math.min(1,this.flash)+")";c.fillRect(0,0,t.bw,t.bh)}
  }
  clear(){this.cvs.forEach(t=>{try{t.x.setTransform(1,0,0,1,0,0);t.x.clearRect(0,0,t.bw,t.bh)}catch(e){}});this.cvs=[]}
  reset(){
    this.clear();this.parts=[];this.bolts=[];this.rings=[];this.blasts=[];this.sweeps=[];this.imm=[];this.flt=[];this.tg=[];this.cur=[];this.hs=[];this.sp="";this.title="";
    this.T={hue:0,strobe:0,glitch:0,wave:0};this.flash=0;this.shake=0;this.mt=[null,null];this.dw=[];this.sentEmpty=true;this.drawn=false;
  }
  frame(now,dt){
    const vs=ENV.targets(this);
    if(vs.length)this.A=clamp(vs[0].videoWidth/vs[0].videoHeight,.4,3);
    this.CH=CHH;this.CW=Math.round(CHH*this.A);
    if(!this.local&&this.tg.length&&now-this.seen>700){this.tg=[];this.emptyAt=now}
    if(this.local&&!ENV.on()&&this.tg.length)this.tg=[];
    this.build(now,dt);
    if(this.local){if(ENV.on())this.decide(now);else this.sp=""}
    this.run(now);this.step(dt,now);
    const busy=this.busy(now);
    if(busy&&vs.length){const ts=vs.map(v=>this.prep(v)).filter(Boolean);ts.forEach(t=>this.draw(t,now));this.cvs=ts;this.drawn=true}
    else if(this.drawn){this.clear();this.drawn=false}
    return busy||this.drawn;
  }
}

// Yarım kalp: tek elde baş ve işaret parmağı uçları birleşir; iki taraf aynı anda yapınca ekranın ortasında birleşir
const HALF={touch:.34,hold:380,live:700};
function halfPose(h,A){
  const d=(a,b)=>Math.hypot((h[a].x-h[b].x)*A,h[a].y-h[b].y),s=d(0,9)||1;
  return[12,16,20].every(i=>d(i,0)<d(i-2,0))&&d(4,8)<HALF.touch*s&&d(8,0)>=d(6,0)*.9&&d(8,0)<d(5,0)*1.25&&d(4,0)>d(2,0)*1.1;
}

export function init({getCall,send}){
  const root=document.getElementById("call");
  const el=(tag,cls,html="",to=root)=>{const e=document.createElement(tag);e.className=cls;e.innerHTML=html;to.appendChild(e);return e};
  el("style","",`
.elb{font-weight:700;font-size:12px}.elb.act{background:#ffd23f!important;color:#231a00!important}
.elfx{position:absolute;inset:0;z-index:15;pointer-events:none;display:flex;flex-direction:column;align-items:center;justify-content:center;color:#fff;text-align:center;text-shadow:0 2px 12px #000}
.elfx.slow{box-shadow:inset 0 0 40px 6px rgba(150,110,255,.55)}
.elfx b{font-size:clamp(34px,9vw,72px);animation:elpop .9s cubic-bezier(.2,1.6,.4,1)}.elfx span{font-size:18px}
@keyframes elpop{from{transform:scale(.3);opacity:0}}
.elh{position:absolute;inset:0;z-index:18;background:rgba(14,10,30,.96);color:#fff;overflow:auto;padding:calc(env(safe-area-inset-top,0px) + 20px) 20px 30px}
.elh div{max-width:420px;margin:auto}.elh p{display:flex;gap:14px;align-items:center;font-size:15px}.elh i{font-style:normal;font-size:30px;width:52px;flex:none}
.elh h3{margin:20px 0 6px;font-size:14px;color:#ffd23f;letter-spacing:.04em}.elh p.s{font-size:13px;gap:10px;margin:5px 0;align-items:flex-start}.elh p.s b{width:76px;flex:none;color:#ffd23f}
.elh button,.elq{border:0;border-radius:14px;background:#ffd23f;color:#231a00;font-weight:700}.elh button{width:100%;padding:13px;font-size:16px;margin-top:14px}
.elq{position:absolute;z-index:16;right:14px;bottom:calc(env(safe-area-inset-bottom,0px) + 150px);width:40px;height:40px}
.elt{position:absolute;z-index:16;left:50%;bottom:calc(env(safe-area-inset-bottom,0px) + 150px);transform:translateX(-50%);max-width:70%;padding:6px 12px;border-radius:14px;background:rgba(14,10,30,.62);color:#fff;font-size:13px;font-weight:700;text-align:center;pointer-events:none}
.elhh{position:absolute;left:0;right:0;top:46%;z-index:14;transform:translateY(-50%);display:flex;flex-direction:column;align-items:center;gap:10px;pointer-events:none;color:#fff;text-shadow:0 2px 10px #000;transition:opacity .5s}
.elhh.out{opacity:0}.elhh .hh{display:flex;align-items:center;justify-content:center;gap:26vmin;transition:gap .8s cubic-bezier(.2,1.4,.3,1)}
.elhh svg{height:34vmin;width:auto;overflow:visible;filter:drop-shadow(0 0 14px rgba(244,63,94,.75));opacity:.2;transition:opacity .35s}
.elhh.m .hl,.elhh.b .hl,.elhh.t .hr,.elhh.b .hr{opacity:1}
.elhh.b .hh{gap:0;animation:elhb .75s ease-in-out .8s infinite}@keyframes elhb{50%{transform:scale(1.08)}}
.elhh p{margin:0;font-size:15px;font-weight:700;text-align:center;padding:0 24px}
.elhh i{position:absolute;left:50%;top:50%;font-style:normal;font-size:26px;animation:elhf 1.8s ease-out forwards}
@keyframes elhf{from{transform:translate(-50%,-50%) scale(.4);opacity:1}to{transform:translate(calc(-50% + var(--dx)),calc(-50% - 36vmin)) scale(1.2);opacity:0}}`,document.head);
  const bar=root.querySelector(".cbar");
  const btn=el("button","cb elb","ElAni",bar);btn.type="button";bar.insertBefore(btn,bar.lastElementChild);
  const fx=el("div","elfx"),q=el("button","elq","?");q.hidden=true;
  const chip=el("div","elt");chip.hidden=true;
  const HEART="M50 86C12 58 2 38 2 24C2 10 12 2 26 2C38 2 46 8 50 17C54 8 62 2 74 2C88 2 98 10 98 24C98 38 88 58 50 86Z";
  const svgH=(vb,id)=>`<svg viewBox="${vb}" class="${id}"><defs><linearGradient id="elg${id}" x1="0" y1="0" x2="0" y2="90" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fb7185"/><stop offset="1" stop-color="#e11d48"/></linearGradient></defs><path d="${HEART}" fill="url(#elg${id})"/></svg>`;
  const hh=el("div","elhh out",`<div class="hh">${svgH("0 0 50 90","hl")}${svgH("50 0 50 90","hr")}</div><p></p>`);hh.hidden=true;
  const hhP=hh.querySelector("p"),hhRow=hh.querySelector(".hh");
  const row=(a,b)=>`<p class="s"><b>${a}</b><span>${b}</span></p>`,dsp=k=>k.split("").join("-");
  const help=el("div","elh",`<div><h2>ElAni nasıl kullanılır?</h2>
<p><i>✋✊</i>Açık elini göster, sonra yumruk yap: zaman yavaşlar ve taş kağıt makas başlar. Sayım bitince elini tut.</p>
<p><i>🤏</i>Orta, yüzük ve serçe parmağın kapalıyken baş ve işaret parmağını aç: parmaklarının olduğu yer büyür. Yaklaştır: küçülür.</p>
<p><i>🫶</i>İki elinle kalp yap (baş parmaklar altta, işaret parmakları üstte birleşsin): ortasında büyük kalp belirir.</p>
<p><i>🫰</i>Yarım kalp: tek elinde baş ve işaret parmağının uçlarını birleştir, diğer parmakların kapalı olsun, yarım saniye tut. Karşı taraf da diğer yarıyı yapınca iki yarım ekranın ortasında birleşir.</p>
<p><i>👏</i>İki elin de görünürken alkışla: alkış sesi ve dalga gelir.</p>
<p><i>👋</i>Açık elini sağa sola salla: “Hello!” sesi gelir.</p>
<p><i>📸</i>İki elinle 1-2 şekli yapıp çerçeveyi bir saniye tut: fotoğrafın kaydedilir.</p>
<p>Yaptıkların karşı tarafta da görünür. Taş kağıt makas iki kişilik aramada oynanır. Elin iyi ışıkta ve kadrajda olsun.</p>
<h3>PARMAK KOMBİNASYONLARI (1 baş, 2 işaret, 3 orta, 4 yüzük, 5 serçe)</h3>
${Object.keys(COMBOS).sort((a,b)=>a.length-b.length||(a<b?-1:1)).map(k=>row(dsp(k),singleTitle(k))).join("")}
${row("Yumruk","Şok halkası")}
<h3>İKİ EL</h3>
${SP.map(s=>row(s.n,s.k)).join("")}
<h3>HAREKETLER</h3>
${Object.keys(MOT).map(k=>row(MOT[k].n,MOT[k].how)).join("")}
<button type="button">Anladım</button></div>`);help.hidden=true;

  let on=false,rec=null,loading=null,vid=null,timer=0,ac=null,duel=null,fxT=0,master=null;
  let palmAt=0,wave=[],zoom=1,pr=null,far=false,recent=[],cool={};
  const ready=(k,ms)=>{const n=Date.now();if(n-(cool[k]||0)<ms)return false;cool[k]=n;return true};
  const unlock=()=>{ac=ac||new(window.AudioContext||window.webkitAudioContext)();ac.resume();if(window.speechSynthesis)speechSynthesis.speak(new SpeechSynthesisUtterance(""))};
  root.addEventListener("pointerdown",()=>{if(!ac)unlock()});

  // ---- ses
  const mst=()=>{if(!ac)return null;if(!master){master=ac.createGain();master.connect(ac.destination)}return master};
  function tone(freq,dur,type,vol,slide,delay){
    if(!ac)return;const t=ac.currentTime+(delay||0),o=ac.createOscillator(),g=ac.createGain();
    o.type=type||"sine";o.frequency.setValueAtTime(freq,t);if(slide)o.frequency.exponentialRampToValueAtTime(Math.max(20,slide),t+dur);
    g.gain.setValueAtTime(vol||.2,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);o.connect(g);g.connect(mst());o.start(t);o.stop(t+dur+.02);
  }
  function noise(dur,vol,ftype,f0,f1){
    if(!ac)return;const n=Math.floor(ac.sampleRate*dur),b=ac.createBuffer(1,n,ac.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1;
    const s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain(),t=ac.currentTime;
    s.buffer=b;f.type=ftype;f.frequency.setValueAtTime(f0,t);f.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+dur);
    g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);s.connect(f);f.connect(g);g.connect(mst());s.start(t);
  }
  const SYN={pop:()=>tone(520,.07,"sine",.12),boom:()=>{noise(.6,.5,"lowpass",500,60);tone(110,.5,"sine",.4,38)},whoosh:()=>noise(.4,.3,"bandpass",300,2200),
    zap:()=>tone(1400,.22,"sawtooth",.15,180),magic:()=>[880,1175,1568].forEach((f,i)=>tone(f,.18,"sine",.12,null,i*.07)),
    click:()=>{tone(1000,.04,"square",.12);noise(.08,.2,"highpass",2000,3000)},chime:()=>{tone(660,.7,"sine",.14);tone(990,.7,"sine",.08,null,.05)},low:()=>tone(130,.4,"sine",.3,55)};
  const lastSnd={};
  function snd(name){if(!ac||!SYN[name])return;const n=performance.now();if(lastSnd[name]&&n-lastSnd[name]<90)return;lastSnd[name]=n;try{SYN[name]()}catch(e){}}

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
  function photo(){
    const c=getCall(),v=c&&c.selfEl&&c.selfEl.querySelector("video");if(!v||!v.videoWidth)return;
    const cv=document.createElement("canvas");cv.width=v.videoWidth;cv.height=v.videoHeight;const x=cv.getContext("2d");
    if((v.style.transform||"").includes("-1")){x.translate(cv.width,0);x.scale(-1,1)}x.drawImage(v,0,0);
    cv.toBlob(b=>{if(!b)return;const a=document.createElement("a");a.href=URL.createObjectURL(b);a.download="elani_"+Date.now()+".png";document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000)},"image/png");
    snd("click");show("📸","Fotoğraf kaydedildi",1600);
  }
  // Büyütme: who=null ise kendi görüntüm, aksi halde o kişinin görüntüsü
  function applyZoom(who,z,x,y){
    const c=getCall();if(!c)return;
    const P=who&&c.peers.get(who),vs=who?[P&&P.el.querySelector("video"),c.stage===who&&document.getElementById("cSv")]:[c.selfEl.querySelector("video"),document.getElementById("cPv")];
    vs.forEach(v=>{
      if(!v||!v.videoWidth)return;
      const W=v.clientWidth,H=v.clientHeight,k=Math.max(W/v.videoWidth,H/v.videoHeight);
      let fx_=.5+(x-.5)*v.videoWidth*k/W;const fy=.5+(y-.5)*v.videoHeight*k/H;
      if(v.style.transform.includes("-1"))fx_=1-fx_;
      const t=a=>Math.max(-.5,Math.min(.5,.5-a))*(z-1)*100;
      v.style.transition="scale .15s,translate .15s";v.style.scale=z;v.style.translate=`${t(fx_)}% ${t(fy)}%`;
    });
  }

  // ---- animasyon katmanları: bende ve karşıdaki herkeste aynı motor çalışır
  const layers=new Map(),me=new Layer(null);layers.set("me",me);
  const layerOf=uid=>{let L=layers.get(uid);if(!L){L=new Layer(uid);layers.set(uid,L)}return L};
  const vidsOf=L=>{
    const c=getCall();if(!c)return[];
    const vs=L.who?(()=>{const P=c.peers.get(L.who);return[P&&P.el.querySelector("video"),c.stage===L.who&&document.getElementById("cSv")]})():[c.selfEl&&c.selfEl.querySelector("video"),document.getElementById("cPv")];
    return vs.filter(v=>v&&v.videoWidth&&v.clientWidth&&v.getClientRects().length);
  };
  ENV={snd,photo,send:o=>send(o),duelReady:()=>{const c=getCall();return!!c&&c.peers.size===1&&Date.now()-(cool.duel||0)>=9000},targets:vidsOf,on:()=>on};

  // ---- yarım kalp
  const half={mineAt:0,sent:0,since:0,peers:new Map(),state:"",bt:0,hide:0};
  function halfTick(){
    const t=Date.now();let theirs=false;half.peers.forEach((ts,k)=>{if(t-ts<HALF.live)theirs=true;else if(t-ts>5000)half.peers.delete(k)});
    const mine=on&&t-half.mineAt<HALF.live,st=mine&&theirs?"b":mine?"m":theirs?"t":"";
    if(st!==half.state){
      const was=half.state;half.state=st;clearTimeout(half.hide);
      if(st){hh.hidden=false;requestAnimationFrame(()=>{hh.classList.remove("out");hh.className="elhh "+st});
        hhP.textContent=st==="b"?"Kalp tamamlandı 💞":st==="m"?"Kalbin yarısı hazır. Karşı taraf diğer yarıyı yapınca birleşecek":"Karşı taraf kalbin yarısını yaptı. Sen de diğer yarıyı yap";
        if(st==="b"&&was!=="b"){snd("chime");setTimeout(()=>snd("magic"),350);half.bt=0}}
      else{hh.className="elhh out";half.hide=setTimeout(()=>{if(!half.state)hh.hidden=true},600)}
    }
    if(half.state==="b"&&t-half.bt>420){half.bt=t;for(let i=0;i<3;i++){const h=document.createElement("i");h.textContent=pick(["❤️","💖","💗","💞"]);h.style.setProperty("--dx",Math.round(rnd(-30,30))+"vmin");
      h.style.animationDelay=(i*.12)+"s";hh.appendChild(h);setTimeout(()=>h.remove(),2100)}}
  }
  const chipTick=()=>{const tx=on&&me.title?me.title:"";if(chip._t!==tx){chip._t=tx;chip.textContent=tx;chip.hidden=!tx}};

  // ---- çizim döngüsü
  let raf=0,last=0;
  function loop(){
    raf=requestAnimationFrame(loop);
    const now=performance.now(),dt=Math.min(.05,(now-last)/1000)||.016;last=now;let any=false;
    layers.forEach((L,k)=>{let b=false;try{b=L.frame(now,dt)}catch(e){L.reset()}if(b)any=true;else if(!L.local&&now-L.seen>4000)layers.delete(k)});
    try{halfTick()}catch(e){}chipTick();
    if(!any&&!on&&!half.state&&!half.peers.size){cancelAnimationFrame(raf);raf=0}
  }
  const ensureLoop=()=>{if(!raf){last=performance.now();raf=requestAnimationFrame(loop)}};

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
    const dist2=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),now=Date.now();
    if(g&&RPS[g]){recent.push({g,at:now});if(recent.length>40)recent.shift()}
    if(duel){me.setLocal([]);return}
    me.setLocal(hands.map(h=>h.map(p=>({x:p.x,y:p.y}))));
    if(hands.length===2){
      half.since=0;
      const gap=dist2(hands[0][9],hands[1][9])/dist2(hands[0][0],hands[0][9]);
      if(gap>2.2)far=true;else if(gap<1.1&&far&&ready("clap",900)){far=false;clap();send({t:"el",e:"clap"})}
      return;
    }
    const h=hands[0];if(!h){pr=null;wave=[];half.since=0;return}
    const A=vid&&vid.videoHeight?vid.videoWidth/vid.videoHeight:4/3;
    if(halfPose(h,A)){
      if(!half.since)half.since=now;
      if(now-half.since>=HALF.hold){half.mineAt=now;if(now-half.sent>200){half.sent=now;send({t:"el",e:"half"})}ensureLoop();pr=null;return}
    }else half.since=0;
    const size=dist2(h[0],h[9]),folded=[12,16,20].every(i=>dist2(h[i],h[0])<dist2(h[i-2],h[0])),idx=dist2(h[8],h[0])>dist2(h[5],h[0])*1.2;
    if(folded&&idx&&g!=="Closed_Fist"){
      const r=dist2(h[4],h[8])/size;
      if(pr!==null&&Math.abs(r-pr)>.04){
        zoom=Math.max(1,Math.min(3,zoom+(r-pr)*1.6));
        const x=(h[4].x+h[8].x)/2,y=(h[4].y+h[8].y)/2;applyZoom(null,zoom,x,y);send({t:"el",e:"zoom",z:zoom,x,y});
      }
      pr=r;return;
    }
    pr=null;
    if(g==="Open_Palm"){
      palmAt=now;wave=wave.filter(p=>now-p.at<1500);wave.push({x:h[0].x+h[12].x-h[0].x,at:now});
      let turns=0,dir=0,lastx=wave[0].x;
      wave.forEach(p=>{if(Math.abs(p.x-lastx)>.04){const s=Math.sign(p.x-lastx);if(dir&&s!==dir)turns++;dir=s;lastx=p.x}});
      if(turns>=2&&ready("wave",4000)){wave=[];palmAt=0;hello();send({t:"el",e:"wave"})}
    }else if(g==="Closed_Fist"&&now-palmAt<1200&&ready("duel",9000)&&getCall().peers.size===1){
      palmAt=0;send({t:"el",e:"duel"});startDuel();
    }
  }
  let busy=0; // işlenmekte olan karenin gönderilme zamanı (0: boş)
  const got=(l,g)=>{busy=0;if(on&&getCall())analyze(l,g)};
  async function detLoop(){
    if(!on)return;
    const c=getCall();
    if(c&&c.cam&&c.selfV&&!document.hidden){
      if(vid.srcObject!==c.selfV){vid.srcObject=c.selfV;vid.play().catch(()=>{})}
      if(vid.readyState>=2&&vid.videoWidth&&(!busy||Date.now()-busy>3000))try{await rec.detect(vid)}catch(e){busy=0}
    }
    clearTimeout(timer);timer=setTimeout(detLoop,rec.wait);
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
    show("ElAni","Hazırlanıyor…",0);ensureLoop();
    try{await(loading=loading||load())}catch(e){loading=null;stop();return show("ElAni açılamadı","İnterneti kontrol edip tekrar dene")}
    if(on){show("✋","ElAni hazır");clearTimeout(timer);detLoop()}
  }
  function stop(){
    if(on&&getCall()){applyZoom(null,1,.5,.5);send({t:"el",e:"zoom",z:1,x:.5,y:.5})}
    on=false;clearTimeout(timer);busy=0;endDuel();zoom=1;pr=null;fx.innerHTML="";help.hidden=true;q.hidden=true;btn.classList.remove("act");
    half.mineAt=0;half.since=0;me.reset();chip.hidden=true;
    if(vid){vid.srcObject=null;vid.remove();vid=null}
  }
  function reset(){
    stop();layers.forEach(L=>L.reset());[...layers.keys()].forEach(k=>{if(k!=="me")layers.delete(k)});half.peers.clear();half.state="";hh.hidden=true;
    root.querySelectorAll("canvas.elc").forEach(c=>c.remove());root.querySelectorAll("video").forEach(v=>{v.style.scale=v.style.translate="";v._elc=null});
  }
  btn.onclick=()=>{unlock();on?stop():start(true)};
  q.onclick=()=>help.hidden=false;
  help.querySelector("button").onclick=()=>help.hidden=true;

  function recv(m,uid){
    try{
      if(m.e==="on")start(false);
      else if(m.e==="clap")clap();
      else if(m.e==="wave")hello();
      else if(m.e==="zoom")applyZoom(uid,Math.max(1,Math.min(3,+m.z||1)),+m.x,+m.y);
      else if(m.e==="duel")startDuel();
      else if(m.e==="pick"&&duel){duel.theirs=String(m.p);result()}
      else if(m.e==="f"){layerOf(uid).setRemote(m.h,m.sp);ensureLoop()}
      else if(m.e==="m"&&MOT[m.n]&&isFinite(+m.x)&&isFinite(+m.y)){const L=layerOf(uid);L.seen=performance.now();L.fire(m.n,{x:clamp(+m.x,-.2,1.2)*L.CW,y:clamp(+m.y,-.2,1.2)*L.CH},clamp(+m.s||.1,.02,.6)*L.CH,performance.now());ensureLoop()}
      else if(m.e==="half"){half.peers.set(uid,Date.now());ensureLoop()}
    }catch(e){}
  }
  return{recv,reset};
}
