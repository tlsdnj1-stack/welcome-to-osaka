import * as THREE from './assets/vendor/three/build/three.module.js';
import {createExplorerAvatar} from './namba-explorer.mjs';

const TAU=Math.PI*2;
const ENVELOPE={halfLength:4.445,halfBeam:1.73};
const inside=([x,z],poly)=>{
  let yes=false;
  for(let i=0,j=poly.length-1;i<poly.length;j=i++){
    const a=poly[i],b=poly[j];
    if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])yes=!yes;
  }
  return yes;
};
function intersects(a,b,c,d){
  const cross=(p,q,r)=>(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]);
  const x=cross(a,b,c),y=cross(a,b,d),u=cross(c,d,a),v=cross(c,d,b);
  return x*y<=0&&u*v<=0&&Math.max(Math.min(a[0],b[0]),Math.min(c[0],d[0]))<=Math.min(Math.max(a[0],b[0]),Math.max(c[0],d[0]))&&Math.max(Math.min(a[1],b[1]),Math.min(c[1],d[1]))<=Math.min(Math.max(a[1],b[1]),Math.max(c[1],d[1]));
}
function touches(a,b){
  if(a.some(p=>inside(p,b))||b.some(p=>inside(p,a)))return true;
  for(let i=0;i<a.length;i++)for(let j=0;j<b.length;j++)if(intersects(a[i],a[(i+1)%a.length],b[j],b[(j+1)%b.length]))return true;
  return false;
}
function navigation(data){
  const water=data?.water?.points,bridges=data?.bridges,buildings=data?.buildings;
  const valid=poly=>Array.isArray(poly)&&poly.length>=4&&poly.every(p=>p.length>=2&&p.slice(0,2).every(Number.isFinite));
  if(!valid(water)||!Array.isArray(bridges)||!Array.isArray(buildings)||![...bridges,...buildings].every(o=>valid(o.points)))throw new Error('Invalid water/obstacle polygons for safe route');
  const ebisu=bridges.find(b=>b.osmId===267341529),tazaemon=bridges.find(b=>b.osmId===267343018);
  if(!ebisu||!tazaemon)throw new Error('Safe route requires mapped Ebisu and Tazaemon bridges');
  const waterXs=water.map(p=>p[0]);
  const lane=(x)=>{const cuts=[];for(let i=0;i<water.length-1;i++){const a=water[i],b=water[i+1];if((a[0]>x)!==(b[0]>x))cuts.push(a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0]));}
    cuts.sort((a,b)=>a-b);if(cuts.length<2)return null;let best=[cuts[0],cuts[1]];for(let k=0;k+1<cuts.length;k+=2)if(cuts[k+1]-cuts[k]>best[1]-best[0])best=[cuts[k],cuts[k+1]];return best;};
  const left=Math.max(Math.min(...waterXs)+8,-360),right=Math.min(Math.max(...waterXs)-8,608);const west=lane(left),east=lane(right);
  if(!west||!east||west[1]-west[0]<8||east[1]-east[0]<8)throw new Error('No safe water route in the mapped reach');
  const samples=[];for(let x=Math.ceil((left-2)/4)*4;x<=right;x+=4){const b=lane(x);if(!b||b[1]-b[0]<7.2)throw new Error('No safe full-hull water route: bank, building or bridge obstruction');samples.push({x,z:(b[0]+b[1])/2,w:b[1]-b[0]});}
  const r=Math.min(2.1,(west[1]-west[0])/2-ENVELOPE.halfBeam-.5,(east[1]-east[0])/2-ENVELOPE.halfBeam-.5);
  if(r<1.4)throw new Error('No safe full-hull turning route');
  const laneAt=(x,side)=>{const b=lane(x);if(!b)throw new Error('No safe full-hull water route: bank, building or bridge obstruction');const off=Math.min(r,b[1]-b[0]>=(r+ENVELOPE.halfBeam+.6)*2?r:(b[1]-b[0])/2-ENVELOPE.halfBeam-.3);return [x,(b[0]+b[1])/2+side*off];};
  const pts=[];for(const q of samples){pts.push(laneAt(q.x,-1));}
  const aE=pts[pts.length-1],bE=laneAt(right,1),cE=[right,(aE[1]+bE[1])/2],radE=Math.abs(bE[1]-aE[1])/2;
  for(let a=1;a<=24;a++){const t=-Math.PI/2+Math.PI*a/24;pts.push([cE[0]+radE*Math.cos(t),cE[1]+radE*Math.sin(t)]);}
  for(let k=samples.length-1;k>=0;k--){pts.push(laneAt(samples[k].x,1));}
  const bW=pts[pts.length-1],aW=pts[0],cW=[left,(aW[1]+bW[1])/2],radW=Math.abs(bW[1]-aW[1])/2;
  for(let a=1;a<=23;a++){const t=Math.PI/2+Math.PI*a/24;pts.push([cW[0]+radW*Math.cos(t),cW[1]+radW*Math.sin(t)]);}
  while(pts.length&&Math.hypot(pts[0][0]-pts[pts.length-1][0],pts[0][1]-pts[pts.length-1][1])>.9)pts.push([...pts[pts.length-1]]);
  pts.push([pts[0][0],pts[0][1]]);
  for(let it=0;it<2;it++){const q=[];for(let k=0;k<pts.length-1;k++){const A=pts[k],B=pts[k+1];q.push(A,[A[0]*.75+B[0]*.25,A[1]*.75+B[1]*.25],[A[0]*.25+B[0]*.75,A[1]*.25+B[1]*.75]);}q.push(pts[pts.length-1]);pts.length=0;pts.push(...q);}
  pts.pop();
  const cum=[0];for(let k=1;k<pts.length;k++)cum.push(cum[k-1]+Math.hypot(pts[k][0]-pts[k-1][0],pts[k][1]-pts[k-1][1]));
  const nOut=samples.length,arcs=[[cum[nOut-1]+.01,cum[nOut+24]],[cum[pts.length-24],cum[pts.length-1]]];
  const length=cum[cum.length-1],maxSpeed=2.8,straight=length;
  function posAt(s){let lo=0,hi=cum.length-1;while(hi-lo>1){const m=(lo+hi)>>1;if(cum[m]<=s)lo=m;else hi=m;}
    const t=(s-cum[lo])/((cum[hi]-cum[lo])||1);return [pts[lo][0]+(pts[hi][0]-pts[lo][0])*t,pts[lo][1]+(pts[hi][1]-pts[lo][1])*t];}
  function at(distance){const s=((distance%length)+length)%length;let lo=0,hi=cum.length-1;while(hi-lo>1){const m=(lo+hi)>>1;if(cum[m]<=s)lo=m;else hi=m;}
    const dx=pts[hi][0]-pts[lo][0],dz=pts[hi][1]-pts[lo][1],t=(s-cum[lo])/((cum[hi]-cum[lo])||1);
    return {x:pts[lo][0]+dx*t,z:pts[lo][1]+dz*t,yaw:Math.atan2(dx,dz)};}
  const obstacles=[...bridges,...buildings].map(o=>{const xs=o.points.map(q=>q[0]),zs=o.points.map(q=>q[1]);const b=[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)];const band=lane((b[0]+b[2])/2);const air=(b[3]-b[1])>((band?band[1]-band[0]:0)+2);return {points:o.points,b,air};});
  for(let distance=0;distance<length;distance+=.6){const p=at(distance),sin=Math.sin(p.yaw),cos=Math.cos(p.yaw),hull=[[-ENVELOPE.halfBeam,-ENVELOPE.halfLength],[ENVELOPE.halfBeam,-ENVELOPE.halfLength],[ENVELOPE.halfBeam,ENVELOPE.halfLength],[-ENVELOPE.halfBeam,ENVELOPE.halfLength]].map(([x,z])=>[p.x+x*cos+z*sin,p.z-x*sin+z*cos]);
    if(!hull.every(q=>inside(q,water))||water.some((a,i)=>hull.some((c,j)=>intersects(a,water[(i+1)%water.length],c,hull[(j+1)%hull.length])))||obstacles.some(o=>!o.air&&o.b[0]<p.x+8&&o.b[2]>p.x-8&&o.b[1]<p.z+8&&o.b[3]>p.z-8&&touches(hull,o.points)))throw new Error('No safe full-hull turning route');
}
  const bridgeSpans=bridges.map(o=>{const xs=o.points.map(q=>q[0]);return [Math.min(...xs)-6,Math.max(...xs)+6];}).sort((a,b)=>a[0]-b[0]);
  function speedAt(distance){const s=((distance%length)+length)%length;if(arcs.some(a=>s>a[0]&&s<a[1]))return .85;const p=at(distance);if(bridgeSpans.some(b=>p.x>b[0]&&p.x<b[1]))return 1.3;return maxSpeed;}
  const steps=Math.ceil(length/.2),ds=length/steps,times=[0];for(let i=1;i<=steps;i++)times.push(times[i-1]+ds/speedAt((i-.5)*ds));const period=times[steps];
  function atTime(time){const t=((time%period)+period)%period;let lo=0,hi=steps;while(hi-lo>1){const mid=(lo+hi)>>1;if(times[mid]<=t)lo=mid;else hi=mid;}return at(ds*(lo+(t-times[lo])/(times[hi]-times[lo])));}
  return {start:left,end:right,z:(west[1]+west[0])/2,corridor:samples.map(q=>[q.x,q.z]),length,period,maxSpeed,turnRadius:r,bridgeSpans,atTime};
}

// Parts are merged by material within each independently inspectable adult/boat group.
function model(parent,palette){
  const materials=Object.fromEntries(Object.entries(palette).map(([key,value])=>[key,new THREE.MeshStandardMaterial({color:value,roughness:key==='metal'?.32:.76,metalness:key==='metal'?.65:0})]));
  const parts=[];
  function add(name,key,g,p=[0,0,0],s=[1,1,1],q){
    const matrix=new THREE.Matrix4().compose(new THREE.Vector3(...p),q??new THREE.Quaternion(),new THREE.Vector3(...s));
    g.applyMatrix4(matrix);parts.push({name,key,g});
  }
  function oval(name,key,p,s,segments=12,rings=8){add(name,key,new THREE.SphereGeometry(1,segments,rings),p,s);}
  function box(name,key,p,s,q){add(name,key,new THREE.BoxGeometry(...s),p,[1,1,1],q);}
  function rod(name,key,a,b,r1,r2=r1,sides=10){
    const from=new THREE.Vector3(...a),to=new THREE.Vector3(...b),axis=to.clone().sub(from);
    add(name,key,new THREE.CylinderGeometry(r2,r1,axis.length(),sides,1,false),from.clone().add(to).multiplyScalar(.5).toArray(),[1,1,1],new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),axis.normalize()));
  }
  function tube(name,key,points,r=.018,steps=20){
    add(name,key,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p))),steps,r,6,false));
  }
  function ring(name,key,p,r,t,q){add(name,key,new THREE.TorusGeometry(r,t,8,24),p,[1,1,1],q);}
  function loft(name,key,rows,sides=16){
    const p=[],idx=[];
    for(const [y,rx,rz,z=0,x=0]of rows)for(let j=0;j<sides;j++){const a=j/sides*TAU;p.push(x+Math.sin(a)*rx,y,z+Math.cos(a)*rz);}
    for(let i=0;i<rows.length-1;i++)for(let j=0;j<sides;j++){const a=i*sides+j,b=i*sides+(j+1)%sides,c=a+sides,d=b+sides;idx.push(a,b,c,b,d,c);}
    for(const end of [0,rows.length-1]){
      const [y,,,z=0,x=0]=rows[end],c=p.length/3;p.push(x,y,z);
      for(let j=0;j<sides;j++){const a=end*sides+j,b=end*sides+(j+1)%sides;idx.push(...(end===0?[c,b,a]:[c,a,b]));}
    }
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(idx);g.computeVertexNormals();add(name,key,g);
  }
  function finish(){
    const ranges=[];
    for(const [key,material]of Object.entries(materials)){
      const list=parts.filter(p=>p.key===key);if(!list.length){material.dispose();continue;}
      const pos=[],normal=[];
      for(const part of list){
        const g=part.g.index?part.g.toNonIndexed():part.g,start=pos.length/3;
        for(const v of g.attributes.position.array)pos.push(v);
        for(const v of g.attributes.normal.array)normal.push(v);
        ranges.push({name:part.name,mesh:`${parent.name}-${key}`,start,count:g.attributes.position.count});
        if(g!==part.g)g.dispose();part.g.dispose();
      }
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(normal,3));
      const mesh=new THREE.Mesh(g,material);mesh.name=`${parent.name}-${key}`;mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);
    }
    parent.userData.partRanges=ranges;return materials;
  }
  return {add,oval,box,rod,tube,ring,loft,finish};
}

function passenger(index,standing=false){
  const styles=[
    {shirt:'#d6cdb9',pants:'#364251',hair:'#64503d',skin:'#ddb597',h:1.79,long:false},
    {shirt:'#737f70',pants:'#494f58',hair:'#8b6842',skin:'#ebc3a5',h:1.69,long:true},
    {shirt:'#40546a',pants:'#b6a58d',hair:'#372c28',skin:'#d6aa8c',h:1.84,long:false},
    {shirt:'#ad9a8b',pants:'#3e4b58',hair:'#4e3630',skin:'#e1b9a0',h:1.73,long:true},
    {shirt:'#777e83',pants:'#303c47',hair:'#b8a58a',skin:'#e5bba0',h:1.76,long:false},
    {shirt:'#d0c8b5',pants:'#6b736a',hair:'#765343',skin:'#d4a68c',h:1.67,long:true}
  ],style=styles[index%styles.length],person=new THREE.Group();person.name=`cruise-adult-${index+1}`;
  const b=model(person,{skin:style.skin,shirt:style.shirt,trousers:style.pants,hair:style.hair,detail:'#37322f',shoe:index%2?'#c6b9a5':'#353637',fold:index%2?'#9d9484':'#a8a18e'});
  const {oval,rod,box,tube,loft}=b;
  const lean=(index%3-1)*.025,headZ=.01+lean;
  loft('torso','shirt',[[.51,.145,.105,0],[.59,.17,.115,0],[.79,.175,.115,lean],[.96,.21,.105,lean],[1.015,.17,.09,lean],[1.045,.075,.065,lean]],20);
  oval('pelvis','trousers',[0,.50,0],[.17,.105,.135]);
  rod('neck','skin',[0,1.015,lean],[0,1.12,headZ],.049,.043);
  loft('head','skin',[[1.105,.044,.052,headZ+.012],[1.125,.061,.072,headZ+.005],[1.17,.081,.086,headZ],[1.24,.084,.086,headZ],[1.29,.073,.077,headZ],[1.327,.043,.05,headZ]],20);
  oval('nose','skin',[0,1.207,headZ+.089],[.019,.027,.027]);
  for(const side of [-1,1]){
    oval('ear','skin',[side*.083,1.214,headZ-.004],[.016,.029,.018]);
    oval('eyes','detail',[side*.032,1.235,headZ+.079],[.008,.005,.0045]);
    rod('eyebrow','hair',[side*.018,1.253,headZ+.081],[side*.046,1.254,headZ+.074],.0035);
  }
  tube('mouth','detail',[[-.022,1.159,headZ+.073],[0,1.155,headZ+.08],[.021,1.16,headZ+.073]],.0025,8);
  const cap=new THREE.SphereGeometry(1,20,8,0,TAU,0,Math.PI*.53);
  b.add('hair','hair',cap,[0,1.246,headZ-.006],[.089,.1,.092]);
  if(style.long){
    oval('hair','hair',[0,1.105,headZ-.065],[.10,.19,.05]);
    for(const side of [-1,1])tube('hair','hair',[[side*.066,1.30,headZ],[side*.09,1.18,headZ+.006],[side*.105,1.04,headZ-.008]],.018,12);
  }
  for(let j=0;j<5;j++)tube('hair-strand','hair',[[.065-j*.026,1.30,headZ+.04],[.04-j*.024,1.33,headZ-.005],[-.01-j*.015,1.30,headZ-.075]],.006,8);
  for(const side of [-1,1]){
    const hip=[side*.095,standing?.9:.5,.02],knee=[side*.112,standing?.52:.46,standing?.08:.425],ankle=[side*.115,.115,standing?.08:.475];
    rod('thigh','trousers',hip,knee,.095,.074,12);oval(`${side<0?'left':'right'}-knee`,'trousers',knee,[.075,.073,.084]);
    rod('shin','trousers',knee,ankle,.071,.045,12);
    oval(`${side<0?'left':'right'}-shoe`,'shoe',[side*.115,.064,standing?.15:.546],[.066,.055,.145],16,8);
    box('shoe-sole','detail',[side*.115,.022,standing?.15:.55],[.123,.026,.258]);
    for(let j=0;j<3;j++)rod('laces','fold',[side*.115-.033,.105+j*.003,.53+j*.025],[side*.115+.033,.105+j*.003,.53+j*.025],.003);
    const photo=standing||index===0,shoulder=[side*.205,.969,lean],elbow=[side*.25,photo?.94:.739,photo?.24:.075+lean],wrist=[side*.163,photo?1.15:.63,photo?.43:.318];
    rod('sleeve','shirt',shoulder,[side*.236,.835,.04+lean],.077,.065,12);
    rod('upper-arm','skin',[side*.236,.85,.035+lean],elbow,.057,.047,12);
    oval(`${side<0?'left':'right'}-elbow`,'skin',elbow,[.051,.051,.052]);
    rod(`${side<0?'left':'right'}-forearm`,'skin',elbow,wrist,.049,.032,12);
    oval(`${side<0?'left':'right'}-hand`,'skin',[side*.151,photo?1.15:.62,photo?.43:.368],[.037,.026,.075],12,8);
    oval(`${side<0?'left':'right'}-thumb`,'skin',[side*.116,photo?1.15:.62,photo?.42:.355],[.015,.018,.037]);
    for(let j=0;j<3;j++)rod(`${side<0?'left':'right'}-finger`,'skin',[side*.151+(j-1)*.014,photo?1.15:.619,photo?.45:.389],[side*.151+(j-1)*.014,photo?1.15:.613,photo?.48:.43],.006,.004,6);
    tube('trouser-seam','trousers',[[side*.18,.49,.1],[side*.18,.46,.4],[side*.165,.20,.47]],.0035,10);
    for(let j=0;j<3;j++)rod('cloth-fold','fold',[side*.10,.565+j*.044,.12],[side*.155,.58+j*.044,.102],.005,.0035,6);
    for(let j=0;j<2;j++)rod('cloth-fold','trousers',[side*.112-.041,.445-j*.025,.49],[side*.112+.04,.45-j*.025,.483],.006,.004,6);
  }
  // Small asymmetric hems and collar seams avoid a joint-ball/mannequin silhouette.
  for(const side of [-1,1])rod('collar','shirt',[0,1.035,lean+.058],[side*.075,1.005,lean+.085],.012,.008);
  tube('shirt-hem','shirt',[[-.14,.535,.078],[0,.52,.112],[.14,.538,.078]],.008,12);
  if(standing||index===0||index===2||index===5)box('camera-phone','detail',[.155,standing||index===0?1.15:.664,standing||index===0?.46:.368],[.071,.012,.127]);
  b.finish();
  if(standing){const fixed=new Set(['pelvis','thigh','left-knee','right-knee','shin','left-shoe','right-shoe','shoe-sole','laces','trouser-seam','cloth-fold']);for(const part of person.userData.partRanges){if(fixed.has(part.name))continue;const a=person.getObjectByName(part.mesh).geometry.attributes.position;for(let i=part.start;i<part.start+part.count;i++)a.setY(i,a.getY(i)+.4);a.needsUpdate=true;}}
  person.userData.pose=standing?'standing-photo':index===0?'selfie':'seated';
  const scale=style.h/1.77;person.scale.setScalar(scale);
  person.userData.fictional=true;person.userData.seatId=`row-${Math.floor(index/2)+1}-${index%2?'starboard':'port'}`;
  person.userData.anatomy={standingHeight:style.h,headHeight:.23*scale,shoulderWidth:.43*scale,seated:true};
  person.position.set(index%2?.85:-.85,.36,-3.15+Math.floor(index/2)*1.4);
  return person;
}

function articulate(person,name,pivot,predicate){
 const joint=new THREE.Group();joint.name=name;joint.position.set(...pivot);person.add(joint);
 for(const source of person.children.filter(o=>o.isMesh)){
  const ranges=person.userData.partRanges.filter(p=>p.mesh===source.name&&predicate(p.name));if(!ranges.length)continue;
  const removed=new Set(ranges.flatMap(r=>Array.from({length:r.count},(_,i)=>r.start+i))),g=new THREE.BufferGeometry();
  for(const [key,a]of Object.entries(source.geometry.attributes)){const values=[];for(const r of ranges)for(let i=r.start;i<r.start+r.count;i++)for(let k=0;k<a.itemSize;k++)values.push(a.array[i*a.itemSize+k]-(key==='position'?pivot[k]:0));g.setAttribute(key,new THREE.Float32BufferAttribute(values,a.itemSize));}
  const moved=new THREE.Mesh(g,source.material);moved.name=name+'-'+source.material.uuid;moved.castShadow=true;joint.add(moved);let start=0;for(const r of ranges){r.mesh=moved.name;r.start=start;start+=r.count;}
  const live=source.geometry.index?Array.from(source.geometry.index.array):Array.from({length:source.geometry.attributes.position.count},(_,i)=>i);const remaining=live.filter(i=>!removed.has(i));source.geometry.setIndex(remaining);if(!remaining.length){person.remove(source);source.geometry.dispose();}
 }
 if(joint.children.length>1){const positions=[],normals=[],colors=[],name=joint.name+'-merged';for(const m of [...joint.children]){const p=m.geometry.attributes.position,n=m.geometry.attributes.normal,start=positions.length/3;positions.push(...p.array);normals.push(...n.array);for(let i=0;i<p.count;i++)colors.push(m.material.color.r,m.material.color.g,m.material.color.b);for(const r of person.userData.partRanges)if(r.mesh===m.name){r.mesh=name;r.start+=start;}joint.remove(m);m.geometry.dispose();}const g=new THREE.BufferGeometry();for(const [key,array]of[['position',positions],['normal',normals],['color',colors]])g.setAttribute(key,new THREE.Float32BufferAttribute(array,3));const merged=new THREE.Mesh(g,new THREE.MeshStandardMaterial({color:'#ffffff',vertexColors:true,roughness:.76}));merged.name=name;merged.castShadow=true;joint.add(merged);}
 return joint;
}

function vessel(index,createAvatar){
  const boat=new THREE.Group();boat.name='dotonbori-photo-reference-boat'+(index?'-'+(index+1):'');
  const paint=[{yellow:'#477a92',edge:'#b6d3da',bottom:'#3b4548'}, {yellow:'#b64c43',edge:'#edcbb1',bottom:'#673b36'}, {yellow:'#e2d6b8',edge:'#aa463d',bottom:'#ad4038'}][index];
  const b=model(boat,{yellow:'#e4ad20',edge:'#f6ca48',bottom:'#813c34',deck:'#a58d68',seat:'#d4d2c5',seatPad:'#425263',dark:'#292d2e',metal:'#9caaa9',glass:'#45636a',rope:'#b6a381',life:'#df7537',canopy:['#477a92','#ad453c','#e3d6b6'][index],...paint});
  const {box,rod,tube,ring}=b;
  const rim=[[-1.5,-5.35],[1.5,-5.35],[1.55,3.65],[1.14,4.95],[.38,5.72],[0,5.92],[-.38,5.72],[-1.14,4.95],[-1.55,3.65]];
  function hullBand(name,key,bottom,top,shrinkBottom=1,shrinkTop=1){
    const p=[],idx=[];
    for(const [y,s]of [[bottom,shrinkBottom],[top,shrinkTop]])for(const [x,z]of rim)p.push(x*s,y,z*s);
    for(let i=0;i<rim.length;i++){const j=(i+1)%rim.length,n=rim.length;idx.push(i,i+n,j,j,i+n,j+n);}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(idx);g.computeVertexNormals();b.add(name,key,g);
  }
  hullBand('yellow-low-hull','yellow',-.27,.4,.84,1);hullBand('bootstripe','bottom',-.43,-.27,.78,.84);
  const deck=new THREE.Shape(rim.map(([x,z])=>new THREE.Vector2(x,-z))),g=new THREE.ShapeGeometry(deck);g.rotateX(-Math.PI/2);g.translate(0,.36,0);b.add('open-deck','deck',g);
  box('hull-bottom','bottom',[0,-.405,0],[2.2,.05,8.2]);
  for(let i=0;i<rim.length;i++){
    const a=rim[i],c=rim[(i+1)%rim.length];rod('black-fender','dark',[a[0],.42,a[1]],[c[0],.42,c[1]],.055, .055,8);
    rod('gunwale','edge',[a[0]*.99,.50,a[1]*.99],[c[0]*.99,.50,c[1]*.99],.035);
  }
  for(const side of [-1,1]){
    box('side-coaming','yellow',[side*1.48,.59,-.85],[.055,.26,8.7]);
    for(const y of [.86,1.15])rod('guardrail','metal',[side*1.49,y,-5.25],[side*1.49,y,3.4],.022);
    for(let z=-5.2;z<=3.4;z+=1.08)rod('rail-post','edge',[side*1.49,.5,z],[side*1.49,1.16,z],.025);
    tube('mooring-rope','rope',[[side*1.49,.96,-5.18],[side*1.50,.88,-4.6],[side*1.49,.96,-4.0]],.015);
    const q=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),Math.PI/2);
    ring('lifebuoy','life',[side*1.56,.88,-4.35],.22,.047,q);
    for(const z of [-4.9,-3.1,-1.2,.7,2.6])ovalFender(side,z);
    for(const z of [-3.15,-1.75,-.35]){
      const x=side*.85;
      box('seat-cushion','seatPad',[x,.795,z],[.56,.075,.5]);box('seat-back','seat',[x,1.02,z-.24],[.56,.48,.055]);
      for(const dx of [-.22,.22])rod('seat-leg','metal',[x+dx,.36,z],[x+dx,.76,z],.018);
    }
  }
  function ovalFender(side,z){b.oval('hanging-fender','dark',[side*1.61,.27,z],[.105,.23,.11]);rod('fender-tie','rope',[side*1.5,.76,z],[side*1.61,.42,z],.009);}
  rod('stern-toprail','edge',[-1.49,1.15,-5.25],[1.49,1.15,-5.25],.029);
  for(const x of [-.95,0,.95])rod('stern-post','edge',[x,.45,-5.25],[x,1.15,-5.25],.025);
  box('engine-cover','dark',[0,.57,-5.7],[.68,.48,.62]);box('outboard-leg','dark',[0,-.07,-5.83],[.16,.73,.23]);
  box('propeller-guard','metal',[0,-.32,-5.93],[.42,.05,.32]);
  box('small-helm-base','yellow',[0,.73,3.15],[1.85,.73,1.7]);
  box('small-helm-roof','edge',[0,1.49,3.15],[2.02,.075,1.87]);
  for(const side of [-1,1]){
    box('helm-side-glass','glass',[side*.928,1.24,3.18],[.025,.40,1.42]);
    for(const z of [2.36,3.94])rod('helm-frame','yellow',[side*.95,.99,z],[side*.89,1.46,z],.035);
  }
  box('windshield','glass',[0,1.24,3.98],[1.8,.4,.035]);
  for(const x of [-.91,0,.91])rod('windshield-mullion','edge',[x,1.02,4.01],[x*.95,1.46,4.01],.025);
  box('helm-console','dark',[0,1.07,2.55],[1.4,.16,.26]);
  ring('steering-wheel','metal',[.35,1.21,2.40],.14,.016);
  for(const x of [-.4,.4])rod('bow-cleat','metal',[x-.1,.57,4.95],[x+.1,.57,4.95],.026);
  tube('coiled-bow-line','rope',Array.from({length:33},(_,i)=>[.55+Math.sin(i/32*TAU*2)*(.23-i*.003),.52,4.65+Math.cos(i/32*TAU*2)*(.23-i*.003)]),.013,40);
  for(const side of [-1,1]){
    rod('bow-bitt','metal',[side*.65,.36,4.65],[side*.65,.72,4.65],.045);rod('bow-bitt','metal',[side*.65-.14,.68,4.65],[side*.65+.14,.68,4.65],.035);
    for(let i=0;i<2;i++)box('boarding-step','deck',[side*1.27,.42+i*.13,-4.75+i*.23],[.38,.12,.32]);
    for(const z of [-3.95,-1.3,1.25])rod('canopy-post','metal',[side*1.31,.5,z],[side*1.31,2.28,z],.026);
    box('canopy-valance','canopy',[side*1.34,2.2,-1.35],[.045,.20,5.65]);
  }
  box('canopy-cloth','canopy',[0,2.31,-1.35],[2.75,.06,5.65]);
  for(const z of [-3.95,-1.3,1.25])rod('canopy-rib','metal',[-1.31,2.27,z],[1.31,2.27,z],.025);
  box('guide-speaker','dark',[-.54,1.25,1.45],[.23,.32,.19]);
  rod('microphone-stand','metal',[-.3,.36,1.45],[-.3,1.55,1.45],.018);box('microphone-foot','dark',[-.3,.38,1.45],[.32,.04,.24]);
  rod('stern-thrust','metal',[0,-.27,-5.83],[0,-.27,-6.13],.07,.09);
  rod('flagpole','metal',[.68,.5,4.65],[.68,1.75,4.65],.018);box('unbranded-flag','canopy',[.91,1.61,4.65],[.42,.25,.012]);
  box('bow-nameplate','edge',[0,.71,4.98],[.95,.28,.045]);
  b.finish();
  boat.userData.vesselName=['みなみ丸2','ひがし丸7','なかもず丸'][index];
  const count=index?4+((Math.imul(index,0x9e3779b1)>>>0)%4):6;
   const passengers=Array.from({length:count},(_,i)=>{
    if(!createAvatar)return passenger(i,i===count-1);
    const person=createAvatar({role:'passenger',height:.95,variant:i});
    const standing=i===count-1,seatZ=-3.15+Math.floor(i/2)*1.4;
    const {head,rightArm,rightElbow,leftAnkle,rightAnkle}=person.userData.joints;
    person.name='cruise-passenger-'+i;
    if(standing){
     person.position.set(0,.36,seatZ);
     const phone=new THREE.Mesh(new THREE.BoxGeometry(.105,.017,.062),new THREE.MeshStandardMaterial({color:'#3a4048',roughness:.54}));
     phone.name='camera-phone';phone.position.set(0,-.043,.055);rightElbow.add(phone);
     rightElbow.rotation.x=-.6;
    }else{
     person.position.set(i%2?.85:-.85,.724,seatZ+.17);
     for(const foot of [leftAnkle,rightAnkle]){
      foot.position.y+=(.36-person.position.y)/person.scale.y;
      foot.position.z=.255;
      const leg=person.getObjectByName('soft-body').clone();
      leg.name='seated-leg';leg.position.set(0,.245,0);leg.scale.set(.073,.242,.081);foot.add(leg);
     }
    }
    Object.assign(person.userData,{head,rightArm,pose:standing?'standing-photo':'seated'});
    return person;
   });boat.add(...passengers);
   if(!createAvatar)for(const p of passengers){p.userData.head=articulate(p,'passenger-head',[0,1.095+(p.userData.pose==='standing-photo'?.4:0),0],n=>['head','nose','ear','eyes','eyebrow','mouth','hair','hair-strand'].includes(n));p.userData.rightArm=articulate(p,'passenger-right-arm',[.25,.739+(p.userData.pose==='standing-photo'?.4:0),.075],n=>['right-hand','right-thumb','right-finger','right-forearm','camera-phone'].includes(n));}
   const guide=(createAvatar??createExplorerAvatar)({role:'guide',coat:createAvatar?undefined:'#c0a368',height:createAvatar?1.125:1.73});guide.name='cruise-tour-guide';guide.userData.role='tour-guide';guide.position.set(0,.36,1.25);guide.rotation.y=Math.PI;boat.add(guide);
   const microphone=new THREE.Mesh(new THREE.CylinderGeometry(.021,.016,createAvatar?.09:.15,10),new THREE.MeshStandardMaterial({color:'#22272a',roughness:.5}));microphone.name='guide-microphone';microphone.position.set(0,createAvatar?-.06:-.31,.035);guide.userData.joints.rightElbow.add(microphone);
  const lights=[];
  for(const [name,color,p]of [['port',0xb52c22,[-1.10,1.23,3.88]],['starboard',0x4b956e,[1.10,1.23,3.88]],['stern',0xffe1aa,[0,1.17,-5.27]]]){
    const m=new THREE.MeshStandardMaterial({color,emissive:color,emissiveIntensity:0,roughness:.3});
    const light=new THREE.Mesh(new THREE.SphereGeometry(.046,10,6),m);light.position.set(...p);light.name=`navigation-${name}`;light.userData.navigationLight=true;boat.add(light);lights.push(light);
  }
  const interior=new THREE.Mesh(new THREE.BoxGeometry(.4,.025,3.8),new THREE.MeshStandardMaterial({color:'#eedbbb',emissive:'#ffda98',emissiveIntensity:0,roughness:.6}));interior.name='canopy-interior-light';interior.position.set(0,2.255,-1.35);boat.add(interior);lights.push(interior);
  // shortcut: 공식 수로 안에서 회전하도록 선체만 단축한 게임용 8.3m 모델이야. 실측 관광선 자산 확보 시 교체해.
  for(const child of boat.children){if(child.isMesh){child.geometry.scale(1,1,.7);child.position.z*=.7;}else child.position.z*=.7;}
  boat.userData.collisionEnvelope={...ENVELOPE};boat.userData.aisleWidth=.65;
  return {boat,passengers,lights,guide};
}

export function createRiverCruise(data,waterY=-1.8,{createAvatar}={}){
  if(!Number.isFinite(waterY))throw new Error('waterY must be finite');
  const nav=navigation(data),root=new THREE.Group();root.name='namba-river-cruise';

  const p=[],indices=[];
  for(const side of [-1,1])for(let i=0;i<12;i++){
    const z=-3.8-i*.38,x=side*(1.12+i*.042),w=.018+i*.003,k=p.length/3;
    p.push(x-w,0,z,x+w,0,z,x+side*.042+w,0,z-.38,x+side*.042-w,0,z-.38);indices.push(k,k+2,k+1,k,k+3,k+2);
  }
  const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(p,3));geometry.setIndex(indices);geometry.computeVertexNormals();
   const fleet=Array.from({length:3},(_,index)=>{const ship=vessel(index,createAvatar),wake=new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({color:'#b4c7bd',transparent:true,opacity:.12,depthWrite:false,side:THREE.DoubleSide}));wake.name='subtle-river-cruise-wake'+(index?'-'+(index+1):'');root.add(ship.boat,wake);return {...ship,wake,timeOffset:index*nav.period/3};});
  for(const ship of fleet.slice(1))for(const mesh of ship.boat.children.filter(o=>o.isMesh&&!o.userData.navigationLight&&o.name!=='canopy-interior-light')){
    const key=mesh.name.slice(ship.boat.name.length),original=fleet[0].boat.children.find(o=>o.name===fleet[0].boat.name+key);if(original?.isMesh){mesh.geometry.dispose();mesh.geometry=original.geometry;}
  }
  for(const ship of fleet){
    ship.fold=ship.boat.children.find(m=>m.isMesh&&m.name!=='canopy-interior-light'&&m.name.endsWith('-canopy'));
    for(const mesh of ship.boat.children)if(mesh.isMesh&&mesh.name!=='canopy-interior-light'&&mesh.name.includes('canopy'))mesh.visible=false;ship.foldT=0;
    ship.foam=new THREE.Mesh(new THREE.PlaneGeometry(.75,1.8),new THREE.MeshBasicMaterial({color:'#ccdcd3',transparent:true,opacity:.10,depthWrite:false}));ship.foam.rotation.x=-Math.PI/2;ship.foam.name='stern-foam';root.add(ship.foam);
    ship.bowRipple=new THREE.Mesh(new THREE.RingGeometry(.32,.35,24,1,0,Math.PI),new THREE.MeshBasicMaterial({color:'#b4c7bd',transparent:true,opacity:.08,depthWrite:false,side:THREE.DoubleSide}));ship.bowRipple.rotation.x=-Math.PI/2;ship.bowRipple.name='bow-ripple';root.add(ship.bowRipple);
  }
  const labels=fleet.map(({boat},i)=>({id:'cruise-name-'+i,ko:boat.userData.vesselName,ja:boat.userData.vesselName,owner:boat,localPoint:[0,.71,3.51],point:[0,0,0],normal:[0,0,1],size:.16,maxFontSize:18,maxDistance:30,color:'#233642'}));
  const {boat,passengers,guide,wake}=fleet[0];
  boat.rotation.y=Math.PI/2;
  root.updateMatrixWorld(true);const top=new THREE.Box3().setFromObject(boat).max.y;
  const route={...nav,mode:'forward-loop',bridgeUndersideY:-.5,vesselTopY:waterY+top,minimumBridgeClearance:-.5-(waterY+top),
    limitation:'전 수로(오이토바시~니혼바시 앞) 전진 순환 항로. 교량 하단 -0.5m가 선체 지붕보다 낮아 실제 톰보루처럼 교량 직전 캐노피를 자동으로 접고 통과한다; 치수·속도는 실측 근사 추정.',
    timingUnit:'seconds'};
  function update(time,night){
    if(!Number.isFinite(time))throw new Error('time must be finite seconds');
    for(const ship of fleet){const {boat,passengers,guide,lights,wake,foam,bowRipple,timeOffset}=ship;
      const phase=time+timeOffset,p=nav.atTime(phase);boat.rotation.y=p.yaw;boat.position.set(p.x,waterY,p.z);
      if(ship.fold){const target=nav.bridgeSpans.some(sp=>p.x>sp[0]&&p.x<sp[1])?1:0;ship.foldT=Math.min(1,Math.max(0,ship.foldT+(target?-.02:.02)));ship.fold.scale.y=1-.5*ship.foldT;}
     for(const [i,person]of passengers.entries()){person.userData.head.rotation.y=.5*Math.sin(phase*(.22+i*.014)+i*1.7);person.userData.head.rotation.x=.065*Math.sin(phase*.31+i);person.userData.rightArm.rotation.x=(createAvatar&&person.userData.pose==='standing-photo'?-1.1:0)+.075*Math.sin(phase*.55+i*1.3);}
      const j=guide.userData.joints;j.head.rotation.y=.55*Math.sin(phase*.32);j.leftArm.rotation.x=-.8-.35*Math.sin(phase*.28);j.leftArm.rotation.z=-.45;j.leftElbow.rotation.x=-.35;j.rightArm.rotation.x=-.75;j.rightElbow.rotation.x=-1.2;
      for(const light of lights)light.material.emissiveIntensity=night?1.7:0;
      wake.position.set(boat.position.x,waterY+.018,boat.position.z);wake.rotation.y=boat.rotation.y;
      wake.material.opacity=night?.065:.12;wake.visible=true;
      foam.position.set(p.x-Math.sin(p.yaw)*4.25,waterY+.022,p.z-Math.cos(p.yaw)*4.25);foam.rotation.z=-boat.rotation.y;foam.visible=true;
      bowRipple.position.set(p.x+Math.sin(p.yaw)*4.18,waterY+.025,p.z+Math.cos(p.yaw)*4.18);bowRipple.rotation.z=-p.yaw;bowRipple.visible=night;
    }
  }
  root.userData={boat,passengers,guide,wake,fleet,labels,route,update,preset:{p:[(nav.start+nav.end)/2-9,waterY+6.8,nav.z+11.8],t:[(nav.start+nav.end)/2,waterY+.8,nav.z],fov:52},
    metadata:{referenceIds:['boat-tourism-01','boat-tourism-02','boat-tourism-03','boat-tourism-04','boat-epass-01'],sourceUrl:'https://osaka-info.jp/spot/tombori-river-cruise/',dimensionsEstimated:true,
      dimensions:{length:8.33,beam:3.22,draft:.43,deckAboveWater:.36,collisionLength:ENVELOPE.halfLength*2,collisionBeam:ENVELOPE.halfBeam*2},
      photoTexturesUsed:false,assetOrigin:'Original procedural Three.js geometry; no downloaded model, face crop or photo texture',passengerDesign:'Fictional adult tourists: six on the primary boat, deterministic 4–7 on other unbranded game boats; not portraits or nationality inferred from references',
      rights:'Reference photographs remain copyright of their sources; no photograph reuse license assumed. Geometry is a visual approximation, not a measured naval model.',
      routeBasis:'Mapped water polygon and all building/bridge footprints; entire expanded swept envelope checked. Heights/dimensions estimated; fixed -0.5m underside constraint, no bridge crossing.'}};
  update(0,false);return root;
}
