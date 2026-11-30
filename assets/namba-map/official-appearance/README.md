# Official CityGML appearance — three existing Umeda buildings only

These are runtime-ready assets, not the complete official texture dataset. `bindings.json` contains 1,102 exact current-map surface bindings for the three GML IDs below. The original JPEGs are copied without cropping, resampling, color adjustment, or recompression. No nearby building or not-yet-built 3 km expansion building is assigned an image.

## Integration contract

```js
import {createOfficialAppearance} from './namba-official-appearance.mjs';
const bindings = /* parsed assets/namba-map/official-appearance/bindings.json */;
const textures = new Map();
// The caller loads these paths with THREE.TextureLoader; omit failed/undecoded images.
// new Set(Object.values(bindings.buildings).map(b => b.imagePath)) lists exactly three paths.
const official = createOfficialAppearance({bindings, textures});
// After each surfaceGeometry(surface.rings), before sky/procedural fallback:
if (!official.addSurface(building, surface, geometry)) {
  // Pass the SAME, untouched geometry to the existing fallback.
}
scene.add(official.finish());
```

- **`textures` is a `Map<string, THREE.Texture>` only**, keyed by the exact project-relative `imagePath`. Values must be loaded Three textures with positive image width/height. The factory does not fetch JSON or images. Missing images affect only their own surfaces; those surfaces return `false` and remain available to the caller's normal fallback. The runtime never fetches investigation files under `docs/`.
- Schema: `{version:1, buildings:{[gmlId]:{imagePath, surfaces:{[sourceId]:{rings,uv}}}}}`. `rings` are the complete ordered current-map double-precision `[x,y,z]` corner arrays, including closing duplicates and holes. `uv` contains the corresponding original CityGML `[u,v]` pairs in the same per-ring order. Polygon IDs are the current `surface.sourceId`. The detailed LinearRing IDs, source coordinates, licenses and ZIP member evidence remain in the offline source mapping/ledger; they are not duplicated in the runtime payload.
- Matching requires exact `gmlId`, `sourceId`, ordered double-precision rings, and every actual non-indexed Float32 triangle corner in production order. Original corner indices travel through the same ring cleanup, Newell normal, dominant-axis projection, hole triangulation and winding correction as `surfaceGeometry`. UVs are never recovered through a Float32-position-key lookup. Incompatible closing/adjacent UV seams, invalid UVs and geometry/order mismatches return `false` without changing or disposing the geometry.
- A `true` result transfers geometry ownership to this module; it replaces **only** the UV attribute. `finish()` concatenates accepted position/normal/UV arrays per original image and disposes each consumed input geometry once. A `false` result transfers no ownership. `finish()` is idempotent; calling `addSurface` after finish throws. Duplicate accepted GML/polygon IDs are rejected without touching the second geometry.
- One mesh and one `MeshStandardMaterial` per used original JPEG; no per-surface mesh or texture clone. Material parameters: `roughness=.85`, `metalness=0`, no emissive map or emissive contribution. Accepted maps are configured once as sRGB with normal Three image `flipY=true`. Existing positions, normals, triangle count, holes and lighting behavior are preserved; photo lighting baked into the atlas is not removed.
- `stats`: `{attemptedSurfaces,consumedSurfaces,fallbackSurfaces,batches,byBuilding:{[gmlId]:{consumedSurfaces,fallbackSurfaces,triangles,reasons}}}`. Global fallback includes unrelated buildings; `byBuilding` lists only IDs present in the bindings. `batches` is final after `finish()`. Final geometry `userData.sourceRanges` records `{gmlId,sourceId,kind,start,count}` in **vertices**, not float-array offsets. Mesh `userData.imagePath` identifies its original JPEG.
- On scene teardown, the caller disposes final group geometry/materials and manages the input texture cache lifecycle. The module does not dispose textures owned by the caller.

## Verified scope / explicit missing surfaces

| Current Umeda GML ID | Original image | Consumed / current surfaces | Unbound fallback |
|---|---|---:|---:|
| `bldg_9dcffdb5-9431-4650-951e-7f7c715e28a9` | `umkt018.jpg` | 1,056 / 1,157 | 101 |
| `bldg_e823e6e5-24b1-47a3-9bf5-f4ceba4b43af` | `umkt006.jpg` | 41 / 42 | 1 |
| `bldg_a18409c2-096f-4865-b9c7-24f149057635` | `umkt012.jpg` | 5 / 8 | 3 |

All 105 unbound surfaces remain visible via the caller's existing fallback. In particular Sky `poly_UMKT018_p298_25` has no binding and must not disappear; the CPU hole regression uses the actually bound roof `poly_UMKT018_p298_40`. Original atlases also contain gray/black unused areas. Official photo presence does **not** establish current appearance, complete fronts/all floors/all sides, or visual approval.

Rebuild offline: `python3 -B tools/build_official_appearance.py`.
CPU tests only: `node --test tests/namba-official-appearance.test.mjs`.
CPU per-ID evidence: `node docs/diagnostics/official-appearance-runtime/verify-runtime.mjs`.

The builder validates individual source GML/mapping/JPEG SHA-256, CRC32 and byte counts, the investigation's `sourceAndAssetChecksPassed`, the byte-exact official Osaka license README and exact-file provenance rows. It deliberately does not require the investigation's global `passed`: unrelated protected-manifest drift is not source corruption. It never rewrites that investigation, its baselines, the original map/GML, shared entry, manifest or NOTICES.

## Attribution and redistribution

Source: **大阪府大阪市 / Project PLATEAU, 3D都市モデル（Project PLATEAU）大阪市（2025年度）**.

- Dataset: https://www.geospatial.jp/ckan/dataset/plateau-27100-osaka-shi-2025
- Selected license: **CC BY 4.0**, https://creativecommons.org/licenses/by/4.0/
- Official archive: https://assets.cms.plateau.reearth.io/assets/10/a0aecb-67d1-4463-92d5-d67c99f3b8b6/27100_osaka-shi_city_2025_citygml_1_op.zip
- Original image members: `udx/bldg/52350349_bldg_6697_appearance/{umkt018,umkt006,umkt012}.jpg`.
- Original source GML member: `udx/bldg/52350349_bldg_6697_op.gml`.
- Processing: original JPEGs copied byte-for-byte; CityGML Polygon/LinearRing UVs extracted, selected by exact current-map building/polygon IDs, coordinates transformed to the existing game projection/vertical datum, and reduced to runtime bindings. Mesh UV order is adjusted to the unchanged original production triangulation. This derived data/code is not a new official government product or endorsement.
- `2025` is the dataset label, not an asserted photograph date. The source appearance CSV describes 2020/2021 aerial photographs but does not assign a year to these individual buildings; exact capture dates are unconfirmed. Trademarks/statutory/other third-party rights are separate from the selected data license.

### Text to append to the shared NOTICES (integration owner only)

> 大阪府大阪市 / Project PLATEAU「3D都市モデル（Project PLATEAU）大阪市（2025年度）」を利用しています。出典: https://www.geospatial.jp/ckan/dataset/plateau-27100-osaka-shi-2025 。ライセンス: CC BY 4.0 https://creativecommons.org/licenses/by/4.0/ 。`assets/namba-map/official-appearance/umkt018.jpg`, `umkt006.jpg`, `umkt012.jpg` は公式 CityGML 配布物の原画像を無変換で複製したものです。`bindings.json` は原データから建物・Polygon ID、座標、UVを抽出し、ゲームの既存座標系へ変換・対象面に限定した加工データです。描画用UV順序のみを既存の三角形順に対応させ、原形状・法線・開口は変更していません。本加工物は国・自治体による新たな公式成果物や推奨を示すものではありません。

File bytes/SHA-256 and complete consumed/unbound polygon IDs are in the separate CPU diagnostic artifact `docs/diagnostics/official-appearance-runtime/verification.json`. The integration owner must register the module and all four runtime data/image files in the shared public manifest with source/license/bytes/SHA, and append the notice above. This task does not publish or modify shared release files.
