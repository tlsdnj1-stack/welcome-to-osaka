import * as THREE from '../../vendor/three/build/three.module.js';
import {BINDING as B} from './binding.mjs';

async function digest(bytes){return [...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(v=>v.toString(16).padStart(2,'0')).join('');}
async function readAsset(fetcher,name,expected){
 const response=await fetcher(new URL(name,import.meta.url));
 if(!response.ok)throw Error('asset response '+name);
 const bytes=await response.arrayBuffer();if(await digest(bytes)!==expected)throw Error('asset SHA256 '+name);return bytes;
}
function approved(r){
 return r?.decision==='approved'&&typeof r.reviewer==='string'&&r.reviewer.length>0&&typeof r.evidenceURL==='string'&&/^https:\/\//.test(r.evidenceURL)&&
 r.buildingId===B.buildingId&&r.surfaceId===B.surfaceId&&r.photoSha256===B.photo.sha256&&r.textureSha256===B.texture.sha256&&r.buffersSha256===B.buffers.sha256&&
 r.building3DRightsCleared===true&&r.allThirdPartyRightsCleared===true&&r.registrationApproved===true&&r.acceptsCoarseRecessMismatch===true&&
 r.license==='CC BY-SA 3.0'&&r.attributionAndShareAlikeAccepted===true;
}
function localVerificationAllowed(r){
 const host=globalThis.location?.hostname;
 const verification=r?.kind==='user-reported-local-verification'&&r.scope==='local-verification-only'&&r.userStatement==='검증해줘 권리는 받았어';
 const application=r?.kind==='user-reported-local-application'&&r.scope==='local-game-application'&&r.userStatement==='적용시켜줘'&&r.priorRightsStatement==='검증해줘 권리는 받았어';
 return (!host||['localhost','127.0.0.1','[::1]'].includes(host))&&(verification||application)&&r.evidenceType==='user-reported'&&r.buildingId===B.buildingId&&r.surfaceId===B.surfaceId&&r.photoSha256===B.photo.sha256&&r.textureSha256===B.texture.sha256&&r.buffersSha256===B.buffers.sha256;
}
function publicRedistributionAllowed(r){
 const p=r?.publicRedistribution;
 return p?.kind==='user-attribution-redistribution-authorization'&&p.scope==='public-attribution-based'&&p.userStatement==='출처표기만 하면 상업 재배포 합법이니까 하자 시작해줘'&&r.buildingId===B.buildingId&&r.surfaceId===B.surfaceId&&r.photoSha256===B.photo.sha256&&r.textureSha256===B.texture.sha256&&r.buffersSha256===B.buffers.sha256;
}
async function originalMatches(building){
 if(building?.gmlId!==B.buildingId||!Array.isArray(building.surfaces))return false;
 for(const [key,value]of Object.entries(B.sourceMetadata))if(JSON.stringify(building[key])!==JSON.stringify(value))return false;
 const layout=building.surfaces.map(s=>[s.sourceId,s.kind,s.rings.map(r=>r.length)]);
 if(JSON.stringify(layout)!==JSON.stringify(B.sourceLayout))return false;
 const values=building.surfaces.flatMap(s=>s.rings.flatMap(r=>r.flat()));
 if(values.some(v=>!Number.isFinite(v)))return false;
 const bytes=new ArrayBuffer(values.length*8),view=new DataView(bytes);values.forEach((v,i)=>view.setFloat64(i*8,v,true));
 return await digest(bytes)===B.sourcePositionsSha256;
}
async function decodeTexture(bytes){
 // ImageBitmap ignores Texture.flipY; apply orientation and alpha mode at decode time.
 const bitmap=await createImageBitmap(new Blob([bytes],{type:'image/png'}),{imageOrientation:'flipY',premultiplyAlpha:'none'});
 const texture=new THREE.Texture(bitmap);texture.needsUpdate=true;return texture;
}

// No shared runtime, source geometry, UV, facade gate or collision registration is changed here.
export async function createUmedaSkyFacade({building,rightsReceipt=null,verificationReceipt=null,localUseReceipt=null,fetcher=fetch,textureLoader=decodeTexture}={}){
 const group=new THREE.Group();group.name='umeda-sky-facade';
 group.userData={buildingId:B.buildingId,originalGeometryConsumed:0,fullEnvelope:false,currentAppearanceVerified:false,publicClearanceShipped:false,sourceSpace:'district-source-XYZ'};
 const result={group,appliedSurfaceIds:[],cameraProbeMeshes:[],originalGeometryConsumed:0,status:'blocked',reason:'independent rights and registration receipt required',setNight(){}};
 const owned=[];let texture=null;
 try{
  const localVerification=localVerificationAllowed(localUseReceipt??verificationReceipt),localApplication=localVerification&&localUseReceipt?.scope==='local-game-application',publicUse=publicRedistributionAllowed(localUseReceipt??verificationReceipt);
  if(!approved(rightsReceipt)&&!localVerification&&!publicUse)return result;
  if(!await originalMatches(building))throw Error('exact source building/rings/footprint/height mismatch');
  const definitionBytes=await readAsset(fetcher,'facade.json',B.definitionSha256);
  const definition=JSON.parse(new TextDecoder().decode(definitionBytes));
  if(definition.surfaceId!==B.surfaceId||definition.photo.sha256!==B.photo.sha256)throw Error('photo/face correspondence mismatch');
  const [bufferBytes,pngBytes]=await Promise.all([readAsset(fetcher,B.buffers.file,B.buffers.sha256),readAsset(fetcher,B.texture.file,B.texture.sha256)]);
  const data=JSON.parse(new TextDecoder().decode(bufferBytes));
  texture=await textureLoader(pngBytes);
  if(!texture?.isTexture||texture.image?.width!==B.texture.size[0]||texture.image?.height!==B.texture.size[1])throw Error('RGBA photograph decode failed');
  texture.colorSpace=THREE.SRGBColorSpace;texture.wrapS=texture.wrapT=THREE.ClampToEdgeWrapping;
  texture.minFilter=THREE.LinearMipmapLinearFilter;texture.magFilter=THREE.LinearFilter;
  const materials=[new THREE.MeshStandardMaterial({map:texture,color:0xffffff,metalness:.1,roughness:.66,transparent:false,alphaTest:.5,side:THREE.FrontSide,emissiveIntensity:0}),
   new THREE.MeshStandardMaterial({color:0x3d474b,metalness:.7,roughness:.4,side:THREE.FrontSide}),
   new THREE.MeshStandardMaterial({color:0x60747c,metalness:.55,roughness:.48,side:THREE.FrontSide}),
   new THREE.MeshStandardMaterial({color:0x989f9e,metalness:.3,roughness:.56,side:THREE.FrontSide})];
  owned.push(...materials);
  if(data.batches.length!==4)throw Error('merged batch contract mismatch');
  const pending=[];
  for(const [index,batch]of data.batches.entries()){
   if(batch.position.length%9!==0||batch.normal.length!==batch.position.length||batch.uv.length!==batch.position.length/3*2||batch.position.some(v=>!Number.isFinite(v)))throw Error('invalid merged geometry');
   const geometry=new THREE.BufferGeometry();owned.push(geometry);
   for(const [name,size]of [['position',3],['normal',3],['uv',2]])geometry.setAttribute(name,new THREE.Float32BufferAttribute(batch[name],size));
   geometry.userData.memberRanges=data.members.filter(m=>m.batch===index);geometry.computeBoundingBox();geometry.computeBoundingSphere();
   const mesh=new THREE.Mesh(geometry,materials[index]);mesh.name='umeda-sky-observed-'+batch.material;
   mesh.userData={buildingId:B.buildingId,sourceSurfaceId:B.surfaceId,depthMeasured:false,photoDerived:true,collidable:false};
   pending.push(mesh);
  }
  group.add(...pending);result.appliedSurfaceIds=[B.surfaceId];result.cameraProbeMeshes=[...pending];
  result.status=localApplication?'local-game-application':localVerification?'local-verification-only':publicUse?'public-attribution-applied':'ready-with-explicit-external-receipt';result.reason=null;
  group.userData.rightsReceipt=rightsReceipt;
  group.userData.localVerificationOnly=localVerification&&!localApplication;group.userData.localApplicationOnly=localApplication;group.userData.registrationApproved=localVerification?false:true;
  if(publicUse&&!localVerification&&!approved(rightsReceipt)){group.userData.registrationApproved=false;group.userData.publicClearanceShipped=true;group.userData.publicRedistributionAttribution=(localUseReceipt??verificationReceipt).publicRedistribution.attribution;}
  if(localApplication)group.userData.localUseReceipt=localUseReceipt;else if(localVerification)group.userData.verificationReceipt=verificationReceipt;
  result.setNight=night=>{materials[0].color.setScalar(night ? .32 : 1);materials[0].emissiveIntensity=0;};
  return result;
 }catch(error){
  group.clear();for(const object of owned)object.dispose();texture?.dispose?.();
  result.appliedSurfaceIds=[];result.cameraProbeMeshes=[];result.status='fallback';result.reason=String(error.message||error);return result;
 }
}
