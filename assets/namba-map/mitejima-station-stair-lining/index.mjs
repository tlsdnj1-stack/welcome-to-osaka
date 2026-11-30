import * as THREE from '../../vendor/three/build/three.module.js';
import {placement} from '../mitejima-station/placement.mjs';
import {createMitejimaStation} from '../mitejima-station/station.mjs';
import {stairLiningDefinition as d} from './definition.mjs';

const same = (a,b) => JSON.stringify(a) === JSON.stringify(b);

// shortcut: 확인된 원본 factory의 8단/무회전 월드배치 전용이야. 계약이 바뀌면 재조사 후 snapshot을 갱신해.
export function createMitejimaStationStairLining({station} = {}) {
  const root=new THREE.Group();root.name='mitejima-station-eight-step-side-lining';
  root.userData={applied:false,productionConnected:false,qualityPassed:null,
    fullEnvelope:false,walkableExitComplete:false,collision:{obstacles:[],barriers:[]}};
  const omit=reason=>{root.userData.fallbackReason=reason;return root;};
  if(!station?.isGroup)return omit('missing-station');
  if(d.schemaVersion!==1 || d.thicknessMeters!==.18 || d.stairParts?.length!==16
      || d.stairSupports?.length!==8 || d.barriers?.length!==2
      || !same(placement,d.sourcePlacement) || createMitejimaStation.toString()!==d.sourceFactoryText) {
    return omit('source-snapshot-mismatch');
  }
  const data=station.userData,groundY=station.position.y,[ax,az]=placement.anchorXZ;
  if(!data || typeof data!=='object' || !Number.isFinite(groundY) || station.name!=='mitejima-station-exit-2'
      || Object.keys(placement).some(k=>!same(data[k],placement[k]))
      || !same(data.placement?.anchorXYZ,[ax,groundY,az]) || data.placement?.sampledGround!==true) {
    return omit('source-placement-mismatch');
  }
  station.updateWorldMatrix(true,true);
  const expectedMatrix=new THREE.Matrix4().makeTranslation(ax,groundY,az),identity=new THREE.Matrix4();
  if(!station.matrixWorld.equals(expectedMatrix) || !station.visible)return omit('source-transform-or-visibility-mismatch');
  const supports=d.stairSupports.map(s=>({...s,y:groundY+s.y}));
  const barriers=structuredClone(d.barriers);
  barriers[0].minY=groundY-1.5;barriers[0].maxY=groundY+1.9;
  barriers[1].minY=groundY-8*.18-.1;barriers[1].maxY=groundY+1.9;
  if(!same(data.integration?.requiredGroundCutout,d.opening)
      || !same(data.collision?.stairSupports,supports) || !same(data.collision?.barriers,barriers)) {
    return omit('support-opening-or-safety-snapshot-mismatch');
  }
  const sourceParts=Array.isArray(data.parts)?data.parts.filter(p=>p?.kind==='stair-tread'||p?.kind==='stair-riser'):null;
  if(sourceParts?.length!==16)return omit('stair-parts-snapshot-mismatch');
  for(const snapshot of d.stairParts) {
    const {positions,normals,...metadata}=snapshot;
    const matches=sourceParts.filter(p=>p.name===metadata.name),meshes=[];
    station.traverse(m=>{if(m.isMesh && m.name===metadata.batchName)meshes.push(m);});
    const mesh=meshes[0],g=mesh?.geometry;
    if(matches.length!==1 || !same(matches[0],metadata) || meshes.length!==1
        || !mesh.visible || !mesh.matrix.equals(identity) || !g?.isBufferGeometry || g.index!==null
        || g.drawRange.start!==0 || g.drawRange.count!==Infinity
        || !Array.isArray(g.userData?.parts) || !same(g.userData.parts.filter(p=>p?.name===metadata.name),[metadata])) {
      return omit('stair-geometry-snapshot-mismatch');
    }
    for(const [name,expected] of [['position',positions],['normal',normals]]) {
      const a=g.attributes[name],start=metadata.start*3;
      if(!a || a.itemSize!==3 || a.isInterleavedBufferAttribute || a.normalized
          || !(a.array instanceof Float32Array) || expected.length!==metadata.count*3
          || start+expected.length>a.array.length || expected.some((v,i)=>!Number.isFinite(v)||a.array[start+i]!==v)) {
        return omit('stair-vertices-snapshot-mismatch');
      }
    }
  }
  // 벽 하단은 기존 tread 하단뿐이야. 중앙 soffit·토사·끝벽으로 미지 하부를 가리지 않아.
  const run=placement.estimates.visibleStairRun.value;
  const [,roofZ0,,roofZ1]=placement.localRoofBoundsXZ,cz=(roofZ0+roofZ1)/2;
  const width=roofZ1-roofZ0-.48,z0=cz-width/2,z1=cz+width/2;
  const outline=new THREE.Shape();outline.moveTo(0,0);outline.lineTo(-8*run,0);
  for(let i=7;i>=0;i--) {
    const bottom=d.stairParts.find(p=>p.name==='tread-'+i).bounds.min[1];
    outline.lineTo(-(i+1)*run,bottom);outline.lineTo(-i*run,bottom);
  }
  outline.closePath();
  const material=new THREE.MeshStandardMaterial({color:'#b9b5a7',roughness:.91,side:THREE.FrontSide});
  root.position.set(ax,groundY,az);
  const obstacles=[];
  for(const [side,z] of [['north',z0-d.thicknessMeters],['south',z1]]) {
    const geometry=new THREE.ExtrudeGeometry(outline,{depth:d.thicknessMeters,bevelEnabled:false,steps:1});
    geometry.translate(0,0,z);geometry.computeBoundingBox();geometry.computeBoundingSphere();
    const mesh=new THREE.Mesh(geometry,material);mesh.name='mitejima-stair-lining-'+side;
    mesh.castShadow=true;mesh.receiveShadow=true;
    mesh.userData={role:'estimated-eight-step-side-wall',sourceRefs:['photo:inward','photo:outward'],
      dimensionsEstimated:true,lowerSurfaceSurveyed:false};
    root.add(mesh);
    for(let i=0;i<8;i++) {
      const bottom=d.stairParts.find(p=>p.name==='tread-'+i).bounds.min[1];
      obstacles.push({part:mesh.name+'-'+i,points:[[ax-(i+1)*run,az+z],[ax-i*run,az+z],
        [ax-i*run,az+z+d.thicknessMeters],[ax-(i+1)*run,az+z+d.thicknessMeters]],
        minY:groundY+bottom,maxY:groundY,role:'solid-visible-part'});
    }
  }
  root.userData={...root.userData,applied:true,estimated:true,scope:structuredClone(d.scope),
    rights:structuredClone(d.rights),sourceFilesSHA256:structuredClone(d.sourceFilesSHA256),
    lowerContinuationMode:'open-unmodelled',collision:{space:'source-world-XZ/Y',
      registeredInProduction:false,obstacles,barriers},omissions:structuredClone(d.omissions)};
  return root;
}
