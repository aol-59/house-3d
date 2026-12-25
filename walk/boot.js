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
 byId('arrival').src='views/'+view+'.jpg';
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
 // Only street arrivals use the split maps. A direct room link always
 // starts with the complete originals, as do desktop and classic loads.
 const packed=location.protocol!=='file:' && typeof DecompressionStream==='function' && typeof Worker==='function';
 const staged=packed && (!room || room==='street') && query.get('divider')!=='open' && !query.has('measure') && query.get('furniture')!=='off' &&
  (navigator.maxTouchPoints>0 || matchMedia('(pointer:coarse)').matches || innerWidth<=760);
 const mapsAtStart=staged?Object.fromEntries(Object.entries(plan.street).map(([k,v])=>[k,v[0]])):plan.maps;
 const finishes=Object.entries(plan.images);
 const images=[...finishes.flatMap(([,v])=>v),...Object.values(mapsAtStart)];
 if(staged)setLabel('Loading the street entrance','جارٍ تحميل مدخل المنزل');
 window.tourReady=true;
 const size=images.reduce((s,[,n])=>s+n,0)+plan.geometry.reduce((s,x)=>s+x.size,0);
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
   img.onload=()=>{if(initial){received+=bytes;progress()}ok(img)};
   img.src=src;
  });
 }
 function geometry(){
  return new Promise((ok,fail)=>{
   const worker=new Worker(plan.worker);
   const groups=new Array(chunks.length);
   let completed=0;
   const abort=()=>{worker.terminate();fail(Error('Could not read model'))};
   worker.onerror=abort;
   worker.onmessage=({data})=>{
    if(data.failed)return abort();
    const id=data.id;
    chunks[id]=data.loaded??plan.geometry[id].size;progress();
    if(data.meshes){
     groups[id]=data.meshes;
     if(++completed===groups.length){worker.terminate();ok(groups.flat())}
    }
   };
   worker.postMessage(plan.geometry);
  });
 }
 async function fast(){
  progress();
  const [daylight,maps,surfaces]=await Promise.all([
   geometry(),
   Promise.all(Object.entries(mapsAtStart).map(async([k,v])=>[k,await loadImage(v)])),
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
  const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve));
  const Arabic=()=>document.documentElement.lang==='ar';
  let jump=null,layoutChoice=null,running=false,error=false,started=false;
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
   const image=await prepare(job);
   if(!image){job.pending=null;throw Error('Room image unavailable')}
   await frame();
   const key=job.key,original=data.maps[key],texture=textures.get(original);
   texture.image=image;
   texture.needsUpdate=true;
   renderer.initTexture(texture);
   textures.delete(original);
   data.maps[key]=image;
   if(key==='bakedLight'||key==='nightLight')window[key]=image;
   else visitorScene.circuitMap[key]=image;
   finished+=job.asset[1];status();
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
   window.streetLoad=null;
   window.tourReady=true;
   dirty=true;
   if(jump){menu.value=jump;start()}else measures.update()
   if(layoutChoice)changeLayout(layoutChoice);
  }
  retry.onclick=resume;
  addEventListener('houselanguage',status);
  window.streetLoad={
   track(image,texture){if(Object.values(data.maps).includes(image))textures.set(image,texture)},
   begin(){if(!started){started=true;requestAnimationFrame(resume)}},
   queue(value){jump=value==='0'?null:value;status();return !!jump},
   layout(which){layoutChoice=which;return true},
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
  }catch(err){failed()}
 };
})();
