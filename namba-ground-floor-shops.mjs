import * as THREE from './assets/vendor/three/build/three.module.js';

// shortcut: 사진에서 보이는 입구 앞 얕은 입체만 만들어. 실제 실내 연동은 별도 작업이야.
export function createGroundFloorShops(data,shops,heightAt){
 const group=new THREE.Group();group.name='verified-ground-floor-shops';
 const materials={paint:new THREE.MeshStandardMaterial({vertexColors:true,roughness:.64,metalness:.02}),steel:new THREE.MeshStandardMaterial({vertexColors:true,roughness:.29,metalness:.7}),glass:new THREE.MeshStandardMaterial({vertexColors:true,roughness:.17,metalness:.42}),light:new THREE.MeshStandardMaterial({vertexColors:true,roughness:.5,emissive:'#e6d9b0',emissiveIntensity:.30})};
 for(const [name,m] of Object.entries(materials))m.name='ground-floor-'+name;
 const buckets=Object.fromEntries(Object.keys(materials).map(key=>[key,{position:[],normal:[],uv:[],color:[],ranges:[]}])),entries=[],letters=[],occupied=new Map(),ids=new Set();
 for(const s of shops){
  if(typeof s.id!=='string'||!s.id||ids.has(s.id))throw new Error('점포 ID가 없거나 중복이야');ids.add(s.id);
  if(s.groundFloorConfirmed!==true||!s.sourceUrls?.length||!s.referencePhotos?.length)throw new Error('공식1층/사진 근거가 없어');
  if(!s.sourceUrls.every(u=>typeof u==='string'&&/^https?:\/\//.test(u)))throw new Error('출처 URL이 유효하지 않아');
  const b=data.buildings.find(b=>b.gmlId===s.buildingGmlId),f=s.front;
  if(!b||!f||!Number.isInteger(f.edgeIndex)||f.edgeIndex<0||f.edgeIndex>=b.points.length-1||![f.from,f.to].every(Number.isFinite)||f.from<0||f.to>1||f.to<=f.from)throw new Error('공식 건물/정면 구간이 유효하지 않아');
  const key=b.gmlId+':'+f.edgeIndex,ranges=occupied.get(key)||[];
  if(ranges.some(([lo,hi])=>Math.min(hi,f.to)-Math.max(lo,f.from)>1e-6))throw new Error('동일 입면 점포 구간이 겹쳐');ranges.push([f.from,f.to]);occupied.set(key,ranges);
  const a=b.points[f.edgeIndex],c=b.points[f.edgeIndex+1],dx=c[0]-a[0],dz=c[1]-a[1],len=Math.hypot(dx,dz),width=len*(f.to-f.from);
  if(width<.4||!Number.isFinite(width))throw new Error('점포 폭이 유효하지 않아');
  const area=b.points.slice(0,-1).reduce((v,p,i)=>v+p[0]*b.points[i+1][1]-b.points[i+1][0]*p[1],0),sign=area>0?1:-1,nx=dz/len*sign,nz=-dx/len*sign,t=(f.from+f.to)/2;
  const x=a[0]+dx*t+nx*.055,z=a[1]+dz*t+nz*.055,h=s.height,d=s.projection,e=s.entrance;
  if(!Number.isFinite(h)||h<1||h>6||!Number.isFinite(d)||d<.12||d>1.2||!e||!['open','glass-door'].includes(e.type)||![e.from,e.to].every(Number.isFinite)||e.from<0||e.to>1||e.to<=e.from)throw new Error('입면/입구 치수가 유효하지 않아');
  const ground=heightAt(x+nx*.25,z+nz*.25);if(!Number.isFinite(ground)||!Number.isFinite(b.baseY))throw new Error('입구 지형 표고가 없어');
  const y=Math.max(b.baseY,ground)+.065,pose=new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),Math.atan2(nx,nz)),new THREE.Vector3(1,1,1));
  const color=s.colors;for(const k of['wall','sign','frame','awning'])if(!/^#[0-9a-f]{6}$/i.test(color?.[k]))throw new Error('사진 참고 색 값이 유효하지 않아');
  function shape(kind,tint,geom,xx,yy,zz,rx=0){
   const matrix=new THREE.Matrix4().compose(new THREE.Vector3(xx,yy,zz),new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1,0,0),rx),new THREE.Vector3(1,1,1));geom.applyMatrix4(pose.clone().multiply(matrix));
   const bucket=buckets[kind],start=bucket.position.length/3,p=geom.attributes.position,c=new THREE.Color(tint);for(const name of['position','normal','uv'])bucket[name].push(...geom.attributes[name].array);for(let i=0;i<p.count;i++)bucket.color.push(c.r,c.g,c.b);bucket.ranges.push({shopId:s.id,start,count:p.count});geom.dispose();
  }
  function box(kind,tint,w,hh,depth,xx,yy,zz,rx=0){if(w>0&&hh>0&&depth>0)shape(kind,tint,new THREE.BoxGeometry(w,hh,depth).toNonIndexed(),xx,yy,zz,rx);}
  const bays=s.displayBays||[],piers=s.roundPiers||[];if(!Array.isArray(bays)||!Array.isArray(piers))throw new Error('진열면/기둥 목록이 유효하지 않아');
  const openings=[e,...bays].sort((a,b)=>a.from-b.from);
  for(const [i,o] of openings.entries())if(![o.from,o.to].every(Number.isFinite)||o.from<0||o.to>1||o.to<=o.from||(i&&openings[i-1].to>o.from))throw new Error('출입구와 진열면이 유효하지 않거나 겹쳐');
  for(const [i,p] of piers.entries())if(![p.from,p.to,p.baseFraction].every(Number.isFinite)||p.from<0||p.to>1||p.to<=p.from||p.baseFraction<=0||p.baseFraction>=1||!/^#[0-9a-f]{6}$/i.test(p.color)||!/^#[0-9a-f]{6}$/i.test(p.baseColor)||[...openings,...piers.slice(0,i)].some(o=>Math.min(o.to,p.to)>Math.max(o.from,p.from)))throw new Error('원기둥이 유효하지 않거나 출입구/진열면과 겹쳐');
  const signHeight=s.signHeight??.64;
  if(!Number.isFinite(signHeight)||signHeight<.25||signHeight>h-1.8)throw new Error('간판 높이가 출입구 높이와 맞지 않아');
  const panels=s.signPanels||[{from:0,to:1,color:color.sign,text:s.signText||s.nameJa,textColor:s.letterColor||'#f3f0e4'}];
  for(const [i,p] of panels.entries())if(![p.from,p.to].every(Number.isFinite)||p.from<0||p.to>1||p.to<=p.from||!/^#[0-9a-f]{6}$/i.test(p.color)||!/^#[0-9a-f]{6}$/i.test(p.textColor)||typeof p.text!=='string'||panels.slice(0,i).some(q=>Math.min(q.to,p.to)>Math.max(q.from,p.from)))throw new Error('간판 분할 패널이 유효하지 않거나 겹쳐');
  const openingL=-width/2+e.from*width,openingR=-width/2+e.to*width,doorW=openingR-openingL,doorX=(openingL+openingR)/2,doorH=h-signHeight-.04;
  box('paint',s.displayShelves?'#c4c6b7':'#161c1c',width,doorH+.03,.06,0,(doorH+.03)/2,Math.min(.14,d*.3));
  box('paint','#b5b8ad',width,.035,d-.08,0,.03,d/2);
  box('paint','#e4e3d5',width,.04,d-.08,0,doorH-.09,d/2);
  let cut=0;for(const o of [...openings,{from:1,to:1}]){box('paint',color.wall,(o.from-cut)*width,doorH,.10,(cut+o.from-1)*width/2,doorH/2,bays.length?d-.10:Math.min(.18,d*.42));cut=o.to;}
  const posts=new Set([-width/2+.05,width/2-.05,...openings.flatMap(o=>[(o.from-.5)*width,(o.to-.5)*width])].map(xx=>Math.max(-width/2+.05,Math.min(width/2-.05,xx))));
  for(const xx of posts)box('steel',color.frame,.055,doorH,.075,xx,doorH/2,d-.08);
  for(const o of openings)box('steel',color.frame,width*(o.to-o.from),.065,.07,(o.from+o.to-1)*width/2,doorH,d-.08);
  for(const p of piers){const radius=(p.to-p.from)*width/2,xx=(p.from+p.to-1)*width/2,baseH=doorH*p.baseFraction;shape('paint',p.baseColor,new THREE.CylinderGeometry(radius,radius,baseH,16).toNonIndexed(),xx,baseH/2,d-.08);shape('paint',p.color,new THREE.CylinderGeometry(radius,radius,doorH-baseH,16).toNonIndexed(),xx,(baseH+doorH)/2,d-.08);}
  for(const p of panels)box('paint',p.color,width*(p.to-p.from),signHeight,.14,(p.from+p.to-1)*width/2,h-signHeight/2,d-.07);
  box('paint',color.awning,width,.065,Math.min(.32,d),0,doorH-.03,d-.10,.08);
  box('light','#f4ead5',Math.max(.2,width-.25),.028,.04,0,doorH-.08,d-.055);
  box('steel','#707874',doorW,.045,d+.10,doorX,.025,d/2);
  if(e.type==='glass-door'){
   box('glass','#788f99',doorW-.10,doorH-.12,.018,doorX,doorH/2,d-.11);
   box('steel',color.frame,.035,doorH,.06,doorX,doorH/2,d-.07);
   for(const xx of[doorX-.09,doorX+.09])box('steel','#b9bdb7',.022,.34,.05,xx,1.12,d-.015);
  }
  if(s.displayShelves){
   const bays=Math.max(2,Math.floor(width/.95)),bayWidth=Math.min(.90,width/bays-.04);
   for(let bay=0;bay<bays;bay++){const xx=-width/2+(bay+.5)*width/bays;if(Math.abs(xx-doorX)<.65)continue;
    for(let row=0;row<5;row++){const yy=.20+row*.38;box('steel','#c3c3b9',bayWidth,.022,.13,xx,yy,.19);
     for(let col=0;col<6;col++){const px=xx-bayWidth*.41+col*bayWidth*.82/5,tint=['#d7d7c8','#8faaa1','#bfb17b','#bca6a4','#9aaebb','#dfddd1'][(col+row+bay)%6],hh=.12+(col%3)*.026;box('paint',tint,bayWidth*.115,hh,.065,px,yy+hh/2+.025,.20);box('paint','#eee9d9',bayWidth*.11,hh*.33,.005,px,yy+hh*.6,.235);}
    }
   }
   // 제품 상표는 지어내지 않고 사진 참고 진열색/소형 상자만 입체로 표현해.
   const shelfWidth=Math.min(1.2,width*.19),slots=[-width/2+shelfWidth/2+.12,width/2-shelfWidth/2-.12];
   for(const xx of slots)for(let row=0;row<4;row++){
    const yy=.24+row*.43;box('steel','#b9bcb1',shelfWidth,.035,Math.max(.12,d-.08),xx,yy,d*.48);
    for(let col=0;col<7;col++){const px=xx-shelfWidth*.41+col*shelfWidth*.82/6,tint=['#e2e2d9','#c5b35f','#b4c5b7','#c7b6b6'][col%4];box('paint',tint,shelfWidth*.105,.17+(col%3)*.035,.075,px,yy+.12,d*.53);}
   }
  }
  const frontPoint=[x,y,z];
  entries.push({id:s.id,buildingGmlId:b.gmlId,edgeIndex:f.edgeIndex,interval:[f.from,f.to],normal:[nx,nz],frontPoint,entrance:{...e},width,height:h,signHeight,projection:d,sourceUrls:[...s.sourceUrls],dimensionsEstimated:s.dimensionsEstimated===true});
  for(const [i,p] of panels.entries()){const point=new THREE.Vector3((p.from+p.to-1)*width/2,h-signHeight/2,d+.02).applyMatrix4(pose),panelWidth=width*(p.to-p.from);letters.push({id:s.id+'-panel-'+i,storeId:s.id,text:p.text,point:point.toArray(),normal:[nx,0,nz],color:p.textColor,size:Math.min(signHeight*.55,panelWidth/Math.max(1,Array.from(p.text).length)*.80),width:panelWidth});}
 }
 for(const [kind,b] of Object.entries(buckets))if(b.position.length){const geometry=new THREE.BufferGeometry();for(const name of['position','normal','uv','color'])geometry.setAttribute(name,new THREE.Float32BufferAttribute(b[name],name==='uv'?2:3));const mesh=new THREE.Mesh(geometry,materials[kind]);mesh.name='ground-floor-batch-'+kind;mesh.castShadow=mesh.receiveShadow=true;mesh.userData.ranges=b.ranges;group.add(mesh);}
 group.userData={stores:entries,lettering:letters,estimatedInteriorDepth:true};return group;
}
