// Coordinates use the source plan in metres. Both collision and drawing use the same motion.
function installDoors(){
 const button=$('doorAction'),ray=new THREE.Raycaster();
 const doors=Object.entries(doorPlan).map(([key,d])=>({...d,key,value:0,goal:0,hold:false,parts:[]}));
 let active=null,lastLayout=null,down=null;
 function space(d,p){
  const u=p[d.axis],v=p[d.axis==='x'?'y':'x'];
  return {u,v:v-d.at,gap:Math.hypot(Math.max(d.lo-u,0,u-d.hi),v-d.at)};
 }
 function gapToLeaf(d,p,f){
  const {u,v}=space(d,p);
  if(!d.hinge)return Math.hypot(v,Math.max(d.lo+f*d.travel-u,0,u-d.hi-f*d.travel));
  // Before opening, the hinge is on the low-Y side. The panel rotates towards -X.
  const a=f*Math.PI/2,du=u-d.lo,j=Math.max(0,Math.min(d.hi-d.lo,du*Math.cos(a)-v*Math.sin(a)));
  return Math.hypot(du-j*Math.cos(a),v+j*Math.sin(a));
 }
 function place(d){
  const f=d.value;
  for(const o of d.parts){
   if(d.hinge){
    const a=Math.PI*.5*f;
    o.rotation.y=a;
    o.position.set(d.at-d.at*Math.cos(a)+d.lo*Math.sin(a),0,-d.lo+d.at*Math.sin(a)+d.lo*Math.cos(a));
   }else o.position.x=d.travel*f;
   o.visible=d.hinge||f<.999;
  }
 }
 function swap(){
  lastLayout=layout;active=null;button.hidden=true;
  for(const d of doors){
   d.parts=layout.objects.filter(o=>o.name?.startsWith('door/'+d.key+'/'));
   if(d.parts.length&&walker.layer===0&&gapToLeaf(d,walker,d.value)<.205)d.goal=d.value=1;
   place(d);
  }
 }
 function toggle(d){
  if(!d||!d.parts.length)return;
  if(d.goal&&space(d,walker).gap<.24){notice('Step clear of the door');return}
  d.goal=1-d.goal;d.hold=!d.goal;dirty=true;
 }
 function tick(dt){
  if(lastLayout!==layout)swap();
  let next=null,best=5;
  for(const d of doors){
   if(!d.parts.length)continue;
   const {u,v,gap}=space(d,walker);
   if(gap>1.1)d.hold=false;
   const target=(d.lo+d.hi)/2;
   const look=((d.axis==='x'?Math.sin(yaw):Math.cos(yaw))*(target-u)-(d.axis==='x'?Math.cos(yaw):Math.sin(yaw))*v)/Math.max(.001,Math.hypot(target-u,v));
   if(walker.layer===0&&gap<(d.key==='divider'?3.15:2.25)&&look>.22&&gap+1.35*(1-look)<best){
    best=gap+1.35*(1-look);next=d;
   }
   if(d.value!==d.goal){
    const f=d.value+Math.sign(d.goal-d.value)*Math.min(Math.abs(d.goal-d.value),dt*1.36);
    if(walker.layer===0&&gapToLeaf(d,walker,f)<.196&&gapToLeaf(d,walker,f)<gapToLeaf(d,walker,d.value)){
     if(!d.goal){d.goal=1;d.hold=false}else if(d.hinge)notice('Step clear of the door');
    }else{d.value=f;place(d);dirty=true}
   }
  }
  active=next;
  button.hidden=!next||!$('settings').hidden||!$('lightPanel').hidden;
  if(next){
   const name={divider:'hidden door',entrance:'entry door',bed:'bedroom door',bath:'bathroom door',store:'storage door'}[next.key];
   const text=(next.goal?'Close ':'Open ')+name+' · E';
   if(button.textContent!==houseLanguage.t(text))button.textContent=text;
  }
 }
 function blocked(a,b){
  if(layout===originalRoom||a.layer!==0||b.layer!==0)return false;
  for(const d of doors){
   const old=space(d,a),now=space(d,b);
   if(!d.hold&&now.gap<(d.hinge&&now.v<0?1.49:.75)&&Math.abs(now.v)<Math.abs(old.v)-.00001&&now.u>d.lo-.03&&now.u<d.hi+.03)d.goal=1;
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
