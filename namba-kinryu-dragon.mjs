import * as THREE from './assets/vendor/three/build/three.module.js';

// 사진에서 보이는 정면을 재구성해. 뒷면·두께·세부 치수는 추정이고 측량 모델은 아니야.
export function createKinryuDragon(){
 const group=new THREE.Group();group.name='kinryu-dragon';
 const colors={skin:'#4c6043',scaleA:'#5d704c',scaleB:'#64754c',belly:'#a18f50',rim:'#615b36',bone:'#ded4aa',iris:'#46666a',dark:'#252a20',orb:'#bd3a27'};
 const materials=Object.fromEntries(Object.entries(colors).map(([name,color])=>{const m=new THREE.MeshStandardMaterial({color,roughness:name==='orb'?.44:.78,metalness:['belly','rim'].includes(name)?.12:0});m.name='kinryu-dragon-'+name;return [name,m];}));
 const bumpBytes=new Uint8Array(128*128);for(let y=0;y<128;y++)for(let x=0;x<128;x++)bumpBytes[y*128+x]=Math.round(128+29*Math.sin(x*.73+y*.19)+18*Math.sin(y*1.1-x*.31));
 const bump=new THREE.DataTexture(bumpBytes,128,128,THREE.RedFormat);bump.wrapS=bump.wrapT=THREE.RepeatWrapping;bump.magFilter=bump.minFilter=THREE.LinearFilter;bump.needsUpdate=true;for(const key of ['skin','scaleA','scaleB','belly','rim']){materials[key].bumpMap=bump;materials[key].bumpScale=.006;}
 const parts=[];
 function add(geometry,key,position=[0,0,0],scale=[1,1,1],rotation=[0,0,0]){const mesh=new THREE.Mesh(geometry,materials[key]);mesh.position.set(...position);mesh.scale.set(...scale);mesh.rotation.set(...rotation);parts.push(mesh);return mesh;}
 function sphere(key,position,scale){return add(new THREE.SphereGeometry(1,16,10),key,position,scale);}
 function curveTube(points,key,radius,segments=16,sides=7,taper=1){
  const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)),false,'centripetal');
  const geo=new THREE.TubeGeometry(curve,segments,1,sides,false),p=geo.attributes.position;
  for(let row=0;row<=segments;row++){
   const t=row/segments,c=curve.getPointAt(t),r=radius*(1-t*(1-taper));
   for(let col=0;col<=sides;col++){const i=row*(sides+1)+col;p.setXYZ(i,c.x+(p.getX(i)-c.x)*r,c.y+(p.getY(i)-c.y)*r,c.z+(p.getZ(i)-c.z)*r);}
  }
  geo.computeVertexNormals();add(geo,key);return curve;
 }
 // 긴 주둥이와 두개골을 불규칙 단면으로 만들어 둥근 장난감 머리를 피해.
 function loft(profiles,key,origin){
  const positions=[],indices=[],sides=20;
  for(const [x,y,ry,rz,z=0] of profiles)for(let j=0;j<sides;j++){const a=j*2*Math.PI/sides;positions.push(x,y+Math.cos(a)*ry,z+Math.sin(a)*rz);}
  for(let i=0;i<profiles.length-1;i++)for(let j=0;j<sides;j++){const a=i*sides+j,b=i*sides+(j+1)%sides,c=a+sides,d=b+sides;indices.push(a,c,b,b,c,d);}
  for(const end of [0,profiles.length-1]){const [x,y,,,z=0]=profiles[end],center=positions.length/3;positions.push(x,y,z);for(let j=0;j<sides;j++){const a=end*sides+j,b=end*sides+(j+1)%sides;indices.push(...(end===0?[center,a,b]:[center,b,a]));}}
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geo.setIndex(indices);geo.computeVertexNormals();return add(geo,key,origin);
 }
 const bodyPoints=[[-2.25,6,.85],[-1.3,6.65,.65],[.05,6.8,.57],[.6,6.25,.55],[.4,5.25,.65],[.45,4.4,.8],[1.1,4.25,.7],[1.8,4.7,.45],[2.1,5.45,.22],[2.42,5.5,.12]];
 const body=curveTube(bodyPoints,'skin',.34,90,14,.48);
 function frame(t){const p=body.getPointAt(t),tangent=body.getTangentAt(t),n=new THREE.Vector3(-tangent.y,tangent.x,0).normalize(),b=new THREE.Vector3().crossVectors(tangent,n).normalize();return {p,tangent,n,b,r:.34*(1-.52*t)};}
 // 작은 비늘도 표면 그림이 아닌 두께가 있는 방패형 메시야.
 function bellyPlate(t){
  const positions=[],indices=[],rows=3,cols=9,count=rows*cols;
  for(const depth of [.009,-.006])for(let row=0;row<rows;row++){const u=row/(rows-1),f=frame(Math.max(0,Math.min(1,t+(u-.5)*.95/38))),r=f.r+depth+.012*Math.sin(u*Math.PI);for(let col=0;col<cols;col++){const a=1.8+col/(cols-1)*1.9,p=f.p.clone().addScaledVector(f.n,Math.cos(a)*r).addScaledVector(f.b,Math.sin(a)*r);positions.push(...p.toArray());}}
  for(let row=0;row<rows-1;row++)for(let col=0;col<cols-1;col++){const a=row*cols+col,b=a+1,c=a+cols,d=c+1;indices.push(a,b,c,b,d,c,a+count,c+count,b+count,b+count,c+count,d+count);}
  const boundary=[...Array.from({length:cols},(_,i)=>i),...Array.from({length:rows-1},(_,i)=>(i+1)*cols+cols-1),...Array.from({length:cols-1},(_,i)=>(rows-1)*cols+cols-2-i),...Array.from({length:rows-2},(_,i)=>(rows-2-i)*cols)];
  for(let i=0;i<boundary.length;i++){const a=boundary[i],b=boundary[(i+1)%boundary.length];indices.push(b,a,a+count,b,a+count,b+count);}
  const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setIndex(indices);geometry.computeVertexNormals();add(geometry,'belly');
 }
 const shield=new THREE.BufferGeometry();shield.setAttribute('position',new THREE.Float32BufferAttribute([-.11,-.1,0,.11,-.1,0,.14,.02,0,0,.17,0,-.14,.02,0,0,0,.045,0,0,-.018],3));
 const shieldIndex=[];for(let j=0;j<5;j++)shieldIndex.push(5,j,(j+1)%5,6,(j+1)%5,j);shield.setIndex(shieldIndex);shield.computeVertexNormals();
 for(let row=0;row<38;row++){
  const t=(row+.5)/38,{p,tangent,n,b,r}=frame(t);
  for(let col=0;col<11;col++){
   const angle=(col+(row%2)*.5)*Math.PI*2/11;
   if(Math.cos(angle)<-.38)continue;
   const radial=n.clone().multiplyScalar(Math.cos(angle)).addScaledVector(b,Math.sin(angle)),side=new THREE.Vector3().crossVectors(tangent,radial).normalize();
   const rotation=new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(side,tangent,radial));
   const position=p.clone().addScaledVector(radial,r-.015),size=r/.34;
   const rim=add(shield,'rim',position.toArray(),[size*.9,1.01,size*.8]);rim.quaternion.copy(rotation);
   const plate=add(shield,(row+col*3)%5===0?'scaleB':'scaleA',position.clone().addScaledVector(radial,.008).toArray(),[size*.8,.91,size*.8]);plate.quaternion.copy(rotation);
  }
  // 안쪽 금갈색 배판은 살짝 부푼 실제 형상으로 띠를 나눠.
  bellyPlate(t);
  if(row%2===0){const a=p.clone().addScaledVector(n,r*.82),tip=p.clone().addScaledVector(n,r+.23).addScaledVector(tangent,.08);curveTube([a.toArray(),a.clone().lerp(tip,.5).addScaledVector(b,-.025).toArray(),tip.toArray()],'rim',.065,7,6,.04);}
 }
 const head=[-2.75,5.7,1.05];
 loft([[.5,.11,.22,.26],[.22,.1,.4,.36],[-.18,.02,.33,.34],[-.55,-.11,.18,.29],[-1,-.14,.12,.24],[-1.25,-.1,.09,.2]],'skin',head);
 loft([[.14,-.25,.11,.25],[-.35,-.35,.15,.27],[-.85,-.38,.13,.24],[-1.13,-.29,.07,.17]],'dark',head);
 loft([[.16,-.4,.09,.22],[-.15,-.49,.07,.24],[-.55,-.55,.055,.25],[-.95,-.46,.04,.21],[-1.16,-.35,.025,.13]],'skin',head);
 sphere('belly',[head[0]-.78,head[1]-.31,head[2]+.045],[.35,.11,.17]);
 for(const z of [-1,1]){
  sphere('skin',[head[0]-.22,head[1]+.21,head[2]+z*.28],[.16,.125,.095]);
  for(let row=0;row<5;row++)for(let col=0;col<4;col++){const x=.22-row*.1,y=(col-1.5)*.14+.06;if(x<-.08&&y>.1)continue;const depth=.34*Math.sqrt(1-((y-.06)/.34)**2);add(shield,'scaleA',[head[0]+x,head[1]+y,head[2]+z*(depth+.012)],[.4,.47,.5],[0,z<0?Math.PI:0,-Math.PI/2]);}
  curveTube([[head[0]-1.19,head[1]-.17,head[2]+z*.19],[head[0]-.68,head[1]-.22,head[2]+z*.28],[head[0]-.2,head[1]-.15,head[2]+z*.3]],'belly',.018,14,6,.7);
  sphere('bone',[head[0]-.22,head[1]+.21,head[2]+z*.337],[.105,.09,.048]);
  sphere('iris',[head[0]-.245,head[1]+.21,head[2]+z*.383],[.058,.065,.024]);
  sphere('dark',[head[0]-.255,head[1]+.21,head[2]+z*.407],[.027,.045,.012]);
  const brow=sphere('skin',[head[0]-.2,head[1]+.31,head[2]+z*.34],[.23,.065,.075]);brow.rotation.z=-.25;
  sphere('dark',[head[0]-1.05,head[1]-.03,head[2]+z*.205],[.065,.025,.025]);
  curveTube([[head[0]+.14,head[1]+.39,head[2]+z*.17],[head[0]+.03,head[1]+.95,head[2]+z*.26],[head[0]-.1,head[1]+1.4,head[2]+z*.16]],'belly',.047,18,7,.035);
  curveTube([[head[0]-1.08,head[1]-.13,head[2]+z*.22],[head[0]-1.4,head[1]+.05,head[2]+z*.42],[head[0]-1.27,head[1]+.5,head[2]+z*.3]],'bone',.018,15,6,.08);
  curveTube([[head[0]-.8,head[1]-.43,head[2]+z*.2],[head[0]-1.35,head[1]-.53,head[2]+z*.3],[head[0]-1.22,head[1]-.78,head[2]+z*.28]],'rim',.024,13,6,.12);
  for(const x of [-.36,-.78])curveTube([[head[0]+x,head[1]-.18,head[2]+z*.24],[head[0]+x-.025,head[1]-.34,head[2]+z*.26],[head[0]+x-.08,head[1]-.39,head[2]+z*.24]],'bone',.037,7,6,.025);
 }
 // 머리 뒤 부채형 장식도 양쪽에 두께가 있는 메시로 만들어.
 for(const z of [-.19,.19])for(let i=0;i<6;i++){
  const shape=new THREE.Shape();shape.moveTo(-.11,-.1);shape.quadraticCurveTo(.3,-.32,.8,.04);shape.quadraticCurveTo(.35,.2,.05,.2);shape.closePath();
  add(new THREE.ExtrudeGeometry(shape,{depth:.065,bevelEnabled:true,bevelSize:.018,bevelThickness:.018,bevelSegments:1,curveSegments:4}),'scaleA',[head[0]+.12,head[1]+.12,head[2]+z],[1,1,1],[0,0,-.65+i*.37]);
 }
 const arms=[[[.42,4.82,.91],[-.05,4.6,1.18],[.32,4.28,1.43]],[[.4,4.48,.82],[-.4,4.08,1.03],[-.85,4.32,1.14]],[[1.65,4.73,.48],[1.97,4.3,.74],[2.18,4.33,.87]]];
 for(const arm of arms){
  curveTube(arm,'skin',.115,16,9,.65);const hand=new THREE.Vector3(...arm.at(-1));sphere('scaleA',hand.toArray(),[.14,.09,.15]);
  for(let finger=0;finger<3;finger++){
   const a=hand.clone().add(new THREE.Vector3((finger-1)*.12,-.01,.07)),b=a.clone().add(new THREE.Vector3(-.05,-.12,.13)),tip=b.clone().add(new THREE.Vector3(-.015,-.05,-.1));
   curveTube([a.toArray(),a.clone().lerp(b,.6).toArray(),b.toArray()],'skin',.035,6,6,.5);curveTube([b.toArray(),b.clone().lerp(tip,.55).add(new THREE.Vector3(0,0,.035)).toArray(),tip.toArray()],'bone',.025,6,6,.015);
  }
 }
 sphere('orb',[.4,4,1.28],[.35,.35,.35]);
 // 정적 부품은 재질별로 묶어. 사진·알파 데칼은 쓰지 않아.
 const buckets=new Map();for(const part of parts){part.updateMatrix();const geometry=part.geometry.index?part.geometry.toNonIndexed():part.geometry.clone();geometry.applyMatrix4(part.matrix);let bucket=buckets.get(part.material);if(!bucket){bucket={position:[],normal:[]};buckets.set(part.material,bucket);}for(const key of ['position','normal'])bucket[key].push(...geometry.attributes[key].array);geometry.dispose();part.geometry.dispose();}
 for(const [material,arrays] of buckets){const geometry=new THREE.BufferGeometry();for(const key of ['position','normal'])geometry.setAttribute(key,new THREE.Float32BufferAttribute(arrays[key],3));const p=geometry.attributes.position,colors=new Float32Array(p.count*3),uv=new Float32Array(p.count*2);for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),shade=.9+.065*Math.sin(x*17+y*9+z*13)+.035*Math.sin(x*41-y*23);colors.set([shade,shade,shade*.96],i*3);uv.set([x/.65,y/.65],i*2);}geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));material.vertexColors=true;const mesh=new THREE.Mesh(geometry,material);mesh.name=material.name;mesh.castShadow=mesh.receiveShadow=true;group.add(mesh);}
 group.userData={referenceType:'사진 참고 3D 재구성',tailState:'2024-08-23 철거된 돌출 꼬리 제외',parts:['body','head','horns','whiskers','limbs','claws','scales','orb'],headAnchor:head,bodyAnchor:[-.55,6.8,.65],estimatedDimensions:true};return group;
}
