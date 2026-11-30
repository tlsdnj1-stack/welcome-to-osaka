import * as THREE from './assets/vendor/three/build/three.module.js';

function partition(entries,leafSize=8){
 const box=new THREE.Box3();for(const entry of entries)box.union(entry.box);
 if(entries.length<=leafSize)return{box,entries};
 const size=box.getSize(new THREE.Vector3()),axis=size.x>=size.y&&size.x>=size.z?'x':size.y>=size.z?'y':'z';
 for(const e of entries)e.key=e.box.min[axis]+e.box.max[axis];entries.sort((a,b)=>a.key-b.key);
 const middle=entries.length>>1;return{box,left:partition(entries.slice(0,middle),leafSize),right:partition(entries.slice(middle),leafSize)};
}

// 전역 stable sort 순서까지 보존해. 값싼 partition 8항목을 엔트리 생성 1개 예산으로 세어.
function* partitionWork(entries,leafSize,batchSize,start=0,end=entries.length,scratch=[]){
 if(!batchSize)return entries.length?partition(entries,leafSize):null;
 if(start===end)return null;
 const run=Math.min(32,batchSize),step=Math.floor(Math.min(batchSize,2048)/run)*run,box=new THREE.Box3();
 for(let lo=start;lo<end;lo+=step){const hi=Math.min(lo+step,end);for(let i=lo;i<hi;i++)box.union(entries[i].box);yield (hi-lo)/8;}
 if(end-start<=leafSize){
  const leaf=[];for(let lo=start;lo<end;lo+=step){const hi=Math.min(lo+step,end);for(let i=lo;i<hi;i++)leaf.push(entries[i]);yield (hi-lo)/8;}
  return{box,entries:leaf};
 }
 const size=box.getSize(new THREE.Vector3()),axis=size.x>=size.y&&size.x>=size.z?'x':size.y>=size.z?'y':'z';
 for(let lo=start;lo<end;lo+=step){const hi=Math.min(lo+step,end);for(let i=lo;i<hi;i++){const e=entries[i];e.key=e.box.min[axis]+e.box.max[axis];}yield (hi-lo)/8;}
 for(let lo=start;lo<end;lo+=step){
  const hi=Math.min(lo+step,end);
  for(let i=lo;i<hi;i+=run){const chunk=entries.slice(i,Math.min(i+run,hi));chunk.sort((a,b)=>a.key-b.key);for(let k=0;k<chunk.length;k++)entries[i+k]=chunk[k];}
  yield hi-lo;
 }
 let source=entries,target=scratch;
 for(let width=run;width<end-start;width*=2){
  for(let lo=start;lo<end;lo+=width*2){
   const middle=Math.min(lo+width,end),hi=Math.min(lo+width*2,end);let a=lo,b=middle;
   for(let offset=lo;offset<hi;offset+=step){const stop=Math.min(offset+step,hi);for(let k=offset;k<stop;k++)target[k]=b>=hi||(a<middle&&!(source[a].key>source[b].key))?source[a++]:source[b++];yield (stop-offset)/8;}
  }
  [source,target]=[target,source];
 }
 if(source!==entries)for(let lo=start;lo<end;lo+=step){const hi=Math.min(lo+step,end);for(let i=lo;i<hi;i++)entries[i]=source[i];yield (hi-lo)/8;}
 const middle=(start+end)>>1,left=yield* partitionWork(entries,leafSize,batchSize,start,middle,scratch),right=yield* partitionWork(entries,leafSize,batchSize,middle,end,scratch);
 return{box,left,right};
}
function finish(work){let result;do{result=work.next();}while(!result.done);return result.value;}

// 간판은 최근접 면이 아닌 불투명 차폐 유무만 필요해. 숨긴 계층과 후속 정밀 검사를 건너뛰어.
export function opaqueRayBlocked(objects,raycaster){
 const hits=[],opaque=m=>m&&m.visible!==false&&m.depthWrite!==false&&!m.transparent;
 function visit(object){
  if(!object.visible)return false;
  const material=object.material;
  if(object.raycast&&(Array.isArray(material)?material.some(opaque):opaque(material))){
   hits.length=0;raycaster.intersectObject(object,false,hits);
   if(hits.some(hit=>opaque(Array.isArray(material)?material[hit.face?.materialIndex??0]:material)))return true;
  }
  for(const child of object.children)if(visit(child))return true;
  return false;
 }
 return objects.some(visit);
}

const meshTrees=new WeakMap(),instanceTrees=new WeakMap(),bounds=new WeakMap(),installed=new WeakMap();
const staticPosition=mesh=>!mesh.isSkinnedMesh&&!mesh.geometry.morphAttributes.position?.length&&mesh.geometry.attributes.position?.usage===THREE.StaticDrawUsage;
const meshEligible=mesh=>staticPosition(mesh)&&!Array.isArray(mesh.material);
const instanceEligible=mesh=>staticPosition(mesh)&&!mesh.morphTexture&&mesh.instanceMatrix.usage===THREE.StaticDrawUsage;
const canIndex=mesh=>!Object.hasOwn(mesh,'raycast')||mesh.raycast===installed.get(mesh);
function geometryState(geometry){
 const position=geometry.attributes.position,index=geometry.index,{start,count}=geometry.drawRange;
 return{position,version:position.version,usage:position.usage,index,indexVersion:index?.version,start,count};
}
function geometryMatches(geometry,state){
 const p=geometry.attributes.position,i=geometry.index;
 return state&&state.position===p&&state.version===p?.version&&state.usage===p?.usage&&state.index===i&&state.indexVersion===i?.version&&state.start===geometry.drawRange.start&&state.count===geometry.drawRange.count;
}
function* meshTreeWork(geometry,batchSize){
 while(true){
  const cached=meshTrees.get(geometry);if(geometryMatches(geometry,cached))return cached.tree;
  if(!geometry.attributes.position)return null;
  const state=geometryState(geometry),{position,index,start,count}=state,entries=[],point=new THREE.Vector3(),total=index?.count??position.count;
  for(let i=start;i<Math.min(total,start+count)&&i+2<total;i+=3){
   const vertices=[0,1,2].map(k=>index?index.getX(i+k):i+k),box=new THREE.Box3();
   for(const id of vertices)box.expandByPoint(point.fromBufferAttribute(position,id));
   entries.push({box,vertices,face:Math.floor(i/3)});yield 1;
  }
  const tree=yield* partitionWork(entries,96,batchSize);
  if(!geometryMatches(geometry,state)){yield 1;continue;}
  meshTrees.set(geometry,{...state,tree});return tree;
 }
}
function meshTree(geometry){return finish(meshTreeWork(geometry));}
function* geometryBoundsWork(geometry){
 while(true){
  const cached=bounds.get(geometry);if(geometryMatches(geometry,cached))return cached.box;
  if(!geometry.attributes.position)return null;
  const state=geometryState(geometry),box=new THREE.Box3(),point=new THREE.Vector3();
  for(let i=0;i<state.position.count;i++){box.expandByPoint(point.fromBufferAttribute(state.position,i));yield 1;}
  if(!geometryMatches(geometry,state)){yield 1;continue;}
  geometry.boundingBox=box;bounds.set(geometry,{...state,box});return box;
 }
}
function instanceMatches(mesh,state){return state&&state.geometry===mesh.geometry&&geometryMatches(mesh.geometry,state)&&state.attribute===mesh.instanceMatrix&&state.matrixVersion===mesh.instanceMatrix.version&&state.matrixUsage===mesh.instanceMatrix.usage&&state.instances===mesh.count;}
function* instanceTreeWork(mesh,batchSize){
 while(instanceEligible(mesh)){
  const cached=instanceTrees.get(mesh);if(instanceMatches(mesh,cached))return cached.tree;
  const geometry=mesh.geometry,state={...geometryState(geometry),geometry,attribute:mesh.instanceMatrix,matrixVersion:mesh.instanceMatrix.version,matrixUsage:mesh.instanceMatrix.usage,instances:mesh.count},box=yield* geometryBoundsWork(geometry),matrix=new THREE.Matrix4(),entries=[];
  if(!box)continue;
  for(let id=0;id<state.instances;id++){mesh.getMatrixAt(id,matrix);entries.push({id,box:box.clone().applyMatrix4(matrix)});yield 1;}
  const tree=yield* partitionWork(entries,8,batchSize);
  if(!instanceMatches(mesh,state)){yield 1;continue;}
  instanceTrees.set(mesh,{...state,tree});return tree;
 }
 return null;
}
function instanceTree(mesh){return finish(instanceTreeWork(mesh));}

function installMesh(mesh){
 if(!mesh.isMesh||mesh.isInstancedMesh||Object.hasOwn(mesh,'raycast')||!meshEligible(mesh)||(mesh.geometry.index?.count??mesh.geometry.attributes.position.count)<3072)return;
 const inverse=new THREE.Matrix4(),localRay=new THREE.Ray(),point=new THREE.Vector3(),end=new THREE.Vector3(),hits=[];
 meshTree(mesh.geometry);
 mesh.raycast=function(raycaster,intersects){
  if(!meshEligible(this)){THREE.Mesh.prototype.raycast.call(this,raycaster,intersects);return;}
  const tree=meshTree(this.geometry);if(!tree)return;
  inverse.copy(this.matrixWorld).invert();localRay.copy(raycaster.ray).applyMatrix4(inverse);
  const farSquared=Number.isFinite(raycaster.far)?localRay.origin.distanceToSquared(end.copy(raycaster.ray.direction).multiplyScalar(raycaster.far).add(raycaster.ray.origin).applyMatrix4(inverse)):Infinity;
  const visit=node=>{
   if(!node.box.containsPoint(localRay.origin)&&(localRay.intersectBox(node.box,point)===null||point.distanceToSquared(localRay.origin)>farSquared))return;
   if(!node.entries){visit(node.left);visit(node.right);return;}
   // 로컬 AABB로 걸렀으므로 shear에서 부정확한 월드 구 판정은 생략해.
   if(!node.proxy){
    const geometry=new THREE.BufferGeometry();geometry.attributes=this.geometry.attributes;geometry.setIndex(node.entries.flatMap(e=>e.vertices));geometry.boundingBox=node.box;geometry.boundingSphere=new THREE.Sphere(new THREE.Vector3(),Infinity);
    node.proxy=new THREE.Mesh(geometry,this.material);
   }
   const proxy=node.proxy;proxy.material=this.material;proxy.matrixWorld.copy(this.matrixWorld);hits.length=0;proxy.raycast(raycaster,hits);
   for(const hit of hits){hit.faceIndex=node.entries[hit.faceIndex].face;hit.object=this;intersects.push(hit);}
  };
  visit(tree);
 };
 installed.set(mesh,mesh.raycast);
}
export function indexStaticMeshes(root){root.traverse(installMesh);}

// 상세 부품을 없애지 않고 정적 인스턴스의 정밀 검사 후보만 공간적으로 줄여.
function installInstance(mesh){
 if(!mesh.isInstancedMesh||!instanceEligible(mesh)||Object.hasOwn(mesh,'raycast'))return;
 const proxy=new THREE.Mesh(mesh.geometry,mesh.material),matrix=new THREE.Matrix4(),inverse=new THREE.Matrix4(),localRay=new THREE.Ray(),point=new THREE.Vector3(),end=new THREE.Vector3(),hits=[];
 instanceTree(mesh);
 mesh.raycast=function(raycaster,intersects){
  if(!instanceEligible(this)){THREE.InstancedMesh.prototype.raycast.call(this,raycaster,intersects);return;}
  const tree=instanceTree(this);if(!tree)return;
  inverse.copy(this.matrixWorld).invert();localRay.copy(raycaster.ray).applyMatrix4(inverse);
  const farSquared=Number.isFinite(raycaster.far)?localRay.origin.distanceToSquared(end.copy(raycaster.ray.direction).multiplyScalar(raycaster.far).add(raycaster.ray.origin).applyMatrix4(inverse)):Infinity;
  const relevant=box=>box.containsPoint(localRay.origin)||(localRay.intersectBox(box,point)!==null&&point.distanceToSquared(localRay.origin)<=farSquared);
  proxy.geometry=this.geometry;proxy.material=this.material;
  const visit=node=>{
   if(!relevant(node.box))return;
   if(!node.entries){visit(node.left);visit(node.right);return;}
   for(const entry of node.entries){
    if(!relevant(entry.box))continue;
    this.getMatrixAt(entry.id,matrix);proxy.matrixWorld.multiplyMatrices(this.matrixWorld,matrix);hits.length=0;
    proxy.raycast(raycaster,hits);
    for(const hit of hits){hit.object=this;hit.instanceId=entry.id;intersects.push(hit);}
   }
  };
  visit(tree);
 };
 installed.set(mesh,mesh.raycast);
}
export function indexStaticInstances(root){root.traverse(installInstance);}

function* sceneIndexWork(roots,batchSize){
 for(const root of Array.isArray(roots)?roots:[roots]){
  const stack=[{object:root,child:-1}];
  while(stack.length){
   const frame=stack[stack.length-1],mesh=frame.object;
   if(frame.child===-1){
    if(canIndex(mesh)){
     if(mesh.isInstancedMesh&&instanceEligible(mesh)){
      yield* instanceTreeWork(mesh,batchSize);
      if(canIndex(mesh)&&instanceEligible(mesh))installInstance(mesh);
     }else if(mesh.isMesh&&!mesh.isInstancedMesh&&meshEligible(mesh)&&(mesh.geometry.index?.count??mesh.geometry.attributes.position.count)>=3072){
      // geometry 교체도 await 경계에서 검증해 동기 설치의 재생성을 막아.
      while(meshEligible(mesh)){
       const geometry=mesh.geometry;yield* meshTreeWork(geometry,batchSize);
       if(mesh.geometry===geometry)break;
      }
      if(canIndex(mesh))installMesh(mesh);
     }
    }
    frame.child=0;yield 1;
   }else if(frame.child<mesh.children.length){stack.push({object:mesh.children[frame.child++],child:-1});}
   else{stack.pop();yield 1;}
  }
 }
}
const yieldTaskDefault=()=>new Promise(resolve=>setTimeout(resolve,0));
// 완료된 tree만 게시해. 호출자는 이 Promise를 await한 뒤에만 ready를 표시해야 해.
export async function indexStaticSceneAsync(roots,{yieldTask=yieldTaskDefault,batchSize=2048}={}){
 if(!Number.isSafeInteger(batchSize)||batchSize<1)throw new RangeError('batchSize must be a positive safe integer');
 if(typeof yieldTask!=='function')throw new TypeError('yieldTask must be a function');
 let work=0;for(const units of sceneIndexWork(roots,batchSize))if((work+=units)>=batchSize){work=0;await yieldTask();}
}
