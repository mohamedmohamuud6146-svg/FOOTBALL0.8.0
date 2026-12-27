# AI Bug Report — Cartoon Football

Audit based on direct inspection of the live match simulation codebase (`src/game/engine.ts`, `src/game/defensiveAI.ts`, `src/game/tacticsSystem.ts`, `src/game/playerAI.ts`, `src/components/MatchHUD.tsx`).

| ID | Issue | Severity | Observed Behavior | Affected Files |
|---|---|---|---|---|
| AI-01 | Player crowding & stacked attacking destinations | Critical | Multiple teammates collapse into the same narrow pocket around the ball carrier with identical support offsets. | `src/game/engine.ts`, `src/game/tacticsSystem.ts` |
| AI-02 | Duplicate CB/FB defensive marking | High | Two center backs (or defenders) can pick and mark the exact same opposing striker simultaneously, leaving other attackers free. | `src/game/defensiveAI.ts` |
| AI-03 | Uncontrolled heavy-touch double pressing | High | On any fast carrier run or loose dribble touch, both `PRIMARY_PRESSER` and `SECONDARY_SUPPORT` ignore the coordinated defensive plan and rush the ball together. | `src/game/engine.ts` |
| AI-04 | Uncoordinated pass-lane chasing | Medium | Any defender within 6.2m of an in-flight pass abandons cover line to chase the same intercept point. | `src/game/engine.ts` |
| AI-05 | Always-on double press on PRO/LEGEND | High | Away AI passes `allowDoublePress: true` continuously across the pitch on PRO/LEGEND, pulling cover defenders out of shape. | `src/game/engine.ts`, `src/game/defensiveAI.ts` |
| AI-06 | Home tactic leakage into Away AI | Medium | Away team AI reads the human user's `settings.tacticStyle`, `tacticRunsBehind`, `tacticQuickCounter`, and `tacticLongShotDefense`. | `src/game/engine.ts` |
| AI-07 | Sinusoidal off-ball wobble on wingers & runners | Medium | `PROLIFIC_WINGER` flips laterally using `Math.sign(Math.sin(...))`, producing unnatural oscillating runs regardless of flank or ball side. | `src/game/playerAI.ts` |
| AI-08 | Overlapping floating player labels | Visual | Up to 5 nearby DOM player labels project straight onto raw screen coordinates with no collision resolution or ball-occlusion avoidance. | `src/game/engine.ts`, `src/components/MatchHUD.tsx` |
| AI-09 | Residual sine-wave off-ball oscillation | Medium | `GOAL_POACHER`, `FOX_IN_BOX`, `PLAYMAKER`, `HOLE_PLAYER`, and `BOX_TO_BOX` still oscillated via `Math.sin(clockSec * ...)`. | `src/game/playerAI.ts` |
| AI-10 | Spacing repulsion pushing runners offside | High | `enforceDestinationSpacing()` ran after `clampSafe()`, allowing crowded attacking runners to be nudged past the offside line. | `src/game/teamSpacingAI.ts` |
| AI-11 | CB vs FB marking crossover & box double-press risk | High | CBs could claim wide wingers while leaving central strikers unmarked, and box double-press ignored open attackers near goal. | `src/game/defensiveAI.ts` |
| AI-12 | Blind AI pass aiming & Away pass-assist leakage | High | AI emitted hardcoded `aimLateralOffset` pass vectors and `findPassTarget()` / `executePass()` read Home's `passAssist` and `tacticStyle` for Away AI. | `src/game/engine.ts` |
| AI-13 | Passing-lane occlusion blind spot | Medium | `evaluateTeamShapeMetrics()` and `buildAiDebugOverlay()` checked only teammate marker proximity, not whether an opponent blocked the passing segment. | `src/game/teamSpacingAI.ts`, `src/game/engine.ts` |
| AI-14 | Possession-turnover target lag | Medium | `smoothTargetX/Z` dampened targets across possession flips, briefly delaying transition sprints between attack and defense. | `src/game/engine.ts` |
