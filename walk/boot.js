// A cached visit opens immediately. A newer release can be applied at a
// convenient moment without moving the visitor in the current walkthrough.
function visitorStorage(plan){
 const status=document.getElementById('cacheStatus'),update=document.getElementById('applyTour');
 let sw;
 try{sw=navigator.serviceWorker}catch{}
 const root=new URL('./',location.href).href;
 const ours=worker=>worker && worker.scriptURL===root+'service-worker.js';
 let state='saving',offered=false;
 function show(next=state){
  state=next;
  const ar=document.documentElement.lang==='ar';
  status.textContent={
   saving:ar?'جارٍ حفظ الجولة على الجهاز…':'Saving the tour on this device…',
   saved:ar?'الجولة محفوظة على هذا الجهاز، ويمكن فتحها دون إنترنت.':'Tour saved on this device for offline use.',
   updated:ar?'نسخة جديدة محفوظة. أعد التحميل لفتحها.':'Update saved. Reload to open it.',
   online:ar?'الحفظ غير متاح حاليًا. استخدم الإنترنت لفتح الجولة.':'Offline saving unavailable. Reopen with internet access.'
  }[state];
  update.textContent=ar?'تحديث الجولة متاح · إعادة التحميل':'Tour updated · Reload';
 }
 show();
 addEventListener('houselanguage',()=>show());
 update.onclick=()=>location.reload();
 const existing=sw&&ours(sw.controller);
 const control=(async()=>{
  if(!sw||!isSecureContext||location.protocol==='file:')return false;
  let controlled=existing;
  const ready=new Promise(resolve=>{
   sw.addEventListener('controllerchange',()=>{
    if(!ours(sw.controller))return;
    if(controlled){offered=true;show('updated');update.hidden=false}
    controlled=true;resolve(true);
   });
  });
  const registration=sw.register('./service-worker.js',{scope:'./',updateViaCache:'none'});
  if(existing){
   registration.then(reg=>{if(navigator.onLine)return reg.update()}).catch(()=>{});
   return true;
  }
  await registration;
  return ours(sw.controller)||ready;
 })().catch(()=>false);
 async function warm(){
  // A restricted browser or slow registration must not hold up the tour.
  if(!await Promise.race([control,new Promise(r=>setTimeout(()=>r(false),2000))]))return false;
  try{
   const cache=await caches.open('visitor-tour:'+root);
   const keys=new Set((await cache.keys()).map(req=>req.url));
   return Object.values(plan.street).flat().every(asset=>keys.has(new URL(asset[0],root).href));
  }catch{return false}
 }
 function save(){
  if(offered)return;
  if(!sw||!ours(sw.controller)){show('online');return}
  const channel=new MessageChannel();
  const timeout=setTimeout(()=>{channel.port1.close();show('online')},90000);
  channel.port1.onmessage=({data})=>{
   clearTimeout(timeout);channel.port1.close();if(!offered)show(data?'saved':'online');
  };
  try{sw.controller.postMessage('save-tour',[channel.port2])}
  catch{clearTimeout(timeout);channel.port1.close();show('online')}
 }
 return {warm,save};
}
// Start the heavy assets while the browser parses the renderer and controls.
const openVisitorTour=(()=>{
 const byId=id=>document.getElementById(id);
 const plan=JSON.parse(byId('assets').textContent);
 const bar=byId('arrivalProgress'),label=byId('arrivalLabel'),percent=byId('arrivalPercent');
 const ar=document.documentElement.lang==='ar';
 const preview={kitchen:'Kitchen',dining:'Dining',frontMajlis:'Living',dress:'Dressing-room',gaming:'Gaming',bed:'Bedroom',store:'Storage',bath:'Bathroom',majlis:'Olive-entry',driver:'Driver',living5:'Terrace-living'};
 const query=new URLSearchParams(location.search);
 const room=query.get('room');
 const view=Object.prototype.hasOwnProperty.call(preview,room)?preview[room]:'Street';
 const arrival=byId('arrival');
 arrival.onerror=()=>{arrival.onerror=null;arrival.src='views/Street.jpg'};
 arrival.src='views/'+(navigator.onLine===false?'Street':view)+'.jpg';
 const setLabel=(en,arabic)=>{bar.setAttribute('aria-label',label.textContent=ar?arabic:en)};
 setLabel('Loading the house','جارٍ تحميل المنزل');
 const retry=byId('retryTour');
 retry.textContent=ar?'إعادة المحاولة':'Try again';
 retry.onclick=()=>location.reload();
 function failed(){
  setLabel('Couldn’t open the 3D tour','تعذّر فتح الجولة ثلاثية الأبعاد');
  bar.hidden=true;bar.style.display='none';percent.textContent='';retry.hidden=false;
 }
 function script(src){
  return new Promise((resolve,reject)=>{
   const s=document.createElement('script');s.async=false;s.onload=resolve;s.onerror=reject;s.src=src;
   document.head.append(s);
  });
 }
 // Direct room links and desktop visits assemble all lighting before entry.
 const packed=location.protocol!=='file:' && typeof DecompressionStream==='function' && typeof Worker==='function';
 const storage=visitorStorage(plan);
 let staged=packed && (!room || room==='street') && query.get('divider')!=='open' && !query.has('measure') && query.get('furniture')!=='off' &&
  (navigator.maxTouchPoints>0 || matchMedia('(pointer:coarse)').matches || innerWidth<=760);

 const finishes=Object.entries(plan.images);

 if(staged)setLabel('Loading the street entrance','جارٍ تحميل مدخل المنزل');
 window.tourReady=true;
 let size;
 const chunks=plan.geometry.map(()=>0);
 let received=0;
 function progress(){
  const ratio=(received+chunks.reduce((a,b)=>a+b,0))/size;
  bar.value=Math.min(100,Math.floor(100*ratio));
  percent.textContent=bar.value+'%';
  if(bar.value===100)setLabel('Preparing the 3D view','جارٍ تجهيز المشهد ثلاثي الأبعاد');
 }
 function loadImage([src,bytes],initial=true){
  return new Promise((ok,fail)=>{
   const img=new Image();
   img.decoding='async';
   img.onerror=()=>{img.onerror=fail;img.src=src};
   img.onload=()=>{
    if(initial){
     received+=bytes;progress();
     // Start decoding while the remaining model chunks are in flight.
     // A browser may evict or decline this hint on a low-memory device.
     if(img.decode)img.decode().catch(()=>{});
    }
    ok(img);
   };
   img.src=src;
  });
 }
 function geometry(list=plan.geometry){
  return new Promise((ok,fail)=>{
   const worker=new Worker(plan.worker);
   const groups=new Array(list.length);
   let completed=0;
   const abort=()=>{worker.terminate();fail(Error('Could not read model'))};
   worker.onerror=abort;
   worker.onmessage=({data})=>{
    if(data.failed)return abort();
    const id=data.id;
    if(list===plan.geometry){chunks[id]=data.loaded??list[id].size;progress()}
    if(data.meshes){
     groups[id]=data.meshes;
     if(++completed===groups.length){worker.terminate();ok(groups.flat())}
    }
   };
   worker.postMessage(list);
  });
 }
 // Each texel is present in exactly one lossless plane. Opaque black in
 // the other plane is the identity for additive compositing. Keep the source
 // orientation, 1:1 RGB and full resolution, including packed lamp weights.
 function combine(front,rooms){
  const w=front.naturalWidth,h=front.naturalHeight;
  if(w!==4096||h!==4096||rooms.naturalWidth!==w||rooms.naturalHeight!==h)
   throw Error('Incomplete lighting atlas');
  return {src:rooms.src,upload(texture){
   // Only one temporary surface, even on phones with a small canvas budget.
   // Retain the compressed image sources for WebGL context restoration.
   function send(){
    const canvas=document.createElement('canvas');
    canvas.width=w;canvas.height=h;
    try{
     const ctx=canvas.getContext('2d',{alpha:false,colorSpace:'srgb'});
     ctx.drawImage(front,0,0);
     ctx.globalCompositeOperation='lighter';
     ctx.drawImage(rooms,0,0);
     texture.image=canvas;
     texture.needsUpdate=true;
     renderer.initTexture(texture);
    }catch(error){
     if(!window.streetLoad)failed();
     throw error;
    }finally{
     texture.image=front;
     canvas.width=canvas.height=0;
    }
   }
   send();
   renderer.domElement.addEventListener('webglcontextrestored',send);
  }};
 }
 async function fast(){
  const saved=await storage.warm();
  if(saved){
   staged=false;
   setLabel('Opening the saved house','جارٍ فتح المنزل المحفوظ');
  }
  const planes=Object.entries(plan.street);
  const images=[...finishes.flatMap(([,v])=>v),...planes.flatMap(([,v])=>staged?[v[0]]:v)];
  size=images.reduce((s,[,n])=>s+n,0)+plan.geometry.reduce((s,x)=>s+x.size,0);
  progress();
  const mesh=geometry();
  // Let the largest images start while the worker opens its requests.
  planes.sort((a,b)=>b[1][0][1]-a[1][0][1]);
  finishes.sort((a,b)=>b[1][0][1]-a[1][0][1]);
  // Fetch the entry code in parallel, but execute it only after the data
  // globals and renderer dependencies are installed.
  const link=document.createElement('link');
  link.rel='preload';link.as='script';link.href=plan.entry;document.head.append(link);
  const [daylight,maps,surfaces]=await Promise.all([
   mesh,
   Promise.all(planes.map(async([key,[a,b]])=>{
    if(staged)return [key,await loadImage(a)];
    const [front,rooms]=await Promise.all([loadImage(a),loadImage(b)]);
    return [key,combine(front,rooms)];
   })),
   Promise.all(finishes.map(async([k,v])=>[k,await Promise.all(v.map(asset=>loadImage(asset)))]))
  ]);
  return {daylight,maps:Object.fromEntries(maps),surfaces:Object.fromEntries(surfaces)};
 }
 // Preserve the same renderer, shadow casters, controls and walking pose.
 // Change one texture between frames, never rebuild the tour mid-walk.
 function stream(data){
  window.tourReady=false;
  const panel=byId('roomLoad'),msg=byId('roomStatus'),retry=byId('roomRetry');
  const textures=new Map(),jobs=Object.entries(plan.street).map(([key,[,asset]])=>({key,asset}));
  jobs.sort((a,b)=>b.asset[1]-a.asset[1]);
  const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve));
  const Arabic=()=>document.documentElement.lang==='ar';
  let finishRooms;
  const ready=new Promise(done=>finishRooms=done);
  let jump=null,layoutChoice=null,finishChoice=null,running=false,error=false,started=false;
  const total=jobs.reduce((sum,j)=>sum+j.asset[1],0);
  let finished=0;
  function status(){
   const ar=Arabic();
   msg.textContent=error?(ar?'تعذّر تحميل الغرف':'Rooms unavailable'):
    (jump?(ar?'جارٍ تجهيز الغرفة':'Preparing room'):(ar?'جارٍ تحميل الغرف':'Loading rooms'))+' · '+Math.floor(finished*100/total)+'%';
   retry.textContent=ar?'إعادة المحاولة':'Retry';
   retry.hidden=!error;
  }
  // Keep only one decoded image ahead of the upload. Let the browser
  // decode off the main thread before requesting a fresh animation frame.
  function prepare(job){
   if(!job.pending)job.pending=loadImage(job.asset,false).then(async image=>{
    if(image.decode)await image.decode();
    return image;
   }).catch(()=>null);
   return job.pending;
  }
  async function install(job){
   const rooms=await prepare(job);
   if(!rooms){job.pending=null;throw Error('Room image unavailable')}
   await frame();
   const key=job.key,original=data.maps[key],texture=textures.get(original);
   const image=combine(original,rooms);
   image.upload(texture);
   textures.delete(original);
   data.maps[key]=image;
   if(key==='bakedLight'||key==='nightLight')window[key]=image;
   else visitorScene.circuitMap[key]=image;
   job.pending=null;finished+=job.asset[1];status();
  }
  async function resume(){
   if(running)return;
   running=true;error=false;status();panel.hidden=false;
   try{
    while(jobs.length){
     prepare(jobs[0]);
     if(jobs[1])prepare(jobs[1]);
     await install(jobs[0]);
     jobs.shift();
    }
   }catch(e){
    running=false;error=true;status();return;
   }
   panel.hidden=true;
   removeEventListener('houselanguage',status);
   retry.onclick=null;
   window.streetLoad=null;finishRooms();
   window.tourReady=true;
   storage.save();
   dirty=true;
   if(jump){menu.value=jump;start()}else measures.update()
   if(layoutChoice)changeLayout(layoutChoice).finally(finishChoice);
  }
  retry.onclick=resume;
  addEventListener('houselanguage',status);
  window.streetLoad={ready,
   track(image,texture){if(Object.values(data.maps).includes(image))textures.set(image,texture)},
   begin(){if(!started){started=true;requestAnimationFrame(resume)}},
   queue(value){jump=value==='0'?null:value;status();return !!jump},
   layout(which){finishChoice?.();layoutChoice=which;return new Promise(done=>finishChoice=done)},
   // Allow the main entrance and front lounge. Avoid showing unfinished
   // rooms if someone sprints ahead or the network goes away.
   waiting(p){return p.y>10.25 || (p.x>5.1 && p.y>9.6)}
  };
 }
 const assets=packed?fast().catch(()=>null):Promise.resolve(null);
 return async function start(){
  try{
   const data=await assets;
   if(data){
    if(staged)stream(data);
    const {daylight,surfaces,maps:{bakedLight,nightLight,...controls}}=data;
    Object.assign(surfaces,plan.optional);
    Object.assign(visitorScene.circuitMap,controls);
    Object.assign(window,visitorScene,{daylight,surfaces,bakedLight,nightLight});
   }else{
    bar.removeAttribute('value');percent.textContent='';
    setLabel('Loading compatible view','جارٍ تحميل النسخة المتوافقة');
    await Promise.all(plan.legacy.map(script));
   }
   await script(plan.entry);
   if(!document.querySelector('main canvas'))failed();
   else if(data&&!staged)requestAnimationFrame(storage.save);
   else if(!data)byId('cacheStatus').hidden=true;
  }catch(err){failed()}
 };
})();
