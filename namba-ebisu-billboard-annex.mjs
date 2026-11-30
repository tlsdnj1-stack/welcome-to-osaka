import * as T from './assets/vendor/three/build/three.module.js';
import {surfaceGeometry} from './namba-map-surfaces.mjs';
import {batchAvatarParts} from './namba-avatar-batching.mjs';

const way=222963565,footprint=[[-45.1459,-35.0016],[-33.0148,-35.1458],[-32.7768,-15.1322],[-44.9079,-14.988]];

export function createEbisuBillboardAnnex(data,heightAt){
 if(data.origin?.lat!==34.669067||data.origin?.lon!==135.5013||
    ![222963551,222963573].every(id=>data.buildings.some(b=>b.osmId===id))||
    data.buildings.some(b=>b.osmId===way||b.center?.[0]>-44.9&&b.center[0]<-33.02&&b.center[1]>-35&&b.center[1]<-15.14))return null;
 const [east,west]=footprint.slice(2),dx=east[0]-west[0],dz=east[1]-west[1],width=Math.hypot(dx,dz);
 const nx=-dz/width,nz=dx/width,x=(west[0]+east[0])/2,z=(west[1]+east[1])/2,ground=heightAt(x+nx*.65,z+nz*.65);
 if(!Number.isFinite(ground))return null;
 const materials=[
  new T.MeshStandardMaterial({color:'#a29b8b',roughness:.86}),
  new T.MeshStandardMaterial({color:'#adafa9',roughness:.67,metalness:.13}),
  new T.MeshStandardMaterial({color:'#353a37',roughness:.3,metalness:.18}),
  new T.MeshStandardMaterial({color:'#737778',roughness:.69,metalness:.34}),
 ];
 const [wall,boards,glass,frame]=materials,root=new T.Group(),face=new T.Group(),roofHeight=ground+5.7;
 root.name='ebisu-billboard-annex';
 face.position.set(x,ground,z);face.rotation.y=Math.atan2(nx,nz);root.add(face);
 function box(name,w,h,d,u,y,v,material){
  const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),material);
  mesh.name=name;mesh.position.set(u,y,v);face.add(mesh);return mesh;
 }
 const at=(p,y)=>[p[0],y,p[1]];
 for(let i=0;i<footprint.length;i++){
  if(i===2)continue;
  const a=footprint[i],b=footprint[(i+1)%4];
  const geo=surfaceGeometry([[at(a,ground),at(a,roofHeight),at(b,roofHeight),at(b,ground),at(a,ground)]]);
  root.add(new T.Mesh(geo,wall));
 }
 root.add(new T.Mesh(surfaceGeometry([[...footprint,footprint[0]].reverse().map(p=>at(p,roofHeight))]),wall));
 box('annex-glazing',width-.3,3.23,.09,0,1.675,-.07,glass);
 for(let i=0;i<=8;i++)box('annex-mullion',.065,3.3,.115,(i/8-.5)*(width-.38),1.67,-.01,frame);
 box('annex-glazing-header',width-.14,.14,.17,0,3.38,-.02,frame);
 box('annex-outer-wall',width-.04,2.28,.16,0,4.55,-.22,wall);
 for(const u of [-width*.44,0,width*.44])box('annex-board-support',.095,7,.19,u,6.65,-.25,frame);
 // 높이와 돌출량은 사진으로 추정하고, OSM의 외곽 너비는 그대로 써.
 box('annex-upper-board',width-.32,3.58,.28,0,8.19,.03,boards);
 box('annex-lower-board',width-.14,4.28,.31,0,5.51,.14,boards);
 const photoPanel=new T.Mesh(new T.PlaneGeometry(width*.73,2.32),new T.MeshStandardMaterial({roughness:.78,emissive:'#ffffff',emissiveIntensity:.06}));
 photoPanel.name='ebisu-billboard-annex-glazing-photo';photoPanel.visible=false;photoPanel.position.set(-.78,1.97,.06);photoPanel.raycast=()=>{};
 photoPanel.userData={texture:'assets/namba-map/authorized-appearance/ebisu-annex-glazing-2026.jpg',
  setNight(on){photoPanel.material.emissiveIntensity=on?.21:.06;},
  setTexture(texture){texture.colorSpace=T.SRGBColorSpace;Object.assign(photoPanel.material,{map:texture,emissiveMap:texture});photoPanel.material.needsUpdate=true;photoPanel.visible=true;},
 };
 face.add(photoPanel);
 batchAvatarParts(root);
 root.userData={osmWay:way,placementEstimated:true,currentAppearanceVerified:false,
  obstacle:{position:new T.Vector3(x,ground,z),points:footprint},photoPanel,
 };
 return root;
}
