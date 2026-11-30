import * as THREE from './assets/vendor/three/build/three.module.js';

// shortcut: 확인된 아케이드만 사진 추정 보행 높이로 표현 보정해. 실측 개구부가 생기면 교체해.
export function clipArcadeWall(source,height){
 if(!Number.isFinite(height))throw new Error('아케이드 개구부 표고가 유효하지 않아');
 const p=source.attributes.position,index=source.index,positions=[],count=index?.count??p.count;
 for(let k=0;k<count;k+=3){
  const tri=Array.from({length:3},(_,j)=>new THREE.Vector3().fromBufferAttribute(p,index?index.getX(k+j):k+j)),poly=[];
  for(let j=0;j<3;j++){const a=tri[j],b=tri[(j+1)%3],inA=a.y>=height,inB=b.y>=height;if(inA)poly.push(a);if(inA!==inB)poly.push(a.clone().lerp(b,(height-a.y)/(b.y-a.y)));}
  for(let j=1;j<poly.length-1;j++){const a=poly[0],b=poly[j],c=poly[j+1];if(new THREE.Vector3().subVectors(b,a).cross(new THREE.Vector3().subVectors(c,a)).lengthSq()>1e-16)positions.push(...a.toArray(),...b.toArray(),...c.toArray());}
 }
 if(!positions.length)return null;
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.computeVertexNormals();return g;
}
