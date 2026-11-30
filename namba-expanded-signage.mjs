import * as THREE from './assets/vendor/three/build/three.module.js';
import {facadeAnchor} from './namba-storefronts.mjs';

export function createExpandedSignage(data,manifest,heightAt){
 if(!Array.isArray(manifest?.panels)||!Array.isArray(data?.buildings)||typeof heightAt!=='function')throw Error('추가 간판 자료·지형 샘플러가 없어');
 const root=new THREE.Group();root.name='expanded-photo-signage';
 const panels=[],failedPanels=[],ids=new Set(),hardware=[];
 const buildings=new Map(data.buildings.map(b=>[b.gmlId,b]));
 const steel=new THREE.MeshStandardMaterial({color:'#3e4547',roughness:.55,metalness:.62});
 const unitBox=new THREE.BoxGeometry(1,1,1);
 for(const p of manifest.panels){
  const b=buildings.get(p.buildingGmlId),f=p.front;
  if(!b||typeof p.id!=='string'||typeof p.shopId!=='string'||!/^[a-z0-9-]+$/.test(p.id)||!/^[a-z0-9-]+$/.test(p.shopId)||ids.has(p.id)||!f||!Number.isInteger(f.edgeIndex)||f.edgeIndex<0||f.edgeIndex>=b.points.length-1||![f.from,f.to,p.bottom,p.top,p.projection,b.baseY].every(Number.isFinite)||f.from<0||f.to>1||f.to<=f.from||p.bottom<0||p.top<=p.bottom||p.projection<.08||p.projection>.6)throw Error('추가 간판의 건물·면·치수가 유효하지 않아');
  if(p.texture!==`assets/namba-map/expanded-signage/${p.id}.jpg`||!/^https?:\/\//.test(p.sourceUrl)||!/^[a-f0-9]{64}$/i.test(p.sourceSha256)||!/^[a-f0-9]{64}$/i.test(p.textureSha256))throw Error('추가 간판 원본 근거나 자산 경로가 유효하지 않아');
  if(!Number.isFinite(b.height?.meters)||p.top>b.height.meters)throw Error('사진 간판을 공식 건물 위 허공에 만들 수 없어');
  if(!Array.isArray(p.sourceImageSize)||p.sourceImageSize.length!==2||!p.sourceImageSize.every(v=>Number.isFinite(v)&&v>0)||!Array.isArray(p.sourceQuadPixels)||p.sourceQuadPixels.length!==4||!p.sourceQuadPixels.every(q=>Array.isArray(q)&&q.length===2&&q.every((v,i)=>Number.isFinite(v)&&v>=0&&v<p.sourceImageSize[i])))throw Error('사진4점 크롭 근거가 유효하지 않아');
  const turns=p.sourceQuadPixels.map((a,i,q)=>{const b=q[(i+1)%4],c=q[(i+2)%4];return (b[0]-a[0])*(c[1]-b[1])-(b[1]-a[1])*(c[0]-b[0]);});
  if(turns.some(t=>Math.abs(t)<1e-6||Math.sign(t)!==Math.sign(turns[0])))throw Error('사진4점이 접히거나 퇴화했어');
  ids.add(p.id);
  const a=b.points[f.edgeIndex],c=b.points[f.edgeIndex+1],dx=c[0]-a[0],dz=c[1]-a[1],length=Math.hypot(dx,dz),width=length*(f.to-f.from),height=p.top-p.bottom;
  if(!(width>.35&&height>.1))throw Error('추가 간판의 폭·높이가 너무 작아');
  const area=b.points.slice(0,-1).reduce((v,a,i)=>v+a[0]*b.points[i+1][1]-b.points[i+1][0]*a[1],0),sign=area>0?1:-1,nx=dz/length*sign,nz=-dx/length*sign,t=(f.from+f.to)/2,pin=[a[0]+dx*t,a[1]+dz*t];
  // facadeAnchor는 남/북면 전용이야. 동/서면은 저장된 정확한 edge의 같은 외향법선 계산을 써.
  const anchor=Math.abs(nz)>.7?facadeAnchor(b,Math.sign(nz),pin):{x:pin[0]+nx*.05,z:pin[1]+nz*.05};
  const ground=heightAt(anchor.x+nx*.25,anchor.z+nz*.25);
  if(!Number.isFinite(ground))throw Error('추가 간판 지형 표고가 없어');
  const base=Math.max(b.baseY,ground)+.065,centerY=base+(p.bottom+p.top)/2;
  const pose=new THREE.Matrix4().compose(new THREE.Vector3(anchor.x,centerY,anchor.z),new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),Math.atan2(nx,nz)),new THREE.Vector3(1,1,1));
  // shortcut: 후면 고정부와 하드웨어 치수는 추정이야. 후면 실측/허가된 상세 사진 확보 시 교체해.
  const box=(name,w,h,d,x,y,z)=>hardware.push({name,panelId:p.id,gmlId:b.gmlId,dimensionsEstimated:true,matrix:pose.clone().multiply(new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion(),new THREE.Vector3(w,h,d)))});
  box('casing',width+.08,height+.08,p.projection,0,0,p.projection/2);
  for(const side of[-1,1]){
   box('vertical-rim',.045,height+.08,.045,side*(width/2+.02),0,p.projection+.015);
   box('wall-mount',.075,.14,.12,side*width*.38,0,-.03);
  }
  for(const side of[-1,1])box('horizontal-rim',width,.045,.045,0,side*(height/2+.02),p.projection+.015);
  const material=new THREE.MeshBasicMaterial({color:'#ffffff',side:THREE.FrontSide,toneMapped:false});
  const mesh=new THREE.Mesh(new THREE.PlaneGeometry(width,height),material);mesh.name=p.id;
  mesh.matrixAutoUpdate=false;mesh.matrix.copy(pose).multiply(new THREE.Matrix4().makeTranslation(0,0,p.projection+.004));mesh.visible=false;
  mesh.userData={panelId:p.id,shopId:p.shopId,gmlId:b.gmlId,edgeIndex:f.edgeIndex,normal:[nx,0,nz],placementEstimated:true,photoMatched:true,nightTreatment:p.nightTreatment};
  root.add(mesh);panels.push({...p,mesh,frontPoint:[anchor.x,base,anchor.z],normal:[nx,nz],width,height});
 }
 for(let i=0;i<panels.length;i++)for(const q of panels.slice(0,i)){
  const p=panels[i];if(p.buildingGmlId===q.buildingGmlId&&p.front.edgeIndex===q.front.edgeIndex&&Math.min(p.front.to,q.front.to)>Math.max(p.front.from,q.front.from)&&Math.min(p.top,q.top)>Math.max(p.bottom,q.bottom))throw Error('동일 면의 추가 간판이 겹쳐');
 }
 const instances=new THREE.InstancedMesh(unitBox,steel,hardware.length);instances.name='expanded-signage-hardware';instances.castShadow=instances.receiveShadow=true;
 hardware.forEach((part,i)=>instances.setMatrixAt(i,part.matrix));instances.instanceMatrix.needsUpdate=true;instances.computeBoundingSphere();
 instances.userData.parts=hardware.map(({matrix,...part},instanceIndex)=>({...part,instanceIndex}));root.add(instances);
 root.userData={panels,failedPanels,texturedStoreIds:[],placementEstimated:true,notice:manifest.notice,metadata:{...manifest.summary,sourceGeometrySha256:manifest.sourceGeometrySha256,sourceManifests:manifest.sourceManifests,nightTreatment:'single-photo-brightness-only'},
  async loadTextures(loader){
   failedPanels.length=0;root.userData.texturedStoreIds=[];const hiddenMatrix=new THREE.Matrix4().makeScale(0,0,0);for(let i=0;i<hardware.length;i++)instances.setMatrixAt(i,hiddenMatrix);instances.instanceMatrix.needsUpdate=true;
   for(const p of panels){p.mesh.visible=false;p.mesh.material.map=null;p.dayTexture?.dispose();p.dayTexture=null;p.mesh.material.needsUpdate=true;}
   await Promise.all(panels.map(async p=>{
    try{
     const texture=await loader.loadAsync(new URL('./'+p.texture,import.meta.url).href);
     if(!(texture?.image?.width>0&&texture.image.height>0)){texture?.dispose?.();throw Error('사진 디코딩 실패');}
     texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=4;p.dayTexture=texture;
    }catch(error){p.loadError=String(error);}
   }));
   const failedStores=new Set(panels.filter(p=>!p.dayTexture).map(p=>p.shopId));
   for(const p of panels){
    if(!p.dayTexture){failedPanels.push(p.id);continue;}
    if(failedStores.has(p.shopId))continue;
    p.mesh.material.map=p.dayTexture;p.mesh.material.color.setScalar(1);p.mesh.material.needsUpdate=true;p.mesh.visible=true;delete p.loadError;
   }
   const shownPanels=new Set(panels.filter(p=>p.mesh.visible).map(p=>p.id));hardware.forEach((part,i)=>instances.setMatrixAt(i,shownPanels.has(part.panelId)?part.matrix:hiddenMatrix));instances.instanceMatrix.needsUpdate=true;instances.computeBoundingSphere();
   root.userData.texturedStoreIds=[...new Set(panels.filter(p=>p.mesh.visible&&p.coversText).map(p=>p.shopId))];
   return panels.filter(p=>p.mesh.visible).length;
  },
  update(timeSeconds,night){
   if(!Number.isFinite(timeSeconds))throw Error('유한한 시간이 필요해');
   // 별도 야간 현장사진 없이 같은 RGB의 밝기만 조정해. 점멸/현장 광도 복제는 아니야.
   for(const p of panels)if(p.mesh.visible)p.mesh.material.color.setScalar(night?1.12:1);
  }
 };
 return root;
}
