# 御幣島駅 1번 출구 지상 모듈 (mitejima-station-exit1)

`createMitejimaStationExit1({sampleGroundHeight})`는 `assets/namba-map/mitejima-station/station.mjs`의
공유 빌더를 사용해 **원본 OSM 좌표에 배치된 `THREE.Group`**을 만든다. 배치 정의는
`python3 -B tools/build_mitejima_station_exit1.py`로 재현되며 원본 OSM·조사 스냅샷은 읽기 전용이다.

- 입구 노드 `2869989494`(`railway=subway_entrance`, `ref=1`)의 `[-4160.061112519073,-4721.5398360002]`,
  지붕 way `1073078463`(`building=roof`)의 7.6906×3.6943m 근사 평면 span을 사용한다. 회전 0·축척 1.
- 2호 출구와 반대로 **입구가 서쪽(-X)·지붕이 동쪽(+X)**이다(`inwardAxisXZ:[1,0]`). 계단 방향은
  2023년 사진에서 추정한 것으로 실측 방위가 아니다(`stairAxisSurveyed:false`).
- 역명판(御幣島駅 / みじま Mitejima Station)과 파란 1번 표지는 [2023-02-26 사진
  (Mister0124, Commons, CC BY-SA 4.0)](https://commons.wikimedia.org/wiki/File:JR_West_Mitejima_Station_Exit_1.jpg)에서
  **판독한 문자와 색만** 옮긴 것이다. 런타임 canvas로 문자를 다시 그렸고 사진 픽셀·파생 텍스처를 복사하지
  않았으며(`photoCopied:false`) 설치 높이·위치는 추정이다. 사진은 2023년 촬영이라 현행 외관을 검증하지
  않는다(`currentAppearanceVerified:false`).
- 개찰 내부(CC0, 2026)·홈(CC0, 2026) 사진은 지하 시설이 실재하나 미제작임을 밝히는 근거로만 인용했다.
- 캐노피 underside·기둥 반경·기단 높이·난간 상단·8단 계단 규격·표지 치수는 모두 `estimates`로 표기한
  추정이다. B1 이후 계단/참/개찰구/플랫폼/선로, 엘리베이터실, 2·3호 출구, 지붕 뒤쪽 구조는 제작하지 않았다.
- 충돌/지면 계약은 2호 모듈과 동일하다: `requiredGroundCutout` 파생 절개, tread 8개 지지면, 입구·하부 끝
  안전 경계 2개. `walkableExitComplete:false`는 지하 보행 완료가 아니다.

원자료: OSM way `1073078463` full © OpenStreetMap contributors, ODbL 1.0. SHA는 `placement.mjs`에 있다.
