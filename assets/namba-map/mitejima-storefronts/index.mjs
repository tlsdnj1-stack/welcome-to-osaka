import * as THREE from '../../vendor/three/build/three.module.js';

// Overlay only: keep every original PLATEAU wall/roof and every unrelated storefront.
export function createMitejimaStorefronts({buildings,definitions,textures}){
 if(definitions?.version!==1||definitions.region!=='misenjima'||!Array.isArray(definitions.stores)||!Array.isArray(buildings)||!(textures instanceof Map))throw new TypeError('Mitejima storefront definitions/buildings/textures are required');
 const group=new THREE.Group();group.name='mitejima-licensed-partial-storefronts';
 group.userData={fullEnvelopeVerified:false,currentAppearanceVerified:false,fallbackStores:[],photoStores:0};
 for(const s of definitions.stores){
  const building=buildings.find(b=>b.gmlId===s.gmlId),surface=building?.surfaces.find(p=>p.sourceId===s.sourceId),texture=textures.get(s.texture);
  if(!surface||surface.kind!=='WallSurface'||JSON.stringify(surface.rings)!==JSON.stringify(s.sourceRings)||building.baseY!==s.baseY||building.height.meters!==s.height){group.userData.fallbackStores.push({id:s.id,reason:'source-mismatch'});continue;}
  if(!texture?.isTexture||!(texture.image?.width>0&&texture.image?.height>0)){group.userData.fallbackStores.push({id:s.id,reason:'missing-texture'});continue;}
  const m=s.mount,r=s.relief;
  if(!m||!r||![m.from,m.to,m.bottom,m.top,m.depth,r.from,r.to,r.canopyBottom,r.canopyTop,r.projection,r.columnWidth,r.columnDepth,...r.columnFractions].every(Number.isFinite)||m.from<0||m.to>1||m.from>=m.to||m.bottom<0||m.top>s.height||m.top<=m.bottom||m.depth<=0||r.from!==m.from||r.to!==m.to||r.canopyBottom<0||r.canopyTop>=m.bottom||r.canopyTop<=r.canopyBottom||r.projection<=0||r.columnWidth<=0||r.columnDepth<=0||r.columnFractions.some(v=>v<0||v>1)||s.fullEnvelopeVerified!==false||s.currentAppearanceVerified!==false)throw new TypeError('Invalid partial storefront bounds');
  const a=new THREE.Vector3().fromArray(surface.rings[0][0]),b=new THREE.Vector3().fromArray(surface.rings[0][1]),length=a.distanceTo(b),tangent=b.clone().sub(a).normalize(),normal=new THREE.Vector3(-tangent.z,0,tangent.x);
  const root=new THREE.Group();root.name=s.id;root.userData={id:s.id,gmlId:s.gmlId,sourceId:s.sourceId,photoCoverage:s.photoCoverage,fullEnvelopeVerified:false,currentAppearanceVerified:false,placementEstimated:true,sourcePhotoSha256:s.sourcePhoto.sha256};
  const place=(mesh,along,y,depth)=>{mesh.rotation.y=Math.atan2(normal.x,normal.z);mesh.position.copy(a).addScaledVector(tangent,along).addScaledVector(normal,depth);mesh.position.y=s.baseY+y;root.add(mesh);return mesh;};
  texture.colorSpace=THREE.SRGBColorSpace;texture.needsUpdate=true;
  const photoMaterial=new THREE.MeshStandardMaterial({map:texture,roughness:.88,metalness:0,side:THREE.FrontSide});
  const photo=new THREE.Mesh(new THREE.PlaneGeometry(length*(m.to-m.from),m.top-m.bottom),photoMaterial);photo.name=s.id+'-photo';photo.userData={sourceId:s.sourceId,texture:s.texture,captureDate:s.captureDate,license:s.license,licenseUrl:s.licenseUrl};
  place(photo,length*(m.from+m.to)/2,(m.bottom+m.top)/2,m.depth);
  const hardware=new THREE.MeshStandardMaterial({color:'#d6c8ab',roughness:.85,metalness:0});
  const canopy=new THREE.Mesh(new THREE.BoxGeometry(length*(r.to-r.from),r.canopyTop-r.canopyBottom,r.projection),hardware);canopy.name=s.id+'-canopy';canopy.userData={inferred:true,role:'photo-referenced canopy relief, not measured'};
  place(canopy,length*(r.from+r.to)/2,(r.canopyBottom+r.canopyTop)/2,r.projection/2);
  for(const [i,fraction]of r.columnFractions.entries()){
   const column=new THREE.Mesh(new THREE.BoxGeometry(r.columnWidth,r.canopyBottom,r.columnDepth),hardware);column.name=s.id+'-column-'+i;column.userData={inferred:true};
   place(column,length*(r.from+(r.to-r.from)*fraction),r.canopyBottom/2,r.projection-r.columnDepth/2);
  }
  group.add(root);group.userData.photoStores++;
 }
 return group;
}
