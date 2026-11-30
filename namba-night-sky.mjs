import * as T from './assets/vendor/three/build/three.module.js';

const nightKey='osaka-map-night';
const moonImage=new URL('./assets/namba-map/moon/lro-full-moon.jpg',import.meta.url);
export function readMapNight(storage){
 try{return (storage??globalThis.localStorage).getItem(nightKey)!=='day';}catch{return true;}
}
export function writeMapNight(night,storage){
 try{(storage??globalThis.localStorage).setItem(nightKey,night?'night':'day');}catch{/* 저장소가 막혀도 시간 전환은 유지해. */}
}

export function createNightSky(){
 const positions=[],sizes=[],brightness=[],count=280;let seed=9137;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 for(let i=0;i<count;i++){const y=.12+random()*.88,angle=random()*Math.PI*2,r=Math.sqrt(1-y*y);positions.push(Math.cos(angle)*r*1400,y*1400,Math.sin(angle)*r*1400);sizes.push(1.15+random()*1.35);brightness.push(.45+random()*.5);}
 const geometry=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(positions,3)).setAttribute('size',new T.Float32BufferAttribute(sizes,1)).setAttribute('brightness',new T.Float32BufferAttribute(brightness,1));
 const material=new T.ShaderMaterial({uniforms:{pixelRatio:{value:1}},vertexShader:'attribute float size;attribute float brightness;uniform float pixelRatio;varying float light;void main(){light=brightness;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);gl_PointSize=size*pixelRatio;}',fragmentShader:'varying float light;void main(){float alpha=(1.0-smoothstep(0.15,0.5,length(gl_PointCoord-vec2(0.5))))*light;if(alpha<0.01)discard;gl_FragColor=vec4(0.87,0.92,1.0,alpha);}',transparent:true,depthWrite:false,toneMapped:false,fog:false});
 const stars=new T.Points(geometry,material);stars.name='night-sky-stars';stars.visible=false;stars.renderOrder=-1;stars.raycast=()=>{};
 const moonMaterial=new T.ShaderMaterial({
  uniforms:{lunarMap:{value:null},lunarReady:{value:0}},
  transparent:true,depthWrite:false,toneMapped:false,fog:false,
  vertexShader:`varying vec2 disc;void main(){disc=(uv-.5)*4.8;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
  fragmentShader:`
   varying vec2 disc;uniform sampler2D lunarMap;uniform float lunarReady;
   float mare(vec2 center,vec2 size){vec2 q=(disc-center)/size;return exp(-dot(q,q));}
   void main(){
    float r=length(disc),aa=max(fwidth(r),.001);
    float face=1.0-smoothstep(1.0-aa,1.0+aa,r);
    float glow=.095*exp(-4.7*max(0.0,r-1.0))*(1.0-smoothstep(1.15,2.1,r));
    if(max(face,glow)<.002)discard;
    float detail=.27*mare(vec2(-.35,.18),vec2(.38,.34))+.19*mare(vec2(.29,.32),vec2(.27,.32))
       +.16*mare(vec2(.43,-.20),vec2(.33,.23))+.12*mare(vec2(-.02,-.34),vec2(.41,.22));
    float rim=.81+.19*sqrt(max(0.0,1.0-r*r));
    vec3 surface=vec3(.99,.88,.70)*(rim-detail);
    if(lunarReady>.5&&face>.001)surface=texture2D(lunarMap,.5+disc*.465).rgb*1.22+vec3(.024,.019,.013);
    gl_FragColor=vec4(mix(vec3(.84,.73,.54),surface,face),max(face,glow));
    #include <colorspace_fragment>
   }`,
 });
  const moon=new T.Mesh(new T.PlaneGeometry(176,176),moonMaterial);
  moon.name='night-sky-full-moon';moon.position.set(-.955,.302,.132).normalize().multiplyScalar(1390);
 moon.lookAt(0,0,0);moon.raycast=()=>{};stars.add(moon);
 return stars;
}

function createMeteor(){
 const material=new T.ShaderMaterial({
  uniforms:{strength:{value:0},headStrength:{value:0}},transparent:true,depthWrite:false,toneMapped:false,fog:false,
  vertexShader:'varying vec2 trail;void main(){trail=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
  fragmentShader:`varying vec2 trail;uniform float strength;uniform float headStrength;
   void main(){float x=trail.x,y=abs(trail.y-.5);
    float tail=pow(x,1.7)*(1.0-smoothstep(.012,.045+.18*x,y))*(1.0-smoothstep(.91,1.0,x));
    float head=(1.0-smoothstep(.23,1.0,length(vec2((x-.91)*21.0,y*2.5))))*headStrength;
    gl_FragColor=vec4(mix(vec3(.63,.83,1.0),vec3(1.0,.97,.84),head),max(.78*tail*strength,head));
   }`,
 });
 const meteor=new T.Mesh(new T.PlaneGeometry(1,1),material);
 meteor.name='night-sky-meteor';meteor.visible=false;meteor.raycast=()=>{};
 return meteor;
}

export function createMapSky(scene,renderer,daySky,center,{reducedMotion=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)'),loadMoonTexture=typeof document==='undefined'?null:url=>new T.TextureLoader().loadAsync(url)}={}){
 const ambient=new T.HemisphereLight('#b6cceb','#645340',.9);
 const sun=new T.DirectionalLight('#ffcd94',2.8);
 sun.target.position.copy(center);sun.position.set(-140,23,-140).add(center);
 daySky.name='day-sky';daySky.scale.setScalar(6000);daySky.raycast=()=>{};
 const u=daySky.material.uniforms;
 u.turbidity.value=7;u.rayleigh.value=2.4;u.mieCoefficient.value=.007;u.mieDirectionalG.value=.82;
 u.sunPosition.value.copy(sun.position).sub(center).normalize();
  const nightSky=createNightSky();
  const moon=nightSky.getObjectByName('night-sky-full-moon');
  const moonTextureReady=Promise.resolve().then(async()=>{
   if(!loadMoonTexture)return false;
   const texture=await loadMoonTexture(moonImage.href);
   if(!(texture?.image?.width>0&&texture.image.height>0)){texture?.dispose?.();return false;}
   texture.colorSpace=T.SRGBColorSpace;moon.material.uniforms.lunarMap.value=texture;moon.material.uniforms.lunarReady.value=1;
   return true;
  }).catch(()=>false);
  const meteor=createMeteor(),from=new T.Vector3(),to=new T.Vector3(),direction=new T.Vector3(),normal=new T.Vector3(),up=new T.Vector3(),basis=new T.Matrix4();
  nightSky.add(meteor);
  let epoch=null,cycle=-1;
 scene.background??=new T.Color();
 scene.add(ambient,sun,sun.target,daySky,nightSky);
  function setNight(night){
   if(nightSky.visible!==night){epoch=null;cycle=-1;meteor.visible=false;}
  ambient.intensity=night?.62:.9;sun.intensity=night?.12:2.8;
  renderer.toneMappingExposure=night?1.05:1;
  scene.background.set(night?'#0a1522':'#788390');
  scene.fog?.color.copy(scene.background);
  daySky.visible=!night;nightSky.visible=night;
 }
  function update(camera,time=0){
   daySky.position.copy(camera.position);nightSky.position.copy(camera.position);
   if(nightSky.visible)nightSky.material.uniforms.pixelRatio.value=renderer.getPixelRatio();
   meteor.visible=false;
   if(!nightSky.visible||!(time>0&&Number.isFinite(time)))return;
   if(epoch===null||time<epoch){epoch=time;cycle=-1;}
   const elapsed=time-epoch,ascent=reducedMotion?.matches?1:T.MathUtils.smoothstep(elapsed,0,48);
   moon.position.set(-.955,.302+.038*ascent,.132-.018*ascent).normalize().multiplyScalar(1390);
   moon.lookAt(nightSky.position);
   if(reducedMotion?.matches)return;
   const current=Math.floor(elapsed/14),progress=(elapsed-current*14-3)/2.18;
   if(progress<0||progress>=1)return;
   if(cycle!==current){
    cycle=current;camera.updateMatrixWorld(true);
    const sway=.14*Math.sin(cycle*2.39);
    // 시작할 때만 화면을 참고하고, 유성이 날아가는 동안은 시선을 따라 돌지 않아.
    from.set(-.28+sway,.95,.5).unproject(camera).sub(camera.position).normalize();
    to.set(.06+sway,.53,.5).unproject(camera).sub(camera.position).normalize();
   }
   if(Math.min(from.y,to.y)<.035)return;
   const flight=Math.min(1,progress/.85),p=flight*(.61+.39*flight);
   meteor.position.lerpVectors(from,to,p).normalize().multiplyScalar(1365);
   normal.copy(meteor.position).normalize().negate();direction.subVectors(to,from).normalize();up.crossVectors(normal,direction).normalize();direction.crossVectors(up,normal);
   meteor.quaternion.setFromRotationMatrix(basis.makeBasis(direction,up,normal));
   const rise=T.MathUtils.smoothstep(progress,0,.21);
   meteor.scale.set(28+95*rise,10,1);
   meteor.material.uniforms.strength.value=rise*(1-T.MathUtils.smoothstep(progress,.57,1));
   meteor.material.uniforms.headStrength.value=T.MathUtils.smoothstep(progress,0,.10)*(1-T.MathUtils.smoothstep(progress,.65,.86));
   meteor.visible=true;
 }
 return {ambient,sun,nightSky,moonTextureReady,setNight,update};
}
