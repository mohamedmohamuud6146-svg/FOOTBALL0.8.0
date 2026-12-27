# Goalkeeper System Report — Cartoon Football

## Status

| Component | Status | File / Function |
| --- | --- | --- |
| 12-Attribute Goalkeeper Profile Derivation | `COMPLETED AND TESTED` | `src/game/goalkeeperEngine.ts` → `deriveGoalkeeperAttributes` |
| Ballistic + Magnus Curve + Topspin Impact Prediction | `COMPLETED AND TESTED` | `src/game/goalkeeperEngine.ts` → `predictShotGoalImpact` |
| Shot Difficulty & Central-vs-Corner Evaluation | `COMPLETED AND TESTED` | `src/game/goalkeeperEngine.ts` → `evaluateShotDifficultyAndGkSave` |
| Multi-Outcome Save Matrix (10 outcomes / 13 animation tokens) | `COMPLETED AND TESTED` | `src/game/goalkeeperEngine.ts` (`GkSaveOutcome`, `GkAnimToken`) |
| Realistic Mistakes, Reaction Delays & Spill Rebounds | `COMPLETED AND TESTED` | `src/game/goalkeeperEngine.ts`, wired into `stepGoalkeeperAI` in `src/game/engine.ts` |
| Angle Bisection & VAR/Goal Probability Integration | `COMPLETED AND TESTED` | `src/game/goalAndVar.ts` (preserved and coexisting) |
| Live Engine Shot-Save Handler Wiring | `COMPLETED AND TESTED` | `src/game/engine.ts` (`evaluateShotDifficultyAndGkSave` call site) |
| Visual QA of Every Diving/Recovery Transition in 3D Browser | `IMPLEMENTED BUT NOT FULLY TESTED` | Requires live interactive match review across all shot types |

## 12 Goalkeeper Attributes

Implemented in `GoalkeeperAttributes` (`src/game/goalkeeperEngine.ts`):
`reflexes`, `diving`, `handling`, `positioning`, `anticipation`, `reactions`, `oneOnOne`, `aerial`, `punching`, `distribution`, `composure`, `decisionMaking`.

Each attribute is deterministically derived from `PlayerProfile` (`ovr`, `attrs`, `heightCm`, `rarity`, and seeded `id` jitter) in the `48–99` range. Unit tests confirm elite keepers (`ovr: 93, heightCm: 199, LEGEND`) outperform average keepers (`ovr: 72, heightCm: 184, STANDARD`) across reflexes, positioning, handling, aerial, and distribution.

## Save Outcomes & Animation Tokens

- **Outcomes (`GkSaveOutcome`)**:
  `SAVE_CATCH`, `SAVE_TWO_HAND`, `SAVE_ONE_HAND`, `SAVE_TIP_POST`, `SAVE_FOOT`, `SAVE_KNEE`, `SAVE_BODY_BLOCK`, `SAVE_PUNCH`, `SAVE_SPILL_REBOUND`, `GOAL_BEATEN`.
- **Animation Tokens (`GkAnimToken`)**:
  `CATCH`, `CATCH_LOW`, `DIVE_LEFT`, `DIVE_RIGHT`, `DIVE_HIGH`, `DIVE_LOW`, `SAVE_ONE_HAND`, `SAVE_TWO_HAND`, `CLOSE_REACTION`, `PARRY`, `DEFLECTION`, `PUNCH`, `REBOUND_RECOVERY`.

## Central vs. Corner Shot Difficulty

There is **no hardcoded rule** blocking central goals. Instead, `evaluateShotDifficultyAndGkSave` evaluates shot speed, curve, topspin, distance, lateral target relative to the goalkeeper, screening, deflections, low-driven height, knuckleball wobble, and reaction delay:

- Ordinary central shots aimed near a well-positioned goalkeeper produce high save probability and lower shot difficulty than top-corner curled strikes.
- Low-driven angled shots require `!input.isLowDriven || lateralMiss < 0.48` for clean catches, allowing realistic foot saves and parries instead of unnatural automatic catches.
- Central shots still result in `GOAL_BEATEN` when the keeper is badly positioned, screened, beaten by close range / high velocity, or hit by a deflection.

## Automated Verification

Verified in `tests/simulation/aaaGameplayOverhaul.test.ts`:
- 12-attribute generation and elite vs. average separation.
- Central shot saved vs. top-corner higher difficulty vs. central goal allowed under poor positioning + screening + deflection + close range.
- Varied biomechanical outcomes (`SAVE_FOOT`, `SAVE_TIP_POST`, and knuckleball spill/block/two-hand outcomes).
