import * as THREE from '../../vendor/three/build/three.module.js';

// Independent overlay: no replacement/removal of official walls or shared state.
export function createMitejimaPostOffice({buildings,definition,textures}) {
  if (!Array.isArray(buildings) || definition?.version !== 1 || definition.region !== 'misenjima'
      || definition.gmlId !== 'bldg_443d9580-be81-4b10-ab77-840c461a1a74'
      || !Array.isArray(definition.photos) || !Array.isArray(definition.parts) || !(textures instanceof Map)) {
    throw new TypeError('Post-office buildings/definition/textures required');
  }
  const group = new THREE.Group();
  group.name = definition.id;
  group.userData = {applied:false,fullEnvelopeVerified:false,currentAppearanceVerified:false,
    originalPhotoVerified:definition.originalPhotoVerified,entrancePhotoVerified:definition.entrancePhotoVerified,
    placementEstimated:true,gmlId:definition.gmlId,sourceId:definition.sourceId,
    sourcePhotoSha256:definition.sourcePhoto.sha256,sourceUrl:definition.sourceUrl,
    captureDate:definition.captureDate,license:definition.license,licenseUrl:definition.licenseUrl,
    photoCoverage:definition.photoCoverage,unverified:[...definition.unverified],obstacles:[],columns:[]};
  const building = buildings.find(b => b.gmlId === definition.gmlId);
  const surface = building?.surfaces.find(s => s.sourceId === definition.sourceId);
  if (!surface || surface.kind !== 'WallSurface' || JSON.stringify(surface.rings) !== JSON.stringify(definition.sourceRings)
      || building.baseY !== definition.baseY || building.height.meters !== definition.height) {
    group.userData.fallbackReason = 'source-mismatch';
    return group;
  }
  if (definition.photos.some(p => {
    const t = textures.get(p.path);
    return !t?.isTexture || t.image?.width !== p.size[0] || t.image?.height !== p.size[1];
  })) {
    group.userData.fallbackReason = 'missing-or-undecoded-texture';
    return group;
  }
  const photoPaths = new Set(definition.photos.map(p => p.path));
  for (const p of definition.parts) {
    if (![p.from,p.to,p.bottom,p.top,p.back,p.front].every(Number.isFinite)
        || p.from < 0 || p.to > 1 || p.from >= p.to || p.bottom < 0 || p.top > definition.height
        || p.bottom >= p.top || p.back <= 0 || p.front < p.back || (!p.texture && p.front === p.back)
        || (p.texture && (!photoPaths.has(p.texture) || p.front !== p.back || !Array.isArray(p.uvRect)
          || p.uvRect.length !== 4 || !p.uvRect.every(Number.isFinite) || p.uvRect.some(v => v < 0 || v > 1)
          || p.uvRect[0] >= p.uvRect[2] || p.uvRect[1] >= p.uvRect[3]))
        || definition.fullEnvelopeVerified !== false || definition.currentAppearanceVerified !== false) {
      throw new TypeError('Invalid partial post-office bounds');
    }
  }
  const a = new THREE.Vector3().fromArray(surface.rings[0][0]);
  const b = new THREE.Vector3().fromArray(surface.rings[0][1]);
  const length = a.distanceTo(b), tangent = b.clone().sub(a).normalize();
  const normal = new THREE.Vector3(-tangent.z,0,tangent.x);
  const materials = new Map();
  for (const p of definition.photos) {
    const texture = textures.get(p.path).clone();
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.needsUpdate = true;
    materials.set(p.path,new THREE.MeshStandardMaterial({map:texture,roughness:.88,metalness:0,side:THREE.FrontSide}));
  }
  for (const p of definition.parts) {
    const width = length * (p.to-p.from), height = p.top-p.bottom;
    const geometry = p.texture ? new THREE.PlaneGeometry(width,height) : new THREE.BoxGeometry(width,height,p.front-p.back);
    if (p.texture) {
      const [u0,v0,u1,v1] = p.uvRect, uv = geometry.attributes.uv;
      for (let i=0;i<uv.count;i++) uv.setXY(i,u0+uv.getX(i)*(u1-u0),1-v1+uv.getY(i)*(v1-v0));
    }
    const material = p.texture ? materials.get(p.texture) : new THREE.MeshStandardMaterial({color:p.color,roughness:.85,metalness:0});
    const mesh = new THREE.Mesh(geometry,material);
    mesh.name = p.id;
    mesh.rotation.y = Math.atan2(normal.x,normal.z);
    mesh.position.copy(a).addScaledVector(tangent,length*(p.from+p.to)/2).addScaledVector(normal,(p.front+p.back)/2);
    mesh.position.y = definition.baseY+(p.bottom+p.top)/2;
    mesh.userData = {role:p.role,sourceId:definition.sourceId,inferredDimensions:true,texture:p.texture || null};
    group.add(mesh);
    if (!p.texture) {
      const polygon = [[p.from,p.back],[p.to,p.back],[p.to,p.front],[p.from,p.front]].map(([u,d]) => {
        const v = a.clone().addScaledVector(tangent,length*u).addScaledVector(normal,d);
        return [v.x,v.z];
      });
      const obstacle = {id:p.id,role:p.role,polygon,minY:definition.baseY+p.bottom,maxY:definition.baseY+p.top,
        solidForPlayer:p.role !== 'threshold',cameraObstacle:true,walkable:p.role === 'threshold',estimated:true};
      group.userData.obstacles.push(obstacle);
      if (p.role === 'pier') group.userData.columns.push(obstacle);
    }
  }
  const arrival = a.clone().addScaledVector(tangent,length*.4675).addScaledVector(normal,.85);
  arrival.y = definition.baseY;
  group.userData.entrance = {position:arrival.toArray(),outwardNormal:normal.toArray(),estimated:true,doorOperable:false};
  group.userData.applied = true;
  return group;
}
