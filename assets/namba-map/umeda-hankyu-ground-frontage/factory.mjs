import * as THREE from '../../vendor/three/build/three.module.js';
import { BINDING } from './binding.mjs';

const same = (a,b) => JSON.stringify(a) === JSON.stringify(b);
const digest = async bytes => Array.from(new Uint8Array(await globalThis.crypto.subtle.digest('SHA-256', bytes)),
  x=>x.toString(16).padStart(2,'0')).join('');

/** Async because the actual decoded RGBA, not a caller flag, is SHA-verified. */
export async function createUmedaHankyuGroundFrontage({definition, textures={}, sourceBuilding, sourceSurface}={}) {
  const group = new THREE.Group();
  group.name = 'umeda-hankyu-ground-frontage';
  group.userData = {fallback:true, placementVerified:false, photoTextureUsed:false,
    coordinateSpace:'district-source-XYZ', sourceSurfaceId:BINDING.registration.signWall.sourceId,
    sourceBottomY:BINDING.sourceBottomY, currentAppearanceVerified:false, exactOpeningVerified:false,
    fullEnvelopeVerified:false, dimensionsMeasured:false, depthMeasured:false,
    sourceGeometryModified:false, originalGeometryConsumed:0, consumedSurfaceIds:[],
    collisionRegistered:false, walkable:false, runtimeIntegrated:false,
    wholeFacadeVisualAccepted:false, finalQaStreak:0, worldPlacement:null};
  const result = {group, addSurface(){return false;}, finish(){return group;}};
  const fail = reason => {group.userData.fallbackReason=reason; return result;};
  const pixels = [];
  try {
    if (!same(definition,BINDING)) return fail('definition-or-evidence-invalid');
    if (sourceBuilding?.gmlId!==BINDING.buildingId || sourceBuilding.lod!==2 ||
        sourceBuilding.baseY!==BINDING.sourceBottomY || !Array.isArray(sourceBuilding.surfaces) ||
        sourceBuilding.surfaces.length!==571 || !sourceBuilding.surfaces.includes(sourceSurface) ||
        sourceSurface?.sourceId!==BINDING.registration.signWall.sourceId || sourceSurface.kind!=='WallSurface' ||
        !same(sourceSurface.rings,BINDING.registration.signWall.rings)) return fail('source-ring-invalid-or-missing');
    for (const p of BINDING.panels) {
      const t=textures?.[p.name], image=t?.image;
      if (!t?.isTexture || image?.width!==p.size[0] || image?.height!==p.size[1]) return fail('photo-missing-or-undecoded');
      let bytes;
      if (t.isDataTexture) {
        if (t.format!==THREE.RGBAFormat || t.type!==THREE.UnsignedByteType ||
            !(image.data instanceof Uint8Array) || image.data.length!==p.size[0]*p.size[1]*4) return fail('photo-pixels-invalid');
        bytes=image.data.slice();
      } else {
        if (!(image.complete===true && image.naturalWidth===p.size[0] && image.naturalHeight===p.size[1])) return fail('photo-missing-or-undecoded');
        const canvas=document.createElement('canvas'); canvas.width=p.size[0]; canvas.height=p.size[1];
        const context=canvas.getContext('2d',{willReadFrequently:true});
        context.drawImage(image,0,0);
        bytes=new Uint8Array(context.getImageData(0,0,...p.size).data);
      }
      if (await digest(bytes)!==p.rgbaSHA256) return fail('photo-or-alpha-mask-sha-mismatch');
      pixels.push(bytes);
    }
  } catch {return fail('evidence-or-photo-verification-failed');}
  // All evidence/source/photo checks precede every mesh and owned texture allocation.
  const [south,north]=BINDING.registration.signWall.rings[0];
  const tangent=new THREE.Vector3(north[0]-south[0],0,north[2]-south[2]).normalize();
  const normal=new THREE.Vector3(-tangent.z,0,tangent.x);
  group.position.set(south[0],0,south[2]);
  group.rotation.y=Math.atan2(normal.x,normal.z);
  for (const h of BINDING.hardware) {
    const material=new THREE.MeshStandardMaterial({color:h.color,roughness:.8});
    const mesh=new THREE.Mesh(new THREE.BoxGeometry(...h.size),material);
    mesh.name=h.name; mesh.position.set(...h.center); mesh.receiveShadow=true;
    mesh.userData={sourceSurfaceId:sourceSurface.sourceId,dimensionsMeasured:false,depthMeasured:false,
      sourceBoundsPixels:h.sourceBoundsPixels,observedFragmentOnly:true};
    group.add(mesh);
  }
  BINDING.panels.forEach((p,i)=>{
    const texture=new THREE.DataTexture(pixels[i],...p.size,THREE.RGBAFormat,THREE.UnsignedByteType);
    texture.colorSpace=THREE.SRGBColorSpace; texture.flipY=true; texture.needsUpdate=true;
    const material=new THREE.MeshBasicMaterial({map:texture,side:THREE.FrontSide,toneMapped:false,
      alphaTest:.5,transparent:false});
    const mesh=new THREE.Mesh(new THREE.PlaneGeometry(p.width,p.height),material);
    mesh.name='photo-'+p.name; mesh.position.set(...p.center);
    mesh.userData={sourceSurfaceId:sourceSurface.sourceId,originalSHA256:BINDING.photo.sha256,
      derivedSHA256:p.sha256,rgbaSHA256:p.rgbaSHA256,maskSHA256:p.maskSHA256,
      textureOwnedByFactory:true,photoFile:p.file,unknownAreasOmitted:true};
    group.add(mesh);
  });
  group.userData.fallback=false; group.userData.placementVerified=true; group.userData.photoTextureUsed=true;
  group.userData.placementGrade='exact source-face binding; partial photo chart and relief dimensions estimated';
  group.userData.worldPlacement={origin:group.position.toArray(),tangent:tangent.toArray(),normal:normal.toArray()};
  group.updateMatrixWorld(true);
  const bounds=new THREE.Box3().setFromObject(group,true);
  group.userData.worldBounds={min:bounds.min.toArray(),max:bounds.max.toArray()};
  return result;
}
