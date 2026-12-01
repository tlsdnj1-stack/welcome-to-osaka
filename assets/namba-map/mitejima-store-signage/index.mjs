import * as THREE from '../../vendor/three/build/three.module.js';
import {blenderKitGeometry} from '../street-furniture/blender-kit.mjs';
import {supportingWall} from '../../../namba-public-frontages.mjs';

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

export function createMitejimaStoreSignage({signage, sampleGroundHeight, excludeOsmIds, buildings, excludeSurfaceIds, excludeBuildingIds} = {}) {
  const group = new THREE.Group();
  group.name = `${signage?.region ?? 'unknown'}-store-signage`;
  group.userData = {applied: false, signCount: 0, brandedCount: 0, source: signage?.source?.sha256 ?? null,
    claims: '사진 참고 외관과 상호·건물만 연결한 간판을 구분해. 추정 치수와 현행 영업 상태는 미검증.',
    countsByEvidence: {}, unsupportedCount: 0};
  if (signage?.schema !== 'mitejima-store-signage-v1' || !['misenjima', 'namba', 'umeda'].includes(signage.region)
     || !Array.isArray(signage.signs) || typeof sampleGroundHeight !== 'function') return group;
  const cabinets=[],mounts=[],rails=[],details=[],glazing=[],lit=[],transform=new THREE.Object3D();
  const byId=buildings&&new Map(buildings.map(b=>[b.gmlId,b]));
  const center=new THREE.Vector3(),normal=new THREE.Vector3(),unit=new THREE.BoxGeometry(1,1,1);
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
    if(excludeOsmIds?.has(sign.osmId)||(!sign.wallId&&excludeBuildingIds?.has(sign.buildingGmlId)))continue;
    const [nx,nz]=sign.normal;
    normal.set(nx,0,nz).normalize();
    const y=sampleGroundHeight(sign.x+normal.x*.3,sign.z+normal.z*.3);
    if (!Number.isFinite(y)) continue;
    const [fascia,stripeA,stripeB,text,brightness]=signProfile(sign);
    const p=sign.palette??{fascia,stripeA,stripeB,text};
    const blade=!sign.wallId&&isNamba&&sign.frontageMeters>=1.65&&sign.name.length<=13&&['cafe','bakery','hairdresser','clothes','gift','barber','beauty'].includes(sign.category);
    const neon=!sign.wallId&&isNamba&&['bar','pub','nightclub','karaoke','restaurant','fast_food'].includes(sign.category);
    const form=blade?'blade':neon?'neon':'lightbox';
    const width=blade?.88:sign.signWidth??Math.max(1.12,Math.min(6.4,sign.frontageMeters-.42));
    const height=sign.signHeight??(blade?1.44:Math.min(isNamba?1.14:1.06,width*.31+.23));
    const depth=blade?.21:neon?.28:sign.category==='bar'?.28:.21;
    let panelY=y+(sign.mountHeight??(blade?3.75:3)),x=sign.x,z=sign.z,wallId=sign.wallId;
    const building=byId?.get(sign.buildingGmlId);
    if(byId){
      center.set(x,panelY,z);
      let support=building?.surfaces?.length&&supportingWall(building,center,normal,width+.08,height+.06,sign.wallId);
      if(!support&&!sign.wallId&&!blade&&building?.surfaces?.length){
        panelY=y+2.55;center.y=panelY;
        support=supportingWall(building,center,normal,width+.08,height+.06);
      }
      if(!support||excludeSurfaceIds?.has(support.sourceId)){group.userData.unsupportedCount++;continue;}
      x+=normal.x*support.offset;z+=normal.z*support.offset;wallId=support.sourceId;
    }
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
    const wallYaw=Math.atan2(nx,nz),yaw=wallYaw+(blade?Math.PI*.30:0);
    const clearance=sign.frontageStyle?.27:.07;
    const offset=blade?.55:clearance+depth/2,faceOffset=blade?offset:clearance+depth+.008;
    mesh.position.set(x+normal.x*faceOffset,panelY,z+normal.z*faceOffset);
    mesh.rotation.y=yaw;
    mesh.userData = {osmId: sign.osmId, buildingGmlId: sign.buildingGmlId, name: sign.name, brand: sign.brand ?? null,
       evidence: sign.placementEvidence??'osm-building',wallId,sourceUrl:sign.sourceUrl??null,
       recordedLevel:sign.recordedLevel??null,captureMonth:sign.captureMonth??null,frontageStyle:sign.frontageStyle,currentAppearanceVerified:false};
    if(isNamba)mesh.userData.form=form;
    group.add(mesh);
    const cabinetX=x+normal.x*offset,cabinetZ=z+normal.z*offset;
    instance(cabinets,cabinetX,panelY,cabinetZ,yaw,width,height,depth,new THREE.Color(p.stripeA).multiplyScalar(.58));
    if(isNamba){
      if(blade)instance(mounts,x+normal.x*.29,panelY+.42,z+normal.z*.29,wallYaw,.17,.37,.59,new THREE.Color('#6b7479'));
      const glow=new THREE.Color(neon?p.stripeB:p.fascia).lerp(new THREE.Color(neon?'#f979b3':'#fff3db'),neon?.43:.52);
      const railDepth=depth/2+(blade?0:.009);
      for(const row of neon?[-1,1]:[1]){
        instance(rails,cabinetX+Math.sin(yaw)*railDepth,panelY+row*height*.455,cabinetZ+Math.cos(yaw)*railDepth,
          yaw,width*.91,neon?.029:.021,.027,glow);
      }
    }
    if(building&&!blade&&(sign.frontageStyle||sign.placementEvidence==='osm-building')){
      const doorHeight=Math.min(2.72,panelY-y-height/2-.08),frontWidth=Math.min(sign.frontageMeters-.37,sign.frontageWidth??width+.44);
      center.set(x,y+.13+doorHeight/2,z);
      if(doorHeight>1.7&&supportingWall(building,center,normal,frontWidth,doorHeight,wallId)){
        const shutter=sign.frontageStyle==='shutter',portal=sign.frontageStyle==='red-portal';
        const stone=sign.frontageStyle==='stone-portal';
        const trim=new THREE.Color(shutter?'#b8ac98':portal?'#b52b42':stone?'#d2cec5':'#8b9592');
        const panel=new THREE.Color(shutter?'#c5bcac':portal?'#777e76':'#526668');
        const bay=frontWidth/(shutter?2:3);
        const part=(batch,color,u,v,w,h,d,projection)=>instance(batch,x+normal.z*u+normal.x*projection,y+v,
          z-normal.x*u+normal.z*projection,wallYaw,w,h,d,color);
        for(let i=0;i<(shutter?2:3);i++){
          const u=(i-(shutter?.5:1))*bay;
          part(shutter?details:glazing,panel,u,doorHeight*.5+.13,bay-.17,doorHeight-.09,.05,.26);
          if(shutter)for(let k=1;k<=13;k++)part(details,trim,u,k*doorHeight/14+.13,bay-.18,.018,.037,.296);
          else part(details,trim,u,doorHeight*.76+.13,bay-.07,.052,.086,.325);
          part(details,trim,u-bay/2+.053,doorHeight*.5+.13,.105,doorHeight,.10,.31);
          if(!shutter)part(details,trim,u+.22,1.08,.035,.34,.045,.326);
        }
        part(details,trim,frontWidth/2-.053,doorHeight*.5+.13,.105,doorHeight,.1,.31);
        part(details,trim,0,doorHeight+.115,frontWidth,portal?.24:.14,.33,.30);
        if(portal)for(const dx of [-1,1])part(details,trim,dx*(frontWidth*.5-.12),doorHeight*.5+.13,.25,doorHeight,.36,.29);
        if(stone)for(let i=0;i<3;i++)part(details,trim,0,doorHeight-.14+i*.16,frontWidth-.3+i*.22,.15,.31,.36);
        part(details,trim,0,.145,frontWidth,.065,.12,.303);
      }
    }
    lit.push({material,color:material.color.clone(),brightness:isNamba?Math.min(.98,brightness+.10):brightness});
    const evidence=mesh.userData.evidence;
    group.userData.countsByEvidence[evidence]=(group.userData.countsByEvidence[evidence]??0)+1;
    if (sign.palette) branded++;
  }
  const body=cabinets.length?buildBatch('osm-sign-cabinets',cabinets,blenderKitGeometry('signCabinet'),
    new THREE.MeshStandardMaterial({color:0xffffff,roughness:.62,metalness:.34})):null;
  if(body)body.receiveShadow=true;
  if(mounts.length)buildBatch('osm-sign-mounts',mounts,blenderKitGeometry('signBracket'),body.material);
  const lightRails=rails.length?buildBatch('osm-sign-light-rails',rails,unit,
    new THREE.MeshBasicMaterial({color:0xffffff})):null;
  if(details.length)buildBatch('osm-shop-exterior',details,unit,new THREE.MeshStandardMaterial({roughness:.69}));
  const glass=glazing.length?buildBatch('osm-shop-glazing',glazing,unit,
    new THREE.MeshStandardMaterial({roughness:.36,emissive:'#a89570',emissiveIntensity:.08})):null;
  if(lightRails)lightRails.material.userData.nightDriven=true;
  group.userData.setNight=night=>{
    for(const {material,color,brightness} of lit)material.color.copy(color).multiplyScalar(night?brightness:1);
    if(lightRails)lightRails.material.color.setScalar(night?1.48:.29);
    if(glass)glass.material.emissiveIntensity=night?.28:.08;
  };
  group.userData.setNight(false);
  group.userData.applied = lit.length > 0;
  group.userData.signCount = lit.length;
  group.userData.brandedCount = branded;
  return group;
}
