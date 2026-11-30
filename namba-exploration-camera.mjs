import * as THREE from './assets/vendor/three/build/three.module.js';
import {surfaceGeometry} from './namba-map-surfaces.mjs';
import {clipArcadeWall} from './namba-arcade-openings.mjs';
import {indexStaticInstances,indexStaticMeshes} from './namba-instance-raycast.mjs';
export function createExplorerCollisionObjects(data,arcadeIds=[]){
 const arcades=new Set(arcadeIds),material=new THREE.MeshBasicMaterial(),objects=[];
 for(const building of data.buildings){
  const positions=[];
  for(const surface of building.surfaces){let geometry=surfaceGeometry(surface.rings);if(!geometry)continue;if(surface.kind!=='RoofSurface'&&arcades.has(building.gmlId)){const original=geometry;geometry=clipArcadeWall(original,building.baseY+5.7);original.dispose();}if(!geometry)continue;const p=geometry.attributes.position,index=geometry.index,count=index?.count??p.count;for(let i=0;i<count;i++){const k=index?index.getX(i):i;positions.push(p.getX(k),p.getY(k),p.getZ(k));}geometry.dispose();}
  if(!positions.length)continue;const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.computeBoundingBox();geometry.computeBoundingSphere();const object=new THREE.Mesh(geometry,material);object.userData.sourceGmlId=building.gmlId;objects.push(object);
 }
 return objects;
}
export function createExplorerCamera({camera,controls,collisionObjects=[],heightAt=()=>0,avatarHeight=0,headHeight=0}){
 const initial={enablePan:controls.enablePan,minDistance:controls.minDistance,maxDistance:controls.maxDistance,minPolarAngle:controls.minPolarAngle,maxPolarAngle:controls.maxPolarAngle,minAzimuthAngle:controls.minAzimuthAngle,maxAzimuthAngle:controls.maxAzimuthAngle,maxTargetRadius:controls.maxTargetRadius},focusHeight=avatarHeight?avatarHeight*.7:2.25,headCenter=avatarHeight?avatarHeight-headHeight/2:1.35,desiredOffset=avatarHeight?new THREE.Vector3(avatarHeight*1.8,avatarHeight*.55,-avatarHeight*2.5):new THREE.Vector3(4.2,-.35,-5.4),ray=new THREE.Raycaster(),direction=new THREE.Vector3(),head=new THREE.Vector3();let active=false,clipped=false,nearAvatar=false,groundShift=0;
 const collisionMaterial=new THREE.MeshBasicMaterial({side:THREE.DoubleSide}),probes=[],probeGrid=new Map(),wideProbes=[],rayEnd=new THREE.Vector3(),cell=32;
 for(const root of collisionObjects){root.updateWorldMatrix(true,true);root.traverse(object=>{if(!object.isMesh||!object.visible)return;const probe=object.isInstancedMesh?new THREE.InstancedMesh(object.geometry,collisionMaterial,object.count):new THREE.Mesh(object.geometry,collisionMaterial);if(object.isInstancedMesh)probe.instanceMatrix=object.instanceMatrix;probe.matrixAutoUpdate=false;probe.matrix.copy(object.matrixWorld);probe.updateMatrixWorld(true);indexStaticInstances(probe);indexStaticMeshes(probe);probes.push(probe);});}
 // 고정 복제한 충돌면의 월드 AABB만 거르고 원래 정밀 교차·동거리 순서를 유지해.
 for(let i=0;i<probes.length;i++){
  const box=new THREE.Box3().setFromObject(probes[i]),x0=Math.floor(box.min.x/cell),x1=Math.floor(box.max.x/cell),z0=Math.floor(box.min.z/cell),z1=Math.floor(box.max.z/cell);
  if(![x0,x1,z0,z1].every(Number.isFinite)||(x1-x0+1)*(z1-z0+1)>1024){wideProbes.push(i);continue;}
  for(let x=x0;x<=x1;x++)for(let z=z0;z<=z1;z++){const key=x+','+z;if(!probeGrid.has(key))probeGrid.set(key,[]);probeGrid.get(key).push(i);}
 }
 function rayProbes(){
  rayEnd.copy(ray.ray.direction).multiplyScalar(ray.far).add(ray.ray.origin);
  const x0=Math.floor(Math.min(ray.ray.origin.x,rayEnd.x)/cell),x1=Math.floor(Math.max(ray.ray.origin.x,rayEnd.x)/cell),z0=Math.floor(Math.min(ray.ray.origin.z,rayEnd.z)/cell),z1=Math.floor(Math.max(ray.ray.origin.z,rayEnd.z)/cell);
  if(![x0,x1,z0,z1].every(Number.isFinite)||(x1-x0+1)*(z1-z0+1)>1024)return probes;
  const candidates=new Set(wideProbes);
  for(let x=x0;x<=x1;x++)for(let z=z0;z<=z1;z++)for(const i of probeGrid.get(x+','+z)??[])candidates.add(i);
  return [...candidates].sort((a,b)=>a-b).map(i=>probes[i]);
 }
 function restore(){
  if(!active)return;
  if(groundShift&&!clipped)desiredOffset.copy(camera.position).sub(controls.target);
  if(groundShift||clipped){controls.target.y-=groundShift;camera.position.copy(controls.target).add(desiredOffset);groundShift=0;clipped=false;}
 }
 controls.addEventListener('start',restore);
 const mouseLeft=controls.mouseButtons?.LEFT,dom=controls.domElement;
 function resetMouse(){if(mouseLeft!==undefined)controls.mouseButtons.LEFT=mouseLeft;}
 // OrbitControls는 Shift에서 ROTATE/PAN을 뒤집으므로, 탐방 달리기의 좌클릭만 회전으로 보내.
 function runningLook(event){if(active&&mouseLeft===THREE.MOUSE.ROTATE&&event.pointerType==='mouse'&&event.button===0)controls.mouseButtons.LEFT=event.shiftKey?THREE.MOUSE.PAN:mouseLeft;}
 dom?.addEventListener('pointerdown',runningLook,true);for(const type of ['pointerup','pointercancel'])dom?.addEventListener(type,resetMouse,true);
 return {
  activate(position){active=true;clipped=false;nearAvatar=false;groundShift=0;controls.enablePan=false;controls.minDistance=avatarHeight?Math.max(.9,avatarHeight*.8):2.2;controls.maxDistance=11;controls.minPolarAngle=.0001;controls.maxPolarAngle=Math.PI-.0001;controls.minAzimuthAngle=-Infinity;controls.maxAzimuthAngle=Infinity;controls.maxTargetRadius=Infinity;controls.target.copy(position).add(new THREE.Vector3(0,focusHeight,0));camera.position.copy(controls.target).add(desiredOffset);},
  deactivate(){restore();resetMouse();active=false;clipped=false;nearAvatar=false;Object.assign(controls,initial);},
  move(delta){if(!active)return;restore();camera.position.add(delta);controls.target.add(delta);},
  constrain(position){
   if(!active)return;
   desiredOffset.copy(camera.position).sub(controls.target);
   const distance=desiredOffset.length();direction.copy(desiredOffset).normalize();
   // 벽에 당겨진 최종 XZ의 지면을 확인하고, 함께 올린 시선의 벽·지붕 교차도 다시 검사해.
   for(let pass=0;pass<16;pass++){
    camera.position.copy(controls.target).add(desiredOffset);clipped=false;
    if(distance>.02){ray.set(controls.target,direction);ray.near=.02;ray.far=distance+.05;const hits=ray.intersectObjects(rayProbes(),false);if(hits.length&&hits[0].distance<distance+.12){const safeDistance=Math.max(.025,hits[0].distance-.16);camera.position.copy(controls.target).addScaledVector(direction,safeDistance);clipped=true;}}
    const ground=heightAt(camera.position.x,camera.position.z),minimum=(Number.isFinite(ground)?ground:position.y)+.35,lift=Math.max(0,minimum-camera.position.y);
    if(lift<1e-7)break;
    camera.position.y+=lift;controls.target.y+=lift;groundShift+=lift;
   }
   head.copy(position).y+=headCenter;
   const insideBody=Math.hypot(camera.position.x-position.x,camera.position.z-position.z)<.30&&camera.position.y>=position.y-.05&&camera.position.y<=position.y+(avatarHeight||1.74)+.1;
   nearAvatar=insideBody||camera.position.distanceTo(head)<(avatarHeight?avatarHeight*.4:.7);camera.lookAt(controls.target);
  },
  get nearAvatar(){return nearAvatar;},get clipped(){return clipped;},
  dispose(){controls.removeEventListener('start',restore);dom?.removeEventListener('pointerdown',runningLook,true);for(const type of ['pointerup','pointercancel'])dom?.removeEventListener(type,resetMouse,true);resetMouse();collisionMaterial.dispose();}
 };
}

