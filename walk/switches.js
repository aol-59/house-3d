// Virtual switches only. State follows the walk for the lifetime of this page.
function houseSwitches(power,change){
 const el=id=>document.getElementById(id),panel=el('lightPanel'),here=el('here');
 const stairs=zones.findIndex(z=>z[1]==='Stairs')+1;
 let active=0,level=0,tab=0;
 const tabs=[...panel.querySelectorAll('[data-level]')];
 const rows=zones.map(([floor,name],i)=>{
  const b=document.createElement('button');
  b.type='button';b.setAttribute('role','switch');b.setAttribute('aria-label',name);
  b.innerHTML='<span></span><small></small><i></i>';b.firstChild.textContent=name;
  b.onclick=()=>flip(i+1);
  el('roomLights').appendChild(b);
  return b;
 });
 function draw(){
  const on=!!power[active],name=zones[active-1][1];
  el('currentLight').textContent=name;
  el('lightState').textContent=on?'On':'Off';
  here.setAttribute('aria-checked',String(on));
  here.setAttribute('aria-label',name+' lights');
  here.title='Switch '+name+' lights · L';
  tabs.forEach(t=>t.setAttribute('aria-pressed',String(+t.dataset.level===tab)));
  rows.forEach((row,i)=>{
   row.hidden=tab!==zones[i][0]&&i+1!==stairs;
   row.setAttribute('aria-checked',String(!!power[i+1]));
   row.classList.toggle('current',i+1===active);
   row.children[1].textContent=i+1===active?'Here':'';
  });
  el('lightCount').textContent=power.reduce((a,b)=>a+b,0)+' of '+zones.length+' on';
 }
 function flip(id=active){power[id]=1-power[id];draw();change()}
 function open(show){
  panel.hidden=!show;el('lightMenu').setAttribute('aria-expanded',String(show));
  if(show){tab=level;draw();el('roomLights').scrollTop=0}
 }
 function locate(x,y,f,layer){
  const id=layer>=3?stairs:1+zones.findIndex(([l,,rects])=>l===f&&(!rects.length||rects.some(([a,b,c,d])=>x>=a&&x<c&&y>=b&&y<d)));
  if(!id)return;
  if(active!==id||level!==f){
   if(level!==f)tab=f;
   active=id;level=f;draw();
  }
 }
 here.onclick=()=>flip();
 tabs.forEach(t=>t.onclick=()=>{tab=+t.dataset.level;draw();el('roomLights').scrollTop=0});
 for(const b of panel.querySelectorAll('[data-power]'))b.onclick=()=>{
  power.fill(+b.dataset.power,1,zones.length+1);draw();change();
 };
 el('lightClose').onclick=()=>{open(false);el('lightMenu').focus()};
 return {open,locate,flip,draw,get active(){return active}};
}

