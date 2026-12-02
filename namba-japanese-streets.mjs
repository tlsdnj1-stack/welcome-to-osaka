import * as THREE from './assets/vendor/three/build/three.module.js';
import {pointInPolygon} from './namba-explorer.mjs';
import * as blenderMeshes from './assets/namba-map/blender-street-details.mjs';

const styles=['glazed-cafe','timber-dining','tile-market','metal-workshop'];
const shopNames=[['사쿠라','さくら'],['아오바','青葉'],['하나비','はなび'],['미사키','美咲'],['코마치','こまち'],['유우키','ゆうき'],['산쇼','山椒'],['카제하야','風早'],['토모에','巴'],['시오제','汐世'],['호시','星'],['나기사','凪'],['렌게','蓮華'],['아카리','あかり'],['쓰바키','椿'],['코하쿠','琥珀'],['미도리','みどり'],['유메','夢'],['소라','空'],['하토','羽鳥'],['카이가','海涯'],['아마기','天霧'],['시오카제','汐風'],['호노카','ほのか'],['마스루','勝'],['기세','木瀬'],['네코','猫'],['토라','寅'],['우미','海'],['미쿠마','三水']];
const shopKinds=[['커피점','珈琲店'],['식당','食堂'],['잡화점','雑貨店'],['공방','工房']];
const pedestrian=new Set(['footway','pedestrian','path','steps','cycleway']);
function distance(x,z,a,b){const dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1)));return Math.hypot(x-a[0]-t*dx,z-a[1]-t*dz);}
function hash(text){let n=0;for(const c of String(text))n=(Math.imul(n,31)+c.charCodeAt(0))>>>0;return n;}
function polygon(x,z,rings){return pointInPolygon(x,z,rings[0])&&!rings.slice(1).some(r=>pointInPolygon(x,z,r));}
function boundaryDistance(x,z,ring){let d=Infinity;for(let i=1;i<ring.length;i++)d=Math.min(d,distance(x,z,ring[i-1],ring[i]));return d;}
function crosses(a,b,c,d){
 const turn=(p,q,r)=>(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]);
 return Math.max(Math.min(a[0],b[0]),Math.min(c[0],d[0]))<=Math.min(Math.max(a[0],b[0]),Math.max(c[0],d[0]))&&Math.max(Math.min(a[1],b[1]),Math.min(c[1],d[1]))<=Math.min(Math.max(a[1],b[1]),Math.max(c[1],d[1]))&&turn(a,b,c)*turn(a,b,d)<=0&&turn(c,d,a)*turn(c,d,b)<=0;
}
function boundaryOverlaps(ring,rect){return ring.some(p=>pointInPolygon(...p,rect))||ring.slice(1).some((p,i)=>rect.some((q,j)=>crosses(ring[i],p,q,rect[(j+1)%rect.length])));}
function nearby(lookup,x,z,r){return [...new Set([[x-r,z-r],[x+r,z-r],[x-r,z+r],[x+r,z+r],[x,z]].flatMap(p=>lookup(...p)))];}
function index(items){
 const grid=new Map(),cell=20,lookup=(x,z)=>grid.get(Math.floor(x/cell)+','+Math.floor(z/cell))??[];
 lookup.add=item=>{const p=item.rings.flat(),xs=p.map(v=>v[0]),zs=p.map(v=>v[1]),pad=item.pad??0;
  for(let x=Math.floor((Math.min(...xs)-pad)/cell);x<=Math.floor((Math.max(...xs)+pad)/cell);x++)for(let z=Math.floor((Math.min(...zs)-pad)/cell);z<=Math.floor((Math.max(...zs)+pad)/cell);z++){const key=x+','+z;if(!grid.has(key))grid.set(key,[]);grid.get(key).push(item);}
 };
 for(const item of items)lookup.add(item);
 return lookup;
}

export async function createJapaneseStreets(data,heightAt,{excludedBuildingIds=[],occupiedFrontages,surfaceMaterials={},detailedSignboards=false,blenderDetails=false,roadFrontagesOnly=false,namedOnly=false}={}){
 // 브라우저 중첩 setTimeout의 최소 지연을 피하면서 입력·화면 갱신에는 실행권을 양보해.
 const tick=()=>typeof globalThis.scheduler?.yield==='function'?globalThis.scheduler.yield():new Promise(r=>setTimeout(r,0));let yielded=0;
 const excluded=new Set(excludedBuildingIds);
 if(typeof heightAt!=='function')throw new TypeError('heightAt 함수가 필요해');
 const root=new THREE.Group();root.name='fictional-japanese-streets';
 const frontages=[],labels=[],furniture=[],obstacles=[],markings=[],buckets=new Map();
 const stats={sourceBuildings:data.buildings.length,shopCount:0,furnitureCount:0,condenserCount:0,crosswalkCount:0,drainCount:0,laneDashCount:0,meshCount:0,partCount:0,coverageCells:0};
 const buildings=index(data.buildings.flatMap(b=>(b.footprints??[[b.points]]).map(rings=>({rings,id:b.gmlId}))));
 const areas=(data.roadAreas??[]).map(a=>({id:a.surfaceId??a.gmlId,rings:a.rings.map(r=>r.map(p=>[p[0],p[2]])),bridge:a.crossesWater}));
 const areaIndex=index(areas),roads=data.roads??[];await tick();
 const roadIndex=index(roads.map(r=>({id:r.osmId,road:r,rings:[r.points],pad:r.width/2})));await tick();
 const bounds=data.bounds,water=data.water?.points??[];
 const wx=water.map(p=>p[0]),wz=water.map(p=>p[1]),waterBounds=[Math.min(...wx),Math.min(...wz),Math.max(...wx),Math.max(...wz)];
 const nearWater=(x,z,r=0)=>x+r>=waterBounds[0]&&z+r>=waterBounds[1]&&x-r<=waterBounds[2]&&z-r<=waterBounds[3],inWater=(x,z)=>nearWater(x,z)&&pointInPolygon(x,z,water);
 const freeExcept=(x,z,id)=>Number.isFinite(x)&&Number.isFinite(z)&&x>=bounds[0]&&z>=bounds[1]&&x<=bounds[2]&&z<=bounds[3]&&!inWater(x,z)&&!buildings(x,z).some(b=>(b.id??b.gmlId)!==id&&polygon(x,z,b.rings));
 const free=(x,z)=>freeExcept(x,z,null);
 function roadAt(x,z){
  const path=roadIndex(x,z).find(({road:r})=>r.points.slice(1).some((b,i)=>distance(x,z,r.points[i],b)<=r.width/2));
  if(path)return {id:path.id,source:'OSM',type:path.road.type};
  const a=areaIndex(x,z).find(a=>!a.bridge&&polygon(x,z,a.rings));return a?{id:a.id,source:'PLATEAU',type:'unclassified-road-area'}:null;
 }
 const mat=(color,extra={})=>new THREE.MeshStandardMaterial({color,roughness:.72,...extra});
 const materials={frame:mat('#b9b9aa',{metalness:.5}),dark:mat('#293c40',{metalness:.4}),wood:mat('#69503a',{...surfaceMaterials.oak_wood_planks,normalScale:new THREE.Vector2(.16,.16)}),tile:mat('#c6bca5',{...surfaceMaterials.rectangular_facade_tiles,normalScale:new THREE.Vector2(.2,.2)}),glass:mat('#34494a',{emissive:'#c69c60',emissiveIntensity:.04,roughness:.27}),warm:mat('#ead5aa',{emissive:'#ffd39c',emissiveIntensity:.06}),paint:mat('#d8d5c6',{...surfaceMaterials.plastered_wall,normalScale:new THREE.Vector2(.12,.12)}),red:mat('#ad5a48'),steel:mat('#7d8781',{metalness:.65}),leaf:mat('#5b7058')};
 const signs=['#376d76','#a45a43','#5f7356','#616d83'].map(c=>mat(c,{emissive:c,emissiveIntensity:.06,roughness:.5}));
 const stripe=blenderDetails?mat('#c9bea4',{side:THREE.DoubleSide}):materials.tile;
 const noren=blenderDetails?mat('#8d4c39',{side:THREE.DoubleSide}):signs[1];
 const geometries={box:new THREE.BoxGeometry(1,1,1),cylinder:new THREE.CylinderGeometry(.5,.5,1,12),plane:new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2)};
 if(blenderDetails)for(const name of ['canvas','canvasStripe','noren','lantern','metalCanopy','bladeCase','vendingCase','shrub','lampShade','binLid']){
  const [positions,indices]=blenderMeshes[name];
  const g=new THREE.BufferGeometry();
  g.name='blender-'+name;
  g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  g.setIndex(indices);
  g.computeVertexNormals();
  geometries[name]=g;
 }
 const detail=(name,fallback='box')=>blenderDetails?name:fallback;
 const temp=new THREE.Object3D();
 function add(name,geometry,material,matrix){
  const key=geometry+':'+material.uuid;if(!buckets.has(key))buckets.set(key,{geometry:geometries[geometry],material,matrices:[],parts:[]});
  const b=buckets.get(key);b.matrices.push(matrix.clone());b.parts.push(name);stats.partCount++;
 }
 function part(f,name,w,h,d,x,y,z,material,geometry='box',rx=0){
  temp.position.set(f.position.x+f.normal.z*x+f.normal.x*z,f.position.y+y,f.position.z-f.normal.x*x+f.normal.z*z);temp.rotation.set(0,Math.atan2(f.normal.x,f.normal.z),0);temp.rotateX(rx);temp.scale.set(w,h,d);temp.updateMatrix();add(name,geometry,material,temp.matrix);
 }
 function safeFace(f){
  for(let x=-f.width/2;x<=f.width/2+.01;x+=f.width/Math.ceil(f.width/.45))for(const d of[.035,.3,.6,.9]){
   const px=f.position.x+f.normal.z*x+f.normal.x*d,pz=f.position.z-f.normal.x*x+f.normal.z*d;if(!free(px,pz))return false;
   const y=heightAt(px,pz);if(!Number.isFinite(y)||Math.abs(y-f.position.y)>.32)return false;
  }
  return true;
 }
 for(const b of data.buildings){
  if(++yielded%64===0)await tick();
   if(excluded.has(b.gmlId))continue;
   if(!Number.isFinite(b.height?.meters)||b.height.meters<2.6)continue;
   const reserved=occupiedFrontages?.get(b.gmlId);
  for(let i=1;i<b.points.length;i++){
   const a=b.points[i-1],c=b.points[i],len=Math.hypot(c[0]-a[0],c[1]-a[1]);if(len<2.05)continue;
   const ux=(c[0]-a[0])/len,uz=(c[1]-a[1])/len;
   const mx=(a[0]+c[0])/2,mz=(a[1]+c[1])/2;let nx=uz,nz=-ux;
   if(pointInPolygon(mx+nx*.1,mz+nz*.1,b.points)){nx=-nx;nz=-nz;}
   const usable=len-(len<3.7?.35:.7);if(usable<1.7)continue;
   // 얕은 양쪽 입면 뒤에도 성인 보행 폭을 남기는 골목까지만 후보로 받아.
   let edgeFront=false;
   for(const t of[-.375,-.125,.125,.375]){
    const px=mx+ux*usable*t,pz=mz+uz*usable*t;
    let open=true;
    for(const d of[.5,1,1.5,1.8]){const qx=px+nx*d,qz=pz+nz*d;if(!freeExcept(qx,qz,b.gmlId)){open=false;break;}}
    if(open){edgeFront=true;break;}
   }
   if(!edgeFront)continue;
   const count=Math.max(1,Math.round(usable/6.2)),width=Math.min(7.2,usable/count);if(width<1.7)continue;
    for(let s=0;s<count;s++){
     const t=(s+.5)*usable/count-usable/2,x=mx+ux*t,z=mz+uz*t;
     if(reserved?.some(front=>{
      const dx=x-front.x,dz=z-front.z;
      return nx*front.nx+nz*front.nz>.96 && Math.abs(dx*nx+dz*nz)<.27
        && Math.abs(dx*ux+dz*uz)<(width+front.width)/2;
     }))continue;
     const y=heightAt(x,z),height=Math.min(b.height.meters,b.baseY+b.height.meters-y);if(!Number.isFinite(y)||height<2.6)continue;
    const f={buildingId:b.gmlId,sourceEdge:i-1,segment:s,position:new THREE.Vector3(x,y,z),normal:new THREE.Vector3(nx,0,nz),width,height,compact:width<3||height<3.5,style:styles[(hash(b.gmlId)+s)%4]};
    if(!safeFace(f))continue;
    // 3.5m 미만의 골목은 실제 도로 연결이 있는 얕은 입면만 허용해.
    let road=null,waterfront=false,openRun=true;
    for(let d=.1;d<=7;d+=.1){
     const qx=x+nx*d,qz=z+nz*d;
     if(inWater(qx,qz)){if(d>=1.2)waterfront=true;else openRun=false;break;}
     if(!freeExcept(qx,qz,b.gmlId)){if(d<=1.8)openRun=false;else if(d<=3.5){if(!road)openRun=false;else{f.compact=true;f.alley=true;}}break;}
     if(!road){const hit=roadAt(qx,qz);if(hit)road={...hit,distance:d};}
    }
    if(!openRun||(roadFrontagesOnly&&!road))continue;
    if(road)Object.assign(f,{roadDistance:road.distance,roadId:road.id,roadSource:road.source,roadType:road.type});
    else Object.assign(f,{roadDistance:null,roadId:null,roadSource:waterfront?'waterfront':'open-ground',roadType:waterfront?'promenade':'plaza'});
    f.tag='sh'+frontages.length;frontages.push(f);
   }
  }
 }
 function signRelief(p,w,h,y,z,type){
  const rim=type===1?materials.wood:type===2?materials.tile:materials.steel;
  for(const side of [-1,1]){
   p('relief-sign-rim',w,.032,.062,0,y+side*(h/2-.022),z,rim);
   p('relief-sign-side',.045,h-.07,.074,side*(w/2-.025),y,z+.005,materials.dark);
  }
  p('relief-sign-light',w*(type===1?.54:.92),.018,.025,0,y-h/2+.055,z+.032,type===1?materials.warm:signs[type]);
 }
 function buildShop(f){
  const type=styles.indexOf(f.style),w=f.width,s=signs[type],door=-w*.26,dw=Math.min(1.05,w*.28),id=f.buildingId;
  const p=(name,a,b,c,x,y,z,m,g='box',rx=0)=>part(f,id+':'+name,a,b,c,x,y,z,m,g,rx);
  if(f.compact){
   const low=f.height<2.85,fh=low?.26:.4,fy=Math.min(2.53,f.height-fh/2-.03),lh=low?.14:.28,dw=Math.min(.94,Math.max(.80,w*.44)),door=w/2-.08-dw/2,display=w-dw-.24,dx=-.04-dw/2;
   p('compact-plinth',w,.16,.12,0,.09,.07,materials.dark);p('compact-window-frame',display+.10,1.56,.13,dx,1.27,.16,materials.wood);p('compact-display-glass',display,1.44,.04,dx,1.27,.24,materials.glass);
   p('compact-door-frame',dw+.10,2.16,.16,door,1.11,.18,materials.wood);p('compact-door-leaf',dw-.04,2.04,.045,door,1.10,.28,materials.glass);p('compact-door-stile',.045,2.04,.06,door,1.10,.315,materials.frame);p('compact-handle',.025,.31,.05,door+dw*.28,1.13,.34,materials.frame);
   p('compact-display-sill',display+.07,.09,.22,dx,.51,.22,materials.wood);p('compact-window-transom',display+.08,.045,.07,dx,1.50,.30,materials.wood);p('compact-canopy',w,.065,.52,0,2.24,.30,s,detail('canvas'),.10);p('compact-valance',w,.12,.04,0,2.19,.55,s);
     if(!namedOnly){
      p('compact-fascia-frame',w,fh,.17,0,fy,.15,materials.wood);p('compact-fascia-inset',w-.12,fh-.10,.035,0,fy,.255,s);
      if(detailedSignboards)signRelief(p,w-.05,fh,fy,.28,type);
     }
   if(type===0){for(const x of[dx-display*.23,dx+display*.23]){p('compact-coffee-cup',.16,.18,.16,x,.65,.30,materials.warm,'cylinder');p('compact-cup-rim',.18,.025,.18,x,.75,.30,materials.tile,'cylinder');}p('compact-coffee-bag',.21,.34,.12,dx,.79,.28,materials.wood);}
   else if(type===1){for(const x of[dx-display*.22,dx+display*.22]){p('compact-bowl',.24,.11,.24,x,.65,.29,materials.warm,'cylinder');p('compact-bowl-rim',.26,.025,.26,x,.71,.29,materials.tile,'cylinder');}p('compact-menu-case',display*.7,.56,.08,dx,1.08,.28,materials.wood);}
   else if(type===2){for(let x=dx-display/2+.10;x<dx+display/2-.06;x+=.18){p('compact-retail-packet',.13,.32,.12,x,.74,.28,signs[Math.abs(Math.round(x*10))%signs.length]);p('compact-packet-label',.09,.07,.025,x,.76,.35,materials.warm);}p('compact-retail-shelf',display,.05,.19,dx,.53,.26,materials.wood);}
   else{p('compact-service-clock',.42,.035,.42,dx,1.14,.30,materials.warm,'cylinder',Math.PI/2);p('compact-clock-minute',.025,.15,.025,dx,1.21,.33,materials.dark);p('compact-clock-hour',.11,.025,.025,dx+.045,1.14,.33,materials.dark);p('compact-service-counter',display,.16,.18,dx,.64,.27,materials.wood);}
   const pick=shopNames[hash(f.buildingId+':'+f.segment)%shopNames.length];labels.push({id:'public-shop-'+labels.length,ko:pick[0]+shopKinds[type][0],ja:pick[1]+shopKinds[type][1],buildingId:id,retroSeed:id+':edge:'+f.sourceEdge+':shop:'+f.segment,retroFamily:type,point:[f.position.x+f.normal.x*.28,f.position.y+fy,f.position.z+f.normal.z*.28],normal:f.normal.toArray(),width:w-.14,height:lh,facingThreshold:.25,quad:[[-1,1],[1,1],[1,-1],[-1,-1]].map(([u,v])=>[f.position.x+f.normal.z*u*(w-.14)/2+f.normal.x*.28,f.position.y+fy+v*lh/2,f.position.z-f.normal.x*u*(w-.14)/2+f.normal.z*.28]),size:Math.min(.23,lh*.85,w/12),fictional:true,placementEstimated:true});return;
  }
  p('plinth',w,.22,.12,0,.16,.07,materials.dark);
  p('glazing',w-.16,2.1,.08,0,1.36,.1,materials.glass);
  for(const x of[-w/2+.06,w/2-.06])p('jamb',.12,2.55,.22,x,1.32,.12,type===1?materials.wood:materials.frame);
  p('door-leaf',dw,2.13,.10,door,1.15,.19,materials.dark);p('door-glass',dw-.12,1.8,.025,door,1.23,.252,materials.glass);
  for(const x of[door-dw/2,door+dw/2])p('door-stile',.055,2.25,.09,x,1.2,.25,materials.frame);
  p('handle',.025,.35,.055,door+dw*.32,1.15,.32,materials.frame);
  p('transom',w,.09,.18,0,2.52,.17,materials.frame);
  if(type===0){
   p('fabric-canopy',w,.09,.78,0,2.8,.42,s,detail('canvas'),.14);p('awning-valance',w,.21,.06,0,2.66,.8,s);
   for(let x=-w/2+.18;x<w/2-(blenderDetails?.09:0);x+=.44){
    if(blenderDetails)p('awning-stripe',.18,.09,.78,x,2.8,.42,stripe,'canvasStripe',.14);
    else p('awning-stripe',.18,.012,.78,x,2.851,.42,materials.tile,'box',.14);
   }
   p('display-sill',w*.47,.11,.26,w*.22,.77,.21,materials.wood);
   for(const x of[w*.08,w*.34])p('window-mullion',.045,1.65,.07,x,1.58,.18,materials.frame);
  }else if(type===1){
   p('wood-lintel',w,.22,.26,0,2.66,.19,materials.wood);
   for(let x=0;x<w/2-.12;x+=.22)p('timber-lattice',.045,1.75,.09,x,1.46,.22,materials.wood);
   for(let j=0;j<4;j++)p('split-noren',dw/4-.025,.48,blenderDetails?.075:.025,door-dw/2+dw/8+j*dw/4,2.22,.34,noren,detail('noren'));
   p('lantern-hanger',.055,.055,.5,w*.37,2.92,.36,materials.dark);p('paper-lantern',.31,.56,.31,w*.37,2.55,.56,materials.warm,detail('lantern','cylinder'));
   for(const y of[2.29,2.81])p('lantern-cap',.25,.055,.25,w*.37,y,.56,materials.dark,'cylinder');
  }else if(type===2){
   p('tile-bulkhead',w*.58,.68,.16,w*.18,.45,.18,materials.tile);
   for(let x=-w*.08;x<w/2-.1;x+=.5)p('tile-joint',.014,.68,.012,x,.45,.266,materials.frame);
   p('box-canopy',w,.19,.76,0,2.76,.42,s,detail('metalCanopy'));p('canopy-light',w*.7,.035,.3,0,2.65,.44,materials.warm);
   for(const x of[w*.04,w*.37]){p('display-frame',.05,1.52,.12,x,1.57,.22,materials.frame);p('display-shelf',w*.27,.06,.2,x,1.05,.24,materials.wood);}
  }else{
   p('shutter',w*.6,1.75,.11,w*.17,1.36,.19,materials.steel);
   for(let y=.55;y<2.2;y+=.17)p('shutter-rib',w*.6,.025,.035,w*.17,y,.27,materials.dark);
   p('steel-canopy',w,.075,.7,0,2.77,.4,materials.steel,detail('metalCanopy'),.1);
   for(const x of[-w*.44,w*.44])p('canopy-bracket',.045,.4,.045,x,2.53,.45,materials.dark,'box',-.65);
  }
    if(!namedOnly){
     p('fascia-frame',w+.05,.62,.24,0,3.16,.18,materials.frame);p('fascia-inset',w-.15,.46,.055,0,3.16,.33,s);
     if(detailedSignboards)signRelief(p,w-.04,.54,3.16,.35,type);
    }
   if(!namedOnly&&f.height>6){
   const x=w*.42;p('blade-bracket',.09,.08,.72,x,4.5,.36,materials.dark);p('blade-sign',.16,1.6,.62,x,4.45,.4,s,detail('bladeCase'));
   for(const y of[3.62,5.28])p('blade-cap',.21,.055,.68,x,y,.4,materials.frame);
  }
  if(f.height>7&&hash(id)%3===0){
   const x=-w*.36;p('condenser',.78,.56,.4,x,4.14,.3,materials.tile);
   p('fan-grille',.43,.43,.055,x-.1,4.14,.53,materials.dark);
   for(let y=3.98;y<4.35;y+=.07)p('vent-slat',.43,.015,.015,x-.1,y,.565,materials.frame);
   for(const x2 of[x-.24,x+.24])p('condenser-bracket',.045,.08,.42,x2,3.82,.29,materials.steel);stats.condenserCount++;
  }
  const pick=shopNames[hash(f.buildingId+':'+f.segment)%shopNames.length];const [ko,ja]=[pick[0]+shopKinds[type][0],pick[1]+shopKinds[type][1]];labels.push({id:'public-shop-'+labels.length,ko,ja,buildingId:f.buildingId,retroSeed:f.buildingId+':edge:'+f.sourceEdge+':shop:'+f.segment,retroFamily:type,point:[f.position.x+f.normal.x*.37,f.position.y+3.16,f.position.z+f.normal.z*.37],normal:f.normal.toArray(),size:Math.min(.33,w/18),fictional:true,placementEstimated:true});
 }
 for(const f of frontages){buildShop(f);if(++yielded%32===0)await tick();}

 // 같은 진입 사각형과 충돌 원을 검사하되, 공간상 닿을 수 없는 후보만 제외해.
 const entrances=index(frontages.map(q=>{
  const dw=q.compact?Math.min(.94,Math.max(.80,q.width*.44)):Math.min(1.05,q.width*.28),door=q.compact?q.width/2-.08-dw/2:-q.width*.26;
  return {q,dw,door,rings:[[[door-dw/2-.15,0],[door+dw/2+.15,0],[door+dw/2+.15,1.6],[door-dw/2-.15,1.6]].map(([u,v])=>[q.position.x+q.normal.z*u+q.normal.x*v,q.position.z-q.normal.x*u+q.normal.z*v])]};
 })),obstacleIndex=index([]);
 function reserve(f,kind,x,z,radius){
  const px=f.position.x+f.normal.z*x+f.normal.x*z,pz=f.position.z-f.normal.x*x+f.normal.z*z,y=heightAt(px,pz),margin=radius+.16;if(!Number.isFinite(y)||!free(px,pz)||roadAt(px,pz))return null;
  for(const {q,dw,door} of nearby(entrances,px,pz,margin)){const dx=px-q.position.x,dz=pz-q.position.z,u=dx*q.normal.z-dz*q.normal.x,v=dx*q.normal.x+dz*q.normal.z,near=Math.max(door-dw/2-.15,Math.min(door+dw/2+.15,u)),depth=Math.max(0,Math.min(1.6,v));if(Math.hypot(u-near,v-depth)<margin)return null;}
  const boundaries=[...(nearWater(px,pz,margin)?[water]:[]),...nearby(buildings,px,pz,margin).flatMap(b=>b.rings),...nearby(areaIndex,px,pz,margin).flatMap(a=>a.rings)];
  // 교량 구역은 도로 연결 판정에서 빠지지만 통행로라 가구를 못 놓는다. 전체 구역 폴리곤 기준으로 한 번 더 막는다.
  if(nearby(areaIndex,px,pz,0).some(a=>polygon(px,pz,a.rings)))return null;
  if(boundaries.some(r=>boundaryDistance(px,pz,r)<margin)||nearby(roadIndex,px,pz,margin).some(({road:r})=>boundaryDistance(px,pz,r.points)<margin+r.width/2))return null;
  // shortcut: Furniture stays wholly outside mapped roads; surveyed sidewalk zones can permit denser placement.
  for(let i=0;i<32;i++){const a=i*Math.PI/16,qx=px+Math.cos(a)*margin,qz=pz+Math.sin(a)*margin;if(!free(qx,qz))return null;const height=heightAt(qx,qz);if(!Number.isFinite(height)||Math.abs(height-y)>.12)return null;}
  if(nearby(obstacleIndex,px,pz,radius).some(({obstacle:o})=>Math.hypot(o.position.x-px,o.position.z-pz)<o.radius+radius+1.2))return null;
  const position=new THREE.Vector3(px,y,pz),item={tag:'fx'+furniture.length,kind,position,radius,buildingId:f.buildingId,fictional:true},obstacle={position:position.clone(),radius};furniture.push(item);obstacles.push(obstacle);obstacleIndex.add({rings:[[[px,pz]]],pad:radius+1.2,obstacle});return {...f,position,tag:item.tag};
 }
 for(const f of roadFrontagesOnly?[]:frontages){
  if(++yielded%16===0)await tick();
  const n=hash(f.buildingId+':'+f.segment),kind=['vending-machine','planter','street-lamp','recycling-bin'][n%4],radius=kind==='vending-machine'?.64:kind==='planter'?.43:kind==='street-lamp'?.36:.38;
  if(f.width<4.2||f.alley)continue;const g=reserve(f,kind,f.width*.31,radius+.21,radius);if(!g)continue;
  const p=(name,w,h,d,x,y,z,m,geometry='box')=>part(g,g.tag+':'+name,w,h,d,x,y,z,m,geometry);
  if(kind==='vending-machine'){
   p('vending-case',.96,1.83,.72,0,.94,0,signs[n%4],detail('vendingCase'));p('vending-display',.72,.92,.035,-.055,1.26,.38,materials.glass);
   for(let row=0;row<3;row++)for(let col=0;col<4;col++){p('unbranded-bottle',.09,.18,.09,-.32+col*.17,1.58-row*.27,.42,materials.tile,'cylinder');p('selection-button',.07,.025,.025,-.32+col*.17,1.46-row*.27,.44,materials.warm);}
   p('coin-slot',.035,.16,.035,.38,1.1,.4,materials.dark);p('delivery-hatch',.68,.24,.04,0,.31,.39,materials.dark);p('machine-feet',.85,.07,.6,0,.04,0,materials.dark);
  }else if(kind==='planter'){
   p('planter',.58,.52,.58,0,.27,0,materials.wood);p('soil',.52,.035,.52,0,.54,0,materials.dark);p('shrub',.58,.48,.58,0,blenderDetails?.725:.76,0,materials.leaf,detail('shrub','cylinder'));
  }else if(kind==='street-lamp'){
   p('lamp-base',.25,.17,.25,0,.09,0,materials.dark);p('lamp-pole',.075,3.7,.075,0,1.9,0,materials.steel,'cylinder');p('lamp-arm',.075,.07,.5,0,3.73,.2,materials.dark);p('lamp-shade',.37,.1,.37,0,3.7,.42,materials.dark,detail('lampShade'));p('lamp-diffuser',.26,.08,.26,0,3.61,.42,materials.warm);
  }else{
   p('recycling-bin',.5,.86,.48,0,.44,0,materials.steel);p('bin-opening',.32,.14,.02,0,.72,.25,materials.dark);p('bin-lid',.55,.08,.52,0,.9,0,materials.dark,detail('binLid'));
  }
 }

 function paint(kind,roadId,x,z,w,d,dx,dz,material=materials.paint){
  const nx=dz,nz=-dx,points=[];
  for(const [a,b]of[[-.5,-.5],[.5,-.5],[-.5,.5],[.5,.5]]){const px=x+nx*w*a+dx*d*b,pz=z+nz*w*a+dz*d*b,y=heightAt(px,pz);if(!free(px,pz)||!roadAt(px,pz)||!Number.isFinite(y))return false;points.push([px,y+.035,pz]);}
  const rect=[points[0],points[1],points[3],points[2]].map(p=>[p[0],p[2]]),r=Math.hypot(w,d)/2;
  const boundaries=[...(nearWater(x,z,r)?[water]:[]),...nearby(buildings,x,z,r).flatMap(b=>b.rings),...nearby(areaIndex,x,z,r).flatMap(a=>a.rings.slice(1))];
  if(boundaries.some(ring=>boundaryOverlaps(ring,rect)))return false;
  for(let a=-.5;a<=.5001;a+=.125)for(let b=-.5;b<=.5001;b+=.125)if(!roadAt(x+nx*w*a+dx*d*b,z+nz*w*a+dz*d*b))return false;
  const y=points.reduce((s,p)=>s+p[1]/4,0),sy=(points[1][1]+points[3][1]-points[0][1]-points[2][1])/2,sz=(points[2][1]+points[3][1]-points[0][1]-points[1][1])/2;
  const m=new THREE.Matrix4().set(nx*w,0,dx*d,x,sy,1,sz,y,nz*w,0,dz*d,z,0,0,0,1);add(kind,'plane',material,m);markings.push({kind,roadId,points,fictional:true});return true;
 }
 for(const r of roadFrontagesOnly?[]:roads){
  const crossing=r.tags?.crossing==='zebra'||r.tags?.footway==='crossing';
  const vehicle=!pedestrian.has(r.type)&&['residential','service','tertiary','secondary','primary','unclassified','living_street'].includes(r.type);
  if(!crossing&&!vehicle||r.bridge)continue;let added=0,travel=0;
  for(let i=1;i<r.points.length;i++){
   const a=r.points[i-1],b=r.points[i],len=Math.hypot(b[0]-a[0],b[1]-a[1]);if(!len)continue;const dx=(b[0]-a[0])/len,dz=(b[1]-a[1])/len,step=crossing?.8:6;
   for(let s=step/2-(travel%step);s<len;s+=step){if(s<.25||s>len-.25)continue;if(paint(crossing?'zebra':'lane-dash',r.osmId,a[0]+dx*s,a[1]+dz*s,crossing?Math.max(.6,r.width-.4):.12,crossing?.4:2,dx,dz))added++;}
   travel+=len;
  }
  if(crossing&&added)stats.crosswalkCount++;if(!crossing)stats.laneDashCount+=added;
 }
 const drains=[];
 // PLATEAU 9020 alone does not identify traffic lanes: no invented centerlines/crossings on unclassified areas.
 for(const a of roadFrontagesOnly?[]:areas){
  if(a.bridge)continue;const ring=a.rings[0];
  for(let i=1;i<ring.length;i++){
   const p=ring[i-1],q=ring[i],len=Math.hypot(q[0]-p[0],q[1]-p[1]);if(len<5)continue;const dx=(q[0]-p[0])/len,dz=(q[1]-p[1])/len;let nx=dz,nz=-dx;
   const x=(p[0]+q[0])/2,z=(p[1]+q[1])/2;if(!polygon(x+nx*.1,z+nz*.1,a.rings)){nx=-nx;nz=-nz;}
   const px=x+nx*.55,pz=z+nz*.55;if(!polygon(px,pz,a.rings)||drains.some(v=>Math.hypot(v[0]-px,v[1]-pz)<8))continue;
   if(!paint('drain-grate',a.id,px,pz,.38,.65,dx,dz,materials.dark))continue;
   for(let j=-2;j<=2;j++)paint('drain-slat',a.id,px+dx*j*.11,pz+dz*j*.11,.33,.035,dx,dz,materials.steel);
   drains.push([px,pz]);stats.drainCount++;break;
  }
 }
 for(const b of buckets.values()){
  const mesh=new THREE.InstancedMesh(b.geometry,b.material,b.matrices.length);mesh.name='japanese-street-batch-'+stats.meshCount;mesh.castShadow=b.material!==materials.paint;mesh.receiveShadow=true;
  b.matrices.forEach((m,i)=>mesh.setMatrixAt(i,m));mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();mesh.userData={fictional:true,parts:b.parts};root.add(mesh);stats.meshCount++;
 }
 stats.shopCount=frontages.length;stats.furnitureCount=furniture.length;stats.coverageCells=new Set(frontages.map(f=>Math.floor(f.position.x/100)+','+Math.floor(f.position.z/100))).size;
 let nightOn=false;const neonTable=new Map();
 function neonBase(){if(!neonTable.size){let i=0;for(const m of signs)neonTable.set(m,{base:.95,off:.06,ph:(hash('neon'+i)%628)/100,rate:.8+(hash('nr'+i++)%70)/100});neonTable.set(materials.glass,{base:.3,off:.04,ph:2.1,rate:.7});neonTable.set(materials.warm,{base:1.15,off:.06,ph:4.4,rate:.9});}return neonTable;}
 root.userData={fictional:true,assetOrigin:'project-procedural',placementEstimated:true,notice:'가상 일본 거리 보완입니다. 건물 윤곽·높이와 도로 원자료는 보존하고 점포 유형·가구·표식은 창작/추정했습니다. 실존 점포 고증 완료나 실제 영업 상태를 뜻하지 않습니다.',labels,frontages,furniture,markings,obstacles,stats,shopCount:stats.shopCount,roadAt,free:freeExcept,get neonMaterials(){return[...neonBase().keys()]},
  setNight(value){nightOn=Boolean(value);for(const m of new Set([...signs,materials.glass,materials.warm]))m.emissiveIntensity=nightOn?(neonBase().get(m)?.base??.95):(neonBase().get(m)?.off??.06);},
  updateNight(t){if(!nightOn)return;for(const[m,r]of neonBase()){const wave=.8+.2*Math.sin(t*r.rate+r.ph);const flick=Math.sin(t*11.3+r.ph*7)>.986?.55:1;m.emissiveIntensity=r.base*Math.max(.55,wave*flick);}}};
 return root;
}
