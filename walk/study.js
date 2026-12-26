// Plan metres, north up. Electric illuminance is independent of display exposure.
function createStudy(dimFor=()=>1){
 const t=(en,ar)=>houseLanguage.arabic?ar:en;
 const names={'Downlight':'إضاءة سقفية','Wall light':'إضاءة جدارية','Pendant':'إضاءة معلقة','Reading lamp':'مصباح القراءة','Counter lights':'إنارة سطح المطبخ','Tree uplight':'إضاءة الشجرة','Lantern':'فانوس','Bedside lamp':'مصباح السرير','Floor lamp':'مصباح أرضي','Back strip':'الشريط الخلفي','Console strip':'شريط الخزانة','Slat lighting':'إضاءة الشرائح','Side strip':'شريط جانبي','Picture light':'إضاءة اللوحة','Desk strip':'شريط المكتب','Media strip':'شريط التلفزيون','Shelf lighting':'إضاءة الرف','Accent':'إضاءة ديكور'};
 const fields=new Map(),planes=Array.from({length:7},()=>new THREE.Vector4());
 let solo=null,opened=false,room='',picked='',cell=-1,level=1,last='',activeField=null;
 // Optional 1-based fixture in the initial room only. No saved settings change.
 let initialSolo=Number(new URLSearchParams(location.search).get('solo'));
 const options=new Map(),levels=[.05,.81,.92],scales=new Map();
 function key(f){return [f.room,f.kind,...f.src[0].slice(0,3)].join('/')}
 function factor(f){
  return (solo&&solo!==key(f))?0:scales.get(key(f))??1;
 }
 function field(data){
  const list=data.catalog;
  const bytes=new Float32Array(128*2*4);
  const tex=new THREE.DataTexture(bytes,128,2,THREE.RGBAFormat,THREE.FloatType);
  tex.needsUpdate=true;
  list.forEach((f,i)=>{
   f.id=i+1;f.key=key(f);
   f.center=[0,1,2].map(k=>f.src.reduce((a,b)=>a+b[k],0)/f.src.length);
   bytes.set(f.center,512+4*f.id);
  });
  function nearest(id,u,v,w){
   let best=Infinity,win;
   for(const f of list)if(f.room===id)for(const [a,b,c] of f.src){
    const d=(u-a)**2+(v-b)**2+(w-c)**2;
    if(d<best){best=d;win=f}
   }
   return win;
  }
  function sync(on){
   let changed=false;
   for(const f of list){
    const value=on[f.room]*factor(f);
    for(let j=0;j<3;j++){
     const i=f.id*4+j,v=Math.fround(value*tint[3*f.room+j]);
     if(bytes[i]!==v){bytes[i]=v;changed=true}
    }
   }
   if(changed)tex.needsUpdate=true;
  }
  function gain(id,src){
   if(src)return factor(src);
   return list.some(f=>f.room===id&&factor(f)>0)?1:0;
  }
  const api={list,grid:data.grid,uniforms:{lightState:{value:tex},slides:{value:planes}},sync,gain,nearest};
  fields.set(data,api);return api;
 }
 function slidePositions(){
  ['divider','bath','bed','driver','shower','gamingBath','suite'].forEach((name,i)=>{
   const d=doorsUI.doors.find(v=>v.key===name),p=planes[i];
   // The split divider has two stacks and a clear centre opening.
   if(name==='suite'){
    p.set(d.at,d.lo+d.value*d.travel,d.hi,layout.atelier?d.h+stairs.H:0);
    return;
   }
   if(d.split)p.set(d.at,(d.hi+d.lo)/2,d.value*d.travel,d.h);
   else p.set(d.at,d.lo+d.value*d.travel,d.hi+d.value*d.travel,d.h+d.level*stairs.H);
  });
 }
 function visible(pt,f){
  const src=f.center;
  for(let i=0;i<planes.length;i++){
   const p=planes[i],k=i===2?0:1;
   if((pt[k]-p.x)*(src[k]-p.x)>=0)continue;
   const u=(p.x-pt[k])/(src[k]-pt[k]);
   const a=pt[1-k]+(src[1-k]-pt[1-k])*u,z=pt[2]+(src[2]-pt[2])*u;
   if(z>=p.w||z<(i===5?6.6:i===6?stairs.H:0))continue;
   if(i===0?(a>=.64&&a<=4.36&&Math.abs(a-p.y)>=p.z):(a>=p.y&&a<=p.z))return false;
  }
  return true;
 }
 function switchPanel(show){
  if(show&&document.body.classList.contains('editingDesign'))$('designClose').click();
  opened=show;last='';dirty=true;
  $('luxPanel').hidden=!show;
  document.body.classList.toggle('meterOpen',show);
  if(!show){solo=null;return}
  settings(false);lights.open(false);sunClock?.show(false);
  room='';cell=-1;
 }
 function install(){
  const b=document.createElement('button');b.id='meterOpen';$('dimensions').before(b);
  const c=document.createElement('button');c.id='meterShortcut';$('lightPanel').querySelector('.floors').before(c);
  const d=document.createElement('section');d.id='luxPanel';d.hidden=true;document.body.appendChild(d);
  function labels(){
   c.textContent=b.textContent=t('Light meter · lux','مقياس الإضاءة · لوكس');
   d.dir=houseLanguage.arabic?'rtl':'ltr';
   d.innerHTML='<div class="luxTop"><strong id="luxRoom"></strong><button id="luxClose" aria-label="'+t('Close meter','إغلاق المقياس')+'">×</button></div>'+
   '<div class="luxMeta">'+t('Estimated direct electric light','الإضاءة الكهربائية المباشرة التقديرية')+'</div>'+
   '<div class="luxFigure"><b id="luxNow"></b><small>'+t('lux','لوكس')+'</small><span id="luxStat"></span></div>'+
   '<div id="luxAt"></div><canvas id="luxGrid" width="420" height="244" aria-label="'+t('Room light levels. Tap a cell.','توزيع الضوء في الغرفة. اضغط على خلية.')+'"></canvas>'+
   '<div class="luxScale" dir="ltr">0 <i></i> 500+ lx</div>'+
   '<select id="luxHeight" aria-label="'+t('Meter height','ارتفاع المقياس')+'">'+[t('Floor · 5 cm','الأرضية · ٥ سم'),t('Table · 81 cm','الطاولة · ٨١ سم'),t('Counter · 92 cm','سطح العمل · ٩٢ سم')].map((v,i)=>'<option value="'+i+'">'+v+'</option>').join('')+'</select>'+
   '<select id="luxLamp" aria-label="'+t('Fixture','وحدة الإضاءة')+'"></select>'+
   '<div class="luxRow"><button id="luxSolo"></button><button id="luxToggle"></button></div>'+
   '<label for="luxOutput"><span>'+t('Light output','التدفق الضوئي')+'</span><bdi id="luxValue"></bdi></label>'+
   '<input id="luxOutput" type="range" min="0" max="250" step="5">'+
   '<button id="releaseSolo" hidden>'+t('End solo','إنهاء العزل')+'</button>'+
   '<div class="luxRow"><button id="luxTrack">'+t('Follow me','اتبعني')+'</button><button id="luxReset">'+t('Reset light','إعادة الضبط')+'</button></div>'+
   '<small id="luxHint"></small>';
   $('luxClose').onclick=()=>switchPanel(false);
   $('luxHeight').value=level;
   $('luxHeight').onchange=e=>{level=+e.target.value;refresh()};
   $('luxLamp').onchange=e=>{picked=e.target.value;if(solo)solo=picked;refresh()};
   $('luxSolo').onclick=()=>{solo=solo===picked?null:picked;refresh()};
   $('luxToggle').onclick=()=>{const f=options.get(picked);if(f)lights.flip(f.room);refresh()};
   $('luxOutput').oninput=e=>{scales.set(picked,+e.target.value/100);refresh()};
   function persist(){
    const f=options.get(picked);if(!f)return;
    dispatchEvent(new CustomEvent('lightEdited',{detail:{key:picked,value:scales.get(picked)??1,room:f.room,kind:t(f.kind,names[f.kind]||f.kind)}}));
   }
   $('luxOutput').onchange=persist;
   $('luxReset').onclick=()=>{scales.delete(picked);persist();refresh()};
   $('releaseSolo').onclick=()=>{solo=null;refresh()};
   $('luxTrack').onclick=()=>{cell=-1;refresh()};
   $('luxGrid').onclick=e=>{
    const grid=activeField?.grid[room];if(!grid)return;
    const {nx,ny}=grid,[l,b,w]=metrics(grid),r=e.target.getBoundingClientRect();
    const i=Math.floor(((e.clientX-r.left)*420/r.width-l)/w),j=Math.floor(((e.clientY-r.top)*244/r.height-b)/w);
    if(i>=0&&j>=0&&i<nx&&j<ny){cell=j*nx+i;refresh()}
   };
   room='';refresh();
  }
  b.onclick=c.onclick=()=>switchPanel(true);
  addEventListener('houselanguage',labels);
  addEventListener('keydown',e=>{if(e.key==='Escape'&&opened)switchPanel(false)});
  labels();if(new URLSearchParams(location.search).get('meter')==='on')switchPanel(true);
 }
 function refresh(){last='';dirty=true}
 function metrics(g){const w=Math.min(406/g.nx,232/g.ny);return [(420-w*g.nx)/2,(244-w*g.ny)/2,w]}
 function panel(id,grid){
  const cat=activeField.list;
  const num=({bath:10,upperStair:11,landing:21,roofHall:28})[id]||+id;
  const roomLabel=id==='bath'?'Driver bathroom':zones[num-1][1];
  $('luxRoom').textContent=houseLanguage.t(roomLabel);
  const inArea=f=>num===3?[3,6].includes(f.room):f.room===num;
  const list=cat.filter(inArea).filter(f=>num!==10||((f.src[0][1]>2.49)===(id==='bath'))).sort((a,b)=>a.src[0][4]-b.src[0][4]);
  options.clear();$('luxLamp').replaceChildren();
  const titles={};
  for(const f of list){
   const n=titles[f.kind]=(titles[f.kind]||0)+1;
   const name=t(f.kind,names[f.kind]||f.kind)+(list.filter(a=>a.kind===f.kind).length>1?' '+n:'');
   options.set(f.key,f);$('luxLamp').add(new Option(name+' · '+f.lm+' lm',f.key));
  }
  if(Number.isInteger(initialSolo)&&list[initialSolo-1])picked=solo=list[initialSolo-1].key;
  initialSolo=0;
  if(!options.has(picked))picked=list[0]?.key;
  $('luxLamp').value=picked;
  cell=-1;
 }
 function cellFrom(g){
  const [a,b,c,d]=g.rect;
  if(x<a||x>c||y<b||y>d)return -1;
  return Math.min(g.nx-1,Math.floor(g.nx*(x-a)/(c-a)))+g.nx*Math.min(g.ny-1,Math.floor(g.ny*(d-y)/(d-b)));
 }
 function at(g,i,height=level){
  const [a,b,c,d]=g.rect;
  return [a+(i%g.nx+.5)*(c-a)/g.nx,d-(Math.floor(i/g.nx)+.5)*(d-b)/g.ny,(g.base?.[i]??g.level*stairs.H)+levels[height]];
 }
 function lux(g,i,entry,height=level){
  const pos=at(g,i,height);let sum=0;
  for(let j=0;j<entry.length;j+=2){
   const f=activeField.list[entry[j]-1];
   if(!power[f.room]||!factor(f)||!visible(pos,f))continue;
   const dim=dimFor(f.room);
   sum+=entry[j+1]*dim*factor(f);
  }
  return sunClock?.natural?0:sum;
 }
 function draw(g,here){
  const item=options.get(picked);
  const selected=cell<0?here:cell;
  const vals=g.values[level].map((row,i)=>lux(g,i,row));
  const avg=vals.reduce((a,b)=>a+b,0)/vals.length;
  const round=Math.round;
  $('luxNow').textContent=round(selected<0?avg:vals[selected]);
  $('luxStat').innerText=t('Mean ','المتوسط ')+round(avg)+'\n'+round(Math.min(...vals))+' – '+round(Math.max(...vals))+' lx';
  const table=room==='7'&&level===1&&layout===furnished;
  $('luxAt').textContent=selected<0?t('Main area mean','متوسط المنطقة الرئيسية'):cell<0?t('Nearest grid point','أقرب نقطة'):t('Pinned sample','نقطة محددة');
  if(table){
   const top=furnishingData[7][0];
   const subset=vals.filter((v,i)=>{
    const coord=at(g,i);
    return Math.abs(coord[0]-top.center[0])<top.size[0]/2&&Math.abs(coord[1]-top.center[1])<top.size[1]/2;
   });
   if(subset.length)$('luxAt').textContent+=t(' · Table mean ',' · متوسط الطاولة ')+round(subset.reduce((a,b)=>a+b,0)/subset.length)+' lx';
  }
  const ctx=$('luxGrid').getContext('2d'),[l,b,w]=metrics(g);
  ctx.clearRect(0,0,420,244);
  const palette=[[18,42,57],[32,106,115],[96,166,138],[239,183,89],[255,246,193]];
  vals.forEach((v,i)=>{
   const scale=4*Math.min(.99999,Math.sqrt(v/500)),k=Math.floor(scale);
   const rgb=palette[k].map((a,n)=>round(a+(palette[k+1][n]-a)*(scale-k)));
   ctx.fillStyle='rgb('+rgb.join(',')+')';
   ctx.fillRect(l+i%g.nx*w+.65,b+Math.floor(i/g.nx)*w+.65,w-1.3,w-1.3);
  });
  const [a,s,c,d]=g.rect;
  if(item)for(const src of item.src){
   const u=l+g.nx*w*(src[0]-a)/(c-a),v=b+g.ny*w*(d-src[1])/(d-s);
   ctx.fillStyle='#ffdc78';ctx.strokeStyle='#3e2310';ctx.lineWidth=2;
   ctx.beginPath();ctx.arc(u,v,5,0,Math.PI*2);ctx.fill();ctx.stroke();
  }
  if(selected>=0){
   const i=l+selected%g.nx*w,j=b+Math.floor(selected/g.nx)*w;
   ctx.lineWidth=5;ctx.strokeStyle='#07141f';ctx.strokeRect(i,j,w,w);
   ctx.lineWidth=2;ctx.strokeStyle='white';ctx.strokeRect(i,j,w,w);
  }
  $('releaseSolo').hidden=!solo||solo===picked;
  $('luxTrack').setAttribute('aria-pressed',cell<0);
  $('luxSolo').setAttribute('aria-pressed',solo===picked);
  $('luxSolo').textContent=solo===picked?t('End solo','إنهاء العزل'):t('Only this light','اعزل المصباح');
  $('luxToggle').textContent=power[item.room]?t('Circuit off','أطفئ الدائرة'):t('Circuit on','شغّل الدائرة');
  $('luxOutput').value=100*(scales.get(picked)??1);
  $('luxValue').textContent=round(item.lm*$('luxOutput').value/100)+' lm';
  const only=activeField.list.find(f=>f.key===solo);
  const status=sunClock?.natural?t('Daylight only is on. ','وضع ضوء النهار فقط مفعّل. '):only?t('Solo · ','عزل · ')+houseLanguage.t(zones[only.room-1][1])+' / '+t(only.kind,names[only.kind])+' · ':'';
  $('luxHint').textContent=status+t('Tap the grid to sample. Assumed lumens. Direct electric light only, excluding daylight and reflections.','اضغط على الخريطة للقياس. قيم اللومن مفترضة. الإضاءة الكهربائية المباشرة فقط دون الشمس والانعكاسات.');
 }
 function update(){
  slidePositions();
  const f=layout===originalRoom?null:fields.get(layout===furnished?(layout.circuitMap||circuitMap):window.emptyWalk.circuitMap);
  if(f!==activeField){activeField=f;room='';solo=null}
  $('meterOpen').hidden=$('meterShortcut').hidden=!f;
  if(!opened)return;
  if(!f){switchPanel(false);return}
  let id=String(lights.active===6?3:lights.active);
  if(id==='10'&&y>=2.49)id='bath';
  if(id==='11'&&walker.layer===4)id='upperStair';
  if(id==='12'&&y>=16.95&&y<17.25&&x<4.85)id='7';
  if(id==='21'&&x>=2.7&&y>=17.25&&y<18.65)id='landing';
  if(id==='28'&&x>=2.7&&y>=17.25&&y<18.55)id='roofHall';
  const g=f.grid[id];if(!g)return;
  if(room!==id){room=id;panel(id,g);last=''}
  const here=cellFrom(g),sig=[id,here,cell,level,solo,picked,sunClock?.natural,...power,...tint,...doorsUI.doors.map(d=>d.value)].join('/');
  if(last!==sig){draw(g,here);last=sig}
 }
 function sample(id,u,v){
  const g=activeField?.grid[id];if(!g)return 0;
  const [a,b,c,d]=g.rect;
  const i=Math.max(0,Math.min(g.nx-1,Math.floor(g.nx*(u-a)/(c-a))))+g.nx*Math.max(0,Math.min(g.ny-1,Math.floor(g.ny*(d-v)/(d-b))));
  return lux(g,i,g.values[1][i],1);
 }
 function restore(levels){
  scales.clear();
  for(const [key,val] of levels)if(Number.isFinite(val)&&val>=0&&val<=2.5)scales.set(key,val);
  refresh();
 }
 return {install,update,field,sample,restore,open:switchPanel,get solo(){return solo},get current(){return activeField}};
}
