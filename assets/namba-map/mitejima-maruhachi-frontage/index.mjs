import * as THREE from '../../vendor/three/build/three.module.js';

const GML='bldg_fdf0db3a-aa47-447a-9e34-151fd8742913';
const PHOTO_SHA='2bb49de3551e49da8c4ba5aff22248826db044232150cef7caafad5b7cac9025';
const SOURCE_IDS=[GML+':lod1Solid:polygon:3',GML+':lod1Solid:polygon:6'];
const LICENSE='https://creativecommons.org/licenses/by-sa/4.0';
const EAST_NAME='スーパー マルハチ みてじま店';
const PHOTO_PARTS=new Map([
 ['assets/namba-map/mitejima-maruhachi-frontage/south-frosted-window-2011.png','5a7fd0b818e38e173435bf3c262f99e658093f8a060b7935c663e31e1afef31b'],
 ['assets/namba-map/mitejima-maruhachi-frontage/east-glazing-2011.png','ed2d28226f4ec863fdc28ce2269e505cf3be92e90880c3968de37d2dd1c4d91d'],
 ['assets/namba-map/mitejima-maruhachi-frontage/east-canopy-edge-2011.png','8c5c1af16fb1556a0960ae80dacc37e49c12c58188838b31079fdbf1dad0713f']
]);

// 가려진 사진 픽셀을 채우지 않고, 상호와 이미 확인된 유리 구조를 따로 그려.
function eastModeledMap(lettering){
 if(typeof document==='undefined')return null;
 const c=document.createElement('canvas');c.width=1024;c.height=lettering?128:256;const ctx=c.getContext('2d');
 if(lettering){
  ctx.fillStyle='#eee9dc';ctx.fillRect(0,0,1024,128);
  ctx.fillStyle='#26b6d1';ctx.fillRect(10,9,114,109);
  ctx.fillStyle='#53b895';ctx.beginPath();ctx.moveTo(10,108);ctx.bezierCurveTo(38,66,58,89,67,77);ctx.quadraticCurveTo(90,34,124,42);ctx.lineTo(124,118);ctx.lineTo(10,118);ctx.fill();
  ctx.strokeStyle='#f6fbf0';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(10,108);ctx.bezierCurveTo(38,66,58,89,67,77);ctx.quadraticCurveTo(90,34,124,42);ctx.stroke();
  ctx.fillStyle='#104590';ctx.textBaseline='middle';ctx.font='900 53px sans-serif';ctx.fillText('スーパー',145,62,225);
  ctx.font='900 109px sans-serif';ctx.fillText('マルハチ',385,65,450);
  ctx.font='800 36px sans-serif';ctx.fillText('みてじま店',852,89,170);
 }else{
  const glass=ctx.createLinearGradient(0,0,0,256);glass.addColorStop(0,'#54777c');glass.addColorStop(.64,'#789c9e');glass.addColorStop(.68,'#637374');glass.addColorStop(1,'#919e95');
  ctx.fillStyle=glass;ctx.fillRect(0,0,1024,256);
  ctx.fillStyle='#3693c0';for(const y of [181,184,187])ctx.fillRect(0,y,1024,1.3);
  ctx.fillStyle='#a9aaa0';ctx.fillRect(0,43,1024,6);ctx.fillRect(0,250,1024,6);
  for(let i=0;i<=8;i++)ctx.fillRect(i*127.5,0,5,256);
 }
 const map=new THREE.CanvasTexture(c);map.colorSpace=THREE.SRGBColorSpace;return map;
}

// Overlay only. The caller may gate facadeInfo.w for appliedSourceIds, never consume city geometry.
export function createMitejimaMaruhachiFrontage({buildings,definitions:d,textures}={}) {
 const group=new THREE.Group();group.name='mitejima-maruhachi-historical-frontage';
 group.userData={geometryConsumption:0,appliedSourceIds:[],columns:[],collisionObstacles:[],cameraObstacles:[],fullEnvelopeVerified:false,currentAppearanceVerified:false,qualityReviewStatus:'unverified',fallbackReason:null};
 const fail=reason=>{group.userData.fallbackReason=reason;return group;};
 if(!Array.isArray(buildings)||!(textures instanceof Map)||d?.version!==1||d.region!=='misenjima'||d.gmlId!==GML||d.rightsVerified!==true||d.sourcePhotoSha256!==PHOTO_SHA||d.license!=='CC BY-SA 4.0'||d.licenseUrl!==LICENSE||d.fullEnvelopeVerified!==false||d.currentAppearanceVerified!==false||d.geometryConsumption!==0)return fail('invalid-definition-or-rights');
 const building=buildings.find(b=>b.gmlId===GML);
 if(!building||JSON.stringify(building)!==JSON.stringify(d.buildingSnapshot)||building.baseY!==-4.7709||building.height?.meters!==5.368||d.baseY!==building.baseY||d.height!==building.height.meters)return fail('source-building-mismatch');
 if(!Array.isArray(d.surfaces)||d.surfaces.length!==2||!SOURCE_IDS.every(id=>d.surfaces.some(s=>s?.sourceId===id&&s.kind==='WallSurface'&&JSON.stringify(s)===JSON.stringify(building.surfaces.find(p=>p.sourceId===id)))))return fail('source-surface-mismatch');
 if(!Array.isArray(d.textures)||d.textures.length!==3||!Array.isArray(d.parts)||d.parts.length!==18)return fail('incomplete-frontage');
 const seenTextures=new Set(),seenParts=new Set();
 for(const t of d.textures){
  if(!t)return fail('invalid-photo-record');
  const texture=textures.get(t.path);
  if(seenTextures.has(t.path)||PHOTO_PARTS.get(t.path)!==t.sha256||t.runtimeAllowed!==true||t.license!=='CC BY-SA 4.0'||t.licenseUrl!==LICENSE||t.sourcePhotoSha256!==PHOTO_SHA||t.sourcePhotoSha1!=='ebcfb01b3850ff3a64656944eb7ecedc66ec440d'||t.sourceUrl!=='https://commons.wikimedia.org/wiki/File:Super_Maruhachi.jpg'||t.author!=='Mr.ちゅらさん'||t.captureDate!=='2011-08-24 12:31:50')return fail('photo-rights-mismatch');
  if(!texture?.isTexture||texture.image?.width!==t.width||texture.image?.height!==t.height||texture.userData?.sha256!==t.sha256||!/^[a-f0-9]{64}$/.test(t.sha256))return fail('missing-invalid-or-unverified-texture');
  seenTextures.add(t.path);
 }
 const prepared=[];
 for(const part of d.parts){
  if(!part)return fail('invalid-part-record');
  const surface=d.surfaces.find(s=>s.sourceId===part.sourceId),v=part.bounds,g=part.geometry;
  if(!surface||seenParts.has(part.id)||!['box','plane'].includes(part.shape)||!Array.isArray(v)||v.length!==6||!v.every(Number.isFinite)||!g||!Array.isArray(g.positions)||!g.positions.every(Number.isFinite)||!Array.isArray(g.uv)||!g.uv.every(Number.isFinite)||!Array.isArray(g.indices)||g.indices.some(i=>!Number.isInteger(i)||i<0||i>=g.positions.length/3))return fail('invalid-part-geometry');
  const [a,b]=surface.rings[0],length=Math.hypot(b[0]-a[0],b[2]-a[2]),tx=(b[0]-a[0])/length,tz=(b[2]-a[2])/length,nx=-tz,nz=tx;
  const [u0,u1,y0,y1,d0,d1]=v;
  if(u0<0||u1<=u0||u1>length||y0<0||y1<=y0||y1>building.height.meters||d0<0||d1<d0||d1>.65||part.shape==='plane'&&d0!==d1||part.shape==='box'&&d0===d1||part.texture&&!seenTextures.has(part.texture))return fail('out-of-wall-part');
  // Never duplicate the historical south sign, its canopy, or its four supports.
  if(part.sourceId===SOURCE_IDS[0]&&u1>=.28*length&&u0<=.68*length)return fail('preserved-south-relief-overlap');
  const local=[[u0,y0,d1],[u1,y0,d1],[u1,y1,d1],[u0,y1,d1]];
  if(part.shape==='box')local.push([u0,y0,d0],[u1,y0,d0],[u1,y1,d0],[u0,y1,d0]);
  if(g.positions.length!==local.length*3||g.uv.length!==local.length*2||g.indices.length!==(part.shape==='box'?36:6))return fail('invalid-part-topology');
  for(let i=0;i<local.length;i++){
   const [u,y,depth]=local[i],expected=[a[0]+tx*u+nx*depth,building.baseY+y,a[2]+tz*u+nz*depth];
   if(expected.some((value,k)=>Math.abs(value-g.positions[i*3+k])>1e-7))return fail('geometry-world-coordinate-mismatch');
  }
  prepared.push({part,surface,tx,tz,nx,nz});seenParts.add(part.id);
 }
 // Build off-group so any failed gate leaves both photographs and relief absent.
 const meshes=[],columns=[],cameraObstacles=[];
 try {
  for(const {part,surface,tx,tz,nx,nz} of prepared){
   const g=part.geometry,geometry=new THREE.BufferGeometry();
   const origin=surface.rings[0][0];
   // Wall-local Float32 attributes avoid sub-millimetre drift at the district's large world coordinates.
   geometry.setAttribute('position',new THREE.Float32BufferAttribute(g.positions.map((value,i)=>value-origin[i%3]),3));
   geometry.setAttribute('uv',new THREE.Float32BufferAttribute(g.uv,2));geometry.setIndex(g.indices);geometry.computeVertexNormals();
   const texture=part.texture?textures.get(part.texture):null;
   // Retain supplied textures' ownership; this factory never disposes caller caches.
   if(texture){texture.colorSpace=THREE.SRGBColorSpace;texture.needsUpdate=true;}
    const lettering=part.id==='east-maruhachi-lettering',modeled=lettering||part.id==='east-center-glazing',map=modeled?eastModeledMap(lettering):texture;
    const material=new THREE.MeshStandardMaterial({color:map?'#ffffff':part.color,map,roughness:part.role==='glazing'||part.role==='modeled-glazing'?.46:.86,metalness:part.role==='door-frame'?.35:0,alphaTest:texture?.5:0,side:THREE.FrontSide,flatShading:true,emissive:lettering?'#a9a498':'#000000',emissiveMap:lettering?map:null,emissiveIntensity:.23});
   const mesh=new THREE.Mesh(geometry,material);mesh.name=part.id;mesh.position.fromArray(origin);
    mesh.userData={sourceId:part.sourceId,gmlId:GML,role:part.role,sourcePhotoSha256:PHOTO_SHA,placementEstimated:true,currentAppearanceVerified:false,texture:part.texture??null};
    if(lettering)mesh.userData.observedText=EAST_NAME;
   meshes.push(mesh);
   if(part.shape==='box'){
    const [u0,u1,y0,y1,d0,d1]=part.bounds,a=surface.rings[0][0];
    const polygon=[[u0,d0],[u1,d0],[u1,d1],[u0,d1]].map(([u,depth])=>[a[0]+tx*u+nx*depth,a[2]+tz*u+nz*depth]);
    const obstacle={id:part.id,sourceId:part.sourceId,polygon,minY:building.baseY+y0,maxY:building.baseY+y1,role:part.role};
    cameraObstacles.push(obstacle);
    if(part.role==='column'||part.role==='plinth')columns.push(obstacle);
   }
  }
  }catch(error){for(const mesh of meshes){mesh.geometry.dispose();if(mesh.material.map?.isCanvasTexture)mesh.material.map.dispose();mesh.material.dispose();}return fail('construction-failed');}
 group.add(...meshes);
 group.userData.appliedSourceIds=[...SOURCE_IDS];group.userData.columns=columns.filter(x=>x.role==='column');
 group.userData.collisionObstacles=columns;group.userData.cameraObstacles=cameraObstacles;
 group.userData.captureDate='2011-08-24 12:31:50';group.userData.placementEstimated=true;group.userData.photoToWallRegistrationVerified=false;group.userData.cornerSeamRegistrationVerified=false;
 return group;
}
