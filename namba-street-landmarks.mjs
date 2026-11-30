import * as THREE from './assets/vendor/three/build/three.module.js';
import {facadeAnchor} from './namba-storefronts.mjs';
import {blenderKitGeometry} from './assets/namba-map/street-furniture/blender-kit.mjs';
import {lantern as paperLantern} from './assets/namba-map/blender-street-details.mjs';

function kit(name,extraColors={}){
 const group=new THREE.Group();group.name=name;
 const colors={red:'#b82f22',lightRed:'#d54c31',cream:'#d9d2b8',salmon:'#a99085',stone:'#5d625d',frame:'#303937',glass:'#31536b',dark:'#181c1c',white:'#e8e5d8',warm:'#ed9c43',teal:'#1b665c',neonBlue:'#659dff',...extraColors};
 const mats=Object.fromEntries(Object.entries(colors).map(([key,color])=>{const m=new THREE.MeshStandardMaterial({color,roughness:key==='red'||key==='lightRed'?.27:key==='glass'?.2:.76,metalness:key==='glass'?.45:key==='frame'?.65:.04});m.name=name+'-'+key;if(key==='warm'||key==='neonBlue'){m.emissive.set(color);m.emissiveIntensity=.5;}return [key,m];}));
 function add(geo,key,x=0,y=0,z=0,rx=0,ry=0,rz=0){const m=new THREE.Mesh(geo,mats[key]);m.position.set(x,y,z);m.rotation.set(rx,ry,rz);group.add(m);return m;}
 function box(key,w,h,d,x,y,z){return add(new THREE.BoxGeometry(w,h,d),key,x,y,z);}
 function oval(key,scale,at,rz=0){const [w,h]=Math.max(...scale)<.2?[10,6]:[20,12];const m=add(new THREE.SphereGeometry(1,w,h),key,...at,0,0,rz);m.scale.set(...scale);return m;}
 function rod(key,a,b,r1=.06,r2=r1){const p=new THREE.Vector3(...a),q=new THREE.Vector3(...b),d=q.clone().sub(p);const m=add(new THREE.CylinderGeometry(r2,r1,d.length(),10),key,...p.add(q).multiplyScalar(.5).toArray());m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());return m;}
 function curve(key,points,r=.06){const path=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p))),g=new THREE.TubeGeometry(path,12,r,7,false),p=g.attributes.position;for(let i=0;i<p.count;i++){const t=Math.floor(i/8)/12,c=path.getPointAt(t),v=new THREE.Vector3().fromBufferAttribute(p,i).sub(c).multiplyScalar(1-t*.8).add(c);p.setXYZ(i,v.x,v.y,v.z);}g.computeVertexNormals();return add(g,key);}
 function finish(bones=[]){
   group.updateMatrixWorld(true);const buckets=new Map();for(const m of group.children){const g=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone();g.applyMatrix4(m.matrixWorld);if(!buckets.has(m.material))buckets.set(m.material,{position:[],normal:[],uv:[],joints:[],parts:[]});const b=buckets.get(m.material),count=g.attributes.position.count,joint=m.userData.joint??0;b.parts.push({name:m.name||name+'-part',start:b.position.length/3,count,joint,sourceGeometry:m.geometry.name});for(const key of ['position','normal','uv'])b[key].push(...g.attributes[key].array);if(bones.length)for(let i=0;i<count;i++)b.joints.push(joint,0,0,0);g.dispose();m.geometry.dispose();}group.clear();
  for(const [material,b] of buckets){const g=new THREE.BufferGeometry();for(const key of ['position','normal','uv'])g.setAttribute(key,new THREE.Float32BufferAttribute(b[key],key==='uv'?2:3));g.userData.parts=b.parts;if(bones.length){g.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(b.joints,4));const weights=new Float32Array(b.joints.length);for(let i=0;i<weights.length;i+=4)weights[i]=1;g.setAttribute('skinWeight',new THREE.BufferAttribute(weights,4));}const mesh=bones.length?new THREE.SkinnedMesh(g,material):new THREE.Mesh(g,material);mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh);}
  // 관절 회전 중에도 끝부분의 광선 검사·컬링 경계를 보존해.
  if(bones.length){group.children[0].add(bones[0]);group.updateMatrixWorld(true);const skeleton=new THREE.Skeleton(bones);for(const mesh of group.children){mesh.bind(skeleton);mesh.computeBoundingSphere();mesh.boundingSphere.radius+=.25;}}
  return group;
 }
 return {group,box,oval,rod,curve,add,finish};
}
export function createKaniStorefront(width=14.5){
 const {group,box,oval,rod,curve,add,finish}=kit('kani-honten',{red:'#b1362a',lightRed:'#d45238',lantern:'#bb301d'});
 const fixed=new THREE.Bone(),bones=[fixed],motions=[];fixed.name='kani-fixed';
 const legGeometry=blenderKitGeometry('crabLeg').clone(),jawGeometry=blenderKitGeometry('crabClaw').clone();
 function armour(a,b,radius,depth=1){
  const p=new THREE.Vector3(...a),q=new THREE.Vector3(...b),axis=q.clone().sub(p);
  const m=add(legGeometry,'red',...p.lerp(q,.5).toArray());
  m.name='kani-leg-armour';m.scale.set(radius,axis.length(),radius*depth);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),axis.normalize());
  return m;
 }
 function jointSince(start,pivot,side,index,claw=false){const bone=new THREE.Bone();bone.name='kani-joint-'+side+'-'+index;bone.position.fromArray(pivot);fixed.add(bone);const joint=bones.length;bones.push(bone);for(const mesh of group.children.slice(start))mesh.userData.joint=joint;motions.push({bone,side,index,claw});}
 box('cream',width,11.3,.1,0,5.65,.04);
 // 写真の縦リブ、柱・梁、薄い瓦端。一般窓をこの面に重ねない。
 for(let x=-width/2+.16;x<width/2;x+=.22)box('white',.045,7.3,.09,x,7.1,.13);
 for(const x of[-width/2+.18,width/2-.18])box('salmon',.34,11.3,.26,x,5.65,.24);
 for(const y of[3.9,10.7]){box('salmon',width,.25,.32,0,y,.27);for(let x=-width/2+.1;x<width/2;x+=.23)add(new THREE.CylinderGeometry(.09,.09,.235,8), 'stone',x,y+.2,.43,0,0,Math.PI/2);}
 box('dark',width-.4,2.75,.1,0,1.42,.17);
 for(const x of[-width*.32,-1.55,1.55,width*.32])box('salmon',.24,2.8,.3,x,1.4,.4).name='kani-entry-frame';
 for(const s of[-1,1]){box('glass',1.34,2.25,.10,s*.74,1.2,.26).name='kani-glazed-door';for(const y of[.12,2.32])box('frame',1.42,.055,.10,s*.74,y,.35);box('frame',.065,2.25,.10,s*1.43,1.2,.35);rod('frame',[s*.17,.95,.43],[s*.17,1.55,.43],.025);}
 box('white',width-.15,.83,.43,0,3.3,.49);box('red',width,.13,.74,0,2.84,.62);
 const canopy=add(blenderKitGeometry('kinryuCanopy').clone(),'red',0,2.77,.80);
 canopy.scale.set(width-.2,.63,.92);box('red',width-.2,.06,.08,0,2.63,1.46);
 const lantern=new THREE.BufferGeometry();
 lantern.setAttribute('position',new THREE.Float32BufferAttribute(paperLantern[0],3));
 lantern.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(paperLantern[0].length/3*2),2));
 lantern.setIndex(paperLantern[1]);lantern.computeVertexNormals();
 let lanternGlow;
 for(let i=0;i<10;i++){
  const x=-width*.42+i*width*.84/9;
  const light=add(lantern,'lantern',x,2.40,1.34);light.scale.set(.29,.27,.29);light.name='kani-red-paper-lantern';
  lanternGlow=light.material;rod('frame',[x,2.52,1.34],[x,2.64,1.34],.026);
 }
 lanternGlow.emissive.set('#ff672a');lanternGlow.userData.nightDriven=true;
 for(let i=0;i<12;i++)box('cream',width*.075,.62,.055,-width*.44+i*width*.08,2.22,1.12).name='kani-noren-panel';
 for(const x of[-width*.30,width*.24]){
  box('frame',2.7,.15,.9,x,.85,.64);box('stone',2.65,.7,.08,x,.43,.22);
  box('glass',2.59,1.02,.06,x,1.45,.28).name='kani-menu-case';box('frame',2.72,.09,.82,x,1.98,.61);
  for(const s of[-1,1])box('frame',.055,1.04,.76,x+s*1.32,1.44,.63);
  // 메뉴 진열의 작은 입체 견본은 사진 참고 추정이며 실물 견본 확인이 아니야.
  for(const dx of[-.83,0,.83]){box('white',.68,.89,.035,x+dx,1.43,.89);oval('cream',[.24,.065,.14],[x+dx,1.12,1.01]);for(let i=0;i<3;i++)rod('lightRed',[x+dx-.13+i*.12,1.21,1.02],[x+dx-.09+i*.12,1.45,1.04],.035,.02);}
 }
 box('white',.87,7.1,.08,-width*.417,7.05,.24).name='kani-charcoal-banner';
 // 도색 조형물의 갑각·관절·8다리·2집게를 실제 볼륨으로 만들어.
 const carapace=add(blenderKitGeometry('crabCarapace').clone(),'red',0,6.8,1.05);
 carapace.scale.set(1.05,1.26,.48);carapace.name='kani-crab-shell';
 oval('red',[.59,.49,.21],[0,7.25,1.23]).name='kani-crab-crown';
 // 돌기 중심을 타원체 앞면에 맞춰야 갑각 내부에 묻히지 않아.
 const noduleGeometry=new THREE.SphereGeometry(1,7,4);
 for(let i=0;i<61;i++){
  const r=Math.sqrt((i+.5)/61)*.89,angle=i*2.39996,x=1.03*r*Math.cos(angle),dy=1.22*r*Math.sin(angle);
  const d=.030+.024*(.5+.5*Math.sin(i*3.82));
  const nodule=add(noduleGeometry,i%4?'red':'lightRed',x,6.8+dy,1.05+.48*Math.sqrt(1-r*r)+.024);
  nodule.scale.set(d,d*.86,d*.72);nodule.name='kani-shell-nodule';
 }
 for(const s of[-1,1]){
  rod('red',[s*.25,7.55,1.22],[s*.31,7.87,1.38],.07,.05);oval('dark',[.09,.11,.075],[s*.31,7.91,1.40]);
  for(let leg=0;leg<4;leg++){
   const y=7.2-leg*.50,a=[s*.75,7.18-leg*.34,1.03],b=[s*(2.45+(.12*leg)),y+.58-leg*.08,1.00],c=[s*(3.20+(.06*leg)),y+.18-leg*.16,.74];
   const start=group.children.length;
    const upper=armour(a,b,.188,1.06);upper.material.roughness=.34;
    oval('lightRed',[.138,.128,.129],b);
    const tip=b.map((v,i)=>v*.19+c[i]*.81);
    armour(b,tip,.105);curve('red',[b,tip,c],.075);
   jointSince(start,a,s,leg);
  }
   const start=group.children.length,a=[s*.78,7.64,1.12],b=[s*1.87,8.10,1.31],c=[s*1.66,8.82,1.52];
   armour(a,b,.21);oval('lightRed',[.155,.15,.144],b);armour(c,b,.235,1.12);
   oval('red',[.41,.29,.26],[s*1.47,8.96,1.53],s*.5);
   for(const [y,angle,size,isLower] of [[9.13,.035,1.25,false],[8.84,.20,1.18,true]]){
    const jaw=add(jawGeometry,'red',s*1.56,y,1.55,0,s>0?Math.PI:0,0);
    if(isLower)jaw.rotateX(Math.PI);
    jaw.rotateOnWorldAxis(new THREE.Vector3(0,0,1),-s*angle);
    jaw.scale.set(size,isLower?.90:1.12,1.20);jaw.name='kani-crab-claw';
   }
  jointSince(start,a,s,4,true);
 }
 finish(bones);const entry=new THREE.PointLight('#ffe0b1',0,6,2);entry.name='kani-entry-light';entry.position.set(0,1.7,.7);group.children[0].add(entry);const lights=[];for(const x of[-2.6,2.6]){const light=new THREE.SpotLight('#fff0dc',0,17,.70,.55,2);light.name='kani-front-floodlight';light.position.set(x,10.8,3.8);light.target.position.set(x*.5,6.6,1.0);group.children[0].add(light,light.target);lights.push(light);}
 group.userData={crabLegs:8,crabClaws:2,crabAnchor:[0,6.8,1.5],signAnchor:[0,3.3,.73],signWidth:width*.67,photoBasedDimensions:true,detailDimensionsEstimated:true,menuSamplesEstimated:true,charcoalBanner:[-width*.417,7.05,.30],mechanicalJoints:motions.length,motionTimingEstimated:true,motionSource:'https://prtimes.jp/main/html/rd/p/000000033.000093595.html',update(seconds){for(const {bone,side,index,claw}of motions)bone.rotation.z=side*(claw?.04:.06)*Math.sin(seconds*.72+index*.55+side*.35);},setNight(value){for(const light of lights)light.intensity=value?35:0;entry.intensity=value?4:0;lanternGlow.emissiveIntensity=value?.85:.055;}};
 group.userData.setNight(false);return group;
}
export function createNakazaStorefront(width=35.2,hasTsuruha=false,detailedSignboards=false){
 const {group,box,rod,add,finish}=kit('nakaza-building',detailedSignboards?{lemon:'#f0bb32',lacquer:'#242b29',vermilion:'#b83a24',jade:'#176754'}:{});
 box('dark',width,10,.14,0,5,.05);
 // 上部の青い反射パネルと押し出された枠。寸法・パネル割りは写真比例の推定。
 box('glass',width,7.25,.09,0,13.725,.15);
 for(let x=-width/2+.1;x<width/2;x+=1.48)box('frame',.065,7.25,.15,x,13.725,.24);
 for(const y of[10.1,12.5,14.9,17.35])box('frame',width,.07,.18,0,y,.26);
 for(const y of[3.5,6.65,9.95])box('red',width,.13,.22,0,y,.27);
 for(const x of[-width/2+.07,width/2-.07,width*.19,width*.395])box('red',.12,6.45,.25,x,6.7,.29);
 const gap=.18,redWidth=width*.21,towerGap=detailedSignboards?.86:0,start=-width/2+.45+redWidth+gap+towerGap,usable=width*.66-redWidth-gap-towerGap,columns=4,w=(usable-gap*(columns-1))/columns;
 const signs=[],signMaterials=new Map();
 function panel(id,text,key,color,x,y,w,h,size,vertical=false){
  if(id!=='nakaza')id='nakaza-panel-'+id;
  box('frame',w,h,.34,x,y,.26).name=id+'-case';
  const face=box(key,w-.13,h-.13,.035,x,y,.442);face.name=id+'-face';
  face.material.emissive.copy(face.material.color);signMaterials.set(face.material,key==='lacquer'?.52:.84);
  signs.push({id,text,color,x,y,z:.47,width:w-.22,height:h-.17,size,vertical});
 }
 if(detailedSignboards){
  panel('tsuruha','ツルハドラッグ','vermilion','#fff6e5',-width/2+.45+redWidth/2,6.665,redWidth,5.91,1.05);
  const rows=[
   [['manekineko','カラオケ まねきねこ','white','#a9412d',.42],['torikizoku','鳥貴族','lemon','#442213',.80],['bonkura','ぼんくら家','white','#251c16',.58],['monja','もんじゃ酒場','white','#29201b',.55]],
   [['sushiro','スシロー','white','#a31d2a',.72],['shirotaya','串かつ しろたや','white','#302622',.42],['kemuri','煙間','lacquer','#fff5e6',.68],['asobi','あそびタウン','lemon','#9e2329',.47]],
  ];
  rows.forEach((row,r)=>row.forEach(([id,text,key,color,size],i)=>{
   const x=start+w/2+i*(w+gap),y=8.23-r*3.13,split=r===1&&(i===1||i===2);
   panel(id,text,key,color,x,y+(split?.74:0),w,split?1.30:2.78,size);
   if(split)panel(i===1?'katsugyu':'akafuji',i===1?'京都勝牛':'神戸赤ふじ','white','#29201b',x,y-.74,w,1.30,.46);
  }));
  for(const angle of [.50,Math.PI+.50])add(new THREE.TorusGeometry(Math.min(w,2.78)*.385,.055,5,16,Math.PI-1),'red',start+w/2,5.10,.475,0,0,angle).name='nakaza-sushiro-arc';
  panel('building-west','中座くいだおれビル','lacquer','#ffe3a1',start-.49,6.7,.72,6.3,.42,true);
 }else{
  box('red',redWidth,5.91,.12,-width/2+.45+redWidth/2,6.665,.32);
  for(let row=0;row<2;row++)for(let col=0;col<columns;col++){const x=start+w/2+col*(w+gap),key=(row?['white','warm','white','white']:['white','white','dark','warm'])[col];box(key,w,2.78,.10,x,5.10+row*3.13,.30);}
 }
 const taroX=width*.30;
 for(let i=0;i<15;i++){const y=3.8+i*.38;rod(i%3===0?'red':i%3===1?'neonBlue':'white',[taroX-2.35,y,.36],[taroX-1.65,y+.62,.36],.022);rod(i%2?'neonBlue':'red',[taroX+1.55,y+.1,.36],[taroX+2.15,y+.7,.36],.022);}
 if(detailedSignboards)panel('nakaza','中座くいだおれビル','lacquer','#ffe3a1',width*.455,6.7,1.3,6.3,.58,true);
 else box('dark',1.3,6.3,.22,width*.455,6.7,.40);
 for(const s of[-1,1])box('white',.035,6.15,.025,width*.455+s*.62,6.7,.53);
 const lowerStart=hasTsuruha?width*.18:-width/2;
 if(detailedSignboards){
  const lowWidth=width/2-lowerStart-.75;
  let left=lowerStart+.10;
  for(const [id,text,key,color,ratio,size] of [['taro-parlor','TARO’S PARLOR','white','#722334',.24,.30],['ichibiriya','いちびり庵','white','#252323',.40,.48],['pivot','Pivot BASE','jade','#fff7e4',.36,.48]]){
   const w=ratio*lowWidth;panel(id,text,key,color,left+w/2,2.85,w-.08,.86,size);left+=w;
  }
 }else box('teal',width/2-lowerStart,1.02,.24,(width/2+lowerStart)/2,2.85,.32);
 box('red',.64,3.4,.55,width/2-.32,1.7,.40);
 for(let x=hasTsuruha?lowerStart+.05:-width/2+.4;x<width/2-1;x+=3.1){const w=Math.min(2.95,width/2-x-.05);box('glass',w,2.14,.09,x+w/2,1.14,.2);box('frame',.10,2.25,.2,x,1.13,.32);box('frame',w,.10,.2,x+w/2,.08,.32);}
 function setNight(night){for(const [m,brightness] of signMaterials)m.emissiveIntensity=night?brightness:.035;}
 setNight(false);
 group.userData={groundFloorShopReserved:hasTsuruha,referenceEpoch:'2025 renewal official photo',taroMount:[taroX,3.25,.65],signAnchor:[width*.455,6.7,.56],pivotAnchor:[width*.20,2.85,.46],tenantAnchors:{'nakaza-tenant-pivot':[-width/2+.45+redWidth/2,6.665,.40],'nakaza-tenant-sushiro':[start+w/2,5.1,.40],'nakaza-tenant-shirotaya':[start+w/2+(w+gap),5.1,.40],'nakaza-tenant-monja':[start+w/2+3*(w+gap),8.23,.40]},photoBasedDimensions:true,signs,setNight};return finish();
}
export function createStreetLandmarks(data,heightAt,hasNakazaTsuruha=false,detailedSignboards=false){
 const root=new THREE.Group();root.name='verified-street-landmarks';
 for(const [id,direction,make] of [[174743244,1,createKaniStorefront],[175002340,-1,createNakazaStorefront]]){
  const b=data.buildings.find(b=>b.osmId===id);if(!b)throw new Error('공식 점포 건물 매칭이 없어');const f=facadeAnchor(b,direction);
  const i=b.points.findIndex((a,i)=>i<b.points.length-1&&Math.abs(Math.hypot(a[0]-b.points[i+1][0],a[1]-b.points[i+1][1])-f.len)<1e-7),a=b.points[i],c=b.points[i+1];
  const x=(a[0]+c[0])/2+f.nx*.05,z=(a[1]+c[1])/2+f.nz*.05,y=Math.max(b.baseY,heightAt(x+f.nx,z+f.nz)??b.baseY)+.08;
  const group=make(Math.min(f.len-.3,id===174743244?14.5:35.2),id===175002340&&hasNakazaTsuruha,detailedSignboards);group.position.set(x,y,z);group.rotation.y=Math.atan2(f.nx,f.nz);Object.assign(group.userData,{osmId:id,gmlId:b.gmlId,direction,officialBaseY:b.baseY,gameGroundY:y,facade:{x,z,nx:f.nx,nz:f.nz,len:f.len}});root.add(group);
 }
 return root;
}
