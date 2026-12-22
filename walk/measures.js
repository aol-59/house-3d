// Interior spans in plan metres, independent of the switch coverage rectangles.
// Irregular rooms use their main rectangle. Open-plan zones use the indicated split.
function installMeasures(){
 const spans={
  2:[5.185,12.04,7.85,17.03],3:[.15,5.45,4.30,9.65],
  4:[4.45,8.1,5.7,9.6],5:[4.45,9.75,5.7,11.25],6:[.15,9.65,4.30,11.84],
  7:[.15,12,4.85,17.25],8:[4.45,17.4,7.85,21.75],9:[2.70,19.35,4.30,21.75],
  10:[.2,.2,2.45,2.43],12:[2.70,17.25,4.30,19.20],
  13:[.15,4.40,3.85,8.45],14:[4,4.70,7.85,9.8],15:[5,9.95,7.85,11.65],
  16:[1.55,9.95,4.85,11.65],17:[1.55,11.80,4.85,15.60],
  18:[4.45,17.40,7.85,21.75],19:[2.7,18.80,4.30,21.75],
  20:[.15,8.6,1.4,15.75],21:[.15,15.75,4.85,17.25],
  22:[.15,4.59,7.85,11.65],23:[.15,11.9,4.85,15.80],24:[2.7,18.70,4.30,21.75],
  25:[4.45,17.40,5.70,21.75],26:[5.85,20.70,7.85,21.75],27:[5.85,17.40,7.85,20.55],
  28:[.15,15.95,4.85,17.25],29:[.2,22,3.34,24.8],30:[3.45,22,5.155,23.64],
  31:[5.29,22,7.8,24.8],bath:[.2,2.55,2.45,3.75]
 };
 const label=$('measure'),button=$('dimensions'),plan=$('measurePlan');
 let enabled=new URLSearchParams(location.search).get('dimensions')!=='off',last='';
 try{if(!location.search.includes('dimensions='))enabled=localStorage.getItem('b03.dimensions')!=='off'}catch{}
 // Four fine rulers follow the wall faces. Depth testing keeps the furniture in front.
 const geometry=new THREE.BufferGeometry();
 const lines=new THREE.LineSegments(geometry,new THREE.LineBasicMaterial({color:0xffebbe,opacity:.89,transparent:true,depthWrite:false}));
 const points=new Float32Array(4*3*6);
 geometry.setAttribute('position',new THREE.BufferAttribute(points,3));lines.frustumCulled=false;
 scene.add(lines);
 // Floor labels appear on downward glances. One label per axis is enough.
 const labels=[0,1].map(()=>{
  const c=document.createElement('canvas');c.width=256;c.height=76;
  const map=new THREE.CanvasTexture(c);map.colorSpace=THREE.SRGBColorSpace;
  const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map,depthWrite:false}));
  sprite.visible=false;sprite.renderOrder=2;scene.add(sprite);return sprite;
 });
 let bounds=null;
 function caption(i,text){
  const map=labels[i].material.map,g=map.image.getContext('2d');
  g.clearRect(0,0,256,76);g.fillStyle='#102430e3';g.beginPath();g.roundRect(2,2,252,72,20);g.fill();
  g.fillStyle='#ffebbe';g.textAlign='center';g.textBaseline='middle';g.font='600 48px system-ui';g.fillText(text,128,36);map.needsUpdate=true;
 }
 function draw(){
  for(const s of labels)s.visible=false;
  if(!lines.visible||pitch>-.315||!bounds)return;
  const [l,b,r,t]=bounds;
  const set=(i,u,v)=>{
   const s=labels[i],dist=Math.hypot(u-x,v-y);
   s.position.set(u,floor*3.3+.109,-v);
   const size=Math.max(.148,Math.hypot(dist,h-floor*3.3)*.115);
   s.scale.set(size,size*76/256,1);s.visible=true;
  };
  set(0,(l+r)/2,Math.cos(yaw)>0?t-.12:b+.12);
  set(1,Math.sin(yaw)>0?r-.12:l+.12,(b+t)/2);
 }
 function update(){
  const id=lights.active===10&&y>=2.49?'bath':lights.active;
  const ar=houseLanguage.arabic,active=enabled&&layout!==originalRoom&&spans[id];
  const key=[id,ar,!!active].join('/');
  if(last===key)return;last=key;
  label.hidden=!active;lines.visible=!!active&&!document.body.classList.contains('clean');
  plan.setAttribute('d','');dirty=true;
  if(!active){label.replaceChildren();return}
  const [l,b,r,t]=active;
  const unit=ar?' م':' m',fmt=n=>(Math.round(n*100+1e-7)/100).toFixed(2)+unit;
  const w=fmt(r-l),d=fmt(t-b);
  bounds=active;caption(0,w);caption(1,d);
  plan.setAttribute('d','M'+l+' '+(25-b)+'H'+r+'V'+(25-t)+'H'+l+'Z');
  const sx=60/Math.max(r-l,t-b),W=(r-l)*sx,D=(t-b)*sx;
  const x0=42-W/2,y0=54-D/2,x1=x0+W,y1=y0+D;
  label.innerHTML='<svg width="105" height="92" viewBox="0 0 105 92" role="img" aria-label="'+w+' × '+d+'">'+
   '<rect x="'+x0+'" y="'+y0+'" width="'+W+'" height="'+D+'" fill="#ffffff15" stroke="#98b8b8"/>'+
   '<path fill="none" stroke="#f9d491" d="M'+x0+' 19H'+x1+'M'+x0+' 16v6M'+x1+' 16v6M78 '+y0+'V'+y1+'M75 '+y0+'h6M75 '+y1+'h6"/>'+
   '<text x="42" y="13">'+w+'</text><text transform="translate(94 54) rotate(-90)">'+d+'</text></svg>';
  let i=0;
  const segment=(a,c,u,v)=>{points.set([a,floor*3.3+.041,-c,u,floor*3.3+.041,-v],i);i+=6};
  for(const y of [b+.12,t-.12]){
   segment(l+.06,y,r-.06,y);
   for(const x of [l+.06,r-.06])segment(x,y-.053,x,y+.053);
  }
  for(const x of [l+.12,r-.12]){
   segment(x,b+.06,x,t-.06);
   for(const y of [b+.06,t-.06])segment(x-.053,y,x+.053,y);
  }
  geometry.attributes.position.needsUpdate=true;
 }
 function sync(){
  button.textContent=houseLanguage.t(enabled?'Hide dimensions':'Show dimensions');
  button.setAttribute('aria-pressed',String(enabled));last='';update();
 }
 button.onclick=()=>{enabled=!enabled;try{localStorage.setItem('b03.dimensions',enabled?'on':'off')}catch{}sync();settings(false)};
 addEventListener('houselanguage',sync);
 new MutationObserver(sync).observe(document.body,{attributes:true,attributeFilter:['class']});
 sync();return {update,draw,lines,spans,labels};
}
