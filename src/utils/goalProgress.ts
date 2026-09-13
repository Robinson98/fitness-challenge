export interface GoalProgress {
  start: number
  current: number
  target: number
  /** 0-100, clamped. */
  percentComplete: number
  /** Absolute distance still to travel toward the goal. */
  remaining: number
  /** True once current has reached (or passed) target, in whichever direction the goal moves. */
  isGoalMet: boolean
  direction: 'increasing' | 'decreasing' | 'none'
}

/**
 * Progress toward a goal that may be increasing (e.g. muscle mass) or
 * decreasing (e.g. weight, body fat, visceral fat). One formula covers both
 * directions: the numerator and denominator flip sign together, so the
 * ratio is always "how far along the start→target line the current value
 * sits", clamped to [0, 100].
 */
export function getGoalProgress(
  start: number,
  current: number,
  target: number,
): GoalProgress {
  const remaining = Math.abs(target - current)
  const direction: GoalProgress['direction'] =
    target === start ? 'none' : target > start ? 'increasing' : 'decreasing'

  // Guard against 0/0 when someone's target equals their starting value.
  const percentComplete =
    target === start
      ? 100
      : Math.min(
          Math.max(((current - start) / (target - start)) * 100, 0),
          100,
        )

  const isGoalMet =
    direction === 'increasing'
      ? current >= target
      : direction === 'decreasing'
        ? current <= target
        : true

  return { start, current, target, percentComplete, remaining, isGoalMet, direction }
}
