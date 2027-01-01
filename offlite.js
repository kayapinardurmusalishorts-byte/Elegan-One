// Sirius OffLite: cihaza model indirir, internet yokken Sirius cevaplarını cihazda üretir.
(()=>{
const LIB="https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.0";
const M=[
 {k:"g270",n:"Gemma 3 270M",s:"~430–800 MB",id:"onnx-community/gemma-3-270m-it-ONNX",c:"AutoModelForCausalLM",lv:0},
 {k:"q08",n:"Qwen3.5 0.8B",s:"~650 MB",id:"onnx-community/Qwen3.5-0.8B-ONNX",c:"Qwen3_5ForConditionalGeneration",lv:1},
 {k:"g1",n:"Gemma 3 1B",s:"~1 GB",id:"onnx-community/gemma-3-1b-it-ONNX-GQA",c:"AutoModelForCausalLM",lv:1},
 {k:"e2",n:"Gemma 4 E2B",s:"~3,2 GB",id:"onnx-community/gemma-4-E2B-it-ONNX",c:"Gemma4ForConditionalGeneration",lv:2},
 {k:"e4",n:"Gemma 4 E4B",s:"~5 GB",id:"onnx-community/gemma-4-E4B-it-ONNX",c:"Gemma4ForConditionalGeneration",lv:2}];
const ua=navigator.userAgent,ios=/iPhone|iPad|iPod/.test(ua)||(/Mac/.test(ua)&&navigator.maxTouchPoints>1);
const get=()=>{try{return localStorage.getItem("offlite")}catch(e){return null}};
const set=v=>{try{v?localStorage.setItem("offlite",v):localStorage.removeItem("offlite")}catch(e){}};
let run=null,busy=false,msg="",pct=null,mb="";
const WARN="İndirme bitene kadar lütfen uygulamayı kapatmayın.";
const NOPE="Bu cihazda çevrimdışı kullanım desteklenmiyor. Sirius'u internete bağlıyken kullanabilirsiniz.";
const tell=t=>Object.assign(new Error(t),{user:true});
const warnClose=e=>{e.preventDefault();e.returnValue=WARN};
function paint(){
  const b=document.getElementById("offBar");if(!b)return;
  b.hidden=pct===null;
  b.querySelector("b").textContent="%"+(pct||0)+" indirildi"+mb;
  b.querySelector("progress").value=pct||0;
}
const gpu=async()=>{try{return await navigator.gpu?.requestAdapter()}catch(e){return null}};
const level=async()=>{if(!await gpu())return ios?-1:0;if(ios)return 0;return /Android|Mobi/.test(ua)||(navigator.deviceMemory||8)<8?1:2};

// iOS: büyük ağırlık dosyasını önce akışla önbelleğe yaz; kütüphane hem indirip hem bellekte ikinci kopya tutmasın
async function prefetch(url,progress){
  const c=await caches.open("transformers-cache");
  if(await c.match(url))return;
  const r=await fetch(url);
  if(!r.ok)throw new Error("İndirme hatası "+r.status);
  const total=+r.headers.get("content-length")||0;let loaded=0;
  const body=r.body.pipeThrough(new TransformStream({transform(chunk,out){
    loaded+=chunk.byteLength;
    progress?.({status:"progress_total",loaded,total,progress:total?loaded/total*100:0});
    out.enqueue(chunk);
  }}));
  await c.put(url,new Response(body,{headers:r.headers}));
}
async function load(m,progress){
  if(run&&run.k===m.k)return run;
  const T=await import(LIB),a=await gpu(),f16=a&&a.features.has("shader-f16");
  const d=f16?"q4f16":"q4";
  const dtype=m.k==="q08"?{embed_tokens:d,vision_encoder:"fp16",decoder_model_merged:d}:m.lv===2?d:"q4";
  if(ios&&a)await prefetch(`https://huggingface.co/${m.id}/resolve/main/onnx/model_${dtype}.onnx_data`,progress);
  const tok=await T.AutoTokenizer.from_pretrained(m.id);
  const model=await T[m.c].from_pretrained(m.id,{dtype,device:a?"webgpu":"wasm",progress_callback:progress});
  return run={k:m.k,tok,model};
}
async function remove(m){
  const c=await caches.open("transformers-cache");
  for(const r of await c.keys())if(r.url.includes(m.id+"/"))await c.delete(r);
  if(get()===m.k)set(null);
  try{localStorage.removeItem("offlite_try")}catch(e){}
  run=null;
}
async function render(el){
  const lv=await level(),cur=get();
  el.innerHTML='<div class="acc"><h3>Sirius OffLite</h3><div class="card">İnternetiniz yokken Sirius, indirdiğiniz modelle yanıt verir.<small>'+
    (lv<0?NOPE:ios?"Cihazınızın belleği nedeniyle şu anda yalnızca bu model kullanılabilir.":lv?"Cihazınıza uygun modeller":"Bu cihazda şu anda yalnızca bu model kullanılabilir.")+'</small></div><div class="card">'+
    M.filter(m=>m.lv<=lv||m.k===cur).map(m=>`<div class="lk"><span><b>${m.n}</b><br><small>${m.s}</small></span><button type="button" data-k="${m.k}"${busy?" disabled":""}>${cur===m.k?"Sil":"İndir"}</button></div>`).join("")+
    '</div><div class="card" id="offBar" hidden><b></b><progress max="100" style="width:100%;height:12px"></progress><small style="color:var(--err)">'+WARN+'</small></div><div class="card" role="status"></div></div>';
  const st=el.querySelector('[role=status]');st.textContent=msg;st.hidden=!msg;paint();
  const say=t=>{msg=t;const s=el.querySelector('[role=status]');if(s){s.textContent=t;s.hidden=!t}};
  el.querySelectorAll("button[data-k]").forEach(b=>b.onclick=async()=>{
    if(busy)return;
    const m=M.find(x=>x.k===b.dataset.k);
    busy=true;el.querySelectorAll("button[data-k]").forEach(x=>x.disabled=true);
    let lock=null;
    try{
      if(get()===m.k){await remove(m);say("Model silindi")}
      else{
        const old=M.find(x=>x.k===get());
        if(navigator.storage?.persist)await navigator.storage.persist();
        say("");pct=0;mb="";paint();
        addEventListener("beforeunload",warnClose);
        try{lock=await navigator.wakeLock?.request("screen")}catch(e){}
        await load(m,p=>{
          if(p.status!=="progress_total")return;
          pct=Math.min(100,Math.floor(p.progress||0));
          mb=p.total?" · "+Math.round(p.loaded/1e6)+" / "+Math.round(p.total/1e6)+" MB":"";
          paint();
        });
        if(old){await remove(old);await load(m)}
        set(m.k);say(m.n+" hazır");
      }
    }catch(e){console.error(e);say(get()===m.k?"Model silinemedi. Lütfen tekrar deneyin.":e.name==="QuotaExceededError"?"Cihazınızda yeterli boş alan yok. Yer açıp tekrar deneyin.":"Model indirilemedi. İnternet bağlantınızı kontrol edip tekrar deneyin.")}
    removeEventListener("beforeunload",warnClose);
    lock?.release().catch(()=>{});
    pct=null;busy=false;render(el);
  });
}
// Gemma sırayla user/assistant ister: hata mesajlarını at, art arda aynı rolden sonuncuyu tut
function clean(msgs){
  const h=[];
  for(const x of msgs){
    const content=String(x.text||"").trim().slice(0,1500);
    if(!content||content.startsWith("OffLite:"))continue;
    if(h.length&&h[h.length-1].role===x.role)h.pop();
    h.push({role:x.role,content});
  }
  const last=h.slice(-6);
  while(last.length&&last[0].role!=="user")last.shift();
  return last;
}
async function reply(msgs){
  const m=M.find(x=>x.k===get());
  if(!m)throw tell("Önce Ayarlar > Sirius OffLite bölümünden bir model indirin.");
  if(await level()<0)throw tell(NOPE);
  // Sayfa yanıt üretirken çökerse işaret kalır; aynı modeli tekrar yükleyip döngüye girmesin
  let crashed=null;try{crashed=localStorage.getItem("offlite_try")}catch(e){}
  if(crashed===m.k)throw tell("Bu model son denemede yanıt veremedi. Ayarlar > Sirius OffLite bölümünden silip yeniden indirmeyi deneyin.");
  try{localStorage.setItem("offlite_try",m.k)}catch(e){}
  try{
  const r=await load(m);
  const hist=clean(msgs);
  const inp=r.tok.apply_chat_template(hist,{add_generation_prompt:true,return_dict:true,enable_thinking:false});
  const out=await r.model.generate({...inp,max_new_tokens:400,do_sample:false});
  const ids=out.slice(null,[inp.input_ids.dims.at(-1),null]);
  const text=r.tok.batch_decode(ids,{skip_special_tokens:true})[0].trim();
  if(!text)throw tell("Sirius bu mesaja yanıt veremedi. Sorunuzu farklı şekilde yazmayı deneyin.");
  return text;
  }catch(e){
    console.error(e);
    throw e.user?e:tell("Sirius şu anda yanıt veremedi. Lütfen tekrar deneyin.");
  }finally{try{localStorage.removeItem("offlite_try")}catch(e){}}
}
window.OffLite={render,reply};
})();
