import * as THREE from './assets/vendor/three/build/three.module.js';
import {facadeAnchor} from './namba-storefronts.mjs';
export function createEbisubashiFrontages(data,manifest,heightAt){
 const root=new THREE.Group();root.name='ebisubashi-photo-frontages';const panels=[],failedPanels=[],steel=new THREE.MeshStandardMaterial({color:'#343d40',metalness:.68,roughness:.45}),interior=new THREE.MeshStandardMaterial({color:'#6e5c38',emissive:'#ffd49a',roughness:.38,emissiveIntensity:0}),unitBox=new THREE.BoxGeometry(1,1,1);
 const box=(parent,w,h,d,m,x,y,z,name='',panelId=null)=>{const o=new THREE.Mesh(unitBox,m);o.scale.set(w,h,d);o.position.set(x,y,z);o.name=name;o.userData.panelId=panelId;o.castShadow=o.receiveShadow=true;parent.add(o);return o;};
 const buildings=new Map();
 for(const p of manifest.panels.filter(p=>p.id!=='glico')){
  const b=data.buildings.find(b=>b.gmlId===p.buildingGmlId);if(!b||![p.bottom,p.top].every(Number.isFinite)||p.top<=p.bottom)throw Error('사진 입면의 건물·높이가 유효하지 않아');
  const front=facadeAnchor(b,-1),g=new THREE.Group();g.name=p.id;g.position.set(front.x+front.nx*.17,0,front.z+front.nz*.17);g.rotation.y=Math.atan2(front.nx,front.nz);g.userData={gmlId:b.gmlId,placementEstimated:true};root.add(g);
  const w=p.width??front.len*.94,h=p.top-p.bottom,y=(p.top+p.bottom)/2;
  box(g,w+.10,h+.10,.28,steel,0,y,0,'cabinet',p.id);
  for(const [side,s]of[['left',-1],['right',1]]){
   box(g,.05,h+.10,.06,steel,s*(w/2+.025),y,.17,'rim-'+side,p.id);
   const mountDepth=p.top>b.baseY+b.height.meters?.19:.04;
   box(g,.10,.14,mountDepth,steel,s*w*.43,y,-.14-mountDepth/2,'wall-mount-'+side,p.id);
  }
  for(const [side,yy]of[['top',p.top+.025],['bottom',p.bottom-.025]])box(g,w,.05,.06,steel,0,yy,.17,'rim-'+side,p.id);
  const m=new THREE.MeshBasicMaterial({color:'#314761',toneMapped:false});
  const mesh=new THREE.Mesh(new THREE.PlaneGeometry(w,h),m);mesh.position.set(0,y,.151);mesh.name=p.id+'-photo';g.add(mesh);
  panels.push({...p,mesh});buildings.set(b.gmlId,{b,front,top:Math.max(buildings.get(b.gmlId)?.top??-Infinity,p.top)});
 }
 for(const {b,front,top}of buildings.values()){
  const base=b.baseY+b.height.meters,w=front.len*.94;
  if(top>base){
   // shortcut: 고정부·치수는 사진 참고 추정이야. 후면 실측 자료 확보 시 교체해.
   const support=new THREE.Group();support.name='estimated-roof-support-'+b.gmlId;support.position.set(front.x+front.nx*.17,0,front.z+front.nz*.17);support.rotation.y=Math.atan2(front.nx,front.nz);support.userData={gmlId:b.gmlId,placementEstimated:true};root.add(support);
   for(const x of[-w*.43,w*.43])box(support,.10,top-base,.12,steel,x,(top+base)/2,-.32,'roof-upright');
   for(let yy=base+.6;yy<top;yy+=1.8)box(support,w,.065,.12,steel,0,yy,-.34,'roof-crossrail');
  }
  const g=new THREE.Group();g.name='estimated-ground-front-'+b.gmlId;g.position.set(front.x+front.nx*.06,0,front.z+front.nz*.06);g.rotation.y=Math.atan2(front.nx,front.nz);root.add(g);
  const y=heightAt(front.x+front.nx*.5,front.z+front.nz*.5);if(!Number.isFinite(y))throw Error('입구 지형 높이가 없어');
  box(g,w,2.7,.06,interior,0,y+1.4,0);for(let x=-w/2;x<=w/2;x+=w/6)box(g,.055,2.8,.10,steel,x,y+1.4,.06,'ground-mullion');for(const yy of[.05,2.8])box(g,w,.07,.12,steel,0,y+yy,.07,'ground-transom');box(g,w,.12,.65,steel,0,y+2.9,.22,'ground-canopy');
 }
 root.updateMatrixWorld(true);const hardware=[];root.traverse(o=>{if(o.isMesh&&o.material===steel)hardware.push(o);});
 const instances=new THREE.InstancedMesh(unitBox,steel,hardware.length);instances.name='frontage-steel-hardware';instances.castShadow=instances.receiveShadow=true;instances.userData.parts=[];
 hardware.forEach((o,i)=>{instances.setMatrixAt(i,o.matrixWorld);instances.userData.parts.push({name:o.name,panelId:o.userData.panelId,gmlId:o.parent.userData.gmlId??null,instanceIndex:i});o.parent.remove(o);});instances.instanceMatrix.needsUpdate=true;instances.computeBoundingSphere();root.add(instances);
 root.userData={panels,failedPanels,placementEstimated:true,notice:manifest.notice,
  async loadTextures(loader){await Promise.all(panels.map(async p=>{try{const maps=await Promise.all(['day','night'].map(async mode=>{const t=await loader.loadAsync(new URL('./'+p.textures[mode],import.meta.url).href);if(!(t.image?.width>0&&t.image?.height>0))throw Error('사진 디코딩 실패');t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;}));[p.dayTexture,p.nightTexture]=maps;p.mesh.material.color.set('#fff');p.mesh.material.map=p.dayTexture;p.mesh.material.needsUpdate=true;}catch{failedPanels.push(p.id);}}));return panels.length-failedPanels.length;},
  update(time,night){if(!Number.isFinite(time))throw Error('유한한 시간이 필요해');for(const p of panels){if(!p.dayTexture||!p.nightTexture)continue;const m=p.mesh.material,t=night?p.nightTexture:p.dayTexture;if(m.map!==t){m.map=t;m.needsUpdate=true;}m.color.setScalar(night?1.15:1);}interior.emissiveIntensity=night?1.25:.10;}
 };
 return root;
}
