import * as THREE from '../../vendor/three/build/three.module.js';
import {surfaceGeometry} from '../../../namba-map-surfaces.mjs';

function mergePositions(geometries){
 const out=new THREE.BufferGeometry();const names=['position','normal'];
 for(const name of names){const arrays=geometries.map(g=>g.attributes[name]?.array).filter(Boolean);
  const total=arrays.reduce((a,b)=>a+b.length,0),merged=new Float32Array(total);let at=0;
  for(const a of arrays){merged.set(a,at);at+=a.length;}
  out.setAttribute(name,new THREE.BufferAttribute(merged,3));}
 geometries.forEach(g=>g.dispose());out.computeBoundingBox();out.computeBoundingSphere();return out;
}

// Overlay only. Original PLATEAU rings stay in place and unconsumed; geometry is derived from them at runtime.
export function createUmedaSkyTowerFaces({buildings,definitions:d,textures}={}) {
 const group=new THREE.Group();group.name='umeda-sky-tower-faces';
 group.userData={geometryConsumption:0,appliedSourceIds:[],reliefParts:0,fullEnvelopeVerified:false,currentAppearanceVerified:false,registrationApproved:false,reliefModelled:false,fallbackReason:null};
 const fail=reason=>{group.userData.fallbackReason=reason;return group;};
 if(!Array.isArray(buildings)||!(textures instanceof Map)||d?.schema!=='umeda-sky-tower-faces-v1'||d.version!==1||d.region!=='umeda'||d.geometryConsumption!==0||d.fullEnvelopeVerified!==false||d.currentAppearanceVerified!==false||d.registrationApproved!==false||d.reliefModelled!==true||d.ruling?.kind!=='user-attribution-redistribution-authorization'||d.ruling?.userStatement!=='출처표기만 하면 상업 재배포 합법이니까 하자 시작해줘'||d.ruling?.rulingDate!=='2026-11-13'||!Array.isArray(d.faces)||d.faces.length!==2)return fail('invalid-definition-or-rights');
 const building=buildings.find(b=>b.gmlId===d.buildingId);
 if(!building)return fail('source-building-missing');
 const prepared=[];
 for(const f of d.faces){
  if(!f||f.source?.buildingId!==d.buildingId||f.source?.surfaceKind!=='WallSurface'||f.source?.sourceSurfaceId!==f.surfaceId
   ||!Array.isArray(f.relief?.entries)||!f.relief.entries.length||f.relief.entries.length>400)return fail('invalid-face-record');
  const surface=building.surfaces.find(s=>s.sourceId===f.surfaceId);
  if(!surface||surface.kind!==f.source.surfaceKind||surface.rings.length!==f.source.ringCounts.length
    ||surface.rings.some((r,i)=>r.length!==f.source.ringCounts[i])||JSON.stringify(surface.rings)!==JSON.stringify(f.sourceRings))return fail('source-surface-mismatch');
  const t=f.texture,texture=textures.get(t.file);
  if(!texture?.isTexture||texture.image?.width!==t.width||texture.image?.height!==t.height||texture.userData?.sha256!==t.sha256)return fail('missing-invalid-or-unverified-texture');
  prepared.push({f,surface,texture});
 }
 const owned=[];
 try{
  for(const {f,surface,texture} of prepared){
   const {origin,tangent,normal,width,minY,maxY}=f.basis;
   if(!Number.isFinite(width)||width<=0||!(maxY>minY))throw Error('invalid-face-basis');
   const geometry=surfaceGeometry(surface.rings);
   if(!geometry)continue;
   owned.push(geometry);
   const positions=geometry.attributes.position,uv=new Float32Array(positions.count*2),offset=new THREE.Vector3(...normal).multiplyScalar(.018);
   const p=new THREE.Vector3();
   for(let i=0;i<positions.count;i++){
    p.fromBufferAttribute(positions,i);
    const q=p.clone().add(offset),dxy=[q.x-origin[0],q.y-origin[1],q.z-origin[2]];
    const u=(dxy[0]*tangent[0]+dxy[1]*tangent[1]+dxy[2]*tangent[2])/width,v=(q.y-minY)/(maxY-minY);
    if(u<-.02||u>1.02||v<-.02||v>1.02)throw Error('vertex-escaped-source-face');
    uv[i*2]=u;uv[i*2+1]=v;
    positions.setXYZ(i,q.x,q.y,q.z);
   }
   geometry.deleteAttribute('uv');geometry.setAttribute('uv',new THREE.BufferAttribute(uv,2));
   geometry.attributes.position.needsUpdate=true;geometry.computeBoundingBox();geometry.computeBoundingSphere();
   const material=new THREE.MeshStandardMaterial({map:texture,color:0xffffff,metalness:.1,roughness:.66,transparent:false,alphaTest:.5,side:THREE.FrontSide});
   owned.push(material);
   const mesh=new THREE.Mesh(geometry,material);mesh.name='umeda-sky-tower-'+f.face+'-observed';
   mesh.userData={buildingId:d.buildingId,sourceSurfaceId:f.surfaceId,photoDerived:true,depthMeasured:false,collidable:false,registrationGrade:f.registration?.grade??'unknown',photoLicense:f.photo?.license??null};
   group.add(mesh);group.userData.appliedSourceIds.push(f.surfaceId);
   const frame=new THREE.Matrix4().makeBasis(new THREE.Vector3(...tangent),new THREE.Vector3(0,1,0),new THREE.Vector3(...normal));frame.setPosition(new THREE.Vector3(...origin));
   const mats={
    'spandrel-band':new THREE.MeshStandardMaterial({color:0x989f9e,metalness:.3,roughness:.56,side:THREE.FrontSide}),
    'mullion':new THREE.MeshStandardMaterial({color:0x3d474b,metalness:.7,roughness:.4,side:THREE.FrontSide})};
   const buckets={};
   for(const e of f.relief.entries){
    if(!(e.u1>e.u0&&e.y1>e.y0&&e.depth>0&&e.y0>=minY-.5&&e.y1<=maxY+.5&&e.u0>=-.5&&e.u1<=width+.5))throw Error('relief-entry-escaped-face');
    if(!mats[e.kind])throw Error('unknown-relief-kind');
    buckets[e.kind]??=[];buckets[e.kind].push(new THREE.BoxGeometry(e.u1-e.u0,e.y1-e.y0,e.depth).translate((e.u0+e.u1)/2,(e.y0+e.y1)/2-origin[1],.018+e.depth/2).toNonIndexed().applyMatrix4(frame));
   }
   for(const [kind,boxes] of Object.entries(buckets)){
    const merged=mergePositions(boxes);owned.push(merged,mats[kind]);
    const relief=new THREE.Mesh(merged,mats[kind]);relief.name='umeda-sky-tower-'+f.face+'-relief-'+kind;
    relief.userData={buildingId:d.buildingId,sourceSurfaceId:f.surfaceId,reliefKind:kind,depthMeasured:false,
     claim:f.relief?.claim??'coarse photo-derived relief'};
    group.add(relief);group.userData.reliefParts+=boxes.length;
   }
  }
  group.userData.reliefModelled=d.reliefModelled;
  return group;
 }catch(error){
  group.clear();group.userData.appliedSourceIds.length=0;
  for(const object of owned)object.dispose();
  return fail(String(error?.message??error));
 }
}
