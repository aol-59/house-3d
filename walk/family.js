// Local comparison. No model, journal or paired-home writes for the preview.
function installFamily(url){
 const t=(en,ar)=>houseLanguage.arabic?ar:en;
 const option=$('comfort'),guide=$('familyGuide'),dialog=document.createElement('dialog');
 dialog.id='familyPanel';dialog.setAttribute('aria-labelledby','familyTitle');document.body.append(dialog);
 const stops=[
  ['Front majlis','مجلس المدخل','88 cm coffee table','طاولة قهوة بقطر ٨٨ سم',0,3.85,7.85,1.70,9.10,.56],
  ['Toy baskets','سلال الألعاب','Behind the short sofa','خلف الكنبة القصيرة',0,2.55,5.93,1.79,6.5,.38],
  ['Dining','غرفة الطعام','Removable homework tray','صينية واجبات على طاولة الثمانية',0,4.27,14.23,3.07,15.28,.84],
  ['Kitchen','المطبخ','Microwave above the oven','ميكروويف فوق الفرن',0,5.79,19.83,6.51,18.0,1.34],
  ['Coffee','ركن القهوة','On the side counter','ماكينة على السطح الجانبي',0,5.94,19.40,4.68,20.44,1.02],
  ['Dishwasher','غسالة الصحون','Below the worktop','تحت سطح العمل',0,5.78,20.76,7.21,20.57,.68],
  ['Upstairs lounge','جلسة الدور الأول','Reading and charging','طاولة للقراءة وشحن الجوال',1,3.16,16.98,4.22,16.1,.64],
  ['Bedroom 4','غرفة ٤','Low library and baskets','مكتبة منخفضة وسلال',1,2.91,13.03,1.69,14.24,.47],
  ['Bedroom 2','غرفة ٢','Study desk and stool','مكتب ومقعد للدراسة',1,5.47,18.39,6.87,17.78,.72],
  ['Terrace lounge','صالة السطح','Footstool for film nights','مسند قدم لجلسة السينما',2,3.99,13.69,2.33,14.65,.49],
  ['Laundry','غرفة الغسيل','Stacked pair and vacuum','غسالة ونشافة وحامل للمكنسة',2,5.09,19.04,5.00,21.35,.91],
  ['Dressing room','غرفة الملابس','School storage under the window','سلال المدرسة تحت النافذة',1,1.7,6.82,1.44,4.65,.38],
  ['Skylit majlis','مجلس السكاي لايت','Story cushion and books','وسادة للقصص والقراءة',0,6.26,14.04,6.28,15.94,.58]
 ];
 // Optional equipment tour. Each target is expressed in plan metres.
 const points=[
  ['Sink leak sensor','حساس تسرب الحوض',0,5.47,20.29,4.989,21.062,.021],
  ['Dishwasher leak sensor','حساس تسرب غسالة الصحون',0,6.27,20.40,7.147,21.002,.021],
  ['Laundry leak sensor','حساس تسرب الغسالة',2,5.04,19.84,4.613,20.895,.021],
  ['Terrace door contact','حساس باب السطح',2,3.69,13.19,3.375,11.916,2.115],
  ['Gate location study · upstairs','موضع مقترح لحاجز الدرج بالأول',1,1.94,16.64,1.955,17.98,.50],
  ['Gate location study · roof','موضع مقترح لحاجز درج السطح',2,1.94,16.64,1.955,17.98,.50]
 ];
 const marker=document.createElement('span');marker.id='familyMarker';marker.hidden=true;
 document.body.append(marker);
 let timer;
 function clearMarker(){clearTimeout(timer);marker.hidden=true}
 function highlight(i){
  const [en,ar,level,u,v,tx,ty,tz]=points[i];
  if(!move(level,u,v,tx,ty,tz))return;
  marker.hidden=false;marker.textContent=t(en,ar);
  timer=setTimeout(clearMarker,5500);
 }
 for(const event of ['pointerdown','keydown','resize'])addEventListener(event,clearMarker,true);
 // Light levels in percent. Unlisted circuits are off for the scene.
 const scenes=[
  ['School morning','صباح المدرسة',{3:45,6:55,7:90,8:100,11:80,12:65,13:90,14:65,17:85,18:85,20:80,21:75},[7,17,18],[],false],
  ['Home','لمّة العائلة',{2:65,3:78,6:60,7:70,8:90,11:65,12:60,20:45,21:65,23:55},[3,7,21],[3],false],
  ['Guests','ضيوف',{1:90,2:85,3:100,4:90,5:90,6:95,7:65,8:85,11:50,12:60,21:65},[],[],true],
  ['Cinema','سينما السطح',{11:30,20:18,21:18,23:12,28:28},[],[23],true],
  ['Bedtime','وقت النوم',{4:16,5:16,11:25,12:15,16:18,19:18,20:15,21:15,28:12},[],[],true],
  ['Away','سفر',{1:35},[],[],true]
 ];
 let variant=null,preview=null,chosen=-1,wasFamily=false;
 async function load(){
  if(variant)return variant;
  option.setAttribute('aria-busy','true');labels();
  try{
   if(!window.familyLayout)window.familyLayout=await loadVisitorFamily(url);
   const data=window.familyLayout,temp=new THREE.Group();
   let illuminate;
   await new Promise((resolve,reject)=>{
    const timeout=setTimeout(()=>reject(Error('Family texture timeout')),120000);
    illuminate=installInterior(temp,power,tint,()=>{clearTimeout(timeout);resolve()},data);
   });
   variant={objects:[...temp.children],illuminate,nav:createNavigation(stairs,data.masks.map(unpack)),
    circuitMap:data.circuitMap,family:data.items.map(o=>({...o,parts:[]}))};
   return variant;
  }finally{option.removeAttribute('aria-busy');labels()}
 }
 function refresh(){
  privacy.refresh();lights.draw();media.sync();dirty=true;
 }
 function reset(){
  if(!preview)return;
  power.set(preview.power);tint.set(preview.tint);
  Object.assign(privacy.state,preview.privacy);
  for(const [screen,on] of preview.tv)screen.on=on;
  if(preview.door)Object.assign(doorsUI.doors[0],preview.door);
  preview=null;chosen=-1;refresh();
 }
 function routine(n){
  reset();
  if(n<0)return;
  const [en,ar,levels,open,tv,privateRoom]=scenes[n];
  const orig=new Map([...media.screens.values()].map(screen=>[screen,screen.on]));
  preview={power:power.slice(),tint:tint.slice(),privacy:{...privacy.state},tv:orig};
  for(let id=1;id<=zones.length;id++){
   power[id]=+!!levels[id];
   tint.fill((levels[id]||100)/100,3*id,3*id+3);
  }
  for(const key of Object.keys(privacy.state)){
   if(key.startsWith('shade'))privacy.state[key]=open.includes(Number(key.slice(5)))?100:0;
  }
  privacy.state.privacyEntry=privacy.state.privacyFamily=+privateRoom;
  for(const screen of orig.keys())screen.on=false;
  for(const id of tv)media.screens.get(id).on=true;
  const door=doorsUI.doors[0];
  if((n===1||n===2)&&!(walker.layer===0&&Math.abs(y-door.at)<.32)){
   preview.door={hold:door.hold,goal:door.goal};door.goal=+(n===1);door.hold=n===2;
  }
  chosen=n;refresh();notice(t(en,ar));
 }
 function activate(next){
  wasFamily=!!layout.family;
  if(wasFamily)reset();
  furnished=next.family?next:baseline;
 }
 function sync(){
  option.setAttribute('aria-pressed',String(!!layout.family));
  if(layout.family||wasFamily)measures.additions([],()=>false);
  labels();
 }
 function labels(){
  newButton.textContent=t('Current','الحالي');
  option.textContent=option.hasAttribute('aria-busy')?t('Preparing…','جارٍ التجهيز…'):t('Family comfort','راحة العائلة');
  guide.title=t('Explore changes and scenes','جولة التغييرات والأوضاع');
  guide.setAttribute('aria-label',guide.title);
  guide.innerHTML='<svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><path d="M7 5h10M7 10h10M7 15h10M3 5h.2M3 10h.2M3 15h.2"/></svg><span>'+t('Explore','الجولة')+'</span>';
  $('comparison').setAttribute('aria-label',t('Compare designs','مقارنة التصاميم'));
 }
 function move(level,u,v,tx,ty,tz){
  clearMarker();
  if(!nav.clear(level,u,v)){notice(t('View unavailable','تعذر الانتقال'));return}
  settings(false);seated=false;keys.clear();menu.value='jump';origin=[u,v];
  walker=nav.at(u,v,level);syncPosition();h=eyeTarget();
  yaw=Math.atan2(tx-u,ty-v);pitch=Math.atan2(level*stairs.H+tz-h,Math.hypot(tx-u,ty-v));dirty=true;
  return true;
 }
 function visit(index){
  const [en,ar,,, ...coords]=stops[index];
  if(move(...coords))notice(t(en,ar));
 }
 async function ensure(){
  if(!layout.family)await changeLayout('comfort');
  return !!layout.family;
 }
 function show(){
  keys.clear();
  dialog.innerHTML='<div class="familyTop"><h2 id="familyTitle">'+t('Family comfort','راحة العائلة')+'</h2><button id="familyClose" aria-label="'+t('Close','إغلاق')+'">×</button></div>'+
   '<p>'+t('Choose a view, then switch to Current to compare from the same spot.','اختر مشهدًا ثم اضغط «الحالي» للمقارنة من نفس المكان.')+'</p>'+
   '<div class="familyGrid">'+stops.map(([en,ar,a,b],i)=>'<button data-stop="'+i+'"><b>'+t(en,ar)+'</b><small>'+t(a,b)+'</small></button>').join('')+'</div>'+
   '<details><summary>'+t('Find sensors and stair gate locations','مواقع الحساسات وحواجز الدرج')+'</summary><div class="familyGrid">'+
   points.map(([en,ar],i)=>'<button data-point="'+i+'">'+t(en,ar)+'</button>').join('')+'</div></details>'+
   '<p class="familyNote">'+t('The three leak sensors and the terrace door contact are placement studies. Appliance sizes and connections need site checks.','مواضع حساسات التسرب الثلاثة وحساس باب السطح مقترحة. تحتاج مقاسات الأجهزة وتوصيلاتها إلى تحقق ميداني.')+'</p>'+
   '<h3>'+t('Lighting and privacy','الإضاءة والخصوصية')+'</h3><div class="familyModes">'+
   scenes.map(([en,ar],i)=>'<button data-mode="'+i+'" aria-pressed="'+(chosen===i)+'">'+t(en,ar)+'</button>').join('')+
   '</div><p>'+t('Local previews only. Sun time stays unchanged. Leaving Family comfort restores the previous settings.','معاينة محلية بنفس توقيت الشمس. ترجع الإعدادات السابقة عند مغادرة «راحة العائلة».')+'</p>'+
   (preview?'<button data-mode="-1">'+t('Reset preview','إلغاء معاينة الوضع')+'</button>':'');
  dialog.showModal();dialog.scrollTop=0;
 }
 dialog.onkeydown=e=>e.stopPropagation();
 dialog.onclick=async e=>{
  const b=e.target.closest('button');if(!b)return;
  dialog.close();
  if(b.id==='familyClose'||!await ensure())return;
  if(b.hasAttribute('data-point'))highlight(+b.dataset.point);
  else if(b.hasAttribute('data-stop'))visit(+b.dataset.stop);else routine(+b.dataset.mode);
 };
 option.onclick=()=>layout.family?show():ensure();
 guide.onclick=show;
 addEventListener('houselanguage',labels);labels();
 return {load,activate,sync,visit,highlight,start:async()=>{if(await ensure()&&openAt.has('stop')&&stops[+openAt.get('stop')])visit(+openAt.get('stop'))}};
}
