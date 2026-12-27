# Tactical System Report — Cartoon Football

## Status

| Feature | Status | Notes |
| --- | --- | --- |
| 10 Team Formations (`FORMATIONS_11`) | `COMPLETED AND TESTED` | Preserved in `src/types/game.ts`: `4-3-3`, `4-2-3-1`, `4-4-2`, `4-3-2-1`, `3-5-2`, `3-4-3`, `5-3-2`, `4-1-4-1`, `4-2-2-2`, `4-3-1-2`. |
| Build-Up, Pressing & Chance Creation Instructions | `COMPLETED AND TESTED` | `src/game/tacticsSystem.ts` (`TACTIC_STYLE_DEFAULTS`, `resolveEffectiveTeamTactics`, `computeTacticalAnchorTarget`). |
| Dynamic In-Match Tactical Shifts | `COMPLETED AND TESTED` | `computeDynamicTacticModifiers` in `src/game/tacticsSystem.ts`, wired into live AI `effTactics` evaluation in `src/game/engine.ts`. |
| Advanced Corner Routines (`NEAR_POST`, `FAR_POST`, `SHORT`, `ROUTINE`) | `COMPLETED AND TESTED` | Preserved from earlier session (`Digit1–4` & HUD switcher). |
| Tactical Fatigue & Smart Substitution Suggestion | `COMPLETED AND TESTED` | Preserved from earlier session; progressive fatigue affects sprint/pressing output. |
| Interactive Human-vs-AI Tactical Balance Tuning | `IMPLEMENTED BUT NOT FULLY TESTED` | Automated assertions verify directional shifts; long-form manual match tuning remains advisable. |

## Dynamic In-Match Tactical Modifiers

`computeDynamicTacticModifiers(input: DynamicTacticInput)` evaluates:
- **Scoreline (`scoreDiff`)**
- **Match progress (`matchProgress`, `0..1`)**
- **Average squad stamina (`avgStamina`)**
- **Red cards / sent-off players (`sentOffCount`)**

Verified behaviors (`tests/simulation/aaaGameplayOverhaul.test.ts`):
- Trailing late (`scoreDiff: -1`, `matchProgress: 0.88`) shifts `mentalityShift` to `'ATTACK'` and raises `lineHeightDelta > 0`.
- Leading late (`scoreDiff: +1`, `matchProgress: 0.90`) shifts `mentalityShift` to `'DEFEND'` and lowers `lineHeightDelta < 0`.
- Playing with 10 men and tired (`sentOffCount: 1`, `avgStamina: 38`, `matchProgress: 0.78`) drops both `lineHeightDelta < -10` and `aggressionDelta < -10`.
