import * as THREE from './assets/vendor/three/build/three.module.js';

const EPS = 1e-10;
function apertureEdges(points) {
  if (!Array.isArray(points) || points.length < 3 || points.some(p => !Array.isArray(p) || p.length !== 2 || !p.every(Number.isFinite))) {
    throw new TypeError('개구부는 유한한 source-world XZ 볼록 다각형이어야 해');
  }
  const ring = points.map(p => p.slice()), edges = ring.map((a,i) => {
    const b = ring[(i+1)%ring.length], dx = b[0]-a[0], dz = b[1]-a[1], length = Math.hypot(dx,dz);
    if (length <= EPS) throw new RangeError('개구부 중복 정점/영변은 허용하지 않아');
    return {a,dx:dx/length,dz:dz/length};
  });
  const distance = (e,p) => e.dx*(p[1]-e.a[1])-e.dz*(p[0]-e.a[0]);
  const orientation = Math.sign(distance(edges[0],ring[2]));
  if (!orientation || edges.some((e,i) => ring.some((p,j) => j !== i && j !== (i+1)%ring.length && orientation*distance(e,p) <= EPS))) {
    throw new RangeError('개구부는 자기교차/오목/일직선 정점이 없는 볼록 다각형이어야 해');
  }
  return edges.map(e => ({...e,dx:e.dx*orientation,dz:e.dz*orientation}));
}
const side = (edge,p) => edge.dx*(p[2]-edge.a[1])-edge.dz*(p[0]-edge.a[0]);
function halfPlane(polygon, edge, inside, epsilon) {
  const out = [];
  for (let i=0; i<polygon.length; i++) {
    const a=polygon[i], b=polygon[(i+1)%polygon.length];
    let da=side(edge,a), db=side(edge,b);
    if (Math.abs(da)<=epsilon) da=0;
    if (Math.abs(db)<=epsilon) db=0;
    if (inside ? da>=0 : da<=0) out.push(a);
    if ((da<0 && db>0) || (da>0 && db<0)) {
      const t=da/(da-db);
      out.push(a.map((v,k) => v+(b[k]-v)*t));
    }
  }
  return out;
}
function triangleAreaSquared(a,b,c) {
  const ux=b[0]-a[0], uy=b[1]-a[1], uz=b[2]-a[2], vx=c[0]-a[0], vy=c[1]-a[1], vz=c[2]-a[2];
  return (uy*vz-uz*vy)**2+(uz*vx-ux*vz)**2+(ux*vy-uy*vx)**2;
}
function validateRange(range,count) {
  if (!range || !Number.isInteger(range.start) || !Number.isInteger(range.count) || range.start<0 || range.count<0 || range.start%3 || range.count%3 || range.start+range.count>count) {
    throw new RangeError('삼각형 sourceRanges/groups 범위가 유효하지 않아');
  }
  if (range.triangleStart !== undefined && (!Number.isInteger(range.triangleStart) || range.triangleStart<0 || (range.derived===true ? range.triangleCount!==1 : range.triangleCount!==range.count/3))) {
    throw new RangeError('원본 DEM 삼각형 범위가 정점 범위와 맞지 않아');
  }
}

// shortcut: identity source-world 삼각형/볼록 aperture 전용이야. 다른 transform은 호출 전에 파생 복사본에 적용해.
export function cutGroundGeometry(geometry, points) {
  const edges=apertureEdges(points), p=geometry?.attributes?.position;
  if (!geometry?.isBufferGeometry || !p || p.itemSize!==3) throw new TypeError('position3 BufferGeometry가 필요해');
  for(const [name,size] of [['normal',3],['uv',2]]) if(geometry.attributes[name] && geometry.attributes[name].itemSize!==size) throw new TypeError(name+' 속성 크기가 유효하지 않아');
  if (geometry.drawRange.start!==0 || geometry.drawRange.count!==Infinity || Object.values(geometry.morphAttributes).some(a=>a.length)) {
    throw new TypeError('부분 drawRange/morph 지면은 지원하지 않아');
  }
  const names=['position',...Object.keys(geometry.attributes).filter(n=>n!=='position')], attrs=names.map(n=>geometry.attributes[n]);
  for (const a of attrs) {
    if (!a.isBufferAttribute || a.isInterleavedBufferAttribute || a.isInstancedBufferAttribute || a.normalized || !(a.array instanceof Float32Array || a.array instanceof Float64Array)
      || !Number.isInteger(a.itemSize) || a.itemSize<1 || a.count!==p.count || a.array.length!==a.count*a.itemSize || !a.array.every(Number.isFinite)) {
      throw new TypeError('유한한 비정규화 float 정점 속성만 손실 없이 절개할 수 있어');
    }
  }
  const index=geometry.index, count=index?.count??p.count;
  if (count%3 || (index && (index.itemSize!==1 || index.normalized || !(index.array instanceof Uint8Array || index.array instanceof Uint16Array || index.array instanceof Uint32Array) || !index.array.every(i=>i<p.count)))) throw new RangeError('지면 triangle index가 유효하지 않아');
  const ranges=geometry.userData.sourceRanges;
  if (ranges!==undefined && !Array.isArray(ranges)) throw new TypeError('sourceRanges 배열이 필요해');
  for (const r of [...(ranges??[]),...geometry.groups]) validateRange(r,count);
  const xmin=Math.min(...points.map(p=>p[0])), xmax=Math.max(...points.map(p=>p[0]));
  const zmin=Math.min(...points.map(p=>p[1])), zmax=Math.max(...points.map(p=>p[1]));
  // Float32 월드 경계 반올림을 다시 절개해 미세 면을 늘리지 않아. 원래 정점은 이동시키지 않아.
  const epsilon=p.array instanceof Float32Array ? Math.max(1,Math.abs(xmin),Math.abs(xmax),Math.abs(zmin),Math.abs(zmax))*2**-23 : EPS;
  const arrays=attrs.map(()=>[]), prefix=[0]; let changed=false;
  function emit(triangle) {
    for(const vertex of triangle) {
      let offset=0;
      for(let i=0;i<attrs.length;i++) {
        for(let k=0;k<attrs[i].itemSize;k++) arrays[i].push(vertex[offset++]);
      }
    }
  }
  const positionValue = value => p.array instanceof Float32Array ? Math.fround(value) : value;
  function emitPolygon(polygon) {
    for(let i=1;i+1<polygon.length;i++) {
      const tri=[polygon[0],polygon[i],polygon[i+1]];
      if(triangleAreaSquared(...tri.map(v=>v.slice(0,3).map(positionValue)))>1e-24) emit(tri);
    }
  }
  for(let i=0;i<count;i+=3) {
    const triangle=[0,1,2].map(k => {
      const j=index?index.getX(i+k):i+k, values=[];
      for(const a of attrs) for(let c=0;c<a.itemSize;c++) values.push(a.array[j*a.itemSize+c]);
      return values;
    });
    let intersection=triangle;
    if(Math.max(...triangle.map(v=>v[0]))<xmin || Math.min(...triangle.map(v=>v[0]))>xmax || Math.max(...triangle.map(v=>v[2]))<zmin || Math.min(...triangle.map(v=>v[2]))>zmax) intersection=[];
    else for(const edge of edges) intersection=halfPlane(intersection,edge,true,epsilon);
    const centroid=intersection.length ? [0,1,2].map(k=>intersection.reduce((s,v)=>s+v[k],0)/intersection.length) : null;
    const hasArea=intersection.length>=3 && intersection.slice(1,-1).some((v,j)=>triangleAreaSquared(intersection[0],v,intersection[j+2])>1e-24);
    if(!hasArea || edges.some(e=>side(e,centroid)<=epsilon)) emit(triangle);
    else {
      changed=true; let remainder=triangle;
      // 각 edge의 바깥 조각을 한 번만 방출해. hole을 둘러싼 긴 삼각형도 겹침 없이 분할돼.
      for(const edge of edges) {
        emitPolygon(halfPlane(remainder,edge,false,epsilon));
        remainder=halfPlane(remainder,edge,true,epsilon);
      }
    }
    prefix.push(arrays[0].length/3);
  }
  if(!changed) { const result=geometry.clone(); result.userData=structuredClone(geometry.userData); return result; }
  const result=new THREE.BufferGeometry(); result.name=geometry.name; result.userData=structuredClone(geometry.userData);
  for(let i=0;i<attrs.length;i++) {
    const source=attrs[i], a=new THREE.BufferAttribute(new source.array.constructor(arrays[i]),source.itemSize,source.normalized);
    a.name=source.name; a.setUsage(source.usage); a.gpuType=source.gpuType; result.setAttribute(names[i],a);
  }
  const remap=r=>({...r,start:prefix[r.start/3],count:prefix[(r.start+r.count)/3]-prefix[r.start/3]});
  for(const group of geometry.groups) { const r=remap(group); if(r.count)result.addGroup(r.start,r.count,r.materialIndex); }
  if(ranges) result.userData.sourceRanges=ranges.flatMap(r=>{
    if(r.triangleStart===undefined || r.derived===true) { const mapped=remap(r); return mapped.count?[mapped]:[]; }
    return Array.from({length:r.count/3},(_,j)=>({
      ...r,derived:true,triangleStart:r.triangleStart+j,triangleCount:1,start:prefix[r.start/3+j],count:prefix[r.start/3+j+1]-prefix[r.start/3+j],
    })).filter(r=>r.count);
  });
  result.computeBoundingBox(); result.computeBoundingSphere();
  return result;
}

// 개구부 안에는 실제 tread만 사용해. 입구/미지 하부 안전 경계를 해제하는 API가 아니야.
export function createStairSupportHeight(baseHeight, {points,stairSupports} = {}) {
  if(typeof baseHeight!=='function') throw new TypeError('원본 보행면 sampler가 필요해');
  const edges=apertureEdges(points);
  if(!Array.isArray(stairSupports)) throw new TypeError('실제 tread 지지면 배열이 필요해');
  const supports=stairSupports.map(s=>{
    const b=s?.boundsXZ;
    if(!Array.isArray(b) || b.length!==4 || !b.every(Number.isFinite) || b[0]>=b[2] || b[1]>=b[3] || !Number.isFinite(s.y)
      || [[b[0],0,b[1]],[b[2],0,b[1]],[b[2],0,b[3]],[b[0],0,b[3]]].some(p=>edges.some(e=>side(e,p)<-EPS))) {
      throw new RangeError('개구부 안의 유효한 실제 tread bounds/Y가 필요해');
    }
    return {boundsXZ:b.slice(),y:s.y};
  });
  return (x,z)=>{
    if(!Number.isFinite(x) || !Number.isFinite(z)) return null;
    if(edges.some(e=>side(e,[x,0,z])<=EPS)) return baseHeight(x,z);
    let top=null;
    for(const {boundsXZ:[x0,z0,x1,z1],y} of supports) {
      if(x>=x0 && x<=x1 && z>=z0 && z<=z1) top=top===null?y:Math.max(top,y);
    }
    return top;
  };
}
