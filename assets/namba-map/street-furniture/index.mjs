import * as THREE from '../../vendor/three/build/three.module.js';
import {applyBlenderRoadFinish,attachBlenderLamps,blenderKitGeometry} from './blender-kit.mjs';

// PLATEAU roadAreas 기하로 위치를 계산한 일반 추정 도로가구(중앙점선·횡단보도·とまれ·신호등·역 안내).
// 실시설계·현행 설치 여부와 무관한 절차형 표시이고 사진 픽셀은 쓰지 않았어.
const REGIONS = ['misenjima', 'namba', 'umeda'];

function markQuad(positions, uvs, x, z, rot, along, across, sample, lift) {
  const ux = Math.sin(rot), uz = Math.cos(rot), vx = Math.cos(rot), vz = -Math.sin(rot);
  const hw = along / 2, hh = across / 2;
  const corners = [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]];
  const points=corners.map(([a,b])=>[x+ux*a+vx*b,z+uz*a+vz*b]);
  const ys=points.map(p=>sample(...p));
  if(!ys.every(Number.isFinite))return -1;
  // shortcut: 단차나 휘어진 바닥에서 뜨는 장식은 생략하고, 정밀 교차 로직은 실측 노면이 생기면 추가해.
  for(const [i,j] of [[0,1],[1,2],[2,3],[3,0],[0,2]]){
    const y=sample((points[i][0]+points[j][0])/2,(points[i][1]+points[j][1])/2);
    if(!Number.isFinite(y)||Math.abs(y-(ys[i]+ys[j])/2)>.08)return -1;
  }
  const base=positions.length/3;
  for(let i=0;i<4;i++)positions.push(points[i][0],ys[i]+lift,points[i][1]);
  uvs.push(0, 0, 1, 0, 1, 1, 0, 1);
  return base;
}

function textTexture(text) {
  const canvas = document.createElement('canvas');
  canvas.width = 160; canvas.height = 480;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = '700 118px "Hiragino Sans","Yu Gothic",sans-serif';
  [...text].forEach((ch, i) => ctx.fillText(ch, 80, 90 + i * Math.min(150, 380 / Math.max(1, text.length))));
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

// 일본 보행등 2등(상단 정지 적색 사람형, 하단 보행 청색 사람형). lit: red|blue|blinkMid|blinkDim.
function signalTexture(lit) {
  // 보행기 250mm 등면 재현(추정): 꺼진 면은 먹빛, 켜진 면은 중심 블룸+LED 어레이 얇은 띠.
  // 정지=선 바(빨강 정지 인물), 보행=걷는 인물(파랑). 실물 사진 대비 추정이며 현행 도안 미확인.
  const canvas = document.createElement('canvas');
  canvas.width = 96; canvas.height = 224;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#101215'; ctx.fillRect(0, 0, 96, 224);
  const panel = (x, on, rgb, glow) => {
    const g = ctx.createRadialGradient(48, x + 53, 6, 48, x + 53, 78);
    g.addColorStop(0, on ? glow : '#131a20'); g.addColorStop(1, on ? rgb : '#0c1015');
    ctx.fillStyle = g; ctx.fillRect(8, x, 80, 106);
    ctx.strokeStyle = '#05070a'; ctx.lineWidth = 3; ctx.strokeRect(8, x, 80, 106);
    if (on) { ctx.fillStyle = 'rgba(0,0,0,.24)'; for (let y = x + 4; y < x + 104; y += 4) ctx.fillRect(10, y, 76, 1.4); }
  };
  const person = (cx, cy, walk, color) => {
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(cx, cy, 8.6, 0, Math.PI * 2); ctx.fill(); // 머리
    ctx.beginPath();
    if (!walk) { // 정지 인물: 반듯한 선(腕 발등까지, 다리 가지런)
      ctx.moveTo(cx - 8, cy + 12); ctx.lineTo(cx + 8, cy + 12); ctx.lineTo(cx + 7, cy + 40);
      ctx.lineTo(cx + 2.4, cy + 40); ctx.lineTo(cx + 2.4, cy + 62); ctx.lineTo(cx - 2.4, cy + 62);
      ctx.lineTo(cx - 2.4, cy + 40); ctx.lineTo(cx - 7, cy + 40); ctx.closePath();
    } else { // 보행 인물: 상체 앞으로, 다리를 벌려 걷는 실루엣
      ctx.save(); ctx.translate(cx, cy + 26); ctx.rotate(.16);
      ctx.fillRect(-6, -14, 12, 30); ctx.restore();
      ctx.save(); ctx.translate(cx + 1, cy + 42); ctx.rotate(.5); ctx.fillRect(-3.4, 0, 7, 22); ctx.restore();
      ctx.save(); ctx.translate(cx - 2, cy + 42); ctx.rotate(-.42); ctx.fillRect(-3.4, 0, 7, 22); ctx.restore();
      ctx.save(); ctx.translate(cx + 4, cy + 14); ctx.rotate(-.55); ctx.fillRect(-2.6, 0, 5.4, 18); ctx.restore();
      ctx.save(); ctx.translate(cx - 5, cy + 14); ctx.rotate(.4); ctx.fillRect(-2.6, 0, 5.4, 18); ctx.restore();
    }
    ctx.fill();
  };
  const RED = '#c0171c', REDGLOW = '#ff6a5e', BLU = '#0f6f9e', BLUGLOW = '#7fe4ff';
  const stopOn = lit === 'red', walkOn = lit === 'blue' || lit === 'blinkMid';
  panel(10, stopOn, RED, REDGLOW); panel(118, walkOn, BLU, BLUGLOW);
  ctx.shadowColor = stopOn ? '#ff8b7e' : 'transparent'; ctx.shadowBlur = stopOn ? 10 : 0;
  person(48, 34, false, stopOn ? '#ffe9df' : '#1b262e');
  ctx.shadowColor = walkOn ? '#9df0ff' : 'transparent'; ctx.shadowBlur = walkOn ? 10 : 0;
  const walkColor = lit === 'blinkDim' ? '#2c5a6b' : walkOn ? '#eafcff' : '#1b262e';
  person(48, 142, true, walkColor);
  ctx.shadowBlur = 0;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

// 차량 렌즈: 켜짐은 중심 백색 블룸→색→딥 엣지 radial, 꺼짐은 동색 딥. LED 등화 질감 추정.
function lensTexture(on, litColor, dimColor) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#0a0c0e'; ctx.fillRect(0, 0, 128, 128);
  const g = ctx.createRadialGradient(64, 60, 4, 64, 64, 60);
  if (on) { g.addColorStop(0, '#ffffff'); g.addColorStop(.25, litColor); g.addColorStop(.86, shade(litColor, -.35)); g.addColorStop(1, shade(litColor, -.6)); }
  else { g.addColorStop(0, shade(dimColor, .25)); g.addColorStop(1, dimColor); }
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(64, 64, 60, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#000000'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(64, 64, 62, 0, Math.PI * 2); ctx.stroke();
  if (on) { ctx.fillStyle = 'rgba(0,0,0,.2)'; for (let y = 6; y < 122; y += 5) ctx.fillRect(8, y, 112, 1.6); }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}
function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16), f = v => Math.max(0, Math.min(255, Math.round(amt >= 0 ? v + (255 - v) * amt : v * (1 + amt))));
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
}

function guideTexture(guide) {
  const canvas = document.createElement('canvas');
  canvas.width = 512; canvas.height = 160;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#1d4e8f'; ctx.fillRect(0, 0, 512, 160);
  ctx.fillStyle = '#ffffff'; ctx.fillRect(8, 8, 496, 144);
  ctx.fillStyle = '#12314f'; ctx.textBaseline = 'middle';
  ctx.font = '700 64px "Hiragino Sans","Yu Gothic",sans-serif';
  ctx.fillText(guide.station, 28, 56, 330);
  ctx.font = '700 52px "Hiragino Sans","Yu Gothic",sans-serif';
  ctx.fillText(`${guide.distanceMeters}m`, 28, 122, 260);
  ctx.beginPath(); ctx.moveTo(396, 80); ctx.lineTo(470, 80); ctx.lineTo(470, 62); ctx.lineTo(498, 90);
  ctx.lineTo(470, 118); ctx.lineTo(470, 100); ctx.lineTo(396, 100); ctx.closePath(); ctx.fill();
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function createStreetFurniture({furniture, roadAreas=[], sampleGroundHeight, getListenerPosition, getNight} = {}) {
  const group = new THREE.Group();
  group.name = `${furniture?.region ?? 'unknown'}-street-furniture`;
  group.userData = {applied: false, source: furniture?.source?.mapdataSha256 ?? null,
    claims: 'PLATEAU 도로 polygon 기하 기반 추정 가구; 표시·횡단보도·신호등(3안+보행기 형태 추정)·안내의 현행 설치·치수·노면 문자 배치와 점등 주기·조작음은 미검증 추정'};
  if (furniture?.schema !== 'osaka-street-furniture-v1' || !REGIONS.includes(furniture.region)
    || !Array.isArray(furniture.dashes) || !Array.isArray(furniture.crosswalks) || !Array.isArray(furniture.edges)
    || !Array.isArray(furniture.sidewalks) || !Array.isArray(furniture.tactile) || !Array.isArray(furniture.stopLines)
    || !Array.isArray(furniture.poles) || !Array.isArray(furniture.wires)
    || !Array.isArray(furniture.signals) || !Array.isArray(furniture.texts) || !Array.isArray(furniture.guides)
    || typeof sampleGroundHeight !== 'function') return group;

  // 노면 표시(점선·횡단바)는 한 메시로 병합한다. 라벨은 지면 표본 후 +0.03 뜬다.
  const positions = [], uvs = [], indices = [];
  let quads = 0, skipped = 0, skippedPoles = 0;
  const addQuad = (x, z, rot, along, across) => {
    const base = markQuad(positions, uvs, x, z, rot, along, across, sampleGroundHeight, 0.03);
    if (base<0) { skipped++; return; }
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
    quads++;
  };
  for (const dash of furniture.dashes) addQuad(dash.x, dash.z, dash.rot, 2.6, 0.3);
  for (const edge of furniture.edges) addQuad(edge.x, edge.z, edge.rot, 3.4, 0.16);
  for (const sl of furniture.stopLines) addQuad(sl.x, sl.z, sl.rot, sl.len, 0.45);
  for (const cw of furniture.crosswalks) {
    for (const heading of cw.headings) {
      const ux = Math.sin(heading), uz = Math.cos(heading);
      for (const side of [-1, 1]) {
        const cx = cw.x + ux * 4.5 * side, cz = cw.z + uz * 4.5 * side;
        for (let k = -2; k <= 2; k++) {
          const vx = Math.cos(heading) * k * 1.05, vz = -Math.sin(heading) * k * 1.05;
          addQuad(cx + vx, cz + vz, heading, 2.2, 0.5);
        }
      }
    }
  }
  const marking = new THREE.Mesh(new THREE.BufferGeometry(),
    applyBlenderRoadFinish(new THREE.MeshBasicMaterial({color: '#f0efe8', side: THREE.DoubleSide}),{paint:true}));
  marking.name = 'road-markings';
  marking.geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  marking.geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  marking.geometry.setIndex(indices);
  marking.geometry.computeBoundingSphere();
  group.add(marking);

  // 인도 대(추정): 경계 바깥 포장 띠. 표시(+0.03) 아래 +0.02에 별도 메시로 깔아 섞이지 않는다.
  const swPositions = [], swUvs = [], swIndices = [];
  let swQuads = 0;
  for (const s of furniture.sidewalks) {
    const base = markQuad(swPositions, swUvs, s.x, s.z, s.rot, 4.6, 2.2, sampleGroundHeight, 0.02);
    if (base<0) { skipped++; continue; }
    swIndices.push(base, base + 1, base + 2, base, base + 2, base + 3);
    swQuads++;
  }
  const sidewalkMesh = new THREE.Mesh(new THREE.BufferGeometry(),
    new THREE.MeshBasicMaterial({color: '#a9ada2', side: THREE.DoubleSide}));
  sidewalkMesh.name = 'road-sidewalks';
  sidewalkMesh.geometry.setAttribute('position', new THREE.Float32BufferAttribute(swPositions, 3));
  sidewalkMesh.geometry.setAttribute('uv', new THREE.Float32BufferAttribute(swUvs, 2));
  sidewalkMesh.geometry.setIndex(swIndices);
  sidewalkMesh.geometry.computeBoundingSphere();
  group.add(sidewalkMesh);

  // 점자블록 띠(추정·연석 옆): 인도(+0.02)와 표시(+0.03) 사이 +0.025에 노란 병합 메시.
  const tlPositions = [], tlUvs = [], tlIndices = [];
  let tlQuads = 0;
  for (const tb of furniture.tactile) {
    const base = markQuad(tlPositions, tlUvs, tb.x, tb.z, tb.rot, 4.6, 0.6, sampleGroundHeight, 0.025);
    if (base<0) { skipped++; continue; }
    tlIndices.push(base, base + 1, base + 2, base, base + 2, base + 3);
    tlQuads++;
  }
  const tactileMesh = new THREE.Mesh(new THREE.BufferGeometry(),
    new THREE.MeshBasicMaterial({color: '#c7a53b', side: THREE.DoubleSide}));
  tactileMesh.name = 'tactile-paving';
  tactileMesh.geometry.setAttribute('position', new THREE.Float32BufferAttribute(tlPositions, 3));
  tactileMesh.geometry.setAttribute('uv', new THREE.Float32BufferAttribute(tlUvs, 2));
  tactileMesh.geometry.setIndex(tlIndices);
  tactileMesh.geometry.computeBoundingSphere();
  group.add(tactileMesh);
  group.userData.tactileQuads = tlQuads;

  // 전봇대·전선(추정): 본체·횡약·변압기는 인스턴스 3메시, 전선은 2가닥×2분할 LineSegments(처짐 근사).
  const poleYs = [];
  for (const p of furniture.poles) {
    const y = sampleGroundHeight(p.x, p.z);
    if (Number.isFinite(y)) poleYs.push(y); else poleYs.push(null), skippedPoles++;
  }
  const placed = furniture.poles.map((p, i) => poleYs[i] === null ? null : {...p, y: poleYs[i]}).filter(Boolean);
  if (placed.length) {
    const dummy = new THREE.Object3D();
    const poleMesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(.11, .14, 11, 6),
      new THREE.MeshBasicMaterial({color: '#96928a'}), placed.length);
    const armMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(2.0, .12, .14),
      new THREE.MeshBasicMaterial({color: '#7d7a74'}), placed.length);
    const xformers = placed.filter((_, i) => i % 2 === 0);
    const xMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(.52, .62, .4),
      new THREE.MeshBasicMaterial({color: '#83817c'}), Math.max(1, xformers.length));
    poleMesh.name = 'utility-poles'; armMesh.name = 'utility-pole-arms'; xMesh.name = 'utility-pole-transformers';
    placed.forEach((p, i) => {
      dummy.position.set(p.x, p.y + 5.5, p.z); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1);
      dummy.updateMatrix(); poleMesh.setMatrixAt(i, dummy.matrix);
      dummy.position.set(p.x, p.y + 9.3, p.z); dummy.rotation.set(0, p.rot, 0);
      dummy.updateMatrix(); armMesh.setMatrixAt(i, dummy.matrix);
    });
    xformers.forEach((p, i) => {
      dummy.position.set(p.x + .26 * Math.cos(p.rot), p.y + 5.9, p.z - .26 * Math.sin(p.rot));
      dummy.rotation.set(0, p.rot, 0); dummy.updateMatrix(); xMesh.setMatrixAt(i, dummy.matrix);
    });
    poleMesh.instanceMatrix.needsUpdate = armMesh.instanceMatrix.needsUpdate = xMesh.instanceMatrix.needsUpdate = true;
    // 스킬(threejs-fundamentals) 성능 규칙: InstancedMesh 컬링은 object boundingSphere 기준 — 방치 시
    // 원점 기준 기하 구로 컬링돼 멀리서 전봇대가 사라진다.
    for (const m of [poleMesh, armMesh, xMesh]) m.computeBoundingSphere();
    group.add(poleMesh, armMesh, xMesh);
  }
  const wirePositions = [];
  let wirePairs = 0;
  for (const [ax, az, bx2, bz2] of furniture.wires) {
    const ia = furniture.poles.findIndex(q => q.x === ax && q.z === az);
    const ib = furniture.poles.findIndex(q => q.x === bx2 && q.z === bz2);
    if (ia < 0 || ib < 0 || poleYs[ia] === null || poleYs[ib] === null) continue;
    const ya = poleYs[ia] + 9.2, yb = poleYs[ib] + 9.2;
    const d = Math.hypot(bx2 - ax, bz2 - az) || 1, ox = (bz2 - az) / d * .55, oz2 = -(bx2 - ax) / d * .55;
    const sag = .35 + d * .006;
    for (const side of [-1, 1]) for (const t of [0, .5, 1]) {
      const x = ax + (bx2 - ax) * t + ox * side, z = az + (bz2 - az) * t + oz2 * side;
      const y = ya + (yb - ya) * t - Math.sin(Math.PI * t) * sag;
      wirePositions.push(x, y, z);
    }
    wirePairs++;
  }
  if (wirePairs) {
    const wireGeo = new THREE.BufferGeometry();
    const verts = [];
    for (let i = 0; i < wirePositions.length; i += 9) {
      for (const v of [0, 3, 3, 6])
        verts.push(wirePositions[i + v], wirePositions[i + v + 1], wirePositions[i + v + 2]);
    }
    wireGeo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    wireGeo.computeBoundingSphere();
    const wires = new THREE.LineSegments(wireGeo, new THREE.LineBasicMaterial({color: '#2a2c30'}));
    wires.name = 'utility-wires';
    group.add(wires);
  }
  group.userData.poleCount = placed.length;
  group.userData.skippedPoles = skippedPoles;
  group.userData.wirePairs = wirePairs;
  const roadRings=new Map(roadAreas.map(r=>[r.gmlId,r.rings[0]]));
  const utilityLamps=placed.filter((_,i)=>i%2===0).map(p=>{
    let yaw=p.rot+Math.PI/2;
    const limit=roadRings.get(p.onRoad);
    if(limit?.length){
      let nearest=Infinity,side=1;
      for(let i=1;i<limit.length;i++){
        const a=limit[i-1],b=limit[i],dx=b[0]-a[0],dz=b[2]-a[2];
        const t=Math.max(0,Math.min(1,((p.x-a[0])*dx+(p.z-a[2])*dz)/(dx*dx+dz*dz||1)));
        const x=a[0]+dx*t-p.x,z=a[2]+dz*t-p.z,distance=x*x+z*z;
        if(distance<nearest){nearest=distance;side=x*Math.sin(yaw)+z*Math.cos(yaw);}
      }
      if(side<0)yaw+=Math.PI;
    }
    return {position:new THREE.Vector3(p.x,p.y+2.3,p.z),yaw};
  });
  const diffuser=attachBlenderLamps(group,utilityLamps,{utility:true});
  group.userData.lampCount=utilityLamps.length;
  group.userData.setNight=night=>{diffuser.emissiveIntensity=night?1.25:.04;};

  const hasCanvas = typeof document !== 'undefined' && !!document.createElement;
  // 노면 문자 'とまれ': 진행 방향(rot)으로 글자가 세워진다. 플레인 업(-z)이 rot과 같아지게 +π.
  const textMat = hasCanvas ? new THREE.MeshBasicMaterial({map: textTexture('とまれ'),
    transparent: true, side: THREE.DoubleSide, color: '#e8e8e2'}) : null;
  let texts = 0;
  for (const t of furniture.texts) {
    const y = sampleGroundHeight(t.x, t.z);
    if (!Number.isFinite(y)) continue;
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 4.2),
      textMat ?? new THREE.MeshBasicMaterial({color: '#e8e8e2', side: THREE.DoubleSide}));
    mesh.rotation.set(-Math.PI / 2, 0, 0);
    const holder = new THREE.Group();
    holder.rotation.y = t.rot + Math.PI;
    holder.add(mesh);
    holder.position.set(t.x, y + 0.04, t.z);
    holder.name = `road-text-${t.junctionRank}`;
    group.add(holder);
    texts++;
  }

  // 신호등: 전봇대형 기둥에 차량용 3안 등대(적·황·청)와 보행기를 함께 단 일본식 형태(추정).
  // 전역 점등 주기(적색→녹색 전환 시 조작음)로 렌즈 재질을 전환한다. 진행 반대(-travel)를 본다.
  const signalMats = hasCanvas ? Object.fromEntries(['red', 'blue', 'blinkMid', 'blinkDim']
    .map(k => [k, new THREE.MeshBasicMaterial({map: signalTexture(k), side: THREE.DoubleSide})])) : null;
  const lensMatCache = new Map();
  const lensMaterial = (litColor, dimColor, on) => {
    const key = litColor + (on ? '1' : '0');
    if (!lensMatCache.has(key)) lensMatCache.set(key, new THREE.MeshBasicMaterial(
      hasCanvas ? {map: lensTexture(on, litColor, dimColor)} : {color: on ? litColor : dimColor}));
    return lensMatCache.get(key);
  };
  const TRAFFIC = [['#ff453a', '#4b1d1a'], ['#ffcf2e', '#4d3f12'], ['#30d17a', '#12452c']];
  const signalShell=new THREE.MeshStandardMaterial({color:'#343b40',metalness:.35,roughness:.59});
  const signalPole=new THREE.CylinderGeometry(.08,.12,4.35,10);
  const signalBracket=new THREE.BoxGeometry(.13,.12,.31);
  const vehicleLens=new THREE.CircleGeometry(.101,24);
  let signals = 0;
  const signalLamps = [];
  for (const s of furniture.signals) {
    const y = sampleGroundHeight(s.x, s.z);
    if (!Number.isFinite(y)) continue;
    const holder = new THREE.Group();
    holder.name = `road-signal-${s.junctionRank}`;
    holder.rotation.y = s.rot + Math.PI;
    holder.userData.signalModel = 'traffic-3-aspect-plus-pedestrian';
    const pole = new THREE.Mesh(signalPole,signalShell);pole.name='traffic-pole';
    pole.position.y = 2.175;
    const housing = new THREE.Mesh(blenderKitGeometry('signalHousing'),signalShell);housing.name='traffic-housing';
    housing.position.set(0, 4.17, .14);
    const arm = new THREE.Mesh(signalBracket,signalShell);arm.name='traffic-bracket';
    arm.position.set(0, 4.17, .02);
    // 운전자가 보는 왼쪽부터 청·황·적. 점등 상태의 배열은 기존 적·황·청 순서 유지.
    const lenses = TRAFFIC.map(([litColor, dimColor], i) => {
      const x=.29-i*.29;
      const lens = new THREE.Mesh(vehicleLens, lensMaterial(litColor, dimColor, i === 2));
      lens.position.set(x, 4.17, .267);
      const visor = new THREE.Mesh(blenderKitGeometry('signalVisor'),signalShell);
      visor.position.set(x, 4.17, .26);
      visor.name = `traffic-visor-${i}`; lens.name = `traffic-lens-${['red', 'yellow', 'blue'][i]}`;
      holder.add(visor);
      return {lens, litColor, dimColor};
    });
    const pedHead = new THREE.Mesh(new THREE.PlaneGeometry(.30, .70),
      signalMats?.red ?? new THREE.MeshBasicMaterial({color: '#d0342c', side: THREE.DoubleSide}));
    pedHead.position.set(0, 2.6, .18); pedHead.name = 'pedestrian-head';
    const pedHousing = new THREE.Mesh(blenderKitGeometry('pedestrianHousing'),signalShell);pedHousing.name='pedestrian-housing';
    pedHousing.position.set(0, 2.6, .08);
    const button = new THREE.Mesh(new THREE.BoxGeometry(.1, .14, .06),
      new THREE.MeshBasicMaterial({color: '#f0b429'}));
    button.position.set(0, 1.35, .1); button.name = 'push-button';
    holder.add(pole, arm, housing, ...lenses.map(l => l.lens), pedHousing, pedHead, button);
    holder.position.set(s.x, y, s.z);
    group.add(holder);
    signalLamps.push({head: pedHead, lenses, x: s.x, z: s.z, phase: 'red',
      device: s.junctionRank % 5 === 4 ? 'kakkou' : 'piyongo',
      walk: s.walkSeconds ?? 10, blink: s.blinkSeconds ?? 4, red: s.redSeconds ?? 40, offset: s.offsetSeconds ?? 0});
    signals++;
  }

  // 일본식 보행 신호 주기(신호별 독립·교차점별 오프셋): 청색(보행)→청점멸→적색. 청색 동안 유도음을
  // 반복 재생한다. 근거(2026-11-17 열람): ja.wikipedia 日本の交通信号機 — 보행 음향장치는 「ピヨピヨ」
  // 「カッコー」 의성·의태음식이 대세. 음형은 통용 녹음 재현 추정: 표준형은 짧은 ピヨ 3연속 뒤 ピヨンゴ
  // 하행 글라이드(약 2초 주기 루프), 일부 지역(奈良 등)は カッ콜 2음 하행. 주파수·템포 실측과 지자체
  // 편차·경고음 지역은 미반영. WebAudio 절차 생성이라 녹음 라이선스 없음. 소리는 해당 신호 15m 이내,
  // 야간(취침 시간대)은 축소.
  const cycle = {audio: 'procedural-webaudio', radiusMeters: 15, chirpsPlayed: 0, seenPhases: {}, nearest: null,
    motifPattern: 'piyo-piyo-piyongo(repeat ~2.2s) / kakkou(1 in 5 signals)'};
  if (signalLamps.length && hasCanvas && typeof setInterval === 'function') {
    let audioCtx = null;
    const ensureAudio = () => {
      if (audioCtx || typeof AudioContext === 'undefined') return audioCtx;
      audioCtx = new AudioContext();
      const unlock = () => audioCtx.resume().catch(() => {/* 자동재생 차단도 허용 */});
      unlock(); // 클릭 등 sticky user activation이 이미 있으면 타이머 컨텍스트에서도 resume 허용된다.
      document.addEventListener('pointerdown', unlock);
      document.addEventListener('keydown', unlock);
      return audioCtx;
    };
    // 모티프 1회 = 신호 하나의 유도음 전체. blip(t, fromHz, toHz, dur)는 삼각파 글라이드.
    const playMotif = (device, gain) => {
      const ctx = ensureAudio();
      if (!ctx || ctx.state !== 'running') return;
      const blip = (t, from, to, dur, peak) => {
        const osc = ctx.createOscillator(), env = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(from, t);
        osc.frequency.exponentialRampToValueAtTime(to, t + dur);
        env.gain.setValueAtTime(.0001, t);
        env.gain.exponentialRampToValueAtTime(Math.max(.0002, peak * gain), t + .015);
        env.gain.exponentialRampToValueAtTime(.0001, t + dur);
        osc.connect(env).connect(ctx.destination);
        osc.start(t); osc.stop(t + dur + .02);
      };
      const t0 = ctx.currentTime;
      if (device === 'kakkou') {
        blip(t0, 1400, 940, .2, .9);
        blip(t0 + .3, 1050, 690, .38, .8);
      } else { // ピヨ×3 + ピヨンゴ(하행 장음)
        for (const o of [0, .18, .36]) blip(t0 + o, 1046, 1175, .1, 1);
        blip(t0 + .56, 880, 555, .55, .9);
      }
      cycle.chirpsPlayed++;
    };
    const epoch = Date.now();
    let nextMotifAt = 0;
    const setLens = (l, on) => { l.lens.material = lensMaterial(l.litColor, l.dimColor, on); };
    setInterval(() => {
      const seconds = (Date.now() - epoch) / 1000;
      let near = null;
      const listener = getListenerPosition ? getListenerPosition() : null;
      for (const s of signalLamps) {
        const period = s.walk + s.blink + s.red;
        const t = (seconds + s.offset) % period;
        s.phase = t < s.walk ? 'blue' : t < s.walk + s.blink ? 'blinking' : 'red';
        cycle.seenPhases[s.phase] = true;
        s.head.material = s.phase === 'blue' ? signalMats.blue
          : s.phase === 'red' ? signalMats.red
            : Math.floor(t * 2) % 2 === 0 ? signalMats.blinkMid : signalMats.blinkDim;
        // 차량 신호는 보행과 반대: 보행 청색·청점멸 동안 적색, 보행 적색 동안 청색(황색은 전이 없음 추정).
        setLens(s.lenses[0], s.phase !== 'red');
        setLens(s.lenses[1], false);
        setLens(s.lenses[2], s.phase === 'red');
        if (listener) {
          const d = Math.hypot(s.x - listener.x, s.z - listener.z);
          if (!near || d < near.meters) near = {meters: Math.round(d), phase: s.phase, lamp: s};
        }
      }
      cycle.nearest = near;
      // 실제 장치는 보행 청색 동안 모티프를 반복(약 2초 주기). 점멸 구간은 유도음 정지(경고음 지역은
      // 미구현 추정). 야간은 완전 정지 아닌 소음화(전국 공통 운용 아님).
      if (near && Date.now() >= nextMotifAt && near.meters <= cycle.radiusMeters && near.phase === 'blue') {
        const nightScale = getNight && getNight() ? 0.4 : 1;
        playMotif(near.lamp.device, 0.35 * nightScale * Math.max(0, 1 - near.meters / cycle.radiusMeters));
        nextMotifAt = Date.now() + 2200;
      }
    }, 250);
  }

  // 역 방향 안내 표지: 역 방향(g.rot)으로 화살표, 보행자에게는 뒷면이 아니라 앞면이 보이게 +π.
  let guides = 0;
  for (const g of furniture.guides) {
    const y = sampleGroundHeight(g.x, g.z);
    if (!Number.isFinite(y)) continue;
    const holder = new THREE.Group();
    holder.name = `station-guide-${g.station}-${g.distanceMeters}m`;
    holder.rotation.y = g.rot + Math.PI;
    const post = new THREE.Mesh(new THREE.BoxGeometry(.12, 2.4, .12),
      new THREE.MeshBasicMaterial({color: '#4a4f55'}));
    post.position.y = 1.2;
    const board = new THREE.Mesh(new THREE.PlaneGeometry(1.7, .54),
      hasCanvas ? new THREE.MeshBasicMaterial({map: guideTexture(g), side: THREE.DoubleSide})
        : new THREE.MeshBasicMaterial({color: '#1d4e8f', side: THREE.DoubleSide}));
    board.position.y = 2.5;
    holder.add(post, board);
    holder.position.set(g.x, y, g.z);
    group.add(holder);
    guides++;
  }
  group.userData.applied = quads > 0 || signals > 0;
  group.userData.markingQuads = quads;
  group.userData.sidewalkQuads = swQuads;
  group.userData.skippedGroundSamples = skipped;
  group.userData.textCount = texts;
  group.userData.signalCount = signals;
  group.userData.cycle = cycle;
  group.userData.guideCount = guides;
  return group;
}
