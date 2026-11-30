import * as THREE from './assets/vendor/three/build/three.module.js';
import {surfaceGeometry} from './namba-map-surfaces.mjs';
import {wheelPoint} from './namba-storefronts.mjs';
import {batchAvatarParts} from './namba-avatar-batching.mjs';
import {donkiHero} from './namba-donki-details.mjs';

export const donkiAssetMap=Object.freeze(Object.fromEntries(['donki-ebisu-relief.png','donki-banner.jpg','donki-main-sign.jpg','donki-front-louvers.jpg','donki-entrance.jpg'].map(n=>{const p='assets/namba-map/authorized-appearance/'+n;return[p,p];})));

// 절차형 금속 재료 스킨. 실제 벽면 사진이나 측후면 고증으로 집계하지 않는다.
function claddingMaterial(){
 const size=64,color=new Uint8Array(size*size*4),normal=new Uint8Array(size*size*4),roughness=new Uint8Array(size*size*4);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const i=(y*size+x)*4,seam=x<2||y===0,shade=seam?80:153+(x%16<2?-8:0);
  color.set([shade,shade-2,shade-8,255],i);normal.set([seam?110:128,128,254,255],i);roughness.set([seam?180:125,seam?180:125,seam?180:125,255],i);
 }
 const tex=p=>{const t=new THREE.DataTexture(p,size,size,THREE.RGBAFormat);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;return t;};
 const map=tex(color);map.colorSpace=THREE.SRGBColorSpace;
 return new THREE.MeshStandardMaterial({map,normalMap:tex(normal),roughnessMap:tex(roughness),normalScale:new THREE.Vector2(.18,.18),metalness:.62,roughness:.65,color:'#c4c1b6'});
}

export function createDonkiExterior(f,ground,materials={}){
 if(!f?.building||!Number.isFinite(ground))throw Error('돈키호테 공식 건물/지면이 필요합니다');
 const root=new THREE.Group();root.name='donki-oblong-wheel';
 const theta=Math.atan2(f.nx,f.nz),pose=new THREE.Matrix4().makeRotationY(theta);pose.setPosition(f.x,ground,f.z);const inverse=pose.clone().invert();
 const surfaces=f.building.surfaces.filter(s=>s.kind==='WallSurface'),geometries=[];
 for(const s of surfaces){
  const g=surfaceGeometry(s.rings);if(!g)throw Error('돈키호테 공식 벽면을 만들지 못했습니다');
  const p=g.attributes.position,n=g.attributes.normal,uv=[];
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i);uv.push((Math.abs(n.getX(i))>.7?z:x)/1.2,y/.75);
   p.setXYZ(i,x+n.getX(i)*.032,y,z+n.getZ(i)*.032);
  }
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.applyMatrix4(inverse);const triangles=g.index?g.toNonIndexed():g;if(triangles!==g)g.dispose();geometries.push(triangles);
 }
 const joined=new THREE.BufferGeometry();for(const key of ['position','normal','uv'])joined.setAttribute(key,new THREE.Float32BufferAttribute(geometries.flatMap(g=>Array.from(g.attributes[key].array)),key==='uv'?2:3));
 const wall=new THREE.Mesh(joined,claddingMaterial());geometries.forEach(g=>g.dispose());wall.name='donki-cladding';wall.userData={sourceSurfaceIds:surfaces.map(s=>s.sourceId),materialEvidence:'공식 사진 색/판재 구획을 참고한 절차형 금속 스킨; 측후면 재료 미검증'};wall.castShadow=wall.receiveShadow=true;root.add(wall);
 const gold=new THREE.MeshStandardMaterial({color:'#edbd24',metalness:.28,roughness:.46,emissive:'#d7a91b',emissiveIntensity:.06});
 const steel=new THREE.MeshStandardMaterial({color:'#606563',metalness:.76,roughness:.4}),black=new THREE.MeshStandardMaterial({color:'#212828',roughness:.66});
 const frame=new THREE.Group();root.add(frame);
 const box=(g,w,h,d,x,y,z,m)=>{const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);mesh.position.set(x,y,z);g.add(mesh);return mesh;};
 const rod=(a,b,r=.07,m=gold)=>{
  const p=new THREE.Vector3(...a),q=new THREE.Vector3(...b),v=q.clone().sub(p),mesh=new THREE.Mesh(new THREE.CylinderGeometry(r,r,v.length(),7),m);mesh.position.copy(p.add(q).multiplyScalar(.5));mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),v.normalize());frame.add(mesh);
 };
 // 설치치수는 정면 사진 비례 추정. 원본 건물의 지붕/단차를 덮는 새 상자는 만들지 않는다.
 const track=(rx,ry,z,r)=>{const points=Array.from({length:161},(_,i)=>{const[x,y]=wheelPoint(i/160,rx,ry,43.95);return new THREE.Vector3(x,y,z);});frame.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),200,r,7,true),gold));};
 track(9.5,32.24,1.8,.17);track(8.7,31.44,.8,.12);track(10.2,32.94,.8,.12);
 for(let i=0;i<80;i++){
  const a=wheelPoint(i/80,8.7,31.44,43.95),b=wheelPoint(i/80,10.2,32.94,43.95),c=wheelPoint((i+1)/80,8.7,31.44,43.95);
  rod([...a,.8],[...b,.8],.065);rod([...b,.8],[...c,.8],.055);const p=wheelPoint(i/80,9.5,32.24,43.95);rod([...p,.8],[...p,1.8],.065);
 }
 for(const x of[-9.5,9.5]){rod([x,0,.8],[x,22,.8],.22);rod([x,0,-1.1],[x,22,-1.1],.18);for(let y=1;y<21;y+=3){rod([x,y,.8],[x,y+3,-1.1],.09);rod([x,y,-1.1],[x,y+3,.8],.09);}}
 for(const y of[17,22,28,34,40,58,64,69]){rod([-8.7,y,.8],[8.7,y,.8],.09);if(y<64){rod([-8.7,y,.8],[0,y+4,.8],.07);rod([0,y+4,.8],[8.7,y,.8],.07);}}
 const centerRing=new THREE.Mesh(new THREE.TorusGeometry(2.65,.095,8,64),gold);centerRing.name='donki-center-ring';centerRing.position.set(0,48.5,1.05);centerRing.userData.placementEstimated=true;root.add(centerRing);
 for(let i=0;i<8;i++){const a=i*Math.PI/4,p=[Math.cos(a)*2.65,48.5+Math.sin(a)*2.65,1.05];rod(p,[0,48.5,1.05],.055);rod(p,[Math.cos(a)>=0?8.7:-8.7,48.5+(Math.sin(a)>=0?5.5:-5.5),.8],.065);}
 batchAvatarParts(frame);for(const m of frame.children)m.name=m.material===gold?'donki-front-frame':'donki-steel-frame';
 const sourceFront=surfaces.flatMap(s=>s.rings[0]).filter(p=>Math.abs(p[2]-f.z)<.6),frontWidth=sourceFront.length?Math.max(...sourceFront.map(p=>p[0]))-Math.min(...sourceFront.map(p=>p[0])):f.len;
 const entrance=new THREE.Group();entrance.name='donki-entrance';root.add(entrance);
 const floorMat=new THREE.MeshStandardMaterial({...materials.concrete_tile_facade,color:'#b1aaa0',roughness:.84});
 box(entrance,frontWidth-.35,.28,.48,0,3.72,.24,floorMat);box(entrance,frontWidth-.35,.16,.9,0,3.94,.45,new THREE.MeshStandardMaterial({color:'#923a30',roughness:.78}));
 box(entrance,5.7,2.9,.10,-12.45,1.65,.12,black);
 box(entrance,6.2,.16,.85,-12.45,3.92,.43,new THREE.MeshStandardMaterial({color:'#b34539',roughness:.73}));
 const lamp=new THREE.MeshStandardMaterial({color:'#eadbb5',emissive:'#f3c97b',emissiveIntensity:.04});box(entrance,frontWidth-.6,.07,.12,0,3.81,.81,lamp);
 const bodyGeometry=new THREE.CylinderGeometry(1.2,1.2,.9,24,1,true).rotateX(Math.PI/2).rotateX(.7),bodyMaterial=new THREE.MeshStandardMaterial({color:'#b52f28',metalness:.3,roughness:.3});
 const cabins=new THREE.InstancedMesh(bodyGeometry,bodyMaterial,32);cabins.name='donki-wheel-cabins';
 const window=new THREE.InstancedMesh(new THREE.SphereGeometry(1,24,14,0,Math.PI*2,0,Math.PI/2).rotateX(Math.PI/2).scale(1.045,1.045,.55).translate(0,0,.4).rotateX(.7),new THREE.MeshPhysicalMaterial({color:'#91b8c0',metalness:.05,roughness:.08,clearcoat:1,clearcoatRoughness:.09,transparent:true,opacity:.62,depthWrite:false}),32);window.name='donki-wheel-cabin-windows';
 const rim=new THREE.InstancedMesh(new THREE.TorusGeometry(1.12,.08,7,24).translate(0,0,.47).rotateX(.7),new THREE.MeshStandardMaterial({color:'#d4d1b9',metalness:.7,roughness:.24}),32);rim.name='donki-wheel-cabin-rims';
 const backs=new THREE.InstancedMesh(new THREE.BoxGeometry(1.5,.6,.15).translate(0,-.14,-.3),black,32);backs.name='donki-wheel-cabin-backs';
 const seats=new THREE.InstancedMesh(new THREE.BoxGeometry(1.6,.18,.55).translate(0,-.43,.05),black,32);seats.name='donki-wheel-cabin-seats';
 const shellBacks=new THREE.InstancedMesh(new THREE.CircleGeometry(1.2,24).translate(0,0,-.44).rotateX(.7),bodyMaterial,32);shellBacks.name='donki-wheel-cabin-shell-backs';
 const moving=[cabins,window,rim,backs,seats,shellBacks],bounds=new THREE.Box3(new THREE.Vector3(-10.85,43.95-32.24-1.35,.6),new THREE.Vector3(10.85,43.95+32.24+1.35,3.05));
 for(const m of moving){m.instanceMatrix=cabins.instanceMatrix;m.boundingBox=bounds.clone();m.boundingSphere=bounds.getBoundingSphere(new THREE.Sphere());m.castShadow=true;root.add(m);}
 // shortcut: 정면 윤곽·추정 깊이의 외피야. 측후면 자료/실측을 확보하면 분리 조각 메시로 교체해.
 const shape=new THREE.Shape(donkiHero.outline.map(([x,y])=>new THREE.Vector2(x*donkiHero.width,y*donkiHero.height)));
 const shell=new THREE.ExtrudeGeometry(shape,{depth:1.4,steps:1,bevelEnabled:true,bevelSegments:1,bevelSize:.06,bevelThickness:.06,curveSegments:1});
 let vertices=Array.from(shell.attributes.position.array);shell.dispose();
 for(let pass=0;pass<2;pass++){const divided=[];for(let i=0;i<vertices.length;i+=9){const a=vertices.slice(i,i+3),b=vertices.slice(i+3,i+6),c=vertices.slice(i+6,i+9),ab=a.map((v,k)=>(v+b[k])/2),bc=b.map((v,k)=>(v+c[k])/2),ca=c.map((v,k)=>(v+a[k])/2);for(const v of[a,ab,ca,ab,b,bc,ca,bc,c,ab,bc,ca])divided.push(...v);}vertices=divided;}
 const uv=[];for(let i=0;i<vertices.length;i+=3){const x=vertices[i]/donkiHero.width,y=vertices[i+1]/donkiHero.height,oval=(cx,cy,rx,ry)=>Math.exp(-2*((x-cx)**2/rx**2+(y-cy)**2/ry**2));vertices[i+2]*=(1.1+.65*oval(.02,.02,.34,.4)+.65*oval(.08,.28,.17,.15)+.5*oval(-.23,-.07,.2,.27)+.45*oval(.04,-.28,.34,.13))/1.4;uv.push(x+.5,y+.5);}
 const reliefGeometry=new THREE.BufferGeometry();reliefGeometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));reliefGeometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));reliefGeometry.computeVertexNormals();
 const sorted=[{position:[],normal:[],uv:[]},{position:[],normal:[],uv:[]}],normals=reliefGeometry.attributes.normal;
 for(let i=0;i<vertices.length/3;i++){const part=sorted[normals.getZ(i)>.2?0:1];part.position.push(...vertices.slice(i*3,i*3+3));part.normal.push(normals.getX(i),normals.getY(i),normals.getZ(i));part.uv.push(uv[i*2],uv[i*2+1]);}
 for(const key of ['position','normal','uv'])reliefGeometry.setAttribute(key,new THREE.Float32BufferAttribute([...sorted[0][key],...sorted[1][key]],key==='uv'?2:3));
 const frontCount=sorted[0].position.length/3;reliefGeometry.addGroup(0,frontCount,0);reliefGeometry.addGroup(frontCount,sorted[1].position.length/3,1);
 const reliefPhoto=new THREE.MeshStandardMaterial({color:'#fff',roughness:.88,metalness:0,emissive:'#ffffff',emissiveIntensity:.08});
 const relief=new THREE.Mesh(reliefGeometry,[reliefPhoto,new THREE.MeshStandardMaterial({color:'#8c8b80',roughness:.9})]);relief.name='donki-ebisu-relief';relief.position.set(0,26.2,1.5);relief.visible=false;relief.castShadow=true;relief.userData={photoTracedClosedShell:true,depthSurveyed:false,sourceSha256:donkiHero.sourceSha256};root.add(relief);
 const banner=new THREE.Mesh(new THREE.PlaneGeometry(17.6,17.6*52/384),new THREE.MeshBasicMaterial({color:'#fff',toneMapped:false}));banner.name='donki-reference-banner';banner.position.set(0,15.2,3.25);banner.visible=false;root.add(banner);
 const mainSign=new THREE.Mesh(new THREE.PlaneGeometry(21.6,2.7),new THREE.MeshStandardMaterial({color:'#fff',roughness:.55,emissive:'#fff',emissiveIntensity:.05}));mainSign.name='donki-main-sign';mainSign.position.set(0,5.4,.58);mainSign.visible=false;root.add(mainSign);
 const louvers=new THREE.Mesh(new THREE.PlaneGeometry(21.6,3.8),new THREE.MeshStandardMaterial({color:'#fff',roughness:.85}));louvers.name='donki-front-louvers';louvers.position.set(0,8.65,.35);louvers.visible=false;root.add(louvers);
 const stairs=new THREE.Group();stairs.name='donki-front-stairs';root.add(stairs);const recess=new THREE.MeshStandardMaterial({color:'#202a2c',roughness:.9}),railing=new THREE.MeshStandardMaterial({color:'#a3a5a2',metalness:.65,roughness:.45});
 for(const x of[-13.7,13.7])for(const y of[5.5,13,20.5,28,35.5]){box(stairs,4.3,5.5,.035,x,y+.8,.08,recess);box(stairs,4.55,.24,1,x,y-1.95,.5,floorMat);for(let j=0;j<16;j++)box(stairs,.035,.95,.035,x-2.05+j*.27,y-1.36,.98,railing);box(stairs,4.4,.045,.045,x,y-.87,.98,railing);for(let flight=0;flight<2;flight++){const sign=Math.sign(x)*(flight===0?1:-1);for(let step=0;step<14;step++)box(stairs,.28,.12,.65,x+sign*(-1.8+step*3.6/13),y-1.9+flight*3.75+step*3.75/14,.52+flight*.48,floorMat);const stringer=box(stairs,5.2,.10,.09,x,y+flight*3.75-.1,.88+flight*.48,railing);stringer.rotation.z=sign*Math.atan2(3.75,3.6);}}
 batchAvatarParts(stairs);
 const slats=new THREE.Group();slats.name='donki-louver-slats';root.add(slats);for(let y=6.9;y<10.5;y+=.18)box(slats,21.6,.045,.09,0,y,.4,railing);batchAvatarParts(slats);
 const entryPhoto=new THREE.Mesh(new THREE.PlaneGeometry(21.6,3.7),new THREE.MeshStandardMaterial({color:'#fff',roughness:.8,emissive:'#fff',emissiveIntensity:.1}));entryPhoto.name='donki-entrance-photo';entryPhoto.position.set(0,2.12,.19);entryPhoto.visible=false;root.add(entryPhoto);
 const photoParts=[relief,banner,mainSign,louvers,entryPhoto].map((mesh,i)=>({mesh,material:Array.isArray(mesh.material)?mesh.material[0]:mesh.material,path:Object.keys(donkiAssetMap)[i]})),matrix=new THREE.Matrix4(),textureErrors=[];
 const setNight=night=>{gold.emissiveIntensity=night?.5:.06;lamp.emissiveIntensity=night?.85:.04;reliefPhoto.color.setScalar(night?.9:1);reliefPhoto.emissiveIntensity=night?.35:.08;mainSign.material.emissiveIntensity=night?.8:.05;entryPhoto.material.emissiveIntensity=night?.65:.1;banner.material.color.setScalar(night?.92:1);};
 root.userData={buildingId:f.building.gmlId,placementEstimated:true,textureErrors,photoParts,obstacles:[-9.5,9.5].map(x=>({position:new THREE.Vector3(x,0,.8),radius:.23,points:[[x-.23,.57],[x+.23,.57],[x+.23,1.03],[x-.23,1.03]]})),
  notice:'確認済み写真の正面輪郭から作った推定外皮です。奥行き・取付寸法・側背面・現況は未検証です。撮影日と権利情報は出典をご覧ください。',
  setNight,update(seconds,night){if(!Number.isFinite(seconds))return;for(let i=0;i<32;i++){const[x,y]=wheelPoint(i/32+(seconds%900)/900,9.5,32.24,43.95);cabins.setMatrixAt(i,matrix.makeTranslation(x,y,1.8));}cabins.instanceMatrix.needsUpdate=true;setNight(night);},
  async loadTextures(loader){const owned=new Set(photoParts.flatMap(({material})=>[material.map,material.emissiveMap]).filter(Boolean));textureErrors.length=0;for(const {mesh,material}of photoParts){mesh.visible=false;material.map=null;material.emissiveMap=null;}
   const textures=await Promise.all(photoParts.map(async({path})=>{try{const t=await loader.loadAsync(path);if(t)owned.add(t);if(!(t?.image?.width>0&&t.image.height>0))throw Error('돈키호테 사진 디코딩 실패');t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;}catch(e){textureErrors.push({path,error:String(e)});return null;}}));
   if(textures.every(Boolean))for(let i=0;i<photoParts.length;i++){const {mesh,material}=photoParts[i];material.map=textures[i];if(material.emissive)material.emissiveMap=textures[i];material.needsUpdate=true;mesh.visible=true;}
   const retained=new Set(photoParts.map(({material})=>material.map));for(const texture of owned)if(!retained.has(texture))texture.dispose?.();
  }
 };
 root.userData.update(0,false);return root;
}
