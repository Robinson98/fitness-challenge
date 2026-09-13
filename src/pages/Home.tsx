import { useAuth } from '../hooks/useAuth'
import { useUserProfile } from '../hooks/useUserProfile'
import { useChallengeProgress } from '../hooks/useChallengeProgress'
import { useLeaderboards } from '../hooks/useLeaderboards'
import { useUpcomingEvents } from '../hooks/useUpcomingEvents'
import { ChallengeProgressCard } from '../components/ChallengeProgressCard'
import { LeaderboardSection } from '../components/LeaderboardSection'
import { UpcomingEventsSection } from '../components/UpcomingEventsSection'
import { LoadingScreen } from '../components/LoadingScreen'
import { EmptyState } from '../components/EmptyState'

export function Home() {
  const { firebaseUser } = useAuth()
  const uid = firebaseUser?.uid

  const { user, loading: userLoading } = useUserProfile(uid)
  const {
    challenge,
    progress,
    loading: challengeLoading,
  } = useChallengeProgress(user?.challengeId)
  const { team, fatLoss, muscleGain, refresh } = useLeaderboards(user?.challengeId)
  const { events, loading: eventsLoading, error: eventsError } = useUpcomingEvents()

  if (userLoading || challengeLoading) {
    return <LoadingScreen />
  }

  if (!user || !challenge || !progress) {
    return (
      <div className="p-4">
        <EmptyState
          title="Nothing to show yet"
          description="Finish setting up your profile to see your challenge progress."
        />
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-5 p-4">
      <ChallengeProgressCard challenge={challenge} progress={progress} />

      <UpcomingEventsSection events={events} loading={eventsLoading} error={eventsError} />

      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-slate-500 dark:text-slate-400">
          Leaderboards
        </h2>
        <button
          type="button"
          onClick={refresh}
          className="text-xs font-medium text-emerald-600 hover:underline dark:text-emerald-400"
        >
          Refresh
        </button>
      </div>

      <LeaderboardSection
        title="Top 10 Team Score"
        icon="🏆"
        entries={team.entries}
        loading={team.loading}
        error={team.error}
        formatValue={(value) => `${value} XP`}
        currentId={user.teamId ?? undefined}
        highlightLabel="Your Team"
        emptyMessage="No teams have logged any missions yet."
      />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <LeaderboardSection
          title="Top 10 Fat Loss MVP"
          icon="🔥"
          entries={fatLoss.entries}
          loading={fatLoss.loading}
          error={fatLoss.error}
          formatValue={(value) => `${(-value) > 0 ? '+' : ''}${(-value).toFixed(1)}%`}
          currentId={user.id}
          emptyMessage="No check-ins logged yet."
        />

        <LeaderboardSection
          title="Top 10 Muscle Gain"
          icon="💪"
          entries={muscleGain.entries}
          loading={muscleGain.loading}
          error={muscleGain.error}
          formatValue={(value) => `${value >= 0 ? '+' : ''}${value.toFixed(1)} kg`}
          currentId={user.id}
          emptyMessage="No check-ins logged yet."
        />
      </div>
    </div>
  )
}
