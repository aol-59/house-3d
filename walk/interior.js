// Static light transport is evaluated in source coordinates (metres, Z up).
// Geometry and light lookup coordinates come from the same evaluated Blender meshes.
function installInterior(scene,power,tint,ready,{bakedLight,nightLight,circuitMap,daylight,glowPoints,sconces,lantern,sharedFinishes}){
 function decode(s){if(s instanceof Uint8Array)return s;
  const binary=atob(s),bytes=new Uint8Array(binary.length);
  for(let i=0;i<bytes.length;i++)bytes[i]=binary.charCodeAt(i);
  return bytes;
 }
// A single seamless, mipmapped botanical print for the arched coffee niche.
function botanicalPaper(){
 const canvas=document.createElement('canvas'),g=canvas.getContext('2d');
 canvas.width=canvas.height=1024;
 g.fillStyle='#fdfaf5';g.fillRect(0,0,1024,1024);
 let seed=352;
 const rnd=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296);
 function sprig(x,y,angle){
  g.save();g.translate(x,y);g.rotate(angle);
  const bend=(rnd()-.5)*95,h=130+90*rnd();
  g.lineWidth=1.45;g.strokeStyle='#93816d';
  g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(0,-h*.5,bend,-h);g.stroke();
  for(let j=1;j<9;j++){
   const t=j/9;
   g.save();g.translate(bend*t*t,-h*t);
   g.rotate((j%2?1:-1)*(.44+rnd()*.87)+bend*t/h);
   const l=30+rnd()*52,w=l*(.13+.12*rnd());
   g.beginPath();g.moveTo(0,0);g.bezierCurveTo(-w,-l*.5,-w,-l*.7,3,-l);
   g.bezierCurveTo(w*.9,-l*.8,w,-l*.4,0,0);
   g.fillStyle=['#adae94','#c8c1a2','#dfcaae','#879581','#a29777'][Math.floor(rnd()*5)];
   g.globalAlpha=.36+.40*rnd();g.fill();g.stroke();
   g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(-2,-l*.4,3,-l);g.stroke();g.restore();
  }
  g.translate(bend,-h);
  for(let j=0;j<6;j++){
   g.rotate(Math.PI/3);g.beginPath();g.ellipse(0,10,5,11,0,0,Math.PI*2);
   g.fillStyle='#debea4';g.fill();g.strokeStyle='#c6a989';g.lineWidth=.8;g.stroke();
  }
  g.fillStyle='#a38052';g.beginPath();g.arc(0,0,5,0,2*Math.PI);g.fill();
  g.restore();
 }
 for(let j=0;j<7;j++)for(let i=0;i<7;i++){
  const x=1024*(i+rnd()*.55)/7,y=1024*(j+rnd()*.64)/7,angle=.97*(rnd()-.5)+(j%2?.51:-.51);
  const saved=seed;
  for(const dx of [-1024,0,1024])for(const dy of [-1024,0,1024]){
   seed=saved;sprig(x+dx,y+dy,angle);
  }
 }
 const map=new THREE.CanvasTexture(canvas);
 map.wrapS=map.wrapT=THREE.RepeatWrapping;
 map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;
 return map;
}
 const night={value:0};
 const measured=!!circuitMap.catalog,lightingField=measured?study.field(circuitMap):null;
 let loaded=0;
 const textureCache=sharedFinishes||new Map();
 function visitorTexture(src,done){
  if(typeof src==='string')return new THREE.TextureLoader().load(src,done);
  if(src.resident){
   window.streetLoad.track(src,src.resident);
   queueMicrotask(done);return src.resident;
  }
  if(src.upload){
   const tex=new THREE.Texture();
   // Apply the atlas filters set by installInterior before sending pixels.
   queueMicrotask(()=>{
    try{src.upload(tex);done()}
    catch(error){if(window.streetLoad?.uploadError)window.streetLoad.uploadError(error);else throw error}
   });
   return tex;
  }
  const texture=new THREE.Texture(src);
  window.streetLoad?.track(src,texture);
  texture.needsUpdate=true;
  queueMicrotask(done);return texture;
 }
 function loadSurface(key){
  if(!textureCache.has(key)){
   textureCache.set(key,surfaces[key].map((url,i)=>{
    const tex=visitorTexture(url,()=>{if(typeof dirty!=="undefined")dirty=true});
    tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
    if(i===0)tex.colorSpace=THREE.SRGBColorSpace;
    return tex;
   }));
  }
  return textureCache.get(key);
 }
 // The authoring scene uses metric box projection for upholstery and includes
 // artist-authored UVs for the Poly Haven models.
 const weaves={
  'Smoked walnut':['natural_walnut_veneer',.68],
  'Ivory bouclé':['poly_wool_herringbone',1.65],
  'Flat weave':['poly_wool_herringbone',.54],
  'Clay linen':['rough_linen',1.8],
  'Olive linen':['rough_linen',1.6],
  'Sheer flax':['rough_linen',1.2],
  'Honey and charcoal':['wool_boucle',1.65]
 };
 function atlas(src){
  const tex=visitorTexture(src,()=>{if(++loaded===(circuitMap.fine?5:measured?4:3))ready()});
  tex.flipY=false;tex.generateMipmaps=false;tex.minFilter=tex.magFilter=THREE.LinearFilter;
  return tex;
 }
 const lightTex=atlas(bakedLight),nightTex=atlas(nightLight);
 const circuits=atlas(measured?circuitMap.first:circuitMap);
 const precisionMap=circuitMap.fine?atlas(circuitMap.fine):circuits;
 precisionMap.minFilter=precisionMap.magFilter=THREE.NearestFilter;
 const extra=measured?atlas(circuitMap.second):circuits;
 extra.minFilter=extra.magFilter=THREE.NearestFilter;
 circuits.minFilter=circuits.magFilter=THREE.NearestFilter;
 const switches={value:power},noLamps=new Float32Array(power.length);
 const sky=new THREE.Mesh(new THREE.SphereGeometry(54,32,16),new THREE.ShaderMaterial({
  side:THREE.BackSide,depthWrite:false,uniforms:{night,...sunShadows.uniforms},
  vertexShader:'varying vec3 dir; void main(){ dir=position;gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+position,1.);}',
  fragmentShader:`varying vec3 dir;uniform float night;uniform vec3 sunDir;uniform float sunLevel;
  void main(){
   vec3 n=normalize(dir);float q=smoothstep(-.1,.76,n.y);
   vec3 c=mix(vec3(.89,.91,.91),vec3(.285,.55,.87),q);
   float dist=length(n-sunDir);
   float horizon=1.-smoothstep(-.10,.36,sunDir.y);
   c=mix(c,vec3(1.,.385,.128),horizon*exp(-abs(n.y)*4.)*(.34+.65*exp(-dist)));
   c+=vec3(1.,.75,.42)*(exp(-dist*5.)*.6+exp(-dist*36.)*2.5)*sunLevel;
   c+=vec3(5.,4.,2.)*(1.-smoothstep(.004,.006,dist))*smoothstep(-.014,.003,sunDir.y);
   vec3 dark=mix(vec3(.041,.055,.108),vec3(.003,.006,.026),sqrt(q));
   dark+=vec3(.04,.017,.006)*exp(-14.*abs(n.y));
   c=mix(c,dark,night);
   gl_FragColor=vec4(c,1.);
   #include <colorspace_fragment>
  }`}));
 sky.renderOrder=-4;sky.frustumCulled=false;scene.add(sky);
 // Four periodic, band-limited noise channels shared by all surfaces.
 let seed=5517;function random(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
 const size=512,field=new Uint8Array(size*size*4);
 for(let k=0;k<4;k++){
  let n=[8,32,128,512][k],r=new Float32Array(n*n);for(let i=0;i<r.length;i++)r[i]=random();
  const at=(x,y)=>r[(y%n)*n+(x%n)];
  for(let j=0;j<size;j++)for(let i=0;i<size;i++){
   let x=i*n/size,y=j*n/size,u=Math.floor(x),v=Math.floor(y),a=x-u,b=y-v;
   a=a*a*(3-2*a);b=b*b*(3-2*b);
   field[(i+j*size)*4+k]=255*((1-b)*((1-a)*at(u,v)+a*at(u+1,v))+b*((1-a)*at(u,v+1)+a*at(u+1,v+1)));
  }
 }
 const noise=new THREE.DataTexture(field,size,size,THREE.RGBAFormat);noise.wrapS=noise.wrapT=THREE.RepeatWrapping;
 noise.generateMipmaps=true;noise.magFilter=THREE.LinearFilter;noise.minFilter=THREE.LinearMipmapLinearFilter;noise.anisotropy=4;noise.needsUpdate=true;
 // Decode two 12-bit contributions. Vertex lighting is decoded before interpolation.
 const electric=`
 uniform float switches[32];
 uniform vec3 colors[32];
 #ifdef LOCAL_LIGHTS
 uniform sampler2D lightState;
 uniform vec4 slides[7];
 bool shut(vec3 p,vec3 q,vec4 d){
  if((p.y-d.x)*(q.y-d.x)>=0.)return false;
  float f=(d.x-p.y)/(q.y-p.y);
  float a=mix(p.x,q.x,f);
  return a>=d.y&&a<=d.z&&mix(p.z,q.z,f)<d.w;
 }
 bool screened(vec3 pos,vec3 bulb){
  // Door coordinates are plan metres. Glazing transmits direct light.
  if(pos.z<3.3&&bulb.z<3.3){
   if(pos.y<3.9||bulb.y<3.9){
    if(shut(pos,bulb,slides[3])||shut(pos,bulb,slides[4]))return true;
   }else if(pos.y>21.9||bulb.y>21.9){
    if(shut(pos,bulb,slides[1])||shut(pos.yxz,bulb.yxz,slides[2]))return true;
   }else if((pos.y-slides[0].x)*(bulb.y-slides[0].x)<0.){
    float k=(slides[0].x-pos.y)/(bulb.y-pos.y);
    vec3 cut=mix(pos,bulb,k);
    if(cut.z<slides[0].w&&cut.x>=.64&&cut.x<=4.36&&abs(cut.x-slides[0].y)>=slides[0].z)return true;
   }
  }
  if(pos.z>=3.3&&pos.z<6.6&&bulb.z>=3.3&&bulb.z<6.6&&shut(pos,bulb,slides[6]))return true;
  if(pos.z>6.6&&bulb.z>6.6&&shut(pos,bulb,slides[5]))return true;
  return false;
 }
 vec3 energy(float word,vec3 point){
  if(word<.5)return vec3(0.);
  float x=(floor(word/32.)+.5)/128.;
  vec3 color=texture2D(lightState,vec2(x,.25)).xyz;
  if(max(color.r,max(color.g,color.b))==0.)return vec3(0.);
  vec3 bulb=texture2D(lightState,vec2(x,.75)).xyz;
  if(screened(vec3(point.x,-point.z,point.y),bulb))return vec3(0.);
  #if defined(RECEIVER)
   if(castIds.x>0.)color*=castVisibility(floor(word/32.));
  #endif
  return color*((exp2(mod(word,32.)*.25)-1.)/48.);
 }
 #else
 vec3 energy(float word,vec3 point){
  int id=int(floor(word/128.));
  float q=mod(word,128.)/64.;
  return colors[id]*switches[id]*q*q;
 }
 #endif
 vec3 powered(vec3 code,vec3 point){
  vec3 b=floor(code*255.+.5);
  return energy(16.*b.x+floor(b.y/16.),point)+energy(256.*mod(b.y,16.)+b.z,point);
 }
 varying vec3 electricValue;
 `;
 const vert=electric+`
 attribute vec2 litUV;
 #ifdef LOCAL_LIGHTS
  attribute float luminaire;
  varying float lensGain;
 #endif
 varying vec2 surfaceUV;
 attribute vec3 bounced,afterDark,circuit,circuitExtra;
 uniform float night;
 varying vec3 P,N,lightValue;
 #if __VERSION__ >= 300
 centroid varying vec2 lm;
 #else
 varying vec2 lm;
 #endif
 void main(){

  surfaceUV=uv;P=(modelMatrix*vec4(position,1.)).xyz;N=mat3(modelMatrix)*normal;

  #ifdef LOCAL_LIGHTS
   vec3 lampRGB=texture2D(lightState,vec2((luminaire+.5)/128.,.25)).rgb;
   lensGain=max(lampRGB.r,max(lampRGB.g,lampRGB.b));
  #endif
  electricValue=powered(circuit,P);
  #ifdef LOCAL_LIGHTS
   electricValue+=powered(circuitExtra,P);
  #endif
  lm=litUV;lightValue=mix(bounced,afterDark,night);
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`;
 const frag='#define RECEIVER\n'+localShadowShader+electric+sunShader+`
 uniform sampler2D lightmap,nightMap,circuitTex;
 uniform float fixture;
 #ifdef LOCAL_LIGHTS
  varying float lensGain;
  #define outputGain lensGain
 #else
  #define outputGain fixture
 #endif
 varying vec2 surfaceUV;
 #ifdef MAPPED
  uniform sampler2D albedoMap,detailMap;
  uniform float repeats;
 #endif
 uniform float night;
 uniform sampler2D noise;
 uniform vec3 pigment;
 #ifdef BOTANICAL
 uniform sampler2D paper;
 #endif
 uniform float exposure;
 uniform float still,deck;
 uniform samplerCube roomProbe;
 uniform sampler2D stoneMirror;
 uniform mat4 mirrorVP;
 uniform vec3 probeAt;
 vec3 reflectedRoom(vec3 pos,vec3 ray,float blur){
  // Parallax-correct within a local box around the viewer. Reflect into
  // a freshly captured environment containing the current fixture states.
  vec3 extent=vec3(3.6,2.1,3.6);
  vec3 delta=clamp(pos-probeAt,-extent+.02,extent-.02);
  vec3 farSide=(extent-sign(ray)*delta)/max(abs(ray),vec3(.0001));
  vec3 dir=delta+ray*min(farSide.x,min(farSide.y,farSide.z));
  #if __VERSION__ >= 300
   return textureLod(roomProbe,dir,blur).rgb;
  #else
   return vec3(0.);
  #endif
 }
 varying vec3 P,N,lightValue;
 #if __VERSION__ >= 300
 centroid varying vec2 lm;
 #else
 varying vec2 lm;
 #endif
 // Interpolate decoded energy; packed identifiers cannot be filtered as colour.
 uniform sampler2D circuitExtraTex;
 #ifdef SMOOTH_MAP
 uniform sampler2D precisionTex;
 vec3 refined(vec3 code,float low,vec3 point){
  vec3 b=floor(code*255.+.5);
  float one=16.*b.r+floor(b.g/16.)+floor(low/16.)/16.;
  float two=256.*mod(b.g,16.)+b.b+mod(low,16.)/16.;
  return energy(one,point)+energy(two,point);
 }
 #endif
 vec3 localPower(vec2 st){
  #ifdef SMOOTH_MAP
   vec2 low=floor(texture2D(precisionTex,st).rg*255.+.5);
   return refined(texture2D(circuitTex,st).rgb,low.x,P)+refined(texture2D(circuitExtraTex,st).rgb,low.y,P);
  #else
  vec3 result=powered(texture2D(circuitTex,st).rgb,P);
  #ifdef LOCAL_LIGHTS
   result+=powered(texture2D(circuitExtraTex,st).rgb,P);
  #endif
  return result;
  #endif
 }
 vec3 sampleCircuits(vec2 uv){
  vec2 cell=uv*4096.-.5;
  vec2 origin=(floor(cell)+.5)/4096.;
  vec2 f=fract(cell),stepUV=vec2(1./4096.,0.);
  vec3 a=localPower(origin);
  vec3 b=localPower(origin+stepUV);
  vec3 c=localPower(origin+stepUV.yx);
  vec3 d=localPower(origin+stepUV.xx);
  return mix(mix(a,b,f.x),mix(c,d,f.x),f.y);
 }
 float pow5(float v){return v*v*v*v*v;}
 
 vec3 softFilm(vec3 v){
  v=max(vec3(0.),v);
  return clamp((v*(1.75*v+.13))/(v*(1.78*v+.63)+.12),0.,1.);
 }
 void main(){
  vec3 n=normalize(N);
  if(!gl_FrontFacing)n=-n;
  vec3 initial=n;
  vec3 view=normalize(cameraPosition-P);
  vec3 world=vec3(P.x,-P.z,P.y);
  vec3 an=abs(n);
  vec2 uv=an.y>max(an.x,an.z)?world.xy:vec2(an.x>an.z?world.y:world.x,world.z);
  vec3 E=lm.x>0.?mix(texture2D(lightmap,lm).rgb,texture2D(nightMap,lm).rgb,night):lightValue;
  #ifdef LOCAL_LIGHTS
   if(castIds.x>.5)castValues=vec3(localVisibility(0,P),localVisibility(1,P),localVisibility(2,P));
  #endif
  vec3 bulb=lm.x>0.?sampleCircuits(lm):electricValue;
  E=E*E*4.515625*mix(skyGain,1.,night) + bulb*mix(vec3(.98,.748,.531),vec3(1.,.618,.335),night);
  vec3 base=pigment;
  #ifdef BOTANICAL
   base*=texture2D(paper,world.yz*1.17).rgb;
  #endif
  float rough=.72;
  vec4 g=texture2D(noise,uv*1.18)-.5;
  float relief=0.;
  #if defined(OAK) || defined(ASH) || defined(NUT)
   #ifdef ASH
    uv=uv.yx;
   #endif
   vec2 st=uv*vec2(.46,3.35);
   st.y+=.055*g.r+.018*g.g+.013*sin(st.x*9.+g.r);
   vec4 wood=texture2D(noise,st)-.5;
   vec4 fine=texture2D(noise,st*vec2(1.7,2.8))-.5;
   float rings=.5+.5*sin(107.*st.y+wood.r*8.+wood.g*2.);
   float grain=wood.g*.24+wood.r*.22+wood.b*.16+fine.g*.14+fine.b*.17-.116*pow(rings,4.);
   base*=1.+grain;rough=.42;relief=grain*.00042;
  #elif defined(FABRIC)
   vec4 f=texture2D(noise,uv*2.75)-.5;
   vec2 w=uv*vec2(410.,325.);
   vec2 wave=cos(w*6.28318)*clamp(1.-fwidth(w)*1.45,0.,1.);
   float yarn=.075*wave.x+.075*wave.y+.24*f.a+.185*f.b+.09*g.g+.06*g.r;
   #ifdef RUG
    yarn+=.08*cos(45.*uv.x)*cos(45.*uv.y)+.10*f.g+.16*g.a;
   #endif
   base*=1.+yarn;rough=.88;relief=.00042*yarn;
  #elif defined(TILE)
   float vein=abs(g.r+.21*g.g+.075*g.b);
   base*=1.+.064*g.r+.047*g.g+.029*g.b-.031*exp(-58.*vein);
   rough=.31;relief=g.b*.00009;
  #elif defined(METAL)
   rough=.26;base*=1.+.045*g.a;
   #ifdef BRUSHED
    rough=.48;
    float brushed=texture2D(noise,uv*vec2(.15,4.5)).a-.5;
    base*=vec3(.63,.68,.72)*(1.+.12*brushed);
   #endif
  #elif defined(CERAMIC)
   rough=.22;
  #elif defined(PLASTER)
   vec4 d=texture2D(noise,uv*1.54)-.5;
   base*=1.+.03*g.r+.026*d.g+.055*d.b+.115*d.a;
   relief=.00043*(d.a+d.b*.5);rough=.86;
  #elif defined(ROCK)
   base*=1.+.075*g.r+.09*g.g+.11*g.b+.14*g.a;relief=.0006*(g.b+g.a);rough=.62;
  #elif defined(LEAF)
   base*=1.+.23*g.g+.12*g.r;rough=.46;
  #endif
  #ifdef MAPPED
   #ifdef AUTHOR
    vec2 stMap=surfaceUV;
   #else
    vec2 stMap=uv*repeats;
    #ifdef GRAIN
     stMap=stMap.yx;
    #endif
   #endif
   vec3 albedo=texture2D(albedoMap,stMap).rgb;
   vec3 detail=texture2D(detailMap,stMap).rgb;
   #ifdef HONED
    float veins=dot(albedo,vec3(.24,.62,.14));
    base*=clamp(.61+1.15*veins,.62,1.29);
   #elif defined(FINISH)
    float grainValue=dot(albedo,vec3(.26,.61,.13));
    #ifdef SOFT_WEAVE
     base*=.785+.435*grainValue;
    #else
     base*=.67+.83*grainValue;
    #endif
   #else
    base*=albedo;
   #endif
   #ifdef HONED
    rough=clamp(.15+.36*detail.b,.21,.48);
   #else
    rough=clamp(detail.b,.21,.95);
   #endif
   // Derivative tangent frame for real-time normal mapping, including mirrored UVs.
   vec3 q1=dFdx(P),q2=dFdy(P);
   vec2 du=dFdx(stMap),dv=dFdy(stMap);
   vec3 tp=cross(q2,n),bp=cross(n,q1);
   vec3 T=tp*du.x+bp*dv.x,B=tp*du.y+bp*dv.y;
   float inv=inversesqrt(max(1.e-18,max(dot(T,T),dot(B,B))));
   vec2 xy=detail.rg*2.-1.;
   #ifdef HONED
    xy*=.16;
   #endif
   n=normalize(n*sqrt(max(.045,1.-dot(xy,xy)))+.72*(T*xy.x+B*xy.y)*inv);
   #ifdef TEXTILE
    rough=max(.73,rough);
    base+=vec3(.021,.018,.014);
   #endif
  #endif
  // Screen derivatives of the metric height field perturb the shading normal.
  vec3 dx=dFdx(P),dy=dFdy(P),sx=cross(dy,n),sy=cross(n,dx);
  float det=dot(dx,sx);
  vec3 grad=(dFdx(relief)*sx+dFdy(relief)*sy)*sign(det)/max(.00000002,abs(det));
  n=normalize(n-grad/(1.+4.*length(grad)));
  vec3 refl=reflect(-view,n);
  float fr=pow5(1.-clamp(dot(n,view),0.,1.));
  float up=smoothstep(-.17,.54,refl.y);
  vec3 env=mix(vec3(.45,.355,.25),vec3(.75,.87,1.07),up);
  env=mix(env,mix(vec3(.158,.087,.048),vec3(.057,.08,.16),up),night);
  float gloss=1.-rough;
  float sunlit=(1.-night)*solarVisibility(P,initial);
  E+=sunColor*sunlit*max(0.,dot(n,sunDir));
  float spec=sunlit*sunLevel*pow(max(0.,dot(refl,sunDir)),16.+gloss*95.);
  float br=dot(E,vec3(.25,.60,.15));
  float soft=dot(n-initial,vec3(.43,.55,.49));
  vec3 c=base*E*(1.+.50*soft);
  c+=env*gloss*(.028+.32*fr)*min(br,1.25)+spec*gloss*gloss*.105*br;
  #if defined(FABRIC) || defined(TEXTILE)
   c+=base*.20*fr*br;
  #endif
  #ifdef PORCELAIN
   // Keep millimetre bevels from turning into black specks at grazing angles.
   if(lm.x==0.)c=mix(c,base*mix(vec3(.62),vec3(.004,.003,.003)+.55*E,night),.75);
  #endif
  #ifdef GROUT
   c=mix(c,pigment*mix(vec3(.78),vec3(.004)+E*.5,night),.72);
  #endif
  #ifdef METAL
   float band=pow(max(0.,cos(atan(refl.x,refl.z)*4.+1.1)),12.);
   #if defined(BRUSHED)
    band=.09+.25*band;
   #elif defined(ENAMEL)
    band=.025;
   #endif
   c+=env*(.045+.28*fr)*(.3+.7*up)+spec*.34+vec3(.20,.16,.125)*band*br;
  #endif
  #ifdef PILOT
   #ifdef UNDERLAY
    // Short-range contact occlusion beneath the swivel base and looped table legs.
    float tdist=length(world.xy-vec2(2.275,8.975));
    float cdist=10.;
    c*=1.-.29*(1.-smoothstep(.14,${lantern?'.47':'.59'},tdist))-.36*(1.-smoothstep(.18,.56,cdist));
   #endif
   #ifdef LOWTABLE
    if(world.z>.431){
     vec2 edge=max(abs(world.xy-vec2(2.249,8.769))-vec2(.137,.103),vec2(0.));
     float foot=distance(world.xy,${glowPoints.some(l=>l.at(-1)===31)?"vec2(2.54,9.076)":"vec2(2.28,14.538)"});
     c*=1.-.54*exp(-29.*length(edge))-.50*(1.-smoothstep(.026,.107,foot));
    }
   #endif
   // Soft reflection of the glazed entry on polished surfaces.
   vec3 toward=normalize(vec3(1.69,1.63,-5.32)-P);
   float shine=pow(max(0.,dot(refl,toward)),5.+60.*gloss);
   c+=mix(vec3(.22,.21,.198),vec3(.02,.014,.009),night)*gloss*gloss*shine;
   #ifdef LEAF
    c+=base*mix(.052,.006,night);
   #endif
   #ifdef READING
    float lampPower=outputGain;
    c+=lampPower*pigment*vec3(1.8,1.04,.47);
   #endif
  #endif
  #if defined(METAL) || defined(CERAMIC) || defined(TILE) || defined(OAK) || defined(NUT)
   if(still>.5){
    #ifdef TILE
     if(initial.y>.985 && abs(P.y-deck)<.012){
      vec4 rp=mirrorVP*vec4(P,1.);
      vec2 st=rp.xy/max(.0001,rp.w)*.5+.5;
      vec2 fade=smoothstep(vec2(0.),vec2(.045),min(st,1.-st));
      #if __VERSION__ >= 300
       vec3 reflected=textureLod(stoneMirror,st+.007*n.xz,1.15+rough*3.6).rgb;
       float coat=(.057+.39*fr)*fade.x*fade.y*step(.001,rp.w);
       c=mix(c,reflected/max(exposure,.1),coat);
      #endif
     }
    #elif defined(METAL)
     #ifdef BRUSHED
     vec3 satinLight=reflectedRoom(P,refl,4.4);
     c=mix(c,satinLight*vec3(.58,.63,.67)/exposure,.22+.24*fr);
    #elif defined(ENAMEL)
     c=mix(c,reflectedRoom(P,refl,1.35)*.24/exposure,.17+.33*fr);
    #else
     vec3 sampleColor=reflectedRoom(P,refl,1.55);
     #ifdef TINTED
      if(P.x>6.44 && P.x<7.07 && P.z < -18.04 && P.z > -18.07 && P.y<1.44)sampleColor*=.27;
     #endif
     c=mix(c,sampleColor*mix(vec3(.73),pigment,.4)/exposure,.39+.32*fr);
    #endif
    #elif defined(CERAMIC)
     c+=reflectedRoom(P,refl,1.15)*(.064+.24*fr)/exposure;
    #else
     c+=reflectedRoom(P,refl,3.3)*(.018+.072*fr)/exposure;
    #endif
   }
  #endif
  float opacity=1.;
  #ifdef GLASS
   c=env*.82+spec*.30;opacity=.055+.54*fr;
   if((world.z<3.1 && (abs(world.y-5.323)<.03 || abs(world.x-5.017)<.03)) ||
      (world.y>17.61 && world.y<20.60 && world.x<1.45)){
     float haze=pow(max(0.,dot(refl,normalize(vec3(.27,.56,.84)))),14.);
     c=env*vec3(.65,.86,.93)+spec*.36+vec3(.07,.13,.15)*(.42+haze);
     opacity=.142+.48*fr+.07*haze;
   }
   #ifdef GLAZED_DOOR
    float strip=pow(max(0.,dot(refl,normalize(vec3(.35,.30,.89)))),38.);
    c=env*vec3(.70,.85,.89)+spec*.28+strip*mix(.46,.12,night);
    opacity=.085+.48*fr+.06*strip;
   #endif
   if(world.x>5.97 && world.y>11.91 && world.y<12.02 && world.z<3.){
    float reflection=pow(max(0.,dot(refl,normalize(vec3(.29,.51,sign(refl.z))))),19.);
    float band=1.-smoothstep(.002,.004,min(abs(world.z-1.01),abs(world.z-1.055)));
    float mark=band*(1.-smoothstep(.38,.44,abs(fract(world.x*22.)-.5)));
    c+=vec3(.15,.24,.28)*(.5+reflection)*mix(1.,.23,night);
    c=mix(c,vec3(.64,.63,.54),mark);
    opacity=clamp(.108+.45*fr+.113*reflection+.36*mark,0.,.85);
   }
  #endif
  #ifdef GLASS
   if(still>.5){
    c=mix(c,reflectedRoom(P,refl,.65)/exposure,.89);
    opacity=max(opacity,.078+.54*fr);
   }
  #endif
  #ifdef LAMP
   c=mix(pigment*(.008+.23*E),pigment*mix(vec3(4.6,4.15,3.2),vec3(4.2,2.5,1.25),night),clamp(outputGain,0.,1.));
  #endif
  #ifdef ACCENT_LIGHT
    c+=outputGain*pigment*3.6;
   #endif
  #ifdef LIMESTONE
   vec4 cut=texture2D(noise,uv*vec2(.72,3.5));
   float pores=smoothstep(.62,.87,texture2D(noise,uv*vec2(4.,9.)).a);
   c*=.93+.18*cut.g-.21*pores;
  #endif
  #ifdef HEARTH
   vec2 fireUV=vec2((world.y-12.837)/1.394,(world.z-6.847)/.292);
   float rim=smoothstep(.0,.04,min(fireUV.x,1.-fireUV.x))*smoothstep(.0,.075,min(fireUV.y,1.-fireUV.y));
   float v=fireUV.y;
   float flicker=texture2D(noise,fireUV*vec2(1.9,.14)).g-.5;
   float u=fireUV.x+.011*sin(v*7.+fireUV.x*37.)+.005*sin(v*5.+fireUV.x*85.)+flicker*.013;
   float f=0.;
   for(int i=0;i<3;i++){
    float layer=float(i);
    float p=u*(14.+layer*6.)+layer*.56+.21*v*cos(u*28.+layer*5.);
    float h0=fract(sin(floor(p)*32.17+layer*4.3)*784.725);
    float t=v/(.22+.65*h0);
    float cut=1.-smoothstep(.05,.53,abs(fract(p)-.5)+.35*t);
    f+=cut*(1.-smoothstep(.35,1.,t))*(1.-.19*layer);
   }
   float heat=max(0.,.77*f+.9*exp(-v*5.)+.21*flicker);
   vec3 glow=vec3(1.25,.19,.018)*heat+vec3(1.7,1.03,.28)*pow(heat,3.)+vec3(.24,.044,.01)*exp(-v*2.7);
   c+=fixture*rim*glow;
  #endif
   gl_FragColor=vec4(softFilm(c*exposure),opacity);
  #include <colorspace_fragment>
 }`;
 const exposure={value:1},sources=[];
 const kinds={GROUT:["grout"],OAK:['oak'],NUT:['nut'],ASH:['ash','frontWood'],PLASTER:['lime','cream','taupe','gateWest','gateEast'],ROCK:['asphalt','stone','clay','soil'],TILE:['sand','quartz'],FABRIC:['linen','ivory','olive','blue','wool'],METAL:['steel','frontLever','bronze','skyglass'],LAMP:['lamp'],GLASS:['glass'],CERAMIC:['white','satin'],LEAF:['leaf','moss']};
 for(const [name,col,bytes,ib,nightBytes,controls,surfaceData] of daylight){
  const raw=decode(bytes),p=new Int16Array(raw.buffer),a=new Int8Array(raw.buffer),sh=new Uint16Array(raw.buffer);
  const count=raw.length/16,g=new THREE.BufferGeometry();
  const pos=new Float32Array(count*3),norm=new Int8Array(count*3),ao=new Uint8Array(count*3),uv=new Uint16Array(count*2);
  for(let j=0;j<count;j++){
   let k=j*8,l=j*16;
   pos[j*3]=p[k]*.001;pos[j*3+1]=p[k+2]*.001;pos[j*3+2]=-p[k+1]*.001;
   norm[3*j]=a[l+6];norm[3*j+1]=a[l+8];norm[3*j+2]=-a[l+7];
   for(let q=0;q<3;q++)ao[3*j+q]=raw[l+9+q];
   uv[j*2]=sh[k+6];uv[j*2+1]=sh[k+7];
  }
  g.setAttribute('position',new THREE.BufferAttribute(pos,3));
  g.setAttribute('normal',new THREE.BufferAttribute(norm,3,true));
  if(measured){
   const codes=new THREE.InterleavedBuffer(decode(controls),6);
   g.setAttribute('circuit',new THREE.InterleavedBufferAttribute(codes,3,0,true));
   g.setAttribute('circuitExtra',new THREE.InterleavedBufferAttribute(codes,3,3,true));
  }else g.setAttribute('circuit',new THREE.BufferAttribute(decode(controls),3,true));
  g.setAttribute('afterDark',new THREE.BufferAttribute(decode(nightBytes),3,true));
  g.setAttribute('bounced',new THREE.BufferAttribute(ao,3,true));
  g.setAttribute('litUV',new THREE.BufferAttribute(uv,2,true));
  const buffer=decode(ib).buffer;
  g.setIndex(new THREE.BufferAttribute(count>65535?new Uint32Array(buffer):new Uint16Array(buffer),1));
  let defines={};for(let k in kinds)if(kinds[k].includes(name))defines[k]=1;
  if(name.startsWith('door/')){
   const finish=name.split('/')[2];defines=finish==='glass'?{GLASS:1,GLAZED_DOOR:1}:finish==='bronze'?{METAL:1}:finish==='lime'?{PLASTER:1}:finish==='nut'?{NUT:1}:{OAK:1};
  }
  if(name.startsWith('Olive leaves'))defines.LEAF=1;
  if(name==='Inox')defines.BRUSHED=defines.METAL=1;
  if(name==='Black enamel')defines.ENAMEL=defines.METAL=1;
  if(name==='skyglass')defines.TINTED=1;
  if(name==='Aged olive wood')defines.NUT=1;
  if(name.startsWith('tile'))defines={TILE:1,PORCELAIN:1};
  if(name.startsWith('rug'))defines={FABRIC:1,RUG:1};
  const fixture={value:1};
  if(name.startsWith('lamp')){
   defines.LAMP=1;
   sources.push([Number(name.slice(4)),v=>fixture.value=v]);
  }
  if(circuitMap.fine)defines.SMOOTH_MAP=1;
  if(measured)defines.LOCAL_LIGHTS=1;
  const uniforms={...sunShadows.uniforms,...photo.uniforms,...lightingField?.uniforms,precisionTex:{value:precisionMap},circuitExtraTex:{value:extra},fixture,switches,colors:{value:tint},circuitTex:{value:circuits},night,nightMap:{value:nightTex},lightmap:{value:lightTex},noise:{value:noise},pigment:{value:new THREE.Color(...col)},exposure};
  if(name.startsWith('lr/')){
   defines.PILOT=1;if(name.includes('|'))defines.STAND=1;
   const tag=name==='lr/Screen walnut'?'Smoked walnut':name.slice(3).split('|')[0].replace(/@$/,'');
   if(['Cashmere','Dove','Forest','Woven moss','Mushroom','Espresso'].includes(tag)){
    defines.FABRIC=defines.SOFT_WEAVE=1;
   }else if(tag==='Pale oak')defines.OAK=1;
   else if(['Dark walnut','Oiled walnut'].includes(tag))defines.NUT=1;
   else if(tag==='Travertine'){defines.TILE=1;defines.LIMESTONE=1}
   else if(tag==='Glaze')defines.CERAMIC=1;
   else if(tag==='Antique gold'||tag==='Satin steel')defines.METAL=1;
   else if(tag==='Botanical'){
    defines.BOTANICAL=1;
    uniforms.paper={value:botanicalPaper()};
   }
   else if(tag==='Coffee opal'){
    defines.ACCENT_LIGHT=1;sources.push([28,v=>fixture.value=v]);
   }
   else if(tag==='Hearth')defines.HEARTH=1;
   else if(tag==='Ice LED'||tag==='Iris LED'||tag==='Terrace opal'){
    defines.ACCENT_LIGHT=1;sources.push([tag==='Terrace opal'?23:27,v=>fixture.value=v]);
   }
   if(tag==='Flat weave')defines.UNDERLAY=1;
   if(tag==='coffee_table_round_01')defines.LOWTABLE=1;
   if(surfaceData){
    defines.AUTHOR=1;
    g.setAttribute('uv',new THREE.BufferAttribute(new Uint16Array(decode(surfaceData).buffer),2,true));
   }
   if(surfaceData||weaves[tag]){
    const [key,repeats]=surfaceData?[tag,1]:weaves[tag];
    const [albedoMap,detailMap]=loadSurface(key);
    Object.assign(uniforms,{albedoMap:{value:albedoMap},detailMap:{value:detailMap},repeats:{value:repeats}});
    defines.MAPPED=1;
    if(key==='natural_walnut_veneer')defines.GRAIN=1;
    else if(!surfaceData||key==='throw_pillows_01')defines.TEXTILE=1;
   }else if(tag.startsWith('Olive leaves'))defines.LEAF=1;
   else if(['Madder wool','Indigo wool','Ecru wool','Ochre wool'].includes(tag))defines.FABRIC=1;else if(['Burnished bronze','Dallah brass','Media charcoal','TV glass'].includes(tag))defines.METAL=1;
   else if(tag==='Warm shade'||tag==='Opal glass'){
    defines.READING=1;sources.push([3,v=>fixture.value=v]);
   }else defines.PLASTER=1;
  }
  if(defines.TILE){
   const [a,d]=loadSurface('marble_01');
   Object.assign(uniforms,{albedoMap:{value:a},detailMap:{value:d},repeats:{value:.53}});
   defines.MAPPED=1;defines.HONED=1;
  }
  // Extend the existing calibrated fabric and walnut scans to secondary rooms.
  if(!defines.MAPPED&&(defines.OAK||defines.NUT||defines.FABRIC)){
   const wood=defines.OAK||defines.NUT,carpet=defines.RUG;
   const [a,d]=loadSurface(wood?'natural_walnut_veneer':carpet?'poly_wool_herringbone':name==='ivory'?'wool_boucle':name==='lr/Cashmere'?'poly_wool_herringbone':'rough_linen');
   Object.assign(uniforms,{albedoMap:{value:a},detailMap:{value:d},repeats:{value:wood?.78:carpet?.7:defines.SOFT_WEAVE?2.85:1.65}});
   defines.MAPPED=1;defines.FINISH=1;
   if(!wood)defines.TEXTILE=1;
  }
  if(measured&&(defines.LAMP||defines.READING||defines.ACCENT_LIGHT)){
   const which=new Float32Array(count);
   for(let j=0;j<count;j++){
    const u=pos[j*3],v=-pos[j*3+2],z=pos[j*3+1];
    const circuitId=defines.LAMP?Number(name.slice(4)):defines.READING?(v<5.195&&z<.5?1:3):name.includes('Coffee opal')?28:name.includes('Terrace opal')?23:27;
    which[j]=lightingField.nearest(circuitId,u,v,z)?.id||0;
   }
   g.setAttribute('luminaire',new THREE.BufferAttribute(which,1));
  }
  const m=new THREE.ShaderMaterial({defines,uniforms,vertexShader:vert,fragmentShader:frag,side:THREE.DoubleSide,transparent:!!defines.GLASS,depthWrite:!defines.GLASS});
  const obj=new THREE.Mesh(g,m);obj.name=name;scene.add(obj);
 }
 // Small halos stay depth tested, so light fittings disappear behind walls.
 const disc=new Uint8Array(128*128*4);
 for(let y=0;y<128;y++)for(let x=0;x<128;x++){
  const r=((x-63.5)**2+(y-63.5)**2)/4096;
  const i=(y*128+x)*4;
  disc[i]=disc[i+1]=disc[i+2]=255;
  disc[i+3]=Math.round(255*(.53*Math.exp(-22*r)+.25*Math.exp(-5*r)));
 }
 const halo=new THREE.DataTexture(disc,128,128);
 halo.magFilter=THREE.LinearFilter;halo.needsUpdate=true;
 const glow=new THREE.SpriteMaterial({map:halo,color:0xffce92,blending:THREE.AdditiveBlending,opacity:.28,depthWrite:false,transparent:true});
 for(const [x,y,z,d,id] of glowPoints){
  const bulb=new THREE.Sprite(glow.clone());
  sources.push([id,(v,b)=>bulb.material.opacity=(.18+.17*b)*v,lightingField?.nearest(id,x,y,z)]);
  if(d===.68){
   const lens=new THREE.Mesh(new THREE.CylinderGeometry(.086,.086,.025,20),new THREE.MeshBasicMaterial());
   lens.position.set(x,z+.033,-y);scene.add(lens);
   sources.push([id,v=>lens.material.color.set(v?0xffefce:0x625f59),lightingField?.nearest(id,x,y,z)]);
  }
  bulb.position.set(x,z,-y);bulb.scale.set(d,d,1);bulb.renderOrder=3;scene.add(bulb);
 }
 // Short bronze wall lights with a frosted centre and shielded ends.
 const casing=new THREE.MeshBasicMaterial({color:0x55453b});
 const diffuser=new THREE.MeshBasicMaterial({color:0xc6bdb1});
 const glassDay=diffuser.color.clone(),glassNight=new THREE.Color(0xffe0ac);
 const shellDay=casing.color.clone(),shellNight=new THREE.Color(0x37271f);
 const cap=new THREE.BoxGeometry(.105,.085,.092),lens=new THREE.BoxGeometry(.10,.062,.089);
 function fitting(id,source){
  const mat=diffuser.clone(),shine=glow.clone();
  sources.push([id,(v,b)=>{
   mat.color.lerpColors(glassDay,glassNight,b).multiplyScalar(v?1:.24-.18*b);
   shine.opacity=(.09+.49*b)*v;
  },source]);
  return [mat,shine];
 }
 for(const [x,y,z,dx,dy,,id] of sconces){
  const [panel,haloMat]=fitting(id,lightingField?.nearest(id,x,y,z));
  const mount=new THREE.Group();mount.position.set(x,z,-y);mount.rotation.y=Math.atan2(dx,-dy);
  for(let i=-1;i<=1;i++){
   const part=new THREE.Mesh(i?cap:lens,i?casing:panel);
   part.position.set(0,.073*i,.045);mount.add(part);
  }
  const bulb=new THREE.Sprite(haloMat);bulb.position.set(0,0,.123);
  bulb.scale.set(.87,.87,1);bulb.renderOrder=3;mount.add(bulb);scene.add(mount);
 }
 // The lantern centre also supplies the point source for the night bake.
 if(lantern){
 const [lanternGlass,lanternGlow]=fitting(zones.findIndex(z=>z[1]==="Roof terrace")+1,lightingField?.nearest(22,...lantern));
 const lamp=new THREE.Group();lamp.position.set(lantern[0],lantern[2],-lantern[1]);
 const barrel=new THREE.CylinderGeometry(.057,.057,.18,24);
 lamp.add(new THREE.Mesh(barrel,lanternGlass));
 const rim=new THREE.CylinderGeometry(.074,.074,.035,24);
 for(const side of [-1,1]){
  const end=new THREE.Mesh(rim,casing);end.position.y=side*.1075;lamp.add(end);
 }
 const handle=new THREE.Mesh(new THREE.TorusGeometry(.05,.004,6,24,Math.PI),casing);
 handle.position.y=.124;lamp.add(handle);
 const light=new THREE.Sprite(lanternGlow);light.scale.set(1.1,1.1,1);light.renderOrder=3;
 lamp.add(light);scene.add(lamp);
 }
 return (x,y,z,blend=0)=>{
  night.value=blend;
  switches.value=sunClock?.natural?noLamps:power;
  lightingField?.sync(switches.value);
  for(const [id,update,source] of sources)update((measured?lightingField.gain(id,source):1)*switches.value[id]*Math.min(1,Math.max(tint[id*3],tint[id*3+1],tint[id*3+2])),blend);
  casing.color.lerpColors(shellDay,shellNight,blend);
  const front=5.32+6.36*THREE.MathUtils.smoothstep(z,5.3,7.9);
  const court=Math.max(5.15-x,y-17.15,11.9-y);
  const enclosed=glowPoints.some(l=>l.at(-1)===31);
  const edge=enclosed&&((y>11.9&&y<17.15&&x>5.15)||y>21.5)?1.1:Math.min(y-front,22-y,court);
  const inside=THREE.MathUtils.smoothstep(edge,-.75,1.20);
  exposure.value=THREE.MathUtils.lerp(.51+.79*inside,1.11+.4*inside,blend);
 };
}
