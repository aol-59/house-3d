// Blender measurements plus the adjustable skylit majlis. Seat envelopes are measured over
// the upholstery, floor to top. Component cut sizes use the nominal cushions
// in src/seating.py and src/rooms.py before rotation and fabric wrinkles.
function installFurnitureSizes(panel,refresh,spans,roomAt){
 const t=(en,ar)=>houseLanguage.arabic?ar:en;
 const cm=()=>t('cm','سم');
 const num=v=>Number((100*v).toFixed(1));
 const parts=[
  ['Base','القاعدة'],['Seat pad','وسادة المقعد'],['Back','مسند الظهر'],
  ['Armrest','مسند اليد'],['Pillow','المخدة']
 ];
 const sofa=(name,ar,count,center,size,turn,view,details)=>({
  name,ar,count,center,size,turn,view,details:()=>details.map(([n,...s],i)=>[...parts[i],s.join(' × '),n])
 });
 // Each centre is in plan coordinates (east, north, up). Local axes are
 // width, depth and height, with positive local depth toward the back.
 const majlis=[
  sofa('Back seating','الجلسة الخلفية',3,[6.506,16.668,.436],[2.426,.687,.872],0,[6.68,12.38],
    [[1,236.2,57.4,9.2],[3,80.3,66.9,19.4],[3,80.3,21,63.6],[2,16,53,21.1],[2,41,17.8,41]]),
  sofa('Long seating','الجلسة الطويلة',5,[7.394,14.421,.429],[3.802,.690,.858],-90,[5.41,14.30],
    [[1,373.7,60.1,8.4],[5,74.2,68,19.4],[5,74,20.7,61.9],[4,15.7,52.3,20.9],[2,43.3,18.4,40.9]]),
  sofa('Window seating','جلسة النافذة',2,[5.5235,12.86,.4065],[1.339,.632,.813],90,[6.41,15.68],
    [[1,129.3,55.7,10],[2,65,62.4,19],[2,65,17.3,55.9],[2,11.3,52.7,21.7],[2,45.5,19.1,32.8]]),
  {name:'Sadu rug',ar:'سجادة السدو',center:[6.297,14.108,.011],size:[1.666,2.899,.019],view:[6.41,16.10],
   details:()=>[['Without fringe','بدون الهدب','166.6 × 277.8'],['With fringe','مع الهدب','166.6 × 289.9']]},
  {name:'Coffee table',ar:'طاولة القهوة',center:[6.846,15.083,.185],size:[.462,.462,.318],round:true,view:[6.26,14.12],
   details:()=>[['Tray diameter','قطر الصينية','46.2'],['Base across','عرض القاعدة','38'],['Top above floor','السطح عن الأرض','34.4']]},
  {name:'TV',ar:'التلفزيون',head:[.107,0],size:[.911,.078,.524],view:[6.84,14.31],
   details:()=>[['Screen glass','زجاج الشاشة','88.6 × 49.9'],['Screen diagonal','قطر الشاشة',t('40 in','40 بوصة')],...poseInfo()]},
  {name:'Floor stand',ar:'حامل التلفزيون',round:true,view:[6.84,14.31],
   details:()=>[['Base diameter','قطر القاعدة','50.6'],['Pivot range','نطاق الارتفاع','92 – 144'],...poseInfo()]},
  {name:'Soundbar',ar:'مكبر الصوت',head:[.113,-.308],size:[.631,.080,.066],view:[6.84,14.55],
   details:()=>[['Centre above floor','المركز عن الأرض',num(frame(7).position.y)],...poseInfo()]}
 ];
 let catalog={...furnishingData,2:majlis},occupied=()=>false;
 function additions(records,blocked){
  catalog={...furnishingData,2:majlis};
  if(layout.family){
   catalog[3]=catalog[3].map(o=>o.name==='Coffee table'?{...o,size:[.881,.881,o.size[2]]}:o);
   records=layout.family;blocked=()=>false;
   if(layout.atelier)atelierCatalog(catalog);
  }
  for(const record of records)catalog[record.room]=[...(catalog[record.room]||[]),record];
  occupied=blocked;roomID='';
 }
 let roomID='',items=[];
 const normalize=id=>String(id===6?3:id);
 const zone=id=>id==='bath'?[0,'Driver bathroom']:zones[id-1];
 function setRoom(id){
  id=normalize(id);
  if(roomID===id)return;
  roomID=id;items=catalog[id]||[];index=0;down=null;expanded=false;
 }
 function roomOptions(){
  const t=houseLanguage.t;
  return ['Ground floor','First floor','Roof floor'].map((name,level)=>{
   const options=Object.keys(catalog).filter(id=>zone(id)[0]===level).map(id=>
    '<option value="'+id+'">'+t(zone(id)[1])+'</option>').join('');
   return '<optgroup label="'+t(name)+'">'+options+'</optgroup>';
  }).join('');
 }
 function poseInfo(){
  return [['Pivot above floor','ارتفاع المحور',$('standHeight').value],['Swivel / tilt','الدوران / الميل',$('standSwivel').value+'° / '+$('standTilt').value+'°']];
 }
 function frame(i){
  const item=items[i],m=new THREE.Matrix4(),height=+$('standHeight').value/100;
  if(item.head){
   const rad=Math.PI/180;
   m.makeTranslation(5.55,height,-15.18).multiply(new THREE.Matrix4().makeRotationY($('standSwivel').value*rad))
    .multiply(new THREE.Matrix4().makeRotationZ($('standTilt').value*rad))
    .multiply(new THREE.Matrix4().makeTranslation(...item.head,0)).multiply(new THREE.Matrix4().makeRotationY(Math.PI/2));
  }else{
   const [x,y,z]=item.center||[5.55,15.18,height/2];
   m.makeRotationY((item.turn||0)*Math.PI/180).setPosition(x,z,-y);
  }
  const size=item.size||[.506,.506,height];
  return {m,position:new THREE.Vector3().setFromMatrixPosition(m),size};
 }
 let index=0,down=null,lastPose='',expanded=false;
 const query=new URLSearchParams(location.search);
 let requested=query.get('measure')==='furniture'&&query.get('dimensions')!=='off';
 const toggle=document.createElement('button');
 toggle.id='measureFurniture';toggle.type='button';$('dimensions').after(toggle);
 function available(){return window.tourReady!==false&&items.length>0&&layout===furnished}
 function active(){return available()&&requested}
 function setMode(on){
  requested=on;expanded=false;
  if(location.protocol!=='file:'){
   const u=new URL(location.href);
   u.searchParams.set('dimensions','on');
   if(on)u.searchParams.set('measure','furniture');else u.searchParams.delete('measure');
   history.replaceState(null,'',u);
  }
  settings(false);refresh();
 }
 toggle.onclick=()=>setMode(!active());
 function sync(enabled){
  if(!enabled)requested=false;
  toggle.hidden=!available();
  toggle.textContent=active()?t('Room dimensions','أبعاد الغرفة'):t('Furniture sizes','مقاسات الأثاث');
  panel.classList.toggle('pieceMode',active());
 }
 function addButton(){
  if(!available())return;
  const b=document.createElement('button');b.id='pieceStart';b.type='button';
  b.textContent=t('Furniture sizes','مقاسات الأثاث');b.onclick=()=>setMode(true);panel.append(b);
 }
 // Stay inside the selected room and off the furniture. Prefer a view
 // from the front, leaving space around the projected measurement lines.
 function viewpoint(i,level){
  const item=items[i];
  if(item.view&&!occupied(level,...item.view)&&nav.clear(level,...item.view))return item.view;
  const exterior=roomID==='1';
  const [a,b,c,d]=exterior?(item.custom?[.2,.2,7.85,5.15]:i<2?[2.65,3.95,4.56,5.19]:[5.99,7.94,7.85,11.86]):spans[roomID];
  const {position:p,size:[w,depth,height]}=frame(i),angle=(item.turn||0)*Math.PI/180;
  const front=item.round||/rug|table|mat$/i.test(item.name)?0:.86;
  const ideal=Math.max(1.18,w*.9,height*1.25,depth*.8);
  let best=Infinity,result;
  for(let u=a+.14;u<c;u+=.125)for(let v=b+.14;v<d;v+=.125){
   const dx=u-p.x,dy=v+p.z,dist=Math.hypot(dx,dy);
   const dot=(dx*Math.sin(angle)-dy*Math.cos(angle))/(dist||1);
   const score=Math.abs(dist-ideal)+front*(1-dot)+(dist<.58?5:0);
   if(score>=best||!nav.clear(level,u,v)||occupied(level,u,v))continue;
   const id=1+zones.findIndex(([f,,rects])=>f===level&&(!rects.length||rects.some(([l,b,r,t])=>u>=l&&u<r&&v>=b&&v<t)));
   if(normalize(roomAt(id,u,v,level))!==roomID)continue;
   best=score;result=[u,v];
  }
  return result;
 }
 function select(i,focus){
  if(focus){
   const level=zone(roomID)[0],view=viewpoint(i,level);
   if(!view)return false;
   const [u,v]=view,p=frame(i).position;
   seated=false;walker=nav.at(u,v,level);syncPosition();h=eyeTarget();
   yaw=Math.atan2(p.x-u,-p.z-v);
   pitch=clampPitch(Math.atan2(p.y-h,Math.hypot(p.x-u,-p.z-v)));
  }
  index=i;dirty=true;render();return true;
 }
 function render(){
  const item=items[index],ar=houseLanguage.arabic;
  const stand=roomID==='2'&&index===6,flat=/rug|mat$/i.test(item.name);
  const axes=item.round?[t('Diameter','القطر'),t(stand?'Pivot height':'Height',stand?'المحور':'الارتفاع')]:
    [t('Width','العرض'),t(flat?'Length':'Depth',flat?'الطول':'العمق'),t(flat?'Thickness':'Height',flat?'السماكة':'الارتفاع')];
  const dims=frame(index).size.map(num);
  if(item.round)dims.splice(1,1);
  const options=items.map((o,i)=>'<option value="'+i+'">'+(ar?o.ar:o.name)+(o.count?' · '+(ar&&o.count===2?'مقعدان':o.count+' '+t('seats','مقاعد')):'')+'</option>').join('');
  const rows=item.details?item.details():[...item.parts,
   ['Top above floor','ارتفاع السطح عن الأرض',num(item.center[2]+item.size[2]/2-zone(roomID)[0]*stairs.H)],
   ['Bottom above floor','ارتفاع القاعدة عن الأرض',num(Math.max(0,item.center[2]-item.size[2]/2-zone(roomID)[0]*stairs.H))]];
  const details=rows.map(([en,a,v,n])=>'<div><span>'+t(en,a)+(n?' × '+n:'')+'</span><bdi dir="ltr">'+v+'</bdi></div>').join('');
  panel.innerHTML='<div dir="'+(ar?'rtl':'ltr')+'"><div class="pieceTitle"><b>'+t('Furniture · ≈ cm','الأثاث · سم تقريباً')+'</b><button id="pieceExit">'+t('Room','الغرفة')+' ↗</button></div>'+
   '<select id="pieceRoom" aria-label="'+t('Room','الغرفة')+'">'+roomOptions()+'</select>'+
   '<select id="piecePick" aria-label="'+t('Focus on furniture','عرض قطعة الأثاث')+'">'+options+'</select>'+
   '<div class="pieceNums" aria-live="polite">'+axes.map((a,i)=>'<span>'+a+'<strong dir="ltr">'+dims[i]+'</strong></span>').join('')+'</div>'+
   '<div class="pieceTools"><button id="pieceLook">'+t('Focus','توجيه')+'</button><button id="pieceMore" aria-expanded="'+expanded+'">'+t('Details','التفاصيل')+(expanded?' −':' +')+'</button></div>'+
   '<div id="pieceParts" '+(expanded?'':'hidden')+'>'+details+
   (item.parts?.length?'<small>'+t('Typical part · W × D × H','مقاس القطعة التقريبي · عرض × عمق × ارتفاع')+'</small>':'')+
   (item.count?'<small>'+t('Each part · W × D × H. Seat top ≈ 28 cm.','لكل قطعة · عرض × عمق × ارتفاع. سطح المقعد نحو ٢٨ سم.')+'</small>':'')+'</div>'+
   '<small>'+t('Tap a piece to measure it','اضغط على الأثاث لعرض المقاسات')+'</small></div>';
  $('pieceRoom').value=roomID;
  $('pieceRoom').onchange=e=>{
   const old=roomID,previous=index;
   setRoom(e.target.value);
   if(!select(0,true)){setRoom(old);select(previous,false)}
  };
  $('piecePick').value=index;
  $('piecePick').onchange=e=>select(+e.target.value,true);
  $('pieceExit').onclick=()=>setMode(false);
  $('pieceLook').onclick=()=>select(index,true);
  $('pieceMore').onclick=()=>{dirty=true;expanded=!expanded;$('pieceParts').hidden=!expanded;$('pieceMore').setAttribute('aria-expanded',expanded);$('pieceMore').textContent=t('Details','التفاصيل')+(expanded?' −':' +')};
  lastPose=pose();
 }
 const pose=()=>['standHeight','standSwivel','standTilt'].map(k=>$(k).value).join('/');
 // Use local pick volumes, since the walk exporter batches meshes by material.
 // Catch a tap before the normal TV power handler, leaving drags untouched.
 const ray=new THREE.Raycaster();
 canvas.addEventListener('pointerdown',e=>{
  if(active()&&e.isPrimary&&!panel.hidden&&panel.getClientRects().length)down=[e.pointerId,e.clientX,e.clientY];
 },true);
 canvas.addEventListener('pointercancel',()=>down=null,true);
 window.addEventListener('pointerup',e=>{
  if(!down||down[0]!==e.pointerId)return;
  const [,u,v]=down;down=null;
  if(!active()||e.target!==canvas||Math.hypot(u-e.clientX,v-e.clientY)>5)return;
  const r=canvas.getBoundingClientRect();
  ray.setFromCamera({x:2*(u-r.left)/r.width-1,y:1-2*(v-r.top)/r.height},camera);
  let winner=-1,best=Infinity;
  items.forEach((item,i)=>{
   const {m,size:[w,d,h]}=frame(i);
   const local=ray.ray.clone().applyMatrix4(m.invert());
   // Pick the pole and foot separately so the stand cannot mask the TV.
   function boxHit(width,depth,bottom,top){
    const box=new THREE.Box3(new THREE.Vector3(-width/2,bottom,-depth/2),new THREE.Vector3(width/2,top,depth/2));
    const hit=local.intersectBox(box,new THREE.Vector3());
    if(!hit)return;
    const dist=local.origin.distanceTo(hit);
    if(dist<best){best=dist;winner=i}
   }
   if(roomID==='2'&&i===6){
    boxHit(w,d,-h/2,-h/2+.056);
    boxHit(.106,.106,-h/2,h/2);
   }else boxHit(w,d,-h/2,h/2);
   if(roomID==='2'&&i===4)boxHit(.18,.18,h/2,h/2+.26);
  });
  if(winner>=0){e.stopImmediatePropagation();select(winner,false)}
 },true);
 function edges(project,segment,w,h){
  if(roomID==='2'&&index>=5&&lastPose!==pose())render();
  const {m,size}=frame(index),[width,depth,height]=size;
  const at=(a,b,c)=>new THREE.Vector4(a,c,-b,1).applyMatrix4(m).applyMatrix4(project);
  const local=camera.position.clone().applyMatrix4(m.clone().invert());
  const side=Math.sign(local.x)||1,near=local.z>0?-1:1;
  const W=width/2,D=depth/2,H=height/2;
  const out=[[],[],[]];
  function add(axis,a,b){
   const e=segment(a,b,w,h);
   if(e)out[axis].push(e);
  }
  if(items[index].round){
   const angle=Math.atan2(local.x,local.z),dx=W*Math.cos(angle),dy=W*Math.sin(angle);
   const floor=roomID==='2'&&index===6?-H+.054:H;
   add(0,at(-dx,-dy,floor),at(dx,dy,floor));
   for(const sign of [-1,1])add(2,at(dx*sign,dy*sign,-H),at(dx*sign,dy*sign,H));
  }else{
   for(const z of [H,-H]){
    add(0,at(-W,near*D,z),at(W,near*D,z));
    add(1,at(side*W,-D,z),at(side*W,D,z));
   }
   for(const a of [-side,side])add(2,at(a*W,near*D,-H),at(a*W,near*D,H));
   // A narrow view may crop both ends. Keep the same extents through
   // the visible centre of the piece instead of shortening the dimension.
   if(!out[0].some(e=>e.length>25))add(0,at(-W,0,H),at(W,0,H));
   if(!out[1].some(e=>e.length>25))add(1,at(0,-D,H),at(0,D,H));
   if(!out[2].some(e=>e.length>25))add(2,at(0,near*D,-H),at(0,near*D,H));
  }
  return out.map((list,i)=>({list,text:num(size[i])+' '+cm()}));
 }
 return {additions,setRoom,active,available,sync,render,addButton,edges,requested:()=>requested};
}
