import * as THREE from './assets/vendor/three/build/three.module.js';
import {blenderKitGeometry} from './assets/namba-map/street-furniture/blender-kit.mjs';

const cellSize=96;
const finish=['#b5aa99','#8d8a82','#a98d7e','#b6b4a9','#829195','#77766c'].map(v=>new THREE.Color(v));

function slice(rings,y,tx,tz){
 const crossings=[];
 for(const ring of rings)for(let i=0;i<ring.length;i++){
  const a=ring[i],b=ring[(i+1)%ring.length];
  if((a[1]>y)===(b[1]>y))continue;
  const t=(y-a[1])/(b[1]-a[1]);
  crossings.push((a[0]+(b[0]-a[0])*t)*tx+(a[2]+(b[2]-a[2])*t)*tz);
 }
 crossings.sort((a,b)=>a-b);
 const runs=[];
 for(let i=1;i<crossings.length;i+=2)runs.push([crossings[i-1],crossings[i]]);
 return runs;
}

function intersectRuns(a,b){
 const runs=[];
 for(const [left,right] of a)for(const [start,end] of b){
  const x=Math.max(left,start),y=Math.min(right,end);
  if(y-x>1.2)runs.push([x,y]);
 }
 return runs;
}

// Fit the manufactured bands to the actual PLATEAU plane, including holes in the wall.
export function createBlenderFacades(buildings,{excludeBuildingIds=[],excludeSurfaceIds=[],excludeBeltSurfaceIds=[]}={}){
 const group=new THREE.Group();group.name='osaka-blender-facades';
 const excluded=new Set(excludeBuildingIds),protectedSurfaces=new Set(excludeSurfaceIds),protectedBelts=new Set(excludeBeltSurfaceIds),cells=new Map();
 const material=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.78,flatShading:true});
 const a=new THREE.Vector3(),b=new THREE.Vector3(),cross=new THREE.Vector3(),normal=new THREE.Vector3(),pose=new THREE.Object3D();
 let buildingCount=0,wallCount=0,instances=0;
 for(const building of buildings){
  if(excluded.has(building.gmlId)||!Number.isFinite(building.baseY))continue;
  const id=building.gmlId??'',choice=(id.charCodeAt(id.length-1)||0)%finish.length,seen=new Set();
  for(const wall of building.surfaces??[]){
   if(wall.kind!=='WallSurface'||protectedSurfaces.has(wall.sourceId))continue;
   const [ring,...holes]=wall.rings;
   if(ring.length<3)continue;
   const [ox,oy,oz]=ring[0];
   normal.set(0,0,0);let low=Infinity,high=-Infinity;
   for(let i=0;i<ring.length;i++){
    const p=ring[i],q=ring[(i+1)%ring.length];
    a.set(p[0]-ox,p[1]-oy,p[2]-oz);b.set(q[0]-ox,q[1]-oy,q[2]-oz);
    normal.add(cross.crossVectors(a,b));low=Math.min(low,p[1]);high=Math.max(high,p[1]);
   }
   if(high-low<1.6||normal.lengthSq()<1e-8)continue;
   normal.normalize();
   if(Math.abs(normal.y)>.1||ring.some(p=>Math.abs((p[0]-ox)*normal.x+(p[1]-oy)*normal.y+(p[2]-oz)*normal.z)>.04))continue;
   const horizontal=Math.hypot(normal.x,normal.z),nx=normal.x/horizontal,nz=normal.z/horizontal,tx=nz,tz=-nx;
   const levels=[['facadeCap',high-.20,.18]];
   const streetBelt=building.baseY+3.82;
   if(!protectedBelts.has(wall.sourceId)&&low<building.baseY+.8&&streetBelt+.2<high-.40)levels.push(['facadeBelt',streetBelt,.15]);
   let hasDetail=false;
   for(const [profile,y,half] of levels){
    const rings=[ring,...holes];
    const probes=[y-half,y,y+half];
    // Include both sides of a hole that starts or ends inside the profile.
    for(const loop of rings)for(const p of loop){
     if(p[1]>y-half+.001&&p[1]<y+half-.001)probes.push(p[1]-.0001,p[1]+.0001);
    }
    let runs=slice(rings,probes[0],tx,tz);
    for(const altitude of probes.slice(1)){
     runs=intersectRuns(runs,slice(rings,altitude,tx,tz));
     if(!runs.length)break;
    }
    const plane=ox*nx+oz*nz-(y-oy)*normal.y/horizontal;
    pose.rotation.y=Math.atan2(nx,nz);
    for(const [start,end] of runs){
     if(end-start<1.45)continue;
     const center=(start+end)/2,x=tx*center+nx*plane,z=tz*center+nz*plane;
     const key=[profile,x.toFixed(2),y.toFixed(2),z.toFixed(2)].join('/');
     if(seen.has(key))continue;
     seen.add(key);hasDetail=true;instances++;
     const col=Math.floor(x/cellSize),row=Math.floor(z/cellSize),cellKey=`${col},${row}`;
     let cell=cells.get(cellKey);
     if(!cell){cell={x:(col+.5)*cellSize,z:(row+.5)*cellSize,parts:new Map(),meshes:[]};cells.set(cellKey,cell);}
     if(!cell.parts.has(profile))cell.parts.set(profile,[]);
     pose.position.set(x,y,z);pose.scale.set(end-start-.20,1,1);pose.updateMatrix();
     cell.parts.get(profile).push([pose.matrix.clone(),finish[choice]]);
    }
   }
   if(hasDetail)wallCount++;
  }
  if(seen.size)buildingCount++;
 }
 for(const cell of cells.values()){
  for(const [profile,parts] of cell.parts){
   const mesh=new THREE.InstancedMesh(blenderKitGeometry(profile),material,parts.length);
   mesh.name=`osaka-${profile}-${cell.x},${cell.z}`;
   parts.forEach(([matrix,color],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color);});
   mesh.computeBoundingSphere();mesh.receiveShadow=true;cell.meshes.push(mesh);group.add(mesh);
  }
  cell.parts.clear();
 }
 const last=new THREE.Vector3(Infinity,Infinity,Infinity);
 group.userData={buildingCount,wallCount,instances,placementEstimated:true,update(eye){
  if(last.distanceToSquared(eye)<64)return;
  last.copy(eye);
  for(const {x,z,meshes} of cells.values()){
   const visible=Math.hypot(eye.x-x,eye.z-z)<195&&eye.y<115;
   for(const mesh of meshes)mesh.visible=visible;
  }
 }};
 return group;
}
