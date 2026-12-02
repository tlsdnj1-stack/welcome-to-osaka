import * as THREE from './assets/vendor/three/build/three.module.js';
import {surfaceGeometry,createTerrainSampler} from './namba-map-surfaces.mjs';
import {buildingProfile,applyCityFacade,createFacadeMaterials,createGenericLivedInDetails} from './namba-city-skin.mjs';
import {cutGroundGeometry,createStairSupportHeight} from './namba-station-ground-cutout.mjs';
import {createWalkableHeight,roadRibbonGeometry} from './namba-walkable-ground.mjs';
import {pointInPolygon,edgeDistance} from './namba-explorer.mjs';
import {createExplorerCollisionObjects} from './namba-exploration-camera.mjs';
import {indexStaticSceneAsync,opaqueRayBlocked} from './namba-instance-raycast.mjs';
import {createUmedaSkyAppearance,SKY_BUILDING_ID} from './namba-umeda-sky-appearance.mjs';
import {createPublicFrontages} from './namba-public-frontages.mjs';
import {SignDisplay} from './namba-sign-display.mjs';
import {createMapSky,readMapNight,writeMapNight} from './namba-night-sky.mjs';
import {applyBlenderRoadFinish} from './assets/namba-map/street-furniture/blender-kit.mjs';
import {createOfficialAppearance} from './namba-official-appearance.mjs';
import {REGIONS} from './namba-regions.mjs';
import {createMapMusic} from './namba-map-audio.mjs';
import {loadDistrictMaruhachiFrontage} from './assets/namba-map/mitejima-maruhachi-frontage/loader.mjs';
export {loadDistrictMaruhachiFrontage};
import {loadDistrictUmedaSkyTowerFaces} from './assets/namba-map/umeda-sky-tower-faces/loader.mjs';
import {createUmedaReferenceDetails} from './osaka-umeda-reference.mjs';
import {createBlenderFacades} from './osaka-blender-facade.mjs';
export {loadDistrictUmedaSkyTowerFaces};

const names={umeda:REGIONS.umeda,misenjima:REGIONS.misenjima};
const hepFiveId='bldg_4ff4bbe2-0870-49d6-b26e-4c40e55642d5';
const umedaDedicatedExteriors=[
 hepFiveId,SKY_BUILDING_ID,
 'bldg_947f6fc4-dfdf-460a-aba9-11304a35e021', // Grand Front South
 'bldg_8e4695fb-0c30-41d2-bd5e-37f2b10c467e', // Hankyu Osaka-Umeda
 'bldg_30063c01-62e8-4b40-aa2d-36c823fdba1b', // LINKS / Yodobashi
 'bldg_83d21bb8-3fbb-4b8f-b9e2-6385663a9e71',
];

export function createUmedaStreetFrontages(data,heightAt,{excludedBuildingIds=[],surfaceMaterials,namedOnly=false}={}){
 return createPublicFrontages(data,heightAt,{roadFrontagesOnly:true,surfaceMaterials,
  excludedBuildingIds:[...umedaDedicatedExteriors,...excludedBuildingIds],namedOnly});
}

const hepFiveSigns={
 'poly-21b26fab-570b-4b6d-9612-73cb5a24cd36':['HEP FIVE',2.9,1.14,.88],
 'poly-7ffc0b18-1633-4c5e-a9b5-00be4345c833':['HANKYU',4.5,.78,3.8],
};

// 2025년 서쪽 사진의 색과 이음새만 재현해. 사진 자체나 촬영되지 않은 벽은 사용하지 않아.
function hepFiveWall(g){
 const n=g.attributes.normal,nx=n.getX(0),nz=n.getZ(0);
 if(nx>-.35||Math.abs(n.getY(0))>.03)return null;
 g.computeBoundingBox();
 const {min,max}=g.boundingBox,x=(min.x+max.x)/2,z=(min.z+max.z)/2;
 if(x> -105||z> -3842||max.y>41.76||max.y<5.5)return null;
 const glass=x< -143&&z> -3875.4&&z< -3859.35;
 if(glass&&!(min.y>34.2&&z> -3867.6))return ['glass',nx,nz];
 return [max.y<5.65||glass?'red':'panel',nx,nz];
}

function hepFiveMaterial(kind){
 const glass=kind==='glass',red=kind==='red',pixels=new Uint8Array(64*64*4);
 for(let y=0;y<64;y++)for(let x=0;x<64;x++){
  const i=(y*64+x)*4,frame=x<3||y<2;
  const c=glass?(frame?183:126+(63-x)*.65):(frame?red?224:207:250-x*.12);
  pixels.set([c,c,c,255],i);
 }
 const map=new THREE.DataTexture(pixels,64,64);
 map.colorSpace=THREE.SRGBColorSpace;map.wrapS=map.wrapT=THREE.RepeatWrapping;
 map.generateMipmaps=true;map.minFilter=THREE.LinearMipmapLinearFilter;map.magFilter=THREE.LinearFilter;map.needsUpdate=true;
 return new THREE.MeshStandardMaterial({name:'hep-five-'+kind,map,color:glass?'#a5bdc7':red?'#af2935':'#ded6c7',roughness:glass?.28:.72,
  emissive:glass?'#43535b':'#000000',emissiveIntensity:.25});
}

function hepFiveSign(sourceId,g,nx,nz){
 const [text,width,height,y]=hepFiveSigns[sourceId],{min,max}=g.boundingBox;
 let map=null;
 if(typeof document!=='undefined'){
  const c=document.createElement('canvas');c.width=512;c.height=Math.round(512*height/width);
  const ctx=c.getContext('2d');ctx.fillStyle='#fff0d7';ctx.textAlign='center';ctx.textBaseline='middle';
  if(text==='HEP FIVE'){
   ctx.font='800 37px sans-serif';ctx.fillText('HEP',256,37);
   ctx.font='italic 800 94px serif';ctx.fillText('FIVE',256,124,482);
  }else{ctx.font='800 73px sans-serif';ctx.fillText(text,256,c.height/2,504);}
  map=new THREE.CanvasTexture(c);map.colorSpace=THREE.SRGBColorSpace;
 }
 const mesh=new THREE.Mesh(new THREE.PlaneGeometry(width,height),new THREE.MeshStandardMaterial({map,alphaTest:.4,visible:Boolean(map),emissive:'#a48360',emissiveMap:map,emissiveIntensity:.43}));
 mesh.name='hep-five-sign-'+text;
 mesh.position.set((min.x+max.x)/2+nx*.07,y,(min.z+max.z)/2+nz*.07);
 mesh.rotation.y=Math.atan2(nx,nz);
 mesh.userData={sourceId,observedText:text,placementEstimated:true,currentAppearanceVerified:false};
 return mesh;
}

// namba-public.js와 같은 양보 경로: 중첩 타이머 지연보다 scheduler를 우선해.
const later=()=>typeof globalThis.scheduler?.yield==='function'?globalThis.scheduler.yield():new Promise(resolve=>setTimeout(resolve,0));
function validateData(data,region=data?.metadata?.districtId){
 if(!Object.hasOwn(names,region)||data?.metadata?.districtId!==region||data.districts)throw Error('선택 구역의 단독 raw district 데이터가 필요합니다 (병합 불가)');
 if(!Array.isArray(data.bounds)||data.bounds.length!==4||!data.bounds.every(Number.isFinite)||data.bounds[0]>=data.bounds[2]||data.bounds[1]>=data.bounds[3])throw Error('구역 bounds 좌표가 유효하지 않습니다');
 for(const key of ['buildings','roadAreas','roads'])if(!Array.isArray(data[key]))throw Error('구역 자료 누락: '+key);
 if(!Array.isArray(data.terrain?.triangles)||!data.terrain.triangles.length)throw Error('원본 DEM 삼각형이 필요합니다');
 const rawBounds=data.metadata.geographicSelection?.bounds;
 if(rawBounds&&rawBounds.some((v,i)=>v!==data.bounds[i]))throw Error('구역 원본 bounds와 다릅니다 (offset 불가)');
 if(data.metadata.buildingCount!==undefined&&data.metadata.buildingCount!==data.buildings.length)throw Error('구역 원본 건물 수와 다릅니다');
 return region;
}
function waterRings(data){const points=data.water?.points??[];return points.length&&typeof points[0][0]==='number'?[points]:points;}
function boundedHeight(data,sample){
 const [x0,z0,x1,z1]=data.bounds,water=waterRings(data);
 return (x,z)=>{
  if(!Number.isFinite(x)||!Number.isFinite(z)||x<x0||z<z0||x>x1||z>z1)return null;
  // 원본 DEM은 수면 cutout이 없다. 허구 수면/교량 없이 원래 수역의 보행만 막아.
  if(water.some(r=>pointInPolygon(x,z,r)||edgeDistance(x,z,r)<.28))return null;
  return sample(x,z);
 };
}
function inRoadArea(x,z,road){return pointInPolygon(x,z,road.rings[0].map(p=>[p[0],p[2]]))&&!road.rings.slice(1).some(r=>pointInPolygon(x,z,r.map(p=>[p[0],p[2]])));}
function onRoad(data,x,z){
 return data.roadAreas.some(r=>inRoadArea(x,z,r))||data.roads.some(r=>r.points.slice(1).some((p,i)=>edgeDistance(x,z,[r.points[i],p])<r.width/2));
}
export function findDistrictSpawn(data,walkableHeight,destinations=[]){
 validateData(data);const [x0,z0,x1,z1]=data.bounds;
 const canStand=(x,z)=>Number.isFinite(x)&&Number.isFinite(z)&&x>=x0+.28&&z>=z0+.28&&x<=x1-.28&&z<=z1-.28&&Number.isFinite(walkableHeight(x,z))&&!data.buildings.some(b=>pointInPolygon(x,z,b.points)||edgeDistance(x,z,b.points)<.28);
 for(const d of destinations){const p=d.sourcePosition;if(Array.isArray(p)&&p.length===2&&onRoad(data,...p)&&canStand(...p))return [...p];}
 for(const road of data.roads)for(let i=1;i<road.points.length;i++){const a=road.points[i-1],b=road.points[i],p=[(a[0]+b[0])/2,(a[1]+b[1])/2];if(canStand(...p))return p;}
 for(const road of data.roadAreas){
  const g=surfaceGeometry(road.rings);if(!g)continue;const p=g.attributes.position;
  for(let i=0;i<p.count;i+=3){const x=(p.getX(i)+p.getX(i+1)+p.getX(i+2))/3,z=(p.getZ(i)+p.getZ(i+1)+p.getZ(i+2))/3;if(inRoadArea(x,z,road)&&canStand(x,z)){g.dispose();return [x,z];}}
  g.dispose();
 }
 throw Error('원본 도로에서 유효한 탐방 시작 위치(spawn)를 찾지 못했습니다');
}

// 동기 CPU 검사와 브라우저 양보 빌드가 같은 생성 경로를 사용해.
function* geometryWork(data,{region=validateData(data),materials={},nightUniform={value:0},officialAppearance=null}={}){
 validateData(data,region);
 const group=new THREE.Group();group.name='district-'+region;group.userData={region,rawBounds:[...data.bounds],coordinateTransform:'identity',fullAppearanceVerified:false};
 const walls=createFacadeMaterials(materials,nightUniform),roof=new THREE.MeshStandardMaterial({color:'#8a9391',roughness:.94}),ground=new THREE.MeshStandardMaterial({...materials.aerial_asphalt_01,color:'#979c93',roughness:.96});
 // Draped road areas share the DEM surface; bias draw depth without moving the walkable geometry.
 const road=applyBlenderRoadFinish(new THREE.MeshStandardMaterial({
  ...materials.aerial_asphalt_01,color:'#959991',roughness:.72,normalScale:new THREE.Vector2(.28,.28),
  polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-5,
 }),{shadeFill:nightUniform});
 const buckets=new Map(),batches=new Map(),hepMaterials=new Map(),walkableObjects=[],officialGeometryStats={buildings:0,surfaces:0,degenerateSurfaces:0,roadAreas:0,roadSurfaces:0,degenerateRoadSurfaces:0,roads:0,terrainTriangles:0,inventedFacades:0};
 const cellAt=(x,z)=>[Math.floor(x/256),Math.floor(z/256)];
 const skyAppearance=region==='umeda'?createUmedaSkyAppearance():null;if(skyAppearance)group.add(skyAppearance.group);
 const referenceDetails=region==='umeda'?createUmedaReferenceDetails(data):null;
 if(officialAppearance)group.add(officialAppearance.group);
 function flush(bucket){
  if(!bucket.count)return;const geometry=new THREE.BufferGeometry(),first=bucket.chunks[0];
  for(const [name,attribute]of Object.entries(first.attributes)){
   const array=new Float32Array(bucket.count*attribute.itemSize);let offset=0;
   for(const g of bucket.chunks){const a=g.attributes[name];if(!a||a.itemSize!==attribute.itemSize)throw Error('구역 배치 속성이 일치하지 않습니다');array.set(a.array,offset);offset+=a.array.length;}
   geometry.setAttribute(name,new THREE.BufferAttribute(array,attribute.itemSize));
  }
  geometry.userData.sourceRanges=bucket.ranges;geometry.computeBoundingBox();geometry.computeBoundingSphere();
  const batch=batches.get(bucket.key)??0;batches.set(bucket.key,batch+1);
   const mesh=new THREE.Mesh(geometry,bucket.material);mesh.name='district-'+bucket.key+'-'+batch;mesh.userData.spatialCell=bucket.cell;mesh.visible=bucket.key!=='hep-wheel-proxy';mesh.castShadow=mesh.visible&&bucket.key!=='terrain'&&bucket.key!=='roads';mesh.receiveShadow=true;group.add(mesh);
  if(bucket.key==='roads')walkableObjects.push(mesh);
  for(const g of bucket.chunks)g.dispose();bucket.chunks=[];bucket.ranges=[];bucket.count=0;
 }
 function append(geometry,key,material,source,cell){
  if(!geometry)return;
  const g=geometry.index?geometry.toNonIndexed():geometry;if(g!==geometry)geometry.dispose();
  if(!g.attributes.position.count){g.dispose();return;}
  if(!cell){g.computeBoundingBox();const box=g.boundingBox;cell=cellAt((box.min.x+box.max.x)/2,(box.min.z+box.max.z)/2);}
  const id=key+':'+cell.join(',');let bucket=buckets.get(id);if(!bucket){bucket={key,cell,material,chunks:[],ranges:[],count:0};buckets.set(id,bucket);}

  const ranges=Array.isArray(source)?source:source?[{...source,start:0,count:g.attributes.position.count}]:[];
  for(const range of ranges)bucket.ranges.push({...range,start:bucket.count+range.start});bucket.chunks.push(g);bucket.count+=g.attributes.position.count;
  if(bucket.count>=90000)flush(bucket);
 }
 let work=0;
 for(const b of data.buildings){
  // 건물 전체는 한 셀이 소유해. 경계 밖 지붕/벽도 자르거나 중복하지 않아.
  let x0=Infinity,z0=Infinity,x1=-Infinity,z1=-Infinity;for(const [x,z]of b.points){x0=Math.min(x0,x);z0=Math.min(z0,z);x1=Math.max(x1,x);z1=Math.max(z1,z);}const cell=cellAt((x0+x1)/2,(z0+z1)/2);
  for(const s of b.surfaces){
    const g=surfaceGeometry(s.rings);if(!g){officialGeometryStats.degenerateSurfaces++;continue;}officialGeometryStats.surfaces++;
    if(++work%512===0)yield;
     if(b.gmlId===hepFiveId&&referenceDetails?.proxyIds.has(s.sourceId)){
      append(g,'hep-wheel-proxy',roof,{buildingId:b.gmlId,sourceId:s.sourceId,kind:s.kind},cell);continue;
     }
     if(officialAppearance?.addSurface(b,s,g))continue;
     if(skyAppearance?.addSurface(b,s,g))continue;
     const reference=referenceDetails?.classify(b,s,g);
     if(reference){
      append(g,reference.key,reference.material,{buildingId:b.gmlId,sourceId:s.sourceId,kind:s.kind},cell);continue;
     }
    const hep=region==='umeda'&&b.gmlId===hepFiveId&&s.kind==='WallSurface'&&hepFiveWall(g);
    if(hep){
     const [kind,nx,nz]=hep,p=g.attributes.position,uv=g.attributes.uv;
     const width=kind==='glass'?1.45:kind==='panel'?2.5:4;
     const height=kind==='glass'?3.5:kind==='panel'?5.1:4.6;
     const u0=p.getX(0)*nz-p.getZ(0)*nx;
     for(let i=0;i<p.count;i++)uv.setXY(i,(p.getX(i)*nz-p.getZ(i)*nx-u0)/width,(p.getY(i)-5.59)/height);
     if(Object.hasOwn(hepFiveSigns,s.sourceId))group.add(hepFiveSign(s.sourceId,g,nx,nz));
     if(!hepMaterials.has(kind))hepMaterials.set(kind,hepFiveMaterial(kind));
     append(g,'hep-five-'+kind,hepMaterials.get(kind),{buildingId:b.gmlId,sourceId:s.sourceId,kind:s.kind},cell);
     continue;
    }
   if(s.kind==='RoofSurface')append(g,'roofs',roof,{buildingId:b.gmlId,sourceId:s.sourceId,kind:s.kind},cell);
   else{const i=buildingProfile(b).materialIndex;append(applyCityFacade(g,b,{finish:s.kind==='WallSurface'}),'walls-'+i,walls[i],{buildingId:b.gmlId,sourceId:s.sourceId,kind:s.kind},cell);}
  }
  officialGeometryStats.buildings++;
 }
 officialAppearance?.finish();skyAppearance?.finish();yield;
 // districts의 positions는 비어 있으므로 모든 원본 triangles에서 DEM을 만들어.
 for(let start=0;start<data.terrain.triangles.length;start+=8192){
  const count=Math.min(8192,data.terrain.triangles.length-start),positions=new Float32Array(count*9),uv=new Float32Array(count*6);let index=0;
  for(let i=start;i<start+count;i++){
   const t=data.terrain.triangles[i];if(!Array.isArray(t)||t.length!==3)throw Error('DEM 삼각형이 유효하지 않습니다');
   for(const p of t){if(p.length!==3||!p.every(Number.isFinite))throw Error('DEM 좌표가 유효하지 않습니다');positions.set(p,index*3);uv.set([p[0]/30,p[2]/30],index*2);index++;}
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(positions,3));g.setAttribute('uv',new THREE.BufferAttribute(uv,2));g.computeVertexNormals();
  // 8192개 원본 청크의 넓은 bbox 대신 실제 삼각형을 묶고 연속 원본 순번만 range로 합쳐.
  const cells=new Map();
  for(let i=0;i<count;i++){
   const j=i*9,cell=cellAt((positions[j]+positions[j+3]+positions[j+6])/3,(positions[j+2]+positions[j+5]+positions[j+8])/3),id=cell.join(',');
   let part=cells.get(id);if(!part){part={cell,triangles:[],ranges:[]};cells.set(id,part);}
   const last=part.ranges.at(-1);if(last&&last.triangleStart+last.triangleCount===start+i){last.triangleCount++;last.count+=3;}else part.ranges.push({triangleStart:start+i,triangleCount:1,start:part.triangles.length*3,count:3});part.triangles.push(i);
  }
  for(const part of cells.values()){
   const split=new THREE.BufferGeometry();for(const [name,a]of Object.entries(g.attributes)){const array=new Float32Array(part.triangles.length*3*a.itemSize);let offset=0;for(const i of part.triangles){const from=i*3*a.itemSize;array.set(a.array.subarray(from,from+3*a.itemSize),offset);offset+=3*a.itemSize;}split.setAttribute(name,new THREE.BufferAttribute(array,a.itemSize));}
   append(split,'terrain',ground,part.ranges,part.cell);
  }
  g.dispose();officialGeometryStats.terrainTriangles+=count;yield;
 }
 const terrainHeight=boundedHeight(data,createTerrainSampler(data.terrain.triangles));yield;
 for(const [roadAreaIndex,r]of data.roadAreas.entries()){
  // 완성된 원본 DEM-draped 면·내부 구멍을 그대로 사용하며 재평탄화하지 않아.
  if(!Array.isArray(r.terrainSurfaces)||!r.terrainSurfaces.length)throw Error('원본 도로 DEM 면이 없습니다: '+r.gmlId);
  for(const [surfaceIndex,rings]of r.terrainSurfaces.entries()){const g=surfaceGeometry(rings);if(g){append(g,'roads',road,{roadId:r.gmlId,surfaceId:r.surfaceId,roadAreaIndex,surfaceIndex});officialGeometryStats.roadSurfaces++;}else officialGeometryStats.degenerateRoadSurfaces++;if(++work%512===0)yield;}
  officialGeometryStats.roadAreas++;
 }
 for(const [roadIndex,r]of data.roads.entries()){append(roadRibbonGeometry(r.points,r.width,(x,z)=>{const y=terrainHeight(x,z);if(!Number.isFinite(y))throw Error('원본 도로가 DEM 밖에 있습니다');return y+.075;}),'roads',road,{roadIndex});officialGeometryStats.roads++;yield;}
 for(const b of buckets.values()){flush(b);yield;}
 referenceDetails?.finish(group);
 // 공용 sampler의 난바용 DEM +.075를 상쇄해 raw 도로/DEM의 실제 렌더 높이에서 접지해.
 const walkableHeight=boundedHeight(data,createWalkableHeight(walkableObjects,(x,z)=>{const y=terrainHeight(x,z);return y===null?null:y-.075;}));
 return {group,officialGeometryStats,terrainHeight,walkableHeight,walkableObjects,skyAppearance,officialAppearance,referenceDetails};
}
export function buildDistrictGeometry(data,options){const work=geometryWork(data,options);let step;do{step=work.next();}while(!step.done);return step.value;}

export async function loadDistrictOfficialAppearance({region,release,loader,failures,fetcher=globalThis.fetch}){
 if(region!=='umeda')return null;
 const bindings={version:1,buildings:{}},textures=new Map();
 for(const path of ['assets/namba-map/official-appearance/bindings.json','assets/namba-map/official-appearance-expansion/bindings.json']){
  try{
   const file=release.files.find(f=>f.path===path);if(!file)throw Error('공식 사진 대응표 manifest 누락');
   const response=await fetcher(path+'?v='+file.sha256);if(!response.ok)throw Error('공식 사진 대응표 HTTP '+response.status);
   const part=await response.json();if(part.version!==1||!part.buildings)throw Error('공식 사진 대응표 형식 오류');
   if(Object.keys(part.buildings).some(id=>Object.hasOwn(bindings.buildings,id)))throw Error('공식 사진 건물 중복');
   await Promise.all([...new Set(Object.values(part.buildings).map(b=>b.imagePath))].map(async path=>{
    try{const file=release.files.find(f=>f.path===path);if(!file)throw Error('공식 사진 manifest 누락');textures.set(path,await loader.loadAsync(path+'?v='+file.sha256));}catch(error){failures.push({path,error:String(error)});}
   }));
   Object.assign(bindings.buildings,part.buildings);
  }catch(error){failures.push({path,error:String(error)});}
 }
 return createOfficialAppearance({bindings,textures});
}

export async function loadDistrictStorefronts({region,data,release,loader,failures,fetcher=globalThis.fetch}){
 if(region!=='misenjima')return null;
 const path='assets/namba-map/mitejima-storefronts/definitions.json';
 try{
  const modulePath='assets/namba-map/mitejima-storefronts/index.mjs';
  if(!release.files.some(f=>f.path===modulePath))throw Error('점포 모듈 manifest 누락');
  const file=release.files.find(f=>f.path===path);if(!file)throw Error('점포 대응표 manifest 누락');
  const response=await fetcher(path+'?v='+file.sha256);if(!response.ok)throw Error('점포 대응표 HTTP '+response.status);
  const definitions=await response.json();if(definitions.version!==1||definitions.region!==region||!Array.isArray(definitions.stores)||JSON.stringify(definitions.origin)!==JSON.stringify(data.origin))throw Error('점포 구역·원점 대응 오류');
  const textures=new Map();await Promise.all([...new Set(definitions.stores.map(s=>s.texture))].map(async imagePath=>{
   try{const record=release.files.find(f=>f.path===imagePath);if(!record)throw Error('점포 사진 manifest 누락');textures.set(imagePath,await loader.loadAsync(imagePath+'?v='+record.sha256));}catch(error){failures.push({path:imagePath,error:String(error)});}
  }));
  const {createMitejimaStorefronts}=await import('./assets/namba-map/mitejima-storefronts/index.mjs');
  return createMitejimaStorefronts({buildings:data.buildings,definitions,textures});
 }catch(error){failures.push({path,error:String(error)});return null;}
}
export async function loadDistrictPostOffice({region,data,release,loader,failures,fetcher=globalThis.fetch}){
 if(region!=='misenjima')return null;
 const path='assets/namba-map/mitejima-post-office/definition.json';
 try{
  if(!release.files.some(f=>f.path==='assets/namba-map/mitejima-post-office/index.mjs'))throw Error('우체국 모듈 manifest 누락');
  const record=release.files.find(f=>f.path===path);if(!record)throw Error('우체국 대응표 manifest 누락');
  const response=await fetcher(path+'?v='+record.sha256);if(!response.ok)throw Error('우체국 대응표 HTTP '+response.status);
  const definition=await response.json();if(definition.version!==1||definition.region!==region||!Array.isArray(definition.photos)||JSON.stringify(definition.origin)!==JSON.stringify(data.origin))throw Error('우체국 구역·원점 대응 오류');
  const textures=new Map();await Promise.all(definition.photos.map(async photo=>{
   try{const file=release.files.find(f=>f.path===photo.path);if(!file)throw Error('우체국 사진 manifest 누락');textures.set(photo.path,await loader.loadAsync(photo.path+'?v='+file.sha256));}catch(error){failures.push({path:photo.path,error:String(error)});}
  }));
  const {createMitejimaPostOffice}=await import('./assets/namba-map/mitejima-post-office/index.mjs');
  return createMitejimaPostOffice({buildings:data.buildings,definition,textures});
 }catch(error){failures.push({path,error:String(error)});return null;}
}
export function disableProceduralFacadeForSources(group,sourceIds){
 const sources=new Set(sourceIds);if(!sources.size)return;
 group.traverse(object=>{
  const geometry=object.geometry,info=geometry?.attributes.facadeInfo;if(!info)return;
  for(const range of geometry.userData.sourceRanges??[])if(sources.has(range.sourceId)){
   for(let i=range.start;i<range.start+range.count;i++)info.setW(i,0);
   info.needsUpdate=true;
  }
 });
}
export async function loadDistrictPostOfficeSides({region,data,release,loader,failures,fetcher=globalThis.fetch}){
 if(region!=='misenjima')return null;
 const path='assets/namba-map/mitejima-post-office-sides/definition.json';
 try{
  if(!release.files.some(f=>f.path==='assets/namba-map/mitejima-post-office-sides/index.mjs'))throw Error('우체국 양측면 모듈 manifest 누락');
  const record=release.files.find(f=>f.path===path);if(!record)throw Error('우체국 양측면 대응표 manifest 누락');
  const response=await fetcher(path+'?v='+record.sha256);if(!response.ok)throw Error('우체국 양측면 대응표 HTTP '+response.status);
  const definition=await response.json();if(definition.version!==1||definition.region!==region||!Array.isArray(definition.photos)||JSON.stringify(definition.origin)!==JSON.stringify(data.origin))throw Error('우체국 양측면 구역·원점 대응 오류');
  const textures=new Map();await Promise.all(definition.photos.map(async photo=>{
   try{const file=release.files.find(f=>f.path===photo.path);if(!file)throw Error('우체국 양측면 사진 manifest 누락');textures.set(photo.path,await loader.loadAsync(photo.path+'?v='+file.sha256));}catch(error){failures.push({path:photo.path,error:String(error)});}
  }));
  const {createMitejimaPostOfficeSides}=await import('./assets/namba-map/mitejima-post-office-sides/index.mjs');
  return createMitejimaPostOfficeSides({buildings:data.buildings,definition,textures});
 }catch(error){failures.push({path,error:String(error)});return null;}
}
export async function loadDistrictResona({region,data,release,loader,failures,fetcher=globalThis.fetch}){
 if(region!=='misenjima')return null;
 const path='assets/namba-map/mitejima-resona/definition.json';
 try{
  if(!release.files.some(f=>f.path==='assets/namba-map/mitejima-resona/index.mjs'))throw Error('리소나 모듈 manifest 누락');
  const record=release.files.find(f=>f.path===path);if(!record)throw Error('리소나 대응표 manifest 누락');
  const response=await fetcher(path+'?v='+record.sha256);if(!response.ok)throw Error('리소나 대응표 HTTP '+response.status);
  const definition=await response.json();if(definition.version!==1||definition.region!==region||!Array.isArray(definition.photos)||JSON.stringify(definition.origin)!==JSON.stringify(data.origin))throw Error('리소나 구역·원점 대응 오류');
  const textures=new Map();await Promise.all(definition.photos.map(async photo=>{
   try{const file=release.files.find(f=>f.path===photo.path);if(!file)throw Error('리소나 사진 manifest 누락');textures.set(photo.path,await loader.loadAsync(photo.path+'?v='+file.sha256));}catch(error){failures.push({path:photo.path,error:String(error)});}
  }));
  const {createMitejimaResona}=await import('./assets/namba-map/mitejima-resona/index.mjs');
  return createMitejimaResona({buildings:data.buildings,definition,textures});
 }catch(error){failures.push({path,error:String(error)});return null;}
}
export async function loadDistrictResonaFascia({region,data,release,loader,failures,fetcher=globalThis.fetch}){
 if(region!=='misenjima')return null;
 const path='assets/namba-map/mitejima-resona-fascia/definition.json';
 try{
  if(!release.files.some(f=>f.path==='assets/namba-map/mitejima-resona-fascia/index.mjs'))throw Error('리소나 상호 모듈 manifest 누락');
  const record=release.files.find(f=>f.path===path);if(!record)throw Error('리소나 상호 대응표 manifest 누락');
  const response=await fetcher(path+'?v='+record.sha256);if(!response.ok)throw Error('리소나 상호 대응표 HTTP '+response.status);
  const definition=await response.json();if(definition.version!==1||definition.region!==region||!Array.isArray(definition.photos)||JSON.stringify(definition.origin)!==JSON.stringify(data.origin))throw Error('리소나 상호 구역·원점 대응 오류');
  const textures=new Map();await Promise.all(definition.photos.map(async photo=>{
   try{const file=release.files.find(f=>f.path===photo.path);if(!file)throw Error('리소나 상호 사진 manifest 누락');textures.set(photo.path,await loader.loadAsync(photo.path+'?v='+file.sha256));}catch(error){failures.push({path:photo.path,error:String(error)});}
  }));
  const {createMitejimaResonaFascia}=await import('./assets/namba-map/mitejima-resona-fascia/index.mjs');
  return createMitejimaResonaFascia({buildings:data.buildings,definition,textures});
 }catch(error){failures.push({path,error:String(error)});return null;}
}
export async function loadDistrictHankyuExterior({region,data,release,loader,failures,fetcher=globalThis.fetch}){
 if(region!=='umeda')return null;
 const prefix='assets/namba-map/umeda-hankyu-exterior/',path=prefix+'exterior.json';
 try{
  if(!['factory.mjs','binding.mjs','exterior.json'].every(p=>release.files.some(f=>f.path===prefix+p)))throw Error('한큐 외부입면 모듈 manifest 누락');
  const record=release.files.find(f=>f.path===path),response=await fetcher(path+'?v='+record.sha256);if(!response.ok)throw Error('한큐 외부입면 대응표 HTTP '+response.status);
  const definition=await response.json();if(definition.schema!=='umeda-hankyu-exterior-v1'||!Array.isArray(definition.panels))throw Error('한큐 외부입면 대응표 오류');
  const textures={};await Promise.all(definition.panels.map(async p=>{const file=release.files.find(f=>f.path===prefix+p.file);if(!file)throw Error('한큐 사진 manifest 누락');textures[p.name]=await loader.loadAsync(file.path+'?v='+file.sha256);}));
  const {createUmedaHankyuExterior}=await import('./assets/namba-map/umeda-hankyu-exterior/factory.mjs');
  const sourceBuilding=data.buildings.find(b=>b.gmlId===definition.buildingId),sourceSurface=sourceBuilding?.surfaces.find(s=>s.sourceId===definition.registration.signWall.sourceId);
  const g=createUmedaHankyuExterior({definition,textures,sourceBuilding,sourceSurface}).group;
  if(!g.userData.fallback){
   const lowerY=Math.max(...g.children.filter(o=>o.name.startsWith('ground-pier-')).map(o=>o.position.y+o.geometry.parameters.height/2));
   const normal=g.userData.worldPlacement.normal,geometry=surfaceGeometry(sourceSurface.rings.map(r=>r.map(([x,y,z])=>[x,Math.max(y,lowerY),z])));g.updateMatrixWorld(true);
   geometry.translate(normal[0]*.02,normal[1]*.02,normal[2]*.02).applyMatrix4(g.matrixWorld.clone().invert());
   const finish=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({color:0xb8b5a5,roughness:.88}));finish.name='hankyu-source-wall-finish';
   finish.userData={sourceSurfaceId:sourceSurface.sourceId,finishColorEstimated:true,referencePhotoSHA256:definition.photo.sha256,sourceGeometryModified:false};g.add(finish);
  }
  g.userData.obstacles=g.children.filter(o=>o.name.startsWith('ground-pier-')).map(o=>{
   o.geometry.computeBoundingBox();const {min,max}=o.geometry.boundingBox;
   const polygon=[[min.x,min.z],[max.x,min.z],[max.x,max.z],[min.x,max.z]].map(([x,z])=>{const p=o.localToWorld(new THREE.Vector3(x,0,z));return [p.x,p.z];});
   return {role:'portal-pier',solidForPlayer:true,polygon,minY:o.localToWorld(new THREE.Vector3(0,min.y,0)).y};
  });
  return g;
 }catch(error){failures.push({path,error:String(error)});return null;}
}
export async function loadDistrictSkyFacade({region,data,release,failures,fetcher=globalThis.fetch,textureLoader}){
 if(region!=='umeda')return null;
 const prefix='assets/namba-map/umeda-sky-facade/',path=prefix+'local-authorization.json';
 try{
  if(!['facade.mjs','binding.mjs','facade.json','buffers.json','east-observed.png','local-authorization.json'].every(p=>release.files.some(f=>f.path===prefix+p)))throw Error('스카이빌딩 모듈 manifest 누락');
  const record=release.files.find(f=>f.path===path),response=await fetcher(path+'?v='+record.sha256);if(!response.ok)throw Error('스카이빌딩 로컬 적용기록 HTTP '+response.status);
  const localUseReceipt=await response.json(),building=data.buildings.find(b=>b.gmlId===localUseReceipt.buildingId);
  const {createUmedaSkyFacade}=await import('./assets/namba-map/umeda-sky-facade/facade.mjs');
  return await createUmedaSkyFacade({building,localUseReceipt,fetcher,textureLoader});
 }catch(error){failures.push({path,error:String(error)});return null;}
}
export async function loadDistrictHankyuGroundFrontage({region,data,release,loader,failures,fetcher=globalThis.fetch}){
 if(region!=='umeda')return null;
 const prefix='assets/namba-map/umeda-hankyu-ground-frontage/',path=prefix+'frontage.json';
 try{
  if(!['factory.mjs','binding.mjs','frontage.json'].every(p=>release.files.some(f=>f.path===prefix+p)))throw Error('한큐 지상부 모듈 manifest 누락');
  const record=release.files.find(f=>f.path===path),response=await fetcher(path+'?v='+record.sha256);if(!response.ok)throw Error('한큐 지상부 대응표 HTTP '+response.status);
  const definition=await response.json();if(definition.schema!=='umeda-hankyu-ground-frontage-v1'||!Array.isArray(definition.panels))throw Error('한큐 지상부 대응표 오류');
  const textures={};await Promise.all(definition.panels.map(async p=>{const file=release.files.find(f=>f.path===prefix+p.file);if(!file)throw Error('한큐 지상부 사진 manifest 누락');textures[p.name]=await loader.loadAsync(file.path+'?v='+file.sha256);}));
  const {createUmedaHankyuGroundFrontage}=await import('./assets/namba-map/umeda-hankyu-ground-frontage/factory.mjs');
  const sourceBuilding=data.buildings.find(b=>b.gmlId===definition.buildingId),sourceSurface=sourceBuilding?.surfaces.find(s=>s.sourceId===definition.registration.signWall.sourceId);
  return (await createUmedaHankyuGroundFrontage({definition,textures,sourceBuilding,sourceSurface})).group;
 }catch(error){failures.push({path,error:String(error)});return null;}
}
export async function loadDistrictDonkiFrontage({region,data,release,loader,failures,fetcher=globalThis.fetch}){
 if(region!=='namba')return null;
 const prefix='assets/namba-map/namba-donki-wheel-frontage/',path=prefix+'frontage.json';
 try{
  if(!['index.mjs','frontage.json','ebisu-tower-2023-wall.png'].every(p=>release.files.some(f=>f.path===prefix+p)))throw Error('도톤보리 돈키 모듈 manifest 누락');
  const record=release.files.find(f=>f.path===path),response=await fetcher(path+'?v='+record.sha256);if(!response.ok)throw Error('도톤보리 돈키 대응표 HTTP '+response.status);
  const definition=await response.json();if(definition.version!==1||definition.region!=='namba')throw Error('도톤보리 돈키 대응표 오류');
  const textures={},file=release.files.find(f=>f.path===prefix+definition.photo.path);if(!file)throw Error('도톤보리 돈키 사진 manifest 누락');
  try{textures[definition.photo.path]=await loader.loadAsync(file.path+'?v='+file.sha256);}catch(error){failures.push({path:file.path,error:String(error)});}
  const {createNambaDonkiWheelFrontage}=await import('./assets/namba-map/namba-donki-wheel-frontage/index.mjs');
  return createNambaDonkiWheelFrontage({buildings:data.buildings,definition,textures});
 }catch(error){failures.push({path,error:String(error)});return null;}
}
export function connectDistrictStationGround({group,station,walkableHeight}){
 if(!station)return walkableHeight;
 const points=station.userData.integration.requiredGroundCutout.points;
 const height=createStairSupportHeight(walkableHeight,{points,stairSupports:station.userData.collision.stairSupports});
 const bounds=[Math.min(...points.map(p=>p[0])),Math.min(...points.map(p=>p[1])),Math.max(...points.map(p=>p[0])),Math.max(...points.map(p=>p[1]))],replacements=[],identity=new THREE.Matrix4();
 group.updateMatrixWorld(true);
 group.traverse(mesh=>{
  if(!mesh.isMesh||!/^district-(terrain|roads)-/.test(mesh.name))return;
  const box=mesh.geometry.boundingBox??new THREE.Box3().setFromBufferAttribute(mesh.geometry.attributes.position);
  if(box.max.x<bounds[0]||box.min.x>bounds[2]||box.max.z<bounds[1]||box.min.z>bounds[3])return;
  if(!mesh.matrixWorld.equals(identity))throw Error('출입구 파생 지면은 원본 월드 좌표여야 해');
  replacements.push([mesh,cutGroundGeometry(mesh.geometry,points)]);
 });
 if(!replacements.length)throw Error('출입구와 겹치는 생산 지면이 없어');
 for(const [mesh,geometry]of replacements)mesh.geometry=geometry;
 station.userData.integration.groundCutoutConnected=true;
 station.userData.integration.stairSupportConnected=true;
 station.userData.integration.derivedGroundMeshes=replacements.map(([mesh])=>({name:mesh.name,uuid:mesh.uuid}));
 return height;
}
export async function loadDistrictStation({region,data,release,sampleGroundHeight,failures}){
 if(region!=='misenjima')return null;
 const path='assets/namba-map/mitejima-station/station.mjs';
 try{
  if(data.origin?.lat!==34.669067||data.origin?.lon!==135.5013)throw Error('역 출입구 원점 불일치');
  if(![path,'assets/namba-map/mitejima-station/placement.mjs'].every(path=>release.files.some(f=>f.path===path)))throw Error('역 출입구 모듈 manifest 누락');
  const {createMitejimaStation}=await import('./assets/namba-map/mitejima-station/station.mjs');
  return createMitejimaStation({sampleGroundHeight});
 }catch(error){failures.push({path,error:String(error)});return null;}
}
export async function loadDistrictStationExit1({region,data,release,sampleGroundHeight,failures}){
 if(region!=='misenjima')return null;
 const path='assets/namba-map/mitejima-station/station.mjs';
 try{
  if(data.origin?.lat!==34.669067||data.origin?.lon!==135.5013)throw Error('1호 출입구 원점 불일치');
  if(![path,'assets/namba-map/mitejima-station/placement.mjs','assets/namba-map/mitejima-station-exit1/placement.mjs'].every(path=>release.files.some(f=>f.path===path)))throw Error('1호 출입구 모듈 manifest 누락');
  const {createMitejimaStationExit1}=await import('./assets/namba-map/mitejima-station/station.mjs');
  return createMitejimaStationExit1({sampleGroundHeight});
 }catch(error){failures.push({path,error:String(error)});return null;}
}
export async function loadDistrictStoreSignage({region,data,release,sampleGroundHeight,failures,excludeOsmIds,excludeSurfaceIds,excludeBuildingIds,excludeStorefrontBuildingIds}){
 const dir={misenjima:'mitejima-store-signage',umeda:'umeda-store-signage',namba:'namba-store-signage'}[region];
 if(!dir)return null;
 const path='assets/namba-map/mitejima-store-signage/index.mjs';
 try{
  if(data.origin?.lat!==34.669067||data.origin?.lon!==135.5013)throw Error('점포 간판 원점 불일치');
  if(![path,`assets/namba-map/${dir}/definition.mjs`].every(p=>release.files.some(f=>f.path===p)))throw Error('점포 간판 모듈 manifest 누락');
  const [{signage}]=await Promise.all([import(`./assets/namba-map/${dir}/definition.mjs`)]);
  if(signage.region!==region)throw Error('점포 간판 정의 지역 불일치');
  const {createMitejimaStoreSignage}=await import('./assets/namba-map/mitejima-store-signage/index.mjs');
    return createMitejimaStoreSignage({signage,sampleGroundHeight,excludeOsmIds,buildings:data.buildings,excludeSurfaceIds,excludeBuildingIds,excludeStorefrontBuildingIds});
 }catch(error){failures.push({path,error:String(error)});return null;}
}
export async function loadDistrictStreetFurniture({region,data,release,sampleGroundHeight,getListenerPosition,getNight,failures}){
 if(!['misenjima','namba','umeda'].includes(region))return null;
 const path='assets/namba-map/street-furniture/index.mjs';
 try{
  if(data.origin?.lat!==34.669067||data.origin?.lon!==135.5013)throw Error('도가구 원점 불일치');
  const regionPath=`assets/namba-map/street-furniture/${region}.mjs`;
  if(![path,regionPath].every(p=>release.files.some(f=>f.path===p)))throw Error('도가구 모듈 manifest 누락');
  const {furniture}=await import(`./${regionPath}`);
  if(furniture.region!==region)throw Error('도가구 정의 지역 불일치');
  const {createStreetFurniture}=await import('./assets/namba-map/street-furniture/index.mjs');
  return createStreetFurniture({furniture,roadAreas:data.roadAreas,sampleGroundHeight,getListenerPosition,getNight});
 }catch(error){failures.push({path,error:String(error)});return null;}
}
export async function loadDistrictStationLining({station,release,failures}){
 if(!station?.userData.integration.groundCutoutConnected)return null;
 const path='assets/namba-map/mitejima-station-stair-lining/index.mjs';
 try{
  if(![path,'assets/namba-map/mitejima-station-stair-lining/definition.mjs'].every(p=>release.files.some(f=>f.path===p)))throw Error('계단 측벽 모듈 manifest 누락');
  const {createMitejimaStationStairLining}=await import('./assets/namba-map/mitejima-station-stair-lining/index.mjs');
  return createMitejimaStationStairLining({station});
 }catch(error){failures.push({path,error:String(error)});return null;}
}
export function stationObstacles(station,{includeBarriers=true}={}){
 if(!station)return [];
 return [...station.userData.collision.obstacles,...(includeBarriers?station.userData.collision.barriers:[])].map(o=>({points:o.points,position:new THREE.Vector3(o.points.reduce((s,p)=>s+p[0],0)/o.points.length,o.minY+.25,o.points.reduce((s,p)=>s+p[1],0)/o.points.length)}));
}
export function storefrontObstacles(group){
 const obstacles=[];if(!group)return obstacles;group.updateMatrixWorld(true);
 for(const o of group.userData.columns??group.userData.obstacles?.filter(o=>o.role==='portal-pier')??[]){if(o.solidForPlayer&&o.polygon?.length===4)obstacles.push({points:o.polygon,position:new THREE.Vector3(o.polygon.reduce((s,p)=>s+p[0],0)/4,o.minY+.25,o.polygon.reduce((s,p)=>s+p[1],0)/4)});}
 group.traverse(object=>{if(!object.isMesh||!/-column-\d+$/.test(object.name))return;const box=new THREE.Box3().setFromObject(object);obstacles.push({points:[[box.min.x,box.min.z],[box.max.x,box.min.z],[box.max.x,box.max.z],[box.min.x,box.max.z]],position:new THREE.Vector3((box.min.x+box.max.x)/2,box.min.y+.25,(box.min.z+box.max.z)/2)});});
 return obstacles;
}

export async function startDistrict({region,data,release}){
 const get=id=>document.getElementById(id),status=get('status');
  let renderer,camera,night=false;
 const fail=error=>{if(renderer)renderer.setAnimationLoop(null);const banner=get('error');banner.hidden=false;banner.textContent=(names[region]?.ko??'독립 구역')+' 장면을 읽지 못했습니다.\n'+String(error?.stack??error);};
 try{
  validateData(data,region);window.__rayidxDone=false;status.hidden=false;
  const statusText=status.querySelector('.loader-text');if(statusText)statusText.firstChild.textContent=names[region].ko+' 원본 장면을 구성하고 있습니다';
  const path='assets/namba-map/districts/'+region+'/registry-entry.json',record=release?.files?.find(f=>f.path===path);
  if(!record||!/^[0-9a-f]{64}$/.test(record.sha256))throw Error('선택 구역 레지스트리가 release manifest에 없습니다: '+path);
  const response=await fetch(path+'?v='+record.sha256);if(!response.ok)throw Error('구역 출발지 자료 로딩 실패: '+path);
  const registry=await response.json();if(registry.id!==region)throw Error('선택 구역과 레지스트리가 다릅니다');
   const [{OrbitControls},{createExplorationMode},{Sky}]=await Promise.all([import('./assets/vendor/three/examples/jsm/controls/OrbitControls.js'),import('./namba-exploration-mode.mjs'),import('./assets/vendor/three/examples/jsm/objects/Sky.js')]);
  const loader=new THREE.TextureLoader(),materials={};
  await Promise.all(['plastered_wall','rectangular_facade_tiles','concrete_tile_facade','aerial_asphalt_01'].map(async name=>{
   const values=await Promise.all(['color','normal','roughness'].map(async kind=>{const p='assets/namba-map/materials/'+name+'-'+kind+'.jpg',file=release.files.find(f=>f.path===p);if(!file)throw Error('구역 재질 manifest 누락: '+p);const t=await loader.loadAsync(p+'?v='+file.sha256);if(kind==='color')t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;return t;}));materials[name]={map:values[0],normalMap:values[1],roughnessMap:values[2]};
  }));
  const appearanceFailures=[];
  const officialAppearance=await loadDistrictOfficialAppearance({region,release,loader,failures:appearanceFailures});
  const cityNight={value:0},work=geometryWork(data,{region,materials,nightUniform:cityNight,officialAppearance});let step;
  do{step=work.next();if(!step.done)await later();}while(!step.done);
   const built=step.value,{group,terrainHeight,walkableHeight:baseWalkableHeight,walkableObjects,officialGeometryStats}=built,scene=new THREE.Scene();scene.add(group);let walkableHeight=baseWalkableHeight;
  const storefronts=await loadDistrictStorefronts({region,data,release,loader,failures:appearanceFailures});if(storefronts)scene.add(storefronts);
  const postOffice=await loadDistrictPostOffice({region,data,release,loader,failures:appearanceFailures});if(postOffice)scene.add(postOffice);
  const postOfficeSides=await loadDistrictPostOfficeSides({region,data,release,loader,failures:appearanceFailures});if(postOfficeSides)scene.add(postOfficeSides);
  // 사진 마스크의 가림 영역 뒤에 가상의 점포와 야간 창이 다시 나타나지 않게 해.
  disableProceduralFacadeForSources(group,postOfficeSides?.userData.appliedSourceIds??[]);
  const resona=await loadDistrictResona({region,data,release,loader,failures:appearanceFailures});if(resona)scene.add(resona);
  const resonaFascia=await loadDistrictResonaFascia({region,data,release,loader,failures:appearanceFailures});if(resonaFascia)scene.add(resonaFascia);
  if(resonaFascia?.userData.applied)disableProceduralFacadeForSources(group,[resonaFascia.userData.sourceId]);
  const station=await loadDistrictStation({region,data,release,sampleGroundHeight:walkableHeight,failures:appearanceFailures});if(station)scene.add(station);
  try{walkableHeight=connectDistrictStationGround({group,station,walkableHeight});}catch(error){appearanceFailures.push({path:'namba-station-ground-cutout.mjs',error:String(error)});}
  const stationLining=await loadDistrictStationLining({station,release,failures:appearanceFailures});if(stationLining?.userData.applied)scene.add(stationLining);
  const stationExit1=await loadDistrictStationExit1({region,data,release,sampleGroundHeight:walkableHeight,failures:appearanceFailures});if(stationExit1)scene.add(stationExit1);
  try{walkableHeight=connectDistrictStationGround({group,station:stationExit1,walkableHeight});}catch(error){appearanceFailures.push({path:'namba-station-ground-cutout.mjs',error:`1호 출구: ${error}`});}
   const streetFurniture=await loadDistrictStreetFurniture({region,data,release,sampleGroundHeight:walkableHeight,getListenerPosition:()=>camera?.position,getNight:()=>night,failures:appearanceFailures});
  if(streetFurniture?.userData.applied){scene.add(streetFurniture);streetFurniture.userData.productionConnected=true;}
  try{const livedIn=createGenericLivedInDetails(data);livedIn.name='generic-livedin-details-'+region;scene.add(livedIn);livedIn.userData.runtimeIntegrated=true;}catch(error){appearanceFailures.push({path:'namba-city-skin.mjs:livedin',error:String(error)});}
  const hankyuExterior=await loadDistrictHankyuExterior({region,data,release,loader,failures:appearanceFailures});if(hankyuExterior&&!hankyuExterior.userData.fallback){scene.add(hankyuExterior);hankyuExterior.userData.runtimeIntegrated=true;disableProceduralFacadeForSources(group,[hankyuExterior.userData.sourceSurfaceId]);}
  const hankyuGroundFrontage=await loadDistrictHankyuGroundFrontage({region,data,release,loader,failures:appearanceFailures});if(hankyuGroundFrontage&&!hankyuGroundFrontage.userData.fallback){scene.add(hankyuGroundFrontage);hankyuGroundFrontage.userData.runtimeIntegrated=true;disableProceduralFacadeForSources(group,[hankyuGroundFrontage.userData.sourceSurfaceId]);}
  const skyFacade=await loadDistrictSkyFacade({region,data,release,failures:appearanceFailures});if(skyFacade?.group.children.length){scene.add(skyFacade.group);skyFacade.group.userData.runtimeIntegrated=true;disableProceduralFacadeForSources(group,skyFacade.appliedSurfaceIds);}
  const skyTowerFaces=await loadDistrictUmedaSkyTowerFaces({region,data,release,loader,failures:appearanceFailures});if(skyTowerFaces?.children.length){scene.add(skyTowerFaces);skyTowerFaces.userData.runtimeIntegrated=true;disableProceduralFacadeForSources(group,skyTowerFaces.userData.appliedSourceIds);}
  const donkiFrontage=await loadDistrictDonkiFrontage({region,data,release,loader,failures:appearanceFailures});if(donkiFrontage&&!donkiFrontage.userData.fallback){scene.add(donkiFrontage);donkiFrontage.userData.runtimeIntegrated=true;disableProceduralFacadeForSources(group,donkiFrontage.userData.appliedSourceIds);}
    const maruhachiFrontage=await loadDistrictMaruhachiFrontage({region,data,release,loader,failures:appearanceFailures});if(maruhachiFrontage?.children.length){scene.add(maruhachiFrontage);maruhachiFrontage.userData.runtimeIntegrated=true;disableProceduralFacadeForSources(group,maruhachiFrontage.userData.appliedSourceIds);}
    const protectedShopSurfaces=new Set([
      ...(postOfficeSides?.userData.appliedSourceIds??[]),...(resonaFascia?.userData.applied?[resonaFascia.userData.sourceId]:[]),
      ...(maruhachiFrontage?.userData.appliedSourceIds??[]),...(donkiFrontage?.userData.appliedSourceIds??[]),
    ]);
    const photoBuildingIds=Object.entries(officialAppearance?.stats.byBuilding??{})
      .filter(([,value])=>value.consumedSurfaces>0).map(([id])=>id);
    const storeSignage=await loadDistrictStoreSignage({region,data,release,sampleGroundHeight:walkableHeight,failures:appearanceFailures,
      excludeSurfaceIds:protectedShopSurfaces,excludeBuildingIds:new Set(region==='umeda'?umedaDedicatedExteriors:[]),
      excludeStorefrontBuildingIds:new Set(photoBuildingIds)});
    if(storeSignage?.userData.applied){scene.add(storeSignage);storeSignage.userData.productionConnected=true;}
   const frontages=region==='umeda'?await createUmedaStreetFrontages(data,walkableHeight,{
    excludedBuildingIds:[
     ...photoBuildingIds,
     ...(storeSignage?.children??[]).map(mesh=>mesh.userData.buildingGmlId).filter(Boolean),
     ],surfaceMaterials:materials,namedOnly:true,
   }):null;
    if(frontages)scene.add(frontages);
    const authoredShops=storeSignage?.children.filter(o=>o.userData.authoredBlender)??[];
    const blenderFacades=createBlenderFacades(data.buildings,{
     excludeBeltSurfaceIds:authoredShops.map(o=>o.userData.wallId),
     excludeBuildingIds:[
      ...(region==='umeda'?umedaDedicatedExteriors:[]),
      ...photoBuildingIds,
     ],
     excludeSurfaceIds:[
      ...(postOfficeSides?.userData.appliedSourceIds??[]),
      ...(resonaFascia?.userData.applied?[resonaFascia.userData.sourceId]:[]),
      ...(maruhachiFrontage?.userData.appliedSourceIds??[]),
     ],
    });
    scene.add(blenderFacades);
   const [x0,z0,x1,z1]=data.bounds,cx=(x0+x1)/2,cz=(z0+z1)/2,span=Math.max(x1-x0,z1-z0);
   camera=new THREE.PerspectiveCamera(52,innerWidth/innerHeight,.1,span*6);
   renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.setSize(innerWidth,innerHeight,false);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;document.body.prepend(renderer.domElement);
   const letterRay=new THREE.Raycaster(),letterDirection=new THREE.Vector3();
    const signDisplay=frontages?new SignDisplay({
     signDefinitions:frontages.userData.labels.filter(label=>!label.fictional).map(label=>({...label,gmlId:label.id})),
    camera,container:get('labels'),maxVisible:40,maxDistance:42,
    isOccluded:(sign,eye,distance)=>{
     letterDirection.fromArray(sign.point).sub(camera.position).normalize();
     letterRay.set(camera.position,letterDirection);
     letterRay.near=camera.near;letterRay.far=Math.max(0,distance-.045);
     return opaqueRayBlocked(scene.children,letterRay);
    },
   }):null;
  const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.dampingFactor=.08;controls.minDistance=1;controls.maxDistance=span*3;controls.maxTargetRadius=Infinity;controls.maxPolarAngle=Math.PI*.49;controls.target.set(cx,0,cz);
   const mapSky=createMapSky(scene,renderer,new Sky(),new THREE.Vector3(cx,0,cz));
  const collisionObjects=[...authoredShops];
  if(storefronts)collisionObjects.push(storefronts);
  if(postOffice)collisionObjects.push(postOffice);
  if(postOfficeSides)collisionObjects.push(postOfficeSides);
  if(resona)collisionObjects.push(resona);
  if(resonaFascia)collisionObjects.push(resonaFascia);
  if(station)collisionObjects.push(station);
  if(stationLining?.userData.applied)collisionObjects.push(stationLining);
  if(hankyuExterior&&!hankyuExterior.userData.fallback)collisionObjects.push(hankyuExterior);
  if(hankyuGroundFrontage&&!hankyuGroundFrontage.userData.fallback)collisionObjects.push(hankyuGroundFrontage);
  if(skyFacade?.group.children.length)collisionObjects.push(...skyFacade.cameraProbeMeshes);
  if(skyTowerFaces?.children.length)collisionObjects.push(skyTowerFaces);
  for(let i=0;i<data.buildings.length;i+=128){collisionObjects.push(...createExplorerCollisionObjects({...data,buildings:data.buildings.slice(i,i+128)}));await later();}
  await indexStaticSceneAsync([...scene.children,...collisionObjects],{yieldTask:later});window.__rayidxDone=true;
  const spawn=findDistrictSpawn(data,walkableHeight,registry.destinations),controllerData={...data,landmarks:{...data.landmarks,ebisu:{position:spawn}},water:{...data.water,points:waterRings(data)[0]??[]}};
  // 호환 키 ebisu는 controller의 시작점 인수일 뿐이며 raw 지도/좌표에는 쓰지 않아.
   let exploration,lang='ko',view='walk',selected=null,lastTap=null,down=null,previousFrame=0;
  const destinations=(registry.destinations??[]).filter(d=>Array.isArray(d.sourcePosition)&&d.sourcePosition.length===2&&d.sourcePosition.every(Number.isFinite));
  const marker=new THREE.Mesh(new THREE.RingGeometry(.8,1.15,24),new THREE.MeshBasicMaterial({color:'#ffcf78',side:THREE.DoubleSide,depthTest:false,depthWrite:false}));marker.rotation.x=-Math.PI/2;marker.visible=false;scene.add(marker);
  const views={overview:{p:[cx,span*.65,cz+span*.6],t:[cx,0,cz]},top:{p:[cx,span*1.2,cz+.01],t:[cx,0,cz]}};
  // 난바와 같은 로컬 전용 트랙을 독립 구역에서도 이어 재생한다(음원 공개 패키지 미포함 정책은 그대로).
  const localMusic=['localhost','127.0.0.1','[::1]'].includes(location.hostname),musicAudio=new Audio();
  musicAudio.loop=true;musicAudio.preload='none';if(localMusic)musicAudio.src='assets/namba-map/music/stay-with-me.mp3';
  let musicReady=null;
  const music=createMapMusic({audio:musicAudio,button:get('musicBtn'),volume:get('musicVolume'),getLang:()=>lang,gestureAutoplay:localMusic,
   prepare:localMusic?()=>musicReady??=fetch(musicAudio.src).then(r=>{if(!r.ok)throw Error('음원 로딩 실패');return r.blob();}).then(blob=>{musicAudio.src=URL.createObjectURL(blob);}).catch(error=>{musicReady=null;throw error;}):null});
  if(!localMusic)get('musicBtn').disabled=true;
  try{const savedVolume=localStorage.getItem('namba-music-volume');if(savedVolume!==null&&Number.isFinite(Number(savedVolume)))musicAudio.volume=Math.max(0,Math.min(1,Number(savedVolume)));}catch{/* 저장소 차단도 허용 */}
  get('musicVolume').addEventListener('input',()=>{try{localStorage.setItem('namba-music-volume',String(musicAudio.volume));}catch{/* 저장소 차단도 허용 */}});
  function syncText(){
   const ja=lang==='ja',name=names[region][lang];document.documentElement.lang=lang;document.title=name+' · '+(ja?'街歩き':'거리 탐방');get('heading').textContent=document.title;get('subheading').textContent=ja?'独立した原座標の地区':'원본 좌표의 독립 구역';get('stats').textContent=(ja?'公式建物 ':'공식 건물 ')+data.buildings.length+(ja?'棟':'동');
   get('timeBtn').textContent=night?(ja?'昼へ':'낮으로'):(ja?'夜へ':'야간 조명');get('langBtn').textContent=ja?'한국어':'日本語';get('caption').textContent=view==='walk'?(ja?'WASD・矢印キー移動 / Shiftで走る / ドラッグで視点':'WASD / 방향키 이동 · Shift 달리기 · 드래그 시선'):(ja?'原座標の地図':'원본 좌표 지도');
   get('travelTitle').textContent=ja?'地図で移動':'지도에서 이동';get('travelHint').textContent=ja?'道を選んで移動。道をダブルタップするとすぐ移動します。':'도로를 선택한 뒤 이동하세요. 지도의 도로를 두 번 누르면 바로 이동합니다.';get('travelPlaceLabel').textContent=ja?'出発地 ':'출발지 ';get('travelConfirm').textContent=ja?'ここへ移動':'이 위치로 이동';get('travelCancel').textContent=ja?'戻る':'돌아가기';
   const select=get('travelPlace'),value=select.value;select.replaceChildren();const option=document.createElement('option');option.value='';option.textContent=ja?'原資料の出発地を選択':'원본 출발지 선택';select.append(option);for(const d of destinations){const o=document.createElement('option');o.value=d.id;o.textContent=d[lang]??d.id;select.append(o);}select.value=value;select.setAttribute('aria-label',ja?'地区内の出発地':'선택 구역 내 출발지');
   get('travelStatus').textContent=selected?(ja?'この位置へ移動できます。':'선택한 위치로 이동할 수 있습니다.'):'';
   get('sourceNote').textContent=ja?'PLATEAU建物・道路・DEM / OSM。個別外観の詳細制作は未完了。':'PLATEAU 건물·도로·DEM / OSM 원본 구역 · 개별 외관 상세 제작은 미완료입니다.';get('sourceToggle').textContent=ja?'出典と利用条件':'출처·이용 조건';get('sourceHeading').textContent=ja?'独立地区の資料':'독립 구역 자료';get('sourceDescription').textContent=ja?'原座標・全建物・DEM・道路面を保持。他地区との接続や仮設駅施設はありません。一般外壁は手続き的表現で、現在の全店舗外観を再現していません。水面と河川のcutoutは原資料未供給です。':'원본 좌표·전체 건물·DEM·도로면을 유지합니다. 다른 구역 연결이나 가짜 역 시설을 추가하지 않았습니다. 일반 외벽은 절차형 표현이며 전체 점포의 현재 외관 재현이 아닙니다. 수면·하천 cutout은 원자료 미제공 상태입니다.';get('noticeLink').textContent=ja?'資料別の利用条件':'자료별 이용 조건';get('dataLink').href='assets/namba-map/districts/'+region+'/map-data.json';get('dataLink').textContent=name+' · ODbL 1.0';get('musicTrack').textContent=localMusic?(ja?'Stay with Me · ローカル音楽':'Stay with Me · 로컬 음악'):(ja?'音楽はローカル実行でのみ利用できます':'음악은 로컬 실행에서만 사용할 수 있습니다');get('musicBtn').disabled=!localMusic;get('musicVolume').disabled=!localMusic;get('musicVolume').setAttribute('aria-label',ja?'音量':'음악 볼륨');music.updateLanguage();get('publicBadge').hidden=true;
   for(const button of get('views').querySelectorAll('[data-view]')){button.hidden=!views[button.dataset.view];button.textContent=button.dataset.view==='top'?(ja?'配置':'배치'):(ja?'全景':'전경');button.setAttribute('aria-pressed',String(button.dataset.view===view));}get('views').setAttribute('aria-label',ja?'カメラ位置':'카메라 위치');
   if(station)get('sourceDescription').textContent+=station.userData.integration.groundCutoutConnected?(ja?' 御幣島駅2号出入口の地上部分と推定8段を表示しています。派生地面の開口・踏面支持は接続済みですが、通行は安全境界で制限し、地下施設は未制作です。':' 미테지마역 2호 지상 출입구와 추정 8단 계단을 표시했습니다. 파생 지면 개구부·계단 지지면은 연결했지만 통행은 안전 경계로 제한하며 지하 시설은 아직 제작하지 않았습니다.'):(ja?' 御幣島駅2号出入口の地上部分を原位置に表示しています。寸法は推定を含み、地面の開口と地下歩行は未接続です。':' 미테지마역 2호 출입구의 지상 부분을 원본 위치에 표시했습니다. 치수는 추정을 포함하며 지면 개구부와 지하 보행은 아직 연결하지 않았습니다.');
   if(stationExit1)get('sourceDescription').textContent+=stationExit1.userData.integration.groundCutoutConnected?(ja?' 御幣島駅1号出入口は2023年写真で確認できる地上部と 역명판·1番標識を表示し、推定8段まで接続しました。地下施設は未制作です。':' 미테지마역 1번 출구는 2023년 사진으로 확인한 지상부와 역명판·1번 표지를 표시하고 추정 8단까지 연결했습니다. 사진은 2023년 촬영이며 지하 시설은 제작하지 않았습니다.'):(ja?' 御幣島駅1号出入口の地上部分を原位置に表示しています。寸法は推定を含み、地下歩行は未接続です。':' 미테지마역 1번 출구의 지상 부분을 원본 위치에 표시했습니다. 치수는 추정을 포함하며 지하 보행은 아직 연결하지 않았습니다.');

   if(storeSignage?.userData.applied){
    const {'photo-front':photo=0,'shop-directory':directory=0,'osm-building':osm=0}=storeSignage.userData.countsByEvidence;
    get('sourceDescription').textContent+=ja
     ?` 写真参照 ${photo}件、公式店舗案内 ${directory}件、OSM（ODbL）の店舗名と建物照合 ${osm}件の看板を表示します。取付位置や寸法、現在の外観は実測されていません。`
     :` 사진 참고 ${photo}개, 공식 점포 안내 ${directory}개, OSM(ODbL) 상호와 건물 대조 ${osm}개를 표시합니다. 설치 치수와 현재 외관을 실측한 것은 아닙니다.`;
   }
   if(hankyuExterior&&!hankyuExterior.userData.fallback)get('sourceDescription').textContent+=ja?' 阪急大阪梅田駅の東側部分外壁はNatsuTVの2025年6月15日写真、CC0です。看板の範囲・窓枠・柱・夜間減光は推定で、正確な開口・全外観・現在状態は未確認です。':' 한큐 오사카우메다역 동측 부분 외벽에 NatsuTV의 2025년 6월 15일 사진, CC0을 적용했습니다. 간판 범위·창틀·기둥·야간 감광은 추정이며 정확한 개구부·전체 외관·현재 상태는 미확인입니다.';
   if(hankyuGroundFrontage&&!hankyuGroundFrontage.userData.fallback)get('sourceDescription').textContent+=ja?' 同じ2025年写真の観察可能な地上部分と短い窓枠・庇を追加しています。車両・人・隠れた入口や内部は省略し、正確な開口・全外観は未確認です。':' 같은 2025년 사진에서 관찰 가능한 지상부와 짧은 창틀·차양을 추가했습니다. 차량·사람·가려진 입구·실내는 생략하며 정확한 개구부·전체 외관은 미확인입니다.';
   if(skyFacade?.group.children.length)get('sourceDescription').textContent+=ja?' 梅田スカイビル東側の観察可能な部分に2026年7月写真と窓枠を適用しています。出典:Umeda Sky Building 2026-07 2.jpg by Mr.ちゅらさん(Wikimedia Commons,CC BY-SA 3.0)・利用者の出典表示による再配布裁定に基づきます。全外観・リセス形状・現在状態の確認ではありません。':' 우메다 스카이빌딩 동측의 관찰 가능한 부분에 2026년 7월 사진과 창틀을 적용했습니다. 출처: Umeda Sky Building 2026-07 2.jpg by Mr.ちゅらさん(Wikimedia Commons, CC BY-SA 3.0)이며 이용자의 출처표기 재배포 판결에 따릅니다. 전체 외관·리세스 형상·현재 상태의 확인은 아닙니다.';
   if(skyTowerFaces?.children.length)get('sourceDescription').textContent+=ja?' 北側はKakidai撮影2018年8月(Commons,CC BY-SA 4.0)、南側はKishujiRapid撮影2026年3月5日(Commons,CC BY 4.0)の写真を、利用者の出典表示による再配布裁定で観察範囲のみ平面適用し、写真から検出した層間帯・縦枠の粗い立体部を併設しています。位置合わせは推定基準点に基づき、実測深さ・遮蔽下の基部・屋根設備は未制作です。':' 우메다 스카이빌딩 북측은 Kakidai의 2018년 8월(Commons, CC BY-SA 4.0), 남측은 KishujiRapid의 2026년 3월 5일(Commons, CC BY 4.0) 사진을 이용자의 출처표기 재배포 판결로 관찰 범위만 평면 적용하고 사진에서 추출한 층간 띠·세로 창틀의 굵은 입체부를 함께 넣었습니다. 정합은 추정 기준점 기반이며 실측 깊이·가림 아래 기단·옥상 설비는 제작하지 않았습니다.';
   if(stationLining?.userData.applied)get('sourceDescription').textContent+=ja?' 推定8段の両側壁を追加しています。8段以降の階段・踊り場・地下施設は未制作で、中央の未接続空間も残ります。':' 추정 8단 범위의 양측벽을 추가했습니다. 그 이후 계단·참·지하 시설은 미제작이며 중앙의 미연결 공간도 남아 있습니다.';
   if(resona?.userData.applied)get('sourceDescription').textContent+=ja?' りそな銀行歌島橋支店は2024年12月30日のSuikotei写真、CC BY 4.0。窓・入口上部のみで、看板・入口下部・現在外観は未確認です。':' 리소나은행 우타지마바시지점은 Suikotei의 2024년 12월 30일 사진, CC BY 4.0을 사용했습니다. 창·입구 상부만 적용했고 상호 간판·입구 하부·현재 외관은 확인되지 않았습니다.';
   if(resonaFascia?.userData.applied)get('sourceDescription').textContent+=ja?' 同じ2024年写真の判読可能な部分看板を追加しています。信号機で隠れた文字は復元していません。設置高と夜間減光は推定です。':' 같은 2024년 사진에서 판독되는 부분 상호를 추가했습니다. 신호 장비에 가려진 글자는 복원하지 않았으며 설치 높이와 야간 감광은 추정입니다.';
   if(postOffice?.userData.applied)get('sourceDescription').textContent+=ja?' 西淀川歌島橋郵便局はSuikoteiの2024年12月30日写真、CC BY 4.0。南東隅面の部分表現で、現在外観は未確認です。':' 우타지마바시 우체국은 Suikotei의 2024년 12월 30일 사진, CC BY 4.0을 사용했습니다. 남동 모서리 부분 표현이며 현재 외관은 확인되지 않았습니다.';
   if(postOfficeSides?.userData.applied)get('sourceDescription').textContent+=ja?' 写真で確認できる側壁・上階窓・突出看板も追加しています。寸法は推定を含み、遮蔽部分・裏面・屋上は未制作です。':' 사진에서 확인되는 외벽·상층 창틀·돌출 간판도 추가했습니다. 치수는 추정을 포함하며 가림 부분·후면·옥상은 아직 제작하지 않았습니다.';
   exploration?.ui.setLanguage(lang);const hud=get('explorationHud');if(hud){hud.setAttribute('aria-label',name+(ja?'さんぽ操作':' 탐방 조작'));hud.querySelector('.exploration-top strong').textContent=name;}
    if(storefronts?.userData.photoStores)get('sourceDescription').textContent+=ja?' マルハチ南面の写真は2011年撮影、Mr.ちゅらさん、CC BY-SA 4.0。部分的な歴史外観で、現在の全外観ではありません。詳細は利用条件の店舗別クレジットをご覧ください。':' 마루하치 남측 사진은 2011년 촬영, Mr.ちゅらさん, CC BY-SA 4.0입니다. 역사적 부분 입면이며 현재 전체 외관이 아닙니다. 상세 출처와 변경 내역은 이용 조건의 점포별 크레딧에 있습니다.';
    if(frontages)get('sourceDescription').textContent+=ja?' 資料がない道路沿いの店先と店名は創作です。':' 사진 자료가 없는 도로변 점포 입면과 상호는 창작입니다.';
    get('labels').hidden=view!=='walk';
  }
  function setFov(){const base=view==='walk'?58:52;camera.fov=2*Math.atan(Math.tan(base*Math.PI/360)/Math.min(1,camera.aspect))*180/Math.PI;camera.updateProjectionMatrix();}
  function startWalking(){down=lastTap=null;selected=null;marker.visible=false;get('travelPanel').hidden=true;get('travelConfirm').disabled=true;document.body.classList.remove('travel-map-active');view='walk';if(!exploration.walking)exploration.setWalking(true);setFov();syncText();}
  function setView(name){if(name==='walk'){startWalking();return;}const preset=views[name];if(!preset)return false;down=lastTap=null;selected=null;marker.visible=false;exploration.setWalking(false);view=name;get('travelPanel').hidden=name!=='top';get('travelConfirm').disabled=true;document.body.classList.toggle('travel-map-active',name==='top');camera.position.fromArray(preset.p);controls.target.fromArray(preset.t);controls.update();setFov();syncText();return true;}
     function setNight(value){night=Boolean(value);mapSky.setNight(night);cityNight.value=night?1:0;built.referenceDetails?.setNight(night);frontages?.userData.setNight(night);streetFurniture?.userData.setNight?.(night);storeSignage?.userData.setNight?.(night);for(const facade of [resonaFascia,hankyuExterior,hankyuGroundFrontage])facade?.traverse(o=>{if(o.material?.isMeshBasicMaterial)o.material.color.setScalar(night?.25:1);});donkiFrontage?.userData.setNight?.(night);maruhachiFrontage?.traverse(o=>{if(o.material?.isMeshStandardMaterial&&o.material.map)o.material.color.setScalar(night?.7:1);});skyFacade?.setNight(night);skyTowerFaces?.traverse(o=>{if(o.material?.isMeshStandardMaterial)o.material.color.setScalar(night?.32:1);});syncText();}
  function selectDestination(x,z){
   if(!onRoad(data,x,z)||!exploration.controller.canStand(x,z)){selected=null;marker.visible=false;get('travelConfirm').disabled=true;syncText();get('travelStatus').textContent=lang==='ja'?'建物と水を避けて地区内の道を選んでください。':'건물·물 밖의 구역 내 도로를 선택하세요.';return false;}
   selected=[x,z];marker.position.set(x,walkableHeight(x,z)+.06,z);marker.visible=true;get('travelConfirm').disabled=false;syncText();return true;
  }
  function travelTo(x,z){const d=destinations.find(d=>Math.hypot(d.sourcePosition[0]-x,d.sourcePosition[1]-z)<.01);if(!onRoad(data,x,z)||!exploration.travelTo(x,z,d?.lookAt??null))return false;startWalking();return true;}
  exploration=createExplorationMode({data:controllerData,terrainHeight,walkableHeight,bridgeDecks:[],arcadeIds:[],scene,camera,controls,collisionObjects,onWalk:startWalking,onInspect:()=>setView('overview'),onMap:()=>setView('top')});
  exploration.controller.setObstacles([...storefrontObstacles(storefronts),...storefrontObstacles(postOffice),...storefrontObstacles(postOfficeSides),...storefrontObstacles(resona),...storefrontObstacles(hankyuExterior),...stationObstacles(station),...stationObstacles(stationExit1),...stationObstacles(stationLining,{includeBarriers:false})]);
   if(hankyuExterior&&!hankyuExterior.userData.fallback)hankyuExterior.userData.collisionRegistered=true;
   if(stationLining?.userData.applied){stationLining.userData.productionConnected=true;stationLining.userData.collision.registeredInProduction=true;}
  if(station){station.userData.productionConnected=true;station.userData.collision.registeredInProduction=true;station.userData.integration.collisionConnected=true;}
  if(stationExit1){stationExit1.userData.productionConnected=true;stationExit1.userData.collision.registeredInProduction=true;stationExit1.userData.integration.collisionConnected=true;}
  // 탐방의 기본 조작은 닫힌 설정 패널 안에 숨기지 않아.
  get('explorationSettings').before(get('timeBtn'));
  if(!exploration.controller.canStand(...spawn)||!exploration.controller.teleport(...spawn))throw Error('원본 시작 위치의 canStand 검증에 실패했습니다');
  get('travelPlace').onchange=()=>{const d=destinations.find(d=>d.id===get('travelPlace').value);if(d)selectDestination(...d.sourcePosition);else{selected=null;marker.visible=false;get('travelConfirm').disabled=true;syncText();}};
  get('travelConfirm').onclick=()=>{if(selected&&!travelTo(...selected))selectDestination(NaN,NaN);};get('travelCancel').onclick=startWalking;
  const mapRay=new THREE.Raycaster(),pointer=new THREE.Vector2();
  function pick(event){const r=renderer.domElement.getBoundingClientRect();pointer.set((event.clientX-r.left)/r.width*2-1,1-(event.clientY-r.top)/r.height*2);mapRay.setFromCamera(pointer,camera);const hit=mapRay.intersectObjects(walkableObjects,false)[0];return hit?.point;}
  renderer.domElement.addEventListener('pointerdown',e=>{if(view!=='top')return;if(down){down.cancelled=true;return;}down={id:e.pointerId,x:e.clientX,y:e.clientY};});
  renderer.domElement.addEventListener('pointerup',e=>{const d=down;if(!d||d.id!==e.pointerId)return;down=null;if(d.cancelled||view!=='top'||Math.hypot(e.clientX-d.x,e.clientY-d.y)>8)return;const p=pick(e);if(!p||!selectDestination(p.x,p.z)){lastTap=null;return;}const now=performance.now();if(lastTap&&now-lastTap.time<500&&Math.hypot(p.x-lastTap.x,p.z-lastTap.z)<2){lastTap=null;travelTo(p.x,p.z);}else lastTap={time:now,x:p.x,z:p.z};});
  renderer.domElement.addEventListener('pointercancel',()=>{down=lastTap=null;});
  renderer.domElement.addEventListener('dblclick',e=>{if(view!=='top')return;const p=pick(e);if(p)travelTo(p.x,p.z);});
   for(const b of get('views').querySelectorAll('[data-view]'))b.onclick=()=>setView(b.dataset.view);get('timeBtn').onclick=()=>{setNight(!night);writeMapNight(night);};get('langBtn').onclick=()=>{lang=lang==='ko'?'ja':'ko';syncText();};get('sourceToggle').onclick=()=>{get('sourcePanel').hidden=!get('sourcePanel').hidden;};
  function resize(){camera.aspect=innerWidth/innerHeight;setFov();renderer.setSize(innerWidth,innerHeight,false);}addEventListener('resize',resize);
     let signFrame=0;
     function render(time=0){const dt=Math.max(0,Math.min(.25,time-previousFrame));previousFrame=time;exploration.step(dt);if(!exploration.walking)controls.update();blenderFacades.userData.update(camera.position);mapSky.update(camera,time);get('needle').style.transform='rotate('+(-controls.getAzimuthalAngle()*180/Math.PI)+'deg)';renderer.render(scene,camera);if(signDisplay&&view==='walk'&&(signFrame^=1))signDisplay.update();}
   const api={publicRelease:true,independentRegion:region,release,data,scene,camera,renderer,controls,exploration,setNight,get night(){return night;},get language(){return lang;},get view(){return view;},walkableHeight,terrainHeight,walkableObjects,officialGeometryStats,skyAppearance:built.skyAppearance,officialAppearance:built.officialAppearance,storefronts,postOffice,postOfficeSides,resona,resonaFascia,station,stationExit1,stationLining,storeSignage,frontages,streetFurniture,hankyuExterior,hankyuGroundFrontage,skyFacade,skyTowerFaces,donkiFrontage,maruhachiFrontage,appearanceFailures,music,views,setView,travelTo,render,spawn,registry};window.__namba=api;
   setNight(readMapNight());startWalking();resize();render(0);await renderer.compileAsync(scene,camera);renderer.setAnimationLoop(t=>{try{render(t/1000);}catch(error){fail(error);}});status.hidden=true;return api;
 }catch(error){fail(error);throw error;}
}
