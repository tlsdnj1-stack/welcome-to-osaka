# 한큐 동남측 동벽 — 독립 지리 부착 모듈

`createUmedaHankyuExterior`는 **district 원본 XYZ**에 붙는 부분 외부 간판/창틀/기둥 factory야. 기존 `umeda-hankyu-entrance` 실내 study는 읽기 전용으로 보존했어. 원점 study를 지도에 옮기거나 배치 flag를 강제하지 않아.

## 정확히 붙는 대상

- 원 건물 `bldg_8e4695fb-0c30-41d2-bd5e-37f2b10c467e`, GML 이름 `大阪梅田駅`, LOD2 **571면**.
- 간판 relief: 동남 모서리에서 북쪽으로 뻗는 동벽 `poly-02fa4180-1494-448b-8030-9e7f104c5a00`.
- 인접 지상 주출입구: OSM node `6333103882` (`34.7045728,135.4991269`, `entrance=main`), 한큐역 way `139168082`의 실제 외곽 정점. 해당 점은 다음 북측 벽 `poly-11474315-d579-48f3-b905-704eeb32b7af`와 **0.8500060524786406m** 떨어져 있어.
- 사진의 `34.704281,135.499297`은 **카메라 위치**이지 위 출입구가 아니야.
- 외부 사진: NatsuTV `阪急大阪梅田駅全景.jpg`, **촬영 2025-06-15 17:35:34**, CC0. 촬영일·저자·권리를 같은 imageinfo 항목으로 검증했어. `CREDITS.md`에 원본/파생 SHA가 있어.

이는 **외벽 면 수준의 지리 대응**이야. 간판 rectangle/깊이·창틀·기둥 치수는 사진 비례 추정이고, 정확한 문 개구부/실측 위치를 인증하지 않아. 원본 벽을 제거하거나 개구부를 뚫지 않아. 현재 외관/전체 외피/통행·충돌 검증은 false야.

## 통합 계약

```js
import {createUmedaHankyuExterior} from './assets/namba-map/umeda-hankyu-exterior/factory.mjs';
// definition = exterior.json; sourceBuilding = 실제 활성 umeda raw 건물.
const sourceSurface = sourceBuilding.surfaces.find(
  s => s.sourceId === definition.registration.signWall.sourceId);
// textures: definition.panels의 name으로 묶은 세 실제 PNG.
// TextureLoader로 로딩 완료한 HTMLImageElement Texture, 또는 RGBA DataTexture만 받아.
const facade = createUmedaHankyuExterior({definition, textures, sourceBuilding, sourceSurface});
if (!facade.group.userData.fallback) districtGroup.add(facade.group);
// 기존 source building의 571면을 평소처럼 전부 생성해. addSurface()는 항상 false.
// group.position이나 district origin을 다시 더하지 마: 이미 source XYZ에 놓여 있어.
```

- `binding.mjs`는 생성기가 고정한 ordered ring·사진 SHA·panels·지리 증거 계약이야. 임의 수정한 정의/사진 누락/미디코딩/원본 ring 누락·역전은 기둥과 철물까지 **빈 그룹**으로 생략돼.
- 입력 texture는 clone해서 sRGB/FrontSide/Basic/toneMapped=false로 사용해. 입력 texture·원본 geometry를 dispose/수정하지 않아.
- 성공 시 `placementVerified=true`는 고정 원본 외벽의 **지리 부착**만 뜻해. `runtimeIntegrated=false`, `currentAppearanceVerified=false`, `exactOpeningVerified=false`는 그대로야.
- 사진 전선/가로등 가림과 baked 조명은 남겨 뒀고, 숨은 글자를 합성하거나 인물을 벽에 복제하지 않았어.
- shared manifest/runtime/패키지 builder는 이 모듈을 자동 로딩하도록 바꾸지 않았어. 통합 담당자가 위 계약으로 연결해야 해.

## 재생성·CPU 확인

```sh
python3 tools/build_umeda_hankyu_exterior.py
python3 -m unittest discover -s tests -p test_umeda_hankyu_exterior.py -v
node docs/diagnostics/umeda-hankyu-exterior/cpu-probe.mjs
python3 docs/diagnostics/umeda-hankyu-exterior/render_cpu.py
```

생성기는 기존 읽기 전용 builder의 homography/project/571 ordered-ring 검사를 재사용하지만, 기존 `build()`는 실행하지 않아. 런타임 factory는 기존 study builder에 의존하지 않아. GPU/전체 맵/보행 실장면은 별도 검증이 필요해.
