import * as THREE from './assets/vendor/three/build/three.module.js';
import {blenderKitGeometry} from './assets/namba-map/street-furniture/blender-kit.mjs';

export function facadeAnchor(building,direction,pin=building?.center){
 if(!building||!pin)throw new Error('공식 점포 건물이나 위치가 없어');
 const points=building.points;let area=0,best=null;
 for(let i=0;i<points.length-1;i++)area+=points[i][0]*points[i+1][1]-points[i+1][0]*points[i][1];
 for(let i=0;i<points.length-1;i++){
  const a=points[i],b=points[i+1],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz),s=area>0?1:-1;
  if(len<4)continue;const nx=dz/len*s,nz=-dx/len*s;if(nz*direction<.7)continue;
  const t=Math.max(0,Math.min(1,((pin[0]-a[0])*dx+(pin[1]-a[1])*dz)/(len*len))),x=a[0]+t*dx,z=a[1]+t*dz,distance=(x-pin[0])**2+(z-pin[1])**2;
  if(!best||distance<best.distance)best={x:x+nx*.05,z:z+nz*.05,nx,nz,len,distance,building};
 }
 if(!best)throw new Error('공식 점포의 정면을 찾지 못했어');return best;
}

// 공식 사진의 긴 직선 레일과 둥근 양 끝. 폭은 사진 비례 추정이며 등거리로 이동해.
export function wheelPoint(phase,rx,ry,center){
 const straight=2*(ry-rx),arc=Math.PI*rx,total=2*(straight+arc),half=ry-rx;
 let s=((phase%1+1)%1)*total;
 if(s<straight)return [rx,center+half-s];s-=straight;
 if(s<arc){const a=s/rx;return [rx*Math.cos(a),center-half-rx*Math.sin(a)];}s-=arc;
 if(s<straight)return [-rx,center-half+s];s-=straight;
 const a=s/rx;return [-rx*Math.cos(a),center+half+rx*Math.sin(a)];
}

function kit(name){
 const group=new THREE.Group();group.name=name;
 const colors={wood:'#694a30',bamboo:'#c7a56d',plaster:'#bdb39a',tile:'#59615c',stone:'#5e625b',cloth:'#ded8bc',leaves:'#577747',dark:'#272a24',red:'#a72e24',cream:'#e8dfc8',steel:'#838a86',warm:'#f1cd86'};
 const materials=Object.fromEntries(Object.entries(colors).map(([key,color])=>{const m=new THREE.MeshStandardMaterial({color,roughness:key==='steel'?.4:.85,metalness:key==='steel'?.65:0});m.name=name+'-'+key;return [key,m];}));
 materials.leaves.side=THREE.DoubleSide;materials.warm.emissive.set('#d7a75b');materials.warm.emissiveIntensity=.22;
 function add(g,key,x=0,y=0,z=0,rx=0,ry=0,rz=0){const m=new THREE.Mesh(g,materials[key]);m.position.set(x,y,z);m.rotation.set(rx,ry,rz);group.add(m);return m;}
 function box(key,w,h,d,x,y,z){return add(new THREE.BoxGeometry(w,h,d),key,x,y,z);}
 function rod(key,a,b,r=.035){const start=new THREE.Vector3(...a),end=new THREE.Vector3(...b),d=end.clone().sub(start);const mesh=add(new THREE.CylinderGeometry(r,r,d.length(),7),key,...start.clone().add(end).multiplyScalar(.5).toArray());mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());return mesh;}
 function finish(){
  // 정적 입면을 재질별로 묶어 기와·목재 격자가 드로우콜을 늘리지 않게 해.
  group.updateMatrixWorld(true);const buckets=new Map();
  for(const mesh of group.children){const g=mesh.geometry.index?mesh.geometry.toNonIndexed():mesh.geometry.clone();g.applyMatrix4(mesh.matrixWorld);let bucket=buckets.get(mesh.material);if(!bucket){bucket={position:[],normal:[]};buckets.set(mesh.material,bucket);}for(const key of ['position','normal'])bucket[key].push(...g.attributes[key].array);g.dispose();mesh.geometry.dispose();}
  group.clear();for(const [material,arrays] of buckets){const geometry=new THREE.BufferGeometry();for(const key of ['position','normal'])geometry.setAttribute(key,new THREE.Float32BufferAttribute(arrays[key],3));const mesh=new THREE.Mesh(geometry,material);mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh);}return group;
 }
 return {group,materials,add,box,rod,finish};
}

export function createImaiStorefront(){
 const {box,rod,add,finish}=kit('imai-storefront');
 box('plaster',5.4,3.1,.09,0,1.55,.05);
 box('stone',5.4,.24,.16,0,.12,.13);
 box('dark',1.2,2.32,.06,.25,1.28,.14);
 for(const x of[-.4,.9])box('wood',.11,2.55,.18,x,1.4,.24);
 for(const y of[.4,.67,.94,1.21,1.48,2.4])box('wood',1.24,.065,.12,.25,y,.27);
 for(const x of[-.13,.25,.63])box('wood',.035,.86,.08,x,1.84,.25);
 box('warm',1.1,.78,.025,.25,1.86,.18);
 for(let i=0;i<4;i++){
  const cloth=new THREE.PlaneGeometry(.303,.86,3,5),p=cloth.attributes.position;
  for(let v=0;v<p.count;v++)p.setZ(v,.022*Math.sin(p.getX(v)*28+i));cloth.computeVertexNormals();
  add(cloth,'cloth',-.22+i*.315,2.16,.33);
 }
 for(const x of[-2.4,-2,-1.6,-1.2,-.8])box('wood',.035,1.95,.08,x,1.39,.18);
 for(const y of[.55,.89,1.23,1.57,1.91,2.25])box('wood',1.85,.035,.08,-1.6,y,.19);
 box('cream',1.8,1.85,.03,-1.6,1.38,.12);
 box('wood',.62,.94,.15,-.72,2.1,.28);box('warm',.49,.8,.02,-.72,2.1,.37);
 box('wood',5.5,.13,1.16,0,2.82,.48);
 box('plaster',5.5,.13,1.24,0,2.95,.48);
 const roof=new THREE.PlaneGeometry(5.5,1.2,96,12),roofPositions=roof.attributes.position;
 for(let i=0;i<roofPositions.count;i++){const x=roofPositions.getX(i),z=roofPositions.getY(i)+.6;roofPositions.setXYZ(i,x,3.62-.45*z+.045*Math.cos(x*Math.PI*2/.225),z);}for(let i=0;i<roof.index.count;i+=3){const b=roof.index.getX(i+1);roof.index.setX(i+1,roof.index.getX(i+2));roof.index.setX(i+2,b);}roof.computeVertexNormals();add(roof,'tile');
 // 사진에서 확인한 양쪽 대나무 안내판. 메뉴 글씨는 복제하지 않아.
 for(const [cx,w,h] of[[-1.85,1.12,2.05],[2.14,.48,2.15]]){
  for(const dx of[-w/2,w/2])rod('bamboo',[cx+dx,.12,1.2],[cx+dx,h,1.2],.05);
  box('cream',w-.1,.82,.055,cx,h-.66,1.19);
  for(const y of[.15,h-1.13,h-.18,h])rod('bamboo',[cx-w/2-.08,y,1.2],[cx+w/2+.08,y,1.2],.04);
  for(let x=cx-w/2;x<=cx+w/2;x+=.15)rod('bamboo',[x,.2,1.2],[x,h-1.1,1.2],.018);
  for(let i=0;i<4;i++)rod('bamboo',[cx-w/2-.12,h+.02,1.03+i*.11],[cx+w/2+.12,h+.02,1.03+i*.11],.035);
 }
 for(let i=0;i<4;i++)add(new THREE.CylinderGeometry(.32,.4,.065,7),'stone',.25,.04,.42+i*.27);
 // 둥근 장난감 나무 대신 가는 가지에서 늘어지는 버들잎을 배치해.
 rod('wood',[1.28,.03,.79],[1.5,4.45,.67],.065);
 for(let branch=0;branch<36;branch++){
  const a=branch*2.399,end=[1.2+Math.sin(a)*1.05,4.05+(branch%3)*.22,.65+Math.cos(a)*.32];
  if(branch%6===0)rod('wood',[1.43,3.2,.7],end,.015);
  for(let leaf=0;leaf<(end[0]<.95?18:27);leaf++){
   const y=end[1]-leaf*.09,x=end[0]+Math.sin(leaf*.75+branch)*.08,z=end[2]+Math.cos(leaf*.6+branch)*.05;
   rod('leaves',[x,y,z],[x+.03,y-.12,z],.004);
   add(new THREE.PlaneGeometry(.038,.26),'leaves',x+.02,y-.08,z,.1,branch*.6,Math.sin(leaf)*.24);
  }
 }
 add(new THREE.CylinderGeometry(.22,.18,.38,12),'dark',-1,.2,.73);
 for(let i=0;i<18;i++){const a=i*2.399;rod('wood',[-1,.35,.73],[-1+Math.sin(a)*.22,.6+(i%4)*.12,.73+Math.cos(a)*.16],.009);const leaf=add(new THREE.SphereGeometry(1,8,5),'leaves',-1+Math.sin(a)*.24,.68+(i%4)*.12,.73+Math.cos(a)*.18);leaf.scale.set(.12,.035,.18);leaf.rotation.z=a;}
 return finish();
}

export function createKinryuStorefront(){
 const {group,box,rod,add,finish}=kit('kinryu-storefront');const obstacles=[];
 const blenderParts=['kinryuCanopy','counterEdge','ramenBowl'];
 const parts=Object.fromEntries(blenderParts.map(name=>[name,blenderKitGeometry(name).clone()]));
 add(parts.kinryuCanopy,'red',0,3.08,.51).scale.set(8.25,1,1);
 box('steel',8.32,.045,.07,0,2.98,1.24);
 box('dark',8.15,2.72,.06,0,1.4,.06);
 for(const x of [-2.36,2.14]){
  box('wood',3.68,2.08,.045,x,1.48,.13);
  box('dark',3.46,1.17,.052,x,1.66,.17);
  box('steel',3.50,.08,.24,x,1.04,.26);
  for(const dx of [-1.69,-.56,.56,1.69])box('steel',.038,1.19,.085,x+dx,1.65,.22);
  for(const dx of [-1.20,0,1.18]){
   box('cream',.55,.41,.018,x+dx,2.46,.22);
   for(const y of [2.39,2.46,2.53])box('red',.36,.021,.022,x+dx,y,.238);
  }
 }
 add(parts.counterEdge,'wood',-.65,.96,.42).scale.set(5.95,.10,.44);
 for(const x of [-3.15,-2.54,-1.12,-.59,.7,1.07]){
  add(parts.ramenBowl,'cream',x,1.01,.48).scale.setScalar(.17);
  add(new THREE.CylinderGeometry(.082,.082,.016,14),'bamboo',x,1.077,.48);
 }
 for(const x of [-2.86,-1.44,.57,2.64]){
  rod('steel',[x,2.66,.65],[x,2.83,.65],.016);
  add(new THREE.CylinderGeometry(.105,.15,.11,16),'dark',x,2.605,.65);
  add(new THREE.SphereGeometry(.057,12,8),'warm',x,2.54,.65);
 }
 for(const x of[-4.05,0,4.05])box('red',.13,3.15,.18,x,1.58,.86);
 box('red',8.15,.62,.15,0,.36,.3);
 for(const [x,z] of[[-2.5,1.1],[.2,1.1],[2.7,.9]]){
  const table=box('wood',1.85,.11,.75,x,.67,z);
  for(const dx of[-.68,.68])for(const dz of[-.23,.23])rod('dark',[x+dx,.08,z+dz],[x+dx,.6,z+dz],.025);
  const bench=box('bamboo',1.8,.09,.43,x,.34,z+.48);
  // 실제 좌석 외곽을 써서 축척된 테이블 사이의 좁은 통로까지 막지 않아.
  for(const mesh of[table,bench]){const {width:w,depth:d}=mesh.geometry.parameters;obstacles.push({position:new THREE.Vector3(mesh.position.x,0,mesh.position.z),radius:Math.hypot(w,d)/2,points:[[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,z])=>[mesh.position.x+x*w/2,mesh.position.z+z*d/2])});}
  for(const dx of[-.65,.65])rod('dark',[x+dx,.03,z+.48],[x+dx,.3,z+.48],.025);
 }
 box('cream',.88,1.65,.48,1.45,.87,.5);box('dark',.59,.5,.02,1.45,1.23,.76);
 for(let row=0;row<5;row++)for(let col=0;col<3;col++)box('warm',.105,.055,.018,1.25+col*.19,1.42-row*.1,.78);
 box('steel',.5,.13,.025,1.45,.4,.78);
 box('red',.88,4.1,.36,3.37,5.4,.48);
 box('steel',.035,4.12,.03,2.91,5.4,.68);box('steel',.035,4.12,.03,3.83,5.4,.68);
 for(const x of[-3,-1.8,-.6,.6,1.8,3])add(new THREE.SphereGeometry(.045,8,5),'warm',x,2.77,1.02);
 group.userData.obstacles=obstacles;group.userData.blenderParts=blenderParts;return finish();
}
