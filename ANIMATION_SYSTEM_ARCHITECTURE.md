# CARTOON FOOTBALL — Animation System Architecture

## 1. Engine & Pipeline Stack
- **Rendering & Scene Graph:** Three.js (`THREE.Group` articulated skeletons in `src/game/models.ts`) running inside `FootballEngine` (`src/game/engine.ts`).
- **Fixed-Timestep Simulation + Visual Interpolation:** Gameplay/locomotion physics steps run on a fixed simulation step (`dt`), while `FootballEngine.updateVisuals(dt)` interpolates `prevX/prevZ/prevYaw -> x/z/yaw` with `renderAlpha` and updates skeletal animations without allocating arrays or vectors inside `requestAnimationFrame`.
- **Target Frame Budget & Scaling:** Governed by `DynamicFpsGovernor` (`ULTRA`, `BALANCED`, `SMOOTH`, `VERY_LOW`) and per-character distance LOD (`applyCharacterLodTier`: `HIGH` < 24m, `MEDIUM` 24–56m, `LOW` > 56m), plus off-camera solver throttling for inactive far players (> 46m).

## 2. Hierarchical 12-Bone Articulated Player Skeleton (`PlayerRig`)
Defined in `src/game/models.ts` and validated by `REQUIRED_PLAYER_RIG_BONES` (`src/game/realisticCharacters.ts`):
1. `root` (world X/Z translation, yaw orientation, root-motion & FootLock stabilization)
2. `body` (pelvis vertical offset from Foot-IK / dives / headers / recovery, pitch/roll/yaw)
3. `torso` (forward sprint lean, breathing heave, shoulder-shield twist, fatigue slump)
4. `head` (cervical LookAt yaw tracking ball/target, header snap)
5. `leftArm` / `rightArm` (counter-swing, GK spread/dives, shoulder-shielding bar, off-ball call wave)
6. `leftForearm` / `rightForearm` (flexion, fist tension, throw-in coil)
7. `leftLeg` / `rightLeg` (hip flexion/extension & abduction/adduction)
8. `leftShin` / `rightShin` (knee bend, ankle plant counter-pitch, landing cushion)

Secondary articulated meshes attached to `PlayerRig`:
- `leftEye` / `rightEye` (orbital gaze tracking + periodic staggered blinking + surprise widening)
- `browRidge` & `mouthMesh` (live `CALM`, `FOCUSED`, `EFFORT`, `JOY`, `PAIN`, and surprise dilation)
- `jerseyHem` (velocity & lean cloth trail without clipping inside shorts)
- `lodDetailGroup` / `facialDetailGroup` (distance-based visibility toggling)

## 3. Layered Evaluation Pipeline (Per Player Per Frame)
Executed in order inside `FootballEngine.updateVisuals` (`src/game/engine.ts`):
1. **Priority State Machine (`evaluateAnimationState`)**
   Resolves one of `180` unique `AnimationStateId` states across 14 categories (`IDLE`, `LOCO`, `TURN`, `CTRL`, `PASS`, `SHOOT`, `DEF`, `DRIB`, `FALL`, `AIR`, `GK`, `REF`, `CELEB`, `REACT`, `OTHER`) using player biomechanics, timers, dribbling mode, gait, pressure, and goalkeeper actions.
2. **Base Procedural Keyframe Solver (`computeTargetPoseForState`)**
   Writes directly into reusable `this._targetPoseScratch` (`RigPose`, 21 DOF scalar fields). Includes dedicated biomechanics for all `ProSkillMoveId` moves (`ROULETTE`, `RAINBOW_FLICK`, `ELASTICO`, `REVERSE_ELASTICO`, `NUTMEG`, `HEEL_TO_HEEL`, `STOP_AND_GO`, `DIRECTIONAL_BURST`, `CHOP_LEFT/RIGHT`, `LA_CROQUETA`, stepovers, `MCGEADY_SPIN`, `SCOOP_TURN`, `CRUYFF_TURN`).
3. **2D Locomotion Blend Space (`sampleLocomotionBlendSpace` + `refineLocomotionWithBlendSpace`)**
   Smoothly interpolates leg amplitude and knee lift weights continuously across walk -> jog -> run -> sprint (`walkWeight`, `jogWeight`, `runWeight`, `sprintWeight`, `strafeWeight`, `backwardWeight`, `dribbleWeight`).
4. **Upper-Body LookAt & Shielding Layer (`applyUpperBodyLookAndShieldLayer`)**
   Independently rotates cervical head yaw (`±0.58 rad`) toward the ball/play, extends protective arm/shoulder bar when carrying under close defender pressure, and raises the calling arm on off-ball forward runs (`raiseHand`).
5. **Custom Physics/Pose Hook & Additive Layer (`sampleCustomPoseForState` + `applyAdditiveAnimationLayer`)**
   Applies stamina-driven breathing frequency/amplitude, fatigue slouch, and collision recoil shake.
6. **Root Motion + Foot-Lock Anti-Skate Stabilizer (`computeRootMotionDelta`, `updateFootLock`, `computeFootLockStabilization`)**
   Applies minor visual root-motion follow-through on tackles/dives and anchors planted cleats during low-speed stances/decelerations (clamped `<= 0.05m` to preserve deterministic physics positions).
7. **Dynamic Exponential Cross-Fade (`computeDynamicBlendSpeed` + `blendAndApplyRigPose`)**
   Adapts blend speed per transition: `24/s` for GK reaction dives/saves, `20/s` for shots/passes/skills, `18.5/s` for slides/falls, `10.5–11.5/s` for GK get-up/recovery, and `8.5–14.5/s` for locomotion & idle transitions.
8. **2-Bone Ground Foot-IK (`solveFootIKAndGrounding`) & Cloth/Facial Updaters**
   Prevents cleat underground clipping, adds ankle plant counter-pitch, and updates eye gaze/blinking/expressions and `jerseyHem` inertia.

## 4. Animation Event & Audio Sync Architecture
- `pollAnimationEvents(prevAnimPhase, animPhase, nextState, prevState, this._animEventScratch)` detects `Math.PI` stride phase crossings and state entry transitions with zero heap allocations (`outBuffer`).
- Emits `FOOT_PLANT_L`, `FOOT_PLANT_R`, `DRIBBLE_TOUCH`, `BALL_STRIKE`, `PASS_RELEASE`, `SAVE_CONTACT`, `LANDING_IMPACT`, and `WHISTLE_BLOW`.
- `FootballEngine` maps `FOOT_PLANT_L/R` and `LANDING_IMPACT` directly to distance-attenuated `FootballAudio.playFootstep()` (pitch-adjusted for `RAIN`/`SNOW` wet turf) and sprint turf burst particles, with a cooldown gate (`footstepSfxCooldown`) to avoid audio saturation.

## 5. Stadium, Camera & UI Animation Layers
- **Goal Net Cage Physics (`updateGoalRipple`)**: Traveling radial wave deformation across all 4 net panels (`netBack`, `netTop`, `netSideL`, `netSideR`) on both goals AND side/top net outside bounces, paired with `playNetSwish()`.
- **Match Officials & Crowd**: Articulated `mainReferee` (diagonal running + card/whistle/penalty signals) and 2 `linesmen` (offside-line tracking + checkered flag raises); `InstancedMesh` stadium spectators & waving supporter flags updated incrementally via `crowdAnimCursor`; 4 wind-fluttering corner flags; `tifoRig` stadium entrance banners.
- **UI & Menu Layer (`src/index.css` + React components)**: GPU compositor-only (`transform` / `opacity`) animations (`.ui-pressable`, `.ui-card-sheen`, `.ui-modal-in`, `.ui-score-pop`, `.ui-shake`, `.anim-slide-up`, `.anim-goal-banner`, `.anim-card-reveal`), paired with `menuAudio` (`playHover`, `playClick`, `playTransition`, `playSuccess`, `playError`, `playCardFlip`) and full `@media (prefers-reduced-motion: reduce)` fallbacks.
