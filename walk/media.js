// A single offline texture for the TV. Distant ridges, a reflected sky and a quiet lake.
function landscape(){
 const c=document.createElement('canvas'),W=c.width=1280,H=c.height=720;
 const ctx=c.getContext('2d'),horizon=474;
 let seed=299;
 const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const sky=ctx.createLinearGradient(0,0,0,horizon);
 ['#6d99aa','#afc8cb','#f6c69b','#ffdb9b'].forEach((c,i)=>sky.addColorStop(i/3,c));
 ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);
 const sun=ctx.createRadialGradient(791,215,26,791,215,265);
 sun.addColorStop(0,'#fff8cb');sun.addColorStop(.095,'#ffedb7');sun.addColorStop(.098,'#ffde9677');sun.addColorStop(1,'#ffd59100');
 ctx.fillStyle=sun;ctx.fillRect(0,0,W,horizon);
 const ridge=(color,base,scale,phase,slope,trees)=>{
  let y=0;
  for(let x=0;x<W;x++){
   y=y*.90+random()*4-2;
   const top=base+scale*(.54*Math.sin(phase+x*.006)+.18*Math.sin(x*.014-phase)+.095*Math.sin(x*.045+phase)+.026*Math.cos(x*.124))+slope*x+y;
   ctx.fillStyle=color;ctx.fillRect(x,top,1.1,horizon-top);
   if(trees&&random()<.38){
    const h=(.12+random())*trees;
    ctx.beginPath();ctx.moveTo(x,top-h);ctx.lineTo(x+.16*h,top+6);ctx.lineTo(x-.18*h,top+6);ctx.fill();
   }
  }
 };
 ridge('#c79582',185,115,.21,.102,0);
 ridge('#b17764',324,60,-1.7,-.085,0);
 ridge('#826467',220,86,.29,.197,0);
 ridge('#525867',466,61,-1.3,-.159,11);
 ridge('#293f47',281,98,-.91,.28,31);
 ridge('#152e36',598,36,1.12,-.204,49);
 const water=ctx.createLinearGradient(0,horizon,0,H);water.addColorStop(0,'#f6dbac');water.addColorStop(1,'#7097a7');
 ctx.fillStyle=water;ctx.fillRect(0,horizon,W,H);ctx.globalAlpha=.61;
 for(let i=0;i<H-horizon;i++)ctx.drawImage(c,0,horizon-2-Math.floor(i*1.72),W,1,(random()-.5)*i*.087,horizon+i,W,1);
 ctx.globalAlpha=1;
 for(let i=0;i<3200;i++){
  const x=random()*W,y=random()*242;
  ctx.fillStyle=Math.abs(x-791)<26+y*.4?'#ffe3aa77':random()<.55?'#f9f1d127':'#21445322';
  ctx.fillRect(x,horizon+y,random()*(8+y*.11),random()*1.8);
 }
 const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=4;
 return tex;
}
// Original ultrawide nightscape. Generated locally so the room works offline.
function nightDrive(){
 const c=document.createElement('canvas'),w=c.width=1440,h=c.height=612,g=c.getContext('2d');
 const sky=g.createLinearGradient(0,0,0,h);
 ['#050b29','#272060','#e4449d','#321956','#071733'].forEach((a,i)=>sky.addColorStop(i/4,a));
 g.fillStyle=sky;g.fillRect(0,0,w,h);
 for(let i=1;i<285;i++){
  g.fillStyle=i%3?'#b9eafe88':'#fff';g.fillRect(i*773%w,i*i*3%265,2,2);
 }
 g.fillStyle='#ffbd88';g.beginPath();g.arc(720,266,157,0,2*Math.PI);g.fill();
 for(let i=0;i<8;i++){
  g.fillStyle='#ce448a';g.fillRect(558,215+i*15,324,3+i);
 }
 for(let j=0;j<2;j++){
  g.fillStyle=j?'#0b1030':'#38215c';
  for(let i=0;i<95;i++){
   const x=i*16,t=343-(.4+.56*Math.sin(7*i+2*j)**2)*Math.min(256,Math.abs(x-720)*.54)*(j?.67:1);
   g.fillRect(x,t,17,357-t);g.fillStyle='#46bce2';
   for(let a=t+7;a<342;a+=14)if((a*i)%5<2)g.fillRect(x+4,a,5,3);
   g.fillStyle=j?'#0b1030':'#38215c';
  }
 }
 function beam(x,y,X,Y,color,line){
  g.strokeStyle=color;g.lineWidth=line;g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.stroke();
 }
 for(let i=-12;i<=12;i++)beam(720+i*9,357,720+i*218,h,'#3673ff',2);
 for(let i=1;i<=12;i++)beam(0,356+i*i*2,w,356+i*i*2,'#3384d6',2);
 g.fillStyle='#10122b';g.beginPath();g.moveTo(670,356);g.lineTo(770,356);g.lineTo(1250,h);g.lineTo(190,h);g.fill();
 for(const a of [-1,1]){
  beam(720+a*50,356,720+a*530,h,'#fa58b0',10);
  beam(720+a*30,356,720+a*261,h,'#24d4ff',4);
 }
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;
}
function installMedia(){
 const query=new URLSearchParams(location.search),tv=$('tvPower'),back=$('tvSlats'),art=landscape();
 const screens=new Map();
 function add(id,width,height,x,z,y,side=false,map=art){
  const mesh=new THREE.Mesh(new THREE.PlaneGeometry(width,height),new THREE.MeshBasicMaterial({map}));
  mesh.position.set(x,z,-y);if(side)mesh.rotation.y=-Math.PI/2;
  scene.add(mesh);screens.set(id,{mesh,on:query.get('tv')!=='off'});
  return mesh;
 }
 const display=add(3,1.831,1.029,1.897,1.217,11.910);
 screens.set(6,screens.get(3));
 const pivot=new THREE.Vector3(5.55,1.09,-15.18);
 const majlis=add(2,.884,.497,pivot.x+.148,pivot.y,-pivot.z);
 let head=furnished.objects.filter(o=>o.name.endsWith('|head'));
 let lift=furnished.objects.filter(o=>o.name.endsWith('|lift'));
 const controls=[$('standHeight'),$('standSwivel'),$('standTilt')];
 const standKey='b03.majlisStand';
 function setStand(save=false){
  const values=controls.map(el=>el.valueAsNumber);
  const [cm,swivel,tilt]=values,rad=Math.PI/180;
  const pose=new THREE.Matrix4().makeTranslation(pivot.x,cm/100,pivot.z)
   .multiply(new THREE.Matrix4().makeRotationY(swivel*rad))
   .multiply(new THREE.Matrix4().makeRotationZ(tilt*rad));
  // Place the live screen just above the physical glass, even when powered off.
  majlis.position.set(.148,0,0).applyMatrix4(pose);
  majlis.quaternion.setFromRotationMatrix(pose);
  majlis.rotateY(Math.PI/2);
  pose.multiply(new THREE.Matrix4().makeTranslation(-pivot.x,-pivot.y,-pivot.z));
  for(const o of head){
   o.matrixAutoUpdate=false;o.matrix.copy(pose);o.matrixWorldNeedsUpdate=true;
  }
  for(const o of lift){o.position.y=cm/100-pivot.y;o.updateMatrix()}
  for(const [i,el] of controls.entries()){
   const value=values[i]+(i?'°':houseLanguage.arabic?' سم':' cm');
   $(el.id+'Val').textContent=value;el.setAttribute('aria-valuetext',value);
  }
  if(save)try{localStorage.setItem(standKey,JSON.stringify(values))}catch{}
  dirty=true;
 }
 try{
  const saved=JSON.parse(localStorage.getItem(standKey));
  if(Array.isArray(saved)&&saved.length===3&&saved.every(Number.isFinite))
   controls.forEach((el,i)=>el.value=saved[i]);
 }catch{}
 for(const el of controls)el.oninput=()=>setStand(true);
 $('standAdjust').onclick=()=>{
  $('settings').classList.add('adjusting');$('settings').scrollTop=0;
  controls[0].focus({preventScroll:true});
 };
 $('standReset').onclick=()=>{for(const el of controls)el.value=el.defaultValue;setStand(true)};
 $('standDone').onclick=()=>settings(false);
 addEventListener('houselanguage',()=>setStand());
 setStand();
 add(23,1.851,1.041,4.543,7.885,13.534,true);
 add(27,.998,.423,7.548,7.873,19.589,true,nightDrive());
 const syncPhotos=housePhotographs(screens);
 let activeSet=furnished,fins=furnished.objects.filter(o=>o.name==='lr/Screen walnut');
 let slats=query.get('back')!=='open',pointer=null;
 function sync(){
  syncPhotos();
  if(activeSet!==furnished){
   activeSet=furnished;
   head=furnished.objects.filter(o=>o.name.endsWith('|head'));
   lift=furnished.objects.filter(o=>o.name.endsWith('|lift'));
   fins=furnished.objects.filter(o=>o.name==='lr/Screen walnut');
   setStand();
  }
  const show=layout===furnished;
  for(const {mesh,on} of screens.values())mesh.visible=show&&on;
  for(const part of fins)part.visible=slats;
  $('standAdjust').hidden=!show||lights.active!==2;
  if($('standAdjust').hidden)$('settings').classList.remove('adjusting');
  const current=screens.get(lights.active);
  tv.disabled=!show||!current;back.disabled=!show;
  const monitor=lights.active===27;
  tv.textContent=houseLanguage.t(monitor?(current.on?'Turn monitor off':'Turn monitor on'):(current?.on?'Turn TV off':'Turn TV on'));
  back.textContent=houseLanguage.t(slats?'Hide walnut slats':'Show walnut slats');
  tv.setAttribute('aria-pressed',String(!!current?.on));back.setAttribute('aria-pressed',String(slats));dirty=true;
 }
 function toggle(){const screen=screens.get(lights.active);if(layout===furnished&&screen){screen.on=!screen.on;sync()}}
 tv.onclick=()=>{toggle();settings(false)};
 back.onclick=()=>{slats=!slats;sync();settings(false)};
 addEventListener('houselanguage',sync);
 const ray=new THREE.Raycaster();
 canvas.addEventListener('pointerdown',e=>pointer=[e.clientX,e.clientY,e.pointerId],true);
 canvas.addEventListener('pointercancel',()=>pointer=null,true);
 canvas.addEventListener('pointerup',e=>{
  if(!pointer||pointer[2]!==e.pointerId||Math.hypot(pointer[0]-e.clientX,pointer[1]-e.clientY)>5)return;
  pointer=null;
  const screen=screens.get(lights.active);if(layout!==furnished||!screen)return;
  const r=canvas.getBoundingClientRect();
  ray.setFromCamera({x:2*(e.clientX-r.left)/r.width-1,y:1-2*(e.clientY-r.top)/r.height},camera);
  screen.mesh.updateMatrixWorld();
  if(ray.intersectObject(screen.mesh,false).length){e.stopImmediatePropagation();toggle()}
 },true);
 sync();
 return {sync,display,fins,screens};
}

// Actual print faces in plan metres, with a slim, warm white mount.
// Keep the same light controls as the backing canvas in each independent bake.
function housePhotographs(screens){
 const files=JSON.parse($('assets').textContent).photos;
 const frames=[
  ['dunes',.386,9.02,1.836,2.044,1.075,.423],
  ['cypress',.2155,15.43,1.63,1.309,.929,.231],
  ['alpine',4.0675,6.48,4.995,1.309,.759,4.084],
  ['hills',.2165,12.33,4.935,1.169,.819,.232],
  ['forest',.2145,13.8,8.245,1.359,.779,.230]
 ];
 const pictures=new Map(),started=new WeakSet();
 function photo(name,ratio){
  if(!pictures.has(name)){
   const job=new Promise((resolve,reject)=>{
    new THREE.TextureLoader().load(files[name],tex=>{
     const shape=tex.image.width/tex.image.height;
     tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
     tex.repeat.set(Math.min(1,ratio/shape),Math.min(1,shape/ratio));
     tex.offset.set((1-tex.repeat.x)*.5,(1-tex.repeat.y)*(name==='stars'?.18:.50));
     tex.name=name;resolve(tex);
    },undefined,reject);
   });
   pictures.set(name,job);
   job.catch(()=>pictures.delete(name));
  }
  return pictures.get(name);
 }
 function display(id,name){
  const mesh=screens.get(id).mesh;
  const {width,height}=mesh.geometry.parameters;
  photo(name,width/height).then(tex=>{
   mesh.material.map=tex;mesh.material.needsUpdate=true;dirty=true;
  }).catch(()=>{}); // The built-in wallpaper is available during loading or a failed request.
 }
 function hang(room,[name,back,cy,cz,w,h,front]){
  const panel=room.objects.find(o=>o.name===(name==='dunes'?'lr/Parchment':'inkpaper'));
  if(!panel)return;
  const attr=panel.geometry.attributes,pt=attr.position;
  const U=[],V=[];
  for(let j=0;j<pt.count;j++){
   if(Math.abs(pt.getX(j)-back)>.002||Math.abs(pt.getY(j)-cz)>h*.51||
      Math.abs(-pt.getZ(j)-cy)>w*.51||!attr.litUV.getX(j))continue;
   U.push(attr.litUV.getX(j));V.push(attr.litUV.getY(j));
  }
  if(U.length!==4)return;
  const trim=name==='dunes'?.022:.036;
  photo(name,(w-2*trim)/(h-2*trim)).then(tex=>{
   if(room!==furnished)return; // A later floor may already own a replacement panel.
   const plane=new THREE.PlaneGeometry(w,h),uv=plane.attributes.uv;
   // Sample a clean strip of the existing canvas above the old raised motifs.
   // This preserves the picture wash and removes the old relief's contact shadows.
   const light=[],u0=Math.min(...U),v0=Math.min(...V),du=Math.max(...U)-u0,dv=Math.max(...V)-v0;
   for(let j=0;j<4;j++)light.push(u0+(.065+.87*uv.getX(j))*du,v0+(.897+.061*uv.getY(j))*dv);
   plane.setAttribute('litUV',new THREE.Float32BufferAttribute(light,2));
   for(const key of ['bounced','afterDark','circuit','circuitExtra'])plane.setAttribute(key,new THREE.Float32BufferAttribute(new Float32Array(12),3));
   const m=panel.material;
   const uniforms={...m.uniforms,printMap:{value:tex},mount:{value:new THREE.Vector2(trim/w,trim/h)},
    crop:{value:new THREE.Vector4(tex.repeat.x,tex.repeat.y,tex.offset.x,tex.offset.y)}};
   const fragmentShader=m.fragmentShader.replace('uniform vec3 pigment;', 'uniform vec3 pigment; uniform sampler2D printMap; uniform vec2 mount; uniform vec4 crop;')
    .replace('vec3 base=pigment;',`
     vec2 st=(surfaceUV-mount)/(1.-2.*mount);
     vec2 edge=min(st,1.-st);
     vec2 inside=smoothstep(vec2(0.),max(fwidth(st),vec2(.0001)),edge);
     vec3 printColor=texture2D(printMap,st*crop.xy+crop.zw).rgb;
     vec3 base=mix(vec3(.85,.787,.69),.014+printColor*.91,inside.x*inside.y);
    `);
   const material=new THREE.ShaderMaterial({uniforms,defines:{...m.defines,PLASTER:1},vertexShader:m.vertexShader,fragmentShader});
   const print=new THREE.Mesh(plane,material);
   print.name='Print '+name;print.position.set(front,cz,-cy);print.rotation.y=Math.PI/2;
   room.objects.push(print);
   if(layout===room)scene.add(print);
   dirty=true;
  }).catch(()=>{started.delete(room)});
 }
 let screensThrough=-1;
 function refresh(){
  const floor=window.streetLoad?.floor??2;
  if(floor<0||!lightReady||!furnished.family||layout!==furnished)return;
  if(screensThrough<0){display(3,'reflection');display(2,'alula')}
  if(screensThrough<2&&floor===2){display(23,'sunset');display(27,'stars')}
  screensThrough=floor;
  if(started.has(furnished))return;
  started.add(furnished);
  for(const frame of frames)if(frame[3]<(floor+1)*3.3&&!furnished.objects.some(o=>o.name==='Print '+frame[0]))hang(furnished,frame);
 }
 function begin(){
  if(!lightReady)requestAnimationFrame(begin);
  else refresh();
 }
 requestAnimationFrame(begin);
 return refresh;
}
