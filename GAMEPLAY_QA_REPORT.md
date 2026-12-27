# Gameplay QA Report — Cartoon Football

## Test Environment

- OS: Linux container (automated CLI verification only)
- Test Runner: Vitest `v5.1.2`
- Type Checker: TypeScript (`tsc --noEmit`)
- Bundler: Vite (`compile_applet`)

## Automated Verification Results (Latest Run)

| Check | Status | Result |
| --- | --- | --- |
| Vite Production Build (`compile_applet`) | `COMPLETED AND TESTED` | **PASS** — `Build succeeded - the applet is compiled` |
| Strict TypeScript Lint (`lint_applet` / `tsc --noEmit`) | `COMPLETED AND TESTED` | **PASS** — 0 errors |
| Full Automated Test Suite (`npx vitest run`) | `COMPLETED AND TESTED` | **PASS** — **31 / 31 test files**, **189 / 189 tests** passed in **4.18s** |
| New AAA Overhaul Suite (`tests/simulation/aaaGameplayOverhaul.test.ts`) | `COMPLETED AND TESTED` | **PASS** — **8 / 8 tests** passed in **11ms** |
| Decoupled 22-Player 600-Tick Pipeline (`tests/simulation/fullPipeline.test.ts`) | `COMPLETED AND TESTED` | **PASS** — **5 / 5 tests** passed (zero NaN states) |
| 22-Player 600-Frame Stress Benchmark (`src/__tests__/physicsDribblingAnimation.test.ts`) | `COMPLETED AND TESTED` | **PASS** — `[PERF-22P-600F] total=98.46ms avgFrame=0.1641ms` (well under 16.6ms/frame budget) |
| 5,000-Systems Registry Integrity (`src/__tests__/systems5000.test.ts`) | `COMPLETED AND TESTED` | **PASS** — **3 / 3 tests** passed |
| AI Overhaul Verification (`src/__tests__/aiOverhaulVerification.test.ts`) | `COMPLETED AND TESTED` | **PASS** — **20 / 20 tests** passed |

## Manual / Environment-Gated QA Status

| Check | Status | Reason |
| --- | --- | --- |
| Interactive Live Browser Match Playtest | `IMPLEMENTED BUT NOT FULLY TESTED` | Not executed interactively in this Linux CLI run; visual checks of animations, camera, celebrations, net collisions, and feel should be performed in a browser. |
| Windows Desktop Build (`.exe`) | `BLOCKED` | Linux environment lacks Windows packaging/signing toolchain. |
| Low-End Mobile Frame-Time Profiling | `IMPLEMENTED BUT NOT FULLY TESTED` | Desktop/CPU simulation benchmark passes (`0.1641ms/frame`), but real mobile GPU profiling has not been executed here. |

## Issues Caught and Fixed During QA

1. `src/game/engine.ts` — `isPassingLaneOpen` type mismatch fixed by passing `{ x, z, isGK }` objects.
2. `src/game/goalkeeperEngine.ts` — `canCleanCatch` tightened for angled low-driven shots (`!input.isLowDriven || lateralMiss < 0.48`) so low-driven strikes produce foot saves/parries instead of unnatural catches.
3. `src/game/physicalDuelEngine.ts` — calibrated standing vs. sliding foul severity caps so ordinary late standing tackles yield warnings, yellows, or advantage rather than automatic straight reds.
4. `tests/simulation/aaaGameplayOverhaul.test.ts` — populated all required `PlayerProfile` fields (`shirtName`, `skinTone`, `hairColor`, `hairStyle`, `bootColor`, `club`, `level`) in `makePlayer` helper so `tsc --noEmit` exits cleanly with zero errors.
