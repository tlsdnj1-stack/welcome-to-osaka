import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {Water} from 'three/addons/objects/Water.js';
import {Sky} from 'three/addons/objects/Sky.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {surfaceGeometry,createTerrainSampler} from './namba-map-surfaces.mjs';
import {createWalkableHeight,createRiverbankHeight,roadRibbonGeometry} from './namba-walkable-ground.mjs';
import {bridgeApproachHeight,drapeBridgeGeometry} from './namba-bridge-access.mjs';
import {createMapSky,readMapNight,writeMapNight} from './namba-night-sky.mjs';
import {applyBlenderRoadFinish,blenderKitGeometry,createRiverRippleTexture} from './assets/namba-map/street-furniture/blender-kit.mjs';
import {buildingProfile,applyCityFacade,createFacadeMaterials,createRiverwalkDetails,createGenericLivedInDetails,walkwayGeometry} from './namba-city-skin.mjs';
import {clipArcadeWall} from './namba-arcade-openings.mjs';
import {createExplorationMode} from './namba-exploration-mode.mjs';
import {createRoundAvatar} from './namba-neutral-avatar.mjs';
import {createExplorerCollisionObjects} from './namba-exploration-camera.mjs';
import {createStreetLife,createPointLightBudget,createShadowRefresh,createReflectionThrottle} from './namba-street-life.mjs';
import {createDiverScene,BUBBLE_TEXT} from './namba-diver.mjs';
import {createRiverCruise} from './namba-river-cruise.mjs';
import {createPublicFrontages,mountNambaSignLettering} from './namba-public-frontages.mjs';
import {createDistrictFacades,attachFacadeSkins} from './namba-district-facades.mjs';
import {createRecognizablePlaces} from './namba-recognizable-places.mjs';
import {HOTEL_BUILDING_ID} from './namba-dotonbori-hotel.mjs';
import {createMapMusic} from './namba-map-audio.mjs';
import {createGlico100m,createGlico100mFacilities} from './namba-glico-100m.mjs';
import {sourceFronts,authoredInferredFronts,sourceFrontSurfaceGeometry} from './namba-glico-100m-specific.mjs';
import {loadGlicoAdArt} from './namba-glico-100m-specific.mjs';
import {collectSourceFacadeObstacles} from './namba-facade-collisions.mjs';
import {createLiveUpdate} from './namba-live-update.mjs';
import {indexStaticSceneAsync,opaqueRayBlocked} from './namba-instance-raycast.mjs';
import {projectedSignMatrix} from './namba-dom-signs.mjs';
import {createFacadeUpgrade} from './namba-global-facade.mjs';
import {createRoofTextures} from './assets/namba-map/roof-textures/index.mjs';
import {SignDisplay} from './namba-sign-display.mjs';

import {createDistrictPlaces} from './namba-district-places.mjs';
import {createLabelCandidates} from './namba-label-candidates.mjs';
import {createUmedaSkyAppearance} from './namba-umeda-sky-appearance.mjs';
import {createBlenderFacades} from './osaka-blender-facade.mjs';
async function readData(path){const version=window.__nambaRelease?.files.find(f=>f.path===path)?.sha256;const response=await fetch(version?path+'?v='+version:path);if(!response.ok)throw new Error('공개 자료 로딩 실패: '+path);return response.json();}
const baseData=await readData('assets/namba-map/map-data.json');
// 우메다·미테지마는 독립 장면이야. 난바에 다른 구역을 붙이거나 좌표를 압축하지 않아.
const districtTileResult={tiles:[],districts:[],errors:[]};
const data=baseData;
// 검증된 명시 발행판에서만 새 자산을 켜고, 로드 실패 때 기존 조작 가능한 모델을 유지해.
if(window.__nambaRelease?.files.filter(f=>f.path.startsWith('assets/namba-map/characters/v7/')&&f.path.endsWith('.glb')).length===12){const {loadAuthoredCharacters}=await import('./namba-authored-character.mjs');await loadAuthoredCharacters().catch(error=>console.warn('새 캐릭터 대신 기존 캐릭터를 표시합니다',error));}
const glico100Plan=await readData('assets/namba-map/glico-100m/exteriors.json').catch(error=>{console.warn('100m 외관 대신 기존 외관을 표시합니다',error);return null;});
const glico100Ids=new Set(glico100Plan?.buildings.map(b=>b.gmlId)??[]);
const dedicatedExteriorIds=new Set([HOTEL_BUILDING_ID,...(glico100Plan?[...glico100Ids,...sourceFronts.filter(r=>r.fullEnvelope||r.observedOnly).map(r=>r.buildingId),...authoredInferredFronts.filter(r=>r.fullEnvelope).map(r=>r.buildingId)]:[])]);
const protectedFacadeFinishIds=new Set([HOTEL_BUILDING_ID,...glico100Ids,...sourceFronts.filter(r=>!r.observedOnly).map(r=>r.buildingId),...authoredInferredFronts.map(r=>r.buildingId)]);
const protectedPhotoWalls=new Set(glico100Plan?sourceFronts.filter(r=>r.observedOnly).flatMap(r=>r.observedSurfaceIds):[]);
const arcadeDefinitions=await readData('assets/namba-map/public-release/arcades.json');
const walkwayResponse=await fetch('assets/namba-map/riverwalk-surfaces.json');if(!walkwayResponse.ok)throw new Error('강변 노면 자료를 읽지 못했습니다');const walkwayData=await walkwayResponse.json();
const scene=new THREE.Scene();
const facadeLedger=await readData('assets/namba-map/global-facade-runtime.json');
console.time('boot:facade');
const facadeUpgrade=createFacadeUpgrade(data,facadeLedger,{excludedBuildingIds:dedicatedExteriorIds});
console.timeEnd('boot:facade');
scene.add(facadeUpgrade.group);
const roofTextures=createRoofTextures(data,{atlasBase:'assets/namba-map/roof-textures'});scene.add(roofTextures.group);
scene.background=new THREE.Color('#788390');
scene.fog=new THREE.FogExp2('#788390',.00175);
const camera=new THREE.PerspectiveCamera(47,innerWidth/innerHeight,.15,3500);
const signDisplay=new SignDisplay({signDefinitions:facadeUpgrade.signDefinitions,camera,container:document.getElementById('labels'),maxVisible:60,maxDistance:70,
 isOccluded(sign,eye,distance){
  if(!window.__rayidxDone)return true;
  letterRay.ray.origin.fromArray(eye);letterRay.ray.direction.fromArray(sign.point).sub(letterRay.ray.origin).normalize();
  letterRay.far=Math.max(0,distance-.08);
  return opaqueRayBlocked(scene.children,letterRay);
 }});
const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.setSize(innerWidth,innerHeight,false);
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
renderer.info.autoReset=false;
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;
renderer.outputColorSpace=THREE.SRGBColorSpace;
document.body.prepend(renderer.domElement);
const controls=new OrbitControls(camera,renderer.domElement);
controls.enableDamping=true;controls.dampingFactor=.08;controls.minDistance=7;controls.maxDistance=900;
controls.maxPolarAngle=Math.PI*.74;controls.maxTargetRadius=550;controls.minTargetRadius=0;
controls.target.set(55,10,0);
const sky=new Sky(),mapSky=createMapSky(scene,renderer,sky,new THREE.Vector3(50,0,0)),{sun,nightSky}=mapSky;
sun.castShadow=true;
sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-230,right:260,top:210,bottom:-210,near:1,far:600});
sun.shadow.normalBias=.04;sun.shadow.bias=-.00018;
const pmrem=new THREE.PMREMGenerator(renderer);scene.environment=pmrem.fromScene(sky,.04,1,9000).texture;pmrem.dispose();
const composer=new EffectComposer(renderer);composer.addPass(new RenderPass(scene,camera));
const bloom=new UnrealBloomPass(new THREE.Vector2(innerWidth,innerHeight),.22,.35,1.4);composer.addPass(bloom);composer.addPass(new OutputPass());

const loader=new THREE.TextureLoader();
async function texture(path,color=false){
 const t=await loader.loadAsync('assets/namba-map/'+path);
 if(color)t.colorSpace=THREE.SRGBColorSpace;
 t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());return t;
}
const materialNames=['concrete_wall_003','pavement_01','aerial_asphalt_01','oak_wood_planks','rectangular_facade_tiles','plastered_wall','concrete_tile_facade'];
const materials=Object.fromEntries(await Promise.all(materialNames.map(async name=>{
 const [map,normalMap,roughnessMap]=await Promise.all(['color','normal','roughness'].map(s=>texture(`materials/${name}-${s}.jpg`,s==='color')));
 return [name,{map,normalMap,roughnessMap}];
})));
const waterNormal=createRiverRippleTexture();
const allMaterials=[];
function mat(options){const m=new THREE.MeshStandardMaterial(options);allMaterials.push(m);return m;}
const concrete=materials.concrete_wall_003;
const cityNight={value:0};facadeUpgrade.night=cityNight;
const walls=createFacadeMaterials(materials,cityNight);allMaterials.push(...walls);
const roofMat=mat({color:'#7e8986',normalMap:materials.plastered_wall.normalMap,roughnessMap:materials.plastered_wall.roughnessMap,roughness:.94,normalScale:new THREE.Vector2(.05,.05)});
const curbMat=mat({...concrete,color:'#aaa493',roughness:.87});
const metal=mat({color:'#777e7b',metalness:.8,roughness:.34});
const darkMetal=mat({color:'#343b3d',metalness:.65,roughness:.46});
const pavementMat=mat({...materials.pavement_01,color:'#aaa494',roughness:.68,normalScale:new THREE.Vector2(.35,.35),envMapIntensity:.4});
const roadMat=applyBlenderRoadFinish(mat({...materials.aerial_asphalt_01,color:'#92958f',roughness:.72,normalScale:new THREE.Vector2(.28,.28),envMapIntensity:.35}));
const groundMat=mat({...materials.aerial_asphalt_01,color:'#8b8c86',roughness:.83,normalScale:new THREE.Vector2(.3,.3)});

const groups={walls:walls.map(()=>[]),roofs:[],curbs:[],pavement:[],roads:[]};
const batches={rails:[]};
const tmp=new THREE.Object3D();
function matrix(x,y,z,w,h,d,yaw=0){tmp.position.set(x,y,z);tmp.rotation.set(0,yaw,0);tmp.scale.set(w,h,d);tmp.updateMatrix();return tmp.matrix.clone();}
function shape(points){return new THREE.Shape(points.slice(0,-1).map(p=>new THREE.Vector2(p[0],-p[1])));}
function physicalUV(g,scale=3){
 const p=g.attributes.position,n=g.attributes.normal;
 if(!g.attributes.uv)g.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(p.count*2),2));
 const uv=g.attributes.uv;
 for(let i=0;i<p.count;i++)uv.setXY(i,(Math.abs(n.getX(i))>.6?p.getZ(i):p.getX(i))/scale,(Math.abs(n.getY(i))>.6?p.getZ(i):p.getY(i))/scale);
 uv.needsUpdate=true;return g;
}
function solid(points,height,y=0){const g=new THREE.ExtrudeGeometry(shape(points),{depth:height,bevelEnabled:false,curveSegments:1,steps:1});g.rotateX(-Math.PI/2);g.translate(0,y,0);return physicalUV(g);}
function flat(points,y,scale=3){const g=new THREE.ShapeGeometry(shape(points));g.rotateX(-Math.PI/2);g.translate(0,y,0);return physicalUV(g,scale);}
function cubeGeo(w,h,d,x,y,z,yaw=0){const g=new THREE.BoxGeometry(w,h,d);g.applyMatrix4(matrix(x,y,z,1,1,1,yaw));return physicalUV(g);}
function mesh(g,m,parent=scene,shadow=true){const obj=new THREE.Mesh(g,m);obj.castShadow=shadow;obj.receiveShadow=true;parent.add(obj);return obj;}

function box(w,h,d,m,x,y,z,parent=scene,yaw=0,shadow=true){return mesh(cubeGeo(w,h,d,x,y,z,yaw),m,parent,shadow);}
function tube(points,r,m,parent=scene,segments=32){return mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p))),segments,r,7,false),m,parent,false);}

// 공식 DEM을 사용하고 수면 구멍은 변환 단계에서 실제 경계로 잘라.
const terrainHeight=createTerrainSampler(data.terrain.triangles);
const terrainGeo=new THREE.BufferGeometry();terrainGeo.setAttribute('position',new THREE.Float32BufferAttribute(data.terrain.positions,3));terrainGeo.computeVertexNormals();terrainGeo.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(data.terrain.positions.length/3*2),2));physicalUV(terrainGeo,30);
const terrainMesh=mesh(terrainGeo,groundMat,scene,false);terrainMesh.userData.geometrySource='PLATEAU DEM';
const waterGeo=new THREE.ShapeGeometry(shape(data.water.points));
const water=new Water(waterGeo,{textureWidth:512,textureHeight:512,waterNormals:waterNormal,sunDirection:sun.position.clone().normalize(),sunColor:0xffd7aa,waterColor:0x314e48,distortionScale:2.0,fog:false});
water.material.uniforms.size.value=1.8;
water.rotation.x=-Math.PI/2;water.position.y=-1.8;scene.add(water);
createReflectionThrottle(water,{everyN:2});const shadowRefresh=createShadowRefresh(renderer,{hz:30});

const officialGeometryStats={buildings:0,surfaces:0,degenerateSurfaces:0,roadAreas:0,inventedFacades:0,openedArcadeWalls:0};
const skyAppearance=createUmedaSkyAppearance();scene.add(skyAppearance.group);
 const verifiedArcades=new Set(arcadeDefinitions.arcadeStructures.map(a=>a.gmlId));
 const apertureFronts=new Map(glico100Plan?sourceFronts.filter(r=>r.frontOpenings).map(r=>[r.buildingId,r]):[]);
 for(const b of data.buildings){
  for(const s of b.surfaces){let g=sourceFrontSurfaceGeometry(apertureFronts.get(b.gmlId),s,terrainHeight);if(!g){officialGeometryStats.degenerateSurfaces++;continue;}officialGeometryStats.surfaces++;if(skyAppearance.addSurface(b,s,g))continue;if(s.kind==='RoofSurface')groups.roofs.push(g);else{if(verifiedArcades.has(b.gmlId)){const raw=g;g=clipArcadeWall(raw,b.baseY+5.7);raw.dispose();officialGeometryStats.openedArcadeWalls++;}if(g)groups.walls[buildingProfile(b).materialIndex].push(applyCityFacade(g,b,{detailed:glico100Ids.has(b.gmlId),finish:s.kind==='WallSurface'&&!protectedFacadeFinishIds.has(b.gmlId)&&!protectedPhotoWalls.has(s.sourceId)}));}}
 officialGeometryStats.buildings++;
}
skyAppearance.finish();
function contains(x,z,points){let yes=false;for(let i=0;i<points.length-1;i++){const a=points[i],b=points[i+1];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])yes=!yes;}return yes;}
function deckHeight(points){
 const xs=points.map(p=>p[0]),zs=points.map(p=>p[1]),cx=(Math.min(...xs)+Math.max(...xs))/2;
 // 하상 DEM 대신 남북 교량 바깥 접근부로 추정해. 공식 교량 표고는 제공되지 않아.
 const probes=[10,15].flatMap(d=>[[cx,Math.min(...zs)-d],[cx,Math.max(...zs)+d]]);
 const heights=probes.filter(p=>!contains(p[0],p[1],data.water.points)).map(p=>terrainHeight(...p)).filter(Number.isFinite).sort((a,b)=>a-b);
 const middle=Math.floor(heights.length/2),estimate=heights.length?(heights[middle]+heights[Math.floor((heights.length-1)/2)])/2:0;
 return Math.max(water.position.y+1,estimate);
}
const bridgeHeights=new Map(data.bridges.map(b=>[b.osmId,deckHeight(b.points)]));
const roadBridges=new Map(data.roadAreas.filter(r=>r.crossesWater).map(r=>{const points=r.rings[0].map(p=>[p[0],p[2]]);return[r,data.bridges.find(b=>{const center=b.points.reduce((sum,p)=>[sum[0]+p[0]/b.points.length,sum[1]+p[1]/b.points.length],[0,0]);return contains(...center,points);})];}));
const bridgeAccess=new Map(data.bridges.map(b=>[b.osmId,bridgeApproachHeight(b.points,data.water.points,terrainHeight,bridgeHeights.get(b.osmId),data.roadAreas.filter(r=>roadBridges.get(r)===b).map(r=>r.rings[0].map(p=>[p[0],p[2]])))]));
const raisedRoads=[];
for(const road of data.roadAreas){
 const points=road.rings[0].map(p=>[p[0],p[2]]);
 const bridge=roadBridges.get(road);
 const deck=road.crossesWater?(bridge?bridgeHeights.get(bridge.osmId):deckHeight(points)):null;
 const heightAt=road.crossesWater?(bridge?bridgeAccess.get(bridge.osmId):bridgeApproachHeight(points,data.water.points,terrainHeight,deck)):null;
 if(heightAt)raisedRoads.push({points,heightAt});
 const surfaces=road.crossesWater?[road.rings.map(r=>r.map(p=>[p[0],.055,p[2]]))]:road.terrainSurfaces;
 for(const rings of surfaces){const g=surfaceGeometry(rings);if(g)groups.roads.push(heightAt?physicalUV(drapeBridgeGeometry(g,heightAt)):g);}
 officialGeometryStats.roadAreas++;
}
for(const road of data.roads){
 if(road.type==='steps')continue;
 const foot=['footway','pedestrian','path'].includes(road.type);
 let needsDrape=false;const height=(x,z)=>{const bridge=data.bridges.find(b=>contains(x,z,b.points));const profile=bridge?bridgeAccess.get(bridge.osmId):raisedRoads.find(r=>contains(x,z,r.points))?.heightAt;if(profile)needsDrape=true;return(profile?profile(x,z):(terrainHeight(x,z)??0))+.075;};
 const g=roadRibbonGeometry(road.points,road.width,height);
 (foot?groups.pavement:groups.roads).push(needsDrape?physicalUV(drapeBridgeGeometry(g,(x,z,y)=>height(x,z)-y)):g);
}
function railBeam(a,b,width){const d=b.clone().sub(a);return new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(.5),new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,0,1),d.clone().normalize()),new THREE.Vector3(width,width,d.length()));}
const bridgeRails=[];
for(const bridge of data.bridges){
  const heightAt=bridgeAccess.get(bridge.osmId),railNeeded=(x,z)=>{if(contains(x,z,data.water.points))return true;const covered=raisedRoads.some(r=>[[x+.35,z],[x-.35,z],[x,z+.35],[x,z-.35]].every(p=>contains(...p,r.points))),land=terrainHeight(x,z);return !covered&&(!Number.isFinite(land)||heightAt(x,z)-land>.35);};groups.curbs.push(physicalUV(drapeBridgeGeometry(solid(bridge.points,.5,-.5),heightAt)));groups.pavement.push(physicalUV(drapeBridgeGeometry(flat(bridge.points,.075),heightAt)));
  const posts=[],beams=[];bridgeRails.push({osmId:bridge.osmId,posts,beams});
 for(let i=0;i<bridge.points.length-1;i++){
  const a=bridge.points[i],b=bridge.points[i+1],len=Math.hypot(a[0]-b[0],a[1]-b[1]);
  if(Math.abs(b[1]-a[1])<Math.abs(b[0]-a[0])*.35||len<.5)continue;
  const count=Math.ceil(len/1.6);
  for(let j=0;j<=count;j++){
    const t=j/count,x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t,y=heightAt(x,z),hasPost=railNeeded(x,z);
    if(hasPost){batches.rails.push(matrix(x,y+.55,z,.065,1.1,.065));posts.push([x,y,z]);}
    if(j){const f=(j-1)/count,px=a[0]+(b[0]-a[0])*f,pz=a[1]+(b[1]-a[1])*f;if(hasPost||railNeeded(px,pz)||railNeeded((x+px)/2,(z+pz)/2)){const py=heightAt(px,pz);for(const [h,w]of [[1.04,.07],[.65,.04]])batches.rails.push(railBeam(new THREE.Vector3(px,py+h,pz),new THREE.Vector3(x,y+h,z),w));beams.push([[px,py,pz],[x,y,z]]);}}
  }
 }
}
// OSM 수면 경계에 호안을 만들고 교량 위치는 원본을 따라.
for(let i=0;i<data.water.points.length-1;i++){
 const a=data.water.points[i],b=data.water.points[i+1],len=Math.hypot(a[0]-b[0],a[1]-b[1]);
 if(len>220||len<.1)continue;
 const x=(a[0]+b[0])/2,z=(a[1]+b[1])/2;
 if(x<data.bounds[0]||x>data.bounds[2])continue;
 const yaw=Math.atan2(b[0]-a[0],b[1]-a[1]);
 const bank=Math.max(water.position.y+.4,terrainHeight(x,z)??0),bottom=water.position.y-.2;
 groups.curbs.push(cubeGeo(.34,bank-bottom,len,x,(bank+bottom)/2,z,yaw));
}
const riverwalkDetails=createRiverwalkDetails(data,terrainHeight,water.position.y,concrete,blenderKitGeometry('quayStone'));scene.add(riverwalkDetails);
function merged(list,m,shadow=true){if(!list.length)return;const normalized=list.map(g=>g.index?g.toNonIndexed():g);const g=mergeGeometries(normalized,false);if(!g)throw new Error('건물 지오메트리 결합 실패');const object=mesh(g,m,scene,shadow);for(const old of new Set([...list,...normalized]))old.dispose();list.length=0;return object;}
groups.walls.forEach((list,i)=>{const m=merged(list,walls[i]);if(m){m.name='city-facade-'+i;m.userData.estimatedFacade=true;}});

const walkableObjects=[];
for(const [key,m] of [['roofs',roofMat],['curbs',curbMat],['pavement',pavementMat],['roads',roadMat]]){const object=merged(groups[key],m);if(object){object.name=key;if(key==='pavement'||key==='roads')walkableObjects.push(object);}}
function instances(list,g,m){if(!list.length)return;const obj=new THREE.InstancedMesh(g,m,list.length);for(let i=0;i<list.length;i++)obj.setMatrixAt(i,list[i]);obj.receiveShadow=true;obj.castShadow=false;obj.instanceMatrix.needsUpdate=true;obj.computeBoundingSphere();scene.add(obj);return obj;}
const unitBox=new THREE.BoxGeometry(1,1,1);instances(batches.rails,unitBox,metal);

const lightMats=[];const cityLights=[];

function pointLight(color,intensity,x,y,z,distance){const light=new THREE.PointLight(color,intensity,distance,2);light.userData.dayIntensity=intensity;light.position.set(x,y,z);scene.add(light);cityLights.push(light);return light;}
function glow(color){const m=mat({color,emissive:color,emissiveIntensity:.9,roughness:.35});lightMats.push(m);return m;}

const walkwaySurfaces=new THREE.Group();walkwaySurfaces.name='osm-riverwalk-ground';
const walkwayMaterials={wood:new THREE.MeshStandardMaterial({...materials.oak_wood_planks,color:'#a89a7e',roughness:.8,normalScale:new THREE.Vector2(.12,.12)}),paving_stones:new THREE.MeshStandardMaterial({...materials.pavement_01,color:'#c2bba9',roughness:.85,normalScale:new THREE.Vector2(.18,.18)})};
for(const feature of walkwayData.features){const object=mesh(walkwayGeometry(feature,data.water.points,terrainHeight),walkwayMaterials[feature.surface],walkwaySurfaces,false);object.name='riverwalk-ground-'+feature.osmId;}scene.add(walkwaySurfaces);
console.time('boot:walkable');
const walkableHeight=createWalkableHeight([...walkableObjects,walkwaySurfaces],terrainHeight);
const riverbankHeight=createRiverbankHeight(walkableHeight,data.water.points,data.bridges,water.position.y);
console.timeEnd('boot:walkable');
console.time('boot:places');
const recognizablePlaces=createRecognizablePlaces(data,walkableHeight,materials);scene.add(recognizablePlaces);await recognizablePlaces.userData.loadTextures(loader);
const blenderFacades=createBlenderFacades(data.buildings,{excludeBuildingIds:[...protectedFacadeFinishIds,...recognizablePlaces.userData.decoratedBuildingIds],excludeSurfaceIds:protectedPhotoWalls});
scene.add(blenderFacades);
const districtPlaces=createDistrictPlaces(data.districts??[],walkableHeight,districtTileResult.tiles);recognizablePlaces.userData.places.push(...districtPlaces);
console.timeEnd('boot:places');
const glicoAdTextures=glico100Plan?await loadGlicoAdArt(loader):{};
console.time('boot:glico100');
 const glico100m=glico100Plan?createGlico100m(data,glico100Plan,walkableHeight,{surfaceMaterials:materials,adTextures:glicoAdTextures,hmEastSignPhoto:recognizablePlaces.getObjectByName('hm-east-sign-photo')}):null;if(glico100m){scene.add(glico100m);recognizablePlaces.userData.places.push(...glico100m.userData.places,...glico100m.userData.sourceSpecific.userData.places);}
 console.timeEnd('boot:glico100');
 const nambaStoreSignage=await (async()=>{
  try{
   const {loadDistrictStoreSignage}=await import('./osaka-district.mjs');
   // The authored Kinryu front and Nakaza directory are at their own registered buildings.
   const excludeOsmIds=new Set(['way/222964062','node/4236889591']);
    if(glico100m){
     // The last pin conflicts with the authored luggage display on the same wall.
     for(const id of ['node/1671341600','node/2326962162','node/14156515155'])excludeOsmIds.add(id);
    for(const o of glico100m.userData.sourceSpecific.children)if(o.userData.replacedOsmSignId)excludeOsmIds.add(o.userData.replacedOsmSignId);
   }
   const g=await loadDistrictStoreSignage({region:'namba',data,release:window.__nambaRelease,
    sampleGroundHeight:walkableHeight,failures:[],excludeOsmIds,excludeSurfaceIds:protectedPhotoWalls,
    excludeStorefrontBuildingIds:new Set([...protectedFacadeFinishIds,...recognizablePlaces.userData.decoratedBuildingIds])});
   if(g?.userData.applied){scene.add(g);return g;}
  }catch(error){console.warn('점포 간판 로딩 실패 시 절차형 외관을 그대로 둡니다',error);}
  return null;
 })();
 console.time('boot:frontages');
  const storeSigns=nambaStoreSignage?.children.filter(o=>o.userData.osmId)??[];
  const authoredBuildings=[...recognizablePlaces.userData.decoratedBuildingIds,...dedicatedExteriorIds,
   ...storeSigns.filter(o=>o.userData.frontageStyle&&o.userData.evidence==='photo-front').map(o=>o.userData.buildingGmlId)];
  const frontages=await createPublicFrontages(data,walkableHeight,{excludedBuildingIds:authoredBuildings,surfaceMaterials:materials,
   fullNambaSigns:true,namedOnly:true,storeSigns,protectedSignBuildingIds:glico100m?protectedFacadeFinishIds:new Set()});scene.add(frontages);
  signDisplay.signDefinitions=signDisplay.signDefinitions.filter(s=>s.evidenceGrade!=='retro-fallback');
console.timeEnd('boot:frontages');
const districtFacades=createDistrictFacades();scene.add(districtFacades);
(async()=>{try{const facadeCells=await readData('assets/namba-map/facade-atlas/facade-cells.json');
districtFacades.userData.count=await attachFacadeSkins(districtFacades,facadeCells,{buildings:data.buildings,frontages:frontages.userData.frontages},[...recognizablePlaces.userData.decoratedBuildingIds,...dedicatedExteriorIds],loader,
(sheet,total,mounted)=>console.log(`facade-atlas ${sheet+1}/${total} pages, decals ${mounted}`));}catch(error){console.warn('facade-atlas failed',String(error).slice(0,120));}})();
const genericLivedIn=createGenericLivedInDetails(data,{skipIds:dedicatedExteriorIds});genericLivedIn.name='generic-livedin-details';scene.add(genericLivedIn);
const riverCruise=createRiverCruise(data,water.position.y,{createAvatar:createRoundAvatar});scene.add(riverCruise);
for(const m of riverCruise.userData.boat.children)if(m.isMesh&&m.name.endsWith('-yellow'))m.material.color.set('#477a92');
riverCruise.userData.publicVariant='fictional-unbranded-blue-boat';const cruiseLast=riverCruise.userData.boat.position.clone();
let lang='ko',night=true,view='walk',exploration,streetLife,previousFrame=0,frameTick=0,updatePending=false,updateFailed=false;
const localMusic=['localhost','127.0.0.1','[::1]'].includes(location.hostname),musicAudio=new Audio();musicAudio.loop=true;musicAudio.preload='none';
if(localMusic)musicAudio.src='assets/namba-map/music/stay-with-me.mp3';
let musicReady=null,resumeMusicTime=0;
function prepareLocalMusic(){if(!localMusic)return Promise.reject(Error('로컬 음악이 없습니다'));return musicReady??=fetch(musicAudio.src).then(r=>{if(!r.ok)throw Error('음원 로딩 실패');return r.blob();}).then(blob=>{musicAudio.src=URL.createObjectURL(blob);if(resumeMusicTime>0)musicAudio.currentTime=resumeMusicTime;resumeMusicTime=0;}).catch(error=>{musicReady=null;throw error;});}
const liveKey='namba-live:'+location.pathname+location.search;
let savedMusicWanted=true;try{savedMusicWanted=JSON.parse(sessionStorage.getItem(liveKey))?.music?.wanted!==false;}catch{}
const music=createMapMusic({audio:musicAudio,button:document.getElementById('musicBtn'),volume:document.getElementById('musicVolume'),getLang:()=>lang,gestureAutoplay:localMusic&&savedMusicWanted,prepare:prepareLocalMusic});
document.getElementById('musicBtn').disabled=!localMusic;
try{const value=localStorage.getItem('namba-music-volume');if(value!==null&&Number.isFinite(Number(value)))musicAudio.volume=Math.max(0,Math.min(1,Number(value)));}catch{}
document.getElementById('musicVolume').addEventListener('input',()=>{try{localStorage.setItem('namba-music-volume',String(musicAudio.volume));}catch{}});
const copy={
 ko:{updateApply:'새 버전 적용',updateReady:'새 버전이 준비되었습니다. 적용 시 위치와 음악 상태를 보존합니다.',updateError:'상태를 저장하거나 갱신하지 못했습니다. 현재 탐방은 유지되며 다시 시도할 수 있습니다.',mapTitle:'지도에서 이동',mapHint:'명소 이름을 누르거나 빠른 선택에서 골라 이동하세요. 지도의 도로를 두 번 누르면 그 자리로 바로 이동합니다. 명소 정면을 보며 도착합니다.',mapPlace:'빠른 선택 ',mapChoose:'명소·다리 선택',mapGo:'이 위치로 이동',mapBack:'돌아가기',mapValid:'선택한 위치로 이동할 수 있습니다.',mapInvalid:'여기는 이동할 수 없습니다. 건물·물 밖의 길을 선택하세요.',title:'웰컴투 오사카',notice:'명소·일부 점포는 사진 기반이고, 나머지 점포·선박은 가상입니다. 실재 업체와 제휴하지 않았습니다.',description:'PLATEAU 건물·도로·지형과 OSM 도로·수면·교량 데이터를 가공했습니다. 외벽·창·점포·조명·교량 높이·수위는 공공 자료와 창작 표현을 함께 담았습니다. 일부 실사 간판·점포 사진은 이용 허락을 받았다는 사용자 제공 근거로 적용했습니다. 개별 출처와 원본 SHA는 이용 조건에 있습니다. 나머지 가상 점포와 구분하고 사진 촬영일·현행 여부·공개 재배포권은 이용 조건에 있습니다. 자료와 일치하지 않는 거리·장소는 화면에 포함하지 않았습니다. 일반 건물 외관은 공공 자료와 창작 배경으로 구성합니다. 건물 재질은 CC0입니다. 옥상 사진 질감은 국토지리원 항공 정사 영상으로 만들었습니다(出典：国土地理院ウェブサイト). 로컬 실행에서는 사용자가 보관한 Stay with Me를 재생하며, 공개 배포본에 음원 파일을 포함하지 않습니다. 실제 점포 현행 상태를 재현한 지도는 아닙니다. 돈키호테 추가 사진: Dudva(CC0)·David Lee(CC BY 2.0), 파일별 사진 출처 고지 참고.',day:'낮으로',night:'야간 조명',other:'日本語',sources:'출처·이용 조건',sourceHeading:'공개용 자료와 가공 범위',noticeLink:'자료별 이용 조건',dataLink:'가공 지도 데이터 · ODbL 1.0',play:'음악 재생',pause:'음악 일시정지',track:'Stay with Me · 로컬 음악',volume:'음악 볼륨',views:{overview:'마을 전경',river:'강변',top:'배치 확인',cruise:'유람선'},walk:'WASD / 방향키 이동 · Shift 달리기 · 드래그 시선'},
 ja:{updateApply:'更新を適用',updateReady:'新しい版があります。位置と音楽の状態を保存して適用します。',updateError:'保存または更新ができませんでした。現在の状態を保ったまま再試行できます。',mapTitle:'地図で移動',mapHint:'名所の名前か一覧から選んで移動してください。地図の道をダブルタップするとそこへすぐ移動します。正面が見える位置に到着します。',mapPlace:'場所を選ぶ ',mapChoose:'名所・橋を選んでください',mapGo:'ここへ移動',mapBack:'戻る',mapValid:'ここへ移動できます。',mapInvalid:'ここには移動できません。建物と水を避けて道を選んでください。',title:'ようこそ大阪',notice:'名所と一部の店は写真が元です。それ以外の店と船は架空で、実際の店との提携はありません。',description:'PLATEAUの建物・道・地形とOSMの道・水面・橋を加工しています。外壁・窓・店・照明・橋の高さ・水位は公共資料と創作表現を共に載せています。一部の実写看板と店の写真は、使用許諾を得たという利用者の申告に基づいて使っています。出典と原本SHAは利用条件にあります。撮影日・現在の入居・公開再配布権は利用条件を参照してください。資料と一致しない距離・場所は画面に含めません。一般建物の外観は公共資料と創作背景で構成しています。建物素材はCC0です。屋上の写真質感は国土地理院の航空正射画像で作成しています（出典：国土地理院ウェブサイト）。ローカル実行では利用者が保存したStay with Meを再生します。公開配布物に音源は含めません。現在の実店舗を再現した地図ではありません。 ドンキ追加写真: Dudva(CC0)・David Lee(CC BY 2.0)。写真別出典を参照。',day:'昼の明かり',night:'夜の明かり',other:'한국어',sources:'出典と利用条件',sourceHeading:'公開資料と加工の範囲',noticeLink:'資料ごとの利用条件',dataLink:'加工地図データ・ODbL 1.0',play:'音楽を再生',pause:'音楽を一時停止',track:'Stay with Me・ローカル音楽',volume:'音量',views:{overview:'街の全景',river:'川沿い',top:'配置を確認',cruise:'遊覧船'},walk:'WASD / 矢印キー移動・Shiftで走る・ドラッグで視点'}
};
const get=id=>document.getElementById(id);
console.time('boot:retronames');
  const streetLabels=[...frontages.userData.labels,...riverCruise.userData.labels,...(glico100m?.userData.labels??[]),...recognizablePlaces.userData.labels.map(l=>({...l,recognizable:true}))]
   .filter(l=>!l.fictional||l.id?.startsWith('namba-plaque-')||l.id?.startsWith('west-river-billboard-'));
 mountNambaSignLettering(frontages,streetLabels);
console.timeEnd('boot:retronames');
 const labelNodes=streetLabels.filter(l=>!l.renderedWithAtlas&&!l.coveredByStoreSign&&!/(?:推定|未確認|未考証|架空|미확인|추정|미고증|가상)/.test(l.ko+' '+l.ja)).map(l=>{const el=document.createElement('div');el.className='public-sign';if(l.vertical)el.style.writingMode='vertical-rl';if(l.color)el.style.color=l.color;if(l.serif)el.style.fontFamily='Georgia,serif';el.id=l.id;get('labels').append(el);return{...l,el,point:new THREE.Vector3(...l.point),normal:new THREE.Vector3(...l.normal)};});
const labelCandidates=createLabelCandidates(labelNodes);
function applyLang(){const c=copy[lang];document.documentElement.lang=lang;document.title=c.title;get('heading').textContent=c.title;get('subheading').textContent=lang==='ko'?'난바·도톤보리 거리 탐방':'難波・道頓堀の街歩き';get('stats').textContent=(lang==='ko'?'공식 건물 ':'公式建物 ')+data.buildings.length+(lang==='ko'?'동':'棟');get('timeBtn').textContent=night?c.day:c.night;get('langBtn').textContent=c.other;get('sourceNote').textContent=c.notice;get('sourceToggle').textContent=c.sources;get('sourceHeading').textContent=c.sourceHeading;get('sourceDescription').textContent=c.description;get('noticeLink').textContent=c.noticeLink;get('dataLink').textContent=c.dataLink;music.updateLanguage();get('musicTrack').textContent=localMusic?c.track:(lang==='ko'?'음악은 로컬 실행에서만 사용할 수 있습니다':'音楽はローカル実行でのみ利用できます');get('musicVolume').setAttribute('aria-label',c.volume);get('caption').textContent=view==='overview'&&glico100Sample?(lang==='ko'?'글리코 반경100m · 에비스바시 주변':'グリコ半径100m・戎橋周辺'):view==='overview'&&glicoSample?(lang==='ko'?'글리코 주변 3동 · 정면 보기':'グリコ周辺3棟・正面表示'):view==='walk'?c.walk:c.views[view];get('views').setAttribute('aria-label',lang==='ko'?'카메라 위치':'カメラの位置');for(const b of document.querySelectorAll('[data-view]'))b.textContent=c.views[b.dataset.view];for(const l of labelNodes)l.el.textContent=l[l.originalLettering?'ja':lang];exploration?.ui.setLanguage(lang);applyTravelLanguage();applyLiveUpdateLanguage();const title=document.querySelector('.exploration-top strong');if(title)title.textContent=c.title;get('publicBadge').hidden=true;}
function applyLiveUpdateLanguage(){const c=copy[lang];get('liveUpdateBtn').hidden=!updatePending;get('liveUpdateStatus').hidden=!(updatePending||updateFailed);get('liveUpdateBtn').textContent=c.updateApply;get('liveUpdateStatus').textContent=updateFailed?c.updateError:c.updateReady;const summary=document.querySelector('#explorationSettings summary');if(summary){summary.dataset.updateReady=String(updatePending);summary.title=updatePending?c.updateReady:'';}}
let selectedDestination=null,selectedPlace=null,arrivalPlace=null,mapSelectionInvalid=false,mapDown=null;
const mapRay=new THREE.Raycaster(),mapPlane=new THREE.Plane(new THREE.Vector3(0,1,0),0),mapMarker=new THREE.Mesh(new THREE.RingGeometry(2.6,3.4,32),new THREE.MeshBasicMaterial({color:'#ffcf78',side:THREE.DoubleSide,depthTest:false,depthWrite:false}));mapMarker.rotation.x=-Math.PI/2;mapMarker.visible=false;mapMarker.renderOrder=10;scene.add(mapMarker);
const bridgeNames={'戎橋':'에비스바시','相合橋':'아이아이바시','太左衛門橋':'다자에몬바시','道頓堀橋':'도톤보리바시','日本橋':'닛폰바시','大黒橋':'다이코쿠바시','新戎橋':'신에비스바시'};
const famousPlaces=recognizablePlaces.userData.places.filter(p=>['glico','kinryu','imai','kani','nakaza','donki','akakabe-118','tsuruha-5020','glico100-asahi-kani-corner','glico100-ebisubashi'].includes(p.id)).slice(0,10);
famousPlaces.push(...recognizablePlaces.userData.places.filter(p=>p.id.startsWith('namba-photo-')));
const placePinNodes=famousPlaces.map(p=>{const el=document.createElement('button'),stem=document.createElement('i');el.type='button';el.className='map-place-pin';el.dataset.placeId=p.id;el.onclick=()=>selectPlace(p.id);stem.className='map-place-stem';stem.setAttribute('aria-hidden','true');get('placePins').append(stem,el);return {place:p,el,stem};});
function placePins(){const show=view==='top';get('placePins').hidden=!show;if(!show)return;const blocked=[...document.querySelectorAll('#travelPanel,#tools,#musicPanel,#regionSelector,.exploration-top,header,footer')].filter(e=>e.checkVisibility()).map(e=>e.getBoundingClientRect());const items=placePinNodes.map(n=>({...n,width:n.el.offsetWidth||150,height:n.el.offsetHeight||32}));for(const n of items){const p=new THREE.Vector3(...n.place.point).project(camera),x=(p.x*.5+.5)*innerWidth,y=(-p.y*.5+.5)*innerHeight;let rect=null;if(p.z>-1&&p.z<1&&x>0&&x<innerWidth&&y>0&&y<innerHeight){for(const dy of[0,-40,40,-80,80,-120,120,-160,160]){for(const dx of[0,110,-110,220,-220,330,-330]){const left=Math.max(8,Math.min(innerWidth-n.width-8,x-n.width/2+dx)),top=Math.max(78,Math.min(innerHeight-n.height-76,y-42+dy)),r={left,top,right:left+n.width,bottom:top+n.height};if(!blocked.some(b=>r.left<b.right+5&&r.right>b.left-5&&r.top<b.bottom+5&&r.bottom>b.top-5)){rect=r;break;}}if(rect)break;}}n.el.hidden=n.stem.hidden=!rect;if(!rect)continue;blocked.push(rect);n.el.style.left=rect.left+'px';n.el.style.top=rect.top+'px';n.el.setAttribute('aria-pressed',String(selectedPlace===n.place));const dx=rect.left+n.width/2-x,dy=rect.top+n.height/2-y;n.stem.style.left=x+'px';n.stem.style.top=y+'px';n.stem.style.height=Math.hypot(dx,dy)+'px';n.stem.style.transform='rotate('+(Math.atan2(dy,dx)-Math.PI/2)+'rad)';}}
function applyTravelLanguage(){const c=copy[lang];for(const [id,text]of[['travelTitle',c.mapTitle],['travelHint',c.mapHint],['travelPlaceLabel',c.mapPlace],['travelConfirm',c.mapGo],['travelCancel',c.mapBack]])get(id).textContent=text;const select=get('travelPlace'),previous=select.value;select.replaceChildren();const choose=document.createElement('option');choose.value='';choose.textContent=c.mapChoose;select.append(choose);const places=document.createElement('optgroup');places.label=lang==='ko'?'명소·사진 점포':'名所・写真のある店';for(const p of famousPlaces){const o=document.createElement('option');o.value='place:'+p.id;o.textContent=p[lang];places.append(o);}select.append(places);if(districtPlaces.length){const districts=document.createElement('optgroup');districts.label=lang==='ko'?'구역':'地区';for(const p of districtPlaces){const o=document.createElement('option');o.value='place:'+p.id;o.textContent=p[lang];districts.append(o);}select.append(districts);}const bridges=document.createElement('optgroup');bridges.label=lang==='ko'?'다리':'橋';data.bridges.forEach((b,i)=>{const option=document.createElement('option');option.value=String(i);option.textContent=lang==='ko'?(bridgeNames[b.name]??b.name):b.name;bridges.append(option);});select.append(bridges);select.value=previous;select.setAttribute('aria-label',c.mapChoose);get('travelStatus').textContent=selectedDestination?(selectedPlace?selectedPlace[lang]+' · ':'')+c.mapValid:mapSelectionInvalid?c.mapInvalid:'';get('placePins').setAttribute('aria-label',lang==='ko'?'유명 명소':'有名な場所');for(const n of placePinNodes){n.el.textContent=n.place[lang];n.el.title=n.place[lang];}}

let selectDestination=function(x,z,place=null){const valid=exploration.controller.canStand(x,z);selectedDestination=valid?[x,z]:null;selectedPlace=valid?place:null;get('travelPlace').value=selectedPlace?'place:'+selectedPlace.id:'';mapSelectionInvalid=!valid;get('travelConfirm').disabled=!valid;mapMarker.visible=valid;if(valid)mapMarker.position.set(x,exploration.controller.heightAt(x,z)+.12,z);applyTravelLanguage();return valid;}
function selectPlace(id){const p=recognizablePlaces.userData.places.find(p=>p.id===id);if(!p)return false;const [x,z]=p.arrival,candidates=[[x,z]];for(const r of[.6,1.2,2,3,5])for(let i=0;i<12;i++)candidates.push([x+Math.cos(i*Math.PI/6)*r,z+Math.sin(i*Math.PI/6)*r]);const destination=candidates.find(([x,z])=>(x-p.target[0])*p.normal[0]+(z-p.target[2])*p.normal[2]>.25&&exploration.controller.canStand(x,z));return destination?selectDestination(...destination,p):selectDestination(NaN,NaN);}
function travelTo(x,z,place=null){if(place!==null&&!recognizablePlaces.userData.places.includes(place))return false;if(!exploration.travelTo(x,z,place?.target??null))return false;arrivalPlace=place;startWalking();if(place?.id==='donki'||place?.id==='full-map-west-roaster'||place?.id==='full-map-tsurutontan-soemoncho'||place?.id==='full-map-shitenno-dotonbori'||place?.id==='full-map-mitsuru-south'||place?.id==='full-map-mitsuru-north'||place?.id==='glico100-asahi-kani-corner'||/^glico100-yoshimoto(?:-upper)?$/.test(place?.id)||/^glico100-onitsuka-namba(?:-stairs)?$/.test(place?.id)||place?.id==='glico100-harijyu'||/^glico100-harijyu(?:-west)?-upper$/.test(place?.id)){const stockView=place.id==='glico100-harijyu';camera.position.set(x+(stockView?2.5:0),exploration.controller.state.position.y+2.5,z-(stockView?3:0));controls.target.fromArray(place.target);controls.maxDistance=Math.max(11,camera.position.distanceTo(controls.target));controls.update();exploration.cameraRig.constrain(exploration.controller.state.position);}return true;}
function inspectPlace(){const position=exploration.controller.state.position,p=arrivalPlace??[...recognizablePlaces.userData.places].sort((a,b)=>Math.hypot(a.point[0]-position.x,a.point[2]-position.z)-Math.hypot(b.point[0]-position.x,b.point[2]-position.z))[0];return Boolean(p&&selectPlace(p.id)&&travelTo(...selectedDestination,p));}
get('travelPlace').onchange=()=>{const value=get('travelPlace').value;if(value===''){selectedDestination=null;selectedPlace=null;mapSelectionInvalid=false;mapMarker.visible=false;get('travelConfirm').disabled=true;applyTravelLanguage();return;}if(value.startsWith('place:')){selectPlace(value.slice(6));return;}const bridge=data.bridges[Number(value)];if(!bridge)return;const points=bridge.points.slice(0,-1),x=points.reduce((sum,p)=>sum+p[0],0)/points.length,z=points.reduce((sum,p)=>sum+p[1],0)/points.length;selectDestination(x,z);get('travelPlace').value=value;};
get('travelConfirm').onclick=()=>{if(!selectedDestination)return;const [x,z]=selectedDestination;if(!travelTo(x,z,selectedPlace)){selectedDestination=null;selectedPlace=null;mapSelectionInvalid=true;mapMarker.visible=false;get('travelConfirm').disabled=true;applyTravelLanguage();}};
get('travelCancel').onclick=()=>startWalking();
renderer.domElement.addEventListener('pointerdown',e=>{if(view!=='top'||get('travelPanel').hidden)return;if(mapDown){mapDown.cancelled=true;return;}mapDown={id:e.pointerId,x:e.clientX,y:e.clientY,cancelled:false};});
renderer.domElement.addEventListener('pointerup',e=>{const down=mapDown;if(!down||down.id!==e.pointerId)return;mapDown=null;if(down.cancelled||view!=='top'||Math.hypot(e.clientX-down.x,e.clientY-down.y)>8)return;const r=renderer.domElement.getBoundingClientRect();mapRay.setFromCamera(new THREE.Vector2((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2),camera);const point=mapRay.ray.intersectPlane(mapPlane,new THREE.Vector3());if(point)selectDestination(point.x,point.z);});
renderer.domElement.addEventListener('pointercancel',()=>{mapDown=null;});
let dblTap={t:0,x:0,z:0};
renderer.domElement.addEventListener('dblclick',e=>{if(view!=='top'||get('travelPanel').hidden)return;const d=performance.now()-dblTap.t;if(selectedDestination&&d<600&&Math.hypot(selectedDestination[0]-dblTap.x,selectedDestination[1]-dblTap.z)<1)travelTo(selectedDestination[0],selectedDestination[1],selectedPlace);});
const __selectDestination0=selectDestination;selectDestination=function(x,z,place=null){const r=__selectDestination0(x,z,place);if(r)dblTap={t:performance.now(),x,z};return r;};
const glicoSample=new URLSearchParams(location.search).get('sample')==='glico-three';
const glico100Sample=new URLSearchParams(location.search).get('sample')==='glico-100m';
const views={overview:glico100Sample?{p:[-2,15,-5],t:[-24,14,15],fov:68}:glicoSample?{p:[-2,15,-5],t:[-24,14.5,15],get fov(){return innerHeight<600?64:56;}}:{p:[30,155,-155],t:[65,8,0]},river:{p:[3.5,5.5,-.8],t:[160,13,-1]},top:{p:[75,650,1],t:[75,0,0]},cruise:riverCruise.userData.preset};
function setViewFov(){const base=view==='walk'?(arrivalPlace?(arrivalPlace.target[1]-exploration.controller.state.position.y>15?84:76):58):views[view].fov||47;camera.fov=2*Math.atan(Math.tan(base*Math.PI/360)/Math.min(1,camera.aspect))*180/Math.PI;camera.updateProjectionMatrix();}
function startWalking(){mapDown=null;neonTopGlow.visible=false;get('travelPanel').hidden=true;document.body.classList.remove('travel-map-active');mapMarker.visible=false;view='walk';scene.fog.density=.00175;if(!exploration.walking)exploration.setWalking(true);setViewFov();applyLang();}
const neonTopGlow=(()=>{const pos=[],col=[],pal=[[1,.16,.42],[.18,.92,1],[1,.84,.2],[1,.32,.12],[.72,.42,1],[1,1,.94]];
 for(const l of streetLabels){const v=l.point;if(!v)continue;const pt=v.isVector3?[v.x,v.y,v.z]:v;if(typeof pt[0]!=='number')continue;pos.push(pt[0],pt[1]+2.4,pt[2]);col.push(...pal[pos.length/3%pal.length|0]);}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
 const pts=new THREE.Points(g,new THREE.PointsMaterial({size:7,vertexColors:true,transparent:true,opacity:.95,blending:THREE.AdditiveBlending,depthWrite:false}));
 pts.name='neon-top-glow';pts.raycast=()=>{};pts.visible=false;scene.add(pts);return pts;})();
function setView(name){if(name==='walk'){startWalking();return;}const preset=views[name];if(!preset)return;mapDown=null;neonTopGlow.visible=name==='top';get('travelPanel').hidden=name!=='top';document.body.classList.toggle('travel-map-active',name==='top');selectedDestination=null;selectedPlace=null;arrivalPlace=null;mapSelectionInvalid=false;mapMarker.visible=false;get('travelPlace').value='';get('travelConfirm').disabled=true;exploration.setWalking(false);view=name;scene.fog.density=name==='top'?.00015:.00175;camera.position.set(...preset.p);controls.target.set(...preset.t);if(name==='cruise'){const shift=riverCruise.userData.boat.position.clone().sub(new THREE.Vector3(...preset.t).add(new THREE.Vector3(0,-.8,0)));camera.position.add(shift);controls.target.add(shift);cruiseLast.copy(riverCruise.userData.boat.position);}controls.update();setViewFov();applyLang();}
let whiteBoardCache=null;
function dimWhiteBoards(night){if(!whiteBoardCache){whiteBoardCache=[];const seen=new Set();scene.traverse(o=>{const ms=o.material&&(Array.isArray(o.material)?o.material:[o.material]);for(const m of ms||[]){if(!m||m.userData.nightDriven||seen.has(m.uuid))continue;if(m.emissive){const e=m.emissive,i=m.emissiveIntensity??1;if((.2126*e.r+.7152*e.g+.0722*e.b)*i>.7){seen.add(m.uuid);whiteBoardCache.push([m,'e',i]);}}else if(m.color&&m.type==='MeshBasicMaterial'){const c=m.color,l=.2126*c.r+.7152*c.g+.0722*c.b;if(l>.8){seen.add(m.uuid);whiteBoardCache.push([m,'c',c.getHex()]);}}}});}for(const[m,k,v]of whiteBoardCache){if(k==='e')m.emissiveIntensity=night?v*.45:v;else if(k==='c'){if(!m.userData.__wc)m.userData.__wc=v;m.color.setHex(night?0x9a968a:m.userData.__wc);}}}
function setNight(value){night=Boolean(value);mapSky.setNight(night);cityNight.value=night?1:0;bloom.enabled=!night;bloom.strength=night?0:.18;bloom.threshold=night?1.3:1.15;bloom.radius=night?.2:.35;water.material.uniforms.fogColor.value.copy(scene.fog.color);water.material.uniforms.sunColor.value.set(night?'#172638':'#ffd7aa');water.material.uniforms.waterColor.value.set(night?'#0b283b':'#234a48');glico100m?.userData.setNight(night);glico100m?.userData.facilities?.userData.setNight(night);frontages.userData.setNight(night);nambaStreetFurniture?.userData.setNight?.(night);nambaStoreSignage?.userData.setNight?.(night);roofTextures.setNight(night);donkiFrontage?.userData.setNight?.(night);recognizablePlaces.userData.setNight(night);dimWhiteBoards(night);applyLang();}
const letterRay=new THREE.Raycaster();
function labels(){get('needle').style.transform=`rotate(${-controls.getAzimuthalAngle()*180/Math.PI}deg)`;if(typeof window!=='undefined'&&!window.__rayidxDone){if(!window.__labelsAwaitingIndex){for(const l of labelNodes)if(l.el.style.display!=='none')l.el.style.display='none';window.__labelsAwaitingIndex=true;}return;}const now=performance.now();for(const l of labelCandidates(camera.position)){if(l.owner){l.owner.updateWorldMatrix(true,false);l.point.copy(l.owner.localToWorld(new THREE.Vector3(...l.localPoint)));l.normal.set(0,0,1).transformDirection(l.owner.matrixWorld);}const maxD=l.maxDistance??42,adx=camera.position.x-l.point.x,ady=camera.position.y-l.point.y,adz=camera.position.z-l.point.z;if(adx*adx+ady*ady+adz*adz>maxD*maxD){if(l.el.style.display!=='none')l.el.style.display='none';continue;}
 const to=camera.position.clone().sub(l.point),distance=to.length(),p=l.point.clone().applyMatrix4(camera.matrixWorldInverse),depth=-p.z;p.applyMatrix4(camera.projectionMatrix);
 const photoReady=l.recognizable&&(l.id==='glico'?recognizablePlaces.getObjectByName('glico-photo').visible:recognizablePlaces.userData.texturedStoreIds.includes(l.id));const viewAllows=view==='walk'||view==='cruise'&&l.owner||l.landmarkSign&&(view==='overview'||view==='river'||view==='cruise');let show=!photoReady&&viewAllows&&distance<maxD&&p.z>-1&&p.z<1&&Math.abs(p.x)<.96&&Math.abs(p.y)<.92&&l.normal.dot(to.normalize())>(l.facingThreshold??.55);
 if(show){
  if(l.owner||!l.occlusion||now-l.occlusion.at>320||l.occlusion.camera.distanceToSquared(camera.position)>.7){
   letterRay.set(camera.position,to.negate());
   // 렌더에서 잘리는 근평면 안쪽 물체는 글자를 가리지 않아.
   letterRay.near=camera.near*distance/depth;letterRay.far=Math.max(0,distance-.08);
   l.occlusion={at:now,camera:camera.position.clone(),clear:!opaqueRayBlocked(scene.children,letterRay)};
  }
  show=l.occlusion.clear;
 }
 l.el.style.display=show?'block':'none';if(!show)continue;
 if(l.quad){
  const q=l.quad.map(v=>new THREE.Vector3(...v).project(camera)),width=600,height=width*l.height/l.width,m=projectedSignMatrix(q.map(v=>[(v.x*.5+.5)*innerWidth,(-v.y*.5+.5)*innerHeight]),width,height);
  if(!m||q.some(v=>v.z<=-1||v.z>=1)){l.el.style.display='none';continue;}
  const font=Math.max(12,l.vertical?Math.min(width*.8,height/(1.25*Math.max(1,Array.from(l.el.textContent).length))):l.size*width/l.width);
  Object.assign(l.el.style,{left:'0px',top:'0px',width:width+'px',height:height+'px',lineHeight:(l.vertical?width:height)+'px',fontSize:font+'px',textAlign:'center',padding:'0',background:'none',border:'0',boxShadow:'none',textShadow:'none',overflow:'hidden',transformOrigin:'0 0',transform:'matrix3d('+m.join(',')+')'});
  const fit=Math.min(1,width/Math.max(1,l.el.scrollWidth),l.vertical?height/Math.max(1,l.el.scrollHeight):1);
  if(fit<1)l.el.style.fontSize=Math.max(12,font*fit)+'px';
 }else{l.el.style.left=(p.x*.5+.5)*innerWidth+'px';l.el.style.top=(-p.y*.5+.5)*innerHeight+'px';l.el.style.fontSize=Math.max(12,Math.min(l.maxFontSize??42,l.size*innerHeight/(2*Math.tan(camera.fov*Math.PI/360)*distance)))+'px';}
}}
function render(time=0){const dt=Math.max(0,Math.min(.25,time-previousFrame));previousFrame=time;facadeUpgrade.update(time,camera.position.toArray());roofTextures.update(time,camera.position.toArray());districtFacades.userData.update(time,night);signDisplay.update(camera.position.toArray());streetLife?.userData.update(time,night,exploration.walking?exploration.controller.state.position:camera.position);exploration.step(dt);recognizablePlaces.userData.update(time,night);if(night)frontages.userData.updateNight?.(time);riverCruise.userData.update(time,night);diverScene.userData.update(time,night);{const a=diverScene.userData.diver.position.clone();a.y+=1.9;a.project(camera);const vis=!diverScene.userData.bubbleDone&&diverScene.userData.state==='bubble'&&a.z<1;diverBubble.hidden=!vis;if(vis){diverBubble.style.left=Math.round((a.x*.5+.5)*innerWidth)+'px';diverBubble.style.top=Math.round((-a.y*.5+.5)*innerHeight)+'px';}if(diverScene.userData.state==='prepare')diverScene.userData.bubbleDone=false;if(diverScene.userData.state==='bubble')diverScene.userData.bubbleDone=true;}if(view==='cruise'){const shift=riverCruise.userData.boat.position.clone().sub(cruiseLast);camera.position.add(shift);controls.target.add(shift);}cruiseLast.copy(riverCruise.userData.boat.position);if(!exploration.walking)controls.update();mapSky.update(camera,time);water.material.uniforms.time.value=time*.3;updatePointLights(camera.position);shadowRefresh(time);
blenderFacades.userData.update(camera.position);renderer.info.reset();composer.render();
if((frameTick^=1)){labels();placePins();}}
const bridgeDecks=data.bridges.map(b=>({points:b.points,osmId:b.osmId,deckY:bridgeHeights.get(b.osmId)+.075}));
 exploration=createExplorationMode({data,terrainHeight,walkableHeight:riverbankHeight,bridgeDecks,arcadeIds:[...verifiedArcades],scene,camera,controls,collisionObjects:[...createExplorerCollisionObjects(data,[...verifiedArcades]),recognizablePlaces,...(glico100m?[...glico100m.children.filter(o=>o.isInstancedMesh),glico100m.userData.sourceSpecific]:[])],onWalk:startWalking,onMap:()=>setView('top'),onInspect:inspectPlace});
console.time('boot:streetlife');
streetLife=createStreetLife(data,terrainHeight,{createAvatar:createRoundAvatar,walkableHeight,bridgeDecks,arcadeIds:[...verifiedArcades],lampExclusions:glico100m?[...sourceFronts,...authoredInferredFronts].filter(s=>s.lampClearance).map(s=>({front:s.front,depth:s.lampClearance})):[]});scene.add(streetLife);
console.timeEnd('boot:streetlife');
const ebisuBridge=data.bridges.find(b=>b.name==='戎橋');const ebisuRail=ebisuBridge?ebisuBridge.points.reduce((a,p)=>Math.abs(p[0]-22)<Math.abs(a[0]-22)?p:a,ebisuBridge.points[0]):[12,2];
const cruiseRoute=riverCruise.userData.route;const reachMid=(cruiseRoute.start+cruiseRoute.end)/2;
const diveTarget=[Math.max(cruiseRoute.start+6,Math.min(cruiseRoute.end-6,reachMid)),cruiseRoute.z];
const ebisuDeckPt=ebisuBridge.points.reduce((a,p)=>Math.hypot(p[0]-diveTarget[0],p[1]-diveTarget[1])<Math.hypot(a[0]-diveTarget[0],a[1]-diveTarget[1])?p:a,ebisuBridge.points[0]);
const diverScene=createDiverScene(data,(x,z)=>Math.max(terrainHeight(x,z),bridgeDecks.find(d=>d.osmId===ebisuBridge?.osmId)?.deckY??0),{createAvatar:createRoundAvatar,spectatorCount:0,seed:0,waterY:water.position.y,railingX:ebisuDeckPt[0],railingZ:ebisuDeckPt[1],splashX:diveTarget[0],splashZ:diveTarget[1]});scene.add(diverScene);
const diverBubble=document.createElement('div');diverBubble.className='public-sign';diverBubble.textContent=BUBBLE_TEXT;diverBubble.style.cssText+=';background:#f7f2e6;color:#25201a;padding:3px 9px;border-radius:10px;pointer-events:none';diverBubble.hidden=true;get('labels').append(diverBubble);
 if(glico100m){const facilities=createGlico100mFacilities(data,glico100Plan.facilities,walkableHeight,{bridgeRails,lamps:streetLife.userData.lamps,riverwalkFeatures:walkwayData.features,canStand:(x,z)=>exploration.controller.canStand(x,z)});glico100m.add(facilities);glico100m.userData.facilities=facilities;facilities.userData.setNight(night);}
if(glico100m)glico100m.userData.obstacles=collectSourceFacadeObstacles(glico100m.userData.sourceSpecific,exploration.controller.avatar.userData.standingHeight);
exploration.controller.setObstacles([...streetLife.userData.agents,...streetLife.userData.lamps,...frontages.userData.obstacles,...recognizablePlaces.userData.obstacles,...collectSourceFacadeObstacles(recognizablePlaces.getObjectByName('verified-street-landmarks'),exploration.controller.avatar.userData.standingHeight),...(glico100m?.userData.obstacles??[])]);
for(const b of document.querySelectorAll('[data-view]'))b.onclick=()=>setView(b.dataset.view);get('timeBtn').onclick=()=>{setNight(!night);writeMapNight(night);};get('langBtn').onclick=()=>{lang=lang==='ko'?'ja':'ko';applyLang();};get('sourceToggle').onclick=()=>{get('sourcePanel').hidden=!get('sourcePanel').hidden;};
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;setViewFov();renderer.setSize(innerWidth,innerHeight,false);composer.setSize(innerWidth,innerHeight);});
console.time('boot:rayidx');
// 스킬(threejs-fundamentals) 규칙: 빌드 후 고정되는 그룹은 matrixAutoUpdate 해제 — updateMatrixWorld 순회 비용 제거.
// 이 그룹들은 이동·회전 없이 소재/가시성만 바뀌므로 라벨의 updateWorldMatrix 강제 갱신과 양립.
// 시점 주의: store-signage/street-furniture는 상위 await로 늦게 붙는다 — __namba 게시 후 한 번 더 호출(멱등).
function freezeStaticScene(){
 scene.updateMatrixWorld(true);
 for(const n of [...Array(12).keys()].map(i=>`city-facade-${i}`)
   .concat(['osm-riverwalk-ground','riverwalk-skin-details','roofs','curbs','pavement','roads','generic-livedin-details','umeda-sky-appearance','glico-100m-exteriors','public-fictional-frontages','namba-store-signage','namba-street-furniture','neon-top-glow'])){
   const g=scene.getObjectByName(n);if(g)g.traverse(o=>{o.matrixAutoUpdate=false;});}
}
(async()=>{const later=()=>typeof globalThis.scheduler?.yield==='function'?globalThis.scheduler.yield():new Promise(r=>setTimeout(r,0));await indexStaticSceneAsync(scene.children,{yieldTask:later});window.__rayidxDone=performance.now();window.__districtTexDone=performance.now();})();
console.timeEnd('boot:rayidx');
const updatePointLights=createPointLightBudget(scene);
const donkiFrontage=await (async()=>{try{const {loadDistrictDonkiFrontage}=await import('./osaka-district.mjs');const g=await loadDistrictDonkiFrontage({region:'namba',data,release:window.__nambaRelease,loader,failures:[],fetcher:fetch});if(g&&!g.userData.fallback){scene.add(g);const cladding=scene.getObjectByName('donki-cladding');if(cladding){cladding.visible=false;g.userData.suppressedProcedural=['donki-cladding'];}return g;}return null;}catch(error){console.warn('돈키 남벽 사진 패널은 원본 외관을 그대로 둡니다',error);return null;}})();
const nambaStreetFurniture=await (async()=>{try{const {loadDistrictStreetFurniture}=await import('./osaka-district.mjs');const g=await loadDistrictStreetFurniture({region:'namba',data,release:window.__nambaRelease,sampleGroundHeight:riverbankHeight,getListenerPosition:()=>camera.position,getNight:()=>night,failures:[]});if(g?.userData.applied){scene.add(g);return g;}return null;}catch(error){console.warn('도로가구 로딩 실패 시 원본 도로면을 그대로 둡니다',error);return null;}})();
window.__namba={publicRelease:true,districtTileErrors:districtTileResult.errors,donkiFrontage,storeSignage:nambaStoreSignage,streetFurniture:nambaStreetFurniture,data,scene,camera,renderer,controls,water,nightSky,glico100m,frontages,recognizablePlaces,streetLife,riverCruise,views,exploration,music,musicAudio,officialGeometryStats,terrainHeight,walkableHeight,walkableObjects,roofTextures,render,setView,setNight,travelTo,signDisplay,bloom,composer,get night(){return night;},get language(){return lang;}};
freezeStaticScene();
setNight(readMapNight());if(glicoSample||glico100Sample)setView('overview');else startWalking();
const captureLiveState=()=>({position:exploration.controller.state.position.toArray(),yaw:exploration.controller.state.yaw,camera:camera.position.toArray(),target:controls.target.toArray(),night,language:lang,gender:exploration.controller.avatar.userData.gender,view,arrival:arrivalPlace?.id??null,music:{playing:music.getState().playing,wanted:music.getState().wanted,currentTime:resumeMusicTime||musicAudio.currentTime,volume:musicAudio.volume}});
try{
 const saved=JSON.parse(sessionStorage.getItem(liveKey));
 if(saved&&['position','camera','target'].every(k=>Array.isArray(saved[k])&&saved[k].length===3&&saved[k].every(Number.isFinite))&&['walk',...Object.keys(views)].includes(saved.view)){
  if(['ko','ja'].includes(saved.language))lang=saved.language;
  exploration.setAvatarGender(saved.gender);
  const place=recognizablePlaces.userData.places.find(p=>p.id===saved.arrival)??null;
  const restored=saved.view==='walk'?travelTo(saved.position[0],saved.position[2],place):exploration.controller.teleport(saved.position[0],saved.position[2]);
  if(restored){if(saved.view!=='walk')setView(saved.view);if(Number.isFinite(saved.yaw)){exploration.controller.state.yaw=saved.yaw;exploration.controller.avatar.rotation.y=saved.yaw;}camera.position.fromArray(saved.camera);controls.target.fromArray(saved.target);controls.update();if(exploration.walking)exploration.cameraRig.constrain(exploration.controller.state.position);}
  setNight(saved.night===true);
  if(localMusic&&saved.music){if(Number.isFinite(saved.music.volume))musicAudio.volume=Math.max(0,Math.min(1,saved.music.volume));if(Number.isFinite(saved.music.currentTime)&&saved.music.currentTime>=0)resumeMusicTime=saved.music.currentTime;if(saved.music.playing===true)void music.start();}
 }
}catch{/* 저장소를 사용할 수 없으면 기본 보행 상태를 유지해. */}
const checkLiveUpdate=createLiveUpdate({revision:window.__nambaRelease?.liveRevision,key:liveKey,capture:captureLiveState,storage:{setItem:(key,value)=>sessionStorage.setItem(key,value)},read:async()=>{const r=await fetch('assets/namba-map/public-release/manifest.json',{cache:'no-store',signal:AbortSignal.timeout(5000)});if(!r.ok)throw Error('갱신 확인 실패');return r.json();},notify:manifest=>{updatePending=Boolean(manifest);updateFailed=false;applyLiveUpdateLanguage();},reload:()=>location.reload()});
get('liveUpdateBtn').onclick=async()=>{const button=get('liveUpdateBtn');if(button.disabled||!updatePending)return;button.disabled=true;button.setAttribute('aria-busy','true');let applied=false;try{applied=await checkLiveUpdate.applyPending();if(!applied){updateFailed=true;applyLiveUpdateLanguage();}}finally{button.disabled=applied;button.removeAttribute('aria-busy');}};
if(['localhost','127.0.0.1','[::1]'].includes(location.hostname)&&new URLSearchParams(location.search).get('live')!=='0')setInterval(checkLiveUpdate,2000);
window.__namba.checkLiveUpdate=checkLiveUpdate;
dispatchEvent(new Event('resize'));render(0);
// 이동 중 처음 보이는 재질의 셰이더 준비가 프레임을 막지 않게 시작 전에 끝내.
await renderer.compileAsync(scene,camera);
get('status').hidden=true;renderer.setAnimationLoop(t=>render(t/1000));
// 시동 중 새로고침·컴파일 실패 때도 다음 로드에서 위치와 음악을 복구해.
try{sessionStorage.removeItem(liveKey);}catch{/* 저장소를 사용할 수 없어도 준비된 게임은 유지해. */}
