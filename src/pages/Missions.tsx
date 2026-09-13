import { useAuth } from '../hooks/useAuth'
import { useUserProfile } from '../hooks/useUserProfile'
import { useChallenge } from '../hooks/useChallenge'
import { useMissionCalendar } from '../hooks/useMissionCalendar'
import { DAILY_MISSION_EXERCISES, WEEKEND_MISSION_EXERCISE } from '../data/constants'
import { isWeekend } from '../utils/formatDate'
import { LoadingScreen } from '../components/LoadingScreen'
import { EmptyState } from '../components/EmptyState'
import { DailyMissionCard } from '../components/DailyMissionCard'
import { MissionCalendar } from '../components/MissionCalendar'

export function Missions() {
  const { firebaseUser } = useAuth()
  const uid = firebaseUser?.uid

  const { user, loading: userLoading } = useUserProfile(uid)
  const { challenge, loading: challengeLoading } = useChallenge(user?.challengeId)
  const { completionsByDate, loading: calendarLoading } = useMissionCalendar(uid)

  if (userLoading || challengeLoading || calendarLoading) {
    return <LoadingScreen />
  }

  if (!user || !challenge) {
    return (
      <div className="p-4">
        <EmptyState
          title="Nothing to show yet"
          description="Finish setting up your profile to see your daily mission."
        />
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-5 p-4">
      <section>
        <h3 className="mb-2 text-sm font-semibold text-slate-700 dark:text-slate-200">
          Today's Mission
        </h3>
        <DailyMissionCard userId={user.id} challengeId={user.challengeId} />
      </section>

      <section>
        <h3 className="mb-2 text-sm font-semibold text-slate-700 dark:text-slate-200">
          Mission List
        </h3>
        {/* Weekday missions are the 4-exercise set; weekends swap that for
         *  a single steps-based mission instead (see isWeekend() and
         *  WEEKEND_MISSION_EXERCISE) — same card design either way, just a
         *  different, shorter list underneath it. */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {(isWeekend() ? [WEEKEND_MISSION_EXERCISE] : DAILY_MISSION_EXERCISES).map((exercise) => (
            <div
              key={exercise.label}
              className="flex flex-col items-center gap-2 rounded-xl border border-slate-200 p-3 text-center dark:border-slate-800"
            >
              <span
                className={`flex h-10 w-10 items-center justify-center rounded-full text-lg ${exercise.colorClassName}`}
                aria-hidden="true"
              >
                {exercise.icon}
              </span>
              <span className="text-sm font-medium text-slate-800 dark:text-slate-100">
                {exercise.label}
              </span>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h3 className="mb-2 text-sm font-semibold text-slate-700 dark:text-slate-200">
          Mission Calendar
        </h3>
        <MissionCalendar
          completionsByDate={completionsByDate}
          challengeStartDate={challenge.startDate}
          challengeEndDate={challenge.endDate}
        />
      </section>
    </div>
  )
}
