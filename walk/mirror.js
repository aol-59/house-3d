// The mirror surface is at the front of the middle dressing-room cabinet.
// Use its boundaries as the near plane for a reflected, off-axis camera.
function installMirror(){
 const rt=new THREE.WebGLRenderTarget(256,896,{depthBuffer:true});
 rt.texture.colorSpace=THREE.SRGBColorSpace;rt.texture.repeat.x=-1;rt.texture.offset.x=1;
 const lens=new THREE.PerspectiveCamera(),wall=3.155,mid=6.0565,base=3.46,w=.54,height=2.205;
 const pane=new THREE.Mesh(new THREE.PlaneGeometry(w,height),new THREE.MeshBasicMaterial({map:rt.texture,color:0xebece8}));
 pane.position.set(wall,base+height/2,-mid);pane.rotation.y=-Math.PI/2;pane.visible=false;scene.add(pane);
 const frustum=new THREE.Frustum(),vp=new THREE.Matrix4();
 return ()=>{
  pane.visible=false;
  if(layout===originalRoom||x>=wall-.035||floor!==1||y>8.7||y<4.34)return;
  camera.updateMatrixWorld();
  frustum.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  if(!frustum.intersectsObject(pane))return;
  const dist=wall-x;
  lens.position.set(wall+dist,h,-y);lens.rotation.y=Math.PI/2;
  lens.projectionMatrix.makePerspective(mid-w/2-y,mid+w/2-y,base+height-h,base-h,dist,55);
  lens.projectionMatrixInverse.copy(lens.projectionMatrix).invert();
  const restore=renderer.getRenderTarget();
  try{renderer.setRenderTarget(rt);renderer.render(scene,lens)}
  finally{renderer.setRenderTarget(restore);pane.visible=true}
 };
}
