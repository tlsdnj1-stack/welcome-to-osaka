import * as T from './assets/vendor/three/build/three.module.js';
import {pointInPolygon,edgeDistance} from './namba-explorer.mjs';
// 원본 교량 윤곽·중앙 deck은 보존해. 접근 표고는 DEM에 잇는 추정 경사야.
function unionOutline(polygons){
 const edges=polygons.flatMap(p=>p.slice(1).map((b,i)=>[p[i],b])).filter(([a,b])=>Math.hypot(b[0]-a[0],b[1]-a[1])>1e-8),outline=[];
 const inside=(x,z)=>polygons.some(p=>pointInPolygon(x,z,p));
 for(const [a,b]of edges){
  const dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz),cuts=[0,1];
  for(const [c,d]of edges){
   const ex=d[0]-c[0],ez=d[1]-c[1],cross=dx*ez-dz*ex,rx=c[0]-a[0],rz=c[1]-a[1];
   if(Math.abs(cross)>1e-9){const t=(rx*ez-rz*ex)/cross,u=(rx*dz-rz*dx)/cross;if(t>0&&t<1&&u>=0&&u<=1)cuts.push(t);}
   else if(Math.abs(rx*dz-rz*dx)<1e-8)for(const v of[c,d]){const t=((v[0]-a[0])*dx+(v[1]-a[1])*dz)/(length*length);if(t>0&&t<1)cuts.push(t);}
  }
  cuts.sort((a,b)=>a-b);
  for(let i=1;i<cuts.length;i++){
   const lo=cuts[i-1],hi=cuts[i];if(hi-lo<1e-9)continue;
   const t=(lo+hi)/2,x=a[0]+dx*t,z=a[1]+dz*t,nx=-dz/length*1e-6,nz=dx/length*1e-6;
   if(inside(x+nx,z+nz)!==inside(x-nx,z-nz))outline.push([[a[0]+dx*lo,a[1]+dz*lo],[a[0]+dx*hi,a[1]+dz*hi]]);
  }
 }
 return outline;
}
// 원본 윤곽의 합집합을 써서 겹친 도로와 상판이 같은 높이를 공유해.
export function bridgeApproachHeight(points,water,terrainHeight,deckY,overlaps=[]){
 if(!Number.isFinite(deckY)||points.length<4)throw new TypeError('교량 표고·윤곽 오류');
 const polygons=[points,...overlaps],outline=unionOutline(polygons);
 return(x,z)=>{
  if(!Number.isFinite(x)||!Number.isFinite(z))return null;
  const ground=terrainHeight(x,z),shore=edgeDistance(x,z,water);
  if(!Number.isFinite(ground)||pointInPolygon(x,z,water)||shore<1e-6)return deckY;
  if(!polygons.some(p=>pointInPolygon(x,z,p)))return ground;
  let distance=Infinity;for(const edge of outline)distance=Math.min(distance,edgeDistance(x,z,edge));
  // 실제 수면 경계에서는 deck, 마른 합집합 외곽에서는 DEM에 이어져.
  const t=distance/(distance+shore),blend=t*t*(3-2*t);
  return ground+(Math.max(deckY,ground)-ground)*blend;
 };
}
// 1m 분할 뒤에도 곡률 오차를 줄여 겹친 상판의 2cm 간격을 보존해.
export function drapeBridgeGeometry(geometry,heightAt){
 const p=geometry.attributes.position,index=geometry.index,positions=[],stack=[],cache=new Map(),n=index?.count??p.count;
 const sample=v=>{const key=`${v.x},${v.y},${v.z}`;if(!cache.has(key)){const h=heightAt(v.x,v.z,v.y);if(!Number.isFinite(h))throw new Error('교량 연결 노면 높이 오류');cache.set(key,v.y+h);}return cache.get(key);};
 for(let i=0;i<n;i+=3)stack.push([0,1,2].map(k=>new T.Vector3().fromBufferAttribute(p,index?index.getX(i+k):i+k)));
 while(stack.length){
  const tri=stack.pop(),heights=tri.map(sample);let edge=0,longest=0,error=0;
  for(let i=0;i<3;i++){const a=tri[i],b=tri[(i+1)%3],d=(a.x-b.x)**2+(a.z-b.z)**2;if(d>longest){longest=d;edge=i;}error=Math.max(error,Math.abs(sample(a.clone().add(b).multiplyScalar(.5))-(heights[i]+heights[(i+1)%3])/2));}
  error=Math.max(error,Math.abs(sample(tri[0].clone().add(tri[1]).add(tri[2]).multiplyScalar(1/3))-(heights[0]+heights[1]+heights[2])/3));
  if(longest>1||(longest>1/64&&error>.003)){const a=tri[edge],b=tri[(edge+1)%3],c=tri[(edge+2)%3],mid=a.clone().add(b).multiplyScalar(.5);stack.push([a,mid,c],[mid,b,c]);}
  else for(let i=0;i<3;i++)positions.push(tri[i].x,heights[i],tri[i].z);
 }
 const g=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(positions,3));g.computeVertexNormals();geometry.dispose();return g;
}
