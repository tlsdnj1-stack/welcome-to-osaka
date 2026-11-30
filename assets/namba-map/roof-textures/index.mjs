import * as THREE from '../../vendor/three/build/three.module.js';
import {surfaceGeometry} from '../../../namba-map-surfaces.mjs';

// GSI 항공정사 옥상 오버레이(계획: docs/superpowers/plans/2026-11-17-plateau-aerial-roof-texture.md Task 3).
// 블록(250m) 단위 lazy-load + LRU(기본 256MB). 미베이킹 건물은 기존 단색 roofs 메시 그대로 남는다.
export function createRoofTextures(data, {
  atlasBase = 'assets/namba-map/roof-textures',
  maxResidentMb = 256,
  radiusM = 300,
  loadTexture = null,
} = {}) {
  const group = new THREE.Group();
  group.name = 'roof-textures';
  const stats = {blocksLoaded: 0, buildingsTextured: 0, buildingsFallback: data.buildings.length, bytesResident: 0};
  const byId = new Map(data.buildings.map((b) => [b.gmlId, b]));
  const loadTex = loadTexture
    || ((url) => new Promise((res, rej) => new THREE.TextureLoader().load(url, res, undefined, rej)));
  let meta = null;
  let metaPromise = null;
  let night = false;
  const resident = new Map(); // blockKey -> {mesh, tex, bytes, count, last}
  const inflight = new Set();
  const recentlyEvicted = new Map(); // blockKey -> evictedAt (5s 쿨다운: 로드-evict 스래싱 차단)

  function rectDist(camX, camZ, r) { // 카메라와 블록 bbox(로컬 m) 거리, 내부면 0
    const dx = Math.max(r[0] - camX, 0, camX - r[2]);
    const dz = Math.max(r[1] - camZ, 0, camZ - r[3]);
    return Math.hypot(dx, dz);
  }

  function buildBlockMesh(uv, tex) {
    const positions = [], uvs = [];
    let count = 0;
    for (const b of uv.buildings) {
      const src = byId.get(b.gmlId);
      if (!src?.surfaces || ![b.localBounds, b.atlasUv].every(r => Array.isArray(r) && r.length === 4 && r.every(Number.isFinite))) continue;
      const [x0, z0, x1, z1] = b.localBounds, [u0, v0, u1, v1] = b.atlasUv;
      if (!(x1 > x0 && z1 > z0 && u0 >= 0 && u1 > u0 && u1 <= 1 && v0 >= 0 && v1 > v0 && v1 <= 1)) continue;
      const start = positions.length;
      for (const s of src.surfaces) {
        if (s.kind !== 'RoofSurface') continue;
        const geometry = surfaceGeometry(s.rings);
        if (!geometry) continue;
        const {position, normal} = geometry.attributes;
        for (let i = 0; i < position.count; i += 3) {
          const up = normal.getY(i);
          if (Math.abs(up) < .05) continue;
          for (const j of up > 0 ? [i, i + 1, i + 2] : [i, i + 2, i + 1]) {
            const x = position.getX(j), z = position.getZ(j);
            positions.push(x, position.getY(j), z);
            uvs.push(u0 + (u1 - u0) * THREE.MathUtils.clamp((x - x0) / (x1 - x0), 0, 1),
              1 - (v0 + (v1 - v0) * THREE.MathUtils.clamp((z - z0) / (z1 - z0), 0, 1)));
          }
        }
        geometry.dispose();
      }
      if (positions.length > start) count++;
    }
    if (!count) return null;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    const material = new THREE.MeshBasicMaterial({map: tex, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1});
    material.color.setScalar(night ? 0.35 : 1); // 숫자 color는 hex로 해석되는 함정(0.35→0x000000) — setScalar만 사용
    const mesh = new THREE.Mesh(geo, material);
    mesh.name = 'roof-texture-block';
    mesh.matrixAutoUpdate = false;
    return {mesh, count};
  }

  async function loadBlock(blockKey) {
    const uv = await fetch(atlasBase + '/' + blockKey + '/uv.json')
      .then((r) => (r.ok ? r.json() : null)).catch(() => null);
    if (uv?.schema !== 'roof-texture-uv-v2' || !Array.isArray(uv.buildings) || !uv.buildings.length) return;
    const tex = await loadTex(atlasBase + '/' + blockKey + '/atlas.png').catch(() => null);
    if (!tex) return;
    tex.colorSpace = THREE.SRGBColorSpace; // 사진 atlas — 선형으로 읽히면 색이 씻겨 나온다
    let built;
    try { built = buildBlockMesh(uv, tex); } catch { tex.dispose(); return; }
    if (!built) { tex.dispose(); return; }
    resident.set(blockKey, {...built, tex, bytes: (uv.atlasPx || 1024) ** 2 * 4 * (4 / 3), last: performance.now()});
    group.add(built.mesh);
  }

  function syncStats() {
    let loaded = 0, textured = 0, bytes = 0;
    for (const e of resident.values()) { loaded++; textured += e.count; bytes += e.bytes; }
    stats.blocksLoaded = loaded;
    stats.buildingsTextured = textured;
    stats.buildingsFallback = data.buildings.length - textured;
    stats.bytesResident = bytes;
  }

  function evictLru(now) {
    let total = 0;
    for (const e of resident.values()) total += e.bytes;
    const budget = maxResidentMb * 1e6;
    if (total <= budget) return;
    for (const [key, at] of [...recentlyEvicted]) if (now - at > 10000) recentlyEvicted.delete(key);
    const order = [...resident.entries()].sort((a, b) => a[1].last - b[1].last);
    // 1s 그레이스 이후에도 초과면 가장 오래된 것부터 강제 evict(시야 블록도 예외 없음 — 한도가 계약)
    for (const grace of [true, false]) {
      for (const [key, e] of [...order]) {
        if (total <= budget) break;
        if (!resident.has(key)) continue;
        if (grace && now - e.last <= 1000) continue;
        resident.delete(key);
        recentlyEvicted.set(key, now);
        group.remove(e.mesh);
        e.mesh.geometry.dispose();
        e.mesh.material.dispose();
        e.tex.dispose();
        total -= e.bytes;
      }
      if (total <= budget) break;
    }
  }

  async function update(timeSeconds, cameraArray) {
    if (!meta) {
      metaPromise = metaPromise || fetch(atlasBase + '/blocks.json')
        .then((r) => (r.ok ? r.json() : {blocks: []})).catch(() => ({blocks: []}));
      meta = await metaPromise;
    }
    if (!meta.blocks || !meta.blocks.length) return;
    if (!Array.isArray(cameraArray)) cameraArray = cameraArray.toArray(); // Vector3 허용
    const now = performance.now();
    const jobs = [];
    for (const b of meta.blocks) {
      if (rectDist(cameraArray[0], cameraArray[2], b.boundsLocalM) > radiusM) continue;
      const r = resident.get(b.blockKey);
      if (r) { r.last = now; continue; }
      if (inflight.has(b.blockKey)) continue;
      if (recentlyEvicted.has(b.blockKey) && now - recentlyEvicted.get(b.blockKey) < 5000) continue; // 쿨다운: 로드-evict 스래싱
      inflight.add(b.blockKey);
      jobs.push(loadBlock(b.blockKey).finally(() => inflight.delete(b.blockKey)));
    }
    await Promise.allSettled(jobs);
    evictLru(now);
    syncStats();
  }

  function setNight(isNight) {
    night = !!isNight;
    for (const e of resident.values()) e.mesh.material.color.setScalar(night ? 0.35 : 1);
  }

  return {group, stats, setNight, update};
}
