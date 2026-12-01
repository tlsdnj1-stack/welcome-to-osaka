import * as THREE from './assets/vendor/three/build/three.module.js';
import {surfaceGeometry,supportedRoofFixtures} from './namba-map-surfaces.mjs';
import {batchAvatarParts} from './namba-avatar-batching.mjs';
import {pointInPolygon} from './namba-explorer.mjs';
import {bankSegments} from './namba-city-skin.mjs';
import {glicoThreeBuildingIds} from './namba-glico-three.mjs';
import {createWallSkin} from './namba-wall-skins.mjs';
import {createGlicoSourceFronts,sourceFronts,authoredInferredFronts,sourceFrontApertures} from './namba-glico-100m-specific.mjs';
import {fictionalShopName} from './namba-shop-names.mjs';
function strHash(s){let h=2166136261;for(const ch of String(s))h=((h^ch.codePointAt(0))*16777619)>>>0;return h;}

const wallTriangleCache=new WeakMap();

// 생성기의 비중첩 벽 다각형을 사각형으로 잘라 구멍·단차를 포함한 전체 지지를 확인해.
function wallSupportsBox(region,u,y,width,height){
 if(![u,y,width,height].every(Number.isFinite)||width<=0||height<=0)return false;
 if(!wallTriangleCache.has(region)){
  const triangles=[];
  for(const polygon of region.polygons){
   const rings=polygon.map(ring=>{
    const points=ring.map(([x,y])=>new THREE.Vector2(x,y));
    if(points.length>1&&points[0].equals(points.at(-1)))points.pop();
    return points;
   });
   const indices=THREE.ShapeUtils.triangulateShape(rings[0],rings.slice(1)),points=rings.flat();
   for(const indicesOfTriangle of indices)triangles.push(indicesOfTriangle.map(i=>[points[i].x,points[i].y]));
  }
  wallTriangleCache.set(region,triangles);
 }
 const bounds=[[0,u-width/2,1],[0,u+width/2,-1],[1,y-height/2,1],[1,y+height/2,-1]];
 let area=0;
 for(const triangle of wallTriangleCache.get(region)){
  let clipped=triangle;
  for(const[axis,edge,sign]of bounds){
   const output=[];
   for(let i=0;i<clipped.length;i++){
    const a=clipped[i],b=clipped[(i+1)%clipped.length],insideA=(a[axis]-edge)*sign>=0,insideB=(b[axis]-edge)*sign>=0;
    if(insideA)output.push(a);
    if(insideA!==insideB){const t=(edge-a[axis])/(b[axis]-a[axis]);output.push([a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])]);}
   }
   clipped=output;
   if(!clipped.length)break;
  }
  area+=Math.abs(clipped.reduce((sum,p,i)=>{const q=clipped[(i+1)%clipped.length];return sum+p[0]*q[1]-q[0]*p[1];},0))/2;
 }
 return Math.abs(area-width*height)<=1e-8*Math.max(1,width*height);
}

// shortcut: 추정 간판은 실제 벽의 꼭짓점 경계 후보에서만 탐색해. 실측 간판 자료가 생기면 개별 도안으로 교체해.
function signBounds(r,u,y,width,height){
 const points=[];for(const du of[-width/2,width/2])for(const dy of[-height/2,height/2])for(const depth of[.12,.68])points.push(new THREE.Vector3(r.origin[0]+r.tangent[0]*(u+du)+r.normal[0]*depth,y+dy,r.origin[1]+r.tangent[1]*(u+du)+r.normal[1]*depth));
 return new THREE.Box3().setFromPoints(points);
}
function fitWallSign(regions,width,height,occupied=null){
 for(const r of regions){
  if(r.reservation)continue;
  const points=r.polygons.flat(2),us=points.map(p=>p[0]),ys=points.map(p=>p[1]);
  const left=Math.min(...us),right=Math.max(...us),bottom=Math.min(...ys),top=Math.max(...ys);
  if(right-left<width+.04||top-bottom<height+.04)continue;
  const xs=[left+width/2+.02,right-width/2-.02,(left+right)/2,...us.flatMap(u=>[u+width/2+.02,u-width/2-.02])];
  const levels=[top-height/2-.02,...ys.flatMap(y=>[y-height/2-.02,y+height/2+.02]),(bottom+top)/2].sort((a,b)=>b-a);
  for(const y of new Set(levels))for(const u of new Set(xs)){
   if(u-width/2<left||u+width/2>right||y-height/2<bottom||y+height/2>top)continue;
   if(occupied&&signBounds(r,u,y,width,height).intersectsBox(occupied))continue;
   if(wallSupportsBox(r,u,y,width,height))return{r,u,y};
  }
 }
 return null;
}

// shortcut: 일반 외관은 화면 재작업 중인 추정 초안이야. 건물별 자료·입면 검토 뒤 교체해.
export function createGlico100m(data,plan,heightAt,{surfaceMaterials={},adTextures={},hmEastSignPhoto}={}){
 if(plan.schemaVersion!==1||plan.buildings.length!==101)throw Error('100m 외관 장부가 유효하지 않습니다');
 const root=new THREE.Group();root.name='glico-100m-exteriors';
 const lookup=new Map(data.buildings.map(b=>[b.gmlId,b])),buckets=new Map(),cache=new Map(),parts=[],cellKeys=[],labels=[],litMaterials=[],claddingRegions=[],wallBuckets=new Map(),roofBuildingIds=[];
 const unit=new THREE.BoxGeometry(1,1,1),temp=new THREE.Object3D();
 const sourceSpecific=createGlicoSourceFronts(data,heightAt,{adTextures,surfaceMaterials,hmEastSignPhoto});
 const activeRiverFront=sourceSpecific.getObjectByName('nissou-river-source-front');
 function material(color,type='wall'){
  const key=color+':'+type;if(cache.has(key))return cache.get(key);
  const m=type.startsWith('wall-')?createWallSkin(type.slice(5),color,surfaceMaterials):new THREE.MeshStandardMaterial({color,roughness:type==='glass'?.24:type==='metal'?.37:.8,metalness:type==='metal'?.65:type==='glass'?.28:.04,emissive:type==='glass'||type==='sign'?color:type==='room'?'#f2cb92':'#000000',emissiveIntensity:0});
  m.userData.dayEnvironment=m.envMapIntensity;
  if(type==='glass'||type==='sign'||type==='room'){m.userData.type=type;litMaterials.push(m);}cache.set(key,m);return m;
 }
 const steel=material('#596465','metal'),frame=material('#aeb7b1','metal'),dark=material('#283637'),wood=material('#655342');
  function add(r,b,key,name,w,h,d,u,y,v,m){
  if(![w,h,d,u,y,v].every(Number.isFinite)||Math.min(w,h,d)<=0)throw Error('외관 치수가 유효하지 않습니다: '+key);
  const top=y+h/2;if(top>b.baseY+b.height.meters+.2)throw Error('공식 높이 상한 초과: '+key);
  temp.position.set(r.origin[0]+r.tangent[0]*u+r.normal[0]*v,y,r.origin[1]+r.tangent[1]*u+r.normal[1]*v);
  temp.rotation.set(0,Math.atan2(r.normal[0],r.normal[1]),0);temp.scale.set(w,h,d);temp.updateMatrix();
  if(!buckets.has(m))buckets.set(m,{matrices:[],records:[]});const bucket=buckets.get(m);
   const record={key,name,buildingId:b.gmlId,regionKey:r.key,top,status:'approved-inferred'};bucket.matrices.push(temp.matrix.clone());bucket.records.push(record);parts.push(record);
  }
  function lettering(r,b,c,u,y,depth,width,height,kind,copy,side=0){
   const [wx,wz]=r.normal,[nx,nz]=side?[wz*side,-wx*side]:r.normal;
   const x=r.origin[0]+r.tangent[0]*u+wx*depth+nx*Math.abs(side)*.072,z=r.origin[1]+r.tangent[1]*u+wz*depth+nz*Math.abs(side)*.072;
   const quad=[[-1,1],[1,1],[1,-1],[-1,-1]].map(([a,v])=>[x+nz*a*width/2,y+v*height/2,z-nx*a*width/2]);
   labels.push({id:`g100-${kind}-${labels.length}`,buildingId:b.gmlId,cellKey:c.key,...copy,fictional:true,placementEstimated:true,point:[x,y,z],normal:[nx,0,nz],quad,width,height,size:height*.75,color:'#fff4d6',facingThreshold:.16,surfaceLettering:true,maxDistance:48});
  }
  const westRiverBaseSurfaces=new Set([
   'poly-144089a6-e5c1-436b-8d31-9dd8ef71b793','poly-24dc41d3-e0e5-437c-af39-785f1a4f7f24',
   'poly-28ae8ada-4911-45de-a581-4045660a63f0','poly-7c76406f-589d-40a4-b96c-0cc4264e8933','poly-1cd2029b-8ca2-434f-874d-2f99c604993b',
  ]);
  for(const entry of plan.buildings){
  const b=lookup.get(entry.gmlId);if(!b)throw Error('장부의 원본 건물이 없습니다');
  const dedicatedSpec=sourceFronts.find(s=>s.buildingId===b.gmlId&&s.fullEnvelope);
    const replacements=new Map(sourceFronts.filter(s=>s.buildingId===b.gmlId&&(s.id!=='nissou-river'||activeRiverFront))
    .flatMap(s=>(s.replacedSurfaceIds??[]).map(id=>[id,s.replacedThroughY??Infinity])));
  const dedicated=!!dedicatedSpec||authoredInferredFronts.some(s=>s.buildingId===b.gmlId&&s.fullEnvelope),p=entry.design,wall=material(p.wall,'wall-'+p.cladding),accent=material(p.accent,'sign');
  roofBuildingIds.push(b.gmlId);
  if(!glicoThreeBuildingIds.includes(b.gmlId)){
   const edges=new Map();
   for(const surface of b.surfaces.filter(s=>s.kind==='RoofSurface'))for(const ring of surface.rings)for(let i=1;i<ring.length;i++){
    const a=ring[i-1],c=ring[i],len=Math.hypot(c[0]-a[0],c[2]-a[2]);if(len<.5||Math.abs(c[1]-a[1])>.15)continue;
    const key=[a.map(v=>v.toFixed(2)).join(','),c.map(v=>v.toFixed(2)).join(',')].sort().join('|');
    if(edges.has(key)){edges.get(key).count++;continue;}edges.set(key,{a,c,len,source:surface.sourceId,count:1});
   }
   for(const {a,c,len,source,count}of edges.values())if(count===1){
    const tx=(c[0]-a[0])/len,tz=(c[2]-a[2])/len,r={origin:[a[0],a[2]],tangent:[tx,tz],normal:[-tz,tx]};
    add(r,b,b.gmlId+':roof:'+source,'roof-coping',len,.08,.12,len/2,Math.min((a[1]+c[1])/2+.035,b.baseY+b.height.meters+.035),0,steel);
   }
   if(!dedicated){
    const r={origin:[0,0],tangent:[1,0],normal:[0,1]};
    for(const {name,index,x,y,z,w,h,d}of supportedRoofFixtures(b))add(r,b,b.gmlId+':'+name+index,name,w,h,d,x,y,z,name==='roof-unit-box'?dark:steel);
   }
  }
   let best=null,hasRiverBlade=false;
   for(const r of entry.regions){
     const replacedThroughY=Math.max(-Infinity,...r.sourceSurfaces.map(id=>replacements.get(id)??-Infinity));
     const westRiverBase=r.sourceSurfaces.some(s=>westRiverBaseSurfaces.has(s));
   const labelLevels=new Set();
   {const us=r.polygons[0].flat().map(q=>q[0]),u0=Math.min(...us),len=Math.max(...us)-u0;if(!best||len>best.len)best={r,len,u0};}
   // shortcut: 배관은 벽 끝 1본만, 브라켓 생략. 근접 품질 요구 시 3m 간격 지지대로 확장.
    if(!dedicated&&replacedThroughY===-Infinity&&b.height.meters>3.5){const pipeH=b.height.meters-.5;add(r,b,r.key+':pipe','drain-pipe',.09,pipeH,.1,.2,b.baseY+.2+pipeH/2,.17,steel);}
   if(!r.reservation){
    for(const rings of r.polygons){
     const world=rings.map(ring=>ring.map(([u,y])=>[r.origin[0]+r.tangent[0]*u+r.normal[0]*.025,y,r.origin[1]+r.tangent[1]*u+r.normal[1]*.025]));
     if(dedicatedSpec?.frontOpenings&&dedicatedSpec.frontSurfaceIds.some(id=>r.sourceSurfaces.includes(id)))world.push(...sourceFrontApertures(dedicatedSpec,heightAt(dedicatedSpec.front.x,dedicatedSpec.front.z)));
     const geo=surfaceGeometry(world);if(!geo)continue;
     // Float32 변환 뒤 얇은 조각이 뒤집히거나 면적0이 될 수 있어 최종 삼각형을 검사해.
     const pos=geo.attributes.position,order=[],a=new THREE.Vector3(),v=new THREE.Vector3(),w=new THREE.Vector3();
     for(let i=0;i<pos.count;i+=3){a.fromBufferAttribute(pos,i);v.fromBufferAttribute(pos,i+1).sub(a);w.fromBufferAttribute(pos,i+2).sub(a);v.cross(w);const dot=v.x*r.normal[0]+v.z*r.normal[1];if(!dot)continue;order.push(i,dot>0?i+1:i+2,dot>0?i+2:i+1);}
     if(!order.length){geo.dispose();continue;}geo.setIndex(order);
     for(let i=0;i<pos.count;i++)geo.attributes.normal.setXYZ(i,r.normal[0],0,r.normal[1]);geo.userData.regionKey=r.key;
     if(!wallBuckets.has(wall))wallBuckets.set(wall,[]);wallBuckets.get(wall).push(geo);
    }
    claddingRegions.push(r.key);
   }
   for(const c of r.cells){
     if(c.status!=='approved-inferred')continue;cellKeys.push(c.key);if(dedicated||c.bounds[3]<=replacedThroughY)continue;
    const [x0,y0,x1,y1]=c.bounds,w=x1-x0,h=y1-y0,u=(x0+x1)/2,y=(y0+y1)/2;
    const world=[r.origin[0]+r.tangent[0]*u+r.normal[0]*.6,r.origin[1]+r.tangent[1]*u+r.normal[1]*.6],ground=heightAt(...world);
    const a=(name,w,h,d,x,y,z,m)=>add(r,b,c.key,name,w,h,d,x,y,z,m);
    // 지면 아래 공식 기단은 창/문을 만들지 않고 실제 지붕 단차 내부에서 끝낸다.
    // 외벽은 공식 다각형 전체를 연결해 베이마다 벽 이음새가 생기지 않게 한다.
    const above=Number.isFinite(ground)?y1-ground:h;
    if(p.structure==='covered-arcade'){
     if(w<.22||h<.3)continue;
     for(const x of[x0+.055,x1-.055]){
      let spans=[[y0+.02,y1-.02]];
      // 공식 아케이드는 보존하고 사진 문양 앞에 겹치는 추정 보강대만 국소 분할해.
      for(const record of sourceFronts){
       const q=record.inferredRibClearance;if(!q)continue;const f=record.front;
       const dx=r.origin[0]+r.tangent[0]*x+r.normal[0]*.105-f.x,dz=r.origin[1]+r.tangent[1]*x+r.normal[1]*.105-f.z;
       const u=dx*f.nz-dz*f.nx,distance=dx*f.nx+dz*f.nz;
       const halfU=.0325*Math.abs(r.tangent[0]*f.nz-r.tangent[1]*f.nx)+.065*Math.abs(r.normal[0]*f.nz-r.normal[1]*f.nx);
       const halfD=.0325*Math.abs(r.tangent[0]*f.nx+r.tangent[1]*f.nz)+.065*Math.abs(r.normal[0]*f.nx+r.normal[1]*f.nz);
       if(u+halfU<q.u[0]||u-halfU>q.u[1]||distance+halfD<q.depth[0]||distance-halfD>q.depth[1])continue;
       const ground=heightAt(f.x,f.z),low=ground+q.bottom,high=ground+q.top;
       spans=spans.flatMap(([lo,hi])=>[[lo,Math.min(hi,low)],[Math.max(lo,high),hi]].filter(([lo,hi])=>hi-lo>.04));
      }
      for(const[lo,hi]of spans)a('arcade-roof-rib',.065,hi-lo,.13,x,(lo+hi)/2,.105,frame);
     }
     if(Math.abs(y0-(b.baseY+5.725))<.001)a('arcade-eaves-channel',Math.max(.04,w-.02),.12,.22,u,y0+.08,.11,steel);
     const ch=Math.min(.75,h*.22),cy=y1-.22-ch/2;
     if(Math.abs(y1-(b.baseY+b.height.meters-.025))<.001&&w>.3&&cy-ch/2>y0+.25){
      a('arcade-clerestory',w-.18,ch,.04,u,cy,.065,material('#93aaa6','glass'));
      for(const yy of[cy-ch/2,cy+ch/2])a('arcade-clerestory-frame',w-.12,.045,.10,u,yy,.10,frame);
     }
     continue;
    }
    if(w<.65||h<.8||above<.8){a('masonry-joint',Math.max(.04,w-.03),.018,.015,u,y,.065,steel);continue;}
     const low=Math.max(y0+.16,Number.isFinite(ground)?ground+.16:y0+.16),high=y1-.22;
     if(high-low<.6){a('masonry-joint',Math.max(.04,w-.03),.018,.015,u,y,.065,steel);continue;}
     if(westRiverBase&&high<5.4){
      // 실제 점포·출입구가 확인되지 않아 유리와 띠만 원본 면에 붙여.
      const hh=high-low,cy=(low+high)/2,gw=w-.18,pier=material('#928577','wall'),pane=material('#536469','glass');
      a('west-river-base-reveal',w-.02,hh+.18,.09,u,cy,.105,pier);
      a('west-river-base-glazing',gw,hh-.14,.04,u,cy,.17,pane);
      for(const x of [u-gw/2,u,u+gw/2])a('west-river-base-mullion',.044,hh,.09,x,cy,.2,steel);
      a('west-river-base-transom',gw,.049,.09,u,low+hh*.68,.21,steel);
      a('west-river-base-stone-sill',w-.03,.13,.24,u,low-.035,.17,pier);
      a('west-river-base-canopy',w-.025,.12,.30,u,high+.055,.17,steel);
      a('west-river-base-window-light',gw*.60,.048,.028,u,high-.13,.206,material('#bfa682','glass'));
      continue;
     }
     const isGround=Number.isFinite(ground)&&y0<ground+.8&&y1>ground+1.8;
    const tones=['#30595b','#475458','#625d50'],toneIndex=strHash(b.gmlId)%3,deviate=strHash(c.key);
    const glass=isGround||deviate%10>3?material(deviate%7===0?tones[(toneIndex+1)%3]:deviate%13===0?tones[(toneIndex+2)%3]:tones[toneIndex],'glass'):material(['#e9c98f','#d9c9ae','#a9b3b7'][strHash(c.key+'-roomt')%3],'room');
    const gw=w*(isGround?.88:p.windowWidth??(p.cladding==='metal'?.86:p.cladding==='stone'?.55:.7)),gh=(high-low)*(isGround?.91:p.windowHeight??.7),gy=isGround?(low+high)/2:(low+high)/2+.08;
    a(isGround?'store-glazing':'upper-window',gw,gh,.055,u,gy,.088,glass);
    for(const x of[u-gw/2,u+gw/2])a(isGround?'door-jamb':'window-jamb',.045,gh+.08,.095,x,gy,.105,frame);
    for(const yy of[gy-gh/2,gy+gh/2])a('window-transom',gw+.08,.045,.095,u,yy,.105,frame);
    const mullionCount=Math.max(p.mullions,Math.ceil(gw/2.4));for(let k=1;k<mullionCount;k++)a('mullion',.035,gh,.07,u-gw/2+gw*k/mullionCount,gy,.12,frame);
    if(gh>1.7)a('window-mid-rail',gw+.08,.04,.095,u,gy+gh*.28,.105,frame);
    if(Math.abs(y0-(b.baseY+c.level*p.floorHeight+.025))<.05)a('floor-sill',w,.075,p.sill,u,y0+.07,.08,steel);
    if(isGround){
     const dx=u+(p.entranceBay%2?-.22:.22)*gw;
     a('door-stile',.045,gh,.085,dx,gy,.15,frame);a('door-pull',.022,.32,.045,dx+.12,Math.max(low+.7,gy-.1),.20,steel);
      if(h>2.2){
       a('canopy',w,.095,p.awning,u,high-.08,p.awning/2+.03,steel);a('fascia',w,.36,.16,u,high+.1,.14,accent);
       if(w>1.05&&!labelLevels.has(c.level)){
        labelLevels.add(c.level);
        const family=strHash(b.gmlId)%4;
        lettering(r,b,c,u,high+.1,.25,w*.90,.30,'shop',{...fictionalShopName(b.gmlId+':'+c.key),retroSeed:'g100:'+c.key,retroFamily:family});
        const [x,z]=world,bank=z>-21&&z<-12&&r.normal[1]>.92||z>15&&z<22&&r.normal[1]<-.92,y=high+.38;
        // 강변을 따라 볼 때도 양면이 읽히도록 기존 가상 점포 위에만 설치해.
        if(!hasRiverBlade&&bank&&Math.abs(x)<76&&y+.53<b.baseY+b.height.meters){
         const bx=u+w*.29,clearance=heightAt(r.origin[0]+r.tangent[0]*bx+r.normal[0]*.72,r.origin[1]+r.tangent[1]*bx+r.normal[1]*.72);
         if(Number.isFinite(clearance)&&y-.53>=clearance+2.3){
          const [ko,ja]=[['다방','喫茶'],['식당','食堂'],['가게','小売'],['수리','修理']][family];
          const panel=material(['#31515b','#74392c','#655337','#3c4360'][family],'sign');
          a('riverwalk-shop-blade',.12,1.06,.60,bx,y,.42,panel);
          for(const by of[y-.37,y+.37])a('riverwalk-shop-blade-bracket',.09,.06,.24,bx,by,.12,steel);
          for(const side of[-1,1])lettering(r,b,c,bx,y,.42,.50,.90,'blade',{ko,ja,vertical:true},side);
          hasRiverBlade=true;
         }
        }
       }
      }
     if(p.cladding==='ribbed'||p.cladding==='stone')for(let k=0;k<3;k++)a('timber-screen',.035,gh,.06,u-gw/2+gw*(k+.5)/3,gy,.19,wood);
    }else if(p.signFloors.includes(c.level)&&w>1.2&&h>1.7){
      a('tenant-lightbox',w*.78,.34,.16,u,y0+.42,.15,accent);
      for(const dx of[-.32,.32])a('lightbox-bracket',.045,.08,.16,u+w*dx,y0+.42,.06,steel);
      if(Number.isFinite(ground)&&!labelLevels.has(c.level)){
       labelLevels.add(c.level);
       const floor=Math.max(2,1+Math.round((y0-ground)/p.floorHeight));
       lettering(r,b,c,u,y0+.42,.26,w*.70,.28,'floor',{ko:`${floor}F`,ja:`${floor}F`});
      }
    }
    if(p.cladding==='ribbed'&&w>1.2)for(const x of[u-w*.46,u+w*.46])a('vertical-fin',.04,h,.15,x,y,.09,steel);
    if(!isGround&&w>1&&strHash(c.key+'-ac')%3===0){const ax=u+(deviate%2?gw*.28:-gw*.28);a('aircond-box',.66,.44,.26,ax,low+.24,.28,steel);a('aircond-fan',.48,.3,.05,ax,low+.24,.43,dark);}
      if(!isGround&&c.level>=2&&w>1&&strHash(c.key+'-balc')%5<3){
       const bw=Math.min(w-.1,1.7);
       a('balcony-slab',bw,.07,.55,u,low-.06,.42,steel);for(let q=0;q<3;q++)a('balcony-rail',bw,.03,.03,u,low+.06+q*.15,.67,frame);
      }
    }
     if(r.sourceSurfaces.includes('poly-7c76406f-589d-40a4-b96c-0cc4264e8933')&&wallSupportsBox(r,5.88,3.54,9.28,2.25)){
      const u=5.88,y=3.54,w=9.28,h=2.25,key='west-river-billboard';
      add(r,b,key,'west-river-billboard-frame',w,h,.27,u,y,.23,dark);
      add(r,b,key,'west-river-billboard-face',w-.19,h-.18,.055,u,y,.37,material('#2b565c','sign'));
      for(const dy of [-.87,.87])add(r,b,key,'west-river-billboard-trim',w-.45,.05,.05,u,y+dy,.397,material('#c09960','glass'));
      const c={key};
      lettering(r,b,c,u,y+.22,.408,w*.83,.76,'river-ad',{id:key+'-title',ko:'川辺の夜市',ja:'川辺の夜市',color:'#fff1c8',textureLettering:true});
      lettering(r,b,c,u,y-.48,.409,w*.80,.31,'river-ad',{id:key+'-caption',ko:'DOTONBORI NIGHT MARKET',ja:'DOTONBORI NIGHT MARKET',color:'#d5e8dd',textureLettering:true});
     }
    if(!dedicated&&replacedThroughY===-Infinity){const us=r.polygons[0].flat().map(q=>q[0]),u0=Math.min(...us),len=Math.max(...us)-u0;
    if(p.structure!=='covered-arcade')for(const L of new Set(r.cells.filter(c=>c.status==='approved-inferred'&&c.level>=2).map(c=>c.level)))add(r,b,b.gmlId+':band-'+L,'floor-band',Math.max(.4,len-.3),.26,.14,u0+len/2,b.baseY+L*p.floorHeight-.02,.12,frame);
    if(b.height.meters>=4)add(r,b,b.gmlId+':parapet','parapet-cap',Math.max(.4,len-.1),.18,.24,u0+len/2,b.baseY+b.height.meters-.03,.08,frame);}
   }
   if(!dedicated&&best&&b.height.meters>=7){
     const regions=[best.r,...entry.regions.filter(r=>r!==best.r)].filter(r=>!r.sourceSurfaces.some(s=>replacements.has(s))),bladeH=Math.min(b.height.meters*.5,b.height.meters-2.2);
    let blade=null,actualH=bladeH;
    for(const h of[bladeH,bladeH*.75,bladeH*.5,2.5]){blade=fitWallSign(regions,1.28,h+.20);if(blade){actualH=h;break;}}
    if(blade){const{r,u,y}=blade,slats=Math.max(2,Math.round(actualH/3.4));
     add(r,b,b.gmlId+':sign-tower','sign-tower-blade',1.1,actualH,.34,u,y,.42,accent);
     add(r,b,b.gmlId+':sign-tower-f','sign-tower-frame',1.24,actualH+.16,.12,u,y,.28,steel);
     for(let k=1;k<slats;k++)add(r,b,b.gmlId+':sign-tower-s'+k,'sign-tower-slat',1.16,.09,.4,u,y-actualH/2+k*actualH/slats,.46,steel);
    }
    const occupied=blade?signBounds(blade.r,blade.u,blade.y,1.48,actualH+.4):null,bandW=Math.min(best.len-2.4,b.height.meters*1.4);
    for(const w of[bandW,bandW*.75,bandW*.5,3.1]){
     if(w<=3)continue;const band=fitWallSign(regions,w+.04,1.04,occupied);if(!band)continue;
     add(band.r,b,b.gmlId+':parapet-ad','parapet-ad-band',w,1,.12,band.u,band.y,.2,accent);break;
    }
   }
 }
 const continuous=new THREE.Group();continuous.name='glico100-continuous-walls';
 for(const[m,list]of wallBuckets)for(const geo of list){const mesh=new THREE.Mesh(geo,m);mesh.name=geo.userData.regionKey;mesh.castShadow=mesh.receiveShadow=true;continuous.add(mesh);}
 batchAvatarParts(continuous);
 for(const mesh of continuous.children){const p=mesh.geometry.attributes.position,n=mesh.geometry.attributes.normal,[sx,sy]=mesh.material.userData.wallSkin.meters,uv=new Float32Array(p.count*2);for(let i=0;i<p.count;i++)uv.set([(Math.abs(n.getX(i))>.6?p.getZ(i):p.getX(i))/sx,p.getY(i)/sy],i*2);mesh.geometry.setAttribute('uv',new THREE.BufferAttribute(uv,2));}
 root.add(continuous);
 const roofPos=[],roofIdx=[],roofMaxY={};let roofVert=0;
 for(const e of plan.buildings){const src=lookup.get(e.gmlId);if(!src)continue;const cap=src.baseY+src.height.meters;
  for(const surf of src.surfaces){if(surf.kind!=='RoofSurface')continue;const rings=surf.rings.map(r=>r.map(q=>[q[0],q[1],q[2]]));const pts=rings[0];
   if(pts.length<3||pts.length>48||rings.length>4)continue;if(Math.max(...pts.map(q=>q[1]))>cap+.2)continue;
   let nx=0,ny=0,nz=0;for(let i=0;i<pts.length-1;i++){const[x1,y1,z1]=pts[i],[x2,y2,z2]=pts[i+1];nx+=(y1-y2)*(z1+z2);ny+=(z1-z2)*(x1+x2);nz+=(x1-x2)*(y1+y2);}
   if(!nx&&!nz||Math.abs(ny)/Math.hypot(nx,ny,nz)<.7)continue;
   const flat=[];for(const ring of rings)for(const q of ring)flat.push([q[0],q[2],q[1]]);
   let tris;try{const vs=flat.slice(0,pts.length).map(q=>new THREE.Vector2(q[0],q[1]));const hs=rings.slice(1).map(r=>r.map(q=>new THREE.Vector2(q[0],q[2])));tris=THREE.ShapeUtils.triangulateShape(vs,hs);}catch{continue;}
   if(!tris)continue;
   const base=roofVert;for(const q of flat){roofPos.push(q[0],q[2]+.06,q[1]);}roofVert+=flat.length;
   for(const t of tris)roofIdx.push(base+t[0],base+t[2],base+t[1]);
   roofMaxY[e.gmlId]=Math.max(roofMaxY[e.gmlId]??-1e9,...pts.map(q=>q[1]));}
  }
 const roofGeo=new THREE.BufferGeometry();roofGeo.setAttribute('position',new THREE.Float32BufferAttribute(roofPos,3));roofGeo.setIndex(roofIdx);roofGeo.computeVertexNormals();
 const roofMat=material('#414c4d','roof');roofMat.roughness=.92;roofMat.side=THREE.DoubleSide;
 const roofMesh=new THREE.Mesh(roofGeo,roofMat);roofMesh.name='glico100-lod2-roofs';roofMesh.castShadow=roofMesh.receiveShadow=true;roofMesh.userData={maxY:roofMaxY,notice:'PLATEAU LOD2 실제 지붕면(원본 높이 보존, +0.06m 렌더 리프트)'};root.add(roofMesh);
 for(const[m,b]of buckets){
  const mesh=new THREE.InstancedMesh(unit,m,b.matrices.length);mesh.name='glico100-'+m.uuid;mesh.castShadow=mesh.receiveShadow=true;
  b.matrices.forEach((matrix,i)=>mesh.setMatrixAt(i,matrix));mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();mesh.userData.parts=b.records;root.add(mesh);
 }
  root.add(sourceSpecific);labels.push(...sourceSpecific.userData.labels);
 const places=[['center','중앙','中央',[-2,-5],[-24,14,15]],['east','동쪽 거리','東側の道',[60,38],[85,8,43]],['west','서쪽 거리','西側の道',[-80,42],[-102,8,44]],['north','북쪽 거리','北側の道',[0,-65],[0,4,-95]],['south','남쪽 거리','南側の道',[0,85],[0,4,115]]].map(([id,ko,ja,arrival,target])=>{const y=heightAt(...arrival),dx=arrival[0]-target[0],dz=arrival[1]-target[2],len=Math.hypot(dx,dz);return{id:'glico100-'+id,ko:'글리코100m · '+ko+' (추정 외관)',ja:'グリコ100m・'+ja+'（推定外観）',arrival,target,point:[target[0],y+1.5,target[2]],normal:[dx/len,0,dz/len],camera:[arrival[0],y+2.5,arrival[1]],buildingIds:[],placementEstimated:true};});
 root.userData={sourceSpecific,places,buildingIds:plan.buildings.map(b=>b.gmlId),cellKeys,labels,parts,litMaterials,claddingRegions,roofBuildingIds,obstacles:[],notice:plan.notice,stats:{partCount:parts.length,meshCount:buckets.size,cellCount:cellKeys.length},setNight(value){sourceSpecific.userData.setNight(value);for(const m of cache.values())m.envMapIntensity=m.userData.dayEnvironment*(value?.12:1);for(const m of litMaterials)m.emissiveIntensity=value?(m.userData.type==='sign'||m.userData.type==='room'?1.0:.35):.025;}};
 return root;
}


export function createGlico100mFacilities(data,sourceIds,heightAt,{canStand,bridgeRails=[],lamps=[],riverwalkFeatures=[]}={}){
const root=new THREE.Group();root.name='glico-100m-facilities';
const unit=new THREE.BoxGeometry(1,1,1),parts=[],buckets=new Map(),temp=new THREE.Object3D();
const steel=new THREE.MeshStandardMaterial({color:'#697879',metalness:.74,roughness:.38}),stone=new THREE.MeshStandardMaterial({color:'#b6ad96',roughness:.83}),dark=new THREE.MeshStandardMaterial({color:'#263c3d',metalness:.55,roughness:.48}),light=new THREE.MeshStandardMaterial({color:'#c6b38b',emissive:'#ebc38d',emissiveIntensity:.04,roughness:.5});
const center=data.landmarks.glico.position,inside=(x,z)=>Math.hypot(x-center[0],z-center[1])<=100;
 function add(name,sourceId,x,y,z,w,h,d,yaw=0,material=steel,pitch=0){
  if(![x,y,z,w,h,d,yaw,pitch].every(Number.isFinite)||Math.min(w,h,d)<=0)throw Error('시설 치수가 유효하지 않습니다');
  temp.position.set(x,y,z);temp.rotation.set(pitch,yaw,0,'YXZ');temp.scale.set(w,h,d);temp.updateMatrix();
 if(!buckets.has(material))buckets.set(material,{matrices:[],parts:[]});const bucket=buckets.get(material);
 const p={name,sourceId,position:[x,y,z],size:[w,h,d],yaw,status:'approved-inferred'};bucket.matrices.push(temp.matrix.clone());bucket.parts.push(p);parts.push(p);
}
const roadSet=new Set(sourceIds.roadAreaIds),bridgeSet=new Set(sourceIds.bridgeOsmIds),riverwalkSet=new Set(sourceIds.riverwalkOsmIds),drains=[];
 for(const area of data.roadAreas){
  const id=area.surfaceId??area.gmlId;if(!roadSet.has(id)||area.crossesWater)continue;
  const rings=area.rings.map(r=>r.map(p=>[p[0],p[2]])),ring=rings[0];
  for(let i=1;i<ring.length;i++){
   const a=ring[i-1],b=ring[i],len=Math.hypot(b[0]-a[0],b[1]-a[1]);if(len<3)continue;
   const ux=(b[0]-a[0])/len,uz=(b[1]-a[1])/len;let nx=uz,nz=-ux;
   const mx=(a[0]+b[0])/2,mz=(a[1]+b[1])/2;if(!pointInPolygon(mx+nx*.1,mz+nz*.1,ring)){nx=-nx;nz=-nz;}
   const x=mx+nx*.65,z=mz+nz*.65,y=heightAt(x,z);if(!inside(x,z)||!Number.isFinite(y)||!canStand?.(x,z)||pointInPolygon(x,z,data.water.points)||drains.some(p=>Math.hypot(x-p[0],z-p[1])<5))continue;
   let safe=true;for(const dx of[-.27,.27])for(const dz of[-.4,.4]){const px=x+ux*dx+nx*dz,pz=z+uz*dx+nz*dz,yy=heightAt(px,pz);if(!pointInPolygon(px,pz,ring)||rings.slice(1).some(r=>pointInPolygon(px,pz,r))||!canStand(px,pz)||!Number.isFinite(yy)||Math.abs(yy-y)>.045||pointInPolygon(px,pz,data.water.points))safe=false;}
   if(!safe)continue;const yaw=Math.atan2(nx,nz);
   add('flush-drain-frame',id,x,y+.006,z,.54,.012,.8,yaw,steel);add('drain-inset',id,x,y+.013,z,.46,.008,.71,yaw,dark);
   for(let k=-3;k<=3;k++)add('drain-grille',id,x+nx*k*.092,y+.019,z+nz*k*.092,.43,.008,.024,yaw,steel);
   drains.push([x,z]);break;
  }
 }
  for(const {osmId,posts:anchors,beams} of bridgeRails){
   if(!bridgeSet.has(osmId))continue;
   const posts=new Set();
   for(const [x,y,z] of anchors){
    const key=[x,z].map(v=>Math.round(v*1e6)).join(':');
    if(posts.has(key))continue;posts.add(key);
    add('bridge-post-sleeve',osmId,x,y+.12,z,.09,.14,.09);
    add('bridge-post-cap',osmId,x,y+1.02,z,.095,.035,.095,0,stone);
   }
   for(const [[x,y,z],[bx,by,bz]] of beams){
    const dx=bx-x,dy=by-y,dz=bz-z;
    add('bridge-handrail-light',osmId,(x+bx)/2,(y+by)/2+.99,(z+bz)/2,.027,.035,Math.hypot(dx,dy,dz),Math.atan2(dx,dz),light,-Math.atan2(dy,Math.hypot(dx,dz)));
   }
  }
 // 강변 노면·난간은 public의 walkwayGeometry/createRiverwalkDetails가 이미 렌더해. 길이를 높이로 넣은 중복 상자는 만들지 않아.
 const reusedRiverwalkSurfaces=riverwalkFeatures.filter(f=>riverwalkSet.has(f.osmId)).map(f=>({sourceId:f.osmId,runtimeObject:'riverwalk-ground-'+f.osmId,newDetail:false}));
 const riverCollars=new Set();
 for(const [a,b]of bankSegments(data)){
  const len=Math.hypot(b[0]-a[0],b[1]-a[1]),count=Math.ceil(len/2.5);
  for(let j=0;j<=count;j++){
   const t=j/count,x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t;if(!inside(x,z))continue;
   const y=Math.max(-1.4,heightAt(x,z)??0),key=[x,y,z].map(v=>Math.round(v*1e6)).join(':');
   // 인접 선분 끝점의 부동소수점 오차만 합쳐 같은 부속을 중복 렌더하지 않아.
   if(riverCollars.has(key))continue;riverCollars.add(key);
   add('river-rail-collar','OSM-water-boundary',x,y+.16,z,.082,.065,.082,0,steel);
  }
 }
 for(let i=0;i<lamps.length;i++){const p=lamps[i].position;if(!inside(p.x,p.z))continue;add('lamp-post-collar','registered-lamp:'+i,p.x,p.y+.36,p.z,.1,.12,.1,0,steel);add('lamp-hood-rim','registered-lamp:'+i,p.x,p.y+4.22,p.z,.54,.035,.54,0,steel);}
 for(const[m,b]of buckets){const mesh=new THREE.InstancedMesh(unit,m,b.matrices.length);mesh.name='glico100-facility-batch';b.matrices.forEach((matrix,i)=>mesh.setMatrixAt(i,matrix));mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();mesh.receiveShadow=true;mesh.userData.parts=b.parts;root.add(mesh);}
 root.userData={parts,sourceIds,riverwalkFeatures,reusedRiverwalkSurfaces,obstacles:[],notice:'도로·교량·강변 원자료를 재사용하고 배수구·난간 부속·기존 가로등 장식의 세부 치수와 위치는 추정했습니다.',setNight(value){light.emissiveIntensity=value?.24:.025;}};
 return root;
}
