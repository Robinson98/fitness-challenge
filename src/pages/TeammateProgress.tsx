import { Link, useParams } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { useUserProfile } from '../hooks/useUserProfile'
import { useTeamMembers } from '../hooks/useTeamMembers'
import { useParticipant } from '../hooks/useParticipant'
import { useMeasurements } from '../hooks/useMeasurements'
import { LoadingScreen } from '../components/LoadingScreen'
import { EmptyState } from '../components/EmptyState'
import { ProgressSummarySection } from '../components/ProgressSummarySection'
import { MeasurementHistoryTable } from '../components/MeasurementHistoryTable'

/**
 * Read-only "My Progress"-equivalent for a *teammate*, reached by tapping
 * their card on the Team page. Reuses the exact same summary/trends/history
 * components as the owner's own Progress page, just without
 * LogMeasurementCard or any edit action — only the owner of a
 * participant/measurements doc may write to it (see firestore.rules'
 * sameTeam() read exception, which is what makes this page's reads work at
 * all: teammates, not just the owner, can read participants/measurements).
 */
export function TeammateProgress() {
  const { userId } = useParams<{ userId: string }>()
  const { firebaseUser } = useAuth()
  const currentUid = firebaseUser?.uid

  const { user: currentUser, loading: currentUserLoading } = useUserProfile(currentUid)
  const { members, loading: membersLoading } = useTeamMembers(currentUser?.teamId ?? undefined)
  const { participant, loading: participantLoading } = useParticipant(userId)
  const { measurements, loading: measurementsLoading } = useMeasurements(userId)

  if (currentUserLoading || membersLoading || participantLoading || measurementsLoading) {
    return <LoadingScreen />
  }

  // Confirms (for display purposes — firestore.rules is the real
  // enforcement) that the requested userId is actually a teammate, and
  // gives us their name/photo without a separate users/{uid} read (that
  // collection stays owner-only; teams/{teamId}/members already has what we
  // need — see TeamMemberCard).
  const member = members.find((m) => m.userId === userId)

  if (!member || !participant) {
    return (
      <div className="p-4">
        <EmptyState
          title="Nothing to show"
          description="This teammate's progress isn't available right now."
        />
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-5 p-4">
      <div className="flex items-center gap-3">
        <div
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-lg font-semibold text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400"
          aria-hidden="true"
        >
          {member.profileImageUrl ? (
            <img
              src={member.profileImageUrl}
              alt=""
              className="h-full w-full rounded-full object-cover"
            />
          ) : (
            member.name.charAt(0).toUpperCase()
          )}
        </div>
        <div>
          <p className="text-lg font-semibold text-slate-900 dark:text-slate-50">
            {member.name}'s Progress
          </p>
          <Link
            to="/team"
            className="text-xs font-medium text-emerald-600 hover:underline dark:text-emerald-400"
          >
            ← Back to Team
          </Link>
        </div>
      </div>

      <ProgressSummarySection participant={participant} measurements={measurements} />

      <section>
        <h3 className="mb-2 text-sm font-semibold text-slate-700 dark:text-slate-200">
          Measurement History
        </h3>
        {measurements.length === 0 ? (
          <EmptyState
            icon="📋"
            title="No measurements yet"
            description={`${member.name} hasn't logged a weekly check-in yet.`}
          />
        ) : (
          <MeasurementHistoryTable userId={member.userId} measurements={measurements} readOnly />
        )}
      </section>
    </div>
  )
}
