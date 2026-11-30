import * as THREE from './assets/vendor/three/build/three.module.js';
import {hepWheel,hepCabin,hepWindows,hepRibbonPane,grandFin,grandShade} from './assets/namba-map/umeda-reference-details.mjs';

const hepId='bldg_4ff4bbe2-0870-49d6-b26e-4c40e55642d5';
const grandId='bldg_947f6fc4-dfdf-460a-aba9-11304a35e021';
const hepSource='https://commons.wikimedia.org/wiki/File:HEP_FIVE_20260223.jpg';
const grandSource='https://commons.wikimedia.org/wiki/File:Grand_Front_Osaka_2026-07.jpg';
const steel=new THREE.MeshStandardMaterial({color:'#9a9990',metalness:.58,roughness:.39});
// Two runs on the photographed side of the wheel; elevations and endpoints are estimated.
const hepRibbons=[
 {y:24.25,zMin:-3915.5,zMax:-3885.2,ids:new Set([
  'poly-17f74ff8-51ab-487a-8a82-cf868395f131','poly-3beb1fd8-3433-44da-9d2e-eb25380454c1',
  'poly-c377bb8e-96c8-4567-bc72-4d1372c9af7d','poly-ec9c4fdd-09ce-40cd-adf7-53ea500a1239',
 ])},
 {y:30.35,zMin:-3917.5,zMax:-3883.0,ids:new Set([
  'poly-a52d3160-5b99-48a2-99d9-b162632ac7b4','poly-d12cf43c-9dd2-4c20-97fe-3f35a3072d88',
  'poly-4aed21df-b43c-423f-b862-af995ff3299c','poly-c62fbf27-4ea4-49d0-bae6-589f33688e6e',
 ])},
];

function blenderGeometry([positions,indices]){
 const geometry=new THREE.BufferGeometry();
 geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
 geometry.setIndex(indices);
 geometry.computeVertexNormals();
 return geometry;
}

// The closed LOD2 volume identifies the ride. Keep its original faces for audit,
// and only hide that volume when the known set of ride surfaces is present.
function wheelSources(building){
 const surfaces=(building?.surfaces??[]).filter(s=>{
  const p=s.rings.flat(),ys=p.map(q=>q[1]);
  return Math.min(...ys)>=41.65&&Math.max(...ys)>60&&p.every(([x,,z])=>x> -145&&x< -72&&z> -3882&&z< -3866);
 });
 return surfaces.length===45&&surfaces.some(s=>s.sourceId==='poly-eb4d05fd-3d1b-44ea-83a0-8063feb38610')
  ? new Set(surfaces.map(s=>s.sourceId)) : new Set();
}

function instanceMesh(name,model,material,parts){
 const object=new THREE.InstancedMesh(blenderGeometry(model),material,parts.length);
 const transform=new THREE.Object3D();
 for(const [i,[x,y,z,w,h,d,yaw]] of parts.entries()){
  transform.position.set(x,y,z);transform.scale.set(w,h,d);transform.rotation.y=yaw;transform.updateMatrix();
  object.setMatrixAt(i,transform.matrix);
 }
 object.name=name;object.computeBoundingSphere();
 return object;
}

function makeWheel(sourceSurfaceIds){
 const group=new THREE.Group();
 group.name='hep-five-open-wheel';group.position.set(-108.73,55.31,-3874.12);group.rotation.y=.0838;
 group.userData={buildingId:hepId,sourceSurfaceIds:[...sourceSurfaceIds],source:hepSource,captureDate:'2026-02-23',dimensionsEstimated:true,currentAppearanceVerified:false};
 const red=new THREE.MeshStandardMaterial({color:'#ad2338',roughness:.37,metalness:.42});
 const glaze=new THREE.MeshStandardMaterial({color:'#29424c',roughness:.34,metalness:.24});
 const truss=new THREE.Mesh(blenderGeometry(hepWheel),red);truss.name='hep-five-open-truss';group.add(truss);
 const cabins=[],windows=[];
 // The ring follows the raw map and the OSM axis; cabin spacing is visual reconstruction.
 for(let i=0;i<52;i++){
  const a=i*Math.PI/26,x=35.8*Math.cos(a),y=35.8*Math.sin(a)+.12;
  cabins.push([x,y,0,1,1,1,0]);
  windows.push([x,y+.26,0,1,1,1,0]);
 }
 group.add(instanceMesh('hep-five-cabins',hepCabin,red,cabins),instanceMesh('hep-five-cabin-windows',hepWindows,glaze,windows));
 return group;
}

function curtainMaterial(color, horizontal, vertical){
 const size=64,pixels=new Uint8Array(size*size*4);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const seam=x<2||y<2,light=seam?106:200+Math.round(x*.37);
  pixels.set([light,light,light,255],(y*size+x)*4);
 }
 const map=new THREE.DataTexture(pixels,size,size);map.colorSpace=THREE.SRGBColorSpace;
 map.wrapS=map.wrapT=THREE.RepeatWrapping;map.generateMipmaps=true;
 map.minFilter=THREE.LinearMipmapLinearFilter;map.magFilter=THREE.LinearFilter;map.needsUpdate=true;
 return {material:new THREE.MeshStandardMaterial({color,map,metalness:.17,roughness:.47,emissive:color,emissiveIntensity:.10}),horizontal,vertical};
}

function fitHepRibbon(surface,geometry,panes){
 const band=hepRibbons.find(ribbon=>ribbon.ids.has(surface.sourceId));
 if(!band)return false;
 const n=geometry.attributes.normal,nx=n.getX(0),nz=n.getZ(0);
 geometry.computeBoundingBox();
 const {min,max}=geometry.boundingBox;
 const start=Math.max(min.z,band.zMin),end=Math.min(max.z,band.zMax);
 if(nx>=0||nz>=0||end-start<.2||band.y-.8<min.y||band.y+.8>max.y)return false;
 const length=(end-start)/Math.abs(nx),count=Math.max(1,Math.round(length/1.65));
 for(let i=0;i<count;i++){
  const z=start+(end-start)*(i+.5)/count;
  const x=max.x+(z-min.z)*(-nz/nx);
  panes.push([x+nx*.06,band.y,z+nz*.06,length/count-.045,1.43,.075,Math.atan2(nx,nz)]);
 }
 return true;
}

export function createUmedaReferenceDetails(data){
 const proxyIds=wheelSources(data.buildings.find(b=>b.gmlId===hepId));
 const podium=curtainMaterial('#58696b',1.47,4.3),tower=curtainMaterial('#547d9d',2.27,2.15);
 const ribbonGlass=new THREE.MeshStandardMaterial({color:'#73b1ca',metalness:.22,roughness:.34,emissive:'#316783',emissiveIntensity:.18});
 const panes=[],ribbonIds=[],fins=[],podiumIds=[],towerIds=[];
 function classify(building,surface,geometry){
  if(surface.kind!=='WallSurface')return null;
  if(building.gmlId===hepId&&fitHepRibbon(surface,geometry,panes))ribbonIds.push(surface.sourceId);
  if(building.gmlId!==grandId)return null;
  geometry.computeBoundingBox();
  const {min,max}=geometry.boundingBox,p=geometry.attributes.position,n=geometry.attributes.normal;
  const nx=n.getX(0),nz=n.getZ(0);
  if(Math.abs(n.getY(0))>.05)return null;
  const south=nz>.70&&min.x>=-615.6&&max.x<=-540.2&&min.z>=-3863;
  const base=south&&Math.abs(min.y-2.37)<.06&&Math.abs(max.y-23.58)<.06;
  const foot=south&&Math.abs(min.y+3.82)<.06&&Math.abs(max.y-2.37)<.06;
  const middle=south&&min.y>=23.52&&max.y<=35;
  const terrace=south&&Math.abs(min.y-34.94)<.06&&Math.abs(max.y-41.72)<.06;
  const mainTower=min.y>44.3&&min.y<44.7&&max.y>165.8&&max.y<166.2&&
    (nx<-.97&&nz>.10&&nz<.21||nz>.97&&nx>.12&&nx<.21||nx<-.15&&nz>.24);
  if(!base&&!foot&&!middle&&!terrace&&!mainTower)return null;
  const material=mainTower?tower:podium,uv=geometry.attributes.uv;
  let lo=Infinity,hi=-Infinity;
  for(let i=0;i<p.count;i++){
   const u=(p.getX(i)+595)*nz-(p.getZ(i)+3893)*nx;
   lo=Math.min(lo,u);hi=Math.max(hi,u);
   uv.setXY(i,u/material.horizontal,p.getY(i)/material.vertical);
  }
  if(base||terrace){
   podiumIds.push(surface.sourceId);
   const count=Math.max(1,Math.round((hi-lo)/(base?1.24:4.75))),x=(min.x+max.x)/2,z=(min.z+max.z)/2;
   for(let i=0;i<count;i++){
    const offset=(hi-lo)*((i+.5)/count-.5);
    const y=base?21.15:38.32,height=base?26.2:6.65,width=base?.15:.66;
    fins.push([x+nz*offset+nx*.27,y,z-nx*offset+nz*.27,width,height,base?.40:.66,Math.atan2(nx,nz)]);
   }
  }
  if(mainTower)towerIds.push(surface.sourceId);
  return {key:mainTower?'grand-front-tower-glass':'grand-front-podium-glass',material:material.material};
 }
 function finish(group){
  if(proxyIds.size)group.add(makeWheel(proxyIds));
  if(panes.length){
   const glass=instanceMesh('hep-five-west-ribbon-glass',hepRibbonPane,ribbonGlass,panes);
   const tint=new THREE.Color();
   panes.forEach((_,i)=>glass.setColorAt(i,tint.setScalar(.45+.55*((i*7)%11)/10)));
   glass.userData={buildingId:hepId,sourceSurfaceIds:ribbonIds,source:hepSource,captureDate:'2026-02-23',dimensionsEstimated:true,currentAppearanceVerified:false};
   group.add(glass);
  }
  if(!fins.length)return;
  const podiumFins=instanceMesh('grand-front-podium-fins',grandFin,steel,fins);
  podiumFins.userData={source:grandSource,captureDate:'2026-07-08',buildingId:grandId,sourceSurfaceIds:podiumIds,dimensionsEstimated:true,currentAppearanceVerified:false};
  group.add(podiumFins);
  if(!towerIds.length)return;
  const shades=[];
  // Two flat tower runs, kept clear of the curved glass returns.
  for(const [x,z,width,yaw] of [[-594.19,-3881.22,49.8,.162],[-628.27,-3906.85,49.8,-1.407]]){
   for(let y=49.0;y<163;y+=4.25)shades.push([x,y,z,width,.30,1.13,yaw]);
  }
  const brows=instanceMesh('grand-front-tower-shades',grandShade,steel,shades);
  brows.userData={buildingId:grandId,sourceSurfaceIds:towerIds,source:grandSource,dimensionsEstimated:true,currentAppearanceVerified:false};
  group.add(brows);
 }
 return {proxyIds,classify,finish,setNight(value){
  ribbonGlass.emissiveIntensity=value?.28:.18;
  podium.material.emissiveIntensity=value?.32:.10;
  tower.material.emissiveIntensity=value?.22:.10;
 }};
}
