// Sirius OffLite: cihaza model indirir, internet yokken Sirius cevaplarını cihazda üretir.
(()=>{
const LIB="https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.0";
const M=[
 {k:"g270",n:"Gemma 3 270M",s:"~300 MB",id:"onnx-community/gemma-3-270m-it-ONNX",c:"AutoModelForCausalLM",lv:0},
 {k:"q08",n:"Qwen3.5 0.8B",s:"~650 MB",id:"onnx-community/Qwen3.5-0.8B-ONNX",c:"Qwen3_5ForConditionalGeneration",lv:1},
 {k:"g1",n:"Gemma 3 1B",s:"~1 GB",id:"onnx-community/gemma-3-1b-it-ONNX-GQA",c:"AutoModelForCausalLM",lv:1},
 {k:"e2",n:"Gemma 4 E2B",s:"~3,2 GB",id:"onnx-community/gemma-4-E2B-it-ONNX",c:"Gemma4ForConditionalGeneration",lv:2},
 {k:"e4",n:"Gemma 4 E4B",s:"~5 GB · 8 GB GPU",id:"onnx-community/gemma-4-E4B-it-ONNX",c:"Gemma4ForConditionalGeneration",lv:2}];
const ua=navigator.userAgent,ios=/iPhone|iPad|iPod/.test(ua)||(/Mac/.test(ua)&&navigator.maxTouchPoints>1);
const get=()=>{try{return localStorage.getItem("offlite")}catch(e){return null}};
const set=v=>{try{v?localStorage.setItem("offlite",v):localStorage.removeItem("offlite")}catch(e){}};
let run=null,busy=false,msg="",pct=null,mb="";
const WARN="İndirme bitene kadar uygulamayı veya siteyi kapatmayın.";
const warnClose=e=>{e.preventDefault();e.returnValue=WARN};
function paint(){
  const b=document.getElementById("offBar");if(!b)return;
  b.hidden=pct===null;
  b.querySelector("b").textContent="%"+(pct||0)+" indirildi"+mb;
  b.querySelector("progress").value=pct||0;
}
const gpu=async()=>{try{return await navigator.gpu?.requestAdapter()}catch(e){return null}};
const level=async()=>{if(!await gpu()||ios)return 0;return /Android|Mobi/.test(ua)||(navigator.deviceMemory||8)<8?1:2};

async function load(m,progress){
  if(run&&run.k===m.k)return run;
  const T=await import(LIB),a=await gpu(),f16=a&&a.features.has("shader-f16");
  const d=f16?"q4f16":"q4";
  const dtype=m.k==="q08"?{embed_tokens:d,vision_encoder:"fp16",decoder_model_merged:d}:m.lv===2?d:"q4";
  const tok=await T.AutoTokenizer.from_pretrained(m.id);
  const model=await T[m.c].from_pretrained(m.id,{dtype,device:a?"webgpu":"wasm",progress_callback:progress});
  return run={k:m.k,tok,model};
}
async function remove(m){
  const c=await caches.open("transformers-cache");
  for(const r of await c.keys())if(r.url.includes(m.id+"/"))await c.delete(r);
  if(get()===m.k)set(null);
  run=null;
}
async function render(el){
  const lv=await level(),cur=get();
  el.innerHTML='<div class="acc"><h3>Sirius OffLite</h3><div class="card">İnternet varken Sirius sunucudan çalışır. İnternet yokken indirdiğin model cevap verir.<small>'+
    (ios?"iOS belleği sınırlı: yalnızca en küçük model gösteriliyor.":lv?"Cihazına uygun modeller":"WebGPU yok: yalnızca en küçük model.")+'</small></div><div class="card">'+
    M.filter(m=>m.lv<=lv).map(m=>`<div class="lk"><span><b>${m.n}</b><br><small>${m.s}</small></span><button type="button" data-k="${m.k}"${busy?" disabled":""}>${cur===m.k?"Sil":"İndir"}</button></div>`).join("")+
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
    }catch(e){console.error(e);say("Olmadı: "+String(e.message||e).slice(0,160))}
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
  if(!m)throw new Error("Önce Ayarlar > Sirius OffLite'tan bir model indir");
  const r=await load(m);
  const hist=clean(msgs);
  const inp=r.tok.apply_chat_template(hist,{add_generation_prompt:true,return_dict:true,enable_thinking:false});
  const out=await r.model.generate({...inp,max_new_tokens:400,do_sample:false});
  return r.tok.batch_decode(out.slice(null,[inp.input_ids.dims.at(-1),null]),{skip_special_tokens:true})[0].trim();
}
window.OffLite={render,reply};
})();
