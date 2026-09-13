import { formatWeekLabel } from '../utils/formatDate'
import { MetricProgressRow } from './MetricProgressRow'
import { LineChartCard } from './LineChartCard'
import type { Measurement, Participant } from '../types'

interface ProgressSummarySectionProps {
  participant: Participant
  measurements: Measurement[]
}

/**
 * "Progress Summary" (start → current → goal bars) + "Trends" (weekly line
 * charts) — the read-only core of My Progress. Shared between the owner's
 * own Progress page and TeammateProgress (viewing a teammate's data read
 * only), so the two can never visually drift apart.
 */
export function ProgressSummarySection({ participant, measurements }: ProgressSummarySectionProps) {
  const latest = measurements.at(-1)

  return (
    <>
      <section>
        <h3 className="mb-2 text-sm font-semibold text-slate-700 dark:text-slate-200">
          Progress Summary
        </h3>
        <div className="flex flex-col gap-2">
          <MetricProgressRow
            label="Weight"
            unit=" kg"
            start={participant.startingWeight}
            current={latest?.weight ?? participant.startingWeight}
            target={participant.targetWeight}
          />
          <MetricProgressRow
            label="Body Fat"
            unit="%"
            start={participant.startingBodyFat}
            current={latest?.bodyFat ?? participant.startingBodyFat}
            target={participant.targetBodyFat}
          />
          <MetricProgressRow
            label="Muscle Mass"
            unit=" kg"
            start={participant.startingMuscleMass}
            current={latest?.muscleMass ?? participant.startingMuscleMass}
            target={participant.targetMuscleMass}
          />
          <MetricProgressRow
            label="Visceral Fat (Level)"
            unit=""
            start={participant.startingVisceralFat}
            current={latest?.visceralFat ?? participant.startingVisceralFat}
            target={participant.targetVisceralFat}
          />
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200">Trends</h3>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <LineChartCard
            title="Weight (kg)"
            unit=" kg"
            data={[
              { label: formatWeekLabel(0), value: participant.startingWeight },
              ...measurements.map((m) => ({ label: formatWeekLabel(m.week), value: m.weight })),
            ]}
          />
          <LineChartCard
            title="Body Fat (%)"
            unit="%"
            data={[
              { label: formatWeekLabel(0), value: participant.startingBodyFat },
              ...measurements.map((m) => ({ label: formatWeekLabel(m.week), value: m.bodyFat })),
            ]}
          />
          <LineChartCard
            title="Muscle Mass (kg)"
            unit=" kg"
            data={[
              { label: formatWeekLabel(0), value: participant.startingMuscleMass },
              ...measurements.map((m) => ({ label: formatWeekLabel(m.week), value: m.muscleMass })),
            ]}
          />
          <LineChartCard
            title="Visceral Fat (Level)"
            unit=""
            data={[
              { label: formatWeekLabel(0), value: participant.startingVisceralFat },
              ...measurements.map((m) => ({ label: formatWeekLabel(m.week), value: m.visceralFat })),
            ]}
          />
        </div>
      </section>
    </>
  )
}
