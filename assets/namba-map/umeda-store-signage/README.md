# 우메다·오사카역 실제 점포 간판 (umeda-store-signage)

`createMitejimaStoreSignage`(공유 렌더: `../mitejima-store-signage/index.mjs`)에 우메다 정의를 물려 쓰는
데이터 팩이다. 배치는 `python3 -B tools/build_mitejima_store_signage.py umeda`로 재현되고 원본 응답은
읽기 전용이다. 우선순위 기준점은 registry의 大阪駅 원 좌표(투영 변환)다.

- 근거: `docs/diagnostics/umeda-store-signage/worker/umeda-pois-district.osm.json`
  (© OpenStreetMap contributors, ODbL 1.0). 상호 문자열은 OSM 장부 후보, 색은 관찰 색계 근사다.
  상표 로고 도형·사진 픽셀은 없으며 공식 사진 외관(`official-appearance*`)과 별도다.
- 설치 높이(보행면 +3.0m)·폭·정면 방향은 **추정**이고 고층 벽면에 낮은 점포 간판이 떠 보일 수 있다.
  건물 이름·영업 상태의 현재성은 검증하지 않았다.
- 원자성: 정의/원점/region 불일치 또는 유효 지면 0개이면 그룹이 비어 절차형 외관 그대로 남는다.
