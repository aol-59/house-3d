// Separate room-side drapes for the glazed entrance and the three family openings.
// Set the width of each half from its outer jamb so a pair meets in the middle.
function installPrivacy(bridge){
 const stage=new THREE.Group(),panels=[],state=bridge?.state||{};
 const preset=new URLSearchParams(location.search).get('privacy');
 const closed=preset==='closed'||(preset!=='open'&&nightMode);
 const automatic={privacyEntry:true,privacyFamily:true};
 const controls={privacyEntry:$('entryDrape'),privacyFamily:$('familyDrape')};
 const front=doorsUI.doors.find(d=>d.key==='entrance');
 const name=['Entrance curtains','Majlis side curtains'];
 let bySchedule=false;
 function set(patch){
  if(bridge)bridge.change(patch);else Object.assign(state,patch);
  refresh();
 }
 function refresh(){
  Object.entries(controls).forEach(([key,b],i)=>{
   const isClosed=!!state[key];
   b.disabled=layout===originalRoom;
   b.setAttribute('aria-pressed',String(isClosed));
   b.textContent=houseLanguage.t((isClosed?'Open ':'Close ')+name[i].toLowerCase());
  });
  syncRows();dirty=true;
 }
 for(const key in controls){
  controls[key].onclick=()=>{
   automatic[key]=false;
   set({[key]:+!state[key]});settings(false);
  };
 }
 // Generate a small woven linen repeat once. The vertex colours shade the folds.
 const c=document.createElement('canvas');c.width=c.height=128;
 const ctx=c.getContext('2d'),cloth=ctx.createImageData(128,128);
 for(let j=0;j<128;j++)for(let i=0;i<128;i++){
  const v=236+7*Math.cos(i*Math.PI)+6*Math.sin(j*Math.PI/2)+5*Math.sin(i*17+j*13);
  cloth.data.set([v,v,v,255],(i+j*128)*4);
 }
 ctx.putImageData(cloth,0,0);
 const weave=new THREE.CanvasTexture(c);weave.wrapS=weave.wrapT=THREE.RepeatWrapping;
 const fabric=new THREE.MeshBasicMaterial({side:THREE.DoubleSide,map:weave,vertexColors:true});
 function drape(key,side,fixed,start,end,sill,passage=false){
  const height=2.921-sill,width=(end-start)/2+.006,folds=Math.round(width/.105);
  const pair={key,side,fixed,start,end,passage,parts:[],open:null};
  for(const sign of [1,-1]){
   const g=new THREE.PlaneGeometry(1,height,folds*12,12);
   const pos=g.attributes.position,uv=g.attributes.uv,col=[];
   for(let i=0;i<pos.count;i++){
    const u=uv.getX(i),v=uv.getY(i),theta=u*folds*Math.PI*2;
    const phase=theta+.19*Math.sin(theta*.39+v*3.9)*(1-v);
    pos.setXYZ(i,u,(v-1)*height+.003*Math.cos(theta)*(1-v),Math.sin(phase)*(.016+.007*(1-v)));
    const l=(.735+.177*Math.sin(phase)+.074*Math.cos(phase)+.014*Math.sin(phase*2))*(.85+.15*Math.sin(v*3.14));
    col.push(l,l*.942,l*.863);uv.setXY(i,u*width*3,v*height*3);
   }
   g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
   const piece=new THREE.Mesh(g,fabric),at=sign>0?start:end;
   piece.position.set(side?fixed:at,2.921,side?-at:-fixed);
   if(side)piece.rotation.y=Math.PI/2;
   stage.add(piece);pair.parts.push({piece,sign,width});
  }
  panels.push(pair);
 }
 drape('privacyEntry',false,12.081,5.949,7.85,.006,true);
 drape('privacyFamily',true,5.218,12.033,13.287,.116);
 drape('privacyFamily',true,5.218,13.765,15.337,.004,true);
 drape('privacyFamily',true,5.218,16.069,17.029,.142);
 scene.add(stage);
 // The same roller blinds serve both versions of the walk. Keep geometry in
 // world space so the solar depth pass can follow each panel and leading rail.
 const rollers=[],rollerStage=new THREE.Group(),cube=new THREE.BoxGeometry();
 scene.add(rollerStage);
 function roller(i,x,y,z,width,length,side=false,roof=false){
  const key='shade'+i;
  if(state[key]===undefined)state[key]=100;
  function part(color){
   const mesh=new THREE.Mesh(cube,new THREE.MeshBasicMaterial({color}));
   if(side)mesh.rotation.y=Math.PI/2;
   rollerStage.add(mesh);return mesh;
  }
  const panel=part(0xe3d9c7),rail=part(0x786858),cassette=part(0x706256);
  cassette.position.set(x,z+(roof?0:.035),-y);
  cassette.scale.set(width+.035,.065,.066);
  rollers.push({i,key,panel,rail,cassette,x,y,z,width,length,roof,open:null});
 }
 for(const [id,f,x,y,w,side,sill] of [
  [3,0,1.5625,5.473,2.824,0,.012],[3,0,4.81,12.65,1.2,1,.12],[7,0,4.81,16.55,.91,1,.16],
  [13,1,1.44,4.44,1.05,0,.85],[14,1,6.92,4.74,1.05,0,.85],[17,1,4.81,13.1,1.21,1,.85],
  [18,1,7.225,17.44,.86,0,.85],[21,1,4.81,16.55,.91,1,.85],[23,2,2.50,11.94,1.82,0,.03],
  [27,2,7.225,17.44,.86,0,.85]]){
  const top=id===3?(side?2.88:3.012):id===7&&y>16?2.88:2.32;
  roller(id,x,y,3.3*f+top,w,top-sill,!!side);
 }
 // Under the rafters, guided between the existing side trims.
 roller(2,6.51,12.60,2.951,1.87,4.21,false,true);
 roller(31,6.46,22.64,2.951,1.55,1.52,false,true);
 function moveRollers(dt){
  for(const r of rollers){
   const {panel,rail,cassette,x:cx,y:cy,z,width,roof}=r;
   const hidden=roof&&layout===originalRoom;
   panel.visible=rail.visible=cassette.visible=!hidden;
   if(hidden)continue;
   const pass=r.i===23&&floor===2&&Math.abs(y-11.9)<.88&&Math.abs(x-2.5)<1.15&&!state.lock23;
   const goal=window.streetLoad?.atDoor&&r.i===3?0:pass?1:state[r.key]/100;
   panel.material.color.setRGB(.78,.704,.593).multiplyScalar(1-blend*(sunClock?.natural ? .93 : .72));
   if(r.open===goal)continue;
   r.open=(r.open===null||reduced.matches)?goal:r.open+THREE.MathUtils.clamp(goal-r.open,-dt*1.7,dt*1.7);
   const length=.016+(r.length-.016)*(1-r.open);
   if(roof){
    panel.position.set(cx,z,-cy-length/2);panel.scale.set(width,.014,length);
    rail.position.set(cx,z,-cy-length);rail.scale.set(width,.033,.027);
   }else{
    panel.position.set(cx,z-length/2,-cy);panel.scale.set(width,length,.016);
    rail.position.set(cx,z-length,-cy);rail.scale.set(width,.029,.029);
   }
   dirty=true;
  }
 }
 const groups=[
  ['all','All curtains'],['majlis','Skylit majlis'],['privacyEntry','Entrance curtains'],
  ['privacyFamily','Majlis side curtains'],['shade2','Majlis skylight'],['shade31','Storage skylight'],
  ...[3,7,13,14,17,18,21,23,27].map(i=>['shade'+i,zones[i-1][1]])
 ];
 const rows=[...document.querySelectorAll('.curtainRow')];
 const majlisKeys=['privacyEntry','privacyFamily','shade2'];
 function selection(value){
  if(value==='all')return [...new Set([...Object.keys(controls),...rollers.map(r=>r.key)])]
   .filter(k=>layout!==originalRoom||(!majlisKeys.includes(k)&&k!=='shade31'));
  return value==='majlis'?majlisKeys:[value];
 }
 function syncRows(){
  for(const row of rows){
   const select=row.querySelector('select');
   for(const option of select.options)option.disabled=layout===originalRoom&&['majlis',...majlisKeys,'shade31'].includes(option.value);
   if(select.selectedOptions[0]?.disabled)select.value='all';
   const keys=selection(select.value);
   for(const b of row.querySelectorAll('button')){
    const open=b.dataset.curtain==='open';
    b.textContent=houseLanguage.arabic?(open?'فتح':'إغلاق'):(open?'Open':'Close');
    b.setAttribute('aria-pressed',String(keys.every(k=>state[k]===(k in controls?+!open:open?100:0))));
   }
  }
 }
 for(const row of rows){
  const select=row.querySelector('select');
  for(const [key,label] of groups)select.add(new Option(label,key));
  select.onchange=()=>{for(const r of rows)r.querySelector('select').value=select.value;syncRows()};
  for(const b of row.querySelectorAll('button'))b.onclick=()=>{
   const open=b.dataset.curtain==='open',patch={};
   for(const key of selection(select.value)){
    if(key in controls){automatic[key]=false;patch[key]=+!open}
    else patch[key]=open?100:0;
   }
   set(patch);
  };
 }

 let lastNight=nightMode;
 function tick(dt){
  if(stage.visible!==(layout!==originalRoom)){stage.visible=layout!==originalRoom;refresh()}
  moveRollers(dt);
  if(!stage.visible)return;
  if(lastNight!==nightMode){
   lastNight=nightMode;
   const patch={};
   for(const k in controls)if(automatic[k])patch[k]=+nightMode;
   if(Object.keys(patch).length){bySchedule=true;set(patch);bySchedule=false}
  }
  const light=sunClock?.natural?0:power[2]*tint[6];
  fabric.color.setRGB(.84,.739,.606).multiplyScalar((1-blend)*(.78+.37*light)+blend*(.09+.82*light));
  for(const pair of panels){
   const u=pair.side?y:x,v=pair.side?x:y;
   // Only the occupied passage parts temporarily. Windows remain covered.
   const near=pair.passage&&walker.layer===0&&u>pair.start-.04&&u<pair.end+.04&&
    Math.abs(v-pair.fixed)<.71&&(pair.side||front.goal||front.value>.02);
   const goal=window.streetLoad?.atDoor?0:(!state[pair.key]||near)?1:0;
   if(goal===pair.open)continue;
   pair.open=(pair.open===null||reduced.matches)?goal:THREE.MathUtils.clamp(pair.open+Math.sign(goal-pair.open)*dt*2.3,0,1);
   const f=pair.open*pair.open*(3-2*pair.open);
   for(const {piece,sign,width} of pair.parts)piece.scale.x=sign*(width*(1-f)+.046*f);
   dirty=true;
  }
 }
 if(bridge)bridge.subscribe(diff=>{
  if(Object.keys(diff).some(k=>k.startsWith("shade")))syncRows();
  for(const k in controls)if(k in diff){if(!bySchedule)automatic[k]=false;refresh()}
 });
 // Set the local initial pose without overwriting a paired controller on load.
 for(const k in controls)state[k]=+closed;
 addEventListener('houselanguage',refresh);refresh();
 return {tick,panels,state,stage,rollers,rollerStage,refresh};
}
