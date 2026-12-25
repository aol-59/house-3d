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
 const images=[...Object.values(plan.images).flat(),...Object.values(plan.maps)];
 const size=images.reduce((s,[,n])=>s+n,0)+plan.geometry.reduce((s,x)=>s+x.size,0);
 const chunks=plan.geometry.map(()=>0);
 let received=0;
 function progress(){
  const ratio=(received+chunks.reduce((a,b)=>a+b,0))/size;
  bar.value=Math.min(100,Math.floor(100*ratio));
  percent.textContent=bar.value+'%';
  if(bar.value===100)setLabel('Preparing the 3D view','جارٍ تجهيز المشهد ثلاثي الأبعاد');
 }
 function loadImage([src,bytes]){
  return new Promise((ok,fail)=>{
   const img=new Image();
   img.decoding='async';
   img.onerror=()=>{img.onerror=fail;img.src=src};
   img.onload=()=>{received+=bytes;progress();ok(img)};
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
   Promise.all(Object.entries(plan.maps).map(async([k,v])=>[k,await loadImage(v)])),
   Promise.all(Object.entries(plan.images).map(async([k,v])=>[k,await Promise.all(v.map(loadImage))]))
  ]);
  return {daylight,maps:Object.fromEntries(maps),surfaces:Object.fromEntries(surfaces)};
 }
 const packed=location.protocol!=='file:' && typeof DecompressionStream==='function' && typeof Worker==='function';
 const assets=packed?fast().catch(()=>null):Promise.resolve(null);
 return async function start(){
  try{
   const data=await assets;
   if(data){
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
