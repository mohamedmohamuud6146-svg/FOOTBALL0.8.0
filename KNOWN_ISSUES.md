# Known Issues & Limitations — Cartoon Football

Every open limitation is listed honestly with its exact status label.

| ID | Area | Status | Description |
| --- | --- | --- | --- |
| KI-01 | Windows Packaging | `BLOCKED` | Cannot produce or verify a Windows desktop executable (`.exe`) inside this Linux build container. Must be built via `electron-builder` on a Windows runner or CI workflow. |
| KI-02 | Live Browser Visual QA | `IMPLEMENTED BUT NOT FULLY TESTED` | All 180 procedural animation states, GK save dives, net deformations, celebrations, and camera transitions have been verified via automated tests, TypeScript checks, and Vite compilation, but not manually inspected frame-by-frame in an interactive browser match. |
| KI-03 | Dual Simulation Architecture | `IN PROGRESS` | The live rendered game uses `src/game/engine.ts` (now wired with `goalkeeperEngine.ts`, `physicalDuelEngine.ts`, `movementPhysics.ts`, and `tacticsSystem.ts`). The decoupled 13-system pipeline in `src/game/simulation/` (21 files) is tested independently and is not yet the unified runtime backend. |
| KI-04 | 3D Arm-Mesh Handball Detection | `NOT IMPLEMENTED` | `HANDBALL` exists in `FoulReason` (`src/game/physicalDuelEngine.ts`), but exact 3D forearm/hand bone capsule collision detection against the ball during live play is not wired. |
| KI-05 | External Motion-Capture Clips | `NOT IMPLEMENTED` | Character motion uses procedural animation controllers and state machines rather than external FBX/GLB mocap animation clips. |
| KI-06 | Real Hardware Mobile GPU Benchmark | `IMPLEMENTED BUT NOT FULLY TESTED` | Simulation logic averages `0.1641ms/frame` for 22 players over 600 frames on CPU, but WebGL draw-call / shader profiling on physical low-end mobile devices has not been run here. |
| KI-07 | Long-Form Human Balance Tuning | `IMPLEMENTED BUT NOT FULLY TESTED` | Goal frequency, foul rate, dynamic late-game mentality shifts, and one-two pass completion percentages are calibrated and unit-tested, but benefit from ongoing playtesting across full 90-minute matches and difficulty levels. |
