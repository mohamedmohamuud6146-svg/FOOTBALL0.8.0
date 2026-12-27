# Foul and Referee Report — Cartoon Football

## Status

| Feature | Status | Notes |
| --- | --- | --- |
| Geometric Law 12 Tackle & Foul Evaluation | `COMPLETED AND TESTED` | `evaluateTackleAndFoul` in `src/game/physicalDuelEngine.ts` replaced random coin-flip foul checks in `src/game/engine.ts`. |
| Ball-Played-First Clean Tackle Recognition | `COMPLETED AND TESTED` | Returns `CLEAN_TACKLE` when `ballPlayedFirst === true` without reckless force. |
| Advantage Rule (`PLAY_ON_ADVANTAGE`) | `COMPLETED AND TESTED` | Wired into live engine with advantage play-on banner (`إتاحة فرصة (استمر اللعب)` / `ADVANTAGE PLAYED`). |
| Yellow Card, Second Yellow → Red & Straight Red (DOGSO) | `COMPLETED AND TESTED` | `triggerFoul(..., forcedRed)` supports second yellow dismissals and straight red cards. |
| Penalty Box Escalation (`PENALTY_WARNING`, `PENALTY_YELLOW`, `PENALTY_RED`) | `IMPLEMENTED BUT NOT FULLY TESTED` | Defined in `evaluateTackleAndFoul` and wired into `src/game/engine.ts`; needs live penalty-box visual playtesting. |
| Handball Reason Enum (`HANDBALL`) | `IMPLEMENTED BUT NOT FULLY TESTED` | Type defined in `FoulReason`; full 3D arm-mesh handball raycast detection is **not** wired in live physics (`NOT IMPLEMENTED` for mesh-accurate arm collisions). |
| Visual Referee Whistle/Card Animation QA | `IMPLEMENTED BUT NOT FULLY TESTED` | 12 `REF_*` states exist in `ALL_ANIMATION_STATES`; manual browser verification pending. |

## Decisions & Foul Reasons

- **Decisions (`RefereeDecision`)**:
  `CLEAN_TACKLE`, `PLAY_ON_ADVANTAGE`, `FREE_KICK_WARNING`, `YELLOW_CARD`, `SECOND_YELLOW_RED`, `STRAIGHT_RED`, `PENALTY_WARNING`, `PENALTY_YELLOW`, `PENALTY_RED`.
- **Reasons (`FoulReason`)**:
  `NONE`, `LATE_TACKLE`, `SLIDE_FROM_BEHIND`, `RECKLESS_CHALLENGE`, `TRIPPING`, `SHOULDER_CHARGE_FOUL`, `PUSHING_HOLDING`, `HANDBALL`, `DOGSO_LAST_MAN`, `STOPPING_PROMISING_ATTACK`.

## Calibration & Test Coverage

During overhaul testing, foul severity scaling for late standing trips vs. sliding tackles was calibrated (`missFactor` and `speedFactor` caps) so ordinary late standing tackles yield warnings, yellows, or advantage instead of excessive straight reds.

Verified in `tests/simulation/aaaGameplayOverhaul.test.ts`:
- Clean ball-first slide tackle → `CLEAN_TACKLE`, `isFoul: false`.
- Late standing trip where attacker keeps possession → `PLAY_ON_ADVANTAGE`, `advantagePlayed: true`.
- Late slide stopping a promising attack on a booked player → `SECOND_YELLOW_RED`, `yellowCard: true`, `redCard: true`.
- Last-defender slide from behind at high speed → `STRAIGHT_RED`, `redCard: true`.
