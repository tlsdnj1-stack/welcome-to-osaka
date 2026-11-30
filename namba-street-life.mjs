import * as THREE from './assets/vendor/three/build/three.module.js';
import {createExplorerController,pointInPolygon} from './namba-explorer.mjs';
import {createAvatarCrowd} from './namba-avatar-crowd.mjs';
// 발광 간판은 전부 유지하고 모바일 PBR의 전역 실광원 루프만 제한해.
// 120Hz 화면에서 그림자 패스는 매 프레임 다시 그리지 않는다. 스케줄 초만 갱신 표시를 세워 GPU 여유를 남긴다.
export function createShadowRefresh(renderer,{hz=30}={}){
 let slot=-1;
 return time=>{const next=Math.floor(time*hz);if(next!==slot){slot=next;renderer.shadowMap.needsUpdate=true;}};
}
// 수면 반사 패스는 같은 장면을 한 번 더 그린다. 홀수 프레임은 직전 반사 텍스처를 그대로 쓴다.
export function createReflectionThrottle(object,{everyN=2}={}){
 const original=object.onBeforeRender;let frames=0;
 object.onBeforeRender=function(...args){if(frames++%everyN===0)return original?.apply(this,args);};
 return{reset(){frames=0;}};
}
export function createPointLightBudget(root){
 const lights=[],point=new THREE.Vector3();root.traverseVisible(o=>{if(o.isPointLight)lights.push({light:o,distance:0});});
 return position=>{
  for(const item of lights)item.distance=item.light.getWorldPosition(point).distanceToSquared(position);
  lights.sort((a,b)=>a.distance-b.distance);
  for(let i=0;i<lights.length;i++)lights[i].light.visible=i<8;
 };
}

export function createStreetLife(data,heightAt,{bridgeDecks=[],arcadeIds=[],walkableHeight,lampExclusions=[],createAvatar}={}){
 const root=new THREE.Group();root.name='namba-street-life';const navigator=createExplorerController(data,heightAt,{bridgeDecks,arcadeIds,walkableHeight}),candidates=[],lamps=[],agents=[];
 const e=data.landmarks.ebisu.position,roads=[...data.roads];
 const lampAllowed=(x,z)=>lampExclusions.every(({front:f,depth})=>{const dx=x-f.x,dz=z-f.z,u=dx*f.nz-dz*f.nx,n=dx*f.nx+dz*f.nz;return Math.abs(u)>f.len/2+.15||n<-.15||n>depth;});
 // shortcut: 공식 도로면의 보행 용도는 추정이야. 현장 보도 중심선 확보 시 교체해.
 for(const area of data.roadAreas??[]){const rings=area.rings.map(r=>r.map(p=>[p[0],p[2]])),outer=rings[0],xs=outer.map(p=>p[0]),zs=outer.map(p=>p[1]),xmin=Math.min(...xs),xmax=Math.max(...xs),zmin=Math.min(...zs),zmax=Math.max(...zs),horizontal=xmax-xmin>zmax-zmin;
  for(const f of[.24,.76]){const lo=horizontal?xmin:zmin,hi=horizontal?xmax:zmax,fixed=horizontal?zmin+(zmax-zmin)*f:xmin+(xmax-xmin)*f;let start=null,previous=null;
   for(let d=lo;d<=hi+1;d+=1){const q=horizontal?[d,fixed]:[fixed,d],valid=d<=hi&&pointInPolygon(...q,outer)&&!rings.slice(1).some(r=>pointInPolygon(...q,r))&&navigator.canStand(...q);
    if(valid){if(!start)start=q;previous=q;}else if(start){if(Math.hypot(previous[0]-start[0],previous[1]-start[1])>=4)roads.push({points:[start,previous],width:2,type:'path',osmId:area.gmlId,pedestrianUseEstimated:true});start=previous=null;}
   }
  }
 }
 roads.sort((a,b)=>Math.hypot(a.points[0][0]-e[0],a.points[0][1]-e[1])-Math.hypot(b.points[0][0]-e[0],b.points[0][1]-e[1]));
 for(const road of roads.filter(r=>['pedestrian','footway','path'].includes(r.type))){
  for(let k=1;k<road.points.length;k++){
   const a=road.points[k-1],b=road.points[k],length=Math.hypot(b[0]-a[0],b[1]-a[1]);if(length<4)continue;
   const dx=(b[0]-a[0])/length,dz=(b[1]-a[1])/length,nx=dz,nz=-dx,width=Number(road.width)||3;
   for(const sign of[-1,1]){const offset=Math.min(width*.14,.65)*sign,from=[a[0]+dx*.7+nx*offset,a[1]+dz*.7+nz*offset],to=[b[0]-dx*.7+nx*offset,b[1]-dz*.7+nz*offset],len=length-1.4;
    let valid=true;for(let d=0;d<=len;d+=.5)if(!navigator.canStand(from[0]+dx*d,from[1]+dz*d)){valid=false;break;}
    if(valid&&navigator.canStand(...to))candidates.push({from,to,dx,dz,len,roadId:road.osmId,score:Math.hypot((a[0]+b[0])/2-e[0],(a[1]+b[1])/2-e[1])});
   }
   for(let d=2;d<length-1;d+=22){const x=a[0]+dx*d+nx*width*.38,z=a[1]+dz*d+nz*width*.38;if(lamps.length<192&&lampAllowed(x,z)&&navigator.canStand(x,z)&&lamps.every(l=>Math.hypot(l.position.x-x,l.position.z-z)>17))lamps.push({position:new THREE.Vector3(x,navigator.heightAt(x,z),z),radius:.13,yaw:Math.atan2(nx,nz),placementEstimated:true});}
  }
 }
 candidates.sort((a,b)=>a.score-b.score);
 for(let i=0;i<candidates.length*2&&agents.length<72;i++){
  const path=candidates[i<16?i%candidates.length:(i*37)%candidates.length],progress=path.len*(.15+.7*((i*.61803398875)%1)),x=path.from[0]+path.dx*progress,z=path.from[1]+path.dz*progress;
  if(agents.some(a=>Math.hypot(a.position.x-x,a.position.z-z)<1.2)||lamps.some(l=>Math.hypot(l.position.x-x,l.position.z-z)<.6))continue;
  agents.push({position:new THREE.Vector3(x,navigator.heightAt(x,z),z),radius:.24,path,progress,dir:i%2?1:-1,speed:.7+(i%7)*.055,wait:0,phase:i*1.7,yaw:Math.atan2(path.dx,path.dz)+(i%2?0:Math.PI),moving:false});
 }
 const steel=new THREE.MeshStandardMaterial({color:'#465458',metalness:.65,roughness:.45}),glow=new THREE.MeshStandardMaterial({color:'#ffdfa8',emissive:'#ffce82',roughness:.4});
  const crowd=createAvatarCrowd(agents,{createAvatar});root.add(crowd);
 const meshes={},unitCylinder=new THREE.CylinderGeometry(1,1,1,8),unitBox=new THREE.BoxGeometry(1,1,1);
 function batch(name,geometry,material,count=agents.length){const m=new THREE.InstancedMesh(geometry,material,count);m.name=name;m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);m.frustumCulled=false;root.add(m);meshes[name]=m;return m;}
 const am=new THREE.Matrix4(),tmp=new THREE.Object3D(),world=new THREE.Matrix4();
 function place(name,index,x,y,z,sx,sy,sz,rx=0,ry=0,parent=am){tmp.position.set(x,y,z);tmp.rotation.set(rx,ry,0);tmp.scale.set(sx,sy,sz);tmp.updateMatrix();world.multiplyMatrices(parent,tmp.matrix);meshes[name].setMatrixAt(index,world);}
 const pole=batch('lamp-post',unitCylinder,steel,lamps.length),hood=batch('lamp-hood',unitBox,steel,lamps.length),bulb=batch('lamp-diffuser',unitBox,glow,lamps.length),foot=batch('lamp-base',unitBox,steel,lamps.length);
 for(let i=0;i<lamps.length;i++){const l=lamps[i];am.makeTranslation(l.position.x,l.position.y,l.position.z);place('lamp-post',i,0,2.1,0,.075,4.2,.075);place('lamp-hood',i,0,4.15,0,.52,.12,.52);place('lamp-diffuser',i,0,3.96,0,.34,.27,.34);place('lamp-base',i,0,.08,0,.29,.16,.29);}
 const poolMat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{power:{value:0}},vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.0);}',fragmentShader:'varying vec2 vUv;uniform float power;void main(){float a=pow(max(0.0,1.0-length(vUv*2.0-1.0)),2.0);gl_FragColor=vec4(vec3(1.0,.64,.28)*power,a*.25);}' });
 const poolGeo=new THREE.PlaneGeometry(7,7);poolGeo.rotateX(-Math.PI/2);batch('lamp-ground-pools',poolGeo,poolMat,lamps.length);for(let i=0;i<lamps.length;i++){const p=lamps[i].position;meshes['lamp-ground-pools'].setMatrixAt(i,new THREE.Matrix4().makeTranslation(p.x,p.y+.024,p.z));}
 const lights=Array.from({length:4},()=>{const l=new THREE.PointLight('#ffe0ae',0,13,2);root.add(l);return l;});
 const sources=[{p:data.landmarks.glico.position,c:'#3f84ed',w:2.0},{p:[-13.8,15],c:'#48b3ef',w:1.4},{p:[-33.5,15],c:'#52a0ed',w:1.9},{p:[18,18],c:'#e5bf7b',w:2.0},{p:data.landmarks.donki.position,c:'#dfb64b',w:2.1}];
 function nearestWater([x,z]){let best=Infinity,p;for(let i=1;i<data.water.points.length;i++){const a=data.water.points[i-1],b=data.water.points[i],dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1))),q=[a[0]+dx*t,a[1]+dz*t],d=Math.hypot(q[0]-x,q[1]-z);if(d<best){best=d;p=q;}}return p;}
 const waterShape=new THREE.Shape(data.water.points.map(p=>new THREE.Vector2(p[0],-p[1]))),waterGeometry=new THREE.ShapeGeometry(waterShape);waterGeometry.rotateX(-Math.PI/2);
 const reflectionMat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{time:{value:0},power:{value:0},emitters:{value:sources.map(s=>{const p=nearestWater(s.p);return new THREE.Vector3(p[0],p[1],s.w);})},tints:{value:sources.map(s=>new THREE.Color(s.c))}},vertexShader:'varying vec2 vXZ;void main(){vXZ=(modelMatrix*vec4(position,1.0)).xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',fragmentShader:`varying vec2 vXZ;uniform float time;uniform float power;uniform vec3 emitters[5];uniform vec3 tints[5];void main(){vec3 col=vec3(0.0);for(int i=0;i<5;i++){vec2 delta=cameraPosition.xz-emitters[i].xy;vec2 dir=delta/max(length(delta),.01);vec2 p=vXZ-emitters[i].xy;float along=dot(p,dir),across=dot(p,vec2(-dir.y,dir.x));float ripple=sin(vXZ.y*4.7+time*1.8+sin(vXZ.x*.8))* .18;float line=exp(-pow((across+ripple)/emitters[i].z,2.0));float fade=smoothstep(0.0,.7,along)*(1.0-smoothstep(6.0,23.0,along));float broken=.2+.8*pow(max(0.0,sin(vXZ.y*17.0+vXZ.x*.9+time*2.1)),4.0);col+=tints[i]*line*fade*broken*.26*power;}gl_FragColor=vec4(col,1.0);}`});
 const reflections=new THREE.Mesh(waterGeometry,reflectionMat);reflections.name='broken-neon-water-reflections';reflections.position.y=-1.785;reflections.userData={source:'OSM water polygon',reflectionEstimated:true};root.add(reflections);
 let lastTime=null;
 function update(time,night,player){
  if(!Number.isFinite(time))throw Error('유한한 시간이 필요해');const dt=lastTime===null?0:Math.max(0,Math.min(.1,time-lastTime));lastTime=time;
  for(let i=0;i<agents.length;i++){
   const a=agents[i],p=a.path;let travel=0;
   if(a.wait>0)a.wait-=dt;else{const progress=Math.max(0,Math.min(p.len,a.progress+a.dir*a.speed*dt)),x=p.from[0]+p.dx*progress,z=p.from[1]+p.dz*progress,blocked=player&&Math.hypot(x-player.x,z-player.z)<1.1||agents.some((b,j)=>j!==i&&Math.hypot(x-b.position.x,z-b.position.z)<.64)||lamps.some(b=>Math.hypot(x-b.position.x,z-b.position.z)<.42);if(!blocked){travel=Math.abs(progress-a.progress);a.progress=progress;a.position.set(x,navigator.heightAt(x,z),z);if(progress===0||progress===p.len){a.wait=1.2+(i%3)*.4;a.dir*=-1;}}}
   a.moving=travel>1e-7;a.phase+=travel*7;const yaw=Math.atan2(p.dx*a.dir,p.dz*a.dir);a.yaw+=Math.atan2(Math.sin(yaw-a.yaw),Math.cos(yaw-a.yaw))*(1-Math.exp(-dt*5));
  }
  crowd.userData.update(time,dt);
  const focus=player??{x:e[0],z:e[1]},near=lamps.slice().sort((a,b)=>a.position.distanceToSquared(new THREE.Vector3(focus.x,0,focus.z))-b.position.distanceToSquared(new THREE.Vector3(focus.x,0,focus.z)));
  for(let i=0;i<lights.length;i++){const lamp=near[i];if(lamp)lights[i].position.copy(lamp.position).y+=3.85;lights[i].intensity=night&&lamp?60:0;}
  glow.emissiveIntensity=night?.95:.03;poolMat.uniforms.power.value=night?.28:0;reflectionMat.uniforms.time.value=time;reflectionMat.uniforms.power.value=night?1:0;
 }
 root.userData={agents,lamps,lights,navigator,reflections,crowd,placementEstimated:true,notice:'가로등·보행자 위치와 이름 없는 실내등은 실제 보행로 위의 게임용 추정 배치야. 현장 전수측량이나 실제 인물 복제가 아니야.',update};update(0,false);return root;
}
