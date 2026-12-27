# Realistic Human Footballers — Asset Compatibility & Rig Specification

## 1. Engine & Pipeline Continuity
- **Renderer / Engine**: Three.js (`MeshPhysicalMaterial` + `MeshStandardMaterial` PBR skin, eyes, kit hem, and turf lighting) inside React + TypeScript (`Vite`).
- **Build Targets Preserved**:
  - **Web / PWA**: `npm run build` (`vite build`)
  - **Windows Desktop (Electron)**: `dist:win` / `studio:electron`
  - **Android Mobile (Capacitor WebGL)**: `capacitor.config.ts`

## 2. Standard Anatomical Skeleton Hierarchy (`PlayerRig`)
Every character mesh built by `buildPlayerRig()` guarantees all 12 core bone handles consumed by `animationSystem.ts`, `customEngine.ts`, and `AnimationStudioScreen.tsx`:
1. `root` (`THREE.Group`) — pitch world transform & facing yaw
2. `body` (`THREE.Group`) — pelvis center of mass + Foot-IK ground anti-slip vertical offset
3. `torso` (`THREE.Group`) — chest, jersey hem (`jerseyHem`), shoulders, neck, fatigue lean
4. `head` (`THREE.Group`) — sculpted jaw/cheekbones/nose/ears, hair silhouette, and `facialDetailGroup` (`leftEye`, `rightEye`, `browRidge`, `mouthMesh`)
5. `leftArm` / `rightArm` (`THREE.Group`) — upper arm & sleeves
6. `leftForearm` / `rightForearm` (`THREE.Group`) — forearms & goalkeeper/winter gloves
7. `leftLeg` / `rightLeg` (`THREE.Group`) — quadriceps & shorts
8. `leftShin` / `rightShin` (`THREE.Group`) — calves, socks, ankle pitch, boots, and `lodDetailGroup`

## 3. Five Realistic Human Body Prototypes
| Prototype ID | Archetype | Key Proportions |
|---|---|---|
| `SPRINTER_LEAN` | Wingers & pace forwards | Narrow waist (`0.90x`), longer stride legs (`1.03x`), forward lean |
| `POWER_STRIKER` | Target forwards & center backs | Broad shoulders (`1.08x`), heavy thighs (`1.09x`) |
| `PLAYMAKER_BALANCED` | Technical midfielders & fullbacks | Upright balanced torso (`1.00x`), crisp pivot agility |
| `TOWER_KEEPER` | Goalkeepers | Broad shoulders (`1.09x`), extended arm span (`1.07x`), taller stance |
| `STOCKY_DRIBBLER` | Agile low-CG creators | Low pelvis center, thick calves (`1.08x`), tight turn base |

## 4. Custom Character & Custom Stadium JSON Schemas

### Custom Character JSON (`CustomCharacterProfile`)
```json
{
  "id": "p_st_1",
  "name": "Tariq Al-Noor",
  "nameAr": "طارق النور",
  "prototypeId": "SPRINTER_LEAN",
  "heightCm": 182,
  "weightKg": 76,
  "skinTone": "#d7a178",
  "hairStyle": "undercut",
  "hairColor": "#1c1917",
  "facialHair": "STUBBLE",
  "bootColor": "#0ea5e9"
}
```
Validated via `validateCharacterCompatibility()` and `parseCustomCharacterJson()` in `src/game/realisticCharacters.ts`. Height outside `155..212 cm` or weight outside `52..110 kg` is rejected automatically.

### Custom Stadium JSON (`CustomStadiumData`)
```json
{
  "id": "custom_stadium_example",
  "name": "Legends Arena",
  "nameAr": "ملعب الأساطير",
  "city": "Cairo",
  "cityAr": "القاهرة",
  "capacity": "75,000",
  "primarySeat": "#1d4ed8",
  "secondarySeat": "#facc15",
  "roofColor": "#111c32",
  "concreteColor": "#1e293b",
  "accentGlow": "#38bdf8",
  "turfTint": "#166534",
  "crowdColors": ["#1d4ed8", "#facc15", "#f8fafc"],
  "signature": "WEMBLEY_ARCH"
}
```
Supported 3D signatures: `LOUVERED_ROOF`, `WEMBLEY_ARCH`, `GLOW_SHELL`, `BOWL_RIM`, `RED_TRUSSES`, `SPIRAL_TOWERS`, `RETRACTABLE_DOME`, `COLOSSEUM_BOWL`, `MODERN_AERO`, `CYBER_NIGHT`, `CLASSIC_TRUSS`, `TRAINING_GROUND`.
