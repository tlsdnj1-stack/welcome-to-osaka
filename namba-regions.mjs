export const REGIONS=Object.freeze({
 namba:{ko:'난바',ja:'難波',path:'assets/namba-map/map-data.json'},
 umeda:{ko:'우메다',ja:'梅田',path:'assets/namba-map/districts/umeda/map-data.json'},
 misenjima:{ko:'미테지마',ja:'御幣島',path:'assets/namba-map/districts/misenjima/map-data.json'},
});
function checkedRegion(id){if(!Object.hasOwn(REGIONS,id))throw new Error('지원하지 않는 지역입니다: '+id);return REGIONS[id];}
export function regionFromSearch(search){const id=new URLSearchParams(search).get('region')||'namba';checkedRegion(id);return id;}
export async function loadRegionData(region,read){return read(checkedRegion(region).path);}
export function regionUrl(region,href){checkedRegion(region);const url=new URL(href);url.searchParams.set('region',region);return url.href;}
export function mountRegionSelector(active){
 checkedRegion(active);const nav=document.createElement('nav');nav.id='regionSelector';
 const label=document.createElement('span');nav.append(label);
 for(const [id,region] of Object.entries(REGIONS)){const a=document.createElement('a');a.href=regionUrl(id,location.href);a.dataset.region=id;if(id===active)a.setAttribute('aria-current','page');nav.append(a);}
 const update=()=>{const ja=document.documentElement.lang==='ja';label.textContent=ja?'地区':'지역';nav.setAttribute('aria-label',ja?'独立した地区の選択':'독립 지역 선택');for(const a of nav.querySelectorAll('a'))a.textContent=REGIONS[a.dataset.region][ja?'ja':'ko'];};
 update();new MutationObserver(update).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});document.body.append(nav);
}
