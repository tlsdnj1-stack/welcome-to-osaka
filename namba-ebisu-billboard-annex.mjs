import * as T from './assets/vendor/three/build/three.module.js';
import {surfaceGeometry} from './namba-map-surfaces.mjs';
import {batchAvatarParts} from './namba-avatar-batching.mjs';
import {drawCampaign} from './namba-public-frontages.mjs';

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
 glass.emissive.set('#c49a62');glass.emissiveIntensity=.04;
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
 box('annex-glazing-transom',width-.30,.07,.115,0,2.43,-.01,frame);
 box('annex-stone-sill',width-.20,.19,.23,0,.15,0,wall);
 const interior=new T.MeshStandardMaterial({color:'#9d7652',emissive:'#e5a86e',emissiveIntensity:.045,roughness:.47});
 for(const u of [-width*.31,-width*.123,width*.23]){
  box('annex-display-glass',1.16,1.48,.028,u,1.27,-.016,interior);
  box('annex-display-rail',1.21,.065,.065,u,1.05,.010,frame);
 }
 const entry=width*.09;
 box('annex-door-head',1.54,.13,.16,entry,2.44,.035,frame);
 for(const side of [-1,1]){
  box('annex-door-stile',.068,2.3,.14,entry+side*.75,1.25,.037,frame);
  box('annex-door-pull',.045,.37,.06,entry+side*.128,1.19,.088,boards);
 }
 box('annex-outer-wall',width-.04,2.28,.16,0,4.55,-.22,wall);
 for(const u of [-width*.44,0,width*.44])box('annex-board-support',.095,7,.19,u,6.65,-.25,frame);
 // 높이와 돌출량은 사진으로 추정하고, OSM의 외곽 너비는 그대로 써.
 const adverts=[];
 for(const [name,w,h,y,z,copy] of [
  ['annex-upper-board',width-.32,2.48,8.67,.02,['水辺の映画会','RIVERSIDE CINEMA','#172a43','#fff0d8','#e38a61','film']],
  ['annex-lower-board',width-.26,3.76,5.35,.07,['道頓堀 喫茶','COFFEE BY THE CANAL','#63312a','#ffebbd','#e4a86b','coffee']],
 ]){
  box(name,w,h,.24,0,y,z,boards);
  const map=drawCampaign(copy,(w-.17)/(h-.16));
  const color=map?'#ffffff':copy[2];
  const material=new T.MeshStandardMaterial({color,map,emissive:color,emissiveMap:map,emissiveIntensity:.16,roughness:.65});
  const print=new T.Mesh(new T.PlaneGeometry(w-.17,h-.16),material);
  print.name=name;print.position.set(0,y,z+.125);face.add(print);adverts.push(material);
 }
 batchAvatarParts(root);
 root.userData={osmWay:way,placementEstimated:true,currentAppearanceVerified:false,fictionalAdvertising:true,
  obstacle:{position:new T.Vector3(x,ground,z),points:footprint},
  setNight(on){glass.emissiveIntensity=on?.27:.04;interior.emissiveIntensity=on?.49:.045;for(const m of adverts)m.emissiveIntensity=on?.64:.16;},
 };
 return root;
}
