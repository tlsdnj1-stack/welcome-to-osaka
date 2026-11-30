import * as THREE from '../../vendor/three/build/three.module.js';
import {blenderKitGeometry} from '../street-furniture/blender-kit.mjs';

const profiles={
  dining: ['#e9d4a9','#774b35','#a83e25','#33231b',.74],
  cafe: ['#343c32','#565b43','#b1945f','#f2dfb0',.60],
  nightlife: ['#222c31','#50384c','#a66578','#f4d5ca',.86],
  service: ['#e8ece6','#316761','#78a59f','#263a37',.68],
  retail: ['#e7e4d8','#4f5661','#989b91','#25262b',.71],
  kinryu: ['#b52921','#731d17','#d2af7e','#ffead4',.86],
  kani: ['#eee5d5','#a43729','#393531','#222321',.77],
};

function signProfile(sign){
  if(sign.name==='金龍ラーメン')return profiles.kinryu;
  if(/かに道楽/.test(sign.name))return profiles.kani;
  if(sign.category==='bar')return profiles.nightlife;
  if(['cafe','bakery','confectionery','pastry','coffee'].includes(sign.category))return profiles.cafe;
  if(['restaurant','fast_food','deli','food','seafood'].includes(sign.category))return profiles.dining;
  if(['pharmacy','chemist','bank','dentist','clinic','medical_supply','veterinary'].includes(sign.category))return profiles.service;
  return profiles.retail;
}

// OSM names and generated paint; no store photographs or logo artwork.
function fasciaTexture(sign,p,width,height) {
  const canvas = document.createElement('canvas');
  canvas.height = 96;
  canvas.width = Math.round(Math.min(640,96*width/height));
  const ctx = canvas.getContext('2d');
  const w=canvas.width,h=canvas.height;
  ctx.fillStyle = p.fascia; ctx.fillRect(0,0,w,h);
  const shade=ctx.createLinearGradient(0,0,0,h);
  shade.addColorStop(0,'rgba(255,247,221,.13)');shade.addColorStop(.54,'rgba(255,255,255,0)');shade.addColorStop(1,'rgba(0,0,0,.20)');
  ctx.fillStyle=shade;ctx.fillRect(0,0,w,h);
  const rail=sign.palette?14:7;
  ctx.fillStyle = p.stripeA; ctx.fillRect(0,0,w,rail);
  ctx.fillStyle = p.stripeB; ctx.fillRect(0,h-6,w,6);
  ctx.lineWidth=1.5;ctx.strokeStyle='rgba(255,255,255,.26)';ctx.strokeRect(3,3,w-6,h-6);
  ctx.fillStyle = p.text; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const serif=sign.category==='restaurant'||sign.category==='cafe';
  ctx.font = `700 59px ${serif?'"Hiragino Mincho ProN","Yu Mincho",serif':'"Hiragino Sans","Yu Gothic",sans-serif'}`;
  ctx.fillText(sign.name,w/2,(h+rail-3)*.5,w-16);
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
  const cabinets=[],lit=[],transform=new THREE.Object3D();
  let branded = 0;
  for (const sign of signage.signs) {
    if (excludeOsmIds?.has(sign.osmId)) continue;
    const y = sampleGroundHeight(sign.x, sign.z);
    if (!Number.isFinite(y)) continue;
    const [fascia,stripeA,stripeB,text,brightness]=signProfile(sign);
    const p=sign.palette??{fascia,stripeA,stripeB,text};
    const width=Math.max(1.12,Math.min(6.4,sign.frontageMeters-.42)),height=Math.min(1.06,width*.31+.23);
    const plane = new THREE.PlaneGeometry(width*.88,height*.88).toNonIndexed();
    const material = typeof document !== 'undefined' && document.createElement
      ? new THREE.MeshBasicMaterial({map:fasciaTexture(sign,p,width,height)})
      : new THREE.MeshBasicMaterial({color:p.fascia});
    material.userData.nightDriven=true;
    const mesh = new THREE.Mesh(plane,material);
    mesh.name = `mitejima-sign-${sign.osmId.replace('/', '-')}`;
    const [nx,nz]=sign.normal,depth=sign.category==='bar'?.28:.21;
    mesh.position.set(sign.x+nx*(.045+depth),y+3,sign.z+nz*(.045+depth));
    mesh.rotation.y = Math.atan2(sign.normal[0], sign.normal[1]);
    mesh.userData = {osmId: sign.osmId, buildingGmlId: sign.buildingGmlId, name: sign.name, brand: sign.brand ?? null,
      evidence: 'OSM name (ODbL) + observed color family approximation'};
    group.add(mesh);
    transform.position.set(sign.x+nx*(.04+depth/2),y+3,sign.z+nz*(.04+depth/2));
    transform.rotation.copy(mesh.rotation);transform.scale.set(width,height,depth);transform.updateMatrix();
    cabinets.push({matrix:transform.matrix.clone(),color:new THREE.Color(p.stripeA).multiplyScalar(.58)});
    lit.push({material,color:material.color.clone(),brightness});
    if (sign.palette) branded++;
  }
  if(cabinets.length){
    const body=new THREE.InstancedMesh(blenderKitGeometry('signCabinet'),
      new THREE.MeshStandardMaterial({color:0xffffff,roughness:.62,metalness:.34}),cabinets.length);
    body.name='osm-sign-cabinets';
    cabinets.forEach(({matrix,color},i)=>{body.setMatrixAt(i,matrix);body.setColorAt(i,color);});
    body.instanceMatrix.needsUpdate=true;body.instanceColor.needsUpdate=true;body.computeBoundingSphere();body.receiveShadow=true;
    group.add(body);
  }
  group.userData.setNight=night=>{for(const {material,color,brightness} of lit)material.color.copy(color).multiplyScalar(night?brightness:1);};
  group.userData.applied = lit.length > 0;
  group.userData.signCount = lit.length;
  group.userData.brandedCount = branded;
  return group;
}
