import * as THREE from '../../vendor/three/build/three.module.js';

// Partial cutout overlay only: no lettering generation, source-shell edits or new obstacles.
export function createMitejimaResonaFascia({buildings,definition:d,textures}) {
  if (!Array.isArray(buildings) || d?.version !== 1 || d.region !== 'misenjima'
      || d.gmlId !== 'bldg_6e418614-5cbf-4fb6-85f2-92cb5140da99'
      || d.sourceId !== d.gmlId+':lod1Solid:polygon:1'
      || d.sourcePhoto?.sha256 !== '8cdb9ddd78740d5ea7545c0cb521c413eefad5627eb60c8c45adca1837d83b31'
      || d.height !== 10.2397 || d.baseY !== -4.7526 || d.fullSignVerified !== false
      || d.fullEnvelopeVerified !== false || d.currentAppearanceVerified !== false || d.runtimeScreenReviewed !== false
      || !Array.isArray(d.photos) || d.photos.length !== 1 || !(textures instanceof Map)) {
    throw new TypeError('Exact partial Resona fascia definition required');
  }
  const p=d.photos[0];
  if (p.path !== 'assets/namba-map/mitejima-resona-fascia/western-upper-fascia-2024-v1.png'
      || p.key !== 'western-upper-fascia' || !Array.isArray(p.size) || p.size[0] !== 1024 || p.size[1] !== 331
      || ![p.from,p.to,p.bottom,p.top,p.offset].every(Number.isFinite)
      || p.from < 0 || p.to > 1 || p.from >= p.to || p.bottom < 0 || p.bottom >= p.top || p.top > d.height
      || p.offset <= 0 || p.offset > .1) {
    throw new TypeError('Invalid photographed fascia bounds');
  }
  const g=new THREE.Group();g.name=d.id;
  g.userData={applied:false,gmlId:d.gmlId,sourceId:d.sourceId,sourcePhotoSha256:d.sourcePhoto.sha256,
    captureDate:d.captureDate,license:d.license,sourceUrl:d.sourceUrl,licenseUrl:d.licenseUrl,
    originalHeightVerified:true,placementEstimated:true,fullSignVerified:false,fullEnvelopeVerified:false,
    currentAppearanceVerified:false,runtimeScreenReviewed:false,photoCoverage:d.photoCoverage,obstacles:[]};
  const matches=buildings.filter(b=>b.gmlId===d.gmlId), b=matches[0];
  const surfaces=b?.surfaces?.filter(s=>s.sourceId===d.sourceId) || [];
  if (matches.length !== 1 || surfaces.length !== 1 || surfaces[0].kind !== 'WallSurface'
      || JSON.stringify(surfaces[0].rings) !== JSON.stringify(d.sourceRings)
      || JSON.stringify(b.footprints) !== JSON.stringify(d.sourceFootprints)
      || b.baseY !== d.baseY || b.height?.meters !== d.height) {
    g.userData.fallbackReason='source-mismatch';return g;
  }
  const sourceTexture=textures.get(p.path);
  if (!sourceTexture?.isTexture || sourceTexture.image?.width !== p.size[0] || sourceTexture.image?.height !== p.size[1]) {
    g.userData.fallbackReason='missing-or-undecoded-texture';return g;
  }
  const a=new THREE.Vector3().fromArray(surfaces[0].rings[0][0]);
  const end=new THREE.Vector3().fromArray(surfaces[0].rings[0][1]);
  const length=a.distanceTo(end),tangent=end.clone().sub(a).normalize(),normal=new THREE.Vector3(-tangent.z,0,tangent.x);
  const texture=sourceTexture.clone();texture.colorSpace=THREE.SRGBColorSpace;texture.needsUpdate=true;
  // Captured daylight already contains illumination; unlit is not a measured live/night lighting model.
  const material=new THREE.MeshBasicMaterial({map:texture,side:THREE.FrontSide,alphaTest:.99,
    transparent:false,depthWrite:true,toneMapped:false});
  const mesh=new THREE.Mesh(new THREE.PlaneGeometry(length*(p.to-p.from),p.top-p.bottom),material);
  mesh.name=p.key;mesh.rotation.y=Math.atan2(normal.x,normal.z);
  mesh.position.copy(a).addScaledVector(tangent,length*(p.from+p.to)/2).addScaledVector(normal,p.offset);
  mesh.position.y=d.baseY+(p.bottom+p.top)/2;
  mesh.userData={sourceId:d.sourceId,texture:p.path,role:'photographed-partial-fascia',placementEstimated:true};
  g.add(mesh);g.userData.applied=true;return g;
}
