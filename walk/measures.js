// Interior spans in plan metres, independent of the switch coverage rectangles.
// Irregular rooms use their main rectangle. Open-plan zones use the indicated split.
function installMeasures(){
 const spans={
  2:[5.185,12.04,7.85,17.03],3:[.15,5.45,4.30,13.46],
  4:[4.45,8.1,5.7,9.6],5:[4.45,9.75,5.7,11.25],6:[.15,5.45,4.30,13.46],
  7:[.15,13.62,4.85,17.25],8:[4.45,17.4,7.85,21.75],9:[2.70,19.35,4.30,21.75],
  10:[.2,.2,2.45,2.43],11:[.15,17.67,2.55,21.75],upperStair:[.15,18.03,2.55,21.75],12:[2.70,17.25,4.30,19.20],
  13:[.15,4.40,3.85,8.45],14:[4,4.70,7.85,9.8],15:[5,9.95,7.85,11.65],
  16:[1.55,9.95,4.85,11.65],17:[1.55,11.80,4.85,15.60],
  18:[4.45,17.40,7.85,21.75],19:[2.7,18.80,4.30,21.75],
  20:[.15,8.6,1.4,15.75],21:[.15,15.75,4.85,17.25],
  22:[.15,4.59,7.85,11.65],23:[.15,11.9,4.85,15.80],24:[2.7,18.70,4.30,21.75],
  25:[4.45,17.40,5.70,21.75],26:[5.85,20.70,7.85,21.75],27:[5.85,17.40,7.85,20.55],
  28:[.15,15.95,4.85,17.25],29:[.2,22,3.34,24.8],30:[3.45,22,5.155,23.64],
  31:[5.29,22,7.8,24.8],bath:[.2,2.55,2.45,3.75],
  landing:[2.70,17.25,4.30,18.65],roofHall:[2.70,17.25,4.30,18.55]
 };
 const label=$('measure'),button=$('dimensions'),plan=$('measurePlan');
 let enabled=new URLSearchParams(location.search).get('dimensions')!=='off',last='';
 try{if(!location.search.includes('dimensions='))enabled=localStorage.getItem('b03.dimensions')!=='off'}catch{}
 const ns='http://www.w3.org/2000/svg';
 const overlay=document.createElementNS(ns,'svg');
 overlay.id='roomRulers';overlay.setAttribute('aria-hidden','true');
 canvas.after(overlay);
 const path=document.createElementNS(ns,'path');
 path.id='rulerEdges';
 const contrast=document.createElementNS(ns,'path');
 contrast.id='rulerContrast';
 overlay.append(contrast,path);
 const lines={
  get visible(){return overlay.style.display!=='none'},
  set visible(v){overlay.style.display=v?'':'none'}
 };
 function badgeFor(axis){
  const node=document.createElementNS(ns,'g');
  node.dataset.axis=['width','depth','height'][axis];
  node.innerHTML='<rect x="-35" y="-13" width="70" height="26" rx="6"/><text y="5" text-anchor="middle"></text>';
  overlay.append(node);
  return {node,get visible(){return node.style.display!=='none'},set visible(v){node.style.display=v?'':'none'}};
 }
 const labels=[0,1].map(badgeFor),heightBadge=badgeFor(2);
 const pieces=installFurnitureSizes(label,()=>{enabled=true;sync()},spans,roomAt);
 if(pieces.requested())enabled=true;
 const number=n=>(Math.round(n*100+1e-7)/100).toFixed(2);
 const fmt=n=>number(n)+(houseLanguage.arabic?' م':' m');
 const sizeOf=([l,b,r,t])=>[fmt(r-l),fmt(t-b)];
 const project=new THREE.Matrix4();
 let bounds=null,room=null;

 // Clip in camera space before perspective division. Edges behind the viewer
 // must never flip across the room as the camera passes a corner.
 function segment(a,b,width,height){
  if(a.w<.04&&b.w<.04)return;
  const cut=(p,q)=>p.lerp(q,(.04-p.w)/(q.w-p.w));
  if(a.w<.04)cut(a,b);
  if(b.w<.04)cut(b,a);
  const xy=p=>[(1+p.x/p.w)*width/2,(1-p.y/p.w)*height/2];
  const [x0,y0]=xy(a),[x1,y1]=xy(b),dx=x1-x0,dy=y1-y0,len=Math.hypot(dx,dy);
  if(len<1)return;
  // An inset rectangle gives the rotated caption its own space on screen.
  function clip(left,top,right,bottom){
   let low=0,high=1;
   for(const [start,delta,min,max] of [[x0,dx,left,right],[y0,dy,top,bottom]]){
    if(Math.abs(delta)<1e-6){if(start<min||start>max)return;continue}
    const f=(min-start)/delta,g=(max-start)/delta;
    low=Math.max(low,Math.min(f,g));high=Math.min(high,Math.max(f,g));
   }
   if(high>low)return [low,high];
  }
  const visible=clip(0,0,width,height);
  if(!visible)return;
  const point=f=>[x0+f*dx,y0+f*dy];
  const u=dx/len,v=dy/len;
  const padX=39*Math.abs(u)+17*Math.abs(v),padY=39*Math.abs(v)+17*Math.abs(u);
  const safe=clip(padX,46+padY,width-padX,height-56-padY);
  let angle=Math.atan2(dy,dx)*180/Math.PI;
  if(angle>90)angle-=180;
  if(angle< -90)angle+=180;
  let d='M'+point(visible[0])+'L'+point(visible[1]);
  // Architectural ticks occur at real ends only, never at the viewport edge.
  for(const f of visible)if(f===0||f===1){
   const [cx,cy]=point(f);
   d+='M'+[cx+v*6,cy-u*6]+'l'+[-v*12,u*12];
  }
  return {d,angle,point,safe,length:safe?(safe[1]-safe[0])*len:0};
 }
 function draw(){
  if(!lines.visible||(!bounds&&!pieces.active()))return;
  const w=canvas.clientWidth,h=canvas.clientHeight;
  if(!w||!h)return;
  overlay.setAttribute('viewBox','0 0 '+w+' '+h);
  camera.updateMatrixWorld();
  project.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
  if(pieces.active()){
   const axes=pieces.edges(project,segment,w,h);
   let d='';
   for(const axis of axes){
    axis.list.sort((a,b)=>Number(b.length>16)-Number(a.length>16));
    if(axis.list.length)d+=axis.list[0].d;
   }
   positionLabels(axes.map(a=>a.list),d,axes.map(a=>a.text));
   return;
  }
  const base=room===11||room==='upperStair'?walker.z:floor*stairs.H;
  const [l,b,r,t]=bounds;
  // Prefer the skirting plane. In a tight room or an upward view, use the
  // same wall coordinates farther up so the ruler stays inside the view.
  const z=base+(pitch>.31?2.96:.045+.775*THREE.MathUtils.smoothstep(pitch,-.29,-.075));
  const vertex=(x,y)=>new THREE.Vector4(x,z,-y,1).applyMatrix4(project);
  const edges=[[],[]];
  let d='';
  function edge(axis,offset,auxiliary=false){
   const e=axis===0?segment(vertex(l,offset),vertex(r,offset),w,h)
                   :segment(vertex(offset,b),vertex(offset,t),w,h);
   if(!e)return;
   if(!auxiliary)d+=e.d;
   if(e.length>16)edges[axis].push({...e,auxiliary});
  }
  // Ticks align with wall faces. If a side falls outside a narrow field of
  // view, a parallel section through the room still spans the same two walls.
  for(const y of [b+.10,t-.10])edge(0,y);
  for(const x of [l+.10,r-.10])edge(1,x);
  for(const f of [.25,.5,.75,.125,.875]){
   edge(0,b+f*(t-b),true);
   edge(1,l+f*(r-l),true);
  }
  positionLabels(edges,d);
 }
 function positionLabels(edges,d,texts){
  const placed=[];
  const obstacles=[label,$('plan'),$('doorAction'),$('familyGuide')].filter(el=>el&&el.getClientRects().length)
    .map(el=>el.getBoundingClientRect());
  const frame=canvas.getBoundingClientRect();
  for(const [axis,list] of edges.entries()){
   const badge=labels[axis]||heightBadge;badge.visible=false;
   if(texts)badge.node.lastChild.textContent=texts[axis];
   if(!texts)list.sort((a,b)=>Number(a.auxiliary)-Number(b.auxiliary)||b.length-a.length);
   find:for(const e of list){
    if(!e.safe||e.length<16)continue;
    for(const f of [.5,.35,.65,.2,.8,.05,.95]){
     const [x,y]=e.point(e.safe[0]+f*(e.safe[1]-e.safe[0]));
     if(placed.some(([u,v])=>Math.hypot(u-x,v-y)<78))continue;
     if(obstacles.some(rect=>x+frame.left>rect.left-39&&x+frame.left<rect.right+39&&
        y+frame.top>rect.top-39&&y+frame.top<rect.bottom+39))continue;
     badge.node.setAttribute('transform','translate('+x+' '+y+') rotate('+e.angle+')');
     if(e.auxiliary||(texts&&e!==list[0]))d+=e.d;
     badge.visible=true;placed.push([x,y]);break find;
    }
   }
  }
  path.setAttribute('d',d);
  contrast.setAttribute('d',d);
 }
 function roomAt(id,x,y,floor){
  // Lighting groups overlap a few thresholds. Prefer actual room faces.
  if(id===10&&y>=2.49)return 'bath';
  if(id===11&&walker?.layer===4)return 'upperStair';
  if(floor===0&&id===12&&x<4.85&&y>=16.95&&y<17.25)return 7;
  if(floor===1&&id===21&&x>=2.7&&y>=17.25&&y<18.65)return 'landing';
  if(floor===2&&id===28&&x>=2.7&&y>=17.25&&y<18.55)return 'roofHall';
  return id;
 }
 function current(){return roomAt(lights.active,x,y,floor)}
 function update(){
  const id=current();pieces.setRoom(id);
  const ar=houseLanguage.arabic,active=enabled&&layout!==originalRoom&&(spans[id]||pieces.active());
  const key=[id,ar,!!active,pieces.available(),pieces.active()].join('/');
  if(last===key)return;last=key;
  room=id;bounds=spans[id]||null;
  label.hidden=!active;lines.visible=!!active&&!document.body.classList.contains('clean');
  plan.setAttribute('d','');dirty=true;
  for(const badge of labels)badge.visible=false;
  heightBadge.visible=false;pieces.sync(enabled);
  if(!active){label.replaceChildren();return}
  if(!bounds){pieces.render();return}
  const [l,b,r,t]=bounds,[w,d]=sizeOf(bounds);
  labels[0].node.lastChild.textContent=w;labels[1].node.lastChild.textContent=d;
  plan.setAttribute('d','M'+l+' '+(25-b)+'H'+r+'V'+(25-t)+'H'+l+'Z');
  if(pieces.active()){pieces.render();return}
  const sx=60/Math.max(r-l,t-b),W=(r-l)*sx,D=(t-b)*sx;
  const x0=42-W/2,y0=54-D/2,x1=x0+W,y1=y0+D;
  label.innerHTML='<svg width="105" height="92" viewBox="0 0 105 92" role="img" aria-label="'+w+' × '+d+'">'+
   '<rect x="'+x0+'" y="'+y0+'" width="'+W+'" height="'+D+'" fill="#ffffff15" stroke="#98b8b8"/>'+
   '<path fill="none" stroke="#f9d491" d="M'+x0+' 19H'+x1+'M'+x0+' 16v6M'+x1+' 16v6M78 '+y0+'V'+y1+'M75 '+y0+'h6M75 '+y1+'h6"/>'+
   '<text x="42" y="13">'+w+'</text><text transform="translate(94 54) rotate(-90)">'+d+'</text></svg>'+
   '<button type="button" aria-haspopup="dialog">'+(ar?'كل المقاسات':'All sizes')+'</button>';
  label.querySelector('button').onclick=showRooms;pieces.addButton();
 }
 // The two lighting groups of the front majlis describe one room. The driver's
 // bathroom has its own footprint, even though its lights share the suite switch.
 const levels=[[3,4,5,7,8,9,2,10,'bath',29,30,31,12,11],[13,14,15,16,17,18,19,21,20,'landing','upperStair'],[23,27,26,24,25,28,'roofHall',22]];
 const all=document.createElement('button'),sheet=document.createElement('dialog');
 all.type='button';all.id='allMeasures';all.setAttribute('aria-haspopup','dialog');button.after(all);
 sheet.id='roomSheet';sheet.setAttribute('aria-labelledby','roomSheetTitle');document.body.append(sheet);
 sheet.addEventListener('keydown',e=>e.stopPropagation());
 sheet.onclick=e=>{if(e.target===sheet)sheet.close()};
 all.onclick=showRooms;
 function showRooms(){
  const ar=houseLanguage.arabic,t=houseLanguage.t;
  const names={bath:'Driver bathroom',upperStair:'Stairs',landing:ar?'بسطة الدرج':'Stair landing',roofHall:ar?'ممر الخدمات':'Service hall'};
  const title=ar?'أبعاد الغرف':'Room dimensions';
  const namesByFloor=['Ground floor','First floor','Roof floor'];
  const note=ar?'قياسات تقريبية من نموذج التصميم المقترح بالمتر. للمساحات غير المنتظمة نعرض أبعاد الجزء الرئيسي.':'Approximate dimensions in metres from the proposed model. Irregular spaces show their main rectangular span.';
  const active=layout===originalRoom?null:current()===6?3:current();
  const tables=levels.map((ids,i)=>{
   const rows=ids.map(id=>{
    const [a,b]=sizeOf(spans[id]);
    const name=t(names[id]||zones[id-1][1]);
    return '<tr data-room="'+id+'"'+(id===active?' aria-current="true"':'')+'><th scope="row">'+name+'</th><td>'+a+'</td><td>'+b+'</td></tr>';
   }).join('');
   return '<section><h3>'+t(namesByFloor[i])+'</h3><table><thead><tr><th>'+(ar?'الغرفة':'Room')+'</th><th>'+(ar?'العرض':'Width')+'</th><th>'+(ar?'العمق':'Depth')+'</th></tr></thead><tbody>'+rows+'</tbody></table></section>';
  }).join('');
  sheet.innerHTML='<div><div class="sheetHeading"><h2 id="roomSheetTitle">'+title+'</h2><button type="button" id="closeMeasures">'+(ar?'إغلاق':'Close')+'</button></div><p>'+note+'</p><div class="sheetFloors">'+tables+'</div></div>';
  $('closeMeasures').onclick=()=>sheet.close();
  keys.clear();settings(false);sheet.showModal();
  const selected=sheet.querySelector('[aria-current]');
  if(selected)selected.scrollIntoView({block:'nearest'});
 }
 function sync(){
  button.textContent=houseLanguage.t(enabled?'Hide dimensions':'Show dimensions');
  all.textContent=houseLanguage.arabic?'أبعاد جميع الغرف':'All room dimensions';
  button.setAttribute('aria-pressed',String(enabled));last='';update();
 }
 button.onclick=()=>{
  enabled=!enabled;
  const state=enabled?'on':'off';
  try{localStorage.setItem('b03.dimensions',state)}catch{}
  if(location.protocol!=='file:'){
   const next=new URL(location.href);next.searchParams.set('dimensions',state);if(!enabled)next.searchParams.delete('measure');history.replaceState(null,'',next);
  }
  sync();settings(false);
 };
 addEventListener('houselanguage',sync);
 new MutationObserver(sync).observe(document.body,{attributes:true,attributeFilter:['class']});
 sync();return {update,draw,lines,spans,labels,additions(records,blocked){pieces.additions(records,blocked);sync()}};
}
