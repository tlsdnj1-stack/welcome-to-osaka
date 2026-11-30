import * as THREE from './assets/vendor/three/build/three.module.js';
import {createCodexExplorerAvatar} from './namba-codex-avatar.mjs';
import {hasAuthoredCharacters} from './namba-authored-character.mjs';
import {createAuthoredCrowd} from './namba-authored-crowd.mjs';

// 같은 역할의 정점/색을 관절별로 합쳐72개 독립 모델의 drawcall 증가를 피해야 해.
export function createAvatarCrowd(agents,{createAvatar}={}){
 if(!createAvatar&&hasAuthoredCharacters())return createAuthoredCrowd(agents);
 const root=new THREE.Group();root.name='approved-three-head-crowd';
 const material=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.78});
 const batches=[],pose=new THREE.Object3D(),world=new THREE.Matrix4();
 for(const [variant,[role,gender]]of ['tourist','shopkeeper','resident'].flatMap(role=>['male','female'].map(gender=>[role,gender])).entries()){
  const indices=agents.map((_,i)=>i).filter(i=>i%6===variant);if(!indices.length)continue;
  const model=(createAvatar??createCodexExplorerAvatar)({role,gender,detail:'crowd'}),joints=model.userData.joints,anchors=new Set(Object.values(joints)),groups=new Map();model.updateMatrixWorld(true);
  model.traverse(m=>{
   if(!m.isMesh)return;let anchor=m.parent;while(anchor&&!anchors.has(anchor))anchor=anchor.parent;
   if(!anchor)throw Error('군중 메시의 관절이 없어');
   if(!groups.has(anchor))groups.set(anchor,{positions:[],normals:[],colors:[],parts:[]});const out=groups.get(anchor);
   const relative=new THREE.Matrix4().copy(anchor.matrixWorld).invert().multiply(m.matrixWorld),copy=m.geometry.clone(),g=copy.index?copy.toNonIndexed():copy;g.applyMatrix4(relative);
   const start=out.positions.length/3;out.positions.push(...g.attributes.position.array);out.normals.push(...g.attributes.normal.array);
   for(let k=0;k<g.attributes.position.count;k++)out.colors.push(m.material.color.r,m.material.color.g,m.material.color.b);
   for(const p of m.geometry.userData.parts??[])out.parts.push({...p,start:start+(p.start??p.first)});
   if(g!==copy)g.dispose();copy.dispose();
  });
  const meshes=[];for(const [anchor,out]of groups){
   const g=new THREE.BufferGeometry();for(const [key,values]of [['position',out.positions],['normal',out.normals],['color',out.colors]])g.setAttribute(key,new THREE.Float32BufferAttribute(values,3));g.userData.parts=out.parts;g.computeBoundingBox();g.computeBoundingSphere();
   const m=new THREE.InstancedMesh(g,material,indices.length);m.name='crowd-'+role+'-'+gender+'-'+anchor.name;m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);m.frustumCulled=false;m.castShadow=m.receiveShadow=true;m.userData={agentIndices:indices,anchor:anchor.name,role,gender};root.add(m);meshes.push({mesh:m,anchor});
  }
  const animators=indices.map(i=>{Object.assign(agents[i],{role,gender,standingHeight:model.userData.standingHeight,headHeight:model.userData.headHeight});return model.userData.createAnimator();});
  batches.push({indices,model,meshes,animators});
 }
 let initialized=false;
 function update(time,dt){
  // 공유 리그는 마지막 슬롯의 포즈야. 시간이 안 흐르면 그 포즈를 다른 슬롯에 덮지 않아.
  if(initialized&&(!Number.isFinite(dt)||dt<=0))return;
  for(const {indices,model,meshes,animators}of batches){
   for(let slot=0;slot<indices.length;slot++){
    const a=agents[indices[slot]];animators[slot](a.phase,a.moving?a.speed:0,time,{dt,worldPosition:a.position,yaw:a.yaw,stride:Math.PI*2/7});model.updateMatrixWorld(true);
    pose.position.copy(a.position);pose.rotation.set(0,a.yaw,0);pose.updateMatrix();
    for(const {mesh,anchor}of meshes){world.multiplyMatrices(pose.matrix,anchor.matrixWorld);mesh.setMatrixAt(slot,world);}
   }
   for(const {mesh}of meshes)mesh.instanceMatrix.needsUpdate=true;
  }
  initialized=true;
 }
 root.userData={agents,batches,concept:batches[0]?.model.userData.concept??'three-head-japan-v6',update};update(0,0);return root;
}
