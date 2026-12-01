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
function fasciaTexture(sign,p,width,height,form) {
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
  const family=serif?'"Hiragino Mincho ProN","Yu Mincho",serif':'"Hiragino Sans","Yu Gothic",sans-serif';
  if(form==='blade'){
    const vertical=/^[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}ー\s]+$/u.test(sign.name);
    const glyphs=vertical?[...sign.name.trim()].filter(c=>c.trim()):sign.name.split(/\s+/);
    const size=Math.min(vertical?22:27,(h-18)/Math.max(1,glyphs.length));
    ctx.font=`750 ${size}px ${family}`;
    glyphs.forEach((text,i)=>ctx.fillText(text,w/2,h/2+(i-(glyphs.length-1)/2)*size,w-12));
  }else{
    ctx.font=`700 59px ${family}`;
    if(form==='neon'){ctx.shadowColor=p.stripeB;ctx.shadowBlur=7;}
    ctx.fillText(sign.name,w/2,(h+rail-3)*.5,w-16);
  }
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
  const cabinets=[],mounts=[],rails=[],lit=[],transform=new THREE.Object3D();
  const isNamba=signage.region==='namba';
  function instance(entries,x,y,z,yaw,w,h,d,color){
    transform.position.set(x,y,z);transform.rotation.y=yaw;transform.scale.set(w,h,d);transform.updateMatrix();
    entries.push({matrix:transform.matrix.clone(),color});
  }
  function buildBatch(name,entries,geometry,material){
    if(!entries.length)return null;
    const mesh=new THREE.InstancedMesh(geometry,material,entries.length);
    mesh.name=name;
    entries.forEach(({matrix,color},i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color);});
    mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true;mesh.computeBoundingSphere();
    group.add(mesh);return mesh;
  }
  let branded = 0;
  for (const sign of signage.signs) {
    if (excludeOsmIds?.has(sign.osmId)) continue;
    const y = sampleGroundHeight(sign.x, sign.z);
    if (!Number.isFinite(y)) continue;
    const [fascia,stripeA,stripeB,text,brightness]=signProfile(sign);
    const p=sign.palette??{fascia,stripeA,stripeB,text};
    const blade=isNamba&&sign.frontageMeters>=1.65&&sign.name.length<=13&&['cafe','bakery','hairdresser','clothes','gift','barber','beauty'].includes(sign.category);
    const neon=isNamba&&['bar','pub','nightclub','karaoke','restaurant','fast_food'].includes(sign.category);
    const form=blade?'blade':neon?'neon':'lightbox';
    const width=blade?.88:Math.max(1.12,Math.min(6.4,sign.frontageMeters-.42));
    const height=blade?1.44:Math.min(isNamba?1.14:1.06,width*.31+.23);
    const depth=blade?.21:neon?.28:sign.category==='bar'?.28:.21;
    const panelY=y+(blade?3.75:3);
    const plane=blade?new THREE.BoxGeometry(width*.88,height*.88,depth+.022):new THREE.PlaneGeometry(width*.88,height*.88).toNonIndexed();
    if(blade){
      // Both visible faces have an independent, correctly oriented UV layout.
      plane.setIndex(Array.from(plane.index.array.slice(plane.groups[4].start)));
      plane.clearGroups();
    }
    const material = typeof document !== 'undefined' && document.createElement
      ? new THREE.MeshBasicMaterial({map:fasciaTexture(sign,p,width,height,isNamba?form:null)})
      : new THREE.MeshBasicMaterial({color:p.fascia});
    material.userData.nightDriven=true;
    const mesh = new THREE.Mesh(plane,material);
    mesh.name = `mitejima-sign-${sign.osmId.replace('/', '-')}`;
    const [nx,nz]=sign.normal,wallYaw=Math.atan2(nx,nz),yaw=wallYaw+(blade?Math.PI*.30:0);
    const offset=blade?.55:.04+depth/2,faceOffset=blade?offset:.045+depth;
    mesh.position.set(sign.x+nx*faceOffset,panelY,sign.z+nz*faceOffset);
    mesh.rotation.y=yaw;
    mesh.userData = {osmId: sign.osmId, buildingGmlId: sign.buildingGmlId, name: sign.name, brand: sign.brand ?? null,
      evidence: 'OSM name (ODbL) + observed color family approximation'};
    if(isNamba)mesh.userData.form=form;
    group.add(mesh);
    const cabinetX=sign.x+nx*offset,cabinetZ=sign.z+nz*offset;
    instance(cabinets,cabinetX,panelY,cabinetZ,yaw,width,height,depth,new THREE.Color(p.stripeA).multiplyScalar(.58));
    if(isNamba){
      if(blade)instance(mounts,sign.x+nx*.29,panelY+.42,sign.z+nz*.29,wallYaw,.17,.37,.59,new THREE.Color('#6b7479'));
      const glow=new THREE.Color(neon?p.stripeB:p.fascia).lerp(new THREE.Color(neon?'#f979b3':'#fff3db'),neon?.43:.52);
      const railDepth=depth/2+(blade?0:.009);
      for(const row of neon?[-1,1]:[1]){
        instance(rails,cabinetX+Math.sin(yaw)*railDepth,panelY+row*height*.455,cabinetZ+Math.cos(yaw)*railDepth,
          yaw,width*.91,neon?.029:.021,.027,glow);
      }
    }
    lit.push({material,color:material.color.clone(),brightness:isNamba?Math.min(.98,brightness+.10):brightness});
    if (sign.palette) branded++;
  }
  const body=cabinets.length?buildBatch('osm-sign-cabinets',cabinets,blenderKitGeometry('signCabinet'),
    new THREE.MeshStandardMaterial({color:0xffffff,roughness:.62,metalness:.34})):null;
  if(body)body.receiveShadow=true;
  if(mounts.length)buildBatch('osm-sign-mounts',mounts,blenderKitGeometry('signBracket'),body.material);
  const lightRails=rails.length?buildBatch('osm-sign-light-rails',rails,new THREE.BoxGeometry(1,1,1),
    new THREE.MeshBasicMaterial({color:0xffffff})):null;
  if(lightRails)lightRails.material.userData.nightDriven=true;
  group.userData.setNight=night=>{
    for(const {material,color,brightness} of lit)material.color.copy(color).multiplyScalar(night?brightness:1);
    if(lightRails)lightRails.material.color.setScalar(night?1.48:.29);
  };
  group.userData.setNight(false);
  group.userData.applied = lit.length > 0;
  group.userData.signCount = lit.length;
  group.userData.brandedCount = branded;
  return group;
}
