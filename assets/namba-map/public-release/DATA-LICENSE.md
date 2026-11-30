# 공개본 가공 지도 데이터 · ODbL 1.0

이 디렉터리의 고지는 다음 네 전체 데이터베이스에 적용돼.

- [map-data.json](../map-data.json): PLATEAU 건물·도로·지형과 OSM 도로·수면·교량·장소 속성을 결합한 공개본의 전체 지도 데이터.
- [riverwalk-surfaces.json](../riverwalk-surfaces.json): OSM 자료에서 가공한 공개본의 전체 강변 노면 데이터.

- [arcades.json](arcades.json): PLATEAU 구조물 ID 선택과 추정 보행 개구부 높이의 전체 보정 데이터.

- [exteriors.json](../glico-100m/exteriors.json): 글리코100m 101동의 공식 벽면·층별 구획과 시설 원자료 ID를 연결한 전체 파생 도안 데이터. 실제 입점·층수·재료는 승인된 추정이며 원본 지도 SHA와 벽면 ID를 보존해.

**© OpenStreetMap contributors** · https://www.openstreetmap.org/copyright

**大阪市 3D都市モデル（Project PLATEAU・2025年度）を加工して作成（加工者：town-shop）**

공식 데이터셋: https://www.geospatial.jp/ckan/dataset/plateau-27100-osaka-shi-2025

PLATEAU 이용 조건: https://www.mlit.go.jp/plateau/site-policy/ . 공식 원자료의 CC BY 4.0 표기를 지우지 않고, 배포 README와 공식 정책이 허용한 ODbL 이용 경로를 선택했어.

위 네 가공 데이터베이스는 **Open Data Commons Open Database License (ODbL) 1.0**으로 제공해.

**라이선스 전문: https://opendatacommons.org/licenses/odbl/1-0/**

변경·추가 내용은 범위 추출, 좌표 변환, 면 삼각분할, PLATEAU/OSM 결합, 도로·강변 노면 드레이프, 교량 표고와 수위 재구성이야. 개별 출처·SHA256·원전 연도·추정과 불일치 정보는 데이터 내부 metadata에 남아 있어. 제공기관이 이 가공 게임을 제작하거나 승인한 것처럼 표시하면 안 돼.

파생 데이터베이스나 그 화면·게임을 공개 이용할 때 수신자가 전체 기계판독 데이터 또는 모든 변경 내용에 접근할 수 있게 해야 해. 이 패키지는 실제 사용한 네 전체 JSON을 함께 제공하는 방식을 써. 웹 배포 때 네 파일을 로그인·추가 요금 없이 다운로드할 수 있게 유지해. 출처·저작권·ODbL 고지를 제거하거나 데이터에 ODbL 권리를 막는 별도 조건을 붙이면 안 돼.

측량·항법·안전 용도가 아니며 현재 모든 건물·층·점포 상태의 보증이 아니야. 게임 코드·재질까지 이 데이터 라이선스로 일괄 변경되는 건 아니야. 상세 출처·자료별 조건은 [PUBLIC-NOTICES.md](../../../PUBLIC-NOTICES.md)에 있어.
