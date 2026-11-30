import * as THREE from './assets/vendor/three/build/three.module.js';

// Keep the source corner attached to its UV through the production triangulation, never a Float32-position lookup.
function cornerTriangles({rings,uv}){
 if(!Array.isArray(rings)||!Array.isArray(uv)||rings.length!==uv.length)return null;
 const loops=[];
 for(let k=0;k<rings.length;k++){
  const ring=rings[k],coords=uv[k],out=[];
  if(!Array.isArray(ring)||!Array.isArray(coords)||ring.length!==coords.length)return null;
  for(let i=0;i<ring.length;i++){
   const p=ring[i],value=coords[i];
   if(!Array.isArray(p)||p.length!==3||!p.every(Number.isFinite)||!Array.isArray(value)||value.length!==2||!value.every(v=>Number.isFinite(v)&&v>=-1e-5&&v<=1.00001))return null;
   if(!out.length||p.some((v,j)=>Math.abs(v-out.at(-1).p[j])>1e-8))out.push({p,uv:value});
   else if(value.some((v,j)=>v!==out.at(-1).uv[j]))return null;
  }
  if(out.length>1&&out[0].p.every((v,j)=>Math.abs(v-out.at(-1).p[j])<1e-8)){
   if(out[0].uv.some((v,j)=>v!==out.at(-1).uv[j]))return null;
   out.pop();
  }
  if(out.length>=3)loops.push(out);
 }
 if(!loops.length)return null;
 const normal=new THREE.Vector3();
 for(let i=0;i<loops[0].length;i++){
  const a=loops[0][i].p,b=loops[0][(i+1)%loops[0].length].p;
  normal.x+=(a[1]-b[1])*(a[2]+b[2]);normal.y+=(a[2]-b[2])*(a[0]+b[0]);normal.z+=(a[0]-b[0])*(a[1]+b[1]);
 }
 if(normal.lengthSq()<1e-14)return null;
 normal.normalize();
 const abs=[Math.abs(normal.x),Math.abs(normal.y),Math.abs(normal.z)],drop=abs.indexOf(Math.max(...abs));
 const axes=[0,1,2].filter(v=>v!==drop),flat=loops.flat();
 const projected=loops.map(r=>r.map(c=>new THREE.Vector2(c.p[axes[0]],c.p[axes[1]])));
 const faces=THREE.ShapeUtils.triangulateShape(projected[0],projected.slice(1));
 const corners=[],a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3();
 for(const face of faces){
  let [i,j,k]=face;a.fromArray(flat[i].p);b.fromArray(flat[j].p).sub(a);c.fromArray(flat[k].p).sub(a);
  const cross=b.cross(c);if(cross.lengthSq()<1e-16)continue;
  if(cross.dot(normal)<0)[j,k]=[k,j];
  for(const index of [i,j,k])corners.push(flat[index]);
 }
 return corners.length?corners:null;
}

export function createOfficialAppearance({bindings,textures}){
 if(bindings?.version!==1||!bindings.buildings||!(textures instanceof Map))throw new TypeError('Official appearance requires version 1 bindings and a Map of loaded THREE.Textures');
 const group=new THREE.Group();group.name='official-citygml-appearance';
 group.userData={photoTextureUsed:false,geometryModified:false,fullEnvelopeVerified:false,currentAppearanceVerified:false};
 const stats={attemptedSurfaces:0,consumedSurfaces:0,fallbackSurfaces:0,batches:0,byBuilding:{}};
 const buckets=new Map(),consumed=new Map();let finished=false;
 return {group,stats,
  addSurface(building,surface,geometry){
   if(finished)throw new Error('Official appearance is finished');
   stats.attemptedSurfaces++;
   const id=building?.gmlId,sourceId=surface?.sourceId,entry=Object.hasOwn(bindings.buildings,id)?bindings.buildings[id]:null;
   const perBuilding=entry?(stats.byBuilding[id]??={consumedSurfaces:0,fallbackSurfaces:0,triangles:0,reasons:{}}):null;
   const fallback=reason=>{stats.fallbackSurfaces++;if(perBuilding){perBuilding.fallbackSurfaces++;perBuilding.reasons[reason]=(perBuilding.reasons[reason]??0)+1;}return false;};
   const binding=entry?.surfaces&&Object.hasOwn(entry.surfaces,sourceId)?entry.surfaces[sourceId]:null;
   if(!binding)return fallback('no-binding');
   if(consumed.get(id)?.has(sourceId))return fallback('duplicate');
   const texture=textures.get(entry.imagePath);
   if(!texture?.isTexture||!(texture.image?.width>0&&texture.image?.height>0))return fallback('missing-texture');
   if(JSON.stringify(surface.rings)!==JSON.stringify(binding.rings))return fallback('rings-mismatch');
   const corners=cornerTriangles(binding);
   if(!corners)return fallback('invalid-uv');
   const positions=geometry?.attributes?.position,normals=geometry?.attributes?.normal;
   if(geometry?.index||positions?.itemSize!==3||normals?.itemSize!==3||!(positions.array instanceof Float32Array)||!(normals.array instanceof Float32Array)||positions.count!==corners.length||normals.count!==corners.length||positions.isInterleavedBufferAttribute||normals.isInterleavedBufferAttribute)return fallback('geometry-mismatch');
   for(let i=0;i<corners.length;i++)for(let j=0;j<3;j++)if(positions.array[i*3+j]!==Math.fround(corners[i].p[j])||!Number.isFinite(normals.array[i*3+j]))return fallback('geometry-mismatch');
   const uv=new Float32Array(corners.length*2);corners.forEach((c,i)=>uv.set(c.uv,i*2));
   let bucket=buckets.get(entry.imagePath);
   if(!bucket){
    texture.colorSpace=THREE.SRGBColorSpace;texture.flipY=true;texture.needsUpdate=true;
    const material=new THREE.MeshStandardMaterial({map:texture,roughness:.85,metalness:0});material.name='official-citygml-photo';
    bucket={material,chunks:[],ranges:[],count:0};buckets.set(entry.imagePath,bucket);
   }
   geometry.setAttribute('uv',new THREE.BufferAttribute(uv,2));
   bucket.ranges.push({gmlId:id,sourceId,kind:surface.kind,start:bucket.count,count:positions.count});bucket.count+=positions.count;bucket.chunks.push(geometry);
   if(!consumed.has(id))consumed.set(id,new Set());consumed.get(id).add(sourceId);
   stats.consumedSurfaces++;perBuilding.consumedSurfaces++;perBuilding.triangles+=positions.count/3;group.userData.photoTextureUsed=true;
   return true;
  },
  finish(){
   if(finished)return group;finished=true;
   for(const [imagePath,bucket]of buckets){
    const geometry=new THREE.BufferGeometry();
    for(const [name,size]of [['position',3],['normal',3],['uv',2]]){
     const array=new Float32Array(bucket.count*size);let offset=0;
     for(const chunk of bucket.chunks){array.set(chunk.attributes[name].array,offset);offset+=chunk.attributes[name].array.length;}
     geometry.setAttribute(name,new THREE.BufferAttribute(array,size));
    }
    geometry.userData.sourceRanges=bucket.ranges;geometry.computeBoundingBox();geometry.computeBoundingSphere();
    for(const chunk of bucket.chunks)chunk.dispose();bucket.chunks.length=0;
    const mesh=new THREE.Mesh(geometry,bucket.material);mesh.name='official-citygml-'+imagePath.split('/').at(-1);mesh.userData.imagePath=imagePath;mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh);
   }
   stats.batches=group.children.length;return group;
  }
 };
}
