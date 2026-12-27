# CARTOON FOOTBALL — Known Limitations & Future Animation Extensions

Per strict engineering accuracy, this register lists features not bundled or outside the current procedural runtime architecture:

1. **Pre-Baked External Motion-Capture Binaries (`.glb` / `.fbx`)**:
   - External artist-authored skeletal mocap files (Mixamo/Blender `.glb` animations) are **not** bundled in `public/`. All in-game rigs and 180 animation states are generated procedurally via Three.js `PlayerRig` bones (`animationSystem.ts`), while `animationLibrary.ts` provides validated runtime retargeting for Mixamo/Rigify skeletons if external clips are loaded dynamically.
2. **Cloth Mesh Simulation & Hair Strands**:
   - `applyDynamicClothingPhysics` simulates velocity-coupled `jerseyHem` inertia and flare; individual shirt-fold cloth solvers (Verlet vertex cloth grids) and physics-simulated long hair ponytails/braids are not currently modeled on `PlayerRig`.
3. **Full Articulated Fingers / Individual Glove Finger Constraints**:
   - `PlayerRig` forearms/hands are stylized pro meshes optimized for 22-player 60Hz mobile & web budgets without 15-bone per-hand finger phalanges.
4. **Broadcast Scripted Vignettes (Tunnel Interview / Pre-Match Coin Toss)**:
   - The 3-act `INTRO_CINEMATIC` (locker tunnel -> sideline lineup -> stadium aerial sweep), scorer celebrations, and `FULLTIME` Victory Trophy Podium orbital ceremony are live; a spoken tunnel interview vignette and referee pre-match coin toss close-up sequence remain candidates for future updates.
5. **Interactive Browser Visual Recording**:
   - Headless Vitest verifies rig poses, eye/mouth transforms, net ripple states, and zero-NaN math; a human or Playwright browser screenshot pass over every resolution (mobile portrait, landscape notch, desktop 4K) remains recommended before final store publishing.
