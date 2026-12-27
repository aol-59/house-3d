// Riyadh city centre. Plan +X points east, +Y north. Three.js is Y up, north is -Z.
// NOAA solar coordinates (Julian centuries), evaluated in UTC from Saudi civil time.
const RiyadhSun=(()=>{
 const rad=Math.PI/180,lat=24.7136*rad,lon=46.6753,offset=180;
 function position(date,minutes){
  const t=(Date.parse(date+'T00:00:00Z')/86400000-10957.5+(minutes-offset)/1440)/36525;
  const L=(280.46646+t*(36000.76983+t*.0003032))%360*rad;
  const M=(357.52911+t*(35999.05029-.0001537*t))*rad;
  const e=.016708634-t*(.000042037+.0000001267*t);
  const C=(1.914602-t*(.004817+.000014*t))*Math.sin(M)+(.019993-.000101*t)*Math.sin(2*M)+.000289*Math.sin(3*M);
  const omega=(125.04-1934.136*t)*rad;
  const lambda=L+(C-.00569-.00478*Math.sin(omega))*rad;
  const eps=(23+(26+(21.448-t*(46.815+t*(.00059-.001813*t)))/60)/60+.00256*Math.cos(omega))*rad;
  const dec=Math.asin(Math.sin(eps)*Math.sin(lambda));
  const y=Math.tan(eps/2)**2;
  const eq=4/rad*(y*Math.sin(2*L)-2*e*Math.sin(M)+4*e*y*Math.sin(M)*Math.cos(2*L)
   -.5*y*y*Math.sin(4*L)-1.25*e*e*Math.sin(2*M));
  const hour=(minutes+eq+4*lon-offset-720)*rad/4;
  const east=-Math.cos(dec)*Math.sin(hour);
  const north=Math.cos(lat)*Math.sin(dec)-Math.sin(lat)*Math.cos(dec)*Math.cos(hour);
  const up=Math.sin(lat)*Math.sin(dec)+Math.cos(lat)*Math.cos(dec)*Math.cos(hour);
  return {east,north,up,alt:Math.asin(up)/rad,az:(Math.atan2(east,north)/rad+360)%360,hour};
 }
 function events(date){
  function root(lo,hi,fn){
   for(let i=0;i<19;i++){
    const t=(lo+hi)/2;
    if(fn(position(date,t))<0)lo=t;else hi=t;
   }
   return (lo+hi)/2;
  }
  const noon=root(500,900,s=>s.hour);
  // Standard apparent sunrise and sunset include refraction and the solar radius.
  return {rise:root(0,noon,s=>s.alt+.833),noon,set:root(noon,1440,s=>-s.alt-.833)};
 }
 function now(){
  const d=new Date(Date.now()+offset*60000);
  return {date:d.toISOString().slice(0,10),minutes:d.getUTCHours()*60+d.getUTCMinutes()};
 }
 return {position,events,now};
})();
if(typeof module!=='undefined')module.exports=RiyadhSun;

// A shared depth atlas sees the whole plot from the sun. Meshes share vertex
// buffers with the walk. Only a sun/scene change needs another depth pass.
function installSunShadows(renderer){
 const size=Math.min(renderer.capabilities.maxTextureSize,matchMedia('(pointer:coarse)').matches?2048:3072);
 const camera=new THREE.OrthographicCamera(-18,18,18,-18,.5,79.5);
 const center=new THREE.Vector3(4,5,-10);
 const depth=new THREE.DepthTexture(size,size,THREE.UnsignedIntType);
 depth.minFilter=depth.magFilter=THREE.NearestFilter;
 const target=new THREE.WebGLRenderTarget(size,size,{depthTexture:depth,generateMipmaps:false});
 const casters=new THREE.Scene(),flat=new THREE.MeshBasicMaterial({side:THREE.DoubleSide,colorWrite:false});
 const uniforms={sunMap:{value:depth},sunVP:{value:new THREE.Matrix4()},sunDir:{value:new THREE.Vector3()},
  sunColor:{value:new THREE.Vector3()},sunLevel:{value:0},sunTexel:{value:1/size},skyGain:{value:1}};
 let lastLayout=null,links=[],changed=true,additional=null,revision=0,cacheKey='';
 const masks=new Map(),localLens=new THREE.PerspectiveCamera(148,1,.065,6.3);
 let localTarget;
 camera.layers.enable(1);localLens.layers.set(1);
 Object.assign(uniforms,{castIds:{value:new THREE.Vector3()},castDepth:{value:null},
  castVP:{value:Array.from({length:3},()=>new THREE.Matrix4())}});
 function additions(group){
  additional=group;lastLayout=null;revision++;
 }
 // Only the editable pieces require an extra pass. Baked fixtures retain
 // the independently traced visibility of the base layout.
 function localShadows(){
  const ids=uniforms.castIds.value;
  if(!additional?.visible||!additional.children.length||!study.current||sunClock?.natural){
   ids.set(0,0,0);cacheKey='';return;
  }
  const scores=new Map(),bounds=[];
  for(const item of additional.children){
   const p=item.position;
   if(Math.abs(p.y-floor*stairs.H)>.55)continue;
   const box=new THREE.Box3();
   for(const child of item.children)if(!child.material.transparent)box.expandByObject(child);
   bounds.push(box);
   for(const f of study.current.list){
    if(!power[f.room]||!study.current.gain(f.room,f)||f.src.length!==1)continue;
    const [u,v,z,lm,kind]=f.src[0],dz=z-p.y;
    if(dz<1.25||dz>3.25||kind===4)continue;
    const d2=(p.x-u)**2+(p.z+v)**2;
    if(d2>15)continue;
    const score=lm*dz/(dz*dz+d2)**1.5*(f.room===item.userData.zone?2:1);
    scores.set(f,Math.max(scores.get(f)||0,score));
   }
  }
  const lamps=[...scores.keys()].sort((a,b)=>scores.get(b)-scores.get(a)).slice(0,3);
  const key=[revision,...lamps.map(f=>f.id)].join('.');
  if(key===cacheKey)return;
  cacheKey=key;ids.set(0,0,0);
  if(!lamps.length)return;
  const dim=512;
  if(!localTarget){
   const tex=new THREE.DepthTexture(dim*3,dim,THREE.UnsignedIntType);
   tex.minFilter=tex.magFilter=THREE.NearestFilter;
   localTarget=new THREE.WebGLRenderTarget(dim*3,dim,{depthTexture:tex});
   uniforms.castDepth.value=tex;
  }
  const prior=renderer.getRenderTarget(),auto=renderer.autoClear;
  try{
   renderer.autoClear=false;renderer.setRenderTarget(localTarget);renderer.clear();
   lamps.forEach((lamp,i)=>{
    const [u,v,z]=lamp.center;
    ids.setComponent(i,lamp.id);
    // Fit each depth tile to the actual caster bounds rather than spreading
    // the texels over the whole cone of a wide downlight.
    let l=Infinity,r=-Infinity,b=Infinity,t=-Infinity;
    for(const box of bounds){
     if(box.min.y>=z-.1)continue;
     for(const y of [box.min.y,box.max.y]){
      const dz=Math.max(.1,z-y);
      l=Math.min(l,(box.min.x-u)/dz);r=Math.max(r,(box.max.x-u)/dz);
      b=Math.min(b,(-box.max.z-v)/dz);t=Math.max(t,(-box.min.z-v)/dz);
     }
    }
    const near=localLens.near;
    localLens.projectionMatrix.makePerspective(near*(l-.04),near*(r+.04),near*(t+.04),near*(b-.04),near,localLens.far);
    localLens.projectionMatrixInverse.copy(localLens.projectionMatrix).invert();
    localLens.position.set(u,z,-v);localLens.rotation.x=-Math.PI/2;localLens.updateMatrixWorld();
    uniforms.castVP.value[i].multiplyMatrices(localLens.projectionMatrix,localLens.matrixWorldInverse);
    localTarget.viewport.set(i*dim,0,dim,dim);renderer.setRenderTarget(localTarget);
    renderer.render(casters,localLens);
   });
  }finally{renderer.autoClear=auto;renderer.setRenderTarget(prior)}
 }
 function aim(s){
  const {sunDir,sunLevel,sunColor,skyGain}=uniforms;
  const step=THREE.MathUtils.smoothstep;
  sunDir.value.set(s.east,s.up,-s.north);
  sunLevel.value=step(s.alt,-.5,1.4)*Math.pow(Math.max(0,s.up),.32);
  const white=step(s.alt,0,32);
  sunColor.value.set(1,.39+.51*white,.13+.64*white).multiplyScalar(3.45*sunLevel.value);
  skyGain.value=.42+.58*step(s.alt,-3,36);
  changed=true;
 }
 function link(source,extra=false){
  let mat=flat;
  if(extra===true&&source.userData.cutout){
   const mask=source.userData.cutout;
   if(!masks.has(mask))masks.set(mask,new THREE.MeshBasicMaterial({side:THREE.DoubleSide,colorWrite:false,alphaMap:mask,alphaTest:.43}));
   mat=masks.get(mask);
  }
  const proxy=new THREE.Mesh(source.geometry,mat);
  if(extra===true)proxy.layers.set(1);
  proxy.matrixAutoUpdate=false;proxy.frustumCulled=false;casters.add(proxy);
  links.push({source,proxy});
 }
 function render(){

  if(lastLayout!==layout){
   casters.clear();links=[];lastLayout=layout;changed=true;
   for(const o of layout.objects){
    if(o.isMesh&&o.material.uniforms?.sunMap&&!o.material.defines.GLASS)link(o);
   }
   if(layout!==originalRoom)privacy.stage.children.forEach(link);
   privacy.rollerStage.children.forEach(link);
   if(layout===furnished&&!layout.family&&additional)additional.traverse(o=>{if(o.isMesh&&!o.material.transparent)link(o,true)});
   cacheKey='';
  }
  for(const {source,proxy} of links){
   source.updateWorldMatrix(true,false);
   if(!source.matrixWorld.equals(proxy.matrix)||source.visible!==proxy.visible){
    proxy.matrix.copy(source.matrixWorld);proxy.matrixWorldNeedsUpdate=true;proxy.visible=source.visible;changed=true;
   }
  }
  localShadows();
  if(!changed||!uniforms.sunLevel.value)return;
  const dir=uniforms.sunDir.value;
  camera.position.copy(center).addScaledVector(dir,40);
  camera.up.set(0,0,-1);camera.lookAt(center);camera.updateMatrixWorld();
  // Fit the shadow projection to the plot, street and highest roof.
  const a=Math.abs,b=camera.matrixWorldInverse.elements;
  const w=6*a(b[0])+7*a(b[4])+16*a(b[8])+1;
  const h=6*a(b[1])+7*a(b[5])+16*a(b[9])+1;
  camera.left=-w;camera.right=w;camera.top=h;camera.bottom=-h;camera.updateProjectionMatrix();
  uniforms.sunVP.value.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
  const previous=renderer.getRenderTarget();
  renderer.setRenderTarget(target);
  try{renderer.render(casters,camera)}finally{renderer.setRenderTarget(previous)}
  changed=false;
 }
 function invalidate(){lastLayout=null;changed=true;cacheKey=''}
 return {uniforms,aim,render,additions,invalidate};
}

// A small comparison filter softens the silhouette of moved furniture.
const localShadowShader=`
 #if defined(LOCAL_LIGHTS)
 uniform vec3 castIds;
 uniform sampler2D castDepth;
 uniform mat4 castVP[3];
 vec3 castValues;
 float localVisibility(int i,vec3 p){
  if(castIds[i]<.5)return 1.;
  vec4 loc=castVP[i]*vec4(p,1.);
  if(loc.w<.08)return 1.;
  vec3 s=loc.xyz/loc.w*.5+.5;
  if(s.z>1.||any(greaterThan(abs(s.xy-.5),vec2(.494))))return 1.;
  vec2 cell=s.xy*512.-.5,f=fract(cell),r=1.-f;
  vec2 a=r*r*r/6.,d=f*f*f/6.,b=(4.-6.*f*f+3.*f*f*f)/6.,c=1.-a-b-d;
  vec4 wx=vec4(a.x,b.x,c.x,d.x),wy=vec4(a.y,b.y,c.y,d.y);
  float shade=0.;
  for(int j=0;j<4;j++)for(int k=0;k<4;k++){
   vec2 uv=(floor(cell)+vec2(float(j),float(k))-.5)/512.;
   shade+=wx[j]*wy[k]*step(s.z-.00019,texture2D(castDepth,vec2((uv.x+float(i))/3.,uv.y)).x);
  }
  return .21+.79*shade;
 }
 float castVisibility(float id){
  return id==castIds.x?castValues.x:id==castIds.y?castValues.y:id==castIds.z?castValues.z:1.;
 }
 #endif
`;
const sunShader=`
 uniform sampler2D sunMap;
 uniform mat4 sunVP;
 uniform vec3 sunDir,sunColor;
 uniform float sunTexel,sunLevel,skyGain;
 float solarVisibility(vec3 worldPos,vec3 normal){
  float facing=dot(normal,sunDir);
  if(sunLevel<=0. || facing<=0.)return 0.;
  vec3 p=(sunVP*vec4(worldPos+normal*(.007+sunTexel*28.*(1.-facing)),1.)).xyz*.5+.5;
  if(any(greaterThan(abs(p.xy-.5),vec2(.499))))return 1.;
  // Compensate for a sloping receiver when filtering neighbouring depth samples.
  vec3 plane=mat3(sunVP)*normal;
  vec3 rows=vec3(length(vec3(sunVP[0].x,sunVP[1].x,sunVP[2].x)),length(vec3(sunVP[0].y,sunVP[1].y,sunVP[2].y)),2./79.);
  plane/=rows*rows;
  vec2 slope=clamp(-plane.xy/min(plane.z,-.01),vec2(-2.),vec2(2.));
  vec2 grid=p.xy/sunTexel-.5;
  vec2 frac=fract(grid);
  // Cubic B-spline weights give a continuous penumbra across depth pixels.
  // Evaluate each depth comparison on the receiver plane before filtering.
  vec2 r=1.-frac;
  vec2 w0=r*r*r/6.,w3=frac*frac*frac/6.;
  vec2 w1=(4.-6.*frac*frac+3.*frac*frac*frac)/6.;
  vec2 w2=1.-w0-w1-w3;
  vec4 wx=vec4(w0.x,w1.x,w2.x,w3.x),wy=vec4(w0.y,w1.y,w2.y,w3.y);
  float lit=0.;
  for(int j=0;j<4;j++)for(int i=0;i<4;i++){
   vec2 delta=(vec2(float(i),float(j))-1.-frac)*sunTexel;
   float depth=texture2D(sunMap,p.xy+delta).r;
   lit+=wx[i]*wy[j]*step(p.z+dot(slope,delta)-.000065,depth);
  }
  return lit;
 }`;

function installSunClock(shadows){
 const panel=$('sunPanel'),toggle=$('sunToggle'),range=$('sunRange'),date=$('sunDate'),play=$('sunPlay');
 const plot=$('sunPlot').getContext('2d'),now=RiyadhSun.now(),params=new URLSearchParams(location.search);
 date.value=params.get('date')||now.date;
 if(!date.value||!date.validity.valid)date.value=now.date;
 let day=RiyadhSun.events(date.value),minutes=now.minutes,enabled=false,running=false,last=0,position;
 if(minutes<day.rise+15||minutes>day.set-15)minutes=9*60;
 const time=m=>[Math.floor(Math.round(m)/60),Math.round(m)%60].map(v=>String(v).padStart(2,'0')).join(':');
 const label=(en,ar)=>houseLanguage.arabic?ar:en;
 function path(){
  const ctx=plot;
  ctx.setTransform(2,0,0,2,210,210);ctx.clearRect(-105,-105,210,210);
  const circle=(x,y,r,line,fill)=>{
   ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);
   if(fill){ctx.fillStyle=fill;ctx.fill()}
   if(line){ctx.strokeStyle=line;ctx.lineWidth=1;ctx.stroke()}
  };
  // Altitude rings in a north-up azimuthal projection. The horizon is the rim.
  const point=s=>{
   const a=s.az*Math.PI/180,r=78*(1-Math.max(s.alt,0)/90);
   return [Math.sin(a)*r,-Math.cos(a)*r];
  };
  circle(0,0,78,'#6a8983','#153531');
  for(const r of [26,52])circle(0,0,r,'#35544f');
  ctx.beginPath();ctx.moveTo(-78,0);ctx.lineTo(78,0);ctx.moveTo(0,-78);ctx.lineTo(0,78);
  ctx.strokeStyle='#45635d';ctx.stroke();
  ctx.fillStyle='#b5cac4';ctx.fillRect(-7,-13,14,26);ctx.fillStyle='#fbad57';ctx.fillRect(-7,10,14,4);
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.font=label('600 14px system-ui','600 11px system-ui');
  for(const [i,x,y] of [[0,0,-92],[1,93,0],[2,0,93],[3,-93,0]]){
   ctx.fillStyle=i===2?'#ffce83':'#bfd3cc';ctx.fillText((houseLanguage.arabic?['شمال','شرق','جنوب','غرب']:'NESW')[i],x,y);
  }
  ctx.beginPath();
  for(let j=0;j<=100;j++){
   const t=day.rise+(day.set-day.rise)*j/100;
   ctx.lineTo(...point(RiyadhSun.position(date.value,t)));
  }
  ctx.lineWidth=2.4;ctx.strokeStyle='#f2b562';ctx.stroke();
  for(let t=Math.ceil(day.rise/60)*60;t<day.set;t+=60)
   circle(...point(RiyadhSun.position(date.value,t)),2,null,'#ffe2a2');
  if(minutes>=day.rise&&minutes<=day.set){
   const xy=point(position);
   circle(...xy,13,null,'#ffc45e42');circle(...xy,7,'#fff7ca','#ffbd54');
  }
 }
 function captions(){
  play.textContent=running?label('Ⅱ Pause','Ⅱ إيقاف مؤقت'):label('▶ Play','▶ تشغيل');
  play.setAttribute('aria-pressed',String(running));
  toggle.setAttribute('aria-expanded',String(!panel.hidden));
  toggle.setAttribute('aria-pressed',String(enabled));
  toggle.classList.toggle('timed',enabled&&panel.hidden);
  toggle.querySelector('span').textContent=enabled&&panel.hidden?time(minutes):label('Sun path','مسار الشمس');
  toggle.title=label('Sun path','مسار الشمس')+(enabled?' · '+time(minutes):'');
 }
 function update(){
  position=RiyadhSun.position(date.value,minutes);
  if(enabled){
   shadows.aim(position);
   const dark=position.alt<-.833;
   if(dark!==nightMode)setLighting(dark,false,true);
   $('day').setAttribute('aria-pressed','false');$('night').setAttribute('aria-pressed','false');
   blend=1-THREE.MathUtils.smoothstep(position.alt,-6,10);
   dirty=true;
  }
  range.value=Math.round(minutes);range.setAttribute('aria-valuetext',time(minutes));
  $('sunTime').textContent=time(minutes);
  $('sunAltitude').textContent=position.alt.toFixed(1)+'°';
  $('sunBearing').textContent=(Math.round(position.az)%360)+'°';
  captions();path();
 }
 function calendar(){
  day=RiyadhSun.events(date.value);
  range.style.setProperty('--rise',day.rise/14.4+'%');range.style.setProperty('--set',day.set/14.4+'%');
  for(const [key,m] of [['Rise',day.rise],['Noon',day.noon],['Set',day.set]]){
   const b=$('sun'+key);
   b.querySelector('b').textContent=time(m);b.onclick=()=>{seek(m);address()};
  }
 }
 function address(){
  if(location.protocol==='file:')return;
  const url=new URL(location.href),q=url.searchParams;
  if(enabled){
   q.set('date',date.value);q.set('sun',time(minutes));url.hash='';
   if($('sunNatural').checked)q.set('light','natural');else q.delete('light');
  }else if(q.has('sun')){
   q.delete('sun');q.delete('date');q.delete('light');
  }
  if(url.href!==location.href)history.replaceState(null,'',url);
 }
 function seek(t){running=false;minutes=Math.max(0,Math.min(1439,t));update()}
 function show(open){
  panel.hidden=!open;
  if(open){
   settings(false);lights.open(false);keys.clear();
   enabled=true;update();address();
  }
  captions();
 }
 function exit(){
  const wasEnabled=enabled;enabled=running=false;show(false);if(wasEnabled)address();
  shadows.aim(RiyadhSun.position(now.date,600));dirty=true;
 }
 function tick(ms){
  if(!running||!lightReady)return;
  if(!last||document.hidden){last=ms;return}
  const dt=ms-last;
  if(dt<65)return;
  minutes+=Math.min(dt,1000)*Number($('sunSpeed').value)/1000;last=ms;
  if(minutes>=day.set+35){minutes=day.set+35;running=false}
  update();if(!running)address();
 }
 toggle.onclick=()=>show(panel.hidden);
 $('sunNatural').onchange=()=>{dirty=true;address()};
 range.onchange=address;
 $('sunAll').onclick=()=>{minutes=day.rise-25;running=true;last=0;update()};
 $('sunHide').onclick=()=>show(false);
 $('sunNow').onclick=()=>{const moment=RiyadhSun.now();date.value=moment.date;calendar();seek(moment.minutes);address()};
 range.oninput=()=>seek(range.valueAsNumber);
 date.onchange=()=>{
  if(!date.value||!date.validity.valid)date.value=now.date;
  calendar();seek(minutes);address();
 };
 play.onclick=()=>{
  if(!running&&(minutes>=day.set+35||minutes<day.rise-35))minutes=day.rise-25;
  running=!running;last=0;update();if(!running)address();
 };
 document.addEventListener('visibilitychange',()=>{last=0});
 addEventListener('houselanguage',()=>{captions();path()});
 addEventListener('keydown',e=>{if(e.key==='Escape'&&!panel.hidden)show(false)});
 calendar();exit();update();
 const custom=params.get('sun');
 if(custom!==null){
  $('sunNatural').checked=params.get('light')==='natural';
  if(/^([01]\d|2[0-3]):[0-5]\d$/.test(custom))minutes=Number(custom.slice(0,2))*60+Number(custom.slice(-2));
  show(true);
 }
 return {tick,exit,show,get natural(){return enabled&&$('sunNatural').checked},get active(){return enabled},get running(){return running},get position(){return position}};
}
