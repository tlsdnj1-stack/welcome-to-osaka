import * as THREE from './assets/vendor/three/build/three.module.js';
import {facadeAnchor,createKinryuStorefront,createImaiStorefront} from './namba-storefronts.mjs';
import {createKinryuDragon} from './namba-kinryu-dragon.mjs';
import {createStreetLandmarks} from './namba-street-landmarks.mjs';
import {createTaroSign} from './namba-taro-sign.mjs';
import {createDonkiExterior,donkiAssetMap} from './namba-donki.mjs';
import {createDonkiStreetSide} from './namba-donki-street-side.mjs';
import {createGroundFloorShops} from './namba-ground-floor-shops.mjs';
import {createPhotoFacades,createChiboPhotoFacade,createEbisuRetailPhotoPanels} from './namba-photo-facades.mjs';
import {createEbisuBillboardAnnex} from './namba-ebisu-billboard-annex.mjs';
import {createEbisubashiFrontages} from './namba-ebisubashi-frontages.mjs';
import {createExpandedSignage} from './namba-expanded-signage.mjs';
import {definitions as def} from './assets/namba-map/authorized-appearance/definitions.mjs';
import {createDotonboriHotel,HOTEL_BUILDING_ID} from './namba-dotonbori-hotel.mjs';
import {createSennichiSourceFronts} from './namba-sennichi-source-fronts.mjs';
import {createGlicoThreeDetails,glicoThreePanels,glicoThreeAssetMap} from './namba-glico-three.mjs';

export const buildingIds=Object.freeze([...new Set([
 HOTEL_BUILDING_ID,
 'bldg_dbb9aa26-307a-4437-9ae4-0bf14437c614','bldg_62a12ed7-ad07-4a43-8a33-c8720026bbaa',
 'bldg_f69a1c58-1722-49b3-b47b-254e12d42c86','bldg_26aea7d1-9827-4bf8-b74f-a482b8139da7',
 'bldg_bc4a46b3-c8b8-4921-b928-b880430f9d0a','bldg_cc426d3c-863a-46bc-a89f-43ddb6cfb41b',
 ...def.shops.map(s=>s.buildingGmlId),...def.ebisu.panels.map(p=>p.buildingGmlId).filter(Boolean),...def.expanded.panels.map(p=>p.buildingGmlId)
])]);

export function createRecognizablePlaces(data,heightAt,materials={}){
 if(!Array.isArray(data?.buildings)||typeof heightAt!=='function')throw Error('지도와 지형 높이가 필요합니다');
 const root=new THREE.Group();root.name='recognizable-dotonbori-places';
 const ground=(x,z)=>{const y=heightAt(x,z);if(!Number.isFinite(y))throw Error('명소 지형 높이가 유한하지 않습니다');return y;};
 const byId=id=>{const b=data.buildings.find(b=>b.gmlId===id);if(!b)throw Error('명소의 실제 건물이 없습니다: '+id);return b;};
 buildingIds.forEach(byId);
 const landmark=(id,direction)=>facadeAnchor(byId(data.landmarks[id].buildingId),direction,data.landmarks[id].position);
 const steel=new THREE.MeshStandardMaterial({color:'#45494a',metalness:.64,roughness:.5});
 const box=(parent,w,h,d,x,y,z,material=steel)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);m.position.set(x,y,z);parent.add(m);return m;};
 const pose=(g,f,y)=>{g.position.set(f.x,y,f.z);g.rotation.y=Math.atan2(f.nx,f.nz);root.add(g);return g;};
 const gf=landmark('glico',-1),gb=gf.building;
 // 20m 간판 위의 약 8.4m 유리 옥상도 공식 전체 건물 높이에 포함된다.
 const glico=pose(new THREE.Group(),gf,gb.baseY+gb.height.meters-42.2);glico.name='glico-sign';
 box(glico,10.38,20,.8,0,22.8,-.12);
 const glicoPhoto=new THREE.Mesh(new THREE.PlaneGeometry(10.38,20),new THREE.MeshBasicMaterial({color:'#ffffff',toneMapped:false}));
 glicoPhoto.name='glico-photo';glicoPhoto.position.set(0,22.8,.34);glicoPhoto.visible=false;glico.add(glicoPhoto);
 for(const x of[-5.3,5.3])box(glico,.16,22,.16,x,22.7,-.4);
 const kf=landmark('kinryu',-1),kinryu=pose(new THREE.Group(),kf,ground(kf.x+kf.nx*.5,kf.z+kf.nz*.5));kinryu.name='kinryu-dotonbori';
 kinryu.scale.x=Math.min(1,(kf.len+.2)/9.8);
 box(kinryu,8.6,3,.5,0,5.5,0,new THREE.MeshStandardMaterial({color:'#8f2b23',roughness:.59}));
 const kinryuTrim=new THREE.MeshStandardMaterial({color:'#f8a84d',emissive:'#ff982e',roughness:.46});
 kinryuTrim.userData.nightDriven=true;
 box(kinryu,6.15,.038,.035,-.90,6.935,.281,kinryuTrim).name='kinryu-orange-top-trim';
 for(const x of [-3.97,2.17])box(kinryu,.038,2.92,.035,x,5.48,.281,kinryuTrim);
 const kinryuLamp=new THREE.PointLight('#ffc385',0,7,2);
 kinryuLamp.name='kinryu-sign-wash';kinryuLamp.position.set(-.85,4.13,2.15);kinryu.add(kinryuLamp);
 const kinryuCounterLight=new THREE.PointLight('#ffbc76',0,5,2);
 kinryuCounterLight.name='kinryu-counter-light';kinryuCounterLight.position.set(-.52,2.14,1.23);kinryu.add(kinryuCounterLight);
 const kinryuStorefront=createKinryuStorefront();kinryu.add(kinryuStorefront,createKinryuDragon());
 const ib=data.buildings.find(b=>b.osmId===222964052),imf=facadeAnchor(ib,-1);
 const imai=pose(createImaiStorefront(),imf,ground(imf.x+imf.nx*.5,imf.z+imf.nz*.5));imai.scale.x=Math.min(1,imf.len/5.5);
 const street=createStreetLandmarks(data,ground,true,true);root.add(street);
 const kani=street.getObjectByName('kani-honten'),nakaza=street.getObjectByName('nakaza-building');
 const taro=createTaroSign();taro.position.fromArray(nakaza.userData.taroMount);nakaza.add(taro);
 const df=landmark('donki',1),donkiGround=ground(df.x+df.nx*.5,df.z+df.nz*.5);
 const donki=pose(createDonkiExterior(df,donkiGround,materials),df,donkiGround);
 const north=facadeAnchor(df.building,-1),donkiStreet=createDonkiStreetSide(north,ground(north.x+north.nx*.5,north.z+north.nz*.5));root.add(donkiStreet);donki.userData.photoParts.push(...donkiStreet.userData.photoParts);
 const groundShops=createGroundFloorShops(data,def.shops,ground);root.add(groundShops);
 const photoFacades=createPhotoFacades(groundShops.userData.stores,def.photos);root.add(photoFacades);
 const ebisuFrontages=createEbisubashiFrontages(data,{...def.ebisu,panels:glicoThreePanels},ground);root.add(ebisuFrontages);
 const glicoThreeDetails=createGlicoThreeDetails(data,ground);root.add(glicoThreeDetails);
  const appearanceAssetMap={...def.assetMap,...glicoThreeAssetMap,...donkiAssetMap,...Object.fromEntries(donkiStreet.userData.photoParts.map(p=>[p.path,p.path]))};
   const annex=createEbisuBillboardAnnex(data,ground);
   if(annex)root.add(annex);
   const selectedPhotoPanels=[createChiboPhotoFacade(data),...createEbisuRetailPhotoPanels(data,ground),annex?.userData.photoPanel].filter(Boolean);
   for(const panel of selectedPhotoPanels){if(!panel.parent)root.add(panel);const path=panel.userData.texture;appearanceAssetMap[path]=path;}
 const expandedSignage=createExpandedSignage(data,def.expanded,ground);root.add(expandedSignage);
 const hotel=createDotonboriHotel(byId(HOTEL_BUILDING_ID),ground);root.add(hotel);
 const sennichiFronts=createSennichiSourceFronts(data,ground);root.add(sennichiFronts);
 const places=[],labels=[...hotel.userData.labels];
 function inside([x,z],points){let yes=false;for(let i=0,j=points.length-1;i<points.length;j=i++){const a=points[i],b=points[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])yes=!yes;}return yes;}
 const outside=p=>!data.buildings.some(b=>inside(p,b.points));
 function addPlace(id,ko,ja,f,bids,target,arrival=null){
  // shortcut: presets are street-side geometry checks, not surveyed accessibility routes.
  if(!arrival){for(const d of[6,5,4,3,2.5,2]){const p=[target[0]+f.nx*d,target[2]+f.nz*d];if(outside(p)){arrival=p;break;}}}
  if(!arrival||!outside(arrival))throw Error('건물 밖 명소 도착점을 찾지 못했습니다: '+id);
  const camera=[arrival[0],ground(...arrival)+2.5,arrival[1]],normal=[f.nx,0,f.nz];
  const point=[f.x,ground(f.x+f.nx*.5,f.z+f.nz*.5)+1.5,f.z];
  places.push({id,ko,ja,point,normal,arrival:[...arrival],target,camera,fov:id==='glico'?47:id==='donki'?84:id==='kinryu'||id==='kani'?82:72,buildingIds:bids,placementEstimated:true});
  labels.push({id,ko,ja,point:[target[0],target[1]+1,target[2]],normal,size:.45,fictional:false});
 }
 root.updateMatrixWorld(true);
  const obstacles=[kinryuStorefront,donki,donkiStreet,hotel].flatMap(g=>{const scale=g.getWorldScale(new THREE.Vector3());return g.userData.obstacles.map(o=>({position:g.localToWorld(o.position.clone()),radius:o.radius*Math.max(scale.x,scale.z),points:o.points.map(([x,z])=>{const p=g.localToWorld(new THREE.Vector3(x,0,z));return[p.x,p.z];})}));});
  if(annex)obstacles.push(annex.userData.obstacle);
 addPlace('glico','글리코 사인','道頓堀グリコサイン',gf,[gb.gmlId],glico.localToWorld(new THREE.Vector3(0,22.8,.4)).toArray(),[-2,-5]);
 addPlace('kinryu','킨류라멘 도톤보리점','金龍ラーメン 道頓堀店',kf,[kf.building.gmlId],kinryu.localToWorld(new THREE.Vector3(0,3.5,1)).toArray());
 addPlace('imai','이마이 본점','道頓堀 今井本店',imf,[ib.gmlId],imai.localToWorld(new THREE.Vector3(0,2,.5)).toArray());
 for(const [id,ko,ja,g] of[['kani','카니도라쿠 본점','かに道楽 道頓堀本店',kani],['nakaza','나카자 · 쿠이다오레 타로','中座くいだおれビル・くいだおれ太郎',nakaza]]){
  const f=g.userData.facade;addPlace(id,ko,ja,f,[g.userData.gmlId],g.localToWorld(new THREE.Vector3(...(id==='kani'?[0,6.8,1.5]:g.userData.taroMount))).toArray());
 }
 addPlace('donki','돈키호테 도톤보리점','ドン・キホーテ 道頓堀店',df,[df.building.gmlId],donki.localToWorld(new THREE.Vector3(0,17.1,4.5)).toArray(),[df.x+df.nx*28.64,df.z+df.nz*28.64]);
 for(const s of groundShops.userData.stores){const d=def.shops.find(d=>d.id===s.id),f={x:s.frontPoint[0],z:s.frontPoint[2],nx:s.normal[0],nz:s.normal[1]};addPlace(s.id,d.nameKo,d.nameJa,f,[s.buildingGmlId],[f.x,s.frontPoint[1]+s.height,f.z]);}
 for(const [id,g,p,size,ko,ja,vertical]of[
  ['kinryu',kinryu,[3.37,5.4,.75],.38,'킨류라멘','金龍ラーメン',true],
  ['imai',imai,[-.72,2.1,.39],.22,'이마이','今井',true],
  ['kani',kani,kani.userData.signAnchor,.62,'카니도라쿠','かに道楽',false],
  ['nakaza',nakaza,nakaza.userData.signAnchor,.58,'나카자 쿠이다오레 빌딩','中座くいだおれビル',false]
 ])Object.assign(labels.find(l=>l.id===id),{point:g.localToWorld(new THREE.Vector3(...p)).toArray(),size,ko,ja,vertical,surfaceLettering:true});
 function mountLettering(label,owner,[x,y,z],width,height,extra){
  const world=(x,y,z)=>owner.localToWorld(new THREE.Vector3(x,y,z)).toArray();
  const normal=new THREE.Vector3(0,0,1).transformDirection(owner.matrixWorld).toArray();
  Object.assign(label,{point:world(x,y,z),normal,width,height,
   quad:[[-1,1],[1,1],[1,-1],[-1,-1]].map(([u,v])=>world(x+u*width/2,y+v*height/2,z)),
   originalLettering:true,surfaceLettering:true,landmarkSign:true,facingThreshold:.14,maxDistance:50,...extra});
  return label;
 }
 mountLettering(labels.find(l=>l.id==='kinryu'),kinryu,[3.37,5.4,.75],.78,3.93,{color:'#f1e3c3'});
 labels.push(mountLettering({id:'kinryu-orb',ko:'킨류',ja:'金龍',size:.19,fictional:false},
   kinryu,[.4,4.052,1.655],.54,.26,{color:'#ffe2a2',maxDistance:24}));
 mountLettering(labels.find(l=>l.id==='kani'),kani,kani.userData.signAnchor,kani.userData.signWidth,.66,
  {ja:'かに道楽 本店',color:'#181c1c',size:.56});
 const {nx,nz}=nakaza.userData.facade;
 const signPoint=(x,y,z)=>nakaza.localToWorld(new THREE.Vector3(x,y,z)).toArray();
 for(const {id,text,color,x,y,z,width,height,size,vertical} of nakaza.userData.signs){
  const quad=[[-1,1],[1,1],[1,-1],[-1,-1]].map(([u,v])=>signPoint(x+u*width/2,y+v*height/2,z));
  const sign={id,ko:text,ja:text,color,point:signPoint(x,y,z),quad,width,height,size,vertical,normal:[nx,0,nz],facingThreshold:.12,maxDistance:56,originalLettering:true,landmarkSign:true,fictional:false,placementEstimated:true,referenceSource:'https://commons.wikimedia.org/wiki/File:Nakaza_Kuidaore_2025-04.jpg'};
  if(id==='nakaza')Object.assign(labels.find(l=>l.id===id),sign);else labels.push(sign);
 }
 labels.push(mountLettering({id:'kani-charcoal-banner',fictional:false,ko:'숯불구이 코스',ja:'炭火焼き会席',size:.53,vertical:true,
   color:'#a62d23',placementEstimated:true,referenceSource:'https://douraku.co.jp/lacne/photo/upload/OYRbCZyjstBd8H4l.jpg'},
   kani,kani.userData.charcoalBanner,.76,5.9,{}));
 let night=false;
 const textureErrors=[];
    const setNight=value=>{night=Boolean(value);kinryuTrim.emissiveIntensity=night?1.04:.09;kinryuLamp.intensity=night?17:0;kinryuCounterLight.intensity=night?7:0;for(const panel of selectedPhotoPanels)panel.userData.setNight(night);hotel.userData.setNight(night);sennichiFronts.userData.setNight(night);const t=night?root.userData.glicoNightTexture:root.userData.glicoDayTexture;if(t){glicoPhoto.material.map=t;glicoPhoto.material.needsUpdate=true;}photoFacades.userData.update(0,night);ebisuFrontages.userData.update(0,night);glicoThreeDetails.userData.update(0,night);expandedSignage.userData.update(0,night);kani.userData.setNight(night);nakaza.userData.setNight(night);donki.userData.setNight(night);donkiStreet.userData.setNight(night);};
 root.userData={places,labels,obstacles,decoratedBuildingIds:[...buildingIds],assetPaths:Object.values(appearanceAssetMap),textureErrors,photoFacades,expandedSignage,groundShops,ebisuFrontages,glicoThreeDetails,setNight,update(seconds,night){if(!Number.isFinite(seconds))return;kani.userData.update(seconds);glicoThreeDetails.userData.update(seconds,night);donki.userData.update(seconds,night);},
  async loadTextures(loader){
   textureErrors.length=0;const cache=new Map();
   const proxy={loadAsync(url){
    const path=Object.keys(appearanceAssetMap).find(path=>url===path||url===new URL('./'+path,import.meta.url).href);
    if(!path)return Promise.reject(Error('허용하지 않은 사진 경로: '+url));
    if(!cache.has(path))cache.set(path,(async()=>{try{const t=await loader.loadAsync(new URL('./'+appearanceAssetMap[path],import.meta.url).href);if(!(t?.image?.width>0&&t.image.height>0)){t?.dispose?.();throw Error('사진 디코딩 실패');}return t;}catch(error){textureErrors.push({path:appearanceAssetMap[path],error:String(error)});throw error;}})());
    return cache.get(path);
   }};
   glicoPhoto.visible=false;glicoPhoto.material.map=null;root.userData.glicoDayTexture=null;root.userData.glicoNightTexture=null;
   photoFacades.userData.textureErrors.length=0;for(const m of photoFacades.children){m.visible=false;m.material.map=null;m.material.emissiveMap=null;}
   ebisuFrontages.userData.failedPanels.length=0;for(const p of ebisuFrontages.userData.panels){p.mesh.visible=false;p.mesh.material.map=null;p.dayTexture=null;p.nightTexture=null;}
    await Promise.all([
     ...selectedPhotoPanels.map(async panel=>{panel.visible=false;try{panel.userData.setTexture(await proxy.loadAsync(panel.userData.texture));}catch{/* 사진이 없으면 원본 벽면을 유지해. */}}),
     (async()=>{try{const p=def.ebisu.panels.find(p=>p.id==='glico'),[day,nightMap]=await Promise.all([proxy.loadAsync(p.textures.day),proxy.loadAsync(p.textures.night)]);for(const t of[day,nightMap]){t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;}root.userData.glicoDayTexture=day;root.userData.glicoNightTexture=nightMap;glicoPhoto.visible=true;}catch{/* Keep the cabinet and DOM name as the safe fallback. */}})(),
    photoFacades.userData.loadTextures(proxy),ebisuFrontages.userData.loadTextures(proxy),glicoThreeDetails.userData.loadTextures(proxy),expandedSignage.userData.loadTextures(proxy),donki.userData.loadTextures(proxy)
   ]);
   for(const p of ebisuFrontages.userData.panels)p.mesh.visible=Boolean(p.dayTexture&&p.nightTexture);
   root.userData.texturedStoreIds=[...photoFacades.userData.texturedStoreIds,...expandedSignage.userData.texturedStoreIds,...(donki.userData.photoParts.every(({mesh,material})=>mesh.visible&&material.map?.image?.width>0)?['donki']:[])];
   setNight(night);return {loaded:cache.size-textureErrors.length,failed:textureErrors.length};
  }
 };
 setNight(false);return root;
}
