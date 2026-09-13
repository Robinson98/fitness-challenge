import { useAuth } from '../hooks/useAuth'
import { useUserProfile } from '../hooks/useUserProfile'
import { useParticipant } from '../hooks/useParticipant'
import { useMeasurements } from '../hooks/useMeasurements'
import { LoadingScreen } from '../components/LoadingScreen'
import { EmptyState } from '../components/EmptyState'
import { LogMeasurementCard } from '../components/LogMeasurementCard'
import { ProgressSummarySection } from '../components/ProgressSummarySection'
import { MeasurementHistoryTable } from '../components/MeasurementHistoryTable'

export function Progress() {
  const { firebaseUser } = useAuth()
  const uid = firebaseUser?.uid

  const { user, loading: userLoading } = useUserProfile(uid)
  const { participant, loading: participantLoading } = useParticipant(uid)
  const { measurements, loading: measurementsLoading } = useMeasurements(uid)

  if (userLoading || participantLoading || measurementsLoading) {
    return <LoadingScreen />
  }

  if (!user || !participant) {
    return (
      <div className="p-4">
        <EmptyState
          title="Nothing to show yet"
          description="Finish setting up your profile to see your progress."
        />
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-5 p-4">
      <ProgressSummarySection participant={participant} measurements={measurements} />

      <section>
        <h3 className="mb-2 text-sm font-semibold text-slate-700 dark:text-slate-200">
          Add result
        </h3>
        <LogMeasurementCard
          userId={user.id}
          challengeId={user.challengeId}
          participant={participant}
          measurements={measurements}
        />
      </section>

      <section>
        <h3 className="mb-2 text-sm font-semibold text-slate-700 dark:text-slate-200">
          Measurement History
        </h3>
        {measurements.length === 0 ? (
          <EmptyState
            icon="📋"
            title="No measurements yet"
            description="Your weekly check-ins will be listed here once they come in."
          />
        ) : (
          <MeasurementHistoryTable userId={user.id} measurements={measurements} />
        )}
      </section>
    </div>
  )
}
