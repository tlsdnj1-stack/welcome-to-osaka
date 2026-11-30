import * as THREE from './assets/vendor/three/build/three.module.js';
import {surfaceGeometry} from './namba-map-surfaces.mjs';
import {createWallSkin} from './namba-wall-skins.mjs';
import * as blender from './assets/namba-map/blender-street-details.mjs';

const pantheon='bldg_4c92307d-58dc-425f-80c3-8e0a454ff62c';
const silky='bldg_85a89917-6024-4fe4-a855-6584704b339b';
const pantheonWalls=[1,2,3].map(i=>`${pantheon}:lod1Solid:polygon:${i}`);

export const photoBuildingFronts=[
 {id:'nippo-silky',buildingId:silky,front:{x:108.15,z:-201.4291,nx:.029089408,nz:-.999576807,len:13.8},
  observedOnly:true,observedSurfaceIds:['poly-f5b1ce41-534b-4af6-a1d0-f8c6b65774a2','poly-7871f9a5-fb98-46ee-ac58-c4d8aff1af64'],
  address:'大阪市中央区東心斎橋2-7-22',source:'https://www.nippo-bldg.jp/building/detail/494/',captureDate:null,
  currentAppearanceVerified:false,notice:'건물주 사진에 보이는 붉은 입구와 곡면 루버를 북벽의 보이는 서쪽 구간에 적용했다. 원본 인접 동이 북벽 중앙을 가려 입구의 정확한 위치·치수 및 촬영일은 미확인이다.'},
 {id:'pantheon-shinsaibashi',buildingId:pantheon,front:{x:98.9632,z:-232.13015,nx:-.7443292737,nz:.6678128242,len:3.00718},
  observedOnly:true,observedSurfaceIds:pantheonWalls,frontSurfaceIds:[pantheonWalls[1]],frontOpenings:[[-.85,.035,.85,2.77]],
  address:'大阪市中央区東心斎橋2-8-16',source:'https://olive-spa.com/shop/pantheon-shinsaibashi/',captureDate:'2024-03-19',
  currentAppearanceVerified:false,replacedOsmSignId:'node/11379662010',
  notice:'운영사 사진의 서쪽과 남서쪽 모서리 1층, 남면 간판 귀퉁이와 흰 타일을 참고. 사진 바깥의 벽·층·현재 입점은 미확인.'},
];

const detailMeshes=new Map();
function addMesh(group,asset,name,material,at,scale){
 if(!detailMeshes.has(asset)){
  const [positions,indices]=blender[asset],g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setIndex(indices);g.computeVertexNormals();
  detailMeshes.set(asset,g);
 }
 const mesh=new THREE.Mesh(detailMeshes.get(asset).clone(),material);
 mesh.name=name;mesh.position.set(...at);mesh.scale.set(...scale);mesh.castShadow=mesh.receiveShadow=true;group.add(mesh);
 return mesh;
}

function wallFrame(parent,building,sourceId,ground){
 const wall=building.surfaces.find(surface=>surface.sourceId===sourceId);
 if(!wall)return null;
 const geometry=surfaceGeometry(wall.rings);if(!geometry)return null;
 const normal=new THREE.Vector3().fromBufferAttribute(geometry.attributes.normal,0).setY(0).normalize();
 geometry.dispose();
 const tangent=new THREE.Vector3(normal.z,0,-normal.x);
 const points=wall.rings[0].map(p=>new THREE.Vector3(...p));
 const offsets=points.map(p=>p.dot(tangent)),left=Math.min(...offsets),right=Math.max(...offsets);
 const center=tangent.multiplyScalar((left+right)/2).addScaledVector(normal,points[0].dot(normal)+.07).setY(ground);
 const frame=new THREE.Group();
 frame.position.copy(parent.worldToLocal(center));frame.rotation.y=Math.atan2(normal.x,normal.z)-parent.rotation.y;
 frame.name=sourceId;parent.add(frame);
 return {frame,width:right-left};
}

const paint=(color,roughness=.72,metalness=.10)=>new THREE.MeshStandardMaterial({color,roughness,metalness});
export function addNippoSilky(g,{box,label,lit,roof,surfaceMaterials}){
 const concrete=createWallSkin('stone','#b8b7ad',surfaceMaterials),red=paint('#a7212d',.45,.32),
  cleat=paint('#741b22',.62,.28),louvers=paint('#292929',.55,.46),silver=paint('#b3b3a7',.45,.53),
  recess=paint('#343635',.86),glass=paint('#344047',.28,.57),board=lit('#262c36',.035,.19);
 const towerX=.98,entryX=3.55,top=Math.min(roof-.18,24.6);
 box(g,'silky-stone-shoulder-west',5.12,top,.16,4.45,top/2,.056,concrete);
 box(g,'silky-stone-shoulder-east',6.55,top,.16,-4.54,top/2,.056,concrete);
 for(const x of [-6.75,-5.08,-3.43,2.76,4.45,6.12]){
  box(g,'silky-vertical-stone-joint',.035,top-1,.022,x,top/2,.147,silver);
 }
 const first=5.45,sections=6,pitch=(top-first)/sections;
 box(g,'silky-louver-recess-backing',4.47,top-first+.52,.13,towerX,(top+first-.52)/2,.105,recess);
 addMesh(g,'silkyCollar','silky-rounded-louver-base',silver,[towerX,first-.10,.15],[4.47,.31,2.30]);
 for(let i=0;i<sections;i++){
  const y=first+i*pitch;
  addMesh(g,'silkyLouvers','silky-curved-louver',louvers,[towerX,y+pitch*.47,.15],[4.46,pitch*.87,2.34]);
  addMesh(g,'silkyCollar','silky-silver-collar',silver,[towerX,y+pitch*.92,.15],[4.50,pitch*.15,2.38]);
 }
 addMesh(g,'silkyCollar','silky-crown-coping',silver,[towerX,top-.03,.15],[4.54,.26,2.48]);
 box(g,'silky-red-base',6.70,5.62,.28,-.68,2.81,.30,red);
 for(const y of [1.05,2.68,4.28,5.38])box(g,'silky-red-panel-fold',6.68,.034,.032,-.68,y,.462,cleat);
 for(const x of [-3.01,-1.50,.11,1.69])box(g,'silky-red-panel-seam',.032,5.54,.027,x,2.81,.463,cleat);
 box(g,'silky-dark-entry-depth',2.36,4.90,.13,entryX,2.49,.14,recess);
 for(const x of [entryX-1.15,entryX+1.15])box(g,'silky-red-entry-portal',.24,4.84,.85,x,2.50,.44,red);
 box(g,'silky-entry-header',2.55,.29,.78,entryX,4.91,.47,red);
 box(g,'silky-entry-glass',1.88,2.90,.075,entryX,1.71,.28,glass);
 for(const x of [entryX-.66,entryX,entryX+.66])box(g,'silky-entry-mullion',.055,2.92,.07,x,1.73,.33,silver);
 for(const [y,z,d] of [[.072,.54,.92],[.148,.45,.73],[.225,.37,.57]])box(g,'silky-stone-step',2.20,y,d,entryX,y/2,z,concrete);
 box(g,'silky-vertical-directory',.78,4.62,.21,entryX-.06,4.96,.84,board);
 box(g,'silky-directory-crown',.77,.33,.03,entryX-.06,7.09,.958,paint('#274d72'));
 label(g,'silky-nippo-wordmark','NIPPO',[entryX-.06,7.09,.980],{width:.67,height:.22,size:.15,landmarkSign:true});
 label(g,'silky-building-wordmark','日宝シルキータワー',[entryX-.06,4.88,.959],{vertical:true,width:.54,height:3.53,size:.34,landmarkSign:true});
}

export function addPantheon(g,{building,ground,box,label,lit,surfaceMaterials}){
 const tile=createWallSkin('tile','#e3dfd2',surfaceMaterials),sill=paint('#65645e',.9),frame=paint('#1e2525',.42,.53),
  pane=paint('#273134',.24,.40),fascia=lit('#211f30',.012,.062),green=lit('#78c746',.12,.70),brass=lit('#e4b66b',.05,.7);
 tile.map=null;tile.emissive.set('#c8beaa');tile.emissiveIntensity=.08;
 const faceWidths=[wallFrame(g,building,pantheonWalls[0],ground),{frame:g,width:g.userData.front.len},wallFrame(g,building,pantheonWalls[2],ground)];
 for(const [i,{frame:face,width:w}] of faceWidths.entries()){
  box(face,'pantheon-fascia',w,1.31,.24,0,3.53,.178,fascia);
  if(i===1){
   for(const x of [-1.19,1.19])box(face,'pantheon-tiled-door-return',.62,2.86,.31,x,1.45,.15,tile);
   box(face,'pantheon-canopy-soffit',w,.14,.49,0,2.87,.23,tile);
   box(face,'pantheon-door-threshold',1.83,.13,.48,0,.07,.19,sill);
   box(face,'pantheon-recessed-corner-door',1.47,2.34,.09,0,1.33,-.15,pane);
   for(const x of [-.77,.77])box(face,'pantheon-door-jamb',.09,2.47,.13,x,1.37,-.10,frame);
   box(face,'pantheon-door-transom',1.63,.10,.15,0,2.57,-.10,frame);
   box(face,'pantheon-brass-door-handle',.046,.53,.08,.51,1.33,-.054,brass);
   for(const x of [-.59,.59])box(face,'pantheon-soffit-light',.09,.028,.09,x,2.785,.33,brass);
   addMesh(face,'pantheonRing','pantheon-corner-sign-ring',green,[0,3.56,.35],[1.08,1.08,.11]);
   label(face,'pantheon-corner-olive','olive',[0,3.72,.411],{width:.82,height:.26,size:.25,color:'#8ada57',landmarkSign:true,serif:true});
   label(face,'pantheon-corner-spa','SPA',[0,3.39,.411],{width:.63,height:.25,size:.24,color:'#8ada57',landmarkSign:true,serif:true});
  }else{
   box(face,'pantheon-tile-foot',w,.31,.13,0,.16,.16,sill);
   box(face,'pantheon-white-small-tile',w,2.61,.10,0,1.59,.08,tile);
   const windows=i===0?[[-w*.24,w*.38],[w*.35,w*.18]]:[[w*.18,w*.50]];
   for(const [x,width] of windows){
    box(face,'pantheon-black-display-frame',width,2.40,.13,x,1.44,.18,frame);
    box(face,'pantheon-display-glass',width-.16,2.24,.03,x,1.44,.255,pane);
    for(let j=1;j<Math.ceil(width);j++)box(face,'pantheon-metal-mullion',.044,2.24,.05,x-width/2+j*width/Math.ceil(width),1.44,.278,frame);
    box(face,'pantheon-display-transom',width-.12,.064,.045,x,2.16,.279,frame);
   }
   label(face,i===0?'pantheon-west-wordmark':'pantheon-south-wordmark','OLIVE SPA PANTHEON',[0,3.65,.307],{width:w*.88,height:.53,size:i===0?.54:.4,maxDistance:70,landmarkSign:true,serif:true});
   if(i===0)label(face,'pantheon-west-subtitle','Aroma & Asian Healing',[0,3.22,.308],{width:w*.65,height:.28,size:.23,serif:true});
  }
  box(face,'pantheon-white-upper-tile',w,3.2,.08,0,5.78,.055,tile);
  if(i===1){
   box(face,'pantheon-violet-upper-sign',2.43,.84,.15,0,5.10,.19,lit('#39325d',.04,.14));
   label(face,'pantheon-upper-wordmark','PANTHEON',[0,5.11,.28],{width:2.23,height:.39,size:.33,serif:true,landmarkSign:true});
  }
  if(i!==1){
   const width=w*.76;
   box(face,'pantheon-long-upper-window-frame',width,1.48,.10,0,5.57,.112,frame);
   box(face,'pantheon-long-upper-window',width-.13,1.36,.02,0,5.56,.169,pane);
   for(const x of [-width/4,0,width/4])box(face,'pantheon-upper-window-seam',.045,1.36,.06,x,5.56,.177,frame);
  }
 }
}

export function addCrossHotelMidosuji(g,{building,ground,box,label,lit}){
 const wings=building.gmlId.startsWith('bldg_f7b7d534');
 const id=wings?'poly-03e000a1-1908-4ed2-861d-15f487108b7d':'bldg_d2d3b308-6155-4ce2-ba9f-588e8c873fb1:lod1Solid:polygon:3';
 const {frame,width}=wallFrame(g,building,id,ground);
 const brick=paint('#985e46',.88),seam=paint('#a77b63',.88),dark=paint('#292927',.44,.32),
  pane=lit('#376071',.025,.20),opal=lit('#fff0db',.28,1.20),red=paint('#9c2b35',.49);
 box(frame,'cross-midosuji-brick-skin',width-.08,7.68,.105,0,3.87,.137,brick);
 for(let y=3.64;y<7.69;y+=.19)box(frame,'cross-midosuji-brick-joints',width-.14,.013,.01,0,y,.222,seam);
 const portalX=wings?width*.08:width*.18,portalW=wings?width*.84:width*.59;
 box(frame,'cross-midosuji-glazing-frame',portalW,3.36,.19,portalX,1.76,.18,dark);
 box(frame,'cross-midosuji-glazing',portalW-.15,3.15,.05,portalX,1.76,.30,pane);
 for(const x of [-.5,-.25,0,.25,.5])box(frame,'cross-midosuji-glazing-stile',.072,3.22,.075,portalX+x*portalW,1.78,.354,dark);
 const badgeX=wings?width*.15:-width*.36;
 box(frame,'cross-midosuji-x-sign-case',1.52,1.54,.25,badgeX,5.54,.333,red);
 addMesh(frame,'crossHotelX','cross-hotel-raised-x',opal,[badgeX,5.54,.49],[1.18,1.19,.11]);
 label(frame,wings?'cross-midosuji-hotel-right':'cross-midosuji-hotel','CROSS HOTEL',[badgeX,4.53,.235],{width:2.5,height:.31,size:.25,color:'#fff2dc',landmarkSign:true});
 if(!wings){
  // The official front photo shows a diagonal flight above the glazing. The street-side support depth is estimated.
  const run=7.25,rise=3.08,x=2.64,y=.76,z=1.42,rail=paint('#c1b7a5',.58,.38),smoke=paint('#293e56',.37,.46);
  addMesh(frame,'crossHotelStair','cross-midosuji-stair-flight',rail,[x,y,z],[run,rise,1.24]).rotation.y=Math.PI;
  const angle=-Math.atan2(rise,run),length=Math.hypot(run,rise);
  for(const side of [-1,1]){
   box(frame,'cross-midosuji-diagonal-balustrade',length,.67,.055,x,y+rise/2+.49,z+side*.62,smoke).rotation.z=angle;
   box(frame,'cross-midosuji-handrail',length,.065,.083,x,y+rise/2+.89,z+side*.62,rail).rotation.z=angle;
  }
  box(frame,'cross-midosuji-stair-landing',1.57,.24,1.33,x-run/2-.73,y+rise-.1,z,rail);
  box(frame,'cross-midosuji-stair-support',.21,3.40,.23,x-run/2-.60,1.69,z+.37,dark);
  box(frame,'cross-midosuji-stair-canopy',portalW,.19,1.88,portalX,5.42,1.07,dark);
 }
}

export function addMakotoyaDetails(g,{box,label,lit,width}){
 const walnut=paint('#9f6939',.67),black=paint('#211f21',.60),cream=lit('#fff0cf',.12,.70),red=lit('#ad2426',.025,.48);
 addMesh(g,'makotoyaBlackSign','makotoya-upper-black-sign',black,[.25,5.02,.304],[width-.44,.70,.32]);
 addMesh(g,'makotoyaTransom','makotoya-angled-entry-transom',walnut,[.57,2.80,.425],[1.83,.40,.17]);
 box(g,'makotoya-warm-transom-wash',1.58,.052,.069,.57,2.626,.483,cream);
 box(g,'makotoya-upper-sign-seal',.28,.31,.042,-(width-.44)*.37,5.02,.486,red);
 label(g,'makotoya-upper-wordmark','RAMEN MAKOTOYA',[.48,5.03,.482],{width:width*.74,height:.46,size:.36,landmarkSign:true});
 label(g,'makotoya-transom-lettering','ラーメン まこと屋',[.58,2.81,.517],{width:1.65,height:.27,size:.18,color:'#291d18',landmarkSign:true});
}
