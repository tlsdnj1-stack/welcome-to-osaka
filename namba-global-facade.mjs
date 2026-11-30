// 101동급 외관 상향 (100m 반경 밖 일반 동 1,310동용) 런처.
// 장부 근거: docs/ledger/global-facade-ledger.json (전 1,411동, facadeVersion='101dong-exterior-v1').
//
// 렌더 구성(InstancedMesh 위주):
//  - 층 밴드   : 층별 색상 띠(InstancedMesh)
//  - 창 격자   : 층 밴드별 창 격자(InstancedMesh)
//  - 간판 띠   : 저층의 간판 밴드. 상호명은 장부의 verifiedStore에서 가져와 화면에 표시(DOM, 12px+)
//  - 냉방 실외기: 저층부 유닛(InstancedMesh)
//  - LOD2 지붕 프로폿 : 벤트·코핑(InstancedMesh)
//
// 갱신 정책: 상세 띠의 갱신(행렬色彩刷新)은 카메라 약 80m 근방 건물에만 걸친다.
// 렌더 루프의 time 은 초 단위. 새 update 는 초를 받는다.

import * as THREE from './assets/vendor/three/build/three.module.js';
import {supportedRoofFixtures} from './namba-map-surfaces.mjs';

const FLOOR_HEIGHT = 3.3;
const BAND_HEIGHT = 0.26;
const BAND_OFFSET = 1.15; // 지붕 쪽 마감 상단에서 띠를 뺄 높이(미터)
const WINDOW_W = 1.06;
const WINDOW_H = 1.24;
const WINDOW_D = 0.30;
const AC_W = 0.66;
const AC_H = 0.44;
const AC_D = 0.28;
const VENT_H = 0.6;
const COPING_H = 0.12;

function hashString(s) {
  let h = 2166136261;
  for (const c of String(s)) h = (h ^ c.charCodeAt(0)) * 16777619 >>> 0;
  return h >>> 0;
}

function hexColor(seed) {
  const h = (seed * 2654435761) >>> 0;
  const byte = (x) => x.toString(16).padStart(2, '0');
  return '#' + byte((h >>> 16) & 255) + byte((h >>> 8) & 255) + byte(h & 255);
}

function brandColors(seed) {
  const s = (x) => (seed * x) >>> 0;
  return {
    main: hexColor((s(3) + 0x10101) & 0xffffff),
    accent: hexColor((s(7) + 0x202020) & 0xffffff),
    glass: hexColor((s(11) + 0x303030) & 0xffffff),
    light: hexColor((s(13) + 0x404040) & 0xffffff),
    sign: hexColor((s(17) + 0x505050) & 0xffffff),
  };
}
// 상호 자료가 없는 저층 매장은 쇼와~구헤이세이 레트로 상호로 통일(위 출처 승인원 기준).
const retroFirst = [['마쓰','松'],['쓰키','月'],['하나','花'],['유키','雪'],['우메','梅'],['다케','竹'],['사쿠라','桜'],['쓰루','鶴'],['와카','若'],['아오','青'],['미도리','緑'],['긴','銀'],['고하쿠','琥珀'],['다마','玉'],['아사','朝'],['유','夕'],['하루','春'],['아키','秋'],['나미','浪'],['시오','汐'],['이즈미','泉'],['호시','星'],['도키','常'],['후쿠','福'],['미쓰','三'],['요쓰','四'],['고토','琴'],['노','野'],['모리','森'],['후지','藤'],['히노','日野'],['야마','山']];
const retroLast = [['바','葉'],['가와','川'],['하라','原'],['오카','岡'],['사카','坂'],['기','木'],['시마','島'],['사토','里'],['노','野'],['바시','橋'],['자와','沢'],['다니','谷'],['야마','山'],['미야','宮'],['조노','園'],['다','田']];
const retroKinds = [
  [['다방','喫茶室'],['양과자점','洋菓子店'],['경양식','軽食堂'],['빙과점','アイスクリーム店']],
  [['식당','食堂'],['소바집','そば処'],['우동집','うどん店'],['선술집','居酒屋']],
  [['약국','薬局'],['서점','書房'],['レコード点','レコード店'],['문구당','文具堂']],
  [['전기상회','電気商会'],['시계점','時計店'],['이발관','理髪店'],['사진관','写真館']]
];
function retroShopName(seed) {
  const h = (str) => { let x = 2166136261; for (const c of String(str)) x = (x ^ c.charCodeAt(0)) * 16777619 >>> 0; return x; };
  const i = h(seed) % (retroFirst.length * retroLast.length * retroKinds.length);
  const first = retroFirst[i % retroFirst.length];
  const last = retroLast[Math.floor(i / retroFirst.length) % retroLast.length];
  const ki = Math.floor(i / (retroFirst.length * retroLast.length)) % retroKinds.length;
  const kind = retroKinds[ki];
  return { ko: first[0] + last[0] + ' ' + kind[0], ja: first[1] + last[1] + kind[1] };
}


export function createFacadeUpgrade(data, ledger, {excludedBuildingIds = new Set()} = {}) {
  const ledgerById = new Map(ledger.map((e) => [e.gmlId, e]));
  const buildings = data.buildings.filter((b) => {
    if (excludedBuildingIds.has(b.gmlId)) return false;
    const le = ledgerById.get(b.gmlId);
    return le && le.facadeVersion === '101dong-exterior-v1';
  });

  // ---- 버킷: 대형 InstancedMesh 4개(층 밴드/창/실외기/지붕 프로폿)
  const matSteel = new THREE.MeshStandardMaterial({color: '#6f7d8a', metalness: .72, roughness: .38});
  const matBand = new THREE.MeshStandardMaterial({color: '#dfe8f2', roughness: .45});
  const matGlass = new THREE.MeshStandardMaterial({color: '#dde7f2', roughness: .28, metalness: .05});
  const matAc = new THREE.MeshStandardMaterial({color: '#5b6c7a', metalness: .7, roughness: .4});
  const matBrand = new THREE.MeshStandardMaterial({color: '#ffffff', roughness: .5, metalness: .1});
  const matLight = new THREE.MeshStandardMaterial({color: '#ffffff', emissive: '#ffffff', emissiveIntensity: .9, roughness: .4});
  const matSign = new THREE.MeshStandardMaterial({color: '#ffffff', emissive: '#ffffff', emissiveIntensity: .6, roughness: .45});
  const meshBox = new THREE.BoxGeometry(1, 1, 1);

  const buckets = {};
  function makeBucket(mat) {
    const m = new THREE.InstancedMesh(meshBox, mat, 1);
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    m.count = 0;
    m.colorPick = [];
    return m;
  }
  buckets.roof = makeBucket(matSteel);
  buckets.band = makeBucket(matBand);
  buckets.window = makeBucket(matGlass);
  buckets.aircon = makeBucket(matAc);
  buckets.awning = makeBucket(matBrand);
  buckets.glass = makeBucket(matBrand);
  buckets.light = makeBucket(matLight);
  buckets.sign = makeBucket(matSign);
  buckets.group = new THREE.Group();
  for (const key of ['roof', 'band', 'window', 'aircon', 'awning', 'glass', 'light', 'sign']) {
    groupAdd(buckets.group, buckets[key]);
  }

  const records = [];
  const brandPicks = {awning: [], glass: [], light: [], sign: []};
  let total = 0;
  const identity = new THREE.Object3D();

  function wallInfo(b) {
    let best = null;
    for (const surface of b.surfaces ?? []) {
      if (surface.kind !== 'WallSurface') continue;
      const ring = surface.rings?.[0];
      if (!ring || ring.length < 3 || ring.some((p) => p.length !== 3 || !p.every(Number.isFinite))) continue;
      const h0 = Math.min(...ring.map((p) => p[1]));
      const height = Math.max(...ring.map((p) => p[1])) - h0;
      if (height < 0.1) continue;
      for (let i = 0; i < ring.length; i++) {
        const a = ring[i], q = ring[(i + 1) % ring.length];
        if (Math.abs(q[1] - a[1]) > 1e-5 || a[1] - h0 > 0.05) continue;
        const dx = q[0] - a[0], dz = q[2] - a[2], len = Math.hypot(dx, dz);
        if (len < 1) continue;
        const ux = dx / len, uz = dz / len, nx = -uz, nz = ux;
        if (ring.some((p) => Math.abs((p[0] - a[0]) * nx + (p[2] - a[2]) * nz) > 0.05)) continue;
        const area = len * height;
        if (!best || area > best.area) best = {area, h0, lenU: len, ux, uz, nx, nz, cx: (a[0] + q[0]) / 2, cz: (a[2] + q[2]) / 2};
      }
    }
    return best;
  }

  function pushMatrix(bucket, x, y, z, w, h, d, yaw = 0) {
    identity.position.set(x, y, z);
    identity.rotation.set(0, yaw, 0);
    identity.scale.set(w, h, d);
    identity.updateWorldMatrix(true, false);
    const mats = bucket.matrices || (bucket.matrices = new Float32Array(16 * Math.min(400000, 64 + buildings.length * 44)));
    const i = bucket.count++;
    if (16 * i >= mats.length) { bucket.count = i; return -1; }
    mats.set(identity.matrix.elements, 16 * i);
    return i;
  }

  for (const b of buildings) {
    const le = ledgerById.get(b.gmlId);
    const seed = hashString(le.gmlId);
    const brand = brandColors(seed);
    const roofFix = supportedRoofFixtures(b);
    for (const fx of roofFix) pushMatrix(buckets.roof, fx.x, fx.y, fx.z, fx.w, fx.h, fx.d);
    const fif = wallInfo(b);
    if (!fif) continue;
    const baseY = fif.h0;
    const height = le.lod2Roof?.roofHeight ?? le.height_m ?? b.height?.meters ?? 10;
    const top = baseY + height;
    const wallWide = fif.lenU;
    const yaw = Math.atan2(fif.nx, fif.nz);
    function pushWallMatrix(bucket, u, y, n, w, h, d) {
      return pushMatrix(bucket, fif.cx + fif.ux * u + fif.nx * n, y, fif.cz + fif.uz * u + fif.nz * n, w, h, d, yaw);
    }

    // 층 밴드(수평 색채 띠) 위치
    const bands = [];
    for (let k = 0; ; k++) {
      const y0 = baseY + k * FLOOR_HEIGHT + FLOOR_HEIGHT - BAND_HEIGHT / 2 - BAND_OFFSET;
      if (y0 < baseY + 3.4) continue;
      if (y0 + BAND_HEIGHT > top - 0.05) { if (k === 0) continue; break; }
      bands.push({k, y: y0 + BAND_HEIGHT / 2});
    }
    if (!bands.length) bands.push({k: 0, y: baseY + 4.9});

    // 창 격자(층 밴드별 해상도)
    const windowRows = [];
    for (const band of bands) {
      const rows = Math.max(2, Math.floor(wallWide / 3.6));
      for (let r = 0; r < rows; r++) {
        for (let f = 0; f < band.k; f++) {
          const y = baseY + f * FLOOR_HEIGHT + FLOOR_HEIGHT / 2;
          windowRows.push({
            x: (r + 0.5) * (wallWide / rows) - wallWide / 2,
            y, z: WINDOW_D / 2 + 0.02,
          });
        }
      }
    }

    // 지붕 상층 설비
    const roofTop = le.lod2Roof ? le.lod2Roof.roofHeight : top;
    const copingCount = le.lod2Roof?.fixtures?.find((f) => f.type === 'coping')?.count ?? 2;
    pushWallMatrix(buckets.roof, 0, roofTop - 1.05, 0, 0.5, VENT_H, 0.5);
    for (let i = 0; i < Math.min(copingCount, 6); i++) {
      const t = i / Math.max(1, copingCount - 1);
      pushWallMatrix(buckets.roof, Math.cos(t * Math.PI) * wallWide * 0.42, roofTop - 0.35, 0, 0.16, COPING_H, 0.16);
    }

    // 층 밴드 인스턴스
    const bandCount = bands.length;
    const bandOffset = buckets.band.count;
    const bandMatrices = [];
    for (let kf = 0; kf < bandCount; kf++) {
      const band = bands[kf];
      for (let f = 0; f < band.k; f++) {
        const y = baseY + f * FLOOR_HEIGHT + FLOOR_HEIGHT / 2;
        const i = pushWallMatrix(buckets.band, 0, y + BAND_HEIGHT / 2, 0.07, wallWide + 1.6, BAND_HEIGHT, 0.10);
        bandMatrices.push(i);
      }
    }

    // 창 격자 인스턴스
    const windowCount = windowRows.length;
    const windowOffset = buckets.window.count;
    for (const w of windowRows) pushWallMatrix(buckets.window, w.x, w.y, w.z, WINDOW_W, WINDOW_H, WINDOW_D);

    // 냉방 실외기(장부 livedin 실외기 우선, 부재 시 결정 배치)
    const livedinUnits = (le.livedin ?? []).filter((l) => l.type === 'outdoor-unit');
    const acCount = Math.max(2 + Math.floor(height / 12), 2);
    const acOffset = buckets.aircon.count;
    for (let i = 0; i < acCount; i++) {
      let x, y, z;
      if (i < livedinUnits.length) {
        const lu = livedinUnits[i];
        y = baseY + (lu.floorIdx ?? 4) * FLOOR_HEIGHT + 0.42;
        x = lu.position?.x ?? fif.cx;
        z = lu.position?.z ?? fif.cz;
        pushMatrix(buckets.aircon, x, y, z, AC_W, AC_H, AC_D, yaw);
      } else {
        y = baseY + 4 + (i % 4) * FLOOR_HEIGHT + 0.42;
        x = (i % 3) * 2.6 - 1.6;
        z = AC_D / 2 + 0.02;
        pushWallMatrix(buckets.aircon, x, y, z, AC_W, AC_H, AC_D);
      }
    }

  // ---- 저층 브랜드 정체성 (차양·유리면·진열·실내등·입체 세로간판)
  const storeW = Math.min(6.2, wallWide * 0.72);
  const signY = baseY + 0.32;
  pushWallMatrix(buckets.awning, 0, baseY + 0.10, 0.245, storeW, 0.46, 0.45);
  pushWallMatrix(buckets.glass, 0, baseY + 0.42, 0.17, storeW, 0.22, 0.30);
  pushWallMatrix(buckets.light, 0, signY - 0.06, 0.065, 0.09, 0.09, 0.09);
  pushWallMatrix(buckets.sign, -0.10, signY + 0.25, 0.065, 0.20, 1.55, 0.09);
  brandPicks.awning.push(brand.accent);
  brandPicks.glass.push(brand.glass);
  brandPicks.light.push(brand.light);
  brandPicks.sign.push(brand.sign);

    records.push({
      gmlId: le.gmlId, ledger: le, center: [fif.cx, fif.cz], normal: [fif.nx, 0, fif.nz], baseY, top,
      bandOffset, bandCount, bandMatrices,
      windowOffset, windowCount,
      airconOffset: acOffset, airconCount: acCount,
      roofCount: 2,
    });
    total += bandCount + windowCount + acCount + 3;
  }

  // ---- 인스턴스 버퍼 확정(1매당 1개 InstancedMesh 로 메시 수爆発억제)
  const col = (arr) => new THREE.InstancedBufferAttribute(arr, 3);
  const fillBrandColors = (m, picks) => {
    const a = new Float32Array(m.count * 3);
    const color = new THREE.Color();
    for (let i = 0; i < m.count; i++) {
      color.set(picks[i]).toArray(a, i * 3);
    }
    m.instanceColor = col(a);
    m.instanceColor.needsUpdate = true;
  };
  for (const key of ['roof', 'band', 'window', 'aircon', 'awning', 'glass', 'light', 'sign']) {
    const m = buckets[key];
    if (!m.count) { m.visible = false; continue; }
    m.count = m.count;
    if (m.matrices && m.count > 0) {
      m.instanceMatrix = new THREE.InstancedBufferAttribute(m.matrices, 16);
      m.instanceMatrix.needsUpdate = true;
      if (key === 'roof' || key === 'band' || key === 'window' || key === 'aircon') {
        m.colorArray = m.colorArray || new Float32Array(m.count * 3).fill(1);
        m.instanceColor = col(m.colorArray);
      } else {
        fillBrandColors(m, brandPicks[key]);
      }
      m.instanceColor.needsUpdate = true;
    }
  }
  buckets.band.count = 0; buckets.window.count = 0; buckets.aircon.count = 0;

  // ---- 저층 간판(상호) + 브랜드 정체성: 근거 없는 매장은 쇼와~구헤이세이 레트로 상호로 통일.
  const signs = [];
  for (const r of records) {
    const le = r.ledger;
    const ko = le.shopNameKo ?? le.verifiedStore?.nameKo ?? '';
    const ja = le.shopNameJa ?? le.verifiedStore?.nameJa ?? '';
    const brand = brandColors(r.gmlId);
    let koText = ko, jaText = ja;
    const hasRealStore = ko !== '' || ja !== '';
    if (!hasRealStore) {
      const ret = retroShopName(r.gmlId);
      koText = ret.ko; jaText = ret.ja;
    }
    signs.push({
      id: 'sign-' + r.gmlId, gmlId: r.gmlId, storeId: le.verifiedStore?.id ?? r.gmlId,
      ko: koText, ja: jaText, point: [r.center[0] + r.normal[0] * 0.25, r.baseY + 0.25, r.center[1] + r.normal[2] * 0.25], normal: r.normal,
      size: Math.min(16, 8) + 1.2, bandHeight: 1.6, brand,
      evidenceGrade: hasRealStore ? 'verified' : 'retro-fallback',
      source: hasRealStore ? (le.verifiedStore?.nameKo ?? le.shopNameKo) : 'retro-fallback',
    });
  }


  return {
    group: buckets.group,
    buckets,
    records,
    stats: { buildingCount: records.length, totalInstances: total, meshCount: Object.keys(buckets).length - 1 },
    update(timeSeconds, cameraPosition) {
      const cam = new THREE.Vector3().fromArray(cameraPosition ?? [0, 0, 0]);
      for (const r of records) {
        const dx = cam.x - r.center[0], dz = cam.z - r.center[1];
        const dist = Math.hypot(dx, dz);
        if (dist < 80) this.refreshRows(r, timeSeconds);
      }
    },
    refreshRows(r, timeSeconds) {
      // 層 밴드色彩(時間に連動する室内点灯パルス)
      const phase = timeSeconds * 0.75 + hashString(r.gmlId) / 4294967295;
      const nightDim = 1 - 0.84 * (this.night ? this.night.value : 0);
      const glow = (0.72 + 0.28 * Math.abs(Math.sin(phase))) * nightDim;
      const bi = r.bandOffset, bc = r.bandCount;
      for (let i = 0; i < bc; i++) {
        const idx = bi + i;
        const c = new THREE.Color(buckets.band.material.color);
        c.multiplyScalar(glow);
        mInstanceColorSet(buckets.band, idx, c);
      }
      // 窓格子色彩(微細なちらつき)
      const wi = r.windowOffset, wc = r.windowCount;
      const wphase = timeSeconds * 1.3 + hashString(r.gmlId + ':win') / 4294967295;
      const wglow = (0.9 + 0.1 * Math.abs(Math.sin(wphase))) * nightDim;
      for (let i = 0; i < wc; i++) {
        const idx = wi + i;
        const c = new THREE.Color(buckets.window.material.color);
        c.multiplyScalar(wglow);
        mInstanceColorSet(buckets.window, idx, c);
      }
      for (let i = 0; i < r.airconCount; i++) {
        // 실외기 행은 카메라近傍でのみ軽く明るさ補正
        const idx = r.airconOffset + i;
        const c = new THREE.Color(buckets.aircon.material.color);
        c.multiplyScalar(0.92 + 0.08 * Math.abs(Math.sin(timeSeconds * 0.5 + hashString(r.gmlId + ':ac' + i) / 4294967295)));
        mInstanceColorSet(buckets.aircon, idx, c);
      }
      // 야간 전환 시 1회: 흰색 인스턴스를 어두운 회색으로 눌러 수변 흰 블롭을 막는다 (프레임마다 재스캔하지 않음)
      const isNight = !!(this.night && this.night.value > 0.5);
      if (isNight && this._dimmed !== 1) {
        this._dimmed = 1;
        if (buckets.light) buckets.light.material.emissiveIntensity = 0.25;
        if (buckets.sign) buckets.sign.material.emissiveIntensity = 0.18;
        for (const key of ['band', 'window', 'light', 'sign', 'awning', 'glass', 'aircon']) {
          const b = buckets[key];
          if (!b || !b.instanceColor || !b.count) continue;
          const a = b.instanceColor.array;
          for (let i = 0; i < b.count; i++) {
            const j = i * 3;
            if (a[j] > 0.85 && a[j + 1] > 0.85 && a[j + 2] > 0.8) { a[j] = 0.16; a[j + 1] = 0.18; a[j + 2] = 0.2; }
          }
          b.instanceColor.needsUpdate = true;
        }
      } else if (!isNight && this._dimmed !== 0) {
        this._dimmed = 0;
        if (buckets.light) buckets.light.material.emissiveIntensity = 0.9;
        if (buckets.sign) buckets.sign.material.emissiveIntensity = 0.6;
      }
    },
    signDefinitions: signs,
  };
}

function groupAdd(g, o) { g.add(o); }
function mInstanceColorSet(mesh, i, c) {
  const a = mesh.instanceColor.array;
  const j = i * 3;
  a[j] = c.r; a[j + 1] = c.g; a[j + 2] = c.b;
  mesh.instanceColor.needsUpdate = true;
}
