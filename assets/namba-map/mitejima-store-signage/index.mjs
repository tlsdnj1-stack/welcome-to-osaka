import * as THREE from '../../vendor/three/build/three.module.js';
import {blenderKitGeometry} from '../street-furniture/blender-kit.mjs';
import {supportingWall} from '../../../namba-public-frontages.mjs';
import {reviewedMeshes} from './blender-frontages.mjs';
import {pointInPolygon} from '../../../namba-explorer.mjs';

const profiles={
  dining: ['#e9d4a9','#774b35','#a83e25','#33231b',.74],
  cafe: ['#343c32','#565b43','#b1945f','#f2dfb0',.60],
  nightlife: ['#222c31','#50384c','#a66578','#f4d5ca',.86],
  service: ['#e8ece6','#316761','#78a59f','#263a37',.68],
  retail: ['#e7e4d8','#4f5661','#989b91','#25262b',.71],
  kinryu: ['#b52921','#731d17','#d2af7e','#ffead4',.86],
  kani: ['#eee5d5','#a43729','#393531','#222321',.77],
};

const shopConstruction={
  glazed: {frame:'#777f7b',glass:'#465955',sill:'#64625a'},
  display: {frame:'#454d4e',glass:'#4b5655',sill:'#716961'},
  timber: {frame:'#73523c',glass:'#414b45',sill:'#877363'},
  screened: {frame:'#444144',glass:'#323e3d',sill:'#545453'},
  workshop: {frame:'#6b7172',glass:'#4b5757',sill:'#69645b'},
};
const glazedCategories=new Set(['convenience','supermarket','pharmacy','chemist','bank','medical_supply']);
const timberCategories=new Set(['cafe','bakery','restaurant','fast_food','confectionery','deli']);
const screenedCategories=new Set(['bar','pub','nightclub','karaoke','tattoo','hairdresser','barber','beauty']);
const workshopCategories=new Set(['car_repair','motorcycle_repair','storage_rental']);
const largeFormatCategories=new Set(['mall','department_store']);

function stockGlassTexture(){
  if(typeof document==='undefined')return null;
  const canvas=document.createElement('canvas');
  canvas.width=64;canvas.height=96;
  const ctx=canvas.getContext('2d');
  const sky=ctx.createLinearGradient(0,0,0,96);
  sky.addColorStop(0,'#c7d4d6');
  sky.addColorStop(.27,'#a1b6ba');
  sky.addColorStop(.58,'#79858a');
  sky.addColorStop(.64,'#899398');
  sky.addColorStop(1,'#505957');
  ctx.fillStyle=sky;ctx.fillRect(0,0,64,96);
  ctx.fillStyle='rgba(225,244,248,.12)';
  ctx.beginPath();ctx.moveTo(5,0);ctx.lineTo(20,0);ctx.lineTo(39,96);ctx.lineTo(31,96);ctx.fill();
  const texture=new THREE.CanvasTexture(canvas);
  texture.colorSpace=THREE.SRGBColorSpace;
  return texture;
}

function storefrontConstruction(category){
  if(glazedCategories.has(category))return 'glazed';
  if(timberCategories.has(category))return 'timber';
  if(screenedCategories.has(category))return 'screened';
  if(workshopCategories.has(category))return 'workshop';
  return 'display';
}

function buildShopFront(part,style,width,height,accent){
  const {frame,glass,sill}=shopConstruction[style];
  const floor=.08,top=floor+height;
  const timber=style==='timber',wide=width>=2.85;
  function panel(x,bottom,w,h){
    const y=bottom+h/2;
    part('frame',frame,x,y,w,h,.206,.235);
    part('glazing',glass,x,y,w*.91,h*.935,.05,.197);
  }
  function door(x,w,h){
    panel(x,floor,w,h);
    part('pull','#9e9787',x+w*.32,floor+Math.min(1.04,h*.55),.092,.29,.14,.255);
    part('sill',sill,x,floor+.013,w,.06,.235,.204);
  }
  function window(x,w,bottom){
    const h=top-bottom;
    panel(x,bottom,w,h);
    part('sill',sill,x,bottom-.029,w,.057,.256,.213);
    if(w>=1.10)part('sill',frame,x,top-.31,w*.88,.043,.184,.215);
  }
  const inside=width-.08;
  if(style==='workshop'&&wide){
    part('shutter','#78817f',0,floor+height/2,inside,height,.145,.20);
    part('frame',frame,0,floor+height/2,width,height,.206,.235);
    return;
  }
  if(!wide){
    door(0,inside,height);
  }else{
    const doorWidth=Math.min(style==='glazed'?1.55:1.13,inside*.43);
    if(style==='glazed'){
      door(0,doorWidth,height);
      const windowWidth=(inside-doorWidth)/2;
      for(const side of [-1,1])window(side*(doorWidth+windowWidth)/2,windowWidth-.014,floor+.15);
    }else{
      const side=timber?1:-1;
      door(side*(inside-doorWidth)/2,doorWidth,height);
      window(-side*doorWidth/2,inside-doorWidth-.014,floor+(style==='screened'?.86:.42));
    }
  }
  if((timber||style==='display')&&width>=2.25&&top>=2.30){
    const awning=new THREE.Color(timber?'#75634e':'#606a64').lerp(new THREE.Color(accent),.26);
    part('awning',awning,0,top-.014,inside,.24,timber?.72:.51,.410);
  }
}

function signProfile(sign){
  if(sign.name==='金龍ラーメン')return profiles.kinryu;
  if(/かに道楽/.test(sign.name))return profiles.kani;
  if(sign.category==='bar')return profiles.nightlife;
  if(['cafe','bakery','confectionery','pastry','coffee'].includes(sign.category))return profiles.cafe;
  if(['restaurant','fast_food','deli','food','seafood'].includes(sign.category))return profiles.dining;
  if(['pharmacy','chemist','bank','dentist','clinic','medical_supply','veterinary'].includes(sign.category))return profiles.service;
  return profiles.retail;
}

function paintReviewedLettering(ctx,sign,p,w,h){
  const bold='"Hiragino Sans","Yu Gothic",sans-serif';
  ctx.textBaseline='middle';
  ctx.textAlign='center';
  ctx.fillStyle=p.text;
  if(sign.frontageStyle==='daido-drugstore'){
    ctx.fillStyle='#eac954';ctx.fillRect(5,6,h*.86,h-12);
    ctx.fillStyle='#ae3027';ctx.font=`900 65px ${bold}`;ctx.fillText('薬',h*.48,h*.52);
    ctx.fillStyle=p.text;ctx.font=`900 60px ${bold}`;ctx.fillText(sign.name,w*.48,h*.52,w*.51);
    ctx.fillStyle='#a6382a';ctx.font=`800 46px ${bold}`;ctx.fillText('薬粧店',w*.83,h*.52,w*.29);
  }else if(sign.frontageStyle==='life-entry'){
    ctx.font='900 77px sans-serif';
    ctx.fillText('LIFE',w*.59,h*.54,w*.68);
    ctx.fillStyle='#a69c60';
    for(const [x,y] of [[.11,.38],[.16,.38],[.11,.63],[.16,.63]]){
      ctx.beginPath();ctx.arc(w*x,h*y,h*.12,0,Math.PI*2);ctx.fill();
    }
  }else if(sign.frontageStyle==='life-road'){
    ctx.textAlign='left';ctx.font='600 34px sans-serif';
    ctx.fillText('2F FASHION & LIFE STYLE',12,h*.32,w-24);
    ctx.fillText('1F FRESH FOODS MARKET',12,h*.70,w-24);
  }else if(sign.frontageStyle==='lawson-mitejima'){
    ctx.fillStyle=p.stripeA;
    ctx.fillRect(0,h*.27,w*.59,h*.46);
    ctx.fillRect(w*.82,h*.27,w*.18,h*.46);
    ctx.fillStyle=p.text;ctx.font='900 76px Georgia, serif';
    ctx.fillText('LAWSON',w*.705,h*.52,w*.218);
  }else{
    ctx.font='900 66px sans-serif';
    ctx.fillText('LINKS',w*.59,h*.38,w*.72);
    ctx.font='800 18px sans-serif';
    ctx.fillText('U M E D A',w*.59,h*.81,w*.65);
    for(let i=0;i<3;i++){
      ctx.fillStyle=i===0?'#cb3247':p.text;
      ctx.fillRect(w*.09+i*8,h*.24+i*8,6,h*.44-i*8);
      ctx.fillRect(w*.09+i*8,h*.68,w*.11-i*8,5);
    }
  }
}

function addReviewedFacade(sign,solid,glass){
  const style=sign.frontageStyle;
  if(style==='daido-drugstore'){
    solid('#ab795c',0,4.30,4.47,8.5,.16,.09);
    for(let i=0;i<20;i++)solid('#946c56',0,4.0+i*.225,4.45,.016,.018,.178);
    solid('#754d3c',-1.0,1.32,1.83,2.45,.10,.20);
    for(let row=0;row<21;row++){
      solid('#677075',-1.0,.17+row*.112,1.77,.092,.047,.264);
    }
    glass('#313938',1.02,1.35,1.36,2.50,.065,.242);
    for(const x of [-.08,1.94])solid('#bd8766',x,1.48,.28,2.88,.34,.24);
    solid('#6c594c',1.03,.125,1.60,.13,.31,.22);
    for(const y of [4.79,7.28]){
      for(const x of [-.76,.10])glass('#293330',x,y+.47,.66,.92,.06,.215);
      solid('#a37057',-.20,y-.18,3.97,.24,.40,.23);
      solid('#66756a',-.90,y+.19,2.40,.035,.05,.46);
      for(let i=0;i<13;i++)solid('#8c9582',-2+i*.185,y+.018,.025,.37,.032,.45);
    }
  }else if(style==='links-ribbed'){
    const middle=-sign.wallShift;
    solid('#818487',middle,19.48,90.6,28.5,.23,.13);
    for(let i=-27;i<=27;i++){
      const x=middle+i*1.64;
      solid(i%2===0?'#929698':'#808588',x,18.33,.14,25.9,.19,.28);
      glass('#374548',x+.70,20.60,.61,1.64,.06,.29);
      glass('#4e5a58',x+.70,4.02,1.48,3.0,.10,.31);
      solid('#41474b',x-.08,4.04,.09,3.06,.11,.36);
    }
    solid('#3e4245',0,13.48,10.9,11.4,.15,.38);
    for(const x of [-5.25,-3.42,3.42,5.25])solid('#676e70',x,13.48,.10,11.1,.09,.46);
    solid('#b2b6b6',middle,6.03,90.6,.31,1.15,.54);
    solid('#eee6cc',middle,5.84,90.6,.042,.046,1.10);
    solid('#9b9e9d',middle,27.37,90.6,.115,.18,.26);
  }else if(style==='life-entry'){
    solid('#b8aa90',0,4.63,8.96,8.96,.16,.09);
    solid('#655a4d',0,3.67,8.85,1.32,.17,.18);
    for(const x of [-2.6,-.90]){
      glass('#536460',x,1.57,1.58,2.70,.064,.242);
      solid('#a9a390',x-.83,1.58,.085,2.76,.13,.273);
    }
    solid('#292d2a',1.33,1.56,2.72,2.72,.10,.22);
    for(const x of [.76,1.9]){
      glass('#3c4740',x,1.56,1.04,2.48,.06,.285);
      solid('#bfc0aa',x-.55,1.56,.066,2.55,.101,.32);
    }
    solid('#928773',0,2.99,7.12,.20,.80,.45);
    solid('#5e635b',0,.30,7.05,.18,.14,.22);
  }else{
    // The lettering sits to the right of the long window band in the street view.
    const middle=-sign.wallShift;
    solid('#aaa18f',middle,6.67,30.25,3.87,.18,.12);
    solid('#524d44',middle,3.74,30.25,1.82,.20,.135);
    solid('#675344',middle,1.38,30.25,2.48,.19,.13);
    for(let i=-9;i<=9;i++){
      solid('#928879',middle+i*1.58,6.67,.021,3.84,.021,.236);
    }
    for(let i=-6;i<=6;i++){
      const x=middle+i*1.69;
      glass('#596968',x,2.34,1.60,1.47,.07,.27);
      solid('#8d8b7d',x-.83,2.34,.058,1.55,.105,.29);
      solid('#818377',x,2.86,1.59,.048,.09,.31);
    }
    for(let i=0;i<5;i++)glass('#637470',middle-6.5+i*.87,5.81,.81,1.32,.065,.261);
    solid('#c1c0ad',middle,2.46,28.1,.15,1.26,.78);
    solid('#76796d',middle,2.37,28.1,.14,.08,1.40);
    for(const x of [-13,-6.5,0,6.5,13])solid('#8e9289',middle+x,1.23,.06,2.20,.075,1.40);
  }
}

function addLawsonFront(sign,solid,kit){
  const wallCenter=-sign.wallShift;
  solid('#a96a53',wallCenter,5.32,17.97,10.33,.13,.100);
  for(let row=0;row<99;row++){
    solid('#885744',wallCenter,.21+row*.104,17.95,.012,.017,.169);
  }
  solid('#c7c3b7',0,3.81,14.72,.19,.31,.227);
  solid('#b1ada2',0,.13,14.70,.13,.18,.16);
  for(const [x,width] of [[-5.24,3.13],[-1.10,4.20],[4.21,4.46]]){
    kit('frame','#a6a79e',x,1.58,width,2.73,.25,.31);
    for(let i=-1;i<=1;i++){
      const paneWidth=width/3;
      const paneX=x+i*paneWidth;
      kit('frame','#9faba4',paneX,1.48,paneWidth-.03,2.46,.18,.269);
      kit('glazing',i===1?'#70887a':'#5e746b',paneX,1.48,(paneWidth-.03)*.91,2.30,.055,.218);
    }
    kit('sill','#92988e',x,2.56,width-.08,.052,.235,.281);
    kit('frame','#a1a9a2',x,5.07,width-.20,1.74,.18,.235);
    kit('glazing','#6d7d76',x,5.07,(width-.20)*.91,1.63,.055,.196);
  }
  for(const x of [4.08,4.35]){
    kit('pull','#b9bdad',x,1.13,.074,.29,.140,.30);
  }
  kit('shutter','#a49e90',8.95,1.47,2.62,2.60,.115,.24);
  kit('frame','#9d988b',8.95,1.47,2.70,2.71,.20,.28);
  for(const [x,width,y] of [[8.94,2.60,5.07],[-4.98,3.16,8.45],[-.66,4.00,8.45],[4.39,4.49,8.45],[8.94,2.58,8.45]]){
    kit('frame','#a1a9a2',x,y,width,1.73,.18,.235);
    kit('glazing','#65756e',x,y,width*.91,1.61,.055,.196);
  }
}

const reviewedFacadeStyles=new Set(['daido-drugstore','links-ribbed','life-entry','life-road','lawson-mitejima']);

// OSM names and generated paint; no store photographs or logo artwork.
function fasciaTexture(sign,p,width,height,form) {
  const canvas = document.createElement('canvas');
  canvas.height = 96;
  canvas.width = Math.round(Math.min(640,96*width/height));
  const ctx = canvas.getContext('2d');
  const w=canvas.width,h=canvas.height;
  if(sign.frontageStyle!=='life-road'){
    ctx.fillStyle=p.fascia;ctx.fillRect(0,0,w,h);
  }
  if(reviewedFacadeStyles.has(sign.frontageStyle)){
    paintReviewedLettering(ctx,sign,p,w,h);
  }else{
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
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function createMitejimaStoreSignage({signage, sampleGroundHeight, excludeOsmIds, buildings, excludeSurfaceIds, excludeBuildingIds, excludeStorefrontBuildingIds} = {}) {
  const group = new THREE.Group();
  group.name = `${signage?.region ?? 'unknown'}-store-signage`;
  group.userData = {applied: false, signCount: 0, brandedCount: 0, source: signage?.source?.sha256 ?? null,
     claims: '사진 참고 외관과 상호·건물만 연결한 간판을 구분해. 추정 치수와 현행 영업 상태는 미검증.',
     countsByEvidence: {}, countsByConstruction: {}, unsupportedCount: 0};
  if (signage?.schema !== 'mitejima-store-signage-v1' || !['misenjima', 'namba', 'umeda'].includes(signage.region)
     || !Array.isArray(signage.signs) || typeof sampleGroundHeight !== 'function') return group;
  const cabinets=[],mounts=[],rails=[],details=[],reviewedDetails=[],glazing=[],lit=[],authoredLights=[],transform=new THREE.Object3D();
  const storeParts={frame:[],glazing:[],pull:[],sill:[],awning:[],shutter:[]};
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
    const building=byId?.get(sign.buildingGmlId);
    const authored=Object.hasOwn(reviewedMeshes,sign.frontageStyle)&&reviewedMeshes[sign.frontageStyle];
    if(authored){
      const wall=building?.surfaces?.find(face=>face.kind==='WallSurface'&&face.sourceId===sign.wallId);
      const [[left,low],[right,high]]=authored.bounds;
      const ground=wall&&Math.max(y,Math.min(...wall.rings[0].map(point=>point[1])));
      const middle=(left+right)/2;
      // The buried toe of the threshold has no mounting area above the wall base.
      const bottom=Math.max(.005,low);
      center.set(sign.x+normal.z*middle,ground+(bottom+high)/2,sign.z-normal.x*middle);
      const support=wall&&ground-y<=.36&&supportingWall(building,center,normal,right-left,high-bottom,sign.wallId);
      const points=building?.points;
      const outside=points?.length>=3&&pointInPolygon(sign.x-normal.x*.35,sign.z-normal.z*.35,points)
        &&!pointInPolygon(sign.x+normal.x*.35,sign.z+normal.z*.35,points);
      if(!support||!outside||sign.recordedLevel!=='0'||excludeSurfaceIds?.has(sign.wallId)||sign.placementEvidence!=='photo-front'){
        group.userData.unsupportedCount++;continue;
      }
      const shop=new THREE.Group();
      shop.name=`mitejima-sign-${sign.osmId.replace('/', '-')}`;
      const x=sign.x+normal.x*support.offset,z=sign.z+normal.z*support.offset;
      shop.position.set(x,ground,z);
      shop.rotation.y=Math.atan2(nx,nz);
      shop.userData={osmId:sign.osmId,name:sign.name,buildingGmlId:sign.buildingGmlId,wallId:sign.wallId,
        evidence:sign.placementEvidence,sourceUrl:sign.sourceUrl,recordedLevel:sign.recordedLevel,captureMonth:sign.captureMonth??null,
        frontageStyle:sign.frontageStyle,authoredBlender:true,currentAppearanceVerified:false,
        storefrontSpan:{x:x+normal.z*middle,z:z-normal.x*middle,nx:normal.x,nz:normal.z,width:right-left}};
      for(const [name,color,finish,positions,indices] of authored.parts){
        const geometry=new THREE.BufferGeometry();
        geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
        geometry.setIndex(indices);geometry.computeVertexNormals();
        const fill={light:[.26,.68],sign:[.23,.26],metal:[.19,.035],glass:[.16,.045],letters:[.08,.05],stone:[.09,.02]}[finish];
        const material=new THREE.MeshStandardMaterial({color,metalness:finish==='metal'?.19:0,
          roughness:finish==='glass'?.34:finish==='stone'?.83:.60,
          emissive:fill?color:0,emissiveIntensity:0});
        if(fill)authoredLights.push({material,day:fill[0],night:fill[1]});
        const part=new THREE.Mesh(geometry,material);
        part.name=name;shop.add(part);
      }
      group.add(shop);
      group.userData.countsByEvidence['photo-front']=(group.userData.countsByEvidence['photo-front']??0)+1;
      continue;
    }
    const [fascia,stripeA,stripeB,text,brightness]=signProfile(sign);
    const p=sign.palette??{fascia,stripeA,stripeB,text};
    const reviewedFacade=reviewedFacadeStyles.has(sign.frontageStyle);
    const wallLettering=sign.frontageStyle==='life-road';
    const blade=!sign.wallId&&isNamba&&sign.frontageMeters>=1.65&&sign.name.length<=13&&['cafe','bakery','hairdresser','clothes','gift','barber','beauty'].includes(sign.category);
    const neon=!sign.wallId&&isNamba&&['bar','pub','nightclub','karaoke','restaurant','fast_food'].includes(sign.category);
    const form=blade?'blade':neon?'neon':'lightbox';
    const width=blade?.88:sign.signWidth??Math.max(1.12,Math.min(6.4,sign.frontageMeters-.42));
    const height=sign.signHeight??(blade?1.44:Math.min(isNamba?1.14:1.06,width*.31+.23));
    const depth=blade?.21:neon?.28:sign.category==='bar'?.28:.21;
    let panelY=y+(sign.mountHeight??(blade?3.75:3)),x=sign.x,z=sign.z,wallId=sign.wallId;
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
      ? new THREE.MeshBasicMaterial({map:fasciaTexture(sign,p,width,height,isNamba?form:null),alphaTest:wallLettering?.45:0})
      : new THREE.MeshBasicMaterial({color:p.fascia});
    material.userData.nightDriven=true;
    const mesh = new THREE.Mesh(plane,material);
    mesh.name = `mitejima-sign-${sign.osmId.replace('/', '-')}`;
    const wallYaw=Math.atan2(nx,nz),yaw=wallYaw+(blade?Math.PI*.30:0);
    const clearance=sign.frontageStyle?.27:.07;
    const offset=blade?.55:clearance+depth/2;
    const faceOffset=wallLettering?.246:blade?offset:clearance+depth+.008;
    mesh.position.set(x+normal.x*faceOffset,panelY,z+normal.z*faceOffset);
    mesh.rotation.y=yaw;
    mesh.userData = {osmId: sign.osmId, buildingGmlId: sign.buildingGmlId, name: sign.name, brand: sign.brand ?? null,
       evidence: sign.placementEvidence??'osm-building',wallId,sourceUrl:sign.sourceUrl??null,
       recordedLevel:sign.recordedLevel??null,captureMonth:sign.captureMonth??null,frontageStyle:sign.frontageStyle,currentAppearanceVerified:false};
    if(isNamba)mesh.userData.form=form;
    group.add(mesh);
    const cabinetX=x+normal.x*offset,cabinetZ=z+normal.z*offset;
    if(!wallLettering)instance(cabinets,cabinetX,panelY,cabinetZ,yaw,width,height,depth,new THREE.Color(p.stripeA).multiplyScalar(.58));
    if(isNamba&&!reviewedFacade){
      if(blade)instance(mounts,x+normal.x*.29,panelY+.42,z+normal.z*.29,wallYaw,.17,.37,.59,new THREE.Color('#6b7479'));
      const glow=new THREE.Color(neon?p.stripeB:p.fascia).lerp(new THREE.Color(neon?'#f979b3':'#fff3db'),neon?.43:.52);
      const railDepth=depth/2+(blade?0:.009);
      for(const row of neon?[-1,1]:[1]){
        instance(rails,cabinetX+Math.sin(yaw)*railDepth,panelY+row*height*.455,cabinetZ+Math.cos(yaw)*railDepth,
          yaw,width*.91,neon?.029:.021,.027,glow);
      }
    }
    if(building&&reviewedFacade){
      const supportedPart=batch=>(color,u,v,w,h,d,projection)=>{
        center.set(x+normal.z*u,y+v,z-normal.x*u);
        if(supportingWall(building,center,normal,w,h,wallId)){
          instance(batch,center.x+normal.x*projection,center.y,center.z+normal.z*projection,
            wallYaw,w,h,d,new THREE.Color(color));
        }
      };
      if(sign.frontageStyle==='lawson-mitejima'){
        addLawsonFront(sign,supportedPart(reviewedDetails),(key,...dims)=>supportedPart(storeParts[key])(...dims));
      }else{
        addReviewedFacade(sign,supportedPart(reviewedDetails),supportedPart(glazing));
      }
    }else if(building&&sign.placementEvidence==='osm-building'&&!largeFormatCategories.has(sign.category)&&
      !excludeStorefrontBuildingIds?.has(sign.buildingGmlId)){
      const face=building.surfaces.find(s=>s.sourceId===wallId);
      const wallBase=Math.min(...face.rings[0].map(p=>p[1]));
      const ground=Math.max(y,wallBase);
      const frontHeight=Math.min(2.76,panelY-ground-height/2-.27);
      const frontWidth=Math.min(sign.frontageMeters-.37,(sign.signWidth??width)+.30,5.9);
      center.set(x,ground+.09+frontHeight/2,z);
      if(ground-y<=.36&&frontHeight>=1.72&&frontWidth>=1.0&&supportingWall(building,center,normal,frontWidth,frontHeight+.15,wallId)){
        const style=storefrontConstruction(sign.category);
        buildShopFront((key,color,u,v,w,h,d,projection)=>instance(storeParts[key],
          x+normal.z*u+normal.x*projection,ground+v,z-normal.x*u+normal.z*projection,
          wallYaw,w,h,d,new THREE.Color(color)),style,frontWidth,frontHeight,p.stripeA);
        mesh.userData.storefrontConstruction=style;
        mesh.userData.storefrontSpan={x,z,nx:normal.x,nz:normal.z,width:frontWidth};
        group.userData.countsByConstruction[style]=(group.userData.countsByConstruction[style]??0)+1;
      }
    }else if(building&&!blade&&sign.frontageStyle){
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
          if(shutter)part(storeParts.shutter,panel,u,doorHeight*.5+.13,bay-.17,doorHeight-.09,.085,.274);
          else part(glazing,panel,u,doorHeight*.5+.13,bay-.17,doorHeight-.09,.05,.26);
          if(!shutter)part(details,trim,u,doorHeight*.76+.13,bay-.07,.052,.086,.325);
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
  const reviewedSkin=buildBatch('osm-reviewed-exterior',reviewedDetails,unit,
    new THREE.MeshStandardMaterial({roughness:.72,emissive:'#a4a4a0',emissiveIntensity:.085}));
  const glass=glazing.length?buildBatch('osm-shop-glazing',glazing,unit,
    new THREE.MeshStandardMaterial({roughness:.36,emissive:'#a89570',emissiveIntensity:.08})):null;
  const trim=new THREE.MeshStandardMaterial({roughness:.50,metalness:.22});
  const finishes=new THREE.MeshStandardMaterial({roughness:.67,emissive:'#9b978c',emissiveIntensity:.045});
  for(const [key,name,material] of [['frame','shopFrame',trim],['pull','shopPull',trim],
    ['sill','counterEdge',finishes],['awning','shopAwning',finishes],['shutter','shopShutter',trim]]){
    buildBatch(`blender-shop-${key}`,storeParts[key],blenderKitGeometry(name),material);
  }
  const storefrontGlass=buildBatch('blender-shop-glazing',storeParts.glazing,unit,
    new THREE.MeshStandardMaterial({roughness:.22,map:storeParts.glazing.length?stockGlassTexture():null,
      emissive:'#acbdaa',emissiveIntensity:.045}));
  if(lightRails)lightRails.material.userData.nightDriven=true;
  group.userData.setNight=night=>{
    for(const {material,color,brightness} of lit)material.color.copy(color).multiplyScalar(night?brightness:1);
    for(const {material,day,night:afterDark} of authoredLights)material.emissiveIntensity=night?afterDark:day;
    if(lightRails)lightRails.material.color.setScalar(night?1.48:.29);
    if(glass)glass.material.emissiveIntensity=night?.28:.08;
    if(storefrontGlass)storefrontGlass.material.emissiveIntensity=night?.18:.045;
    finishes.emissiveIntensity=night?.009:.045;
    if(reviewedSkin)reviewedSkin.material.emissiveIntensity=night?.016:.085;
  };
  group.userData.setNight(false);
  group.userData.signCount = Object.values(group.userData.countsByEvidence).reduce((a,b)=>a+b,0);
  group.userData.applied = group.userData.signCount > 0;
  group.userData.brandedCount = branded;
  return group;
}
