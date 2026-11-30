import * as THREE from './assets/vendor/three/build/three.module.js';
import {supportedRoofFixtures} from './namba-map-surfaces.mjs';

const protectedFronts=new Map([[161880871,1],[222964062,-1],[222964052,-1],[174743244,1],[175002340,-1],[174743640,-1],[174744227,-1],[222963549,-1]]);
// shortcut: 개별 입면 실측값이 없는 건물은 사진 참고 유형과 결정적 배치야. 개별 조사 시 프로필을 교체해.
export function buildingProfile(b){
 let hash=2166136261;for(const c of String(b.gmlId??b.osmId??''))hash=Math.imul(hash^c.charCodeAt(0),16777619)>>>0;
 const height=b.height.meters;if(!Number.isFinite(height)||!Number.isFinite(b.baseY))throw new Error('건물 높이·표고가 유효하지 않아');
 return {materialIndex:hash%12,floorHeight:Math.min(3.7,Math.max(3,height/Math.max(1,Math.round(height/3.3)))),seed:hash/4294967295};
}
export function applyCityFacade(g,b,{detailed=false,finish=false}={}){
 const p=g.attributes.position,n=g.attributes.normal,profile=buildingProfile(b),count=p.count;
 const facadeUv=new Float32Array(count*2),info=new Float32Array(count*4),bounds=new Float32Array(count*2),uv=new Float32Array(count*2);
  const upgrade=finish&&!b.name;
 let min=Infinity,max=-Infinity;
 for(let i=0;i<count;i++){
  const u=n.getZ(i)*p.getX(i)-n.getX(i)*p.getZ(i),v=p.getY(i)-b.baseY;
  facadeUv.set([u,v],i*2);uv.set([u/2.1,p.getY(i)/2.1],i*2);min=Math.min(min,u);max=Math.max(max,u);
  const direction=protectedFronts.get(Number(b.osmId)),protectedFace=direction!==undefined&&n.getZ(i)*direction>.7;
  info.set([profile.seed,profile.floorHeight,b.height.meters,detailed||protectedFace||b.height.meters<3||Math.abs(n.getY(i))>.25?0:upgrade?2:1],i*4);
 }
 for(let i=0;i<count;i++)bounds.set([min,max],i*2);
 for(const [name,array,size] of [['uv',uv,2],['facadeUv',facadeUv,2],['facadeInfo',info,4],['facadeBounds',bounds,2]])g.setAttribute(name,new THREE.BufferAttribute(array,size));
 return g;
}
const vertexDecl='attribute vec2 facadeUv; attribute vec4 facadeInfo; attribute vec2 facadeBounds; varying vec2 vFacadeUv; varying vec4 vFacadeInfo; varying vec2 vFacadeBounds;';
const fragmentDecl=`
uniform float cityNight;
varying vec2 vFacadeUv; varying vec4 vFacadeInfo; varying vec2 vFacadeBounds;
float cityHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float cityRect(vec2 p,vec2 lo,vec2 hi,vec2 aa){vec2 a=smoothstep(lo-aa,lo+aa,p),b=1.0-smoothstep(hi-aa,hi+aa,p);return a.x*a.y*b.x*b.y;}
`;
const windowCode=`
vec3 cityWallLift=pow(diffuseColor.rgb,vec3(.66));diffuseColor.rgb=cityWallLift*mix(1.,.7,cityNight);
float buildingSeed=floor(vFacadeInfo.x*1023.0+.5);
float floorIndex=floor(vFacadeUv.y/vFacadeInfo.y);
float floorSeed=buildingSeed*1000.0+floorIndex*7.0;
 float bayWidth=mix(1.65,1.46+mod(buildingSeed,4.0)*.26,step(1.5,vFacadeInfo.w));
 vec2 cityCell=vec2(vFacadeUv.x/bayWidth+floorSeed/128.0,vFacadeUv.y/vFacadeInfo.y);
vec2 cityPart=fract(cityCell);
vec2 cityAA=max(fwidth(cityCell),vec2(.006));
float cityDetail=1.0-smoothstep(.12,.60,max(cityAA.x,cityAA.y));
float cityWallEdge=step(vFacadeBounds.x+.42,vFacadeUv.x)*step(vFacadeUv.x,vFacadeBounds.y-.42);
float cityHeightGate=step(3.5,vFacadeUv.y)*step(vFacadeUv.y,vFacadeInfo.z-1.05);
 float cityGeneric=min(vFacadeInfo.w,1.0);
 float cityGate=cityWallEdge*cityHeightGate*cityGeneric;
float cityMullion=1.0-smoothstep(.009-cityAA.x,.017+cityAA.x,abs(cityPart.x-.5));
 float windowDist=bayWidth/vFacadeInfo.y*0.22;
float mullionGates=smoothstep(windowDist*.6,windowDist*1.4,abs(cityPart.x-.5));
float cityWindowMask=mix(.33,cityRect(cityPart,vec2(.15,.25),vec2(.85,.82),cityAA)*(1.0-cityMullion)*mullionGates,cityDetail)*cityGate;
float floorOdd=mod(floorIndex,2.0);
float floorLit=step(.5,floorOdd)*cityWindowMask;
float cityRoom=mix(.62,cityHash(floor(cityCell)+floorSeed),cityDetail);
vec3 cityGlass=mix(vec3(.155,.19,.225),vec3(.235,.275,.30),cityRoom)*mix(1.,.16,cityNight);
 vec3 cityFrame=vec3(.46,.47,.45)*mix(1.,.42,cityNight);
 float cityOuter=cityRect(cityPart,vec2(.12,.22),vec2(.88,.85),cityAA)*cityGate;
 if(vFacadeInfo.w>1.5){
  float finish=cityDetail*step(3.5,vFacadeUv.y);
  vec2 joints=vFacadeUv/vec2(.62,.28);
  joints.x+=mod(floor(joints.y),2.0)*.5;
  vec2 jointEdge=min(fract(joints),1.0-fract(joints));
  vec2 jointWidth=max(fwidth(vFacadeUv/vec2(.62,.28)),vec2(.001));
  vec2 grout=1.0-smoothstep(vec2(.018),vec2(.018)+jointWidth,jointEdge);
  diffuseColor.rgb*=1.0-finish*.21*max(grout.x,grout.y);
  float sill=1.0-smoothstep(.030,.058+cityAA.y,abs(cityPart.y-.245));
  float head=smoothstep(.68,.82,cityPart.y);
  float jamb=1.0-smoothstep(.15,.29+cityAA.x,min(cityPart.x,1.0-cityPart.x));
  cityFrame*=mix(1.0,.54+.70*sill-.20*head,cityDetail);
  vec3 reflectedSky=vec3(.085,.13,.18)*smoothstep(.3,.78,cityPart.y);
  cityGlass=mix(cityGlass,cityGlass*(.66-.28*max(head,jamb))+reflectedSky*(1.0-cityNight),cityDetail);
 }
diffuseColor.rgb=mix(diffuseColor.rgb,cityFrame,cityOuter);
diffuseColor.rgb=mix(diffuseColor.rgb,cityGlass,cityWindowMask);
float cityCurtain=step(.73,cityRoom)*smoothstep(.55,.82,cityPart.x);
diffuseColor.rgb+=vec3(.10,.105,.09)*cityWindowMask*cityCurtain;
 float groundGate=step(.25,vFacadeUv.y)*(1.0-step(3.15,vFacadeUv.y))*cityWallEdge*cityGeneric;
vec2 groundCell=vec2(vFacadeUv.x/3.2+floorSeed/128.0,vFacadeUv.y/3.2);
vec2 groundPart=fract(groundCell);
float shopHash=cityHash(vec2(floor(groundCell.x)+floorSeed,floor(groundCell.y)*.37));
float cityGroundMask=cityRect(groundPart,vec2(.08,.09),vec2(.92,.92),max(fwidth(groundCell),vec2(.006)))*groundGate;
vec3 shopGlass=mix(vec3(.10,.108,.115),vec3(.17,.176,.182),step(.5,shopHash));
vec3 shopPaint=shopHash<.22?vec3(.132,.178,.286):shopHash<.42?vec3(.146,.238,.176):shopHash<.62?vec3(.324,.182,.092):shopHash<.8?vec3(.094,.099,.116):vec3(.262,.105,.114);
float shopBand=cityRect(groundPart,vec2(.08,.62),vec2(.92,.80),max(fwidth(groundCell),vec2(.006)))*groundGate;
float shopDoor=cityRect(groundPart,vec2(.40,.09),vec2(.60,.60),max(fwidth(groundCell),vec2(.006)))*groundGate;
diffuseColor.rgb=mix(diffuseColor.rgb,shopGlass,cityGroundMask);
diffuseColor.rgb=mix(diffuseColor.rgb,shopPaint,shopBand);
 diffuseColor.rgb=mix(diffuseColor.rgb,shopPaint*.62,shopDoor*step(.45,shopHash));
 float baseTrim=step(1.5,vFacadeInfo.w)*step(.02,vFacadeUv.y)*(1.0-smoothstep(.16,.31,vFacadeUv.y));
 diffuseColor.rgb*=1.0-.26*baseTrim;
float acZone=step(vFacadeUv.y,vFacadeInfo.z*.85)*step(vFacadeUv.y,vFacadeInfo.z*.95)*cityGate;
float acSeed=buildingSeed*31.0+floorIndex*0.17;
float acGate=cos(vFacadeUv.x*6.283+acSeed)*0.5+.5 > .02 ? 0.0 : 1.0;
float acMask=acZone*acGate;
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.30,.305,.30)*mix(1.,.42,cityNight),acMask*0.6);
`

export function createFacadeMaterials(materials,nightUniform){
 const styles=[['plastered_wall','#e0dcd1'],['rectangular_facade_tiles','#dfd9ce'],['concrete_tile_facade','#d5d5ce'],['rectangular_facade_tiles','#a99a88'],['plastered_wall','#c8c2b5'],['concrete_tile_facade','#a9b2b6'],['plastered_wall','#b3ab9c'],['rectangular_facade_tiles','#c2b39f'],['concrete_tile_facade','#9aa0a6'],['plastered_wall','#d6cfbf'],['rectangular_facade_tiles','#8f8a80'],['concrete_tile_facade','#bfbcae']];
 return styles.map(([name,color],i)=>{
  const src=materials[name]||{};const off=(i*0.377)%1;
  const cl=o=>o&&Object.assign(o.clone(),{offset:new THREE.Vector2(off,(off*1.7+i*0.29)%1)});
  const m=new THREE.MeshStandardMaterial({...src,map:cl(src.map),normalMap:cl(src.normalMap),roughnessMap:cl(src.roughnessMap),color,roughness:[.82,.78,.86,.9][i%4],normalScale:new THREE.Vector2(.15,.15),envMapIntensity:.8});
  m.name='city-facade-'+name;m.userData.estimatedFacade=true;
  m.onBeforeCompile=shader=>{
   shader.uniforms.cityNight=nightUniform;
   shader.vertexShader=vertexDecl+'\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvFacadeUv=facadeUv; vFacadeInfo=facadeInfo; vFacadeBounds=facadeBounds;');
   shader.fragmentShader=fragmentDecl+'\n'+shader.fragmentShader
    .replace('#include <map_fragment>','#include <map_fragment>\n'+windowCode)
    .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.18,cityWindowMask);')
    .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor=mix(metalnessFactor,.42,cityWindowMask);')
    .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nnormal=normalize(mix(normal,nonPerturbedNormal,cityWindowMask));')
    .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\nfloat cityLit=step(.58,cityRoom); vec3 cityRoomLight=mix(vec3(.85,.59,.29),vec3(.58,.72,.78),step(.83,cityRoom)); totalEmissiveRadiance+=cityWindowMask*cityNight*cityLit*cityRoomLight*(.14+cityRoom*.45); totalEmissiveRadiance+=cityGroundMask*(.16+.84*cityNight)*mix(vec3(1.0,.64,.30),vec3(.78,.86,.88),step(.6,cityRoom))*(.10+cityRoom*.17);vec3 shopSign=shopHash<.25?vec3(1.0,.72,.40):shopHash<.5?vec3(.42,.86,.80):shopHash<.75?vec3(.95,.42,.36):vec3(.86,.86,.92);totalEmissiveRadiance+=shopBand*(.10+.90*cityNight)*shopSign*.20;totalEmissiveRadiance+=shopDoor*(.08+.92*cityNight)*vec3(1.0,.82,.55)*(.07+.08*step(.5,shopHash));');
  };
   m.customProgramCacheKey=()=> 'namba-city-facade-v7';return m;
 });
}

// shortcut: 개별 조사 없는 일반 동용 결정적 생활 디테일(실외기·배관·옥상 설비·女儿牆). 동별 조사·LOD2 지붕이 있는 건물은 skipIds로 제외해.
export function createGenericLivedInDetails(data,{skipIds=new Set(),limit=40000}={}){
 const matrices=[],parts=[],records=[],omittedParts={},seen=new Set(),temp=new THREE.Object3D();let buildingId=null;
 const hash=(...n)=>{let h=0;for(const v of n)h=Math.imul(h^Math.round(v*1e4)+1,2654435761)>>>0;return (h%1e6)/1e6;};
 function place(x,y,z,rotY,w,h,d,key){const identity=buildingId+':'+key+':'+[x,y,z,rotY,w,h,d].map(v=>v.toFixed(4)).join(',');if(seen.has(identity))return;seen.add(identity);if(matrices.length>=limit){omittedParts[key]=(omittedParts[key]??0)+1;return;}temp.position.set(x,y,z);temp.rotation.set(0,rotY,0);temp.scale.set(w,h,d);temp.updateMatrix();matrices.push(temp.matrix.clone());parts.push(key);records.push({buildingId,name:key});}
 function centroid(b){const p=[0,0,0];let n=0;for(const s of b.surfaces)for(const q of s.rings.flat())if(s.kind!=='RoofSurface'){p[0]+=q[0];p[2]+=q[2];n++;}return n?[p[0]/n,p[2]/n]:null;}
 // 지붕은 모든 동을 먼저 처리해 앞 동의 반복 벽면 때문에 뒤 구역이 누락되지 않게 해.
 for(const phase of ['roof','wall'])for(const b of data.buildings){
  if(skipIds.has(b.gmlId)||!(b.height.meters>=6))continue;
  buildingId=b.gmlId;
  const {seed,floorHeight}=buildingProfile(b),base=b.baseY,top=base+b.height.meters,c=centroid(b);
  if(phase==='roof'){
  for(const {name,x,y,z,w,h,d}of supportedRoofFixtures(b))place(x,y,z,0,w,h,d,name);
  const roofEdges=new Map();
  if(b.height.meters>=8)for(const s of b.surfaces.filter(s=>s.kind==='RoofSurface'))for(const ring of s.rings)for(let i=0;i+1<ring.length;i++){
   const a=ring[i],q=ring[i+1],dx=q[0]-a[0],dz=q[2]-a[2],len=Math.hypot(dx,dz);
   if(len<1||Math.abs(q[1]-a[1])>1e-5)continue;
   const key=[a.map(v=>v.toFixed(3)).join(','),q.map(v=>v.toFixed(3)).join(',')].sort().join('|');
   if(roofEdges.has(key))roofEdges.get(key).count++;else roofEdges.set(key,{a,q,dx,dz,len,count:1});
  }
  for(const {a,q,dx,dz,len,count}of roofEdges.values())if(count===1)place((a[0]+q[0])/2,a[1]+.07,(a[2]+q[2])/2,-Math.atan2(dz,dx),len,.14,.12,'roof-coping');
  continue;
  }
  b.surfaces.forEach((s,si)=>{
   const ring=s.rings[0];if(!ring||ring.length<2)return;
   if(s.kind!=='WallSurface')return;
   for(let i=0;i+1<ring.length;i++){
    const a=ring[i],q2=ring[i+1],dx=q2[0]-a[0],dz=q2[2]-a[2];
    if(Math.abs(q2[1]-a[1])>.08||Math.hypot(dx,dz)<2)continue;
    const len=Math.hypot(dx,dz),ux=dx/len,uz=dz/len;let nx=uz,nz=-ux;
    if(c&&((a[0]+q2[0])/2-c[0])*nx+((a[2]+q2[2])/2-c[1])*nz<0){nx=-nx;nz=-nz;}
    const rotY=Math.atan2(nx,nz),wallY=(a[1]+q2[1])/2,u0=Math.round(wallY/floorHeight);
    if(Math.abs(wallY-base-u0*floorHeight)<.3){
     for(let f=u0;f*floorHeight+base+1.2<top;f++){const y=base+f*floorHeight+.42;if(y<base+3.5)continue;
      for(let bay=0;bay*3.3+1.7<len-.4;bay++)if(hash(seed,si,f,bay)>.62)place(a[0]+ux*(bay*3.3+1.7)+nx*.11,y,a[2]+uz*(bay*3.3+1.7)+nz*.11,rotY,.55,.42,.2,'outdoor-unit');}
     if(hash(seed,si,9)>.45)place(a[0]+nx*.08,(base+top)/2-.1,a[2]+nz*.08,rotY,.1,top-base-.5,.1,'drain-pipe');
    }
   }
  });

 }
 const material=new THREE.MeshStandardMaterial({color:'#8f938e',metalness:.45,roughness:.62,envMapIntensity:.7});
 const mesh=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),material,matrices.length||1);
 if(!matrices.length){mesh.visible=false;mesh.count=0;}
 for(let i=0;i<matrices.length;i++)mesh.setMatrixAt(i,matrices[i]);
 mesh.instanceMatrix.needsUpdate=true;mesh.count=matrices.length;mesh.computeBoundingSphere();mesh.receiveShadow=true;
 mesh.name='generic-livedin-details';mesh.userData={estimatedDetailPlacement:true,parts,records,omittedParts,count:matrices.length};
 return mesh;
}

export function walkwayGeometry(feature,water,heightAt){
 const positions=[],uv=[],edge=water;
 function clearance(p){let inside=false,distance=Infinity;for(let i=0,j=edge.length-1;i<edge.length;j=i++){
  const a=edge[j],b=edge[i],dx=b[0]-a[0],dz=b[1]-a[1],len=dx*dx+dz*dz,t=len?Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dz)/len)):0;
  distance=Math.min(distance,Math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dz));if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])inside=!inside;
 }return inside?-1:distance;}
 const samples=[];
 for(let i=0;i<feature.points.length-1;i++){
  const a=feature.points[i],b=feature.points[i+1],length=Math.hypot(b[0]-a[0],b[1]-a[1]);if(length<1e-6)continue;
  if(!samples.length)samples.push({point:a,along:0});
  const steps=Math.ceil(length/2),along=samples.at(-1).along;
  for(let j=1;j<=steps;j++)samples.push({point:[a[0]+(b[0]-a[0])*j/steps,a[1]+(b[1]-a[1])*j/steps],along:along+length*j/steps});
 }
 const sections=samples.map((s,i)=>{
  const p=samples[Math.max(0,i-1)].point,q=samples[Math.min(samples.length-1,i+1)].point,c=s.point;
  const normal=(a,b)=>{const length=Math.hypot(b[0]-a[0],b[1]-a[1]);return[(b[1]-a[1])/length,-(b[0]-a[0])/length];};
  const before=i?normal(p,c):normal(c,q),after=i<samples.length-1?normal(c,q):before;
  let nx=before[0]+after[0],nz=before[1]+after[1],length=Math.hypot(nx,nz);
  if(length<1e-6){[nx,nz]=after;length=1;}nx/=length;nz/=length;
  const dry=Math.min(clearance(c),clearance([(p[0]+c[0])/2,(p[1]+c[1])/2]),clearance([(q[0]+c[0])/2,(q[1]+c[1])/2]))-.05;
  const span=Math.min(i?Math.hypot(c[0]-p[0],c[1]-p[1]):Infinity,i<samples.length-1?Math.hypot(q[0]-c[0],q[1]-c[1]):Infinity);
  const reach=.45*span/Math.max(1e-6,Math.abs(nx*before[1]-nz*before[0]),Math.abs(nx*after[1]-nz*after[0]));
  const half=Math.min(feature.width/2/Math.max(.5,Math.abs(nx*after[0]+nz*after[1])),dry,reach);
  const corners=[1,-1].map(sign=>[c[0]+nx*half*sign,c[1]+nz*half*sign]);
  return{...s,half,corners,heights:corners.map(p=>heightAt(...p))};
 });
 // 한 이음의 단면을 양쪽 조각이 공유해야 굴절·폭 변화에 틈이 생기지 않아.
 for(let i=0;i<sections.length-1;i++){
  const a=sections[i],b=sections[i+1],corners=[...a.corners,...b.corners],heights=[...a.heights,...b.heights];
  if(a.half<=0||b.half<=0||clearance([(a.point[0]+b.point[0])/2,(a.point[1]+b.point[1])/2])<=.05||heights.some(h=>!Number.isFinite(h)))continue;
  const up=(i,j,k)=>(corners[j][1]-corners[i][1])*(corners[k][0]-corners[i][0])-(corners[j][0]-corners[i][0])*(corners[k][1]-corners[i][1]);
  const triangles=up(0,1,2)>0&&up(1,3,2)>0?[0,1,2,1,3,2]:[0,1,3,0,3,2];
  for(const k of triangles){const s=k<2?a:b;positions.push(corners[k][0],heights[k]+.125,corners[k][1]);uv.push((k%2)*s.half*2,s.along);}
 }
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));if(positions.length)g.computeVertexNormals();return g;
}
function clip(a,b,box){
 let lo=0,hi=1;
 for(let axis=0;axis<2;axis++){
  const d=b[axis]-a[axis],min=box[axis],max=box[axis+2];
  if(Math.abs(d)<1e-12){if(a[axis]<min||a[axis]>max)return null;continue;}
  let s=(min-a[axis])/d,t=(max-a[axis])/d;if(s>t)[s,t]=[t,s];lo=Math.max(lo,s);hi=Math.min(hi,t);if(lo>=hi)return null;
 }
 return [lo,hi];
}
export function bankSegments(data){
 const result=[],boxes=data.bridges.map(b=>{const xs=b.points.map(p=>p[0]),zs=b.points.map(p=>p[1]);return [Math.min(...xs)-.65,Math.min(...zs)-.65,Math.max(...xs)+.65,Math.max(...zs)+.65];});
 const points=data.water.points;
 for(let i=0;i<points.length-1;i++){
  const a=points[i],b=points[i+1],len=Math.hypot(b[0]-a[0],b[1]-a[1]);if(len<.5||Math.abs(b[0]-a[0])/len<.7)continue;
  const extent=clip(a,b,data.bounds);if(!extent)continue;let spans=[extent];
  for(const box of boxes){const cut=clip(a,b,box);if(!cut)continue;spans=spans.flatMap(([lo,hi])=>{if(cut[1]<=lo||cut[0]>=hi)return [[lo,hi]];return [[lo,Math.min(hi,cut[0])],[Math.max(lo,cut[1]),hi]].filter(([s,t])=>(t-s)*len>.25);});}
  for(const [lo,hi] of spans)result.push([lo,hi].map(t=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]));
 }
 return result;
}
export function createRiverwalkDetails(data,heightAt,waterY=-1.8,stoneMaps={},copingGeometry){
 const group=new THREE.Group();group.name='riverwalk-skin-details';const segments=bankSegments(data),metal=[],stone=[],plates=[],tmp=new THREE.Object3D(),axis=new THREE.Vector3(0,0,1);
 const height=p=>Math.max(waterY+.4,heightAt(p[0],p[1])??0);
 function box(list,p,w,h,d){tmp.position.set(...p);tmp.rotation.set(0,0,0);tmp.scale.set(w,h,d);tmp.updateMatrix();list.push(tmp.matrix.clone());}
 function beam(list,a,b,yA,yB,w,h){const p=new THREE.Vector3(a[0],yA,a[1]),q=new THREE.Vector3(b[0],yB,b[1]);tmp.position.copy(p).add(q).multiplyScalar(.5);const delta=q.sub(p);tmp.quaternion.setFromUnitVectors(axis,delta.clone().normalize());tmp.scale.set(w,h,delta.length());tmp.updateMatrix();list.push(tmp.matrix.clone());}
 for(const [a,b] of segments){
  const length=Math.hypot(b[0]-a[0],b[1]-a[1]),at=t=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t],count=Math.ceil(length/2.5);
  for(let j=0;j<=count;j++){const p=at(j/count),y=height(p);box(metal,[p[0],y+.57,p[1]],.065,1.04,.065);box(plates,[p[0],y+.06,p[1]],.16,.025,.16);}
  for(let j=0;j<count;j++){const p=at(j/count),q=at((j+1)/count),yp=height(p),yq=height(q);for(const [offset,size] of [[1.07,.055],[.72,.031],[.37,.031]])beam(metal,p,q,yp+offset,yq+offset,size,size);}
  const slabs=Math.ceil(length/.95);for(let j=0;j<slabs;j++){const p=at((j+.012)/slabs),q=at((j+.988)/slabs);beam(stone,p,q,height(p)+.065,height(q)+.065,.34,.09);}
 }
 const railMat=new THREE.MeshStandardMaterial({color:'#a0a59e',metalness:.85,roughness:.24,envMapIntensity:.9}),stoneMat=new THREE.MeshStandardMaterial({...stoneMaps,color:'#b6b4a8',roughness:.86,normalScale:new THREE.Vector2(.14,.14)}),plateMat=new THREE.MeshStandardMaterial({color:'#717773',metalness:.7,roughness:.4});
 for(const [list,material] of [[metal,railMat],[stone,stoneMat],[plates,plateMat]])if(list.length){const m=new THREE.InstancedMesh(list===stone&&copingGeometry?copingGeometry:new THREE.BoxGeometry(1,1,1),material,list.length);if(list===stone)m.name='riverbank-coping-stones';for(let i=0;i<list.length;i++)m.setMatrixAt(i,list[i]);m.instanceMatrix.needsUpdate=true;m.computeBoundingSphere();m.receiveShadow=true;group.add(m);}
 group.userData={bankSegments:segments.length,estimatedDetailPlacement:true};return group;
}
