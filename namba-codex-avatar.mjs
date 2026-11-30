import * as THREE from './assets/vendor/three/build/three.module.js';
import {batchAvatarParts} from './namba-avatar-batching.mjs';
import {createCharacterGait} from './namba-character-gait.mjs';
import {createAuthoredCharacter} from './namba-authored-character.mjs';

// Codex 원화를 수동 해석한 절차형 메시야. 이미지→3D 자동 변환이나 원본 스캔이 아니야.
export function createCodexExplorerAvatar({gender='male',role='tourist',detail='player'}={}){
 const authored=createAuthoredCharacter({gender,role,detail});if(authored)return authored;
 if(gender!=='male'&&gender!=='female')throw new TypeError('gender must be male or female');
 if(!['tourist','shopkeeper','resident'].includes(role))throw new TypeError('invalid role');
 if(!['player','crowd'].includes(detail))throw new TypeError('invalid detail');
 const tourist=role==='tourist',staff=role==='shopkeeper',resident=role==='resident',low=detail==='crowd';
 const female=gender==='female',root=new THREE.Group();root.name='codex-'+gender+'-three-head-explorer';
 const palette={skin:'#efbb96',coat:female?'#d77c70':'#73968a',rib:female?'#b9655c':'#55766c',cream:'#efe2c9',trousers:'#303746',hair:'#583b2e',hairLight:'#79513b',white:'#fff9e9',iris:'#975a31',dark:'#2d211c',glint:'#ffffff',lip:'#975238',shoe:'#d6c1a4',sole:'#f2e5ce',zip:'#c4bba4',pack:female?'#91aa79':'#c49148',blush:'#eaa08c',gray:'#817c79',vegetable:'#557945',orange:'#df8b38'};
 if(staff)Object.assign(palette,{coat:'#343e59',rib:'#273048',cream:'#e9d8bb',shoe:'#333336',sole:'#242527'});
 if(resident)Object.assign(palette,{coat:female?'#9d6174':'#e4d7c5',rib:female?'#885167':'#c6b8a1',pack:'#323d58',shoe:'#81634e',sole:'#604a3a'});
 const mats=Object.fromEntries(Object.entries(palette).map(([key,color])=>{const m=new THREE.MeshStandardMaterial({color,roughness:['iris','dark','glint'].includes(key)?.32:.83});m.name='codex-'+key;return[key,m];}));
 function part(parent,key,g,x=0,y=0,z=0,sx=1,sy=1,sz=1,name=''){
  if(staff&&female&&name.startsWith('hair-')){const p=g.attributes.position;for(let i=0;i<p.count;i++){const X=x+p.getX(i)*sx,Y=y+p.getY(i)*sy,Z=z+p.getZ(i)*sz;if(Y>.29){const capY=.220+.230*Math.sqrt(Math.max(0,1-(X/.250)**2-((Z+.023)/.240)**2))-.025;p.setY(i,(Math.min(Y,capY)-y)/sy);}}g.computeVertexNormals();}
  g.normalizeNormals();const m=new THREE.Mesh(g,mats[key]);m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.name=name;g.userData.parts=[{name,first:0,count:g.index?g.index.count:g.attributes.position.count}];m.castShadow=m.receiveShadow=true;parent.add(m);return m;
 }
 const ball=(p,k,x,y,z,sx,sy,sz,name)=>part(p,k,new THREE.SphereGeometry(1,low?8:14,low?6:10),x,y,z,sx,sy,sz,name);
 function limb(p,k,len,r1,r2,name){const g=new THREE.CylinderGeometry(r1,r2,len,low?8:12,low?2:6),pos=g.attributes.position;for(let i=0;i<pos.count;i++){const x=pos.getX(i),z=pos.getZ(i),t=.5-pos.getY(i)/len,angle=Math.atan2(z,x),fold=1+Math.sin(Math.PI*t)*(.045*Math.cos(t*11+angle)+.030*Math.sin(t*6-angle));pos.setXYZ(i,x*fold,pos.getY(i),z*fold);}g.computeVertexNormals();return part(p,k,g,0,-len/2,0,1,1,1,name);}
 function path(p,k,name,points,r=.003,segments=16){return part(p,k,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(v=>new THREE.Vector3(...v))),low?Math.min(segments,5):segments,r,low?3:5,false),0,0,0,1,1,1,name);}
 function capsule(p,k,name,x,y,z,r,len,sx=1,sy=1,sz=1){return part(p,k,new THREE.CapsuleGeometry(r,len,low?2:4,low?8:16),x,y,z,sx,sy,sz,name);}
 const body=new THREE.Group();body.name='codex-body';root.add(body);
 const torso=new THREE.LatheGeometry([[.16,.425],[.171,.48],[.173,.60],[.186,.76],[.144,.835],[.064,.89]].map(v=>new THREE.Vector2(...v)),low?12:24);
 if(!resident)part(body,'coat',torso,0,0,0,.90,1,.68,tourist?'hoodie-body':'work-shirt');part(body,'rib',new THREE.CylinderGeometry(.164,.160,.045,low?10:24),0,.4475,0,.90,1,.68,tourist?'hoodie-hem':'shirt-hem');
 ball(body,'trousers',0,.433,0,.139,.058,.101,'covered-pelvis');part(body,'skin',new THREE.CylinderGeometry(.052,.058,.075,16),0,.8825,0,1,1,1,'neck');
 if(tourist){
 const hood=part(body,'cream',new THREE.TorusGeometry(.105,.035,10,28),0,.842,-.065,1.34,.90,.86,'cream-hood');hood.rotation.x=-.35;
 for(const s of[-1,1]){
  path(body,'cream','hood-collar',[[s*.145,.845,-.04],[s*.106,.863,.069],[s*.071,.845,.113],[s*.020,.790,.138]],.016);
  path(body,'cream','hood-cord',[[s*.040,.829,.147],[s*.045,.787,.154],[s*.047,.753,.148]],.004);
  path(body,'rib',(s<0?'left':'right')+'-pocket-opening',[[s*.125,.598,.096],[s*.103,.554,.116],[s*.065,.516,.128]],.005);
  path(body,'rib','pocket-seam',[[s*.125,.59,.097],[s*.138,.518,.088],[s*.08,.498,.118],[s*.065,.516,.129]],.0018);
  for(let i=0;i<9;i++){const x=s*(.018+i*.015),z=.75*Math.sqrt(.164**2-x*x);path(body,'coat','hem-rib',[[x,.429,z+.001],[x,.465,z+.001]],.0012,3);}
 }
 path(body,'zip','hoodie-zipper',[[0,.469,.128],[0,.62,.134],[0,.76,.142],[0,.825,.127]],.0045,24);
 const pull=part(body,'zip',new THREE.TorusGeometry(.009,.0025,6,12),0,.765,.151,1,1.3,1,'zipper-pull');pull.rotation.x=.1;
 for(let i=0;i<22;i++)part(body,'zip',new THREE.BoxGeometry(.012,.003,.003),0,.48+i*.0128,.138,1,1,1,'zipper-tooth');
 }
 const head=new THREE.Group();head.name='codex-head';head.position.y=.90;head.scale.x=1.14;body.add(head);
 part(head,'skin',new THREE.SphereGeometry(1,low?12:32,low?8:24),0,.208,0,.202,.208,.18,'round-face');
 for(const [label,s]of[['left',-1],['right',1]]){
  ball(head,'skin',s*.202,.196,0,.038,.049,.030,label+'-ear');ball(head,'lip',s*.220,.196,.018,.012,.028,.006,label+'-ear-fold');
  ball(head,'white',s*.078,.236,.169,.043,.055,.016,label+'-eye-white');
  ball(head,'iris',s*.078,.236,.188,.031,.042,.009,label+'-iris');ball(head,'dark',s*.078,.236,.198,.021,.032,.004,label+'-pupil');
  ball(head,'glint',s*.078-.007,.251,.203,.007,.009,.002,label+'-eye-highlight');ball(head,'glint',s*.078+.007,.224,.202,.0028,.0035,.002,label+'-eye-small-highlight');
  path(head,'dark',label+'-upper-eyelid',[[s*.078-.038,.241,.176],[s*.078-.026,.272,.179],[s*.078,.282,.178],[s*.078+.027,.270,.176],[s*.078+.038,.245,.173]],.003,20);
  path(head,'hair',label+'-eyebrow',[[s*.078-.031,.304,.151],[s*.078,.311,.160],[s*.078+.031,.304,.151]],.007,14);
 }
 ball(head,'skin',0,.171,.181,.020,.020,.029,'sculpted-nose');ball(head,'skin',-.010,.165,.190,.010,.009,.013,'nose-wing');ball(head,'skin',.010,.165,.190,.010,.009,.013,'nose-wing');
 path(head,'lip','smile',[[-.042,.126,.168],[-.022,.119,.175],[0,.118,.179],[.022,.120,.175],[.042,.128,.168]],.0032,24);
 const cap=new THREE.SphereGeometry(1,low?12:32,low?8:20,0,Math.PI*2,0,Math.PI*.63),cp=cap.attributes.position;
 for(let i=0;i<cp.count;i++){const x=cp.getX(i),y=cp.getY(i),z=cp.getZ(i),r=Math.hypot(x,z),front=Math.max(0,z/(r||1)),theta=Math.atan2(r,y)*(1-.42*front*front),f=r?Math.sin(theta)/r:0;cp.setXYZ(i,x*f,Math.cos(theta),z*f);}
 cap.computeVertexNormals();part(head,'hair',cap,0,.235,-.012,.217,.215,.202,'hair-cap');
 function lock(points,width,depth,name){
  const curve=new THREE.CatmullRomCurve3(points.map(v=>new THREE.Vector3(...v))),steps=low?4:12,sides=low?4:8,frames=curve.computeFrenetFrames(steps,false),positions=[],indices=[];
  for(let i=0;i<=steps;i++){const t=i/steps,c=curve.getPointAt(t),taper=.04+.96*Math.sin(Math.PI*(.14+.86*t))**.7;for(let j=0;j<=sides;j++){const angle=j/sides*Math.PI*2,v=c.clone().addScaledVector(frames.normals[i],Math.cos(angle)*width*taper).addScaledVector(frames.binormals[i],Math.sin(angle)*depth*taper);v.y=Math.min(.448,v.y);positions.push(v.x,v.y,v.z);if(i<steps&&j<sides){const a=i*(sides+1)+j,b=a+sides+1;indices.push(a,a+1,b,b,a+1,b+1);}}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setIndex(indices);g.computeVertexNormals();part(head,'hair',g,0,0,0,1,1,1,name);
  path(head,'hairLight',name+'-ridge',points.map(([x,y,z])=>[x,y, z+(z>0?.012:-.012)]),.0017,18);
 }
 // Separate swept, tapered locks replace the old rounded fringe; the forehead/eyes stay open.
 const fringe=female?[
  [[.04,.425,.035],[-.04,.398,.125],[-.112,.345,.172],[-.173,.302,.158]],
  [[.005,.422,.08],[-.063,.397,.16],[-.125,.351,.185],[-.183,.322,.149]],
  [[.052,.412,.06],[.118,.365,.13],[.166,.317,.137],[.202,.291,.089]],
 ]:[
  [[.085,.417,.026],[.036,.407,.135],[-.055,.377,.187],[-.151,.340,.174]],
  [[.032,.426,.049],[-.040,.414,.134],[-.125,.386,.162],[-.193,.349,.104]],
  [[.104,.393,.082],[.072,.363,.171],[.027,.330,.190],[-.019,.311,.180]],
  [[.146,.377,.047],[.176,.343,.115],[.194,.305,.099],[.206,.274,.054]],
 ];
 fringe.forEach((pts,i)=>lock(pts,.029,.016,'hair-lock-fringe-'+i));
 for(let i=0;i<12;i++){
  const angle=i/11*Math.PI,x=Math.cos(angle),z=-Math.sin(angle),end=(female?.032:.117)+(i%3)*.012;
  lock([[Math.cos(angle+.19)*.10,.402,-Math.sin(angle+.19)*.095-.012],[Math.cos(angle+.12)*.199,.335,-Math.sin(angle+.12)*.190-.012],[x*(female?.242:.227),.228,z*(female?.230:.214)-.012],[Math.cos(angle-.10)*(female?.205:.173),end,-Math.sin(angle-.10)*(female?.187:.173)-.012]],female?.038:.032,.015,'hair-lock-layer-'+i);
 }
 if(female){
  const bob=new THREE.SphereGeometry(1,low?12:28,low?8:20,Math.PI,Math.PI);part(head,'hair',bob,0,.230,-.010,.244,.215,.216,'hair-bob-back');
  for(const s of[-1,1])for(let i=0;i<3;i++)lock([[s*(.177+i*.009),.316,.060-i*.046],[s*(.225+i*.004),.228,.065-i*.041],[s*(.233-i*.004),.107,.063-i*.039],[s*.191,.030,.006-i*.028]],.029,.020,'hair-lock-bob-'+s+'-'+i);
 }
 const joints={body,head};
 for(const [label,s]of[['left',-1],['right',1]]){
  const hip=new THREE.Group();hip.name=label+'-hip';hip.position.set(s*.085,.45,0);body.add(hip);joints[label+'Hip']=hip;limb(hip,'trousers',.17,.073,.060,label+'-thigh');
  const knee=new THREE.Group();knee.name=label+'-knee';knee.position.y=-.17;hip.add(knee);joints[label+'Knee']=knee;limb(knee,'trousers',.18,.060,.045,label+'-shin');part(knee,'trousers',new THREE.SphereGeometry(.060,low?8:12,low?6:10),0,0,0,1,1,1,label+'-knee-cover');
  path(hip,'trousers',label+'-trouser-seam',[[s*.055,-.018,.045],[s*.057,-.083,.037],[s*.044,-.15,.041]],.0025);
  const ankle=new THREE.Group();ankle.name=label+'-ankle';ankle.position.y=-.18;knee.add(ankle);joints[label+'Ankle']=ankle;
  const shoe=new THREE.CapsuleGeometry(.07,.105,low?2:5,low?10:20);shoe.rotateX(Math.PI/2);part(ankle,'shoe',shoe,0,-.045,.07,.95,.60,1,label+'-sneaker');part(ankle,'shoe',new THREE.CylinderGeometry(.056,.056,.06,low?8:16),0,.01,0,1,1,1,label+'-shoe-collar');
  const sole=new THREE.CapsuleGeometry(.072,.11,low?2:4,low?10:20);sole.rotateX(Math.PI/2);const outsole=part(ankle,'sole',sole,0,-.08848,.07,1,.16,1,label+'-outsole');
  path(ankle,'sole',label+'-toe-stitch',[[-.056,-.035,.128],[-.045,-.024,.168],[0,-.019,.183],[.045,-.024,.168],[.056,-.035,.128]],.002,20);
  for(let row=0;row<4;row++){const z=.035+row*.024;path(ankle,'sole',label+'-laces',[[-.029,-.007,z],[0,0,z+.009],[.029,-.007,z]],.0028,10);}
  const arm=new THREE.Group();arm.name=label+'-arm';arm.position.set(s*.165,.79,0);arm.rotation.z=s*.12;body.add(arm);joints[label+'Arm']=arm;
  ball(arm,'coat',0,-.013,0,.063,.055,.061,label+'-shoulder');limb(arm,'coat',.17,.061,.048,label+'-upper-sleeve');path(arm,'rib',label+'-sleeve-seam',[[0,-.025,.073],[0,-.085,.069],[0,-.15,.062]],.0018);
  const elbow=new THREE.Group();elbow.name=label+'-elbow';elbow.position.y=-.17;arm.add(elbow);joints[label+'Elbow']=elbow;limb(elbow,staff?'skin':'coat',.15,staff?.031:.048,staff?.026:.038,label+'-lower-sleeve');ball(elbow,'coat',0,0,0,.059,.040,.059,label+'-elbow-fold');
  if(!staff)part(elbow,'rib',new THREE.CylinderGeometry(.048,.051,.035,12),0,-.14,0,1,1,1,label+'-cuff');
  if(!staff)for(let i=0;i<8;i++){const t=i/8*Math.PI*2,x=Math.sin(t)*.049,z=Math.cos(t)*.049;path(elbow,'coat','cuff-rib',[[x,-.126,z],[x,-.154,z]],.0012,3);}
  ball(elbow,'skin',0,-.179,.006,.030,.033,.023,label+'-palm');const thumb=ball(elbow,'skin',-s*.030,-.176,.018,.012,.022,.015,label+'-thumb');thumb.rotation.z=-s*.45;
  for(let finger=0;finger<4;finger++)ball(elbow,'skin',(finger-1.5)*.013,-.214-(finger===1||finger===2?.004:0),.009,.0075,.021,.009,label+'-finger-'+finger);
 }
 if(tourist){
 capsule(body,'pack','pack-body',0,.658,-.208,.105,.135,1,1,.62);
 capsule(body,'pack','pack-front-pocket',0,.588,-.263,.079,.019,1,.75,.29);
 path(body,'zip','pack-zipper',[[-.083,.684,-.255],[-.072,.747,-.259],[0,.775,-.271],[.072,.747,-.259],[.083,.684,-.255]],.0027,28);
 path(body,'rib','pack-pocket-seam',[[-.064,.587,-.284],[-.059,.621,-.281],[0,.631,-.287],[.059,.621,-.281],[.064,.587,-.284]],.0023,20);
 for(const [label,s]of[['left',-1],['right',1]]){
  path(body,'pack',label+'-pack-strap',[[s*.113,.539,.105],[s*.118,.656,.113],[s*.119,.782,.118],[s*.106,.846,.082],[s*.105,.875,-.014],[s*.105,.818,-.123],[s*.087,.738,-.161]],.014,28);
  const buckle=part(body,'zip',new THREE.TorusGeometry(.012,.003,5,12),s*.118,.719,.132,1,1.25,.65,label+'-strap-buckle');buckle.rotation.z=s*.06;
  capsule(body,'zip','pack-zip-pull',s*.013,.755,-.278,.004,.015,1,1,.6);
 }
 part(body,'cream',new THREE.CylinderGeometry(.023,.023,.127,16),.137,.685,-.192,1,1,1,'bottle-body');part(body,'zip',new THREE.CylinderGeometry(.020,.020,.025,16),.137,.761,-.192,1,1,1,'bottle-cap');
 capsule(body,'pack','bottle-side-pocket',.139,.625,-.195,.029,.038,1,1,.88);
 path(body,'rib','bottle-pocket-rim',[[.11,.651,-.216],[.138,.658,-.222],[.166,.651,-.216]],.003);
 }
 for(const s of[-1,1])ball(head,'blush',s*.128,.151,.151,.027,.010,.002,'cheek-blush');
 if(female&&tourist){for(let i=0;i<5;i++){const a=i/5*Math.PI*2;ball(head,'cream',.180+Math.cos(a)*.020,.349+Math.sin(a)*.020,.146,.012,.014,.007,'flower-petal');}ball(head,'orange',.180,.349,.155,.009,.009,.006,'flower-center');}
 if(tourist){
  const camera=new THREE.Group();camera.name='travel-camera';
  if(female){joints.leftElbow.add(camera);camera.position.set(-.012,-.27,.055);path(joints.leftElbow,'dark','camera-wrist-loop',[[-.012,-.19,.06],[-.042,-.24,.06],[-.027,-.30,.055]],.004);}
  else{body.add(camera);camera.position.set(0,.575,.17);path(body,'dark','camera-neck-strap',[[-.065,.84,.11],[-.073,.70,.15],[-.050,.59,.181]],.005);path(body,'dark','camera-neck-strap',[[.065,.84,.11],[.073,.70,.15],[.050,.59,.181]],.005);}
  part(camera,'zip',new THREE.BoxGeometry(.128,.082,.040),0,0,0,1,1,1,'camera-body');part(camera,'dark',new THREE.BoxGeometry(.115,.051,.043),0,-.003,.004,1,1,1,'camera-grip');
  const ring=part(camera,'zip',new THREE.CylinderGeometry(.033,.033,.022,low?12:24),0,0,.032,1,1,1,'camera-lens-ring');ring.rotation.x=Math.PI/2;
  const lens=part(camera,'dark',new THREE.CylinderGeometry(.026,.026,.025,low?12:24),0,0,.040,1,1,1,'camera-lens');lens.rotation.x=Math.PI/2;
  ball(camera,'glint',-.008,.010,.054,.006,.007,.0015,'camera-glass-glint');part(camera,'cream',new THREE.BoxGeometry(.022,.012,.006),-.043,.022,.024,1,1,1,'camera-flash');
 }
 if(staff){
  path(body,'cream','wrap-collar',[[-.055,.855,.058],[0,.785,.127],[.075,.680,.107]],.009);path(body,'coat','wrap-collar-fold',[[.055,.855,.058],[0,.785,.129],[-.085,.650,.100]],.013);
  const apron=new THREE.Shape();apron.moveTo(-.126,.09);apron.lineTo(.126,.09);apron.lineTo(.135,-.14);apron.quadraticCurveTo(0,-.163,-.135,-.14);apron.closePath();
  part(body,'cream',new THREE.ExtrudeGeometry(apron,{depth:.012,bevelEnabled:true,bevelSize:.004,bevelThickness:.003,bevelSegments:1,curveSegments:low?4:10}),0,.49,.115,1,1,1,'waist-apron');
  path(body,'cream','waist-band',[[-.143,.586,.055],[-.11,.583,.127],[0,.583,.144],[.11,.583,.127],[.143,.586,.055]],.014);
  const tieColor=female?'cream':'coat';for(const s of[-1,1]){path(body,tieColor,'apron-tie',[[0,.568,.153],[s*.050,.595,.16],[s*.055,.560,.168],[0,.563,.157],[s*.028,.467,.162]],.012);}
  if(!female)for(let row=0;row<2;row++)for(let wave=0;wave<5;wave++){const x=-.108+wave*.054;path(body,'coat','apron-wave',Array.from({length:7},(_,i)=>{const a=i/6*Math.PI;return[x+Math.cos(a)*.024,.363+row*.033+Math.sin(a)*.022,.135];}),.003,6);}
  const band=part(head,'cream',new THREE.TorusGeometry(.205,.021,low?4:8,low?20:40),0,.348,-.008,1,1,.90,'head-cloth');band.rotation.x=Math.PI/2;
  if(female){const scarf=new THREE.SphereGeometry(1,low?14:24,low?8:14,0,Math.PI*2,0,Math.PI*.40);part(head,'cream',scarf,0,.220,-.023,.250,.230,.240,'headscarf-cap');}
  for(const s of[-1,1]){const bow=ball(head,'cream',.221+s*.021,female?.052:.329,-.025,.023,.048,.017,'head-cloth-knot');bow.rotation.z=s*.6;}
 }
 if(resident){
  if(!female){
   part(body,'pack',torso.clone(),0,0,.006,.935,.96,.73,'resident-vest');
   path(body,'cream','vest-v-neck',[[-.056,.849,.08],[0,.775,.140],[.056,.849,.08]],.013);
   for(const s of[-1,1]){const g=part(head,'dark',new THREE.TorusGeometry(.051,.004,low?4:6,low?16:28),s*.079,.237,.215,1.24,.93,1,'glasses-'+(s<0?'left':'right'));path(head,'dark','glasses-temple',[[s*.14,.243,.214],[s*.198,.243,.071]],.004);}
   path(head,'dark','glasses-bridge',[[-.017,.247,.216],[0,.253,.22],[.017,.247,.216]],.004);
   for(const s of[-1,1]){ball(head,'gray',s*.184,.214,-.03,.029,.078,.141,'gray-temple');for(let i=0;i<4;i++)path(joints[s<0?'leftArm':'rightArm'],'pack','checked-shirt-stripe',[[s*-.044,-.03-i*.033,.045],[s*.044,-.03-i*.033,.045]],.0025);}
   capsule(joints.leftElbow,'pack','shopping-bag',-.012,-.29,.008,.065,.060,1,1,.65);path(joints.leftElbow,'cream','shopping-bag-handle',[[-.046,-.26,.008],[0,-.19,.008],[.04,-.26,.008]],.006);
   for(let i=0;i<5;i++)path(joints.leftElbow,'cream','bag-pattern',[[-.060,-.26-i*.023,.052],[0,-.29-i*.012,.056],[.06,-.26-i*.023,.052]],.0025);
  }else{
   part(body,'coat',torso.clone(),0,0,0,.94,1,.73,'resident-cardigan');
   // 열린 카디건 앞쪽에 얕은 블라우스 면을 만들어 겹친 몸통 실루엣은 만들지 않아.
   part(body,'cream',new THREE.BoxGeometry(.103,.312,.014),0,.641,.131,1,1,1,'floral-blouse');
   for(let row=0;row<5;row++)for(const s of[-1,1]){const x=s*.027,y=.509+row*.058;for(let k=0;k<3;k++){const a=k/3*Math.PI*2;ball(body,'pack',x+Math.cos(a)*.004,y+Math.sin(a)*.004,.141,.0028,.0037,.0018,'blouse-flower');}}
   for(const s of[-1,1])path(body,'rib','cardigan-opening',[[s*.058,.816,.125],[s*.063,.644,.143],[s*.060,.467,.135]],.006);
   capsule(body,'cream','market-tote',.215,.425,.010,.068,.100,1,1,.64);path(body,'cream','tote-strap',[[.167,.452,.02],[.170,.740,.025],[.15,.812,.04],[.135,.752,.09],[.196,.445,.06]],.012);
   for(let i=0;i<3;i++){const leek=part(body,i===0?'cream':'vegetable',new THREE.CylinderGeometry(.011,.008,.175,low?6:10),.207+i*.018,.605,.006,1,1,1,'market-leek');leek.rotation.z=-.20-i*.12;}
   ball(body,'orange',.218,.552,.04,.022,.052,.020,'market-carrot');
  }
 }
 root.userData={gender,role,detail,concept:'three-head-japan-v6',fictional:true,proportions:'three-head',standingHeight:1.35,headHeight:.45,joints};
 root.userData.createAnimator=()=>{
  const animate=createCharacterGait(joints);
  if(!resident||!female)return animate;
  return (...args)=>{animate(...args);joints.rightArm.rotation.x=.65;joints.rightElbow.rotation.x=-2;};
 };
 root.userData.animate=root.userData.createAnimator();
 batchAvatarParts(root);root.userData.animate(0,0,0);return root;
}
