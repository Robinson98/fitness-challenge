import { useEffect, useState } from 'react'
import { getAllChallenges } from '../../services/challengeService'
import { FormSelect } from '../FormField'
import { LoadingScreen } from '../LoadingScreen'
import { MissionShortlistCard } from './MissionShortlistCard'
import type { Challenge } from '../../types'

/**
 * Daily Mission Shortlist — added to the existing Admin Dashboard alongside
 * the Firestore Data Export tool above it (see Admin.tsx). Reuses that
 * feature's read access rather than needing any of its own: missionCompletions,
 * teams and users are already globally readable by any signed-in user (see
 * firestore.rules), which already covers an admin — so this feature required
 * no rules changes at all — and reuses exportDocumentsToExcel's dynamic-xlsx-
 * import approach via exportMissionShortlistToExcel in utils/firestoreExport.ts.
 */
export function MissionShortlistSection() {
  const [challenges, setChallenges] = useState<Challenge[]>([])
  const [challengesLoading, setChallengesLoading] = useState(true)
  const [challengesError, setChallengesError] = useState<string | null>(null)
  const [selectedChallengeId, setSelectedChallengeId] = useState('')

  useEffect(() => {
    let cancelled = false
    getAllChallenges()
      .then((result) => {
        if (cancelled) return
        setChallenges(result)
        setSelectedChallengeId((current) => current || (result[0]?.id ?? ''))
        setChallengesLoading(false)
      })
      .catch((err: unknown) => {
        if (cancelled) return
        setChallengesError(err instanceof Error ? err.message : 'Could not load challenges.')
        setChallengesLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  const selectedChallenge = challenges.find((c) => c.id === selectedChallengeId) ?? null

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-50">
          Daily Mission Shortlist
        </h2>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Participants who completed the Daily Mission on every day of the selected range —
          missing even one day disqualifies them.
        </p>
      </div>

      {challengesLoading ? (
        <LoadingScreen />
      ) : challengesError ? (
        <p role="alert" className="text-sm text-red-600 dark:text-red-400">
          {challengesError}
        </p>
      ) : challenges.length === 0 ? (
        <p className="text-sm text-slate-500 dark:text-slate-400">No challenges found.</p>
      ) : (
        <>
          <div className="max-w-xs">
            <FormSelect
              id="shortlist-challenge"
              label="Select Challenge"
              value={selectedChallengeId}
              onChange={(e) => setSelectedChallengeId(e.target.value)}
            >
              {challenges.map((challenge) => (
                <option key={challenge.id} value={challenge.id}>
                  {challenge.name}
                </option>
              ))}
            </FormSelect>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <MissionShortlistCard label="First 1 Days" requiredDays={1} challenge={selectedChallenge} />
            <MissionShortlistCard label="First 15 Days" requiredDays={15} challenge={selectedChallenge} />
            <MissionShortlistCard label="First 30 Days" requiredDays={30} challenge={selectedChallenge} />
            <MissionShortlistCard label="First 45 Days" requiredDays={45} challenge={selectedChallenge} />
          </div>
        </>
      )}
    </div>
  )
}
