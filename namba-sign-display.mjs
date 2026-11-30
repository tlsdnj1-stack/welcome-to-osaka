// 저층 매장 입체 간판(상호)을 DOM으로만 렌더링한다. 캔버스/텍스처에 글자를 그리지 않는다.
// 전역 보류: 카메라 근처 N개(최대 maxVisible)만 활성, 멀리 있는 간판은 숨기고 이동 시 갱신.
// 근거리 상한으로 1,310동 이상 간판에서 보행 p95(9.6ms)가 죽지 않게 한다.
import * as THREE from './assets/vendor/three/build/three.module.js';
import {projectedSignMatrix} from './namba-dom-signs.mjs';

function signText(sign) {
  return (sign.originalLettering ? sign.ja : sign.ko || sign.ja || '').trim() || '출구';
}

export class SignDisplay {
  constructor({ signDefinitions, camera, container, maxVisible = 120, maxDistance = 160, isOccluded }) {
    this.signDefinitions = signDefinitions;
    this.camera = camera;
    this.container = container;
    this.maxVisible = maxVisible;
    this.maxDistance = maxDistance;
    this.els = new Map();
    this.isOccluded = isOccluded;
    this.occlusion = new Map();
    this.projected = new THREE.Vector3();
  }

  update(cameraPosition) {
    const eye = cameraPosition ?? this.camera.position.toArray(), [cx, cy, cz] = eye;
    this.camera.updateMatrixWorld();
    const visible = [];
    const maxD2 = this.maxDistance * this.maxDistance;
    for (const sd of this.signDefinitions) {
      const dx = cx - sd.point[0], dy = cy - sd.point[1], dz = cz - sd.point[2], d2 = dx * dx + dy * dy + dz * dz;
      const range = sd.maxDistance ?? this.maxDistance;
      const facing = !sd.quad || dx * sd.normal[0] + dy * sd.normal[1] + dz * sd.normal[2] > Math.sqrt(d2) * sd.facingThreshold;
      if (d2 < Math.min(maxD2, range * range) && facing) {
        const {x, y, z} = this.projected.fromArray(sd.point).project(this.camera);
        if (Math.abs(x) < 1 && Math.abs(y) < 1 && z > -1 && z < 1) visible.push({sd, dist: Math.sqrt(d2), x, y});
      }
    }
    visible.sort((a, b) => a.dist - b.dist);
    const seen = new Set();
    const keepRows = [];
    const now = performance.now();
    for (const row of visible) {
      const name = signText(row.sd);
      const key = name + '@' + Math.round(row.sd.point[0] / 24) + ',' + Math.round(row.sd.point[2] / 24);
      if (seen.has(key)) continue;
      if (this.isOccluded) {
        let hit = this.occlusion.get(row.sd.gmlId);
        if (!hit || now - hit.at > 320 || Math.hypot(cx - hit.eye[0], cy - hit.eye[1], cz - hit.eye[2]) > .8) {
          hit = {at: now, eye: eye.slice(), blocked: this.isOccluded(row.sd, eye, row.dist)};
          this.occlusion.set(row.sd.gmlId, hit);
        }
        if (hit.blocked) continue;
      }
      seen.add(key);
      keepRows.push(row);
      if (keepRows.length >= this.maxVisible) break;
    }
    const keep = new Set(keepRows.map((r) => r.sd.gmlId));
    for (const id of [...this.els.keys()]) {
      if (!keep.has(id)) {
        this.els.get(id).remove();
        this.els.delete(id);
      }
    }
    const placed = [];
    for (const {sd, dist, x, y} of keepRows) {
      let el = this.els.get(sd.gmlId);
      if (!el) {
        const d = document.createElement('div');
        d.className = 'public-sign';
        d.style.whiteSpace = 'nowrap';
        d.style.fontWeight = '700';
        d.style.color = '#fff8dd';
        d.style.textShadow = '0 1px 3px #102029';
        d.style.zIndex = '10';
        d.style.pointerEvents = 'none';
        this.container.appendChild(d);
        el = d;
        this.els.set(sd.gmlId, el);
      }
      el.textContent = signText(sd);
      if (sd.quad) {
        const points = sd.quad.map(point => this.projected.fromArray(point).project(this.camera).toArray());
        const width = 400, height = width * sd.height / sd.width;
        const matrix = points.some(p => Math.abs(p[2]) >= 1) ? null :
          projectedSignMatrix(points.map(([x,y]) => [(x*.5+.5)*innerWidth, (.5-y*.5)*innerHeight]), width, height);
        if (matrix) {
          const length = [...el.textContent].length;
          const size = sd.vertical ? Math.min(width*.72,height/(1.22*length)) :
            Math.min(sd.size*width/sd.width,width*.96/length);
          Object.assign(el.style,{display:'block',left:'0',top:'0',width:`${width}px`,height:`${height}px`,
            fontSize:`${size}px`,lineHeight:`${sd.vertical?width:height}px`,writingMode:sd.vertical?'vertical-rl':'horizontal-tb',
            textAlign:'center',overflow:'hidden',padding:'0',background:'none',border:'0',boxShadow:'none',
            transformOrigin:'0 0',transform:`matrix3d(${matrix.join(',')})`});
        } else el.style.display = 'none';
        continue;
      }
      const near = 1 - dist / this.maxDistance;
      el.style.fontSize = Math.max(12, Math.min(26, 12 + near * 14)) + 'px';
      el.style.opacity = (0.25 + near * 0.75).toFixed(2);
      const px = (x * 0.5 + 0.5) * innerWidth, py = (-y * 0.5 + 0.5) * innerHeight;
      // 화면에서 가까운 간판과 같은 자리에 겹치면(18px 세로/90px 가로 밴드) 뒤간판은 생략한다.
      const clash = placed.some((q) => Math.abs(q[1] - py) < 18 && Math.abs(q[0] - px) < 90);
      if (clash) { el.style.display = 'none'; continue; }
      placed.push([px, py]);
      el.style.left = px + 'px';
      el.style.top = py + 'px';
      el.style.display = 'block';
    }
  }
}
