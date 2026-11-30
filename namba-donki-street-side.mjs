import * as THREE from './assets/vendor/three/build/three.module.js';
import {batchAvatarParts} from './namba-avatar-batching.mjs';

// shortcut: 北面の割当・寸法は写真とLOD2による推定。独立した方位/取付実測で更新する。
export function createDonkiStreetSide(f,ground){
 if(!f?.building||f.nz>-.7||!Number.isFinite(ground))throw Error('돈키호테 북측 공식 면과 지면이 필요합니다');
 const points=f.building.surfaces.filter(s=>s.kind==='RoofSurface').flatMap(s=>s.rings.flat()).filter(p=>Math.abs((p[0]-f.x)*f.nx+(p[2]-f.z)*f.nz)<.2);
 const roofHeight=Math.max(...points.map(p=>p[1]))-ground,w=f.len;if(!(roofHeight>7&&w>10))throw Error('돈키호테 북측 지붕 경계를 찾지 못했습니다');
 const root=new THREE.Group();root.name='donki-street-side';root.position.set(f.x,ground,f.z);root.rotation.y=Math.atan2(f.nx,f.nz);
 const grey=new THREE.MeshStandardMaterial({color:'#939997',metalness:.45,roughness:.68}),dark=new THREE.MeshStandardMaterial({color:'#505856',metalness:.65,roughness:.65}),steel=new THREE.MeshStandardMaterial({color:'#adb4b2',metalness:.7,roughness:.4}),red=new THREE.MeshStandardMaterial({color:'#ad2331',roughness:.85});
 const group=name=>{const g=new THREE.Group();g.name=name;root.add(g);return g;};
 const box=(g,x,y,z,sx,sy,sz,m)=>{const mesh=new THREE.Mesh(new THREE.BoxGeometry(sx,sy,sz),m);mesh.position.set(x,y,z);g.add(mesh);return mesh;};
 const entrance=group('donki-street-entrance'),interior=new THREE.MeshStandardMaterial({color:'#161d1b',roughness:.95});box(entrance,w*.20,1.55,.17,w*.22,3.1,.025,interior);for(const x of[w*.09,w*.31])box(entrance,x,1.55,.57,.18,3.1,.85,grey);box(entrance,w*.20,3.02,.57,w*.22,.16,.85,grey);batchAvatarParts(entrance);
 const panels=group('donki-street-panels');box(panels,0,(roofHeight+3.2)/2,.075,w,roofHeight-3.2,.06,grey);
 for(let y=3.6;y<roofHeight;y+=.72)box(panels,0,y,.113,w,.022,.012,dark);
 for(let x=-w/2+w/9;x<w/2;x+=w/9)box(panels,x,(roofHeight+3.2)/2,.116,.018,roofHeight-3.2,.015,dark);batchAvatarParts(panels);
 const louvers=group('donki-street-louvers');for(const [cx,span]of[[-w*.45,w*.095],[w*.35,w*.3]])for(let y=3.4;y<roofHeight-.12;y+=.12)box(louvers,cx,y,.19,span,.055,.14,dark);batchAvatarParts(louvers);
 const doors=group('donki-street-closed-panels');doors.userData.hatchCount=6;for(const x of[w*.23,w*.455])for(const y of[roofHeight*.40,roofHeight*.65,roofHeight*.87]){
  box(doors,x,y,.28,1.18,2.02,.10,dark);box(doors,x,y,.345,1.05,1.88,.04,grey);box(doors,x-.35,y-.1,.39,.035,.13,.045,steel);
  const geometry=new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-.10,.07,0),new THREE.Vector3(0,-.10,0),new THREE.Vector3(.10,.07,0)]);geometry.computeVertexNormals();const triangle=new THREE.Mesh(geometry,red);triangle.position.set(x,y,.37);doors.add(triangle);
 }batchAvatarParts(doors);
 const awning=group('donki-street-awning'),cloth=box(awning,0,3.35,.59,w*.97,.11,1.1,red);cloth.rotation.x=.14;box(awning,0,3.18,1.12,w*.97,.24,.045,red);for(const x of[-w*.47,0,w*.47])box(awning,x,3.38,.60,.055,.055,1.05,steel);batchAvatarParts(awning);
 // 写真で見える屋根縁の格子だけ。隠れた奥行接続や設備は作らない。
 const braces=group('donki-street-roof-bracing'),span=w*.93,top=roofHeight+1.85,base=roofHeight+.15;
 const rod=(a,b)=>{const start=new THREE.Vector3(...a),end=new THREE.Vector3(...b),d=end.clone().sub(start),m=new THREE.Mesh(new THREE.CylinderGeometry(.045,.045,d.length(),6),steel);m.position.copy(start.add(end).multiplyScalar(.5));m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());braces.add(m);};
 for(const y of[base,top])rod([-span/2,y,-.06],[span/2,y,-.06]);for(let i=0;i<=8;i++){const x=-span/2+span*i/8;rod([x,base,-.06],[x,top,-.06]);if(i<8)rod([x,base,-.06],[x+span/8,top,-.06]);}batchAvatarParts(braces);
 const photoParts=[];for(const [name,path,x,y,pw,ph]of[['emblem','donki-street-emblem.png',-w*.10,roofHeight*.68,roofHeight*.49*773/901,roofHeight*.49],['brand','donki-main-sign.jpg',-w*.125,4.85,w*.75,w*.75/8]]){
  const material=name==='emblem'?new THREE.MeshBasicMaterial({color:'#fff',transparent:true,alphaTest:.3,toneMapped:false}):new THREE.MeshStandardMaterial({color:'#fff',roughness:.6,emissive:'#fff',emissiveIntensity:.05});const mesh=new THREE.Mesh(new THREE.PlaneGeometry(pw,ph),material);mesh.name='donki-street-'+name;mesh.position.set(x,y,.43);mesh.visible=false;root.add(mesh);photoParts.push({mesh,material,path:'assets/namba-map/authorized-appearance/'+path});
 }
 root.userData={obstacles:[{position:new THREE.Vector3(0,0,.18),radius:w/2,points:[[-w/2,-.01],[w/2,-.01],[w/2,.34],[-w/2,.34]]},...[w*.09,w*.31].map(x=>({position:new THREE.Vector3(x,0,.57),radius:.65,points:[[x-.09,.145],[x+.09,.145],[x+.09,.995],[x-.09,.995]]}))],entranceInteriorVerified:false,buildingId:f.building.gmlId,roofHeight,orientationVerified:false,placementEstimated:true,appearanceComplete:false,roofEquipmentVerified:false,roofConnectionComplete:false,photoParts,sourceUrl:'https://commons.wikimedia.org/wiki/File:Don_Quijote_D%C5%8Dtombori_shop.jpg',sourceSha256:'9800fcb3dfc2420785042a8bb7a64dc54b23b92458bc78821e9c7c10d3204855',notice:'写真の非河川側を北面へ推定配置。取付寸法・接続・隠れた側背面/屋上設備・現況は未検証です。',setNight(night){for(const {material}of photoParts)if(material.emissive)material.emissiveIntensity=night?.65:.05;else material.color.setScalar(night?.55:1);}};
 return root;
}
