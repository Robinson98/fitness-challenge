import { getGoalProgress } from './goalProgress'
import type { Measurement, Participant } from '../types'

type MeasurementMetrics = Pick<Measurement, 'weight' | 'bodyFat' | 'muscleMass' | 'visceralFat'>

interface MetricDefinition {
  label: string
  field: keyof MeasurementMetrics
  startField: keyof Participant
  targetField: keyof Participant
}

const METRICS: MetricDefinition[] = [
  { label: 'Weight', field: 'weight', startField: 'startingWeight', targetField: 'targetWeight' },
  { label: 'Body Fat', field: 'bodyFat', startField: 'startingBodyFat', targetField: 'targetBodyFat' },
  {
    label: 'Muscle Mass',
    field: 'muscleMass',
    startField: 'startingMuscleMass',
    targetField: 'targetMuscleMass',
  },
  {
    label: 'Visceral Fat',
    field: 'visceralFat',
    startField: 'startingVisceralFat',
    targetField: 'targetVisceralFat',
  },
]

/**
 * Which of a participant's 4 goals were NEWLY reached by a just-logged
 * measurement, reusing goalProgress.ts's direction-aware `isGoalMet` (so
 * "reached" means the right thing whether the goal is increasing, like
 * muscle mass, or decreasing, like weight/body fat/visceral fat) rather than
 * re-deriving that logic here.
 *
 * "Newly" is the important word: this compares against whether the
 * PREVIOUS measurement (or the starting baseline, if this is the
 * participant's first-ever log) had already met that same goal — a goal
 * that was already met last week doesn't fire again just because this
 * week's log still satisfies it too. That's what lets
 * LogMeasurementCard's celebration only pop the moment a goal is actually
 * crossed, not every time a measurement happens to be on the right side of
 * it.
 */
export function findNewlyAchievedGoals(
  participant: Participant,
  previousMeasurement: MeasurementMetrics | undefined,
  newMeasurement: MeasurementMetrics,
): string[] {
  const achieved: string[] = []

  for (const metric of METRICS) {
    const start = participant[metric.startField] as number
    const target = participant[metric.targetField] as number
    const previousValue = previousMeasurement ? previousMeasurement[metric.field] : start

    const wasAlreadyMet = getGoalProgress(start, previousValue, target).isGoalMet
    const isNowMet = getGoalProgress(start, newMeasurement[metric.field], target).isGoalMet

    if (isNowMet && !wasAlreadyMet) {
      achieved.push(metric.label)
    }
  }

  return achieved
}
