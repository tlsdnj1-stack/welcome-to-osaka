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
   for(const [material,b] of buckets){const g=new THREE.BufferGeometry();for(const key of ['position','normal','uv'])g.setAttribute(key,new THREE.Float32BufferAttribute(b[key],key==='uv'?2:3));g.userData.parts=b.parts;if(bones.length){g.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(b.joints,4));const weights=new Float32Array(b.joints.length);for(let i=0;i<weights.length;i+=4)weights[i]=1;g.setAttribute('skinWeight',new THREE.BufferAttribute(weights,4));}const mesh=bones.length?new THREE.SkinnedMesh(g,material):new THREE.Mesh(g,material);mesh.castShadow=!material.transparent;mesh.receiveShadow=true;group.add(mesh);}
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
export function createNakazaStorefront(width=35.2,hasTsuruha=false,detailedSignboards=false,cornerEdges=[]){
 const {group,box,rod,oval,add,finish}=kit('nakaza-building',detailedSignboards?{
  lemon:'#ffcc21',lacquer:'#151318',vermilion:'#d83229',jade:'#087d68',violet:'#30254d',
  rib:'#26252a',glassDeep:'#203b58',glassLit:'#805532',shopWood:'#774022',doorGlass:'#8cb6bb',
  tubeRed:'#ff061d',tubeBlue:'#1650ff',tubeIce:'#c5e8ff',bulb:'#ffc46e'
 }:{});
 box('dark',width,10,.14,0,5,.05);
 // 上部の青い反射パネルと押し出された枠。寸法・パネル割りは写真比例の推定。
 box('glass',width,7.25,.09,0,13.725,.15);
 if(detailedSignboards){
  for(let x=-width/2+.1,i=0;x+1.48<width/2;x+=1.48,i++)for(let row=0;row<3;row++){
   const n=(i*7+row*11)%19;
   box(n<2?'glassLit':n<9?'glassDeep':'glass',1.38,2.26,.03,x+.73,11.32+row*2.42,.207);
  }
 }
 for(let x=-width/2+.1;x<width/2;x+=1.48)box('frame',.065,7.25,.15,x,13.725,.24);
 for(const y of[10.1,12.5,14.9,17.35])box('frame',width,.07,.18,0,y,.26);
 for(const y of[3.5,6.65,9.95])box('red',width,.13,.22,0,y,.27);
 for(const x of[-width/2+.07,width/2-.07,width*.19,width*.395])box('red',.12,6.45,.25,x,6.7,.29);
 const gap=.18,redWidth=width*.21,towerGap=detailedSignboards?.86:0,start=-width/2+.45+redWidth+gap+towerGap,usable=width*.66-redWidth-gap-towerGap,columns=4,w=(usable-gap*(columns-1))/columns;
 const signs=[],signMaterials=new Map(),lighting=[];
 function illuminate(material,day,night){
  material.emissive.copy(material.color);material.userData.nightDriven=true;
  material.emissiveIntensity=day;signMaterials.set(material,{day,night});
 }
 function panel(id,text,key,color,x,y,w,h,size,vertical=false,wall){
  if(id!=='nakaza'&&!wall)id='nakaza-panel-'+id;
  const at=wall?.box??box;
  const housing=at('frame',w,h,.34,x,y,.26);housing.name=id+'-case';
  const face=at(key,w-.13,h-.13,.035,x,y,.442);face.name=id+'-face';
  illuminate(face.material,.035,key==='lacquer'?.31:key==='white'?.69:.9);
  const [px,py,pz]=wall?wall.point(x,y,.47):[x,y,.47];
  signs.push({id,text,color,x:px,y:py,z:pz,yaw:wall?.yaw??0,width:w-.22,height:h-.17,size,vertical});
 }
 if(detailedSignboards){
  const screenX=-width/2+.45+redWidth/2;
  panel('tsuruha','ツルハドラッグ','white','#fff6e5',screenX,6.665,redWidth,5.91,1.05);
  const inset=box('vermilion',redWidth*.87,3.86,.004,screenX,7.17,.463);
  illuminate(inset.material,.04,.67);
  for(const dy of[-2.77,2.77])box('tubeBlue',redWidth-.18,.11,.016,screenX,6.665+dy,.463);
  for(let i=0;i<7;i++){
   const feather=box('lemon',.095,1.05+i*.054,.012,screenX+redWidth*.20+i*.11,5.92+i*.13,.473);
   feather.rotation.z=-.48;
  }
  for(let i=0;i<3;i++)box('vermilion',.54+i*.30,.045,.012,screenX-redWidth*.19,4.05+i*.20,.467);
  const rows=[
   [['manekineko','カラオケ まねきねこ','white','#a9412d',.42],['torikizoku','鳥貴族','lemon','#442213',.80],['bonkura','ぼんくら家','white','#251c16',.58],['monja','もんじゃ酒場','white','#29201b',.55]],
   [['sushiro','スシロー','white','#a31d2a',.72],['shirotaya','串かつ しろたや','white','#302622',.42],['kemuri','煙間','lacquer','#fff5e6',.68],['asobi','あそびタウン','lemon','#9e2329',.47]],
  ];
  rows.forEach((row,r)=>row.forEach(([id,text,key,color,size],i)=>{
   const x=start+w/2+i*(w+gap),y=8.23-r*3.13,split=r===1&&(i===1||i===2);
   panel(id,text,key,color,x,y+(split?.74:0),w,split?1.30:2.78,size);
   if(split)panel(i===1?'katsugyu':'akafuji',i===1?'京都勝牛':'神戸赤ふじ','white','#29201b',x,y-.74,w,1.30,.46);
  }));
  const catX=start+w/2,catY=8.81;
  const cat=oval('cream',[.39,.27,.031],[catX,catY,.481]);
  illuminate(cat.material,.035,.47);
  for(const side of[-1,1]){
   const ear=box('shopWood',.20,.20,.029,catX+side*.29,catY+.18,.477);ear.rotation.z=side*.53;
   oval('lacquer',[.028,.036,.013],[catX+side*.13,catY+.018,.511]);
   rod('shopWood',[catX+side*.20,catY-.07,.51],[catX+side*.36,catY-.045,.507],.010);
  }
  oval('vermilion',[.04,.03,.014],[catX,catY-.065,.505]);
  Object.assign(signs.find(s=>s.id==='nakaza-panel-manekineko'),{y:7.85,height:.92});
  const torikizokuX=catX+w+gap;
  box('white',w-.26,.30,.02,torikizokuX,7.33,.463);
  for(let i=-3;i<=3;i++)box('vermilion',.18,.023,.016,torikizokuX+i*.25,7.34,.482);
  const monjaX=catX+3*(w+gap);
  for(let i=-3;i<=3;i++){
   const accent=box('lemon',.29,.22,.025,monjaX+i*.35,7.06,.463);accent.rotation.z=(i%2?1:-1)*.15;
  }
  for(const [x,y,key] of [[-.31,-.43,'tubeBlue'],[.30,.44,'vermilion'],[.34,-.22,'tubeBlue'],[-.24,.33,'vermilion']]){
   oval(key,[.14,.12,.016],[monjaX+x*w,5.1+y,.473]);
  }
  for(const angle of [.33,Math.PI+.33])add(new THREE.TorusGeometry(Math.min(w,2.78)*.416,.092,7,24,Math.PI-.66),'vermilion',start+w/2,5.10,.485,0,0,angle).name='nakaza-sushiro-arc';
  panel('building-west','中座くいだおれビル','lacquer','#ffe3a1',start-.49,6.7,.72,6.3,.42,true);
 }else{
  box('red',redWidth,5.91,.12,-width/2+.45+redWidth/2,6.665,.32);
  for(let row=0;row<2;row++)for(let col=0;col<columns;col++){const x=start+w/2+col*(w+gap),key=(row?['white','warm','white','white']:['white','white','dark','warm'])[col];box(key,w,2.78,.10,x,5.10+row*3.13,.30);}
 }
 const taroX=width*.30;
 if(detailedSignboards){
  const bayWidth=width*.20,blue='tubeBlue',ice='tubeIce',red='tubeRed';
  const tube=(color,a,b)=>{
   const m=rod(color,a,b,.034);m.name='nakaza-neon-tube';
   illuminate(m.material,.07,color===blue?2.2:color===ice?2.05:1.55);
  };
  box('lacquer',bayWidth,6.38,.10,taroX,6.72,.41);
  for(let x=taroX-bayWidth/2+.08;x<taroX+bayWidth/2;x+=.19)box('rib',.038,6.25,.036,x,6.72,.474).name='nakaza-taro-backdrop-rib';
  for(const y of[3.54,9.98]){
   const edge=box(red,width,.038,.035,0,y,.491);illuminate(edge.material,.07,1.55);
  }
  for(const [x,y,dx,dy,key] of [
   [-.46,3.96,.17,.94,ice],[-.35,4.25,.20,1.18,blue],[-.24,4.28,.21,1.20,red],[-.43,5.30,.20,1.08,ice],[-.48,6.32,.23,1.35,blue],[-.34,6.94,.19,1.13,red],[-.47,8.46,.16,1.08,ice],
   [.13,4.02,.20,1.18,blue],[.27,4.10,.20,1.28,red],[.36,4.18,.13,.81,ice],[.21,5.48,.25,.90,blue],[.14,7.63,.30,-1.20,blue],[.24,8.36,.22,-.84,red],[.19,8.39,.18,1.20,red],[.08,8.57,.17,1.09,blue],[.34,8.55,.11,.69,ice]
  ])tube(key,[taroX+x*bayWidth,y,.509],[taroX+(x+dx)*bayWidth,y+dy,.509]);
  for(const x of[width*.455-.58,width*.455+.58,start-.78,start-.20]){
   const edge=box(ice,.031,6.12,.032,x,6.7,.51);illuminate(edge.material,.07,2.4);
  }
  for(const [index,[a,b]] of cornerEdges.entries()){
   const dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz),yaw=Math.atan2(-dz,dx);
   const ux=dx/length,uz=dz/length;
   const point=(u,y,z)=>[a[0]+u*ux-z*uz,y,a[1]+u*uz+z*ux];
   const edgeBox=(key,w,h,d,u,y,z)=>{
    const m=box(key,w,h,d,...point(u,y,z));m.rotation.y=yaw;return m;
   };
   edgeBox('lacquer',length,6.5,.12,length/2,6.73,.08);
   for(let u=.12;u<length;u+=.21)edgeBox('rib',.035,6.31,.027,u,6.73,.157);
   for(const y of[3.48,9.99])edgeBox(red,length,.043,.044,length/2,y,.209);
   if(index===0){
    for(const u of[.17,length-.17])edgeBox(ice,.035,5.95,.045,u,6.72,.226);
    edgeBox('lacquer',length,1.64,.13,length/2,.84,.08);
    edgeBox('vermilion',length,1.82,.13,length/2,2.57,.08);
    add(new THREE.TorusGeometry(.51,.035,7,32),'bulb',...point(length/2,2.48,.171),0,yaw).name='nakaza-corner-medallion';
    for(const [v,w] of [[-.23,.73],[-.08,.88],[.10,.92],[.23,.78]])edgeBox('bulb',w,.026,.022,length/2,2.48+v,.169);
    edgeBox('bulb',.029,.58,.024,length/2,2.61,.172);
    for(const u of[-.19,.19])edgeBox('bulb',.027,.31,.024,length/2+u,2.30,.172);
    continue;
   }
   const pivotBand=edgeBox('jade',length-.06,.82,.18,length/2,2.98,.17);
   pivotBand.name='nakaza-side-pivot-band';
   illuminate(pivotBand.material,.035,.90);
   edgeBox('shopWood',length-.10,.16,.45,length/2,2.45,.26);
   const shopLight=edgeBox('bulb',length-.19,.043,.08,length/2,2.36,.39);
   illuminate(shopLight.material,.035,1.8);
   for(let u=.1;u<length-.4;u+=1.48){
    const w=Math.min(1.43,length-u-.08),mid=u+w*.5;
    const pane=edgeBox('glassLit',w,2.24,.06,mid,1.19,.123);
    illuminate(pane.material,.015,.27);pane.name='nakaza-side-shop-glazing';
    edgeBox('frame',.056,2.24,.17,u,1.19,.24);
    edgeBox('shopWood',w*.84,.14,.12,mid,.95,.24);
    edgeBox('frame',w,.08,.16,mid,.12,.28);
    edgeBox('bulb',.12,.064,.07,mid,1.87,.32);
   }
   const sideWidth=Math.min(length-.36,3.45),u=.30+sideWidth/2,wall={box:edgeBox,point,yaw};
   panel('nakaza-side-giraffe','GIRAFFE','violet','#f4cf85',u,8.30,sideWidth,2.82,.41,false,wall);
   const wordmark=signs.at(-1);wordmark.y=7.65;wordmark.height=.65;
   const giraffe=new THREE.Shape();
   const outline=[[-.40,-.16],[-.39,.10],[-.19,.20],[.18,.17],[.28,.56],[.39,1.14],[.50,1.19],[.64,1.10],[.62,1.01],[.49,.98],[.46,.54],[.38,.17],[.42,-.37],[.32,-.37],[.23,-.04],[.06,-.11],[-.15,-.12],[-.24,-.40],[-.34,-.40],[-.27,-.07]];
   outline.forEach(([x,y],i)=>i?giraffe.lineTo(x,y):giraffe.moveTo(x,y));giraffe.closePath();
   const mark=add(new THREE.ExtrudeGeometry(giraffe,{depth:.018,bevelEnabled:false}),'bulb',...point(u-.12,8.25,.46),0,yaw);
   mark.name='nakaza-side-giraffe-mark';mark.scale.set(.7,.92,1);
   panel('nakaza-side-ogawa','小川商店','white','#1f211f',u,5.28,sideWidth,2.82,.52,false,wall);
   edgeBox('vermilion',.47,.20,.02,u,5.89,.467);
   edgeBox('shopWood',.85,.024,.02,u,4.63,.467);
   for(let i=0;i<7;i++){
    const u=.29+sideWidth+i*.39;
    tube([blue,ice,red][i%3],point(u,4.1,.22),point(u+.70,5.85,.22));
    tube([red,blue,ice][i%3],point(u,7.0,.22),point(u+.70,8.89,.22));
   }
  }
  // Local fixtures light the relief rather than increasing the brightness of the entire street.
  for(const [x,targetX] of [[taroX-1.85,taroX-.58],[taroX+1.65,taroX+.49]]){
   rod('frame',[x,10.18,.26],[x,10.36,2.18],.036);
   const lamp=box('bulb',.28,.12,.24,x,10.25,2.14);illuminate(lamp.material,.035,1.8);
   const light=new THREE.SpotLight('#ffe3c4',0,11,.58,.7,2);
   light.position.set(x,10.23,2.14);light.target.position.set(targetX,6.05,.92);
   lighting.push({light,night:76});
  }
 }else for(let i=0;i<15;i++){const y=3.8+i*.38;rod(i%3===0?'red':i%3===1?'neonBlue':'white',[taroX-2.35,y,.36],[taroX-1.65,y+.62,.36],.022);rod(i%2?'neonBlue':'red',[taroX+1.55,y+.1,.36],[taroX+2.15,y+.7,.36],.022);}
 if(detailedSignboards)panel('nakaza','中座くいだおれビル','lacquer','#ffe3a1',width*.455,6.7,1.3,6.3,.58,true);
 else box('dark',1.3,6.3,.22,width*.455,6.7,.40);
 for(const s of[-1,1])box('white',.035,6.15,.025,width*.455+s*.62,6.7,.53);
 const lowerStart=hasTsuruha?width*.18:-width/2;
 if(detailedSignboards){
  const lowWidth=width/2-lowerStart-.75;
  let left=lowerStart+.10;
  for(const [id,text,key,color,ratio,size] of [['taro-parlor','TARO’S PARLOR','white','#722334',.22,.30],['ichibiriya','いちびり庵','white','#252323',.36,.48],['pivot','Pivot BASE','jade','#fff7e4',.42,.48]]){
   const w=ratio*lowWidth,x=left+w/2;
   panel(id,text,key,color,x,2.85,w-.08,.86,size);
   const back=box('glassLit',w-.10,2.22,.055,x,1.18,.176);
   illuminate(back.material,.015,.27);
   const canopy=box(id==='pivot'?'shopWood':'vermilion',w-.11,.16,.43,x,2.23,.39);canopy.rotation.x=-.10;
   const strip=box('bulb',w*.86,.038,.063,x,2.15,.49);illuminate(strip.material,.035,1.8);
   for(const dx of[-.48,-.18,.18,.48]){
    box('frame',.056,2.10,.19,x+w*dx,1.14,.364);
    box('shopWood',.12,2.19,.14,x+w*dx,1.16,.23);
   }
   for(const dx of[-.33,.33]){
    const displayX=x+w*dx;
    if(id==='ichibiriya'){
     for(const y of[.48,1.04,1.54]){
      box('shopWood',w*.24,.066,.17,displayX,y,.30);
      for(let i=-1;i<=1;i++)box(i%2?'vermilion':'cream',.18,.14+i*.024,.09,displayX+i*w*.065,y+.097,.333);
     }
    }else{
     box('shopWood',w*.24,.18,.17,displayX,.94,.31);
     const pendant=box('bulb',.13,.061,.085,displayX,1.8,.33);
     illuminate(pendant.material,.035,1.8);
     rod('frame',[displayX,1.82,.32],[displayX,2.13,.32],.013);
    }
   }
   const glazing=box('doorGlass',w-.17,2.06,.019,x,1.14,.432).material;
   glazing.transparent=true;glazing.opacity=.17;glazing.depthWrite=false;
   for(const dx of[-.09,.09])box('frame',.028,.43,.05,x+dx,1.11,.47);
   left+=w;
  }
 }else box('teal',width/2-lowerStart,1.02,.24,(width/2+lowerStart)/2,2.85,.32);
 box('red',.64,3.4,.55,width/2-.32,1.7,.40);
 for(let x=hasTsuruha?lowerStart+.05:-width/2+.4;!detailedSignboards&&x<width/2-1;x+=3.1){
  const w=Math.min(2.95,width/2-x-.05);box('glass',w,2.14,.09,x+w/2,1.14,.2);
  box('frame',.10,2.25,.2,x,1.13,.32);box('frame',w,.10,.2,x+w/2,.08,.32);
 }
 function setNight(night){
  for(const [material,levels] of signMaterials)material.emissiveIntensity=night?levels.night:levels.day;
  for(const {light,night:intensity} of lighting)light.intensity=night?intensity:0;
 }
 group.userData={groundFloorShopReserved:hasTsuruha,referenceEpoch:'2025 renewal official photo',taroMount:[taroX,3.25,.65],signAnchor:[width*.455,6.7,.56],pivotAnchor:[width*.20,2.85,.46],tenantAnchors:{'nakaza-tenant-pivot':[-width/2+.45+redWidth/2,6.665,.40],'nakaza-tenant-sushiro':[start+w/2,5.1,.40],'nakaza-tenant-shirotaya':[start+w/2+(w+gap),5.1,.40],'nakaza-tenant-monja':[start+w/2+3*(w+gap),8.23,.40]},photoBasedDimensions:true,signs,setNight};
 finish();for(const {light} of lighting)group.add(light,light.target);return group;
}
export function createStreetLandmarks(data,heightAt,hasNakazaTsuruha=false,detailedSignboards=false){
 const root=new THREE.Group();root.name='verified-street-landmarks';
 for(const [id,direction,make] of [[174743244,1,createKaniStorefront],[175002340,-1,createNakazaStorefront]]){
  const b=data.buildings.find(b=>b.osmId===id);if(!b)throw new Error('공식 점포 건물 매칭이 없어');const f=facadeAnchor(b,direction);
  const i=b.points.findIndex((a,i)=>i<b.points.length-1&&Math.abs(Math.hypot(a[0]-b.points[i+1][0],a[1]-b.points[i+1][1])-f.len)<1e-7),a=b.points[i],c=b.points[i+1];
  const x=(a[0]+c[0])/2+f.nx*.05,z=(a[1]+c[1])/2+f.nz*.05,y=Math.max(b.baseY,heightAt(x+f.nx,z+f.nz)??b.baseY)+.08;
   const cornerEdges=[];
   if(id===175002340&&detailedSignboards){
    const local=([px,pz])=>[(px-x)*f.nz-(pz-z)*f.nx,(px-x)*f.nx+(pz-z)*f.nz];
    const count=b.points.length-1,forward=local(a)[0]<local(c)[0],step=forward?1:-1;
    const end=forward?i+1:i;
    const [corner,chamfer,side]=[0,1,2].map(n=>local(b.points[(end+n*step+count)%count]));
    const sideEnd=chamfer.map((v,axis)=>v+(side[axis]-v)*Math.min(1,7.3/Math.hypot(side[0]-chamfer[0],side[1]-chamfer[1])));
    cornerEdges.push([corner,chamfer],[chamfer,sideEnd]);
   }
   const group=make(Math.min(f.len-.3,id===174743244?14.5:35.2),id===175002340&&hasNakazaTsuruha,detailedSignboards,cornerEdges);group.position.set(x,y,z);group.rotation.y=Math.atan2(f.nx,f.nz);Object.assign(group.userData,{osmId:id,gmlId:b.gmlId,direction,officialBaseY:b.baseY,gameGroundY:y,facade:{x,z,nx:f.nx,nz:f.nz,len:f.len}});root.add(group);
 }
 return root;
}
