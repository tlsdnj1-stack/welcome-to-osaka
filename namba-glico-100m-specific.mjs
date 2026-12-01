import * as THREE from './assets/vendor/three/build/three.module.js';
import {facadeAnchor} from './namba-storefronts.mjs';
import {surfaceGeometry} from './namba-map-surfaces.mjs';
import {batchAvatarParts} from './namba-avatar-batching.mjs';
import {createWallSkin} from './namba-wall-skins.mjs';
import {createNarumiyaCandidate} from './namba-glico-narumiya-candidate.mjs';
import {createKitaebisu} from './namba-glico-kitaebisu.mjs';
import {photoBuildingFronts,addNippoSilky,addPantheon,addCrossHotelMidosuji,addMakotoyaDetails} from './namba-photo-building-fronts.mjs';
import {hipRoof as hipMesh,knee as kneeMesh,heart as heartMesh,sanrioFascia,bladeCase,shochikuStonePanel,fukuhoDisplayLouver,royalFascia,makotoyaTileHood} from './assets/namba-map/blender-street-details.mjs';

function detailGeometry([positions,indices]){
 const geometry=new THREE.BufferGeometry();
 geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
 geometry.setIndex(indices);
 geometry.computeVertexNormals();
 return geometry;
}

export const glicoAdArt=Object.freeze({barley:'assets/namba-art/glico100/barley-drink.jpg',spa:'assets/namba-art/glico100/spa-products.jpg'});
export async function loadGlicoAdArt(loader){
 const load=async(key,path)=>{const t=await loader.loadAsync(path);t.colorSpace=THREE.SRGBColorSpace;t.name='g100-generated-ad:'+key;t.anisotropy=4;return[key,t];};
 const [asahi,...pair]=await Promise.allSettled([load('asahi','assets/namba-art/glico100/asahi-corner-study.png'),...Object.entries(glicoAdArt).map(([key,path])=>load(key,path))]);
 if(pair.some(r=>r.status==='rejected'))for(const r of pair)if(r.status==='fulfilled')r.value[1].dispose();
 return Object.fromEntries([...(asahi.status==='fulfilled'?[asahi.value]:[]),...(pair.every(r=>r.status==='fulfilled')?pair.map(r=>r.value):[])]);
}

export function sourceFrontApertures(record,ground,depth=.025){
 const f=record.front;return(record.frontOpenings??[]).map(([x0,y0,x1,y1])=>[[x0,y0],[x1,y0],[x1,y1],[x0,y1]].map(([x,y])=>[f.x+f.nz*x+f.nx*depth,ground+y,f.z-f.nx*x+f.nz*depth]));
}

export function sourceFrontSurfaceGeometry(record,surface,heightAt){
 const holes=record?.frontSurfaceIds?.includes(surface.sourceId)?sourceFrontApertures(record,heightAt(record.front.x,record.front.z),0):[];
 return surfaceGeometry([...surface.rings,...holes]);
}

 export const sourceFronts=Object.freeze([
   ...photoBuildingFronts,
   {id:'fukuho-shinsaibashi',buildingId:'bldg_f4a6d0d9-b534-4a85-80de-191704d229e6',fullEnvelope:true,currentAppearanceVerified:false,front:{x:-66.2425,z:-113.168,nx:-.9999944,nz:-.003333,len:18.832},observedWalls:{west:'poly-0358c478-da1c-4db1-89b6-832499b6270a',south:'poly-7bc16769-06c9-49f4-8a89-3d6a74cecd1a'},address:'大阪市中央区心斎橋筋2-6-9',source:'https://www.audemarspiguet.com/en/stores/osaka',cornerSource:'https://watch-yoshida.co.jp/img/apboutique/photo07.jpg',upperSource:'https://bb-building.net/tatemono/osaka/1598.html',captureDate:null,notice:'오데마 피게와 YOSHIDA의 사진에서 서·남 1층과 모서리 시계를, 건물 사진에서 위쪽 창띠를 참고했다. 북·동쪽 마감, 층 높이, 전시 내용은 추정이다.'},
   {id:'mittsu-royal',buildingId:'bldg_2d282dbe-8bae-49d3-ba31-99848b78592b',fullEnvelope:true,currentAppearanceVerified:false,front:{x:-32.83735,z:-147.72135,nx:-.0217252,nz:.999764,len:18.7381},observedWall:'poly-cd160427-3ca4-40ff-9254-4c27af8a9330',address:'大阪市中央区心斎橋筋2-7-11',source:'https://www.nippo-bldg.jp/building/detail/1068/',captureDate:null,notice:'건물주 사진의 남쪽 석재 띠, 기울어진 띠장, 양면 돌출 간판과 공용 입구를 참고했다. 광고 그림·입점 구성·가려진 벽면은 창작 보완이다.'},
   {id:'mittsu-makotoya',buildingId:'bldg_22258c4c-6837-4207-84dd-bff12f4526e4',fullEnvelope:true,currentAppearanceVerified:false,front:{x:-48.92965,z:-140.8407,nx:.01398166,nz:-.99990225,len:5.96528},observedWall:'poly-fa5031eb-3369-4308-bcdd-97734f366190',address:'大阪市中央区心斎橋筋2-6-16',source:'https://www.makotofood.co.jp/location/#104',captureDate:null,comparisonSource:'https://www.google.com/maps/@34.6703721,135.5006511,5a,76y,92h,102t/data=!3m7!1e1!3m5!1sfmFLbtnJ7Z1sQp4BflutjQ!2e0',comparisonMonth:'2024-06',notice:'공식 점포 사진의 북쪽 목재 글판·벽부 간판·유리문·작은 차양과 2024년 거리 자료에 보이는 검은 상부 간판을 참고했다. 자료 시점이 다르며 상층·옆면 및 현재 상태는 미확인이다.'},
   {id:'nissou-souemoncho',fullEnvelope:false,currentAppearanceVerified:false,buildingId:'bldg_52193e01-cf9a-489d-9baf-06917e3b056c',front:{x:-49.9542,z:-35.23075,nx:-.0049606,nz:-.9999877,len:6.67328},replacedSurfaceIds:['poly-747f5509-bcc1-43bf-a08c-50752d892368'],replacedThroughY:8.625,source:'https://commons.wikimedia.org/wiki/File:Souemoncho-dori_2026.jpg',captureDate:'2026-09-20',notice:'소에몬초 북쪽 벽 저층과 돌출 간판의 사진에서 판독한 글자와 구조만 적용. 치수·상층·광고의 현재 상태·사진에서 가린 구간은 미확인.'},
   {id:'nissou-river',fullEnvelope:false,currentAppearanceVerified:false,buildingId:'bldg_52193e01-cf9a-489d-9baf-06917e3b056c',
    front:{x:-49.6522,z:-14.38545,nx:.0049503,nz:.9999877,len:6.76728},
    replacedSurfaceIds:['poly-144089a6-e5c1-436b-8d31-9dd8ef71b793'],replacedThroughY:12.30,
    referenceRing:[[-46.2686,-2.4529,-14.4022],[-46.2686,16.8541,-14.4022],[-53.0358,16.8541,-14.3687],[-53.0358,-2.4529,-14.3687],[-46.2686,-2.4529,-14.4022]],
    captureDate:'2026-02-01',source:'https://commons.wikimedia.org/wiki/File:%E9%81%93%E9%A0%93%E5%A0%80_2026_02_01_(55080970355).jpg',
    notice:'강변 남벽의 세 단 창·롱딘 두 간판·아래 홍콩반점 글자를 참고 조형했다. 부품 치수, 창 안쪽, 현재 점포는 미확인이다.'},
  {id:'sanrio-namba',fullEnvelope:true,fullEnvelopeVerified:false,currentAppearanceVerified:false,buildingId:'bldg_53667908-2a62-43e5-8c6b-e526e6abf83a',front:{x:.03085,z:164.3615,nx:.9986333455,nz:-.052262455,len:7.915817879},frontSurfaceIds:['poly-22c70acd-e1bf-49e1-80ae-3472b4c9734c'],frontOpenings:[[-3.31,.025,3.31,3.02]],lowerStoreysReferenced:[1,2],lampClearance:5.7,replacedOsmSignId:'node/2326885936',source:'https://ebisubashisuji.or.jp/shops/sanrio_gift_gate/',operatorSource:'https://stores.sanrio.co.jp/8278100',address:'大阪市中央区難波1-8-3',notice:'본사·상점회 주소, OSM 점과 공식 동벽을 대조했다. 사진에 보이는 두 층의 열린 입구·가로줄 간판·여섯 창호를 재현했다. 임대 폭/깊이·촬영일·측후면·캐릭터 광고 미확인.'},
 {id:'popmart-namba',fullEnvelope:true,fullEnvelopeVerified:false,currentAppearanceVerified:false,buildingId:'bldg_8d0439b0-eade-43ad-9f25-0131fbaccf15',front:{x:-5.161,z:96.036,nx:.711,nz:.703,len:4.594},source:'https://ebisubashisuji.or.jp/shops/popmart/',address:'大阪市中央区道頓堀1-9-5',observedWalls:{east:'poly-01105011-f50b-4328-be01-3d381a88739c',corner:'poly-c9c7728a-1db1-49b4-9eea-3715f65dc1f7',south:'poly-746647c9-fcea-4c8d-a13f-0aa2d44eb60b'},notice:'상점회 사진에 나온 저층 두 높이 구간만 참고했다. 사진 촬영일·건물 전층·임대 경계·측후면 미확인. 원본 사진과 광고·캐릭터 도안은 배포하지 않는다.'},
 {id:'asahi-kani-corner',fullEnvelope:false,currentAppearanceVerified:false,buildingId:'bldg_bc4a46b3-c8b8-4921-b928-b880430f9d0a',front:{x:19.4271,z:17.9175,nx:-.026250238160575933,nz:-.9996554031247532,len:11.740845858795694},replacedSurfaceIds:['poly-42136857-4be7-4b87-b4f7-9f1b0e195bd4','poly-f31e324b-5436-4b4b-b9e4-bbdd78ee47b5','poly-1e64ca5f-1629-4b58-921d-06c6343aff93','poly-583600e4-0046-4c46-a134-e3746ab2ddd5'],source:'https://www.osaka-claude.co.jp/works/アサヒスーパードライ-道頓堀かに道楽ビル/',address:'大阪市中央区道頓堀1-6-18',photo:'assets/references/osaka-photo-survey/night-arcades/images/21-asahi-2019-renewal.jpg',notice:'카니도라쿠 본점의 공식 GML 북·서면에 대응하는 별도 아사히 코너 광고입니다. 2019년 8대 개정 보도사진의 은색 캔/노란 띠·붉은 SUPER DRY와 북·서 저층 식당창을 참고한 자체 입체/DOM 조형이며 사진 텍스처를 복제하지 않습니다. 광고 높이15.0361~31.0361m·캔 relief/지지틀·창 비례·층·북서 출입구/차양과 야간 변화는 추정입니다. 원본 지붕/남측 기존 게 조형을 보존하며 현행 도안·점멸 순서·2026 전층 외관은 미확인입니다.'},
 {id:'kitaebisu',fullEnvelope:true,currentAppearanceVerified:false,buildingId:'bldg_2260a3a1-9ab2-48bf-80c9-09d3a718b74f',front:{x:-3.55565,z:68.7878,nx:.9999999209,nz:.0003977999,len:5.7818004575},inferredStoreys:4,source:'https://daikokudrug.com/store/622/',address:'大阪市中央区道頓堀1丁目9-3丸万ビル',photo:'assets/references/glico-100m/run63-kitaebisu/kitaebisu-reference-archived.jpg',notice:'공식622의 주소/지도핀과 원본OSM 후보·공식 동면을 대조한 후보 대응입니다. 상점회217의 2026-01 보관사진에서 대형 약/다이코쿠 간판·면세 상단·양옆 얕은 진열을 참고했습니다. 보관일은 촬영일이 아니며 사진 촬영일·현행은 미확인입니다. 정확한 임대구획/너비·상층4높이구간·측후면은 추정이며 전체 입면 검증이나 사진 재배포가 아닙니다.'},
 {id:'narumiya-hirota',fullEnvelope:true,currentAppearanceVerified:false,buildingId:'bldg_25f7a5fb-7d9b-4992-8936-a1a8b4a6ad52',front:{x:-3.5542,z:75.4372,nx:.9999997607,nz:-.000691765,len:7.5170017986},frontSurfaceIds:['poly-2ac147be-a1ca-489d-8dc2-5a113beabe75'],frontOpenings:[[-3.48,.02,.94,2.82],[1.08,.02,3.45,2.78]],galleryFloors:[2,3],source:'https://ebisubashisuji.or.jp/shops/narumiya/',address:'大阪市中央区道頓堀1-9-3 ナルミヤビル',photo:'assets/references/glico-100m/run61-narumiya/hirota-reference-1.jpg',notice:'같은 주소/장소핀의 후보 대응입니다. 히로타 체크 차양/얕은 진열과 별도 화랑 입구를 사진 참고로 제작했습니다. 화랑 2·3층 안내와 실제 전층 외관 확인은 구분합니다. 사진 촬영일·동시대 여부·분할치수·상층/측후면은 미확인입니다. 옛 FANCL을 동시 배치하지 않으며 사진은 참고 전용입니다.'},
 {id:'onitsuka-namba',fullEnvelope:true,currentAppearanceVerified:false,buildingId:'bldg_20542333-f1db-4f98-be51-35536efa796d',front:{x:2.8051,z:91.3363,nx:-.9999412078174528,nz:.010843473086313466,len:9.48035737090116},frontSurfaceIds:['poly-e29301b8-9272-486f-a2ae-5f42e0d895f8'],frontOpenings:[[-2.75,.02,2.65,3.15],[3.0,.02,4.3,3.30]],inferredRibClearance:{u:[-4.2,-2.65],bottom:4.8,top:6.7,depth:[.15,.8]},lampClearance:6.5,source:'https://www.onitsukatiger.com/hk/en-hk/brand/onitsukatiger-mode/store',associationSource:'https://ebisubashisuji.or.jp/en/shops/onitsuka_tiger/',address:'大阪府大阪市中央区道頓堀1-8-14',photo:'assets/references/glico-100m/onitsuka-namba-association-reference.jpg',notice:'公式NAMBA住所/地図の単独GML対応と商店会写真の黒い縦割り外装・白い文字・左の金色紋章・別の階段入口/上の縦窓を参考にしています。心斎橋/CITY店の資料は混ぜていません。紋章/寸法/上層と側背面は推定、撮影日と現行全階は未確認です。六つの公式屋根と全高18.071mは保持し、内装は制作せず浅い入口/階段の見える部分だけを造形しています。北側の二つの露出壁面には金属の立体目地/換気フィン/三分割採光窓を資料未確認の推定補完として追加しています。北側の実在窓や設備を確認したものではありません。写真は参考のみで貼り付け/再配布しません。'},
 {id:'yoshimoto-daikoku',fullEnvelope:true,lowerStoreysReferenced:[1,2,3],upperVolumeRole:'advertising-support-inferred',currentAppearanceVerified:false,buildingId:'bldg_992fac86-aa37-4398-a10e-6850c9cac9f9',front:{x:11.195921485850114,z:-45.6651502997224,nx:.022491739204169223,nz:.9997470288365811,len:13.916220402465607},source:'https://daikokudrug.com/store/604',address:'大阪市中央区心斎橋筋2丁目3-19ヨシモトビルディング3F',photo:'assets/references/glico-100m/yoshimoto-bizpa-reference.jpg',notice:'公式の3F住所/リンク先地点と候補GMLを対応し、広告媒体の写真に見える低層三段・細格子/薬局帯・上部広告の支持枠を形態参考にしています。3F店舗の表記は建物全体が三階建ての意味ではありません。広告図案・高さ区分・細部寸法/入口/側背面は推定、撮影日/現行全階は未確認です。公式全高34.446mに広告塔を再加算せず、写真は参考のみで貼り付けていません。'},
 {id:'harijyu-dotonbori',fullEnvelope:true,reportedStoreys:3,currentAppearanceVerified:false,buildingId:'bldg_83ec56aa-2338-4b9e-b1e3-c0dd4a1d1ca3',front:{x:-59.7672,z:44.4177,nx:.00053533,nz:-.9999998567,len:13.82320198},source:'https://www.city.osaka.lg.jp/toshiseibi/page/0000647221.html',address:'大阪市中央区道頓堀1-9-17',photo:'assets/references/glico-100m/harijyu-city-reference.jpg',notice:'大阪市の2023年選定説明/写真の三層連続破風・北西の階ごとに異なる太格子・角の灯籠看板と公式日本料理入口を形態参考にしています。公式サイトのリンク先地点はこのGML内で、原本松竹座の西隣と一致します。寸法/入口区分の詳細・側背面/屋上設備は推定、浅い精肉展示は公式店内写真の形態参考で北面の配置は未確認です。撮影日と現行全階は未確認です。OSMの「はり重うどん」等の近接候補を現行店として採用せず、写真複製/入室はありません。'},
 {id:'bankado-shinsaibashi',fullEnvelope:true,inferredStoreys:3,buildingId:'bldg_eff919e5-aa90-4f6c-aa5f-09d49d9aafcc',front:{x:4.06475,z:-58.78085,nx:-.9985564364,nz:-.0537125990,len:4.2578464721},address:'大阪市中央区心斎橋筋2-3-19',source:'https://www.shinsaibashi.or.jp/stores/show/194/ja',photo:'assets/references/glico-100m/bankado-north-reference-01.jpg',notice:'商店街194の住所/店名・EAST AREA8と原本OSM node2345133965候補/公式西面を照合しています。木の万菓堂看板・白い五分割のれん・両側の菓子展示/棚・波形飾り/灯具は写真参考です。上階3層・側背面/寸法・無商標の箱/浅い陳列は推定、撮影日/現行全階は未確認で写真複製/入室ではありません。'},
 {id:'pandora-shinsaibashi',fullEnvelope:true,inferredStoreys:4,buildingId:'bldg_711d3b15-de26-4d47-a8a3-5d0e1f7e5d8d',front:{x:4.14385,z:-68.0325,nx:-.9999878,nz:.0049327,len:5.2506639},address:'大阪市中央区心斎橋筋2-3-20',source:'https://www.shinsaibashi.or.jp/stores/show/274/',photo:'assets/references/glico-100m/pandora-reference-01.jpg',notice:'公式支店jpe8d09a7dの住所/座標と商店街274の同住所・写真右のLUSH/公式西面を照合しています。白い縦溝壁・黒字PANDORAとOの王冠・3分割ガラス/銀枠・浅い白い宝飾展示と球形照明は写真参考です。寸法/商品細部・4層の上階/側背面は推定で、現行全階/写真複製/入室ではありません。'},
 {id:'lush-shinsaibashi',fullEnvelope:true,inferredStoreys:4,buildingId:'bldg_91ce1b36-b134-4def-bdf5-ed78a1e948cb',front:{x:4.1661,z:-63.5285,nx:-.9999877478,nz:.0049501709,len:3.75744604},address:'大阪市中央区心斎橋筋2-3-20 ボストンビル1F',source:'https://www.shinsaibashi.or.jp/stores/show/202/',photo:'assets/references/glico-100m/lush-reference-01.jpg',notice:'商店街の同住所/支店名と原本OSM候補、公式西面と入口幅を照合しています。黒い左官壁・LUSH/FRESH HANDMADE COSMETICS・開いた入口と木製/黒い展示台は写真参考です。無商標の小物/浅い展示・上階4層構成/側背面/寸法は推定で、現行全階確認や写真複製/入室ではありません。'},
 {id:'beyond-dotonbori',fullEnvelope:true,inferredStoreys:3,buildingId:'bldg_e9a16744-1518-44eb-a8ad-55525ed6ac48',front:{x:-3.57635,z:57.8329,nx:.9998545173,nz:-.0170570903,len:3.30068019},address:'大阪市中央区道頓堀1-9-2',source:'https://ebisubashisuji.or.jp/shops/beyond_dotonbori/',photo:'assets/references/glico-100m/beyond-reference-02.jpg',notice:'商店街の同住所/支店名と原本OSM候補、写真右のTOKIA/左のFLAVAと公式東面を照合しています。木材帯・小看板/服の展示は写真参考、3層構成の上階・側背面/寸法と無地服の細部は推定です。難波3-2-22の別店やアメリカ村ライブ会場とは別で、現行全階/写真複製/入室ではありません。'},
 {id:'flava-dotonbori',fullEnvelope:true,inferredStoreys:3,buildingId:'bldg_67ee9dba-9301-4e9d-9fd9-25e33057186f',front:{x:-3.57505,z:61.11585,nx:.9998648307,nz:.0164414188,len:3.26614148},address:'大阪市中央区道頓堀1-9-2',source:'https://ebisubashisuji.or.jp/shops/flavahat_dotonbori/',photo:'assets/references/glico-100m/flava-reference-01.jpg',notice:'商店街の同住所と原本OSM候補/公式東面、2023紹介写真の白い壁・黒い入口/2階窓・帽子/眼鏡展示を照合しています。難波1-5-15の戎橋店とは別店です。3層構成のうち写真外の上階・側背面/寸法は推定で現行全階の確認ではありません。写真は参考のみで複製していません。'},
 {id:'tokia-ebisu',fullEnvelope:true,inferredStoreys:3,buildingId:'bldg_d1c14616-11d6-420f-a194-b00d109cd088',front:{x:-3.59245,z:54.5775,nx:.9999718070,nz:.0075061899,len:3.21069045},address:'大阪市中央区道頓堀1-9-2',source:'https://ebisubashisuji.or.jp/en/shops/tokia/',photo:'assets/references/glico-100m/tokia-reference-01.jpg',notice:'商店街の同住所/店名と原本OSM候補・公式東面、青い看板/赤いA・左右の時計展示/バス型ケースを写真照合しています。写真の撮影日は不明、2020記事/2026アップロードを撮影日と混同しません。上層の3層構成・側背面/寸法と時計細部は推定で、現在の全階の確認/写真複製/入室ではありません。'},
 {id:'tsutaya-ebisubashi',fullEnvelope:true,reportedStoreys:6,buildingId:'bldg_081a1c94-4b22-4245-b41d-bce24cdd94d1',front:{x:14.94315,z:43.1926,nx:.0041990406,nz:-.9999911785,len:20.4332801},address:'大阪市中央区道頓堀1丁目8-19',source:'https://bb-building.net/tatemono/osaka/391.html',photo:'assets/references/glico-100m/tsutaya-reference-01.webp',notice:'公式スターバックス2005の住所/座標と原本OSM/公式輪郭、北面のT/大型広告・2層カフェと西面の写真を照合しています。建物資料6階と営業案内5Fの区別を保ちます。寸法/側背面は推定、写真の撮影日と現行広告は未確認です。広告内は独自の本/文化図案、丸章の細部は簡略推定で、写真/人物/キャンペーンを複製していません。'},
 {id:'arcade-shinsai',entranceOnly:true,buildingId:'bldg_05ec86aa-79f1-4aaa-8e93-0bf011542f99',direction:1,pin:[0,-44],source:'https://www.gltjp.com/ja/directory/item/14469/',photo:'assets/references/glico-100m/shinsaibashi-arcade-south-reference.webp',notice:'心斎橋筋商店街南入口の公式屋根端/道路と写真を照合しています。青銅色の格子・8個のハート/和文/ローマ字と曲面支持材は写真参考、寸法・照明は推定です。既存の推定通行高さと公式上限を保ち、撮影日/現行全体は未確認です。写真の複製/全店舗の完成ではありません。'},
 {id:'arcade-ebisu',entranceOnly:true,buildingId:'bldg_f7b27726-11e9-4848-92a2-7879b0483bbc',direction:-1,pin:[-.56,41.5],source:'https://www.gltjp.com/ja/directory/item/19366/',photo:'assets/references/glico-100m/ebisu-arcade-north-reference.webp',notice:'戎橋筋商店街北入口を公式屋根輪郭の北端/道路と資料写真で照合しました。白いガラス格子・中央和文/下部ローマ字と庇は写真参考、寸法・照明と写真外の構造は推定です。撮影日/現行全体は未確認で写真を複製していません。'},
 {id:'comrade',fullEnvelope:true,reportedStoreys:9,historicalAdvertisement:true,buildingId:'bldg_855dffaa-1263-4a5f-bd07-8ed04eded429',direction:1,pin:[38.73,32.1],address:'大阪市中央区道頓堀1丁目6-15',source:'https://bb-building.net/tatemono/osaka/843.html',photo:'assets/references/glico-100m/comrade-reference-01.webp',notice:'住所・公式びっくりドンキー道頓堀店の位置と原本OSM候補/公式輪郭を照合した建物です。南のタイル壁・格子と北の多層広告を資料写真から分けています。カール広告/北面の店舗名は撮影日不明の歴史資料参考で現行確認ではありません。寸法・側面とモザイク模様の抽象化/商品の造形は推定です。写真の複製ではありません。'},
 {id:'kadoya-ebisu',fullEnvelope:true,buildingId:'bldg_c657204f-1a56-4972-aba9-70ac9edc3226',front:{x:5.3045,z:75.7583,nx:-.9999878,nz:.0049471,len:15.8879944},address:'大阪市中央区道頓堀1丁目8-16 角屋戎橋BLDG',source:'https://shop.tsuruha-g.com/1285',photo:'assets/references/ground-floor-drugstores/tsuruha-1285-1.jpg',notice:'公式1285の住所/座標と写真の赤い店舗帯・入口/浅い陳列・金属柱・低層ガラス/ピンクのSK-II帯を参考にしています。写真外の上階の窓・柱の配列/寸法と側背面は推定です。JOYSOUND公式は受付3Fの住所確認だけで上階外観写真とは扱いません。現行全階の外観確認ではありません。'},
 {id:'gigo-dotonbori',fullEnvelope:true,reportedStoreys:3,buildingId:'bldg_94780c64-d2d7-4e0b-b465-93a3429e6533',direction:-1,frontTopY:15.5631,source:'https://www.gigo.co.jp/shops/dotonbori',address:'大阪市中央区道頓堀1-8-22 道頓座ビル',photo:'assets/references/glico-100m/gigo-dotonbori-01.jpg',notice:'公式の住所/1〜3階と2024年開店写真の青い大型入口・連続ガラス・ビジョンを参考にした外観です。旧ZERO GATE名は原本OSMに残しています。写真外の寸法/側背面とLED図柄は推定で、同住所の薬局の現行区画や全テナントは確認していません。'},
 {id:'fruits-tower',fullEnvelope:true,reportedStoreys:10,buildingId:'bldg_1243bae6-8822-4bb0-8089-f5ac870bc74d',front:{x:-110.3569,z:30.66905,nx:.9999925,nz:-.00386246,len:6.4207479},source:'https://office-fit.co.jp/4626',address:'大阪市中央区道頓堀2-1-1',photo:'assets/references/glico-100m/fruits-tower-front.jpg',notice:'住所・原本OSM建物名と10階の物件資料、白い水平帯/連続ガラス・吉野家・屋上B.V.D.写真を照合した形態参考です。撮影日/現行テナント・曲面や窓の寸法は未確認/推定で、屋上広告は公式全高の内側に収めています。'},
 {id:'mcdonalds-minami',front:{x:-3.8655,z:-72.6319,nx:.9998228,nz:.0188243,len:5.8434355},fullEnvelope:true,buildingId:'bldg_7ad08c54-9183-462f-bf96-9eb346a14310',direction:1,address:'大阪市中央区心斎橋筋2丁目5-3',source:'https://map.mcdonalds.co.jp/map/27569',photo:'assets/references/glico-100m/mcdonalds-shinsaibashi-minami.jpg',notice:'公式27569地点・住所と商店街WEST/AREA8の写真を照合した東面です。北隣のOSM点候補は採用していません。1〜2階の写真形態参考で、3階・側背面/寸法と現在の全階入居は推定/未確認です。'},
 {id:'tsuruha-dotonbori',pin:[73.7366,43.3725],fullEnvelope:true,buildingId:'bldg_21552a83-46b7-4eea-a049-9fe29dbd3cb9',direction:-1,address:'大阪市中央区道頓堀1丁目8-26',source:'https://shop.tsuruha-g.com/1150',photo:'assets/references/ground-floor-drugstores/tsuruha-1150-1.jpg',notice:'公式店舗写真の赤い大型看板・立体の鶴・上部カーテンウォールを参考にしています。看板寸法/上階全体と側背面は推定で、現在の広告・入居を全階確認したものではありません。'},
 {id:'cross-courtyard',fullEnvelope:true,buildingId:'bldg_d2d3b308-6155-4ce2-ba9f-588e8c873fb1',direction:1,address:'心斎橋筋2丁目5街区・中庭側（建物の対応は形状推定）',source:'https://cross-osaka.orixhotelsandresorts.com/',photo:'assets/references/glico-100m/cross-front.jpg',notice:'公式写真の中央客室棟とU字外周棟の中庭内にある独立GMLの高さ・位置関係から推定した白色外観です。同一所有/現行用途・住所番地を独立確認したものではありません。'},
 {id:'cross',fullEnvelope:true,buildingId:'bldg_f7b7d534-49ca-4a79-b03a-08128ff697c0',direction:1,address:'大阪市中央区心斎橋筋2丁目5-15',source:'https://cross-osaka.orixhotelsandresorts.com/',photo:'assets/references/glico-100m/cross-front.jpg',notice:'公式正面写真の白い客室棟・赤褐色の低層基壇・細い客室窓を参考にした造形です。側面/背面と各窓・入口の寸法は推定で、現行全階の実測ではありません。'},
 {id:'shochikuza',buildingId:'bldg_20a34d49-7e67-48bc-a3f4-12e5d8d8c5e1',direction:-1,address:'大阪市中央区道頓堀1-9-19',source:'https://www.shochiku.co.jp/play/theater/shochikuza/history/',photo:'assets/references/glico-100m/shochikuza-front.jpg',notice:'公式の保存正面写真を参考にした立体造形です。寸法と設置細部は推定で、現在の営業を示しません。'},
 {id:'ebisubashi',fullEnvelope:true,buildingId:'bldg_6b39f217-6938-46f4-be4f-b63dadaf6e73',direction:1,address:'大阪市中央区心斎橋筋2丁目4-9',source:'https://haier.co.jp/images/2014/06/20130523_hai.pdf',photo:'assets/references/glico-100m/ebisubashi-night-20250902-original.jpg',notice:'2013年の公式広告塔仕様と2025年の写真メタデータを参考にした外観試作です。曲面・店舗細部・広告の商品図形は推定で、現行の広告や営業を保証しません。'},
 {id:'mitsuya-shinsaibashi',fullEnvelope:true,inferredStoreys:3,buildingId:'bldg_fc4e8d81-ae3d-4f37-9d4f-37c39142094b',front:{x:4.1653,z:-76.6796,nx:-.9997727768846601,nz:-.0213165334971755,len:2.51},direction:1,address:'大阪市中央区心斎橋筋2-3-21',source:'https://www.mitsuya.co.jp/brand/bra_mitsuya.html',photo:'assets/references/glico-100m/mitsuya-official-front.jpg',placementVerified:false,notice:'公式の2020年改装後の写真左側の煉瓦柱・白い看板・木製扉を形態参考にしています。同一住所と入口順序だけではGML棟や賃貸境界を確定できません。公式KMLとOSM候補の不一致は未解消で、現在の位置と幅2.51mは未確認です。上階3層・側背面/寸法と浅い食品展示は推定、現行全階/実在区画の確定や写真複製ではありません。'},
 {id:'glanta-shinsaibashi',fullEnvelope:true,inferredStoreys:3,buildingId:'bldg_05785215-b10c-434c-99b8-a700f76f8adc',front:{x:4.12,z:-73.3,nx:-.9997727768846601,nz:-.0213165334971755,len:1.7},direction:1,address:'大阪市中央区心斎橋筋2-3-21',source:'https://www.shinsaibashi.or.jp/stores/show/345/ja',photo:'assets/references/glico-100m/glanta-jalan-run30-5.jpg',placementVerified:false,notice:'商店街の住所2-3-21・1~3Fと入口順序は参考情報です。連続正面や賃貸境界の資料がなく、GML棟の対応・現在の位置と幅1.7mは未確認です。黒い看板面に白い筆記体glänta・左右縦照明・内側宝石陳列の直覧写真を形態参考にし、2層大窓/植物も写真観察通り。상층 세부·간판 크기는추정이며 사진 복제가 아닙니다。'},
 {id:'mcoins-shinsaibashi',fullEnvelope:true,inferredStoreys:3,buildingId:'bldg_05785215-b10c-434c-99b8-a700f76f8adc',front:{x:4.12,z:-71.535,nx:-.9997727768846601,nz:-.0213165334971755,len:1.7},direction:1,address:'大阪市中央区心斎橋筋2-3-21',source:'https://www.shinsaibashi.or.jp/stores/search',photo:'',placementVerified:false,notice:'商店街検索の同一住所だけではGML棟や賃貸区画を確定できません。連続正面資料を取得しておらず、現在の位置と幅1.7mは未確認です。1F雑貨/2Fスーツケースの업종 정보는 공식·블로그 자료로 확인했으나 현행 간판 사진이 없어 파란 계열 M coin’s 간판과 진열창은 업종 기반 추정이며 실사진 미확인임을 간판색 상정에 반영했습니다。'},
 {id:'deka',fullEnvelope:true,buildingId:'bldg_20d649b2-8ed9-4907-8d04-ad66a6952df4',direction:1,address:'大阪市中央区宗右衛門町7-2',source:'https://office-fit.co.jp/7451',photo:'assets/references/glico-100m/deka-front.jpg',notice:'住所・건물名・7階의記載와외관사진을照合한시도입니다。광고는자료시점의회고/추정이며、현재의전테난트를보증하지않습니다.'},
 {id:'mitsuru-honten',fullEnvelope:true,buildingId:'bldg_7553b657-cc07-4c69-a2a9-7e14ef45efdf',front:{x:203.43875,z:31.68555,nx:.02024153261672926,nz:.9997951191905898,len:8.492439937968362},riverFront:{x:203.113,z:16.24505,nx:.02449633249125198,nz:-.999699919823183,len:8.495149225881772},northSignHeight:11,southCowHeight:6.7,address:'大阪市中央区道頓堀1-5-8 柴田ビル2〜4F',source:'https://osaka.style/news/pressrelease/52857/',photo:'assets/references/full-map/mitsuru-honten/south-reference.jpg',evidenceGrade:'real-evidence',currentAppearanceVerified:false,notice:'2025-07開業報道の北側11m牛ランナー看板/南側6.7m正座牛と店舗写真を参考。Jalan(34.6688352,135.5035428)/Hotpepper(34.66880521434495,135.50354303740465)の二つの地点が同じGML内に入る。南の木格子・赤い着物の牛/FamilyMartを参考に個別造形。北側の提供イラストは写真ではなく、白い運動着と両腕を上げた牛/道路・街の図を独自の浅い立体に再解釈したもので広告絵の複製ではない。北の街路図は広告内のみで現地地形ではない。高さ以外の比率・設置高さ・開口/上階/側面は推定、撮影日/現行全体は未確認。参考写真は公開読込/複製しない。'},
 {id:'shitenno-dotonbori',fullEnvelope:true,buildingId:'bldg_7b0ca2d1-8aa3-4d94-8e77-401372959202',front:{x:163.49895,z:51.21165,nx:.9986998,nz:-.0509827,len:3.24992684},address:'大阪市中央区道頓堀1-7-1',source:'https://shop.gift-group.co.jp/detail/112136/',photo:'assets/references/full-map/shitenno-dotonbori/front-1.webp',evidenceGrade:'real-evidence',currentAppearanceVerified:false,notice:'公式の現住所1-7-1/二枚の地店舗写真と2024-08-25確認OSM node2326962162(34.668609,135.503066)を照合。公式地図点は北へ約2.7mの誤差で隣の金龍GML内に入り、建物自動スナップに使わない。実際のnodeを含む南隣GMLの千日前通り東面に置く。旧住所1-7-25の外観とは分ける。赤い三文字/左右二龍の平面絵を浅い立体に再解釈し、白い金属庇/ガラス戸/メニュー枠を参考造形。撮影日/現行全体・側背面と寸法は推定、参考写真の複製/公開読込なし。'},
 {id:'tsurutontan-soemoncho',fullEnvelope:true,buildingId:'bldg_02c975e1-06a6-456e-a37d-30c561ad207a',front:{x:430.9183,z:-19.94605,nx:.9999276701,nz:.0120272410,len:14.69996325},address:'大阪市中央区宗右衛門町3-17',source:'https://www.tsurutontan.co.jp/shop/soemoncho/',photo:'assets/references/full-map/tsurutontan-soemoncho/front-ref-0.jpg',evidenceGrade:'real-evidence',currentAppearanceVerified:false,notice:'公式住所とリンク先地図点34.6692112,135.5059831を東宗右衛門町タワービルの公式輪郭内で照合。東側堺筋の大きな月形球状看板・横格子・瓦庇・暖簾・格子戸・食品見本棚を店別外観写真から参考造形。写真は参照のみで複製/公開読込なし。撮影日/2026現行外観・寸法は未確認、上階・側背面の窓配列/材料は推定補完。過去営業店の実測復元ではない。'},
 {id:'gate',fullEnvelope:true,reportedStoreys:8,currentAppearanceVerified:false,buildingId:'bldg_ee83e0d9-4ba0-4a72-bec8-c77447ef2a8e',direction:1,address:'大阪市中央区心斎橋筋2丁目5-5',source:'https://www.gltjp.com/ja/directory/item/20354/',photo:'assets/references/glico-100m/gate-reference-01.jpg',provenance:[{url:'https://www.office-navi.jp/building/01013143/'}],notice:'心斎橋GATEの公式の建物です。高さ45.082mはPLATEAU 2025 / LOD2 geometryです。'},
 ]);

export const authoredInferredFronts=Object.freeze([
 {id:'inferred-west-roaster',inferred:true,fictional:true,inferredFloors:2,lampClearance:8.5,skin:'tile',wall:'#a99b83',fullEnvelope:true,buildingId:'bldg_8e930e9d-d56a-4948-b270-30a4e9906963',front:{x:-198.99015,z:-73.64035,nx:-.03618190370550095,nz:-.9993452205540616,len:5.768076818143106},source:'user-approved-inference',notice:'서쪽 자료 미확인 저층동의 공식 LOD1 윤곽과 높이6.5063m를 보존한 가상 로스터리입니다. 북면 중점·양끝은 원본 polygon3에 대응합니다. 원통형 로스터/깔때기/냉각접시·원두봉투·오른쪽 유리문·구리색 차양과 두 층의 분할창/목제 차양을 개별 추정했습니다. 실존 점포·현행 재료/층수/출입구 확인이 아니며 VANTAN 공식 사진이나 인접 호텔의 상호를 이 동에 사용하지 않습니다.'},
 {id:'inferred-west-cutlery',inferred:true,fictional:true,inferredFloors:5,skin:'tile',wall:'#b7bcb0',fullEnvelope:true,buildingId:'bldg_ca4ea627-6660-4b90-9894-170599279bc9',front:{x:-110.45715,z:52.0565,nx:.999996496,nz:.002647215,len:5.250818397},source:'user-approved-inference',notice:'資料未確認区画を架空の台所道具店で補完しています。原本15.6301/17.2801mの屋根段差を保ち、三徳/出刃/中華包丁各3本の浅い展示と柄/鋲・片側入口/金属庇、2階の三連窓・3階の遮光ルーバー・4階の縦窓/木框・5階の高窓/換気帯は個別推定です。現行入居/五層構成/材料の確認や写真複製ではありません。'},
 {id:'inferred-west-taiyaki',inferred:true,fictional:true,inferredFloors:1,skin:'plaster',wall:'#cfc7b1',fullEnvelope:true,buildingId:'bldg_5d3053f7-588c-4b92-882e-25f073cdc5cc',front:{x:-110.85455,z:47.66835,nx:.999987707,nz:-.004958513,len:3.529343389},source:'user-approved-inference',notice:'資料未確認の小さな低層棟を架空のたい焼き店で補完しています。原本LOD1全高3.6758mを保ち、魚型の菓子6個/鱗・尾/眼、二段の浅い展示・片側入口/三分割暖簾・木枠/金属庇/支え、側背面の高窓を個別推定しています。旧POI候補は実在店の対応確認に使わず、現行入居/材料の確認や写真複製ではありません。'},
 {id:'inferred-south-shoerepair',inferred:true,fictional:true,inferredFloors:3,skin:'tile',wall:'#b9b7aa',fullEnvelope:true,buildingId:'bldg_fca861ee-3cbf-45ce-97c0-36cf40a755b5',front:{x:-3.5778,z:64.3213,nx:.9998902265,nz:-.0148176112,len:3.1315437810},source:'user-approved-inference',notice:'資料未確認の東面幅3.132mを架空の靴修理店で補完しています。6足の靴/踵/靴紐・合鍵12本・片側入口/金属庇、2階の格子窓と3階の日除け窓は個別推定です。原本10.3881/11.2701mの屋根段差を保ち、近傍3.305mの未確認POIを実在店として対応させていません。現行入居/三層構成/材料の確認や写真複製ではありません。'},
 {id:'inferred-west-tea',inferred:true,fictional:true,inferredFloors:2,skin:'plaster',wall:'#d0c9b3',fullEnvelope:true,buildingId:'bldg_1f987142-0572-4544-9529-9a21c0c24447',front:{x:-49.67946418788166,z:31.797782781773986,nx:.08171624236670852,nz:.9966556354797105,len:3.256390557043181},source:'user-approved-inference',notice:'資料未確認の幅3.256m区画を架空の茶道具店で補完しています。元の傾斜屋根と前面6.9791m壁を保ち、1階の茶筒9個/急須2個・片側入口/銅の庇、2階の縦格子窓/横窓を個別推定しています。旧OSMのLord Stow’s Bakery候補を現行入居と扱わず、移転先の実在店をここに対応させていません。現行階数/材料の確認や写真複製ではありません。'},
 {"id": "inferred-north-clockrepair", "inferred": true, "fictional": true, "inferredFloors": 8, "estimatedFrontStoreys": 5, "skin": "stone", "wall": "#b4b8b2", "fullEnvelope": true, "buildingId": "bldg_d589d364-22d5-4c9c-85c3-4416c222ec92", "front": {"x": 34.221947171033484, "z": -46.25355061093893, "nx": 0.00494342066978878, "nz": 0.9999877812213915, "len": 6.493479342386484}, "source": "user-approved-inference", "notice": "資料未確認区画の架空時計工房です。原本の屋根段差を保ち、正面5層/奥8層は高さ3mの設計上の推定です。12台の卓上時計と壁掛時計/針/目盛、金属枠入口/薄い庇、階ごとの横窓/縦窓/遮光/通気帯を個別推定しています。別住所の大阪時計修理店写真は灰色外装/金属枠/ガラス入口の一般参考のみで、PORTONE候補や実在業者の現行入居/階数を確認したものではありません。"},
 {id:'inferred-north-pottery',inferred:true,fictional:true,inferredFloors:6,skin:'plaster',wall:'#d6ccaf',fullEnvelope:true,buildingId:'bldg_69381567-48c9-40b7-a6d3-478623f7e2f6',front:{x:27.0822,z:-45.8541,nx:0,nz:1,len:7.6654},source:'user-approved-inference',notice:'資料未確認区画を架空の陶器店と6層の外観で補完しています。原本18.4101/11.4521/20.6371/19.5231mの屋根段差を保ち、開口のある12杯/12鉢・棚/暖簾/中央入口・木の庇、2階の木格子窓、3階の二連窓、4階の金属日除け、5階の縦窓、6階の高窓/換気帯を個別推定しています。実在店/現行階数・材料を確認したものではありません。'},
 {id:'inferred-north-cycles',inferred:true,fictional:true,inferredFloors:3,skin:'plaster',wall:'#c1c4b7',fullEnvelope:true,buildingId:'bldg_484c9eab-7b24-4cdb-b22a-6cca97c92210',front:{x:40.963960882414455,z:-46.161923694445,nx:-.030782351711,nz:.9995261111,len:6.997516045},source:'user-approved-inference',notice:'資料未確認区画を架空の自転車店と3層の外観で補完しています。原本LOD1の屋根11.2671mを保ち、三角フレーム/4輪/48本のスポーク/鞍/ハンドルの浅い展示、中央入口・金属庇、2階の横連窓/手摺、3階の高窓/通気帯を個別推定しています。実在店/現行階数・材料・実測高さの確認ではありません。'},
 {id:'inferred-south-umbrellas',inferred:true,fictional:true,inferredFloors:7,skin:'tile',wall:'#b2c2bd',fullEnvelope:true,buildingId:'bldg_8bcee197-1f52-417e-a67f-28480a319821',front:{x:-14.3450692434,z:31.4976494705,nx:.004960565384,nz:.9999876963,len:4.4954553106},source:'user-approved-inference',notice:'資料未確認区画を架空の雨具店と7層の外観で補完しています。原本23.8571m屋根を保ち、開いた傘2/閉じた傘8の浅い展示と分離した中央入口、青い金属庇、2階の二連窓、3階の四分割窓、4階の細い縦窓、5階の横窓、6階の鎧戸、7階の高窓/換気帯を個別推定しています。実在店/現行階数・材料の確認ではありません。'},
 {id:'inferred-west-stationery',inferred:true,fictional:true,inferredFloors:8,skin:'tile',wall:'#b5b8ae',fullEnvelope:true,buildingId:'bldg_23f218a7-b6c5-4dfc-a904-9f53dac5f742',front:{x:-43.190552056436644,z:31.640749385235,nx:.004958871267,nz:.9999877047,len:9.7401197575},source:'user-approved-inference',notice:'資料未確認区画を架空の和紙文具店と8層の外観で補完しています。原本27.2701/12.2531/8.1151/15.5141/13.9151mの屋根段差を保ち、18本の紙筒/筆/紙束の浅い展示と中央入口・鉄の庇、2階の三連窓、3階の縦木格子、4階の細い二連窓、5階の遮光ルーバー、6階の横窓、7階の高窓、8階の採光/通気帯を個別推定しています。実在店/現行階数・材料を確認したものではありません。'},
 {id:'inferred-west-florist',inferred:true,fictional:true,inferredFloors:6,skin:'plaster',wall:'#c4bbac',fullEnvelope:true,buildingId:'bldg_e5544ca4-cb61-4b2e-a70d-8aee283a67f5',front:{x:-54.38301891067665,z:31.876298141585004,nx:.008621786467,nz:.9999628317,len:5.4745034779},source:'user-approved-inference',notice:'幅5.474mの資料未確認区画を架空の花店と6層の外観で補完しています。原本の屋根18.7031/20.6281/21.4471m段差を保ち、2台の植木鉢/花展示と中央入口・緑の布庇、2階の展示窓、3階の木格子、4階の縦窓、5階の横窓、6階の高窓/通気帯を個別推定しています。実在店/現行階数/材料を確認したものではありません。'},
 {id:'inferred-west-photo',inferred:true,fictional:true,inferredFloors:9,skin:'tile',wall:'#a6a49b',fullEnvelope:true,buildingId:'bldg_b64bf000-9dcd-42bc-af79-2acb3651aaeb',front:{x:-59.5147392754,z:31.8716469275,nx:.01744223239,nz:.9998478727,len:4.8044308851},source:'user-approved-inference',notice:'幅4.804mの西側未確認区画に架空の写真工房/9層外観を設計しています。原本の屋根17.7101/20.9831/29.2641mを保ち、カメラ4台の浅い展示と片側入口、2階横長窓、3階三連窓、4階縦窓、5階金属日除け、6階二分窓、7階高窓、8階細窓、9階採光/通気帯を個別推定しています。現行の実在店・階数・材料の確認ではありません。'},
 {id:'inferred-west-instruments',inferred:true,fictional:true,inferredFloors:8,skin:'plaster',wall:'#9caa9f',fullEnvelope:true,buildingId:'bldg_1910ceab-f4fe-4995-ba10-79dcf616cf77',front:{x:-64.2228288209425,z:31.93764728365,nx:.01042358115,nz:.9999456730,len:4.5953496515},source:'user-approved-inference',notice:'資料のない西側の幅4.595mの区画を架空の楽器店と8層の複合外観で補完しています。原本の21.5841/27.2941mの屋根段差を維持し、1階のギター展示/片側入口、2階の展示窓、3階の三連窓、4階の木格子、5階の横長窓、6階の二分窓、7階の縦窓、8階の高窓/通気帯を個別推定しています。実在店/現行階数/入居や実測材料の確認ではありません。'},
 {id:'inferred-ebisu-corner',inferred:true,fictional:true,inferredFloors:10,skin:'stone',wall:'#b8afa0',fullEnvelope:true,buildingId:'bldg_fee60d6a-ed22-4cb1-863e-d4aa94a1d2e1',front:{x:-12.92325,z:43.34025,nx:-.03391601740234202,nz:-.9994246863889065,len:12.433653249950314},source:'user-approved-inference',notice:'公式商業棟の下部北面28.5251/上部40.3991の段差を保つ架空の旅行用品店/複合外観です。10層は設計上の推定で現行階数/実在店の確認ではありません。1階の鞄/小物展示と片側入口、2階連続窓、3階木格子、4階縦窓、5階横窓、6階対窓/ルーバー、7階高窓、8〜10階の上層窓を別に構成し、各部を原本WallSurface内に切り合わせています。写真の近隣店舗をこの建物に自動対応させていません。'},
 {id:'inferred-east-audio',inferred:true,fictional:true,inferredFloors:5,skin:'metal',wall:'#858d87',fullEnvelope:true,buildingId:'bldg_80a96e74-6934-4bca-b090-fc736ff4fc87',front:{x:57.582499999999996,z:31.34135,nx:.004957896527343811,nz:.9999877095554847,len:8.491504364363248},source:'user-approved-inference',notice:'公式南面幅8.4915m/全高31.082mを保つ架空の音盤店/複合店舗です。原本OSMの5階タグは資料時点の参考だけで現行階数確認ではありません。1階のレコード展示と片側入口、2階の連続展示窓、3階の縦格子、4階の対窓、5階の高窓を別々に設計した推定です。実在業者/現行入居を示しません。'},
 {id:'inferred-east-pottery',inferred:true,fictional:true,inferredFloors:4,skin:'plaster',wall:'#b9af99',fullEnvelope:true,buildingId:'bldg_7548efc6-1187-4138-ab0f-5e94709ed687',front:{x:67.827,z:32.29075,nx:.004947885892083474,nz:.9999877591376802,len:3.4964427994749117},source:'user-approved-inference',notice:'公式南面幅3.4964m/全高20.108mを保つ架空の陶器店です。原本OSMの4階タグは古い資料の参考で現行確認ではありません。狭い引戸/器展示、2階作業窓、3階木製日除け、4階の小屋裏採光窓を個別推定しています。近隣POIの実在店には対応させていません。'},
 {id:'inferred-east-dining',inferred:true,fictional:true,inferredFloors:6,skin:'tile',wall:'#9f9f8d',fullEnvelope:true,buildingId:'bldg_c2481bab-de3d-4885-ac93-4a4468dac9fa',front:{x:57.894,z:43.841499999999996,nx:-.004938277300393546,nz:-.9999878066343132,len:7.492491358687046},source:'user-approved-inference',notice:'公式北面幅7.4925m/全高23.436mの内側に置く架空の6階飲食複合外観です。低層の料理見本/木製入口、2階出窓、3階金属スクリーン、4階木格子、5階二分窓、6階サービス窓を分けています。薬局調査の6.504m離れた近傍候補は不採用のままで、実在薬局/現行入居の再現ではありません。'},
 {id:'inferred-east-atelier',inferred:true,fictional:true,inferredFloors:8,skin:'stone',wall:'#a3a7a0',fullEnvelope:true,buildingId:'bldg_010ce473-cf92-496b-8905-0f16a250ed1a',front:{x:65.7659,z:43.69799999999999,nx:.0032362290077577846,nz:-.9999947633971938,len:5.747430097008573},source:'user-approved-inference',notice:'公式北面幅5.7474m/全高30.779mを保つ架空の写真/工房複合外観です。レンズ造形の入口、2階展示、3階縦窓、4階サッシ、5階ルーバー、6階細窓、7階対窓、8階高窓を個別構成しました。薬局調査の7.991m離れた近傍候補は不採用で、実在店/現行8階を確認したものではありません。'},
 {id:'inferred-south-watchmaker',inferred:true,fictional:true,inferredFloors:3,fullEnvelope:true,buildingId:'bldg_85324a96-208c-4e4a-be00-b28664dfe729',front:{x:-10.4408,z:104.1272,nx:-.021522448,nz:-.9997683653,len:8.0938748224},source:'user-approved-inference',notice:'公式北面幅8.0939m/全高11.881mを保つ架空の時計修理店です。壁付時計・真鍮枠の修理展示・細い入口・2階の横窓・3階の木製雨戸を個別推定し、側背面の採光も推定です。実在店/現行3階の確認ではありません。'},
 {id:'inferred-south-soba',inferred:true,fictional:true,inferredFloors:2,fullEnvelope:true,buildingId:'bldg_2c11479f-a3a5-4ac2-87ac-cdbf0b7e5278',front:{x:-3.57485,z:85.21155,nx:.9999992,nz:.0012654,len:4.8207039},source:'user-approved-inference',notice:'公式幅4.82m/全高8.757mを保つ架空のそば店です。石の腰壁・木製引戸・三分割のれん・壁付献立箱、2階の格子窓と浅い瓦庇を個別設計しました。実在店/現行階数の確認ではなく、側背面も推定です。'},
 {id:'inferred-south-bookshop',inferred:true,fictional:true,inferredFloors:3,fullEnvelope:true,buildingId:'bldg_2c945096-d6a8-4590-b6f7-d0c31ef03b7a',front:{x:-3.56075,z:80.9959,nx:.9999812680239797,nz:.006120751682083314,len:3.610667634939546},source:'user-approved-inference',notice:'南側街路の公式幅3.61m/全高12.821mを保つ架空の古書店外観です。実在店/現行階数の確認ではなく、木製ドア・浅い書棚・縞の日除け・2階金属出窓・3階細窓の個別推定です。側背面の採光も推定です。'},
 {id:'inferred-north-cafe',inferred:true,fullEnvelope:true,buildingId:'bldg_fa021df6-6040-4cd5-8773-63d12e3ccf27',front:{x:-5.26565,z:-66.6832,nx:.99997075,nz:.00764823,len:5.7921694},source:'user-approved-inference',notice:'資料のない区画の和風店舗補完として個別設計した架空の喫茶外観です。公式の幅5.79m/高さ13.92mを保ち、木製入口・布のれん・2階出窓・3階格子・上階採光窓を配置しています。実在店の再現ではありません。'},
]);

// shortcut: 写真の形態参考で測量ではない。正面形状の現地寸法が得られたら置き換える。
export function createGlicoSourceFronts(data,heightAt,{adTextures={},surfaceMaterials={},hmEastSignPhoto}={}){
 const artReady=[adTextures.barley,adTextures.spa].every(t=>t?.image?.width>0&&t?.image?.height>0);
 const root=new THREE.Group();root.name='glico100-source-specific-fronts';
 const stone=new THREE.MeshStandardMaterial({color:'#c8c2ad',roughness:.82,envMapIntensity:1}),limestone=new THREE.MeshStandardMaterial({color:'#d3ccba',roughness:.84,envMapIntensity:1}),darkStone=new THREE.MeshStandardMaterial({color:'#4c5b53',roughness:.65,envMapIntensity:1}),steel=new THREE.MeshStandardMaterial({color:'#505853',metalness:.65,roughness:.38,envMapIntensity:1}),glass=new THREE.MeshStandardMaterial({color:'#293f3c',metalness:.38,roughness:.22,emissive:'#a89566',emissiveIntensity:.025,envMapIntensity:1}),navy=new THREE.MeshStandardMaterial({color:'#28344e',metalness:.32,roughness:.48,envMapIntensity:1}),blue=new THREE.MeshStandardMaterial({color:'#526276',metalness:.48,roughness:.35,envMapIntensity:1}),board=new THREE.MeshStandardMaterial({color:'#36434b',roughness:.6,emissive:'#8ba3af',emissiveIntensity:.025,envMapIntensity:1});
 const labels=[],fronts=[],billboardLights=[],entranceLights=[],nightCallbacks=[],unit=new THREE.BoxGeometry(1,1,1);
  const box=(g,name,w,h,d,x,y,z,m)=>{const o=new THREE.Mesh(unit,m);o.name=name;o.position.set(x,y,z);o.scale.set(w,h,d);o.castShadow=o.receiveShadow=true;g.add(o);return o;};
  const lit=(color,day,night)=>{const m=new THREE.MeshStandardMaterial({color,emissive:color,emissiveIntensity:day,roughness:.45});billboardLights.push({m,day,night});return m;};
  function displayHousing(g,id,[x,y,z,w,h],metal,color,night,{printed=false}={}){
   const lamp=new THREE.MeshStandardMaterial({color,emissive:color,emissiveIntensity:.04,roughness:.44});
   lamp.userData.nightDriven=true;
   nightCallbacks.push(enabled=>{lamp.emissiveIntensity=enabled?night:.04;});
   const rail=Math.min(.16,h*.065);
   const inset=rail*.5,top=y+h/2-inset,bottom=y-h/2+inset;
   for(const u of[x-w/2+inset,x+w/2-inset])box(g,'display-bezel:'+id,rail,h,.21,u,y,z-.04,metal);
   for(const v of[top,bottom])box(g,'display-bezel:'+id,w,rail,.25,x,v,z-.03,metal);
   const count=Math.max(3,Math.round(w/2.2));
   for(let i=0;i<count;i++){
    const u=x+w*((i+.5)/count-.5);
    box(g,'display-stand-off:'+id,.12,.22,.32,u,bottom+.11,z-.22,metal);
    if(printed){
     box(g,'display-light-bracket:'+id,.085,.08,.38,u,bottom+.05,z+.12,metal);
     box(g,'display-lamp:'+id,.23,.05,.15,u,bottom+.10,z+.28,lamp);
    }else{
     box(g,'display-lamp:'+id,w/count-.075,rail*.23,.025,u,bottom,z+.108,lamp);
     for(const v of[bottom+.17,bottom+.25])box(g,'display-vent:'+id,w/count*.57,.023,.021,u,v,z-.13,metal);
    }
   }
  }
 const clip=(ring,axis,edge,above)=>{const out=[];for(let i=0;i<ring.length;i++){const a=ring[i],b=ring[(i+1)%ring.length],ai=above?a[axis]>=edge:a[axis]<=edge,bi=above?b[axis]>=edge:b[axis]<=edge;if(ai)out.push(a);if(ai!==bi){const t=(edge-a[axis])/(b[axis]-a[axis]);out.push(a.map((v,k)=>v+(b[k]-v)*t));}}return out;};
 const label=(group,id,text,point,{size=2,color='#ffffff',width=text.length*size,...extra}={})=>{const height=extra.height??size*1.5,q=group.localToWorld(new THREE.Vector3(...point)),normal=new THREE.Vector3(0,0,1).transformDirection(group.matrixWorld),quad=[[-width/2,height/2],[width/2,height/2],[width/2,-height/2],[-width/2,-height/2]].map(([x,y])=>group.localToWorld(new THREE.Vector3(point[0]+x,point[1]+y,point[2])).toArray());labels.push({id,ko:text,ja:text,point:q.toArray(),normal:normal.toArray(),quad,width,height,size,color,maxFontSize:160,maxDistance:120,facingThreshold:.08,surfaceLettering:true,fictional:false,...extra});};
 for(const record of [...sourceFronts,...authoredInferredFronts]){
  if(record.id==='narumiya-hirota'||record.id==='kitaebisu'){
   const g=record.id==='kitaebisu'?createKitaebisu(data,heightAt):createNarumiyaCandidate(data,heightAt),implementation=record.id==='kitaebisu'?'namba-glico-kitaebisu.mjs':'namba-glico-narumiya-candidate.mjs';g.name=record.id+'-source-front';g.userData={...g.userData,...record,liveConnected:true,dimensionsEstimated:true};root.add(g);labels.push(...g.userData.labels);nightCallbacks.push(g.userData.setNight);batchAvatarParts(g);fronts.push({id:record.id,buildingId:record.buildingId,ground:g.userData.ground,source:record.source,implementationAssets:[implementation],fullEnvelope:true,qualityReview:'pending',currentAppearanceVerified:false});continue;
  }
   const b=data.buildings.find(b=>b.gmlId===record.buildingId);if(!b)throw Error('참고 입면의 원본 건물이 없습니다');
   if(record.referenceRing){
    const wall=b.surfaces.find(s=>s.kind==='WallSurface'&&s.sourceId===record.replacedSurfaceIds[0]);
    if(JSON.stringify(wall?.rings)!==JSON.stringify([record.referenceRing]))continue;
   }
   const f=record.front??facadeAnchor(b,record.direction,record.pin??b.center),ground=heightAt(f.x+f.nx*.7,f.z+f.nz*.7);if(!Number.isFinite(ground))throw Error('참고 입면 지면이 유효하지 않습니다');
   if(record.id==='nissou-river'&&(ground<record.referenceRing[0][1]||ground+11.8>record.replacedThroughY))continue;
  const g=new THREE.Group();g.name=record.id+'-source-front';g.position.set(f.x+f.nx*.075,ground,f.z+f.nz*.075);g.rotation.y=Math.atan2(f.nx,f.nz);g.userData={...record,status:'unverified',dimensionsEstimated:true,photoTexture:false,front:f};root.add(g);
  const w=f.len-.12,roof=b.baseY+b.height.meters-ground;
  g.updateMatrixWorld(true);const inverse=g.matrixWorld.clone().invert();
  const placeGeo=(name,geo,material)=>{geo.applyMatrix4(inverse);const m=new THREE.Mesh(geo,material);m.name=name;m.castShadow=m.receiveShadow=true;g.add(m);};
  const trimSurface=(normal,part,name,material,sourceId,depth=.13)=>{if(part.length<3)return;const front=part.map(p=>[p[0]+normal.x*depth,p[1],p[2]+normal.z*depth]),face=surfaceGeometry([front]);if(face)placeGeo(name+':'+sourceId,face,material);for(let i=0;i<part.length;i++){const a=part[i],c=part[(i+1)%part.length],side=surfaceGeometry([[front[i],front[(i+1)%part.length],[c[0]+normal.x*.045,c[1],c[2]+normal.z*.045],[a[0]+normal.x*.045,a[1],a[2]+normal.z*.045]]]);if(side)placeGeo(name+'-return:'+sourceId,side,material);}};
      if(record.id==='nippo-silky'||record.id==='pantheon-shinsaibashi'){
       const build=record.id==='nippo-silky'?addNippoSilky:addPantheon;
       build(g,{building:b,ground,roof,box,label,lit,surfaceMaterials});
       fronts.push({id:record.id,buildingId:b.gmlId,ground,height:roof,source:record.source,observedSurfaceIds:record.observedSurfaceIds,currentAppearanceVerified:false});
      }else if(record.id==='fukuho-shinsaibashi'){
      const facadeStone=createWallSkin('stone','#c1b9a8',surfaceMaterials);
      facadeStone.emissive.set('#a48a69');facadeStone.emissiveIntensity=.14;
      const metal=new THREE.MeshStandardMaterial({color:'#929fa1',roughness:.65,metalness:.22});
      const bronze=new THREE.MeshStandardMaterial({color:'#b38b52',emissive:'#ad7233',emissiveIntensity:.14,roughness:.44,metalness:.24});
      const display=lit('#b5793f',.26,.73),strip=lit('#f8ce8e',.25,1.05);
      const upper=new THREE.MeshStandardMaterial({color:'#31494c',roughness:.34,metalness:.17,emissive:'#638381',emissiveIntensity:.15});
      const dark=new THREE.MeshStandardMaterial({color:'#2b2926',roughness:.50,metalness:.24});
      const louver=detailGeometry(fukuhoDisplayLouver);
      for(const s of b.surfaces.filter(s=>s.kind==='WallSurface')){
       const geo=surfaceGeometry(s.rings);if(!geo)continue;
       const normal=new THREE.Vector3().fromBufferAttribute(geo.attributes.normal,0);geo.dispose();
       trimSurface(normal,s.rings[0].slice(0,-1),'fukuho-wall-finish',metal,s.sourceId,.05);
      }
      const side=new THREE.Group();side.name='fukuho-south-frontage';
      side.position.copy(g.worldToLocal(new THREE.Vector3(-57.897,ground,-103.535)));
      side.rotation.y=Math.atan2(-.01736,.99985)-g.rotation.y;g.add(side);
      g.updateMatrixWorld(true);
      for(const [face,span,bays,caption] of [
       [g,w,[[-6.9,'yoshida'],[-2.28,'window'],[2.25,'entry'],[6.77,'window']],'west'],
       [side,16.65,[[-5.35,'display'],[-.37,'window'],[4.62,'window']],'south'],
      ]){
       box(face,'fukuho-stone-podium',span,5.28,.11,0,2.64,.10,facadeStone);
       for(let y=.41;y<5.2;y+=.41)box(face,'fukuho-stone-joint',span,.018,.016,0,y,.161,metal);
       for(const [x,kind] of bays){
        const bw=caption==='west'?3.74:4.26;
        box(face,'fukuho-dark-portal',bw,4.43,.20,x,2.29,.23,dark);
        box(face,'fukuho-brow',bw,.13,.24,x,4.91,.20,dark);
        box(face,'fukuho-brow-light',bw-.12,.033,.09,x,4.84,.30,strip);
        for(const u of [-bw/2+.08,bw/2-.08])box(face,'fukuho-portal-return',.14,4.36,.25,x+u,2.28,.32,dark);
        if(kind==='yoshida'){
         box(face,'fukuho-yoshida-window',bw-.63,2.98,.046,x,1.68,.35,display);
         label(face,'fukuho-yoshida','YOSHIDA',[x,3.91,.38],{width:2.3,height:.44,size:.32,color:'#fff6e7',landmarkSign:true});
        }else if(kind==='entry'){
         box(face,'fukuho-entry-warm-depth',bw-.48,2.88,.045,x,1.58,.347,display);
         box(face,'fukuho-entry-glass',bw-.66,2.76,.055,x,1.56,.381,glass);
         for(const u of [-1,0,1])box(face,'fukuho-entry-stile',.052,2.81,.065,x+u*1.21,1.58,.426,dark);
         for(const u of [-.12,.12])box(face,'fukuho-entry-handle',.04,.55,.07,x+u,1.33,.47,bronze);
         label(face,'fukuho-ap-west','Audemars Piguet',[x,3.92,.38],{width:3.38,height:.48,size:.31,color:'#fff9ed',landmarkSign:true});
        }else if(kind==='display'){
         box(face,'fukuho-neutral-display',bw-.55,3.0,.045,x,1.67,.36,upper);
        }else{
         const glassWidth=bw-.55;
         box(face,'fukuho-display-back',glassWidth,3.0,.044,x,1.67,.35,display);
         box(face,'fukuho-display-case',glassWidth,.51,.10,x,1.10,.47,glass);
         for(const y of [.67,1.64,2.12,2.60,3.08])box(face,'fukuho-display-horizontal',glassWidth,.040,.047,x,y,.469,bronze);
         for(const y of [.40,1.88,2.36,2.84])for(let i=0;i<7;i++){
          const blade=new THREE.Mesh(louver,bronze);blade.name='fukuho-display-louver';
          blade.position.set(x+(i-3)*(glassWidth/7),y,.46);blade.scale.set(glassWidth/7,.47,.038);blade.rotation.z=(i%2?.20:-.16);face.add(blade);
         }
        }
       }
       if(caption==='south')label(face,'fukuho-ap-south','Audemars Piguet',[-.37,3.92,.38],{width:3.7,height:.48,size:.33,color:'#fff9ed',landmarkSign:true});
       const pitch=(21.6718-ground-5.28)/6,bayCount=caption==='west'?19:15;
       for(let floor=0;floor<6;floor++){
        const y=5.28+(floor+.5)*pitch;
        box(face,'fukuho-upper-glazing',span-.20,pitch*.62,.06,0,y,.12,upper);
        for(const dy of [-1,1])box(face,'fukuho-upper-horizontal-rail',span-.13,.055,.09,0,y+dy*pitch*.31,.156,metal);
        for(let i=0;i<=bayCount;i++)box(face,'fukuho-upper-mullion',.065,pitch*.64,.07,(i/bayCount-.5)*(span-.20),y,.166,metal);
       }
      }
      const clock=new THREE.Mesh(new THREE.CylinderGeometry(.40,.40,.13,12),steel);
      clock.name='fukuho-corner-clock';clock.rotation.x=Math.PI/2;clock.position.set(8.66,4.1,.53);g.add(clock);
      const dial=new THREE.Mesh(new THREE.CircleGeometry(.35,20),lit('#638a9f',.20,.63));
      dial.name='fukuho-clock-dial';dial.position.set(8.66,4.1,.605);g.add(dial);
      box(g,'fukuho-clock-mount',.27,.11,.54,8.66,4.10,.23,steel);
      for(const [length,angle] of [[.22,1.0],[.29,-1.03]])box(g,'fukuho-clock-hand',.019,length,.017,8.66-Math.sin(angle)*length*.27,4.10+Math.cos(angle)*length*.27,.623,limestone).rotation.z=angle;
      fronts.push({id:record.id,buildingId:b.gmlId,height:roof,ground,source:record.source,fullEnvelope:true,observedWalls:record.observedWalls,currentAppearanceVerified:false});
     }else if(record.id==='mittsu-royal'||record.id==='mittsu-makotoya'){
      const royal=record.id==='mittsu-royal';
      const skin=createWallSkin('stone',royal?'#806966':'#797263',surfaceMaterials);
      const frame=new THREE.MeshStandardMaterial({color:'#392e27',roughness:.6,metalness:.21});
      skin.emissive.copy(skin.color);
      skin.emissiveIntensity=.12;
      frame.emissive.copy(frame.color);
      frame.emissiveIntensity=.11;
      const warm=lit('#c48e4d',.12,.65),paper=lit('#eee0b2',.22,.70);
      for(const s of b.surfaces.filter(s=>s.kind==='WallSurface')){
       const geo=surfaceGeometry(s.rings);if(!geo)continue;
       const normal=new THREE.Vector3().fromBufferAttribute(geo.attributes.normal,0);geo.dispose();
       trimSurface(normal,s.rings[0].slice(0,-1),record.id+'-stone',skin,s.sourceId,.055);
      }
      if(royal){
       const fascia=new THREE.Mesh(detailGeometry(royalFascia),frame);
       fascia.name='mittsu-royal-chamfered-fascia';fascia.position.set(0,3.58,.23);fascia.scale.set(w,.82,.71);g.add(fascia);
       const ribbon=new THREE.MeshStandardMaterial({color:'#504346',roughness:.48,metalness:.22});
       for(const y of [4.8,6.55,8.25])box(g,'mittsu-royal-stone-ribbon',w,.64,.045,0,y,.042,ribbon);
       for(const y of [10,12,14.18,16.26,18.24,20.2])box(g,'mittsu-royal-tower-ribbon',6.72,.63,.05,-2.08,y,.063,ribbon);
       for(const x of [-7.17,-4.13,-.68,3.22,6.73]){
        box(g,'mittsu-royal-stone-pier',.19,3.25,.26,x-1.38,1.625,.095,skin);
        box(g,'mittsu-royal-store-recess',2.74,2.92,.07,x,1.49,.11,frame);
        box(g,'mittsu-royal-store-light',2.37,.087,.15,x,2.90,.29,warm);
        if(x===-7.17){
         for(let y=.18;y<2.49;y+=.12)box(g,'mittsu-royal-shutter-rib',2.33,.036,.11,x,y,.22,steel);
        }else{
         box(g,'mittsu-royal-entry-glass',2.4,2.52,.065,x,1.31,.21,glass);
         for(const u of [-1.18,0,1.18])box(g,'mittsu-royal-entry-frame',.065,2.53,.12,x+u,1.31,.26,steel);
        }
       }
       box(g,'mittsu-royal-directory',.58,1.76,.13,-3.14,1.35,.34,blue);
       for(const [i,color] of ['#d4a7f0','#5498cc','#f7a972','#b69cc9'].entries())box(g,'mittsu-royal-directory-panel',.48,.28,.027,-3.14,1.92-i*.37,.423,lit(color,.16,.72));
       const red=lit('#b42357',.25,1.08),blueEnd=lit('#2347a8',.18,.91);
       const signX=-5.17,signY=10.37,signZ=.95;
       box(g,'mittsu-royal-blade-case',.31,5.09,1.02,signX,signY,signZ,frame);
       for(const y of [8.15,12.62])box(g,'mittsu-royal-sign-arm',.15,.13,1.0,signX,y,.42,steel);
       for(const side of [-1,1]){
        const end=new THREE.Group();end.position.set(signX+side*.162,signY,signZ);end.rotation.y=side*Math.PI/2;g.add(end);
        box(end,'mittsu-royal-blade-red',.86,3.83,.03,0,-.10,0,red);
        box(end,'mittsu-royal-blade-head',.86,.61,.03,0,2.11,0,blueEnd);
        box(end,'mittsu-royal-blade-foot',.86,.23,.03,0,-2.14,0,blueEnd);
        label(end,side<0?'mittsu-royal-blade':'mittsu-royal-blade-east','ロイヤルビル',[0,-.10,.018],{vertical:true,width:.66,height:3.54,size:.54,landmarkSign:true});
        label(end,'mittsu-royal-nippo-'+side,'NIPPO',[0,2.11,.018],{width:.74,height:.35,size:.15,landmarkSign:true});
       }
       box(g,'mittsu-royal-lower-display',.22,2.72,.83,signX,6.06,.83,frame);
       for(const side of [-1,1])box(g,'mittsu-royal-lower-display-light',.025,2.47,.69,signX+side*.117,6.06,.83,warm);
      }else{
       const timber=new THREE.MeshStandardMaterial({color:'#ba8751',roughness:.82});
       box(g,'mittsu-makotoya-lower-wall',w,4.7,.12,0,2.35,.075,skin);
       box(g,'mittsu-makotoya-entry-frame',1.81,2.54,.21,.57,1.35,.20,frame);
       box(g,'mittsu-makotoya-door',1.31,2.15,.12,.57,1.28,.34,glass);
       for(const x of [-.14,1.28])box(g,'mittsu-makotoya-door-stile',.10,2.22,.22,x,1.30,.38,timber);
       box(g,'mittsu-makotoya-door-handle',.055,.40,.11,.88,1.24,.46,steel);
       box(g,'mittsu-makotoya-main-plaque',3.31,1.13,.24,.61,3.75,.26,timber);
       box(g,'mittsu-makotoya-main-plaque-inset',2.96,.85,.033,.61,3.75,.397,warm);
       label(g,'mittsu-makotoya-wordmark','まこと屋',[.61,3.75,.42],{width:2.74,height:.66,size:.55,color:'#241b18',landmarkSign:true});
       box(g,'mittsu-makotoya-menu-case',.84,1.71,.18,1.92,1.08,.25,timber);
       box(g,'mittsu-makotoya-menu-paper',.68,1.51,.04,1.92,1.08,.36,paper);
       box(g,'mittsu-makotoya-lantern',1.13,1.37,.29,-.80,1.01,.31,paper);
       label(g,'mittsu-makotoya-lantern-lettering','ラーメン',[-.8,1.01,.474],{vertical:true,width:.41,height:1.15,size:.27,color:'#922525',landmarkSign:true});
       const hood=new THREE.Mesh(detailGeometry(makotoyaTileHood),frame);
       hood.name='mittsu-makotoya-lantern-hood';hood.position.set(-.8,1.98,.32);hood.scale.set(1.44,.34,.53);g.add(hood);
       for(const x of [-1.38,-1.09,-.8,-.51,-.22])box(g,'mittsu-makotoya-hood-tile',.024,.035,.53,x,2.01,.32,timber).rotation.x=.50;
       const red=lit('#b92623',.18,.82);
       box(g,'mittsu-makotoya-blade-case',.19,1.76,.67,-1.35,3.71,.48,red);
       for(const side of [-1,1]){
        const end=new THREE.Group();end.position.set(-1.35+side*.10,3.71,.48);end.rotation.y=side*Math.PI/2;g.add(end);
        box(end,'mittsu-makotoya-blade-paper',.52,1.53,.03,0,0,0,paper);
        label(end,'mittsu-makotoya-blade-'+side,'ラーメン',[0,0,.02],{vertical:true,width:.42,height:1.37,size:.30,color:'#9b201b',landmarkSign:true});
       }
       box(g,'mittsu-makotoya-upper-sill',w-.16,.13,.18,0,4.75,.12,frame);
       for(const x of [-1.47,1.44]){
        box(g,'mittsu-makotoya-upper-frame',1.21,1.24,.13,x,5.81,.099,frame);
        box(g,'mittsu-makotoya-upper-glass',1.02,1.01,.027,x,5.81,.176,glass);
        box(g,'mittsu-makotoya-upper-mullion',.041,1.03,.046,x,5.81,.197,frame);
       }
       addMakotoyaDetails(g,{box,label,lit,width:w});
      }
      fronts.push({id:record.id,buildingId:b.gmlId,height:roof,ground,source:record.source,fullEnvelope:true,observedWall:record.observedWall,currentAppearanceVerified:false});
      }else if(record.id==='nissou-river'){
       const cap=record.replacedThroughY-ground;
       const masonry=createWallSkin('stone','#b8ac97',surfaceMaterials);
       const frame=new THREE.MeshStandardMaterial({color:'#c6bdab',metalness:.28,roughness:.43});
       const dark=new THREE.MeshStandardMaterial({color:'#252725',roughness:.58});
       const red=lit('#7d2928',.035,.25),warm=lit('#ffe0a9',.12,1.15);
       const panes=[lit('#253837',.025,.11),lit('#435857',.04,.17),lit('#74634c',.06,.32)];
       box(g,'nissou-river-stone',w,cap,.13,0,cap/2,.027,masonry);
       box(g,'nissou-river-stone-cap',w,.13,.28,0,cap-.085,.105,masonry);
       const span=w-.59;
       for(const [y,h] of [[1.24,2.12],[4.16,1.55],[7.37,1.68],[10.76,1.84]]){
        box(g,'nissou-river-window-reveal',span,h+.13,.067,0,y,.112,dark);
        for(let i=0;i<5;i++){
         const bay=span/5,x=(i-2)*bay;
         box(g,'nissou-river-window',bay-.058,h,.045,x,y,.164,panes[(i+Math.round(y))%panes.length]);
         box(g,'nissou-river-mullion',.057,h+.11,.088,x-bay*.5,y,.181,frame);
        }
        box(g,'nissou-river-mullion',.057,h+.11,.088,span/2,y,.181,frame);
        for(const side of [-1,1])box(g,'nissou-river-window-rail',span+.08,.063,.107,0,y+side*h*.5,.184,frame);
        box(g,'nissou-river-sill',span+.18,.10,.24,0,y-h*.5-.080,.137,masonry);
       }
       box(g,'nissou-river-awning',span,.12,.33,0,2.36,.212,dark);
       box(g,'nissou-river-awning-light',span*.91,.024,.04,0,2.30,.326,warm);
       for(const x of [-span*.13,span*.13]){
        box(g,'nissou-river-door-stile',.056,2.17,.074,x,1.26,.204,frame);
        box(g,'nissou-river-door-pull',.035,.35,.067,x*.81,1.16,.246,dark);
       }
       const nameY=(cap+11.77)/2;
       box(g,'nissou-river-building-plaque',span*.79,.51,.086,0,nameY,.151,dark);
       label(g,'nissou-river-building-name','日総四国ビル',[0,nameY,.203],{width:span*.69,height:.39,size:.28,color:'#e7d8b7',textureLettering:true,landmarkSign:true,placementEstimated:true});
       for(const [id,y,h,text] of [['hong-kong',2.75,.68,'香港飯店 0410'],['long-dinh-low',5.69,1.22,'LONG DINH'],['long-dinh-high',8.99,1.04,'LONG DINH']]){
        box(g,'nissou-river-sign-frame',span+.13,h+.065,.14,0,y,.156,dark);
        box(g,'nissou-river-'+id+'-case',span,h,.11,0,y,.224,red);
        const split=id==='long-dinh-low';
        label(g,'nissou-river-'+id,text,[0,y+(split?.17:0),.284],{width:span*.90,height:h*.70,size:.52,color:id==='hong-kong'?'#fff5dd':'#ffdb75',textureLettering:true,landmarkSign:true});
        if(split)label(g,'nissou-river-dining-caption','VIETNAM RESTAURANT',[0,y-.32,.285],{width:span*.90,height:.23,size:.19,color:'#fff5dd',textureLettering:true,landmarkSign:true});
       }
       fronts.push({id:record.id,buildingId:b.gmlId,ground,height:cap,source:record.source,fullEnvelope:false,observedSurfaceIds:record.replacedSurfaceIds,currentAppearanceVerified:false});
      }else if(record.id==='nissou-souemoncho'){
     const wall=b.surfaces.find(s=>s.sourceId===record.replacedSurfaceIds[0]);
     if(!wall){root.remove(g);continue;}
     const limestone=createWallSkin('stone','#a49277',surfaceMaterials);
     const frame=new THREE.MeshStandardMaterial({color:'#332b2a',metalness:.52,roughness:.52});
     const dark=lit('#4d211e',.025,.27),red=lit('#981f28',.052,.62);
     const north=clip(wall.rings[0].slice(0,-1),1,record.replacedThroughY,false);
     trimSurface(new THREE.Vector3(f.nx,0,f.nz),north,'nissou-north-stone-trim',limestone,wall.sourceId,.24);
     box(g,'nissou-north-storefront',w-.33,2.74,.17,0,1.41,.25,frame);
     box(g,'nissou-north-glazing',w-.62,2.20,.09,0,1.29,.37,glass);
     for(const x of [-w*.37,-w*.11,w*.16,w*.37])box(g,'nissou-north-mullion',.09,2.30,.13,x,1.31,.41,frame);
     box(g,'nissou-street-red-fascia',w-.58,.63,.26,0,2.83,.37,red);
     label(g,'g100-nissou-street-sign','香港飯店 0410',[.1,2.83,.514],{width:4.6,height:.45,size:.36,landmarkSign:true});
     for(const y of [5.15,8.13]){
      const arc=new THREE.CylinderGeometry(1.49,1.49,2.43,10,1,true,-.69,1.38);
      const bay=new THREE.Mesh(arc,glass);
      bay.name='nissou-bowed-upper-glass';bay.position.set(.55,y,-.75);g.add(bay);
      for(const theta of [-.68,-.45,-.23,0,.23,.45,.68])box(g,'nissou-bay-mullion',.065,2.43,.065,.55+1.503*Math.sin(theta),y,-.75+1.503*Math.cos(theta),frame);
     }
     const blade=new THREE.Group();
     blade.position.set(w*.23,0,.82);blade.rotation.y=Math.PI/2;g.add(blade);
     const back=new THREE.Mesh(detailGeometry(bladeCase),frame);
     back.name='nissou-blender-blade-case';back.position.set(0,6.25,0);back.scale.set(1.37,5.15,.22);blade.add(back);
     for(const [name,y,h,m] of [['head',8.30,.92,frame],['long-dinh',6.81,1.93,dark],['hong-kong',4.63,2.08,red]])box(blade,'nissou-blade-'+name,1.27,h,.05,0,y,.118,m);
     label(blade,'g100-nissou-building','日総四国ビル',[0,8.30,.151],{width:1.13,height:.38,size:.19,landmarkSign:true});
     label(blade,'g100-nissou-long-dinh','LONG DINH',[0,7.12,.151],{width:1.16,height:.40,size:.22,color:'#ffe147',landmarkSign:true});
     label(blade,'g100-nissou-vietnam','VIET NAM',[0,6.52,.151],{width:1.04,height:.23,size:.14,landmarkSign:true});
     for(const [index,character] of [...'香港飯店'].entries())
      label(blade,index===0?'g100-nissou-hong-kong':'g100-nissou-red-'+index,character,[0,5.30-index*.39,.151],{width:.67,height:.38,size:.32,landmarkSign:true});
     fronts.push({id:record.id,buildingId:b.gmlId,ground,height:roof,source:record.source,fullEnvelope:false,qualityReview:'pending',currentAppearanceVerified:false});
    }else if(record.id==='sanrio-namba'){
     const [,bottom,right,top]=record.frontOpenings[0],span=right*2;
     const tile=createWallSkin('stone','#aaa59f',surfaceMaterials);
     const plaster=new THREE.MeshStandardMaterial({color:'#baaa95',roughness:.83,emissive:'#e5ceb0',emissiveIntensity:.04});
     const display=new THREE.MeshStandardMaterial({color:'#8a5f58',roughness:.62,emissive:'#c38876',emissiveIntensity:.04});
     const packs=['#c59690','#dcc7a9','#aaa0bb','#d1bca5'].map(color=>new THREE.MeshStandardMaterial({color,roughness:.74,emissive:color,emissiveIntensity:.04}));
     nightCallbacks.push(value=>{for(const mat of [plaster,display,...packs])mat.emissiveIntensity=value?.22:.04;});
     const ribs=new THREE.MeshStandardMaterial({color:'#34302e',metalness:.34,roughness:.65});
     const frame=new THREE.MeshStandardMaterial({color:'#605a58',metalness:.52,roughness:.43});
     for(const side of [-1,1]){
      box(g,'sanrio-stone-pier',.48,6.66,.16,side*(right+.23),3.33,.005,tile);
      box(g,'sanrio-entry-reveal',.065,top,1.45,side*right,top/2,-.68,plaster);
     }
     box(g,'sanrio-threshold',span,.045,1.48,0,bottom-.0225,-.70,tile);
     box(g,'sanrio-shallow-display-back',span,top,.08,0,top/2,-1.39,plaster);
     box(g,'sanrio-entry-soffit',span,.09,1.48,0,top,-.69,plaster);
     const lighting=lit('#fff0d9',.15,1.0);
     for(const x of [-1.95,0,1.95])box(g,'sanrio-ceiling-light',.73,.034,.26,x,top-.056,-.97,lighting);
     for(const side of [-1,1]){
      box(g,'sanrio-display-base',1.25,.66,.53,side*2.12,.33,-.88,display);
      box(g,'sanrio-display-top',1.29,.05,.56,side*2.12,.66,-.88,plaster);
      for(let j=0;j<4;j++)box(g,'sanrio-display-pack',.19,.21,.18,side*2.12+(j-1.5)*.23,.79,-.73,packs[j]);
     }
     const fascia=new THREE.Mesh(detailGeometry(sanrioFascia),ribs);
     fascia.name='sanrio-blender-fascia';fascia.position.set(0,3.62,.07);fascia.scale.set(span+.08,1.31,.16);g.add(fascia);
     const paneWidth=span/6,windowBottom=4.27,windowHeight=2.39,windowY=windowBottom+windowHeight/2;
     const paneMaterials=['#52799b','#7395b7','#82a7bf'].map(color=>lit(color,.025,.17));
     for(let i=0;i<6;i++){
      const x=-right+(i+.5)*paneWidth;
      box(g,'sanrio-upper-pane',paneWidth-.075,windowHeight-.11,.05,x,windowY,.072,paneMaterials[i%3]);
      box(g,'sanrio-upper-graphite-transom',paneWidth-.075,.66,.049,x,windowY+.81,.086,glass);
      box(g,'sanrio-glazing-mullion',.065,windowHeight,.15,x-paneWidth/2,windowY,.095,frame);
     }
     box(g,'sanrio-glazing-mullion',.065,windowHeight,.15,right,windowY,.095,frame);
     for(const y of [windowBottom,windowBottom+windowHeight])box(g,'sanrio-glazing-rail',span+.065,.07,.15,0,y,.095,frame);
     label(g,'g100-sanrio-name','Sanrio',[0,3.80,.164],{size:.54,width:3.10,height:.63,color:'#fff8ea',landmarkSign:true});
     label(g,'g100-sanrio-gift-gate','GIFT GATE',[0,3.30,.164],{size:.23,width:2.08,height:.25,color:'#fff8ea',landmarkSign:true});
     fronts.push({id:record.id,buildingId:b.gmlId,ground,height:roof,source:record.source,lowerStoreysReferenced:record.lowerStoreysReferenced,qualityReview:'pending',currentAppearanceVerified:false,implementationAssets:['namba-glico-100m-specific.mjs','assets/namba-map/blender-street-details.mjs']});
    }else if(record.id==='popmart-namba'){
    const faces=Object.entries(record.observedWalls).map(([side,id])=>[side,b.surfaces.find(s=>s.kind==='WallSurface'&&s.sourceId===id)]);
    if(faces.some(([,s])=>!s)){root.remove(g);continue;}
    const frame=new THREE.MeshStandardMaterial({color:'#e8e3da',roughness:.58}),gold=lit('#be9124',.04,.25),light=lit('#ffdda0',.10,.82),red=lit('#b12633',.025,.32),clear=new THREE.MeshStandardMaterial({color:'#edcf7b',transparent:true,opacity:.13,depthWrite:false,roughness:.24});
    const heartGeo=detailGeometry(heartMesh);
    for(const [side,surface] of faces){
     const geom=surfaceGeometry(surface.rings),n=new THREE.Vector3().fromBufferAttribute(geom.attributes.normal,0);geom.dispose();
     const t=new THREE.Vector3(n.z,0,-n.x),ring=surface.rings[0],a=new THREE.Vector3(...ring[0]),us=ring.map(p=>t.dot(new THREE.Vector3(...p).sub(a))),lo=Math.min(...us),hi=Math.max(...us);
     const span=side==='south'?Math.min(5.7,hi-lo):hi-lo,w=span-.04,h=6.10,mid=side==='south'?hi-span/2:(lo+hi)/2;
     a.addScaledVector(t,mid).addScaledVector(n,.055);a.y=ground;
     const face=new THREE.Group();face.name='popmart-'+side;face.userData.sourceId=surface.sourceId;face.position.copy(g.worldToLocal(a));face.rotation.y=Math.atan2(n.x,n.z)-g.rotation.y;g.add(face);
     const B=(name,ww,hh,d,x,y,z,m)=>box(face,'popmart-'+name,ww,hh,d,x,y,z,m);
     B('backing',w,h,.07,0,h/2,.03,frame);
     for(const x of[-w/2+.065,w/2-.065])B('jamb',.13,h,.30,x,h/2,.15,frame);
     B('head',w,.34,.30,0,h-.17,.15,frame);
     if(side==='corner'){
      B('gold-display-wall',w-.26,5.48,.05,0,2.97,.10,gold);
      for(let row=0;row<10;row++)for(let col=0;col<7;col++){const o=new THREE.Mesh(heartGeo,(row+col)%2?light:gold);o.name='popmart-heart-relief';o.position.set((col-3)*(w-.56)/7,.65+row*.5,.155);face.add(o);}
      B('display-plinth',w-.25,.25,.34,0,.18,.21,light);B('display-glass',w-.30,5.38,.018,0,2.98,.39,clear);
      for(const x of[-w*.40,w*.40])B('display-glass-joint',.022,5.43,.035,x,2.98,.40,steel);
     }else if(side==='east'){
      B('entry-recess',w*.44,3.12,.08,-w*.20,1.60,.10,darkStone);
      B('door-reveal',w*.37,2.94,.12,-w*.20,1.59,.19,glass);
      B('lower-display',w*.39,2.77,.09,w*.25,1.56,.20,gold);
      B('upper-display',w-.29,1.77,.09,0,4.76,.20,glass);
      for(const x of[0,w*.46])B('window-mullion',.065,1.85,.12,x,4.76,.26,frame);
      B('sign-case',w-.22,.76,.30,0,3.54,.17,frame);
      label(face,'g100-popmart-entrance','POP MART',[-w*.20,3.54,.34],{size:.33,height:.62,width:w*.45,color:'#fff6d9',landmarkSign:true});
     }else{
      for(const x of[-w*.23,w*.23]){B('side-window',w*.40,2.44,.08,x,1.52,.16,glass);B('side-window-sill',w*.40,.10,.15,x,.27,.21,gold);}
      B('red-sign-case',w*.53,.87,.18,0,4.56,.15,red);
      label(face,'g100-popmart-south','POP MART',[0,4.56,.26],{size:.41,height:.69,width:w*.46,color:'#fff0e2',landmarkSign:true});
     }
    }
    fronts.push({id:record.id,buildingId:b.gmlId,height:roof,ground,source:record.source,observedWalls:record.observedWalls,fullEnvelopeVerified:false,qualityReview:'pending',currentAppearanceVerified:false,implementationAssets:['namba-glico-100m-specific.mjs']});
   }else if(record.id==='mitsuru-honten'){
    const signStart=labels.length;
   const wall=createWallSkin('metal','#252d2b',surfaceMaterials),timber=new THREE.MeshStandardMaterial({color:'#a77d53',roughness:.79}),red=lit('#a92c37',.015,.24),ivory=lit('#d5cfb8',.015,.19),cow=new THREE.MeshStandardMaterial({color:'#292721',roughness:.59}),muzzle=new THREE.MeshStandardMaterial({color:'#62584b',roughness:.68}),horn=new THREE.MeshStandardMaterial({color:'#c4b18d',roughness:.6}),skin=new THREE.MeshStandardMaterial({color:'#9a6b49',roughness:.68}),runBrown=new THREE.MeshStandardMaterial({color:'#6c4935',roughness:.7}),sky=lit('#08768e',.025,.22),track=new THREE.MeshStandardMaterial({color:'#814d3b',roughness:.84}),green=lit('#248c53',.025,.30),cyan=lit('#2c7393',.02,.25),gold=new THREE.MeshStandardMaterial({color:'#aa9055',metalness:.35,roughness:.55}),sphere=new THREE.SphereGeometry(1,18,12),cylinder=new THREE.CylinderGeometry(1,1,1,12);
   const oval=(parent,name,rx,ry,rz,x,y,z,material)=>{const m=new THREE.Mesh(sphere,material);m.name=name;m.scale.set(rx,ry,rz);m.position.set(x,y,z);parent.add(m);return m;};
   const limb=(parent,name,a,b,r,material)=>{const av=new THREE.Vector3(...a),bv=new THREE.Vector3(...b),m=new THREE.Mesh(cylinder,material);m.name=name;m.position.copy(av).add(bv).multiplyScalar(.5);m.scale.set(r,av.distanceTo(bv),r);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),bv.sub(av).normalize());parent.add(m);return m;};
   for(const surface of b.surfaces){const geo=surfaceGeometry(surface.rings);if(!geo)continue;if(surface.kind==='RoofSurface'){geo.translate(0,.012,0);placeGeo('mitsuru-original-roof:'+surface.sourceId,geo,wall);continue;}if(surface.kind!=='WallSurface'){geo.dispose();continue;}const n=new THREE.Vector3().fromBufferAttribute(geo.attributes.normal,0);geo.dispose();const ring=surface.rings[0].slice(0,-1),cut=(lo,hi)=>clip(clip(ring,1,lo,true),1,hi,false);trimSurface(n,ring,'mitsuru-original-envelope',wall,surface.sourceId,.055);if(Math.abs(n.z)<.8)continue;const lo=Math.min(...ring.map(p=>p[0])),hi=Math.max(...ring.map(p=>p[0]));for(const y of(n.z>0?[14.65,17.6]:[1.0,4.0,20.0])){if(y+2.05>roof-.3)continue;for(let x=lo+.55;x<hi-1.5;x+=2.55){const part=clip(clip(cut(ground+y,ground+y+1.85),0,x,true),0,Math.min(x+1.8,hi-.35),false);trimSurface(n,part,'mitsuru-upper-window',glass,surface.sourceId,.13);trimSurface(n,clip(clip(cut(ground+y+.89,ground+y+.95),0,x,true),0,Math.min(x+1.8,hi-.35),false),'mitsuru-window-transom',steel,surface.sourceId,.18);}}for(const y of[3.1,14.2,17.1,20.4])if(y<roof-.2)trimSurface(n,cut(ground+y,ground+y+.10),'mitsuru-floor-band',steel,surface.sourceId,.15);}
   box(g,'mitsuru-timber-back',w-.25,10.5,.15,0,8.55,.19,timber);for(let x=-w/2+.2;x<w/2-.1;x+=.105)box(g,'mitsuru-timber-slat',.040,10.38,.16,x,8.55,.35,timber);for(const x of[-w/2+.06,w/2-.06])box(g,'mitsuru-timber-frame',.15,10.75,.26,x,8.55,.31,timber);for(const y of[3.20,13.90])box(g,'mitsuru-timber-lintel',w,.16,.28,0,y,.31,timber);
   oval(g,'mitsuru-south-kimono',1.38,1.55,.79,0,8.75,1.03,red);for(const side of[-1,1]){oval(g,'mitsuru-south-kneeling-leg',.85,.4,.85,side*.64,7.5,1.10,red);limb(g,'mitsuru-south-sleeve',[side*1.04,9.37,1.0],[side*1.70,8.04,1.38],.47,red);limb(g,'mitsuru-south-sleeve-cuff',[side*1.70,8.04,1.38],[side*1.23,7.33,1.83],.37,red);oval(g,'mitsuru-south-hand',.34,.19,.38,side*.98,7.30,1.96,cow);const collar=box(g,'mitsuru-south-white-collar',.21,1.4,.10,side*.35,9.55,1.78,ivory);collar.rotation.z=-side*.46;for(let i=0;i<5;i++)box(g,'mitsuru-south-kimono-weave',.17,.52,.08,side*(.55+(i%2)*.31),7.45+i*.40,1.79,ivory);}
   box(g,'mitsuru-south-obi',2.45,.44,.12,0,7.49,1.80,gold);oval(g,'mitsuru-south-cow-head',.92,1.15,.77,0,11.10,1.08,cow);oval(g,'mitsuru-south-cow-muzzle',.64,.40,.43,0,10.47,1.77,muzzle);for(const side of[-1,1]){oval(g,'mitsuru-south-cow-ear',.40,.20,.15,side*.98,11.60,1.14,cow);limb(g,'mitsuru-south-cow-horn',[side*.55,11.95,1.07],[side*.75,12.38,1.03],.11,horn);oval(g,'mitsuru-south-cow-horn-tip',.09,.12,.09,side*.75,12.38,1.03,horn);oval(g,'mitsuru-south-cow-eye',.12,.095,.06,side*.53,11.30,1.78,ivory);oval(g,'mitsuru-south-cow-pupil',.045,.065,.035,side*.53,11.30,1.83,cow);oval(g,'mitsuru-south-cow-nostril',.12,.07,.035,side*.29,10.49,2.18,cow);}
   const sculpture=new THREE.Group();sculpture.name='mitsuru-south-cow';for(const m of [...g.children])if(m.isMesh&&/^mitsuru-south-(?:cow|kimono|kneeling|sleeve|hand|white-collar|obi)/.test(m.name))sculpture.add(m);g.add(sculpture);const cowBox=new THREE.Box3().setFromObject(sculpture,true),cowBottom=cowBox.min.y-ground,cowScale=record.southCowHeight/(cowBox.max.y-cowBox.min.y);sculpture.scale.y=cowScale;sculpture.position.y=cowBottom*(1-cowScale);
   box(g,'mitsuru-south-platform',4.55,.30,1.72,0,6.93,1.15,wall);for(const x of[-1.65,1.65]){const support=box(g,'mitsuru-platform-brace',.10,1.03,.10,x,6.40,.80,steel);support.rotation.x=-.6;}
   label(g,'full-map-mitsuru-south-dotonbori','道頓堀',[-1.60,5.55,.47],{ko:'도톤보리',size:.38,width:1.7,color:'#e1d3b7'});label(g,'full-map-mitsuru-south-name','みつる',[.20,4.87,.48],{ko:'미츠루',size:1.16,width:4.4,color:'#e1d3b7'});label(g,'full-map-mitsuru-south-honten','総本店',[.1,3.84,.47],{ko:'총본점',size:.38,width:1.6,color:'#e1d3b7'});
   box(g,'mitsuru-familymart-panel',w,1.0,.25,0,2.62,.30,ivory);box(g,'mitsuru-familymart-green',w,.24,.04,0,3.00,.45,green);box(g,'mitsuru-familymart-blue',w,.14,.04,0,2.18,.45,cyan);label(g,'full-map-mitsuru-familymart','FamilyMart',[0,2.62,.45],{ko:'패밀리마트',size:.52,width:4.8,color:'#285e82'});for(const x of[-2.8,-.9,1.0,2.9]){box(g,'mitsuru-familymart-door',1.8,2.0,.12,x,1.05,.23,glass);for(const dx of[-.90,.9])box(g,'mitsuru-familymart-jamb',.055,2.04,.13,x+dx,1.05,.32,steel);}for(const y of[.08,2.03])box(g,'mitsuru-familymart-crossbar',w,.07,.14,0,y,.33,steel);for(const x of[-.5,.5])box(g,'mitsuru-familymart-handle',.035,.50,.08,x,1.15,.36,steel);
   const nf=record.riverFront,ng=new THREE.Group();ng.name='mitsuru-river-ad';ng.position.copy(g.worldToLocal(new THREE.Vector3(nf.x+nf.nx*.075,ground,nf.z+nf.nz*.075)));ng.rotation.y=Math.atan2(nf.nx,nf.nz)-g.rotation.y;g.add(ng);
   box(ng,'mitsuru-north-11m-panel',w,11,.20,0,13.3,.15,sky);box(ng,'mitsuru-north-track',w*.65,8.4,.03,0,12,.265,track);for(const side of[-1,1]){box(ng,'mitsuru-north-ad-frame',.16,11.20,.25,side*w/2,13.3,.18,steel);for(let i=0;i<5;i++){box(ng,'mitsuru-north-road-line',.07,.65,.03,side*1.10,8.5+i*1.45,.30,ivory);const h=1.1+(i%3)*.55;box(ng,'mitsuru-north-city-relief',.77,h,.06,side*(2.3+(i%2)*.65),8.8+i*1.45,.30,i%2?gold:ivory);}}for(const y of[7.72,18.88])box(ng,'mitsuru-north-ad-lintel',w,.16,.25,0,y,.18,steel);
   oval(ng,'mitsuru-north-runner-shirt',1.0,1.65,.23,0,12.87,.47,ivory);box(ng,'mitsuru-north-runner-shorts',1.95,.85,.14,0,11.28,.49,ivory);oval(ng,'mitsuru-north-runner-head',.60,.84,.19,0,15.27,.51,runBrown);oval(ng,'mitsuru-north-runner-muzzle',.43,.24,.10,0,14.88,.70,skin);
   for(const side of[-1,1]){limb(ng,'mitsuru-north-runner-upperarm',[side*.84,14.06,.48],[side*1.81,15.00,.48],.25,skin);limb(ng,'mitsuru-north-runner-forearm',[side*1.81,15.00,.48],[side*2.91,16.35,.48],.21,skin);oval(ng,'mitsuru-north-runner-fist',.25,.32,.15,side*2.93,16.49,.49,skin);limb(ng,'mitsuru-north-runner-strap',[side*.53,14.17,.59],[side*.71,12.93,.59],.10,ivory);oval(ng,'mitsuru-north-runner-ear',.26,.12,.07,side*.63,15.40,.56,runBrown);limb(ng,'mitsuru-north-runner-horn',[side*.41,15.83,.54],[side*.65,16.08,.54],.06,horn);oval(ng,'mitsuru-north-runner-eye',.07,.055,.025,side*.28,15.40,.72,ivory);}
   limb(ng,'mitsuru-north-runner-thigh',[-.53,10.97,.48],[-.65,9.62,.49],.36,skin);limb(ng,'mitsuru-north-runner-shin',[-.65,9.62,.49],[-.15,8.42,.49],.23,skin);oval(ng,'mitsuru-north-runner-shoe',.28,.48,.13,-.10,8.23,.52,runBrown);limb(ng,'mitsuru-north-runner-thigh',[.50,10.96,.48],[.70,11.45,.49],.36,skin);limb(ng,'mitsuru-north-runner-shin',[.70,11.45,.49],[1.12,10.18,.49],.23,skin);oval(ng,'mitsuru-north-runner-shoe',.24,.39,.12,1.14,10.03,.52,runBrown);ng.updateWorldMatrix(true,true);
   label(ng,'full-map-mitsuru-north-name','みつる',[.2,17.8,.30],{ko:'미츠루',size:.98,width:4.6,color:'#182625'});label(ng,'full-map-mitsuru-north-dotonbori','道頓堀',[-2.99,17.62,.30],{ko:'도톤보리',size:.35,width:1.3,color:'#182625'});label(ng,'full-map-mitsuru-north-runner-number','326',[0,12.80,.72],{size:.45,width:1.22,color:'#8e2f35'});
    for(const sign of labels.slice(signStart))sign.originalLettering=true;
    g.userData.referenceScope='2025 release description / north supplied illustration + south street photo; proportions and upper floors inferred';fronts.push({id:record.id,buildingId:b.gmlId,height:roof,ground,source:record.source,fullEnvelope:true,implementationAssets:['namba-glico-100m-specific.mjs'],qualityReview:'pending',currentAppearanceVerified:false});
  }
  else if(record.id==='shitenno-dotonbori'){
   const black=createWallSkin('metal','#242725',surfaceMaterials),red=lit('#a92f28',.025,.35),orange=lit('#a95b38',.015,.22),green=lit('#2d704b',.012,.15),blue=lit('#27497a',.015,.18),ivory=lit('#bfb798',.015,.24),warm=lit('#c6a15d',.025,.33),silver=new THREE.MeshStandardMaterial({color:'#89938c',roughness:.55,metalness:.35});
   for(const surface of b.surfaces){const geo=surfaceGeometry(surface.rings);if(!geo)continue;if(surface.kind==='RoofSurface'){geo.translate(0,.012,0);placeGeo('shitenno-original-roof:'+surface.sourceId,geo,black);continue;}if(surface.kind!=='WallSurface'){geo.dispose();continue;}const n=new THREE.Vector3().fromBufferAttribute(geo.attributes.normal,0);geo.dispose();trimSurface(n,surface.rings[0].slice(0,-1),'shitenno-original-envelope',black,surface.sourceId,.055);}
   box(g,'shitenno-upper-sign',w,4.65,.18,0,5.75,.15,black);box(g,'shitenno-name-backing',w*.41,4.28,.045,0,5.78,.255,black);
   for(const side of[-1,1]){
    const a=new THREE.Group();a.position.set(side*w*.31,3.69,.32);a.scale.set(-side*.73,1.20,.32);g.add(a);
    const path=new THREE.CatmullRomCurve3([[.05,.18,0],[-.35,.45,0],[.12,.9,0],[.37,1.40,0],[-.1,1.9,0],[-.24,2.35,0],[.08,2.92,0]].map(p=>new THREE.Vector3(...p))),body=new THREE.Mesh(new THREE.TubeGeometry(path,36,.17,8,false),green);body.name='shitenno-dragon-body';a.add(body);
    for(let i=0;i<5;i++){const x=i%2?-.25:.11,y=.32+i*.48,flame=new THREE.Shape();flame.moveTo(x-.30,y-.25);flame.bezierCurveTo(x-.75,y-.05,x-.70,y+.28,x-.45,y+.50);flame.bezierCurveTo(x-.52,y+.10,x-.14,y+.22,x+.07,y+.47);flame.bezierCurveTo(x-.02,y+.04,x+.14,y-.16,x-.30,y-.25);const m=new THREE.Mesh(new THREE.ExtrudeGeometry(flame,{depth:.07,bevelEnabled:false,curveSegments:7}),i%2?red:orange);m.name='shitenno-flame-relief';m.position.z=-.07;a.add(m);}
    const head=new THREE.Mesh(new THREE.SphereGeometry(1,14,10),green);head.name='shitenno-dragon-head';head.position.set(.13,2.95,.08);head.scale.set(.35,.25,.20);a.add(head);box(a,'shitenno-dragon-muzzle',.45,.16,.20,.40,2.91,.11,green);
    for(const x of[-.05,.20]){const horn=new THREE.Mesh(new THREE.ConeGeometry(.075,.44,8),ivory);horn.name='shitenno-dragon-horn';horn.position.set(x,3.31,.08);horn.rotation.z=x<0?.45:-.35;a.add(horn);}
    for(let i=0;i<5;i++){const tooth=new THREE.Mesh(new THREE.ConeGeometry(.024,.10,5),ivory);tooth.name='shitenno-dragon-tooth';tooth.rotation.z=Math.PI;tooth.position.set(.26+i*.055,2.89,.23);a.add(tooth);}
    for(const y of[1.37,2.08])for(let i=0;i<3;i++){const claw=new THREE.Mesh(new THREE.ConeGeometry(.025,.16,5),ivory);claw.name='shitenno-dragon-claw';claw.rotation.z=-Math.PI/2;claw.position.set(.48+i*.025,y-.08+i*.08,.24);a.add(claw);}
    const moustache=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[.38,2.95,.25],[.66,3.05,.23],[.73,3.20,.21],[.63,3.29,.19]].map(p=>new THREE.Vector3(...p))),14,.025,5,false),ivory);moustache.name='shitenno-dragon-whisker';a.add(moustache);
    const eye=new THREE.Mesh(new THREE.SphereGeometry(.047,8,6),ivory);eye.name='shitenno-dragon-eye';eye.position.set(.33,3.02,.28);eye.scale.z=.35;a.add(eye);const pupil=new THREE.Mesh(new THREE.SphereGeometry(.035,8,6),black);pupil.name='shitenno-dragon-pupil';pupil.position.set(.35,3.02,.30);a.add(pupil);
    const orb=new THREE.Mesh(new THREE.SphereGeometry(.23,12,8),blue);orb.name='shitenno-blue-orb';orb.position.set(.29,1.40,.19);orb.scale.z=.35;a.add(orb);
    for(const y of[1.37,2.08])box(a,'shitenno-dragon-arm',.53,.10,.12,.21,y,.22,green);
   }
   label(g,'full-map-shitenno-name','四天王',[0,5.78,.34],{ko:'시텐노',vertical:true,size:.75,width:w*.37,height:4.07,color:'#cf3e32'});
   box(g,'shitenno-entry-door',1.58,2.65,.12,w*.22,1.36,.25,glass);for(const x of[w*.22-.79,w*.22,w*.22+.79])box(g,'shitenno-entry-jamb',.06,2.77,.18,x,1.38,.37,black);for(const y of[.07,2.73])box(g,'shitenno-entry-crossbar',1.7,.08,.18,w*.22,y,.37,black);box(g,'shitenno-door-handle',.04,.62,.08,w*.22+.38,1.48,.40,silver);
   box(g,'shitenno-corrugated-awning-base',1.92,.09,.70,w*.18,3.05,.43,silver);for(let x=-.40;x<w/2;x+=.10)box(g,'shitenno-corrugated-awning',.035,.075,.72,x,3.10,.44,ivory);
   box(g,'shitenno-kitchen-window',1.05,.85,.12,-w*.30,2.16,.22,glass);box(g,'shitenno-menu-case',1.14,1.35,.12,-w*.30,1.05,.30,ivory);for(const y of[.39,1.72])box(g,'shitenno-menu-rail',1.20,.05,.18,-w*.30,y,.40,silver);
   for(let i=0;i<6;i++){const bowl=new THREE.Mesh(new THREE.CircleGeometry(.14,14),i%2?red:orange);bowl.name='shitenno-menu-bowl';bowl.position.set(-w*.46+(i%2)*.49,.58+Math.floor(i/2)*.39,.373);g.add(bowl);}
   box(g,'shitenno-open-plaque',.40,2.15,.10,-.28,1.28,.44,warm);label(g,'full-map-shitenno-open','営業中',[-.28,1.28,.50],{ko:'영업 중',vertical:true,size:.25,width:.32,height:1.92,color:'#1b201b'});
   g.userData.referenceScope='2023 official east-facing shop photos; sign illustration reinterpreted as low relief';g.userData.pointConflictMeters=2.7;fronts.push({id:record.id,buildingId:b.gmlId,height:roof,ground,source:record.source,fullEnvelope:true,implementationAssets:['namba-glico-100m-specific.mjs'],qualityReview:'pending',currentAppearanceVerified:false});
  }
   else if(record.id==='tsurutontan-soemoncho'){
    g.userData.replacedOsmSignId='node/2349204695';
    const signStart=labels.length;
    const wood=lit('#41332b',.015,.14),plaster=createWallSkin('tile','#8c8b7f',surfaceMaterials),tile=new THREE.MeshStandardMaterial({color:'#242c29',roughness:.76}),red=lit('#913a30',.02,.24),moon=lit('#f2d3a8',.08,.58),display=lit('#daceac',.03,.24),pane=lit('#7e8275',.015,.13),bowlMaterial=new THREE.MeshStandardMaterial({color:'#7d8075',roughness:.58}),noodle=new THREE.MeshStandardMaterial({color:'#d6c38a',roughness:.85});red.roughness=.9;
   for(const surface of b.surfaces){
    const geo=surfaceGeometry(surface.rings);if(!geo)continue;
    if(surface.kind==='RoofSurface'){geo.translate(0,.012,0);placeGeo('tsurutontan-original-roof:'+surface.sourceId,geo,tile);continue;}
    if(surface.kind!=='WallSurface'){geo.dispose();continue;}
    const n=new THREE.Vector3().fromBufferAttribute(geo.attributes.normal,0);geo.dispose();const ring=surface.rings[0].slice(0,-1),cut=(lo,hi)=>clip(clip(ring,1,lo,true),1,hi,false);
    trimSurface(n,cut(b.baseY,ground+8.65),'tsurutontan-timber-envelope',wood,surface.sourceId,.065);trimSurface(n,cut(ground+8.65,b.baseY+b.height.meters),'tsurutontan-upper-envelope',plaster,surface.sourceId,.065);
    const axis=Math.abs(n.x)>.8?2:0,lo=Math.min(...ring.map(p=>p[axis])),hi=Math.max(...ring.map(p=>p[axis]));
    for(let y=ground+9.2;y<ground+roof-1.0;y+=3.5)for(let u=lo+.4;u<hi-.65;u+=2.75){const end=Math.min(u+2.05,hi-.35),part=clip(clip(cut(y,y+2.05),axis,u,true),axis,end,false);trimSurface(n,part,'tsurutontan-upper-window',pane,surface.sourceId,.13);trimSurface(n,clip(clip(cut(y+.96,y+1.02),axis,u,true),axis,end,false),'tsurutontan-upper-transom',steel,surface.sourceId,.16);}
    for(let y=ground+8.7;y<ground+roof-.3;y+=3.5)trimSurface(n,cut(y,y+.13),'tsurutontan-upper-floorband',steel,surface.sourceId,.15);
   }
   for(let y=3.4;y<8.6;y+=.19)box(g,'tsurutontan-horizontal-lattice',w,.075,.14,0,y,.17,wood);
   box(g,'tsurutontan-entry-shadow',2.25,2.65,.12,-1.3,1.35,.18,darkStone);for(const x of[-1.85,-.75])box(g,'tsurutontan-entry-door',1.04,2.5,.12,x,1.32,.29,glass);
   for(let x=-2.35;x<-.18;x+=.13)box(g,'tsurutontan-entry-lattice',.045,2.5,.12,x,1.32,.37,wood);for(const y of[.15,.9,1.7,2.65])box(g,'tsurutontan-entry-crossbar',2.3,.07,.12,-1.3,y,.39,wood);
    for(let i=0;i<3;i++)box(g,'tsurutontan-noren',.74,1.2,.035,-2.04+i*.77,2.29,.52,red);
    box(g,'tsurutontan-right-entry-recess',2.46,2.74,.12,.89,1.37,.26,darkStone);
    box(g,'tsurutontan-noren-right-rod',2.62,.045,.09,.89,2.64,.52,steel);
    for(const x of[.30,1.48])box(g,'tsurutontan-noren-right',1.16,1.88,.035,x,1.68,.57,red);
    label(g,'full-map-tsurutontan-noren','つるとんたん',[.90,1.70,.607],{ko:'츠루톤탄',vertical:true,size:.22,width:.41,height:1.48,color:'#f4d7b1'});
   box(g,'tsurutontan-entry-lintel',2.7,.15,.28,-1.3,2.99,.40,wood);box(g,'tsurutontan-threshold',2.65,.10,.52,-1.3,.05,.35,stone);
   box(g,'tsurutontan-tile-eave-base',w+.1,.13,.85,0,3.14,.39,tile);
   for(let x=-w/2;x<=w/2;x+=.23){const m=new THREE.Mesh(new THREE.CylinderGeometry(.09,.09,.88,8),tile);m.name='tsurutontan-tile-eave';m.rotation.x=Math.PI/2;m.position.set(x,3.23,.45);g.add(m);}
   const globe=new THREE.Mesh(new THREE.SphereGeometry(1,32,20),moon);globe.name='tsurutontan-moon-globe';globe.position.set(-3.55,6.3,.53);globe.scale.set(1.65,1.65,.46);g.add(globe);box(g,'tsurutontan-moon-mount',.18,1.3,.42,-3.55,6.3,.16,steel);
   label(g,'full-map-tsurutontan-moon','つるとんたん',[-3.55,6.3,1.005],{ko:'츠루톤탄',vertical:true,size:.40,width:.63,height:2.7,color:'#241c12'});
   box(g,'tsurutontan-udon-lightbox',.80,2.45,.22,-6.05,5.53,.30,display);label(g,'full-map-tsurutontan-udon','おうどんのお鍋',[-6.05,5.53,.43],{ko:'우동 전골',vertical:true,size:.28,width:.57,height:2.16,color:'#28241a'});
   box(g,'tsurutontan-wood-plaque',2.5,.82,.11,-1.0,3.96,.30,wood);label(g,'full-map-tsurutontan-plaque','つるとんたん',[-1,3.96,.37],{ko:'츠루톤탄',size:.48,width:2.16,color:'#d6be8d'});
    box(g,'tsurutontan-display-cabinet',4.45,2.11,.31,4.40,1.20,.25,wood);for(const y of[.24,1.04,2.27])box(g,'tsurutontan-display-shelf',4.45,.09,.40,4.40,y,.41,steel);
    box(g,'tsurutontan-display-backlight',4.10,.14,.10,4.40,2.16,.48,display);
   const bowlGeo=new THREE.LatheGeometry([[.11,0],[.25,.03],[.39,.19],[.44,.27],[.39,.28],[.34,.18],[.22,.07],[.11,.05]].map(([x,y])=>new THREE.Vector2(x,y)),18);
    for(let i=0;i<10;i++){const x=2.62+(i%5)*.89,y=i<5?.31:1.11,m=new THREE.Mesh(bowlGeo,bowlMaterial);m.name='tsurutontan-bowl';m.position.set(x,y,.63);m.rotation.x=.22;g.add(m);for(let k=0;k<4;k++){const n=new THREE.Mesh(new THREE.TorusGeometry(.18+k*.019,.024,5,14,Math.PI*1.7),noodle);n.name='tsurutontan-noodle';n.rotation.x=-Math.PI/2+.22;n.position.set(x,y+.18,.63+k*.01);g.add(n);}}
    for(let x=2.2;x<6.64;x+=.18)box(g,'tsurutontan-display-top-lattice',.042,.46,.10,x,1.97,.54,wood);
    box(g,'tsurutontan-menu-frame',3.8,.33,.06,4.40,2.56,.38,wood);
    box(g,'tsurutontan-menu-light',3.6,.20,.02,4.40,2.56,.423,display);
    for(const sign of labels.slice(signStart))sign.originalLettering=true;
   g.userData.frontPhotoScope='east low-level entrance, eave, moon-globe and food-sample cabinet';g.userData.upperAndRearInferred=true;fronts.push({id:record.id,buildingId:b.gmlId,height:roof,ground,source:record.source,fullEnvelope:true,implementationAssets:['namba-glico-100m-specific.mjs'],qualityReview:'pending',currentAppearanceVerified:false});
  }
  else if(record.id==='asahi-kani-corner'){
    const graphite=createWallSkin('metal','#393e37',surfaceMaterials),ice=lit('#dce8df',.015,.16),white=lit('#e4e6db',.025,.32),yellow=lit('#e4c727',.025,.32),red=lit('#9e211c',.015,.22),silver=new THREE.MeshStandardMaterial({color:'#c4ceca',metalness:.18,roughness:.42});
    const restaurant=new THREE.MeshStandardMaterial({color:'#273c42',roughness:.22,metalness:.27,emissive:'#917551',emissiveIntensity:.015});
    const shade=new THREE.MeshStandardMaterial({color:'#d6c49c',roughness:.94,emissive:'#a98c5a',emissiveIntensity:.035});
    nightCallbacks.push(night=>{restaurant.emissiveIntensity=night?.15:.015;shade.emissiveIntensity=night?.46:.035;});
    const endPoints=[],joins=new Map(),bottom=15.0361,top=31.0361,art=adTextures.asahi;
    const path=[[25.2955,17.7634],[13.5587,18.0716],[11.0662,19.084],[10.6161,19.5703],[10.3686,28.7288]];
    const walls=b.surfaces.filter(s=>record.replacedSurfaceIds.includes(s.sourceId));
    const mapped=art?.image?.width>0&&art.image.height>0&&path.slice(1).every((p,i)=>walls.some(s=>[path[i],p].every(([x,z])=>[b.baseY,top].every(y=>s.rings[0].some(q=>q[0]===x&&q[2]===z&&Math.abs(q[1]-y)<.001)))));
    if(mapped){
     const along=[0],normals=[];
     for(let i=1;i<path.length;i++){const dx=path[i][0]-path[i-1][0],dz=path[i][1]-path[i-1][1],len=Math.hypot(dx,dz);along.push(along.at(-1)+len);normals.push(new THREE.Vector2(-dz,dx).divideScalar(len));}
     const points=path.map(([x,z],i)=>{const a=normals[Math.max(0,i-1)],n=a.clone().add(normals[Math.min(i,normals.length-1)]).normalize();return [x+n.x*.23/n.dot(a),z+n.y*.23/n.dot(a)];});
     const pos=[],uv=[],idx=[];
     for(let i=0;i<normals.length;i++){
      const j=4*i,[a,c]=points.slice(i,i+2),u=along[i]/along.at(-1),v=along[i+1]/along.at(-1);
      pos.push(...[a,c].flatMap(([x,z])=>[x,top,z,x,bottom,z]));uv.push(u,1,u,0,v,1,v,0);idx.push(j,j+1,j+2,j+1,j+3,j+2);
     }
     const mesh=new THREE.BufferGeometry();mesh.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));mesh.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));mesh.setIndex(idx);mesh.computeVertexNormals();
     const display=new THREE.MeshStandardMaterial({map:art,emissiveMap:art,emissive:'#fff',emissiveIntensity:.20,roughness:.87});
     placeGeo('asahi-reference-art',mesh,display);nightCallbacks.push(night=>{display.emissiveIntensity=night?.68:.20;});
    }
    for(const surface of walls){
    const geo=surfaceGeometry(surface.rings),normal=new THREE.Vector3().fromBufferAttribute(geo.attributes.normal,0);geo.dispose();const ring=surface.rings[0].slice(0,-1),cut=(lo,hi)=>clip(clip(ring,1,lo,true),1,hi,false);
    trimSurface(normal,cut(b.baseY,15.0361),'asahi-restaurant-envelope',graphite,surface.sourceId,.06);trimSurface(normal,cut(15.0361,31.0361),'asahi-corner-band',yellow,surface.sourceId,.10);trimSurface(normal,cut(26.15,31.0361),'asahi-white-header',white,surface.sourceId,.12);
    const axis=Math.abs(normal.x)>.8?2:0,lo=Math.min(...ring.map(p=>p[axis])),hi=Math.max(...ring.map(p=>p[axis]));
     // 2026년 사진의 짙은 유리, 차광판, 돌출 창호를 나눠 세워.
     for(const [floor,y0,y1]of[[0,3.2,6.15],[1,6.9,10.0],[2,10.8,14.35]])for(let u=lo+.28,i=0;u<hi-.3;u+=3.1,i++){
      const end=Math.min(u+2.75,hi-.25),mid=(u+end)/2,band=(a,b,x=u,v=end)=>clip(clip(cut(a,b),axis,x,true),axis,v,false);
      trimSurface(normal,band(y0,y1),'asahi-restaurant-window',restaurant,surface.sourceId,.16);
      if((floor+i)%4!==3)trimSurface(normal,band(y0+(y1-y0)*(.40+.11*((i+floor)%3)),y1-.09,u+.05,end-.05),'asahi-restaurant-blind',shade,surface.sourceId,.19);
      trimSurface(normal,band(y0,y1,mid-.04,mid+.04),'asahi-restaurant-mullion',graphite,surface.sourceId,.25);
      trimSurface(normal,band(y0+.79,y0+.86),'asahi-restaurant-transom',graphite,surface.sourceId,.28);
      trimSurface(normal,band(y1-.15,y1-.07),'asahi-restaurant-upper-rail',steel,surface.sourceId,.31);
     }
     for(const y of[3.0,6.5,10.35,14.65]){
      trimSurface(normal,cut(y,y+.18),'asahi-restaurant-beam',graphite,surface.sourceId,.32);
      trimSurface(normal,cut(y+.16,y+.21),'asahi-restaurant-sill-edge',steel,surface.sourceId,.34);
     }
    for(const p of ring.filter(p=>Math.abs(p[1]+2.3029)<.001)){const key=p[0]+':'+p[2];if(!joins.has(key))joins.set(key,{p,normal:new THREE.Vector3(),count:0});const j=joins.get(key);j.normal.add(normal);j.count++;}
    if(hi-lo<5)continue;
    const base=ring.filter(p=>Math.abs(p[1]+2.3029)<.001);if(base.length!==2)throw Error('아사히 원본 면 양끝이 유효하지 않습니다');const [a,c]=base,cx=(a[0]+c[0])/2+normal.x*.17,cz=(a[2]+c[2])/2+normal.z*.17,width=Math.hypot(c[0]-a[0],c[2]-a[2]),face=Math.abs(normal.x)>.8?'west':'north';endPoints.push({face,normal:[normal.x,normal.z],ends:base.map(p=>[p[0],p[2]]),sourceId:surface.sourceId});
      const fg=new THREE.Group();fg.name='asahi-'+face;fg.position.copy(g.worldToLocal(new THREE.Vector3(cx,0,cz)));fg.rotation.y=Math.atan2(normal.x,normal.z)-g.rotation.y;g.add(fg);g.updateMatrixWorld(true);
      displayHousing(fg,'asahi-'+face,[0,(bottom+top)/2,.097,width-.14,top-bottom],graphite,'#ffe0a9',1.18,{printed:true});
     if(face==='west'){
      const x=-width*.40;
      box(fg,'asahi-kani-vertical-case',.95,7.55,.44,x,10.23,.35,steel);
      box(fg,'asahi-kani-vertical-face',.80,7.39,.035,x,10.23,.59,white);
      label(fg,'g100-asahi-west-kani-vertical','かに道楽',[x,8.88,.63],{vertical:true,originalLettering:true,landmarkSign:true,size:.65,width:.76,height:4.15,color:'#232826'});
      label(fg,'g100-asahi-west-kani-tagline','本場の味',[x,12.27,.63],{vertical:true,originalLettering:true,landmarkSign:true,size:.46,width:.66,height:2.49,color:'#a32620'});
     }
     if(!mapped){
     const r=Math.min(2.05,width*.20),cy=21.2,ch=9.4,profile=[[0,-ch/2],[r*.80,-ch/2],[r*.88,-ch/2+.15],[r,-ch/2+.45],[r,ch/2-.70],[r*.94,ch/2-.35],[r*.80,ch/2-.13],[r*.84,ch/2],[0,ch/2]],can=new THREE.Mesh(new THREE.LatheGeometry(profile.map(([x,y])=>new THREE.Vector2(x,y)),40),silver);can.name='asahi-'+face+'-can-body';can.position.set(-width*.12,cy,.46);can.scale.z=.14;fg.add(can);
    for(const y of[cy-ch/2,cy+ch/2]){const rim=new THREE.Mesh(new THREE.CylinderGeometry(r*.84,r*.84,.12,40),silver);rim.name='asahi-'+face+'-can-rim';rim.position.set(-width*.12,y,.46);rim.scale.z=.14;fg.add(rim);}
    box(fg,'asahi-'+face+'-can-label',r*1.82,6.6,.025,-width*.12,cy-.12,.755,ice);
    label(fg,'g100-asahi-'+face+'-brand','Asahi',[-width*.12,cy+.9,.783],{size:1.25,width:r*1.72,color:'#d8002f'});label(fg,'g100-asahi-'+face+'-dry','SUPER “DRY”',[0,28.85,.18],{size:1.55,width:width*.88,color:'#96241d'});
    label(fg,'g100-asahi-'+face+'-can-dry','SUPER DRY',[-width*.12,cy-.75,.785],{size:.33,width:r*1.58,color:'#93221e'});label(fg,'g100-asahi-'+face+'-can-jp','生',[-width*.12,cy-2.0,.785],{size:1.0,width:1.1,color:'#17201a'});
    if(face==='north'){box(fg,'asahi-osaka-plaque',2.35,4.5,.08,width*.31,23.2,.23,red);for(const[text,y]of[['ASAHI',24.65],['1889',23.25],['OSAKA',21.85]])label(fg,'g100-asahi-osaka-'+text,text,[width*.31,y,.28],{size:.50,width:2.0,color:'#fff7dc'});}
     for(let i=0;i<15;i++){const m=new THREE.Mesh(new THREE.IcosahedronGeometry(.45+(i%3)*.14,1),ice);m.name='asahi-'+face+'-ice-relief';m.position.set((i-7)*width*.060,15.55+(i%4)*.16,.28);m.scale.set(1,.75,.35);m.rotation.z=i*.7;fg.add(m);}
     }
    box(fg,'asahi-kani-north-name',width-.30,.95,.08,0,2.14,.20,white);label(fg,'g100-asahi-'+face+'-kani-name','かに道楽',[0,2.14,.26],{ko:'카니도라쿠',size:.60,width:width*.76,color:'#a32620'});
    box(fg,'asahi-'+face+'-entry-recess',2.65,3.25,.08,0,ground+1.67,.14,darkStone);for(const x of[-.60,.60]){box(fg,'asahi-'+face+'-entry-door',1.12,2.93,.10,x,ground+1.63,.29,glass);box(fg,'asahi-'+face+'-door-handle',.04,.52,.09,x+(x<0?.39:-.39),ground+1.55,.39,steel);}
    for(const x of[-1.27,0,1.27])box(fg,'asahi-'+face+'-entry-jamb',.09,3.12,.21,x,ground+1.65,.29,steel);box(fg,'asahi-'+face+'-entry-lintel',2.65,.14,.22,0,ground+3.25,.29,steel);box(fg,'asahi-'+face+'-entry-canopy',3.2,.15,.72,0,ground+3.46,.48,graphite);
    for(const y of[15.01,30.98])box(fg,'asahi-'+face+'-support-rail',width-.04,.10,.14,0,y,.18,steel);
    for(let x=-width/2+.4;x<width/2;x+=1.8)box(fg,'asahi-'+face+'-mount-bracket',.08,.30,.18,x,15.16,.11,steel);
   }
   for(const {p,normal,count}of joins.values())if(count>1){normal.normalize();for(const[y0,y1,m]of[[15.0361,26.15,yellow],[26.15,31.0361,white]]){const geo=new THREE.CylinderGeometry(.105,.105,y1-y0,12);geo.translate(p[0]+normal.x*.095,(y0+y1)/2,p[2]+normal.z*.095);placeGeo('asahi-corner-rounding',geo,m);}}
     g.userData.referenceFaces=endPoints;g.userData.lowerFacadeReference={url:'https://commons.wikimedia.org/wiki/File:Dotonbori_ao_01.jpg',captureDate:'2026-08-24',scope:'서측 저층 창호와 세로 간판; 인접 북면 비례는 추정'};g.userData.currentAppearanceVerified=false;fronts.push({id:record.id,buildingId:b.gmlId,height:roof,ground,source:record.source,implementationAssets:['namba-glico-100m-specific.mjs','assets/namba-art/glico100/asahi-corner-study.png'],fullEnvelope:false,qualityReview:'pending',currentAppearanceVerified:false});
  }
   else if(record.id==='onitsuka-namba'){
    g.userData.replacedOsmSignId='node/6895585686';
    const panel=createWallSkin('metal','#28302f',surfaceMaterials),gold=lit('#b98522',.02,.24),warm=lit('#c8bca0',.015,.16),black=new THREE.MeshStandardMaterial({color:'#101a19',roughness:.72}),silver=new THREE.MeshStandardMaterial({color:'#81908d',metalness:.65,roughness:.28});
   for(const surface of b.surfaces){const geo=surfaceGeometry(surface.rings);if(!geo)continue;if(surface.kind==='RoofSurface'){geo.translate(0,.012,0);placeGeo('onitsuka-original-roof:'+surface.sourceId,geo,silver);continue;}if(surface.kind!=='WallSurface'){geo.dispose();continue;}const n=new THREE.Vector3().fromBufferAttribute(geo.attributes.normal,0);geo.dispose();const outer=surface.rings.map(r=>r.map(p=>[p[0]+n.x*.055,p[1],p[2]+n.z*.055]));const holes=record.frontSurfaceIds.includes(surface.sourceId)?sourceFrontApertures(record,ground,.055):[];const face=surfaceGeometry([...outer,...holes]);if(face)placeGeo('onitsuka-panel-envelope:'+surface.sourceId,face,panel);}
   // 북측 자료가 없는 노출벽만 추정 보완하며 서측 사진 정면과 원본 지붕은 유지해.
   g.userData.northSideInferred=true;
   const northMetal=createWallSkin('metal','#6b7168',surfaceMaterials),northPane=lit('#b9c1ae',.015,.20);
   for(const surface of b.surfaces.filter(s=>['poly-fac3815c-bcfe-4d38-be40-dd5019eb36fe','poly-a6aec128-7731-4596-8c23-950bd80ffae3'].includes(s.sourceId))){
    const geo=surfaceGeometry(surface.rings),normal=new THREE.Vector3().fromBufferAttribute(geo.attributes.normal,0);geo.dispose();const ring=surface.rings[0].slice(0,-1);
    const strip=(name,x0,x1,y0,y1,m,depth=.14)=>{const part=clip(clip(clip(clip(ring,0,x0,true),0,x1,false),1,ground+y0,true),1,ground+y1,false);trimSurface(normal,part,'onitsuka-north-inferred-'+name,m,surface.sourceId,depth);if(name==='upper-pane'||part.length<3)return;for(let i=0;i<part.length;i++){const a=part[i],b=part[(i+1)%part.length],at=(p,d)=>[p[0]+normal.x*d,p[1],p[2]+normal.z*d];trimSurface(normal,[at(a,.06),at(b,.06),at(b,depth),at(a,depth)],'onitsuka-north-inferred-'+name+'-return',m,surface.sourceId,0);}};
    strip('base-course',2.80,9.35,.03,.72,northMetal,.11);
    for(const x of[3.25,4.55,5.85,7.15,8.45])strip('panel-joint',x,x+.045,.75,13.4,silver,.14);
    for(const y of[2.8,6.35,9.65,12.3])strip('panel-joint',2.80,9.35,y,y+.055,silver,.15);
    for(const[x0,x1]of[[3.55,5.55],[5.70,7.70],[7.85,8.95]])for(const[y0,y1]of[[4.10,5.95],[7.55,9.15],[10.65,12.10]]){
     strip('upper-pane',x0,x1,y0,y1,northPane,.17);
     for(const x of[x0,(x0+x1)/2,x1-.045])strip('window-mullion',x,x+.045,y0-.02,y1+.04,black,.22);
     for(const y of[y0-.02,y1])strip('window-mullion',x0,x1,y,y+.045,black,.23);
     strip('canopy-return',x0-.08,x1+.08,y1+.15,y1+.25,northMetal,.36);
    }
    for(const x of[3.60,4.85,6.10,7.35,8.60])for(let i=0;i<5;i++)strip('ventilation-fin',x,x+.65,1.3+i*.17,1.35+i*.17,northMetal,.19);
   }
   const top=10.5501-ground;
   for(const x of[-w*.31,-w*.08,w*.19])box(g,'onitsuka-panel-seam',.018,top-.1,.018,x,top/2,.073,black);
   box(g,'onitsuka-entry-back',5.25,3.02,.12,-.05,1.55,-.68,black);box(g,'onitsuka-entry-threshold',5.5,.07,.82,-.05,.035,-.30,warm);
   for(const x of[-2.75,2.65])box(g,'onitsuka-entry-jamb',.13,3.17,.72,x,1.60,-.24,black);box(g,'onitsuka-entry-lintel',5.55,.13,.72,-.05,3.15,-.24,black);
   for(let i=0;i<10;i++)box(g,'onitsuka-stair-tread',1.16,.19,.18,3.65,(i+.5)*.19,-.15-i*.18,warm);
   box(g,'onitsuka-stair-back',1.3,3.3,.09,3.65,1.65,-2.05,warm);for(const x of[3.0,4.3])box(g,'onitsuka-stair-jamb',.095,3.30,2.12,x,1.65,-1.0,panel);
   box(g,'onitsuka-upper-side-pane',1.28,2.1,.075,3.65,5.03,.12,glass);for(const x of[2.99,3.65,4.31])box(g,'onitsuka-upper-side-mullion',.055,2.2,.13,x,5.03,.17,black);for(const y of[3.93,5.02,6.13])box(g,'onitsuka-upper-side-mullion',1.4,.055,.13,3.65,y,.17,black);
   box(g,'onitsuka-letter-carrier',5.85,.56,.075,-.08,3.62,.17,panel);label(g,'g100-onitsuka-namba','OnitsukaTiger',[-.08,3.62,.215],{size:.39,width:5.45,color:'#fffef0'});
   label(g,'g100-onitsuka-small','Onitsuka Tiger',[-3.52,1.64,.135],{size:.13,width:1.36,color:'#ded6bd'});label(g,'g100-onitsuka-note','撮影時点の看板表記・現行仕様は推定',[0,4.28,.215],{size:.115,width:4.2,ko:'촬영 시점 표기 · 현행은 추정',fictional:true,color:'#c9c2ac'});
   const shape=new THREE.Shape();shape.moveTo(-.68,.48);shape.quadraticCurveTo(-.77,.75,-.48,.67);shape.lineTo(-.30,.59);shape.quadraticCurveTo(0,.77,.30,.59);shape.lineTo(.48,.67);shape.quadraticCurveTo(.77,.75,.68,.48);shape.lineTo(.62,.24);shape.quadraticCurveTo(.81,.02,.60,-.23);shape.lineTo(.43,-.50);shape.quadraticCurveTo(0,-.92,-.43,-.50);shape.lineTo(-.60,-.23);shape.quadraticCurveTo(-.81,.02,-.62,.24);shape.closePath();
   const crestGeo=new THREE.ExtrudeGeometry(shape,{depth:.045,bevelEnabled:true,bevelSegments:2,steps:1,bevelSize:.018,bevelThickness:.012,curveSegments:8}),crest=new THREE.Mesh(crestGeo,gold);crest.name='onitsuka-tiger-crest';crest.position.set(-3.43,5.78,.15);g.add(crest);const inset=new THREE.Mesh(crestGeo.clone(),black);inset.name='onitsuka-tiger-crest-inset';inset.scale.set(.88,.88,1);inset.position.set(-3.43,5.78,.215);g.add(inset);
   const stroke=(points,radius=.016)=>{const curve=new THREE.CatmullRomCurve3(points.map(([x,y])=>new THREE.Vector3(x-3.43,y+5.78,.276))),m=new THREE.Mesh(new THREE.TubeGeometry(curve,24,radius,5,false),gold);m.name='onitsuka-tiger-crest-detail';g.add(m);};
   for(const side of[-1,1]){
    stroke([[side*.07,.18],[side*.22,.30],[side*.46,.24],[side*.36,.12]],.025);
    stroke([[side*.08,.04],[side*.25,-.04],[side*.42,.04],[side*.52,-.10]]);
    stroke([[side*.08,-.10],[side*.28,-.16],[side*.31,-.34],[side*.18,-.56],[0,-.64]],.023);
    stroke([[side*.38,-.23],[side*.51,-.20],[side*.58,-.30],[side*.45,-.42]]);
    for(let i=0;i<3;i++)stroke([[side*(.35+i*.075),.33-i*.15],[side*(.22+i*.075),.28-i*.15],[side*(.34+i*.075),.20-i*.15]]);
    for(let i=0;i<2;i++)stroke([[side*(.13+i*.15),.52],[side*(.08+i*.15),.40],[side*(.16+i*.13),.34]]);
    box(g,'onitsuka-tiger-crest-eye',.105,.04,.025,-3.43+side*.27,5.94,.30,gold);
    const fang=new THREE.Shape();fang.moveTo(side*.12,-.17);fang.lineTo(side*.24,-.19);fang.quadraticCurveTo(side*.27,-.35,side*.18,-.43);fang.lineTo(side*.12,-.17);const tooth=new THREE.Mesh(new THREE.ExtrudeGeometry(fang,{depth:.025,bevelEnabled:false}),gold);tooth.name='onitsuka-tiger-crest-fang';tooth.position.set(-3.43,5.78,.29);g.add(tooth);
   }
   stroke([[-.11,.01],[0,-.08],[.11,.01]],.025);stroke([[0,.55],[-.015,.42],[.02,.32],[0,.20]]);for(const[y,ww]of[[.49,.13],[.40,.11],[.31,.08]])stroke([[-ww,y],[0,y-.025],[ww,y]]);
   stroke([[-.16,-.51],[0,-.48],[.16,-.51]],.022);
   box(g,'onitsuka-projecting-sign',.31,2.27,1.05,w*.445,7.28,.47,warm);for(const y of[6.46,8.1])box(g,'onitsuka-sign-bracket',.11,.08,.76,w*.445,y,.24,silver);
    for(const side of[1,-1]){
     const x=w*.445+side*.172,y=7.28,z=.51;
     const quad=[[.96,-.31],[-.96,-.31],[-.96,.31],[.96,.31]].map(([dy,dz])=>g.localToWorld(new THREE.Vector3(x,y+dy,z+side*dz)).toArray());
     const normal=new THREE.Vector3(side,0,0).transformDirection(g.matrixWorld).toArray();
     label(g,'g100-onitsuka-projecting'+(side===1?'':'-opposite'),'OnitsukaTiger',[x,y,z],{size:.26,width:1.92,height:.62,quad,normal,color:'#17201c'});
    }
   
   for(const x of[-1.8,1.7]){box(g,'onitsuka-entry-light-fixture',.65,.045,.09,x,3.06,-.20,warm);const light=new THREE.PointLight('#ebd4a7',0,4,2);light.name='onitsuka-entry-light';light.position.set(x,2.85,-.15);light.userData.nightIntensity=1.4;g.add(light);entranceLights.push(light);}
   fronts.push({id:record.id,buildingId:b.gmlId,height:roof,ground,source:record.source,fullEnvelope:true,qualityReview:'pending',currentAppearanceVerified:false});
  }
  else if(record.id==='yoshimoto-daikoku'){
   const shell=createWallSkin('plaster','#c9c7b6',surfaceMaterials),silver=new THREE.MeshStandardMaterial({color:'#a6ada9',metalness:.45,roughness:.44}),red=lit('#ba382f',.015,.20),cream=lit('#eee1ab',.025,.28),blueSign=lit('#235388',.01,.19),yellow=lit('#e2c844',.015,.19),shopPane=new THREE.MeshStandardMaterial({color:'#9fb7af',transparent:true,opacity:.10,depthWrite:false,roughness:.18});
   for(const wall of b.surfaces.filter(s=>s.kind==='WallSurface')){const geo=surfaceGeometry(wall.rings);if(!geo)continue;const n=new THREE.Vector3().fromBufferAttribute(geo.attributes.normal,0);geo.dispose();const ring=wall.rings[0].slice(0,-1);trimSurface(n,ring,'yoshimoto-plaster-envelope',shell,wall.sourceId,.055);if(n.z>.97)continue;const axis=Math.abs(n.x)>.8?2:0,lo=Math.min(...ring.map(p=>p[axis])),hi=Math.max(...ring.map(p=>p[axis]));for(const y of[4.8,8.3])for(const q of[.24,.68]){const x=lo+(hi-lo)*q,part=clip(clip(clip(clip(ring,axis,x,true),axis,x+.82,false),1,ground+y,true),1,ground+y+1.2,false);trimSurface(n,part,'yoshimoto-side-inferred-window',glass,wall.sourceId,.14);}}
   for(const surface of b.surfaces.filter(s=>s.kind==='RoofSurface')){const geo=surfaceGeometry(surface.rings);if(geo){geo.translate(0,.012,0);placeGeo('yoshimoto-original-roof:'+surface.sourceId,geo,silver);}}
   box(g,'yoshimoto-ground-shop-back',w-.12,2.9,.05,0,1.53,.16,darkStone);for(const x of[-w*.44,w*.44])box(g,'yoshimoto-ground-entry-post',.13,3.12,.24,x,1.63,.31,silver);
   for(const side of[-1,1]){const x=side*w*.29;box(g,'yoshimoto-ground-shop-pane',w*.30,2.28,.025,x,1.40,.30,shopPane);for(let shelf=0;shelf<3;shelf++){const y=.75+shelf*.55;box(g,'yoshimoto-ground-shelf',w*.27,.04,.20,x,y,.24,silver);for(let j=0;j<6;j++)box(g,'yoshimoto-ground-pack',.21,.28,.16,x+(j-2.5)*.38,y+.16,.30,j%2?cream:blueSign);}}
   box(g,'yoshimoto-ground-door',1.52,2.52,.025,0,1.42,.27,shopPane);for(const x of[-.78,.78])box(g,'yoshimoto-ground-door-jamb',.055,2.62,.08,x,1.42,.33,silver);
   box(g,'yoshimoto-yellow-store-band',w-.18,.72,.20,0,3.30,.28,yellow);label(g,'g100-yoshimoto-kuma','大阪熊薬粧店',[0,3.30,.405],{size:.55,width:w*.86,color:'#27476f'});
   box(g,'yoshimoto-second-floor-back',w*.94,2.74,.035,0,5.58,.18,glass);for(let i=0;i<12;i++)box(g,'yoshimoto-second-floor-mullion',.052,2.85,.10,(i-5.5)*w*.079,5.58,.27,silver);for(const y of[4.16,5.53,7.0])box(g,'yoshimoto-second-floor-rail',w*.96,.06,.11,0,y,.29,silver);
   box(g,'yoshimoto-pharmacy-sign',w*.94,.82,.18,0,8.18,.27,cream);box(g,'yoshimoto-pharmacy-blue-return',w*.98,.09,.28,0,7.73,.26,blueSign);label(g,'g100-yoshimoto-daikoku','薬 ダイコク 免税',[0,8.18,.38],{size:.52,width:w*.88,color:'#8d1a17'});label(g,'g100-yoshimoto-note','広告図案と高さ区間は推定です',[0,9.34,.40],{size:.26,width:w*.9,ko:'광고 도안 · 높이 구간은 추정입니다',fictional:true,color:'#5f5748'});
   box(g,'yoshimoto-third-floor-back',w*.92,2.7,.035,0,10.05,.16,glass);for(const side of[-1,1])for(let level=0;level<3;level++){const x=side*w*.28,y=9.16+level*.58;box(g,'yoshimoto-third-floor-shelf',w*.28,.035,.20,x,y,.24,silver);for(let j=0;j<7;j++)box(g,'yoshimoto-third-floor-stock',.20,.32,.16,x+(j-3)*.36,y+.18,.28,j%3?cream:red);}for(const x of[-w*.47,0,w*.47])box(g,'yoshimoto-third-floor-frame',.065,2.95,.10,x,10.05,.34,silver);
   // 上部の写真広告は転載せず支持枠だけ参考にし、図案は創作の推定表示にする。
   for(const[cy,hh,ww,tone]of[[17.15,8.7,w*.79,blueSign],[26.2,6.7,w*.91,red]]){
    box(g,'yoshimoto-billboard-back',ww,hh,.16,0,cy,.23,tone);for(const x of[-ww/2,ww/2])box(g,'yoshimoto-billboard-frame',.105,hh+.16,.28,x,cy,.25,silver);for(const y of[cy-hh/2,cy+hh/2])box(g,'yoshimoto-billboard-frame',ww+.12,.10,.30,0,y,.26,silver);
    for(let i=0;i<4;i++){const x=(i-1.5)*ww*.23;box(g,'yoshimoto-billboard-truss',.065,hh,.08,x,cy,.12,silver);const bar=box(g,'yoshimoto-billboard-truss',Math.hypot(ww*.24,hh*.45),.055,.06,x,cy,.13,silver);bar.rotation.z=(i%2?1:-1)*Math.atan2(hh*.45,ww*.24);}
    for(let i=0;i<6;i++){const a=i*Math.PI/3,leaf=new THREE.Mesh(new THREE.CircleGeometry(ww*.15,3),cream);leaf.name='yoshimoto-inferred-ad-fan';leaf.position.set(Math.cos(a)*ww*.17,cy+Math.sin(a)*hh*.20,.325);leaf.rotation.z=a;g.add(leaf);}box(g,'yoshimoto-ad-note-plaque',ww*.70,.43,.055,0,cy-hh*.35,.37,darkStone);label(g,'g100-yoshimoto-ad-'+Math.round(cy),cy<20?'演芸の夕べ':'なにわ演芸',[0,cy-hh*.35,.407],{size:.21,width:ww*.60,ko:cy<20?'연예의 저녁':'나니와 연예',fictional:true,evidenceGrade:'retro-fallback',color:'#ede2c4'});
   }
   for(const x of[-w*.47,w*.47])box(g,'yoshimoto-billboard-service-upright',.10,18.2,.12,x,20.9,.15,silver);for(const y of[12.1,21.8,29.65])box(g,'yoshimoto-billboard-service-walk',w*.97,.075,.52,0,y,.23,silver);
   for(const x of[-w*.32,w*.32]){box(g,'yoshimoto-sign-fixture',.15,.075,.19,x,8.72,.40,cream);const light=new THREE.PointLight('#e8dfc3',0,5,2);light.name='yoshimoto-pharmacy-light';light.position.set(x,8.58,.95);light.userData.nightIntensity=1.3;g.add(light);entranceLights.push(light);}
   g.userData.provenance=[{url:record.source,address:record.address,storeFloor:3},{url:'https://bizpa.net/media/10204/',referenceOnly:true,photoDateVerified:false}];g.userData.currentAppearanceVerified=false;fronts.push({id:record.id,buildingId:b.gmlId,height:roof,ground,source:record.source,fullEnvelope:true,lowerStoreysReferenced:[1,2,3],upperVolumeRole:'advertising-support-inferred',qualityReview:'pending',currentAppearanceVerified:false});
  }else if(record.id==='harijyu-dotonbori'){
   const shell=createWallSkin('plaster','#c3b99a',surfaceMaterials),wood=new THREE.MeshStandardMaterial({color:'#504c39',roughness:.86}),tile=new THREE.MeshStandardMaterial({color:'#454c43',roughness:.82}),roofTile=new THREE.MeshStandardMaterial({color:'#3d4948',roughness:.76}),back=new THREE.MeshStandardMaterial({color:'#3b3e32',roughness:.90}),pane=new THREE.MeshStandardMaterial({color:'#adc0ac',transparent:true,opacity:.08,depthWrite:false,roughness:.20}),paper=lit('#c4ba86',.02,.30),cloth=new THREE.MeshStandardMaterial({color:'#bd9d40',roughness:.96}),bulb=lit('#ead6a5',.04,.50);
   const shopGlass=lit('#48564e',.01,.13);
   for(const wall of b.surfaces.filter(s=>s.kind==='WallSurface')){const geo=surfaceGeometry(wall.rings);if(!geo)continue;const n=new THREE.Vector3().fromBufferAttribute(geo.attributes.normal,0);geo.dispose();const ring=wall.rings[0].slice(0,-1);trimSurface(n,ring,'harijyu-plaster-envelope',shell,wall.sourceId,.055);const north=n.z<-.97,west=n.x<-.97;if(!north&&!west)continue;const axis=north?0:2,cut=(x0,x1,y0,y1)=>clip(clip(clip(clip(ring,axis,x0,true),axis,x1,false),1,y0,true),1,y1,false),lo=Math.min(...ring.map(p=>p[axis])),hi=Math.max(...ring.map(p=>p[axis]));trimSurface(n,clip(ring,1,ground+2.50,false),'harijyu-ground-tile',tile,wall.sourceId,.10);
    for(const[level,y0,y1,spans]of north?[[2,3.6,5.2,[[-65.9,-62.6],[-61.4,-58.0],[-56.8,-53.4]]],[3,6.25,7.8,[[-65.9,-64.3],[-63.6,-62.0],[-60.6,-57.8],[-56.4,-54.7]]]]:[[2,3.6,5.2,[[45.2,47.6],[48.5,50.8],[51.8,55.4],[56.5,59.2],[60.5,63.4],[64.5,66.5]]],[3,6.1,7.4,[[45.4,48.8],[51.2,54.3],[57.2,60.4],[62.6,65.9],[69,72]]]])for(const[x0,x1]of spans){const prefix=north?'harijyu-level-'+level:'harijyu-west-level-'+level;trimSurface(n,cut(x0-.07,x1+.07,y0-.06,y1+.06),prefix+'-frame',wood,wall.sourceId,.14);trimSurface(n,cut(x0,x1,y0,y1),prefix+'-window',paper,wall.sourceId,.17);for(let x=x0+.13;x<x1;x+=level===2?.22:.28)trimSurface(n,cut(x,x+.045,y0,y1),prefix+'-lattice',wood,wall.sourceId,.24);if(level===2)trimSurface(n,cut(x0,x1,y0+.53,y0+.59),prefix+'-lattice',wood,wall.sourceId,.25);}
    if(west)for(const[x0,x1]of[[45.4,48.5],[50,53],[54,57],[58,61],[62,65],[66,69],[70,72.6]]){trimSurface(n,cut(x0-.07,x1+.07,ground+.40,2.70),'harijyu-west-ground-frame',wood,wall.sourceId,.16);trimSurface(n,cut(x0,x1,ground+.47,2.63),'harijyu-west-ground-glass',shopGlass,wall.sourceId,.18);for(let x=x0+.5;x<x1;x+=.75)trimSurface(n,cut(x,x+.045,ground+.47,2.63),'harijyu-west-ground-mullion',wood,wall.sourceId,.23);}
    for(const y of[3.0,5.7,7.75])trimSurface(n,cut(lo,hi,y,y+.10),'harijyu-eave-band',roofTile,wall.sourceId,west?.48:.20);for(let x=lo+.18;x<hi;x+=north?4.5:3.45)trimSurface(n,cut(x,x+.09,ground+.04,Math.min(7.75,Math.max(...ring.map(p=>p[1])))),'harijyu-timber-upright',wood,wall.sourceId,.20);
   }
   const westShop=new THREE.Group();westShop.name='harijyu-west-shop';westShop.position.copy(g.worldToLocal(new THREE.Vector3(-66.69,ground,61)));westShop.rotation.y=Math.PI/2;g.add(westShop);const stripes=['#9b514b','#4d6d5e'].map(color=>new THREE.MeshStandardMaterial({color,roughness:.94}));
   for(let i=0,x=-11.20;x<11;x+=.44,i++){const geo=new THREE.BufferGeometry(),xb0=Math.max(-11,x),xb1=Math.min(11,x+.44),xf0=Math.max(-11,x+.20),xf1=Math.min(11,x+.64);geo.setAttribute('position',new THREE.Float32BufferAttribute([xb0,2.96-ground,.15,xb1,2.96-ground,.15,xf1,2.71-ground,.90,xf0,2.71-ground,.90],3));geo.setIndex([0,2,1,0,3,2]);geo.computeVertexNormals();const panel=new THREE.Mesh(geo,stripes[i%2]);panel.name='harijyu-west-striped-awning';westShop.add(panel);if(xf1>xf0)box(westShop,'harijyu-west-awning-valance',xf1-xf0,.17,.025,(xf0+xf1)/2,2.63-ground,.91,stripes[i%2]);}
    for(const x of[-10.8,-5.4,0,5.4,10.8])box(westShop,'harijyu-west-awning-bracket',.05,.32,.65,x,2.65-ground,.40,wood);
     const knee=detailGeometry(kneeMesh);
     for(const y of[5.7,7.75])for(const z of[45.3,49.1,52.8,56.4,60.1,63.8,66.5]){
      const brace=new THREE.Mesh(knee,wood);brace.name='harijyu-west-eave-knee';brace.position.set(z-61,y-ground-.20,.25);westShop.add(brace);
    }
   for(const surface of b.surfaces.filter(s=>s.kind==='RoofSurface')){const geo=surfaceGeometry(surface.rings);if(geo){geo.translate(0,.012,0);placeGeo('harijyu-original-roof:'+surface.sourceId,geo,roofTile);}}
   for(const eaveWorld of[3.0,5.7,8.1])for(const x of[-w/3,0,w/3]){const half=w/6-.06,y=eaveWorld-ground,h=.40,shape=new THREE.Shape();shape.moveTo(-half,0);shape.lineTo(0,h);shape.lineTo(half,0);shape.closePath();const face=new THREE.Mesh(new THREE.ExtrudeGeometry(shape,{depth:.055,bevelEnabled:false}),shell);face.name='harijyu-gable-infill';face.position.set(x,y,.18);g.add(face);
    for(const side of[-1,1]){const xs=side<0?[-half,0]:[0,half],ys=side<0?[y,y+h]:[y+h,y],geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute([x+xs[0],ys[0],.10,x+xs[1],ys[1],.10,x+xs[1],ys[1],.82,x+xs[0],ys[0],.82],3));geo.setIndex([0,2,1,0,3,2]);geo.computeVertexNormals();const roofMesh=new THREE.Mesh(geo,roofTile);roofMesh.name='harijyu-gable-roof';g.add(roofMesh);const beam=box(g,'harijyu-gable-bargeboard',Math.hypot(half,h),.07,.075,x+side*half/2,y+h/2,.84,wood);beam.rotation.z=-side*Math.atan2(h,half);for(let j=0;j<8;j++){const t=(j+.5)/8,tx=side*half*t,ty=y+h*(1-t),cap=new THREE.Mesh(new THREE.CylinderGeometry(.027,.027,.75,6),roofTile);cap.name='harijyu-roof-tile-roll';cap.rotation.x=Math.PI/2;cap.position.set(x+tx,ty+.022,.46);g.add(cap);}}
    box(g,'harijyu-gable-eave',half*2+.05,.075,.84,x,y-.02,.43,roofTile);
   }
   for(const[x,ww]of[[-w/3,w/3-.18],[0,w/3-.18],[w/3,w/3-.18]]){box(g,'harijyu-entry-back',ww,2.54,.035,x,1.33,.17,back);for(const px of[x-ww/2,x+ww/2])box(g,'harijyu-entry-jamb',.10,2.66,.17,px,1.37,.30,wood);for(let j=0;j<4;j++){const px=x+(j-1.5)*ww/4;box(g,'harijyu-door-pane',ww/4-.06,1.82,.025,px,1.35,.27,pane);box(g,'harijyu-door-mullion',.045,2.55,.08,px-ww/8,1.35,.32,wood);}box(g,'harijyu-door-rail',ww,.07,.10,x,.63,.34,wood);}
   const entryX=-w/3;
   const meat=lit('#a95d58',.01,.16),fat=lit('#d9c4ae',.01,.19),tray=new THREE.MeshStandardMaterial({color:'#b3baad',metalness:.40,roughness:.40}),frost=lit('#959a83',.01,.13);
   for(const x of[-1.0,1.0]){box(g,'harijyu-sale-case',1.30,.65,.48,x,.38,.43,tile);box(g,'harijyu-sale-case-rim',1.35,.045,.52,x,.72,.43,tray);for(let col=0;col<3;col++){const px=x+(col-1)*.36;box(g,'harijyu-meat-tray',.33,.025,.29,px,.755,.44,tray);const cut=new THREE.Mesh(new THREE.SphereGeometry(.15,14,8),meat);cut.name='harijyu-meat-cut';cut.scale.set(1,.16,.74);cut.position.set(px,.79,.45);g.add(cut);for(let j=0;j<3;j++){const vein=box(g,'harijyu-meat-marbling',.009,.004,.16,px+(j-1)*.055,.812,.45,fat);vein.rotation.y=.20*(j-1);}}box(g,'harijyu-sale-case-pane',1.28,.52,.018,x,1.01,.70,pane);}
   for(const x of[-1,1]){box(g,'harijyu-display-fixture',.94,.035,.09,x,1.37,.45,bulb);const light=new THREE.PointLight('#f3e3d0',0,2.2,2);light.name='harijyu-display-light';light.position.set(x,1.27,.85);light.userData.nightIntensity=.9;g.add(light);entranceLights.push(light);}
   for(const x of[entryX-1.69,entryX-1.08])box(g,'harijyu-entry-frosted-pane',.50,1.36,.022,x,1.39,.37,frost);box(g,'harijyu-menu-case',.96,1.64,.09,w/3-.9,1.68,.38,wood);box(g,'harijyu-menu-paper',.78,1.36,.025,w/3-.9,1.68,.445,paper);for(let i=0;i<5;i++)box(g,'harijyu-menu-rule',.49,.012,.008,w/3-.9,1.98-i*.15,.464,wood);label(g,'g100-harijyu-menu-name','はり重',[w/3-.9,2.19,.47],{size:.11,width:.52,color:'#303425'});for(const x of[w/3+.27,w/3+.82])box(g,'harijyu-entry-frosted-pane',.49,1.45,.022,x,1.38,.36,frost);
   for(let i=0;i<4;i++)box(g,'harijyu-entrance-noren',.48,.52,.025,entryX+(i-1.5)*.51,1.98,.43,cloth);box(g,'harijyu-name-plaque',2.50,.46,.085,entryX,2.56,.37,paper);label(g,'g100-harijyu-name','はり重',[entryX,2.56,.43],{size:.25,width:1.48,color:'#302f24'});label(g,'g100-harijyu-type','日本料理',[entryX+1.56,1.87,.39],{size:.12,width:.30,height:1.02,color:'#d5cda9'});
    const lantern=new THREE.Group();lantern.name='harijyu-corner-lantern';lantern.position.set(w/2+.16,7.23-ground,.38);lantern.rotation.y=.55;g.add(lantern);box(lantern,'harijyu-lantern-case',.62,1.24,.40,0,0,0,paper);for(const x of[-.33,.33])for(const z of[-.215,.215])box(lantern,'harijyu-lantern-frame',.045,1.34,.045,x,0,z,wood);for(const y of[-.64,.64])box(lantern,'harijyu-lantern-frame',.70,.06,.45,0,y,0,wood);lantern.updateMatrixWorld(true);for(const[i,c]of[...'はり重'].entries())label(lantern,'g100-harijyu-lantern-'+i,c,[0,.35-i*.35,.23],{size:.24,width:.29,color:'#313527'});
     const hipX=w/2+.08,hipY=8.12-ground;
     const hipRoof=new THREE.Mesh(detailGeometry(hipMesh),roofTile);hipRoof.name='harijyu-corner-hip-roof';hipRoof.position.set(hipX,hipY,0);hipRoof.castShadow=hipRoof.receiveShadow=true;g.add(hipRoof);
    box(g,'harijyu-corner-eave-fascia',1.68,.075,1.19,hipX,hipY-.038,.635,wood);
   const lanternWest=new THREE.Group();lanternWest.name='harijyu-lantern-west-face';lanternWest.position.x=.315;lanternWest.rotation.y=Math.PI/2;lantern.add(lanternWest);lanternWest.updateMatrixWorld(true);for(const[i,c]of[...'はり重'].entries())label(lanternWest,'g100-harijyu-lantern-west-'+i,c,[0,.35-i*.35,.006],{size:.18,width:.22,color:'#313527'});
   for(const x of[entryX-.78,entryX+.78,w/3]){box(g,'harijyu-entry-spot',.10,.05,.12,x,2.82,.53,bulb);const light=new THREE.PointLight('#e8d6a7',0,4.1,2);light.name='harijyu-entry-light';light.position.set(x,2.30,.90);light.userData.nightIntensity=1.65;g.add(light);entranceLights.push(light);}
   g.userData.currentAppearanceVerified=false;g.userData.provenance=[{url:record.source,address:record.address,reportedStoreys:3,referenceOnly:true,photoDateVerified:false},{url:'https://www.harijyu.co.jp/shop-info/2173/',address:record.address,referenceOnly:true},{url:'https://goo.gl/maps/Ldr6geJHeBeKUV1S7',interpretation:'公式サイトのリンク先place座標。地図viewportの中心ではありません。',projected:[-61.23216782655658,60.1183860001953]}];fronts.push({id:record.id,buildingId:b.gmlId,height:roof,ground,source:record.source,fullEnvelope:true,reportedStoreys:3,qualityReview:'pending',currentAppearanceVerified:false});
  }else if(record.id==='bankado-shinsaibashi'){
   const shell=createWallSkin('plaster','#969785',surfaceMaterials),wood=new THREE.MeshStandardMaterial({color:'#805f3b',roughness:.82}),dark=new THREE.MeshStandardMaterial({color:'#2b3026',roughness:.75}),cream=new THREE.MeshStandardMaterial({color:'#ded6be',roughness:.94}),navy=new THREE.MeshStandardMaterial({color:'#293d50',roughness:.88}),red=new THREE.MeshStandardMaterial({color:'#9b4a3b',roughness:.83}),pane=new THREE.MeshStandardMaterial({color:'#afc4b3',transparent:true,opacity:.10,depthWrite:false,roughness:.18}),bulb=lit('#efd6a0',.04,.48),packs=['#c3b99b','#b68c75','#72987a','#a4814f','#cbc3ab'].map(color=>new THREE.MeshStandardMaterial({color,roughness:.86}));
   for(const wall of b.surfaces.filter(s=>s.kind==='WallSurface')){const geo=surfaceGeometry(wall.rings);if(!geo)continue;const n=new THREE.Vector3().fromBufferAttribute(geo.attributes.normal,0);geo.dispose();const ring=wall.rings[0].slice(0,-1);trimSurface(n,ring,'bankado-plaster-envelope',shell,wall.sourceId,.055);if(n.x<-.97){const lo=Math.min(...ring.map(p=>p[2])),hi=Math.max(...ring.map(p=>p[2]));for(const [y,x,ww,hh]of[[5.1,lo+.45,1.02,1.60],[5.1,hi-1.47,1.02,1.60],[8.1,(lo+hi)/2-.85,1.7,1.1]])trimSurface(n,clip(clip(clip(clip(ring,2,x,true),2,x+ww,false),1,ground+y,true),1,ground+y+hh,false),'bankado-upper-inferred-window',glass,wall.sourceId,.16);}}
   box(g,'bankado-entry-back',w-.16,2.85,.045,0,1.49,.17,dark);for(const side of[-1,1])box(g,'bankado-entry-post',.10,3.10,.20,side*w*.47,1.60,.29,wood);
   box(g,'bankado-wood-sign',w*.65,.63,.12,0,3.87,.25,wood);label(g,'g100-bankado-name','万菓堂',[0,3.85,.33],{size:.38,width:1.72,color:'#e8d3a0'});label(g,'g100-bankado-sign-sub','大阪銘菓名産',[0,4.09,.33],{size:.085,width:1.20,color:'#ede2bf'});
   for(const side of[-1,1])for(let i=0;i<4;i++){const crest=new THREE.Mesh(new THREE.TorusGeometry(.11+i*.085,.010,5,20,Math.PI),dark);crest.name='bankado-wave-crest';crest.position.set(side*w*.40,3.68,.26);g.add(crest);}
   box(g,'bankado-noren-rail',w-.12,.055,.075,0,3.12,.36,wood);for(let i=0;i<5;i++){const x=(i-2)*(w-.20)/5;box(g,'bankado-noren-panel',(w-.20)/5-.02,.45,.018,x,2.87,.40,cream);}label(g,'g100-bankado-noren-name','万菓堂',[w*.23,2.88,.43],{size:.20,width:.93,color:'#292c24'});label(g,'g100-bankado-noren-sub','大阪特撰名産',[-w*.20,2.89,.43],{size:.115,width:1.43,color:'#292c24'});
   for(const side of[-1,1]){const x=side*w*.31;box(g,'bankado-confectionery-case',1.12,.79,.52,x,.44,.58,side<0?navy:red);box(g,'bankado-shelf',1.18,.035,.58,x,.85,.58,wood);for(let shelf=0;shelf<3;shelf++){const y=1.03+shelf*.40;box(g,'bankado-shelf',1.10,.035,.23,x,y,.27,wood);for(let col=0;col<5;col++){box(g,'bankado-gift-box',.16,.21,.16,x+(col-2)*.20,y+.13,.31,packs[(col+shelf)%packs.length]);box(g,'bankado-package-band',.035,.215,.165,x+(col-2)*.20,y+.13,.315,cream);}}
    for(let row=0;row<3;row++)for(let col=0;col<5;col++){const y=.90+row*.14;box(g,'bankado-gift-box',.18,.12,.15,x+(col-2)*.20,y,.78-row*.12,packs[(row+col)%packs.length]);}box(g,'bankado-case-glass',1.08,.85,.018,x,1.30,.43,pane);
   }
   const name=new THREE.Group();name.name='bankado-side-name';name.position.set(w*.46,1.62,.42);g.add(name);name.updateMatrixWorld(true);box(name,'bankado-side-banner',.27,2.45,.03,0,0,0,navy);for(const [i,c]of[...'千鳥屋宗家'].entries())label(name,'g100-bankado-side-'+i,c,[0,.74-i*.34,.025],{size:.19,width:.22});
   label(g,'g100-bankado-maker','千鳥屋宗家',[-w*.31,.42,.86],{size:.12,width:.95,color:'#f1e5c6'});
   for(const x of[-w*.34,0,w*.34]){box(g,'bankado-spotlight',.10,.065,.16,x,3.31,.47,bulb);const light=new THREE.PointLight('#f1dbb2',0,3.6,2);light.name='bankado-entry-light';light.position.set(x,2.62,.90);light.userData.nightIntensity=1.6;g.add(light);entranceLights.push(light);}
   box(g,'bankado-entry-threshold',w-.12,.035,.75,0,.03,.48,wood);
   g.userData.currentAppearanceVerified=false;g.userData.provenance=[{url:record.source,address:record.address,referenceOnly:true,photoDateVerified:false}];fronts.push({id:record.id,buildingId:b.gmlId,height:roof,ground,source:record.source,fullEnvelope:true,inferredStoreys:3,qualityReview:'pending',currentAppearanceVerified:false});
  }else if(record.id==='pandora-shinsaibashi'){
   const white=createWallSkin('plaster','#dbded2',surfaceMaterials),back=new THREE.MeshStandardMaterial({color:'#a4a99a',roughness:.84}),silver=new THREE.MeshStandardMaterial({color:'#aab7b0',metalness:.8,roughness:.25}),black=new THREE.MeshStandardMaterial({color:'#202520',roughness:.6}),pane=new THREE.MeshStandardMaterial({color:'#d4e1d6',transparent:true,opacity:.09,depthWrite:false,roughness:.16}),velvet=new THREE.MeshStandardMaterial({color:'#dfd6c3',roughness:.92}),jewel=new THREE.MeshStandardMaterial({color:'#d0d5d3',metalness:.82,roughness:.18}),pink=new THREE.MeshStandardMaterial({color:'#cbaab0',roughness:.65}),bulb=lit('#e6d7bb',.04,.42);
   for(const wall of b.surfaces.filter(s=>s.kind==='WallSurface')){const geo=surfaceGeometry(wall.rings);if(!geo)continue;const n=new THREE.Vector3().fromBufferAttribute(geo.attributes.normal,0);geo.dispose();const ring=wall.rings[0].slice(0,-1);trimSurface(n,ring,'pandora-white-envelope',white,wall.sourceId,.055);if(n.x<-.97){const lo=Math.min(...ring.map(p=>p[2])),hi=Math.max(...ring.map(p=>p[2]));for(const [y,ww,x,hh]of[[6.1,2.40,(lo+hi)/2-1.20,1.8],[10.2,.82,lo+.48,1.45],[10.2,.82,hi-1.30,1.45],[13.0,1.4,(lo+hi)/2-.70,1.0]])trimSurface(n,clip(clip(clip(clip(ring,2,x,true),2,x+ww,false),1,ground+y,true),1,ground+y+hh,false),'pandora-upper-inferred-window',glass,wall.sourceId,.15);}}
   box(g,'pandora-entry-back',w-.55,2.92,.045,0,1.52,.15,back);box(g,'pandora-white-fascia',w-.12,.88,.14,0,3.50,.24,white);
   for(const side of[-1,1]){const x=side*(w*.5-.15);box(g,'pandora-white-pier',.30,4.12,.22,x,2.10,.24,white);for(let i=0;i<4;i++)box(g,'pandora-facade-flute',.016,4.08,.024,x+(i-1.5)*.061,2.10,.365,back);}
   const clear=w-.68,entry=clear*.38;for(const x of[-clear*.5,-entry*.5,entry*.5,clear*.5])box(g,'pandora-silver-stile',.045,2.94,.095,x,1.54,.39,silver);for(const y of[.07,3.01])box(g,'pandora-silver-transom',clear+.045,.055,.10,0,y,.39,silver);
   for(const side of[-1,1]){const x=side*(clear+entry)*.25;box(g,'pandora-glass-panel',(clear-entry)*.5-.05,2.88,.025,x,1.54,.43,pane);}box(g,'pandora-glass-panel',entry-.055,2.88,.025,0,1.54,.45,pane);for(const side of[-1,1])box(g,'pandora-door-handle',.022,.51,.05,side*.08,1.40,.52,silver);
   label(g,'g100-pandora-name','PANDORA',[0,3.48,.33],{size:.36,width:2.55,color:'#202520'});
   for(const [x,y,angle]of[[-.06,3.805,-.30],[0,3.825,0],[.06,3.805,.30]]){const spike=box(g,'pandora-logo-crown',.018,.10,.022,x+.36,y,.36,black);spike.rotation.z=angle;}box(g,'pandora-logo-crown',.15,.018,.025,.36,3.76,.36,black);
   for(const side of[-1,1]){const x=side*(clear+entry)*.25;box(g,'pandora-display-plinth',.88,.80,.43,x,.45,.40,white);box(g,'pandora-display-tray',.82,.045,.37,x,.88,.44,velvet);for(let row=0;row<2;row++)for(let col=0;col<5;col++){const ring=new THREE.Mesh(new THREE.TorusGeometry(.037,.009,7,16),jewel);ring.name='pandora-jewelry-ring';ring.position.set(x+(col-2)*.135,.94,.33+row*.15);ring.rotation.x=-.55;g.add(ring);}
    const bust=new THREE.Mesh(new THREE.SphereGeometry(.16,16,12),velvet);bust.name='pandora-necklace-bust';bust.position.set(x,1.21,.27);bust.scale.set(.88,1.45,.35);g.add(bust);const necklace=new THREE.Mesh(new THREE.TorusGeometry(.11,.009,6,20,Math.PI*1.60),jewel);necklace.name='pandora-necklace-chain';necklace.position.set(x,1.22,.33);necklace.scale.y=1.3;necklace.rotation.z=-.95;g.add(necklace);
    box(g,'pandora-display-card',.17,.26,.02,x+side*.27,1.08,.33,pink);
   }
   for(const [i,x]of[-.38,0,.38].entries()){const globe=new THREE.Mesh(new THREE.SphereGeometry(.105,16,12),bulb);globe.name='pandora-pendant-globe';globe.position.set(x,2.25+i*.17,.27);g.add(globe);box(g,'pandora-pendant-cord',.009,.63-i*.17,.009,x,2.62+i*.085,.27,silver);}
   for(const x of[-w*.30,w*.30]){box(g,'pandora-entry-spot',.075,.05,.09,x,2.93,.54,bulb);const light=new THREE.PointLight('#efe0c7',0,3.3,2);light.name='pandora-entry-light';light.position.set(x,2.40,.85);light.userData.nightIntensity=1.5;g.add(light);entranceLights.push(light);}
   box(g,'pandora-entry-threshold',clear,.035,.64,0,.03,.43,white);
   g.userData.currentAppearanceVerified=false;g.userData.provenance=[{url:record.source,address:record.address,referenceOnly:true,photoDateVerified:false},{url:'https://stores.pandora.net/ja-jp/jp-27/osaka/jpe8d09a7d.html',interpretation:'支店住所/座標のみ'}];fronts.push({id:record.id,buildingId:b.gmlId,height:roof,ground,source:record.source,fullEnvelope:true,inferredStoreys:4,qualityReview:'pending',currentAppearanceVerified:false});
  }else if(record.id==='lush-shinsaibashi'){
   const shell=createWallSkin('stone','#91978b',surfaceMaterials),plaster=createWallSkin('plaster','#343b38',surfaceMaterials),black=new THREE.MeshStandardMaterial({color:'#17201d',roughness:.64}),back=new THREE.MeshStandardMaterial({color:'#30382e',roughness:.84}),wood=new THREE.MeshStandardMaterial({color:'#9b7f5a',roughness:.86}),paper=new THREE.MeshStandardMaterial({color:'#c8c5b1',roughness:.90}),metal=new THREE.MeshStandardMaterial({color:'#858e85',metalness:.70,roughness:.32}),pane=new THREE.MeshStandardMaterial({color:'#a9bbb0',transparent:true,opacity:.10,depthWrite:false,roughness:.17}),bulb=lit('#e5d9b7',.05,.55),soap=['#bba98e','#ca9caa','#a5bdb1','#b6b77b'].map(color=>new THREE.MeshStandardMaterial({color,roughness:.92}));
   for(const wall of b.surfaces.filter(s=>s.kind==='WallSurface')){const geo=surfaceGeometry(wall.rings);if(!geo)continue;const n=new THREE.Vector3().fromBufferAttribute(geo.attributes.normal,0);geo.dispose();const ring=wall.rings[0].slice(0,-1);trimSurface(n,ring,'lush-stone-envelope',shell,wall.sourceId,.055);if(n.x<-.97){trimSurface(n,clip(ring,1,ground+7.20,false),'lush-black-plaster',plaster,wall.sourceId,.105);const lo=Math.min(...ring.map(p=>p[2])),hi=Math.max(...ring.map(p=>p[2]));for(const [y,ww,x,hh]of[[8.25,.88,lo+.42,1.70],[8.25,.88,hi-1.30,1.70],[11.25,1.65,(lo+hi)/2-.825,1.30]])trimSurface(n,clip(clip(clip(clip(ring,2,x,true),2,x+ww,false),1,ground+y,true),1,ground+y+hh,false),'lush-upper-inferred-window',glass,wall.sourceId,.17);}}
   box(g,'lush-entry-back',w-.24,2.82,.055,0,1.44,.17,back);for(const x of[-w*.46,w*.46])box(g,'lush-door-frame',.075,2.94,.20,x,1.50,.30,black);box(g,'lush-door-frame',w-.22,.075,.20,0,2.98,.30,black);
   for(const side of[-1,1]){const door=new THREE.Group();door.name='lush-open-door';door.position.set(side*w*.43,1.48,.31);door.rotation.y=side*.95;g.add(door);box(door,'lush-open-door-pane',.45,2.78,.025,0,0,0,pane);for(const x of[-.225,.225])box(door,'lush-door-rail',.025,2.82,.045,x,0,0,black);for(const y of[-1.40,1.40])box(door,'lush-door-rail',.47,.025,.045,0,y,0,black);box(door,'lush-door-handle',.018,.27,.022,-side*.14,-.06,.05,metal);}
   label(g,'g100-lush-name','LUSH',[-.55,3.60,.17],{size:.48,width:1.98});for(const [i,text]of['FRESH','HANDMADE','COSMETICS'].entries())label(g,'g100-lush-tagline-'+i,text,[1.02,3.78-i*.15,.17],{size:i===0?.135:.103,width:.88});
   for(const side of[-1,1]){const x=side*w*.32,mat=side<0?wood:black;box(g,'lush-display-plinth',.57,.74,.43,x,.40,.62,mat);box(g,side<0?'lush-wood-display':'lush-black-display',.66,.055,.49,x,.795,.62,mat);box(g,'lush-wood-display-panel',.020,.72,.44,x-.26,.40,.62,wood);
    for(let row=0;row<2;row++)for(let col=0;col<3;col++){const px=x+(col-1)*.16,pz=.52+row*.17;if(side<0){const product=new THREE.Mesh(new THREE.SphereGeometry(.068,12,8),soap[(row+col)%4]);product.name='lush-bath-bomb';product.position.set(px,.88,pz);g.add(product);}else{for(const [name,radius,height,y,material]of[['lush-product-pot',.052,.105,.875,black],['lush-product-lid',.058,.023,.938,black],['lush-product-label',.053,.035,.882,paper]]){const pot=new THREE.Mesh(new THREE.CylinderGeometry(radius,radius,height,14),material);pot.name=name;pot.position.set(px,y,pz);g.add(pot);}}}
   }
   for(const x of[-w*.30,w*.30])for(let shelf=0;shelf<3;shelf++){const y=1.15+shelf*.45;box(g,'lush-back-shelf',.75,.035,.20,x,y,.20,wood);for(let col=0;col<4;col++){const pot=new THREE.Mesh(new THREE.CylinderGeometry(.042,.040,.105,12),black);pot.name='lush-product-pot';pot.position.set(x+(col-1.5)*.16,y+.07,.23);g.add(pot);box(g,'lush-product-soap',.08,.07,.07,x+(col-1.5)*.16,y+.035,.31,soap[(col+shelf)%4]);}}
   for(let tier=0;tier<3;tier++){const y=.75+tier*.34;box(g,'lush-bath-display-tier',.84,.065,.16,0,y,.26,wood);for(let col=0;col<5;col++){const product=new THREE.Mesh(new THREE.SphereGeometry(.063,12,8),soap[(tier+col)%4]);product.name='lush-bath-bomb';product.position.set((col-2)*.16,y+.09,.28);g.add(product);}}box(g,'lush-bath-display-foot',.78,.70,.15,0,.39,.24,black);
   for(const x of[-w*.31,0,w*.31]){box(g,'lush-entry-spot',.08,.075,.12,x,2.86,.56,bulb);const light=new THREE.PointLight('#efe1bf',0,3.5,2);light.name='lush-entry-light';light.position.set(x,2.55,.85);light.userData.nightIntensity=1.6;g.add(light);entranceLights.push(light);}
   box(g,'lush-entry-threshold',w-.14,.035,.70,0,.03,.44,paper);for(let i=0;i<6;i++)box(g,'lush-upper-inferred-vent',1.25,.028,.12,0,13.40+i*.10,.13,metal);
   g.userData.currentAppearanceVerified=false;g.userData.provenance=[{url:record.source,address:record.address,referenceOnly:true,photoDateVerified:false}];fronts.push({id:record.id,buildingId:b.gmlId,height:roof,ground,source:record.source,fullEnvelope:true,inferredStoreys:4,qualityReview:'pending',currentAppearanceVerified:false});
  }else if(record.id==='beyond-dotonbori'){
   const shell=createWallSkin('stone','#b4b8ac',surfaceMaterials),white=new THREE.MeshStandardMaterial({color:'#d1d1bf',roughness:.76}),back=new THREE.MeshStandardMaterial({color:'#797968',roughness:.87}),black=new THREE.MeshStandardMaterial({color:'#17211f',roughness:.56}),metal=new THREE.MeshStandardMaterial({color:'#98a59c',roughness:.34,metalness:.74}),wood=['#8a6d4e','#b5a184','#cabba0','#675a49'].map(color=>new THREE.MeshStandardMaterial({color,roughness:.88})),cloth=['#b89a95','#d0d0bc','#506d60','#454b63','#a9a6a0','#89634f'].map(color=>new THREE.MeshStandardMaterial({color,roughness:.95})),bulb=lit('#e6ddbb',.035,.5);
   for(const wall of b.surfaces.filter(s=>s.kind==='WallSurface')){const geo=surfaceGeometry(wall.rings);if(!geo)continue;const n=new THREE.Vector3().fromBufferAttribute(geo.attributes.normal,0);geo.dispose();const ring=wall.rings[0].slice(0,-1);trimSurface(n,ring,'beyond-stone-envelope',shell,wall.sourceId,.055);if(n.x>.97){const lo=Math.min(...ring.map(p=>p[2])),hi=Math.max(...ring.map(p=>p[2]));for(const [y,ww,x]of[[5.1,.90,lo+.32],[5.1,.90,hi-1.22],[7.7,1.25,(lo+hi)/2-.625]])trimSurface(n,clip(clip(clip(clip(ring,2,x,true),2,x+ww,false),1,ground+y,true),1,ground+y+1.25,false),'beyond-upper-inferred-window',glass,wall.sourceId,.15);}}
   box(g,'beyond-entry-back',w*.92,2.88,.04,0,1.50,.15,back);for(const x of[-w*.47,w*.47])box(g,'beyond-entry-pier',.10,4.15,.20,x,2.14,.19,white);
   for(let i=0;i<18;i++)box(g,'beyond-wood-fascia-strip',(w-.14)/18-.008,.83+(i%3)*.10,.14,(i-8.5)*(w-.14)/18,3.94+(i%2)*.045,.21,wood[[1,0,2,1,3,2][i%6]]);
   box(g,'beyond-entry-lintel',w-.20,.32,.16,0,3.18,.20,white);box(g,'beyond-small-sign',.45,.29,.055,0,3.19,.32,black);label(g,'g100-beyond-name','BEYOND',[0,3.23,.365],{size:.066,width:.40});label(g,'g100-beyond-osaka','OSAKA',[0,3.12,.365],{size:.042,width:.29});
   const outline=[[-.12,.36],[-.28,.29],[-.44,.07],[-.29,-.04],[-.21,.10],[-.21,-.42],[.21,-.42],[.21,.10],[.29,-.04],[.44,.07],[.28,.29],[.12,.36],[.07,.27],[-.07,.27]],shape=new THREE.Shape();outline.forEach(([x,y],i)=>i?shape.lineTo(x,y):shape.moveTo(x,y));shape.closePath();const shirtGeo=new THREE.ExtrudeGeometry(shape,{depth:.065,bevelEnabled:true,bevelThickness:.014,bevelSize:.012,bevelSegments:2,steps:1});
   const shirt=(x,y,z,index,scale=1)=>{const garment=new THREE.Mesh(shirtGeo,cloth[index]);garment.name='beyond-shirt';garment.position.set(x,y,z);garment.scale.setScalar(scale);g.add(garment);for(const side of[-1,1]){const collar=box(g,'beyond-shirt-collar',.075*scale,.13*scale,.025,x+side*.070*scale,y+.25*scale,z+.085*scale,white);collar.rotation.z=side*.40;}return garment;};
   for(const side of[-1,1]){
    const x=side*w*.33;box(g,'beyond-garment-rack',.035,2.2,.035,x,1.15,.30,metal);box(g,'beyond-garment-rack-foot',.45,.055,.44,x,.07,.43,metal);box(g,'beyond-garment-rack',.73,.035,.035,x,2.25,.29,metal);
    for(let i=0;i<3;i++){const sx=x+(i-1)*.22;box(g,'beyond-hanger',.19,.018,.025,sx,2.16,.27,wood[1]);box(g,'beyond-hanger-hook',.014,.10,.018,sx,2.22,.27,metal);shirt(sx,1.80,.20+i*.075,(i+(side>0?2:0))%cloth.length,.65);}
    const mx=side*w*.34;shirt(mx,1.43,.60,side<0?3:2,.88);const neck=new THREE.Mesh(new THREE.CylinderGeometry(.065,.065,.15,14),white);neck.name='beyond-mannequin-neck';neck.position.set(mx,1.80,.65);g.add(neck);box(g,'beyond-mannequin-waist',.37,.15,.19,mx,1.03,.63,side<0?cloth[3]:cloth[5]);for(const dx of[-.10,.10]){const trousers=new THREE.Mesh(new THREE.CylinderGeometry(.090,.075,.82,12),side<0?cloth[3]:cloth[5]);trousers.name='beyond-mannequin-trousers';trousers.scale.z=.90;trousers.position.set(mx+dx,.59,.63);trousers.rotation.z=dx<0?.035:-.035;g.add(trousers);}
   }
   box(g,'beyond-garment-rack',.035,1.40,.035,-.18,.79,.62,metal);box(g,'beyond-garment-rack-foot',.62,.045,.37,-.18,.06,.62,metal);box(g,'beyond-garment-rack',.70,.03,.025,-.18,1.49,.62,metal);shirt(-.18,1.08,.58,1,.85);for(const x of[-.36,-.18,0])box(g,'beyond-hanger',.14,.016,.025,x,1.48,.60,wood[2]);
   for(const x of[-w*.30,w*.30]){const lamp=new THREE.PointLight('#f2e5c5',0,3.3,2);lamp.name='beyond-entry-light';lamp.position.set(x,2.70,1.0);lamp.userData.nightIntensity=1.8;g.add(lamp);entranceLights.push(lamp);box(g,'beyond-spotlight',.08,.09,.14,x,2.94,.45,bulb);}
   box(g,'beyond-entry-threshold',w-.12,.035,.76,0,.033,.46,black);
   g.userData.currentAppearanceVerified=false;g.userData.provenance=[{url:record.source,documentDate:'2013-05-23',address:record.address,referenceOnly:true,photoDateVerified:false},{url:'https://ebisubashi-magazine.com/namba-beyond/',articlePublished:'2023-05-29',referenceOnly:true,photoDateVerified:false}];fronts.push({id:record.id,buildingId:b.gmlId,height:roof,ground,source:record.source,fullEnvelope:true,inferredStoreys:3,qualityReview:'pending',currentAppearanceVerified:false});
  }else if(record.id==='flava-dotonbori'){
   const plaster=createWallSkin('plaster','#d4d0be',surfaceMaterials),black=new THREE.MeshStandardMaterial({color:'#17201f',roughness:.61}),metal=new THREE.MeshStandardMaterial({color:'#aeb8ae',roughness:.38,metalness:.65}),oak=new THREE.MeshStandardMaterial({color:'#796445',roughness:.82}),light=lit('#e3d9b6',.03,.40),hats=['#21302e','#b39f7d','#464e60','#99735d','#726b56','#2c4954'].map(color=>new THREE.MeshStandardMaterial({color,roughness:.90}));
   for(const wall of b.surfaces.filter(s=>s.kind==='WallSurface')){const geo=surfaceGeometry(wall.rings);if(!geo)continue;const n=new THREE.Vector3().fromBufferAttribute(geo.attributes.normal,0);geo.dispose();const ring=wall.rings[0].slice(0,-1);trimSurface(n,ring,'flava-white-envelope',plaster,wall.sourceId,.055);if(n.x>.97){const lo=Math.min(...ring.map(p=>p[2])),hi=Math.max(...ring.map(p=>p[2]));trimSurface(n,clip(clip(clip(clip(ring,2,lo+.50,true),2,hi-.50,false),1,ground+9.2,true),1,ground+11.25,false),'flava-upper-inferred-window',glass,wall.sourceId,.15);}}
   box(g,'flava-entry-recess',w*.77,2.95,.06,0,1.53,.16,black);
   for(const x of[-w*.405,w*.405])box(g,'flava-entry-black-frame',.15,3.08,.22,x,1.60,.28,black);box(g,'flava-entry-black-frame',w*.86,.16,.23,0,3.12,.28,black);
   box(g,'flava-name-light-wash',w*.86,.025,.05,0,3.26,.25,light);label(g,'g100-flava-name','FLAVA HAT',[0,3.48,.30],{size:.34,width:w*.78,color:'#f0e8cd'});
   box(g,'flava-second-frame',w*.88,2.25,.22,0,5.93,.23,black);box(g,'flava-second-window',w*.80,2.04,.04,0,5.93,.37,glass);box(g,'flava-second-frame-bottom',w*.88,.07,.12,0,4.82,.38,light);
   for(const x of[-w*.22,w*.22])box(g,'flava-second-mullion',.035,2.02,.045,x,5.93,.42,metal);
   const meshLines=[];for(let x=-w*.40;x<w*.4;x+=.21){meshLines.push(new THREE.Vector3(x,4.93,.42),new THREE.Vector3(Math.min(x+.8,w*.4),6.92,.42));}const grid=new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(meshLines),new THREE.LineBasicMaterial({color:'#87968d',transparent:true,opacity:.21}));grid.name='flava-second-wire-glass';g.add(grid);
   const era=new THREE.Group();era.name='flava-newera-label';era.position.set(w*.31,1.95,.44);era.rotation.z=-Math.PI/2;g.add(era);era.updateMatrixWorld(true);box(era,'flava-newera-case',1.73,.36,.045,0,0,0,black);label(era,'g100-flava-newera','2F NEW ERA',[0,0,.035],{size:.17,width:1.65,color:'#d5da3b'});
   const crown=new THREE.SphereGeometry(.14,14,8,0,Math.PI*2,0,Math.PI/2),brim=new THREE.CylinderGeometry(.18,.18,.025,18);
   const hat=(x,y,z,material)=>{const cap=new THREE.Mesh(crown,material);cap.name='flava-hat-crown';cap.position.set(x,y,z);cap.scale.set(1,.90,1.15);g.add(cap);const bill=new THREE.Mesh(brim,material);bill.name='flava-hat-brim';bill.scale.set(1,.70,1.15);bill.position.set(x,y,z+.085);g.add(bill);};
   for(const side of[-1,1]){const x=side*w*.33;box(g,'flava-hat-recess-board',.46,2.55,.05,x,1.56,.24,oak);for(let row=0;row<5;row++){box(g,'flava-hat-shelf',.48,.035,.30,x,.56+row*.44,.39,black);hat(x,.59+row*.44,.41,hats[(row+(side>0?1:0))%hats.length]);}}
   for(const x of[-w*.43,-w*.16])box(g,'flava-basket-frame',.035,.94,.035,x,.52,.74,metal);box(g,'flava-basket-frame',w*.30,.04,.38,-w*.30,.69,.75,metal);for(const x of[-w*.42,-w*.29,-w*.16])hat(x,.77,.76,hats[2]);
   const base=new THREE.Mesh(new THREE.CylinderGeometry(.22,.24,.07,20),metal);base.name='flava-stand-base';base.position.set(w*.39,.06,.72);g.add(base);box(g,'flava-glasses-rack-pole',.04,2.12,.04,w*.39,1.15,.67,metal);
   for(let row=0;row<7;row++)for(const side of[-1,1]){const x=w*.39+side*.105,y=.66+row*.22;box(g,'flava-glasses-rack-arm',.21,.018,.03,x,y,.72,metal);for(const eye of[-1,1]){const ring=new THREE.Mesh(new THREE.TorusGeometry(.042,.007,5,14),metal);ring.name='flava-glasses-ring';ring.position.set(x+eye*.047,y,.765);g.add(ring);}box(g,'flava-glasses-bridge',.022,.008,.012,x,y,.765,metal);}
   // shortcut: 입구에서 보이는 얕은 진열만 만들고 내부 동선/실측 배치는 별도 보존해.
   box(g,'flava-central-hat-stand',.045,1.65,.045,-.12,.90,.26,metal);for(let i=0;i<3;i++){box(g,'flava-central-hat-shelf',.46,.035,.25,-.12,.75+i*.43,.28,oak);hat(-.12,.78+i*.43,.31,hats[i+1]);}
   for(const x of[-w*.30,w*.30]){const lamp=new THREE.PointLight('#f1dfb5',0,3.6,2);lamp.name='flava-entry-light';lamp.position.set(x,2.78,1.02);lamp.userData.nightIntensity=2.5;g.add(lamp);entranceLights.push(lamp);box(g,'flava-entry-lamp',.10,.07,.14,x,2.90,.55,light);}
   box(g,'flava-entry-threshold',w*.78,.035,.71,0,.033,.45,oak);
   g.userData.currentAppearanceVerified=false;g.userData.provenance=[{url:record.source,address:record.address,referenceOnly:true,photoDateVerified:false},{url:'https://ebisubashi-magazine.com/flavahat-dotonbori/',articlePublished:'2023-03-29',referenceOnly:true,photoDateVerified:false,exteriorPhoto:'P2281426R.jpg'}];fronts.push({id:record.id,buildingId:b.gmlId,height:roof,ground,source:record.source,fullEnvelope:true,inferredStoreys:3,qualityReview:'pending',currentAppearanceVerified:false});
  }else if(record.id==='tokia-ebisu'){
   const shell=createWallSkin('stone','#b7b9af',surfaceMaterials),white=lit('#d8ddd3',.015,.16),signBlue=lit('#0343bc',.10,.58),red=lit('#b82832',.02,.22),black=new THREE.MeshStandardMaterial({color:'#111b1b',roughness:.57}),silver=new THREE.MeshStandardMaterial({color:'#a7b3ad',roughness:.33,metalness:.72}),dial=lit('#d8d8bd',.015,.14),warm=lit('#ddd4b0',.03,.68);
   for(const wall of b.surfaces.filter(s=>s.kind==='WallSurface')){
    const geo=surfaceGeometry(wall.rings);if(!geo)continue;const n=new THREE.Vector3().fromBufferAttribute(geo.attributes.normal,0);geo.dispose();const ring=wall.rings[0].slice(0,-1);
    trimSurface(n,ring,'tokia-stone-envelope',shell,wall.sourceId,.055);
    if(n.x>.97){const axis=2,lo=Math.min(...ring.map(p=>p[axis])),hi=Math.max(...ring.map(p=>p[axis]));for(const y of[ground+4.8,ground+7.45])for(const x of[lo+.38,lo+1.87]){const cut=clip(clip(clip(clip(ring,axis,x,true),axis,x+.72,false),1,y,true),1,y+1.28,false);trimSurface(n,cut,'tokia-upper-inferred-window',glass,wall.sourceId,.13);}for(const y of[ground+4.52,ground+7.15,ground+roof-.12])trimSurface(n,clip(clip(ring,1,y,true),1,y+.07,false),'tokia-inferred-floor-trim',silver,wall.sourceId,.18);}
   }
   box(g,'tokia-recess-back',w-.12,2.92,.06,0,1.51,.15,black);
   for(const x of[-w/2+.05,w/2-.05])box(g,'tokia-entry-pier',.10,4.0,.24,x,2.04,.17,silver);
   box(g,'tokia-entry-threshold',w-.20,.045,.74,0,.045,.47,silver);
   box(g,'tokia-blue-fascia-frame',w-.07,.94,.21,0,3.47,.24,silver);box(g,'tokia-blue-fascia',w-.16,.83,.055,0,3.47,.38,signBlue);
    label(g,'g100-tokia-kanji','時計倉庫',[-w*.255,3.47,.435],{size:.30,width:w*.40});
    label(g,'g100-tokia-toki','TOKI',[w*.144,3.47,.435],{size:.46,width:w*.367});
    label(g,'g100-tokia-a','A',[w*.388,3.47,.435],{size:.46,width:w*.115,color:'#c7202e'});
   for(const side of[-1,1]){
    const x=side*w*.345,caseW=w*.28;
    box(g,'tokia-display-case',caseW,1.73,.34,x,.94,.43,white);box(g,'tokia-display-case-black',caseW-.085,1.08,.035,x,1.15,.62,black);
    for(const dx of[-.24,.24])box(g,'tokia-lower-cupboard',caseW*.43,.48,.027,x+dx*caseW,.38,.62,white);
    box(g,'tokia-bus-body',caseW,.77,.26,x,2.25,.45,red);box(g,'tokia-bus-display-black',caseW-.10,.54,.03,x,2.32,.60,black);box(g,'tokia-bus-white-roof',caseW+.02,.065,.28,x,2.67,.45,white);box(g,'tokia-bus-bumper',caseW+.07,.045,.05,x,1.88,.64,white);
    for(const dx of[-.30,.30]){const wheel=new THREE.Mesh(new THREE.CylinderGeometry(.115,.115,.04,20),black);wheel.name='tokia-bus-wheel';wheel.rotation.x=Math.PI/2;wheel.position.set(x+dx*caseW,1.88,.59);g.add(wheel);const hub=new THREE.Mesh(new THREE.CylinderGeometry(.070,.070,.045,16),white);hub.rotation.x=Math.PI/2;hub.position.copy(wheel.position);hub.position.z+=.025;hub.name='tokia-bus-wheel-hub';g.add(hub);}
    for(const [rows,base,spacing]of[[5,.73,.205],[3,2.11,.19]])for(let row=0;row<rows;row++)for(let col=0;col<7;col++){
     const wx=x+(col-3)*(caseW-.17)/7,wy=base+row*spacing,face=new THREE.Mesh(new THREE.CylinderGeometry(.038,.038,.017,12),dial);face.name='tokia-watch-dial';face.rotation.x=Math.PI/2;face.position.set(wx,wy,.655);g.add(face);
     box(g,'tokia-watch-band',.043,.139,.012,wx,wy,.640,row%2?silver:black);box(g,'tokia-watch-hand',.010,.032,.006,wx,wy+.012,.669,black);box(g,'tokia-watch-hand',.026,.008,.006,wx+.010,wy,.669,black);
    }
    for(let i=0;i<3;i++)box(g,'tokia-display-shelf',caseW-.09,.020,.035,x,.62+i*.42,.66,white);
   }
   box(g,'tokia-light-track',w-.24,.045,.065,0,2.93,.39,silver);
   for(let i=0;i<8;i++){const lamp=new THREE.Mesh(new THREE.CylinderGeometry(.035,.054,.12,12),warm);lamp.name='tokia-spotlight';lamp.position.set((i-3.5)*(w-.38)/8,2.86,.45);lamp.rotation.x=.48;g.add(lamp);box(g,'tokia-spotlight-stem',.018,.12,.018,lamp.position.x,2.98,.40,silver);}
   
   g.userData.currentAppearanceVerified=false;g.userData.provenance=[{url:record.source,documentDate:'2013-05-23',address:record.address,referenceOnly:true,photoDateVerified:false,uploadPathYearMonth:'2026/03'}
  
,{url:'https://ebisubashi-magazine.com/tokei-souko-tokia-ebisubashi/',articlePublished:'2020-02-08',referenceOnly:true,photoDateVerified:false}];
   fronts.push({id:record.id,buildingId:b.gmlId,height:roof,ground,source:record.source,fullEnvelope:true,inferredStoreys:3,qualityReview:'pending',currentAppearanceVerified:false});
  }else if(record.id==='tsutaya-ebisubashi'){
    const shell=createWallSkin('metal','#8e948f',surfaceMaterials),charcoal=new THREE.MeshStandardMaterial({color:'#242c2d',roughness:.52,metalness:.45}),silver=new THREE.MeshStandardMaterial({color:'#a7afa7',roughness:.38,metalness:.70}),cafeGlass=lit('#6e8077',.018,.22),screen=lit('#3974a0',.03,1.22),yellow=lit('#e6d541',.025,1.10),tBlue=lit('#23487e',.01,.16),paper=lit('#d5d1ae',.02,.22),green=lit('#176447',.01,.25);
   const cafePane=new THREE.MeshStandardMaterial({color:'#a9bdb2',transparent:true,opacity:.12,depthWrite:false,roughness:.16,metalness:.08}),recess=new THREE.MeshStandardMaterial({color:'#202c28',roughness:.8}),cafeWood=new THREE.MeshStandardMaterial({color:'#6e4f35',roughness:.82}),lamps=lit('#dab98a',.025,.65);
   for(const wall of b.surfaces.filter(s=>s.kind==='WallSurface')){
    const geo=surfaceGeometry(wall.rings);if(!geo)continue;const n=new THREE.Vector3().fromBufferAttribute(geo.attributes.normal,0);geo.dispose();const ring=wall.rings[0].slice(0,-1),axis=Math.abs(n.x)>.6?2:0,lo=Math.min(...ring.map(p=>p[axis])),hi=Math.max(...ring.map(p=>p[axis])),cut=(x0,x1,y0,y1)=>clip(clip(clip(clip(ring,axis,x0,true),axis,x1,false),1,y0,true),1,y1,false);
    trimSurface(n,ring,'tsutaya-metal-envelope',shell,wall.sourceId,.055);
    if(n.z<-.97){
     for(const [low,high]of[[ground+.25,ground+3.64],[ground+4.95,ground+8.90]]){
      trimSurface(n,cut(lo+.12,hi-.12,low,high),'tsutaya-north-recess',recess,wall.sourceId,.16);
      trimSurface(n,cut(lo+.12,hi-.12,low,high),'tsutaya-north-glazing',cafePane,wall.sourceId,.66);
      for(let x=lo+.12;x<hi;x+=1.62)trimSurface(n,cut(x,x+.07,low-.04,high+.04),'tsutaya-north-mullion',silver,wall.sourceId,.74);
      for(const y of[low,high])trimSurface(n,cut(lo,hi,y-.07,y+.07),'tsutaya-north-glass-transom',silver,wall.sourceId,.74);
     }
     for(const side of[-1,1]){
      const x=side<0?lo+.15:hi-2.05;trimSurface(n,cut(x,x+1.90,ground+9.3,ground+roof-.18),'tsutaya-north-side-glass',cafeGlass,wall.sourceId,.16);
      for(let y=ground+9.3;y<ground+roof-.2;y+=2.1)trimSurface(n,cut(x-.08,x+1.98,y,y+.12),'tsutaya-side-stair-landing',silver,wall.sourceId,.31);
     }
    }else if(n.x<-.97){
     for(let y=ground+.30;y<Math.min(ground+31,Math.max(...ring.map(p=>p[1])));y+=4.75){
       trimSurface(n,cut(lo+.14,hi-.14,y,y+4.34),'tsutaya-west-window',cafeGlass,wall.sourceId,.17);
       trimSurface(n,cut(lo,hi,y+4.35,y+4.53),'tsutaya-west-floor',silver,wall.sourceId,.31);
       for(let x=lo+.16;x<hi;x+=2.3)trimSurface(n,cut(x,x+.07,y,y+4.35),'tsutaya-west-mullion',silver,wall.sourceId,.25);
      }
      if(wall.sourceId==='poly-5404ab67-d5db-419d-a829-d34f8f273be2'){
       const west=new THREE.Group(),[x,,aZ]=ring[0],z=55;
       west.name='tsutaya-west-signs';west.position.copy(new THREE.Vector3(x-(z-aZ)*n.z/n.x,ground,z).applyMatrix4(inverse));
       west.rotation.y=Math.atan2(n.x,n.z)-g.rotation.y;g.add(west);west.updateMatrixWorld(true);
       box(west,'tsutaya-west-fascia',14,.90,.14,0,4.3,.34,charcoal);
       label(west,'g100-tsutaya-west-name','TSUTAYA',[0,4.3,.425],{size:.70,width:10.5,height:.82});
       box(west,'tsutaya-cosme-case',4.2,1.6,.16,4,7.6,.35,lit('#398f8f',.01,.24));
       label(west,'g100-tsutaya-cosme','@cosme STORE',[4,7.6,.445],{size:.41,width:3.9});
      }
    }else{
     for(let y=ground+2.5;y<ground+29;y+=5.4)for(let x=lo+.6;x<hi-1;x+=4.2){trimSurface(n,cut(x,x+1.10,y,y+1.8),'tsutaya-inferred-service-frame',charcoal,wall.sourceId,.13);trimSurface(n,cut(x+.07,x+1.03,y+.07,y+1.73),'tsutaya-inferred-service-window',cafeGlass,wall.sourceId,.20);}
    }
   }
   // shortcut: 窓越しに見える浅い展示だけ。店内の実測配置/入室は別制作。
   for(const floor of[0,4.75])for(let i=0;i<10;i++){
    const x=(i-4.5)*w/11;if(Math.abs(x)<2.0&&floor===0)continue;
    box(g,'tsutaya-cafe-counter',1.55,.09,.26,x,floor+1.03,.37,cafeWood);for(const side of[-1,1])box(g,'tsutaya-cafe-counter-leg',.045,.82,.055,x+side*.59,floor+.57,.35,charcoal);
    box(g,'tsutaya-cafe-chair-back',.42,.48,.06,x,floor+.87,.53,cafeWood);for(const side of[-1,1])box(g,'tsutaya-cafe-chair-leg',.04,.62,.045,x+side*.17,floor+.40,.50,charcoal);
    const pendant=new THREE.Mesh(new THREE.CylinderGeometry(.13,.23,.14,16),lamps);pendant.name='tsutaya-cafe-pendant';pendant.position.set(x,floor+3.13,.38);g.add(pendant);box(g,'tsutaya-cafe-pendant-cable',.014,.36,.014,x,floor+3.38,.38,charcoal);
    for(let j=0;j<3;j++)box(g,'tsutaya-cafe-window-book',.10,.26+j*.035,.075,x+.32+j*.11,floor+1.21,.44,j%2?cafeWood:paper);
   }
   const signW=w*.73,signTop=roof-7.05,signBottom=9.65,signH=signTop-signBottom;
   box(g,'tsutaya-main-screen-frame',signW+.42,signH+.42,.32,0,(signTop+signBottom)/2,.27,charcoal);
    box(g,'tsutaya-main-screen',signW,signH,.10,0,(signTop+signBottom)/2,.49,screen);
    displayHousing(g,'tsutaya',[0,(signTop+signBottom)/2,.54,signW+.20,signH+.20],charcoal,'#8adcf3',1.48);
   for(let i=0;i<7;i++){
    const book=new THREE.Group();book.position.set((i-3)*signW*.101,signBottom+signH*.45+Math.sin(i*.9)*1.2,.59);book.rotation.z=(i-3)*.075;g.add(book);
    box(book,'tsutaya-screen-book',signW*.075,signH*.32,.055,0,0,0,i%2?paper:tBlue);box(book,'tsutaya-screen-book-spine',.07,signH*.32,.065,-signW*.034,0,.045,silver);
   }
   label(g,'g100-tsutaya-screen-caption','BOOK / MUSIC / CULTURE',[0,signBottom+signH*.82,.65],{size:.83,width:signW*.88,ko:'BOOK / MUSIC / CULTURE',fictional:true,color:'#eee7c8'});
   
   box(g,'tsutaya-screen-footer',signW,1.0,.12,0,signBottom+.5,.60,charcoal);label(g,'g100-tsutaya-screen-title','TSUTAYA EBISUBASHI',[0,signBottom+.5,.69],{size:.57,width:signW*.91});
   const topH=6.05,topY=roof-topH/2-.18;box(g,'tsutaya-upper-blue-case',signW,topH,.24,0,topY,.27,tBlue);
   box(g,'tsutaya-yellow-t-bar',signW,.99,.07,0,topY+topH/2-.50,.44,yellow);box(g,'tsutaya-yellow-t-stem',signW*.25,topH-.99,.07,0,topY-.49,.44,yellow);
   for(const x of[-signW/2-.35,signW/2+.35]){box(g,'tsutaya-screen-upright',.21,roof-9.2,.28,x,(roof+9.0)/2,.26,silver);for(let y=9.9;y<roof-.2;y+=1.55)box(g,'tsutaya-screen-return',1.1,.10,.36,x,y,.22,silver);}
   box(g,'tsutaya-ground-fascia',w,1.05,.20,0,4.25,.25,charcoal);label(g,'g100-tsutaya-retail-name','TSUTAYA',[w*.25,4.25,.40],{size:.84,width:w*.40});label(g,'g100-tsutaya-cafe-name','STARBUCKS COFFEE',[-w*.22,4.25,.40],{size:.55,width:w*.46});
   for(const x of[-1.48,0,1.48])box(g,'tsutaya-entry-stile',.07,3.5,.15,x,1.95,.32,silver);for(const x of[-.18,.18])box(g,'tsutaya-entry-pull',.035,.70,.07,x,1.55,.43,silver);
   box(g,'tsutaya-door-head',3.1,.17,.34,0,3.70,.27,silver);box(g,'tsutaya-threshold',3.1,.06,.28,0,.09,.24,silver);
   const roundel=new THREE.Group();roundel.name='tsutaya-cafe-roundel-group';roundel.position.set(w*.29,7.55,.86);g.add(roundel);const disk=new THREE.Mesh(new THREE.CylinderGeometry(1.23,1.23,.10,48),green);disk.name='tsutaya-cafe-roundel';disk.rotation.x=Math.PI/2;roundel.add(disk);const ring=new THREE.Mesh(new THREE.TorusGeometry(1.10,.045,8,48),paper);ring.name='tsutaya-roundel-ring';ring.position.z=.08;roundel.add(ring);
   const head=new THREE.Mesh(new THREE.SphereGeometry(.24,12,8),paper);head.name='tsutaya-roundel-simplified-head';head.position.set(0,.24,.09);head.scale.z=.18;roundel.add(head);box(roundel,'tsutaya-roundel-simplified-body',.31,.60,.04,0,-.25,.12,paper);for(const side of[-1,1])for(let i=0;i<3;i++){const tail=box(roundel,'tsutaya-roundel-simplified-tail',.10,.60,.04,side*(.43+i*.17),-.18,.12,paper);tail.rotation.z=side*(.15+i*.15);}for(const x of[-.25,0,.25]){const crown=box(roundel,'tsutaya-roundel-crown',.10,.25,.04,x,.64,.12,paper);crown.rotation.z=-x;}
   label(g,'g100-tsutaya-era','資料写真参考・現行広告は未確認',[0,9.1,.40],{size:.25,width:w*.86,ko:'자료 사진 참고 · 현행 광고는 미확인입니다',fictional:true});
   g.userData.currentAppearanceVerified=false;g.userData.adContent='original-inferred-book-motif-not-current-campaign';g.userData.logoDetail='simplified-inferred-not-official-artwork';g.userData.provenance=[{url:'https://store.starbucks.co.jp/detail-2005/',address:record.address,lat:34.6686601266,lon:135.501465004},{url:record.source,photo:record.photo,referenceOnly:true,photoDateVerified:false},{photo:'assets/references/osaka-photo-survey/night-arcades/images/03-osaka-tourism.jpg',scope:'北側カフェ/街路の関係',referenceOnly:true},{photo:'assets/references/osaka-photo-survey/night-arcades/images/22-ebisubashi-illumination.jpg',scope:'西側ガラス・TSUTAYA/@cosmeの資料時点',referenceOnly:true}];
   fronts.push({id:record.id,buildingId:b.gmlId,height:roof,ground,source:record.source,fullEnvelope:true,reportedStoreys:6,qualityReview:'pending',currentAppearanceVerified:false});
  }else if(record.id==='arcade-shinsai'){
   const bronze=lit('#986f4d',.015,.20),amber=lit('#a88b69',.025,.32),charcoal=new THREE.MeshStandardMaterial({color:'#323939',metalness:.55,roughness:.40}),plaque=lit('#495060',.01,.14),pink=lit('#b45d73',.015,.22),ivory=lit('#d5d6c9',.015,.14),top=roof-.18,opening=b.baseY+5.70-ground,gateW=w+1.4,plaqueW=w*.88,plaqueH=Math.min(3.5,roof*.33),panelBottom=top-plaqueH,bandH=panelBottom-opening;
   box(g,'arcade-shinsai-name-case',plaqueW,plaqueH,.18,0,top-plaqueH/2,.22,plaque);
   for(const side of[-1,1])for(const offset of[.08,.31]){
    const x=side*(plaqueW/2+offset);box(g,'arcade-shinsai-upper-stile',.10,plaqueH+.16,.25,x,top-plaqueH/2,.32,charcoal);
    for(const yy of[top-.25,panelBottom+.25])box(g,'arcade-shinsai-upper-connector',.30,.12,.25,x,yy,.32,charcoal);
   }
   for(const yy of[top,panelBottom])box(g,'arcade-shinsai-plaque-rim',plaqueW+.76,.12,.28,0,yy,.33,charcoal);
   const heart=new THREE.Shape();heart.moveTo(0,-.5);heart.bezierCurveTo(.90,.05,.70,.75,0,.35);heart.bezierCurveTo(-.70,.75,-.90,.05,0,-.5);
   const heartGeo=new THREE.ExtrudeGeometry(heart,{depth:.055,bevelEnabled:false,curveSegments:10}),logoY=top-.84;
   for(const [row,[xs,yy,m]]of[[[-.31,.31],.40,ivory],[[-.62,0,.62],0,pink],[[-.31,.31],-.40,ivory],[[0],-.80,pink]].entries())for(const x of xs){
    const depth=.39+row*.06,border=new THREE.Mesh(heartGeo,charcoal);border.name='arcade-shinsai-heart-border';border.position.set(x,logoY+yy*.7,depth-.025);border.scale.set(.51,.44,.70);g.add(border);
    const mesh=new THREE.Mesh(heartGeo,m);mesh.name='arcade-shinsai-heart';mesh.position.set(x,logoY+yy*.7,depth);mesh.scale.set(.46,.40,.70);g.add(mesh);
   }
   label(g,'g100-arcade-shinsai-name','心斎橋筋',[0,top-2.25,.44],{size:.62,width:plaqueW*.90,color:'#e2e3db'});
   label(g,'g100-arcade-shinsai-roman','SHIN SAI BASHI-SUJI',[0,top-2.95,.44],{size:.24,width:plaqueW*.91,color:'#d6dad1'});
   for(let row=0;row<3;row++)for(let col=0;col<10;col++){
    const cw=gateW/10,ch=bandH/3,x=-gateW/2+(col+.5)*cw,y=opening+(row+.5)*ch;
    box(g,'arcade-shinsai-amber-glass',cw-.13,ch-.13,.07,x,y,.15,amber);
   }
   for(let col=0;col<=10;col++)box(g,'arcade-shinsai-bronze-grid',.105,bandH+.12,.28,-gateW/2+col*gateW/10,opening+bandH/2,.27,charcoal);
   for(let row=0;row<=3;row++)box(g,'arcade-shinsai-bronze-grid',gateW,.105,.28,0,opening+row*bandH/3,.27,charcoal);
   const radius=w*.45,spring=opening-1.45,rise=1.30;
   for(const side of[-1,1]){
    box(g,'arcade-shinsai-portal-post',.16,opening,.25,side*(gateW/2-.07),opening/2,.25,charcoal);
    box(g,'arcade-shinsai-wing-glass',Math.max(.22,gateW/2-radius-.16),1.28,.07,side*(radius+gateW/2)/2,opening-.70,.15,amber);
    const shape=new THREE.Shape();shape.moveTo(side*gateW/2,opening+.05);shape.lineTo(side*radius,opening+.05);shape.lineTo(side*radius,spring);shape.quadraticCurveTo(side*(radius+.18),opening-.42,side*gateW/2,opening-.55);shape.closePath();const spandrel=new THREE.Mesh(new THREE.ShapeGeometry(shape),charcoal);spandrel.name='arcade-shinsai-curved-spandrel';spandrel.position.z=.34;g.add(spandrel);
   }
   for(const depth of[.10,-.65,-1.40]){
    const points=Array.from({length:33},(_,i)=>{const t=Math.PI*i/32;return new THREE.Vector3(radius*Math.cos(t),spring+rise*Math.sin(t),depth);}),curve=new THREE.CatmullRomCurve3(points),rib=new THREE.Mesh(new THREE.TubeGeometry(curve,48,.065,8,false),bronze);rib.name='arcade-shinsai-arched-rib';g.add(rib);
   }
   for(const x of[-radius*.7,radius*.7]){const light=new THREE.PointLight('#e8c28b',0,7,2);light.name='arcade-shinsai-entry-light';light.userData.nightIntensity=.8;light.position.set(x,opening-.22,.36);g.add(light);entranceLights.push(light);}
   g.userData.openingHeight=opening;g.userData.currentAppearanceVerified=false;g.userData.provenance=[{url:record.source,photo:record.photo,referenceOnly:true,photoDateVerified:false,interpretation:'南入口の青銅格子・8ハート/和文/ローマ字と曲面を参考。寸法は公式高さ/既存推定通行高の範囲に合わせ、全長/全店舗の現行確認ではありません。'}];
   fronts.push({id:record.id,buildingId:b.gmlId,ground,height:roof,source:record.source,entranceOnly:true,fullEnvelope:false,qualityReview:'pending',currentAppearanceVerified:false});
  }else if(record.id==='arcade-ebisu'){
   const white=lit('#e5e9df',.015,.14),pale=lit('#b1d1ca',.025,.24),edge=new THREE.MeshStandardMaterial({color:'#d0d6ce',metalness:.4,roughness:.45}),top=roof-.18,opening=b.baseY+5.70-ground,beamY=opening+.35,upperW=w*.59;
   for(const x of[-w*.46,w*.46])box(g,'arcade-ebisu-portal-post',.20,opening,.26,x,opening/2,.13,white);
   box(g,'arcade-ebisu-canopy-soffit',w,.20,.95,0,opening+.08,.30,white);
   box(g,'arcade-ebisu-roman-case',w,.74,.22,0,beamY,.82,white);
   label(g,'g100-arcade-ebisu-roman','EBISU BASHI-SUJI',[0,beamY,.95],{size:.39,width:w*.78,color:'#232a24'});
   const bottom=beamY+.40,upperH=top-bottom,columns=10,rows=8;
   box(g,'arcade-ebisu-upper-grid-back',upperW,upperH,.16,0,(bottom+top)/2,.10,pale);
   for(let i=0;i<=columns;i++)box(g,'arcade-ebisu-upper-grid',.045,upperH,.09,-upperW/2+i*upperW/columns,(bottom+top)/2,.23,white);
   for(let j=0;j<=rows;j++)box(g,'arcade-ebisu-upper-grid-horizontal',upperW,.045,.09,0,bottom+j*upperH/rows,.23,white);
   for(let i=0;i<16;i++)box(g,'arcade-ebisu-glass-block',w/16-.045,.36,.10,-w/2+(i+.5)*w/16,beamY+.64,.79,pale);
   for(const x of[-upperW*.56,upperW*.56])for(let j=0;j<8;j++)box(g,'arcade-ebisu-stepped-return',.16,upperH/8-.045,.29,x,bottom+(j+.5)*upperH/8,-.04,edge);
   box(g,'arcade-ebisu-upper-cap',w,.54,.20,0,top-.27,.17,white);
   for(let i=0;i<16;i++)box(g,'arcade-ebisu-cap-glazing',w/16-.045,.44,.055,-w/2+(i+.5)*w/16,top-.27,.30,pale);
   const signY=bottom+upperH*.31,signW=upperW*.69;
   box(g,'arcade-ebisu-name-case',signW,1.13,.11,0,signY,.32,white);
   label(g,'g100-arcade-ebisu-namba','なんば',[0,signY+.30,.40],{size:.23,width:signW*.56,color:'#53574f'});
   label(g,'g100-arcade-ebisu-name','戎橋筋',[0,signY-.11,.40],{size:.53,width:signW*.84,color:'#55504d'});
   for(const[x,ja,ko]of[[-w*.31,'道頓堀写真展','도톤보리 사진전'],[w*.31,'春の戎橋縁日','봄 에비스바시 행사']])label(g,'g100-arcade-ebisu-poster-'+(x>0?'e':'w'),ja,[x,bottom+upperH*.72,.32],{size:.3,width:w*.22,ko,fictional:true,color:'#4a4a44'});
   for(const x of[-w*.35,0,w*.35]){box(g,'arcade-ebisu-downlight',.21,.035,.21,x,opening-.04,.45,white);const light=new THREE.PointLight('#ead7ad',0,8,2);light.name='arcade-ebisu-entry-light';light.userData.nightIntensity=1.0;light.position.set(x,opening-.12,.4);g.add(light);entranceLights.push(light);}
   g.userData.currentAppearanceVerified=false;g.userData.openingHeight=opening;g.userData.provenance=[{url:record.source,photo:record.photo,referenceOnly:true,photoDateVerified:false,interpretation:'写真の北入口と公式アーケード北端を照合。寸法・照明は推定。全長/全店舗の完成ではありません。'}];
   fronts.push({id:record.id,buildingId:b.gmlId,ground,height:roof,source:record.source,entranceOnly:true,fullEnvelope:false,qualityReview:'pending',currentAppearanceVerified:false});
  }else if(record.id==='comrade'){
   const tile=createWallSkin('tile','#77847c',surfaceMaterials),brown=new THREE.MeshStandardMaterial({color:'#65513a',roughness:.78}),cream=new THREE.MeshStandardMaterial({color:'#ddc89e',roughness:.74}),gold=lit('#dbb531',.025,.34),red=lit('#a92e2a',.02,.28),cyan=lit('#2b8f9c',.025,.28),ink=new THREE.MeshStandardMaterial({color:'#252e2d',roughness:.67});
   // 南北が大きく異なる建物。写真外の側壁だけを原本WallSurface上で推定補完する。
   for(const wall of b.surfaces.filter(s=>s.kind==='WallSurface')){const geo=surfaceGeometry(wall.rings);if(!geo)continue;const n=new THREE.Vector3().fromBufferAttribute(geo.attributes.normal,0);geo.dispose();trimSurface(n,wall.rings[0].slice(0,-1),'comrade-envelope',tile,wall.sourceId,.06);}
   const top=roof-.30,signY=8.8,signH=4.3,mosaicBottom=11.2;
   box(g,'comrade-south-mosaic',w,top-mosaicBottom,.08,0,(top+mosaicBottom)/2,.12,tile);
   // 사진 화상을 옮기지 않고 상층 모자이크의 재료/대형 초상 구성을 독자 도안으로 추정해.
   const mosaicPalette=['#59675f','#738477','#899886','#9fa990','#b4b99d','#c6c7ab','#d3cfb4'].map(color=>new THREE.MeshStandardMaterial({color,roughness:.84}));
   const columns=48,rows=48,tw=w*.95/columns,th=(top-mosaicBottom-.24)/rows;
   for(let row=0;row<rows;row++)for(let col=0;col<columns;col++){
    const x=(col+.5)/columns*2-1,y=(row+.5)/rows*2-1;
    const face=(x+.10)**2/.48+(y-.06)**2/.91<1,nose=Math.abs(x-(.14+.22*(.3-y)))<.07&&y>-.18&&y<.35;
    const eye=Math.abs(y-(.35+.13*(x+.23)**2))<.035&&x>-.50&&x<.12,lips=Math.abs(y-(-.35+.16*(x-.05)**2))<.026&&x>-.25&&x<.39;
    const hair=face&&(y>.68-.28*x||x<-.60),shadow=face&&x<-.31-.15*y;
    const tone=eye||lips?0:hair?1:nose?6:shadow?3:face?5:2;
    const shift=Math.sin(col*1.7+row*.9)>.6?1:Math.cos(col*.8-row*1.3)>.72?-1:0;
    box(g,'comrade-mosaic-tessera',tw-.012,th-.012,.025,(col+.5-columns/2)*tw,mosaicBottom+.12+(row+.5)*th,.195,mosaicPalette[Math.max(0,Math.min(6,tone+shift))]);
   }
   g.userData.mosaicDesign='original-inferred-portrait-not-photo-reproduction';
   for(const x of[-w*.48,w*.48])box(g,'comrade-south-edge',.24,top,.28,x,top/2,.20,steel);
    box(g,'comrade-historical-ad-case',w*.98,signH,.22,0,signY,.30,cyan);
    displayHousing(g,'comrade-carl',[0,signY,.43,w*.98,signH],ink,'#ffda8d',1.10,{printed:true});
   for(const x of[-w*.32,w*.33]){box(g,'comrade-ad-upright',.08,signH+.16,.18,x,signY,.49,steel);box(g,'comrade-ad-support',.12,.16,.8,x,signY-signH/2,.2,steel);}
   // 昔のカール看板の立体化。元写真の画像/人物をテクスチャとして転用しない。
   const oval=(name,at,scale,mat)=>{const o=new THREE.Mesh(new THREE.SphereGeometry(1,20,12),mat);o.name=name;o.position.set(...at);o.scale.set(...scale);g.add(o);return o;};
   const cx=-w*.04,cy=signY;
   oval('comrade-carl-body',[cx,cy-1.0,.75],[1.20,1.15,.50],brown);
   oval('comrade-carl-face',[cx,cy+.17,1.0],[1.18,1.08,.64],cream);
   oval('comrade-carl-hat',[cx,cy+1.22,.99],[1.65,.23,.80],gold);oval('comrade-carl-hat-crown',[cx,cy+1.47,.91],[.91,.46,.64],gold);
   oval('comrade-carl-open-mouth',[cx,cy-.18,1.60],[.80,.52,.10],ink);oval('comrade-carl-tongue',[cx,cy-.39,1.72],[.45,.17,.035],red);
   for(const side of[-1,1]){const moustache=oval('comrade-carl-moustache',[cx+side*.51,cy+.11,1.68],[.58,.23,.16],brown);moustache.rotation.z=side*.22;oval('comrade-carl-eye',[cx+side*.37,cy+.60,1.51],[.09,.07,.04],ink);oval('comrade-carl-hand',[cx+side*1.62,cy-.18,1.23],[.45,.52,.34],cream);}
   oval('comrade-carl-nose',[cx,cy+.41,1.69],[.25,.22,.19],cream);
   const sleeve=new THREE.MeshStandardMaterial({color:'#61568b',roughness:.78});
   for(const side of[-1,1]){const arm=oval('comrade-carl-arm',[cx+side*1.12,cy-.64,.99],[.39,.82,.32],sleeve);arm.rotation.z=-side*.67;}
   const snack=new THREE.Mesh(new THREE.TorusGeometry(.23,.10,8,16,Math.PI*1.65),gold);snack.name='comrade-carl-snack';snack.position.set(cx+.42,cy-.18,1.88);snack.rotation.z=.2;g.add(snack);
   const packX=cx-2.43,packY=cy+.10;
   box(g,'comrade-ad-product-case',1.48,2.78,.30,packX,packY,.70,gold);
   for(const dy of[-1.30,1.30])box(g,'comrade-ad-product-seal',1.55,.12,.08,packX,packY+dy,.89,cream);
   box(g,'comrade-ad-product-label',1.33,.84,.05,packX,packY+.30,.89,brown);
   label(g,'g100-comrade-pack','カール',[packX,packY+.31,.94],{size:.44,width:1.22,color:'#fff1cb'});
   for(const [dx,dy,rz]of[[-.28,-.55,-.4],[.24,-.73,.6],[-.10,-.94,.1]]){const puff=new THREE.Mesh(new THREE.TorusGeometry(.15,.075,6,12,Math.PI*1.6),cream);puff.name='comrade-ad-product-snack';puff.position.set(packX+dx,packY+dy,.94);puff.rotation.z=rz;g.add(puff);}
   box(g,'comrade-ad-display-case',2.20,1.74,.24,cx+3.16,cy-.22,.57,brown);box(g,'comrade-ad-display-inset',1.85,1.40,.05,cx+3.16,cy-.22,.72,ink);
   label(g,'g100-comrade-display','カール',[cx+3.16,cy-.22,.78],{size:.38,width:1.63,color:'#f5d26a'});
   for(const [x,text,c]of[[-w*.34,'meiji',cream],[w*.31,'大阪名物',cream]])label(g,'g100-comrade-ad-'+text,text,[x,signY+1.03,.55],{size:.75,width:w*.23,color:'#fff1cb'});
   for(const side of[-1,1]){const x=side*w*.32;box(g,'comrade-south-window',w*.29,2.34,.10,x,4.77,.17,glass);for(let k=0;k<15;k++){const bar=box(g,'comrade-south-lattice',.038,2.30,.07,x-w*.14+k*w*.28/14,4.77,.28,brown);bar.rotation.z=k%2?.29:-.29;}}
   box(g,'comrade-south-coffee-sign',w*.24,.73,.13,-w*.31,2.85,.29,cream);label(g,'g100-comrade-coffee','珈琲の青山',[-w*.31,2.85,.39],{size:.39,width:w*.21,color:'#872c28'});
   for(const x of[-w*.45,-w*.17,w*.02,w*.29,w*.46])box(g,'comrade-ground-pier',.22,3.6,.32,x,1.83,.27,brown);
   for(const x of[-w*.32,w*.15,w*.38]){box(g,'comrade-south-entry',w*.17,2.6,.06,x,1.53,.19,glass);box(g,'comrade-entry-pull',.035,.62,.08,x+.40,1.46,.29,steel);}
   box(g,'comrade-entry-canopy',w,.13,.74,0,3.70,.38,brown);
   box(g,'comrade-south-floor-band',w,.22,.27,0,6.45,.23,steel);
   label(g,'g100-comrade-era','資料時点参考・現行広告/入居は未確認です',[0,6.38,.40],{ko:'자료 시점 참고 · 현행 광고/입주는 미확인입니다',size:.25,width:w*.83,color:'#e4d7b4',fictional:true});
   const nf=facadeAnchor(b,-1),north=new THREE.Group();north.name='comrade-north-front';north.position.copy(g.worldToLocal(new THREE.Vector3(nf.x+nf.nx*.08,ground,nf.z+nf.nz*.08)));north.rotation.y=Math.atan2(nf.nx,nf.nz)-g.rotation.y;g.add(north);north.updateMatrixWorld(true);const nw=nf.len-.14,step=(top-.5)/9;
    const silver=new THREE.MeshStandardMaterial({color:'#7b929b',metalness:.48,roughness:.39});
    const coolPanes=['#334d5c','#172831','#41545a'].map(color=>new THREE.MeshStandardMaterial({color,metalness:.26,roughness:.30,emissive:'#374c4d',emissiveIntensity:.018}));
    nightCallbacks.push(night=>{coolPanes.forEach((m,i)=>m.emissiveIntensity=night?[.17,.09,.32][i]:.018);});
    box(north,'comrade-north-glass',nw,top-.5,.08,0,(top+.5)/2,.12,coolPanes[1]);
   for(let i=0;i<=18;i++)box(north,'comrade-north-upright',.11,top-.5,.18,-nw/2+i*nw/18,(top+.5)/2,.26,silver);
    for(let level=1;level<=9;level++){
     const y=.5+level*step;
     box(north,'comrade-north-floor-beam',nw,.20,.24,0,y,.29,silver);
     for(let i=0;i<18;i++)box(north,'comrade-north-narrow-pane',nw/18-.12,step-.28,.055,-nw/2+(i+.5)*nw/18,y-step/2,.18,coolPanes[((i*5+level)%7)%3]);
    }
    // 과거 사진의 추정 금속 부재는 창호 안쪽으로 물리고 명암을 낮춰.
    const goldInfill=new THREE.MeshStandardMaterial({color:'#63604d',metalness:.55,roughness:.38,emissive:'#826340',emissiveIntensity:.01});
    nightCallbacks.push(night=>{goldInfill.emissiveIntensity=night?.12:.01;});
    for(const level of[2.5,3.5,4.5])for(let i=0;i<9;i++)box(north,'comrade-north-gold-infill',nw*.009,step*.35,.036,-nw/2+(i*2+1)*nw/18,.5+level*step,.20,goldInfill);
   g.userData.northGoldInfillEstimated=true;g.userData.northGoldInfillReference='assets/references/glico-100m/comrade-reference-03.webp';
    // 2026년 강변 자료에서 확인되는 띠와 층 번호만 반영해.
    for(const [level,kind]of[[1.7,'white'],[2.9,'ink'],[4.7,'white'],[6.1,'ink'],[7.3,'white']]){
     const x=nw*.046,y=.5+level*step,bw=nw*.72;
     box(north,'comrade-north-ad-case',bw,step*.44,.20,x,y,.40,steel);
     box(north,'comrade-north-ad-face',bw-.09,step*.41,.045,x,y,.523,kind==='ink'?ink:cream);
     if(kind==='white')for(let i=0;i<6;i++)box(north,'comrade-north-menu-inset',bw*.12,step*.31,.018,x+(i-2.5)*bw*.15,y,.553,[brown,cream,red,ink,gold,cream][i]);
     else if(level===6.1)label(north,'g100-comrade-north-7f','7F',[x-bw*.27,y,.567],{size:step*.27,width:bw*.41,color:'#e6eeee',landmarkSign:true});
     else box(north,'comrade-north-small-red-band',bw*.13,step*.33,.015,x-bw*.40,y,.553,red);
    }
    const mastY=top-step*.61,panelW=nw*.88;
    box(north,'comrade-north-roof-ad-case',panelW,step*1.16,.27,0,mastY,.45,steel);
    box(north,'comrade-north-roof-ad-blue',panelW*.56,step*1.09,.05,-panelW*.21,mastY,.61,lit('#1284b6',.025,.32));
    box(north,'comrade-north-roof-ad-white',panelW*.39,step*1.09,.05,panelW*.275,mastY,.61,cream);
    box(north,'comrade-north-roof-ad-yellow-field',panelW*.37,step*.55,.025,-panelW*.21,mastY-.27,.647,gold);
    label(north,'g100-comrade-north-mask','マスク',[-panelW*.21,mastY-.27,.68],{size:step*.23,width:panelW*.34,color:'#183b56',landmarkSign:true,originalLettering:true});
    g.userData.northAppearanceReference={url:'https://commons.wikimedia.org/wiki/File:Dotonbori_ao_01.jpg',captureDate:'2026-08-24',scope:'북측 광고 띠와 좁은 유리 패널; 가려진 부분과 치수는 추정'};
   label(north,'g100-comrade-north-era','資料時点・現在は未確認',[0,1.30,.62],{ko:'자료 시점 · 현재는 미확인입니다',size:.28,width:nw*.75,color:'#eddfc0',fictional:true});
   g.userData.currentAppearanceVerified=false;g.userData.provenance=[{url:record.source,photo:record.photo,referenceOnly:true,photoDateVerified:false},{url:'https://www.bikkuri-donkey.com/shop/shop_1205/',interpretation:'住所/地点確認のみ。写真の歴史的広告/店舗名の現行確認ではない。'}];
   fronts.push({id:record.id,buildingId:b.gmlId,height:roof,ground,source:record.source,fullEnvelope:true,qualityReview:'pending',currentAppearanceVerified:false});
  }else if(record.inferred){
   const cafe=record.id==='inferred-north-cafe',bookshop=record.id==='inferred-south-bookshop',cream=createWallSkin(record.skin??(record.id==='inferred-south-stationery'?'tile':cafe||record.id==='inferred-south-soba'?'plaster':'stone'),record.wall??(cafe?'#b6b19d':bookshop?'#a7a18e':'#999e99'),surfaceMaterials),wood=new THREE.MeshStandardMaterial({color:'#564231',roughness:.83}),bronze=new THREE.MeshStandardMaterial({color:'#6b6050',metalness:.58,roughness:.36}),glass=lit(cafe?'#59675b':'#3b514e',.01,.14),cloth=new THREE.MeshStandardMaterial({color:'#404b42',roughness:.95}),ochre=lit('#d9c9a0',.02,.24);
   for(const wall of b.surfaces.filter(s=>s.kind==='WallSurface')){
    const geo=surfaceGeometry(wall.rings);if(!geo)continue;const normal=new THREE.Vector3().fromBufferAttribute(geo.attributes.normal,0);geo.dispose();
    trimSurface(normal,wall.rings[0].slice(0,-1),record.skin?record.id+'-skin':cafe?'cafe-inferred-plaster':bookshop?'bookshop-inferred-plaster':'gallery-inferred-stone',cream,wall.sourceId,.055);
   }
   if(record.id==='inferred-west-roaster'){
    const copper=new THREE.MeshStandardMaterial({color:'#9b6946',metalness:.65,roughness:.4}),black=new THREE.MeshStandardMaterial({color:'#293330',roughness:.75}),paper=new THREE.MeshStandardMaterial({color:'#c3ab7b',roughness:.9}),back=new THREE.MeshStandardMaterial({color:'#62695b',roughness:.86}),clear=new THREE.MeshStandardMaterial({color:'#b6c8bd',transparent:true,opacity:.07,depthWrite:false,roughness:.22}),curtain=lit('#b4aa8e',.01,.22),warm=lit('#dec49c',.025,.30),upperBottom=3.72,upperTop=Math.min(5.12,roof-.42);
    for(const wall of b.surfaces.filter(s=>s.kind==='WallSurface')){
     const geo=surfaceGeometry(wall.rings);if(!geo)continue;const n=new THREE.Vector3().fromBufferAttribute(geo.attributes.normal,0);geo.dispose();const ring=wall.rings[0].slice(0,-1),axis=Math.abs(n.x)>.6?2:0,lo=Math.min(...ring.map(p=>p[axis])),hi=Math.max(...ring.map(p=>p[axis])),cut=(a,c,y0,y1)=>clip(clip(clip(clip(ring,axis,a,true),axis,c,false),1,ground+y0,true),1,ground+y1,false);
     trimSurface(n,cut(lo,hi,.02,.42),'roaster-base-course',darkStone,wall.sourceId,.09);trimSurface(n,cut(lo,hi,3.18,3.29),'roaster-floor-course',copper,wall.sourceId,.13);trimSurface(n,cut(lo,hi,roof-.12,roof-.035),'roaster-coping',bronze,wall.sourceId,.13);
     const columns=n.x*f.nx+n.z*f.nz>.97?[[.12,.47],[.58,.88]]:[[.22,.46],[.61,.78]];
     for(const [j,[a,c]]of columns.entries()){const x0=lo+(hi-lo)*a,x1=lo+(hi-lo)*c;trimSurface(n,cut(x0-.055,x1+.055,upperBottom-.055,upperTop+.055),'roaster-upper-sash',wood,wall.sourceId,.12);trimSurface(n,cut(x0,x1,upperBottom,upperTop),'roaster-upper-window',j===0?curtain:glass,wall.sourceId,.18);trimSurface(n,cut((x0+x1)/2-.024,(x0+x1)/2+.024,upperBottom,upperTop),'roaster-upper-mullion',wood,wall.sourceId,.23);if(j===1)for(let y=upperBottom+.10;y<upperTop-.1;y+=.18)trimSurface(n,cut(x0,x1,y,y+.045),'roaster-upper-blind',bronze,wall.sourceId,.25);trimSurface(n,cut(x0-.08,x1+.08,upperTop+.07,upperTop+.14),'roaster-window-hood',copper,wall.sourceId,.30);}
    }
    box(g,'roaster-display-back',3.17,2.32,.04,-.96,1.35,.14,back);box(g,'roaster-display-plinth',3.22,.42,.48,-.96,.25,.39,darkStone);
    for(const x of[-2.58,.66])box(g,'roaster-display-jamb',.065,2.39,.12,x,1.36,.24,wood);
    const drum=new THREE.Mesh(new THREE.CylinderGeometry(.38,.38,.33,32),black);drum.name='roaster-drum-body';drum.rotation.x=Math.PI/2;drum.position.set(-1.27,1.17,.39);g.add(drum);
    const rim=new THREE.Mesh(new THREE.TorusGeometry(.32,.035,8,32),copper);rim.name='roaster-drum-rim';rim.position.set(-1.27,1.17,.58);g.add(rim);
    box(g,'roaster-drum-inspection',.18,.13,.025,-1.27,1.20,.60,glass);box(g,'roaster-drum-handle',.22,.035,.04,-1.27,.99,.62,copper);
    for(const x of[-1.51,-1.03])box(g,'roaster-drum-leg',.055,.35,.26,x,.64,.39,black);
    const hopper=new THREE.Mesh(new THREE.CylinderGeometry(.20,.065,.30,20),copper);hopper.name='roaster-loading-hopper';hopper.position.set(-1.27,1.69,.38);g.add(hopper);
    const tray=new THREE.Mesh(new THREE.CylinderGeometry(.28,.28,.07,24),copper);tray.name='roaster-cooling-tray';tray.position.set(-.62,.81,.45);g.add(tray);box(g,'roaster-cooling-table',.06,.45,.06,-.62,.57,.43,black);
    for(const x of[-2.14,-1.86,-.12,.16]){box(g,'roaster-coffee-bag',.20,.34,.12,x,.69,.42,paper);box(g,'roaster-bag-fold',.21,.035,.13,x,.87,.42,wood);box(g,'roaster-bag-mark',.10,.09,.015,x,.72,.49,copper);}
    box(g,'roaster-display-glass',3.10,2.24,.015,-.96,1.36,.70,clear);for(const x of[-1.99,-.93,.13])box(g,'roaster-display-mullion',.045,2.24,.08,x,1.36,.72,wood);
    const doorX=1.73;box(g,'roaster-entry-back',1.12,2.30,.035,doorX,1.22,.14,black);box(g,'roaster-entry-glass',1.03,2.16,.025,doorX,1.21,.22,clear);for(const x of[doorX-.58,doorX+.58])box(g,'roaster-entry-jamb',.07,2.40,.15,x,1.25,.28,wood);box(g,'roaster-entry-head',1.23,.08,.15,doorX,2.46,.28,wood);box(g,'roaster-entry-pull',.025,.43,.06,doorX-.30,1.20,.34,copper);
    box(g,'roaster-canopy',w-.08,.08,.66,0,2.63,.35,copper);for(const x of[-w*.39,w*.39])box(g,'roaster-canopy-bracket',.05,.29,.38,x,2.47,.27,bronze);box(g,'roaster-name-plaque',3.16,.43,.11,-.65,2.96,.24,wood);
    label(g,'full-map-roaster-name','珈琲焙煎室',[-.65,2.96,.32],{size:.32,width:2.88,color:'#e8ddc2',fictional:true});label(g,'full-map-roaster-note','架空・推定外観です',[-.65,2.23,.77],{ko:'가상·추정 외관입니다',size:.18,width:2.9,color:'#e3d5b7',fictional:true});
    for(const x of[-1.95,.32])box(g,'roaster-entrance-bulb',.12,.04,.10,x,2.43,.46,warm);
    const light=new THREE.PointLight('#e1c69d',0,3.8,2);light.name='roaster-entrance-light';light.position.set(-.7,2.24,.81);light.userData.nightIntensity=1.1;g.add(light);entranceLights.push(light);g.userData.storefrontDisplayScope='shallow facade-visible roaster; no accessible interior';
   }else if(record.id==='inferred-west-cutlery'){
    const blue=new THREE.MeshStandardMaterial({color:'#354f55',roughness:.78}),steel=new THREE.MeshStandardMaterial({color:'#b9c5bf',metalness:.78,roughness:.28}),black=new THREE.MeshStandardMaterial({color:'#2e3833',roughness:.82}),back=new THREE.MeshStandardMaterial({color:'#69746b',roughness:.90}),pane=new THREE.MeshStandardMaterial({color:'#baccc2',transparent:true,opacity:.08,depthWrite:false,roughness:.19}),windowGlass=lit('#39525c',.015,.55),occupiedGlass=lit('#8c8d68',.015,.40),warm=lit('#e5d8b8',.03,.34);
    for(const wall of b.surfaces.filter(s=>s.kind==='WallSurface')){const geo=surfaceGeometry(wall.rings);if(!geo)continue;const n=new THREE.Vector3().fromBufferAttribute(geo.attributes.normal,0);geo.dispose();const ring=wall.rings[0].slice(0,-1),axis=Math.abs(n.x)>.6?2:0,lo=Math.min(...ring.map(p=>p[axis])),hi=Math.max(...ring.map(p=>p[axis])),width=hi-lo;if(width<.9)continue;const cut=(x0,x1,y0,y1)=>clip(clip(clip(clip(ring,axis,x0,true),axis,x1,false),1,y0,true),1,y1,false);
     for(const[level,y0,y1,span,divisions]of[[2,4.5,6.1,.82,3],[3,7.6,9.1,.64,2],[4,10.6,12.4,.46,2],[5,13.7,15.0,.76,4]]){const x0=lo+width*(1-span)/2,x1=hi-width*(1-span)/2,prefix='cutlery-level-'+level;trimSurface(n,cut(x0-.06,x1+.06,ground+y0-.06,ground+y1+.06),prefix+'-frame',level===4?wood:steel,wall.sourceId,.10);trimSurface(n,cut(x0,x1,ground+y0,ground+y1),prefix+'-window',[2,4].includes(level)?occupiedGlass:windowGlass,wall.sourceId,.16);for(let i=1;i<divisions;i++){const x=x0+(x1-x0)*i/divisions;trimSurface(n,cut(x-.025,x+.025,ground+y0,ground+y1),prefix+'-mullion',steel,wall.sourceId,.21);}if(level===3)for(let y=y0+.12;y<y1;y+=.30)trimSurface(n,cut(x0,x1,ground+y,ground+y+.055),prefix+'-louver',blue,wall.sourceId,.28);if(level===5)for(let y=y0-.52;y<y0-.10;y+=.12)trimSurface(n,cut(x0,x1,ground+y,ground+y+.035),prefix+'-vent',blue,wall.sourceId,.21);trimSurface(n,cut(lo,hi,ground+y1+.12,ground+y1+.20),prefix+'-floor-band',blue,wall.sourceId,.11);}
    }
    box(g,'cutlery-entry-back',w-.12,2.85,.035,0,1.49,.14,back);box(g,'cutlery-door',1.0,2.60,.025,w*.31,1.37,.22,pane);for(const x of[w*.31-.54,w*.31+.54])box(g,'cutlery-door-jamb',.055,2.68,.10,x,1.40,.28,wood);box(g,'cutlery-door-pull',.025,.43,.045,w*.31-.35,1.32,.34,steel);
    const sx=-w*.19;box(g,'cutlery-display-plinth',w*.53,.43,.50,sx,.26,.43,blue);box(g,'cutlery-knife-rack',w*.53,2.04,.055,sx,1.52,.26,wood);const blades={santoku:[[-.05,0],[-.05,.32],[.025,.32],[.065,.23],[.065,0]],deba:[[-.055,0],[-.055,.35],[.015,.32],[.095,.06],[.08,0]],cleaver:[[-.085,0],[-.085,.28],[.10,.28],[.10,0]]};
    for(let row=0;row<3;row++){const y=.80+row*.59;box(g,'cutlery-display-shelf',w*.54,.035,.38,sx,y-.23,.43,blue);for(const[col,kind]of['santoku','deba','cleaver'].entries()){const x=sx+(col-1)*.63,shape=new THREE.Shape();blades[kind].forEach(([x,y],i)=>i?shape.lineTo(x,y):shape.moveTo(x,y));shape.closePath();const blade=new THREE.Mesh(new THREE.ExtrudeGeometry(shape,{depth:.035,bevelEnabled:true,bevelThickness:.005,bevelSize:.004,bevelSegments:1,steps:1}),steel);blade.name='cutlery-blade-'+kind;blade.position.set(x,y,.44);g.add(blade);box(g,'cutlery-knife-handle',.068,.18,.06,x,y-.10,.45,black);for(const dy of[-.05,-.15]){const pin=new THREE.Mesh(new THREE.SphereGeometry(.009,8,6),steel);pin.name='cutlery-knife-rivet';pin.position.set(x,y+dy,.485);g.add(pin);}}}
    box(g,'cutlery-display-pane',w*.56,2.2,.018,sx,1.55,.66,pane);box(g,'cutlery-canopy',w,.08,.70,0,3.01,.36,blue);for(const x of[-w*.4,0,w*.4])box(g,'cutlery-canopy-brace',.045,.32,.40,x,2.80,.26,wood);box(g,'cutlery-name-plaque',w*.85,.57,.12,0,3.56,.22,blue);label(g,'g100-cutlery-name','台所道具の店',[0,3.56,.31],{size:.34,width:w*.72,color:'#e5ddc3',fictional:true});label(g,'g100-cutlery-note','架空店舗・五層は推定です',[0,4.08,.19],{size:.12,width:w-.3,ko:'가상 점포 · 다섯 층은 추정입니다',fictional:true,color:'#384e46'});
    for(const x of[-w*.29,w*.29]){box(g,'cutlery-entry-bulb',.12,.04,.09,x,2.84,.49,warm);const light=new THREE.PointLight('#e7dbba',0,3.3,2);light.name='cutlery-entry-light';light.position.set(x,2.15,.87);light.userData.nightIntensity=1.2;g.add(light);entranceLights.push(light);}
   }else if(record.id==='inferred-west-taiyaki'){
    const red=new THREE.MeshStandardMaterial({color:'#783d39',roughness:.85}),pastry=new THREE.MeshStandardMaterial({color:'#c79552',roughness:.89}),baked=new THREE.MeshStandardMaterial({color:'#906039',roughness:.91}),steel=new THREE.MeshStandardMaterial({color:'#a5aaa1',metalness:.67,roughness:.38}),back=new THREE.MeshStandardMaterial({color:'#585a4d',roughness:.87}),pane=new THREE.MeshStandardMaterial({color:'#c8cbb8',transparent:true,opacity:.08,depthWrite:false,roughness:.21}),warm=lit('#e9d6ad',.04,.40),signY=Math.min(2.83,roof-.27);
    for(const wall of b.surfaces.filter(s=>s.kind==='WallSurface')){const geo=surfaceGeometry(wall.rings);if(!geo)continue;const n=new THREE.Vector3().fromBufferAttribute(geo.attributes.normal,0);geo.dispose();if(n.x*f.nx+n.z*f.nz>.97)continue;const ring=wall.rings[0].slice(0,-1),axis=Math.abs(n.x)>.6?2:0,lo=Math.min(...ring.map(p=>p[axis])),hi=Math.max(...ring.map(p=>p[axis]));if(hi-lo<.9)continue;const cut=(x0,x1,y0,y1)=>clip(clip(clip(clip(ring,axis,x0,true),axis,x1,false),1,y0,true),1,y1,false);trimSurface(n,cut(lo+.24,hi-.24,ground+2.14,ground+2.60),'taiyaki-level-1-high-window',glass,wall.sourceId,.16);trimSurface(n,cut(lo,hi,ground+2.72,ground+2.81),'taiyaki-level-1-coping',red,wall.sourceId,.18);}
    box(g,'taiyaki-entry-back',w-.12,2.35,.035,0,1.22,.14,back);box(g,'taiyaki-door',.85,2.22,.028,w*.31,1.17,.22,pane);for(const x of[w*.31-.46,w*.31+.46])box(g,'taiyaki-door-jamb',.05,2.29,.10,x,1.20,.27,wood);box(g,'taiyaki-door-pull',.025,.40,.05,w*.31-.26,1.19,.33,bronze);
    const sx=-w*.18;box(g,'taiyaki-display-plinth',w*.54,.70,.50,sx,.39,.43,red);const fish=new THREE.Shape();fish.moveTo(-.26,0);fish.quadraticCurveTo(-.19,.16,.10,.12);fish.lineTo(.24,.19);fish.lineTo(.21,0);fish.lineTo(.24,-.19);fish.lineTo(.10,-.12);fish.quadraticCurveTo(-.19,-.16,-.26,0);const fishGeo=new THREE.ExtrudeGeometry(fish,{depth:.055,bevelEnabled:true,bevelThickness:.016,bevelSize:.012,bevelSegments:2,curveSegments:10,steps:1});
    for(let row=0;row<2;row++){const y=.92+row*.52;box(g,'taiyaki-display-tray',w*.56,.04,.40,sx,y-.19,.45,steel);for(let col=0;col<3;col++){const x=sx+(col-1)*.56,cake=new THREE.Mesh(fishGeo,pastry);cake.name='taiyaki-pastry';cake.position.set(x,y,.45);g.add(cake);const eye=new THREE.Mesh(new THREE.SphereGeometry(.014,8,6),baked);eye.name='taiyaki-pastry-eye';eye.position.set(x-.16,y+.035,.524);g.add(eye);for(let scale=0;scale<3;scale++){const ridge=new THREE.Mesh(new THREE.TorusGeometry(.046,.005,5,10,Math.PI*1.15),baked);ridge.name='taiyaki-pastry-scale';ridge.position.set(x-.065+scale*.055,y-.005,.525);ridge.rotation.z=-Math.PI/2;g.add(ridge);}for(const angle of[-.5,0,.5]){const fin=box(g,'taiyaki-pastry-tail-rib',.10,.009,.008,x+.155,y,.523,baked);fin.rotation.z=angle;}}}
    box(g,'taiyaki-counter-pane',w*.59,1.30,.018,sx,1.44,.64,pane);box(g,'taiyaki-noren-rail',w*.60,.035,.06,sx,2.35,.36,wood);for(let i=0;i<3;i++)box(g,'taiyaki-noren',w*.18,.35,.02,sx+(i-1)*w*.20,2.14,.40,red);
    box(g,'taiyaki-canopy',w,.08,.66,0,2.49,.34,bronze);for(const x of[-w*.40,w*.40])box(g,'taiyaki-canopy-brace',.04,.24,.34,x,2.34,.23,wood);box(g,'taiyaki-name-plaque',w*.90,.44,.12,0,signY,.22,red);label(g,'g100-taiyaki-name','たい焼き',[0,signY,.31],{size:.24,width:w*.66,color:'#ebdbb9',fictional:true});label(g,'g100-taiyaki-note','架空店舗・形態/材料は推定です',[0,.40,.72],{size:.09,width:w*.49,ko:'가상 점포 · 형태/재료는 추정입니다',fictional:true,color:'#e6d4b1'});
    for(const x of[-w*.32,w*.32]){box(g,'taiyaki-entry-bulb',.12,.035,.09,x,2.37,.48,warm);const light=new THREE.PointLight('#eed4a4',0,3.1,2);light.name='taiyaki-entry-light';light.position.set(x,1.83,.86);light.userData.nightIntensity=1.3;g.add(light);entranceLights.push(light);}
   }else if(record.id==='inferred-south-shoerepair'){
    const navy=new THREE.MeshStandardMaterial({color:'#34494d',roughness:.74}),leather=['#704938','#9d7654','#384440'].map(color=>new THREE.MeshStandardMaterial({color,roughness:.65})),rubber=new THREE.MeshStandardMaterial({color:'#292f2b',roughness:.91}),brass=new THREE.MeshStandardMaterial({color:'#bc9a60',metalness:.67,roughness:.33}),back=new THREE.MeshStandardMaterial({color:'#55625b',roughness:.87}),clear=new THREE.MeshStandardMaterial({color:'#bdccc1',transparent:true,opacity:.08,depthWrite:false,roughness:.19}),warm=lit('#e7d9b9',.03,.35);
    for(const wall of b.surfaces.filter(s=>s.kind==='WallSurface')){const geo=surfaceGeometry(wall.rings);if(!geo)continue;const n=new THREE.Vector3().fromBufferAttribute(geo.attributes.normal,0);geo.dispose();const ring=wall.rings[0].slice(0,-1),axis=Math.abs(n.x)>.6?2:0,lo=Math.min(...ring.map(p=>p[axis])),hi=Math.max(...ring.map(p=>p[axis])),width=hi-lo;if(width<.9)continue;const cut=(x0,x1,y0,y1)=>clip(clip(clip(clip(ring,axis,x0,true),axis,x1,false),1,y0,true),1,y1,false);
     for(const [level,y0,y1,span]of[[2,4.65,6.25,.76],[3,8.05,9.45,.58]]){const x0=lo+width*(1-span)/2,x1=hi-width*(1-span)/2,prefix='shoerepair-level-'+level;trimSurface(n,cut(x0-.06,x1+.06,ground+y0-.06,ground+y1+.06),prefix+'-frame',bronze,wall.sourceId,.10);trimSurface(n,cut(x0,x1,ground+y0,ground+y1),prefix+'-window',glass,wall.sourceId,.16);if(level===2)for(let x=x0+.1;x<x1;x+=.24)trimSurface(n,cut(x,x+.04,ground+y0,ground+y1),prefix+'-grille',wood,wall.sourceId,.24);else{trimSurface(n,cut(x0-.08,x1+.08,ground+y1+.06,ground+y1+.14),prefix+'-hood',navy,wall.sourceId,.35);trimSurface(n,cut((x0+x1)/2-.02,(x0+x1)/2+.02,ground+y0,ground+y1),prefix+'-mullion',bronze,wall.sourceId,.22);}trimSurface(n,cut(lo,hi,ground+y0-.48,ground+y0-.40),prefix+'-sill-course',navy,wall.sourceId,.12);}
    }
    box(g,'shoerepair-entry-back',w-.12,2.70,.035,0,1.42,.14,back);box(g,'shoerepair-door',.88,2.49,.028,w*.31,1.32,.22,clear);for(const x of[w*.31-.46,w*.31+.46])box(g,'shoerepair-door-jamb',.05,2.56,.10,x,1.35,.27,bronze);box(g,'shoerepair-door-pull',.023,.43,.05,w*.31-.27,1.30,.33,brass);
    const sx=-w*.19;box(g,'shoerepair-display-plinth',w*.53,.46,.48,sx,.28,.43,navy);
    for(let row=0;row<3;row++){const y=.69+row*.47;box(g,'shoerepair-display-shelf',w*.54,.035,.39,sx,y-.035,.43,wood);for(let col=0;col<2;col++){const x=sx+(col-.5)*.65;box(g,'shoerepair-shoe-sole',.44,.035,.23,x,y,.44,rubber);box(g,'shoerepair-shoe-heel',.11,.075,.21,x-.145,y-.035,.44,rubber);const upper=new THREE.Mesh(new THREE.SphereGeometry(1,20,12),leather[row]);upper.name='shoerepair-shoe-upper';upper.position.set(x,y+.10,.44);upper.scale.set(.21,.105,.105);g.add(upper);for(let i=0;i<3;i++)box(g,'shoerepair-shoe-lace',.018,.018,.17,x-.07+i*.038,y+.195,.45,ochre);}}
    box(g,'shoerepair-key-board',w*.52,.39,.055,sx,2.33,.23,wood);for(let i=0;i<12;i++){const x=sx+(i-5.5)*.108,key=new THREE.Mesh(new THREE.TorusGeometry(.025,.008,6,12),brass);key.name='shoerepair-key-bow';key.position.set(x,2.40,.30);g.add(key);box(g,'shoerepair-key-shaft',.015,.12,.014,x,2.33,.30,brass);box(g,'shoerepair-key-tooth',.038,.018,.014,x+.01,2.28,.30,brass);}
    box(g,'shoerepair-display-pane',w*.55,2.15,.018,sx,1.53,.66,clear);box(g,'shoerepair-canopy',w,.08,.65,0,2.91,.33,navy);for(const x of[-w*.40,w*.40])box(g,'shoerepair-canopy-brace',.045,.28,.34,x,2.73,.24,brass);box(g,'shoerepair-name-plaque',w*.91,.64,.12,0,3.50,.22,navy);label(g,'g100-shoerepair-name','靴と鍵の工房',[0,3.50,.31],{size:.26,width:w*.81,color:'#e5d6b5',fictional:true});label(g,'g100-shoerepair-note','架空店舗・三層は推定です',[0,4.02,.19],{size:.105,width:w-.10,ko:'가상 점포 · 세 층은 추정입니다',fictional:true,color:'#384941'});
    for(const x of[-w*.31,w*.31]){box(g,'shoerepair-entry-bulb',.10,.04,.09,x,2.74,.47,warm);const light=new THREE.PointLight('#e5d5b5',0,3.1,2);light.name='shoerepair-entry-light';light.position.set(x,2.10,.85);light.userData.nightIntensity=1.1;g.add(light);entranceLights.push(light);}
   }else if(record.id==='inferred-west-tea'){
    const green=new THREE.MeshStandardMaterial({color:'#34574c',roughness:.76}),copper=new THREE.MeshStandardMaterial({color:'#a27955',metalness:.65,roughness:.42}),ivory=new THREE.MeshStandardMaterial({color:'#e0d6b8',roughness:.83}),back=new THREE.MeshStandardMaterial({color:'#5b6557',roughness:.86}),clear=new THREE.MeshStandardMaterial({color:'#bdd0be',transparent:true,opacity:.08,depthWrite:false,roughness:.20}),warm=lit('#e5d4a9',.025,.30);
    for(const wall of b.surfaces.filter(s=>s.kind==='WallSurface')){const geo=surfaceGeometry(wall.rings);if(!geo)continue;const n=new THREE.Vector3().fromBufferAttribute(geo.attributes.normal,0);geo.dispose();const ring=wall.rings[0].slice(0,-1),axis=Math.abs(n.x)>.6?2:0,lo=Math.min(...ring.map(p=>p[axis])),hi=Math.max(...ring.map(p=>p[axis]));if(hi-lo<.9)continue;const cut=(x0,x1,y0,y1)=>clip(clip(clip(clip(ring,axis,x0,true),axis,x1,false),1,y0,true),1,y1,false),x0=lo+(hi-lo)*.14,x1=hi-(hi-lo)*.14,y0=ground+4.25,y1=ground+6.30;
     trimSurface(n,cut(x0-.06,x1+.06,y0-.07,y1+.07),'tea-level-2-frame',wood,wall.sourceId,.10);trimSurface(n,cut(x0,x1,y0,y1),'tea-level-2-window',glass,wall.sourceId,.16);for(let x=x0+.08;x<x1;x+=.18)trimSurface(n,cut(x,x+.045,y0,y1),'tea-level-2-timber-grille',wood,wall.sourceId,.23);trimSurface(n,cut(lo,hi,ground+6.52,ground+6.62),'tea-level-2-eaves',copper,wall.sourceId,.19);
    }
    box(g,'tea-entry-back',w-.12,2.58,.035,0,1.38,.14,back);box(g,'tea-door',.90,2.43,.035,w*.31,1.29,.21,clear);for(const x of[w*.31-.48,w*.31+.48])box(g,'tea-door-jamb',.055,2.50,.10,x,1.31,.27,wood);box(g,'tea-door-pull',.024,.40,.05,w*.31-.29,1.23,.32,copper);
    const sx=-w*.19;box(g,'tea-display-plinth',w*.53,.45,.48,sx,.27,.43,green);for(let row=0;row<3;row++){const y=.73+row*.47;box(g,'tea-display-shelf',w*.55,.045,.38,sx,y-.20,.40,wood);for(let col=0;col<3;col++){const x=sx+(col-1)*.40,tin=new THREE.Mesh(new THREE.CylinderGeometry(.12,.12,.27,20),col===1?ivory:green);tin.name='tea-tin-body';tin.position.set(x,y,.43);g.add(tin);const lid=new THREE.Mesh(new THREE.CylinderGeometry(.128,.128,.032,20),copper);lid.name='tea-tin-lid';lid.position.set(x,y+.15,.43);g.add(lid);box(g,'tea-tin-label',.12,.11,.014,x,y,.555,ivory);}}
    box(g,'tea-pot-shelf',w*.55,.045,.38,sx,2.09,.40,wood);for(const x of[sx-.36,sx+.36]){const pot=new THREE.Mesh(new THREE.SphereGeometry(.145,16,12),copper);pot.name='tea-pot-body';pot.scale.set(1,.74,1);pot.position.set(x,2.22,.43);g.add(pot);const lid=new THREE.Mesh(new THREE.CylinderGeometry(.095,.11,.025,16),green);lid.name='tea-pot-lid';lid.position.set(x,2.325,.43);g.add(lid);box(g,'tea-pot-knob',.035,.03,.035,x,2.352,.43,wood);const spout=new THREE.Mesh(new THREE.CylinderGeometry(.025,.05,.18,10),copper);spout.name='tea-pot-spout';spout.rotation.z=-.85;spout.position.set(x+.17,2.25,.43);g.add(spout);const handle=new THREE.Mesh(new THREE.TorusGeometry(.10,.018,6,16,Math.PI*1.65),wood);handle.name='tea-pot-handle';handle.position.set(x-.15,2.25,.43);handle.rotation.z=-.6;g.add(handle);}
    box(g,'tea-display-pane',w*.56,2.12,.018,sx,1.50,.65,clear);box(g,'tea-canopy',w,.08,.64,0,2.86,.32,copper);for(const x of[-w*.41,w*.41])box(g,'tea-canopy-brace',.045,.30,.34,x,2.67,.22,wood);box(g,'tea-name-plaque',w*.88,.58,.12,0,3.33,.22,green);label(g,'g100-tea-name','茶の道具',[0,3.33,.31],{size:.31,width:w*.73,color:'#e7ddbd',fictional:true});label(g,'g100-tea-note','架空店舗・二層は推定です',[0,3.86,.21],{size:.11,width:w-.12,ko:'가상 점포 · 두 층은 추정입니다',fictional:true,color:'#3d5042'});
    for(const x of[-w*.32,w*.32]){box(g,'tea-entry-bulb',.10,.04,.08,x,2.68,.45,warm);const light=new THREE.PointLight('#e3d3ac',0,3,2);light.name='tea-entry-light';light.position.set(x,1.85,.82);light.userData.nightIntensity=.85;g.add(light);entranceLights.push(light);}
   }else if(record.id==='inferred-north-clockrepair'){
 const metal=new THREE.MeshStandardMaterial({color:'#a6b2b1',metalness:.63,roughness:.35}),blue=new THREE.MeshStandardMaterial({color:'#405d73',roughness:.70}),back=new THREE.MeshStandardMaterial({color:'#3f4d53',roughness:.84}),enamel=new THREE.MeshStandardMaterial({color:'#e0dfcf',roughness:.40}),ink=new THREE.MeshStandardMaterial({color:'#26343c',roughness:.72}),clear=new THREE.MeshStandardMaterial({color:'#bdc9c7',transparent:true,opacity:.08,depthWrite:false,roughness:.19}),warm=lit('#e2dfc8',.025,.30);
 const layouts=[[.65,2.70,.86,3],[.65,2.45,.92,4],[1.05,2.65,.60,2],[.50,2.65,.82,3],[1.25,2.50,.88,4],[.85,2.60,.60,2],[1.20,2.60,.80,3],[1.55,2.70,.70,3]];
 for(const wall of b.surfaces.filter(s=>s.kind==='WallSurface')){
  const geo=surfaceGeometry(wall.rings);if(!geo)continue;const n=new THREE.Vector3().fromBufferAttribute(geo.attributes.normal,0);geo.dispose();const ring=wall.rings[0].slice(0,-1),axis=Math.abs(n.x)>.6?2:0,lo=Math.min(...ring.map(p=>p[axis])),hi=Math.max(...ring.map(p=>p[axis])),width=hi-lo;if(width<.9)continue;
  const cut=(x0,x1,y0,y1)=>clip(clip(clip(clip(ring,axis,x0,true),axis,x1,false),1,y0,true),1,y1,false),depth=ring.reduce((sum,p)=>sum+(p[0]-f.x)*f.nx+(p[2]-f.z)*f.nz,0)/ring.length,primary=n.x*f.nx+n.z*f.nz>.97&&depth>-.25;
  for(const[level,[low,high,span,splits]]of layouts.entries()){
   if(level===0&&primary)continue;
   const y=ground+level*3,x0=lo+width*(1-span)/2,x1=hi-width*(1-span)/2,y0=y+low,y1=y+high,prefix='clockrepair-level-'+(level+1);
   trimSurface(n,cut(x0-.06,x1+.06,y0-.06,y1+.06),prefix+'-frame',metal,wall.sourceId,.10);trimSurface(n,cut(x0,x1,y0,y1),prefix+'-window',glass,wall.sourceId,.16);
   for(let i=1;i<splits;i++){const x=x0+(x1-x0)*i/splits;trimSurface(n,cut(x-.024,x+.024,y0,y1),prefix+'-mullion',metal,wall.sourceId,.21);}
   if(level===1)for(const yy of[y0+.12,y0+.35])trimSurface(n,cut(x0,x1,yy,yy+.04),prefix+'-guard-rail',blue,wall.sourceId,.26);
   if(level===3)trimSurface(n,cut(x0-.10,x1+.10,y1+.04,y1+.11),prefix+'-hood',blue,wall.sourceId,.31);
   if(level===4||level===7)for(let yy=y0-.50;yy<y0-.10;yy+=.13)trimSurface(n,cut(x0,x1,yy,yy+.04),prefix+'-vent',metal,wall.sourceId,.23);
   if(level===5)for(let xx=x0+.10;xx<x1;xx+=.25)trimSurface(n,cut(xx,xx+.045,y0,y1),prefix+'-screen',blue,wall.sourceId,.27);
   trimSurface(n,cut(lo,hi,y+2.89,y+2.97),prefix+'-floor-band',metal,wall.sourceId,.10);
  }
 }
 box(g,'clockrepair-entry-back',w-.18,2.72,.035,0,1.43,.14,back);box(g,'clockrepair-door',1.18,2.50,.035,0,1.31,.22,clear);for(const x of[-.63,.63])box(g,'clockrepair-door-jamb',.055,2.59,.11,x,1.33,.28,metal);box(g,'clockrepair-door-handle',.025,.42,.05,.42,1.26,.34,metal);
 const makeClock=(name,x,y,z,r,index)=>{
  const clock=new THREE.Group();clock.name=name;clock.position.set(x,y,z);g.add(clock);
  const face=new THREE.Mesh(new THREE.CylinderGeometry(r,r,.025,24),enamel);face.name=name+'-face';face.rotation.x=Math.PI/2;clock.add(face);
  const rim=new THREE.Mesh(new THREE.TorusGeometry(r+.008,.014,6,24),metal);rim.name=name+'-rim';rim.position.z=.015;clock.add(rim);
  for(let i=0;i<12;i++){const angle=i*Math.PI/6,tick=box(clock,name+'-tick',r*.055,r*.18,.008,Math.sin(angle)*r*.77,Math.cos(angle)*r*.77,.025,ink);tick.rotation.z=-angle;}
  for(const[label,length,angle]of[['hour',r*.55,(index%12)*Math.PI/6],['minute',r*.78,(index%4)*Math.PI/2+.35]]){const pivot=new THREE.Group();pivot.rotation.z=-angle;clock.add(pivot);box(pivot,name+'-'+label+'-hand',r*.07,length,.012,0,length/2,.04,ink);}
  return clock;
 };
 for(const side of[-1,1]){
  const x=side*w*.29;box(g,'clockrepair-display-plinth',1.86,.40,.50,x,.25,.45,blue);
  for(let row=0;row<3;row++){const y=.80+row*.50;box(g,'clockrepair-display-shelf',1.86,.03,.35,x,y-.225,.47,metal);for(let col=0;col<2;col++){const xx=x+(col-.5)*.53;makeClock('clockrepair-stock',xx,y,.53,.17,row*2+col+(side>0?6:0));box(g,'clockrepair-stock-stand',.44,.04,.14,xx,y-.19,.51,wood);}}
  box(g,'clockrepair-display-pane',1.94,1.88,.018,x,1.42,.78,clear);
 }
 makeClock('clockrepair-wall',-w*.35,2.47,.35,.26,10);
 box(g,'clockrepair-canopy',w,.08,.70,0,2.92,.37,blue);for(let i=0;i<5;i++)box(g,'clockrepair-canopy-brace',.04,.32,.40,-w*.42+i*w*.21,2.72,.26,metal);
 box(g,'clockrepair-name-plaque',w*.72,.52,.12,0,3.46,.22,blue);label(g,'g100-clockrepair-name','時計工房',[0,3.46,.31],{size:.34,width:w*.54,color:'#e2e1cf',fictional:true});label(g,'g100-clockrepair-note','架空店舗・正面5層/奥8層は推定です',[0,4.0,.20],{size:.115,width:w-.5,ko:'가상 점포 · 정면5층/후면8층은 추정입니다',fictional:true,color:'#364952'});
 for(const x of[-w*.29,0,w*.29]){box(g,'clockrepair-entry-bulb',.12,.04,.09,x,2.76,.56,warm);const light=new THREE.PointLight('#e0dfca',0,3.2,2);light.name='clockrepair-entry-light';light.position.set(x,2.24,.91);light.userData.nightIntensity=1.25;g.add(light);entranceLights.push(light);}
 g.userData.currentAppearanceVerified=false;g.userData.provenance=[{url:'https://www.osaka-tokei-1537.com/',interpretation:'別住所の灰色外装/金属枠/ガラス入口の一般構造参考のみ。実在店の配置や写真複製ではありません。',referenceOnly:true}];
}else if(record.id==='inferred-north-pottery'){
    const back=new THREE.MeshStandardMaterial({color:'#5d5b4d',roughness:.88}),cream=new THREE.MeshStandardMaterial({color:'#d8d2b9',roughness:.48}),celadon=new THREE.MeshStandardMaterial({color:'#83a59a',roughness:.39}),ink=new THREE.MeshStandardMaterial({color:'#586c72',roughness:.42}),clear=new THREE.MeshStandardMaterial({color:'#cbd0bc',transparent:true,opacity:.08,depthWrite:false,roughness:.18}),warm=lit('#e4d7b9',.025,.30),step=(roof-.15)/6;
    const layouts=[[.65,2.85,.93,4],[.55,2.75,.89,3],[.55,2.75,.67,2],[.60,2.70,.86,3],[.45,2.80,.48,2],[1.15,2.50,.82,3]];
    for(const wall of b.surfaces.filter(s=>s.kind==='WallSurface')){const geo=surfaceGeometry(wall.rings);if(!geo)continue;const n=new THREE.Vector3().fromBufferAttribute(geo.attributes.normal,0);geo.dispose();const ring=wall.rings[0].slice(0,-1),axis=Math.abs(n.x)>.6?2:0,lo=Math.min(...ring.map(p=>p[axis])),hi=Math.max(...ring.map(p=>p[axis])),width=hi-lo;if(width<.9)continue;const cut=(x0,x1,y0,y1)=>clip(clip(clip(clip(ring,axis,x0,true),axis,x1,false),1,y0,true),1,y1,false);
     for(const[level,[low,high,span,splits]]of layouts.entries()){const y=ground+level*step,x0=lo+width*(1-span)/2,x1=hi-width*(1-span)/2,y0=y+low,y1=Math.min(y+high,y+step-.20),prefix='pottery-level-'+(level+1);trimSurface(n,cut(x0-.055,x1+.055,y0-.055,y1+.055),prefix+'-frame',wood,wall.sourceId,.10);trimSurface(n,cut(x0,x1,y0,y1),prefix+'-window',glass,wall.sourceId,.16);for(let i=1;i<splits;i++){const x=x0+(x1-x0)*i/splits;trimSurface(n,cut(x-.028,x+.028,y0,y1),prefix+'-mullion',wood,wall.sourceId,.21);}if(level===1)for(let x=x0;x<x1;x+=.22)trimSurface(n,cut(x,x+.055,y0,y1),prefix+'-timber-grille',wood,wall.sourceId,.26);if(level===3)for(let yy=y0+.10;yy<y1;yy+=.28)trimSurface(n,cut(x0,x1,yy,yy+.07),prefix+'-sun-shade',bronze,wall.sourceId,.28);if(level===5)for(let yy=y0-.55;yy<y0-.10;yy+=.15)trimSurface(n,cut(x0,x1,yy,yy+.045),prefix+'-vent',bronze,wall.sourceId,.21);trimSurface(n,cut(lo,hi,y+step-.10,y+step-.025),prefix+'-floor-band',wood,wall.sourceId,.10);}
    }
    box(g,'pottery-entry-back',w-.18,2.65,.035,0,1.40,.14,back);box(g,'pottery-door',1.20,2.48,.035,0,1.30,.21,clear);for(const x of[-.64,.64])box(g,'pottery-door-jamb',.06,2.55,.10,x,1.32,.26,wood);box(g,'pottery-door-handle',.025,.42,.045,.43,1.25,.31,bronze);for(let i=0;i<3;i++)box(g,'pottery-noren',.36,.44,.025,(i-1)*.39,2.28,.43,cloth);
    const cupPoints=[[0,0],[.055,0],[.070,.03],[.072,.14],[.058,.14],[.055,.025],[0,.025]].map(p=>new THREE.Vector2(...p)),bowlPoints=[[0,.02],[.06,.02],[.12,.10],[.13,.13],[.12,.135],[.105,.10],[.055,.035],[0,.035]].map(p=>new THREE.Vector2(...p));
    for(const side of[-1,1]){const x=side*w*.30;box(g,'pottery-display-plinth',2.04,.44,.52,x,.27,.43,wood);for(let row=0;row<3;row++){const y=.60+row*.47;box(g,'pottery-display-shelf',2.10,.045,.45,x,y-.04,.44,wood);for(let i=0;i<4;i++){const xx=x+(i-1.5)*.43,material=[cream,celadon,ink,cream][i],cup=i<2,vessel=new THREE.Mesh(new THREE.LatheGeometry(cup?cupPoints:bowlPoints,20),material);vessel.name=cup?'pottery-cup':'pottery-bowl';vessel.position.set(xx,y,.48);g.add(vessel);if(cup){const handle=new THREE.Mesh(new THREE.TorusGeometry(.045,.008,6,12,Math.PI*1.5),material);handle.name='pottery-cup-handle';handle.position.set(xx+.08,y+.075,.48);handle.rotation.z=-Math.PI*.75;g.add(handle);}}}box(g,'pottery-display-pane',2.15,1.83,.018,x,1.45,.75,clear);}
    box(g,'pottery-canopy',w,.08,.76,0,2.98,.37,wood);for(let i=0;i<6;i++)box(g,'pottery-canopy-brace',.045,.35,.46,-w*.43+i*w*.86/5,2.76,.26,wood);box(g,'pottery-name-plaque',w*.64,.56,.12,0,3.36,.22,wood);label(g,'g100-pottery-name','器の棚',[0,3.36,.31],{size:.37,width:w*.52,color:'#e3dcc3',fictional:true});label(g,'g100-pottery-note','架空店舗・各階は推定です',[0,3.92,.20],{size:.12,width:w-.5,ko:'가상 점포 · 각 층은 추정입니다',fictional:true,color:'#514b3b'});
    for(const x of[-w*.30,0,w*.30]){box(g,'pottery-entry-bulb',.12,.04,.09,x,2.82,.58,warm);const light=new THREE.PointLight('#e4d8ba',0,3.0,2);light.name='pottery-entry-light';light.position.set(x,2.10,.88);light.userData.nightIntensity=1.20;g.add(light);entranceLights.push(light);}
   }else if(record.id==='inferred-north-cycles'){
    const blue=new THREE.MeshStandardMaterial({color:'#48686a',roughness:.73}),red=new THREE.MeshStandardMaterial({color:'#9a6759',roughness:.78}),steel=new THREE.MeshStandardMaterial({color:'#abb4ad',metalness:.75,roughness:.32}),tire=new THREE.MeshStandardMaterial({color:'#303731',roughness:.91}),clear=new THREE.MeshStandardMaterial({color:'#c4cec2',transparent:true,opacity:.08,depthWrite:false,roughness:.18}),warm=lit('#e0dec7',.025,.30),step=(roof-.15)/3;
    const layouts=[[.65,2.90,.91,4],[.65,2.75,.94,4],[1.35,2.65,.80,3]];
    for(const wall of b.surfaces.filter(s=>s.kind==='WallSurface')){const geo=surfaceGeometry(wall.rings);if(!geo)continue;const n=new THREE.Vector3().fromBufferAttribute(geo.attributes.normal,0);geo.dispose();const ring=wall.rings[0].slice(0,-1),axis=Math.abs(n.x)>.6?2:0,lo=Math.min(...ring.map(p=>p[axis])),hi=Math.max(...ring.map(p=>p[axis])),width=hi-lo;if(width<.9)continue;const cut=(x0,x1,y0,y1)=>clip(clip(clip(clip(ring,axis,x0,true),axis,x1,false),1,y0,true),1,y1,false);
     for(const[level,[low,high,span,splits]]of layouts.entries()){const y=ground+level*step,x0=lo+width*(1-span)/2,x1=hi-width*(1-span)/2,y0=y+low,y1=Math.min(y+high,y+step-.25),prefix='cycles-level-'+(level+1);trimSurface(n,cut(x0-.055,x1+.055,y0-.055,y1+.055),prefix+'-frame',steel,wall.sourceId,.10);trimSurface(n,cut(x0,x1,y0,y1),prefix+'-window',glass,wall.sourceId,.16);for(let i=1;i<splits;i++){const x=x0+(x1-x0)*i/splits;trimSurface(n,cut(x-.025,x+.025,y0,y1),prefix+'-mullion',steel,wall.sourceId,.21);}if(level===1){for(const yy of[y0+.18,y0+.60])trimSurface(n,cut(x0,x1,yy,yy+.045),prefix+'-guard-rail',blue,wall.sourceId,.28);for(let x=x0+.12;x<x1;x+=.32)trimSurface(n,cut(x,x+.025,y0+.18,y0+.64),prefix+'-guard-picket',blue,wall.sourceId,.28);}if(level===2)for(let yy=y0-.65;yy<y0-.1;yy+=.16)trimSurface(n,cut(x0,x1,yy,yy+.05),prefix+'-vent',blue,wall.sourceId,.21);trimSurface(n,cut(lo,hi,y+step-.12,y+step-.025),prefix+'-floor-band',blue,wall.sourceId,.10);}
    }
    box(g,'cycles-entry-back',w-.18,2.75,.035,0,1.48,.14,blue);box(g,'cycles-door',1.23,2.53,.035,0,1.32,.21,clear);for(const x of[-.65,.65])box(g,'cycles-door-jamb',.06,2.60,.10,x,1.34,.26,steel);box(g,'cycles-door-handle',.028,.42,.05,.45,1.25,.31,steel);
    for(const[side,material]of[[-1,bronze],[1,red]]){const x=side*w*.30;box(g,'cycles-display-plinth',1.85,.38,.55,x,.25,.46,blue);for(const xx of[-.55,.55]){const wheel=new THREE.Mesh(new THREE.TorusGeometry(.31,.024,7,24),tire);wheel.name='cycles-tire';wheel.position.set(x+xx,.78,.52);g.add(wheel);const rim=new THREE.Mesh(new THREE.TorusGeometry(.282,.008,5,24),steel);rim.name='cycles-wheel-rim';rim.position.copy(wheel.position);g.add(rim);for(let i=0;i<12;i++){const a=i*Math.PI/6,start=new THREE.Vector3(x+xx,.78,.52),end=start.clone().add(new THREE.Vector3(Math.cos(a)*.28,Math.sin(a)*.28,0)),delta=end.clone().sub(start),spoke=new THREE.Mesh(new THREE.CylinderGeometry(.003,.003,delta.length(),4),steel);spoke.name='cycles-spoke';spoke.position.copy(start.add(end).multiplyScalar(.5));spoke.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize());g.add(spoke);}}
     for(const[startXY,endXY]of[[[-.55,.78],[-.35,1.34]],[[-.55,.78],[-.10,.83]],[[-.35,1.34],[-.10,.83]],[[-.35,1.34],[.33,1.31]],[[.33,1.31],[-.10,.83]],[[.33,1.31],[.55,.78]]]){const start=new THREE.Vector3(x+startXY[0],startXY[1],.55),end=new THREE.Vector3(x+endXY[0],endXY[1],.55),delta=end.clone().sub(start),rod=new THREE.Mesh(new THREE.CylinderGeometry(.017,.017,delta.length(),7),material);rod.name='cycles-frame';rod.position.copy(start.add(end).multiplyScalar(.5));rod.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize());g.add(rod);}box(g,'cycles-saddle',.24,.045,.13,x-.35,1.42,.55,tire);box(g,'cycles-saddle-post',.018,.14,.018,x-.35,1.34,.55,steel);box(g,'cycles-handlebar-post',.02,.18,.02,x+.33,1.40,.55,steel);box(g,'cycles-handlebar',.30,.02,.02,x+.40,1.49,.55,steel);box(g,'cycles-handle-grip',.09,.026,.04,x+.52,1.49,.55,tire);box(g,'cycles-pedal',.14,.035,.12,x-.10,.82,.64,tire);box(g,'cycles-display-glass',1.95,2.05,.018,x,1.54,.84,clear);
    }
    box(g,'cycles-canopy',w,.08,.78,0,3.05,.40,blue);for(let i=0;i<5;i++)box(g,'cycles-canopy-brace',.045,.36,.46,-w*.42+i*w*.21,2.82,.27,steel);box(g,'cycles-name-plaque',w*.75,.57,.12,0,3.57,.22,blue);label(g,'g100-cycles-name','街の自転車',[0,3.57,.31],{size:.36,width:w*.64,color:'#e3dfc7',fictional:true});label(g,'g100-cycles-note','架空店舗・各階は推定です',[0,4.0,.20],{size:.12,width:w-.5,ko:'가상 점포 · 각 층은 추정입니다',fictional:true,color:'#3b504a'});
    for(const x of[-w*.30,0,w*.30]){box(g,'cycles-entry-bulb',.12,.04,.09,x,2.88,.62,warm);const light=new THREE.PointLight('#dfe0c4',0,3.1,2);light.name='cycles-entry-light';light.position.set(x,2.08,.95);light.userData.nightIntensity=1.10;g.add(light);entranceLights.push(light);}
   }else if(record.id==='inferred-south-umbrellas'){
    const blue=new THREE.MeshStandardMaterial({color:'#426c79',roughness:.72}),red=new THREE.MeshStandardMaterial({color:'#a56a5e',roughness:.77}),steel=new THREE.MeshStandardMaterial({color:'#a4afaa',metalness:.72,roughness:.31}),dark=new THREE.MeshStandardMaterial({color:'#2f4448',roughness:.80}),clear=new THREE.MeshStandardMaterial({color:'#b6c7c5',transparent:true,opacity:.09,depthWrite:false,roughness:.19}),warm=lit('#dfe0c5',.025,.30),step=(roof-.15)/7;
    const layouts=[[.60,2.65,.87,2],[.60,2.80,.87,2],[.55,2.75,.92,4],[.50,2.75,.41,2],[1.35,2.75,.93,3],[.70,2.65,.74,2],[1.10,2.55,.80,3]];
    for(const wall of b.surfaces.filter(s=>s.kind==='WallSurface')){const geo=surfaceGeometry(wall.rings);if(!geo)continue;const n=new THREE.Vector3().fromBufferAttribute(geo.attributes.normal,0);geo.dispose();const ring=wall.rings[0].slice(0,-1),axis=Math.abs(n.x)>.6?2:0,lo=Math.min(...ring.map(p=>p[axis])),hi=Math.max(...ring.map(p=>p[axis])),width=hi-lo;if(width<.9)continue;const cut=(x0,x1,y0,y1)=>clip(clip(clip(clip(ring,axis,x0,true),axis,x1,false),1,y0,true),1,y1,false);
     for(const[level,[low,high,span,splits]]of layouts.entries()){const y=ground+level*step,x0=lo+width*(1-span)/2,x1=hi-width*(1-span)/2,y0=y+low,y1=Math.min(y+high,y+step-.20),prefix='umbrellas-level-'+(level+1);trimSurface(n,cut(x0-.05,x1+.05,y0-.05,y1+.05),prefix+'-frame',steel,wall.sourceId,.10);trimSurface(n,cut(x0,x1,y0,y1),prefix+'-window',glass,wall.sourceId,.16);for(let i=1;i<splits;i++){const x=x0+(x1-x0)*i/splits;trimSurface(n,cut(x-.025,x+.025,y0,y1),prefix+'-mullion',steel,wall.sourceId,.21);}if(level===2)trimSurface(n,cut(x0,x1,(y0+y1)/2-.025,(y0+y1)/2+.025),prefix+'-transom',steel,wall.sourceId,.21);if(level===5)for(let yy=y0+.1;yy<y1;yy+=.20)trimSurface(n,cut(x0,x1,yy,yy+.055),prefix+'-shutter',blue,wall.sourceId,.27);trimSurface(n,cut(lo,hi,y+step-.10,y+step-.025),prefix+'-floor-band',blue,wall.sourceId,.11);}
    }
    box(g,'umbrellas-entry-back',w-.16,2.60,.035,0,1.40,.14,dark);box(g,'umbrellas-door',1.08,2.43,.035,0,1.28,.22,clear);for(const x of[-.58,.58])box(g,'umbrellas-door-jamb',.055,2.50,.09,x,1.31,.27,steel);box(g,'umbrellas-door-handle',.025,.40,.05,.36,1.26,.31,steel);
    for(const[side,material]of[[-1,blue],[1,red]]){const x=side*w*.32;box(g,'umbrellas-display-plinth',1.03,.42,.51,x,.25,.42,blue);const canopy=new THREE.Mesh(new THREE.LatheGeometry([new THREE.Vector2(.42,0),new THREE.Vector2(.28,.08),new THREE.Vector2(.12,.16),new THREE.Vector2(0,.18)],24),material);canopy.name='umbrellas-open-canopy';canopy.position.set(x,1.60,.44);g.add(canopy);box(g,'umbrellas-open-stick',.018,1.12,.018,x,1.06,.44,steel);for(let j=0;j<8;j++){const angle=j*Math.PI/4,start=new THREE.Vector3(x,1.78,.44),end=new THREE.Vector3(x+Math.cos(angle)*.41,1.60,.44+Math.sin(angle)*.41),delta=end.clone().sub(start),rib=new THREE.Mesh(new THREE.CylinderGeometry(.006,.006,delta.length(),5),steel);rib.name='umbrellas-open-rib';rib.position.copy(start.add(end).multiplyScalar(.5));rib.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize());g.add(rib);}const handle=new THREE.Mesh(new THREE.TorusGeometry(.055,.012,6,12,Math.PI*1.45),steel);handle.name='umbrellas-stick-handle';handle.rotation.z=Math.PI;handle.position.set(x,.47,.44);g.add(handle);for(let i=0;i<4;i++){const xx=x+(i-1.5)*.19;box(g,'umbrellas-folded-cloth',.07,.64,.07,xx,.83,.67,i%2?blue:red);box(g,'umbrellas-folded-stick',.012,.20,.012,xx,1.25,.67,steel);}box(g,'umbrellas-display-pane',1.10,1.78,.018,x,1.43,.92,clear);}
    box(g,'umbrellas-canopy',w,.07,.78,0,2.93,.39,blue);for(const x of[-w*.41,w*.41])box(g,'umbrellas-canopy-brace',.045,.35,.44,x,2.72,.28,steel);box(g,'umbrellas-name-plaque',w*.82,.55,.12,0,3.32,.22,blue);label(g,'g100-umbrellas-name','雨の日の道具',[0,3.32,.31],{size:.31,width:w*.72,color:'#e0e1cc',fictional:true});label(g,'g100-umbrellas-note','架空店舗・各階は推定です',[0,3.85,.21],{size:.12,width:w-.3,ko:'가상 점포 · 각 층은 추정입니다',fictional:true,color:'#334c50'});
    for(const x of[-w*.32,w*.32]){box(g,'umbrellas-entry-bulb',.10,.04,.08,x,2.77,.60,warm);const light=new THREE.PointLight('#dde1c8',0,2.9,2);light.name='umbrellas-entry-light';light.position.set(x,2.10,1.01);light.userData.nightIntensity=1.25;g.add(light);entranceLights.push(light);}
   }else if(record.id==='inferred-west-stationery'){
    const steel=new THREE.MeshStandardMaterial({color:'#3c4845',metalness:.62,roughness:.43}),paper=new THREE.MeshStandardMaterial({color:'#dbd8c4',roughness:.94}),dark=new THREE.MeshStandardMaterial({color:'#38423d',roughness:.83}),ochre=new THREE.MeshStandardMaterial({color:'#9c7956',roughness:.84}),clear=new THREE.MeshStandardMaterial({color:'#c8cebf',transparent:true,opacity:.08,depthWrite:false,roughness:.17}),warm=lit('#e1d5b6',.02,.28),step=(roof-.15)/8;
    const layouts=[[.55,2.80,.92,4],[.65,2.70,.86,3],[.50,2.70,.92,4],[.45,2.85,.40,2],[.55,2.65,.84,3],[1.20,2.65,.93,3],[1.40,2.70,.80,4],[.95,2.40,.72,3]];
    for(const wall of b.surfaces.filter(s=>s.kind==='WallSurface')){const geo=surfaceGeometry(wall.rings);if(!geo)continue;const n=new THREE.Vector3().fromBufferAttribute(geo.attributes.normal,0);geo.dispose();const ring=wall.rings[0].slice(0,-1),axis=Math.abs(n.x)>.6?2:0,lo=Math.min(...ring.map(p=>p[axis])),hi=Math.max(...ring.map(p=>p[axis])),width=hi-lo;if(width<.9)continue;const cut=(x0,x1,y0,y1)=>clip(clip(clip(clip(ring,axis,x0,true),axis,x1,false),1,y0,true),1,y1,false);
     for(const [level,[low,high,span,splits]]of layouts.entries()){const y=ground+level*step,x0=lo+width*(1-span)/2,x1=hi-width*(1-span)/2,y0=y+low,y1=Math.min(y+high,y+step-.20),prefix='stationery-level-'+(level+1);trimSurface(n,cut(x0-.05,x1+.05,y0-.05,y1+.05),prefix+'-frame',steel,wall.sourceId,.10);trimSurface(n,cut(x0,x1,y0,y1),prefix+'-window',glass,wall.sourceId,.15);for(let i=1;i<splits;i++){const x=x0+(x1-x0)*i/splits;trimSurface(n,cut(x-.025,x+.025,y0,y1),prefix+'-mullion',steel,wall.sourceId,.21);}if(level===2)for(let x=x0;x<x1;x+=.24)trimSurface(n,cut(x,x+.065,y0,y1),prefix+'-wood-screen',wood,wall.sourceId,.26);if(level===4)for(let yy=y0+.3;yy<y1;yy+=.24)trimSurface(n,cut(x0,x1,yy,yy+.07),prefix+'-sun-shade',steel,wall.sourceId,.29);trimSurface(n,cut(lo,hi,y+step-.12,y+step-.035),prefix+'-floor-band',steel,wall.sourceId,.10);}
    }
    box(g,'stationery-entry-back',w-.20,2.65,.04,0,1.40,.14,dark);box(g,'stationery-door',1.30,2.48,.035,0,1.30,.21,clear);for(const x of[-.69,.69])box(g,'stationery-door-jamb',.075,2.56,.10,x,1.32,.26,steel);box(g,'stationery-door-handle',.028,.42,.055,.50,1.28,.30,ochre);
    for(const side of[-1,1]){const x=side*w*.30;box(g,'stationery-display-plinth',2.10,.48,.52,x,.28,.44,wood);box(g,'stationery-display-shelf',2.18,.06,.52,x,1.40,.44,wood);for(let i=0;i<9;i++){const xx=x+(i-4)*.20,roll=new THREE.Mesh(new THREE.CylinderGeometry(.072,.072,.52+(i%3)*.10,10),paper);roll.name='stationery-paper-roll';roll.position.set(xx,.80+(i%3)*.05,.44);g.add(roll);const hole=new THREE.Mesh(new THREE.CylinderGeometry(.025,.025,.012,8),ochre);hole.name='stationery-paper-core';hole.position.copy(roll.position);hole.position.y+=.27+(i%3)*.05;g.add(hole);}
     for(let i=0;i<6;i++){box(g,'stationery-brush-handle',.018,.40,.018,x-.75+i*.30,1.66,.48,ochre);const tip=new THREE.Mesh(new THREE.ConeGeometry(.024,.10,8),dark);tip.name='stationery-brush-tip';tip.rotation.z=Math.PI;tip.position.set(x-.75+i*.30,1.91,.48);g.add(tip);}
     for(let row=0;row<3;row++)for(let i=0;i<4;i++)box(g,'stationery-paper-stack',.34,.027,.24,x-.66+i*.43,2.10+row*.04,.44,i%2?paper:cloth);box(g,'stationery-display-glass',2.22,2.03,.018,x,1.56,.73,clear);
    }
    box(g,'stationery-canopy',w,.075,.76,0,2.98,.37,steel);for(let i=0;i<8;i++)box(g,'stationery-canopy-brace',.045,.34,.48,-w*.43+i*w*.86/7,2.78,.26,steel);box(g,'stationery-name-plaque',w*.62,.57,.12,0,3.39,.21,wood);label(g,'g100-stationery-name','紙と筆',[0,3.39,.30],{size:.38,width:w*.50,color:'#e0d8be',fictional:true});label(g,'g100-stationery-note','架空店舗・各階は推定입니다',[0,3.95,.21],{size:.12,width:w-.6,ko:'가상 점포 · 각 층은 추정입니다',fictional:true,color:'#394943'});
    for(const x of[-w*.30,0,w*.30]){box(g,'stationery-entry-bulb',.12,.04,.09,x,2.83,.59,warm);const light=new THREE.PointLight('#e0d5b8',0,3.0,2);light.name='stationery-entry-light';light.position.set(x,2.15,.90);light.userData.nightIntensity=1.05;g.add(light);entranceLights.push(light);}
   }else if(record.id==='inferred-west-florist'){
    const green=new THREE.MeshStandardMaterial({color:'#365b44',roughness:.88}),leaf=new THREE.MeshStandardMaterial({color:'#637f4d',roughness:.91}),clay=new THREE.MeshStandardMaterial({color:'#956a50',roughness:.91}),soil=new THREE.MeshStandardMaterial({color:'#3e3930',roughness:1}),clear=new THREE.MeshStandardMaterial({color:'#bdcfbd',transparent:true,opacity:.10,depthWrite:false,roughness:.18}),warm=lit('#dfd5b7',.02,.30),petals=['#c58286','#c2af75','#d8cbb5'].map(color=>new THREE.MeshStandardMaterial({color,roughness:.89})),step=(roof-.15)/6;
    const layouts=[[.55,2.7,.90,3],[.60,2.8,.85,3],[.65,2.7,.72,2],[.45,2.9,.52,2],[1.55,2.7,.92,2],[1.3,2.6,.75,3]];
    for(const wall of b.surfaces.filter(s=>s.kind==='WallSurface')){const geo=surfaceGeometry(wall.rings);if(!geo)continue;const n=new THREE.Vector3().fromBufferAttribute(geo.attributes.normal,0);geo.dispose();const ring=wall.rings[0].slice(0,-1),axis=Math.abs(n.x)>.6?2:0,lo=Math.min(...ring.map(p=>p[axis])),hi=Math.max(...ring.map(p=>p[axis])),width=hi-lo;if(width<.9)continue;const cut=(x0,x1,y0,y1)=>clip(clip(clip(clip(ring,axis,x0,true),axis,x1,false),1,y0,true),1,y1,false);
     for(const [level,[low,high,span,splits]]of layouts.entries()){const y=ground+level*step,x0=lo+width*(1-span)/2,x1=hi-width*(1-span)/2,y0=y+low,y1=Math.min(y+high,y+step-.2),prefix='florist-level-'+(level+1);trimSurface(n,cut(x0-.055,x1+.055,y0-.055,y1+.055),prefix+'-frame',wood,wall.sourceId,.10);trimSurface(n,cut(x0,x1,y0,y1),prefix+'-window',glass,wall.sourceId,.16);for(let i=1;i<splits;i++){const x=x0+(x1-x0)*i/splits;trimSurface(n,cut(x-.025,x+.025,y0,y1),prefix+'-mullion',wood,wall.sourceId,.21);}if(level===2)for(let x=x0;x<x1;x+=.18)trimSurface(n,cut(x,x+.05,y0,y1),prefix+'-timber-screen',wood,wall.sourceId,.25);if(level===5)for(let y=y0-.55;y<y0-.10;y+=.14)trimSurface(n,cut(x0,x1,y,y+.045),prefix+'-vent',green,wall.sourceId,.21);trimSurface(n,cut(lo,hi,y+step-.10,y+step-.025),prefix+'-floor-band',wood,wall.sourceId,.12);}
    }
    box(g,'florist-entry-back',w-.20,2.55,.035,0,1.45,.14,green);box(g,'florist-door',1.20,2.45,.035,0,1.29,.21,clear);for(const x of[-.63,.63])box(g,'florist-door-jamb',.06,2.52,.10,x,1.31,.26,wood);box(g,'florist-door-handle',.025,.42,.045,.43,1.25,.31,bronze);
    for(const side of[-1,1]){const x=side*w*.32;box(g,'florist-planter',1.04,.54,.48,x,.30,.43,clay);box(g,'florist-planter-soil',.96,.025,.40,x,.58,.43,soil);for(let i=0;i<12;i++){const xx=x+(i%4-1.5)*.20,z=.29+Math.floor(i/4)*.13,h=.36+(i%3)*.13,y=.60+h/2;box(g,'florist-stem',.012,h,.012,xx,y,z,green);for(const sign of[-1,1]){const l=new THREE.Mesh(new THREE.SphereGeometry(.05,8,6),leaf);l.name='florist-leaf';l.scale.set(1.8,.3,.7);l.rotation.z=sign*.4;l.position.set(xx+sign*.04,.65+h*.4,z);g.add(l);}const bloom=new THREE.Mesh(new THREE.SphereGeometry(.065,10,8),petals[i%3]);bloom.name='florist-bloom';bloom.scale.set(1.1,.8,1);bloom.position.set(xx,.60+h,z);g.add(bloom);}}
    for(const side of[-1,1])box(g,'florist-display-pane',1.14,1.7,.018,side*w*.32,1.55,.71,clear);
    const canopy=box(g,'florist-canopy',w,.08,.78,0,2.92,.38,green);canopy.rotation.x=.13;for(let i=0;i<14;i++)box(g,'florist-canopy-valance',w/14-.02,.20,.025,-w/2+(i+.5)*w/14,2.78,.77,i%2?green:cloth);for(const x of[-w*.4,w*.4])box(g,'florist-canopy-brace',.055,.38,.44,x,2.68,.27,bronze);
    box(g,'florist-name-plaque',w*.68,.48,.12,0,3.25,.21,wood);label(g,'g100-florist-name','花と暮らし',[0,3.25,.29],{size:.30,width:w*.60,color:'#e4dcc2',fictional:true});label(g,'g100-florist-note','架空店舗・各階は推定입니다',[0,3.78,.20],{size:.11,width:w-.5,ko:'가상 점포 · 각 층은 추정입니다',fictional:true,color:'#3b4b3b'});
    for(const x of[-w*.28,w*.28]){box(g,'florist-entry-bulb',.10,.04,.08,x,2.72,.56,warm);const light=new THREE.PointLight('#dfd5b4',0,3.3,2);light.name='florist-entry-light';light.position.set(x,2.25,.82);light.userData.nightIntensity=1.1;g.add(light);entranceLights.push(light);const displayLight=new THREE.PointLight('#e1ddbd',0,1.9,2);displayLight.name='florist-display-light';displayLight.position.set(x,1.20,.90);displayLight.userData.nightIntensity=.65;g.add(displayLight);entranceLights.push(displayLight);}
   }else if(record.id==='inferred-west-photo'){
    const ink=new THREE.MeshStandardMaterial({color:'#303b41',roughness:.68}),silver=new THREE.MeshStandardMaterial({color:'#adbbb6',metalness:.72,roughness:.32}),warm=lit('#e2d1b2',.02,.32),clear=new THREE.MeshStandardMaterial({color:'#aec1bb',transparent:true,opacity:.10,depthWrite:false,roughness:.19}),red=new THREE.MeshStandardMaterial({color:'#9b5147',roughness:.77}),step=(roof-.15)/9;
    const floorPlans=[[.55,2.45,.88,2],[1.0,2.45,.94,3],[.50,2.50,.73,3],[.40,2.60,.51,2],[.65,2.40,.91,2],[.80,2.50,.70,2],[1.40,2.55,.82,3],[.55,2.45,.48,2],[1.15,2.30,.78,3]];
    for(const wall of b.surfaces.filter(s=>s.kind==='WallSurface')){const geo=surfaceGeometry(wall.rings);if(!geo)continue;const n=new THREE.Vector3().fromBufferAttribute(geo.attributes.normal,0);geo.dispose();const ring=wall.rings[0].slice(0,-1),axis=Math.abs(n.x)>.6?2:0,lo=Math.min(...ring.map(p=>p[axis])),hi=Math.max(...ring.map(p=>p[axis])),width=hi-lo;if(width<.9)continue;const cut=(x0,x1,y0,y1)=>clip(clip(clip(clip(ring,axis,x0,true),axis,x1,false),1,y0,true),1,y1,false);
     for(const [level,[bottom,top,span,splits]]of floorPlans.entries()){const base=ground+level*step,x0=lo+width*(1-span)/2,x1=hi-width*(1-span)/2,y0=base+bottom,y1=Math.min(base+top,base+step-.20),prefix='photo-level-'+(level+1);trimSurface(n,cut(x0-.06,x1+.06,y0-.06,y1+.06),prefix+'-frame',silver,wall.sourceId,.10);trimSurface(n,cut(x0,x1,y0,y1),prefix+'-window',glass,wall.sourceId,.16);for(let i=1;i<splits;i++){const u=x0+(x1-x0)*i/splits;trimSurface(n,cut(u-.025,u+.025,y0,y1),prefix+'-mullion',ink,wall.sourceId,.22);}if(level===4||level===8)for(let y=y1-.35;y<y1+.08;y+=.14)trimSurface(n,cut(x0-.06,x1+.06,y,y+.045),prefix+'-sunshade',silver,wall.sourceId,.28);trimSurface(n,cut(lo,hi,base+step-.12,base+step-.04),prefix+'-floor-band',ink,wall.sourceId,.13);}
    }
    box(g,'photo-display-back',w*.62,2.25,.035,w*.15,1.35,.14,ink);box(g,'photo-display-plinth',w*.63,.43,.42,w*.15,.25,.40,wood);
    for(let shelf=0;shelf<2;shelf++){const y=.76+shelf*.76;box(g,'photo-display-shelf',w*.60,.04,.34,w*.15,y-.16,.40,silver);for(const side of[-1,1]){const x=w*.15+side*w*.16;box(g,'photo-camera-body',.42,.27,.16,x,y,.37,ink);box(g,'photo-camera-top',.15,.07,.11,x-.08,y+.16,.37,silver);const lens=new THREE.Mesh(new THREE.CylinderGeometry(.115,.12,.13,20),ink);lens.name='photo-camera-lens';lens.rotation.x=Math.PI/2;lens.position.set(x+.04,y,.51);g.add(lens);const optic=new THREE.Mesh(new THREE.CircleGeometry(.083,20),glass);optic.name='photo-camera-lens-glass';optic.position.set(x+.04,y,.581);g.add(optic);const rim=new THREE.Mesh(new THREE.TorusGeometry(.10,.012,6,20),silver);rim.name='photo-camera-lens-rim';rim.position.set(x+.04,y,.584);g.add(rim);box(g,'photo-camera-grip',.035,.22,.025,x-.15,y,.46,silver);box(g,'photo-camera-button',.045,.022,.035,x+.14,y+.15,.38,red);}}
    for(const [i,x]of[-w*.05,w*.16,w*.37].entries()){box(g,'photo-film-frame',w*.16,.32,.035,x,2.15,.24,silver);box(g,'photo-film-print',w*.14,.27,.015,x,2.15,.267,i%2?cloth:warm);}
    box(g,'photo-display-pane',w*.63,2.11,.018,w*.15,1.51,.60,clear);box(g,'photo-entry-door',w*.24,2.45,.045,-w*.35,1.29,.17,glass);for(const x of[-w*.48,-w*.22])box(g,'photo-entry-jamb',.055,2.52,.11,x,1.31,.22,silver);box(g,'photo-door-pull',.025,.46,.045,-w*.27,1.3,.30,silver);
    box(g,'photo-cantilever-canopy',w,.12,.72,0,2.82,.35,ink);for(const x of[-w*.39,w*.39])box(g,'photo-canopy-brace',.06,.38,.45,x,2.61,.22,silver);box(g,'photo-name-fascia',w*.94,.49,.13,0,3.18,.27,red);label(g,'g100-photo-name','写真のアトリエ',[0,3.18,.36],{size:.28,width:w*.84,color:'#eee1c4',fictional:true});label(g,'g100-photo-note','架空店舗・各階は推定です',[0,3.71,.21],{size:.11,width:w-.4,ko:'가상 점포 · 각 층은 추정입니다',fictional:true,color:'#343d39'});
    for(const x of[-w*.28,w*.28]){box(g,'photo-entry-bulb',.13,.045,.08,x,2.72,.44,warm);const light=new THREE.PointLight('#e4d6b9',0,3.3,2);light.name='photo-entry-light';light.position.set(x,2.25,.73);light.userData.nightIntensity=1.2;g.add(light);entranceLights.push(light);}
   }else if(record.id==='inferred-west-instruments'){
    const warm=lit('#d2bc8e',.025,.32),ochreWood=new THREE.MeshStandardMaterial({color:'#b18c51',roughness:.74}),ink=new THREE.MeshStandardMaterial({color:'#263e3a',roughness:.7}),clear=new THREE.MeshStandardMaterial({color:'#afc7b8',transparent:true,opacity:.10,depthWrite:false,roughness:.18}),step=(b.baseY+b.height.meters-ground-.15)/8;
    const floors=[{low:.5,high:2.55,span:.83,split:2},{low:.65,high:2.60,span:.91,split:3},{low:.75,high:2.45,span:.68,split:3},{low:.50,high:2.65,span:.82,screen:true},{low:1.40,high:2.55,span:.93,split:2},{low:.75,high:2.55,span:.72,split:2},{low:.50,high:2.70,span:.56,split:2},{low:1.30,high:2.50,span:.77,split:3,vent:true}];
    for(const wall of b.surfaces.filter(s=>s.kind==='WallSurface')){
     const geo=surfaceGeometry(wall.rings);if(!geo)continue;const n=new THREE.Vector3().fromBufferAttribute(geo.attributes.normal,0);geo.dispose();const ring=wall.rings[0].slice(0,-1),axis=Math.abs(n.x)>.6?2:0,lo=Math.min(...ring.map(p=>p[axis])),hi=Math.max(...ring.map(p=>p[axis])),width=hi-lo,cut=(x0,x1,y0,y1)=>clip(clip(clip(clip(ring,axis,x0,true),axis,x1,false),1,y0,true),1,y1,false);
     if(width<.9)continue;
     for(const [level,p]of floors.entries()){
      const y=ground+level*step,x0=lo+width*(1-p.span)/2,x1=hi-width*(1-p.span)/2,prefix='instruments-level-'+(level+1),bottom=y+p.low,top=Math.min(y+p.high,y+step-.15);
      trimSurface(n,cut(x0-.05,x1+.05,bottom-.055,top+.055),prefix+'-frame',bronze,wall.sourceId,.10);trimSurface(n,cut(x0,x1,bottom,top),prefix+'-window',glass,wall.sourceId,.16);
      for(let i=1;i<(p.split??1);i++){const x=x0+(x1-x0)*i/p.split;trimSurface(n,cut(x-.023,x+.023,bottom,top),prefix+'-mullion',ink,wall.sourceId,.20);}
      if(p.screen)for(let x=x0;x<x1;x+=.17)trimSurface(n,cut(x,x+.045,bottom,top),prefix+'-timber-screen',wood,wall.sourceId,.25);
      if(p.vent)for(let y=bottom-.62;y<bottom-.10;y+=.13)trimSurface(n,cut(x0,x1,y,y+.045),prefix+'-vent',bronze,wall.sourceId,.21);
      trimSurface(n,cut(lo,hi,y+step-.10,y+step-.025),prefix+'-sill-band',bronze,wall.sourceId,.14);
     }
    }
    box(g,'instruments-display-back',w*.63,2.32,.035,-w*.15,1.35,.15,ink);box(g,'instruments-display-plinth',w*.63,.40,.42,-w*.15,.23,.39,wood);
    for(const [i,x]of[-w*.34,-w*.15,w*.04].entries()){
     const body=new THREE.Mesh(new THREE.SphereGeometry(.22,16,12),ochreWood);body.name='instruments-guitar-body';body.position.set(x,1.02,.39);body.scale.set(.86,1.35,.24);g.add(body);
     const waist=new THREE.Mesh(new THREE.SphereGeometry(.15,12,10),ochreWood);waist.name='instruments-guitar-upper-bout';waist.position.set(x,1.26,.39);waist.scale.set(.95,1.1,.31);g.add(waist);
     box(g,'instruments-guitar-neck',.055,.70,.045,x,1.66,.41,wood);box(g,'instruments-guitar-headstock',.08,.18,.055,x,2.07,.41,ochreWood);
     const hole=new THREE.Mesh(new THREE.CircleGeometry(.065,16),ink);hole.name='instruments-guitar-soundhole';hole.position.set(x,1.18,.452);g.add(hole);for(const dx of[-.013,0,.013])box(g,'instruments-guitar-string',.002,1.02,.003,x+dx,1.47,.455,bronze);
     box(g,'instruments-guitar-stand',.24,.035,.29,x,.47,.36,ink);box(g,'instruments-guitar-stand-post',.025,.26,.025,x,.61,.26,ink);
    }
    box(g,'instruments-display-pane',w*.63,2.12,.018,-w*.15,1.50,.52,clear);
    box(g,'instruments-entry-door',w*.24,2.45,.045,w*.35,1.29,.17,glass);for(const x of[w*.22,w*.48])box(g,'instruments-entry-jamb',.06,2.52,.11,x,1.31,.22,wood);box(g,'instruments-entry-pull',.022,.45,.045,w*.27,1.30,.29,bronze);
    box(g,'instruments-entry-awning',w,.10,.65,0,2.77,.32,ink);for(const x of[-w*.40,w*.40])box(g,'instruments-sign-support',.055,.35,.25,x,2.93,.22,bronze);
    box(g,'instruments-sign-board',w*.91,.46,.12,0,3.08,.33,wood);label(g,'g100-instruments-name','音の工房',[0,3.08,.41],{size:.31,width:2.18,color:'#e7d4ac',fictional:true});label(g,'g100-instruments-note','架空店舗・上階は推定です',[0,3.61,.25],{size:.115,width:w-.3,ko:'가상 점포 · 상층은 추정입니다',fictional:true,color:'#3b4b40'});
    for(const x of[-w*.30,0,w*.30]){box(g,'instruments-entry-bulb',.09,.04,.08,x,2.70,.45,warm);const light=new THREE.PointLight('#dfc796',0,3,2);light.name='instruments-entry-light';light.position.set(x,2.2,.70);light.userData.nightIntensity=1.2;g.add(light);entranceLights.push(light);}
   }else if(record.id==='inferred-ebisu-corner'){
    const step=b.height.meters/10,storeH=b.baseY+step-ground,clear=new THREE.MeshStandardMaterial({color:'#9fb4ab',transparent:true,opacity:.10,depthWrite:false,roughness:.2,metalness:.05}),leather=['#67513e','#53666a','#9a7456','#6b584e'].map(c=>new THREE.MeshStandardMaterial({color:c,roughness:.76}));
    const floorPlans=[
     {name:'旅行用品の展示',pitch:3.2,width:.90,low:.70,high:3.45,split:1},
     {name:'連続展示窓',pitch:4.6,width:.92,low:.75,high:3.25,split:3},
     {name:'木製縦格子',pitch:3.4,width:.75,low:.85,high:3.15,screen:true},
     {name:'三分割の縦窓',pitch:2.7,width:.63,low:.60,high:3.45,split:2},
     {name:'低い横長窓',pitch:4.9,width:.88,low:1.70,high:3.10,split:2},
     {name:'対窓と日除け',pitch:3.6,width:.68,low:.80,high:3.22,blind:true},
     {name:'高い細窓',pitch:2.4,width:.46,low:.65,high:3.45,split:1},
     {name:'上層の大窓',pitch:4.4,width:.85,low:.70,high:3.22,split:2},
     {name:'横連続のサービス窓',pitch:2.5,width:.74,low:1.65,high:3.00,split:1},
     {name:'最上層の縦窓/通気帯',pitch:2.9,width:.58,low:.80,high:3.12,split:1,blind:true},
    ];
    for(const wall of b.surfaces.filter(s=>s.kind==='WallSurface')){
     const geo=surfaceGeometry(wall.rings);if(!geo)continue;const n=new THREE.Vector3().fromBufferAttribute(geo.attributes.normal,0);geo.dispose();const ring=wall.rings[0].slice(0,-1),axis=Math.abs(n.x)>.6?2:0,lo=Math.min(...ring.map(p=>p[axis])),hi=Math.max(...ring.map(p=>p[axis])),cut=(x0,x1,y0,y1)=>clip(clip(clip(clip(ring,axis,x0,true),axis,x1,false),1,y0,true),1,y1,false);
     for(const [level,p]of floorPlans.entries()){
      const base=b.baseY+level*step,low=Math.max(ground+.18,base+p.low),high=base+p.high,prefix='corner-level-'+(level+1);
      for(let u=Math.floor(lo/p.pitch)*p.pitch;u<hi;u+=p.pitch){
       const gw=p.pitch*p.width,x0=u+(p.pitch-gw)/2,x1=x0+gw;
       trimSurface(n,cut(x0-.065,x1+.065,low-.08,high+.08),prefix+'-window-frame',bronze,wall.sourceId,.11);
       trimSurface(n,cut(x0,x1,low,high),prefix+'-window',glass,wall.sourceId,.17);
       for(let i=1;i<(p.split??1);i++){const x=x0+gw*i/p.split;trimSurface(n,cut(x-.025,x+.025,low,high),prefix+'-mullion',bronze,wall.sourceId,.24);}
       if(p.screen)for(let x=x0+.08;x<x1;x+=.19)trimSurface(n,cut(x,x+.055,low-.04,high+.04),prefix+'-wood-screen',wood,wall.sourceId,.29);
       if(p.blind)for(let y=high-.50;y<high+.06;y+=.16)trimSurface(n,cut(x0-.09,x1+.09,y,y+.055),prefix+'-sunshade',bronze,wall.sourceId,.31);
      }
      trimSurface(n,cut(lo,hi,base+.10,base+.23),prefix+'-floor-course',bronze,wall.sourceId,.12);
      if(level===0&&n.x*f.nx+n.z*f.nz>.97)trimSurface(n,cut(lo+.20,hi-.20,ground+.24,base+step-.85),'corner-level-1-display-glass',clear,wall.sourceId,.62);
     }
    }
    box(g,'corner-stone-plinth',w,.28,.15,0,.18,.16,darkStone);
    const doorX=-w*.35,doorW=w*.22;box(g,'corner-entry-recess',doorW,storeH-.52,.06,doorX,(storeH-.52)/2+.14,.19,wood);
    for(const x of[doorX-doorW/2,doorX,doorX+doorW/2])box(g,'corner-entry-stile',.065,storeH-.55,.13,x,(storeH-.55)/2+.14,.30,bronze);
    box(g,'corner-entry-pull',.03,.60,.07,doorX+.32,1.43,.39,bronze);
    const displayX=w*.14,displayW=w*.57;box(g,'corner-showcase-back',displayW,storeH-1.06,.04,displayX,(storeH-1.06)/2+.34,.18,wood);
    for(const y of[.42,1.37]){
     box(g,'corner-travel-shelf',displayW,.065,.34,displayX,y,.34,bronze);
     for(let i=0;i<8;i++){
      const x=displayX-displayW/2+(i+.5)*displayW/8,bag=new THREE.Mesh(new THREE.BoxGeometry(.44,.58,.18),leather[i%4]);bag.name='corner-travel-bag';bag.position.set(x,y+.36,.34);g.add(bag);
      const handle=new THREE.Mesh(new THREE.TorusGeometry(.105,.017,6,14,Math.PI),bronze);handle.name='corner-bag-handle';handle.position.set(x,y+.67,.36);g.add(handle);box(g,'corner-bag-fastening',.055,.10,.018,x,y+.39,.445,bronze);
     }
    }
    box(g,'corner-sign-case',w*.96,.59,.18,0,storeH-.43,.24,wood);label(g,record.id+'-name','旅の道具',[0,storeH-.43,.36],{ko:'여행 도구점',size:.47,width:w*.86,color:'#e5d4b2',fictional:true});label(g,record.id+'-inference','架空店舗・外観は推定です',[0,storeH+.30,.28],{ko:'가상 점포 · 외관은 추정입니다',size:.17,width:w*.77,color:'#d8cfb7',fictional:true});
    box(g,'corner-canopy',w,.12,.68,0,storeH-.04,.36,bronze);
    const light=new THREE.PointLight('#ddc3a0',0,8,2);light.name='corner-entry-light';light.userData.nightIntensity=1;light.position.set(displayX,storeH-.80,.75);g.add(light);entranceLights.push(light);
    g.userData.floorPlans=floorPlans;g.userData.storefrontDisplayScope='facade-visible-only; fictional travel-goods display, not an accessible interior';
   }else if(record.id==='inferred-east-audio'){
    const ink=new THREE.MeshStandardMaterial({color:'#273538',roughness:.64}),paper=lit('#d6c4a0',.02,.26),sleeves=['#9d584b','#6b7b74','#b4a16d','#4d6569'].map(c=>new THREE.MeshStandardMaterial({color:c,roughness:.82}));
    box(g,'audio-stone-plinth',w,.30,.13,0,.20,.13,darkStone);
    box(g,'audio-entry-frame',w*.24,2.91,.16,-w*.36,1.67,.18,ink);box(g,'audio-entry-glass',w*.20,2.65,.04,-w*.36,1.67,.29,glass);box(g,'audio-entry-pull',.035,.62,.05,-w*.28,1.62,.36,bronze);
    box(g,'audio-display-back',w*.62,2.62,.06,w*.14,1.63,.17,wood);
    for(let row=0;row<3;row++){
     const y=.63+row*.73;box(g,'audio-record-shelf',w*.58,.055,.24,w*.14,y,.29,ink);
     for(let i=0;i<8;i++){
      const x=-w*.13+(i+.5)*w*.54/8;box(g,'audio-record-sleeve',.32,.32,.025,x,y+.22,.31,sleeves[(i+row)%4]);
      const disc=new THREE.Mesh(new THREE.CylinderGeometry(.153,.153,.018,24),ink);disc.name='audio-vinyl-disc';disc.rotation.x=Math.PI/2;disc.position.set(x+.085,y+.23,.34);g.add(disc);
      const center=new THREE.Mesh(new THREE.CylinderGeometry(.038,.038,.022,20),paper);center.name='audio-vinyl-center';center.rotation.x=Math.PI/2;center.position.set(x+.085,y+.23,.355);g.add(center);
     }
    }
    box(g,'audio-showcase-head-light',w*.61,.045,.05,w*.14,2.99,.32,paper);
    box(g,'audio-sign-case',w*.95,.67,.16,0,3.65,.20,ink);label(g,record.id+'-name','レコード・オーディオ',[0,3.65,.32],{ko:'레코드 · 오디오',size:.44,width:w*.80,color:'#dfd1af',fictional:true});label(g,record.id+'-inference','架空店舗・外観は推定です',[0,record.id==='inferred-east-audio'?4.2:3.96,.30],{ko:'가상 점포 · 외관은 추정입니다',size:record.id==='inferred-east-audio'?.16:.14,width:w*.88,color:'#d2cbb8',fictional:true});
    box(g,'audio-entrance-canopy',w,.10,.60,0,4.47,.30,bronze);
    box(g,'audio-listening-window',w*.81,roof*.117,.05,0,roof*.29,.16,glass);
    for(const x of[-w*.40,-w*.13,w*.14,w*.40])box(g,'audio-listening-mullion',.07,roof*.12,.10,x,roof*.29,.24,ink);
    box(g,'audio-second-sill',w*.87,.14,.32,0,roof*.225,.23,bronze);
    box(g,'audio-third-reveal',w*.78,roof*.138,.12,0,roof*.49,.14,wood);box(g,'audio-third-glass',w*.73,roof*.13,.035,0,roof*.49,.23,glass);
    for(let i=0;i<17;i++)box(g,'audio-upper-louver',.075,roof*.137,.22,-w*.37+i*w*.74/16,roof*.49,.36,wood);
    for(const x of[-w*.23,w*.23]){box(g,'audio-fourth-window-frame',w*.37,roof*.14,.12,x,roof*.71,.17,ink);box(g,'audio-fourth-window',w*.33,roof*.127,.035,x,roof*.71,.25,glass);box(g,'audio-fourth-head',w*.41,.12,.28,x,roof*.785,.23,bronze);}
    box(g,'audio-top-clerestory',w*.74,roof*.064,.045,0,roof*.91,.17,glass);for(const x of[-w*.37,0,w*.37])box(g,'audio-top-divider',.06,roof*.07,.09,x,roof*.91,.24,ink);
    for(const y of[roof*.19,roof*.40,roof*.60,roof*.81])box(g,'audio-floor-copper-band',w,.16,.20,0,y,.16,bronze);
    box(g,'audio-roof-coping',w,.13,.26,0,roof-.16,.14,bronze);
   }else if(record.id==='inferred-east-pottery'){
    const clay=new THREE.MeshStandardMaterial({color:'#935f49',roughness:.85}),glaze=lit('#c7c6a9',.015,.21),step=roof/4;
    box(g,'pottery-stone-base',w,.34,.14,0,.23,.14,darkStone);
    box(g,'pottery-sliding-door-frame',w*.45,2.62,.13,-w*.24,1.53,.19,wood);box(g,'pottery-sliding-door-pane',w*.39,2.38,.035,-w*.24,1.53,.28,glass);
    for(const x of[-w*.44,-w*.24,-w*.04])box(g,'pottery-door-stile',.042,2.47,.075,x,1.53,.32,wood);
    box(g,'pottery-sliding-track',w*.49,.05,.25,-w*.24,.20,.24,bronze);box(g,'pottery-sliding-pull',.025,.32,.04,-w*.10,1.45,.37,bronze);
    box(g,'pottery-showcase-back',w*.42,2.4,.06,w*.25,1.56,.15,clay);
    const bowlGeo=new THREE.LatheGeometry([[0,0],[.14,0],[.20,.08],[.22,.18],[.19,.18],[.17,.09],[.11,.04],[0,.04]].map(([x,y])=>new THREE.Vector2(x,y)),24);
    for(const y of[.57,1.25,1.93]){
     box(g,'pottery-display-shelf',w*.39,.045,.28,w*.25,y,.27,wood);
     for(const x of[w*.10,w*.26,w*.41]){const bowl=new THREE.Mesh(bowlGeo,glaze);bowl.name='pottery-display-bowl';bowl.position.set(x,y+.03,.30);bowl.scale.z=.65;g.add(bowl);}
    }
    box(g,'pottery-display-light',w*.39,.035,.04,w*.25,2.62,.28,lit('#d8c096',.025,.48));
    box(g,'pottery-name-timber',w*.96,.51,.12,0,3.16,.21,wood);label(g,record.id+'-name','うつわ',[0,3.16,.30],{ko:'그릇 공방',size:.29,width:w*.84,color:'#e5d4af',fictional:true});label(g,record.id+'-inference','架空店舗・外観は推定です',[0,record.id==='inferred-east-audio'?4.2:3.96,.30],{ko:'가상 점포 · 외관은 추정입니다',size:record.id==='inferred-east-audio'?.16:.14,width:w*.88,color:'#d2cbb8',fictional:true});
    box(g,'pottery-ground-eave',w,.09,.50,0,3.57,.28,clay);
    box(g,'pottery-workroom-window',w*.83,step*.63,.05,0,step*1.50,.16,glass);for(const x of[-w*.41,0,w*.41])box(g,'pottery-workroom-mullion',.055,step*.65,.10,x,step*1.50,.23,clay);
    box(g,'pottery-workroom-sill',w*.90,.12,.29,0,step*1.16,.21,clay);
    box(g,'pottery-third-glass',w*.72,step*.64,.04,0,step*2.49,.16,glass);for(let i=0;i<9;i++)box(g,'pottery-third-timber-slat',.065,step*.70,.21,-w*.37+i*w*.74/8,step*2.49,.30,wood);
    box(g,'pottery-attic-window',w*.66,step*.35,.045,w*.06,step*3.55,.16,glass);for(const x of[-w*.27,w*.06,w*.39])box(g,'pottery-attic-frame',.055,step*.38,.09,x,step*3.55,.23,clay);
    box(g,'pottery-attic-lintel',w*.75,.10,.28,w*.06,step*3.77,.20,wood);box(g,'pottery-roof-coping',w,.12,.25,0,roof-.16,.14,clay);
   }else if(record.id==='inferred-east-dining'){
    const terracotta=new THREE.MeshStandardMaterial({color:'#874e3c',roughness:.8}),rice=new THREE.MeshStandardMaterial({color:'#c5ba91',roughness:.87}),garnish=new THREE.MeshStandardMaterial({color:'#637649',roughness:.83}),warm=lit('#d5ba84',.025,.40),step=roof/6;
    box(g,'dining-granite-base',w,.44,.13,0,.28,.14,darkStone);
    box(g,'dining-entry-frame',w*.28,2.65,.16,w*.32,1.57,.18,wood);box(g,'dining-entry-glass',w*.23,2.40,.04,w*.32,1.57,.29,glass);box(g,'dining-door-pull',.035,.56,.055,w*.23,1.54,.36,bronze);
    box(g,'dining-sample-showcase-back',w*.59,2.25,.07,-w*.16,1.65,.16,wood);
    const bowlGeo=new THREE.LatheGeometry([[0,0],[.10,0],[.17,.10],[.20,.18],[.17,.18],[.14,.11],[.08,.04],[0,.04]].map(([x,y])=>new THREE.Vector2(x,y)),24);
    for(const y of[.78,1.58]){
     box(g,'dining-food-sample-shelf',w*.55,.05,.28,-w*.16,y,.27,warm);
     for(let i=0;i<5;i++){const x=-w*.40+(i+.5)*w*.48/5,bowl=new THREE.Mesh(bowlGeo,stone);bowl.name='dining-food-sample-bowl';bowl.position.set(x,y+.03,.30);bowl.scale.z=.65;g.add(bowl);for(let j=0;j<3;j++){const food=new THREE.Mesh(new THREE.SphereGeometry(.10,8,6),j===1?terracotta:j===0?rice:garnish);food.name='dining-food-sample';food.scale.set(1,.6,.6);food.position.set(x-.085+j*.08,y+.23,.30);g.add(food);}}
    }
    box(g,'dining-showcase-light',w*.57,.035,.05,-w*.16,2.65,.29,warm);
    box(g,'dining-sign-timber',w*.95,.56,.14,0,3.15,.21,terracotta);label(g,record.id+'-name','食堂と喫茶',[0,3.15,.32],{ko:'식당과 찻집',size:.32,width:w*.82,color:'#e6d5ac',fictional:true});label(g,record.id+'-inference','架空店舗・外観は推定です',[0,record.id==='inferred-east-audio'?4.2:3.96,.30],{ko:'가상 점포 · 외관은 추정입니다',size:record.id==='inferred-east-audio'?.16:.14,width:w*.88,color:'#d2cbb8',fictional:true});
    for(const x of[-w*.43,w*.43]){const lantern=new THREE.Mesh(new THREE.CylinderGeometry(.19,.19,.54,20),warm);lantern.name='dining-entry-lantern';lantern.position.set(x,2.96,.46);g.add(lantern);box(g,'dining-lantern-cap',.39,.055,.34,x,3.25,.46,wood);box(g,'dining-lantern-base',.39,.045,.34,x,2.67,.46,wood);}
    box(g,'dining-second-bay',w*.82,step*.69,.30,0,step*1.50,.25,bronze);box(g,'dining-second-glass',w*.76,step*.61,.04,0,step*1.50,.43,glass);for(const x of[-w*.38,0,w*.38])box(g,'dining-second-upright',.055,step*.64,.08,x,step*1.50,.49,bronze);
    box(g,'dining-third-glass',w*.78,step*.67,.045,0,step*2.50,.15,glass);for(let i=0;i<8;i++)box(g,'dining-third-screen',w*.84,.07,.25,0,step*2.18+i*step*.64/7,.30,bronze);
    box(g,'dining-fourth-glass',w*.74,step*.67,.045,0,step*3.50,.16,glass);for(let i=0;i<12;i++)box(g,'dining-fourth-timber-lattice',.06,step*.72,.12,-w*.39+i*w*.78/11,step*3.50,.29,wood);
    for(const x of[-w*.24,w*.24]){box(g,'dining-fifth-window-reveal',w*.34,step*.69,.13,x,step*4.50,.15,terracotta);box(g,'dining-fifth-window',w*.29,step*.62,.035,x,step*4.50,.24,glass);}
    box(g,'dining-top-service-window',w*.28,step*.70,.045,-w*.25,step*5.50,.17,glass);for(const x of[-w*.39,-w*.25,-w*.11])box(g,'dining-top-service-frame',.05,step*.73,.08,x,step*5.50,.24,bronze);
    for(let i=0;i<7;i++)box(g,'dining-top-vent',w*.31,.055,.12,w*.22,step*5.28+i*step*.46/6,.23,bronze);
    for(const y of[step,step*2,step*3,step*4,step*5])box(g,'dining-storey-cornice',w,.11,.25,0,y,.17,terracotta);
    box(g,'dining-downpipe',.07,roof-.48,.10,w*.47,roof/2-.04,.18,bronze);box(g,'dining-roof-coping',w,.12,.27,0,roof-.16,.16,bronze);
   }else if(record.id==='inferred-east-atelier'){
    const navy=lit('#374b59',.015,.18),silver=new THREE.MeshStandardMaterial({color:'#a0aaa3',metalness:.62,roughness:.38}),warm=lit('#d3c49c',.025,.35),step=roof/8;
    box(g,'atelier-stone-plinth',w,.37,.13,0,.25,.13,darkStone);
    box(g,'atelier-entry-frame',w*.32,2.70,.14,-w*.31,1.58,.18,navy);box(g,'atelier-entry-glass',w*.27,2.46,.035,-w*.31,1.58,.28,glass);box(g,'atelier-entry-pull',.03,.58,.055,-w*.21,1.54,.35,silver);
    box(g,'atelier-camera-display-back',w*.53,2.39,.06,w*.21,1.60,.16,navy);
    for(const y of[.74,1.63]){
     box(g,'atelier-camera-display-shelf',w*.49,.045,.28,w*.21,y,.27,silver);
     for(const x of[w*.06,w*.31]){box(g,'atelier-display-camera',.47,.31,.14,x,y+.21,.30,wood);box(g,'atelier-display-camera-top',.19,.075,.12,x-.08,y+.40,.30,silver);const lens=new THREE.Mesh(new THREE.CylinderGeometry(.13,.13,.10,24),navy);lens.name='atelier-camera-lens';lens.rotation.x=Math.PI/2;lens.position.set(x+.07,y+.21,.41);g.add(lens);const rim=new THREE.Mesh(new THREE.TorusGeometry(.14,.018,6,24),silver);rim.name='atelier-camera-lens-rim';rim.position.set(x+.07,y+.21,.47);g.add(rim);}
    }
    box(g,'atelier-display-light',w*.51,.035,.05,w*.21,2.65,.29,warm);
    box(g,'atelier-name-case',w*.95,.54,.15,0,3.20,.21,navy);label(g,record.id+'-name','写真と工房',[0,3.20,.32],{ko:'사진과 공방',size:.30,width:w*.82,color:'#dfd6b9',fictional:true});label(g,record.id+'-inference','架空店舗・外観は推定です',[0,record.id==='inferred-east-audio'?4.2:3.96,.30],{ko:'가상 점포 · 외관은 추정입니다',size:record.id==='inferred-east-audio'?.16:.14,width:w*.88,color:'#d2cbb8',fictional:true});
    box(g,'atelier-ground-canopy',w,.10,.54,0,3.64,.28,silver);
    box(g,'atelier-second-showcase',w*.85,step*.68,.25,0,step*1.50,.22,navy);box(g,'atelier-second-window',w*.78,step*.60,.04,0,step*1.50,.37,glass);for(const x of[-w*.39,-w*.13,w*.13,w*.39])box(g,'atelier-second-frame',.05,step*.63,.08,x,step*1.50,.43,silver);
    for(const x of[-w*.29,0,w*.29])box(g,'atelier-third-vertical-window',w*.18,step*.72,.045,x,step*2.50,.16,glass);
    box(g,'atelier-fourth-sash',w*.79,step*.65,.13,0,step*3.50,.16,silver);box(g,'atelier-fourth-glass',w*.73,step*.59,.04,0,step*3.50,.25,glass);box(g,'atelier-fourth-crossbar',w*.74,.055,.07,0,step*3.50,.31,silver);box(g,'atelier-fourth-center',.055,step*.60,.07,0,step*3.50,.31,silver);
    box(g,'atelier-fifth-glass',w*.74,step*.68,.04,0,step*4.50,.16,glass);for(let i=0;i<8;i++)box(g,'atelier-fifth-louver',w*.82,.065,.31,0,step*4.18+i*step*.64/7,.29,silver);
    for(const x of[-w*.30,0,w*.30]){box(g,'atelier-sixth-slit',w*.11,step*.70,.04,x,step*5.50,.17,glass);box(g,'atelier-sixth-slit-sill',w*.15,.08,.19,x,step*5.13,.19,navy);}
    for(const x of[-w*.23,w*.23]){box(g,'atelier-seventh-window',w*.32,step*.66,.04,x,step*6.50,.17,glass);box(g,'atelier-seventh-header',w*.37,.10,.23,x,step*6.86,.19,silver);for(const y of[step*6.16,step*6.32])box(g,'atelier-seventh-guard',w*.34,.035,.07,x,y,.28,navy);}
    box(g,'atelier-top-clerestory',w*.76,step*.43,.045,w*.02,step*7.54,.17,glass);for(const x of[-w*.36,w*.02,w*.40])box(g,'atelier-top-mullion',.05,step*.47,.08,x,step*7.54,.24,silver);
    for(const y of[step,step*2,step*3,step*4,step*5,step*6,step*7])box(g,'atelier-floor-shadow-band',w,.10,.18,0,y,.14,navy);
    box(g,'atelier-roof-coping',w,.13,.26,0,roof-.16,.14,silver);
   }else if(record.id==='inferred-south-watchmaker'){
    const enamel=lit('#b7b296',.015,.26),ink=new THREE.MeshStandardMaterial({color:'#233b3d',roughness:.7}),clear=new THREE.MeshStandardMaterial({color:'#aabfb4',transparent:true,opacity:.11,depthWrite:false,roughness:.24});
    box(g,'watchmaker-stone-plinth',w,.46,.13,0,.28,.14,darkStone);
    box(g,'watchmaker-entry-frame',w*.21,2.70,.15,-w*.36,1.6,.18,wood);
    box(g,'watchmaker-entry-glass',w*.18,2.40,.04,-w*.36,1.6,.29,glass);
    box(g,'watchmaker-entry-pull',.025,.48,.06,-w*.30,1.51,.35,bronze);
    box(g,'watchmaker-display-recess',w*.59,2.22,.09,w*.14,1.65,.15,ink);
    box(g,'watchmaker-display-bench',w*.56,.11,.31,w*.14,1.13,.30,wood);
    for(let i=0;i<3;i++){
     const x=-w*.07+i*w*.20,clock=new THREE.Mesh(new THREE.CylinderGeometry(.25,.25,.05,32),enamel);clock.name='watchmaker-display-clock';clock.rotation.x=Math.PI/2;clock.position.set(x,1.76,.30);g.add(clock);
     box(g,'watchmaker-display-clock-stand',.28,.08,.19,x,1.23,.30,bronze);
     for(const [h,yaw]of[[.15,.6],[.21,-.8]]){const hand=box(g,'watchmaker-display-hand',.018,h,.012,x-Math.sin(yaw)*h/2,1.76+Math.cos(yaw)*h/2,.34,ink);hand.rotation.z=yaw;}
     box(g,'watchmaker-tool-tray',.5,.045,.16,x,.80,.30,bronze);
    }
    box(g,'watchmaker-display-front-glass',w*.57,2.13,.025,w*.14,1.65,.49,clear);
    box(g,'watchmaker-display-light',w*.55,.035,.045,w*.14,2.63,.38,lit('#d9c89c',.025,.55));
    for(const x of[-w*.155,w*.14,w*.435])box(g,'watchmaker-showcase-upright',.05,2.29,.09,x,1.65,.52,bronze);
    box(g,'watchmaker-sign-enamel',w*.86,.48,.12,0,3.24,.20,ink);
    label(g,record.id+'-name','時計修理 モリ屋',[0,3.24,.29],{ko:'모리 시계수리점',size:.30,width:w*.78,color:'#d6cfad',fictional:true});label(g,record.id+'-inference','架空店舗・外観は推定です',[0,record.id==='inferred-east-audio'?4.2:3.96,.30],{ko:'가상 점포 · 외관은 추정입니다',size:record.id==='inferred-east-audio'?.16:.14,width:w*.88,color:'#d2cbb8',fictional:true});
    const awning=box(g,'watchmaker-copper-hood',w+.01,.11,.49,0,3.67,.27,bronze);awning.rotation.x=.12;
    const clockX=-w*.40,clockY=4.49,rim=new THREE.Mesh(new THREE.TorusGeometry(.43,.045,8,48),bronze);rim.name='watchmaker-clock-rim';rim.position.set(clockX,clockY,.23);g.add(rim);
    const face=new THREE.Mesh(new THREE.CylinderGeometry(.41,.41,.05,48),enamel);face.name='watchmaker-clock-face';face.rotation.x=Math.PI/2;face.position.set(clockX,clockY,.21);g.add(face);
    for(let i=0;i<12;i++){const angle=i*Math.PI/6,tick=box(g,'watchmaker-clock-tick',.022,i%3===0?.08:.045,.012,clockX+Math.sin(angle)*.34,clockY+Math.cos(angle)*.34,.26,ink);tick.rotation.z=-angle;}
    for(const [length,angle]of[[.23,.65],[.32,-1.15]]){const hand=box(g,'watchmaker-clock-hand',.025,length,.015,clockX-Math.sin(angle)*length/2,clockY+Math.cos(angle)*length/2,.28,ink);hand.rotation.z=angle;}
    box(g,'watchmaker-second-window-reveal',w*.69,2.14,.14,w*.07,6.05,.14,wood);
    box(g,'watchmaker-second-window',w*.65,1.98,.04,w*.07,6.05,.24,glass);
    for(const x of[-w*.255,w*.07,w*.395])box(g,'watchmaker-second-window-mullion',.06,2.06,.08,x,6.05,.30,bronze);
    box(g,'watchmaker-second-window-sill',w*.74,.11,.28,w*.07,4.94,.22,stone);
    for(const x of[-w*.22,w*.22]){
     box(g,'watchmaker-top-window',w*.27,1.70,.04,x,9.32,.17,glass);
     box(g,'watchmaker-top-shutter',w*.12,1.82,.10,x-w*.19,9.32,.24,wood);
     for(let i=0;i<10;i++)box(g,'watchmaker-top-shutter-slat',w*.115,.042,.05,x-w*.19,8.55+i*.17,.32,bronze);
     box(g,'watchmaker-top-window-lintel',w*.31,.10,.21,x,10.24,.21,wood);
    }
    box(g,'watchmaker-roof-coping',w,.12,.25,0,roof-.17,.14,bronze);
    for(const wall of b.surfaces.filter(s=>s.kind==='WallSurface')){
     const ring=wall.rings[0].slice(0,-1),geo=surfaceGeometry(wall.rings);if(!geo)continue;const n=new THREE.Vector3().fromBufferAttribute(geo.attributes.normal,0);geo.dispose();if(n.x*f.nx+n.z*f.nz>.97)continue;
     const axis=Math.abs(n.x)>.6?2:0,mid=(Math.min(...ring.map(p=>p[axis]))+Math.max(...ring.map(p=>p[axis])))/2,part=clip(clip(clip(clip(ring,axis,mid-.45,true),axis,mid+.45,false),1,ground+5.1,true),1,ground+6.4,false);
     trimSurface(n,part,'watchmaker-inferred-service-window',glass,wall.sourceId,.12);
    }
   }else if(record.id==='inferred-south-soba'){
    const tile=new THREE.MeshStandardMaterial({color:'#505b57',roughness:.85}),warm=lit('#c6b78d',.025,.31);
    box(g,'soba-stone-plinth',w,.55,.12,0,.32,.14,darkStone);
    box(g,'soba-entry-slider',w*.49,2.4,.13,-w*.22,1.6,.19,wood);
    box(g,'soba-entry-paper-glass',w*.43,1.72,.035,-w*.22,1.7,.27,warm);
    for(let i=0;i<7;i++)box(g,'soba-entry-lattice',.025,1.83,.055,-w*.43+i*w*.07,1.7,.31,wood);
    box(g,'soba-entry-track',w*.53,.045,.25,-w*.22,.39,.24,bronze);
    box(g,'soba-display-window',w*.37,1.75,.05,w*.27,1.71,.22,glass);
    box(g,'soba-menu-case',w*.24,.93,.17,w*.27,1.69,.30,wood);
    box(g,'soba-menu-paper',w*.20,.79,.025,w*.27,1.69,.40,warm);
    for(let i=0;i<3;i++)box(g,'soba-noren',w*.5/3-.025,.58,.035,-w*.47+(i+.5)*w*.5/3,2.7,.40,cloth);
    box(g,'soba-noren-rod',w*.54,.045,.045,-w*.22,3.02,.41,bronze);
    box(g,'soba-sign-timber',w*.78,.53,.12,0,3.45,.20,wood);
    label(g,record.id+'-name','そば きく家',[0,3.45,.28],{ko:'기쿠 소바집',size:.31,width:w*.7,color:'#e0d1ab',fictional:true});label(g,record.id+'-inference','架空店舗・外観は推定です',[0,record.id==='inferred-east-audio'?4.2:3.96,.30],{ko:'가상 점포 · 외관은 추정입니다',size:record.id==='inferred-east-audio'?.16:.14,width:w*.88,color:'#d2cbb8',fictional:true});
    const upper=Math.min(5.55,roof-1.65);
    box(g,'soba-upper-glass',w*.81,1.85,.05,0,upper,.15,glass);
    for(let i=0;i<13;i++)box(g,'soba-upper-lattice',.055,1.98,.09,-w*.40+i*w*.80/12,upper,.24,wood);
    box(g,'soba-upper-sill',w*.87,.14,.31,0,upper-1.02,.20,wood);
    const eave=box(g,'soba-eaves-base',w+.05,.10,.54,0,upper+1.13,.28,tile);eave.rotation.x=.12;
    for(let i=0;i<20;i++){const t=box(g,'soba-eaves-tile',w/20-.015,.08,.57,-w/2+(i+.5)*w/20,upper+1.20,.29,tile);t.rotation.x=.12;}
    box(g,'soba-roof-coping',w,.10,.22,0,roof-.20,.13,tile);
   }else if(bookshop){
    const green=new THREE.MeshStandardMaterial({color:'#4d6158',metalness:.38,roughness:.45}),paper=lit('#d3c4a2',.025,.32),clear=new THREE.MeshStandardMaterial({color:'#93a9a2',transparent:true,opacity:.14,depthWrite:false,roughness:.2}),ink=['#5d3a32','#59685a','#ab9e79','#4f5e70','#8d7457','#c2b89b'].map(c=>lit(c,.015,.45));
    box(g,'bookshop-brick-plinth',w,.38,.14,0,.23,.14,darkStone);
    box(g,'bookshop-recessed-door',w*.42,2.5,.13,-w*.22,1.62,.20,wood);
    box(g,'bookshop-door-glass',w*.32,1.67,.035,-w*.22,1.77,.28,glass);
    box(g,'bookshop-door-bottom',w*.35,.53,.055,-w*.22,.73,.29,wood);
    box(g,'bookshop-door-handle',.035,.35,.045,-w*.10,1.53,.35,bronze);
    box(g,'bookshop-bookcase-back',w*.44,2.48,.06,w*.24,1.62,.18,wood);
    for(const y of[.59,1.10,1.61,2.12]){
     box(g,'bookshop-bookcase-shelf',w*.42,.055,.29,w*.24,y,.29,wood);
     for(let i=0;i<6;i++){const bh=[.25,.28,.22,.31,.27,.23][i];box(g,'bookshop-book-spine',w*.40/6-.016,bh,.13,w*.04+(i+.5)*w*.40/6,y+.04+bh/2,.32,ink[i]);}
    }
    box(g,'bookshop-display-clear-pane',w*.43,2.35,.025,w*.24,1.67,.47,clear);
    box(g,'bookshop-signboard',w*.96,.45,.12,0,3.05,.25,wood);
    label(g,record.id+'-name','古書 まほろば',[0,3.05,.34],{size:.27,width:w*.86,color:'#e0d2ad',ko:'마호로바 고서점',fictional:true});label(g,record.id+'-inference','架空店舗・外観は推定です',[0,record.id==='inferred-east-audio'?4.2:3.96,.30],{ko:'가상 점포 · 외관은 추정입니다',size:record.id==='inferred-east-audio'?.16:.14,width:w*.88,color:'#d2cbb8',fictional:true});
    for(let i=0;i<6;i++){const canopy=box(g,'bookshop-striped-awning',w/6-.008,.065,.6,-w/2+(i+.5)*w/6,2.77,.49,i%2?paper:green);canopy.rotation.x=.16;}
    const second=roof*.43,third=roof*.76;
    box(g,'bookshop-second-bay-frame',w*.84,2.10,.32,0,second,.25,green);
    box(g,'bookshop-second-bay-glass',w*.76,1.87,.04,0,second,.43,glass);
    for(const x of[-w*.37,0,w*.37])box(g,'bookshop-second-mullion',.055,1.95,.06,x,second,.49,green);
    box(g,'bookshop-bay-sill',w*.91,.13,.45,0,second-1.08,.31,stone);
    for(const x of[-w*.27,w*.27]){box(g,'bookshop-upper-archive-frame',w*.32,1.95,.10,x,third,.15,green);box(g,'bookshop-upper-archive-window',w*.26,1.79,.03,x,third,.22,glass);for(const y of[-.56,0,.56])box(g,'bookshop-archive-guard',w*.29,.035,.055,x,third+y,.28,bronze);}
    box(g,'bookshop-attic-vent',w*.53,.32,.06,0,roof-.68,.14,steel);
    for(let i=0;i<5;i++)box(g,'bookshop-attic-louver',w*.50,.025,.04,0,roof-.80+i*.06,.20,green);
    box(g,'bookshop-roof-coping',w+.04,.13,.27,0,roof-.18,.13,green);
   }else if(cafe){
    box(g,'cafe-tile-plinth',w,.63,.10,0,.36,.16,stone);
    for(let x=-w/2+.1;x<w/2;x+=.36)box(g,'cafe-tile-joint',.012,.60,.02,x,.36,.22,cream);
    box(g,'cafe-timber-entry',w*.42,2.45,.13,-w*.22,1.48,.20,wood);
    box(g,'cafe-entry-glazing',w*.35,1.8,.05,-w*.22,1.55,.28,glass);
    for(let x=-w*.38;x<-w*.03;x+=.24)box(g,'cafe-entry-slat',.035,1.85,.06,x,1.55,.32,wood);
    box(g,'cafe-display-reveal',w*.42,2.16,.10,w*.25,1.62,.17,wood);
    box(g,'cafe-display-glass',w*.36,1.96,.05,w*.25,1.62,.25,glass);
    for(let i=0;i<5;i++)box(g,'cafe-noren-cloth',w*.42/5-.025,.52,.035,-w*.43+(i+.5)*w*.42/5,2.51,.39,cloth);
    box(g,'cafe-noren-rod',w*.46,.045,.045,-w*.22,2.81,.4,bronze);
    const canopy=box(g,'cafe-sloped-canopy',w+.06,.10,.70,0,3.03,.40,wood);canopy.rotation.x=.14;
    box(g,'cafe-sign-timber',2.5,.55,.10,w*.07,3.52,.19,wood);
    label(g,record.id+'-name','喫茶さくら',[w*.07,3.52,.28],{ko:'사쿠라 다방',size:.33,width:2.3,color:'#e1d4b4',fictional:true,evidenceGrade:'retro-fallback'});label(g,record.id+'-inference','架空店舗・外観は推定です',[0,record.id==='inferred-east-audio'?4.2:3.96,.30],{ko:'가상 점포 · 외관은 추정입니다',size:record.id==='inferred-east-audio'?.16:.14,width:w*.88,color:'#d2cbb8',fictional:true});
    box(g,'cafe-bay-window-frame',w*.78,2.02,.46,-w*.06,5.46,.24,wood);
    box(g,'cafe-bay-window',w*.73,1.85,.055,-w*.06,5.46,.50,glass);
    for(let i=-2;i<=2;i++)box(g,'cafe-bay-window-mullion',.055,1.88,.07,-w*.06+i*w*.146,5.46,.55,wood);
    box(g,'cafe-bay-cornice',w*.84,.13,.65,-w*.06,6.54,.32,wood);
    for(const x of[-w*.26,w*.26]){box(g,'cafe-upper-reveal',w*.34,1.96,.12,x,8.65,.18,wood);box(g,'cafe-upper-glass',w*.30,1.80,.04,x,8.65,.27,glass);for(let i=-2;i<=2;i++)box(g,'cafe-upper-lattice',.045,1.85,.06,x+i*w*.057,8.65,.33,wood);}
    const topY=Math.min(11.85,roof-1);box(g,'cafe-top-clerestory',w*.67,.88,.04,w*.10,topY,.18,glass);
    for(const x of[-w*.24,w*.10,w*.44])box(g,'cafe-top-mullion',.05,.96,.08,x,topY,.23,bronze);
    for(const x of[-w*.46,w*.46])box(g,'cafe-downpipe',.065,Math.min(roof-.5,12),.10,x,Math.min(roof-.5,12)/2+.2,.20,bronze);
   }else{
    for(const x of[-w*.44,w*.44])box(g,'gallery-stone-pier',w*.12,6.75,.27,x,3.5,.19,stone);
    box(g,'gallery-entry-glass',w*.34,2.66,.055,-w*.18,1.43,.25,glass);
    for(const x of[-w*.35,-w*.18,-w*.01])box(g,'gallery-entry-bronze-stile',.045,2.76,.09,x,1.43,.31,bronze);
    box(g,'gallery-bronze-showcase',w*.31,2.55,.24,w*.23,1.56,.20,bronze);
    box(g,'gallery-showcase-glass',w*.27,2.38,.05,w*.23,1.56,.35,glass);
    for(const y of[.57,1.4,2.22]){box(g,'gallery-display-shelf',w*.24,.035,.10,w*.23,y,.36,stone);box(g,'gallery-display-light',w*.23,.035,.04,w*.23,y+.52,.37,ochre);}
    box(g,'gallery-ground-cornice',w,.16,.45,0,3.14,.27,bronze);
    label(g,record.id+'-name','架空の工芸店',[0,3.53,.3],{size:.32,width:w*.8,color:'#e4d6bb',fictional:true});
    box(g,'gallery-second-floor-glass',w*.72,2.4,.055,0,5.13,.14,glass);
    for(const x of[-w*.36,0,w*.36])box(g,'gallery-second-floor-bronze-frame',.07,2.5,.10,x,5.13,.21,bronze);
    for(const y of[3.88,6.39])box(g,'gallery-second-floor-sill',w*.8,.09,.35,0,y,.21,stone);
    box(g,'gallery-upper-glazing',w*.66,2.8,.05,0,8.89,.14,glass);
    for(let y=7.52;y<10.28;y+=.31)box(g,'gallery-upper-sun-louver',w*.74,.075,.28,0,y,.29,bronze);
    for(const x of[-w*.36,w*.36])box(g,'gallery-louver-post',.065,2.85,.09,x,8.89,.40,bronze);
    for(const x of[-w*.22,w*.22])box(g,'gallery-top-window',w*.31,1.32,.05,x,11.74,.15,glass);
    box(g,'gallery-top-ad-frame',w*.72,.88,.16,0,13.56,.20,bronze);
    box(g,'gallery-top-ad-field',w*.68,.76,.04,0,13.56,.30,cream);
    label(g,record.id+'-upper','工芸と展示',[0,13.56,.35],{size:.33,width:w*.62,color:'#393c34',fictional:true});
   }
   if(record.id.startsWith('inferred-east-')){
    for(const wall of b.surfaces.filter(s=>s.kind==='WallSurface')){
     const ring=wall.rings[0].slice(0,-1),geo=surfaceGeometry(wall.rings);if(!geo)continue;const n=new THREE.Vector3().fromBufferAttribute(geo.attributes.normal,0);geo.dispose();if(n.x*f.nx+n.z*f.nz>.97)continue;
     const axis=Math.abs(n.x)>.6?2:0,lo=Math.min(...ring.map(p=>p[axis])),hi=Math.max(...ring.map(p=>p[axis])),step=roof/record.inferredFloors;
     for(let level=1;level<record.inferredFloors;level++)for(let u=lo+1.2;u<hi-.7;u+=4.1){const part=clip(clip(clip(clip(ring,axis,u-.4,true),axis,u+.4,false),1,ground+step*level+.8,true),1,ground+step*level+2,false);trimSurface(n,part,record.id+'-side-service-window',glass,wall.sourceId,.12);}
    }
    
    const light=new THREE.PointLight('#dcc69c',0,7,2);light.name=record.id+'-entrance-light';light.position.set(0,3.10,.75);g.add(light);entranceLights.push(light);
    g.userData.storefrontDisplayScope='facade-visible-only; fictional goods and tenants, not a modeled accessible interior';
   }
   g.userData.currentAppearanceVerified=false;g.userData.provenance=[{status:'approved-inferred',source:'사용자 승인: 자료 없는 구간 일본풍 입체 점포 보완',basis:record.notice,actualTenantVerified:false}];
   fronts.push({id:record.id,buildingId:b.gmlId,height:roof,ground,source:record.source,inferred:true,fullEnvelope:true,currentAppearanceVerified:false,qualityReview:'pending'});
  }else if(record.id==='kadoya-ebisu'){
   const metal=createWallSkin('metal','#9b9f99',surfaceMaterials),pink=lit('#b65379',.02,.24),charcoal=new THREE.MeshStandardMaterial({color:'#424a47',metalness:.4,roughness:.48}),low=3.85;
   for(const s of b.surfaces.filter(s=>s.kind==='WallSurface')){
    const geo=surfaceGeometry(s.rings);if(!geo)continue;const normal=new THREE.Vector3().fromBufferAttribute(geo.attributes.normal,0);geo.dispose();
    const p=clip(s.rings[0].slice(0,-1),1,ground+low,true);trimSurface(normal,p,'kadoya-upper-metal-skin',metal,s.sourceId,.055);
   }
   const red=lit('#bc2535',.025,.30),warm=lit('#b9c2b0',.025,.26),packs=['#aead87','#678371','#8b4b57','#abb2a6','#676e88'].map(c=>new THREE.MeshStandardMaterial({color:c,roughness:.7}));
   box(g,'kadoya-recessed-entry',w*.94,2.85,.07,0,1.57,.10,charcoal);
   box(g,'kadoya-entry-head-light',w*.93,.055,.08,0,2.92,.25,warm);
   box(g,'kadoya-tsuruha-signcase',w*.95,.85,.21,0,3.50,.18,red);
   label(g,'g100-kadoya-tsuruha','ツルハドラッグ',[0,3.50,.31],{size:.50,width:w*.87,color:'#fff4df'});
   box(g,'kadoya-welcome-band',w*.95,.23,.14,0,2.97,.18,charcoal);
   label(g,'g100-kadoya-welcome','WELCOME',[0,2.97,.27],{size:.12,width:w*.24,color:'#ddd7c7'});
   for(const x of[-w*.48,w*.48])box(g,'kadoya-ground-metal-jamb',.18,3.72,.20,x,1.91,.18,metal);
   for(const x of[-w*.33,w*.29]){
    box(g,'kadoya-display-back',w*.27,2.30,.055,x,1.33,.16,metal);
    for(let row=0;row<5;row++){
     const y=.36+row*.41;box(g,'kadoya-front-shelf',w*.27,.045,.27,x,y,.25,warm);
     for(let i=0;i<13;i++)box(g,'kadoya-display-pack',w*.25/13-.018,.27+(i%3)*.025,.12,x-w*.125+(i+.5)*w*.25/13,y+.19,.29,packs[(i+row)%5]);
    }
   }
   for(const x of[-w*.12,w*.11])box(g,'kadoya-entry-divider',.035,2.70,.09,x,1.5,.20,metal);
   const secondLow=4.02,secondHigh=Math.min(6.78,roof-.3),sh=secondHigh-secondLow,sy=(secondHigh+secondLow)/2;
   box(g,'kadoya-second-glass',w*.97,sh,.045,0,sy,.13,glass);
   for(let i=0;i<6;i++){
    const x=-w*.48+(i+.5)*w*.96/6,bw=w*.96/6;
    box(g,'kadoya-second-pink-panel',bw-.12,.70,.055,x,secondLow+.42,.19,pink);
    box(g,'kadoya-second-maroon-band',bw-.10,.23,.07,x,secondLow+.90,.20,charcoal);
    label(g,'g100-kadoya-sk2-'+i,'SK-II',[x,secondLow+.90,.25],{size:.13,width:bw*.68,color:'#ddc8cd'});
   }
   for(let i=0;i<=6;i++)box(g,'kadoya-second-metal-mullion',.10,sh+.04,.13,-w*.48+i*w*.96/6,sy,.22,metal);
   for(const y of[secondLow,secondHigh])box(g,'kadoya-second-transom',w,.11,.20,0,y,.18,metal);
   for(const [level,y,bays] of[[3,8.65,4],[4,11.95,3]]){
    const wh=Math.min(2.28,roof-y-.5);if(wh<.6)continue;
    const width=w*.84/bays;
    for(let i=0;i<bays;i++){
     const x=-w*.42+(i+.5)*width;
     box(g,'kadoya-upper-inferred-window',width-.32,wh,.045,x,y,.14,glass);
     for(const dx of[-(width-.25)/2,(width-.25)/2])box(g,'kadoya-upper-metal-pier',.12,wh+.25,.18,x+dx,y,.20,metal);
     box(g,'kadoya-upper-inferred-sill',width-.10,.14,.26,x,y-wh/2-.08,.21,charcoal);
    }
    box(g,'kadoya-upper-spandrel',w,.40,.10,0,y+wh/2+.20,.10,charcoal);
   }
   box(g,'kadoya-coping',w,.10,.22,0,roof-.15,.12,metal);
   g.userData.currentAppearanceVerified=false;g.userData.provenance=[{status:'reference-partial',source:record.source,photo:record.photo,parts:['low-storey-glazing','metal-mullions','SK-II-pink-band'],currentAppearanceVerified:false},{status:'approved-inferred',parts:['upper-window-arrangement','side-rear-finish','dimensions'],actualStoreysVerified:false}];
   fronts.push({id:record.id,buildingId:b.gmlId,height:roof,ground,source:record.source,fullEnvelope:true,currentAppearanceVerified:false,qualityReview:'pending'});
  }else if(record.id==='gigo-dotonbori'){
   const white=new THREE.MeshStandardMaterial({color:'#cdd2cd',roughness:.55}),blue=lit('#0077b7',.02,.32),pane=lit('#172e3b',.02,.13),clearPane=new THREE.MeshStandardMaterial({color:'#8fb8c3',metalness:.12,roughness:.16,transparent:true,opacity:.16,depthWrite:false}),metal=new THREE.MeshStandardMaterial({color:'#a9b5b4',metalness:.65,roughness:.35}),visionDark=lit('#1a2537',.025,.32),mainH=record.frontTopY-ground;
   for(const wall of b.surfaces.filter(s=>s.kind==='WallSurface')){
    const geo=surfaceGeometry(wall.rings);if(!geo)continue;const normal=new THREE.Vector3().fromBufferAttribute(geo.attributes.normal,0);geo.dispose();const ring=wall.rings[0].slice(0,-1),axis=Math.abs(normal.z)>.7?0:2,us=ring.map(p=>p[axis]),lo=Math.min(...us),hi=Math.max(...us),cut=(x0,x1,y0,y1)=>clip(clip(clip(clip(ring,axis,x0,true),axis,x1,false),1,y0,true),1,y1,false);
    trimSurface(normal,ring,'gigo-white-cornice',white,wall.sourceId,.065);
    if(normal.z<-.9){
     trimSurface(normal,cut(lo+.25,hi-.25,ground+.25,record.frontTopY-.55),'gigo-tall-curtain-glass',pane,wall.sourceId,.12);
     for(let x=lo+.3;x<hi;x+=2.7)trimSurface(normal,cut(x,x+.09,ground+.25,record.frontTopY-.5),'gigo-curtain-vertical-mullion',metal,wall.sourceId,.22);
     for(const y of[ground+4.6,ground+9.4])trimSurface(normal,cut(lo+.25,hi-.25,y,y+.14),'gigo-curtain-floor-transom',metal,wall.sourceId,.23);
    }else for(const y of[ground+4.7,ground+10.2])for(let x=lo+2;x<hi-1;x+=6.7)trimSurface(normal,cut(x-.55,x+.55,y,y+1.8),'gigo-inferred-side-service-window',pane,wall.sourceId,.12);
   }
   const ex=w*.32,ew=7.8,portalH=Math.min(10.3,mainH-4.2),prizeGeo=new THREE.SphereGeometry(.16,10,8),displayColors=['#e6b9ce','#e8d890','#84c1d8','#dfdfcd'].map(c=>lit(c,.05,.25));
   // shortcut: ガラス前面から見える什器だけ。実際の全階配置/商品が確認できたら個別照合する。
   for(const [level,xs]of [[.4,[-11.6,-8.5,-5.4,-2.3,.8,3.6]],[5.05,[-10.8,-7.6,-4.4,-1.2,2]],[9.7,[-10.4,-6.7,-3,.7]]]){
    box(g,'gigo-display-floor',ex-ew/2+w/2-.4,.28,.45,(-w/2+ex-ew/2)/2,level-.05,.36,white);
    box(g,'gigo-inferred-display-ceiling',ex-ew/2+w/2-.4,.055,.07,(-w/2+ex-ew/2)/2,level+3.25,.38,lit('#ceded5',.06,.62));
    for(const [i,x]of xs.entries()){
     box(g,'gigo-crane-cabinet',2.10,.42,.29,x,level+.3,.32,white);
     box(g,'gigo-crane-upper-rail',2.10,.15,.25,x,level+2.65,.32,white);
     for(const dx of[-1,1])box(g,'gigo-crane-upright',.07,2.3,.22,x+dx,level+1.48,.32,white);
     box(g,'gigo-crane-light-header',1.88,.065,.04,x,level+2.48,.47,displayColors[i%4]);
     box(g,'gigo-crane-control',1.96,.09,.11,x,level+.55,.49,displayColors[(i+1)%4]);
     box(g,'gigo-crane-arm',.025,.7,.04,x-.25,level+2.05,.40,metal);
     for(const dx of[-1,1]){const claw=box(g,'gigo-crane-claw',.025,.20,.04,x-.25+dx*.07,level+1.65,.40,metal);claw.rotation.z=dx*.4;}
     for(let j=0;j<4;j++){const prize=new THREE.Mesh(prizeGeo,displayColors[(i+j)%4]);prize.name='gigo-display-prize';prize.scale.set(1,.85,.5);prize.position.set(x-.57+j*.38,level+.85+(j%2)*.12,.42);g.add(prize);}
    }
   }
   for(let x=-w/2+.28;x+2.6<ex-ew/2;x+=2.7)box(g,'gigo-curtain-clear-pane',2.60,mainH-.85,.025,x+1.30,(mainH+.1)/2,.66,clearPane);
   g.userData.storefrontDisplayScope='facade-visible-only';
   for(const x of[ex-ew/2+.42,ex+ew/2-.42])box(g,'gigo-blue-portal-pier',.84,portalH,.65,x,portalH/2+.12,.44,blue);
   box(g,'gigo-blue-portal-soffit',ew,.6,.92,ex,portalH+.05,.50,blue);
   box(g,'gigo-entry-recess',ew-1.75,portalH-.4,.035,ex,portalH/2+.1,.27,pane);
   box(g,'gigo-entrance-glazing',ew-1.75,portalH-.4,.05,ex,portalH/2+.1,.65,clearPane);
   box(g,'gigo-entrance-crossbeam',ew-1.4,.48,.24,ex,3.95,.63,white);
   box(g,'gigo-entrance-blue-canopy',ew-1.75,.20,1.0,ex,3.76,.72,blue);
   for(const x of[ex-ew*.29,ex,ex+ew*.29])box(g,'gigo-door-stile',.075,3.55,.14,x,1.94,.54,metal);
   for(const x of[ex-.20,ex+.20])box(g,'gigo-door-pull',.035,.7,.05,x,1.72,.64,metal);
   for(const y of[5.3,8.3])box(g,'gigo-portal-glass-transom',ew-1.7,.09,.12,ex,y,.47,metal);
   for(const [i,c]of['#d42a7b','#e54424','#dfc72f','#21ac79','#535cba'].entries()){
    const stripe=box(g,'gigo-portal-spectrum',.095,5.6,.04,ex-ew/2+.15+i*.12,3.4,.79,lit(c,.025,.4));stripe.rotation.z=-.065;
   }
   const adBottom=portalH+.7,adTop=Math.min(mainH-.7,portalH+4.0),adH=adTop-adBottom;
   box(g,'gigo-vision-case',ew,adH+.3,.34,ex,(adBottom+adTop)/2,.27,metal);
    box(g,'gigo-vision-inferred-field',ew-.25,adH,.04,ex,(adBottom+adTop)/2,.47,visionDark);
    displayHousing(g,'gigo',[ex,(adBottom+adTop)/2,.49,ew-.06,adH+.16],metal,'#6cceff',1.9);
   const adY=(adBottom+adTop)/2,adPink=lit('#c92a89',.12,.65),adBlue=lit('#027ea5',.12,.65),adWhite=lit('#cbdedc',.06,.5);
   for(let i=0;i<8;i++){const bar=box(g,'gigo-inferred-vision-light-bar',.14,adH*.85,.02,ex-ew*.42+i*ew*.12,adY,.51,i%2?adBlue:adPink);bar.rotation.z=.18;}
   for(const x of[ex-3.1,ex-1.0])box(g,'gigo-vision-crane-outline',.055,2.35,.02,x,adY,.55,adWhite);
   for(const y of[adY-1.15,adY+1.15])box(g,'gigo-vision-crane-outline',2.15,.055,.02,ex-2.05,y,.55,adWhite);
   box(g,'gigo-vision-claw-arm',.045,.9,.03,ex-2.05,adY+.7,.57,adWhite);
   for(const dx of[-1,1]){const claw=box(g,'gigo-vision-claw',.06,.36,.03,ex-2.05+dx*.12,adY+.16,.57,adWhite);claw.rotation.z=dx*.55;}
   for(let i=0;i<4;i++){const prize=new THREE.Mesh(prizeGeo,displayColors[i]);prize.name='gigo-vision-prize';prize.position.set(ex-2.7+i*.44,adY-.65+(i%2)*.25,.58);prize.scale.set(1.65,1.5,.18);g.add(prize);}
   label(g,'g100-gigo-name','GiGO',[ex,4.05,.82],{size:.87,width:4.5,color:'#5dcdf4'});
   label(g,'g100-gigo-vision','あそびの時間',[ex+.95,adY+.32,.62],{size:.60,width:4.2,color:'#f2f1d9',ko:'즐거운 놀이 시간',fictional:true});
   label(g,'g100-gigo-vision-brand','GiGO',[ex+.95,adY-.55,.62],{size:.65,width:3.8,color:'#72d0e9',fictional:true});
   
   g.userData.inferredAdContent=true;g.userData.currentAppearanceVerified=false;g.userData.provenance=[{url:record.source,reportedStoreys:3,address:record.address,photo:record.photo,photoSha256:'44670bd4e2e1553fbc38f5eb0b9e82e512153f9a9d12c51b7832ce9f13f2026e',referenceOnly:true,photoDateVerified:false,interpretation:'공식 사진01은 실제 큰 파란 입구/유리 전면. 사진02/03은 실내라 외관 확보 수에 넣지 않음. 대형 비전 내용·치수·측후면은 추정이며 건물 내부는 제작하지 않음.'},{url:'https://genda.jp/2024/08/22/gigo-osaka-dotonbori-honten/',releaseDate:'2024-08-22',photo:'assets/references/glico-100m/gigo-dotonbori-press-front.jpg',referenceOnly:true,interpretation:'공식 개장 발표의 주소/1~3층과 전면. 2013 PARCO FOREVER21 입주와 시점을 혼합하지 않음. 같은주소 약국의 현행 임대 구획은 미확인으로 상호를 배치하지 않음.'}];
   fronts.push({id:record.id,buildingId:b.gmlId,height:roof,ground,source:record.source,reportedStoreys:3,fullEnvelope:true,currentAppearanceVerified:false,qualityReview:'pending'});
  }else if(record.id==='fruits-tower'){
   const white=new THREE.MeshStandardMaterial({color:'#c9ceca',roughness:.62}),darkGlass=lit('#263d3f',.008,.12),orange=lit('#b95c20',.02,.45),red=lit('#a8242f',.025,.45),silver=new THREE.MeshStandardMaterial({color:'#aab0ab',metalness:.62,roughness:.35}),mainTop=roof-7.4,step=mainTop/10;
   for(const wall of b.surfaces.filter(s=>s.kind==='WallSurface')){
    const geo=surfaceGeometry(wall.rings);if(!geo)continue;const normal=new THREE.Vector3().fromBufferAttribute(geo.attributes.normal,0);geo.dispose();const ring=wall.rings[0].slice(0,-1),axis=Math.abs(normal.z)>.7?0:2,us=ring.map(p=>p[axis]),lo=Math.min(...us),hi=Math.max(...us),cut=(x0,x1,y0,y1)=>clip(clip(clip(clip(ring,axis,x0,true),axis,x1,false),1,y0,true),1,y1,false);
    trimSurface(normal,ring,'fruits-white-spandrel',white,wall.sourceId,.065);
    const street=normal.x>.2||normal.z>.5;
    for(let level=0;level<10;level++){
     const y0=ground+level*step+.42,y1=ground+(level+1)*step-1.02;
     if(street){
      trimSurface(normal,cut(lo+.1,hi-.1,y0,y1),'fruits-continuous-glass',darkGlass,wall.sourceId,.12);
      const divisions=Math.max(2,Math.round((hi-lo)/1.75));for(let k=1;k<divisions;k++){const x=lo+(hi-lo)*k/divisions;trimSurface(normal,cut(x-.028,x+.028,y0,y1),'fruits-window-divider',silver,wall.sourceId,.16);}
     }else if(level>0)for(let x=lo+1.2;x<hi-.5;x+=3.8)trimSurface(normal,cut(x-.32,x+.32,y0+.25,y1-.15),'fruits-inferred-service-window',darkGlass,wall.sourceId,.12);
    }
   }
   box(g,'fruits-yoshinoya-fascia',w-.1,.62,.23,0,2.76,.25,orange);
   label(g,'g100-fruits-yoshinoya','吉野家',[0,2.76,.42],{size:.45,width:w*.72,color:'#f0ead4'});
   box(g,'fruits-ground-entry-glass',w*.8,2.13,.055,0,1.2,.19,darkGlass);
   for(let i=-2;i<=2;i++)box(g,'fruits-ground-door-frame',.065,2.25,.12,i*w*.18,1.2,.26,silver);
   const adBottom=mainTop+1.9,adTop=roof-.35,adH=adTop-adBottom;
   for(const x of[-w*.42,0,w*.42]){box(g,'fruits-billboard-support',.12,7.0,.14,x,mainTop+3.5,-.18,silver);for(let y=mainTop+.45;y<roof-.5;y+=1.8){const brace=box(g,'fruits-billboard-diagonal',.08,2.0,.08,x,y,-.1,silver);brace.rotation.z=x===0?.4:-.4;}}
   box(g,'fruits-roof-bvd-case',w*.94,adH,.30,0,(adBottom+adTop)/2,.17,red);
   for(const x of[-w*.46,w*.46])box(g,'fruits-bvd-border',.065,adH-.15,.06,x,(adBottom+adTop)/2,.36,silver);
   label(g,'g100-fruits-bvd','B.V.D.',[0,(adBottom+adTop)/2+.3,.38],{size:1.05,width:w*.83,color:'#f0e8db'});
   box(g,'fruits-roof-fujibo-band',w*.94,.67,.31,0,adBottom+.25,.18,white);
   label(g,'g100-fruits-fujibo','FUJIBO',[0,adBottom+.26,.39],{size:.36,width:w*.72,color:'#423d3b'});
   label(g,'g100-fruits-name','フルーツタワー',[0,3.55,.23],{size:.28,width:w*.8,color:'#555654'});
   g.userData.currentAppearanceVerified=false;g.userData.provenance=[{url:record.source,photo:record.photo,photoSha256:'150fada96aee4b50ac26cc7366fb5bfac9bdd214774e6dea8f6e9b6f8be958ea',referenceOnly:true,reportedStoreys:10,photoDateVerified:false,interpretation:'주소·원본 OSM 건물명 및10층 자료와 사진을 대조. 백색 수평띠/어두운 연속유리·吉野家·옥상BVD 참고, 곡면/층높이/광고치수/측후면과 현행임대는 추정·미확인.'}];
   fronts.push({id:record.id,buildingId:b.gmlId,height:roof,ground,source:record.source,reportedStoreys:10,fullEnvelope:true,currentAppearanceVerified:false,qualityReview:'pending'});
  }else if(record.id==='mcdonalds-minami'){
   const metal=new THREE.MeshStandardMaterial({color:'#a7b1ad',metalness:.5,roughness:.48}),red=lit('#8b1c29',.02,.2),timber=new THREE.MeshStandardMaterial({color:'#765130',roughness:.82}),recess=new THREE.MeshStandardMaterial({color:'#273733',roughness:.6}),pane=lit('#68776c',.015,.18),cream=lit('#d3c7aa',.02,.3);
   for(const wall of b.surfaces.filter(s=>s.kind==='WallSurface')){
    const geo=surfaceGeometry(wall.rings);if(!geo)continue;const normal=new THREE.Vector3().fromBufferAttribute(geo.attributes.normal,0);geo.dispose();
    // 사진 바깥의 측후면은 검증된 점포 정면과 구분한 서비스 입면 추정이야.
    if(normal.x>.9)continue;const ring=wall.rings[0].slice(0,-1),axis=Math.abs(normal.z)>.7?0:2,us=ring.map(p=>p[axis]),lo=Math.min(...us),hi=Math.max(...us),cut=(x0,x1,y0,y1)=>clip(clip(clip(clip(ring,axis,x0,true),axis,x1,false),1,y0,true),1,y1,false);
    trimSurface(normal,ring,'mcd-inferred-side-render',stone,wall.sourceId,.055);
    for(let x=Math.ceil(lo/4.5)*4.5;x<hi;x+=4.5)for(let y=ground+4.6;y<b.baseY+b.height.meters-1.3;y+=3.25)trimSurface(normal,cut(x-.36,x+.36,y,y+1.25),'mcd-inferred-service-window',pane,wall.sourceId,.10);
   }
   box(g,'mcd-ribbed-metal-podium',w,3.7,.10,0,1.9,.08,metal);
   for(let x=-w/2+.17;x<w/2;x+=.36)box(g,'mcd-podium-vertical-rib',.035,3.6,.065,x,1.9,.15,metal);
   box(g,'mcd-entrance-reveal',w*.50,2.85,.10,-w*.21,1.48,.15,recess);
   box(g,'mcd-entrance-glass',w*.47,2.73,.035,-w*.21,1.48,.22,pane);
   for(const x of[-w*.44,-w*.22,0]){box(g,'mcd-door-frame',.055,2.8,.08,x,1.48,.27,metal);box(g,'mcd-door-pull',.025,.5,.04,x+.1,1.33,.32,metal);}
   for(let y=.25;y<2.85;y+=.28)box(g,'mcd-timber-horizontal-board',w*.47,.24,.11,w*.25,y,.22,timber);
   box(g,'mcd-name-red-support',w,.16,.36,0,3.34,.20,red);
   label(g,'g100-mcd-name',"McDonald's",[-w*.02,3.77,.42],{size:.62,width:w*.92,color:'#f4f1dc'});
   label(g,'g100-mcd-golden-m','M',[w*.25,2.64,.35],{size:.75,width:1.0,color:'#ffda25'});
   const windowY=5.68,windowH=2.65;
   box(g,'mcd-second-floor-glazing',w-.28,windowH,.05,0,windowY,.12,pane);
   for(const x of[-w/2+.07,w/2-.07])box(g,'mcd-red-window-reveal',.14,windowH+.3,.3,x,windowY,.18,red);
   for(const y of[windowY-windowH/2-.08,windowY+windowH/2+.08])box(g,'mcd-red-window-reveal',w,.15,.3,0,y,.18,red);
   for(let i=-2;i<=2;i++)box(g,'mcd-second-floor-window-frame',.07,windowH,.12,i*w/5,windowY,.23,metal);
   box(g,'mcd-second-floor-transom',w-.28,.07,.12,0,windowY+.22,.23,metal);
   for(let i=-2;i<=2;i++)box(g,'mcd-window-pendant',.14,.16,.10,i*w/6,windowY+.67,.18,cream);
   const thirdBottom=windowY+windowH/2+.25,thirdTop=roof-.20,thirdH=thirdTop-thirdBottom;
   if(thirdH>.6){
    box(g,'mcd-inferred-third-floor-wall',w,thirdH,.10,0,(thirdBottom+thirdTop)/2,.08,metal);
    for(const x of[-w*.26,w*.26]){box(g,'mcd-inferred-third-floor-window',w*.37,Math.min(1.8,thirdH-.2),.05,x,(thirdBottom+thirdTop)/2,.15,pane);box(g,'mcd-third-floor-mullion',.06,Math.min(1.8,thirdH-.2),.10,x,(thirdBottom+thirdTop)/2,.20,metal);}
   }
   g.userData.currentAppearanceVerified=false;g.userData.provenance=[{url:record.source,operatorApi:'https://map.mcdonalds.co.jp/api/poi',operatorCoordinate:{lat:34.66972539631126,lon:135.50126851447683},interpretation:'공식27569 좌표[-2.883,-73.042] 바깥의 동면. 원본 OSM 후보인 북측건물은 채택하지 않음.'},{url:'https://www.shinsaibashi.or.jp/stores/show/188/ja',photo:record.photo,referenceOnly:true,photoDateVerified:false,interpretation:'주소/AREA8 WEST·사진의 세로 금속 마감·수평 목재 외장·적색 2층 창틀. 3층/측후면과 치수는 추정.'}];
   fronts.push({id:record.id,buildingId:b.gmlId,height:roof,ground,source:record.source,fullEnvelope:true,currentAppearanceVerified:false,qualityReview:'pending'});
  }else if(record.id==='tsuruha-dotonbori'){
   const red=lit('#b61d30',.025,.38),pane=lit('#496b7a',.005,.045),silver=new THREE.MeshStandardMaterial({color:'#a7b6b8',metalness:.58,roughness:.38}),spandrel=new THREE.MeshStandardMaterial({color:'#a5b1af',metalness:.25,roughness:.6}),service=new THREE.MeshStandardMaterial({color:'#aaa79b',roughness:.85}),birdWhite=new THREE.MeshStandardMaterial({color:'#b9b4a1',roughness:.64}),birdDark=new THREE.MeshStandardMaterial({color:'#3b3d3a',roughness:.7});
   const signBottom=3.65,signTop=11.2;
   for(const wall of b.surfaces.filter(s=>s.kind==='WallSurface')){
    const geo=surfaceGeometry(wall.rings);if(!geo)continue;const normal=new THREE.Vector3().fromBufferAttribute(geo.attributes.normal,0);geo.dispose();
    const front=normal.z<-.94,ring=wall.rings[0].slice(0,-1),axis=Math.abs(normal.z)>.7?0:2,us=ring.map(p=>p[axis]),lo=Math.min(...us),hi=Math.max(...us),cut=(x0,x1,y0,y1)=>clip(clip(clip(clip(ring,axis,x0,true),axis,x1,false),1,y0,true),1,y1,false),trim=(part,name,m,d=.12)=>trimSurface(normal,part,name,m,wall.sourceId,d);
    // 1층은 이미 대조한 약국/사진 패널이 맡고, 사진이 없는 측후면은 별도 추정으로 남겨.
    if(front){
     trim(clip(ring,1,ground+signTop,true),'tsuruha-upper-curtain-glass',pane,.09);
     for(let x=Math.ceil(lo/1.35)*1.35;x<hi;x+=1.35)trim(cut(x,x+.075,ground+signTop,b.baseY+b.height.meters),'tsuruha-upper-curtain-mullion',silver,.18);
     for(let level=0;ground+signTop+level*3.35<b.baseY+b.height.meters;level++){
      const y=ground+signTop+level*3.35;
      trim(cut(lo,hi,y,y+.55),'tsuruha-curtain-spandrel',spandrel,.11);
      trim(cut(lo,hi,y+.56,y+.63),'tsuruha-curtain-transom',silver,.18);
     }
    }else{
     trim(ring,'tsuruha-inferred-service-wall',service,.055);
     for(let x=Math.ceil(lo/3.7)*3.7;x<hi;x+=3.7)for(let y=ground+5.5;y<b.baseY+b.height.meters-1.5;y+=3.35){
      trim(cut(x-.3,x+.3,y,y+1.25),'tsuruha-inferred-service-window',pane,.10);
      trim(cut(x-.35,x+.35,y-.06,y+.02),'tsuruha-service-sill',silver,.16);
     }
    }
   }
   const signW=w*.97,signH=signTop-signBottom,signY=(signTop+signBottom)/2;
   box(g,'tsuruha-red-upper-sign',signW,signH,.22,0,signY,.23,red);
   for(const x of[-signW/2,signW/2])box(g,'tsuruha-sign-return',.08,signH,.36,x,signY,.16,silver);
   label(g,'g100-tsuruha-upper','ツルハ',[-signW*.20,signY+1.4,.48],{size:1.65,width:signW*.56,color:'#f5f1dd'});
   label(g,'g100-tsuruha-lower','ドラッグ',[-signW*.17,signY-.65,.48],{size:1.3,width:signW*.62,color:'#f5f1dd'});
   label(g,'g100-tsuruha-pharmacy','鶴羽薬粧店',[-signW*.12,signBottom+.6,.48],{size:.5,width:signW*.63,color:'#f5f1dd'});
   const bird=new THREE.Group();bird.name='tsuruha-crane-sculpture';bird.position.set(signW*.21,signY+1.0,.65);bird.scale.setScalar(Math.min(1.15,signW/9));g.add(bird);
   const ellipsoid=(name,x,y,z,sx,sy,sz,m)=>{const mesh=new THREE.Mesh(new THREE.SphereGeometry(1,20,12),m);mesh.name=name;mesh.position.set(x,y,z);mesh.scale.set(sx,sy,sz);bird.add(mesh);return mesh;};
   const body=ellipsoid('tsuruha-crane-body',0,0,.15,.42,1.0,.35,birdWhite);body.rotation.z=.7;
   const neckPath=new THREE.CatmullRomCurve3([new THREE.Vector3(-.3,.4,.12),new THREE.Vector3(-.8,.9,.16),new THREE.Vector3(-1.35,1.1,.08),new THREE.Vector3(-1.8,1.5,0)]),neck=new THREE.Mesh(new THREE.TubeGeometry(neckPath,24,.10,10,false),birdWhite);neck.name='tsuruha-crane-neck';bird.add(neck);
   ellipsoid('tsuruha-crane-head',-1.85,1.53,0,.2,.13,.14,birdWhite);
   const beak=new THREE.Mesh(new THREE.ConeGeometry(.065,.65,10),birdDark);beak.name='tsuruha-crane-beak';beak.rotation.z=Math.PI/2+.22;beak.position.set(-2.25,1.61,0);bird.add(beak);
   for(const side of[-1,1]){
    const outline=side===1?[[0,.15],[.7,.65],[1.4,1.5],[1.55,2.5],[1.25,2.25],[.9,1.95],[.5,1.55],[.18,.8]]:[[0,.1],[-.8,.5],[-1.5,1.0],[-2.1,1.7],[-1.5,.65],[-.8,-.05]],shape=new THREE.Shape();outline.forEach(([x,y],i)=>i?shape.lineTo(x,y):shape.moveTo(x,y));shape.closePath();
    const wing=new THREE.Mesh(new THREE.ExtrudeGeometry(shape,{depth:.10,bevelEnabled:true,bevelSegments:2,steps:1,bevelSize:.09,bevelThickness:.09}),birdDark);wing.name=side===1?'tsuruha-crane-right-wing':'tsuruha-crane-left-wing';wing.position.z=.18;bird.add(wing);
    if(side===1)for(let k=0;k<6;k++){const feather=ellipsoid('tsuruha-crane-primary-feather',.65+k*.19,1.65+k*.12,.25,.11,.65-k*.035,.10,birdDark);feather.rotation.z=-.30-k*.10;}
   }
   for(let k=0;k<4;k++){const tail=ellipsoid('tsuruha-crane-tail-feather',.28+k*.10,-.75-k*.06,.13,.11,.55,.08,birdDark);tail.rotation.z=.6;}
   for(const x of[-signW*.25,signW*.25])box(g,'tsuruha-ad-stand-off',.10,.22,.35,x,signTop-.3,.12,steel);
   g.userData.currentAppearanceVerified=false;g.userData.provenance=[{url:record.source,photo:record.photo,referenceOnly:true,photoDateVerified:false,interpretation:'공식 1150 지점 사진의 대형 적색 간판/학/상층 유리 참고. 전체 창층과 측후면/간판 높이/학 형상 치수는 추정. 기존 1층 점포/허가 사진은 보존.'}];
   fronts.push({id:record.id,buildingId:b.gmlId,height:roof,ground,source:record.source,fullEnvelope:true,currentAppearanceVerified:false,qualityReview:'pending'});
  }else if(record.id==='cross'||record.id==='cross-courtyard'){
   const white=new THREE.MeshStandardMaterial({color:'#e2e1d8',roughness:.87}),brick=new THREE.MeshStandardMaterial({color:'#995b3a',roughness:.92}),reveal=new THREE.MeshStandardMaterial({color:'#353d3d',roughness:.7}),pane=lit('#4a6468',.005,.035),occupied=lit('#b7a67d',.015,.24),aluminium=new THREE.MeshStandardMaterial({color:'#949e9a',metalness:.55,roughness:.48});
   const podiumTop=ground+6.9;
   for(const wall of b.surfaces.filter(s=>s.kind==='WallSurface')){
    const geo=surfaceGeometry(wall.rings);if(!geo)continue;const normal=new THREE.Vector3().fromBufferAttribute(geo.attributes.normal,0);geo.dispose();
    const ring=wall.rings[0].slice(0,-1),axis=Math.abs(normal.z)>.7?0:2,us=ring.map(p=>p[axis]),min=Math.min(...us),max=Math.max(...us),trim=(part,name,m,d=.10)=>trimSurface(normal,part,name,m,wall.sourceId,d);
    trim(clip(ring,1,podiumTop,true),'cross-white-wall',white,.045);
    trim(clip(ring,1,podiumTop,false),'cross-brick-podium',brick,.055);
    if(wall.rings.length!==1)continue;
    const cut=(x0,x1,y0,y1)=>clip(clip(clip(clip(ring,axis,x0,true),axis,x1,false),1,y0,true),1,y1,false);
    for(let x=Math.ceil(min/2.45)*2.45;x<max-.5;x+=2.45)for(let floor=0;floor<12;floor++){
     const y=ground+9.1+floor*3.22;if(y+1.6>Math.min(...ring.map(p=>p[1]).filter(v=>v>y)))continue;
     const patch=cut(x-.48,x+.48,y,y+1.7);if(patch.length<3)continue;
     trim(patch,'cross-window-reveal',reveal,.095);
     trim(cut(x-.36,x+.36,y+.10,y+1.6),'cross-guest-window',(floor+Math.round(x/2.45))%5===0?occupied:pane,.12);
     trim(cut(x-.51,x+.51,y-.04,y+.035),'cross-window-sill',aluminium,.17);
    }
    for(let x=Math.ceil(min/2.8)*2.8;x<max;x+=2.8){
     trim(cut(x-.95,x+.95,ground+.45,ground+3.3),'cross-podium-glazing',pane,.11);
     trim(cut(x-.98,x-.91,ground+.45,ground+3.3),'cross-podium-frame',aluminium,.16);
    }
    trim(clip(clip(ring,1,podiumTop-.15,true),1,podiumTop+.02,false),'cross-podium-cornice',aluminium,.19);
   }
   addCrossHotelMidosuji(g,{building:b,ground,box,label,lit});
   g.userData.currentAppearanceVerified=false;g.userData.provenance=[{url:record.source,photo:record.photo,referenceOnly:true,photoDateVerified:false,interpretation:'공식 정면 사진의 흰색 객실동·적갈색 기단·좁은 창과 큰 X 표지·사선 계단을 참고했다. 계단과 두 GML 부재의 치수·구획, 후면·측면은 추정이며 공식 지붕 단차/높이를 보존.'}];
   fronts.push({id:record.id,buildingId:b.gmlId,height:roof,ground,source:record.source,fullEnvelope:true,qualityReview:'pending',currentAppearanceVerified:false});
  }else if(record.id==='shochikuza'){
   const h=Math.min(20.4591-ground,20.6),radius=w*.222,spring=h*.43;
   box(g,'preserved-stone-front',w,h,.10,0,h/2,0,stone);
   box(g,'granite-podium',w,4.3,.18,0,2.15,.10,darkStone);
   const archGlass=new THREE.Shape();archGlass.moveTo(-radius,4.4);archGlass.lineTo(radius,4.4);archGlass.lineTo(radius,spring);archGlass.absarc(0,spring,radius,0,Math.PI,false);archGlass.closePath();
   const glazed=new THREE.Mesh(new THREE.ExtrudeGeometry(archGlass,{depth:.10,bevelEnabled:false,curveSegments:40}),glass);glazed.name='great-arch-glazing';glazed.position.z=.18;g.add(glazed);
   for(const thickness of[.3,.64]){const r=radius+thickness,shape=new THREE.Shape();shape.absarc(0,spring,r,0,Math.PI,false);shape.lineTo(-r+.18,spring);shape.absarc(0,spring,r-.18,Math.PI,0,true);shape.closePath();const m=new THREE.Mesh(new THREE.ExtrudeGeometry(shape,{depth:.20,bevelEnabled:false,curveSegments:48}),limestone);m.name='great-arch-stone-moulding';m.position.z=.27+thickness*.1;g.add(m);}
   for(const side of[-1,1]){
    const x=side*(radius+.48);box(g,'arch-pilaster',.58,spring-4.2,.42,x,(spring+4.2)/2,.30,limestone);box(g,'carved-capital',1.05,.43,.58,x,spring-.1,.37,limestone);box(g,'pilaster-base',.9,.35,.6,x,4.35,.38,darkStone);
    const ring=new THREE.Mesh(new THREE.TorusGeometry(.63,.12,10,32),limestone);ring.name='round-oculus-rim';ring.position.set(side*w*.34,spring+radius*.56,.25);g.add(ring);const disc=new THREE.Mesh(new THREE.CircleGeometry(.55,32),darkStone);disc.name='round-oculus';disc.position.copy(ring.position);disc.position.z-=.04;g.add(disc);
   }
    const bay=radius/4,archTop=x=>spring+Math.sqrt(Math.max(0,radius*radius-x*x))-.18;
    for(let i=-3;i<=3;i++){
     const x=i*bay,top=archTop(x);
     box(g,'arched-window-stone-mullion',.19,top-4.5,.24,x,(top+4.5)/2,.36,limestone);
    }
    const panelY=spring-.92,panelGeometry=detailGeometry(shochikuStonePanel);
    const muntin=new THREE.MeshStandardMaterial({color:'#423c32',roughness:.56});
    for(let i=0;i<8;i++){
     const x=-radius+(i+.5)*bay,panel=new THREE.Mesh(panelGeometry,stone);
     panel.name='shochikuza-arch-stone-panel';panel.position.set(x,panelY,.40);panel.scale.set(bay-.12,1.42,.24);g.add(panel);
     for(const u of [x-bay/6,x+bay/6]){
      const top=archTop(u),bottom=panelY-.71,upper=panelY+.71;
      box(g,'shochikuza-lower-window-muntin',.052,bottom-4.5,.055,u,(bottom+4.5)/2,.305,muntin);
      box(g,'shochikuza-upper-window-muntin',.052,top-upper,.055,u,(upper+top)/2,.305,muntin);
     }
    }
    for(const y of [panelY-.71,panelY+.71])box(g,'shochikuza-arch-stone-stringcourse',radius*2,.16,.25,0,y,.40,limestone);
    for(let y=5.14;y<spring+radius-.45;y+=.62){
     const half=y<spring?radius:Math.sqrt(radius*radius-(y-spring)**2);
     box(g,'shochikuza-window-horizontal-muntin',2*half-.14,.052,.06,0,y,.31,muntin);
    }
    g.userData.archPhotoReference={source:record.source,sourceSurfaceId:'poly-986e28c1-a1bd-4b94-afd8-d7be8b5a44b6',captureDate:null,dimensionsEstimated:true,currentAppearanceVerified:false};
   for(const y of[h-.25,h-.75,h-1.12])box(g,'stone-cornice',w+.08,.18,.48,0,y,.23,limestone);
   for(let x=-w/2+.4;x<w/2;x+=.67)box(g,'cornice-dentil',.27,.22,.23,x,h-1.42,.31,limestone);
   box(g,'entrance-canopy',w*.73,.24,1.38,0,4.27,.62,steel);
   for(const x of[-w*.25,w*.25])box(g,'canopy-support',.12,.6,.85,x,3.91,.38,steel);
   box(g,'recessed-door-bank',w*.39,3.7,.09,0,1.88,.25,glass);
   for(let i=-2;i<=2;i++){const x=i*w*.075;box(g,'entrance-door-stile',.07,3.7,.13,x,1.88,.33,steel);if(i>-2)box(g,'entrance-door-handle',.025,.52,.045,x-.13,1.48,.43,steel);}
   for(const side of[-1,1])for(let i=0;i<3;i++){const x=side*(w*.28+i*w*.06);box(g,'poster-frame',w*.053,1.8,.13,x,1.45,.25,steel);box(g,'poster-placeholder',w*.046,1.68,.018,x,1.45,.33,stone);}
   fronts.push({id:record.id,buildingId:b.gmlId,height:h,ground,source:record.source});
   labels.push({id:'g100-shochikuza',ko:'오사카 쇼치쿠자 · 참고 조형',ja:'大阪松竹座・参考造形',point:[f.x+f.nx*.9,ground+3.7,f.z+f.nz*.9],normal:[f.nx,0,f.nz],size:.3,fictional:false,surfaceLettering:true});
  }else if(record.id==='ebisubashi'){
   const maximum=b.baseY+b.height.meters;
     const blueGlass=lit('#132b45',.015,.09),blueMetal=new THREE.MeshStandardMaterial({color:'#214b82',metalness:.5,roughness:.36}),white=lit('#dfedeb',.02,1.28),haierBlue=lit('#0567dc',.025,1.47),adGreen=lit('#008b35',.03,1.40),adLight=lit('#b8df5d',.025,1.08);
   // 공식 벽면을 자른 띠라 상층 단차와 원본 구멍을 사각형으로 메우지 않아.
   for(const wall of b.surfaces.filter(s=>s.kind==='WallSurface'||s.kind==='RoofSurface')){
    const geo=surfaceGeometry(wall.rings);if(!geo)continue;const normal=new THREE.Vector3().fromBufferAttribute(geo.attributes.normal,0),front=normal.z>.7||normal.x>.7,p=geo.attributes.position;if(wall.kind==='RoofSurface'&&normal.y>.85){geo.dispose();continue;}
    for(let i=0;i<p.count;i++)p.setXYZ(i,p.getX(i)+normal.x*.06,p.getY(i),p.getZ(i)+normal.z*.06);
    placeGeo('official-blue-wall:'+wall.sourceId,geo,front?blueGlass:navy);
    if(!front||wall.rings.length!==1)continue;
    const axis=normal.z>.7?0:2,ring=wall.rings[0].slice(0,-1),us=ring.map(p=>p[axis]),ys=ring.map(p=>p[1]);
    for(let u=Math.ceil(Math.min(...us)/1.28)*1.28;u<Math.max(...us);u+=1.28){
     const stripe=clip(clip(ring,axis,u,true),axis,u+.72,false);if(stripe.length<3)continue;
      for(let y=Math.max(ground+7.28,Math.min(...ys));y<Math.min(maximum-8,Math.max(...ys));y+=.7){
      const band=clip(clip(stripe,1,y,true),1,Math.min(y+.7,maximum-8),false);if(band.length<3)continue;
      const curved=band.map(p=>{const d=.11+.36*Math.exp(-(((p[1]-34.8)/2.7)**2));return[p[0]+normal.x*d,p[1],p[2]+normal.z*d];});
      const face=surfaceGeometry([curved]);if(face)placeGeo('curved-blue-ribbon:'+wall.sourceId,face,blueMetal);
     }
    }
   }
   const roofTop=maximum-.08,roofBoards=[];
   for(const def of [{id:'south',word:'Haier',width:13.6,x:-22.7357,z:-15.25,nx:f.nx,nz:f.nz,material:haierBlue,color:'#ffffff'}, {id:'east',word:'AQUA',width:15.1,x:-15.6058,z:-23.032,nx:.99974,nz:-.02274,material:white,color:'#218ab5'}]){
    const panel=new THREE.Group();panel.name=def.id+'-official-roof-ad';panel.position.set(def.x+def.nx*.18,ground,def.z+def.nz*.18);panel.rotation.y=Math.atan2(def.nx,def.nz);root.add(panel);panel.updateMatrixWorld(true);
    const y=roofTop-ground-4,face=box(panel,'roof-backlit-'+def.word,def.width,8,.18,0,y,0,def.material);
    for(const x of[-def.width/2,def.width/2])box(panel,'roof-ad-side-frame',.1,8,.3,x,y,.04,steel);
     for(const dy of[-4,4])box(panel,'roof-ad-horizontal-frame',def.width,.09,.3,0,y+dy,.04,steel);
     displayHousing(panel,def.word.toLowerCase(),[0,y,.09,def.width,8],steel,'#cbe4ff',1.24);
     label(panel,'g100-roof-'+def.word,def.word,[0,y-.35,.36],{size:4.25,color:def.color,width:def.width-.5,landmarkSign:true});
     if(def.word==='AQUA')label(panel,'g100-aqua-tagline','心地よさという品質',[0,y+2.25,.36],{size:.7,color:'#537f91',ko:'편안함이라는 품질',landmarkSign:true});
    roofBoards.push({word:def.word,size:face.scale.toArray(),top:roofTop,source:record.source});
    g.attach(panel);
   }
   // 2025 사진의 광고색·상호만 참고해. 인물 사진은 복제하지 않고 제품 도형은 추정으로 구분해.
   const adX=(-22.7357-g.position.x)*Math.cos(g.rotation.y),adY=23.5-ground;
   box(g,'salonpas-ad-structural-frame',13.5,19.3,.3,adX,adY,.35,steel);
    box(g,'salonpas-lit-green-field',13.24,19,.035,adX,adY,.52,adGreen);
    displayHousing(g,'salonpas',[adX,adY,.55,13.42,19.12],steel,'#d3ffd9',1.36);
   box(g,'salonpas-light-green-product-field',5.4,18.8,.04,adX-3.82,adY,.55,adLight);
   box(g,'inferred-product-packet',4.35,6.6,.12,adX-3.7,adY-2.8,.64,white);
   for(const dy of[-2.7,-2.1,2.7])box(g,'product-packet-green-print',4.05,.3,.015,adX-3.7,adY-2.8+dy,.71,adGreen);
   for(const x of[-.4,1.9])for(const y of[-3.6,-.8]){const patch=box(g,'inferred-relief-patch',1.65,2.25,.035,adX+x,adY+y,.59,white);patch.rotation.z=-.1;}
    label(g,'g100-salonpas-brand','サロンパス',[adX,adY+5.2,.73],{size:2.1,landmarkSign:true});
   label(g,'g100-salonpas-reference','2025年写真参考・商品図形は推定',[adX,adY-7.6,.73],{size:.47,width:12.9,ko:'2025년 자료 참고 · 제품 도형은 추정입니다',fictional:true});
   for(const x of[adX-4.8,adX+4.8])for(const y of[adY-8,adY+8])box(g,'wall-ad-stand-off-anchor',.14,.3,.42,x,y,.15,steel);
    const shopGlass=new THREE.MeshStandardMaterial({color:'#cfe0da',transparent:true,opacity:.09,depthWrite:false,metalness:.24,roughness:.17});
    const shopTrim=new THREE.MeshStandardMaterial({color:'#a7afb1',metalness:.47,roughness:.43}),shopWarm=lit('#655745',.01,.12),shopLight=lit('#fff0cf',.45,1.15);
    const shopInterior=lit('#b7ab99',.05,.5),shopFloor=lit('#5f564a',.01,.10),mannequinMat=new THREE.MeshStandardMaterial({color:'#c9bda8',roughness:.56}),railSteel=new THREE.MeshStandardMaterial({color:'#8d9295',metalness:.55,roughness:.38}),apparel=[lit('#2f3743',0,.16),lit('#e9dfcb',.01,.24),lit('#7d5843',0,.14),lit('#a64f49',.01,.2)];
    const eastShop=new THREE.Group();eastShop.name='ebisubashi-east-retail';eastShop.position.set(-10.39,ground,-25.5027);eastShop.rotation.y=Math.atan2(.9999,.01382);root.add(eastShop);g.attach(eastShop);
    // 2020년 동면 사진의 두 광고틀만 참고하고, 캠페인 사진 대신 자체 의류 도안을 사용해.
    const printStock=new THREE.MeshStandardMaterial({color:'#e4ddd5',emissive:'#e4ddd5',emissiveIntensity:.08,roughness:.82});
     nightCallbacks.push(night=>{printStock.emissiveIntensity=night?.76:.08;});
    const coat=new THREE.Shape();coat.moveTo(-.19,.62);coat.lineTo(-.42,.49);coat.lineTo(-.65,-.19);coat.lineTo(-.43,-.28);coat.lineTo(-.31,.04);coat.lineTo(-.35,-.67);coat.lineTo(.35,-.67);coat.lineTo(.31,.04);coat.lineTo(.43,-.28);coat.lineTo(.65,-.19);coat.lineTo(.42,.49);coat.lineTo(.19,.62);coat.lineTo(0,.43);coat.closePath();
    const coatGeo=new THREE.ShapeGeometry(coat);
    for(const [index,x,width]of[[1,-5.18,7.90],[2,3.48,8.75]]){
     const panel=new THREE.Group();panel.name='hm-fashion-board-'+index;panel.position.set(x,9.56,.48);panel.userData.currentCampaignVerified=false;eastShop.add(panel);
     box(panel,'hm-fashion-case',width,4.42,.31,0,0,0,shopTrim);
      box(panel,'hm-fashion-print',width-.15,4.27,.035,0,0,.16,printStock);
      displayHousing(panel,'hm-fashion-'+index,[0,0,.18,width-.035,4.36],shopTrim,'#f3e2c6',.92,{printed:true});
     box(panel,'hm-fashion-color-field',width*.57,4.20,.018,-width*.208,0,.183,index===1?shopWarm:shopInterior);
     for(const [cx,cy,scale,tilt,i]of (index===1?[[-1.8,0,2.65,-.11,0]]:[[-2.65,.33,2.22,.08,2],[-.84,-.43,1.98,-.18,1]])){
      const garment=new THREE.Mesh(coatGeo,apparel[i]);garment.name='hm-fashion-illustration';garment.position.set(cx,cy,.202);garment.scale.setScalar(scale);garment.rotation.z=tilt;panel.add(garment);
     }
     label(panel,'g100-hm-fashion-'+index,'H&M',[width*.25,.10,.22],{size:.87,width:width*.38,color:'#b82235',landmarkSign:true});
    }
    // 유리 바로 뒤 진열층의 얕은 표현이라 외벽과 보행 충돌은 손대지 않아.
    const stair=new THREE.Group();stair.name='hm-escalator';stair.position.set(3.85,4.25,0);eastShop.add(stair);
    const stairRun=3.16,stairRise=1.70,stairAngle=Math.atan2(stairRise,stairRun),stairLength=Math.hypot(stairRun,stairRise);
    box(stair,'hm-escalator-underframe',stairLength,.19,.25,stairRun/2,stairRise/2-.09,.31,shopTrim).rotation.z=stairAngle;
    for(let i=0;i<=10;i++)box(stair,'hm-escalator-tread',.319,.09,.23,i*stairRun/10,i*stairRise/10,.31,shopFloor);
    for(const z of[.18,.44]){
     box(stair,'hm-escalator-balustrade',stairLength,.46,.013,stairRun/2,stairRise/2+.29,z,shopGlass).rotation.z=stairAngle;
     box(stair,'hm-escalator-rail',stairLength,.052,.038,stairRun/2,stairRise/2+.55,z,shopFloor).rotation.z=stairAngle;
    }
    const stores=[[g,w,'south'],[eastShop,20.3,'east']];
     const hmSign=new THREE.MeshStandardMaterial({color:'#dcd9d2',metalness:.18,roughness:.5});
    for(const [g,w,side]of stores){
     const bay=(w-.4)/9;
      const entrance=side==='east'?7:4;
      for(const [floor,y,h]of [[0,1.73,3.16],[1,5.58,2.84]]){
      for(let i=0;i<9;i++){
        const x=(i-4)*bay,entry=floor===0&&Math.abs(i-entrance)<=1;
       box(g,'hm-window-recess',bay-.05,h,.055,x,y,.11,shopInterior);
       box(g,'hm-window-glass',bay-.09,h-.07,.018,x,y,.53,shopGlass);
       box(g,'hm-window-mullion',.063,h,.26,x-bay/2,y,.44,shopTrim);
       box(g,'hm-shopfront-ceiling-strip',bay*.62,.064,.085,x,y+h/2-.17,.36,shopLight);
       box(g,'hm-shopfront-transom',bay,.055,.08,x,y+h/2-.32,.54,shopTrim);
       box(g,'hm-interior-lightbox',bay*.72,.10,.03,x,y+h/2-.42,.13,shopLight);
       if(entry)continue;
       // 사진 조각 대신 유리 너머에 실제 깊이의 진열창·옷걸이를 세워. 배치·상품은 추정이야.
       if(floor===0){
        box(g,'hm-shop-floor',bay*.9,.05,.46,x,y-h/2+.03,.30,shopFloor);
        box(g,'hm-window-display-base',bay*.84,.52,.26,x,y-h/2+.41,.30,shopWarm);
        for(const dx of[-bay*.24,0,bay*.24])box(g,'hm-shop-spotlight',.13,.035,.13,x+dx,y+h/2-.34,.26,shopLight);
        const dress=apparel[(i+1)%4],baseY=y-h/2+.67,side2=i%2?1:-1;
        for(const [mx,mz,scale,d]of[[x,0,1.16,dress],[x+side2*bay*.32,.24,1.04,apparel[(i+3)%4]]]){
         for(const s of[-1,1])box(g,'hm-mannequin-leg',.085*scale,.62*scale,.11,mx+s*.075*scale,baseY+.31*scale,mz+.32,mannequinMat);
         box(g,'hm-mannequin-torso',.30*scale,.58*scale,.17,mx,baseY+.95*scale,mz+.32,d);
         for(const s of[-1,1])box(g,'hm-mannequin-arm',.065*scale,.46*scale,.10,mx+s*.185*scale,baseY+.95*scale,mz+.32,d);
         const head=new THREE.Mesh(new THREE.SphereGeometry(.078*scale,12,10),mannequinMat);head.name='hm-mannequin-head';head.position.set(mx,baseY+1.32*scale,mz+.32);g.add(head);
        }
        const shelfY=y-h/2+.62;
        box(g,'hm-window-display-shelf',bay*.46,.04,.20,x+bay*.17,shelfY,.24,shopTrim);
        for(let j=0;j<3;j++)box(g,'hm-window-folded-stock',bay*.12,.07,.14,x+bay*.17,shelfY+.05+j*.075,.24,apparel[(i+j)%4]);
        const railY=y+.28;
        box(g,'hm-lower-rail',bay*.34,.03,.03,x-bay*.24,railY,.26,railSteel);
        for(let j=0;j<3;j++)box(g,'hm-lower-garment',bay*.095,.86,.045,x-bay*.30+j*bay*.06,railY-.43,.26,apparel[(i+j+1)%4]);
       }else if(side!=='east'||i<6||i>7){
        box(g,'hm-shop-floor',bay*.9,.05,.46,x,y-h/2+.03,.30,shopFloor);
        const railY=y+.5;
        box(g,'hm-upper-rail',bay*.84,.03,.03,x,railY,.33,railSteel);
        for(let j=0;j<9;j++){const gh=.92+((i*4+j)%4)*.12;box(g,'hm-upper-garment',bay*.112,gh,.075,x+(j-4)*bay*.107,railY-.02-gh/2,.33,apparel[(i+j*3)%4]);}
        box(g,'hm-upper-shelf',bay*.82,.035,.20,x,y+.92,.22,shopTrim);
        for(let j=0;j<4;j++)box(g,'hm-upper-folded',bay*.13,.10,.15,x+(j-1.5)*bay*.17,y+.995,.22,apparel[(i+j+2)%4]);
       }
      }
      box(g,'hm-window-mullion',.063,h,.26,4.5*bay,y,.44,shopTrim);
     }
     for(const y of[.12,4.05,7.22])box(g,'hm-storey-slab',w,.12,.66,0,y,.29,shopTrim);
     box(g,'hm-storefront-metal-fascia',w,.84,.18,0,3.69,.52,hmSign);
      for(const j of[-1,0,1]){const x=(j+entrance-4)*bay;box(g,'hm-entry-door-stile',.058,2.7,.13,x,1.55,.56,shopTrim);box(g,'hm-entry-door-pull',.035,.43,.06,x+.14,1.38,.64,shopTrim);}
      const boardWidth=side==='east'?2.14:Math.min(5.2,w*.45),signY=3.69,signX=side==='east'?5.75:0;
      box(g,'hm-sign-frame-'+side,boardWidth,.79,.095,signX,signY,.56,shopTrim);
      box(g,'hm-sign-panel-'+side,boardWidth-.12,.72,.035,signX,signY,.629,hmSign);
      if(side!=='east'||!hmEastSignPhoto?.visible)label(g,'g100-hm-'+side+'-reference','H&M',[signX,signY,.664],{size:.57,width:boardWidth-.28,height:.68,color:'#bd2333',landmarkSign:true,textureLettering:true});
   }
   g.userData.currentAppearanceVerified=false;g.userData.provenance=[{url:record.source,documentDate:'2013-05-23',address:record.address,referenceOnly:true,photoDateVerified:false}];g.userData.roofBoards=roofBoards;
   fronts.push({id:record.id,buildingId:b.gmlId,height:roof,ground,source:record.source,fullEnvelope:true,qualityReview:'pending',currentAppearanceVerified:false});
  }else if(record.id==='mitsuya-shinsaibashi'){
   // shortcut: 原本OSM候補の位置は公式KMLと不一致。連続立面資料で区画が確定したら再配置する。
   const fh=roof/3,brick=new THREE.MeshStandardMaterial({color:'#a06942',roughness:.89}),mortar=new THREE.MeshStandardMaterial({color:'#393c34',roughness:.93}),wood=new THREE.MeshStandardMaterial({color:'#64452f',roughness:.82}),cream=new THREE.MeshStandardMaterial({color:'#cfc5a8',roughness:.86}),red=new THREE.MeshStandardMaterial({color:'#9f292b',roughness:.8}),pane=new THREE.MeshStandardMaterial({color:'#b7c3ac',transparent:true,opacity:.16,depthWrite:false,roughness:.22}),warm=lit('#e4d2a3',.04,.42);
   for(const wall of b.surfaces.filter(s=>s.kind==='WallSurface')){
    const geo=surfaceGeometry(wall.rings);if(!geo)continue;const n=new THREE.Vector3().fromBufferAttribute(geo.attributes.normal,0);geo.dispose();const ring=wall.rings[0].slice(0,-1);trimSurface(n,ring,'mitsuya-tile-envelope',cream,wall.sourceId,.045);
    if(n.x<-.97){const lo=record.front.z-1.26,hi=record.front.z+1.26;for(let level=1;level<3;level++)trimSurface(n,clip(clip(clip(clip(ring,2,lo,true),2,hi,false),1,ground+fh*level+.35,true),1,Math.min(ground+roof-.2,ground+fh*(level+1)-.65),false),'mitsuya-upper-inferred-window',glass,wall.sourceId,.10);}
   }
   const pier=w*.145,entry=w-pier*2,top=Math.min(4.6,roof*.59);
   box(g,'mitsuya-entry-back',entry,top,.045,0,top/2,.13,wood);
   for(const side of[-1,1]){
    const x=side*(w-pier)/2;box(g,'mitsuya-brick-mortar',pier,top,.16,x,top/2,.23,mortar);
    const rows=42,cols=3,bh=top/rows;
    for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){const bw=pier/cols,cx=x-pier/2+(col+.5)*bw;box(g,'mitsuya-brick',bw-.018,bh-.018,.045,cx,(row+.5)*bh,.335,brick);}
    box(g,'mitsuya-entry-reveal',.12,top-.8,.45,side*(entry/2-.06),(top-.8)/2,.13,cream);
    box(g,'mitsuya-wall-sconce',.10,.55,.08,side*(entry/2-.23),1.8,.40,warm);
   }
   box(g,'mitsuya-renewed-lightbox-frame',entry+.1,.90,.21,0,top-.48,.36,steel);box(g,'mitsuya-renewed-lightbox',entry-.05,.75,.025,0,top-.48,.48,warm);
   label(g,'g100-mitsuya-name','ミツヤ',[0,top-.40,.51],{size:.4,width:1.42,color:'#a22a2b'});label(g,'g100-mitsuya-since','SINCE 1947',[0,top-.73,.51],{size:.11,width:1.05,color:'#8d6f53'});
   box(g,'mitsuya-door-wood-frame',entry*.62,2.25,.08,0,1.17,.20,wood);box(g,'mitsuya-door-glass',entry*.57,2.08,.025,0,1.17,.26,pane);
   for(const x of[-entry*.29,0,entry*.29])box(g,'mitsuya-door-mullion',.055,2.17,.05,x,1.17,.30,wood);for(const x of[-.12,.12])box(g,'mitsuya-door-handle',.018,.38,.04,x,1.28,.35,steel);
   box(g,'mitsuya-floral-arch',entry*.64,.66,.045,0,2.83,.22,wood);for(let i=0;i<14;i++){const flower=new THREE.Mesh(new THREE.SphereGeometry(.08,8,6),i%2?cream:red);flower.name='mitsuya-floral-blossom';flower.scale.set(1,.7,.25);flower.position.set((i%7-3)*entry*.08,2.70+Math.floor(i/7)*.22,.27);g.add(flower);}
   label(g,'g100-mitsuya-english','SHINSAIBASHI MITSUYA',[0,2.39,.31],{size:.10,width:entry*.61});
   for(const side of[-1,1]){const x=side*(entry/2-.40);box(g,'mitsuya-menu-case',.64,.27,.36,x,.17,.48,wood);box(g,'mitsuya-menu-back',.64,1.13,.04,x,.85,.30,wood);for(const edge of[-1,1])box(g,'mitsuya-menu-frame',.035,1.15,.36,x+edge*.30,.85,.48,wood);box(g,'mitsuya-menu-glass',.58,1.12,.018,x,.80,.68,pane);for(let row=0;row<3;row++){box(g,'mitsuya-menu-shelf',.60,.035,.32,x,.35+row*.36,.49,cream);for(const col of[-1,1]){const plate=new THREE.Mesh(new THREE.CylinderGeometry(.10,.10,.025,12),cream);plate.name='mitsuya-food-plate';plate.position.set(x+col*.14,.39+row*.36,.51);g.add(plate);const food=new THREE.Mesh(new THREE.SphereGeometry(.065,8,6),row%2?red:brick);food.name='mitsuya-food-sample';food.scale.y=.45;food.position.set(x+col*.14,.43+row*.36,.51);g.add(food);}}}
   for(const x of[-entry*.30,0,entry*.30]){box(g,'mitsuya-under-sign-light',.12,.035,.10,x,top-.99,.37,warm);const light=new THREE.PointLight('#eeddb8',0,3.3,2);light.name='mitsuya-entry-light';light.position.set(x,2.55,.70);light.userData.nightIntensity=1.4;g.add(light);entranceLights.push(light);}
   box(g,'mitsuya-roof-coping',w,.12,.21,0,roof-.09,.14,steel);
   g.userData.currentAppearanceVerified=false;g.userData.placementVerified=record.placementVerified;g.userData.provenance=[{url:record.source,address:record.address,photoDateVerified:false,referenceOnly:true,placementVerified:false,resolvedPlacement:'同一住所と入口順序は賃貸境界の証拠ではありません。KML/OSM対応・現在の位置と幅は未確認です。',conflictingPinSource:'assets/references/glico-100m/mitsuya-research-run29.json'}];
   
   fronts.push({id:record.id,buildingId:b.gmlId,height:roof,ground,source:record.source,fullEnvelope:true,inferredStoreys:3,qualityReview:'pending',placementVerified:false,currentAppearanceVerified:false});
  }else if(record.id==='glanta-shinsaibashi'||record.id==='mcoins-shinsaibashi'){
   const isG=record.id==='glanta-shinsaibashi',fh=roof/3,zc=record.front.z,hw=record.front.len/2-.03;
   const facing=isG?new THREE.MeshStandardMaterial({color:'#1a1b1e',roughness:.5,metalness:.3}):new THREE.MeshStandardMaterial({color:'#e9eae6',roughness:.6}),script=isG?lit('#f3efe6',.03,.9):lit('#eef1f4',.02,.6),blue=isG?lit('#5a616b',.01,.2):new THREE.MeshStandardMaterial({color:'#1d4f8f',roughness:.45}),gold=lit('#d8c489',.06,.55),warm=lit('#e7d7ae',.05,.5),green=new THREE.MeshStandardMaterial({color:'#3c6b43',roughness:.9}),pane=new THREE.MeshStandardMaterial({color:'#b9c6c2',transparent:true,opacity:.16,depthWrite:false,roughness:.2});
   const top=Math.min(3.35,roof*.46);
   const facadeInferred=new THREE.MeshStandardMaterial({color:'#c9c3b4',roughness:.86});
   for(const wall of b.surfaces.filter(s=>s.kind==='WallSurface')){const geo=surfaceGeometry(wall.rings);if(!geo)continue;const n=new THREE.Vector3().fromBufferAttribute(geo.attributes.normal,0);geo.dispose();if(isG)continue;trimSurface(n,wall.rings[0].slice(0,-1),'shinsaibashi-row-envelope-inferred',facadeInferred,wall.sourceId,.045);}
   box(g,isG?'glanta-granite-fascia':'mcoins-panels-fascia',w,top,.05,0,top/2,.055,facing);
   box(g,isG?'glanta-glass-entrance':'mcoins-glass-entrance',.78,2.15,.03,-.42,1.12,.115,pane);
   for(const x of[-.78,-.42,-.06])box(g,isG?'glanta-door-mullion':'mcoins-door-mullion',.05,2.2,.05,x,1.12,.14,isG?script:blue);
   box(g,isG?'glanta-jewelry-showcase':'mcoins-goods-showcase',.95,.6,.4,.5,.34,.24,pane);
   if(isG){
    for(let i=0;i<6;i++){const gem=new THREE.Mesh(new THREE.OctahedronGeometry(.05),i%2?gold:script);gem.name='glanta-gem-display';gem.position.set(.5+(i%3-.8)*.22,.72+(i>2?.16:0),.3);g.add(gem);}
    box(g,'glanta-sign-board',w-.14,.66,.08,0,top-.42,.12,facing);
    label(g,'g100-glanta-script','glänta',[0,top-.42,.18],{size:.3,width:1.3,color:'#f3efe6'});
    for(const x of[-(w/2-.08),w/2-.08])box(g,'glanta-vertical-light-strip',.07,top-.18,.07,x,(top-.18)/2+.06,.13,warm);
    for(const x of[-.62,.62]){const light=new THREE.PointLight('#efe3c2',0,2.6,2);light.name='glanta-entrance-light';light.position.set(x,2.4,.6);light.userData.nightIntensity=1.3;g.add(light);entranceLights.push(light);}
    box(g,'glanta-nameplate',.22,.14,.03,-.66,1.35,.15,script);
    for(const wall of b.surfaces.filter(s=>s.kind==='WallSurface')){const geo=surfaceGeometry(wall.rings);if(!geo)continue;const n=new THREE.Vector3().fromBufferAttribute(geo.attributes.normal,0);geo.dispose();if(n.x>-.97)continue;const ring=wall.rings[0].slice(0,-1);trimSurface(n,clip(clip(clip(clip(ring,2,zc-hw,true),2,zc+hw,false),1,ground+fh+.35,true),1,ground+2*fh-.5,false),'glanta-second-floor-window',glass,wall.sourceId,.10);}
    for(const x of[-.8,-.2,.4]){const pot=new THREE.Mesh(new THREE.BoxGeometry(.34,.24,.22),new THREE.MeshStandardMaterial({color:'#6d4c36',roughness:.9}));pot.name='glanta-planter-box';pot.position.set(x*.68,fh-.12,.16);g.add(pot);const plant=new THREE.Mesh(new THREE.SphereGeometry(.16,8,6),green);plant.name='glanta-window-plant';plant.scale.set(1,.8,.7);plant.position.set(x*.68,fh+.1,.16);g.add(plant);}
   }else{
    box(g,'mcoins-sign-band',w-.14,.72,.09,0,top-.42,.13,facing);box(g,'mcoins-sign-stripe',w-.14,.14,.02,0,top-.82,.185,blue);
    label(g,'g100-mcoins-name','M coin’s',[0,top-.38,.19],{size:.26,width:1.35,color:'#173f77'});
    box(g,'mcoins-display-back',.95,.9,.04,.5,1.05,.1,facing);
    for(let i=0;i<4;i++){const case_=new THREE.Mesh(new THREE.BoxGeometry(.2,.42,.1),[blue,new THREE.MeshStandardMaterial({color:'#8d4f43',roughness:.7}),new THREE.MeshStandardMaterial({color:'#2f3a4a',roughness:.65}),new THREE.MeshStandardMaterial({color:'#c8b28a',roughness:.7})][i]);case_.name='mcoins-suitcase-display';case_.position.set(.3+(i%2)*.34,.98-(i>1?.34:0),.26);g.add(case_);}
    box(g,'mcoins-tenshoku-board',.6,.5,.03,-.6,1.7,.15,blue);label(g,'g100-mcoins-floor','1F雑貨・2Fスーツケース',[-.6,1.7,.18],{size:.08,width:.56,color:'#eef1f4'});
    for(const wall of b.surfaces.filter(s=>s.kind==='WallSurface')){const geo=surfaceGeometry(wall.rings);if(!geo)continue;const n=new THREE.Vector3().fromBufferAttribute(geo.attributes.normal,0);geo.dispose();if(n.x>-.97)continue;const ring=wall.rings[0].slice(0,-1);for(let level=1;level<3;level++)trimSurface(n,clip(clip(clip(clip(ring,2,zc-hw,true),2,zc+hw,false),1,ground+fh*level+.35,true),1,ground+fh*(level+1)-.65,false),'mcoins-upper-inferred-window',glass,wall.sourceId,.10);}
   }
   box(g,isG?'glanta-shop-light':'mcoins-shop-light',w-.3,.05,.09,0,top+.04,.16,warm);
   g.userData.currentAppearanceVerified=false;g.userData.placementVerified=record.placementVerified;
   g.userData.provenance=isG?[{url:record.source,address:record.address,referenceOnly:true,photoDateVerified:false},{url:'https://www.kochentertainment.com/glanta/feature/osaka-open/',documentDate:'2023-04-15',address:record.address,referenceOnly:true}]:[{url:record.source,address:record.address,referenceOnly:true,photoDateVerified:false}];
   fronts.push({id:record.id,buildingId:b.gmlId,height:roof,ground,source:record.source,fullEnvelope:true,inferredStoreys:3,qualityReview:'pending',placementVerified:false,currentAppearanceVerified:false});
  }else if(record.id==='deka'){
   const bodyRoof=30.3171,fh=(bodyRoof-ground)/7,curtain=lit('#547f82',.01,.045),spandrel=new THREE.MeshStandardMaterial({color:'#97afae',metalness:.35,roughness:.4}),aluminium=new THREE.MeshStandardMaterial({color:'#c9d0cb',metalness:.6,roughness:.35}),warm=lit('#9d8d6b',.01,.19),green=lit('#087e38',.02,.6),lime=lit('#92bb4d',.02,.45),cream=lit('#e8dfcf',.015,.3),red=lit('#b62c35',.02,.55);
   for(const wall of b.surfaces.filter(s=>s.kind==='WallSurface')){
    const geo=surfaceGeometry(wall.rings);if(!geo)continue;const normal=new THREE.Vector3().fromBufferAttribute(geo.attributes.normal,0),p=geo.attributes.position,ring=wall.rings[0].slice(0,-1),minY=Math.min(...ring.map(p=>p[1]));
    for(let i=0;i<p.count;i++)p.setXYZ(i,p.getX(i)+normal.x*.035,p.getY(i),p.getZ(i)+normal.z*.035);
    placeGeo('deka-official-glass:'+wall.sourceId,geo,minY>=bodyRoof-.1?steel:curtain);
    if(wall.rings.length!==1||minY>=bodyRoof-.1)continue;
    const axis=Math.abs(normal.z)>.7?0:2,us=ring.map(p=>p[axis]),trim=(part,name,material,depth=.13)=>trimSurface(normal,part,name,material,wall.sourceId,depth);
    for(let u=Math.ceil(Math.min(...us)/1.15)*1.15;u<Math.max(...us);u+=1.15)trim(clip(clip(clip(ring,axis,u,true),axis,u+.075,false),1,bodyRoof,false),'deka-continuous-upright',aluminium);
    for(let level=1;level<=7;level++){
     const y=ground+level*fh;
     trim(clip(clip(ring,1,y-.62,true),1,y-.055,false),'deka-opaque-glass-spandrel',spandrel,.065);
     trim(clip(clip(ring,1,y-.045,true),1,y+.045,false),'deka-floor-transom',aluminium);
    }
    if(normal.z>.7||normal.x<-.7)for(const level of[0,1]){const y=ground+level*fh;trim(clip(clip(ring,1,y+.3,true),1,y+fh-.8,false),'deka-lit-retail-window',warm,.055);}
   }
   const west=new THREE.Group();west.name='deka-west-front';west.position.set(11.2,ground,-24.66);west.rotation.y=Math.atan2(-.99997,.00754);root.add(west);g.attach(west);
   for(const [side,sw,id]of[[g,w,'south'],[west,17.15,'west']]){
    for(const [level,text,mat,color]of[[1.25,'サンドラッグ',cream,'#b6242c'],[2.25,'SUNDRUG',red,'#ffffff']]){
      const y=level*fh,ww=sw*.78;box(side,'sundrug-reference-fascia',ww,1.65,.12,0,y,.16,mat);label(side,'g100-deka-'+id+'-'+level,text,[0,y,.32],{size:1.0,width:ww-.3,height:1.38,color,landmarkSign:true});
    }
    box(side,'deka-entry-portal-head',3.2,.2,.35,-sw*.25,3.8,.18,aluminium);
    for(const x of[-sw*.25-1.5,-sw*.25+1.5])box(side,'deka-entry-portal-post',.15,3.7,.16,x,1.9,.15,aluminium);
    box(side,'deka-recessed-entry-glass',2.8,3.5,.045,-sw*.25,1.83,.07,glass);
    for(const x of[-sw*.25-.7,-sw*.25+.7])box(side,'deka-entry-pull',.025,.6,.04,x,1.6,.18,steel);
   }
   const adY=21.1-ground,adU=-2.1;
   // 2025 원본의 약국 위 남면을 대조했고 과거 서면의 검정 광고와 분리해.
    box(g,'yamamoto-source-ad-frame',14.3,17.3,.24,adU,adY,.3,steel);box(g,'yamamoto-source-ad-green',14.05,17.05,.03,adU,adY,.44,green);
    displayHousing(g,'deka-barley',[adU,adY,.48,14.27,17.27],steel,'#e2ffbb',1.22,{printed:true});
   if(!artReady){
   const cup=new THREE.Mesh(new THREE.LatheGeometry([[1.0,-3.7],[1.0,-3.5],[1.6,3.3],[1.68,3.4],[1.62,3.5]].map(p=>new THREE.Vector2(...p)),40),cream);cup.name='inferred-green-drink-cup';cup.position.set(adU+1.1,adY-.2,.65);cup.scale.z=.1;g.add(cup);
   const juice=new THREE.Mesh(new THREE.LatheGeometry([[1.05,-3.45],[1.5,3.1],[0,3.1]].map(p=>new THREE.Vector2(...p)),40),lime);juice.name='inferred-barley-drink';juice.position.copy(cup.position);juice.position.z+=.05;juice.scale.z=.1;g.add(juice);
   }
   label(g,'g100-deka-yamamoto','山本漢方製薬',[adU,adY-6.2,.92],{size:1.15,width:13.3});
   label(g,'g100-deka-barley','大麦若葉',[adU,adY+7.2,.92],{size:1.15,width:13.3});
   
    box(west,'deka-reference-ad-case',13.5,17.3,.24,0,adY,.3,steel);box(west,'deka-inferred-spa-ad',13.3,17.1,.03,0,adY,.44,navy);box(west,'deka-reference-ad-footer',13.3,3.4,.035,0,adY-6.7,.48,steel);
    displayHousing(west,'deka-spa',[0,adY,.48,13.48,17.28],steel,'#b4d7f4',1.08,{printed:true});
   if(!artReady){const bottle=new THREE.Mesh(new THREE.LatheGeometry([[0,-4],[1.5,-4],[1.6,-3.8],[1.6,2.6],[.75,3.2],[.75,4],[0,4]].map(p=>new THREE.Vector2(...p)),40),aluminium);bottle.name='inferred-beauty-product';bottle.position.set(-1.4,adY+.3,.65);bottle.scale.z=.1;west.add(bottle);}
   if(artReady)for(const [side,key,ww,hh,x]of[[g,'barley',14.05,17.05,adU],[west,'spa',13.3,17.1,0]]){
    const m=new THREE.MeshStandardMaterial({map:adTextures[key],emissiveMap:adTextures[key],color:'#ffffff',emissive:'#ffffff',emissiveIntensity:.015,roughness:.82});billboardLights.push({m,day:.015,night:.45});
    const plane=new THREE.Mesh(new THREE.PlaneGeometry(ww,hh),m);plane.name='g100-generated-ad:'+key;plane.position.set(x,adY,.48);plane.userData={generated:true,inferred:true,currentAppearanceVerified:false};side.add(plane);
   }
   label(west,'g100-deka-beauty','SPA・RELAXATION',[0,adY+5.8,.9],{size:.95,width:12.6,ko:'스파 · 휴식',fictional:true});
   for(const side of[g,west])for(const x of[-5,5])for(const y of[adY-7.4,adY+7.4])box(side,'deka-ad-stand-off-anchor',.14,.24,.3,x,y,.15,steel);
   g.userData.reportedStoreys=7;g.userData.currentAppearanceVerified=false;g.userData.provenance=[{url:record.source,reportedStoreys:7,address:record.address,photoDateVerified:false,referenceOnly:true},{url:'https://sundrug-online.com/blogs/search-store/5062',facts:'サンドラッグ道頓堀店・宗右衛門町7-2。正面の文字/区画は物件写真参考、現行の全階入居は未確認。',referenceOnly:true},{url:'https://toshoken.com/news/32876',photoExifDateTime:'2025:09:02 20:14:59',independentlyDated:false,referenceOnly:true,interpretation:'南面の薬局・白い縦枠・上部広告を原本拡大で照合。山本漢方広告は2025写真、SUNDRUGの低層帯は物件写真参考。異なる資料時点の再構成で、商品形状・階配置は推定、現行広告の保証ではない。'}];
   fronts.push({id:record.id,buildingId:b.gmlId,height:roof,ground,source:record.source,fullEnvelope:true,reportedStoreys:7,qualityReview:'pending',currentAppearanceVerified:false});
     { // Hipe 시계 조형물 — 실사대조 2026-11-10 확인된 옥상 시그니처(빨강 원판+파랑 추)를 자료 기반 추가
    const clock=new THREE.Group();clock.name='deka-hipe-clock';clock.rotation.set(0,-.06,0);clock.scale.setScalar(.42);clock.position.set(adU+8.4,bodyRoof-ground+1.62,.9);g.add(clock);
    const plate=new THREE.Mesh(new THREE.BoxGeometry(4.6,4.6,.5),new THREE.MeshStandardMaterial({color:'#d92b1b',emissive:'#d92b1b',emissiveIntensity:.55,roughness:.42}));plate.name='deka-hipe-clock-rim';clock.add(plate);
    const face=new THREE.Mesh(new THREE.CylinderGeometry(1.75,1.75,.16,36),new THREE.MeshStandardMaterial({color:'#f4f2ec',emissive:'#f4f2ec',emissiveIntensity:.6,roughness:.5}));face.rotation.x=Math.PI/2;face.position.z=.2;face.name='deka-hipe-clock-face';clock.add(face);
    for(const [len,ang,wd]of[[1.0,0,.16],[1.45,Math.PI*1.66,.12]]){const hand=new THREE.Mesh(new THREE.BoxGeometry(wd,len,.09),new THREE.MeshStandardMaterial({color:'#1c2026',roughness:.6}));hand.name='deka-hipe-clock-hand';hand.geometry.translate(0,len/2,0);hand.position.set(0,-.1,.32);hand.rotation.z=ang;clock.add(hand);}
    const bar=new THREE.Mesh(new THREE.BoxGeometry(4.4,.32,.36),new THREE.MeshStandardMaterial({color:'#1e6fd0',emissive:'#1e6fd0',emissiveIntensity:.5,roughness:.45}));bar.position.set(2.4,1.6,.05);bar.name='deka-hipe-clock-counterweight';clock.add(bar);
    const vert=new THREE.Mesh(new THREE.BoxGeometry(.3,2.3,.34),new THREE.MeshStandardMaterial({color:'#1e6fd0',emissive:'#1e6fd0',emissiveIntensity:.5,roughness:.45}));vert.position.set(4.4,.6,.05);vert.name='deka-hipe-clock-counterweight-drop';clock.add(vert);
    const legs=new THREE.Mesh(new THREE.BoxGeometry(3.4,.34,.42),new THREE.MeshStandardMaterial({color:'#98a3ab',metalness:.55,roughness:.4}));legs.position.set(.6,-2.55,0);legs.name='deka-hipe-clock-legs';clock.add(legs);
    for(const x of[-1,-.2,.6,1.4])for(const y of[-3.4,-4.3]){const rung=new THREE.Mesh(new THREE.BoxGeometry(.34,.08,.5),new THREE.MeshStandardMaterial({color:'#98a3ab',metalness:.55,roughness:.4}));rung.position.set(x,y,0);rung.name='deka-hipe-clock-rung';clock.add(rung);}
   }

}else if(record.id==='gate'){
   const roofYs=b.surfaces.filter(s=>s.kind==='RoofSurface').flatMap(s=>s.rings[0].map(p=>p[1])),bodyTop=Math.max(...roofYs.filter(y=>y<b.baseY+b.height.meters-5)),fh=(bodyTop-ground)/8;
   const wire=new THREE.MeshStandardMaterial({color:'#54635b',metalness:.35,roughness:.72}),cage=new THREE.MeshStandardMaterial({color:'#7b8781',metalness:.65,roughness:.41}),curtain=lit('#55675f',.015,.06),edgeMetal=new THREE.MeshStandardMaterial({color:'#a6b1a9',metalness:.72,roughness:.34}),navyFascia=lit('#172879',.06,.45),yellow=lit('#f1ce38',.1,.7),shopGlass=lit('#b5c8c1',.03,.28),neon=lit('#d1dad5',.1,1.1);
   for(const wall of b.surfaces.filter(s=>s.kind==='WallSurface')){
    const ring=wall.rings[0],normal=new THREE.Vector3().subVectors(new THREE.Vector3(...ring[1]),new THREE.Vector3(...ring[0])).cross(new THREE.Vector3().subVectors(new THREE.Vector3(...ring[2]),new THREE.Vector3(...ring[0]))).normalize();
    if(Math.abs(normal.y)>.1)continue;
    const geo=surfaceGeometry(wall.rings.map(r=>r.map(p=>[p[0]+normal.x*.045,p[1],p[2]+normal.z*.045])));if(!geo)continue;placeGeo('gate-official-screen:'+wall.sourceId,geo,curtain);
    if(wall.rings.length!==1)continue;
    const axis=Math.abs(normal.z)>.7?0:2,us=ring.map(p=>p[axis]),lo=Math.min(...us),hi=Math.max(...us),trim=(part,name,m,d)=>trimSurface(normal,clip(part,1,ground+4,true),name,m,wall.sourceId,d);
    if(normal.x>.85){
     const lower=clip(clip(ring,1,ground+.20,true),1,ground+3.35,false);
     trimSurface(normal,lower,'gate-inferred-east-ground-glazing',lit('#263b42',.01,.12),wall.sourceId,.13);
     for(let u=lo+.12;u<hi;u+=3.35)trimSurface(normal,clip(clip(lower,axis,u,true),axis,u+.12,false),'gate-inferred-east-ground-pier',edgeMetal,wall.sourceId,.25);
     for(const y of[ground+.35,ground+3.30])trimSurface(normal,clip(clip(ring,1,y,true),1,y+.10,false),'gate-inferred-east-ground-rail',edgeMetal,wall.sourceId,.24);
     if(lower.length>=3&&!g.userData.eastDisplayInferred){
      const center=new THREE.Vector3(lower.reduce((s,p)=>s+p[0],0)/lower.length,ground,(lo+hi)/2).addScaledVector(normal,.14),display=new THREE.Group(),span=hi-lo;
      display.name='gate-inferred-east-window-display';display.position.copy(center.applyMatrix4(inverse));display.rotation.y=Math.atan2(normal.x,normal.z)-g.rotation.y;g.add(display);
      const oak=new THREE.MeshStandardMaterial({color:'#76654f',roughness:.82}),clear=new THREE.MeshStandardMaterial({color:'#9cb9b5',roughness:.19,metalness:.1,transparent:true,opacity:.13,depthWrite:false}),fabric=['#a39476','#516c73','#654e58','#d4c8ad'].map(c=>lit(c,.01,.16));
      const rack=span*.28;
      box(display,'gate-inferred-east-display-podium',5.2,.25,.35,rack,.25,.17,oak);
      for(const x of[rack-2.1,rack+2.1])box(display,'gate-inferred-east-garment-rack',.035,2.15,.035,x,1.43,.15,edgeMetal);
      box(display,'gate-inferred-east-garment-rack',4.25,.035,.035,rack,2.49,.15,edgeMetal);
      const shape=new THREE.Shape(),outline=[[-.20,.5],[-.42,.35],[-.62,.1],[-.40,-.03],[-.25,.20],[-.25,-.55],[.25,-.55],[.25,.20],[.40,-.03],[.62,.10],[.42,.35],[.20,.50],[.12,.37],[-.12,.37]];
      outline.forEach(([x,y],i)=>i?shape.lineTo(x,y):shape.moveTo(x,y));shape.closePath();
      const shirt=new THREE.ExtrudeGeometry(shape,{depth:.045,bevelEnabled:true,bevelThickness:.012,bevelSize:.012,bevelSegments:2,steps:1});
      for(let i=0;i<4;i++){
       const x=rack-1.65+i*1.1,mesh=new THREE.Mesh(shirt,fabric[i]);mesh.name='gate-inferred-east-garment';mesh.position.set(x,1.83,.21);mesh.rotation.y=i%2?.12:-.1;display.add(mesh);
       box(display,'gate-inferred-east-hanger-stem',.018,.22,.018,x,2.39,.20,edgeMetal);
      }
      const table=-span*.25;
      box(display,'gate-inferred-east-display-table',4.8,.16,.35,table,.81,.17,oak);
      for(const x of[table-1.8,table+1.8])box(display,'gate-inferred-east-display-table-leg',.10,.67,.27,x,.40,.15,oak);
      for(let pile=0;pile<3;pile++)for(let level=0;level<3-pile;level++)box(display,'gate-inferred-east-folded-fabric',.80,.11,.22,table-1.35+pile*1.30,.95+level*.12,.20,fabric[(pile+level)%4]);
      for(const x of[-.72,.72])box(display,'gate-inferred-east-entry-stile',.065,2.55,.09,x,1.47,.27,edgeMetal);
      box(display,'gate-inferred-east-entry-transom',1.5,.12,.12,0,2.8,.27,edgeMetal);
      box(display,'gate-inferred-east-entry-pull',.025,.55,.055,.45,1.55,.35,edgeMetal);
      box(display,'gate-inferred-east-window-light',span-.5,.045,.045,0,3.10,.22,lit('#c4d4c8',.04,.55));
      box(display,'gate-inferred-east-clear-pane',span-.4,3.03,.025,0,1.77,.43,clear);
      g.userData.eastDisplayInferred=true;g.userData.eastDisplayScope='facade-visible-only; fictional apparel/window display, not verified WEGO frontage or interior';
     }
     if(lower.length>=3&&!g.userData.eastGroundInferred){
      const center=lower.reduce((v,p)=>v.add(new THREE.Vector3(...p)),new THREE.Vector3()).multiplyScalar(1/lower.length).setY(ground+3.03).addScaledVector(normal,.62),side=new THREE.Group();side.name='gate-inferred-east-note';side.position.copy(center.applyMatrix4(inverse));side.rotation.y=Math.atan2(normal.x,normal.z)-g.rotation.y;g.add(side);side.updateMatrixWorld(true);
      label(side,'g100-gate-east-inferred','側面は推定補完です',[0,0,0],{size:.16,width:2.5,ko:'측면은 추정 보완입니다',fictional:true,color:'#e1e5da'});g.userData.eastGroundInferred=true;
     }
    }
    for(let u=Math.ceil(lo/4.1)*4.1;u<hi;u+=4.1)trim(clip(clip(ring,axis,u,true),axis,u+.14,false),'gate-structural-upright',cage,.40);
    for(let u=Math.ceil(lo/.72)*.72;u<hi;u+=.72)trim(clip(clip(ring,axis,u,true),axis,u+.022,false),'gate-screen-wire',wire,.23);
    for(let y=ground+4.2;y<Math.max(...ring.map(p=>p[1]));y+=.86)trim(clip(clip(ring,1,y,true),1,y+.018,false),'gate-screen-wire-horizontal',wire,.23);
    for(let level=1;level<=8;level++){const y=ground+fh*level;trim(clip(clip(ring,1,y-.10,true),1,y+.10,false),'gate-structural-floor-beam',cage,.40);}
   }
   // 資料写真の南面にある透かし球体。建物全体を写真の板にはしない。
   const globeY=fh*4.1,radius=3.15;
   for(const sx of[1,.66,.28]){const m=new THREE.Mesh(new THREE.TorusGeometry(radius,.075,8,64),neon);m.name='gate-wego-globe-meridian';m.scale.x=sx;m.position.set(2.4,globeY,.70);g.add(m);}
   for(const sy of[.30,.62]){const m=new THREE.Mesh(new THREE.TorusGeometry(radius,.055,8,64),neon);m.name='gate-wego-globe-latitude';m.scale.y=sy;m.position.set(2.4,globeY,.74);g.add(m);}
   for(const x of[-.5,5.3])box(g,'gate-wego-globe-stand-off',.10,6.4,.52,x,globeY,.25,steel);
   label(g,'g100-gate-wego','WEGO',[2.4,globeY,.89],{size:1.75,width:6.3,color:'#d52c35'});
   label(g,'g100-gate-wego-url','www.wego.jp',[2.4,globeY-4,.62],{size:.5,width:8.7});
   const fasciaY=4.05,shopX=-w*.12,shopW=w*.67;
   box(g,'gate-pharmacy-blue-fascia',shopW,1.45,.18,shopX,fasciaY,.22,navyFascia);
   box(g,'gate-pharmacy-yellow-square',1.15,1.15,.04,shopX-shopW*.39,fasciaY,.34,yellow);
   label(g,'g100-gate-pharmacy-symbol','薬',[shopX-shopW*.39,fasciaY,.39],{size:.8,width:1.0,color:'#be2428'});
   label(g,'g100-gate-pharmacy','マツモトキヨシ',[shopX+1.1,fasciaY,.4],{size:.9,width:shopW-3,color:'#f9d947'});
   for(let x=shopX-shopW/2+.85;x<shopX+shopW/2;x+=1.7){box(g,'gate-retail-glazing',1.58,3.2,.05,x,2.0,.10,shopGlass);box(g,'gate-retail-upright',.09,3.4,.14,x-.82,2.0,.18,edgeMetal);}
   const entryX=w*.34;
   box(g,'gate-entry-recess',3.7,3.5,.04,entryX,1.9,.06,navy);box(g,'gate-entry-canopy',4.1,.25,.55,entryX,3.85,.20,edgeMetal);
   for(const x of[entryX-1.9,entryX+1.9])box(g,'gate-entry-post',.17,3.65,.23,x,1.95,.18,edgeMetal);
   box(g,'gate-entry-glass',3.5,3.4,.045,entryX,1.90,.11,glass);box(g,'gate-entry-handle',.035,.65,.055,entryX-.7,1.65,.22,steel);
   label(g,'g100-gate-building','Shinsaibashi GATE',[entryX,3.83,.51],{size:.30,width:3.7,color:'#d8dfd9'});
   // 読めない上階の実在店名は増やさず、写真時点の構造と推定を分ける。
   
   g.userData.provenance=[{url:'https://www.office-navi.jp/building/01013143/',reportedStoreys:8,address:record.address,photoDateVerified:false,websitePhotoUpdateDate:'2021-08-27',referenceOnly:true},{url:'https://www.gltjp.com/ja/directory/item/20354/',reportedStoreys:8,address:record.address,photoDateVerified:false,websitePhotoUpdateDate:'2021-08-27',referenceOnly:true},{url:'https://www.office-fit.co.jp/6353',reportedStoreys:8,address:record.address,referenceOnly:true},{url:'https://wego.jp/a/shops/kinki',facts:'取得時の掲載は心斎橋GATE4F〜5F。写真時点/商店街紹介の2F〜5Fと混同せず全階の現行確認にはしない。',referenceOnly:true},{source:'OpenStreetMap way/223284437',facts:'原本addr:quarter=心斎橋筋、addr:neighbourhood=2、addr:block_number=5、addr:housenumber=5と建物名が一致。'}];
   g.userData.currentAppearanceVerified=false;fronts.push({id:record.id,buildingId:b.gmlId,height:roof,ground,source:record.source,fullEnvelope:true,reportedStoreys:8,qualityReview:'pending',currentAppearanceVerified:false});
  }
  batchAvatarParts(g);
  g.traverse(o=>{if(!o.isMesh||!o.material.userData.wallSkin)return;const p=o.geometry.attributes.position,n=o.geometry.attributes.normal,[sx,sy]=o.material.userData.wallSkin.meters,uv=new Float32Array(p.count*2);for(let i=0;i<p.count;i++)uv.set([(Math.abs(n.getX(i))>.6?p.getZ(i):p.getX(i))/sx,p.getY(i)/sy],i*2);o.geometry.setAttribute('uv',new THREE.BufferAttribute(uv,2));});
 }
 const environments=new Map();root.traverse(o=>{if(o.isMesh)environments.set(o.material,o.material.envMapIntensity);});
 const comrade=sourceFronts.find(r=>r.id==='comrade');
 const comradePlaces=[['south',[38.8,38],[38.73,18,32.10],[0,0,1]],['north',[38.80,-10],[38.80,19,16.26],[0,0,-1]]].map(([face,arrival,target,normal])=>({id:'glico100-comrade-'+face,ko:'comradeドウトン '+(face==='south'?'남면':'강변 북면')+' · 자료 시점 참고',ja:'comradeドウトン '+(face==='south'?'南面':'川側北面')+'・資料時点参考',arrival,target,point:target,normal,buildingIds:[comrade.buildingId],placementEstimated:true}));
 const places=[{id:'glico100-south-bookshop',ko:'남쪽 가로 · 마호로바 고서점',ja:'南側街路・架空の古書店外観',arrival:[0,81],target:[-3.56075,6,80.9959],point:[-3.56075,6,80.9959],normal:[1,0,0],buildingIds:['bldg_2c945096-d6a8-4590-b6f7-d0c31ef03b7a'],placementEstimated:true},{id:'glico100-gigo',ko:'GiGO 도톤보리 본점 · 사진 참고·일부 추정',ja:'GiGO大阪道頓堀本店・写真参考/一部推定',arrival:[39.5,39],target:[39.5,17.5,44.18],point:[39.5,7,44.18],normal:[0,0,-1],buildingIds:['bldg_94780c64-d2d7-4e0b-b465-93a3429e6533'],placementEstimated:true},{id:'glico100-fruits',ko:'フルーツタワー · 사진 시점 참고',ja:'フルーツタワー・写真時点参考',arrival:[-80,35],target:[-110.3569,20,30.66905],point:[-110.3569,20,30.66905],normal:[1,0,0],buildingIds:['bldg_1243bae6-8822-4bb0-8089-f5ac870bc74d'],placementEstimated:true},{id:'glico100-north-cafe',ko:'북쪽 가로 · 사쿠라 다방',ja:'北側街路・架空の喫茶外観',arrival:[-.8,-66.7],target:[-5.26565,5.2,-66.6832],point:[-5.26565,5.2,-66.6832],normal:[1,0,0],buildingIds:['bldg_fa021df6-6040-4cd5-8773-63d12e3ccf27'],placementEstimated:true},{id:'glico100-north-gallery',ko:'PANDORA心斎橋店 · 사진 참고·상층 추정',ja:'PANDORA心斎橋店・写真参考/上階推定',arrival:[0,-68.5],target:[4.14385,3.6,-68.0325],point:[4.14385,3.6,-68.0325],normal:[-1,0,0],buildingIds:['bldg_711d3b15-de26-4d47-a8a3-5d0e1f7e5d8d'],placementEstimated:true},{id:'glico100-mcdonalds',ko:'맥도날드 心斎橋南店 · 자료 참고·상층 일부 추정',ja:'マクドナルド心斎橋南店・資料参考/上階一部推定',arrival:[-.8,-72.6],target:[-3.86,4.7,-72.63],point:[-3.86,4.7,-72.63],normal:[1,0,0],buildingIds:['bldg_7ad08c54-9183-462f-bf96-9eb346a14310'],placementEstimated:true},{id:'glico100-tsuruha',ko:'츠루하 도톤보리점 · 사진 참고·상층 일부 추정',ja:'ツルハ道頓堀店・写真参考/上階一部推定',arrival:[73.7,36],target:[73.7,9,43.3],point:[73.7,9,43.3],normal:[0,0,-1],buildingIds:['bldg_21552a83-46b7-4eea-a049-9fe29dbd3cb9'],placementEstimated:true},{id:'glico100-cross',ko:'Cross Hotel 주변 · 자료 참고·일부 추정',ja:'クロスホテル周辺・資料参考/一部推定',arrival:[-85,-68],target:[-53,25,-68],point:[-53,25,-68],normal:[-1,0,0],buildingIds:sourceFronts.filter(s=>s.id==='cross'||s.id==='cross-courtyard').map(s=>s.buildingId),placementEstimated:true},{id:'glico100-ebisubashi',ko:'북안 戎橋ビル · 자료 시점 참고',ja:'北岸・戎橋ビル（資料時点参考）',arrival:[-2,-5],target:[-22.7357,20,-15.25],point:[-22.7357,20,-15.25],normal:[.8965,0,.443],buildingIds:[sourceFronts.find(s=>s.id==='ebisubashi').buildingId],placementEstimated:true},{id:'glico100-deka',ko:'DEKA 戎橋빌딩 · 자료 시점 참고',ja:'DEKA戎橋ビル・資料時点参考',arrival:[4,-3],target:[21.8,16,-16],point:[21.8,16,-16],normal:[.00754,0,.99997],buildingIds:[sourceFronts.find(s=>s.id==='deka').buildingId],placementEstimated:true},{id:'glico100-gate',ko:'心斎橋GATE · 자료 시점 참고',ja:'心斎橋GATE・資料時点参考',arrival:[0,-30],target:[-18,19,-45.25],point:[-18,19,-45.25],normal:[.01573,0,.99988],buildingIds:[sourceFronts.find(s=>s.id==='gate').buildingId],placementEstimated:true}];
 places.push({id:'glico100-south-watchmaker',ko:'남쪽 골목 · 가상 시계수리점 외관',ja:'南側路地・架空の時計修理店外観',arrival:[-10.4408,100.5],target:[-10.4408,5.6,104.1272],point:[-10.4408,5.6,104.1272],normal:[-.021522448,0,-.9997683653],buildingIds:['bldg_85324a96-208c-4e4a-be00-b28664dfe729'],placementEstimated:true});
 places.push({id:'glico100-kadoya',ko:'角屋戎橋 · 저층 사진 참고·상층 추정',ja:'角屋戎橋・低層写真参考/上階推定',arrival:[.5,75.75],target:[5.3045,5,75.7583],point:[5.3045,5,75.7583],normal:[-1,0,0],buildingIds:['bldg_c657204f-1a56-4972-aba9-70ac9edc3226'],placementEstimated:true});
 places.push(...authoredInferredFronts.filter(r=>['inferred-south-soba','inferred-south-stationery'].includes(r.id)).map(r=>{const f=r.front,y=r.id.endsWith('soba')?3.6:6.6;return{id:r.id.replace('inferred-','glico100-'),ko:r.id.endsWith('soba')?'남쪽 가로 · 가상 소바점 외관':'남쪽 가로 · 가상 문구점 외관',ja:r.id.endsWith('soba')?'南側街路・架空のそば店外観':'南側街路・架空の文具店外観',arrival:[-.5,f.z],target:[f.x,y,f.z],point:[f.x,y,f.z],normal:[f.nx,0,f.nz],buildingIds:[r.buildingId],placementEstimated:true};}));
 for(const [key,ko,ja,y]of[['audio','가상 음반점','架空の音盤店',9],['pottery','가상 그릇공방','架空の陶器店',7],['dining','가상 식당·찻집','架空の食堂/喫茶',8.5],['atelier','가상 사진·공방','架空の写真/工房',10.5]]){
  const r=authoredInferredFronts.find(r=>r.id==='inferred-east-'+key),f=r.front;
  places.push({id:'glico100-east-'+key,ko:'동쪽 거리 · '+ko+' (추정 외관)',ja:'東側街路・'+ja+'（推定外観）',arrival:[f.x,38],target:[f.x,y,f.z],point:[f.x,y,f.z],normal:[f.nx,0,f.nz],buildingIds:[r.buildingId],placementEstimated:true});
 }
 places.push({id:'glico100-arcade-ebisu',ko:'戎橋筋 북입구 · 사진 참고·치수 추정',ja:'戎橋筋北入口・写真参考/寸法推定',arrival:[-.5,35],target:[-.56,6.4,41.46],point:[-.56,6.4,41.46],normal:[-.031284,0,-.99951],buildingIds:['bldg_f7b27726-11e9-4848-92a2-7879b0483bbc'],placementEstimated:true});
 places.push({id:'glico100-arcade-shinsai',ko:'心斎橋筋 남입구 · 사진 참고·치수 추정',ja:'心斎橋筋南入口・写真参考/寸法推定',arrival:[-.5,-37],target:[0,6.8,-44],point:[0,6.8,-44],normal:[-.03037,0,.99954],buildingIds:['bldg_05ec86aa-79f1-4aaa-8e93-0bf011542f99'],placementEstimated:true});
 for(const [suffix,y,ko,ja]of[['ground',6.2,'저층 여행용품점','低層の架空旅行用品店'],['upper',25.5,'상층 추정 외관','上層の推定外観']])places.push({id:'glico100-ebisu-corner-'+suffix,ko:'戎橋筋 북입구 서측 · '+ko,ja:'戎橋筋北入口西側・'+ja,arrival:suffix==='upper'?[0,22]:[-12.9,37.8],target:[-12.92325,y,43.34025],point:[-12.92325,y,43.34025],normal:[-.03391601740234202,0,-.9994246863889065],buildingIds:['bldg_fee60d6a-ed22-4cb1-863e-d4aa94a1d2e1'],placementEstimated:true});
 for(const [suffix,arrival,y]of[['ground',[14.9,39.5],6.8],['upper',[0,27],24]])places.push({id:'glico100-tsutaya-'+suffix,ko:'TSUTAYA EBISUBASHI '+(suffix==='ground'?'저층':'상층 광고')+' · 사진 참고·일부 추정',ja:'TSUTAYA EBISUBASHI '+(suffix==='ground'?'低層':'上層広告')+'・写真参考/一部推定',arrival,target:[14.94315,y,43.1926],point:[14.94315,y,43.1926],normal:[.0041990406,0,-.9999911785],buildingIds:['bldg_081a1c94-4b22-4245-b41d-bce24cdd94d1'],placementEstimated:true});
 places.push({id:'glico100-tokia',ko:'時計倉庫TOKIA 戎橋店 · 사진 참고·상층 추정',ja:'時計倉庫TOKIA戎橋店・写真参考/上階推定',arrival:[0,54.58],target:[-3.59245,3.3,54.5775],point:[-3.59245,3.3,54.5775],normal:[.9999718070,0,.0075061899],buildingIds:['bldg_d1c14616-11d6-420f-a194-b00d109cd088'],placementEstimated:true});
 places.push({id:'glico100-flava',ko:'FLAVA HAT 道頓堀店 · 사진 참고·상층 추정',ja:'FLAVA HAT道頓堀店・写真参考/上階推定',arrival:[0,61.12],target:[-3.57505,4.1,61.11585],point:[-3.57505,4.1,61.11585],normal:[.9998648307,0,.0164414188],buildingIds:['bldg_67ee9dba-9301-4e9d-9fd9-25e33057186f'],placementEstimated:true});
 places.push({id:'glico100-beyond',ko:'BEYOND 道頓堀店 · 사진 참고·상층 추정',ja:'BEYOND道頓堀店・写真参考/上階推定',arrival:[0,57.83],target:[-3.57635,3.2,57.8329],point:[-3.57635,3.2,57.8329],normal:[.9998545173,0,-.0170570903],buildingIds:['bldg_e9a16744-1518-44eb-a8ad-55525ed6ac48'],placementEstimated:true});
 places.push({id:'glico100-bankado',ko:'万菓堂 · 사진 참고·상층 추정',ja:'万菓堂・写真参考/上階推定',arrival:[0,-58.8],target:[4.06475,3.6,-58.78085],point:[4.06475,3.6,-58.78085],normal:[-.9985564364,0,-.0537125990],buildingIds:['bldg_eff919e5-aa90-4f6c-aa5f-09d49d9aafcc'],placementEstimated:true});
 places.push({...places.find(p=>p.id==='glico100-north-gallery'),id:'glico100-pandora'});
 places.push({id:'glico100-lush',ko:'LUSH心斎橋店 · 사진 참고·상층 추정',ja:'LUSH心斎橋店・写真参考/上階推定',arrival:[0,-64.2],target:[4.1661,3.6,-63.5285],point:[4.1661,3.6,-63.5285],normal:[-.9999877478,0,.0049501709],buildingIds:['bldg_91ce1b36-b134-4def-bdf5-ed78a1e948cb'],placementEstimated:true});
 places.push(...comradePlaces);
 places.push({id:'full-map-mitsuru-south',ko:'미츠루 총본점 · 도톤보리 거리',ja:'みつる 総本店・道頓堀側',arrival:[203.6,42.0],target:[203.49,5.6,34.35],point:[203.49,5.6,34.35],normal:[.0202415,0,.9997951],buildingIds:['bldg_7553b657-cc07-4c69-a2a9-7e14ef45efdf'],placementEstimated:true,currentAppearanceVerified:false});
 places.push({id:'full-map-mitsuru-north',ko:'미츠루 총본점 · 강변 광고',ja:'みつる 総本店・川側広告',arrival:[203.0,-10.0],target:[203.13,13.0,15.0],point:[203.13,13.0,15.0],normal:[.0244963,0,-.9996999],buildingIds:['bldg_7553b657-cc07-4c69-a2a9-7e14ef45efdf'],placementEstimated:true,currentAppearanceVerified:false});
 places.push({id:'full-map-shitenno-dotonbori',ko:'시텐노 도톤보리점',ja:'四天王 道頓堀店',arrival:[170.80,51.1],target:[164.65,5.65,51.15],point:[164.65,5.65,51.15],normal:[.9986998,0,-.0509827],buildingIds:['bldg_7b0ca2d1-8aa3-4d94-8e77-401372959202'],placementEstimated:true,currentAppearanceVerified:false});
 places.push({id:'full-map-tsurutontan-soemoncho',ko:'츠루톤탄 종에몬초점',ja:'つるとんたん宗右衛門町店',arrival:[438.3,-19.85],target:[432.45,4.3,-19.95],point:[432.45,4.3,-19.95],normal:[.9999276701,0,.0120272410],buildingIds:['bldg_02c975e1-06a6-456e-a37d-30c561ad207a'],placementEstimated:true,currentAppearanceVerified:false});
 places.push({id:'glico100-asahi-kani-corner',ko:'아사히 코너 광고 · 카니도라쿠 북·서면 · 2019년 참고',ja:'アサヒ角広告・かに道楽北/西面・2019年参考',arrival:[-2,-5],target:[12.5,18,16.5],point:[18,23,19],normal:[-.68,0,-.73],buildingIds:['bldg_bc4a46b3-c8b8-4921-b928-b880430f9d0a'],placementEstimated:true,currentAppearanceVerified:false});
 places.push({"id": "glico100-north-clockrepair", "ko": "북측 가로 · 가상 시계공방·상층 추정", "ja": "北側街路・架空時計工房/上階推定", "arrival": [35, -39.5], "target": [34.221947171033484, 5.5, -46.25355061093893], "point": [34.221947171033484, 5.5, -46.25355061093893], "normal": [0.00494342066978878, 0, 0.9999877812213915], "buildingIds": ["bldg_d589d364-22d5-4c9c-85c3-4416c222ec92"], "placementEstimated": true});
 places.push({"id": "glico100-north-clockrepair-upper", "ko": "북측 가로 · 가상 시계공방 상층 추정", "ja": "北側街路・架空時計工房上階推定", "arrival": [35, -38.8], "target": [34.221947171033484, 16, -46.25355061093893], "point": [34.221947171033484, 5.5, -46.25355061093893], "normal": [0.00494342066978878, 0, 0.9999877812213915], "buildingIds": ["bldg_d589d364-22d5-4c9c-85c3-4416c222ec92"], "placementEstimated": true});
 places.push({id:'glico100-north-pottery',ko:'북측 가로 · 가상 도예점·상층 추정',ja:'北側街路・架空の陶器店/上階推定',arrival:[27.2,-39.5],target:[27.0822,5.5,-45.8541],point:[27.0822,5.5,-45.8541],normal:[0,0,1],buildingIds:['bldg_69381567-48c9-40b7-a6d3-478623f7e2f6'],placementEstimated:true});
 places.push({...places.find(p=>p.id==='glico100-north-pottery'),id:'glico100-north-pottery-upper',ko:'북측 가로 · 가상 도예점 상층 추정',ja:'北側街路・架空の陶器店上階推定',arrival:[27.2,-39.5],target:[27.0822,16,-45.8541]});
 places.push({id:'glico100-north-cycles',ko:'북측 가로 · 가상 자전거가게·상층 추정',ja:'北側街路・架空の自転車店/上階推定',arrival:[40.65,-39.5],target:[40.9640,5.0,-46.1619],point:[40.9640,5.0,-46.1619],normal:[-.030782351711,0,.9995261111],buildingIds:['bldg_484c9eab-7b24-4cdb-b22a-6cca97c92210'],placementEstimated:true});
 places.push({...places.find(p=>p.id==='glico100-north-cycles'),id:'glico100-north-cycles-upper',ko:'북측 가로 · 가상 자전거가게 상층 추정',ja:'北側街路・架空の自転車店上階推定',arrival:[37,-39.5],target:[40.9640,8.5,-46.1619]});
 places.push({id:'glico100-south-umbrellas',ko:'남측 가로 · 가상 우산가게·상층 추정',ja:'南側街路・架空の雨具店/上階推定',arrival:[-14.3,38],target:[-14.3451,5.5,31.49765],point:[-14.3451,5.5,31.49765],normal:[.004960565384,0,.9999876963],buildingIds:['bldg_8bcee197-1f52-417e-a67f-28480a319821'],placementEstimated:true});
 places.push({...places.find(p=>p.id==='glico100-south-umbrellas'),id:'glico100-south-umbrellas-upper',ko:'남측 가로 · 가상 우산가게 상층 추정',ja:'南側街路・架空の雨具店上階推定',arrival:[-29,38],target:[-14.3451,16.5,31.49765]});
 places.push({id:'glico100-west-stationery',ko:'서측 가로 · 가상 문구점·상층 추정',ja:'西側街路・架空の和紙文具店/上階推定',arrival:[-43.2,38],target:[-43.1906,5.5,31.64075],point:[-43.1906,5.5,31.64075],normal:[.004958871267,0,.9999877047],buildingIds:['bldg_23f218a7-b6c5-4dfc-a904-9f53dac5f742'],placementEstimated:true});
 places.push({...places.find(p=>p.id==='glico100-west-stationery'),id:'glico100-west-stationery-upper',ko:'서측 가로 · 가상 문구점 상층 추정',ja:'西側街路・架空の和紙文具店上階推定',arrival:[-43.2,40.5],target:[-43.1906,19,31.64075]});
 places.push({id:'glico100-west-florist',ko:'서측 가로 · 가상 꽃가게·상층 추정',ja:'西側街路・架空の花店/上階推定',arrival:[-54.5,38],target:[-54.3830,5.5,31.87630],point:[-54.3830,5.5,31.87630],normal:[.008621786467,0,.9999628317],buildingIds:['bldg_e5544ca4-cb61-4b2e-a70d-8aee283a67f5'],placementEstimated:true});
 places.push({id:'glico100-west-photo',ko:'서측 가로 · 가상 사진공방·상층 추정',ja:'西側街路・架空の写真工房/上階推定',arrival:[-59.5,38],target:[-59.5147,5.5,31.87165],point:[-59.5147,5.5,31.87165],normal:[.01744223239,0,.9998478727],buildingIds:['bldg_b64bf000-9dcd-42bc-af79-2acb3651aaeb'],placementEstimated:true});
 places.push({...places.find(p=>p.id==='glico100-west-florist'),id:'glico100-west-florist-upper',ko:'서측 가로 · 가상 꽃가게 상층 추정',ja:'西側街路・架空の花店上階推定',arrival:[-54.5,40.5],target:[-54.3830,16,31.87630]});
 places.push({...places.find(p=>p.id==='glico100-west-photo'),id:'glico100-west-photo-upper',ko:'서측 가로 · 가상 사진공방 상층 추정',ja:'西側街路・架空の写真工房上階推定',arrival:[-76,38],target:[-59.5147,20.5,31.87165]});
 places.push({id:'glico100-west-instruments',ko:'서측 가로 · 가상 악기점·상층 추정',ja:'西側街路・架空の楽器店/上階推定',arrival:[-64.1,38],target:[-64.2228,5.5,31.93765],point:[-64.2228,5.5,31.93765],normal:[.01042358115,0,.999945673],buildingIds:['bldg_1910ceab-f4fe-4995-ba10-79dcf616cf77'],placementEstimated:true});
 places.push({...places.find(p=>p.id==='glico100-west-instruments'),id:'glico100-west-instruments-upper',ko:'서측 가로 · 가상 악기점 상층 추정',ja:'西側街路・架空の楽器店上階推定',arrival:[-64.1,39],target:[-64.2228,19.5,31.93765]});
 places.push({id:'glico100-harijyu-west',ko:'はり重 도톤보리 본점 · 서면 사진 참고',ja:'はり重道頓堀本店・西面写真参考',arrival:[-77,58.9],target:[-66.69,4.6,58.9],point:[-66.69,4.6,58.9],normal:[-1,0,0],buildingIds:['bldg_83ec56aa-2338-4b9e-b1e3-c0dd4a1d1ca3'],placementEstimated:true});
 places.push({...places.find(p=>p.id==='glico100-harijyu-west'),id:'glico100-harijyu-west-upper',ko:'はり重 도톤보리 본점 · 서면 2~3층 참고',ja:'はり重道頓堀本店・西面二〜三階参考',arrival:[-87,58.9],target:[-67.6,6.0,58.9]});
 places.push({id:'glico100-harijyu',ko:'はり重 도톤보리 본점 · 사진 참고·치수 일부 추정',ja:'はり重道頓堀本店・写真参考/寸法一部推定',arrival:[-59.8,37],target:[-59.7672,2.4,43.2],point:[-59.7672,4.6,44.4177],normal:[.00053533,0,-.9999998567],buildingIds:['bldg_83ec56aa-2338-4b9e-b1e3-c0dd4a1d1ca3'],placementEstimated:true});
 places.push({...places.find(p=>p.id==='glico100-harijyu'),id:'glico100-harijyu-upper',ko:'はり重 도톤보리 본점 · 북면 2~3층 참고',ja:'はり重道頓堀本店・北面二〜三階参考',arrival:[-59.8,35.5],target:[-59.7672,6.0,43.2]});
 places.push({id:'glico100-west-cutlery',ko:'서측 가로 · 가상 주방도구점 · 다섯 층 추정',ja:'西側街路・架空の台所道具店/五層推定',arrival:[-105,52],target:[-110.45715,4.3,52.0565],point:[-110.45715,4.3,52.0565],normal:[.999996496,0,.002647215],buildingIds:['bldg_ca4ea627-6660-4b90-9894-170599279bc9'],placementEstimated:true});
 places.push({...places.find(p=>p.id==='glico100-west-cutlery'),id:'glico100-west-cutlery-upper',ko:'서측 가로 · 가상 주방도구점 2~5층 추정',ja:'西側街路・架空の台所道具店二〜五階推定',arrival:[-103,52],target:[-110.45715,10.4,52.0565]});
 places.push({id:'glico100-west-taiyaki',ko:'서측 가로 · 가상 붕어빵점 · 1층 추정',ja:'西側街路・架空のたい焼き店/一層推定',arrival:[-105,50.0],target:[-110.85455,2.2,47.66835],point:[-110.85455,2.2,47.66835],normal:[.999987707,0,-.004958513],buildingIds:['bldg_5d3053f7-588c-4b92-882e-25f073cdc5cc'],placementEstimated:true});
 places.push({id:'glico100-south-shoerepair',ko:'남측 가로 · 가상 구두수선점 · 세 층 추정',ja:'南側街路・架空の靴修理店/三層推定',arrival:[.1,64.3],target:[-3.5778,4.3,64.3213],point:[-3.5778,4.3,64.3213],normal:[.9998902265,0,-.0148176112],buildingIds:['bldg_fca861ee-3cbf-45ce-97c0-36cf40a755b5'],placementEstimated:true});
 // 공식 아케이드가 상층을 가려, 보이지 않는 상층 보기 목적지는 제공하지 않아.
 places.push({id:'glico100-west-tea',ko:'서측 가로 · 가상 차도구점 · 두 층 추정',ja:'西側街路・架空の茶道具店/二層推定',arrival:[-49.7,38],target:[-49.67946418788166,3.9,31.797782781773986],point:[-49.67946418788166,3.9,31.797782781773986],normal:[.08171624236670852,0,.9966556354797105],buildingIds:['bldg_1f987142-0572-4544-9529-9a21c0c24447'],placementEstimated:true});
 places.push({...places.find(p=>p.id==='glico100-west-tea'),id:'glico100-west-tea-upper',ko:'서측 가로 · 가상 차도구점 2층 추정',ja:'西側街路・架空の茶道具店二階推定',target:[-49.67946418788166,6.8,31.797782781773986]});
 places.push({id:'glico100-mitsuya',ko:'ミツヤ 心斎橋本店 · 위치 미확인·사진 참고',ja:'心斎橋ミツヤ本店・位置未確認/写真参考',placementEstimated:true,placementVerified:false,arrival:[0,-76.7],target:[4.1653,3.75,-76.6796],point:[4.1653,3.75,-76.6796],normal:[-.9997727768846601,0,-.0213165334971755],buildingIds:['bldg_fc4e8d81-ae3d-4f37-9d4f-37c39142094b']});
 places.push({id:'glico100-glanta',ko:'glänta 大阪心斎橋店 · 위치 미확인·사진 참고',ja:'glänta大阪心斎橋店・位置未確認/写真参考',placementEstimated:true,placementVerified:false,arrival:[0,-73.3],target:[4.12,3.75,-73.3],point:[4.12,3.75,-73.3],normal:[-.9997727768846601,0,-.0213165334971755],buildingIds:['bldg_05785215-b10c-434c-99b8-a700f76f8adc']});
 places.push({id:'glico100-mcoins',ko:'M coin’s 心斎橋本店 · 위치 미확인·간판 추정',ja:'M coin’s心斎橋本店・位置未確認/看板推定',placementEstimated:true,placementVerified:false,arrival:[0,-71.5],target:[4.12,3.75,-71.535],point:[4.12,3.75,-71.535],normal:[-.9997727768846601,0,-.0213165334971755],buildingIds:['bldg_05785215-b10c-434c-99b8-a700f76f8adc']});
 places.push({id:'glico100-onitsuka-namba',ko:'OnitsukaTiger NAMBA · 사진 참고·상층 추정',ja:'OnitsukaTiger NAMBA・写真参考/上階推定',arrival:[-2.4,91.3363],target:[2.2,3.2,91.3],point:[2.73,3.62,91.3],normal:[-.9999412078,0,.0108434731],buildingIds:['bldg_20542333-f1db-4f98-be51-35536efa796d'],placementEstimated:true,currentAppearanceVerified:false});
 places.push({...places.find(p=>p.id==='glico100-onitsuka-namba'),id:'glico100-onitsuka-namba-stairs',ko:'OnitsukaTiger NAMBA · 입구 계단/치수 추정',ja:'OnitsukaTiger NAMBA・入口階段/寸法推定',arrival:[-2.4,95.05],target:[2.2,3.2,92.8]});
 places.push({id:'glico100-yoshimoto',ko:'ヨシモト빌딩 · 저층 사진 참고·세부 추정',ja:'ヨシモトビル・低層写真参考/細部推定',arrival:[11.3,-35.5],target:[11.2,5.1,-44.8],point:[11.2,8.3,-45.3],normal:[.0224917392,0,.9997470288],buildingIds:['bldg_992fac86-aa37-4398-a10e-6850c9cac9f9'],placementEstimated:true,currentAppearanceVerified:false});
 places.push({...places.find(p=>p.id==='glico100-yoshimoto'),id:'glico100-yoshimoto-upper',ko:'ヨシモト빌딩 · 상부 광고·지지대 추정',ja:'ヨシモトビル・上部広告/支持部推定',target:[11.2,22.5,-44.8]});
 places.push({id:'glico100-kitaebisu',ko:'ダイコク北エビス · 보관사진 참고·상층 추정',ja:'ダイコク北エビス・資料写真参考/上階推定',arrival:[0,68.79],target:[-3.55565,3.8,68.7878],point:[-3.55565,3.61,68.7878],normal:[1,0,0],buildingIds:['bldg_2260a3a1-9ab2-48bf-80c9-09d3a718b74f'],placementEstimated:true,currentAppearanceVerified:false});
 places.push({id:'glico100-narumiya',ko:'ナルミヤ/ヒロタ · 사진 참고·상층 추정',ja:'ナルミヤ/ヒロタ・写真参考/上階推定',arrival:[0,75.44],target:[-3.5542,3.6,75.4372],point:[-3.5542,3.17,75.4372],normal:[1,0,0],buildingIds:['bldg_25f7a5fb-7d9b-4992-8936-a1a8b4a6ad52'],placementEstimated:true,currentAppearanceVerified:false});
  const roaster=authoredInferredFronts.find(r=>r.id==='inferred-west-roaster'),rf=roaster.front,roasterArrival=[rf.x+rf.nx*5.6,rf.z+rf.nz*5.6],roasterY=heightAt(...roasterArrival);
  const sanrio=sourceFronts.find(r=>r.id==='sanrio-namba'),{x:sx,z:sz,nx:snx,nz:snz}=sanrio.front,sy=heightAt(sx+snx*.7,sz+snz*.7);
  places.push({id:'namba-sanrio',ko:'산리오 난바 · 1·2층 사진 참고',ja:'Sanrio Gift Gate なんば戎橋店・低層写真参考',arrival:[sx+snx*6.1,sz+snz*6.1],target:[sx,sy+3.3,sz],point:[sx,sy+3.8,sz],normal:[snx,0,snz],buildingIds:[sanrio.buildingId],placementEstimated:true,currentAppearanceVerified:false});
   places.push({id:'full-map-west-roaster',ko:'서쪽 가로 · 가상 로스터리 외관',ja:'西側街路・架空の珈琲焙煎室',arrival:roasterArrival,target:[rf.x+rf.nx*.95,roasterY+2.8,rf.z+rf.nz*.95],point:[rf.x,roasterY+2.8,rf.z],normal:[rf.nx,0,rf.nz],buildingIds:[roaster.buildingId],placementEstimated:true,currentAppearanceVerified:false});
 const photoStops=[
  ['cross','크로스 호텔 미도스지','クロスホテル大阪 御堂筋',[-79,-58],[-65,4.2,-63],[-1,0,0]],
  ['mittsu-makotoya','마코토야 심사이바시점','ラーメンまこと屋 心斎橋店',[-48.5,-145.0],[-48.9,3.4,-140.85],[.014,0,-.9999]],
  ['nippo-silky','닛포 실키 타워','日宝シルキータワー',[105,-203.9],[107.4,4.4,-201.3],[.029,0,-.9996]],
  ['pantheon-shinsaibashi','판테온 빌딩','パンテオンビル',[94.9,-228.8],[98.4,2.75,-232.1],[-.744,0,.668]],
 ];
 for(const [id,ko,ja,arrival,target,normal] of photoStops){
  const record=sourceFronts.find(r=>r.id===id);
  places.push({id:`namba-photo-${id}`,ko,ja,arrival,target,point:target,normal,buildingIds:[record.buildingId],placementEstimated:true,currentAppearanceVerified:false});
 }
 root.userData={fronts,labels,sourceFronts,authoredInferredFronts,places,generatedAdArt:{ready:artReady,kind:'generated-inferred',assets:glicoAdArt,currentAppearanceVerified:false},setNight(value){for(const [m,day]of environments)m.envMapIntensity=day*(value?.12:1);glass.emissiveIntensity=value?.22:.025;board.emissiveIntensity=value?.2:.025;for(const {m,day,night}of billboardLights)m.emissiveIntensity=value?Math.max(night,.95):day;for(const light of entranceLights)light.intensity=value?(light.userData.nightIntensity??8):0;for(const setNight of nightCallbacks)setNight(value);}};
 root.updateMatrixWorld(true);
return root;
}
