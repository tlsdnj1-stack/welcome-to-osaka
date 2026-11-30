# 미테지마 역세권 실제 점포 간판 (mitejima-store-signage)

`createMitejimaStoreSignage({signage, sampleGroundHeight})`는 Overpass에서 보존한 OSM 실명
점포 데이터를 근거로 **추상 fascia 간판(텍스트와 관찰 색계만)**을 실제 건물 외벽 변에 배치한다.
배치 정의는 `python3 -B tools/build_mitejima_store_signage.py`로 재현되고 원본 응답은 읽기 전용이다.

- 근거: `docs/diagnostics/mitejima-store-signage/worker/mitejima-pois-district.osm.json`
  (© OpenStreetMap contributors, ODbL 1.0). 상호 문자열은 OSM 데이터이고, 색은 실물 간판에서
  관찰된 색계의 근사치다. 상표 로고 도형·사진 픽셀은 사용하지 않았고 `photoTexturesUsed`에
  해당하지 않는다.
- 각 간판은 POI와 14m 이내의 실제 PLATEAU/OSM 건물 외벽 변에 붙고(원본 건물 수정 없음),
  같은 벽면에서 fascia가 겹치면 접선 방향으로 어긋나게 배치하며(그래도 못 피하면 생략),
  설치 높이(보행면 +3.0m)·폭(외벽 길이 기반)·정면 방향은 **추정**이다. 건물 이름이나 영업
  상태는 OSM 장부 후보일 뿐 현재 상태를 검증하지 않았다.
- 렌더는 런타임 canvas 텍스트(브라우저)이며 CPU(node)에서는 단색 fascia로 대체된다.
  MeshBasic이라 야간에도 자체 발광 간판처럼 남는다.
- 브랜드 팔레트 없는 점포(265개 중 224개)는 중립 흰색 fascia에 OSM 이름만 쓴다. 간판을 사진
  스킨과 혼동하지 말고 사진 적용 모듈(`*-frontage`, `resona` 등)과 별도다.
- 원자성: 정의/원점/region 불일치 또는 유효한 지면이 0개면 그룹이 비어 절차형 외관 그대로 남는다.
