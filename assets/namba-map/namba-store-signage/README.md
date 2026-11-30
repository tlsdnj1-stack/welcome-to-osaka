# 난바 실제 점포 간판 (namba-store-signage)

`createMitejimaStoreSignage`(공유 렌더: `../mitejima-store-signage/index.mjs`)에 난바 정의를 물려 쓰는
데이터 팩이다. 배치는 `python3 -B tools/build_mitejima_store_signage.py namba`로 재현되고 원본 응답은
읽기 전용이다.

- 근거: `docs/diagnostics/namba-store-signage/worker/namba-pois-district.osm.json`
  (© OpenStreetMap contributors, ODbL 1.0). 상호 문자열은 OSM 장부 후보, 색은 관찰 색계 근사다.
  상표 로고 도형·사진 픽셀은 없으며 사진 적용 모듈(`*-frontage`, 글리코 100m 등)과 별도다.
- 설치 높이(보행면 +3.0m)·폭·정면 방향은 **추정**이고, 기존 수작업 간판·차양 위에 떠서 이중 상호가
  될 수 있다. 건물 이름·영업 상태의 현재성은 검증하지 않았다.
- 원자성: 정의/원점/region 불일치 또는 유효 지면 0개이면 그룹이 비어 절차형 외관 그대로 남는다.
