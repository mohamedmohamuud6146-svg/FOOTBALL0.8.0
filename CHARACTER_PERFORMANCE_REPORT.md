# Character & Gameplay Performance Report

## 1. Real-Time Optimization Strategy (Zero Frame-Loop Heap Allocations)
- **Zero-Allocation Frame Loop**: `updateVisuals()` in `src/game/engine.ts` computes Foot-IK grounding (`solveFootIKAndGrounding`), eye tracking + facial expressions (`updateFacialExpressionAndEyeTracking`), cloth hem sway (`applyDynamicClothingPhysics`), and LOD switching (`applyCharacterLodTier`) using scalar primitives only—no `THREE.Vector3`, array literals, or object graphs allocated per frame.
- **3-Tier Character LOD**:
  - **HIGH (`< 24m`)**: Full facial features (eyes tracking the ball, dynamic brow/mouth expressions), secondary cleat/detail geometry (`lodDetailGroup`), and dynamic cloth hem sway.
  - **MEDIUM (`24m – 56m`)**: Facial expression & eye tracking remain active; fine high-frequency boot sub-details hidden (`lodDetailGroup.visible = false`).
  - **LOW (`>= 56m`)**: Skips eye/expression & cloth-hem calculations cleanly (`facialDetailGroup.visible = false`, `lodDetailGroup.visible = false`) while preserving full skeletal limb locomotion and Foot-IK grounding.
- **Instanced Anatomical Stadium Crowd**: Stadium spectators render using a composite anatomical `LatheGeometry` profile (hips -> torso -> shoulders -> neck -> head) batched into a single `THREE.InstancedMesh` draw call (`MAX_CROWD` instances) per stadium build.

## 2. Automated Verification Targets
- All 22 players complete full per-frame Foot-IK, LOD resolution, facial expression evaluation, eye gaze calculation, and clothing sway updates well inside a **< 2.0 ms** CPU budget per tick.
- Ground anti-slip verification guarantees `minFootHeightM >= 0` across stride flexion angles so cleats never sink below the pitch surface (`y = 0`).
- Dribble responsiveness, goalkeeper shot-reaction delay (`0.03s – 0.14s`), dive reach (`2.32m`), and corner-byline cross decisions are verified in `src/__tests__/realisticCharacterAndGameplay.test.ts`.
