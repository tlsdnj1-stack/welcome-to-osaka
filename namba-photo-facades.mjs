import * as THREE from './assets/vendor/three/build/three.module.js';

export function createEbisuRetailPhotoPanels(data,heightAt){
 const buildingId='bldg_6b39f217-6938-46f4-be4f-b63dadaf6e73';
 const nissouId='bldg_52193e01-cf9a-489d-9baf-06917e3b056c';
 const west=[-31.9402,-1.3829,-15.2864],corner=[-10.7189,-1.3829,-15.2036],north=[-10.4342,-1.3829,-35.8018];
 const nissouWest=[-53.0358,-2.4529,-14.3687],nissouEast=[-46.2686,-2.4529,-14.4022];
 const nissouRing=[nissouEast,[-46.2686,16.8541,-14.4022],[-53.0358,16.8541,-14.3687],nissouWest,nissouEast];
 const definitions=[
  {name:'hm-east-sign-photo',sourceId:'poly-034ef4bc-3690-46c9-bbc9-c3603b758ed3',a:corner,b:north,points:6,width:2.14,height:.77,centerY:3.69,along:16.05,offset:.88,file:'ebisu-hm-east-sign-2020.jpg',captureDate:'2020-09-04',night:.68},
  {name:'nissou-shikoku-river-photo',buildingId:nissouId,ground:[-49.6,-13.68],ring:nissouRing,sourceId:'poly-144089a6-e5c1-436b-8d31-9dd8ef71b793',a:nissouWest,b:nissouEast,points:5,width:5.65,height:8.53,centerY:8.05,along:3.65,offset:.52,file:'nissou-shikoku-river-2026.jpg',captureDate:'2026-02-01',night:.28},
 ];
 return definitions.flatMap(d=>{
  const id=d.buildingId??buildingId,building=data.buildings.find(b=>b.gmlId===id);
  const wall=building?.surfaces.find(s=>s.kind==='WallSurface'&&s.sourceId===d.sourceId),ring=wall?.rings[0];
  if(wall?.rings.length!==1||ring.length!==d.points||ring[0].some((v,i)=>v!==ring.at(-1)[i])||![d.a,d.b].every(p=>ring.some(q=>p.every((v,i)=>v===q[i]))))return [];
  if(d.ring&&JSON.stringify(ring)!==JSON.stringify(d.ring))return [];
  const floor=heightAt(...(d.ground??[-21.3775,-14.4897]));
  const a=new THREE.Vector3(...d.a),u=new THREE.Vector3(...d.b).sub(a).normalize(),n=new THREE.Vector3(-u.z,0,u.x);
  if(!Number.isFinite(floor)||floor+d.centerY-d.height/2<a.y||floor+d.centerY+d.height/2>Math.max(...ring.map(p=>p[1])))return [];
  const material=new THREE.MeshStandardMaterial({color:'#fff',roughness:.73,emissive:'#fff',emissiveIntensity:.06});
  const mesh=new THREE.Mesh(new THREE.PlaneGeometry(d.width,d.height),material);
  mesh.name=d.name;mesh.position.copy(a).addScaledVector(u,d.along).addScaledVector(n,d.offset);
  mesh.position.y=floor+d.centerY;mesh.rotation.y=Math.atan2(n.x,n.z);
  mesh.visible=false;mesh.raycast=()=>{};
  mesh.userData={buildingId:id,sourceId:d.sourceId,texture:'assets/namba-map/authorized-appearance/'+d.file,captureDate:d.captureDate,placementEstimated:true,currentAppearanceVerified:false,
   setNight(value){material.emissiveIntensity=value?d.night:.06;},
   setTexture(texture){texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=4;Object.assign(material,{map:texture,emissiveMap:texture});material.needsUpdate=true;mesh.visible=true;}
  };
  return [mesh];
 });
}

export function createChiboPhotoFacade(data){
 const buildingId='bldg_4627a63a-9a4b-4501-a552-cc62ec40519d',sourceId=buildingId+':lod1Solid:polygon:1';
 const wall=data.buildings.find(b=>b.gmlId===buildingId)?.surfaces.find(s=>s.kind==='WallSurface'&&s.sourceId===sourceId);
 // 사진 속 남벽이 바뀌면 다른 벽이나 근접 건물로 자동 이동하지 않아.
 const ring=[[234.6232,-1.4382,30.3746],[247.0779,-1.4382,29.9861],[247.0779,39.9471,29.9861],[234.6232,39.9471,30.3746],[234.6232,-1.4382,30.3746]];
 if(JSON.stringify(wall?.rings)!==JSON.stringify([ring]))return null;
 const a=new THREE.Vector3(...ring[0]),u=new THREE.Vector3(...ring[1]).sub(a),along=u.length()/2-.3;
 u.normalize();
 const n=new THREE.Vector3(-u.z,0,u.x);
 const material=new THREE.MeshStandardMaterial({color:'#ffffff',roughness:.84,emissive:'#ffffff',emissiveIntensity:.08});
 function panel(w,h,left,right,mat){
  const geometry=new THREE.PlaneGeometry(w,h),uv=geometry.attributes.uv;
  for(let i=0;i<uv.count;i++)uv.setX(i,(left+(right-left)*uv.getX(i))/1024);
  const face=new THREE.Mesh(geometry,mat);face.raycast=()=>{};return face;
 }
 const mesh=panel(9.2,11.9,1,767,material);
 mesh.name='chibo-dotonbori-south-photo';
 mesh.position.copy(a).addScaledVector(u,along).addScaledVector(n,.045);mesh.position.y=14.6;
 mesh.rotation.y=Math.atan2(n.x,n.z);
 mesh.visible=false;
 const sign=panel(1.55,11.6,785,1007,material.clone());
 sign.name='chibo-dotonbori-vertical-sign';sign.position.set(5.0,-.8,.265);
 const cabinet=new THREE.Mesh(new THREE.BoxGeometry(1.55,11.6,.26),new THREE.MeshStandardMaterial({color:'#262c32',roughness:.78}));
 cabinet.position.set(sign.position.x,sign.position.y,.13);cabinet.raycast=()=>{};
 mesh.add(sign,cabinet);
 mesh.userData={buildingId,sourceId,texture:'assets/namba-map/authorized-appearance/chibo-upper-stone-2023.jpg',captureDate:'2023-04-22',placementEstimated:true,currentAppearanceVerified:false};
 mesh.userData.setNight=night=>{material.emissiveIntensity=night?.22:.08;sign.material.emissiveIntensity=night?.58:.08;};
 mesh.userData.setTexture=t=>{t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;for(const m of [material,sign.material]){Object.assign(m,{map:t,emissiveMap:t});m.needsUpdate=true;}mesh.visible=true;};
 return mesh;
}

export function createPhotoFacades(stores,panels){
 const group=new THREE.Group();group.name='photo-matched-facades';const ids=new Set(),textured=new Set();
 for(const p of panels){
  const s=stores.find(s=>s.id===p.shopId);
  const upper=p.mount==='upper-signage'&&p.placementEstimated===true;
  if(!s||ids.has(p.id)||!p.id||![p.from,p.to,p.bottom,p.top].every(Number.isFinite)||p.from<0||p.to>1||p.from>=p.to||p.bottom<(upper?s.height:s.height-s.signHeight)-.001||p.top>s.height+(upper?3:.001)||p.top<=p.bottom)throw new Error('사진 패널의 점포·구간·높이가 유효하지 않아');
  if(!/^assets\/namba-map\/photo-facades\/[a-z0-9_.-]+\.(?:jpg|png)$/i.test(p.texture)||!/^assets\/namba-map\/photo-facades\/[a-z0-9_.-]+\.png$/i.test(p.mask)||!/^https?:\/\//.test(p.sourceUrl)||!/^[a-f0-9]{64}$/i.test(p.sourceSha256))throw new Error('사진 원본 근거나 자산 경로가 유효하지 않아');
  ids.add(p.id);const [nx,nz]=s.normal,w=s.width*(p.to-p.from),offset=((p.from+p.to)/2-.5)*s.width;
  const material=new THREE.MeshStandardMaterial({color:'#ffffff',roughness:.62,metalness:.015,emissive:'#fff6e6',emissiveIntensity:.18,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});material.name='photo-'+p.id;
  const m=new THREE.Mesh(new THREE.PlaneGeometry(w,p.top-p.bottom),material);m.name=p.id;m.rotation.y=Math.atan2(nx,nz);m.position.set(s.frontPoint[0]+nz*offset+nx*(s.projection+.012),s.frontPoint[1]+(p.bottom+p.top)/2,s.frontPoint[2]-nx*offset+nz*(s.projection+.012));m.visible=false;m.userData={...p,photoMatched:true};group.add(m);if(p.coversText)textured.add(s.id);
 }
 group.userData.texturedStoreIds=[...textured];group.userData.textureErrors=[];
 group.userData.loadTextures=async loader=>{await Promise.all(group.children.map(async m=>{try{const [map,mask]=await Promise.all([loader.loadAsync(m.userData.texture),loader.loadAsync(m.userData.mask)]);map.colorSpace=THREE.SRGBColorSpace;mask.colorSpace=THREE.NoColorSpace;map.anisotropy=4;Object.assign(m.material,{map,emissiveMap:mask});m.material.needsUpdate=true;m.visible=true;}catch(error){m.visible=false;group.userData.textureErrors.push({id:m.name,error:String(error)});}}));const failedStores=new Set(group.children.filter(m=>!m.visible).map(m=>m.userData.shopId));for(const m of group.children)if(failedStores.has(m.userData.shopId))m.visible=false;group.userData.texturedStoreIds=[...new Set(group.children.filter(m=>m.visible&&m.userData.coversText).map(m=>m.userData.shopId))];};
 group.userData.update=(time,night)=>{for(let i=0;i<group.children.length;i++)group.children[i].material.emissiveIntensity=night?.34*(1+.025*Math.sin(time*.6+i*1.7)):.035;};
 return group;
}

export function surfaceTextVisible(scene,camera,point,raycaster){
 const origin=camera.getWorldPosition(new THREE.Vector3()),direction=point.clone().sub(origin),distance=direction.length();if(distance<.05)return true;
 raycaster.set(origin,direction.normalize());raycaster.near=0;raycaster.far=Math.max(0,distance-.045);
 const hits=raycaster.intersectObject(scene,true),visible=!hits.some(hit=>{const o=hit.object,m=Array.isArray(o.material)?o.material[hit.face?.materialIndex||0]:o.material;if(!o.isMesh||!m||m.transparent||m.opacity<.95||m.depthWrite===false)return false;for(let p=o;p;p=p.parent)if(!p.visible)return false;return true;});
 raycaster.far=Infinity;return visible;
}
