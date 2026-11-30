import * as THREE from './assets/vendor/three/build/three.module.js';

export const SKY_BUILDING_ID='bldg_9dcffdb5-9431-4650-951e-7f7c715e28a9';
const GLASS_IDS=new Set(['poly_UMKT018_p537_1','poly_UMKT018_p536_0','poly_UMKT018_p430_11','poly_UMKT018_p468_0','poly_UMKT018_p309_12','poly_UMKT018_p306_10']);
const SOFFIT_ID='poly_UMKT018_p298_25';
// 원본 면 선택은 GML 대조 결과야. 줄눈 간격·재질 수치는 사진 참고 추정이지 실측이 아니야.
export function createUmedaSkyAppearance(){
 const group=new THREE.Group();group.name='umeda-sky-appearance';
 group.userData={buildingId:SKY_BUILDING_ID,fullEnvelope:false,fullEnvelopeVerified:false,currentAppearanceVerified:false,geometryModified:false,photoTextureUsed:false,scope:'selected-face-material-reference-draft',panelSpacingMeters:[1.6,3.9],panelSpacingMeasured:false,upperBandHeightMeasured:false,unclassifiedMaterial:'neutral-fallback-not-verified',sourceURLs:['https://commons.wikimedia.org/wiki/File:Umeda_Sky_Building_20260305.jpg','https://commons.wikimedia.org/wiki/File:Umeda_Sky_Building,_Osaka,_November_2016_-01.jpg']};
 const glass=new THREE.MeshStandardMaterial({color:0x527d92,metalness:.62,roughness:.23});
 glass.name='umeda-sky-reference-glass';glass.userData={panelSpacingMeasured:false,photoTextureUsed:false};
 glass.onBeforeCompile=shader=>{
  shader.uniforms.skyPanelSpacing={value:new THREE.Vector2(1.6,3.9)};
  shader.uniforms.skyUpperBandBottom={value:upperBandBottom};
  shader.vertexShader='varying vec2 vSkyUv;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvSkyUv=uv;');
  shader.fragmentShader='varying vec2 vSkyUv;\nuniform vec2 skyPanelSpacing;\nuniform float skyUpperBandBottom;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec2 skyCell=vSkyUv/skyPanelSpacing;
   vec2 skyEdge=min(fract(skyCell),1.0-fract(skyCell));
   vec2 skyAA=max(fwidth(skyCell),vec2(.00001));
   vec2 skyInterior=smoothstep(vec2(.014)-skyAA,vec2(.014)+skyAA,skyEdge);
   float skyFrame=1.0-skyInterior.x*skyInterior.y;
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.055,.065,.068),skyFrame*.82);
   // 같은 면의 상부 백색 외장 띠야. 경계는 사진 참고 추정이야.
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.57,.56,.50),step(skyUpperBandBottom,vSkyUv.y));`);
 };
 glass.customProgramCacheKey=()=> 'umeda-sky-reference-v1';
 const materials={glass,soffit:new THREE.MeshStandardMaterial({color:0xb2b1a3,metalness:.18,roughness:.68}),neutral:new THREE.MeshStandardMaterial({color:0xa5a9a8,metalness:.25,roughness:.55})};
 const buckets=new Map();let finished=false,upperBandBottom=154.8216;
 return {group,
  addSurface(building,surface,geometry){
   if(building.gmlId!==SKY_BUILDING_ID)return false;
   if(finished)throw new Error('완료한 스카이빌딩 배치에는 면을 추가할 수 없어');
   if(!Number.isFinite(building.baseY)||!geometry?.attributes.position||!geometry.attributes.normal)throw new TypeError('스카이빌딩 면 좌표·법선이 필요해');
   upperBandBottom=151.5011-building.baseY;
   const kind=GLASS_IDS.has(surface.sourceId)?'glass':surface.sourceId===SOFFIT_ID?'soffit':'neutral';
   const flat=geometry.index?geometry.toNonIndexed():geometry,positions=flat.attributes.position,n=flat.attributes.normal;
   // 첫 삼각형은 중복·일직선 정점 때문에 영벡터일 수 있어. UV 축은 원래 외곽 ring 전체로 정해.
   const normal=new THREE.Vector3(),ring=surface.rings[0];for(let i=0;i<ring.length;i++){const a=ring[i],b=ring[(i+1)%ring.length];normal.x+=(a[1]-b[1])*(a[2]+b[2]);normal.y+=(a[2]-b[2])*(a[0]+b[0]);normal.z+=(a[0]-b[0])*(a[1]+b[1]);}normal.normalize();
   const uv=new Float32Array(positions.count*2),{x:nx,y:ny,z:nz}=normal,length=Math.hypot(nx,nz)||1;
   for(let i=0;i<positions.count;i++){const x=positions.getX(i),y=positions.getY(i),z=positions.getZ(i);if(!Number.isFinite(x+y+z))throw new TypeError('스카이빌딩 면에 유한하지 않은 좌표가 있어');uv[i*2]=Math.abs(ny)>.75?x:(nz*x-nx*z)/length;uv[i*2+1]=Math.abs(ny)>.75?z:y-building.baseY;}
   flat.setAttribute('uv',new THREE.BufferAttribute(uv,2));
   if(flat!==geometry)geometry.dispose();
   let bucket=buckets.get(kind);if(!bucket){bucket={chunks:[],ranges:[],count:0};buckets.set(kind,bucket);}
   bucket.ranges.push({sourceId:surface.sourceId,kind:surface.kind,start:bucket.count,count:positions.count});bucket.count+=positions.count;bucket.chunks.push(flat);return true;
  },
  finish(){
   if(finished)return group;finished=true;
   for(const [kind,b]of buckets){const geometry=new THREE.BufferGeometry();for(const [name,size]of[['position',3],['normal',3],['uv',2]]){const array=new Float32Array(b.count*size);let offset=0;for(const g of b.chunks){array.set(g.attributes[name].array,offset);offset+=g.attributes[name].array.length;}geometry.setAttribute(name,new THREE.BufferAttribute(array,size));}geometry.userData.sourceRanges=b.ranges;geometry.computeBoundingBox();geometry.computeBoundingSphere();for(const g of b.chunks)g.dispose();b.chunks.length=0;const mesh=new THREE.Mesh(geometry,materials[kind]);mesh.name='umeda-sky-'+kind;mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh);}
   group.userData.sourceSurfaceCount=[...buckets.values()].reduce((n,b)=>n+b.ranges.length,0);return group;
  }
 };
}
