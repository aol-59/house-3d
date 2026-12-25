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

 // Leave the bandwidth to the walkable street on a first phone visit.
 let controlled=false;
 try{controlled=!!navigator.serviceWorker?.controller}catch{}
 if(!staged||controlled)arrival.src='views/'+(navigator.onLine===false?'Street':view)+'.jpg';
 else arrival.hidden=true;
 const finishes=Object.entries(plan.images);

 if(staged)setLabel('Loading the street entrance','جارٍ تحميل مدخل المنزل');
 window.tourReady=true;
 let size;
 const chunks=[];
 let received=0;
 function progress(){
  const ratio=(received+chunks.reduce((a,b)=>a+b,0))/size;
  bar.value=Math.min(100,Math.floor(100*ratio));
  percent.textContent=bar.value+'%';
  if(bar.value===100)setLabel('Preparing the 3D view','جارٍ تجهيز المشهد ثلاثي الأبعاد');
 }
 function loadImage([src,bytes],initial=true,img=new Image()){
  return new Promise((ok,fail)=>{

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
 function geometry(list=plan.geometry,notify=(id,n)=>{chunks[id]=n;progress()}){
  return new Promise((ok,fail)=>{
   const worker=new Worker(plan.worker);
   const groups=new Array(list.length);
   let completed=0;
   const abort=()=>{worker.terminate();fail(Error('Could not read model'))};
   worker.onerror=abort;
   worker.onmessage=({data})=>{
    if(data.failed)return abort();
    const id=data.id;
    notify(id,data.loaded??list[id].size);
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
   texture.addEventListener('dispose',()=>renderer.domElement.removeEventListener('webglcontextrestored',send));
  }};
 }
 async function fast(){
  const saved=controlled&&await storage.warm();
  if(saved){
   staged=false;
   setLabel('Opening the saved house','جارٍ فتح المنزل المحفوظ');
  }
  const planes=staged?Object.entries(plan.gate.maps).map(([k,a])=>[k,[a]]):Object.entries(plan.street);
  const materials=staged?finishes.filter(([k])=>plan.gate.finishes.includes(k)):finishes;
  const models=staged?plan.gate.geometry:plan.geometry;
  const images=[...materials.flatMap(([,v])=>v),...planes.flatMap(([,v])=>staged?[v[0]]:v)];
  size=images.reduce((s,[,n])=>s+n,0)+models.reduce((s,x)=>s+x.size,0);
  progress();
  const mesh=geometry(models);
  // Let the largest images start while the worker opens its requests.
  planes.sort((a,b)=>b[1][0][1]-a[1][0][1]);
  materials.sort((a,b)=>b[1][0][1]-a[1][0][1]);
  // Fetch the entry code in parallel, but execute it only after the data
  // globals and renderer dependencies are installed.
  const link=document.createElement('link');
  link.rel='preload';link.as='script';link.href=plan.entry;document.head.append(link);
  if(staged){
   // Link the actual street shaders while the images arrive. The first
   // visible frame waits for every finish, including both normal maps.
   const pending=[],decoded=new Map();
   function image(asset){
    const img=new Image();
    const ready=loadImage(asset,true,img).then(()=>img.decode?.()).then(()=>true,()=>false);
    pending.push(ready);decoded.set(img,ready);
    return img;
   }
   const maps=Object.fromEntries(planes.map(([key,[a]])=>[key,image(a)]));
   const surfaces=Object.fromEntries(materials.map(([key,list])=>[key,list.map(image)]));
   return {daylight:await mesh,maps,surfaces,decoded,imagesReady:Promise.all(pending)};
  }
  const [daylight,maps,surfaces]=await Promise.all([
   mesh,
   Promise.all(planes.map(async([key,[a,b]])=>{
    const [front,rooms]=await Promise.all([loadImage(a),loadImage(b)]);
    return [key,combine(front,rooms)];
   })),
   Promise.all(materials.map(async([k,v])=>[k,await Promise.all(v.map(asset=>loadImage(asset)))]))
  ]);
  return {daylight,maps:Object.fromEntries(maps),surfaces:Object.fromEntries(surfaces)};
 }
 // Preserve the same renderer, shadow casters, controls and walking pose.
 // Switch complete sections between frames, keeping the walker and camera alive.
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
  const remaining=finishes.filter(([k])=>!data.surfaces[k]);
  const front=Object.entries(plan.street).map(([k,[a]])=>[k,a]);
  const frontSize=plan.geometry.reduce((s,g)=>s+g.size,0)+[...remaining.flatMap(([,v])=>v),...front.map(([,a])=>a)].reduce((s,a)=>s+a[1],0);
  const court=plan.gate.court;
  const courtSize=court.geometry[0].size+Object.values(court.maps).reduce((s,a)=>s+a[1],0);
  const linen=plan.images.rough_linen;
  const total=courtSize+frontSize+jobs.reduce((sum,j)=>sum+j.asset[1],0);
  let finished=0;
  function status(){
   const ar=Arabic();
   const stage=jump?(ar?'جارٍ تجهيز الغرفة':'Preparing room'):
    window.streetLoad?.outside?(ar?'جارٍ تجهيز الحوش':'Opening courtyard'):
    window.streetLoad?.atDoor?(ar?'جارٍ تجهيز المدخل':'Opening front door'):
    (ar?'جارٍ تحميل الغرف':'Loading rooms');
   msg.textContent=error?(ar?'تعذّر تحميل الغرف':'Rooms unavailable'):stage+' · '+Math.floor(finished*100/total)+'%';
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
  const leaves=[];
  function hinge(){
   for(const part of furnished.objects){
    if(!['gateWest','gateEast'].includes(part.name))continue;
    const west=part.name==='gateWest',u=west?2.695:4.095;
    // Undo the walk export's inward quarter-turn around each original hinge.
    part.geometry.translate(-u,0,.10);
    part.position.set(u,0,-.10);
    const angle=(west?-1:1)*Math.PI/2;
    part.rotation.y=angle;
    const width=west?1.05:.35;
    const back=new THREE.Mesh(new THREE.BoxGeometry(.034,2.48,width+.01),new THREE.MeshBasicMaterial({color:0x463329}));
    back.position.set(west?-.073:.073,1.17,-width/2);part.add(back);
    if(west){
     const pull=new THREE.Mesh(new THREE.CylinderGeometry(.018,.018,.71,20),new THREE.MeshMatcapMaterial({color:0x7d6652}));
     pull.position.set(.104,1.135,-.965);part.add(pull);
     for(const h of [.84,1.43]){
      const stud=new THREE.Mesh(new THREE.BoxGeometry(.054,.021,.024),pull.material);
      stud.position.set(.08,h,-.965);part.add(stud);
     }
    }
    leaves.push({part,angle});
   }
  }
  function release(objects){
   const maps=new Set();
   for(const object of objects){
    object.traverse(o=>{
     o.geometry?.dispose();
     const mat=o.material;
     if(!mat)return;
     // Leave shared solar, probe and mirror targets with the renderer.
     for(const key of ['noise','albedoMap','detailMap','lightmap','nightMap','circuitTex','circuitExtraTex','precisionTex']){
      const tex=mat.uniforms?.[key]?.value;
      if(tex)maps.add(tex);
     }
     if(mat.map)maps.add(mat.map);
     mat.dispose();
    });
   }
   for(const map of maps)map.dispose();
  }
  async function house(courtyard){
   const models=courtyard?court.geometry:plan.geometry;
   const maps=courtyard?Object.entries(court.maps):front;
   const fabrics=remaining.filter(([key])=>courtyard===(key==='rough_linen'));
   const offset=courtyard?0:courtSize+linen[0][1]+linen[1][1];
   const bytes=[],attempt={active:true};
   let received=0;
   function update(){
    if(!attempt.active)return;
    finished=offset+received+bytes.reduce((a,b)=>a+b,0);status();
   }
   async function asset(a){
    const img=await loadImage(a,false);
    received+=a[1];update();
    if(img.decode)await img.decode();
    return img;
   }
   let meshes,atlas,materials;
   try{
    [meshes,atlas,materials]=await Promise.all([
     geometry(models,(i,n)=>{bytes[i]=n;update()}),
     Promise.all(maps.map(async([k,a])=>[k,await asset(a)])),
     Promise.all(fabrics.map(async([k,pair])=>[k,await Promise.all(pair.map(asset))]))
    ]);
   }finally{attempt.active=false}
   if(!courtyard)await opening;
   await frame();
   Object.assign(surfaces,Object.fromEntries(materials));
   if(courtyard){
    meshes=[...data.daylight,...meshes];
    atlas=atlas.map(([k,img])=>[k,combine(data.maps[k],img)]);
   }
   const {bakedLight,nightLight,...controls}=Object.fromEntries(atlas);
   const lighting={...visitorScene.circuitMap,...controls};
   textures.clear();
   const temp=new THREE.Group();
   let apply;
   // Keep the current stage intact through the last GPU upload, so a
   // retry never depends on a partially installed set of textures.
   await new Promise((done,fail)=>{
    window.streetLoad.uploadError=fail;
    apply=installInterior(temp,power,tint,done,{...visitorScene,daylight:meshes,bakedLight,nightLight,circuitMap:lighting});
   }).finally(()=>{window.streetLoad.uploadError=null});
   await frame();
   data.maps=Object.fromEntries(atlas);
   data.daylight=meshes;
   Object.assign(window,{daylight:meshes,bakedLight,nightLight,circuitMap:lighting});
   visitorScene.circuitMap=lighting;
   const old=furnished.objects,objects=[...temp.children];
   for(const o of old)scene.remove(o);
   for(const o of objects)scene.add(o);
   illuminate=apply;
   layout=furnished={...furnished,objects,illuminate};
   media.sync();
   if(courtyard){
    leaves.length=0;
    hinge();
    for(const part of objects){
     if(part.name!=='frontWood'&&part.name!=='frontLever')continue;
     part.geometry.translate(-4.035,0,5.45);
     part.position.set(4.035,0,-5.45);
     part.rotation.y=Math.PI/2;
    }
    window.streetLoad.atDoor=true;
   }else{
    window.streetLoad.atDoor=false;
   }
   dirty=true;
   release(old);
   if(courtyard)opening=swingGate();
   status();
  }
  let opening;
  async function swingGate(){
    const since=performance.now();
    let f=0;
    while(f<1){
     await frame();
     f=reduced.matches||jump?1:Math.min(1,(performance.now()-since)/620);
     for(const {part,angle} of leaves)part.rotation.y=angle*(1-f*f*(3-2*f));
     dirty=true;
    }
    for(const {part} of leaves){
     for(const child of [...part.children]){
      child.geometry.dispose();child.material.dispose();part.remove(child);
     }
    }
    leaves.length=0;
    window.streetLoad.outside=false;status();
  }
  async function resume(){
   if(running)return;
   running=true;error=false;status();panel.hidden=false;
   try{
    if(window.streetLoad.outside&&!opening)await house(true);
    if(window.streetLoad.atDoor)await house(false);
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
  async function prepareStreet(){
   // Upload atlases as each decode finishes, in parallel with the remaining downloads.
   for(const [image,texture] of textures){
    data.decoded.get(image).then(ok=>{if(ok)renderer.initTexture(texture)});
   }
   try{
    renderer.compile(scene,camera);
    sunShadows.render();
    const loaded=await data.imagesReady;
    if(!loaded.every(Boolean))throw Error('Street image unavailable');
    data.decoded.clear();
    lightReady=dirty=true;
   }catch{failed()}
  }
  window.streetLoad={ready,hinge,prepareStreet,outside:true,atDoor:false,
   track(image,texture){textures.set(image,texture)},
   begin(){if(!started){
    started=true;
    arrival.fetchPriority='low';arrival.src='views/Street.jpg';
    requestAnimationFrame(resume);
   }},
   queue(value){jump=value==='0'?null:value;status();return !!jump},
   layout(which){finishChoice?.();layoutChoice=which;return new Promise(done=>finishChoice=done)},
   // Only stop at a real threshold when the next space is still unavailable.
   waiting(p){
    if(this.outside)return p.y>-.18;
    if(this.atDoor)return p.y>5.16 || (p.x<2.59 && p.y>0 && p.y<3.87);
    return p.y>10.25 || (p.x>5.1 && p.y>9.6);
   }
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
