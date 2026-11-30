import * as THREE from './assets/vendor/three/build/three.module.js';
import {batchAvatarParts} from './namba-avatar-batching.mjs';

const roundSphere=new THREE.SphereGeometry(1,20,14);
const hoodSphere=new THREE.SphereGeometry(1,28,20);
const visorCap=new THREE.SphereGeometry(1,32,16,0,Math.PI*2,0,1.02).rotateX(Math.PI/2);
const roundColors={
 tourist:['#c1dca3','#efb4c6'],shopkeeper:['#cdc0e8','#f5d3a2'],resident:['#b8d8ed','#eee7d7'],
 passenger:['#c3c5ec','#f0b6a5'],guide:['#eed29c'],diver:['#eeb1a2'],spectator:['#aecfc1','#d4c2e7','#edbdcc'],
};
export function createRoundAvatar({role='tourist',gender='male',height=1.125,coat,variant=gender==='female'?1:0}={}){
 const root=new THREE.Group();root.name='round-'+role;
 const scale=height/1.125,palette=roundColors[role]??roundColors.tourist;
 root.scale.setScalar(scale);
 const material=color=>new THREE.MeshStandardMaterial({color,roughness:.78});
 const fabric=material(coat??palette[variant%palette.length]),visorMat=material('#485c57'),accent=material('#b18a58'),button=material('#867064');
 function joint(parent,name,x=0,y=0,z=0){const j=new THREE.Group();j.name=name;j.position.set(x,y,z);parent.add(j);return j;}
 function ball(parent,name,mat,x,y,z,sx,sy,sz,geometry=roundSphere){
  const m=new THREE.Mesh(geometry,mat);m.name=name;m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.castShadow=m.receiveShadow=name!=='blank-visor';parent.add(m);return m;
 }
 const body=joint(root,'body'),head=joint(body,'head',0,.720,0),joints={body,head};
  ball(head,'pajama-hood',fabric,0,0,0,.409,.383,.375,hoodSphere);
  ball(head,'blank-visor',visorMat,0,0,0,.415,.389,.382,visorCap);
  ball(body,'soft-body',fabric,0,.365,-.015,.312,.237,.286);
  ball(body,'upper-button',button,0,.300,.255,.021,.021,.014);
  ball(body,'lower-button',button,0,.245,.229,.021,.021,.014);
  if(role==='tourist')ball(body,'daypack',accent,0,.353,-.274,.120,.126,.068);
 const ankleX=.081,ankleY=.083;
 for(const [side,s] of [['left',-1],['right',1]]){
  ball(head,side+'-hood-tab',fabric,s*.235,.342,-.020,.061,.063,.058);
  const arm=joints[side+'Arm']=joint(body,side+'-arm',s*.283,.382,0);
  ball(arm,'short-sleeve',fabric,s*.031,-.018,0,.071,.047,.065);
  const elbow=joints[side+'Elbow']=joint(arm,side+'-elbow',s*.042,-.046,.013);
  ball(elbow,'round-hand',fabric,0,-.006,0,.052,.036,.045);
  const foot=joints[side+'Ankle']=joint(body,side+'-ankle',s*ankleX,ankleY,0);
  ball(foot,'short-foot',fabric,0,0,.034,.056,ankleY,.091);
 }
 const createAnimator=()=> (phase,speed)=>{
  const weight=Math.max(0,Math.min(1,speed/3)),step=Math.sin(phase*1.4)*weight;
  joints.leftAnkle.position.set(-ankleX,ankleY+Math.max(0,step)*.042,step*.074);
  joints.rightAnkle.position.set(ankleX,ankleY+Math.max(0,-step)*.042,-step*.074);
  joints.leftArm.rotation.x=step*.33;joints.rightArm.rotation.x=-step*.33;
  head.rotation.z=step*.035;
 };
 root.userData={fictional:true,role,gender,concept:'osaka-round-cast',proportions:'round',standingHeight:height,headHeight:.788*scale,joints,createAnimator,animate:createAnimator()};
 return root;
}

export function createNeutralExplorerAvatar(){
 const root=new THREE.Group();root.name='neutral-three-head-explorer';
 const colors={skin:'#e2bfa3',coat:'#89a99e',rib:'#b7c8bf',trousers:'#495766',hair:'#3c3533',eye:'#252b2f',glint:'#ffffff',shoe:'#cad4ce',sole:'#f1eee3',zipper:'#d8d8c9'};
 const mats=Object.fromEntries(Object.entries(colors).map(([k,color])=>{const m=new THREE.MeshStandardMaterial({color,roughness:k==='eye'?.3:.82});m.name='neutral-'+k;return[k,m];}));
 function part(parent,key,g,x,y,z,sx=1,sy=1,sz=1,name=''){const m=new THREE.Mesh(g,mats[key]);m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.name=name;if(name)g.userData.parts=[{name,first:0,count:g.attributes.position.count}];m.castShadow=m.receiveShadow=true;parent.add(m);return m;}
 const ball=(p,k,x,y,z,sx,sy,sz,name='')=>part(p,k,new THREE.SphereGeometry(1,16,10),x,y,z,sx,sy,sz,name);
 const limb=(p,k,len,r1,r2,name='')=>part(p,k,new THREE.CylinderGeometry(r1,r2,len,12),0,-len/2,0,1,1,1,name);
 function pathPart(parent,key,name,points,radius=.003){const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));return part(parent,key,new THREE.TubeGeometry(curve,24,radius,5,false),0,0,0,1,1,1,name);}
 const body=new THREE.Group();body.name='neutral-body';root.add(body);
 const torso=new THREE.LatheGeometry([new THREE.Vector2(.162,.465),new THREE.Vector2(.171,.52),new THREE.Vector2(.175,.65),new THREE.Vector2(.19,.77),new THREE.Vector2(.145,.84),new THREE.Vector2(.065,.89)],20);torso.normalizeNormals();part(body,'coat',torso,0,0,0,1,1,.75,'hoodie-body');
 part(body,'rib',new THREE.CylinderGeometry(.164,.160,.0475,20),0,.44875,0,1,1,.75,'hoodie-hem');
 ball(body,'trousers',0,.447,0,.140,.067,.102,'covered-pelvis');part(body,'skin',new THREE.CylinderGeometry(.052,.058,.085,12),0,.885,0);
 pathPart(body,'zipper','hoodie-zipper',[[0,.49,.13],[0,.65,.136],[0,.77,.148],[0,.835,.117]],.004);part(body,'zipper',new THREE.TorusGeometry(.010,.0025,6,16),0,.798,.141,1,1,1,'zipper-pull');
 for(const s of[-1,1]){pathPart(body,'zipper','hoodie-pocket',[[s*.05,.54,.126],[s*.10,.53,.108],[s*.135,.55,.086]],.003);pathPart(body,'rib','hood-cord',[[s*.044,.845,.094],[s*.047,.79,.145],[s*.05,.748,.145]],.005);}
 const hood=part(body,'coat',new THREE.TorusGeometry(.105,.035,8,24),0,.832,-.07,1.3,.85,.7,'folded-hood');hood.rotation.y=Math.PI;pathPart(body,'rib','hood-seam',[[-.155,.80,-.075],[-.125,.87,-.092],[0,.919,-.095],[.125,.87,-.092],[.155,.80,-.075]],.002);
 const head=new THREE.Group();head.name='neutral-head';head.position.y=.90;body.add(head);
 part(head,'skin',new THREE.SphereGeometry(1,32,24),0,.215,0,.223,.215,.203,'round-face');for(const s of[-1,1])ball(head,'skin',s*.217,.206,0,.045,.052,.035,'ear');
 for(const s of[-1,1]){ball(head,'eye',s*.083,.238,.193,.020,.027,.012,s<0?'left-eye':'right-eye');ball(head,'glint',s*.083-.004,.246,.204,.004,.006,.002,'eye-highlight');}
 ball(head,'skin',0,.173,.205,.020,.018,.023,'small-nose');pathPart(head,'eye','small-smile',[[-.022,.124,.188],[0,.116,.190],[.022,.124,.188]],.0028);
 const hair=new THREE.SphereGeometry(1,24,16,0,Math.PI*2,0,Math.PI*.60),hp=hair.attributes.position,hn=hair.attributes.normal;
 for(let i=0;i<hp.count;i++){const x=hp.getX(i),y=hp.getY(i),z=hp.getZ(i),r=Math.hypot(x,z),front=Math.max(0,z/(r||1)),theta=Math.atan2(r,y)*(1-.17/.60*front*front),f=r>1e-8?Math.sin(theta)/r:0;hp.setXYZ(i,x*f,Math.cos(theta),z*f);hn.setXYZ(i,x*f,Math.cos(theta),z*f);}
 part(head,'hair',hair,0,.225,-.008,.232,.225,.215,'short-rounded-hair');for(let i=0;i<5;i++)ball(head,'hair',-.14+i*.07,.314+(i%2)*.006,.174*Math.sqrt(1-((-.14+i*.07)/.24)**2),.052,.027,.029,'soft-fringe');
 const joints={body,head},soleSamples=[];
 for(const [label,s]of[['left',-1],['right',1]]){
  const hip=new THREE.Group();hip.name=label+'-hip';hip.position.set(s*.085,.45,0);body.add(hip);joints[label+'Hip']=hip;limb(hip,'trousers',.17,.073,.060);
  const knee=new THREE.Group();knee.name=label+'-knee';knee.position.y=-.17;hip.add(knee);joints[label+'Knee']=knee;limb(knee,'trousers',.18,.060,.045);part(knee,'trousers',new THREE.SphereGeometry(.060,12,10),0,0,0,1,1,1,label+'-knee-cover');
  const shoeG=new THREE.CapsuleGeometry(.07,.105,4,16);shoeG.normalizeNormals();shoeG.rotateX(Math.PI/2);part(knee,'shoe',shoeG,0,-.225,.07,.95,.60,1,'rounded-sneaker');part(knee,'shoe',new THREE.CylinderGeometry(.056,.056,.06,16),0,-.17,0,1,1,1,'shoe-collar');
  const soleG=new THREE.CapsuleGeometry(.072,.11,4,16);soleG.normalizeNormals();soleG.rotateX(Math.PI/2);const outsole=part(knee,'sole',soleG,0,-.2685,.07,1,.16,1,label+'-outsole');if(!soleSamples.length){outsole.updateMatrix();const v=new THREE.Vector3(),p=soleG.attributes.position;for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(outsole.matrix);soleSamples.push([v.y,v.z]);}}
  for(let row=0;row<3;row++){const z=.05+row*.025;pathPart(knee,'sole',label+'-laces',[[-.03,-.185,z],[0,-.181,z],[.03,-.185,z]],.0025);}
  const arm=new THREE.Group();arm.name=label+'-arm';arm.position.set(s*.18,.79,0);arm.rotation.z=s*.08;body.add(arm);joints[label+'Arm']=arm;ball(arm,'coat',0,-.013,0,.076,.061,.071);limb(arm,'coat',.17,.073,.059);pathPart(arm,'rib',label+'-sleeve-seam',[[0,-.025,.073],[0,-.085,.069],[0,-.15,.062]],.002);
  const elbow=new THREE.Group();elbow.name=label+'-elbow';elbow.position.y=-.17;arm.add(elbow);joints[label+'Elbow']=elbow;limb(elbow,'coat',.15,.060,.044);part(elbow,'rib',new THREE.CylinderGeometry(.048,.051,.035,12),0,-.14,0,1,1,1,label+'-cuff');
  ball(elbow,'skin',0,-.177,.006,.030,.029,.023,label+'-palm');const thumb=ball(elbow,'skin',s*.029,-.17,.012,.012,.020,.014,label+'-thumb');thumb.rotation.z=s*.4;
  for(let finger=0;finger<4;finger++)ball(elbow,'skin',(finger-1.5)*.013,-.209-(finger===1||finger===2?.003:0),.008,.0075,.019,.009,label+'-finger-'+finger);
 }
 const packG=new THREE.CapsuleGeometry(.10,.12,4,16);packG.normalizeNormals();part(body,'trousers',packG,0,.64,-.17,1,.9,.62,'small-travel-pack');pathPart(body,'zipper','pack-zipper',[[-.07,.68,-.217],[0,.695,-.234],[.07,.68,-.217]],.0025);
 for(const s of[-1,1])pathPart(body,'trousers','pack-strap',[[s*.10,.54,.109],[s*.10,.67,.116],[s*.10,.79,.118],[s*.10,.85,.071],[s*.10,.87,-.01],[s*.10,.81,-.11],[s*.10,.72,-.14]],.012);
 root.userData={fictional:true,gender:'unspecified',proportions:'three-head',standingHeight:1.35,headHeight:.45,joints};
 // shortcut: 평지에서 X축으로 굽히는 다리의 실제 밑창 최저점이야. 경사·계단별 발맞춤이 필요할 때 양발 IK로 확장해.
 root.userData.animate=(phase,speed,time=0)=>{const a=Math.min(speed/1.85,1.5),cycle=phase*1.65;let footY=Infinity;for(const [label,s]of[['left',1],['right',-1]]){const q=Math.sin(cycle)*s;joints[label+'Hip'].rotation.x=q*.57*a;joints[label+'Knee'].rotation.x=Math.max(0,-q)*.82*a;joints[label+'Arm'].rotation.x=-q*.32*a;joints[label+'Elbow'].rotation.x=-.12-Math.abs(q)*.13*a;const hip=joints[label+'Hip'],knee=joints[label+'Knee'],angle=hip.rotation.x+knee.rotation.x,c=Math.cos(angle),sn=Math.sin(angle),y=hip.position.y+knee.position.y*Math.cos(hip.rotation.x);for(const [sy,sz]of soleSamples)footY=Math.min(footY,y+sy*c-sz*sn);}body.position.y=-footY;head.rotation.y=Math.sin(time*.43)*.05;};
 batchAvatarParts(root);return root;
}
