import * as THREE from './assets/vendor/three/build/three.module.js';
import {blenderKitGeometry} from './assets/namba-map/street-furniture/blender-kit.mjs';
import {pointInPolygon} from './namba-explorer.mjs';
import {createJapaneseStreets} from './namba-japanese-streets.mjs';

const bladeCopy=[['다방','喫茶'],['식사','食事処'],['잡화','雑貨'],['수리','修理']];

export async function createPublicFrontages(data,heightAt,options={}){
 const occupiedFrontages=new Map();
 for(const mesh of options.storeSigns??[]){
  const {buildingGmlId,storefrontSpan}=mesh.userData;
  if(!storefrontSpan)continue;
  if(!occupiedFrontages.has(buildingGmlId))occupiedFrontages.set(buildingGmlId,[]);
  occupiedFrontages.get(buildingGmlId).push(storefrontSpan);
 }
 const root=await createJapaneseStreets(data,heightAt,{...options,occupiedFrontages,detailedSignboards:true,blenderDetails:true});
 const bladeLabels=[];
 for(const [i,front] of root.userData.frontages.entries()){
  const label=root.userData.labels[i];
  label.originalLettering=true;
  if(front.compact){
   const [nx,,nz]=label.normal;
   label.point=[label.point[0]+nx*.055,label.point[1],label.point[2]+nz*.055];
   label.quad=label.quad.map(([x,y,z])=>[x+nx*.055,y,z+nz*.055]);
   continue;
  }
  const [nx,,nz]=label.normal,[x,y,z]=label.point,width=front.width-.22,height=.38;
  const point=[x+nx*.025,y,z+nz*.025];
  const quad=[[-1,1],[1,1],[1,-1],[-1,-1]].map(([u,v])=>[point[0]+nz*u*width/2,y+v*height/2,point[2]-nx*u*width/2]);
  Object.assign(label,{point,quad,width,height,size:.29,facingThreshold:.22});
   if(!options.namedOnly&&front.height>6)for(const side of [-1,1]){
    const x=front.width*.42+side*.116, y=front.position.y+4.45;
   const point=[front.position.x+nz*x+nx*.4,y,front.position.z-nx*x+nz*.4];
   const quad=[[-1,1],[1,1],[1,-1],[-1,-1]].map(([u,v])=>[point[0]-nx*side*u*.24,y+v*.68,point[2]-nz*side*u*.24]);
    const [ko,ja]=bladeCopy[label.retroFamily];
    bladeLabels.push({id:label.id+'-blade-'+side,buildingId:label.buildingId,ko,ja,point,normal:[nz*side,0,-nx*side],quad,width:.48,height:1.36,vertical:true,originalLettering:true,size:.26,maxDistance:28,facingThreshold:.25,fictional:true,placementEstimated:true});
  }
  }
  root.userData.labels.push(...bladeLabels);
  if(options.fullNambaSigns)attachNambaSignboards(root,data,heightAt,options);
  root.name='public-fictional-frontages';
  return root;
}

const fasciaProfiles=[
 ['enamel','#244348','#e8ce8f','#fff5d8',.44],
 ['lacquer','#6b271e','#f6b75b','#fff1ce',.61],
 ['lightbox','#e7d7a2','#337f73','#272619',.56],
 ['neon','#292744','#f97cbc','#fef0dc',.87],
 ['wood','#493126','#e4ab65','#ffe6bd',.36],
 ['metal','#203b54','#78daed','#f4faff',.69],
];
const campaigns=[
 ['街の映画会','CINEMA NIGHT','#192e58','#ffe2aa','#ef7552','film'],
 ['珈琲時間','COFFEE ROASTERS','#47332e','#fff0d2','#bd8c54','coffee'],
 ['寄席の夕べ','COMEDY EVENING','#7f2031','#fff1cc','#f3ac48','fan'],
 ['季節の菓子','SEASONAL SWEETS','#374c43','#fff4cc','#ed9ea1','sweet'],
 ['路地の古本市','USED BOOK FAIR','#182b35','#f0e6cd','#71c6cb','book'],
 ['焼きたて','STREET KITCHEN','#8f3025','#fff7dd','#ffd374','food'],
 ['道具と暮らし','TOOLS & HOME','#2d4c61','#dceff1','#83dcc6','tools'],
 ['湯あがり','BATHHOUSE & SAUNA','#26365d','#dbe8ff','#a39dee','steam'],
];

function stableIndex(text){
 let value=0;
 for(const c of text)value=(Math.imul(value,31)+c.charCodeAt(0))>>>0;
 return value;
}

export function drawCampaign([title,subtitle,base,paper,accent,subject],aspect=512/240){
 if(typeof document==='undefined')return null;
 const canvas=document.createElement('canvas');canvas.width=Math.round(aspect*240);canvas.height=240;
 const c=canvas.getContext('2d');
 if(!c)return null;
 const path=(points,close=false)=>{
  c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));if(close)c.closePath();
 };
 function circle(x,y,r){c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();}
 c.fillStyle=base;c.fillRect(0,0,canvas.width,240);
 c.fillStyle=accent;c.fillRect(0,0,canvas.width,7);c.fillRect(0,233,canvas.width,7);
 c.translate((canvas.width-512)/2,0);
 const iconOnRight=subject==='fan'||subject==='book'||subject==='steam';
 const textX=iconOnRight?37:212;
 c.save();c.translate(iconOnRight?401:112,117);
 c.globalAlpha=.22;c.fillStyle=accent;circle(0,0,82);c.globalAlpha=1;
 c.strokeStyle=paper;c.fillStyle=paper;c.lineWidth=6;c.lineCap='round';c.lineJoin='round';
 if(subject==='film'){
  c.strokeRect(-55,-39,110,75);path([[-55,-22],[55,-22]]);c.stroke();
  for(let x=-50;x<58;x+=20){path([[x,-40],[x+13,-23]]);c.stroke();}
  path([[-12,-11],[-12,26],[24,7]],true);c.fill();
 }else if(subject==='coffee'){
  c.strokeRect(-43,-4,65,43);c.strokeRect(22,3,18,22);path([[-52,50],[50,50]]);c.stroke();
  for(const x of[-29,-8,13]){c.beginPath();c.moveTo(x,-13);c.bezierCurveTo(x-17,-33,x+13,-37,x,-57);c.stroke();}
 }else if(subject==='fan'){
  c.beginPath();c.moveTo(0,47);c.arc(0,47,100,3.95,5.48);c.closePath();c.stroke();
  for(const x of[-55,-28,0,28,55]){path([[0,47],[x,-35]]);c.stroke();}
 }else if(subject==='sweet'||subject==='food'){
  path([[-50,10],[50,10],[31,42],[-30,42]],true);c.stroke();
  for(const [x,y] of [[-28,-8],[0,-15],[28,-8]])circle(x,y,12);
  c.strokeStyle=accent;path([[-52,52],[49,52]]);c.stroke();
 }else if(subject==='book'){
  path([[0,41],[-54,24],[-54,-45],[0,-29],[55,-45],[55,24],[0,41],[0,-29]]);c.stroke();
  for(const y of[-23,-4,15]){path([[-42,y],[-14,y+7],[0,y+10],[42,y]]);c.stroke();}
 }else if(subject==='tools'){
  path([[-49,21],[20,-47],[40,-32],[30,-19],[19,-23],[-34,36]],true);c.stroke();
  path([[-44,-43],[44,43],[55,31],[-34,-55]],true);c.stroke();
 }else{
  c.beginPath();c.ellipse(0,25,58,22,0,0,Math.PI);c.stroke();
  for(const x of[-30,0,30]){c.beginPath();c.moveTo(x,19);c.bezierCurveTo(x-23,-3,x+17,-28,x,-51);c.stroke();}
 }
 c.restore();
 c.fillStyle=accent;c.fillRect(textX,60,257,3);
 c.fillStyle=paper;c.font=`bold 53px ${iconOnRight?'"Hiragino Mincho ProN","Yu Mincho",serif':'"Hiragino Sans","Yu Gothic",sans-serif'}`;
 c.textBaseline='middle';c.fillText(title,textX,117,262);
 c.font='bold 17px sans-serif';c.fillText(subtitle,textX+1,173,255);
 c.fillStyle=accent;c.fillRect(textX,195,76,4);c.fillRect(textX+82,195,25,4);
 const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
 return texture;
}

// Project the actual wall rings into the proposed sign's local plane.
export function supportingWall(building,center,normal,width,height,wallId){
 if(wallId&&!building.surfaces?.length)return null;
 if(!building.surfaces?.length)return {offset:0,sourceId:null};
 for(const face of building.surfaces){
  if(face.kind!=='WallSurface'||!face.rings?.length||(wallId&&face.sourceId!==wallId))continue;
  const depths=face.rings[0].map(([x,,z])=>(x-center.x)*normal.x+(z-center.z)*normal.z);
  const near=Math.min(...depths),far=Math.max(...depths);
  if(near<-.23||far>.18||far-near>.14)continue;
  const rings=face.rings.map(ring=>ring.map(([x,y,z])=>[(x-center.x)*normal.z-(z-center.z)*normal.x,y-center.y]));
  const a=width/2,b=height/2;
  if(rings.some(ring=>ring.some(([x,y])=>Math.abs(x)<a&&Math.abs(y)<b)))continue;
  const samples=[[-a,-b],[a,-b],[a,b],[-a,b],[0,-b],[0,b],[-a,0],[a,0],[0,0]];
  if(samples.every(([x,y])=>pointInPolygon(x,y,rings[0])&&!rings.slice(1).some(r=>pointInPolygon(x,y,r))))return {offset:far,sourceId:face.sourceId??null};
 }
 return null;
}

function attachNambaSignboards(root,data,heightAt,{storeSigns=[],excludedBuildingIds=[],protectedSignBuildingIds=new Set(),namedOnly=false}){
 const {frontages,labels,free,roadAt}=root.userData;
 const city=new THREE.Group();city.name='namba-city-signboards';city.userData.fictional=true;
 const records=[],buckets=new Map(),byId=new Map(data.buildings.map(b=>[b.gmlId,b]));
 const excluded=new Set(excludedBuildingIds),frontageBuildings=new Set(frontages.map(f=>f.buildingId));
 const known=new Map(),adChoices=new Map(),hiddenLabels=new Set();
 for(const face of storeSigns){
  const id=face.userData.buildingGmlId;if(!id||!face.userData.osmId)continue;
  if(!known.has(id))known.set(id,[]);
  if(face.userData.form==='blade')continue;
  face.geometry.computeBoundingBox();
  const width=face.geometry.boundingBox.max.x-face.geometry.boundingBox.min.x;
  known.get(id).push({position:face.position,nx:Math.sin(face.rotation.y),nz:Math.cos(face.rotation.y),width});
 }
 const box=new THREE.BoxGeometry(1,1,1),plane=new THREE.PlaneGeometry(1,1);
 const cabinet=blenderKitGeometry('signCabinet'),frame=new THREE.MeshStandardMaterial({color:'#232931',roughness:.43,metalness:.52});
 const finishMats=new Map(),faces=fasciaProfiles.map(([,color,accent,,brightness])=>{
  const face=lit(color,.055,brightness),rim=lit(accent,.02,brightness+.32);
  return {face,rim};
 });
 const artwork=new Map(),dummy=new THREE.Object3D();
 function lit(color,day,night){
  const material=new THREE.MeshStandardMaterial({color,emissive:color,emissiveIntensity:day,roughness:.63});
  material.userData.nightDriven=true;finishMats.set(material,{day,night});return material;
 }
 function panelPart(key,geometry,material,center,normal,w,h,d,x=0,y=0,z=0){
  const bucket=buckets.get(key)??{geometry,material,matrices:[]};buckets.set(key,bucket);
  dummy.position.set(center.x+normal.z*x+normal.x*z,center.y+y,center.z-normal.x*x+normal.z*z);
  dummy.rotation.y=Math.atan2(normal.x,normal.z);dummy.scale.set(w,h,d);dummy.updateMatrix();
  bucket.matrices.push(dummy.matrix.clone());
 }
 function remember(kind,id,center,normal,width,height,extra){
  records.push({kind,buildingId:id,point:center.toArray(),normal:normal.toArray(),width,height,fictional:true,...extra});
 }
 for(const [i,f] of frontages.entries()){
  const label=labels[i],normal=f.normal;
  const seed=stableIndex(`${f.buildingId}:${f.sourceEdge}:${f.segment}`);
  const variant=(seed+label.retroFamily*2)%faces.length;
  const [style,,,color]=fasciaProfiles[variant],{face,rim}=faces[variant];
  const center=new THREE.Vector3(...label.point);
  const hasReal=(known.get(f.buildingId)??[]).some(sign=>{
   const dx=sign.position.x-center.x,dz=sign.position.z-center.z;
   return normal.x*sign.nx+normal.z*sign.nz>.92&&Math.abs(dx*normal.x+dz*normal.z)<.59&&
    Math.abs(sign.position.y-center.y)<.49&&Math.abs(dx*normal.z-dz*normal.x)<(sign.width+label.width)*.46;
  });
  if(hasReal){
   label.coveredByStoreSign=true;hiddenLabels.add(label.id);
   }else if(!namedOnly&&!protectedSignBuildingIds.has(f.buildingId)){
   const width=label.width,height=label.height+(f.compact?.055:.13);
   if(style==='neon'||style==='lightbox'){
    panelPart('namba-fascia-case',cabinet,frame,center,normal,width+.075,height+.027,.10,0,0,-.049);
   }else panelPart('namba-fascia-case-flat',box,frame,center,normal,width+.075,height+.027,.10,0,0,-.049);
   panelPart('namba-fascia-'+style,box,face,center,normal,width,height,.022,0,0,.004);
   const railWidth=width*(style==='wood'?.68:.95);
   for(const side of[-1,1])panelPart('namba-fascia-trim-'+style,box,rim,center,normal,railWidth,.022,.028,0,side*(height*.5-.023),.018);
   if(!f.compact)for(const side of[-1,1])panelPart('namba-fascia-trim-'+style,box,rim,center,normal,.037,height*.42,.028,side*width*.463,0,.019);
   const shift=.033;
   label.point=center.clone().addScaledVector(normal,shift).toArray();
   label.quad=label.quad.map(([x,y,z])=>[x+normal.x*shift,y,z+normal.z*shift]);
   label.color=color;label.serif=style==='wood'||style==='lacquer';label.textureLettering=true;
   remember('fascia',f.buildingId,center,normal,width,height,{style});
  }
  if(f.height<8||f.width<4.2||f.alley||(f.roadDistance===null&&f.roadSource!=='waterfront'))continue;
  if(known.has(f.buildingId)||protectedSignBuildingIds.has(f.buildingId))continue;
  const width=Math.min(6.0,f.width*.77),height=Math.min(2.45,width*.43);
  const adCenter=f.position.clone().setY(f.position.y+6.72+height*.24);
  if(adCenter.y+height/2>f.position.y+f.height-.2)continue;
  const support=supportingWall(byId.get(f.buildingId),adCenter,normal,width,height);
  if(!support)continue;
  const weight=f.width-(f.roadDistance??.8)*.21;
  if(weight>(adChoices.get(f.buildingId)?.weight??0))adChoices.set(f.buildingId,{f,width,height,adCenter,support,weight,seed});
 }
 for(const label of labels){
  const marker=label.id.lastIndexOf('-blade-');
  if(marker<=0)continue;
  if(hiddenLabels.has(label.id.slice(0,marker)))label.coveredByStoreSign=true;
  else if(!protectedSignBuildingIds.has(label.buildingId)){
   label.textureLettering=true;label.color='#202b37';
  }
 }
 const adsPerCell=new Map();
 for(const [id,{f,width,height,adCenter,support,seed}] of [...adChoices].sort((a,b)=>b[1].weight-a[1].weight)){
  const cell=`${Math.floor(adCenter.x/100)},${Math.floor(adCenter.z/100)}`;
  const count=adsPerCell.get(cell)??0;if(count>=11)continue;adsPerCell.set(cell,count+1);
  const variant=(seed+Math.floor(adCenter.x/50)+111)%campaigns.length;
  if(!artwork.has(variant)){
   const art=drawCampaign(campaigns[variant]);
   const mat=lit(art?'#ffffff':campaigns[variant][2],.15,.84+(variant%3)*.23);
   if(art){mat.map=art;mat.emissiveMap=art;}
   artwork.set(variant,mat);
  }
  const normal=f.normal,z=support.offset;
  panelPart('namba-billboard-case',cabinet,frame,adCenter,normal,width,height,.26,0,0,z+.14);
  panelPart('namba-billboard-art-'+variant,plane,artwork.get(variant),adCenter,normal,width-.13,height-.10,1,0,0,z+.278);
  for(const x of[-width*.32,0,width*.32]){
   panelPart('namba-billboard-bracket',box,frame,adCenter,normal,.085,.11,.24,x,-height*.49,z+.10);
   const style=fasciaProfiles[variant%faces.length][0];
   panelPart('namba-fascia-trim-'+style,box,faces[variant%faces.length].rim,adCenter,normal,.19,.038,.12,x,-height*.47,z+.31);
  }
  remember('billboard',id,adCenter.clone().addScaledVector(normal,z+.278),normal,width,height,{surfaceId:support.sourceId,artwork:campaigns[variant][0]});
 }
 for(const b of data.buildings){
  if(excluded.has(b.gmlId)||protectedSignBuildingIds.has(b.gmlId)||frontageBuildings.has(b.gmlId)||known.has(b.gmlId))continue;
  if(!Number.isFinite(b.height?.meters)||b.height.meters<1.9)continue;
  let best=null;
  for(let i=1;i<b.points.length;i++){
   const [ax,az]=b.points[i-1],[bx,bz]=b.points[i],length=Math.hypot(bx-ax,bz-az);
   if(length<1.12)continue;
   const normal=new THREE.Vector3((bz-az)/length,0,(ax-bx)/length);
   if(pointInPolygon((ax+bx)/2+normal.x*.10,(az+bz)/2+normal.z*.10,b.points))normal.negate();
   for(const t of[.5,.22,.78]){
    const x=ax+(bx-ax)*t,z=az+(bz-az)*t,y=heightAt(x,z);
    if(!Number.isFinite(y)||b.baseY+b.height.meters-y<1.75)continue;
    const width=Math.min(1.34,length*.32),height=.30;
    if(![.12,.34,.95].every(d=>[-width/2,0,width/2].every(u=>free(x+normal.x*d+normal.z*u,z+normal.z*d-normal.x*u))))continue;
    let roadDistance=Infinity;
    for(const d of[.4,1,2,3.5,5.5,7]){
     const px=x+normal.x*d,pz=z+normal.z*d;
     if(!free(px,pz))break;
     if(roadAt(px,pz)){roadDistance=d;break;}
    }
    const weight=Math.min(length,12)+(Number.isFinite(roadDistance)?22-roadDistance:0);
    if(weight<=(best?.weight??0))continue;
    const center=new THREE.Vector3(x,y+1.48,z),support=supportingWall(b,center,normal,width,height);
    if(support)best={center,normal,width,height,support,weight};
   }
  }
  if(!best)continue;
  const {center,normal,width,height,support}=best;
  const z=support.offset+.08,{face,rim}=faces[1];
  panelPart('namba-plaque-case',cabinet,frame,center,normal,width+.07,height+.05,.11,0,0,z-.025);
  panelPart('namba-plaque-face',box,face,center,normal,width,height,.020,0,0,z+.033);
  for(const x of[-width*.43,width*.43])panelPart('namba-plaque-fasteners',box,rim,center,normal,.038,.038,.027,x,0,z+.057);
  const point=center.clone().addScaledVector(normal,z+.058);
  const quad=[[-1,1],[1,1],[1,-1],[-1,-1]].map(([x,y])=>[
   point.x+normal.z*x*width*.38,point.y+y*height*.43,point.z-normal.x*x*width*.38
  ]);
  labels.push({id:'namba-plaque-'+b.gmlId,buildingId:b.gmlId,ko:'입구',ja:'入口',originalLettering:true,
   point:point.toArray(),normal:normal.toArray(),quad,width:width*.76,height:height*.86,size:.16,
   color:'#fff2d5',facingThreshold:.18,maxDistance:24,fictional:true,placementEstimated:true,textureLettering:true});
  remember('plaque',b.gmlId,point,normal,width,height,{surfaceId:support.sourceId});
 }
 for(const [name,{geometry,material,matrices}] of buckets){
  const mesh=new THREE.InstancedMesh(geometry,material,matrices.length);
  mesh.name=name;mesh.receiveShadow=true;mesh.userData.fictional=true;
  matrices.forEach((matrix,i)=>mesh.setMatrixAt(i,matrix));mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();
  city.add(mesh);
 }
 city.userData.records=records;
 const setNight=root.userData.setNight;
 root.userData.setNight=night=>{
  setNight(night);
  for(const [material,levels] of finishMats)material.emissiveIntensity=night?levels.night:levels.day;
 };
 root.add(city);
}

export function mountNambaSignLettering(root,streetLabels=root.userData.labels){
 const labels=streetLabels.filter(l=>l.textureLettering&&!l.coveredByStoreSign&&l.ja?.trim());
 if(!labels.length)return;
 const glyphs=[...new Set(labels.flatMap(l=>[...l.ja].filter(c=>c.trim())))];
 const tile=48,columns=16,rows=Math.ceil(glyphs.length/columns);
 const coords=new Map(glyphs.map((g,i)=>[g,[i%columns,Math.floor(i/columns)]]));
 let map=null;
 if(typeof document!=='undefined'){
  const canvas=document.createElement('canvas');canvas.width=columns*tile;canvas.height=rows*tile;
  const context=canvas.getContext('2d');if(!context)return;
  context.fillStyle='white';context.textAlign='center';context.textBaseline='middle';
  context.font='600 40px "Hiragino Sans", "Yu Gothic", sans-serif';
  for(const [g,[x,y]] of coords)context.fillText(g,(x+.5)*tile,(y+.52)*tile,tile-4);
  map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;
 }
 const pos=[],uv=[],colors=[],index=[],color=new THREE.Color();
 for(const label of labels){
  const letters=[...label.ja],length=letters.length,[x,y,z]=label.point,[nx,,nz]=label.normal;
  const advance=label.vertical?Math.min(label.height*.90/length,label.width*.76):
   Math.min(label.width*.91/length,label.size*1.25);
  const width=label.vertical?Math.min(label.width*.92,advance*1.14):advance*1.04;
  const height=label.vertical?advance:Math.min(label.height*.99,label.size*1.42);
  color.set(label.color);
  for(const [i,c] of letters.entries()){
   const cell=coords.get(c);if(!cell)continue;
   const offset=(i-(length-1)/2)*advance,ox=label.vertical?0:offset,oy=label.vertical?-offset:0;
   const start=pos.length/3;
   for(const [h,v] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
    const dx=ox+h*width/2,dy=oy+v*height/2;
    pos.push(x+nz*dx+nx*.008,y+dy,z-nx*dx+nz*.008);
    uv.push((cell[0]+.5+h*.475)/columns,1-(cell[1]+.5-v*.475)/rows);
    colors.push(color.r,color.g,color.b);
   }
   index.push(start,start+1,start+2,start,start+2,start+3);
  }
  label.renderedWithAtlas=true;
 }
 const geometry=new THREE.BufferGeometry();
 geometry.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
 geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
 geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
 geometry.setIndex(index);geometry.computeBoundingSphere();
 const material=new THREE.MeshBasicMaterial({map,vertexColors:true,alphaTest:.42});
 material.userData.nightDriven=true;
 const lettering=new THREE.Mesh(geometry,material);lettering.name='namba-sign-lettering';
 lettering.raycast=()=>{};
 root.add(lettering);
}
