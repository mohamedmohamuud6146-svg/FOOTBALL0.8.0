# CARTOON FOOTBALL — Animation Asset Inventory

## 1. Summary
All in-engine character skeletons, poses, stadium cloth/nets, weather particles, and UI motion presets in CARTOON FOOTBALL are **procedurally synthesized in TypeScript + Three.js** (`animationSystem.ts`, `models.ts`, `realisticCharacters.ts`) with optional runtime user import of external `.gltf` / `.glb` / Mixamo / Blender Rigify skeletons via `animationLibrary.ts`.

No external `.glb` / `.fbx` animation asset binaries are bundled in `public/` or `src/assets/`.

## 2. Procedural Animation State Catalog (`src/game/animationSystem.ts`)
Total verified states in `ALL_ANIMATION_STATES`: **180 unique states** across 14 categories:

| Category | Count | State Examples |
|---|---:|---|
| Idle (`IDLE_*`) | 6 | `IDLE_BREATHE`, `IDLE_READY`, `IDLE_FATIGUED`, `IDLE_TACTICAL_SCAN`, `IDLE_PROTECT_BALL`, `IDLE_LOOK_AROUND` |
| Locomotion (`LOCO_*`) | 14 | `LOCO_WALK`, `LOCO_JOG`, `LOCO_RUN`, `LOCO_SPRINT`, `LOCO_BACKWARD`, `LOCO_STRAFE_LEFT`, `LOCO_STRAFE_RIGHT`, `LOCO_SIDE_STEP_LEFT`, `LOCO_SIDE_STEP_RIGHT`, `LOCO_EXPLOSIVE_START`, `LOCO_START_STEP`, `LOCO_DECEL_BRAKE`, `LOCO_SUDDEN_STOP`, `LOCO_STOP_START_TRANS` |
| Turning (`TURN_*`, `PIVOT_*`) | 5 | `TURN_45`, `TURN_90`, `TURN_180`, `TURN_360`, `PIVOT_SHARP` |
| Ball Control & Reception (`CTRL_*`) | 17 | `CTRL_FIRST_TOUCH`, `CTRL_FIRST_TOUCH_TURN`, `CTRL_RECEIVE_GROUND`, `CTRL_RECEIVE_MOVING`, `CTRL_RECEIVE_AIR`, `CTRL_CUSHION`, `CTRL_TRAP`, `CTRL_TRAP_HIGH`, `CTRL_TRAP_BOUNCE`, `CTRL_TOUCH_LEFT`, `CTRL_TOUCH_RIGHT`, `CTRL_SHIELD_BALL`, `CTRL_CHEST`, `CTRL_THIGH`, `CTRL_HEAD_CONTROL`, `CTRL_INSIDE_FOOT`, `CTRL_OUTSIDE_FOOT` |
| Passing & Crossing (`PASS_*`) | 16 | `PASS_SHORT`, `PASS_LONG`, `PASS_THROUGH`, `PASS_LOFTED`, `PASS_DRIVEN`, `PASS_ONE_TOUCH`, `PASS_FIRST_TIME`, `PASS_BACKHEEL`, `PASS_OUTSIDE_FOOT`, `PASS_CROSS`, `PASS_LOW_CROSS`, `PASS_HIGH_CROSS`, `PASS_EARLY_CROSS`, `PASS_DIAGONAL`, `PASS_UNDER_PRESSURE`, `PASS_WEAK_FOOT` |
| Shooting & Acrobatic (`SHOOT_*`) | 18 | `SHOOT_WINDUP`, `SHOOT_GROUND`, `SHOOT_POWER`, `SHOOT_FINESSE`, `SHOOT_CURLED`, `SHOOT_KNUCKLE`, `SHOOT_LOW_DRIVEN`, `SHOOT_CHIP`, `SHOOT_VOLLEY`, `SHOOT_HALF_VOLLEY`, `SHOOT_FIRST_TIME`, `SHOOT_LONG_RANGE`, `SHOOT_WEAK_FOOT`, `SHOOT_BICYCLE`, `SHOOT_SCISSOR`, `SHOOT_SLIDING`, `SHOOT_HEADER`, `SHOOT_DIVING_HEADER` |
| Defending & Physical (`DEF_*`) | 17 | `DEF_STANCE`, `DEF_JOCKEY`, `DEF_SIDE_SHUFFLE`, `DEF_BACKPEDAL`, `DEF_TRACK_ATTACKER`, `DEF_STANDING_TACKLE`, `DEF_SLIDE_TACKLE`, `DEF_TOE_POKE`, `DEF_INTERCEPT`, `DEF_BLOCK_SHOT`, `DEF_BLOCK_PASS`, `DEF_CLEARANCE`, `DEF_HEADER`, `DEF_EMERGENCY_RECOVERY`, `DEF_SHOULDER_CHALLENGE`, `DEF_JOSTLE`, `DEF_PUSH_CONTACT` |
| Dribbling & Skill (`DRIB_*`) | 14 | `DRIB_NORMAL`, `DRIB_CLOSE`, `DRIB_SPRINT`, `DRIB_AGILE`, `DRIB_LEFT_FOOT`, `DRIB_RIGHT_FOOT`, `DRIB_ALT_TOUCH`, `DRIB_INSIDE_TOUCH`, `DRIB_OUTSIDE_TOUCH`, `DRIB_SLOW_CONTROL`, `DRIB_LONG_TOUCH`, `DRIB_TURN_WITH_BALL`, `DRIB_SKILL_EXEC`, `DRIB_FUMBLE` |
| Balance, Fall & Recovery (`FALL_*`) | 8 | `FALL_LOSE_BALANCE`, `FALL_STUMBLE`, `FALL_BACKWARD`, `FALL_FORWARD`, `FALL_SIDE`, `FALL_LANDING`, `FALL_GET_UP`, `FALL_STAGGER` |
| Aerial & Jumps (`AIR_*`) | 7 | `AIR_JUMP`, `AIR_RUNNING_JUMP`, `AIR_STANDING_JUMP`, `AIR_DUEL_SHOULDER`, `AIR_LANDING`, `AIR_LANDING_RECOVERY`, `AIR_LOSE_BALANCE` |
| Goalkeeper (`GK_*`) | 25 | `GK_IDLE`, `GK_READY`, `GK_POS_ADJUST`, `GK_SIDE_STEP`, `GK_FORWARD_MOVE`, `GK_STEP_SHUFFLE`, `GK_DIVE_LEFT`, `GK_DIVE_RIGHT`, `GK_DIVE_HIGH`, `GK_DIVE_LOW`, `GK_SAVE_ONE_HAND`, `GK_SAVE_TWO_HAND`, `GK_PUNCH`, `GK_PARRY`, `GK_DEFLECTION`, `GK_CATCH`, `GK_CATCH_LOW`, `GK_CROSS_CLAIM`, `GK_JUMP_CATCH`, `GK_CLOSE_REACTION`, `GK_ONE_ON_ONE`, `GK_RUSH_SPREAD`, `GK_REBOUND_RECOVERY`, `GK_GOAL_KICK`, `GK_THROW_PUNT`, `GK_GET_UP` |
| Referee (`REF_*`) | 12 | `REF_RUN`, `REF_WALK`, `REF_WHISTLE`, `REF_YELLOW_CARD`, `REF_RED_CARD`, `REF_ADVANTAGE`, `REF_FOUL`, `REF_PENALTY`, `REF_OFFSIDE`, `REF_GOAL`, `REF_CORNER`, `REF_FREE_KICK` |
| Celebrations & Reactions (`CELEB_*`, `REACT_*`) | 15 | 8 Celebration poses + 7 Emotional reaction poses (`REACT_DISAPPOINTED`, `REACT_ANGRY`, `REACT_MISSED_CHANCE`, `REACT_ENCOURAGE`, `REACT_FATIGUE`, `REACT_VICTORY`, `REACT_DEFEAT`) |
| Set Pieces & Other (`OTHER_*`) | 5 | `OTHER_THROW_IN`, `OTHER_SET_PIECE`, `OTHER_CELEBRATION`, `OTHER_COMPLAINT`, `OTHER_TACTICAL_GESTURE` |

*(Plus 12 signature goal-scorer celebration choreography routines inside `FootballEngine.updateVisuals`: `KNEE_SLIDE`, `ARMS_SPREAD`, `FIST_PUMP`, `SIUUU_JUMP`, `SALUTE`, `SHUSH_RUN`, `SLIDE_BOW`, `SPIN_PUMP`, `HEART_HANDS`, `CALMA_DOWN`, `POINT_SKY`, and default backflip hop.)*

## 3. Sub-Clip Skill Move Animations (`DRIB_SKILL_EXEC`)
Parameterized by `ProSkillMoveId` and `SkillPhase` (`START` / `EXECUTION` / `RECOVERY`):
- `ROULETTE` (360 Marseille spin)
- `RAINBOW_FLICK` (two-foot scoop & forward flick)
- `SOMBRERO` & `FLAIR_HEEL`
- `ELASTICO` & `REVERSE_ELASTICO` (rapid ankle-whip snap)
- `NUTMEG` (bait drop + sharp between-legs poke)
- `HEEL_TO_HEEL` (stride heel-tap acceleration)
- `STOP_AND_GO` (Phase 1 sole-brake drop -> Phase 2 sprint drive)
- `DIRECTIONAL_BURST`, `CHOP_LEFT`, `CHOP_RIGHT`, `HEEL_CHOP`
- `BALL_ROLL_LEFT`, `BALL_ROLL_RIGHT`, `LA_CROQUETA`, `DOUBLE_TOUCH`
- `SCISSORS_BURST`, `SINGLE_STEPOVER`, `DOUBLE_STEPOVER`, `REVERSE_STEPOVER`, `STEP_OVER`
- `MCGEADY_SPIN`, `SCOOP_TURN`, `CRUYFF_TURN`
- `OUTSIDE_FOOT_TOUCH`, `INSIDE_FOOT_TOUCH`, `FAKE_SHOT`

## 4. Runtime External Animation Clip Converter (`src/game/animationLibrary.ts`)
- `buildThreeAnimationClip(state)` converts any procedural `AnimationStateId` into a Three.js `AnimationClip` (12 keyframe tracks: `body.position` + 11 bone `.quaternion` tracks).
- `validateImportedSkeleton()` & `retargetTrackName()` support `PROPITCH_RIG`, `MIXAMO`, and `BLENDER_RIGIFY` track naming.

## 5. UI & Stadium Asset Inventory
- **CSS Keyframes (`src/index.css`)**: `slideUpFade`, `goalBannerIn`, `cardRevealPop`, `packBeamPulse`, `packFlashBurst`, `packTeaserPop`, `packParticleRise`, `cardFloatIdle`, `modalPopIn`, `scorePop`, `errorShake`, `sheenSweep`.
- **Audio Synthesizers (`src/game/sound.ts`, `src/game/menuAudio.ts`)**: WebAudio procedural turf footsteps (`playFootstep`), net swishes (`playNetSwish`), ball bounces/kicks, post clangs, crowd roars/cheers/gasps, UI clicks, hovers, transitions, card flips, errors, and confirmations.
- **Stadium Dynamic Assemblies (`src/game/models.ts`)**: 2 deformable `GoalAssembly` cages (`netBack`, `netTop`, `netSideL`, `netSideR`), 4 corner flags, instanced spectator crowd & supporter flags, 2 `LinesmanRig` assistants, 1 `RefereeRig` center official, `TifoEntranceRig`, and `LockerRoomBuildResult`.
