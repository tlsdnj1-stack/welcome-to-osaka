import * as THREE from '../../vendor/three/build/three.module.js';
import { BINDING } from './binding.mjs';

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/** Additive district-XYZ facade only. No original face is consumed or opened. */
export function createUmedaHankyuExterior({ definition, textures = {}, sourceBuilding, sourceSurface } = {}) {
  const group = new THREE.Group();
  group.name = 'umeda-hankyu-exterior';
  group.userData = {
    buildingId: BINDING.buildingId, sourceSurfaceId: BINDING.surfaceId,
    fallback: true, placementVerified: false, currentAppearanceVerified: false,
    fullEnvelopeVerified: false, exactOpeningVerified: false, dimensionsMeasured: false,
    depthMeasured: false, sourceGeometryModified: false, consumedSurfaceIds: [],
    coordinateSpace: 'district-source-XYZ', collisionRegistered: false, walkable: false,
    runtimeIntegrated: false, worldPlacement: null, photoTextureUsed: false
  };
  const result = { group, addSurface() { return false; }, finish() { return group; } };
  const fail = reason => { group.userData.fallbackReason = reason; return result; };
  if (definition?.schema !== 'umeda-hankyu-exterior-v1' || definition.buildingId !== BINDING.buildingId ||
      definition.coordinateSpace !== 'district-source-XYZ' || definition.currentAppearanceVerified !== false ||
      definition.fullEnvelopeVerified !== false || definition.exactOpeningVerified !== false ||
      definition.photo?.sha256 !== BINDING.photoSHA256 || definition.photo?.license !== 'CC0-1.0' ||
      definition.photo?.capturedAt !== '2025-06-15 17:35:34' || !same(definition.panels, BINDING.panels) ||
      !same(definition.registration, BINDING.registration)) return fail('definition-invalid-or-missing');
  if (sourceBuilding?.gmlId !== BINDING.buildingId || sourceBuilding.lod !== 2 ||
      !Array.isArray(sourceBuilding.surfaces) || sourceBuilding.surfaces.length !== 571 ||
      !sourceBuilding.surfaces.includes(sourceSurface) || sourceSurface?.sourceId !== BINDING.surfaceId ||
      sourceSurface.kind !== 'WallSurface' || !same(sourceSurface.rings, BINDING.rings)) return fail('source-ring-invalid-or-missing');
  for (const p of BINDING.panels) {
    const t = textures?.[p.name], image = t?.image;
    const decoded = t?.isDataTexture
      ? image?.data?.length === p.size[0]*p.size[1]*4 && t.format === THREE.RGBAFormat
      : image?.complete === true && image.naturalWidth === p.size[0] && image.naturalHeight === p.size[1];
    if (!t?.isTexture || typeof t.clone !== 'function' || !decoded ||
        image.width !== p.size[0] || image.height !== p.size[1]) {
      return fail('photo-missing-or-undecoded:' + p.name);
    }
  }
  // All dependencies are checked before allocating hardware or cloning caller textures.
  const [south, north] = BINDING.rings[0];
  const tangent = new THREE.Vector3(north[0]-south[0], 0, north[2]-south[2]);
  const width = tangent.length();
  tangent.normalize();
  const normal = new THREE.Vector3(-tangent.z, 0, tangent.x);
  group.position.set(south[0], 0, south[2]);
  group.rotation.y = Math.atan2(normal.x, normal.z);
  const plaster = new THREE.MeshStandardMaterial({ color: 0xb8b5a5, roughness: .88 });
  const stone = new THREE.MeshStandardMaterial({ color: 0x817660, roughness: .84 });
  const bronze = new THREE.MeshStandardMaterial({ color: 0x323936, metalness: .5, roughness: .5 });
  const glass = new THREE.MeshStandardMaterial({ color: 0x263330, roughness: .3, metalness: .25 });
  function mesh(name, geometry, material, center) {
    const object = new THREE.Mesh(geometry, material);
    object.name = name;
    object.position.set(...center);
    object.castShadow = true; object.receiveShadow = true;
    object.userData = { sourceSurfaceId: BINDING.surfaceId, dimensionsMeasured: false, depthMeasured: false };
    group.add(object);
    return object;
  }
  const box = (name, center, size, material) => mesh(name, new THREE.BoxGeometry(...size), material, center);

  const pierBottom = Math.min(...BINDING.rings.flat().map(p => p[1])), pierTop = 4.75;
  for (const u of [1.0, width-1.0]) {
    box('ground-pier-' + u, [u, (pierBottom+pierTop)/2, .14], [.42, pierTop-pierBottom, .24], stone);
  }
  // shortcut: photo proportions and 8–30 cm relief are estimated; survey before replacing the source shell.
  for (const y of [7.1, 11.25]) {
    box('window-recess-' + y, [width/2, y, .10], [width-.8, .82, .06], glass);
    for (const v of [-.46, .46]) box('window-horizontal-' + y + '-' + v,
      [width/2, y+v, .16], [width-.65, .07, .08], bronze);
    for (let i=0; i<=16; i++) box('window-mullion-' + y + '-' + i,
      [.4+(width-.8)*i/16, y, .16], [.055, .92, .08], bronze);
  }
  for (const p of BINDING.panels) {
    box('sign-backing-' + p.name, [p.center[0], p.center[1], .17], [p.width+.10, p.height+.10, .16], plaster);
    const texture = textures[p.name].clone();
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.needsUpdate = true;
    const material = new THREE.MeshBasicMaterial({ map: texture, side: THREE.FrontSide, toneMapped: false });
    const object = mesh('photo-' + p.name, new THREE.PlaneGeometry(p.width, p.height), material, p.center);
    object.userData = { ...object.userData, originalSHA256: BINDING.photoSHA256, derivedSHA256: p.sha256,
                        photoFile: p.file, textureOwnedByFactory: true };
    object.castShadow = false;
  }
  group.userData.fallback = false;
  group.userData.placementVerified = true;
  group.userData.placementGrade = 'source-face-geographic; photo extents estimated, not surveyed';
  group.userData.photoTextureUsed = true;
  group.userData.worldPlacement = { origin: group.position.toArray(), tangent: tangent.toArray(), normal: normal.toArray() };
  group.updateMatrixWorld(true);
  const bounds = new THREE.Box3().setFromObject(group);
  group.userData.worldBounds = { min: bounds.min.toArray(), max: bounds.max.toArray() };
  return result;
}
