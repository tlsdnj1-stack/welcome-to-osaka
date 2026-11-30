// owner 없는 라벨의 점은 정적이야. 거리·투영·가림 판정은 호출부에 그대로 남겨.
export function createLabelCandidates(labels){
 const size=40,buckets=new Map(),always=[],ranges=new Float64Array(labels.length);let radius=0,previous=new Set(labels.map((_,i)=>i));
 labels.forEach((l,i)=>{
  const d=l.maxDistance??42,p=l.point;
  // 큰 범위를 격자 전체 조회로 바꾸지 않고 소수의 예외만 직접 검사해.
  if(l.owner||!Number.isFinite(d)||d>size*16||!Number.isFinite(p?.x)||!Number.isFinite(p?.z)){always.push(i);return;}
  radius=Math.max(radius,d);ranges[i]=d*d;const key=Math.floor(p.x/size)+','+Math.floor(p.z/size);if(!buckets.has(key))buckets.set(key,[]);buckets.get(key).push(i);
 });
 return position=>{
  if(!Number.isFinite(position.x)||!Number.isFinite(position.z)){previous=new Set(labels.map((_,i)=>i));return labels;}
  const current=new Set(always);
  for(let x=Math.floor((position.x-radius)/size);x<=Math.floor((position.x+radius)/size);x++)for(let z=Math.floor((position.z-radius)/size);z<=Math.floor((position.z+radius)/size);z++)for(const i of buckets.get(x+','+z)??[]){const p=labels[i].point,dx=position.x-p.x,dz=position.z-p.z;if(dx*dx+dz*dz<=ranges[i])current.add(i);}
  const ids=new Set([...previous,...current]);previous=current;return [...ids].sort((a,b)=>a-b).map(i=>labels[i]);
 };
}
