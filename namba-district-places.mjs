import {project} from './namba-map-geometry.mjs';
import {pointInPolygon,edgeDistance} from './namba-explorer.mjs';
// 구역의 실제 대표 위치를 지도 이동에만 연결해. 역 외관 재현 승인으로 쓰지 않아.
export function createDistrictPlaces(districts,heightAt,tiles=[]){
 const places=[];
 for(const district of districts){
  const landmark=district.landmarks?.districtTarget,id=district.districtId,tile=tiles.find(t=>t.id===id);
  if(tile?.destinations?.length){
   for(const destination of tile.destinations){
    const c=destination.arrivalCandidate??destination,anchor=c.anchor,offset=tile.offset??[0,0],p=c.placedPosition,s=c.sourcePosition;
    if(!id||!c.id||!c.ko||!c.ja||!anchor?.source||!Number.isFinite(anchor.lat)||!Number.isFinite(anchor.lon)||!c.onOfficialRoad||!c.outsideSourceBuildings||![p,s,offset].every(v=>Array.isArray(v)&&v.length===2&&v.every(Number.isFinite)))continue;
    if(p.some((v,i)=>Math.abs(v-s[i]-offset[i])>1e-6))continue;
    const road=district.roadAreas?.find(r=>r.surfaceId===c.roadSurfaceId),rings=road?.rings?.map(r=>r.map(v=>[v[0],v[2]]));
    if(!rings?.length||!(pointInPolygon(...p,rings[0])||edgeDistance(...p,rings[0])<1e-6)||rings.slice(1).some(r=>pointInPolygon(...p,r)||edgeDistance(...p,r)<1e-6))continue;
    const floor=heightAt(...p);if(!Number.isFinite(floor))continue;
    const sourceTarget=project(anchor,district.origin);let x=sourceTarget[0]+offset[0],z=sourceTarget[1]+offset[1],distance=Math.hypot(p[0]-x,p[1]-z);
    if(distance>100)continue;
    // 제방 기준점과 도착점이 겹치면 그 지점에서 북쪽을 보게 해.
    if(distance<.5){x=p[0];z=p[1]-3;distance=3;}
    const targetFloor=heightAt(x,z),y=Number.isFinite(targetFloor)?targetFloor:floor;
    places.push({id:'district-'+id+'-'+c.id,ko:c.ko,ja:c.ja,districtId:id,point:[x,y+6,z],target:[x,y+1.8,z],arrival:[...p],normal:[(p[0]-x)/distance,0,(p[1]-z)/distance],source:anchor.source,osmId:anchor.osmId??null,implementation:'map-reference',currentAppearanceVerified:false});
   }
   continue;
  }
  if(!id||!landmark?.id||!landmark.ko||!landmark.ja||!landmark.source||!Array.isArray(landmark.position)||landmark.position.length!==2||!landmark.position.every(Number.isFinite))continue;
  const [x,z]=landmark.position;let nearest=null;
  for(const road of district.roads??[]){
   const points=road.points??[];
   for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i];if(a.length!==2||b.length!==2||![...a,...b].every(Number.isFinite))continue;
    const dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);if(length<.5)continue;
    let t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(length*length)));
    let px=a[0]+t*dx,pz=a[1]+t*dz;
    if(Math.hypot(px-x,pz-z)<.5){t=t+3/length<=1?t+3/length:Math.max(0,t-3/length);px=a[0]+t*dx;pz=a[1]+t*dz;}
    const distance=Math.hypot(px-x,pz-z),floor=heightAt(px,pz);
    // 근처 도로 누락을 100m 밖의 엉뚱한 도착점으로 감추지 않아.
    if(distance<.5||distance>100||!Number.isFinite(floor))continue;
    if(!nearest||distance<nearest.distance)nearest={px,pz,distance,floor};
   }
  }
  if(!nearest)continue;
  const {px,pz,distance,floor}=nearest;
  const targetFloor=heightAt(x,z),y=Number.isFinite(targetFloor)?targetFloor:floor;
  places.push({id:'district-'+id+'-'+landmark.id,ko:landmark.ko,ja:landmark.ja,districtId:id,point:[x,y+6,z],target:[x,y+1.8,z],arrival:[px,pz],normal:[(px-x)/distance,0,(pz-z)/distance],source:landmark.source,osmId:landmark.osmId??null,implementation:'map-reference',currentAppearanceVerified:false});
 }
 return places;
}
