// Coordinates use the source plan in metres. Both collision and drawing use the same motion.
function installDoors(locked=()=>false){
 const button=$('doorAction'),ray=new THREE.Raycaster();
 const doors=Object.entries({...doorPlan,
  suite:{axis:'x',at:9.875,lo:.15,hi:1.40,level:1,h:3.10,travel:1.265}
 }).map(([key,d])=>({level:0,...d,key,value:0,goal:0,hold:false,parts:[]}));
 const approach=1.15,depart=1.55;
 const concealed=d=>d.key==='divider'||d.key==='suite';
 let active=null,lastLayout=null,down=null;
 function space(d,p){
  const u=p[d.axis],v=p[d.axis==='x'?'y':'x'];
  return {u,v:v-d.at,gap:Math.hypot(Math.max(d.lo-u,0,u-d.hi),v-d.at)};
 }
 function gapToLeaf(d,p,f){
  const {u,v}=space(d,p);
  const gap=(a,b)=>Math.hypot(v,Math.max(a-u,0,u-b));
  const offset=f*d.travel,mid=(d.lo+d.hi)/2;
  if(d.split)return Math.min(gap(d.lo-offset,mid-offset),gap(mid+offset,d.hi+offset));
  return gap(d.lo+offset,d.hi+offset);
 }
 function place(d){
  const f=d.value;
  for(const o of d.parts){
   // Each centre leaf picks up the next panel after travelling one width.
   const leaf=o.name.split('/').at(-1);
   const delay=d.tracks&&/\d$/.test(leaf)?Number(leaf.slice(-1))/d.tracks:0;
   const offset=d.travel*Math.max(0,f-delay)*(d.split&&leaf.startsWith('left')?-1:1);
   if(d.axis==='x')o.position.x=offset;
   else o.position.z=-offset;
   o.visible=!!d.stack||f<.999;
  }
 }
 function swap(){
  lastLayout=layout;active=null;button.hidden=true;
  for(const d of doors){
   d.parts=layout.objects.filter(o=>o.name?.startsWith('door/'+d.key+'/'));
   if(d.parts.length&&walker.layer===d.level&&gapToLeaf(d,walker,d.value)<.205)d.goal=d.value=1;
   place(d);
  }
 }
 function toggle(d){
  if(!d||!d.parts.length||locked(d.key))return;
  if(d.goal&&space(d,walker).gap<.24){notice('Step clear of the door');return}
  d.goal=1-d.goal;d.hold=!d.goal;dirty=true;
  if(concealed(d))d.manualGap=space(d,walker).gap;
 }
 // Only offer doors from the spaces directly adjoining them.
 function adjacent(key,p){
  if(key==='suite')return p.y>8.60&&p.x>=.15&&p.x<=(p.y<9.80?2.10:1.40);
  if(key==='divider')return p.x<(p.y<11.80?4.30:4.85);
  if(key==='entrance')return p.x>5.94&&p.y>8&&p.y<16;
  if(key==='gamingBath')return p.x>=5.85&&p.y>=17.40;
  if(key==='driver')return p.y<=0||(p.x<2.45&&p.y<2.43);
  if(key==='shower')return p.x<2.45&&p.y>.2&&p.y<3.75;
  if(key==='store')return p.x>5.2225&&p.y>19.5;
  if(key==='bed')return p.y>22&&(p.x>=5.2225||p.y>=23.7);
  if(key==='bath')return p.x<5.2225&&p.y>=22&&(p.x>=3.395||p.y>=23.7);
  return true;
 }
 // Distance to the full opening, not the moving edge or camera target.
 // Separate thresholds keep a stationary visitor from cycling the panels.
 function proximity(d,gap){
  const near=walker.layer===d.level&&adjacent(d.key,walker);
  if(!near||locked(d.key)){
   d.goal=0;d.hold=false;d.manualGap=null;return;
  }
  // A deliberate tap or E works at the current viewpoint. Resume automatic
  // travel on approach, or when retreating from a manual opening farther out.
  if(d.manualGap!=null){
   if(d.hold&&gap>d.manualGap-.08&&gap<=approach&&gap>.30)return;
   if(!d.hold&&gap>depart&&gap<=d.manualGap+.06){
    d.manualGap=Math.min(d.manualGap,gap);return;
   }
   d.manualGap=null;d.hold=false;
  }
  if(gap<=approach)d.goal=1;
  else if(gap>=depart)d.goal=0;
 }
 function tick(dt){
  if(lastLayout!==layout)swap();
  let next=null,best=5;
  for(const d of doors){
   if(!d.parts.length)continue;
   if(locked(d.key)){d.goal=0;d.hold=false}
   const {u,v,gap}=space(d,walker);
   if(concealed(d))proximity(d,gap);
   else if(gap>1.1)d.hold=false;
   const target=(d.lo+d.hi)/2;
   const look=((d.axis==='x'?Math.sin(yaw):Math.cos(yaw))*(target-u)-(d.axis==='x'?Math.cos(yaw):Math.sin(yaw))*v)/Math.max(.001,Math.hypot(target-u,v));
   if(adjacent(d.key,walker)&&!locked(d.key)&&walker.layer===d.level&&gap<(d.key==='divider'?3.15:2.25)&&look>.22&&gap+1.35*(1-look)<best){
    best=gap+1.35*(1-look);next=d;
   }
   if(d.value!==d.goal){
    const f=d.value+Math.sign(d.goal-d.value)*Math.min(Math.abs(d.goal-d.value),dt*(d.tracks ? .82:1.36));
    if(walker.layer===d.level&&gapToLeaf(d,walker,f)<.196&&gapToLeaf(d,walker,f)<gapToLeaf(d,walker,d.value)){
     if(!d.goal){d.goal=1;d.hold=false}
    }else{d.value=f;place(d);dirty=true}
   }
  }
  active=next;
  button.hidden=!next||!$('settings').hidden||!$('lightPanel').hidden;
  if(next){
   const name={suite:'suite door',gamingBath:'bathroom door',driver:'street door',shower:'bathroom door',divider:'hidden door',entrance:'entry door',bed:'bedroom door',bath:'bathroom door',store:'storage door'}[next.key];
   const text=(next.goal?'Close ':'Open ')+name+' · E';
   if(button.textContent!==houseLanguage.t(text))button.textContent=text;
  }
 }
 function blocked(a,b){
  if(layout===originalRoom||a.layer!==b.layer)return false;
  for(const d of doors){
   if(!d.parts.length||d.level!==a.layer)continue;
   const old=space(d,a),now=space(d,b);
   if(!concealed(d)&&adjacent(d.key,a)&&!locked(d.key)&&!d.hold&&now.gap<.75&&Math.abs(now.v)<Math.abs(old.v)-.00001&&now.u>d.lo-.03&&now.u<d.hi+.03)d.goal=1;
   const distance=gapToLeaf(d,b,d.value);
   if(distance<.192&&distance<gapToLeaf(d,a,d.value)-.000001)return true;
  }
  return false;
 }
 canvas.addEventListener('pointerdown',e=>down=[e.clientX,e.clientY],true);
 canvas.addEventListener('pointerup',e=>{
  if(!down||!active||Math.hypot(e.clientX-down[0],e.clientY-down[1])>5)return;
  const r=canvas.getBoundingClientRect();
  ray.setFromCamera({x:2*(e.clientX-r.left)/r.width-1,y:1-2*(e.clientY-r.top)/r.height},camera);
  ray.far=3.3;
  if(!active.goal&&ray.intersectObjects(active.parts,false).length){e.stopImmediatePropagation();toggle(active)}
 },true);
 button.onclick=()=>{toggle(active);button.blur()};
 return {tick,blocked,press:()=>toggle(active),doors};
}
