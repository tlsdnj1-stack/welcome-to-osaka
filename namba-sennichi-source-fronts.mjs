import * as THREE from './assets/vendor/three/build/three.module.js';


const fronts=[
 {id:'sennichi-american',buildingId:'bldg_96980f75-e06a-4f17-8b14-25255c94a6f6',edge:9,from:.02,to:.98,height:3.4,address:'大阪府大阪市中央区道頓堀1-7-4',url:'https://sennichimae.com/streetmap/shop07/',sha256:'fd3fa951afb1e15126664ea018e7f35a8bf8b80f3fe34538bd70d9e165b77e12'},
 {id:'sennichi-kingemon',buildingId:'bldg_12b4f527-ce25-4acf-9ac7-338a315e8117',edge:2,from:.20,to:.97,height:2.4,address:'大阪府大阪市中央区道頓堀1-4-17',url:'https://sennichimae.com/streetmap/shop23/',sha256:'1c59c3ed0af1c8173220bff4d2e80ab08ee23ed1f47a9cca29725b4f515f7977'}
];

// shortcut: 사진의 하부 외관을 비례 추정한 메시야. 상호 글자·인쇄 간판과 상층/측후면은 별도 제작해야 해.
export function createSennichiSourceFronts(data,heightAt){
 if(!Array.isArray(data?.buildings)||typeof heightAt!=='function')throw new TypeError('원본 건물과 지면 함수가 필요해');
 const root=new THREE.Group();root.name='sennichi-source-fronts';const lights=[];
 for(const f of fronts){
  const b=data.buildings.find(b=>b.gmlId===f.buildingId),a=b?.points?.[f.edge],q=b?.points?.[f.edge+1];
  if(!a||!q||![...a,...q,b.baseY].every(Number.isFinite))throw Error('조사한 원본 건물/선분이 없어: '+f.id);
  const dx=q[0]-a[0],dz=q[1]-a[1],len=Math.hypot(dx,dz);
  if(!(len>0))throw Error('정면 선분이 퇴화했어: '+f.id);
  const area=b.points.slice(0,-1).reduce((sum,p,i)=>sum+p[0]*b.points[i+1][1]-b.points[i+1][0]*p[1],0),sign=area>0?1:-1,nx=dz/len*sign,nz=-dx/len*sign,t=(f.from+f.to)/2,x=a[0]+dx*t,z=a[1]+dz*t,y=heightAt(x+nx*.3,z+nz*.3);
  if(!Number.isFinite(y))throw Error('정면 지면 높이가 유효하지 않아: '+f.id);
  const g=new THREE.Group();g.name=f.id+'-source-front';g.position.set(x+nx*.055,Math.max(y,b.baseY)+.065,z+nz*.055);g.rotation.y=Math.atan2(nx,nz);root.add(g);
  const w=len*(f.to-f.from),h=f.height,materials={
   stone:new THREE.MeshStandardMaterial({color:f.id==='sennichi-american'?'#694b3f':'#4a3930',roughness:.76}),
   frame:new THREE.MeshStandardMaterial({color:f.id==='sennichi-american'?'#655a4a':'#382e27',metalness:.46,roughness:.4}),
   glass:new THREE.MeshStandardMaterial({color:'#34433f',metalness:.32,roughness:.22}),
   warm:new THREE.MeshStandardMaterial({color:'#ead5aa',emissive:'#ffd39c',emissiveIntensity:.025,roughness:.6}),
   red:new THREE.MeshStandardMaterial({color:'#bf4b27',roughness:.88})
  },buckets=new Map();lights.push(materials.warm);
  function part(name,geometry,material,xx,yy,zz){
   geometry.translate(xx,yy,zz);const bucket=buckets.get(material)??[];bucket.push({name,geometry});buckets.set(material,bucket);
  }
  function box(name,bw,bh,bd,xx,yy,zz,material='frame'){part(name,new THREE.BoxGeometry(bw,bh,bd),material,xx,yy,zz);}
  const xx=u=>(u-.5)*w;
  if(f.id==='sennichi-american'){
   box('stone-fascia',w,.85,.13,0,h-.425,.13,'stone');
   for(let i=1;i<8;i++)box('fascia-stone-joint',.009,.81,.009,xx(i/8),h-.425,.2,'frame');
   box('fascia-upper-trim',w,.045,.10,0,h-.025,.22);
   box('entry-soffit',w,.06,.31,0,2.51,.165);
   box('display-glazing',w*.45,1.65,.035,xx(.235),1.28,.25,'glass');
   box('display-stone-plinth',w*.46,.43,.11,xx(.24),.215,.15,'stone');
   for(const u of[.01,.245,.47,.52,.88,.98])box('entry-upright',.045,2.48,.075,xx(u),1.24,.27);
   box('display-transom',w*.46,.045,.08,xx(.24),1.93,.28);
   box('display-sill',w*.46,.06,.13,xx(.24),.45,.25);
   box('entry-glazing',w*.34,2.42,.035,xx(.70),1.24,.19,'glass');
   box('entry-door-stile',.035,2.46,.07,xx(.70),1.25,.27);
   for(const u of[.688,.712])box('entry-door-handle',.02,.32,.045,xx(u),1.14,.32);
   box('right-glazing',w*.07,1.84,.035,xx(.935),1.40,.25,'glass');
   box('right-stone-base',w*.10,.46,.11,xx(.94),.23,.15,'stone');
   box('entry-threshold',w*.36,.035,.28,xx(.70),.018,.18);
   for(let i=0;i<5;i++){
    const px=xx(.09+i*.19);part('exterior-sconce',new THREE.ConeGeometry(.095,.15,12,1,true),'warm',px,2.34,.22);
    box('sconce-mount',.035,.09,.035,px,2.45,.21);
   }
  }else{
   // 왼쪽 별도 탈출게임 출입구·상부 광고·식당 인쇄 간판은 이 제작 범위에서 제외해.
   box('canopy',w,.07,.32,0,h-.04,.17);
   for(let i=0;i<9;i++)box('canopy-rib',.035,.045,.32,xx((i+.5)/9),h-.025,.17);
   const doorFrom=.36,doorTo=.76,doorX=xx((doorFrom+doorTo)/2),doorW=(doorTo-doorFrom)*w;
   box('entry-glazing',doorW,2.11,.035,doorX,1.075,.17,'glass');
   for(const u of[doorFrom,(doorFrom+doorTo)/2,doorTo])box('door-upright',.04,2.15,.08,xx(u),1.095,.23);
   box('door-head',doorW,.045,.08,doorX,2.18,.23);
   box('door-handle',.025,.31,.045,xx(.57),1.09,.29);
   for(const [lo,hi] of[[.015,.33],[.79,.985]]){
    box('lattice-recess',(hi-lo)*w,2.16,.035,xx((lo+hi)/2),1.10,.11,'glass');
    const n=Math.max(2,Math.floor((hi-lo)*w/.12));
    for(let i=0;i<n;i++)box('timber-slat',.035,2.18,.065,xx(lo+(hi-lo)*(i+.5)/n),1.11,.23);
   }
   for(let i=0;i<3;i++)box('noren-leaf',doorW/3-.015,.34,.025,doorX+(i-1)*doorW/3,2.0,.29,'red');
   for(let i=0;i<7;i++){
    const px=xx(.08+i*.14);part('eave-lantern',new THREE.SphereGeometry(.065,10,8),'warm',px,2.265,.28);
    box('lantern-hanger',.014,.045,.014,px,2.35,.28);
   }
  }
  for(const [kind,parts] of buckets){
   const geometries=parts.map(p=>p.geometry.toNonIndexed()),geometry=new THREE.BufferGeometry();let start=0;
   for(const name of['position','normal','uv']){
    const arrays=geometries.map(g=>g.attributes[name].array),values=new Float32Array(arrays.reduce((n,a)=>n+a.length,0));let offset=0;
    for(const a of arrays){values.set(a,offset);offset+=a.length;}geometry.setAttribute(name,new THREE.BufferAttribute(values,name==='uv'?2:3));
   }
   geometry.userData.parts=parts.map((p,i)=>{const count=geometries[i].attributes.position.count,range={name:p.name,start,count};start+=count;return range;});
   for(const p of parts)p.geometry.dispose();for(const geometry of geometries)geometry.dispose();
   const mesh=new THREE.Mesh(geometry,materials[kind]);mesh.name=f.id+'-'+kind;mesh.castShadow=mesh.receiveShadow=true;g.add(mesh);
  }
  for(const [key,material]of Object.entries(materials))if(!buckets.has(key))material.dispose();
  g.userData={buildingId:f.buildingId,address:f.address,fullEnvelope:false,currentAppearanceVerified:false,dimensionsEstimated:true,photoTextureUsed:false,implementedHeight:h,front:{edgeIndex:f.edge,interval:[f.from,f.to],normal:[nx,0,nz],width:w},provenance:[{url:f.url,sha256:f.sha256,use:'geometry-reference-only',captureDate:null}],unimplemented:['상호 입체 글자·인쇄 간판','상층·측후면·옥상','정확한 설치 치수·현행 외관'],notice:'사진 관찰에 따른 부분 하부 입면 초안이야. 전층·전면 실사 완성이 아니야.'};
 }
 root.userData.setNight=night=>{for(const material of lights)material.emissiveIntensity=night?.16:.025;};
 return root;
}
