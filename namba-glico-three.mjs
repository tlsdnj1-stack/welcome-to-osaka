import * as THREE from './assets/vendor/three/build/three.module.js';
import {facadeAnchor} from './namba-storefronts.mjs';
import {batchAvatarParts} from './namba-avatar-batching.mjs';
import {sampleSpec} from './assets/namba-map/glico-three/definitions.mjs';
export const glicoThreePanels=sampleSpec.panels;
export const glicoThreeAssetMap=sampleSpec.assetMap;
export const glicoThreeBuildingIds=Object.freeze(['bldg_dbb9aa26-307a-4437-9ae4-0bf14437c614','bldg_7bf89cd8-a58a-4891-a357-3162812dde2d','bldg_8c47976a-840f-413d-9bd8-fd1dfbcaed85']);

export function createGlicoThreeDetails(data,heightAt){
 const root=new THREE.Group();root.name='glico-three-building-details';
 const unit=new THREE.BoxGeometry(1,1,1),steel=new THREE.MeshStandardMaterial({color:'#343c3c',metalness:.78,roughness:.38}),aluminium=new THREE.MeshStandardMaterial({color:'#b5bdb8',metalness:.7,roughness:.3}),tile=new THREE.MeshStandardMaterial({color:'#d7d4c8',roughness:.84}),back=new THREE.MeshStandardMaterial({color:'#182223',roughness:.72}),glass=new THREE.MeshStandardMaterial({color:'#126c78',metalness:.32,roughness:.19,emissive:'#175d60',emissiveIntensity:.03}),warm=new THREE.MeshStandardMaterial({color:'#887956',roughness:.65,emissive:'#f2ba70',emissiveIntensity:.08});
 const lights=[],textureErrors=[],photoSurfaces=[];
 function box(g,name,w,h,d,x,y,z,material){
  if(![w,h,d,x,y,z].every(Number.isFinite)||Math.min(w,h,d)<=0)throw Error('글리코 시안 치수가 유효하지 않습니다');
  const mesh=new THREE.Mesh(unit,material);mesh.name=name;mesh.scale.set(w,h,d);mesh.position.set(x,y,z);mesh.castShadow=mesh.receiveShadow=true;g.add(mesh);return mesh;
 }
 function grid(g,w,lo,hi,columns,rows,z,material){
  box(g,'recessed-glazing',w,hi-lo,.13,0,(lo+hi)/2,z-.12,glass);
  for(let i=0;i<=columns;i++)box(g,'vertical-mullion',.075,hi-lo,.17,-w/2+w*i/columns,(lo+hi)/2,z,material);
  for(let i=0;i<=rows;i++)box(g,'horizontal-transom',w,.075,.17,0,lo+(hi-lo)*i/rows,z,material);
 }
 function photo(g,name,path,w,h,y,z,nightBrightness){
  const mesh=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:'#fff',toneMapped:false}));mesh.name=name;mesh.position.set(0,y,z);mesh.visible=false;g.add(mesh);photoSurfaces.push({mesh,path,nightBrightness});return mesh;
 }
 for(const id of glicoThreeBuildingIds){
  const b=data.buildings.find(b=>b.gmlId===id);if(!b)throw Error('글리코 시안의 실제 건물이 없습니다: '+id);
  const f=facadeAnchor(b,-1),g=new THREE.Group(),w=f.len,ground=heightAt(f.x+f.nx*.6,f.z+f.nz*.6),roof=b.baseY+b.height.meters;
  if(!Number.isFinite(ground))throw Error('글리코 시안 지면 높이가 없습니다');
  g.name=id===glicoThreeBuildingIds[0]?'glico-building-detail':id===glicoThreeBuildingIds[1]?'snow-zetteria-building-detail':'chintai-building-detail';
  g.position.set(f.x+f.nx*.045,0,f.z+f.nz*.045);g.rotation.y=Math.atan2(f.nx,f.nz);g.userData={buildingId:id,placementEstimated:true};root.add(g);
  // shortcut: 정면 치수는 공식 윤곽/사진 비례 대조 추정이며 후면·내부는 만들지 않는다.
  box(g,'front-recess',w-.1,roof-ground,.15,0,(roof+ground)/2,-.01,back);
  for(const side of[-1,1]){
   box(g,'facade-edge-pier',.14,roof-ground,.30,side*(w/2-.07),(roof+ground)/2,.07,tile);
   box(g,'return-wall',.12,roof-ground,2.6,side*(w/2-.07),(roof+ground)/2,-1.25,tile);
   for(let y=ground+3.4;y<roof;y+=3.4)box(g,'side-floor-rail',.16,.12,2.6,side*(w/2-.07),y,-1.25,aluminium);
  }
  grid(g,w-.5,ground+.22,id===glicoThreeBuildingIds[0]?Math.max(ground+3.05,roof-29.4-.22):ground+3.05,4,id===glicoThreeBuildingIds[0]?2:1,.15,aluminium);
  for(const side of[-1,1])box(g,'recessed-door-handle',.035,.7,.05,side*.13,ground+1.35,.27,aluminium);
  box(g,'entrance-step',w,.12,.65,0,ground+.04,.25,tile);
  box(g,'entrance-canopy',w,.14,.72,0,ground+3.18,.25,aluminium);
  if(id===glicoThreeBuildingIds[0]){
   const bottom=roof-42.2+12.8,lo=roof-8.4;
   box(g,'sign-underside-sill',w+.18,.17,.8,0,bottom-.15,.23,aluminium);
   box(g,'rooftop-glass-volume',w*.99,8.25,2.1,0,roof-4.2,-1.02,glass);
   photo(g,'rooftop-glass-reference',sampleSpec.roofGlass,w*.97,w*.97*96/113,(roof+lo)/2,.12,.32);
   grid(g,w-.22,lo,roof,4,3,.1,steel);
   box(g,'rooftop-coping',w+.1,.20,2.5,0,roof+.07,-.95,aluminium);
   for(const y of[lo-.25,lo-.65])box(g,'roof-service-rail',w+.1,.10,.35,0,y,.19,steel);
  }else if(id===glicoThreeBuildingIds[1]){
   const p=glicoThreePanels.find(p=>p.id==='snow-blue'),top=p.top+9.1;
   box(g,'rooftop-led-cabinet',w*.97,8.65,.65,0,top-4.325,.04,steel);
   photo(g,'roof-display-artwork',sampleSpec.roofDisplay,w*.92,8.4,top-4.325,.372,.65);
   for(const x of[-w*.46,w*.46])box(g,'rooftop-screen-rail',.10,8.9,.17,x,top-4.325,.39,aluminium);
   for(const y of[top,top-8.7])box(g,'rooftop-screen-transom',w,.10,.17,0,y,.39,aluminium);
   const h=(w-.28)*554/1460,low=glicoThreePanels.find(p=>p.id==='zetteria').bottom;photo(g,'zetteria-lower-storefront',sampleSpec.eastLower,w-.28,h,low-h/2-.08,.32,.65);
  }else{
   const high=glicoThreePanels.find(p=>p.id==='estem').top;
   for(const x of[-w*.36,w*.36])box(g,'advertising-tower-upright',.15,high-9.6,.2,x,(high+9.6)/2,-.25,steel);
   for(let y=11.6;y<high;y+=1.6)box(g,'advertising-tower-crossrail',w*.76,.1,.18,0,y,-.28,steel);
   const low=glicoThreePanels.find(p=>p.id==='chintai').bottom;
   box(g,'white-advertising-backing',w*.81,high-low,.18,0,(high+low)/2,.045,tile);
   const h=(w*.81)*720/1960;photo(g,'chintai-lower-storefront',sampleSpec.westLower,w*.81,h,low-h/2-.10,.32,.8);
  }
  const stripMaterial=new THREE.MeshStandardMaterial({color:'#d8e4de',emissive:'#b5ded9',emissiveIntensity:.05,roughness:.4});lights.push(stripMaterial);
  box(g,'entrance-linear-light',w-.3,.045,.06,0,ground+3.08,.48,stripMaterial);
  box(g,'interior-back-wall',w-.6,.6,.07,0,ground+1.8,-.15,warm);
 }
 batchAvatarParts(root);
 root.userData={buildingIds:[...glicoThreeBuildingIds],placementEstimated:true,notice:sampleSpec.notice,textureErrors,
  async loadTextures(loader){textureErrors.length=0;for(const {mesh} of photoSurfaces){mesh.visible=false;mesh.material.map=null;}
   await Promise.all(photoSurfaces.map(async({mesh,path})=>{
   try{const t=await loader.loadAsync(path);if(!(t?.image?.width>0&&t.image.height>0))throw Error('외관 사진 디코딩 실패');t.colorSpace=THREE.SRGBColorSpace;mesh.material.map=t;mesh.material.needsUpdate=true;mesh.visible=true;}
   catch(error){textureErrors.push({path,error:String(error)});}
  }));},
  update(time,night){for(const m of lights)m.emissiveIntensity=night?.8+.06*Math.sin(time*.7):.04;glass.emissiveIntensity=night?.15:.03;warm.emissiveIntensity=night?.7:.07;for(const s of photoSurfaces)s.mesh.material.color.setScalar(night?s.nightBrightness:1);}
 };
 return root;
}
