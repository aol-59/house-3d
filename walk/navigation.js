// World coordinates are metres in plan axes. Layers 0–2 are the floors.
// Layers 3–4 contain the two staircases, including the rear landings.
// Only the ends of the flights connect layers. This keeps an overlapping
// return flight distinct from the approach underneath it.
function createNavigation(stairs, masks) {
 const H=stairs.H, rise=H/20;
 const [first,second]=stairs.routes;
 const entry=first.find(t=>t[4]===4)[1], seam=second.find(t=>t[4]===1)[1];
 const mid=first.find(t=>t[4]===10)[1];
 const rail=1.35;
 function clear(layer,x,y){
  return x>0 && x<8 && y> -6 && y<25 && !!masks[layer][Math.floor(x*25)+200*(150+Math.floor(y*25))];
 }
 function next(layer,x,y){
  if(layer<3 && y<21.75){
   if(layer<2 && x<rail && y>=(layer?seam:entry))return layer+3;
   if(layer>0 && x>=rail && x<=2.55 && y>=seam)return layer+2;
  }else{
   if(x<rail && y<(layer===3?entry:seam))return layer-3;
   if(x>=rail && y<seam)return layer-2;
  }
  return layer;
 }
 function surface(layer,x,y){
  if(layer===1 || layer===2)return layer*H;
  if(layer===0 && (x>1.86 || y<17.67))return 0;
  const base=Math.max(0,layer-3);
  for(const [l,b,r,t,n] of stairs.routes[base]){
   if(!base && (layer===0)!==(n<=3))continue;
   if(x>=l-1e-6 && x<=r+1e-6 && y>=b-1e-6 && y<=t+1e-6)return base*H+n*rise;
  }
  return layer===0?0:null;
 }
 function advance(state,dx,dy){
  // Short substeps keep the rail, jambs and individual risers solid at low frame rates.
  const parts=Math.ceil(Math.hypot(dx,dy)/.022);
  function tryAt(x,y){
   const layer=next(state.layer,x,y);
   if(!clear(layer,x,y))return;
   const z=surface(layer,x,y);
   if(z===null || Math.abs(z-state.z)>rise+.001)return;
   state.x=x;state.y=y;state.z=z;state.layer=layer;
  }
  for(let i=0;i<parts;i++){
   if(dx)tryAt(state.x+dx/parts,state.y);
   if(dy)tryAt(state.x,state.y+dy/parts);
  }
 }
 function at(x,y,layer){
  return {x,y,layer,z:surface(layer,x,y)};
 }
 function guidance(s){
  if(s.layer>=3){
   if(s.y>=mid)return 'Half landing · Turn around the railing';
   return (s.layer===3?'Ground ↔ First':'First ↔ Roof')+' · Stairs';
  }
  if(!s.layer){
   if(s.x<1.86 && s.y>17.67)return 'Turn toward the rear wall';
   if(s.x<4.3 && s.y>16.9)return 'Enter the steps from the side';
   return 'Ground floor · Stairs at rear left';
  }
  if(s.layer===1)return s.y>15?'First floor · Left flight up, right flight down':'First floor';
  return s.y<11.65?'Roof terrace':s.y>15.8?'Roof floor · Through living room to terrace':'Terrace living room · Terrace ahead';
 }
 return {at,advance,clear,guidance};
}
if(typeof module!=='undefined')module.exports=createNavigation;
