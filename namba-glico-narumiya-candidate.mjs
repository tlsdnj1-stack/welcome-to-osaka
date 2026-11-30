import * as T from './assets/vendor/three/build/three.module.js';
import {surfaceGeometry} from './namba-map-surfaces.mjs';

// shortcut: 사진의 시점·분할치수는 미확인이다. 같은 시점의 전층 자료 확보 뒤 개별 치수를 대조한다.
export function createNarumiyaCandidate(data,heightAt){
 const buildingId='bldg_25f7a5fb-7d9b-4992-8936-a1a8b4a6ad52',b=data.buildings.find(b=>b.gmlId===buildingId);
 if(!b)throw Error('Narumiya 후보의 원본 건물이 없어');
 const a=[-3.5568,71.6787],c=[-3.5516,79.1957],len=Math.hypot(c[0]-a[0],c[1]-a[1]),f={x:(a[0]+c[0])/2,z:(a[1]+c[1])/2,nx:(c[1]-a[1])/len,nz:-(c[0]-a[0])/len,len};
 const ground=heightAt(f.x+f.nx*.7,f.z+f.nz*.7);if(!Number.isFinite(ground))throw Error('Narumiya 후보의 지면이 유효하지 않아');
 const root=new T.Group();root.name='narumiya-hirota-candidate';root.position.set(f.x,ground,f.z);root.rotation.y=Math.atan2(f.nx,f.nz);root.updateMatrixWorld(true);
 const inverse=root.matrixWorld.clone().invert(),labels=[],lit=[],unit=new T.BoxGeometry(1,1,1),materials=new Set();
 const mat=(color,{metalness=0,roughness=.78,day=0,night=day}={})=>{const m=new T.MeshStandardMaterial({color,metalness,roughness,emissive:color,emissiveIntensity:day,envMapIntensity:1});materials.add(m);lit.push({m,day,night});return m;};
 const stone=mat('#a79a82'),bronze=mat('#756747',{metalness:.55,roughness:.42}),cream=mat('#efe1c7',{day:.01,night:.12}),red=mat('#9d2933',{day:.015,night:.24}),blue=mat('#214777',{day:.01,night:.16}),glass=mat('#364d4b',{metalness:.35,roughness:.23,day:.01,night:.11}),pink=mat('#bc938b'),dark=mat('#242b29'),wood=mat('#816342'),puff=mat('#c69b57'),vent=mat('#66716a',{metalness:.5,roughness:.45});
 const box=(name,w,h,d,x,y,z,m)=>{const mesh=new T.Mesh(unit,m);mesh.name=name;mesh.scale.set(w,h,d);mesh.position.set(x,y,z);root.add(mesh);return mesh;};
 const label=(id,ja,ko,x,y,z,w,h,color='#fff5db')=>{const point=root.localToWorld(new T.Vector3(x,y,z)).toArray(),normal=new T.Vector3(0,0,1).transformDirection(root.matrixWorld).toArray(),quad=[[-w/2,h/2],[w/2,h/2],[w/2,-h/2],[-w/2,-h/2]].map(([u,v])=>root.localToWorld(new T.Vector3(x+u,y+v,z)).toArray());labels.push({id,ja,ko,point,normal,quad,width:w,height:h,size:h*.65,color,surfaceLettering:true,maxDistance:100,facingThreshold:.08,fictional:false});};
 const openings=[[-3.48,.02,.94,2.82],[1.08,.02,3.45,2.78]],frontId='poly-2ac147be-a1ca-489d-8dc2-5a113beabe75';
 for(const s of b.surfaces){if(!['WallSurface','RoofSurface'].includes(s.kind))continue;let geo=surfaceGeometry(s.rings);if(!geo)continue;const n=new T.Vector3().fromBufferAttribute(geo.attributes.normal,0);geo.dispose();const rings=s.rings.map(r=>r.map(p=>[p[0]+n.x*.025,p[1]+(s.kind==='RoofSurface'?.012:0),p[2]+n.z*.025]));if(s.sourceId===frontId)for(const[x0,y0,x1,y1]of openings)rings.push([[x0,y0],[x1,y0],[x1,y1],[x0,y1]].map(([x,y])=>root.localToWorld(new T.Vector3(x,y,.025)).toArray()));geo=surfaceGeometry(rings);if(!geo)continue;geo.applyMatrix4(inverse);const mesh=new T.Mesh(geo,s.kind==='RoofSurface'?vent:stone);mesh.name=(s.kind==='RoofSurface'?'narumiya-original-roof:':'narumiya-envelope:')+s.sourceId;root.add(mesh);}
 const shopX=-1.27,shopW=4.38,galleryX=2.25,galleryW=2.34;
 box('hirota-entry-back',shopW,2.76,.045,shopX,1.40,-.55,pink);box('hirota-threshold',shopW,.055,.62,shopX,.032,-.23,cream);
 for(const x of[-3.51,1.0,3.50])box('narumiya-entry-jamb',.11,3.30,.43,x,1.66,-.12,bronze);
 box('narumiya-gallery-sign',galleryW,.64,.15,galleryX,3.17,.15,red);label('g100-narumiya-candidate-name','ナルミヤ 戎橋画廊','ナルミヤ 戎橋画廊',galleryX,3.17,.232,2.12,.48);
 box('narumiya-entry-back',galleryW,2.70,.04,galleryX,1.38,-1.12,dark);box('narumiya-gallery-pier',.44,2.71,.55,galleryX-.18,1.38,-.75,stone);
 for(let i=0;i<5;i++)box('narumiya-stair-tread',.82,.18,.20,galleryX+.70,.09+i*.18,-.12-i*.20,red);
 box('narumiya-entry-menu-case',.60,.84,.08,galleryX-.18,1.48,-.16,bronze);box('narumiya-entry-menu-paper',.49,.72,.015,galleryX-.18,1.48,-.111,cream);
 for(let i=0;i<5;i++)box('narumiya-entry-menu-rule',.33,.012,.008,galleryX-.18,1.70-i*.10,-.098,blue);
 // 2023開業資料のヒロタと撮影日不明の画廊写真を分離し、旧隣店FANCLは再現しない。
 for(let row=0;row<3;row++)for(let col=0;col<18;col++){
  const x=shopX-shopW/2+(col+.5)*shopW/18,y=3.44-(row+.5)*.22,z=.26+(row+.5)*.16;
  const tile=box('hirota-check-awning',shopW/18-.002,.23,.027,x,y,z,(row+col)%3===0?red:(row+col)%3===1?blue:cream);tile.rotation.x=-Math.atan2(.22,.16);
 }
 for(let i=0;i<18;i++){const mesh=new T.Mesh(new T.CylinderGeometry(shopW/36,shopW/36,.025,12,1,false,0,Math.PI),cream);mesh.name='hirota-scallop';mesh.rotation.x=Math.PI/2;mesh.rotation.z=Math.PI;mesh.position.set(shopX-shopW/2+(i+.5)*shopW/18,2.79,.78);root.add(mesh);}
 box('hirota-name-board',1.20,.61,.045,shopX,3.13,.79,cream);label('g100-hirota-candidate-name','ヒロタ','ヒロタ',shopX,3.13,.816,1.0,.42,'#183e73');
 box('hirota-shallow-case',2.47,.68,.42,shopX-.50,.42,-.14,wood);box('hirota-case-upper-rail',2.51,.055,.46,shopX-.50,.98,-.12,bronze);
 for(let i=0;i<3;i++)box('hirota-case-shelf',2.33,.04,.36,shopX-.50,.55+i*.20,-.12,cream);
 for(let row=0;row<3;row++)for(let col=0;col<3;col++){const mesh=new T.Mesh(new T.SphereGeometry(.12,12,8),puff);mesh.name='hirota-puff-display';mesh.scale.set(1,.64,.85);mesh.position.set(shopX-1.15+col*.64,.63+row*.20,.01);root.add(mesh);}
 for(const x of[shopX-.50-1.265,shopX-.50+1.265])box('hirota-display-post',.055,.77,.08,x,.91,.10,bronze);
 const frontTop=9.8711-ground;
 for(const x of[-2.45,-.85,.75,2.35]){box('narumiya-level-2-frame',1.27,1.70,.09,x,4.85,.09,bronze);box('narumiya-level-2-pane',1.12,1.54,.055,x,4.85,.145,glass);box('narumiya-level-2-sill',1.37,.07,.28,x,3.97,.18,stone);}
 for(const x of[-2.40,-.55,1.30,2.80]){box('narumiya-level-3-pane',1.05,1.45,.065,x,7.65,.10,glass);for(let i=0;i<6;i++)box('narumiya-level-3-shade',1.14,.045,.22,x,7.02+i*.25,.21,bronze);}
 box('narumiya-roof-edge',len-.14,.13,.21,0,frontTop-.08,.13,stone);
 const rear=b.surfaces.find(s=>s.kind==='WallSurface'&&s.rings[0].every(p=>p[0]<-15)&&Math.max(...s.rings[0].map(p=>p[1]))>12);
 if(rear){const ring=rear.rings[0],center=new T.Vector3();for(const p of ring.slice(0,-1))center.add(new T.Vector3(...p));center.multiplyScalar(1/(ring.length-1));const geo=surfaceGeometry(rear.rings),n=new T.Vector3().fromBufferAttribute(geo.attributes.normal,0);geo.dispose();const grate=box('narumiya-level-4-vent',.055,.65,.60,0,0,0,vent);grate.position.copy(root.worldToLocal(center.addScaledVector(n,.06)));grate.rotation.y=-root.rotation.y;}
 for(const[x,y]of[[shopX,2.72],[galleryX,2.73]])box('narumiya-entry-light',.72,.045,.08,x,y,-.08,cream);
 label('g100-narumiya-candidate-note','写真参考・寸法/上層推定','사진 참고 · 치수/상층 추정',0,3.68,.14,6.4,.18,'#e2dac4');
 const initial=new Map([...materials].map(m=>[m,{intensity:m.emissiveIntensity,env:m.envMapIntensity}]));
 root.userData={buildingId,status:'unverified',liveConnected:false,photoTexture:false,currentAppearanceVerified:false,front:f,ground,frontSurfaceIds:[frontId],frontOpenings:openings,galleryFloors:[2,3],inferredLevels:[4],labels,obstacles:[],references:['https://ebisubashisuji.or.jp/shops/narumiya/','https://ebisubashisuji.or.jp/shops/hirota/','https://www.art-express.co.jp/guide-net/osaka/ebisubashi_a/'],notice:'동일주소/장소핀의 후보 대응. 사진 촬영일과 동시대 여부·분할치수·상층/측후면은 미확인. 기존 FANCL과 현 히로타를 동시 배치하지 않음. 공개 런타임 미연결.',setNight:night=>{for(const {m,day,night:nightValue}of lit){m.emissiveIntensity=night?nightValue:day;m.envMapIntensity=night?initial.get(m).env*.20:initial.get(m).env;}}};
 root.updateMatrixWorld(true);return root;
}
