import * as THREE from './assets/vendor/three/build/three.module.js';

// 수평·수직·경사 면을 가장 안정적인 평면에 투영하되 원본 3D 정점은 유지해.
export function surfaceGeometry(rings){
 const loops=rings.map(r=>{
  const out=[];
  for(const p of r){
   if(p.length!==3||!p.every(Number.isFinite))throw new Error('공식 면의 좌표가 유효하지 않아');
   if(!out.length||p.some((v,i)=>Math.abs(v-out.at(-1)[i])>1e-8))out.push(p);
  }
  if(out.length>1&&out[0].every((v,i)=>Math.abs(v-out.at(-1)[i])<1e-8))out.pop();
  return out;
 }).filter(r=>r.length>=3);
 if(!loops.length)return null;
 const normal=new THREE.Vector3(),a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3();
 for(let i=0;i<loops[0].length;i++){
  const a=loops[0][i],b=loops[0][(i+1)%loops[0].length];
  normal.x+=(a[1]-b[1])*(a[2]+b[2]);normal.y+=(a[2]-b[2])*(a[0]+b[0]);normal.z+=(a[0]-b[0])*(a[1]+b[1]);
 }
 const micro=normal.lengthSq()<1e-14;let minCrossSq=1e-16;
 if(micro){
  // 절대컷에 걸린 면만 원점 상대 면적으로 재검사해 기존 삼각분할은 유지해.
  const origin=new THREE.Vector3().fromArray(loops[0][0]);let scaleSq=0;normal.set(0,0,0);
  for(let i=0;i<loops[0].length;i++){
   a.fromArray(loops[0][i]).sub(origin);b.fromArray(loops[0][(i+1)%loops[0].length]).sub(origin);
   scaleSq=Math.max(scaleSq,a.lengthSq());normal.add(a.cross(b));
  }
  minCrossSq=(scaleSq*Number.EPSILON*loops[0].length*8)**2;
  if(normal.lengthSq()<=minCrossSq)return null;
 }
 normal.normalize();
 const abs=[Math.abs(normal.x),Math.abs(normal.y),Math.abs(normal.z)],drop=abs.indexOf(Math.max(...abs));
 const axes=[0,1,2].filter(v=>v!==drop),flat=loops.flat();
 const projected=loops.map(r=>r.map(p=>new THREE.Vector2(p[axes[0]],p[axes[1]])));
 const faces=THREE.ShapeUtils.triangulateShape(projected[0],projected.slice(1));
 const positions=[],uv=[];
 for(const face of faces){
  let [i,j,k]=face;a.fromArray(flat[i]);b.fromArray(flat[j]).sub(a);c.fromArray(flat[k]).sub(a);
  const cross=b.cross(c);if(cross.lengthSq()<minCrossSq)continue;
  if(cross.dot(normal)<0)[j,k]=[k,j];
  if(micro){
   // GPU 정밀도에서 붕괴하거나 뒤집힌 면은 좌표를 옮겨 가짜 복구하지 않아.
   a.fromArray(flat[i].map(Math.fround));b.fromArray(flat[j].map(Math.fround)).sub(a);c.fromArray(flat[k].map(Math.fround)).sub(a);
   if(!Number.isFinite(b.cross(c).lengthSq())||b.dot(normal)<=0)continue;
  }
  for(const index of [i,j,k]){
   const p=flat[index];positions.push(...p);
   uv.push((Math.abs(normal.x)>.6?p[2]:p[0])/3,(Math.abs(normal.y)>.6?p[2]:p[1])/3);
  }
 }
 if(!positions.length)return null;
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.computeVertexNormals();return g;
}

// shortcut: 수평 지붕 삼각형 하나 안에 바닥 전체가 지지되는 설비만 배치해. 경사면은 전용 지지대가 필요해.
export function supportedRoofFixtures(building){
 const triangles=[];
 for(const surface of building.surfaces.filter(s=>s.kind==='RoofSurface')){
  const geometry=surfaceGeometry(surface.rings);if(!geometry)continue;
  const positions=geometry.attributes.position;
  for(let i=0;i<positions.count;i+=3)triangles.push([0,1,2].map(k=>[positions.getX(i+k),positions.getY(i+k),positions.getZ(i+k)]));
  geometry.dispose();
 }
 const roofTriangles=triangles.map(points=>new THREE.Triangle(...points.map(p=>new THREE.Vector3(...p)))),occupied=[],result=[];
 for(const [name,w,h,d,limit]of [['roof-unit-box',.9,.16,.7,3],['roof-vent',.5,.16,.5,1]]){
  let count=0;
  for(const points of triangles){
   if(count>=limit)break;
   const ys=points.map(p=>p[1]),y=ys[0];if(Math.max(...ys)-Math.min(...ys)>1e-5||y<=building.baseY+2)continue;
   const triangle=new THREE.Triangle(...points.map(p=>new THREE.Vector3(p[0],0,p[2])));
   for(const weights of [[1/3,1/3,1/3],[.5,.25,.25],[.25,.5,.25],[.25,.25,.5]]){
    if(count>=limit)break;
    const x=points.reduce((v,p,i)=>v+p[0]*weights[i],0),z=points.reduce((v,p,i)=>v+p[2]*weights[i],0);
    const corners=[[-1,-1],[-1,1],[1,-1],[1,1]].map(([u,v])=>new THREE.Vector3(x+u*(w/2+.02),0,z+v*(d/2+.02)));
    if(corners.some(p=>!triangle.containsPoint(p)))continue;
    const column=new THREE.Box3(new THREE.Vector3(x-w/2-.02,y+.001,z-d/2-.02),new THREE.Vector3(x+w/2+.02,building.baseY+building.height.meters+1,z+d/2+.02));
    if(roofTriangles.some(t=>column.intersectsTriangle(t)))continue;
    if(occupied.some(p=>Math.abs(p.x-x)<(p.w+w)/2+.1&&Math.abs(p.z-z)<(p.d+d)/2+.1))continue;
    result.push({name,index:count,x,y:y+h/2,z,w,h,d});occupied.push({x,z,w,d});count++;
   }
  }
 }
 return result;
}

export function createTerrainSampler(triangles,bucketSize=20,{highest=false}={}){
 const buckets=new Map();
 for(const t of triangles){
  const xs=t.map(p=>p[0]),zs=t.map(p=>p[2]);
  const minX=Math.min(...xs),maxX=Math.max(...xs),minZ=Math.min(...zs),maxZ=Math.max(...zs),[a,b,c]=t;
  // 무게중심의 기존 -1e-7 경계 허용오차까지 포함한 보수적 평면 경계야.
  const padX=(maxX-minX)*2e-7+Number.EPSILON*Math.max(1,...xs.map(Math.abs))*16,padZ=(maxZ-minZ)*2e-7+Number.EPSILON*Math.max(1,...zs.map(Math.abs))*16;
  const entry={t,minX:minX-padX,maxX:maxX+padX,minZ:minZ-padZ,maxZ:maxZ+padZ,d:(b[2]-c[2])*(a[0]-c[0])+(c[0]-b[0])*(a[2]-c[2])};
  for(let x=Math.floor(minX/bucketSize);x<=Math.floor(maxX/bucketSize);x++)for(let z=Math.floor(minZ/bucketSize);z<=Math.floor(maxZ/bucketSize);z++){
   const key=x+','+z;if(!buckets.has(key))buckets.set(key,[]);buckets.get(key).push(entry);
  }
 }
 return (x,z)=>{
  let top=null;
  for(const entry of buckets.get(Math.floor(x/bucketSize)+','+Math.floor(z/bucketSize))||[]){
   if(x<entry.minX||x>entry.maxX||z<entry.minZ||z>entry.maxZ)continue;
   const [a,b,c]=entry.t,d=entry.d;if(Math.abs(d)<1e-12)continue;
   const u=((b[2]-c[2])*(x-c[0])+(c[0]-b[0])*(z-c[2]))/d;
   const v=((c[2]-a[2])*(x-c[0])+(a[0]-c[0])*(z-c[2]))/d,w=1-u-v;
   if(Math.min(u,v,w)>=-1e-7){const y=u*a[1]+v*b[1]+w*c[1];if(!highest)return y;top=top===null?y:Math.max(top,y);}
  }
  return top;
 };
}
