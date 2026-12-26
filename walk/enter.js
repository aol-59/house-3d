
const $=id=>document.getElementById(id),scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(48,1,.025,75);
const renderer=new THREE.WebGLRenderer({antialias:true});renderer.outputColorSpace=THREE.SRGBColorSpace;
const canvas=renderer.domElement;document.querySelector('main').append(canvas);
function unpack(s){const t=atob(s),a=new Uint8Array(t.length);for(let i=0;i<t.length;i++)a[i]=t.charCodeAt(i);return a}
let lightReady=false;

const tint=new Float32Array(96).fill(1);
const power=new Float32Array(32);power.fill(1,1,zones.length+1);
const lights=houseSwitches(power,()=>{dirty=true});
const study=createStudy(id=>tint[id*3]);const sunShadows=installSunShadows(renderer);let sunClock;
const photo=installPhoto(renderer,camera,scene);
const firstObject=scene.children.length;
let illuminate=installInterior(scene,power,tint,()=>{if(window.streetLoad)window.streetLoad.prepareStreet();else lightReady=dirty=true},{bakedLight,nightLight,circuitMap,daylight,glowPoints,sconces,lantern});
let furnished={objects:scene.children.slice(firstObject),illuminate,family:familyItems};
const places=[
['G  ·  Street entrance',[3.46,-3.15,1.48],[3.46,5.42]],
['G  ·  Main entrance',[3.493,5.56,1.6],[1.71,9.83]],['G  ·  Family entrance',8],['G  ·  Front majlis',[3.93,7.38,1.6],[1.16,9.52]],['G  ·  Kitchen',12],
['G  ·  Family entry',[6.467,12.40,1.6],[6.48,16.18]],
['G  ·  Sliding wall',[3.535,12.31,1.6],[2.67,13.94]],
['G  ·  Tall window',[3.478,16.71,1.6],[6.45,16.26]],
['G  ·  Storage entrance',[6.135,20.45,1.6],[6.16,23.9]],
['G  ·  Garden bedroom',[3.061,24.12,1.6],[1.07,23.305]],
['G  ·  En suite',[3.878,23.482,1.6],[4.394,22.29]],
['G  ·  Storage',[6.326,22.625,1.6],[6.26,24.63]],
['1  ·  Lounge',9],['1  ·  Primary entry',15],['1  ·  Primary bed',[6.91,8.93,4.88],[5.03,6.54]],
['1  ·  Bedroom 2',[4.97,18.59,4.88], [6.68,19.8]],
['1  ·  Dressing room',[1.27,7.805,4.9],[2.023,4.445]],
['1  ·  Bedroom 4',[1.99,12.98,4.88],[3.26,14.66]],
['R  ·  Terrace living room',[1.432,12.53,8.2],[4.399,13.773]],['R  ·  Terrace',14],
['R  ·  Landing',[3.16,16.51,8.18],[3.93,18.3]],['R  ·  Gaming room',[6.15,18.504,8.2],[7.587,19.534]],
['G  ·  TV wall',[3.51,7.815,1.60],[1.62,11.88]],
['G  ·  Corner sofa',[3.74,10.39,1.60],[1.565,7.59]],
['G  ·  Skylit majlis',[6.344,12.32,1.60],[6.58,16.79]],
['G  ·  Sofa view',[1.904,7.81,1.60],[1.897,11.91]],
['G  ·  Driver entrance',[1.993,-2.655,1.48],[1.503,.14]],
['G  ·  Driver suite',[1.762,.32,1.6],[.938,2.23]],
['G  ·  Driver bathroom',[.561,2.831,1.6],[2.31,3.214]],
['R  ·  Terrace sofa',[3.657,14.953,8.2],[.728,13.706]],
['G  ·  Glass entrance',[6.841,9.81,1.6],[6.91,12.328]],
['G  ·  Majlis TV',[6.785,13.866,1.6],[5.68,15.121]],
['1  ·  Lower stair window',[.85,20.22,2.92],[1.35,21.83]],
['R  ·  Upper stair window',[.85,20.22,6.22],[1.35,21.83]],
['G  ·  Dining',[4.57,13.86,1.60],[2.30,15.40]],
['G  ·  Courtyard olive',[3.46,4.52,1.60],[.785,4.53]],
['1  ·  Suite door',[.775,11.97,4.90],[.775,9.875]],
['R  ·  Coffee nook',[2.86,16.60,8.20],[.29,16.60]]
];
const mask=masks.map(unpack),menu=$('room'),keys=new Set();
const order=[0,26,27,28,35,1,3,23,25,22,6,34,4,2,30,5,24,31,7,8,9,10,11,32,12,36,13,14,15,16,17,33,37,18,29,19,20,21];
order.forEach(i=>menu.add(new Option(places[i][0],i)));
let nav=createNavigation(stairs,mask);furnished.nav=nav;
const routeLines=[
 'M3.46 28.15V18.73L3.04 18.55V15.4L3.39 14.95V7.75H2.14V6.83H.72V3.87H1.96',
 'M.72 3.87H1.96V7.82H.72V3.87H1.96',
 'M.72 3.87H1.96V8.37H3.48V10.2L2.93 10.8V17.5'
];
$('guide').onclick=()=>{
 const show=$('guide').getAttribute('aria-pressed')!=='true';
 $('route').style.display=show?'':'none';$('guide').setAttribute('aria-pressed',String(show));
};
menu.add(new Option('Jump to room…','jump'));menu.options[menu.length-1].disabled=true;
let lastStart=0,origin;
let x,y,h,yaw,pitch,floor,dirty=true,walker,eye=1.6,angle=84;
let nightMode=location.hash==='#night',blend=+nightMode;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
function setLighting(on,updateAddress=true,fromClock=false){
 if(!fromClock)sunClock?.exit();
 if(updateAddress && location.protocol!=='file:'){
  const url=new URL(location.href);
  url.hash=on?'night':'day';
  history.replaceState(null,'',url);
 }
 nightMode=on;
 document.body.classList.toggle('night',on);
 $('day').setAttribute('aria-pressed',String(!on));
 $('night').setAttribute('aria-pressed',String(on));
 dirty=true;
}
$('day').onclick=()=>setLighting(false);
$('night').onclick=()=>setLighting(true);
setLighting(nightMode,false);
addEventListener('hashchange',()=>setLighting(location.hash==='#night',false));
const clampPitch=v=>Math.max(-1.43,Math.min(1.43,v));
// Respect the model's road, kerb, courtyard, threshold and interior datums.
function eyeTarget(){
 if(walker.layer!==0 || walker.z>0)return walker.z+eye;
 if(layout!==originalRoom&&(y>=22||(x<2.59&&y>=0&&y<=3.87)||(x>=5.185&&y>=11.90&&y<=17.15)))return eye;
 if(y< -1.82)return eye-.20;
 if(y< -1.645)return eye-.07;
 if(y<0)return eye-.065;
 if(x>=2.50 && x<=4.63 && y>=4.199 && y<5.195)return eye-.005;
 const frontLine=x<=4.63?5.195:x<=5.185?7.85:x<=5.95&&y<=11.90?7.85:17.15;
 return eye-(y<frontLine||y>22?.065:0);
}
function syncPosition(){
 x=walker.x;y=walker.y;
 if(origin && Math.hypot(x-origin[0],y-origin[1])>.6)menu.value='jump';
 const level=Math.round(walker.z/stairs.H);
 if(floor!==level){
  floor=level;$('route').setAttribute('d',routeLines[level]);
  $('ref').setAttribute('href','maps/level'+floor+'.svg');
 }
 const previous=lights.active;
 lights.locate(x,y,floor,walker.layer);
 if(lights.active!==previous)media.sync();
 measures.update();
 const label=layout!==originalRoom&&[2,10,23,27,29,30,31].includes(lights.active)?zones[lights.active-1][1]:nav.guidance(walker);
 $('studyMap').style.display=floor===0&&layout!==originalRoom?'':'none';
 if($('location').textContent!==houseLanguage.t(label))$('location').textContent=label;
}
function start(){

 if(menu.value==='jump')menu.value=lastStart;if(window.streetLoad?.queue(menu.value))return;
 lastStart=+menu.value;seated=lastStart===25&&layout===furnished;
 let [,k,t]=places[lastStart],p=k;
 if(typeof k==='number')[p,t]=Object.values(cams)[k-1];
 [x,y,h]=p;origin=[x,y];walker=nav.at(x,y,lastStart===32?3:lastStart===33?4:Math.floor(h/stairs.H));h=eyeTarget();keys.clear();
 syncPosition();yaw=Math.atan2(t[0]-x,t[1]-y);pitch=({3:-.212,5:.006,6:-.042,7:.068,8:-.08,9:-.193,10:-.576,11:.39,16:-.10,22:-.15,23:-.252,24:-.221,25:.012,26:-.086,27:-.386,28:-.483,21:-.108,18:-.201,29:-.215,30:-.048,31:-.343,32:.52,33:.575,1:-.197,34:-.31,35:-.136,36:-.065,37:-.091})[lastStart]||0;dirty=true;
}
function fit(){
 const width=document.documentElement.clientWidth,height=Math.max(100,innerHeight-124);
 camera.aspect=width/height;
 const half=THREE.MathUtils.degToRad(angle/2);
 camera.fov=THREE.MathUtils.radToDeg(2*Math.atan(Math.tan(half)/Math.max(1,camera.aspect)));
 const budget=matchMedia('(pointer:coarse)').matches?1650000:4300000;
 const density=Math.min(2,Math.max(1.25,devicePixelRatio),Math.sqrt(budget/(width*height)));
 photo.resize(density);
 camera.updateProjectionMatrix();renderer.setSize(width,height);dirty=true;
 // Indicate the current horizontal viewing angle on the mini plan.
 const edge=3*Math.tan(half)*Math.min(1,camera.aspect);
 $('marker').firstElementChild.setAttribute('d','M0 0L-'+edge+' -3H'+edge+'Z');
}
const speedInput=$('speed');
let walkSpeed=1,noticeTimer;
function setSpeed(value,announce=false){
 speedInput.value=value;
 walkSpeed=speedInput.valueAsNumber;
 const label=walkSpeed+'×';
 $('pace').textContent=$('speedVal').textContent=label;
 speedInput.setAttribute('aria-valuetext',label+' normal speed');
 try{localStorage.setItem('b03.walkSpeed',String(walkSpeed))}catch{}
 const notice=$('speedNotice');
 clearTimeout(noticeTimer);
 notice.hidden=!announce;
 if(announce){
  notice.textContent='Walking speed  '+label;
  noticeTimer=setTimeout(()=>notice.hidden=true,1300);
 }
}
let savedSpeed;
try{savedSpeed=Number(localStorage.getItem('b03.walkSpeed'))}catch{}
setSpeed(savedSpeed>=.5&&savedSpeed<=5?savedSpeed:1);
speedInput.oninput=()=>setSpeed(speedInput.value);
function applyView(){
 eye=Number($('eye').value)/100;angle=Number($('angle').value);
 $('eyeVal').textContent=eye.toFixed(2)+' m';$('angleVal').textContent=angle+'°';
 fit();
}
$('lightMenu').onclick=()=>{settings(false);lights.open($('lightPanel').hidden)};
function settings(show){
 if(show)sunClock?.show(false);
 $('settings').classList.remove('adjusting');
 if(show){lights.open(false);}
 $('settings').hidden=!show;$('view').setAttribute('aria-expanded',String(show));
 if(show)keys.clear();else document.activeElement?.blur();
}
$('view').onclick=()=>settings($('settings').hidden);
$('done').onclick=()=>settings(false);
$('defaults').onclick=()=>{setSpeed(1);$('eye').value=160;$('angle').value=84;applyView();pitch=0;dirty=true};
for(const id of ['eye','angle'])$(id).oninput=applyView;
menu.onchange=()=>{settings(false);start()};$('reset').onclick=start;
let emptyRoom=null,originalRoom=null,layout=furnished;window.streetLoad?.hinge();
const furnitureButton=$('furniture');
function loadLayoutFile(path){
 return new Promise((ok,fail)=>{
  const script=document.createElement('script');script.src=path;script.async=false;
  script.onload=ok;script.onerror=fail;document.head.append(script);
 });
}
async function bareLayout(){
 // Independent light maps remove all furniture shadows, including at night.
 await Promise.all([loadLayoutFile('walk/empty-0.js?v=3d19e57121c07e4c'),loadLayoutFile('walk/empty-1.js?v=32cf368d74137cfb'),loadLayoutFile('walk/empty-2.js?v=72dc055c750cba3e'),loadLayoutFile('walk/empty-3.js?v=5ec0c987d93dabc8'),loadLayoutFile('walk/empty-4.js?v=8cc6e53de43a4062')]);await loadLayoutFile('walk/empty.js?v=28bd819feff18a45');await loadLayoutFile('walk/empty-navigation.js?v=8bdacbf1ba9050db');
 const data=window.emptyWalk;
 const temp=new THREE.Group();
 let illuminate;
 await new Promise(resolve=>{illuminate=installInterior(temp,power,tint,resolve,{...data,lantern:null})});
 return {objects:[...temp.children],illuminate,nav:createNavigation(stairs,data.masks.map(unpack))};
}
function safePosition(next,state){
 if(next.clear(state.layer,state.x,state.y))return state;
 // When restoring a sofa around the camera, move to the nearest reachable edge on the same level.
 for(let r=.04;r<3;r+=.04)for(let j=0;j<72;j++){
  const a=j*Math.PI/36,dx=r*Math.cos(a),dy=r*Math.sin(a);
  const b={...state};nav.advance(b,dx,dy);
  if(b.layer===state.layer&&next.clear(b.layer,b.x,b.y)&&Math.abs(b.z-state.z)<.01)return b;
 }
 return null;
}
function notice(text){
 const el=$('speedNotice');clearTimeout(noticeTimer);el.textContent=text;el.hidden=false;
 noticeTimer=setTimeout(()=>el.hidden=true,2000);
}
async function changeLayout(which){if(window.streetLoad)return window.streetLoad.layout(which);
 if(furnitureButton.disabled)return;
 const controls=[furnitureButton,$('familyGuide'),$('keepDesign'),$('tryDesign')];
 controls.forEach(el=>el.disabled=true);
 keys.clear();
 try{
  if(which==='empty'&&!emptyRoom)notice('Preparing view…');
  const next=which==='empty'?(emptyRoom??=await bareLayout()):
   which==='furnished'?furnished:await atelier.choose(which==='atelier');
  $('speedNotice').hidden=true;
  if(layout===next)return;

  const pose=safePosition(next.nav,walker);
  if(!pose){notice('Move into the aisle and try again');return}
  if(Math.hypot(pose.x-walker.x,pose.y-walker.y)>.025)notice('Moved clear of furniture');
  for(const o of layout.objects)scene.remove(o);
  for(const o of next.objects)scene.add(o);
  if(next===emptyRoom)family.reset();
  if(next!==emptyRoom){
   furnished=next;
   if(location.protocol!=='file:'){
    const url=new URL(location.href);
    if(next.atelier)url.searchParams.set('style','proposed');else url.searchParams.delete('style');
    url.searchParams.delete('furniture');history.replaceState(null,'',url);
   }
  }
  layout=next;
  seated=seated&&layout!==emptyRoom;media.sync();illuminate=next.illuminate;nav=next.nav;walker=pose;syncPosition();
  measures.additions([],()=>false);
  furnitureButton.setAttribute('aria-pressed',String(layout!==emptyRoom));
  furnitureButton.textContent=layout!==emptyRoom?'Hide furniture · F':'Show furniture · F';
  dirty=true;settings(false);
 }catch(error){console.error(error);notice(houseLanguage.arabic?'تعذر تحميل الأثاث، حاول مرة أخرى':'Retry loading furniture view')}
 finally{controls.forEach(el=>el.disabled=false);atelier.label()}
}
function toggleFurniture(){return changeLayout(layout===emptyRoom?'furnished':'empty')}
furnitureButton.onclick=toggleFurniture;
const media=installMedia(),measures=installMeasures();let seated=false;
const doorsUI=installDoors(()=>!!(window.streetLoad?.outside||window.streetLoad?.atDoor)),drawMirror=installMirror();
const privacy=installPrivacy();
const openAt=new URLSearchParams(location.search);
if(openAt.get('divider')==='open')doorsUI.doors[0].goal=doorsUI.doors[0].value=1;
menu.value=openAt.has('street')?'0':({suite:'36',coffee:'37',entry:'5',wall:'6',window:'7',lobby:'8',bed:'9',bath:'10',store:'11',dress:'16',tv:'22',sofa:'23',majlis:'24',seated:'25',driverDoor:'26',driver:'27',driverBath:'28',gaming:'21',living5:'18',sofa5:'29',glass:'30',majlisTV:'31',stair1:'32',stair2:'33',front:'1',living:'3',frontMajlis:'3',dining:'34',kitchen:'4',tree:'35'})[openAt.get('room')]||'0';
applyView();start();sunClock=installSunClock(sunShadows);study.install();photo.label();const family=installFamily();measures.additions([],()=>false);addEventListener('resize',fit);
addEventListener('houselanguage',()=>{dirty=true});
let drag=null;
const initial=new URLSearchParams(location.search);
const atelier=installAtelier();
if(initial.get('furniture')==='off')toggleFurniture();
else if(initial.get('style')==='proposed')changeLayout('atelier').then(()=>{if(initial.has('stop'))family.start()});
else if(initial.has('stop'))family.start();
canvas.onpointerdown=e=>{lights.open(false);settings(false);canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,e.pointerId]};
canvas.onpointermove=e=>{if(!drag||drag[2]!==e.pointerId)return;yaw-=(e.clientX-drag[0])*.004;pitch=clampPitch(pitch+(e.clientY-drag[1])*.004);drag=[e.clientX,e.clientY,e.pointerId];dirty=true};
canvas.onlostpointercapture=e=>{if(drag?.[2]===e.pointerId)drag=null};
for(let b of document.querySelectorAll('[data-k]')){
 b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);keys.add(b.dataset.k)};
 b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>keys.delete(b.dataset.k);
 b.oncontextmenu=e=>e.preventDefault()
}
// Physical keys also work with an Arabic keyboard layout.
function toggleOverlays(){
 const hide=document.body.classList.toggle('clean');
 $('clean').textContent=hide?'Show overlays · V':'Hide overlays · V';
 $('clean').setAttribute('aria-pressed',String(hide));
 settings(false);lights.open(false);dirty=true;
}
$('clean').onclick=toggleOverlays;
const keyName=e=>e.key==='Shift'?(e.code||'Shift'):/^Key[WASDRNLFVE]$/.test(e.code)?e.code[3].toLowerCase():e.key.toLowerCase();
onkeydown=e=>{
 if(e.key==='Escape'){lights.open(false);settings(false);return}
 if(e.target.tagName==='SELECT'||e.target.tagName==='INPUT'||e.metaKey||e.ctrlKey||e.altKey)return;
 const k=keyName(e);
 if(e.key==='Shift'){keys.add(k);return}
 if(['+','=','-','−'].includes(k)||['Equal','Minus','NumpadAdd','NumpadSubtract'].includes(e.code)){
  e.preventDefault();
  const slower=k==='-'||k==='−'||e.code==='Minus'||e.code==='NumpadSubtract';
  setSpeed(walkSpeed+(slower?-.5:.5),true);return;
 }
 if(k==='e'){if(!e.repeat)doorsUI.press();return}
 if(k==='v'){if(!e.repeat)toggleOverlays();return}
 if(k==='f'){if(!e.repeat)toggleFurniture();return}
 if(k==='l'){e.preventDefault();if(!e.repeat)lights.flip();return}
 if(k==='n'){e.preventDefault();if(!e.repeat)setLighting(!nightMode);return}
 if(!['w','s','a','d','r','arrowup','arrowdown','arrowleft','arrowright'].includes(k))return;
 e.preventDefault();
 if(k==='r'){pitch=0;dirty=true;return}
 if(!keys.has(k)&&(k==='w'||k==='s')){
  pitch=clampPitch(pitch+(k==='w'?1:-1)*.022);dirty=true;
 }
 keys.add(k);
};
onkeyup=e=>keys.delete(keyName(e));onblur=()=>keys.clear();
function free(u,v){return nav.clear(walker.layer,u,v)}
let prev=performance.now();
function tick(now){
 const dt=Math.min(.04,(now-prev)/1000);prev=now;
 sunClock.tick(now);doorsUI.tick(dt);privacy.tick(dt);
 const vertical=+keys.has('w')-keys.has('s');
 if(vertical){pitch=clampPitch(pitch+vertical*dt*1.05);dirty=true}
 const f=+keys.has('arrowup')-keys.has('arrowdown'),r=+keys.has('d')-keys.has('a'),turn=+keys.has('arrowright')-keys.has('arrowleft');
 if(turn){yaw+=turn*dt*1.65;dirty=true}
 if(f||r){
 seated=false;

 const fast=keys.has('ShiftLeft')||keys.has('ShiftRight')||keys.has('Shift');
 const distance=dt*(walker.layer>=3?.91:1.18)*walkSpeed*(fast?2:1);
 // Check moving doors along the path even at full speed on a slow frame.
 const parts=Math.max(1,Math.ceil(distance/.095)),m=distance/(parts*Math.hypot(f,r));
 const dx=(Math.sin(yaw)*f+Math.cos(yaw)*r)*m,dy=(Math.cos(yaw)*f-Math.sin(yaw)*r)*m;
 for(let i=0;i<parts;i++){
  const original={...walker};
  nav.advance(walker,dx,dy);
  if(doorsUI.blocked(original,walker)||window.streetLoad?.waiting(walker)){walker=original;break}
 }
 syncPosition();dirty=true;
 }
 // Smooth changes in footing without overriding the viewer's gaze.
 const target=eyeTarget();
 if(Math.abs(target-h)>.0002){
  h+=(target-h)*(1-Math.exp(-13*dt));dirty=true;
 }
 if(!sunClock.active&&blend!==+nightMode){
  const step=reduced.matches?1:dt*2.4;
  blend=nightMode?Math.min(1,blend+step):Math.max(0,blend-step);
  dirty=true;
 }

 if(dirty && lightReady){photo.cancel(now);if(seated&&menu.value==="25")camera.position.set(1.904,1.17,-7.234);else camera.position.set(x,h,-y);camera.rotation.set(pitch,-yaw,0,'YXZ');study.update();measures.draw();sunShadows.render();illuminate(x,y,h,blend);
 $('plan').setAttribute('viewBox',y<0?'0 0 8 31':'0 0 8 25');
 $('marker').setAttribute('transform','translate('+x+' '+(25-y)+') rotate('+(yaw*180/Math.PI)+')');
 drawMirror();renderer.render(scene,camera);dirty=false;$('fallback').hidden=true;window.streetLoad?.begin()}else photo.refine(now);
 requestAnimationFrame(tick)
}
requestAnimationFrame(tick);

// Additional geometry and lighting are requested only on first selection.
function installAtelier(){
 const bar=$('stylePicker'),a=$('keepDesign'),b=$('tryDesign'),fire=$('hearthToggle');
 const t=(en,ar)=>houseLanguage.arabic?ar:en;
 let current=null,alternative=null,busy=false,warm=true;
 const plan=JSON.parse($('assets').textContent);
 function label(){
  const hidden=layout===emptyRoom;
  const alt=!!furnished.atelier;
  bar.setAttribute('aria-label',t('Compare designs','مقارنة التصميمين'));
  a.textContent=t('Current','الحالي');b.textContent=busy?t('Loading…','جارٍ التحميل…'):t('Proposed','المقترح');
  a.setAttribute('aria-pressed',String(!hidden&&!alt));
  b.setAttribute('aria-pressed',String(!hidden&&alt));
  b.title=t('New furniture, concealed suite door and roof coffee nook','الأثاث الجديد وباب الجناح المخفي وركن القهوة في السطح');
  fire.hidden=hidden||!alt;
  fire.setAttribute('aria-pressed',String(warm));
  fire.textContent=warm?t('Turn off terrace fireplace','إطفاء مدفأة صالة السطح'):t('Turn on terrace fireplace','تشغيل مدفأة صالة السطح');
 }
 function hearth(){
  for(const o of alternative?.objects||[])if(o.name==='lr/Hearth')o.material.uniforms.fixture.value=+warm;
  label();dirty=true;
 }
 fire.onclick=()=>{warm=!warm;hearth()};
 function geometry(list){
  return new Promise((resolve,reject)=>{
   const worker=new Worker(plan.worker),rows=[];
   let count=0;
   const abort=()=>{worker.terminate();reject(Error('Furniture geometry unavailable'))};
   worker.onerror=abort;
   worker.onmessage=({data})=>{
    if(data.failed)return abort();
    if(data.meshes){
     rows[data.id]=data.meshes;
     if(++count===list.length){worker.terminate();resolve(rows.flat())}
    }
   };
   worker.postMessage(list);
  });
 }
 async function prepare(){
  if(!window.atelierPlan)await loadLayoutFile(plan.furnishings);
  const {geometry:groups,maps,masks,items,lighting}=window.atelierPlan;
  const [daylight,images]=await Promise.all([geometry(groups),Promise.all(Object.entries(maps).map(async([k,url])=>{
   const img=new Image();img.src=url;await img.decode();
   if(img.naturalWidth!==4096||img.naturalHeight!==4096)throw Error('Incomplete lighting');
   return [k,img];
  }))]);
  const {bakedLight,nightLight,...channels}=Object.fromEntries(images);
  const circuitMap={...lighting.circuitMap,...channels};
  const temp=new THREE.Group();
  let illuminate;
  // Keep one set of material textures. On a streamed arrival the full scene
  // replaces the initial street group, so take maps from the live objects.
  const sharedFinishes=new Map();
  for(const o of current.objects){
   const u=o.material?.uniforms;
   if(!u?.albedoMap)continue;
   for(const [key,pair] of Object.entries(surfaces)){
    const a=u.albedoMap.value,d=u.detailMap.value;
    if(a.image===pair[0]&&d.image===pair[1])sharedFinishes.set(key,[a,d]);
   }
  }
  await new Promise(done=>{illuminate=installInterior(temp,power,tint,done,{...lighting,daylight,bakedLight,nightLight,circuitMap,sharedFinishes})});
  return {objects:[...temp.children],nav:createNavigation(stairs,masks.map(unpack)),family:items,atelier:true,circuitMap,illuminate};
 }
 async function choose(alt){
  if(window.streetLoad)await window.streetLoad.ready;
  current??=furnished;
  if(!alt)return current;
  if(!alternative){
   busy=true;label();
   try{alternative=await prepare();hearth()}finally{busy=false;label()}
  }
  return alternative;
 }
 a.onclick=()=>changeLayout('current');
 b.onclick=()=>changeLayout('atelier');
 addEventListener('houselanguage',label);label();
 return {choose,label};
}
function atelierCatalog(catalog){
 const item=(name,ar,center,size,turn=0)=>({name,ar,center,size,turn,parts:[]});
 catalog[28]=[
  item('Coffee nook','ركن القهوة',[.39,16.60,8.149],[1.22,.48,3.098],90),
  item('Stone countertop','سطح ركن القهوة',[.39,16.60,7.47],[1.22,.48,.046],90),
  ...[1.452,1.829].map((z,i)=>item('Walnut shelf '+(i+1),'رف خشبي '+(i+1),[.29,16.60,6.6+z],[1.036,.28,.043],90)),
  ...(catalog[28]||[])
 ];
 catalog[3]=catalog[3].map(o=>o.name==='Coffee table'?item('Walnut coffee table','طاولة الجوز',[2.275,8.975,.243],[1.15,.8,.416],90):o);
 catalog[7]=[...catalog[7],...[1.6,3].map((x,i)=>item('Brass pendant '+(i+1),'تعليقة نحاس '+(i+1),[x,15.43,2.382],[.62,.62,1.434]))];
 catalog[23]=[
  item('Curved sofa','كنبة منحنية',[.739,13.79,7.075],[2.76,1.04,.902],90),
  item('Travertine table','طاولة ترافرتين',[1.99,13.72,6.822],[1.05,.68,.384],90),
  item('Olive armchair','كرسي زيتوني',[1.95,15.14,7.025],[.76,.78,.79],60),
  ...catalog[23].filter(o=>!['Three-seat sofa','Pouf','Coffee table 1','Coffee table 2'].includes(o.name)),
  ...[12.242,14.826].map((y,i)=>item('Lit shelves '+(i+1),'رفوف بإضاءة '+(i+1),[4.594,y,8.358],[.489,.319,2.384],-90)),
  item('Decorative fireplace','مدفأة ديكورية',[4.333,13.534,6.993],[1.394,.045,.292],-90)
 ];
}
