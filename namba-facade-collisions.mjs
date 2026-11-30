import * as THREE from './assets/vendor/three/build/three.module.js';

function hull(points){
 const sorted=[...new Map(points.map(p=>[p.join(','),p])).values()].sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
 const cross=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]);
 const half=points=>{const out=[];for(const p of points){while(out.length>=2&&cross(out.at(-2),out.at(-1),p)<=0)out.pop();out.push(p);}return out;};
 return [...half(sorted).slice(0,-1),...half([...sorted].reverse()).slice(0,-1)];
}

export function collectSourceFacadeObstacles(source,standingHeight){
 if(!Number.isFinite(standingHeight)||standingHeight<=0)throw Error('플레이어 충돌 높이가 유효하지 않아');
 const obstacles=[],v=new THREE.Vector3();source.updateWorldMatrix(true,true);
 for(const group of source.children){
  const buildingId=group.userData.buildingId??group.userData.gmlId;
  if(!buildingId)continue;const ground=group.getWorldPosition(new THREE.Vector3()).y;
  group.traverse(o=>{
   if(!o.isMesh||o.material?.transparent)return;
   for(let parent=o;parent;parent=parent.parent)if(!parent.visible)return;
   if(o.isInstancedMesh)throw Error('개별 입면의 인스턴스 충돌은 아직 지원하지 않아');
   const p=o.geometry.attributes.position;
   for(const part of o.geometry.userData.parts??[{name:o.name,start:0,count:p.count}]){
    const bounds=new THREE.Box3(),projected=[];
    for(let i=part.start;i<part.start+part.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);bounds.expandByPoint(v);projected.push([v.x,v.z]);}
    if(bounds.min.y>=ground+standingHeight||bounds.max.y<=ground+.04)continue;
    const points=hull(projected);if(points.length<2)continue;
    const center=bounds.getCenter(new THREE.Vector3());center.y=ground;
    obstacles.push({buildingId,part:part.name,position:center,points});
   }
  });
 }
 return obstacles;
}
