# 난바 실제 점포 간판 (namba-store-signage)

`createMitejimaStoreSignage`(공유 렌더: `../mitejima-store-signage/index.mjs`)에 난바 정의를 물려 쓰는
데이터 팩이다. 배치는 `python3 -B tools/build_mitejima_store_signage.py namba`로 재현되고 원본 응답은
읽기 전용이다.

- 원본은 © OpenStreetMap contributors, ODbL 1.0이다. 상호는 유일한 건물 윤곽 또는 동일한 OSM 건물 way에 연결하고, 지하·상층·실내·면 불명·겹침은 제외한다. 간판을 붙일 벽과 높이는 별도로 검사한다.
- HANATABI BI KOKUSAI, 8910, 大通国際는 기록한 사진 시점의 도로 쪽 간판을 참고했다. HANATABI의 두 셔터와 프레임, [大通国際의 셔터·문·상층 난간](https://www.google.com/maps/@?api=1&map_action=pano&pano=FbPSEBFK7Pqf62tDTY9_vg&heading=35&pitch=6&fov=76)은 입체 부품으로 표시한다. 실제 사진이나 상표 파일은 이 데이터로 배포하지 않는다.
- `photo-front`와 `osm-building`을 구분한다. 설치 치수는 추정이고 현행 영업 여부는 확인하지 않았다. 기타 기존 전용 조형은 별도다.
- 원자성: 정의/원점/region 불일치 또는 유효 지면 0개이면 그룹이 비어 절차형 외관 그대로 남는다.
