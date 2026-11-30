import * as THREE from './assets/vendor/three/build/three.module.js';
import {createCharacterGait} from './namba-character-gait.mjs';
import {createCompactLocomotion} from './namba-compact-locomotion.mjs';
const factories=new Map(),roles=['tourist','shopkeeper','resident'];let pending=null;
// 이 제작기의 단일 메시·정점색·4가중치 GLB만 읽어. 일반 glTF 로더를 대신하는 API는 아니야.
export function parseAuthoredCharacter(input,{preview=false}={}){
 const bytes=input instanceof ArrayBuffer?new Uint8Array(input):new Uint8Array(input.buffer,input.byteOffset,input.byteLength),view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 if(bytes.length<28||view.getUint32(0,true)!==0x46546c67)throw Error('GLB 형식 오류');
 if(view.getUint32(4,true)!==2)throw Error('GLB 버전 오류');if(view.getUint32(8,true)!==bytes.length||bytes.length>8e6)throw Error('GLB 길이 오류');
 const n=view.getUint32(12,true),binHeader=20+n;if(n%4||binHeader+8>bytes.length||view.getUint32(16,true)!==0x4e4f534a||view.getUint32(binHeader+4,true)!==0x004e4942)throw Error('GLB 청크 오류');
 const json=JSON.parse(new TextDecoder().decode(bytes.subarray(20,binHeader))),data=bytes.slice(binHeader+8),meta=json.asset?.extras;
 const traveler=preview&&meta?.concept==='ebisubashi-traveler-turnaround-v2'&&meta.revision===2&&meta.role==='tourist'&&meta.gender==='male'&&meta.detail==='player'&&meta.proportions==='stylized-traveler'&&/^[a-f0-9]{64}$/.test(meta.conceptSha256);
 if(json.asset?.version!=='2.0'||(!traveler&&meta?.concept!=='three-head-japan-v6')||!roles.includes(meta.role)||!['male','female'].includes(meta.gender)||json.meshes?.length!==1||json.meshes[0].primitives?.length!==1||json.skins?.length!==1||json.nodes?.length>40||json.buffers?.length!==1||json.buffers[0].byteLength!==data.length||view.getUint32(binHeader,true)!==data.length)throw Error('지원하지 않는 제작 GLB');
 const types={VEC3:3,VEC4:4,SCALAR:1,MAT4:16},formats={5126:Float32Array,5123:Uint16Array,5125:Uint32Array};
 function attribute(index){
  const a=json.accessors?.[index],b=json.bufferViews?.[a?.bufferView],Type=formats[a?.componentType],size=types[a?.type],offset=(b?.byteOffset??0)+(a?.byteOffset??0),count=a?.count;
  if(!a||!b||!Type||!size||b.buffer!==0||b.byteStride||a.sparse||a.normalized||!Number.isSafeInteger(count)||count<=0||count>1e6||!Number.isSafeInteger(offset)||offset<0||offset%Type.BYTES_PER_ELEMENT||offset+count*size*Type.BYTES_PER_ELEMENT>data.length||count*size*Type.BYTES_PER_ELEMENT>b.byteLength)throw Error('GLB 버퍼 범위 오류');
  const array=new Type(data.buffer,data.byteOffset+offset,count*size).slice();if(!array.every(Number.isFinite))throw Error('GLB 비유한 정점');return new THREE.BufferAttribute(array,size);
 }
 const primitive=json.meshes[0].primitives[0],geometry=new THREE.BufferGeometry(),skin=json.skins[0];
 for(const [key,name,size]of [['POSITION','position',3],['NORMAL','normal',3],['COLOR_0','color',3],['JOINTS_0','skinIndex',4],['WEIGHTS_0','skinWeight',4]]){const a=attribute(primitive.attributes[key]);if(a.itemSize!==size)throw Error('GLB 속성 차원 오류');geometry.setAttribute(name,a);}
 const count=geometry.attributes.position.count;if(!Object.values(geometry.attributes).every(a=>a.count===count))throw Error('GLB 정점 개수 오류');geometry.setIndex(attribute(primitive.indices));
 if(![5123,5125].includes(json.accessors[primitive.indices].componentType)||geometry.index.itemSize!==1||geometry.index.count%3||geometry.index.array.some(i=>!Number.isInteger(i)||i<0||i>=count))throw Error('GLB 면 인덱스 오류');
 const ji=geometry.attributes.skinIndex,sw=geometry.attributes.skinWeight;if(!Array.isArray(skin.joints)||skin.joints.length!==14||new Set(skin.joints).size!==skin.joints.length)throw Error('GLB 골격 오류');
 const expected={body:null,head:'body'};for(const side of ['left','right'])Object.assign(expected,{[side+'Hip']:'body',[side+'Knee']:side+'Hip',[side+'Ankle']:side+'Knee',[side+'Arm']:'body',[side+'Elbow']:side+'Arm',[side+'Wrist']:side+'Elbow'});
 const names=new Set(),parents=new Map(),ids=new Set(skin.joints);
 for(const index of skin.joints){const node=json.nodes[index];if(!Number.isInteger(index)||index<0||!node||!Object.hasOwn(expected,node.name)||names.has(node.name))throw Error('GLB 필수 관절 오류');names.add(node.name);if(!Array.isArray(node.translation)||node.translation.length!==3||!node.translation.every(Number.isFinite)||node.rotation||node.scale||node.matrix||!Array.isArray(node.children??[]))throw Error('GLB 관절 변환 오류');for(const child of node.children??[]){if(!ids.has(child)||parents.has(child))throw Error('GLB 다중 부모 오류');parents.set(child,index);}}
 for(const index of skin.joints){const parent=parents.get(index),name=json.nodes[index].name;if((parent===undefined?null:json.nodes[parent].name)!==expected[name])throw Error('GLB 관절 계층 오류');}
 if(!traveler&&meta.revision!==undefined&&meta.revision!==8)throw Error('지원하지 않는 제작 버전');
 if(traveler&&(meta.standingHeight!==1.125||!Number.isFinite(meta.headHeight)||meta.headHeight<.27||meta.headHeight>.33))throw Error('여행자 비율 오류');
 if(meta.revision===8){
  if(meta.proportions!=='two-and-half-head'||![meta.standingHeight,meta.headHeight].every(Number.isFinite)||Math.abs(meta.standingHeight-1.125)>1e-5||Math.abs(meta.headHeight-.45)>1e-5)throw Error('GLB 2.5등신 비율 오류');
  const rest={body:[0,0,0],head:[0,.675,0]};for(const [s,sign]of [['left',-1],['right',1]])Object.assign(rest,{[s+'Hip']:[sign*.085,.3375,0],[s+'Knee']:[0,-.1275,0],[s+'Ankle']:[0,-.135,0],[s+'Arm']:[sign*.165,.60,0],[s+'Elbow']:[0,-.1275,0],[s+'Wrist']:[0,-.135,0]});
  for(const index of skin.joints){const n=json.nodes[index];if(n.translation.some((v,i)=>Math.abs(v-rest[n.name][i])>1e-6))throw Error('GLB 2.5등신 리그 오류');}
 }
 for(let i=0;i<count;i++){let sum=0;for(let k=0;k<4;k++){const index=ji.array[i*4+k],w=sw.array[i*4+k];if(!Number.isInteger(index)||index>=skin.joints.length||w<0||w>1)throw Error('GLB 스킨 가중치 오류');sum+=w;}if(Math.abs(sum-1)>1e-4)throw Error('GLB 가중치 합 오류');}
 const inverse=attribute(skin.inverseBindMatrices);if(inverse.itemSize!==16||inverse.count!==skin.joints.length)throw Error('GLB 역행렬 오류');geometry.userData.parts=meta.parts;geometry.computeBoundingBox();geometry.computeBoundingSphere();
 const material=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.65});material.name='authored-vertex-paint';
 return function create(){
  const root=new THREE.Group(),joints={},bones=skin.joints.map(index=>{const node=json.nodes[index];if(!node||!Array.isArray(node.translation)||node.translation.length!==3||!node.translation.every(Number.isFinite)||node.rotation||node.scale||node.matrix)throw Error('GLB 관절 변환 오류');const b=new THREE.Bone();b.name=node.name;b.position.fromArray(node.translation);joints[b.name]=b;return b;});
  const indexMap=new Map(skin.joints.map((id,i)=>[id,bones[i]]));for(const index of skin.joints)for(const child of json.nodes[index].children??[]){if(!indexMap.has(child)||child<=index)throw Error('GLB 관절 순환 오류');indexMap.get(index).add(indexMap.get(child));}
  for(const bone of bones)if(!bone.parent)root.add(bone);const mesh=new THREE.SkinnedMesh(geometry,material);mesh.name='authored-skin';mesh.frustumCulled=true;mesh.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,.675,0),1.05);mesh.boundingBox=new THREE.Box3(new THREE.Vector3(-.56,-.08,-.66),new THREE.Vector3(.56,1.44,.66));mesh.castShadow=mesh.receiveShadow=true;root.add(mesh);root.updateMatrixWorld(true);mesh.bind(new THREE.Skeleton(bones,bones.map((_,i)=>new THREE.Matrix4().fromArray(inverse.array,i*16))),new THREE.Matrix4());
  root.name='authored-'+meta.role+'-'+meta.gender;root.userData={gender:meta.gender,role:meta.role,detail:meta.detail??'player',source:traveler?'authored-blender-traveler':meta.revision===8?'authored-blender-v8':'authored-blender-v7',concept:meta.concept,fictional:true,proportions:traveler?meta.proportions:meta.revision===8?'two-and-half-head':'three-head',standingHeight:meta.standingHeight,headHeight:meta.headHeight,joints};
  root.userData.createAnimator=()=>{
   if(traveler){const hipY=joints.leftHip.position.y,upper=-joints.leftKnee.position.y,lower=-joints.leftAnkle.position.y;return createCharacterGait(joints,{hipY,upper,lower,ankleY:hipY-upper-lower});}
   const animate=meta.revision===8?createCompactLocomotion(joints):createCharacterGait(joints);if(meta.role!=='resident'||meta.gender!=='female')return animate;return(...args)=>{animate(...args);joints.rightArm.rotation.x=.65;joints.rightElbow.rotation.x=-2;};
  };root.userData.animate=root.userData.createAnimator();root.userData.animate(0,0,0);return root;
 };
}
export function hasAuthoredCharacters(){return factories.size===12;}
export function createAuthoredCharacter({role='tourist',gender='male',detail='player'}={}){return factories.get(role+':'+gender+':'+detail)?.()??null;}
export async function loadAuthoredCharacters({fetcher=globalThis.fetch,release=globalThis.__nambaRelease}={}){
 if(pending)return pending;
 pending=Promise.all(roles.flatMap(role=>['male','female'].flatMap(gender=>['player','crowd'].map(async detail=>{const path=`assets/namba-map/characters/v7/${role}-${gender}${detail==='crowd'?'-crowd':''}.glb`,sha=release?.files.find(r=>r.path===path)?.sha256;if(release&&!/^[a-f0-9]{64}$/.test(sha??''))throw Error('발행판에 미등록된 캐릭터 GLB: '+path);const response=await fetcher(sha?path+'?v='+sha:path);if(!response.ok)throw Error('캐릭터 GLB 로드 실패: '+path);return[role+':'+gender+':'+detail,parseAuthoredCharacter(await response.arrayBuffer())];})))).then(rows=>{for(const [key,build]of rows)factories.set(key,build);return true;}).catch(error=>{pending=null;throw error;});return pending;
}
