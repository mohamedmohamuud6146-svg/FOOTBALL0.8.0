# Football AI Report — Cartoon Football

## Status

| System | Status | Notes |
| --- | --- | --- |
| Locomotion Speed & Acceleration Curves | `COMPLETED AND TESTED` | Rebalanced `src/game/movementPhysics.ts`; 99 PAC vs 75 PAC tested within realistic `1.07x–1.18x` sprint ratio with fatigue decay. |
| Contextual Defender Pressure (7 Levels incl. `NONE`) | `COMPLETED AND TESTED` | `evaluateDefenderPressure` in `src/game/physicalDuelEngine.ts` wired into `src/game/engine.ts` ball-carrier locomotion. |
| Attacker Resistance & Shielding Response | `COMPLETED AND TESTED` | Strength/shielding matchup sets `attackerResisted`, `speedMult`, `freedomMult`, `dribbleErrorAdd`, and `shotDispersionAdd`. |
| Smart One-Two Passing Runs (`oneTwoRunnerId`) | `IMPLEMENTED BUT NOT FULLY TESTED` | Live `src/game/engine.ts` checks `isPassingLaneOpen` (with `{ x, z, isGK }`) and redirects blocked runners diagonally into open pockets. |
| Existing Team Spacing, Player AI & Defensive AI | `COMPLETED AND TESTED` | `src/game/teamSpacingAI.ts`, `src/game/playerAI.ts`, `src/game/defensiveAI.ts` preserved; `aiOverhaulVerification.test.ts` (20 tests) passes. |
| Decoupled 13-System Simulation Pipeline | `COMPLETED AND TESTED` | `src/game/simulation/` (21 files) runs deterministic 22-player 600-tick match (`fullPipeline.test.ts`), separate from live `src/game/engine.ts`. |
| Live Multi-Match Human-vs-AI Emergent Playtesting | `IMPLEMENTED BUT NOT FULLY TESTED` | Needs extended human playthroughs across all difficulty tiers. |

## Contextual Defender Pressure Levels

Implemented in `DefenderPressureLevel` (`src/game/physicalDuelEngine.ts`):
- `NONE`
- `LIGHT_PRESSURE`
- `CLOSE_TRACKING`
- `SHOULDER_PRESSURE`
- `AGGRESSIVE_CHALLENGE`
- `DOUBLE_TEAM`
- `EMERGENCY_CHALLENGE`

Verified in `tests/simulation/aaaGameplayOverhaul.test.ts`:
- Far defender (`10m`) triggers `NONE`.
- Shielding high-PHY attacker against lighter adjacent defender triggers `SHOULDER_PRESSURE` with `attackerResisted === true`.
- Two close defenders trigger `DOUBLE_TEAM`.

## Movement Physics Balancing

In `src/game/movementPhysics.ts` (`derivePlayerPhysicsProfile`):
- Sprint speeds separate elite sprinters (`99 PAC`) from midfielders (`75 PAC`) without unrealistic bullet-like multipliers.
- Fatigue reduces sprint speed meaningfully (`stamina = 25` drops below `92%` of fresh `stamina = 95` speed).
- Existing acceleration/deceleration and smooth angular turning (`stepAngleSmooth`, `calibrateAnalogInput`) are preserved.

## Note on Engine Dual-Structure

The rendered match runs directly through `src/game/engine.ts` (which calls `goalkeeperEngine.ts`, `physicalDuelEngine.ts`, `movementPhysics.ts`, and `tacticsSystem.ts`). The decoupled `src/game/simulation/` directory (`SimulationCoordinator.ts`, `FootballAISystem.ts`, `GoalkeeperSystem.ts`, etc.) is exercised separately by unit/integration tests and is **not** yet the sole backend driving the live 3D canvas.
