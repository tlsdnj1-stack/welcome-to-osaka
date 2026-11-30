// 100m 일반 외관의 가상 점포 이름. 실존 상호가 아니며 자료 없는 칸을 메우는 창작표식이다.
const shopNames=[
 ['츠바키 꽃집','椿花店'],['마루토 분식','丸と食堂'],['모리 시계점','森時計店'],['아오이 문구당','青葉文具堂'],
 ['하토사진관','羽鳥写真館'],['미쿠마 악기점','三三水楽器店'],['사쿠라 다방','桜茶房'],['코하쿠 잡화점','琥珀雑貨店'],
 ['렌게 반찬가게','蓮華惣菜店'],['아카리 이발소','あかり理髪店'],['네코 서점','猫書店'],['시오제 해물처','汐世海産処'],
 ['토라 구두방','寅靴房'],['우스키 전파상','宇器電気店'],['미도리 미용실','みどり美容室'],['카제가 자전거포','風早自転車店'],
 ['호시 안경점','星眼鏡店'],['나기사 다과점','凪菓子舗'],['유메 재봉질','夢裁縫店'],['소라 꽃포장','空花包処'],
 ['기세 두부점','木瀬豆腐店'],['마스루 금방','勝貴金属店'],['토모에 여관','巴旅館'],['우미 낚구멍','海釣具店'],
 ['아마기 다도','天霧茶道'],['호노카 잡곡','ほのか穀物店'],['미사키 인쇄소','美咲印刷所'],['코마치 우동집','こまち饂飩店'],
 ['산쇼 선술집','山椒居酒屋'],['카이갓바시 수산','海涯魚市']];
export function fictionalShopName(seed){
 let h=2166136261;for(const ch of String(seed))h=((h^ch.codePointAt(0))*16777619)>>>0;
 return {ko:shopNames[h%shopNames.length][0],ja:shopNames[h%shopNames.length][1]};
}
export const fictionalShopNameCount=shopNames.length;

// 시대감만 참고한 창작 상호다. 실제 과거 입주 확인을 뜻하지 않는다.
const retroFirst=[['마쓰','松'],['쓰키','月'],['하나','花'],['유키','雪'],['우메','梅'],['다케','竹'],['사쿠라','桜'],['쓰루','鶴'],['와카','若'],['아오','青'],['미도리','緑'],['긴','銀'],['고하쿠','琥珀'],['다마','玉'],['아사','朝'],['유','夕'],['하루','春'],['아키','秋'],['나미','浪'],['시오','汐'],['이즈미','泉'],['호시','星'],['도키','常'],['후쿠','福'],['미쓰','三'],['요쓰','四'],['고토','琴'],['노','野'],['모리','森'],['후지','藤'],['히노','日野'],['야마','山']];
const retroLast=[['바','葉'],['가와','川'],['하라','原'],['오카','岡'],['사카','坂'],['기','木'],['시마','島'],['사토','里'],['노','野'],['바시','橋'],['자와','沢'],['다니','谷'],['야마','山'],['미야','宮'],['조노','園'],['다','田']];
const retroKinds=[
 [['다방','喫茶室'],['양과자점','洋菓子店'],['경양식','軽食堂'],['빙과점','アイスクリーム店']],
 [['식당','食堂'],['소바집','そば処'],['우동집','うどん店'],['선술집','居酒屋']],
 [['약국','薬局'],['서점','書房'],['레코드점','レコード店'],['문구당','文具堂']],
 [['전기상회','電気商会'],['시계점','時計店'],['이발관','理髪店'],['사진관','写真館']]
];
export function assignRetroShopNames(labels){
 const pending=labels.filter(l=>l.fictional&&l.retroSeed!==undefined).slice().sort((a,b)=>String(a.retroSeed).localeCompare(String(b.retroSeed),'en'));
 const pendingSet=new Set(pending);
 const seeds=new Set(),used=new Set(),usedArr=[],firstByJa=new Map();
 for(const l of labels)if(!pendingSet.has(l)&&l.ja){used.add(l.ja);usedArr.push(l.ja);}
 for(const q of labels)if(q.ja&&q.ko&&!firstByJa.has(q.ja))firstByJa.set(q.ja,q);
 let fallback=0;
 const baseLen=retroFirst.length*retroLast.length,capacity=baseLen*retroKinds.length;
 const pools=retroKinds.map(kind=>Array.from({length:capacity},(_,n)=>{
  const first=retroFirst[n%retroFirst.length],last=retroLast[Math.floor(n/retroFirst.length)%retroLast.length],k=kind[Math.floor(n/baseLen)];
  return [first[0]+last[0]+' '+k[0],first[1]+last[1]+k[1],k[1]];
 }));
 for(const l of pending){
  // 구역 확장 건물은 seed 미제공/중복이 정상이다. 부여된 값은 유지하고 없거나 겹치면 번호를 붙인다.
  let seed=typeof l.retroSeed==='string'&&l.retroSeed?l.retroSeed:'';
  while(!seed||seeds.has(seed))seed=(l.gmlId||l.ko||'retro')+'#'+(fallback++);
  l.retroSeed=seed;
  if(!Number.isInteger(l.retroFamily)||l.retroFamily<0||l.retroFamily>3)l.retroFamily=(fallback>>>2)%4;
  seeds.add(seed);let h=2166136261;for(const ch of l.retroSeed)h=Math.imul(h^ch.codePointAt(0),16777619)>>>0;
  const pool=pools[l.retroFamily];let found=false;
  for(let j=0;j<capacity;j++){
   const entry=pool[(h+j)%capacity];if(used.has(entry[1]))continue;
   used.add(entry[1]);usedArr.push(entry[1]);if(!firstByJa.has(entry[1]))firstByJa.set(entry[1],l);
   Object.assign(l,{ko:entry[0],ja:entry[1],retroKind:entry[2],evidenceGrade:'retro-fallback',era:'昭和〜平成初期の意匠参考・架空店'});found=true;break;
  }
  // 구역 확장 이후 업종당 unique 풀을 넘는 실건은 상호 재사용을 허용한다(실제가게도 중복 존재, 난바 용량 내 유일성은 유지).
  if(!found){const ja=usedArr[(fallback++)%usedArr.length];const src=firstByJa.get(ja);
   Object.assign(l,{ko:src?src.ko:'',ja,retroKind:src?src.retroKind:'',evidenceGrade:'retro-fallback',era:'昭和〜平成初期の意匠参考・架空店'});found=true;}
 }
 return labels;
}
