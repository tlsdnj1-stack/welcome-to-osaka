# 御幣島 2호 지상 출입구 독립 모듈

`station.mjs`의 `createMitejimaStation({sampleGroundHeight})`는 **원본 좌표에 배치된 `THREE.Group`**을 반환해. DOM/Canvas/사진 텍스처를 사용하지 않고 실제 입체 부품을 만들어. 기존 원점 초안은 import하지 않아.

```js
import {createMitejimaStation} from './assets/namba-map/mitejima-station/station.mjs';
const exit = createMitejimaStation({sampleGroundHeight: district.walkableHeight});
scene.add(exit);
```

- sampler는 **생산 보행면의 최종 Y**를 반환해야 해. DEM에 임의 offset을 다시 더하지 마. sampler가 없거나 결과가 비유한/`null`이면 배치를 거절해. 모듈은 입구 한 점의 표고를 기준으로 수평 배치하며, 기단/타일 전체를 지형에 변형하는 모델은 아니야.
- 루트 XZ는 node `1996735353`의 `[-4186.685386449932,-4767.080706000308]`이야. 회전 0·축척 1, 동 +X/북 −Z이며 registry 표시 offset을 더하면 안 돼.
- 지붕은 way `1073078468`의 ordered ring 그대로야. 7.9195312736×2.4739620005m는 근사 투영 평면 span이고 실측 규격이 아니야. 지붕은 입구에서 **−X(서쪽)**으로 뻗어. 입구는 동쪽에 열려 있고 바깥 법선은 +X야. 이 축을 실제 계단 실측 방위라고 부르지는 마.
- `placement.mjs`는 `python3 -B tools/build_mitejima_station.py`로 재현해. 빌더는 원 OSM·기존 후보를 읽고 이 폴더의 배치 정의만 써.
- 지붕, 사진으로 확인한 전면 갈색 기둥 2개·타일 기단·난간·부분 계단·점자블록·천장등·난간 표지 `2`를 포함해. 표지는 판독한 숫자 2의 단순화한 **3D 윤곽**이야. 역명/로고/노선 문자를 창작하지 않아. 높이·두께·기단·계단 규격/개수·표지 설치면/치수는 추정이야.

## 충돌 및 지면 계약

`exit.userData.collision`에는 다음이 있어.

- `obstacles`: 실제 생성 부품 bounds에서 계산한 월드 XZ 다각형·minY/maxY. 기단 2개, 전면 기둥 2개, 측면 상부 난간 2개야. 플레이어 반경을 포함한 확장은 소비자가 해야 해.
- `barriers`: 입구/부분 계단 끝의 월드 선분·Y 범위. **보이지 않는 안전 경계**이고 현장 시설을 주장하는 geometry가 아니야.
- `stairSupports`: 실제 tread 8개의 월드 XZ bounds와 표면 Y야. B1 참·도착점이 아니야.
- `walkable:false`, `registeredInProduction:false`는 초기 상태야. 이 데이터만 있다고 생산 controller에 등록됐다는 뜻이 아니야.

`exit.userData.integration.requiredGroundCutout`은 추정 계단 개구부의 월드 다각형을 제공해. 원본은 수정하지 말고 **런타임 파생 geometry**에서 DEM 및 겹치는 공식 도로·기타 노면을 함께 잘라야 해. CPU에서는 원본 DEM이 실제로 계단을 덮는 것을 확인했어. 그 전에는 입구 안전 경계를 유지하고 내려갈 수 있게 등록하지 마. 지상 외장은 그대로 보일 수 있어도 계단 가시성/보행 완료와는 달라.

카메라 충돌에는 이 Group의 실제 메시를 probe 대상으로 넘겨. 난간·기둥·캐노피를 원본 건물 footprint 충돌만으로 대신하지 마. 루트를 부모 transform으로 다시 옮기면 이미 계산된 월드 충돌 메타데이터도 달라지니, 지도 identity 부모에 놓고 후속 이동/회전을 금지하거나 소비자에서 같이 변환해야 해.

## 근거·누락·권리

사진 2장은 원격으로 직접 확인하고 EXIF도 다시 읽었지만 촬영일·재배포권은 확인하지 못했어. 원본 사진 바이트는 저장하거나 런타임에 사용하지 않았어. HTTP Last-Modified와 OSM 편집일을 촬영/측량 날짜로 취급하지 마. `currentAppearanceVerified:false`, `runtimeApproved:false`, `fullEnvelope:false`를 유지해.

원자료에 없는 B1/B2 표고, 전체 계단/하부 참/플랫폼/선로, 엘리베이터실, 뒤쪽 지지/폐쇄 구조, 1·3호 출구는 만들지 않았어. 지붕 뒤쪽이 독립 시점에서 노출되는 것은 확인한 범위 밖을 채우지 않은 결과야.

- OSM 평면 배치 정의: © OpenStreetMap contributors, [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/), [출처/저작권](https://www.openstreetmap.org/copyright). 원본 API URL과 SHA는 `placement.mjs`에 있어. 공개 배포 시 파생 배치 데이터의 ODbL 제공·가공 고지를 소비 측 패키지에 연결해야 해.
- 모델/코드: 이 작업에서 작성한 절차형 근사 모델이며 별도 CC0/사진 재사용권을 주장하지 않아. 프로젝트의 코드/자산 정책을 따라.
- 사진 출처·촬영일 미확인 기록·CPU 점검 PNG: `assets/references/mitejima-station-verification/`.
- 검사/통합 장부: `docs/diagnostics/mitejima-station-integration/worker/`.

공유 entry/manifest/패키지에는 연결하지 않았어. 실제 생산 등록 담당자는 `station.mjs`, `placement.mjs` 두 런타임 파일과 vendor Three 의존성을 정확히 등록하고 별도 GPU/보행 시야 검사를 해야 해.
