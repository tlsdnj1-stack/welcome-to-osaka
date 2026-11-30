import * as THREE from './assets/vendor/three/build/three.module.js';
import {batchAvatarParts} from './namba-avatar-batching.mjs';
import {createCodexExplorerAvatar} from './namba-codex-avatar.mjs';
export function pointInPolygon(x,z,points){let yes=false;for(let i=0,j=points.length-1;i<points.length;j=i++){const a=points[i],b=points[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])yes=!yes;}return yes;}
export function edgeDistance(x,z,points){let best=Infinity;for(let i=0,j=points.length-1;i<points.length;j=i++){const a=points[j],b=points[i],dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1)));best=Math.min(best,Math.hypot(x-a[0]-t*dx,z-a[1]-t*dz));}return best;}
export function createExplorerAvatar({coat='#768a83',height=1.74}={}){
 const root=new THREE.Group();root.name='explorer-adult';
 const palette={skin:'#d1a78b',coat,trousers:'#343d49',hair:'#302c29',shoe:'#292d30',sole:'#a6a29a',eyes:'#282728',seam:'#aaafa7'};
 const mats=Object.fromEntries(Object.entries(palette).map(([k,color])=>[k,new THREE.MeshStandardMaterial({color,roughness:k==='shoe'?.55:.83})]));
 function part(parent,key,g,x,y,z,sx=1,sy=1,sz=1){const m=new THREE.Mesh(g,mats[key]);m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.castShadow=m.receiveShadow=true;parent.add(m);return m;}
 const ball=(p,k,x,y,z,sx,sy,sz)=>part(p,k,new THREE.SphereGeometry(1,12,8),x,y,z,sx,sy,sz);
 const box=(p,k,x,y,z,w,h,d)=>part(p,k,new THREE.BoxGeometry(w,h,d),x,y,z);
 const limb=(p,k,length,r1,r2)=>part(p,k,new THREE.CylinderGeometry(r1,r2,length,12),0,-length/2,0);
 const body=new THREE.Group();root.add(body);
 const torso=new THREE.LatheGeometry([new THREE.Vector2(.175,.90),new THREE.Vector2(.176,.96),new THREE.Vector2(.168,1.10),new THREE.Vector2(.193,1.31),new THREE.Vector2(.213,1.40),new THREE.Vector2(.14,1.46),new THREE.Vector2(.065,1.48)],16);
 torso.normalizeNormals();const jacket=part(body,'coat',torso,0,0,0,1,1,.63);jacket.name='tailored-jacket';
 function stitch(parent,name,points,radius=.003){const path=new THREE.CurvePath();for(let i=1;i<points.length;i++)path.add(new THREE.LineCurve3(new THREE.Vector3(...points[i-1]),new THREE.Vector3(...points[i])));const m=part(parent,'seam',new THREE.TubeGeometry(path,32,radius,5,false),0,0,0);m.name=name;return m;}
 stitch(body,'jacket-zipper',[[0,.96,.116],[0,1.10,.111],[0,1.31,.127],[0,1.40,.140],[0,1.43,.117]],.004);
 for(const [label,s]of[['left',-1],['right',1]]){const collar=box(body,'coat',s*.052,1.449,.089,.056,.081,.020);collar.rotation.set(-.7,0,-s*.22);collar.name=label+'-collar';const xs=[s*.11-.035,s*.11,s*.11+.035];stitch(body,label+'-pocket-piping',xs.map(x=>[x,1.04,.102*Math.sqrt(1-(x/.161)**2)+.004]));}
 const soleShape=new THREE.Shape();soleShape.moveTo(-.046,.07);soleShape.lineTo(.046,.07);soleShape.quadraticCurveTo(.056,.068,.057,.044);soleShape.lineTo(.063,-.068);soleShape.quadraticCurveTo(.066,-.155,.028,-.172);soleShape.quadraticCurveTo(0,-.181,-.028,-.172);soleShape.quadraticCurveTo(-.066,-.155,-.063,-.068);soleShape.lineTo(-.057,.044);soleShape.quadraticCurveTo(-.056,.068,-.046,.07);
 ball(body,'trousers',0,.91,0,.15,.12,.095);part(body,'skin',new THREE.CylinderGeometry(.045,.05,.09,12),0,1.49,0);
 const head=new THREE.Group();head.position.y=1.50;body.add(head);
 ball(head,'skin',0,.11,0,.083,.118,.083);ball(head,'skin',0,.075,.082,.016,.021,.023);
 for(const s of[-1,1]){ball(head,'skin',s*.084,.10,0,.014,.027,.018);ball(head,'eyes',s*.031,.129,.079,.006,.004,.003);box(head,'hair',s*.031,.146,.076,.025,.005,.004);}
 box(head,'eyes',0,.054,.076,.026,.003,.003);
 const hairCap=new THREE.SphereGeometry(1,16,10,0,Math.PI*2,0,Math.PI*.57),hp=hairCap.attributes.position,hn=hairCap.attributes.normal;
 for(let i=0;i<hp.count;i++){const x=hp.getX(i),y=hp.getY(i),z=hp.getZ(i),r=Math.hypot(x,z),front=Math.max(0,z/(r||1)),angle=Math.atan2(r,y)*(1-.13/.57*front*front),f=r>1e-8?Math.sin(angle)/r:0,xx=x*f,yy=Math.cos(angle),zz=z*f;hp.setXYZ(i,xx,yy,zz);hn.setXYZ(i,xx,yy,zz);}
 part(head,'hair',hairCap,0,.145,-.006,.089,.095,.091);
 for(let i=0;i<5;i++)ball(head,'hair',-.064+i*.028,.197-i*.002,.055,.021,.024,.026);
 const joints={head,body};
 for(const [label,s]of[['left',-1],['right',1]]){
  const hip=new THREE.Group();hip.position.set(s*.092,.90,0);body.add(hip);joints[label+'Hip']=hip;
  limb(hip,'trousers',.43,.082,.059);const knee=new THREE.Group();knee.position.y=-.43;hip.add(knee);joints[label+'Knee']=knee;
  limb(knee,'trousers',.39,.057,.042);ball(knee,'shoe',0,-.405,.044,.060,.050,.122);
  const soleGeometry=new THREE.ExtrudeGeometry(soleShape,{depth:.022,bevelEnabled:true,bevelSize:.002,bevelThickness:.002,bevelSegments:1,curveSegments:6});soleGeometry.rotateX(-Math.PI/2);const sole=part(knee,'sole',soleGeometry,0,-.456,0);sole.name=label+'-outsole';
  const lacePositions=[],laceNormals=[];for(let row=0;row<3;row++){const z=.058+row*.023,path=new THREE.CatmullRomCurve3([-.023,0,.023].map(x=>new THREE.Vector3(x,-.405+.05*Math.sqrt(1-(x/.06)**2-((z-.044)/.122)**2)+.003,z)));const g=new THREE.TubeGeometry(path,8,.0022,4,false).toNonIndexed();lacePositions.push(...g.attributes.position.array);laceNormals.push(...g.attributes.normal.array);g.dispose();}const laceGeo=new THREE.BufferGeometry();laceGeo.setAttribute('position',new THREE.Float32BufferAttribute(lacePositions,3));laceGeo.setAttribute('normal',new THREE.Float32BufferAttribute(laceNormals,3));const laces=part(knee,'sole',laceGeo,0,0,0);laces.name=label+'-laces';
  const arm=new THREE.Group();arm.position.set(s*.204,1.405,0);arm.rotation.z=s*.08;body.add(arm);joints[label+'Arm']=arm;
  ball(arm,'coat',0,-.02,0,.073,.067,.066);limb(arm,'coat',.29,.070,.052);const elbow=new THREE.Group();elbow.position.y=-.29;arm.add(elbow);joints[label+'Elbow']=elbow;
  limb(elbow,'coat',.245,.052,.035);const cuff=part(elbow,'coat',new THREE.CylinderGeometry(.038,.041,.038,12),0,-.235,0);cuff.name=label+'-cuff';
  const palm=ball(elbow,'skin',0,-.282,.006,.031,.042,.023);palm.name=label+'-palm';const thumb=ball(elbow,'skin',s*.033,-.278,.014,.014,.026,.015);thumb.rotation.z=s*.5;thumb.name=label+'-thumb';
  for(let finger=0;finger<4;finger++){const f=ball(elbow,'skin',(finger-1.5)*.015,-.331-(finger===1||finger===2?.005:0),.010,.0086,.027,.010);f.name=label+'-finger-'+finger;}
 }
 const packGeometry=new THREE.CapsuleGeometry(.12,.14,4,12);packGeometry.normalizeNormals();const pack=part(body,'trousers',packGeometry,0,1.22,-.17,1,1,.55);pack.name='daypack';
 for(const s of[-1,1]){const path=new THREE.CatmullRomCurve3([[s*.105,1.10,.089],[s*.105,1.20,.100],[s*.105,1.31,.108],[s*.105,1.42,.105],[s*.105,1.46,.066],[s*.105,1.475,0],[s*.105,1.46,-.066],[s*.105,1.40,-.113],[s*.105,1.32,-.14]].map(p=>new THREE.Vector3(...p)));part(body,'trousers',new THREE.TubeGeometry(path,40,.012,6,false),0,0,0);}
 root.scale.setScalar(height/1.74);root.userData={fictional:true,headHeight:.236*height/1.74,standingHeight:height,joints};
 root.userData.animate=(phase,speed,time=0)=>{const a=Math.min(speed/1.85,1.6);for(const [label,s]of[['left',1],['right',-1]]){const q=Math.sin(phase)*s;joints[label+'Hip'].rotation.x=q*.43*a;joints[label+'Knee'].rotation.x=Math.max(0,-q)*.62*a;joints[label+'Arm'].rotation.x=-q*.25*a;joints[label+'Elbow'].rotation.x=-.13-Math.abs(q)*.08*a;}body.position.y=Math.abs(Math.sin(phase))*.012*a;head.rotation.y=Math.sin(time*.43)*.08;};
 batchAvatarParts(root);return root;
}
  export function createExplorerController(data,terrainHeight,{bridgeDecks=[],arcadeIds=[],walkableHeight,spawn=data.landmarks.ebisu.position,createAvatar=createCodexExplorerAvatar}={}){
 const radius=.28,arcades=new Set(arcadeIds),grid=new Map(),obstacleGrid=new Map(),cell=20;let obstacles=[];
 for(const b of data.buildings){if(arcades.has(b.gmlId))continue;const xs=b.points.map(p=>p[0]),zs=b.points.map(p=>p[1]),bounds=[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)];for(let x=Math.floor((bounds[0]-radius)/cell);x<=Math.floor((bounds[2]+radius)/cell);x++)for(let z=Math.floor((bounds[1]-radius)/cell);z<=Math.floor((bounds[3]+radius)/cell);z++){const k=x+','+z;if(!grid.has(k))grid.set(k,[]);grid.get(k).push(b);}}
 const bounds=Array.isArray(data.bounds)?data.bounds:[-380,-240,540,230],wx=data.water.points.map(p=>p[0]),wz=data.water.points.map(p=>p[1]),waterBounds=[Math.min(...wx)-radius,Math.min(...wz)-radius,Math.max(...wx)+radius,Math.max(...wz)+radius];
 const deckAt=(x,z)=>bridgeDecks.find(b=>pointInPolygon(x,z,b.points));
 function heightAt(x,z){if(walkableHeight)return walkableHeight(x,z);const deck=deckAt(x,z);return deck?deck.deckY:terrainHeight(x,z)+.075;}
 function canStand(x,z){
  if(!Number.isFinite(x)||!Number.isFinite(z)||x<bounds[0]+radius||z<bounds[1]+radius||x>bounds[2]-radius||z>bounds[3]-radius)return false;
  const ground=heightAt(x,z);if(!Number.isFinite(ground))return false;
  if(x>=waterBounds[0]&&x<=waterBounds[2]&&z>=waterBounds[1]&&z<=waterBounds[3])for(let i=0;i<8;i++){const a=i*Math.PI/4,px=x+Math.cos(a)*radius,pz=z+Math.sin(a)*radius;if(pointInPolygon(px,pz,data.water.points)&&!deckAt(px,pz))return false;}
  if([...(obstacleGrid.get(Math.floor(x/cell)+','+Math.floor(z/cell))??[]),...obstacles].some(o=>Math.abs(o.position.y-ground)<1.4&&(o.points?pointInPolygon(x,z,o.points)||edgeDistance(x,z,o.points)<radius:Math.hypot(x-o.position.x,z-o.position.z)<radius+o.radius)))return false;
  for(const b of grid.get(Math.floor(x/cell)+','+Math.floor(z/cell))??[]){if(pointInPolygon(x,z,b.points)||edgeDistance(x,z,b.points)<radius)return false;}
  return true;
 }
 const avatar=new THREE.Group(),avatars=new Map(),state={position:avatar.position,yaw:0,speed:0};let phase=0,time=0;avatar.name='codex-three-head-player';
 function setAvatarGender(gender){
  if(gender!=='male'&&gender!=='female')return false;
  if(avatar.userData.gender===gender)return true;
    if(!avatars.has(gender))avatars.set(gender,createAvatar({gender}));
  const model=avatars.get(gender);avatar.clear();avatar.add(model);avatar.userData=model.userData;avatar.userData.animate(phase,0,time);return true;
 }
 setAvatarGender('male');
 function teleport(x,z){if(!canStand(x,z))return false;state.position.set(x,heightAt(x,z),z);state.speed=0;avatar.userData.animate(phase,0,time);return true;}
 if(!teleport(...spawn))throw new Error('Explorer spawn is obstructed');
 function step(dt,inputX,inputZ,{running=false}={}){
  if(!Number.isFinite(dt)||dt<0||!Number.isFinite(inputX)||!Number.isFinite(inputZ))return new THREE.Vector3();dt=Math.min(.25,dt);const old=state.position.clone(),length=Math.max(1,Math.hypot(inputX,inputZ)),speed=running?8.0:4.0,dx=inputX/length*speed*dt,dz=inputZ/length*speed*dt,n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.09));
  const canStep=(x,z)=>canStand(x,z)&&Math.abs(heightAt(x,z)-heightAt(state.position.x,state.position.z))<=.35;
  for(let i=0;i<n;i++){const p=state.position;if(canStep(p.x+dx/n,p.z+dz/n)){p.x+=dx/n;p.z+=dz/n;}else{if(canStep(p.x+dx/n,p.z))p.x+=dx/n;if(canStep(p.x,p.z+dz/n))p.z+=dz/n;}}
  state.position.y=heightAt(state.position.x,state.position.z);const delta=state.position.clone().sub(old),travel=Math.hypot(delta.x,delta.z);state.speed=dt?travel/dt:0;
  if(travel>1e-7){const target=Math.atan2(delta.x,delta.z),angle=Math.atan2(Math.sin(target-state.yaw),Math.cos(target-state.yaw));state.yaw+=angle*(1-Math.exp(-12*dt));avatar.rotation.y=state.yaw;phase+=travel/speed*Math.PI*2*(running?2.1:1.4);}
  time+=dt;avatar.userData.animate(phase,state.speed,time,{dt,worldPosition:state.position,yaw:state.yaw,lockFeet:false});return delta;
 }
 // 다각형 외장은 등록 때만 인덱스하고 원형 보행자는 매번 현재 위치를 검사해.
 function setObstacles(value){
  obstacles=[];obstacleGrid.clear();
  for(const obstacle of value){
   const points=obstacle.points;if(!points){obstacles.push(obstacle);continue;}
   const xs=points.map(p=>p[0]),zs=points.map(p=>p[1]);
   for(let x=Math.floor((Math.min(...xs)-radius)/cell);x<=Math.floor((Math.max(...xs)+radius)/cell);x++)for(let z=Math.floor((Math.min(...zs)-radius)/cell);z<=Math.floor((Math.max(...zs)+radius)/cell);z++){
    const key=x+','+z;if(!obstacleGrid.has(key))obstacleGrid.set(key,[]);obstacleGrid.get(key).push(obstacle);
   }
  }
 }
 return {avatar,state,step,canStand,heightAt,teleport,setAvatarGender,setObstacles};
}
