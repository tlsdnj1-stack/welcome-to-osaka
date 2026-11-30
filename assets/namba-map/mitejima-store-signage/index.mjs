import * as THREE from '../../vendor/three/build/three.module.js';

// OSM 실명 점포 간판: 텍스트와 관찰 색계만 그리는 추상 fascia. 사진 픽셀·상표 로고 도형은 없어.
function fasciaTexture(sign) {
  const canvas = document.createElement('canvas');
  canvas.width = 512; canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const p = sign.palette ?? {fascia: '#e8e6dd', stripeA: '#9a978d', stripeB: '#6f6c64', text: '#20211f'};
  ctx.fillStyle = p.fascia; ctx.fillRect(0, 0, 512, 128);
  ctx.fillStyle = p.stripeA; ctx.fillRect(0, 0, 512, 22);
  ctx.fillStyle = p.stripeB; ctx.fillRect(0, 26, 512, 8);
  ctx.fillStyle = p.text; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const len = [...sign.name].length;
  ctx.font = `700 ${Math.max(34, Math.min(86, Math.floor(560 / Math.max(3, len * 0.82))))}px "Hiragino Sans","Yu Gothic",sans-serif`;
  ctx.fillText(sign.name, 256, 84, 496);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function createMitejimaStoreSignage({signage, sampleGroundHeight, excludeOsmIds} = {}) {
  const group = new THREE.Group();
  group.name = `${signage?.region ?? 'unknown'}-store-signage`;
  group.userData = {applied: false, signCount: 0, brandedCount: 0, source: signage?.source?.sha256 ?? null,
    claims: 'OSM 실명 점포 근거 텍스트와 관찰 색계 추정 fascia; 설치층·치수 추정, 현행 외관·상표 도형 미검증'};
  if (signage?.schema !== 'mitejima-store-signage-v1' || !['misenjima', 'namba', 'umeda'].includes(signage.region)
    || !Array.isArray(signage.signs) || typeof sampleGroundHeight !== 'function') return group;
  let applied = 0, branded = 0;
  for (const sign of signage.signs) {
    if (excludeOsmIds?.has(sign.osmId)) continue;
    const y = sampleGroundHeight(sign.x, sign.z);
    if (!Number.isFinite(y)) continue;
    const width = Math.max(2.4, Math.min(6.4, sign.frontageMeters - 1));
    const plane = new THREE.PlaneGeometry(width, 1.1).toNonIndexed();
    const mesh = new THREE.Mesh(plane, typeof document !== 'undefined' && document.createElement
      ? new THREE.MeshBasicMaterial({map: fasciaTexture(sign), side: THREE.FrontSide})
      : new THREE.MeshBasicMaterial({color: sign.palette?.text ?? '#c9c6bc', side: THREE.FrontSide}));
    mesh.name = `mitejima-sign-${sign.osmId.replace('/', '-')}`;
    mesh.position.set(sign.x + sign.normal[0] * .12, y + 3.0, sign.z + sign.normal[1] * .12);
    mesh.rotation.y = Math.atan2(sign.normal[0], sign.normal[1]);
    mesh.userData = {osmId: sign.osmId, buildingGmlId: sign.buildingGmlId, name: sign.name, brand: sign.brand ?? null,
      evidence: 'OSM name (ODbL) + observed color family approximation'};
    group.add(mesh);
    applied++;
    if (sign.palette) branded++;
  }
  group.userData.applied = applied > 0;
  group.userData.signCount = applied;
  group.userData.brandedCount = branded;
  return group;
}
