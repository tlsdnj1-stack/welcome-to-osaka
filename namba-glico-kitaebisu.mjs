import * as T from './assets/vendor/three/build/three.module.js';
import {surfaceGeometry} from './namba-map-surfaces.mjs';

// shortcut: 2026-01 보관사진의 저층만 참고한다. 촬영일/전층 자료와 현장 치수 확보 뒤 상층 추정을 대조한다.
export function createKitaebisu(data,heightAt){
 const buildingId='bldg_2260a3a1-9ab2-48bf-80c9-09d3a718b74f',b=data.buildings.find(b=>b.gmlId===buildingId);
 if(!b)throw Error('北エビス 후보 원본 건물이 없어');
 const a=[-3.5545,65.8969],c=[-3.5568,71.6787],len=Math.hypot(c[0]-a[0],c[1]-a[1]),front={x:(a[0]+c[0])/2,z:(a[1]+c[1])/2,nx:(c[1]-a[1])/len,nz:-(c[0]-a[0])/len,len},ground=heightAt(front.x+front.nx*.7,front.z+front.nz*.7);
 if(!Number.isFinite(ground))throw Error('北エビス 지면이 유효하지 않아');
 const root=new T.Group();root.name='kitaebisu-source-front';root.position.set(front.x,ground,front.z);root.rotation.y=Math.atan2(front.nx,front.nz);root.updateMatrixWorld(true);
 const inverse=root.matrixWorld.clone().invert(),unit=new T.BoxGeometry(),labels=[],lights=[];
 const mat=(color,day=0,night=day,extra={})=>{const m=new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:day,roughness:.64,envMapIntensity:1,...extra});lights.push({m,day,night});return m;};
 const gray=mat('#c1c5bb'),white=mat('#eeeaca',.02,.25),red=mat('#e52a31',.02,.35),blue=mat('#153b8b',.015,.18),orange=mat('#ee7f35',.04,.40),metal=mat('#8a9c92',0,.04,{metalness:.6,roughness:.34}),glass=mat('#314b4a',.015,.08,{metalness:.35,roughness:.19}),dark=mat('#2a3432'),cream=mat('#e2d8af'),pink=mat('#e67db4'),green=mat('#73a570');
 const box=(name,w,h,d,x,y,z,m)=>{const mesh=new T.Mesh(unit,m);mesh.name=name;mesh.scale.set(w,h,d);mesh.position.set(x,y,z);root.add(mesh);return mesh;};
 const label=(id,ja,ko,x,y,z,w,h,color)=>{labels.push({id,ja,ko,point:root.localToWorld(new T.Vector3(x,y,z)).toArray(),normal:new T.Vector3(0,0,1).transformDirection(root.matrixWorld).toArray(),quad:[[-w/2,h/2],[w/2,h/2],[w/2,-h/2],[-w/2,-h/2]].map(([u,v])=>root.localToWorld(new T.Vector3(x+u,y+v,z)).toArray()),width:w,height:h,size:h*.65,color,surfaceLettering:true,facingThreshold:.08,maxDistance:100,fictional:false});};
 for(const s of b.surfaces){if(!['WallSurface','RoofSurface'].includes(s.kind))continue;const base=surfaceGeometry(s.rings);if(!base)continue;const n=new T.Vector3().fromBufferAttribute(base.attributes.normal,0);base.dispose();const geo=surfaceGeometry(s.rings.map(r=>r.map(p=>[p[0]+n.x*.025,p[1]+(s.kind==='RoofSurface'?.012:0),p[2]+n.z*.025])));if(!geo)continue;geo.applyMatrix4(inverse);const mesh=new T.Mesh(geo,s.kind==='RoofSurface'?metal:gray);mesh.name=(s.kind==='RoofSurface'?'kitaebisu-original-roof:':'kitaebisu-envelope:')+s.sourceId;root.add(mesh);}
 // 店内は作らず、歩道側の閉じたガラス戸と浅い陳列だけに限定する。
 box('kitaebisu-entry-pane',1.30,2.65,.055,0,1.37,.20,glass);
 for(const x of[-.70,.70])box('kitaebisu-entry-stile',.075,2.76,.12,x,1.40,.22,metal);
 box('kitaebisu-entry-transom',1.5,.10,.15,0,2.76,.22,metal);box('kitaebisu-entry-pull',.035,.60,.09,.43,1.37,.30,metal);
 for(const x of[-2.77,2.77])box('kitaebisu-side-pier',.16,5.0,.20,x,2.52,.12,cream);
 box('kitaebisu-board-frame',5.46,2.20,.22,0,3.72,.28,metal);
 box('kitaebisu-board-blue-rim',5.28,2.02,.045,0,3.72,.415,blue);
 box('kitaebisu-board-white-rim',5.13,1.86,.025,0,3.72,.452,white);
 box('kitaebisu-drug-white',1.23,1.70,.025,-1.98,3.61,.48,white);
 box('kitaebisu-orange-board',3.68,1.70,.025,.65,3.61,.48,orange);
 const pill=box('kitaebisu-pill-cap',.48,.23,.08,-2.0,4.40,.53,red);pill.rotation.z=.38;
 box('kitaebisu-taxfree-header',5.10,.43,.06,0,4.91,.45,white);
 label('g100-kitaebisu-drug','薬','薬',-1.98,3.61,.502,1.10,1.50,'#df2432');
 label('g100-kitaebisu-name','ダイコク','ダイコク',.65,3.61,.502,3.42,1.42,'#0a1f5c');
 label('g100-kitaebisu-taxfree','Tax Free Shop','Tax Free Shop',.30,4.91,.46,3.5,.30,'#d62835');
 const colors=[pink,green,cream,white,red,blue];
 for(const x of[-1.65,1.65]){
  box('kitaebisu-display-base',1.70,.43,.53,x,.24,.28,metal);
  for(const dx of[-.82,.82])box('kitaebisu-display-post',.035,2.05,.035,x+dx,1.39,.28,metal);
  for(let row=0;row<6;row++){
   box('kitaebisu-display-shelf',1.62,.035,.38,x,.46+row*.32,.27,white);
   // shortcut: 개별 상품·치수는 미확인이라 사진의 진열 형태만 참고한 무상표 3종 용기야. 상품 근접 자료 확보 뒤 대조해.
   for(let col=0;col<3;col++){
    const cx=x+(col-1)*.55,type=(row+col)%3,w=[.43,.20,.27][type],h=[.27,.20,.23][type],y=.485+row*.32+h/2,m=colors[(row+col)%6];
    box('kitaebisu-product-carton',w,h,.17,cx,y,.41,m);
    box('kitaebisu-carton-band',w*.90,.018,.008,cx,y-.035,.50,colors[(row+col+3)%6]);
    if(type===1){const shoulder=new T.Mesh(new T.CylinderGeometry(.048,.10,.035,12),m);shoulder.name='kitaebisu-bottle-shoulder';shoulder.position.set(cx,y+h/2+.0175,.41);root.add(shoulder);box('kitaebisu-bottle-cap',.10,.045,.10,cx,y+h/2+.0575,.41,white);}
    if(type===2)box('kitaebisu-tube-crimp',w+.02,.018,.18,cx,y+h/2+.009,.41,metal);
   }
  }
 }
 box('kitaebisu-entry-light',5.22,.045,.09,0,2.68,.32,white);
 // 写真外の上階は固有の推定。手前11.2331m/後退屋根12.8391mと16.0541mを保持する。
 for(const [y,xs,w,h]of[[6.30,[-1.75,0,1.75],1.30,1.42],[9.05,[-1.12,1.12],1.75,1.30]])for(const x of xs){box('kitaebisu-inferred-upper-frame',w+.12,h+.12,.11,x,y,.10,metal);box('kitaebisu-inferred-upper-pane',w,h,.04,x,y,.18,glass);box('kitaebisu-inferred-upper-sill',w+.21,.08,.24,x,y-h/2-.10,.18,cream);}
 for(const x of[-2.65,2.65])box('kitaebisu-inferred-pilaster',.075,5.1,.16,x,7.75,.08,white);
 for(const y of[7.55,10.30])box('kitaebisu-inferred-drip-edge',5.38,.10,.24,0,y,.13,metal);
 const raised=b.surfaces.find(s=>s.kind==='WallSurface'&&s.rings[0].every(p=>p[0]<-12.4)&&Math.max(...s.rings[0].map(p=>p[1]))>16);
 if(raised){const p=raised.rings[0][0],loc=root.worldToLocal(new T.Vector3(p[0]+.055,14.25,68.8));for(let i=0;i<6;i++)box('kitaebisu-inferred-rear-vent',.62,.035,.07,loc.x,loc.y+(i-2.5)*.14,loc.z,metal);}
 label('g100-kitaebisu-note','資料写真参考・寸法/上層推定','보관사진 참고 · 치수/상층 추정',0,5.37,.20,5.1,.18,'#e1deca');
 root.userData={buildingId,front,ground,labels,photoTexture:false,status:'unverified',currentAppearanceVerified:false,archiveTimestamp:'20260117044636',inferredLevels:[2,3,4],setNight:night=>{for(const{m,day,night:value}of lights){m.emissiveIntensity=night?value:day;m.envMapIntensity=night?.2:1;}}};
 root.updateMatrixWorld(true);return root;
}
