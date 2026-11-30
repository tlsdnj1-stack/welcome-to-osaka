// namba-district-facades.mjs — 전 건물 외벽 스킨: 실사 사진/파생 시트 아틀라스를 접면에 병합 마운트.
// 아틀라스 페이지당 메시 1개로 합쳐 드로콜·텍스처 바인드를 페이지 수(≈24)로 고정한다.
import * as THREE from './assets/vendor/three/build/three.module.js';

export function createDistrictFacades(){const g=new THREE.Group();g.name='district-facades-decals';g.userData.update=(time,night)=>{for(const m of g.children)m.material.emissiveIntensity=night?.34:.12;};return g;}

const GRID=4,CELL_UV=1/GRID,INSET=1/1280;

// cells: facade-cells.json plan. buildingId→실사 셀, 'sheet:K'는 실사 파생 시트 셀.
// 사진 셀은 전체 스트레치(1쿼드), 파생 시트 셀은 3m 층고로 세로 분할 타일링.
export async function attachFacadeSkins(group,cells,mapData,excludedIds,loader,onPage){
 const excluded=new Set(excludedIds??[]);
 // 근접 검색 결과와 파생 시트는 건물 식별 증거가 아니므로 기본 배치하지 않는다.
 const cellOf=new Map();for(const c of cells)if(!c.derived&&c.identityReviewStatus==='verified'&&c.runtimeApproved===true)cellOf.set(c.buildingId,c);
 const byBuilding=new Map();
 for(const f of mapData.frontages??[]){if(!byBuilding.has(f.buildingId)||f.width>(byBuilding.get(f.buildingId).width??0))byBuilding.set(f.buildingId,f);}
 const buckets=new Map();let mounted=0;
 for(const b of mapData.buildings){
  const id=b.gmlId;if(excluded.has(id))continue;
  const f=byBuilding.get(id);if(!f||!(f.width>1))continue;
  const cell=cellOf.get(id);
  if(!cell)continue;
  const visibleTop=Math.max(3,(b.height?.meters??8)-(b.baseY??0));
  const planeH=Math.min(visibleTop,Math.max(3,Math.round(f.width*0.9)));
  const rows=cell.derived?Math.max(1,Math.round(planeH/3)):1;
  const nx=f.normal.x,nz=f.normal.z,rx=nz,rz=-nx,hw=f.width/2;
  const bx=f.position.x+nx*.075,by=f.position.y,bz=f.position.z+nz*.075;
  const c=cell.slot%GRID,r=Math.floor(cell.slot/GRID);
  const u0=c*CELL_UV+INSET,u1=(c+1)*CELL_UV-INSET,vTop=1-r*CELL_UV-INSET,vBot=1-(r+1)*CELL_UV+INSET;
  const buf=buckets.get(cell.sheet)??{pos:[],nor:[],uv:[],idx:[]};
  const segH=planeH/rows;
  for(let q=0;q<rows;q++){
   const y0=by+q*segH,y1=y0+segH,v0=vBot+(vTop-vBot)*(q/rows),v1=vBot+(vTop-vBot)*((q+1)/rows);
   const vp=buf.pos.length/3;
   buf.pos.push(bx-rx*hw,y0,bz-rz*hw, bx+rx*hw,y0,bz+rz*hw, bx+rx*hw,y1,bz+rz*hw, bx-rx*hw,y1,bz-rz*hw);
   for(let k=0;k<4;k++)buf.nor.push(nx,0,nz);
   buf.uv.push(u0,v0, u1,v0, u1,v1, u0,v1);
   buf.idx.push(vp,vp+1,vp+2, vp,vp+2,vp+3);
  }
  buckets.set(cell.sheet,buf);mounted++;
 }
 for(const [sheet,buf] of [...buckets.entries()].sort((a,b)=>a[0]-b[0])){
  const tex=await loader.loadAsync(`assets/namba-map/facade-atlas/facade_sheet_${String(sheet).padStart(2,'0')}.jpg`);
  tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=4;
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(buf.pos,3));
  g.setAttribute('normal',new THREE.Float32BufferAttribute(buf.nor,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(buf.uv,2));
  g.setIndex(buf.idx);
  const mesh=new THREE.Mesh(g,new THREE.MeshStandardMaterial({color:'#ffffff',map:tex,roughness:.66,metalness:.01,emissive:'#fff6e6',emissiveIntensity:.12,side:THREE.DoubleSide}));
  mesh.name='facade-atlas-'+String(sheet).padStart(2,'0');mesh.userData.entry={derived:'atlas'};mesh.raycast=()=>{};
  group.add(mesh);
  onPage?.(sheet,buckets.size,mounted);
 }
 group.userData.count=mounted;
 return mounted;
}
