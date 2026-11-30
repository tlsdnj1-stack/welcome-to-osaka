# 한큐 동측 지상부 — 독립 관찰 조각 모듈

`createUmedaHankyuGroundFrontage`는 기존 `hankyuExterior`에 더하는 **부분 사진/입체**야. 실제 `signWall` 하나의 district-source XYZ에만 붙고, 북쪽 다른 점포·기존 실내 study는 쓰지 않아.

## 제작한 범위

- NatsuTV `阪急大阪梅田駅全景.jpg`, **2025-06-15 17:35:34**, CC0-1.0, 원본 4032×2268.
- 관찰 가능한 벽돌/상부 창열, 유색 storefront 띠·붉은 차양, 위쪽 lintel과 남측 jamb 일부만 실제 PNG로 남겼어.
- 입체는 **세로 창틀의 확인 가능한 짧은 5구간, 차양 전면 2구간, 남측 문틀 1구간, 상부 lintel 2구간**이야. 깊이 0.07–0.20m와 치수는 추정이야.
- 가로등 기둥·속도표지·차량·사람·하부 유리/실내와 좌측 다른 평면의 돌출 간판은 alpha=0이야. 숨은 글자를 메우거나 낮은 점포 전체를 복구하지 않아. 투명부는 원본 벽이 그대로 보여.
- `frontage.json`의 `observation`에 원본 픽셀 keep/exclude polygon, 원근변환, 기하 근거 사각형, 안전/가림 샘플이 있어. `observed-ground-frontage-mask.png`는 실제 alpha와 같아.

## 정확한 면 / 높이

원 건물 `bldg_8e4695fb-0c30-41d2-bd5e-37f2b10c467e` LOD2 **571면**, 대상은 `poly-02fa4180-1494-448b-8030-9e7f104c5a00`의 ordered ring이야. 원 GML 571면 투영을 재검사했어. 북측 `poly-11474315-d579-48f3-b905-704eeb32b7af`는 지상 입구 인접 관계 **참고 전용**이야.

- 원본 바닥 Y는 **-4.0629**, 0이 아니야. 이 모듈의 chart는 U=6.3–21.3, Y=-3.85–3.85야.
- 사진-미터 chart는 부모의 검증된 `sanbangai` 사진 사각형을 아래로 연장한 **일관된 비례 추정**이지, 카메라 보정/정확 문 측량이 아니야.
- 부모가 원본 바닥까지 내린 양 끝 `ground-pier` 둘은 중복 제작하지 않아. 부모 상부 finish(Y≥4.75), 부모 간판 하단(Y≈3.997949), 상층 창틀과도 분리돼.
- 지리 부착 승인만 `placementVerified=true`야. 정확 개구부/현행/통행/실내/충돌/전체 외피 승인은 false, 전체 미술 승인 0·최종 QA 0/10 그대로야.

## 생산 통합 계약

```js
import {createUmedaHankyuGroundFrontage}
  from './assets/namba-map/umeda-hankyu-ground-frontage/factory.mjs';
// definition = frontage.json, textures[name] = TextureLoader로 디코딩 완료한 PNG texture
// sourceBuilding = 실제 활성 umeda raw building; sourceSurface는 반드시 그 배열의 실제 객체
const sourceSurface = sourceBuilding.surfaces.find(
  s => s.sourceId === definition.registration.signWall.sourceId);
const hankyuGroundFrontage = await createUmedaHankyuGroundFrontage({
  definition, textures, sourceBuilding, sourceSurface
});
if (!hankyuGroundFrontage.group.userData.fallback)
  districtGroup.add(hankyuGroundFrontage.group);
```

**반드시 await해.** 실제 decoded RGBA/alpha를 WebCrypto SHA256으로 검사해서 크기만 맞춘 가짜 texture·변조 마스크도 거절해. DOM에서는 같은 origin으로 로드된 HTMLImageElement를 Canvas2D로 읽고, CPU에서는 RGBA `UnsignedByte` DataTexture를 받아. WebCrypto/Canvas 읽기 실패도 빈 group으로 fallback해. 모든 검사가 끝나기 전에는 입체/사진 texture를 만들지 않아. `factory`는 검증한 RGBA 복사본으로 **소유 DataTexture**를 만들어 caller texture/바이트를 건드리지 않아.

- `group`은 이미 source XYZ야. `group.position`에 district origin/offset을 다시 더하지 마.
- 기존 생산 handle **`hankyuExterior`는 그대로 두고**, 신규 handle은 `hankyuGroundFrontage`로 분리해.
- 원본 571면을 전부 평소대로 생성해. `addSurface()`는 항상 false, `originalGeometryConsumed=0`이야. footprint/collision/GML/DEM/도로를 수정하지 마.
- 근거/definition/ordered ring/사진 또는 alpha 중 하나라도 실패하면 **사진과 모든 추정 입체가 함께 빈 group**이야. 원본 일반 벽만 남겨.
- 필요 runtime 파일: factory.mjs, binding.mjs, frontage.json, observed-ground-frontage.png. mask PNG와 CREDITS/DATA-LICENSE도 provenance/고지로 같이 패키징해.
- shared runtime/manifest/registry/policy/PUBLIC-NOTICES와 패키지는 이 작업에서 바꾸지 않았어. manifest SHA 등록·실제 UI/GPU/야간 감광·해제 시 소유 material/geometry/texture dispose는 통합 담당 영역이야.

## 재생성 / 전용 CPU

```sh
python3 tools/build_umeda_hankyu_ground_frontage.py
python3 -m unittest discover -s tests -p test_umeda_hankyu_ground_frontage.py -v
node docs/diagnostics/umeda-hankyu-ground-frontage/cpu-probe.mjs
python3 docs/diagnostics/umeda-hankyu-ground-frontage/render_cpu.py
```

권리/원본 SHA/571 ordered ring/관찰 mask를 모두 확인한 뒤 출력해. Python 기본/-O/-OO 재생성은 바이트 동일이야. 이 작업은 CPU 전용이며 GPU·전체 맵·실제 보행/실기기·현재 외관을 확인하지 않았어.
