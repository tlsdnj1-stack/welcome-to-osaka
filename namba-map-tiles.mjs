// 난바 + 구역 타일을 한데 묶어 런타임에 제공.
// 맵-data.json 과 동일한 스키마의 타일들을 합치되, 원본 난바 타일은 건드리지 않는다.
// 교정 구역은 공통 원점의 실좌표를 유지하고, tiles.json offset은 보행용 표시 거리만 압축한다.

export const DISTRICTS_DIR = 'assets/namba-map/districts';

export function normalizeTile(tile) {
  if (!tile || !tile.id || !tile.name || !tile.path) {
    throw new Error('타일 레지스트리는 id/name/path 를 가져야 해: ' + JSON.stringify(tile));
  }
  const offset = Array.isArray(tile.offset) && tile.offset.length === 2 && tile.offset.every(Number.isFinite)
    ? [Number(tile.offset[0]), Number(tile.offset[1])] : [0, 0];
  return {
    ...tile,
    id: String(tile.id),
    name: String(tile.name),
    path: String(tile.path),
    bbox: tile.bbox || null,
    offset,
  };
}

export function placeTileData(data, offset) {
  const [dx, dz] = offset;
  if (!dx && !dz) return data;
  // 빌더는 roads/roadAreas와 꼭짓점을 공유할 수 있어, 같은 배열은 한 번만 옮겨.
  const seen = new WeakSet();
  const shift = (points) => {
    if (!Array.isArray(points) || seen.has(points)) return;
    seen.add(points);
    if ((points.length === 2 || points.length === 3) && points.every(Number.isFinite)) {
      points[0] += dx; points[points.length - 1] += dz;
    } else for (const child of points) shift(child);
  };
  for (const records of [data.buildings, data.roads, data.bridges, data.roadAreas]) {
    for (const record of records || []) {
      for (const key of ['points', 'center', 'position', 'footprints', 'rings', 'terrainSurfaces']) shift(record[key]);
      for (const surface of record.surfaces || []) shift(surface.rings);
    }
  }
  for (const landmark of Object.values(data.landmarks || {})) shift(landmark.position);
  const t = data.terrain || {};
  shift(t.triangles);
  if (Array.isArray(t.positions)) {
    for (let i = 0; i + 2 < t.positions.length; i += 3) { t.positions[i] += dx; t.positions[i + 2] += dz; }
  }
  shift(data.water?.points);
  shift(data.water?.holes);
  if (Array.isArray(data.tileBbox)) {
    data.tileBbox = [data.tileBbox[0] + dx, data.tileBbox[1] + dz, data.tileBbox[2] + dx, data.tileBbox[3] + dz];
  }
  if (Array.isArray(data.bounds)) data.bounds = [data.bounds[0] + dx, data.bounds[1] + dz, data.bounds[2] + dx, data.bounds[3] + dz];
  return data;
}

// 빌딩/도로 실측 범위(패딩 60m)로 bounds/tileBbox를 조인다. 빌더가 남긴 bbox는 10km 단위로 부풀어 있어
// 보행 지도와 평판 크기를 망친다.
export function tightenBounds(data, pad = 60) {
  if (data.metadata?.geographicSelection) return data;
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
  const eat = (p) => {
    if (!Array.isArray(p)) return;
    const x = p[0], z = p.length === 3 ? p[2] : p[1];
    if (!Number.isFinite(x) || !Number.isFinite(z)) return;
    x0 = Math.min(x0, x); z0 = Math.min(z0, z); x1 = Math.max(x1, x); z1 = Math.max(z1, z);
  };
  for (const b of data.buildings || []) for (const p of b.points || []) eat(p);
  for (const r of data.roads || []) for (const p of r.points || []) eat(p);
  if (!Number.isFinite(x0)) return data;
  data.bounds = [x0 - pad, z0 - pad, x1 + pad, z1 + pad];
  data.tileBbox = [...data.bounds];
  return data;
}

// 지형 삼각형이 타일 범위를 채우지 못하면 보도/보행 높이(y=0.1) 평판을 깐다.
// shortcut: 구역 지형은 평탄 보정. 실제 DEM 격자가 들어오면 이 합성은 사라진다.
export function ensureFlatBase(data) {
  if (!Array.isArray(data.bounds)) return data;
  const t = (data.terrain = data.terrain || {});
  if (Number.isFinite(t.coverageFraction)) return data;
  t.triangles = t.triangles || [];
  const [x0, z0, x1, z1] = data.bounds;
  let covers = false;
  for (const tri of t.triangles) {
    const xs = tri.map((p) => p[0]), zs = tri.map((p) => p[2]);
    if (Math.max(...xs) - Math.min(...xs) > (x1 - x0) * 0.6) { covers = true; break; }
  }
  if (covers) return data;
  const step = 50, y = 0.1;
  for (let x = x0; x < x1 - 1; x += step) {
    for (let z = z0; z < z1 - 1; z += step) {
      const xa = x, za = z, xb = Math.min(x + step, x1), zb = Math.min(z + step, z1);
      t.triangles.push([[xa, y, za], [xb, y, za], [xb, y, zb]], [[xa, y, za], [xb, y, zb], [xa, y, zb]]);
    }
  }
  return data;
}

export async function loadDistrictTiles(baseUrl) {
  const errors = [];
  let registry = { tiles: [] };
  try {
    const resp = await fetch(`${baseUrl}/${DISTRICTS_DIR}/tiles.json`, { cache: 'no-store' });
    if (!resp.ok) {
      throw new Error('타일 레지스트리를 읽지 못했어 HTTP ' + resp.status);
    }
    registry = await resp.json();
  } catch (err) {
    errors.push({ phase: 'registry', error: String(err.message) });
  }
  const tiles = (registry.tiles || []).map(normalizeTile);
  const districts = [];
  for (const tile of tiles) {
    try {
      const resp = await fetch(`${baseUrl}/assets/namba-map/${tile.path}`, { cache: 'no-store' });
      if (!resp.ok) throw new Error('HTTP ' + resp.status);
      const data = await resp.json();
      data.districtId = tile.id;
      data.districtName = tile.name;
      data.tileBbox = tile.bbox ? [tile.bbox[0], tile.bbox[1], tile.bbox[2], tile.bbox[3]] : null;
      placeTileData(data, tile.offset);
      tightenBounds(data);
      districts.push(ensureFlatBase(data));
    } catch (err) {
      errors.push({ phase: 'load', id: tile.id, path: tile.path, error: String(err.message) });
    }
  }
  return { tiles, districts, errors };
}

// 난바 타일과 구역 타일을 하나의 지도 객체로 합친다.
// 원본 배열은 복사해서 쓰고, 구역 데이터는 offset 배치가 끝난 상태로 들어온다.
export function mergeDistrictTiles(namba, districts) {
  const merged = Object.assign({}, namba);
  merged.districts = districts;
  const seen = new Set();
  function dedupPush(dest, item, key) {
    if (key && seen.has(key)) return;
    if (key) seen.add(key);
    dest.push(item);
  }
  const nambaBuildings = Array.isArray(namba.buildings) ? namba.buildings : [];
  merged.buildings = nambaBuildings.map((b, i) => Object.assign({}, b, { districtId: 'namba', originalIndex: i }));
  for (const b of nambaBuildings) { const k = b.gmlId || b.osmId; if (k) seen.add('namba:' + k); }
  for (const d of districts) {
    for (const b of Array.isArray(d.buildings) ? d.buildings : []) {
      if (!b.districtId) b.districtId = d.districtId;
      dedupPush(merged.buildings, b, (b.districtId || 'namba') + ':' + (b.gmlId || b.osmId));
    }
  }
  const listMerge = (key) => {
    const dest = Array.isArray(namba[key]) ? [...namba[key]] : [];
    for (const item of dest) { const k = item.gmlId || item.osmId || item.surfaceId; if (k) seen.add(key + ':' + k); }
    for (const d of districts) for (const item of Array.isArray(d[key]) ? d[key] : []) {
      dedupPush(dest, item, key + ':' + (item.gmlId || item.osmId || item.surfaceId));
    }
    merged[key] = dest;
  };
  listMerge('bridges');
  listMerge('roadAreas');
  // 구역 roads 는 PLATEAU tran 폴리곤(스키마 상이)이라 리본 루프에 넘기지 않는다.
  // 도로면은 roadAreas 로 들어오므로 난바 오스미 polyline 만 유지한다.
  merged.roads = Array.isArray(namba.roads) ? [...namba.roads] : [];
  // 구역 랜드마크는 이름 충돌 방지를 위해 접두 키로 별도 보존(지금은 렌더 미사용).
  const landmarkExtras = {};
  for (const d of districts) {
    if (d.landmarks && typeof d.landmarks === 'object' && !Array.isArray(d.landmarks)) {
      for (const [k, v] of Object.entries(d.landmarks)) landmarkExtras[d.districtId + ':' + k] = v;
    }
  }
  merged.districtLandmarks = landmarkExtras;
  // 구역 물(요도가와 등)은 강 리본과 분리된 별도 필드. 렌더는 단계적 도입.
  const waters = [];
  for (const d of districts) if (d.water && Array.isArray(d.water.points) && d.water.points.length) {
    waters.push({ districtId: d.districtId, osmId: d.water.osmId ?? null, points: d.water.points });
  }
  merged.districtWaters = waters;
  // 지형: 삼각형은 좌표 자체를 담고 있어 단순 concat. positions 는 non-indexed 삼각 수프이므로
  // 구역 삼각형 꼭짓점을 그대로 이어붙여 실제 지면 메시에도 드러나게 한다.
  const terrainTriangles = Array.isArray(namba.terrain?.triangles) ? [...namba.terrain.triangles] : [];
  const terrainPositions = Array.isArray(namba.terrain?.positions) ? [...namba.terrain.positions] : [];
  for (const d of districts) for (const tri of Array.isArray(d.terrain?.triangles) ? d.terrain.triangles : []) {
    terrainTriangles.push(tri);
    for (const v of tri) terrainPositions.push(v[0], v[1], v[2]);
  }
  merged.terrain = Object.assign({}, namba.terrain, { triangles: terrainTriangles, positions: terrainPositions });
  // 범위 합집합.
  const b = Array.isArray(namba.bounds) ? [...namba.bounds] : null;
  if (b) for (const d of districts) {
    const bb = d.tileBbox || d.bounds;
    if (!bb) continue;
    b[0] = Math.min(b[0], bb[0]); b[1] = Math.min(b[1], bb[1]); b[2] = Math.max(b[2], bb[2]); b[3] = Math.max(b[3], bb[3]);
  }
  if (b) merged.bounds = b;
  if (!merged.metadata) merged.metadata = {};
  merged.metadata.districtTiles = districts.length;
  merged.metadata.districtNames = districts.map((d) => d.districtName);
  return merged;
}
