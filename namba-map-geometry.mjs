const DEG=Math.PI/180;
export const ORIGIN={lat:34.669067,lon:135.5013};
export function project(point,origin=ORIGIN){
 if(!Number.isFinite(point.lat)||!Number.isFinite(point.lon))throw new Error('지도 좌표가 유효하지 않아');
 return [(point.lon-origin.lon)*111320*Math.cos(origin.lat*DEG),(origin.lat-point.lat)*110940];
}
export function buildingHeight(tags){
 const explicit=parseFloat(tags.height);
 if(Number.isFinite(explicit)&&explicit>0)return {meters:Math.min(explicit,200),source:tags['source:height']||'OSM height',estimated:false};
 const levels=parseFloat(tags['building:levels']);
 if(Number.isFinite(levels)&&levels>0)return {meters:Math.round(levels*33)/10,source:'OSM building:levels × 3.3m',estimated:true};
 return {meters:tags.building==='apartments'?19.8:13.2,source:'미기록 높이의 시각화 추정',estimated:true};
}
export function clipPolygon(points,bounds){
 let out=points.slice();
 if(out.length&&out[0][0]===out.at(-1)[0]&&out[0][1]===out.at(-1)[1])out.pop();
 for(const [axis,value,sign] of [[0,bounds[0],1],[0,bounds[2],-1],[1,bounds[1],1],[1,bounds[3],-1]]){
  const input=out;out=[];if(!input.length)break;
  for(let i=0;i<input.length;i++){
   const a=input[(i+input.length-1)%input.length],b=input[i];
   const ai=(a[axis]-value)*sign>=0,bi=(b[axis]-value)*sign>=0;
   if(ai!==bi){const t=(value-a[axis])/(b[axis]-a[axis]);out.push([a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])]);}
   if(bi)out.push(b);
  }
 }
 if(out.length)out.push(out[0].slice());return out;
}
function midpoint(element){
 const g=element.geometry;
 return element.lat!==undefined?{lat:element.lat,lon:element.lon}:{lat:(Math.min(...g.map(p=>p.lat))+Math.max(...g.map(p=>p.lat)))/2,lon:(Math.min(...g.map(p=>p.lon))+Math.max(...g.map(p=>p.lon)))/2};
}
export function makeMapData(source){
 const elements=source.elements;
 const bounds=[-380,-240,540,230];
 const inside=p=>p[0]>=bounds[0]&&p[0]<=bounds[2]&&p[1]>=bounds[1]&&p[1]<=bounds[3];
 const features=elements.filter(e=>e.geometry?.length>1).map(e=>({element:e,center:project(midpoint(e))}));
 const buildings=features.filter(f=>f.element.tags?.building&&inside(f.center)).map(({element:e,center})=>({osmId:e.id,name:e.tags.name||'',points:e.geometry.map(p=>project(p)),center,height:buildingHeight(e.tags),levels:parseFloat(e.tags['building:levels'])||null,tags:e.tags}));
 const roads=features.filter(f=>f.element.tags?.highway&&f.element.geometry.some(p=>inside(project(p)))).map(({element:e})=>({osmId:e.id,name:e.tags.name||'',type:e.tags.highway,bridge:e.tags.bridge==='yes',width:parseFloat(e.tags.width)||({primary:18,secondary:12,tertiary:9,residential:5,unclassified:5,pedestrian:7,footway:2.5,steps:2,service:3}[e.tags.highway]||3),points:e.geometry.map(p=>project(p)),tags:e.tags}));
 const bridges=features.filter(f=>f.element.tags?.man_made==='bridge'&&inside(f.center)).map(({element:e})=>({osmId:e.id,name:e.tags.name||'',points:e.geometry.map(p=>project(p))}));
 const river=elements.find(e=>e.id===154400835&&e.type==='way');
 if(!river)throw new Error('실제 도톤보리 수면 윤곽이 없어');
 const water={osmId:river.id,points:clipPolygon(river.geometry.map(p=>project(p)),[bounds[0]-80,bounds[1]-80,bounds[2]+80,bounds[3]+80])};
 const landmarkIds={glico:3507545614,donki:161880871,kinryu:222964062,ebisu:267341529};
 const landmarks=Object.fromEntries(Object.entries(landmarkIds).map(([key,id])=>{
  const e=elements.find(e=>e.id===id);if(!e)throw new Error('랜드마크 원본 누락: '+key);
  const ll=midpoint(e);
  return [key,{osmId:e.id,osmType:e.type,name:e.tags.name,...ll,position:project(ll),source:`https://www.openstreetmap.org/${e.type}/${e.id}`}];
 }));
 return {origin:ORIGIN,bounds,buildings,roads,bridges,water,landmarks,metadata:{attribution:'© OpenStreetMap contributors',license:'ODbL 1.0',source:'https://www.openstreetmap.org/copyright',sourceBuildingCount:elements.filter(e=>e.tags?.building).length,buildingCount:buildings.length,measuredHeightCount:buildings.filter(b=>!b.height.estimated).length,estimatedHeightCount:buildings.filter(b=>b.height.estimated).length,heightNotice:'OSM에 기록된 높이를 우선 사용하고 미기록 높이·각 점포 외관/재질·건물 세부는 게임용으로 재구성했어.'}};
}
