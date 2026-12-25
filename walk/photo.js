// Refine a static view over successive frames. Never reuse one camera's
// samples after movement, layout changes, door animations or light edits.
function installPhoto(renderer,camera,scene){
 const mobile=matchMedia('(pointer:coarse)').matches;
 const samples=mobile?5:9,edge=mobile?128:256;
 const controls={
  still:{value:0},roomProbe:{value:null},stoneMirror:{value:null},
  mirrorVP:{value:new THREE.Matrix4()},deck:{value:-99},probeAt:{value:new THREE.Vector3()}
 };
 const toggle=document.getElementById('stillMode');
 let enabled=renderer.capabilities.isWebGL2&&new URLSearchParams(location.search).get('photo')!=='off';
 const label=()=>{
  toggle.setAttribute('aria-pressed',String(enabled));
  toggle.textContent=houseLanguage.arabic?'جودة الصور عند التوقف · '+(enabled?'مفعّلة':'متوقفة'):'Photo quality when still · '+(enabled?'On':'Off');
 };
 addEventListener('houselanguage',label);
 toggle.onclick=()=>{enabled=!enabled;label();dirty=true};
 toggle.hidden=!renderer.capabilities.isWebGL2;
 let cube,rig,mirror,base,accum,plane,ortho,quad,present,combine;
 let last=0,pass=-1,rendered=0,previous=0,slow=0,normalRatio=1,adaptive=1;
 const frameCamera=new THREE.PerspectiveCamera();
 const ground=new THREE.Plane(),clip=new THREE.Vector4(),q=new THREE.Vector4();
 const size=new THREE.Vector2();
 const offsets=[[0,0],[-.33,-.33],[.33,.33],[-.33,.33],[.33,-.33],[-.33,0],[.33,0],[0,-.33],[0,.33]];
 const opts={colorSpace:THREE.SRGBColorSpace,depthBuffer:true};
 function prepare(){
  if(!cube){
   cube=new THREE.WebGLCubeRenderTarget(edge,{...opts,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter});
   rig=new THREE.CubeCamera(.035,62,cube);
   rig.coordinateSystem=renderer.coordinateSystem;rig.updateCoordinateSystem();
   mirror=new THREE.WebGLRenderTarget(1,1,{...opts,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter});
   base=new THREE.WebGLRenderTarget(1,1,opts);
   accum=new THREE.WebGLRenderTarget(1,1,{...opts,depthBuffer:false});
   ortho=new THREE.OrthographicCamera(-1,1,1,-1,0,2);
   plane=new THREE.Scene();
   const make=()=>new THREE.MeshBasicMaterial({depthTest:false,depthWrite:false,toneMapped:false});
   present=make();present.map=accum.texture;
   combine=make();combine.map=base.texture;combine.transparent=true;
   quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),present);quad.frustumCulled=false;plane.add(quad);
  }
  renderer.getDrawingBufferSize(size);
  base.setSize(size.x,size.y);accum.setSize(size.x,size.y);
  mirror.setSize(Math.ceil(size.x*.46),Math.ceil(size.y*.46));
  rig.position.copy(camera.position);rig.updateMatrixWorld(true);
  controls.probeAt.value.copy(camera.position);
 }
 function floorImage(){
  const z=floor*stairs.H;
  controls.deck.value=-99;
  if(walker.layer>=3||camera.position.y-z<.25)return;
  const lens=frameCamera;
  lens.copy(camera);
  lens.position.y=2*z-camera.position.y;
  lens.quaternion.set(-camera.quaternion.x,camera.quaternion.y,-camera.quaternion.z,camera.quaternion.w);
  lens.updateMatrixWorld(true);
  // Oblique near plane rejects everything below the floor, including the
  // underside of the slab and lower-storey furniture.
  ground.normal.set(0,1,0);ground.constant=-z-.007;
  ground.applyMatrix4(lens.matrixWorldInverse);
  clip.set(...ground.normal.toArray(),ground.constant);
  const p=lens.projectionMatrix.elements;
  q.set((Math.sign(clip.x)+p[8])/p[0],(Math.sign(clip.y)+p[9])/p[5],-1,(1+p[10])/p[14]);
  const denom=clip.dot(q);
  if(denom<=.0001)return;
  clip.multiplyScalar(2/denom);
  p[2]=clip.x;p[6]=clip.y;p[10]=clip.z+1;p[14]=clip.w;
  lens.projectionMatrixInverse.copy(lens.projectionMatrix).invert();
  controls.mirrorVP.value.multiplyMatrices(lens.projectionMatrix,lens.matrixWorldInverse);
  renderer.setRenderTarget(mirror);renderer.render(scene,lens);
  controls.deck.value=z;
 }
 function resize(ratio){
  normalRatio=ratio;adaptive=ratio;slow=0;
  if(renderer.getPixelRatio()!==ratio)renderer.setPixelRatio(ratio);
 }
 function cancel(now){
  controls.still.value=0;controls.roomProbe.value=null;controls.stoneMirror.value=null;
  pass=-1;last=now;
  // Lower resolution only after sustained slow motion on this device.
  if(now-previous<140&&now-previous>25)slow++;
  else slow=Math.max(0,slow-1);
  previous=now;
  if(slow>=6){adaptive=Math.max(Math.min(.82,normalRatio),adaptive*.8);slow=0}
  if(adaptive!==renderer.getPixelRatio())renderer.setPixelRatio(adaptive);
 }
 function refine(now){
  if(!enabled||document.hidden||!lightReady||sunClock?.running||now-last<420||pass>=7+samples)return;
  const old=renderer.getRenderTarget(),clear=renderer.autoClear;
  try{
   if(pass<0){
    if(renderer.getPixelRatio()!==normalRatio){
     renderer.setPixelRatio(normalRatio);renderer.render(scene,camera);
    }
    prepare();pass=0;rendered=0;
   }
   if(pass<6){
    // One environment face per frame. The shader has no bound reflection
    // textures while the probes are written, preventing feedback loops.
    cube.texture.generateMipmaps=pass===5;
    renderer.setRenderTarget(cube,pass);
    renderer.render(scene,rig.children[pass]);pass++;return;
   }
   if(pass===6){
    floorImage();
    controls.roomProbe.value=cube.texture;controls.stoneMirror.value=mirror.texture;
    controls.still.value=1;pass++;return;
   }
   const [jx,jy]=offsets[rendered];
   const lens=frameCamera;lens.copy(camera);
   lens.projectionMatrix.elements[8]+=2*jx/size.x;
   lens.projectionMatrix.elements[9]+=2*jy/size.y;
   lens.projectionMatrixInverse.copy(lens.projectionMatrix).invert();
   renderer.setRenderTarget(base);renderer.render(scene,lens);
   quad.material=combine;combine.opacity=1/(rendered+1);
   renderer.setRenderTarget(accum);renderer.autoClear=rendered===0;renderer.render(plane,ortho);
   renderer.autoClear=true;renderer.setRenderTarget(old);
   quad.material=present;renderer.render(plane,ortho);
   rendered++;pass++;
  }finally{renderer.autoClear=clear;renderer.setRenderTarget(old)}
 }
 return {uniforms:controls,cancel,resize,refine,label,get count(){return pass<0?0:rendered},get complete(){return pass===7+samples}};
}
