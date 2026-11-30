import * as THREE from './assets/vendor/three/build/three.module.js';
import {createTerrainSampler} from './namba-map-surfaces.mjs';
import {edgeDistance,pointInPolygon} from './namba-explorer.mjs';

// 보이는 노면만 전달해. 건물/장식까지 넣으면 지붕이나 자판기 위로 올라가.
export function createWalkableHeight(objects,terrainHeight){
 const triangles=[],a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3(),cross=new THREE.Vector3();
 for(const root of objects){if(!root)continue;root.updateWorldMatrix(true,true);root.traverse(o=>{
  if(!o.isMesh||o.isInstancedMesh)return;const p=o.geometry.attributes.position,index=o.geometry.index,count=index?.count??p.count;
  for(let i=0;i<count;i+=3){const v=[a,b,c];for(let k=0;k<3;k++)v[k].fromBufferAttribute(p,index?index.getX(i+k):i+k).applyMatrix4(o.matrixWorld);
   cross.subVectors(b,a).cross(new THREE.Vector3().subVectors(c,a));if(cross.y<=1e-8)continue;
   triangles.push(v.map(q=>q.toArray()));
  }
 });}
 const sample=createTerrainSampler(triangles,4,{highest:true});
 return (x,z)=>{if(!Number.isFinite(x)||!Number.isFinite(z))return null;const ground=terrainHeight(x,z),floor=sample(x,z),base=Number.isFinite(ground)?ground+.075:null;if(floor===null)return base;return Math.max(floor,base??-Infinity)+.008;};
}

export function createRiverbankHeight(sample,water,bridges,waterY){
 const bounds=new THREE.Box2().setFromPoints(water.map(([x,z])=>new THREE.Vector2(x,z))).expandByScalar(4);
 return (x,z)=>{
  const y=sample(x,z);
  if(!Number.isFinite(y))return null;
  if(x<bounds.min.x||x>bounds.max.x||z<bounds.min.y||z>bounds.max.y)return y;
  if(pointInPolygon(x,z,water))return y>=waterY&&bridges.some(b=>pointInPolygon(x,z,b.points))?y:null;
  // 수면 아래에 드러난 DEM 둑은 보행로가 아니야. 수면 위의 하안 보도는 유지해.
  return y<waterY&&edgeDistance(x,z,water)<4?null:y;
 };
}

export function roadRibbonGeometry(points,width,heightAt){
 const positions=[],indices=[],uv=[],sections=[],across=Math.max(1,Math.ceil(width));
 for(let i=1;i<points.length;i++){
  const a=points[i-1],b=points[i],dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);if(length<1e-8)continue;
  const nx=dz/length*width/2,nz=-dx/length*width/2,n=Math.ceil(length);
  for(let j=0;j<=n;j++){const t=j/n,x=a[0]+dx*t,z=a[1]+dz*t;sections.push(Array.from({length:across+1},(_,k)=>{const s=1-2*k/across;return[x+nx*s,z+nz*s];}));}
 }
 for(const pair of sections)for(const [x,z]of pair){positions.push(x,heightAt(x,z),z);uv.push(x/3,z/3);}
 for(let i=0;i<sections.length-1;i++)for(let k=0;k<across;k++){const j=i*(across+1)+k,next=j+across+1;indices.push(j,j+1,next,j+1,next+1,next);}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();return g;
}
