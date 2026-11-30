import * as THREE from '../../vendor/three/build/three.module.js';
import {placement as exit2Placement} from './placement.mjs';
import {placement as exit1Placement} from '../mitejima-station-exit1/placement.mjs';

// shortcut: 지상에서 보이는 부분 계단만이야. 실제 지면 cutout·하부 연결 검증 전에는 진입을 막아.
function buildExit(sampleGroundHeight, data) {
  if (typeof sampleGroundHeight !== 'function') throw new TypeError('실제 생산 보행면 sampler가 필요해');
  const [ax, az] = data.anchorXZ;
  const groundY = sampleGroundHeight(ax, az);
  if (!Number.isFinite(groundY)) throw new RangeError('입구의 지면 표고가 유효하지 않아');
  const root = new THREE.Group();
  root.name = 'mitejima-station-exit-' + data.exitLabel;
  root.position.set(ax, groundY, az);
  const materials = {
    brown: new THREE.MeshStandardMaterial({color: '#514533', roughness: .82}),
    metal: new THREE.MeshStandardMaterial({color: '#a7aaa1', metalness: .65, roughness: .42}),
    tile: new THREE.MeshStandardMaterial({color: '#d9d8c9', roughness: .78}),
    stone: new THREE.MeshStandardMaterial({color: '#7e8078', roughness: .94}),
    tactile: new THREE.MeshStandardMaterial({color: '#c9aa38', roughness: .88}),
    blue: new THREE.MeshStandardMaterial({color: '#0085c8', roughness: .52}),
    white: new THREE.MeshStandardMaterial({color: '#f0eee5', roughness: .65}),
  };
  // 기존 초안의 재질별 병합 패턴을 재사용하되 크기·축·부품은 원본 외곽에서 다시 구성해.
  const buckets = new Map(), parts = [], obstacles = [];
  function add(name, kind, geometry, material, collidable = false) {
    const flat = geometry.index ? geometry.toNonIndexed() : geometry;
    flat.computeBoundingBox();
    let bucket = buckets.get(material);
    if (!bucket) buckets.set(material, bucket = {position: [], normal: [], parts: []});
    const bounds = {min: flat.boundingBox.min.toArray(), max: flat.boundingBox.max.toArray()};
    const part = {name, kind, batchName: 'mitejima-' + material, start: bucket.position.length / 3,
      count: flat.attributes.position.count, bounds, dimensionsEstimated: true,
      sourceRefs: kind === 'canopy' ? ['osm:way/' + data.osmWayId, 'photo:inward', 'photo:outward']
        : kind.startsWith('sign') ? ['photo:outward'] : ['photo:inward', 'photo:outward']};
    bucket.position.push(...flat.attributes.position.array);
    bucket.normal.push(...flat.attributes.normal.array);
    bucket.parts.push(part); parts.push(part);
    if (collidable) {
      const [x0, y0, z0] = bounds.min, [x1, y1, z1] = bounds.max;
      obstacles.push({part: name, points: [[ax+x0,az+z0],[ax+x1,az+z0],[ax+x1,az+z1],[ax+x0,az+z1]],
        minY: groundY+y0, maxY: groundY+y1, role: 'solid-visible-part'});
    }
    if (flat !== geometry) flat.dispose();
    geometry.dispose();
  }
  const box = (name, kind, size, at, material, solid = false) =>
    add(name, kind, new THREE.BoxGeometry(...size).translate(...at), material, solid);
  function rod(name, kind, a, b, radius, material, solid = false) {
    const start = new THREE.Vector3(...a), end = new THREE.Vector3(...b), delta = end.clone().sub(start);
    const g = new THREE.CylinderGeometry(radius, radius, delta.length(), 8);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0), delta.normalize()));
    g.translate(...start.add(end).multiplyScalar(.5).toArray());
    add(name, kind, g, material, solid);
  }
  const e = Object.fromEntries(Object.entries(data.estimates).map(([k,v]) => [k,v.value]));
  const f = data.inwardAxisXZ[0]; // -1: 2호(지붕이 서쪽) / +1: 1호(지붕이 동쪽)
  const mx = v => f * v;
  const [x0,z0,x1,z1] = data.localRoofBoundsXZ, cz = (z0+z1)/2;
  const shape = new THREE.Shape(data.localRoofRingXZ.slice(0,-1).map(p => new THREE.Vector2(...p)));
  const roof = new THREE.ExtrudeGeometry(shape, {depth:e.canopyThickness, bevelEnabled:false, steps:1});
  roof.rotateX(Math.PI/2).translate(0,e.canopyUnderside+e.canopyThickness,0);
  add('source-roof-' + data.osmWayId, 'canopy', roof, 'brown');
  const detail = e.sideDetailLength, run = e.visibleStairRun, rise = e.visibleStairRise;
  const stairWidth = z1-z0-.48, stepCount = e.visibleStairCount, length = stepCount*run;
  const wallH = e.baseHeight ?? .45, railTop = e.guardrailTop ?? 1.3;
  for (const [label,z] of [['north',z0+.12],['south',z1-.12]]) {
    box('base-core-'+label, 'tile-base', [detail,wallH,.24], [mx(detail/2),wallH/2,z], 'stone', true);
    for (let row=0;row<Math.round(wallH/.09);row++) for(let col=0;col<27;col++) {
      box(`tile-${label}-${row}-${col}`, 'tile-base', [.096,.084,.245],
        [mx((col+.5)*.1),(row+.5)*.09,z], 'tile');
    }
    if (data.wallCap) box('base-cap-'+label, 'tile-base', [detail+1.16,.05,.52], [mx((detail+1.16)/2-.12),wallH+.025,z], 'tile');
    rod('front-column-'+label,'column',[mx(.20),wallH,z],[mx(.20),e.canopyUnderside,z],e.columnRadius,'brown',true);
    rod('guardrail-'+label,'railing',[mx(.32),railTop,z],[mx(detail),railTop,z],.032,'metal',true);
    for(let i=0;i<=13;i++) {
      const x = mx(.32+(detail-.32)*i/13);
      rod(`baluster-${label}-${i}`,'railing',[x,wallH,z],[x,railTop,z],.016,'metal');
    }
    const iz = z+(label==='north'?.16:-.16);
    rod('descending-handrail-'+label,'railing',[mx(.02),.88,iz],[mx(length),.88-stepCount*rise,iz],.028,'metal');
  }
  const stairSupports = [];
  for(let i=0;i<stepCount;i++) {
    const top = -(i+1)*rise, x = mx((i+.5)*run);
    box('tread-'+i,'stair-tread',[run,.06,stairWidth],[x,top-.03,cz],'stone');
    box('riser-'+i,'stair-riser',[.025,rise,stairWidth],[mx(i*run+.0125),-(i+.5)*rise,cz],'stone');
    // 각 실물 tread의 지지면만 제공해. B1 도착이나 생산 보행 등록은 아니야.
    const ta=ax+mx(i*run), tb=ax+mx((i+1)*run);
    stairSupports.push({part:'tread-'+i, boundsXZ:[Math.min(ta,tb),az+cz-stairWidth/2,Math.max(ta,tb),az+cz+stairWidth/2], y:groundY+top});
  }
  const thresholdWidth = Math.min(1.8,stairWidth), thresholdX = -mx(.28);
  box('tactile-threshold','tactile',[.4,.018,thresholdWidth],[thresholdX,.009,cz],'tactile');
  // 돌기 수·간격은 추정이고 바깥 보도 유도 경로는 만들지 않아.
  for(let u=0;u<4;u++) for(let v=0;v<18;v++) {
    const g = new THREE.CylinderGeometry(.012,.012,.008,6);
    g.translate(thresholdX-mx(-.15+u*.1),.022,cz-thresholdWidth/2+.05+v*.1);
    add(`tactile-dot-${u}-${v}`,'tactile',g,'tactile');
  }
  box('ceiling-light-case','ceiling-light',[.46,.045,.74],[mx(1.02),e.canopyUnderside-.0225,cz],'metal');
  box('ceiling-light-diffuser','ceiling-light',[.40,.008,.66],[mx(1.02),e.canopyUnderside-.049,cz],'white');
  if (data.exitLabel === '1') {
    box('ceiling-light-case-rear','ceiling-light',[.46,.045,.74],[mx(2.35),e.canopyUnderside-.0225,cz],'metal');
    box('ceiling-light-diffuser-rear','ceiling-light',[.40,.008,.66],[mx(2.35),e.canopyUnderside-.049,cz],'white');
  }

  // 사진에서 직접 판독한 번호만 입체 윤곽으로 옮겨. 사진 텍스처는 없어.
  const signX = mx(.73), signY = e.signCenterY ?? .98, signZ = z1+.018;
  box('exit-number-white-plate','sign-plate',[e.signWidth,e.signHeight,.018],[signX,signY,signZ],'white');
  box('exit-number-blue-square','sign-blue',[.27,.36,.009],[signX+mx(.07),signY,signZ+.014],'blue');
  if (data.exitLabel === '2') {
    const two = new THREE.Shape();
    two.moveTo(-.085,.09); two.quadraticCurveTo(-.08,.166,.002,.166);
    two.quadraticCurveTo(.092,.166,.088,.085); two.quadraticCurveTo(.087,.035,.028,-.019);
    two.lineTo(-.031,-.092); two.lineTo(.088,-.092); two.lineTo(.088,-.137);
    two.lineTo(-.091,-.137); two.lineTo(-.091,-.097); two.lineTo(-.006,.006);
    two.quadraticCurveTo(.042,.055,.042,.086); two.quadraticCurveTo(.042,.121,.002,.121);
    two.quadraticCurveTo(-.039,.121,-.041,.082); two.lineTo(-.085,.09);
    const numeral = new THREE.ExtrudeGeometry(two,{depth:.004,bevelEnabled:false,curveSegments:8});
    numeral.translate(signX+mx(.07),signY,signZ+.020);
    add('photo-observed-numeral-2','sign-numeral',numeral,'white');
  } else {
    const stem = new THREE.BoxGeometry(.05,.25,.004).translate(0,-.015,0);
    const flag = new THREE.BoxGeometry(.03,.1,.004).rotateZ(Math.PI*.18).translate(-.045,.09,0);
    const serif = new THREE.BoxGeometry(.13,.03,.004).translate(0,-.15,0);
    for (const [g,label] of [[stem,'stem'],[flag,'flag'],[serif,'serif']]) {
      g.translate(signX+mx(.07),signY,signZ+.020);
      add(`photo-observed-numeral-${data.exitLabel}-${label}`,'sign-numeral',g,'white');
    }
  }

  // 1호: 2023 사진에서 판독한 역명판만 canvas 문자로 재작성. 사진 픽셀은 사용하지 않아.
  let nameSign = null;
  if (data.nameSign) {
    const [sw, sh] = data.nameSign.sizeMeters, sx = mx(data.nameSign.inwardOffsetMeters[0]);
    const sy = e.canopyUnderside - sh/2 - .12, sz = data.nameSign.inwardOffsetMeters[1] || cz;
    box('name-sign-housing','sign-nameplate',[.1,sh+.08,sw+.1],[sx,sy,sz],'metal');
    let texture = null;
    if (typeof document !== 'undefined' && document.createElement) {
      const canvas = document.createElement('canvas');
      canvas.width = 768; canvas.height = Math.round(768*sh/sw);
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#f6f4ec'; ctx.fillRect(0,0,canvas.width,canvas.height);
      ctx.fillStyle = '#1b1b1b'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = '700 84px "Hiragino Sans","Yu Gothic",sans-serif';
      ctx.fillText(data.nameSign.observedMain, canvas.width/2, canvas.height*.38);
      ctx.font = '500 40px "Hiragino Sans","Yu Gothic",sans-serif';
      ctx.fillText(data.nameSign.observedSub, canvas.width/2, canvas.height*.76);
      texture = new THREE.CanvasTexture(canvas);
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.userData = {owned: true};
    }
    const face = new THREE.PlaneGeometry(sw, sh).rotateY(f > 0 ? -Math.PI/2 : Math.PI/2).toNonIndexed();
    face.translate(sx + mx(-.055), sy, sz);
    const signMesh = new THREE.Mesh(face, texture
      ? new THREE.MeshBasicMaterial({map: texture, side: THREE.FrontSide})
      : new THREE.MeshBasicMaterial({color: '#f6f4ec', side: THREE.FrontSide}));
    signMesh.name = 'mitejima-station-exit-' + data.exitLabel + '-name-sign';
    root.add(signMesh);
    nameSign = {observedText: data.nameSign.observedMain + ' / ' + data.nameSign.observedSub,
      method: texture ? 'canvas re-render of photo-observed lettering; no photo pixels used'
        : 'non-browser fallback: plain panel, no lettering',
      estimatedPosition: true, sourceRef: data.photoReferences[0].url,
      faceNormalXZ: [-f, 0], localCenter: [sx + mx(-.055), sy, sz]};
  }

  for(const [key,bucket] of buckets) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(bucket.position,3));
    geometry.setAttribute('normal',new THREE.Float32BufferAttribute(bucket.normal,3));
    geometry.userData.parts = bucket.parts;
    geometry.computeBoundingBox(); geometry.computeBoundingSphere();
    const mesh = new THREE.Mesh(geometry,materials[key]);
    mesh.name = 'mitejima-'+key; mesh.castShadow=true; mesh.receiveShadow=true;
    root.add(mesh);
  }
  const mouthX = ax+f*length;
  const opening = [[ax,az+cz-stairWidth/2],[mouthX,az+cz-stairWidth/2],
    [mouthX,az+cz+stairWidth/2],[ax,az+cz+stairWidth/2]];
  root.userData = {
    ...data, implementation:'source-linked-ground-entrance-module', parts,
    runtimeApproved:false, productionConnected:false, fullEnvelope:false,
    placement:{anchorXYZ:[ax,groundY,az],sampledGround:true,groundMode:'single-anchor horizontal model; not terrain-conforming',rotationY:0,scale:[1,1,1]},
    sign:{observedText:data.exitLabel,method:'extruded-photo-observed-numeral',installationSideEstimated:true,
      sourceRef:'photo:outward',localFaceCenter:[signX+mx(.07),signY,signZ+.024],normal:[0,0,1]},
    nameSign,
    collision:{space:'source-world-XZ/Y',registeredInProduction:false,obstacles,
      barriers:[
        {id:'uncut-ground-mouth-guard',points:[opening[0],opening[3]],minY:groundY-1.5,maxY:groundY+1.9,role:'virtual-safety-boundary'},
        {id:'unknown-continuation-end',points:[opening[1],opening[2]],minY:groundY-stepCount*rise-.1,maxY:groundY+1.9,role:'virtual-safety-boundary'},
      ],stairSupports,walkable:false},
    integration:{groundCutoutConnected:false,collisionConnected:false,walkableExitComplete:false,
      requiredGroundCutout:{estimated:true,points:opening,layers:['PLATEAU DEM','all overlapping official road terrainSurfaces','other ground overlays']},
      requiredBeforeWalkable:['cut rendered ground in a derived runtime copy only','register solid obstacles and mouth/end guards',
        'replace terrain height inside opening with actual tread support','verify player and camera clearance','survey or terminate unknown underground continuation']},
    materialRights:{photoTexturesUsed:false,generatedTextTexturesUsed:Boolean(data.nameSign),
      geometry:'project-authored approximation; OSM placement ODbL-1.0'},
  };
  return root;
}

export function createMitejimaStation({sampleGroundHeight} = {}) {
  return buildExit(sampleGroundHeight, structuredClone(exit2Placement));
}
export function createMitejimaStationExit1({sampleGroundHeight} = {}) {
  return buildExit(sampleGroundHeight, structuredClone(exit1Placement));
}
