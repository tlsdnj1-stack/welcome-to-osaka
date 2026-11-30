import * as THREE from './assets/vendor/three/build/three.module.js';

export const HOTEL_BUILDING_ID='bldg_b8bbec3b-443f-4e6c-8546-18519bb0c87a';

// shortcut: 2018년 북측 사진의 비례 참고 모델이며 얼굴 세부·측후면은 정밀 재현 전이다.
export function createDotonboriHotel(building,heightAt){
 if(building?.gmlId!==HOTEL_BUILDING_ID)throw Error('道頓堀ホテル 원본 건물이 필요해');
 const a=building.points[3],b=building.points[4],dx=b[0]-a[0],dz=b[1]-a[1],width=Math.hypot(dx,dz);
 const nx=-dz/width,nz=dx/width,x=(a[0]+b[0])/2,z=(a[1]+b[1])/2;
 const ground=heightAt(x+nx*.5,z+nz*.5);
 if(!Number.isFinite(ground))throw Error('호텔 지면 높이가 유한하지 않아');
 const root=new THREE.Group();root.name='dotonbori-hotel-source-front';root.position.set(x,ground,z);root.rotation.y=Math.atan2(nx,nz);
 const top=26.1581-ground,w=width-.18;
 const mats={wall:new THREE.MeshStandardMaterial({color:'#9b9483',roughness:.88}),stone:new THREE.MeshStandardMaterial({color:'#c5bfa8',roughness:.94}),dark:new THREE.MeshStandardMaterial({color:'#353a37',roughness:.74}),metal:new THREE.MeshStandardMaterial({color:'#b9bcb1',metalness:.55,roughness:.48}),glass:new THREE.MeshStandardMaterial({color:'#667a7a',metalness:.28,roughness:.26}),warm:new THREE.MeshStandardMaterial({color:'#b49b58',emissive:'#e8bf67',emissiveIntensity:.16,roughness:.6}),trim:new THREE.MeshStandardMaterial({color:'#686f62',roughness:.76}),teal:new THREE.MeshStandardMaterial({color:'#337d73',roughness:.68}),rose:new THREE.MeshStandardMaterial({color:'#995b7c',roughness:.68})};
 const boxes=new Map(),parts=[];
 const mesh=(parent,name,geo,mat,px,py,pz)=>{const o=new THREE.Mesh(geo,mats[mat]);o.name=name;o.position.set(px,py,pz);parent.add(o);return o;};
 const box=(parent,name,bw,bh,bd,px,py,pz,mat='wall')=>{const key=[bw,bh,bd].join(':');if(!boxes.has(key))boxes.set(key,new THREE.BoxGeometry(bw,bh,bd));return mesh(parent,name,boxes.get(key),mat,px,py,pz);};
 const ball=(parent,name,sx,sy,sz,px,py,pz,mat='stone')=>{const o=mesh(parent,name,new THREE.SphereGeometry(1,20,14),mat,px,py,pz);o.scale.set(sx,sy,sz);return o;};
 const rod=(parent,name,p,q,r=.027,mat='metal')=>{const aa=new THREE.Vector3(...p),bb=new THREE.Vector3(...q),delta=bb.clone().sub(aa);const o=mesh(parent,name,new THREE.CylinderGeometry(r,r,delta.length(),8),mat,...aa.add(bb).multiplyScalar(.5).toArray());o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize());return o;};
 box(root,'hotel-front-wall',w,top-6.8,.14,0,(top+6.8)/2,.09);
 for(const xx of[-w/2+.12,w/2-.12])box(root,'hotel-edge-pier',.24,top,.32,xx,top/2,.22,'stone');
 box(root,'hotel-upper-coping',w,.25,.5,0,top-.13,.22,'trim');
 // 사진 속 상층은 5단 창과 중앙 돌출 피난계단으로 나뉜다.
 const step=(top-8.1)/5;
 for(const xx of[-w*.145,w*.145])box(root,'hotel-upper-bay-pier',w*.055,top-8.1,.16,xx,(top+8.1)/2,.22,'stone');
 for(let row=0;row<5;row++){
  const yy=8.1+(row+.5)*step;
  box(root,'hotel-floor-spandrel',w-.24,step*.43,.12,0,8.1+row*step,.20);
  box(root,'hotel-floor-band-shadow',w-.24,.045,.05,0,yy-step*.285-.035,.255,'trim');
  for(let col=0;col<3;col++){
   const xx=(col-1)*w*.29,g=new THREE.Group();g.name=`hotel-room-window-${row}-${col}`;g.userData.slot={kind:'room-window',row,bay:col};root.add(g);
   const ww=w*.22,hh=step*.57;
   box(g,'hotel-window-recess',ww+.13,hh+.13,.08,xx,yy,.2,'dark');
   box(g,'hotel-window-glazing',ww,hh,.06,xx,yy,.25,'glass');
   box(g,'hotel-window-lower-panel',ww-.04,hh*.18,.035,xx,yy-hh*.39,.295,'dark');
   const side=col===2?1:-1,cw=ww*.31,ch=hh*.69,cx=xx+side*ww*.33,cy=yy+hh*.125;
   const frame=new THREE.Shape([new THREE.Vector2(-cw/2,-ch/2),new THREE.Vector2(cw/2,-ch/2),new THREE.Vector2(cw/2,ch/2),new THREE.Vector2(-cw/2,ch/2)]);
   frame.holes.push(new THREE.Path([new THREE.Vector2(-cw/2+.04,-ch/2+.04),new THREE.Vector2(-cw/2+.04,ch/2-.04),new THREE.Vector2(cw/2-.04,ch/2-.04),new THREE.Vector2(cw/2-.04,-ch/2+.04)]));
   mesh(g,'hotel-window-casement',new THREE.ExtrudeGeometry(frame,{depth:.035,bevelEnabled:false}),'metal',cx,cy,.325);
   for(const vx of[-ww/2,-ww/6,ww/6,ww/2])box(g,'hotel-window-mullion',.035,hh,.07,xx+vx,yy,.31,'metal');
   box(g,'hotel-window-transom',ww,.035,.07,xx,yy-hh*.285,.31,'metal');
   for(const vy of[-hh/2,hh/2])box(g,'hotel-window-frame',ww,.04,.07,xx,yy+vy,.31,'metal');
   box(g,'hotel-window-sill',ww+.16,.07,.26,xx,yy-hh/2-.06,.31,'stone');
   const fixedX=xx-side*ww*.16;
   if(row<2&&col===0){
    for(let k=0;k<6;k++)box(g,'hotel-window-curtain-fold',ww*.075,hh*.70,.018,fixedX+(k-2.5)*ww*.09,yy+hh*.08,.292,'stone');
   }else{
    for(let k=0;k<7;k++)box(g,'hotel-window-blind-slat',ww*.55,.028,.016,fixedX,yy-hh*.19+k*hh*.095,.291,'wall');
   }
  }
  const stair=new THREE.Group();stair.name=`hotel-stair-landing-${row}`;stair.userData.slot={kind:'stair',row};root.add(stair);const sy=yy-hhFor(step)/2;
  box(stair,'hotel-landing-slab',w*.235,.16,1.2,0,sy,.87,'trim');
  for(const zz of[.34,1.42]){
   rod(stair,'hotel-stair-handrail',[-w*.117,sy+1.05,zz],[w*.117,sy+1.05,zz]);
   for(let k=0;k<=8;k++){const xx=-w*.117+k*w*.234/8;rod(stair,'hotel-stair-baluster',[xx,sy+.1,zz],[xx,sy+1.05,zz],.02);}
  }
  if(row<4){const n=12,run=w*.205;
   for(let k=0;k<n;k++){const xx=-run/2+run*k/(n-1),y=sy+(k+1)*step/n;box(stair,'hotel-stair-tread',run/n+.03,.065,.65,xx,y,.93,'trim');}
   rod(stair,'hotel-stair-stringer',[-run/2,sy,.6],[run/2,sy+step,.6],.045,'trim');
   rod(stair,'hotel-stair-rising-rail',[-run/2,sy+1.0,1.25],[run/2,sy+step+1.0,1.25],.027);
  }
 }
 box(root,'hotel-lobby-recess',w-.35,6.1,.12,0,3.05,.14,'dark');
 box(root,'hotel-lobby-glass',w-.65,2.7,.08,0,1.5,.22,'glass');
 for(const xx of[-w*.19,w*.035,w*.26])box(root,'hotel-lobby-warm-interior',w*.20,2.18,.025,xx,1.36,.278,'warm');
 box(root,'hotel-lobby-upper-light',w*.55,1.4,.08,0,4.02,.25,'warm');
 box(root,'hotel-lobby-upper-glazing',w*.55,1.15,.08,0,5.32,.25,'warm');
 box(root,'hotel-lobby-upper-transom',w*.55,.055,.10,0,4.72,.33,'metal');
 for(const xx of[-w*.275,-w*.18,0,w*.18,w*.275])box(root,'hotel-lobby-upper-mullion',.055,2.55,.10,xx,4.6,.33,'metal');
 for(const xx of[-w*.49,-w*.34,-w*.115,w*.11,w*.335,w*.49])box(root,'hotel-entry-mullion',.065,2.6,.12,xx,1.4,.33,'metal');
 box(root,'hotel-entry-transom',w-.24,.065,.12,0,2.73,.33,'metal');
 const doorX=-w*.415,doorW=w*.15;
 for(const side of[-1,1]){
  box(root,'hotel-entry-door-glass',doorW/2-.035,2.4,.035,doorX+side*doorW/4,1.35,.35,'glass');
  box(root,'hotel-entry-door-handle',.025,.34,.065,doorX+side*.065,1.18,.425,'metal');
 }
 box(root,'hotel-entry-door-stile',.035,2.46,.08,doorX,1.35,.385,'metal');
 box(root,'hotel-entry-threshold',doorW,.035,.38,doorX,.0175,.38,'trim');
 box(root,'hotel-entry-paving',w,.025,1.7,0,.0125,.9,'stone');
 for(let i=0;i<8;i++)box(root,'hotel-entry-paving-inlay',.15,.004,.57,-w/2+(i+.5)*w/8,.027,1.25,'trim');
 box(root,'hotel-entrance-canopy',w,.18,.65,0,3.02,.30,'trim');
 box(root,'hotel-sign-fascia',w, .72,.42,0,6.65,.7,'stone');
 box(root,'hotel-ribbed-band',w,1.1,.42,0,7.5,.5,'trim');
 for(let row=0;row<3;row++)for(let col=0;col<48;col++){
  const rib=mesh(root,'hotel-band-flute',new THREE.CylinderGeometry(w/100,w/100,.30,8),['teal','stone','rose','stone'][col%4],-w/2+(col+.5)*w/48,7.5+(row-1)*.34,.77);
  rib.scale.z=.42;rib.userData.slot={kind:'band-flute',row,column:col};
 }
 for(let i=0;i<4;i++)box(root,'hotel-band-horizontal-rail',w,.035,.12,0,6.99+i*.34,.79,'stone');
 const obstacles=[];
 for(let i=0;i<4;i++){
  const xx=(-.34+i*.225)*w,g=new THREE.Group();g.name=`hotel-head-pillar-${i}`;g.userData.slot={kind:'head-pillar',index:i};g.position.x=xx;root.add(g);
  box(g,'hotel-statue-plinth',1.48,.18,1.1,0,.09,1.02,'dark');
  for(const side of[-1,1]){
   ball(g,'hotel-statue-foot',.31,.19,.43,side*.27,.29,1.22);
   ball(g,'hotel-statue-leg',.22,.68,.24,side*.25,.91,.98);
   for(let toe=0;toe<5;toe++)ball(g,'hotel-statue-toe',.065,.08,.12,side*.27+(toe-2)*.105,.27,1.59);
  }
  const head=new THREE.SphereGeometry(1,48,40),pos=head.attributes.position;
  const bump=(xx,yy,cx,cy,wx,wy)=>Math.exp(-(((xx-cx)/wx)**2+((yy-cy)/wy)**2));
  for(let k=0;k<pos.count;k++){
   const ux=pos.getX(k),uy=pos.getY(k),uz=pos.getZ(k);
   let hx=ux*(.64+i*.008)*(uy<-.1?.86:1),hy=uy*.98,hz=uz*.46;
   if(uz>0){
    const front=Math.min(1,uz*4);
    hz+=front*(.23*bump(hx,hy,0,-.02,.11,.29)+.13*bump(hx,hy,0,-.17,.16,.10)
      -.065*(bump(hx,hy,-.25,.16,.15,.065)+bump(hx,hy,.25,.16,.15,.065))
      +.045*(bump(hx,hy,-.25,.27,.23,.09)+bump(hx,hy,.25,.27,.23,.09))
      +.06*(bump(hx,hy,-.32,-.15,.24,.24)+bump(hx,hy,.32,-.15,.24,.24))
      +.07*bump(hx,hy,0,-.39,.28,.065)-.025*bump(hx,hy,0,-.39,.25,.018)
      +.08*bump(hx,hy,0,-.68,.31,.18));
   }
   pos.setXYZ(k,hx,hy,hz);
  }
  head.computeVertexNormals();mesh(g,'hotel-statue-sculpted-head',head,'stone',0,1.78,1.03);
  for(const side of[-1,1])ball(g,'hotel-statue-ear',.10,.22,.12,side*.62,1.79,1.02);
  if(i===2)for(const side of[-1,1])ball(g,'hotel-statue-moustache',.18,.035,.04,side*.13,1.48,1.55,'trim');
  const shaft=mesh(g,'hotel-statue-column',new THREE.CylinderGeometry(.26,.30,3.52,20),'stone',0,4.24,1.0);
  box(g,'hotel-column-capital',.84,.31,.9,0,6.13,1.0,'stone');
  obstacles.push({position:new THREE.Vector3(xx,0,1.1),radius:.8,points:[[xx-.76,.45],[xx+.76,.45],[xx+.76,1.75],[xx-.76,1.75]]});
 }
 // 정적 부품을 재질별 병합하되 원래 부품명·정점 구간은 검사에 남긴다.
 root.updateMatrixWorld(true);const buckets=new Map(),remove=[],inv=new THREE.Matrix4().copy(root.matrixWorld).invert();
 root.traverse(o=>{if(!o.isMesh)return;const geom=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();geom.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv,o.matrixWorld));let bucket=buckets.get(o.material);if(!bucket){bucket={pos:[],nor:[],parts:[]};buckets.set(o.material,bucket);}const start=bucket.pos.length/3;bucket.pos.push(...geom.attributes.position.array);bucket.nor.push(...geom.attributes.normal.array);bucket.parts.push({name:o.name,start,count:geom.attributes.position.count,slot:o.userData.slot??o.parent.userData.slot??{kind:'front'}});geom.dispose();remove.push(o);});
 for(const o of remove)o.removeFromParent();
 const usedGeometries=new Set(remove.map(o=>o.geometry));for(const g of usedGeometries)g.dispose();
 for(const [material,bucket] of buckets){const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(bucket.pos,3));geo.setAttribute('normal',new THREE.Float32BufferAttribute(bucket.nor,3));geo.userData.parts=bucket.parts;parts.push(...bucket.parts);const o=new THREE.Mesh(geo,material);o.name='hotel-batched-'+Object.keys(mats).find(k=>mats[k]===material);root.add(o);}
 root.userData={gmlId:HOTEL_BUILDING_ID,fullEnvelope:false,referenceDate:'2018-12-20',currentAppearanceVerified:false,front:{point:[x,ground,z],normal:[nx,0,nz],width,edgeIndex:3,sourceSurfaceIds:['poly-3a888eaf-a01d-4da4-9abb-0a2bdb30eb8d','poly-129adb4d-911d-4afa-aa2c-5d8e46fc7c4a']},obstacles,parts,labels:[{id:'dotonbori-hotel-name',fictional:false,ko:'도톤보리 호텔',ja:'道頓堀ホテル',point:root.localToWorld(new THREE.Vector3(0,6.65,1.0)).toArray(),normal:[nx,0,nz],size:.35,surfaceLettering:true}],setNight(night){mats.warm.emissiveIntensity=night?.42:.16;},provenance:[{url:'https://commons.wikimedia.org/wiki/File:DOTONBORI_HOTEL.jpg',date:'2018-12-20',use:'geometry-reference-only'},{url:'https://dotonbori-h.co.jp/access/',use:'official-address'}]};
 return root;
}
function hhFor(step){return step*.57;}
