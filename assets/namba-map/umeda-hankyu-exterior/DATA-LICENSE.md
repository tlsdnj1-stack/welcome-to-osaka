# 원기하·OSM 파생 데이터 고지

大阪市 3D都市モデル（Project PLATEAU・2025年度）を加工して作成（加工者：town-shop）。

- 출처: https://www.geospatial.jp/ckan/dataset/plateau-27100-osaka-shi-2025
- 정책: https://www.mlit.go.jp/plateau/site-policy
- 원 GML: `districts/sources/plateau-2025/udx/bldg/52350349_bldg_6697_op.gml`
- SHA256: `1d4238ea5923cf0cc34dde79cfe4d64ec8d96e3d2593bec2fab28a5fb34f7175`
- 가공: `大阪梅田駅` 한 동의 571 ordered ring 변환 검사, 동벽/인접 출입구 벽 두 면 추출, 원본 EPSG:6697 ring 보존, 기존 공통 origin·datum 투영. 원본 571면은 교체·삭제하지 않아.

`exterior.json`/`binding.mjs`의 source/registration 원기하·위치 파생 필드는 프로젝트 기존 선택과 동일하게 ODbL 1.0 고지를 유지해.
https://opendatacommons.org/licenses/odbl/1-0/

OSM 파생 위치: © OpenStreetMap contributors, ODbL 1.0.
https://www.openstreetmap.org/copyright

OSM 원문/응답 해시는 `assets/references/umeda-hankyu-exterior/`에 보존했어. 건물 way `139168082` v37, 외곽의 출입구 node `6333103882` v2를 분리해서 기록했어. OSM 편집일은 사진 촬영일이 아니고 측량 정확도도 보장하지 않아.

사진 세 파생 PNG는 별도 CC0-1.0이며 `CREDITS.md`에 저자·촬영일·원본/파생 SHA·변경을 연결했어. 공식 지도와 매장 자료는 참고 전용이며 runtime 텍스처가 아니야. 창작 factory 코드에 ODbL을 일괄 적용하지 않아.
