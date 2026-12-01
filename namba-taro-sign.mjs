import * as THREE from './assets/vendor/three/build/three.module.js';

// 2025年の約6m立体看板。写真に写る上半身を再構成し、裏側の機構は作らない。
export function createTaroSign() {
  const group=new THREE.Group(); group.name='nakaza-taro-sign';
  const palette={skin:['#efab74',.46,0],blush:['#d97261',.52,0],black:['#16161c',.31,.07],blue:['#143aaa',.31,.02],blueFold:['#4165cc',.36,.02],red:['#d62234',.45,0],ivory:['#fff1da',.73,0],chrome:['#c8cdd9',.24,.64],shell:['#61584f',.36,.48],wood:['#bd8852',.62,0],stripe:['#ffffff',.49,0]};
  const materials=Object.fromEntries(Object.entries(palette).map(([name,[color,roughness,metalness]])=>{
    const m=new THREE.MeshStandardMaterial({color,roughness,metalness}); m.name=`taro-${name}`; return [name,m];
  }));
  const bytes=new Uint8Array(16*4);
  for(let x=0;x<16;x++) bytes.set(x<8?[200,24,39,255]:[248,239,216,255],x*4);
  const stripes=new THREE.DataTexture(bytes,16,1,THREE.RGBAFormat);
  stripes.colorSpace=THREE.SRGBColorSpace; stripes.wrapS=stripes.wrapT=THREE.RepeatWrapping;
  stripes.magFilter=THREE.LinearFilter; stripes.minFilter=THREE.LinearFilter; stripes.needsUpdate=true;
  materials.stripe.map=stripes;
  const parts=[];
  function add(name,key,geometry,position=[0,0,0],scale=[1,1,1],quaternion) {
    const m=new THREE.Mesh(geometry,materials[key]); m.position.set(...position); m.scale.set(...scale);
    if(quaternion)m.quaternion.copy(quaternion);
    m.updateMatrix(); geometry.applyMatrix4(m.matrix); parts.push({name,key,geometry}); return geometry;
  }
  function ellipsoid(name,key,position,scale,segments=16,rings=10) {
    return add(name,key,new THREE.SphereGeometry(1,segments,rings),position,scale);
  }
  function geometry(positions,indices,uv) {
    const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
    g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2)); g.setIndex(indices); g.computeVertexNormals(); return g;
  }
  // Closed elliptical sections give cheeks, coat and cap their own volume instead of flat decals.
  function loft(name,key,rows,sides=24,uvMode='vertical') {
    const p=[],idx=[],uv=[];
    for(const [y,rx,rz,z=0,x=0] of rows) for(let j=0;j<=sides;j++) {
      const t=j/sides,a=t*Math.PI*2,px=x+Math.sin(a)*rx; p.push(px,y,z+Math.cos(a)*rz);
      uv.push(uvMode==='radial'?t*6:px*4,y);
    }
    for(let i=0;i<rows.length-1;i++) for(let j=0;j<sides;j++) {
      const a=i*(sides+1)+j,b=a+1,c=a+sides+1; idx.push(a,b,c,b,c+1,c);
    }
    for(const end of [0,rows.length-1]) {
      const [y,,,z=0,x=0]=rows[end],center=p.length/3; p.push(x,y,z); uv.push(.25,y);
      for(let j=0;j<sides;j++) {const a=end*(sides+1)+j,b=a+1; idx.push(...(end===0?[center,b,a]:[center,a,b]));}
    }
    return add(name,key,geometry(p,idx,uv));
  }
  function tube(name,key,points,radius,steps=12,sides=8,endRadius=radius,diagonal=false,reliefDepth=1) {
    const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)),false,'centripetal');
    const frames=curve.computeFrenetFrames(steps,false),p=[],uv=[],idx=[];
    for(let i=0;i<=steps;i++) {
      const t=i/steps,c=curve.getPointAt(t),r=radius+(endRadius-radius)*t;
      for(let j=0;j<=sides;j++) {
        const a=j/sides*Math.PI*2,v=c.clone().addScaledVector(frames.normals[i],Math.cos(a)*r).addScaledVector(frames.binormals[i],Math.sin(a)*r);
        v.z=c.z+(v.z-c.z)*reliefDepth;
        p.push(...v.toArray()); uv.push(diagonal?j/sides*3+t*2:j/sides,t);
      }
    }
    for(let i=0;i<steps;i++) for(let j=0;j<sides;j++) {const a=i*(sides+1)+j,b=a+1,c=a+sides+1;idx.push(a,b,c,b,c+1,c);}
    for(const end of [0,steps]) {
      const center=p.length/3; p.push(...curve.getPointAt(end/steps).toArray()); uv.push(.5,end/steps);
      for(let j=0;j<sides;j++){const a=end*(sides+1)+j,b=a+1;idx.push(...(end===0?[center,b,a]:[center,a,b]));}
    }
    return add(name,key,geometry(p,idx,uv));
  }
  function rod(name,key,a,b,radius,sides=8) {
    const start=new THREE.Vector3(...a),end=new THREE.Vector3(...b),axis=end.clone().sub(start);
    return add(name,key,new THREE.CylinderGeometry(radius,radius,axis.length(),sides),start.clone().add(end).multiplyScalar(.5).toArray(),[1,1,1],new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),axis.normalize()));
  }
  function ring(name,key,position,radius,thickness,scale=[1,1,1],quaternion) {
    return add(name,key,new THREE.TorusGeometry(radius,thickness,6,36),position,scale,quaternion);
  }

  loft('torso','stripe',[[1.14,.46,.24,.12],[1.45,.49,.28,.12],[2,.56,.33,.14],[2.65,.64,.36,.13],[3.25,.73,.31,.12],[3.5,.67,.27,.11],[3.68,.43,.22,.12],[3.76,.22,.17,.14]]);
  // A separate placket, piping and cloth folds stay subtle at street-view distance.
  tube('coat-placket','ivory',[[.01,1.25,.38],[.02,2,.49],[.02,2.7,.5],[.02,3.28,.43]],.018,15,6);
  for(const [y,z] of [[1.65,.421],[2.05,.478],[2.45,.503],[2.85,.482]]) {
    add('coat-buttons','red',new THREE.BoxGeometry(.18,.071,.045),[.012,y,z]);
  }
  ellipsoid('neck','skin',[0,3.78,.2],[.18,.24,.17]);
  loft('face','skin',[[3.84,.10,.13,.35],[3.9,.18,.21,.36],[4.03,.245,.255,.35],[4.22,.285,.265,.33],[4.43,.275,.245,.30],[4.6,.23,.20,.28],[4.65,.13,.12,.28]],28);
  for(const sign of [-1,1]) {
    ellipsoid('ears','skin',[sign*.295,4.23,.30],[.075,.123,.085],14,9);
    ellipsoid('ear-concha','blush',[sign*.322,4.24,.363],[.035,.066,.025],12,8);
    ellipsoid('cheeks','blush',[sign*.213,4.13,.559],[.064,.045,.018],14,8);
    ellipsoid('eyes','black',[sign*.142,4.33,.579],[.028,.033,.018],12,8);
    ring('glasses','black',[sign*.15,4.33,.635],.127,.018,[1,1,.85]);
    tube('glasses','black',[[sign*.276,4.35,.63],[sign*.31,4.36,.48],[sign*.33,4.3,.33]],.015,8,6);
    tube('eyebrows','black',[[sign*.076,4.475,.534],[sign*.145,4.49,.541],[sign*.216,4.465,.52]],.013,7,6);
    ellipsoid('hair','black',[sign*.268,4.45,.28],[.048,.17,.15],12,8);
  }
  tube('glasses','black',[[-.026,4.36,.655],[0,4.38,.681],[.026,4.36,.655]],.015,8,6);
  ellipsoid('nose','skin',[0,4.265,.60],[.051,.115,.077]);
  ellipsoid('nose','skin',[-.009,4.205,.674],[.063,.059,.085]);
  const mouth=new THREE.Shape(); mouth.moveTo(-.115,.036);mouth.quadraticCurveTo(0,-.125,.115,.036);mouth.quadraticCurveTo(0,.003,-.115,.036);
  add('smile','black',new THREE.ExtrudeGeometry(mouth,{depth:.035,bevelEnabled:true,bevelThickness:.007,bevelSize:.007,bevelSegments:1,curveSegments:8}),[0,4.025,.598]);
  tube('smile','red',[[-.117,4.063,.638],[-.075,3.998,.655],[0,3.973,.663],[.075,3.998,.655],[.117,4.063,.638]],.016,16,7);
  loft('hair','black',[[4.49,.275,.22,.27],[4.63,.275,.22,.26],[4.71,.22,.18,.25]],24);
  loft('hat-band','blue',[[4.59,.35,.27,.25],[4.66,.39,.30,.25],[4.86,.33,.26,.25],[4.9,.30,.24,.25]],24);
  ellipsoid('hat-band-knot','blueFold',[-.18,4.77,.534],[.102,.093,.074],12,8);
  tube('hat-band-knot','blue',[[.03,4.75,.553],[-.15,4.77,.588],[-.32,4.70,.511],[-.38,4.58,.39]],.048,9,8,.036);
  // The cone is taller than the face, with radial red/ivory wedges and a small blue tuft.
  loft('hat','stripe',[[4.87,.31,.25,.25],[5.22,.25,.205,.25,-.025],[5.7,.14,.12,.25,-.07],[6.25,.012,.012,.25,-.14]],28,'radial');
  ellipsoid('hat-tuft','blue',[-.14,6.265,.25],[.082,.075,.073],12,8);
  for(const sign of [-1,1]) {
    tube('shoulder-cloth','blue',[[sign*.16,3.78,.22],[sign*.50,3.57,.29],[sign*.74,3.43,.36],[sign*.53,3.25,.53],[0,3.09,.57]],.13,18,8,.13,false,.22);
    tube('shoulder-cloth','blue',[[sign*.19,3.76,.18],[sign*.48,3.63,.19],[sign*.73,3.47,.24]],.06,10,7,.06,false,.35);
    tube('shoulder-fold','blueFold',[[sign*.67,3.48,.413],[sign*.49,3.33,.552],[sign*.20,3.17,.609]],.035,8,7,.024);
  }

  const arms=[
    {name:'left',upper:[[-.65,3.36,.18],[-.85,2.98,.24],[-.94,2.47,.35],[-.90,2.18,.46]],lower:[[-.9,2.18,.46],[-.78,1.84,.62],[-.48,1.46,.82]],hand:[-.43,1.28,.9],stickEnd:[.18,.65,.94]},
    {name:'right',upper:[[.65,3.36,.18],[.88,3.02,.24],[1.01,2.55,.34],[.98,2.33,.46]],lower:[[.98,2.33,.46],[.77,2.12,.67],[.42,1.82,.85]],hand:[.35,1.65,.94],stickEnd:[-.38,.65,.83]}
  ];
  for(const arm of arms) {
    tube(`${arm.name}-sleeve`,'stripe',arm.upper,.235,14,16,.265,true);
    tube(`${arm.name}-sleeve`,'stripe',arm.lower,.267,14,16,.17,true);
    const wrist=arm.lower.at(-1),p=arm.hand;
    ellipsoid(`${arm.name}-hand`,'skin',p,[.13,.19,.085],14,9);
    rod(`${arm.name}-hand`,'skin',wrist,[p[0],p[1]+.07,p[2]],.085,10);
    for(let finger=0;finger<4;finger++) {
      const x=p[0]+(finger-1.5)*.052,tip=p[1]-.21+(finger===0||finger===3?.035:0);
      tube(`${arm.name}-hand`,'skin',[[x,p[1]-.06,p[2]+.05],[x,tip+.025,p[2]+.075],[x+.012,tip,p[2]+.025]],.026,6,7,.021);
    }
    tube(`${arm.name}-hand`,'skin',[[p[0]-.11,p[1]+.07,p[2]],[p[0]-.15,p[1]-.005,p[2]+.08],[p[0]-.07,p[1]-.07,p[2]+.10]],.039,8,7,.029);
    const grip=[p[0],p[1]-.015,p[2]+.035];
    const start=new THREE.Vector3(...grip).sub(new THREE.Vector3(...arm.stickEnd)).normalize().multiplyScalar(.22).add(new THREE.Vector3(...grip));
    rod(`${arm.name}-stick`,'red',start.toArray(),arm.stickEnd,.026,10);
    ellipsoid(`${arm.name}-stick`,'wood',arm.stickEnd,[.038,.047,.038],10,7);
  }

  // A shallow horizontal snare: skin above, metal shell below, visible front tension rods only.
  const drum=new THREE.Vector3(.01,.38,.77),tilt=new THREE.Quaternion().setFromEuler(new THREE.Euler(.20,0,-.21));
  const drumPoint=p=>new THREE.Vector3(...p).applyQuaternion(tilt).add(drum).toArray();
  add('drum-shell','shell',new THREE.CylinderGeometry(.73,.73,.39,40),drum.toArray(),[1,1,1],tilt);
  add('drum-head','ivory',new THREE.CylinderGeometry(.712,.712,.025,40),drumPoint([0,.204,0]),[1,1,1],tilt);
  for(const side of [-1,1]){
    rod('drum-bracket','black',[side*.34,1.30,.20],drumPoint([side*.37,.05,-.52]),.051,8);
    rod('drum-bracket','chrome',[side*.34,.81,.24],drumPoint([side*.53,-.14,-.45]),.035,8);
  }
  const flat=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1,0,0),Math.PI/2),rimRotation=tilt.clone().multiply(flat);
  for(const y of [-.20,.205]) {
    ring('drum-rims','chrome',drumPoint([0,y,0]),.738,.025,[1,1,1],rimRotation);
    ring('drum-rims','chrome',drumPoint([0,y+(y>0?-.045:.045),0]),.734,.012,[1,1,1],rimRotation);
  }
  for(let i=0;i<7;i++) {
    const a=.08+i*(Math.PI-.16)/6,x=Math.cos(a)*.754,z=Math.sin(a)*.754;
    rod('tension-rods','chrome',drumPoint([x,-.20,z]),drumPoint([x,.20,z]),.015,8);
    for(const y of [-.12,.12]) add('tension-rods','chrome',new THREE.BoxGeometry(.065,.075,.055),drumPoint([x,y,z]),[1,1,1],tilt);
  }

  const allBounds=new THREE.Box3();
  for(const {geometry:g} of parts) {g.computeBoundingBox();allBounds.union(g.boundingBox);}
  const factor=6/(allBounds.max.y-allBounds.min.y),offset=-allBounds.min.y;
  const normalize=new THREE.Matrix4().makeScale(factor,factor,factor).multiply(new THREE.Matrix4().makeTranslation(0,offset,0));
  const buckets=new Map(),partRanges=[];
  for(const part of parts) {
    const g=part.geometry.index?part.geometry.toNonIndexed():part.geometry.clone();g.applyMatrix4(normalize);
    let bucket=buckets.get(part.key);
    if(!bucket){bucket={position:[],normal:[],uv:[]};buckets.set(part.key,bucket);}
    const start=bucket.position.length/3;
    for(const key of ['position','normal','uv']) bucket[key].push(...g.attributes[key].array);
    partRanges.push({name:part.name,mesh:`taro-mesh-${part.key}`,start,count:g.attributes.position.count});
    g.dispose();part.geometry.dispose();
  }
  for(const [key,arrays] of buckets) {
    const g=new THREE.BufferGeometry();
    for(const name of ['position','normal','uv'])g.setAttribute(name,new THREE.Float32BufferAttribute(arrays[name],name==='uv'?2:3));
    const mesh=new THREE.Mesh(g,materials[key]);mesh.name=`taro-mesh-${key}`;mesh.castShadow=mesh.receiveShadow=true;group.add(mesh);
  }
  const anchor=p=>new THREE.Vector3(...p).applyMatrix4(normalize).toArray();
  const anchors={face:[0,4.23,.47],drum:drum.toArray(),'left-hand':arms[0].hand,'right-hand':arms[1].hand};
  for(const [name,point] of Object.entries(anchors)) {
    const marker=new THREE.Object3D();marker.name=`taro-${name}-anchor`;marker.position.fromArray(anchor(point));marker.userData.staticPart=true;group.add(marker);
  }
  group.userData={frontAxis:'+Z',referenceUrl:'https://nakaza-cuidaore.com/taro-tanuki/',referenceYear:2025,nominalHeightMeters:6,estimatedDimensions:true,referenceType:'공식 사진 참고 상체/북 입체 재구성; 측량 모델 아님',faceAnchor:anchor(anchors.face),drumAnchor:anchor(anchors.drum),hatAnchor:anchor([-.10,5.65,.25]),torsoAnchor:anchor([0,2.55,.25]),handAnchors:arms.map(a=>anchor(a.hand)),parts:[...new Set(parts.map(p=>p.name))],partRanges};
  return group;
}
