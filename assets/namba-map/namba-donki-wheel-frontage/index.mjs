import * as THREE from '../../vendor/three/build/three.module.js';

// MEGA Don Quijote Dotonbori (도톤보리 1-8-7): 2023 CC0 사진(원더 페리스 정면)을
// PLATEAU 남쪽(하천측) 벽 사각형에 정확히 투영하는 단일 패널. 원자 폴백: 자료 오류 시 패널 생략.
export function createNambaDonkiWheelFrontage({buildings,definition,textures}){
 const g=new THREE.Group();g.name=definition?.id??'namba-donki-wheel-frontage-v1';
 const fail=reason=>{g.userData={applied:false,fallback:true,reason,appliedSourceIds:[]};return g;};
 if(definition?.version!==1||definition.id!=='namba-donki-wheel-frontage-v1'||definition.region!=='namba'
   ||definition.buildingId!=='bldg_62a12ed7-ad07-4a43-8a33-c8720026bbaa'||definition.osmWayId!==161880871
   ||definition.photo?.license!=='CC0-1.0'||definition.photo?.author!=='Dudva'||definition.photo?.captureDate!=='2023-12-04'
   ||!Array.isArray(definition.photo?.size)||definition.photo.size[0]!==2835||definition.photo.size[1]!==3881
   ||!/^[0-9a-f]{64}$/.test(definition.photo?.sha256??''))return fail('invalid-definition');
 const building=Array.isArray(buildings)?buildings.find(b=>b.gmlId===definition.buildingId):null;
 if(!building)return fail('missing-building');
 const want=definition.wall?.sourceSurfaces??[];
 if(want.length!==3||!Number.isFinite(definition.wall.bottom)||!Number.isFinite(definition.wall.top)
   ||Math.abs((definition.wall.top-definition.wall.bottom)-44.572)>1e-6
   ||Math.abs(building.baseY-definition.wall.bottom)>1e-9
   ||Math.abs(building.height.meters-(definition.wall.top-definition.wall.bottom))>1e-6)return fail('invalid-wall');
 for(const entry of want){
  const surface=building.surfaces?.find(s=>s.sourceId===entry.sourceId);
  if(!surface||surface.kind!=='WallSurface'||JSON.stringify(surface.rings)!==JSON.stringify(entry.rings))return fail('source-mismatch');
 }
 const texture=textures?.[definition.photo.path];
 if(!texture?.isTexture||texture.image?.width!==definition.photo.size[0]||texture.image?.height!==definition.photo.size[1])return fail('missing-or-undecoded-texture');
 // 남벽 평면: x0에서 z=-14.7921, x1에서 z=-14.5932 (ring 원점 유지). 전면에 12mm 바깥 오프셋.
 const x0=definition.wall.x0,x1=definition.wall.x1;
 const zl=want[0].rings[0].find(p=>Math.abs(p[0]-x0)<1e-3)[2],zr=want[0].rings[0].find(p=>Math.abs(p[0]-x1)<1e-3)[2];
 if(![zl,zr].every(Number.isFinite))return fail('invalid-wall');
 const dx=x1-x0,dz=zr-zl,length=Math.hypot(dx,dz);
 if(length<=0)return fail('invalid-wall');
 const nx=-dz/length,nz=dx/length; // 외향 +z 계열 법선
 const height=definition.wall.top-definition.wall.bottom;
 const cloned=texture.clone();cloned.colorSpace=THREE.SRGBColorSpace;cloned.needsUpdate=true;
 const mesh=new THREE.Mesh(new THREE.PlaneGeometry(length,height),
  new THREE.MeshStandardMaterial({map:cloned,roughness:.88,metalness:0,side:THREE.FrontSide,alphaTest:.5}));
 mesh.name=definition.id+':south-photo-panel';
 mesh.position.set((x0+x1)/2+nx*.012,(definition.wall.bottom+definition.wall.top)/2,(zl+zr)/2+nz*.012);
 mesh.rotation.y=Math.atan2(nx,nz);
 mesh.userData={sourcePhotoSha256:definition.photo.sha256,sourceUrl:definition.photo.sourceFile};
 g.add(mesh);
 g.userData={applied:true,fallback:false,gmlId:definition.buildingId,osmWayId:definition.osmWayId,
  appliedSourceIds:want.map(entry=>entry.sourceId),sourceSurfaceCount:want.length,
  sourcePhotoSha256:definition.photo.sha256,sourceUrl:definition.photo.sourceFile,
  captureDate:definition.photo.captureDate,license:definition.photo.license,
  attribution:'Photo: Dudva, Wikimedia Commons, CC0-1.0 — '+definition.photo.sourcePage,
  occlusionNote:definition.placement?.occlusion,currentAppearanceVerified:false,fullEnvelopeVerified:false,
  setNight:n=>{for(const o of g.children)if(o.isMesh&&o.material?.map&&o.material.isMeshStandardMaterial)o.material.color.setScalar(n?.7:1);}};
 return g;
}
