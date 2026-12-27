# AI Fix Plan — Cartoon Football

## Phase Order (Executed Sequentially)
1. **Fix Player Crowding (Team Attacking Support & Anti-Crowding Allocator)**
   - Add `src/game/teamSpacingAI.ts` assigning distinct tactical roles (`PRIMARY_SUPPORT`, `SECONDARY_SUPPORT`, `BACKWARD_OPTION`, `WIDE_OPTION`, `FORWARD_RUN`, `OVERLAP_RUN`, `UNDERLAP_RUN`, `THIRD_MAN_RUN`, `SPACE_CREATOR`, `DEFENSIVE_COVER`).
   - Run destination repulsion so teammates maintain dynamic horizontal width and vertical depth scaled to pitch dimensions and formation.
2. **Fix Defensive Coordination**
   - Update `src/game/defensiveAI.ts` to track `markedOppIds`, prevent duplicate CB/FB marking, add `prevSecondarySupportId` hysteresis, and restrict double-press triggers to real wide/box danger zones.
   - Restrict `heavyTouchPress` and pass-lane chasing in `src/game/engine.ts` so cover defenders hold their lane.
3. **Fix Away Tactic Isolation & Off-Ball Runs**
   - Isolate Away team tactical resolution from Home's `settings.tacticStyle` flags.
   - Eliminate sinusoidal lateral flipping in `src/game/playerAI.ts`.
4. **Fix Floating Player Labels**
   - Add screen-space collision avoidance and ball-occlusion filtering via `computeSmartLabelLayout()` in `src/game/engine.ts`.
5. **Automated Verification & Metrics**
   - Add `src/__tests__/aiOverhaulVerification.test.ts` measuring:
     - Unnecessary cluster count (0 goal)
     - Average teammate spacing & width/depth spread
     - Zero duplicate CB/FB marking
     - Distinct wing overlap/underlap & third-man roles
     - Passing options available to ball carrier
     - Non-overlapping screen-space player labels
     - 22-player multi-formation stability (`4-3-3` vs `4-4-2`, `4-2-3-1` vs `4-3-3`) & CPU performance budget.

## Verification Results
- `compile_applet`: Passed (clean production bundle).
- `lint_applet` (`tsc --noEmit`): Passed (0 TypeScript errors).
- `npm test` (`vitest run`): 27/27 test files passed, 152/152 tests passed.
- `aiOverhaulVerification.test.ts` (8/8 passed):
  - `duplicateDestinationCount === 0` in 4-3-3 and 4-2-3-1 attacking support plans.
  - Distinct `PRIMARY_SUPPORT`, `SECONDARY_SUPPORT`, `BACKWARD_OPTION`, `WIDE_OPTION`, `OVERLAP_RUN`/`UNDERLAP_RUN`, `THIRD_MAN_RUN`, `DEFENSIVE_COVER` assignments verified.
  - Zero duplicate CB/FB marking against a single striker; `SECONDARY_SUPPORT` holds cover in central midfield.
  - Flank-consistent winger movement with zero sinusoidal side flipping.
  - Awareness scales meaningfully with vision/overall/fatigue.
  - Smart screen-space player labels cull overlapping neighbors and avoid covering the ball.
- `[PERF-22P-600F]`: `155.83ms` total (`0.2597ms` avg/frame, well below `16.6ms` 60Hz budget).
