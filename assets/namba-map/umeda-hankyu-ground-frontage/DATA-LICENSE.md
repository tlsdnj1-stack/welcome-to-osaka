# 원기하·OSM 파생 데이터 고지

大阪市 3D都市モデル（Project PLATEAU・2025年度）を加工して作成（加工者：town-shop）。

- 출처: https://www.geospatial.jp/ckan/dataset/plateau-27100-osaka-shi-2025
- 정책: https://www.mlit.go.jp/plateau/site-policy
- 원 GML: `districts/sources/plateau-2025/udx/bldg/52350349_bldg_6697_op.gml`
- SHA256: `1d4238ea5923cf0cc34dde79cfe4d64ec8d96e3d2593bec2fab28a5fb34f7175`
- 가공: 한큐역 LOD2 571 ordered ring 대조, 등록된 동측 signWall 하나에 관찰 조각 부착. 북측 입구 벽은 인접성 참고만. 원본 geometry·footprint·개구부는 수정하지 않아.

`frontage.json`/`binding.mjs`의 source/registration 위치·원기하 파생은 프로젝트 기존 선택과 동일하게 ODbL 1.0 고지를 유지해.
https://opendatacommons.org/licenses/odbl/1-0/

OSM 위치 파생: © OpenStreetMap contributors · ODbL 1.0.
https://www.openstreetmap.org/copyright

OSM way `139168082` v37 및 node `6333103882` v2의 원문은 기존 `assets/references/umeda-hankyu-exterior/`에 보존되어 있어. OSM 편집일과 사진 촬영일/측량 정확도는 별개야.

실제 외부사진과 파생 PNG는 별도 CC0-1.0이야. 저자/촬영일/변경/원본·PNG·RGBA·mask SHA는 `CREDITS.md`에 연결했어. 기존 실내 study 사진·공식 도면을 runtime texture로 쓰지 않았어. 창작 코드에 ODbL을 일괄 적용하지 않아.
