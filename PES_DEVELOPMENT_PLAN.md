# PES-Style Realism Development Plan — Cartoon Football

Persistent roadmap maintained across development turns to evolve **Cartoon Football** toward PES / eFootball-level tactical realism and match feel.

## Phase 1 — Clean Broadcast Screen & No Floating Names (Completed)
- [x] Remove floating player names from above heads (both 3D sprites and projected DOM labels in `engine.ts` and `MatchHUD.tsx`).
- [x] Strip match HUD clutter during live play so only the compact score/clock bug and bottom player name bar remain visible (power gauge appears only while charging).
- [x] Relocate quick in-match controls (Tactic, Mentality, Offside Trap, Weather, Camera, Suggested Sub) neatly inside `PauseHub.tsx` so nothing is lost.

## Phase 2 — Tactical Pacing & Realistic Defending (Completed)
- [x] Slow down non-sprint walk/jog movement (`src/game/movementPhysics.ts`) while keeping Sprint burst snappy and stamina-dependent.
- [x] Strengthen frontal defender pressure, slow-down, and dribble error (`src/game/physicalDuelEngine.ts`).
- [x] Tighten AI defender jockey distance, solid player-to-player collision impulse damping, standing tackle reach, and ball-winning rates (`src/game/engine.ts`).
- [x] Angle defending midfielders/fullbacks slightly toward the goal-side interior channel during counter-attack recovery runs (`src/game/engine.ts`).

## Phase 3 — Shooting, Placing (Finesse/Curl) & Goalkeeper Mastery (Completed)
- [x] Upgrade `isFinesse`, `isTrivela`, and `isBlitzCurler` curl spin, placement elevation, and defender-pressure dispersion (`src/game/engine.ts`).
- [x] Upgrade 12-attribute GK positioning tolerance, close-range reflexes, central-shot reliability, and 6-yard cross-claiming (`src/game/goalkeeperEngine.ts`, `src/game/engine.ts`).
- [x] Add wet-surface (`RAIN`/`SNOW`) GK heuristics favoring decisive punches/parries, slick skidding rebounds, and realistic error rates (`src/game/goalkeeperEngine.ts`, `src/game/engine.ts`).

## Phase 4 — Passing Intelligence & Team Movement (Completed)
- [x] Calibrate through-ball speed/weight vs receiver distance so long balls drop cleanly into runner stride without over-rocketing to the keeper (`src/game/engine.ts`).
- [x] Add realistic weak-foot passing dispersion penalty when using the weaker foot without passing traits (`src/game/engine.ts`).
- [x] Expand automated off-ball decoy runs (third-man runs, overlapping fullbacks pulling CBs wide, `SPACE_CREATOR` striker decoys in `src/game/teamSpacingAI.ts`).

## Phase 5 — Physical Duels, Set Pieces & Referee Realism (Completed)
- [x] Upgrade free-kick walls to 4-man shoulder-to-shoulder walls on close central free kicks (< 24m) with higher synchronized vertical jump (`src/game/engine.ts`).
- [x] Wire arm/forearm capsule approximation for realistic handball evaluation where appropriate (`evaluateHandballViolation` in `src/game/aerialAndContact.ts` wired into `src/game/engine.ts`).
- [x] Balance foul frequency over full 90-minute simulated matches (calibrated yellow/red severity weights in `src/game/physicalDuelEngine.ts`).

## Phase 6 — Architecture Unification & QA (Ongoing)
- [ ] Gradually consolidate duplicated physics helpers between `src/game/engine.ts` and `src/game/simulation/`.
- [ ] Interactive browser match QA covering every animation blend, celebration, camera angle, and mobile touch layout.
- [ ] Real low-end mobile WebGL frame-time profiling and Windows Electron CI packaging.
