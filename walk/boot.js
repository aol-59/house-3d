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
 async function hasRooms(){
  try{
   const cache=await caches.open('visitor-tour:'+root);
   const keys=new Set((await cache.keys()).map(req=>req.url));
   return [...Object.values(plan.street).flat().map(([url])=>url),...plan.geometry.map(g=>g.file),...Object.values(plan.images).flat().map(([url])=>url)].every(url=>keys.has(new URL(url,root).href));
  }catch{return false}
 }
 return {save,hasRooms};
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
 // Deep links to ground rooms bypass the street and courtyard entirely.
 // Upper-floor links still open on their requested floor with the whole house.
 const packed=location.protocol!=='file:' && typeof DecompressionStream==='function' && typeof Worker==='function';
 const storage=visitorStorage(plan);
 const entrance=packed&&!!window.entranceLoad;
 const direct=packed&&!!window.groundLink;
 const staged=entrance||direct;

 // Leave the bandwidth to the walkable street on a first phone visit.
 let controlled=false;
 try{controlled=!!navigator.serviceWorker?.controller}catch{}
 if(!entrance)arrival.src='views/'+(navigator.onLine===false?'Street':view)+'.jpg';
 else arrival.hidden=true;
 const finishes=Object.entries(plan.images);
 const ground=plan.geometry.filter(g=>g.floor===0);

 if(direct)setLabel('Loading ground floor','جارٍ تجهيز الدور الأرضي');
 if(entrance)setLabel('Loading the street entrance','جارٍ تحميل مدخل المنزل');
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
  // Request the small entry mesh at once, rather than waiting for the
  // worker script to arrive behind several images in the mobile queue.
  const early=staged&&list===plan.gate.geometry?window.entranceLoad:null;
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
   if(early)early.then(blob=>{window.entranceLoad=null;worker.postMessage([{...list[0],blob}])});
   else worker.postMessage(list);
  });
 }
 // Restore the exact source draw order, including translucent surfaces.
 // A split mesh records consecutive runs of original triangle numbers.
 function assemble(parts){
  const groups=[];
  for(const row of parts)(groups[row[7]]??=[]).push(row);
  return groups.filter(Boolean).map(rows=>{
   const out=rows[0].slice(0,7);
   if(rows.length===1)return out;
   for(const slot of [2,4,5,6]){
    if(!out[slot])continue;
    const full=new Uint8Array(rows.reduce((n,r)=>n+r[slot].length,0));
    let k=0;
    for(const r of rows){full.set(r[slot],k);k+=r[slot].length}
    out[slot]=full;
   }
   const pieces=[];
   let base=0,n=0;
   for(const row of rows){
    const count=row[2].length/16;
    const ids=count>65535?new Uint32Array(row[3].buffer):new Uint16Array(row[3].buffer);
    const runs=row[8];
    let start=0;
    for(let i=0;i<runs.length;i+=2){
     const length=(runs[i+1]-runs[i])*3;
     pieces.push({id:runs[i],base,ids,start,length});
     start+=length;
    }
    if(start!==ids.length)throw Error('Incomplete floor geometry');
    base+=count;n+=start;
   }
   const ix=base>65535?new Uint32Array(n):new Uint16Array(n);
   let k=0;
   for(const piece of pieces.sort((a,b)=>a.id-b.id)){
    const {ids,base,start,length}=piece;
    for(let j=start;j<start+length;j++)ix[k++]=base+ids[j];
   }
   out[3]=new Uint8Array(ix.buffer);
   return out;
  });
 }
 // Each texel is present in exactly one lossless plane. Black elsewhere
 // is the identity for addition, including low-order circuit weights.
 function combine(front,...planes){
  const w=front.naturalWidth,h=front.naturalHeight;
  if(w!==4096||h!==4096||planes.some(p=>p.naturalWidth!==w||p.naturalHeight!==h))
   throw Error('Incomplete lighting atlas');
  return {src:planes[planes.length-1].src,upload(texture){
   // Only one temporary surface, even on phones with a small canvas budget.
   // Retain the compressed image sources for WebGL context restoration.
   function send(){
    const canvas=document.createElement('canvas');
    canvas.width=w;canvas.height=h;
    try{
     const ctx=canvas.getContext('2d',{alpha:false,colorSpace:'srgb'});
     ctx.drawImage(front,0,0);
     ctx.globalCompositeOperation='lighter';
     for(const img of planes)ctx.drawImage(img,0,0);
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
   const canvas=renderer.domElement;
   if(texture.restoreAtlas)canvas.removeEventListener('webglcontextrestored',texture.restoreAtlas);
   else texture.addEventListener('dispose',()=>canvas.removeEventListener('webglcontextrestored',texture.restoreAtlas));
   texture.restoreAtlas=send;
   canvas.addEventListener('webglcontextrestored',send);
  }};
 }
 async function fast(){
  // The entrance stays walkable while the saved house is decoded too.
  // No synchronous cache inventory scan on the path to the first frame.
  if(entrance&&controlled)setLabel('Opening the street entrance','جارٍ فتح مدخل المنزل');
  const planes=entrance?Object.entries(plan.gate.maps).map(([k,a])=>[k,[a]]):Object.entries(plan.street);
  const materials=entrance?finishes.filter(([k])=>plan.gate.finishes.includes(k)):finishes;
  const models=entrance?plan.gate.geometry:direct?ground:plan.geometry;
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
    img.fetchPriority=asset[1]>=300000?'high':'low';
    const ready=loadImage(asset,true,img).then(()=>img.decode?.()).then(()=>true,()=>false);
    pending.push(ready);decoded.set(img,ready);
    return img;
   }
   const saved=entrance&&controlled?storage.hasRooms():Promise.resolve(false);
   const bySize=new Map([...images].sort((a,b)=>b[1]-a[1]).map(a=>[a,image(a)]));
   const maps=Object.fromEntries(planes.map(([key,[a]])=>[key,bySize.get(a)]));
   const surfaces=Object.fromEntries(materials.map(([key,list])=>[key,list.map(a=>bySize.get(a))]));
   const initial=await mesh;
   const daylight=direct?assemble(initial):initial;
   // During startup, decompress cached room meshes off the main thread.
   // A first visit never competes with the doorway for bandwidth.
   const cachedMesh=saved.then(ok=>ok?geometry(ground,()=>{}).then(value=>({value}),error=>({error})):null);
   return {daylight,maps,surfaces,decoded,saved,cachedMesh,initial,imagesReady:Promise.all(pending)};
  }
  const [daylight,maps,surfaces]=await Promise.all([
   mesh,
   Promise.all(planes.map(async([key,list])=>[key,combine(...await Promise.all(list.map(a=>loadImage(a))))])),
   Promise.all(materials.map(async([k,v])=>[k,await Promise.all(v.map(asset=>loadImage(asset)))]))
  ]);
  return {daylight:assemble(daylight),maps:Object.fromEntries(maps),surfaces:Object.fromEntries(surfaces)};
 }
 // Preserve the same renderer, shadow casters, controls and walking pose.
 // Switch complete sections between frames, keeping the walker and camera alive.
 function stream(data){
  window.tourReady=false;
  const panel=byId('roomLoad'),msg=byId('roomStatus'),retry=byId('roomRetry');
  const textures=new Map(),parts=[],layers=[],sharedFinishes=new Map();
  let through=direct?0:-1;
  if(direct){parts.push(...data.initial);layers.push(data.maps)}
  data.initial=null;
  function destination(value){
   const floor=places[+value][0][0];
   return floor==='R'?2:floor==='1'?1:0;
  }
  const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve));
  const Arabic=()=>document.documentElement.lang==='ar';
  let finishRooms;
  const ready=new Promise(done=>finishRooms=done);
  let jump=null,layoutChoice=null,finishChoice=null,running=false,error=false,started=false;
  const remaining=finishes.filter(([k])=>!data.surfaces[k]);
  const court=plan.gate.court;
  const courtSize=court.geometry.reduce((s,g)=>s+g.size,0)+Object.values(court.maps).reduce((s,a)=>s+a[1],0);
  const assets=[...remaining.flatMap(([,v])=>v),...Object.values(plan.street).flat()];
  const total=courtSize+plan.geometry.reduce((s,g)=>s+g.size,0)+assets.reduce((s,a)=>s+a[1],0);
  let completed=direct?courtSize+ground.reduce((n,g)=>n+g.size,0)+Object.values(plan.street).reduce((n,list)=>n+list[0][1],0):0;
  let finished=completed;
  function status(){
   const ar=Arabic();
   const stage=jump?(ar?'جارٍ تجهيز الغرفة':'Preparing room'):
    window.streetLoad?.outside?(ar?'جارٍ تجهيز الحوش':'Opening courtyard'):
    through<0?(ar?'جارٍ تجهيز الدور الأرضي':'Loading ground floor'):
    through===0?(ar?'جارٍ تحميل الدور الأول':'Loading first floor'):
    (ar?'جارٍ تحميل السطح':'Loading roof terrace');
   msg.textContent=error?(ar?'تعذّر تحميل الغرف':'Rooms unavailable'):stage+' · '+Math.floor(finished*100/total)+'%';
   retry.textContent=ar?'إعادة المحاولة':'Retry';
   retry.hidden=!error;
  }
  const leaves=[];
  function hinge(){
   if(direct)return;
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
   const keep=new Set([...textures.values(),...Array.from(sharedFinishes.values()).flat()]);
   for(const map of maps)if(!keep.has(map))map.dispose();
  }
  // Start the next transfer when this stage has its bytes. GPU work and
  // gate motion need not occupy an otherwise idle connection.
  let frontPending;
  function prepareFront(){
   return geometry(ground,()=>{}).then(value=>({value}),error=>({error}));
  }
  async function house(courtyard,saved=false,level=0){
   const models=courtyard?court.geometry:plan.geometry.filter(g=>g.floor===level);
   const maps=courtyard?Object.entries(court.maps):Object.entries(plan.street).map(([k,list])=>[k,list[level]]);
   const fabrics=level?[]:saved?remaining:remaining.filter(([key])=>courtyard===(key==='rough_linen'));
   const offset=saved?courtSize:completed;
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
     !courtyard&&frontPending?frontPending.then(({value,error})=>{
      frontPending=null;
      if(error)throw error;
      received+=models.reduce((sum,m)=>sum+m.size,0);update();return value;
     }):geometry(models,(i,n)=>{bytes[i]=n;update()}),
     Promise.all(maps.map(async([k,a])=>[k,await asset(a)])),
     Promise.all(fabrics.map(async([k,pair])=>[k,await Promise.all(pair.map(asset))]))
    ]);
   }finally{attempt.active=false}
   if(courtyard)frontPending??=prepareFront();
   else if(!level)await opening;
   await frame();
   Object.assign(surfaces,Object.fromEntries(materials));
   const rawMeshes=meshes,layer=Object.fromEntries(atlas);
   if(courtyard){
    meshes=[...data.daylight,...meshes];
    atlas=atlas.map(([k,img])=>[k,combine(data.maps[k],img)]);
   }else{
    meshes=assemble(parts.concat(rawMeshes));
    if(level){
     // Already-visible texels never change. Reuse the same five GPU maps
     // and spread uploads over successive frames while the visitor walks.
     for(const pair of atlas){
      const [key,img]=pair;
      const next=combine(...layers.map(layer=>layer[key]),img);
      const tex=textures.get(data.maps[key]);
      await frame();
      next.upload(tex);
      next.resident=tex;
      pair[1]=next;
     }
    }
   }
   const {bakedLight,nightLight,...controls}=Object.fromEntries(atlas);
   const lighting={...visitorScene.circuitMap,...controls};
   const previousTextures=new Map(textures);
   textures.clear();
   const temp=new THREE.Group();
   let apply;
   // Keep the current stage intact through the last GPU upload, so a
   // retry never depends on a partially installed set of textures.
   await new Promise((done,fail)=>{
    window.streetLoad.uploadError=fail;
    apply=installInterior(temp,power,tint,done,{...visitorScene,daylight:meshes,bakedLight,nightLight,circuitMap:lighting,sharedFinishes});
   }).catch(error=>{
    textures.clear();
    for(const [src,tex] of previousTextures)textures.set(src,tex);
    release(temp.children);
    throw error;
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
    if(saved){window.streetLoad.outside=false;leaves.length=0}
    through=level;
    parts.push(...rawMeshes);layers.push(layer);
    if(jump&&destination(jump)<=through){menu.value=jump;jump=null;start()}
   }
   media.sync();
   dirty=true;
   completed=finished;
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
    if(window.streetLoad.outside&&!opening){
     // A complete local copy can go straight to the ground floor. This
     // avoids a second atlas upload and an extra courtyard scene rebuild.
     const saved=await data.saved;
     if(saved&&data.cachedMesh){
      frontPending=data.cachedMesh;
      data.cachedMesh=null;
     }
     await house(!saved,saved);
    }
    if(window.streetLoad.atDoor)await house(false);
    while(through<2)await house(false,false,through+1);
   }catch(e){
    console.warn('Floor loading interrupted',e);
    running=false;error=true;status();return;
   }
   panel.hidden=true;
   removeEventListener('houselanguage',status);
   retry.onclick=null;
   window.streetLoad=null;finishRooms();
   window.tourReady=true;
   arrival.src='views/Street.jpg';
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
  window.streetLoad={ready,hinge,prepareStreet,outside:entrance,atDoor:false,
   get floor(){return through},
   track(image,texture){textures.set(image,texture)},
   begin(){if(!started){
    started=true;
    arrival.fetchPriority='low';
    requestAnimationFrame(resume);
   }},
   queue(value){jump=value!=='0'&&destination(value)>through?value:null;status();return !!jump},
   layout(which){finishChoice?.();layoutChoice=which;return new Promise(done=>finishChoice=done)},
   // Only stop at a real threshold when the next space is still unavailable.
   waiting(p){
    if(this.outside)return p.y>-.18;
    if(this.atDoor)return p.y>5.16 || (p.x<2.59 && p.y>0 && p.y<3.87);
    return (p.layer>=3?p.layer-2:p.layer)>through;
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
