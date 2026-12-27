import { predictShotGoalImpact } from '../goalkeeperEngine';
import {
  SIMULATION_PIPELINE_ORDER,
  type ISimulationContext,
  type ISimulationSystem,
  type SimulationSystemId,
} from './types';

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

/**
 * Phase 7 — GoalkeeperSystem
 * Manages GK arc positioning, curve/topspin-aware incoming shot prediction,
 * biomechanically selected dive states (including top-corner fly, split block, chest scoop),
 * and reflex-weighted catches vs punches.
 */
export class GoalkeeperSystem implements ISimulationSystem {
  public readonly id: SimulationSystemId = 'goalkeeper';
  public readonly order: number = SIMULATION_PIPELINE_ORDER.indexOf('goalkeeper');
  public readonly phaseTag = 'PHASE_7';
  public readonly implemented = true;

  public update(context: ISimulationContext, dt: number): void {
    const ball = context.ball;
    for (const gk of context.players) {
      if (!gk.isGK || gk.sentOff) continue;
      if (gk.gkActionTimer > 0) gk.gkActionTimer = Math.max(0, gk.gkActionTimer - dt);

      const ownGoalSign = gk.team === 'home' ? -1 : 1;
      const goalLineX = ownGoalSign * context.pitch.halfL;
      const depthOut = clamp(1.6 + Math.abs(ball.position.x - goalLineX) * 0.08, 1.4, 5.2);
      const targetX = goalLineX - ownGoalSign * depthOut;
      let targetZ = clamp(ball.position.z * 0.42, -context.pitch.goalWidth * 0.42, context.pitch.goalWidth * 0.42);
      let state = 'READY' as typeof gk.gkState;

      const shotIncoming =
        ball.possessionState === 'IN_FLIGHT_SHOT' &&
        ((ownGoalSign > 0 && ball.velocity.x > 6) || (ownGoalSign < 0 && ball.velocity.x < -6));

      if (shotIncoming) {
        const impact = predictShotGoalImpact({
          ballX: ball.position.x,
          ballY: ball.position.y,
          ballZ: ball.position.z,
          ballVx: ball.velocity.x,
          ballVy: ball.velocity.y,
          ballVz: ball.velocity.z,
          ballSpinY: ball.angularVelocity.y,
          ballTopspin: ball.angularVelocity.x,
          goalX: goalLineX,
          goalWidth: context.pitch.goalWidth,
          goalHeight: context.pitch.goalHeight,
        });

        const { hitZ: predZ, hitY: predY, timeToGoal: timeToLine } = impact;
        if (timeToLine > 0 && timeToLine < 1.25) {
          targetZ = clamp(predZ, -context.pitch.goalWidth * 0.48, context.pitch.goalWidth * 0.48);
          const lateralDist = Math.abs(predZ - gk.position.z);
          const isTopCorner = predY >= 1.65 && Math.abs(predZ) >= context.pitch.goalWidth * 0.28;
          const isCloseLow = predY < 0.72 && lateralDist < 1.0 && Math.abs(ball.position.x - gk.position.x) < 6.5;

          if (isTopCorner) {
            state = 'TOP_CORNER_FLY';
          } else if (isCloseLow) {
            state = 'SPLIT_BLOCK';
          } else if (predY > 1.45) {
            state = 'DIVE_HIGH';
          } else {
            state = 'DIVE_LOW';
          }

          const distToBall = Math.hypot(ball.position.x - gk.position.x, ball.position.z - gk.position.z);
          const reflex = clamp(0.45 + (gk.profile.attrs.pos / 100) * 0.35 + (gk.profile.attrs.acc / 100) * 0.2, 0.35, 0.96);
          if (distToBall <= 2.35 && ball.position.y <= 2.85 && gk.gkActionTimer <= 0 && context.rng.chance(reflex)) {
            gk.gkActionTimer = isTopCorner ? 0.62 : 0.48;
            if (Math.hypot(ball.velocity.x, ball.velocity.y, ball.velocity.z) > 24 || predY > 1.8) {
              state = isTopCorner ? 'TOP_CORNER_FLY' : 'PUNCH';
              ball.velocity.x = -ownGoalSign * (isTopCorner ? 4.2 + context.rng.range(0, 2.5) : 9.5 + context.rng.range(0, 4));
              ball.velocity.z = (predZ >= 0 ? 1 : -1) * (isTopCorner ? 11.2 + context.rng.range(0, 3.2) : 8 * Math.abs(context.rng.signed()));
              ball.velocity.y = isTopCorner ? 3.8 : 4.2;
              context.transitionPossession(null, 'FREE', 'GK_SAVE');
            } else {
              state = predY >= 0.82 && predY <= 1.45 ? 'CHEST_SCOOP' : predY < 0.82 ? 'CATCH_LOW' : 'CATCH';
              context.transitionPossession(gk.id, 'CONTROLLED', 'GK_CLAIM');
            }
            context.emitEvent({
              type: 'BALL_TOUCHED',
              tick: context.tick,
              simTime: context.simTime,
              playerId: gk.id,
              team: gk.team,
              touchKind: 'GK_SAVE',
              foot: 'HAND',
              position: { ...ball.position },
            });
          }
        }
      }

      const dx = targetX - gk.position.x;
      const dz = targetZ - gk.position.z;
      const d = Math.hypot(dx, dz);
      const speed =
        state === 'TOP_CORNER_FLY'
          ? 10.6
          : state === 'DIVE_HIGH' || state === 'DIVE_LOW'
          ? 9.2
          : state === 'SPLIT_BLOCK'
          ? 7.4
          : 5.4;
      if (d > 0.08) {
        const step = Math.min(d, speed * dt);
        gk.position.x += (dx / d) * step;
        gk.position.z += (dz / d) * step;
      }
      gk.gkState = state;
    }
  }

  public reset(): void {
    // Stateless per-tick keeper evaluator
  }
}
