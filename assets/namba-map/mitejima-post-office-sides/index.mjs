import * as THREE from '../../vendor/three/build/three.module.js';

// Independent additive overlay. Missing evidence leaves each original wall untouched.
export function createMitejimaPostOfficeSides({buildings,definition,textures}) {
  const gmlId='bldg_443d9580-be81-4b10-ab77-840c461a1a74';
  if (!Array.isArray(buildings) || !(textures instanceof Map) || definition?.version!==1
      || definition.region!=='misenjima' || definition.gmlId!==gmlId || definition.walls?.length!==2
      || !Number.isFinite(definition.baseY) || definition.height!==6.5572
      || definition.currentAppearanceVerified!==false || definition.fullEnvelopeVerified!==false
      || definition.preservedSourceId!==gmlId+':lod1Solid:polygon:2') {
    throw new TypeError('Invalid two-wall post-office definition');
  }
  const group=new THREE.Group();
  group.name=definition.id;
  group.userData={applied:false,gmlId,appliedSourceIds:[],fallbacks:[],obstacles:[],columns:[],
    preservedSourceId:definition.preservedSourceId,fullEnvelopeVerified:false,currentAppearanceVerified:false,
    runtimeScreenReviewed:false,placementEstimated:true,sourcePhotoSha256:definition.sourcePhoto.sha256,
    sourceUrl:definition.sourceUrl,captureDate:definition.captureDate,license:definition.license,licenseUrl:definition.licenseUrl};
  const building=buildings.find(b=>b.gmlId===gmlId),names=new Set();
  for (const [index,wall] of definition.walls.entries()) {
    if (wall.key!==['south','east'][index] || wall.sourceId!==gmlId+':lod1Solid:polygon:'+([1,3][index])
        || !Array.isArray(wall.photos) || !Array.isArray(wall.parts)) throw new TypeError('Invalid original side wall source');
    const paths=new Set(wall.photos.map(p=>p.path));
    for (const p of wall.parts) {
      const blade=p.role==='blade-sign'||p.role==='blade-sign-photo';
      if (names.has(p.id) || ![p.from,p.to,p.bottom,p.top,p.back,p.front].every(Number.isFinite)
          || p.from<0 || p.to>1 || p.from>=p.to || p.bottom<0 || p.bottom>=p.top
          || p.top>(blade?7.12:definition.height) || p.back<=0 || p.front<p.back || p.front>.75
          || (!p.texture && p.front===p.back) || (p.orientation && p.orientation!=='blade')
          || (p.texture && (!paths.has(p.texture) || (!blade && p.front!==p.back)
            || !Array.isArray(p.uvRect) || p.uvRect.length!==4 || !p.uvRect.every(Number.isFinite)
            || p.uvRect.some(v=>v<0||v>1) || p.uvRect[0]>=p.uvRect[2] || p.uvRect[1]>=p.uvRect[3]))) {
        throw new TypeError('Invalid two-wall post-office bounds');
      }
      names.add(p.id);
    }
    const surface=building?.surfaces?.find(s=>s.sourceId===wall.sourceId);
    if (!surface || surface.kind!=='WallSurface' || JSON.stringify(surface.rings)!==JSON.stringify(wall.sourceRings)
        || building.baseY!==definition.baseY || building.height?.meters!==definition.height) {
      group.userData.fallbacks.push({sourceId:wall.sourceId,reason:'source-mismatch'});
      continue;
    }
    if (wall.photos.some(p=>{
      const t=textures.get(p.path);
      return !t?.isTexture || t.image?.width!==p.size[0] || t.image?.height!==p.size[1];
    })) {
      group.userData.fallbacks.push({sourceId:wall.sourceId,reason:'missing-or-undecoded-texture'});
      continue;
    }
    const a=new THREE.Vector3().fromArray(surface.rings[0][0]),b=new THREE.Vector3().fromArray(surface.rings[0][1]);
    const length=a.distanceTo(b),t=b.clone().sub(a).normalize(),n=new THREE.Vector3(-t.z,0,t.x);
    const materials=new Map();
    for (const photo of wall.photos) {
      const texture=textures.get(photo.path).clone();
      texture.colorSpace=THREE.SRGBColorSpace;texture.needsUpdate=true;
      materials.set(photo.path,new THREE.MeshStandardMaterial({map:texture,roughness:.88,metalness:0,
        side:THREE.FrontSide,alphaTest:.5}));
    }
    for (const p of wall.parts) {
      const blade=p.orientation==='blade',width=blade?p.front-p.back:length*(p.to-p.from),height=p.top-p.bottom;
      const geometry=p.texture?new THREE.PlaneGeometry(width,height):new THREE.BoxGeometry(width,height,p.front-p.back);
      if (p.texture) {
        const [u0,v0,u1,v1]=p.uvRect,uv=geometry.attributes.uv;
        for(let i=0;i<uv.count;i++)uv.setXY(i,u0+uv.getX(i)*(u1-u0),1-v1+uv.getY(i)*(v1-v0));
      }
      const material=p.texture?materials.get(p.texture):new THREE.MeshStandardMaterial({color:p.color,roughness:.85});
      const mesh=new THREE.Mesh(geometry,material);
      const normal=blade?t.clone().negate():n;
      mesh.name=p.id;mesh.rotation.y=Math.atan2(normal.x,normal.z);
      mesh.position.copy(a).addScaledVector(t,length*(blade?p.from:(p.from+p.to)/2))
        .addScaledVector(n,p.texture&&!blade?p.front:(p.back+p.front)/2);
      mesh.position.y=definition.baseY+(p.bottom+p.top)/2;
      mesh.userData={role:p.role,sourceId:wall.sourceId,inferredDimensions:true,texture:p.texture||null};
      group.add(mesh);
      if (!p.texture) {
        const polygon=[[p.from,p.back],[p.to,p.back],[p.to,p.front],[p.from,p.front]].map(([u,d])=>{
          const point=a.clone().addScaledVector(t,length*u).addScaledVector(n,d);return [point.x,point.z];
        });
        const obstacle={id:p.id,role:p.role,sourceId:wall.sourceId,polygon,
          minY:definition.baseY+p.bottom,maxY:definition.baseY+p.top,solidForPlayer:true,
          cameraObstacle:true,estimated:true};
        group.userData.obstacles.push(obstacle);
        if(p.role==='pier')group.userData.columns.push(obstacle);
      }
    }
    group.userData.appliedSourceIds.push(wall.sourceId);
  }
  group.userData.applied=group.userData.appliedSourceIds.length>0;
  return group;
}
