# AI Root Cause Analysis — Cartoon Football

## AI-01: Player Crowding & Stacked Attacking Destinations
- **Root Cause**: `stepOutfieldAI()` runs independently per player with no team-level attacking target allocator or destination repulsion pass. At `src/game/engine.ts:9146-9174`, every non-runner inside `triRange` on the same side of the carrier computes the exact same offset `(ball.owner.x + attackDir * triDist * behindBias, ball.owner.z + triAngleSign * triDist)`. Similarly, runners (`ST`, `RW`, `LW`, `CAM`) all clamp toward the identical `safeLine - attackDir * 0.35`.
- **Correction**: Add a centralized per-team attacking support & anti-crowding allocator (`src/game/teamSpacingAI.ts`) that assigns unique roles (`PRIMARY_SUPPORT`, `SECONDARY_SUPPORT`, `BACKWARD_OPTION`, `WIDE_OPTION`, `FORWARD_RUN`, `OVERLAP_RUN`, `UNDERLAP_RUN`, `THIRD_MAN_RUN`, `SPACE_CREATOR`, `DEFENSIVE_COVER`) and runs a deterministic destination repulsion pass enforcing dynamic minimum spacing adapted to pitch size and formation.

## AI-02: Duplicate CB/FB Defensive Marking
- **Root Cause**: Inside `assignTeamDefensiveRoles()` (`src/game/defensiveAI.ts:348` and `367`), `unmarkedOpps.find(...)` never records which opponent was already claimed, so two CBs in the same zone pick the exact same striker.
- **Correction**: Track `markedOppIds = new Set<string>()` during marking assignment and add `prevSecondarySupportId` hysteresis to prevent frame-to-frame cover swapping.

## AI-03 & AI-05: Uncontrolled Double Press & Heavy-Touch Overrides
- **Root Cause**: `engine.ts:4932` sets `allowDoublePress: true` unconditionally for PRO and LEGEND difficulties, and `engine.ts:9249` lets `heavyTouchPress` override `assignment` for both `PRIMARY_PRESSER` and `SECONDARY_SUPPORT`.
- **Correction**: Trigger situational double-press strictly when the opponent is trapped near the touchline or inside the final-third danger zone, and restrict `heavyTouchPress` ball-rushing strictly to the single `PRIMARY_PRESSER` while `SECONDARY_SUPPORT` holds rear cover.

## AI-04: Uncoordinated Pass-Lane Chasing
- **Root Cause**: `engine.ts:9223` allows any defender within `laneDist < 6.2` to override their coordinated role and converge onto the same intercept point on the pass line.
- **Correction**: Gate pass-lane stepping to the assigned `PASSING_LANE_BLOCKER`, `PRIMARY_PRESSER`, or single closest chaser.

## AI-06: Home Tactic Leakage Into Away AI
- **Root Cause**: `stepOutfieldAI()` (`engine.ts:9006-9011`) calls `resolveEffectiveTeamTactics(this.settings, ...)` for both teams, so Away AI inherits Home's tactical style and checkboxes.
- **Correction**: Build an isolated default/difficulty-derived tactical profile for Away AI (`HIGH_PRESS` on `LEGEND`, `BALANCED` otherwise) without reading Home's custom settings.

## AI-07: Sinusoidal Off-Ball Oscillation
- **Root Cause**: `computeArchetypeOffBallOffset()` (`src/game/playerAI.ts:606-613`) uses `Math.sign(wave || 1)` to pick winger lateral offset, causing arbitrary left-right flips instead of reading the player's actual flank and ball side.
- **Correction**: Pass flank sign deterministically and damp random-feeling sine oscillation in favor of tactical roles from `teamSpacingAI.ts`.

## AI-08: Overlapping Floating Player Labels
- **Root Cause**: `engine.ts:11709-11756` pushes projected `(screenX, screenY)` label coordinates straight into `MatchSnapshot.playerLabels` with zero screen-space bounding-box collision resolution or ball-area avoidance.
- **Correction**: Run `computeSmartLabelLayout()` inside `emitSnapshot()` to keep active player and ball carrier labels clear, nudge/cull colliding nearby labels, and keep the ball unobstructed.
