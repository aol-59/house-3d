// Separate room-side drapes for the glazed entrance and the three family openings.
// Set the width of each half from its outer jamb so a pair meets in the middle.
function installPrivacy(bridge){
 const stage=new THREE.Group(),panels=[],state=bridge?.state||{};
 const preset=new URLSearchParams(location.search).get('privacy');
 const closed=preset==='closed'||(preset!=='open'&&nightMode);
 const automatic={privacyEntry:true,privacyFamily:true};
 const controls={privacyEntry:$('entryDrape'),privacyFamily:$('familyDrape')};
 const front=doorsUI.doors.find(d=>d.key==='entrance');
 const name=['Entrance curtains','Family room curtains'];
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
  dirty=true;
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
 drape('privacyFamily',true,5.218,12.033,13.287,.835);
 drape('privacyFamily',true,5.218,13.765,15.337,.004,true);
 drape('privacyFamily',true,5.218,16.069,17.029,.142);
 scene.add(stage);
 let lastNight=nightMode;
 function tick(dt){
  if(stage.visible!==(layout!==originalRoom)){stage.visible=layout!==originalRoom;refresh()}
  if(!stage.visible)return;
  if(lastNight!==nightMode){
   lastNight=nightMode;
   const patch={};
   for(const k in controls)if(automatic[k])patch[k]=+nightMode;
   if(Object.keys(patch).length){bySchedule=true;set(patch);bySchedule=false}
  }
  const light=power[2]*tint[6];
  fabric.color.setRGB(.84,.739,.606).multiplyScalar((1-blend)*(.78+.37*light)+blend*(.09+.82*light));
  for(const pair of panels){
   const u=pair.side?y:x,v=pair.side?x:y;
   // Only the occupied passage parts temporarily. Windows remain covered.
   const near=pair.passage&&walker.layer===0&&u>pair.start-.04&&u<pair.end+.04&&
    Math.abs(v-pair.fixed)<.71&&(pair.side||front.goal||front.value>.02);
   const goal=(!state[pair.key]||near)?1:0;
   if(goal===pair.open)continue;
   pair.open=(pair.open===null||reduced.matches)?goal:THREE.MathUtils.clamp(pair.open+Math.sign(goal-pair.open)*dt*2.3,0,1);
   const f=pair.open*pair.open*(3-2*pair.open);
   for(const {piece,sign,width} of pair.parts)piece.scale.x=sign*(width*(1-f)+.046*f);
   dirty=true;
  }
 }
 if(bridge)bridge.subscribe(diff=>{
  for(const k in controls)if(k in diff){if(!bySchedule)automatic[k]=false;refresh()}
 });
 // Set the local initial pose without overwriting a paired controller on load.
 for(const k in controls)state[k]=+closed;
 addEventListener('houselanguage',refresh);refresh();
 return {tick,panels,state,stage};
}
