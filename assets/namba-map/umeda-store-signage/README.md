# 우메다·오사카역 실제 점포 간판 (umeda-store-signage)

`createMitejimaStoreSignage`(공유 렌더: `../mitejima-store-signage/index.mjs`)에 우메다 정의를 물려 쓰는
데이터 팩이다. 배치는 `python3 -B tools/build_mitejima_store_signage.py umeda`로 재현되고 원본 응답은
읽기 전용이다. 우선순위 기준점은 registry의 大阪駅 원 좌표(투영 변환)다.

- 원본은 © OpenStreetMap contributors, ODbL 1.0이다. 상호를 가까운 다른 건물로 옮기지 않으며, 실내·지하·상층 정보를 1층 가게로 해석하지 않는다.
- HEP FIVE 서쪽, CANDY BOX 및 [LINKS UMEDA 광장 쪽](https://commons.wikimedia.org/wiki/File:Yodobashi_Umeda_2026-07.jpg)은 사진에서 보이는 입면 일부를 입체로 제작했다. LINKS UMEDA는 공용 안내 간판, 세로 외장, 하부 창열·차양을 같은 기단 벽에 배치했다. 사진 속 입점 업체는 층별 위치를 확인하지 않아 별도 간판으로 추가하지 않았다. 간코 한큐히가시도리점은 공식 2층 안내의 지점명과 건물을 적용했고, 간판 형상·부착 위치는 추정이다.
- `photo-front`, `shop-directory`, `osm-building`을 구분한다. 사진 픽셀은 사용하지 않는다. 실측 치수나 현행 간판의 전체 상태는 확인하지 않았다.
- 원자성: 정의/원점/region 불일치 또는 유효 지면 0개이면 그룹이 비어 절차형 외관 그대로 남는다.
