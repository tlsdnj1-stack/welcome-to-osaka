# 미테지마 역세권 실제 점포 간판 (mitejima-store-signage)

`createMitejimaStoreSignage({signage, sampleGroundHeight})`는 Overpass에서 보존한 OSM 실명
점포 데이터를 근거로 **추상 fascia 간판(텍스트와 관찰 색계만)**을 실제 건물 외벽 변에 배치한다.
배치 정의는 `python3 -B tools/build_mitejima_store_signage.py`로 재현되고 원본 응답은 읽기 전용이다.

- 근거: `docs/diagnostics/mitejima-store-signage/worker/mitejima-pois-district.osm.json`
  (© OpenStreetMap contributors, ODbL 1.0). 상호 문자열은 OSM 데이터이고, 색은 실물 간판에서
  관찰된 색계의 근사치다. 상표 로고 도형·사진 픽셀은 사용하지 않았고 `photoTexturesUsed`에
  해당하지 않는다.
- 유일한 건물 윤곽 또는 동일한 OSM 건물 way에 연결하고, 공식 외벽을 검사해 지하·상층·실내·면 불명·간판 겹침을 제외한다.
- 라이프 미테지마점은 [공식 지점명·주소](https://store.lifecorp.jp/detail/west242/)와 OSM 건물을 대조했다. [2025년 8월 거리 사진](https://www.google.com/maps/@?api=1&map_action=pano&pano=aF1uAP7_n50623CVr_Qlnw&heading=28&pitch=7&fov=84)에서 보이는 LIFE 입구와 도로 쪽 창열·차양·층별 안내 글자를 같은 점포의 두 면으로 제작했다. 치수는 추정이다. 마루하치 전용 입면은 별도다.
- 현도 10호선의 로손(`node/1708077704`)은 [2025년 8월 거리 사진](https://www.google.com/maps/@?api=1&map_action=pano&pano=4OjVVmsIerTobLBCi3tpng&heading=80&pitch=5&fov=84)의 서쪽 벽에서 청색 띠, 1층 세 창 구간과 위층 창틀을 확인했다. Blender 부품을 맞춰 제작했고 치수는 추정이다.
- 세 지역의 일반 `osm-building` 점포에서 외벽 높이와 여유 폭이 맞으면 업종에 따라 Blender 창·문틀, 손잡이와 차양을 맞춘다. 이는 해당 상호의 실물 외관을 확인했다는 뜻이 아니다. 벽의 구멍이나 기존 전용 입면을 덮지 않는다.
- 렌더는 런타임 canvas 텍스트(브라우저)이며 CPU(node)에서는 단색 fascia로 대체된다.
  MeshBasic이라 야간에도 자체 발광 간판처럼 남는다.
- 별도 색 자료가 없는 점포는 업종별 기본 색과 OSM 이름을 쓴다. 간판을 사진
  스킨과 혼동하지 말고 사진 적용 모듈(`*-frontage`, `resona` 등)과 별도다.
- 원자성: 정의/원점/region 불일치 또는 유효한 지면이 0개면 그룹이 비어 절차형 외관 그대로 남는다.
