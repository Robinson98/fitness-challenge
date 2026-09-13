import { useState, type FormEvent } from 'react'
import { FirebaseError } from 'firebase/app'
import { createMeasurement } from '../services/measurementService'
import { MEASUREMENT_WEEKS, type MeasurementWeek } from '../data/constants'
import { toDateKey } from '../utils/formatDate'
import { findNewlyAchievedGoals } from '../utils/goalAchievement'
import { FormField, FormSelect } from './FormField'
import { ImageUploadField } from './ImageUploadField'
import { EmptyState } from './EmptyState'
import { CelebrationOverlay } from './CelebrationOverlay'
import type { Measurement, Participant } from '../types'

interface LogMeasurementCardProps {
  userId: string
  challengeId: string
  participant: Participant
  /** Existing measurement history (any order) — used both to derive which
   *  weeks are already logged (so they don't show up as pickable again;
   *  see firestore.rules) and, after a successful save, to detect whether
   *  the newly logged result crosses one of the participant's goals for
   *  the first time (see findNewlyAchievedGoals in
   *  utils/goalAchievement.ts) — comparing against the previous latest
   *  measurement, not just the new one in isolation, is what keeps the
   *  celebration from popping again on every later week once a goal's
   *  already been met. */
  measurements: Measurement[]
}

/**
 * "Add result" card for My Progress — lets a participant record one
 * measurement for a not-yet-logged week (1-8); an InBody report photo is
 * required (see ImageUploadField's `required` prop and
 * createMeasurement()'s non-optional file parameter — this component's own
 * pre-submit check is just the earliest of three layers that all enforce
 * it, the other two being the service signature and firestore.rules).
 * Writes go through createMeasurement() (src/services/measurementService.ts),
 * which uploads the photo before writing the measurement doc; the live
 * `useMeasurements` subscription on the page picks up the new record
 * automatically, so this component doesn't need to know how to refetch.
 *
 * A successful save also checks findNewlyAchievedGoals() against the just-
 * submitted values and, if any goal was newly crossed, pops
 * CelebrationOverlay — kept as its own always-rendered sibling below the
 * main card content (not nested inside one particular branch) so it
 * survives the form collapsing back to the "+ Add Result" button the
 * moment the save succeeds.
 */
export function LogMeasurementCard({
  userId,
  challengeId,
  participant,
  measurements,
}: LogMeasurementCardProps) {
  const loggedWeeks = measurements.map((m) => m.week)
  const availableWeeks = MEASUREMENT_WEEKS.filter((week) => !loggedWeeks.includes(week))
  const previousMeasurement = measurements.at(-1)

  const [isOpen, setIsOpen] = useState(false)
  const [week, setWeek] = useState<MeasurementWeek>(availableWeeks[0] ?? MEASUREMENT_WEEKS[0])
  const [measuredAt, setMeasuredAt] = useState(toDateKey)
  const [weight, setWeight] = useState('')
  const [bodyFat, setBodyFat] = useState('')
  const [muscleMass, setMuscleMass] = useState('')
  const [visceralFat, setVisceralFat] = useState('')
  const [inbodyFile, setInbodyFile] = useState<File | null>(null)
  const [inbodyUploadProgress, setInbodyUploadProgress] = useState<number | null>(null)

  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [celebratingGoals, setCelebratingGoals] = useState<string[] | null>(null)

  function openForm() {
    setWeek(availableWeeks[0] ?? MEASUREMENT_WEEKS[0])
    setMeasuredAt(toDateKey())
    setWeight('')
    setBodyFat('')
    setMuscleMass('')
    setVisceralFat('')
    setInbodyFile(null)
    setInbodyUploadProgress(null)
    setError(null)
    setIsOpen(true)
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (!inbodyFile) {
      setError('Please add a photo of your InBody report.')
      return
    }
    setSubmitting(true)
    setError(null)
    try {
      const newValues = {
        weight: Number(weight),
        bodyFat: Number(bodyFat),
        muscleMass: Number(muscleMass),
        visceralFat: Number(visceralFat),
      }
      await createMeasurement(
        userId,
        { challengeId, week, measuredAt: new Date(measuredAt).getTime(), ...newValues },
        inbodyFile,
        setInbodyUploadProgress,
      )

      const newlyAchieved = findNewlyAchievedGoals(participant, previousMeasurement, newValues)
      if (newlyAchieved.length > 0) {
        setCelebratingGoals(newlyAchieved)
      }

      setIsOpen(false)
    } catch (err) {
      setError(
        err instanceof FirebaseError && err.code === 'permission-denied'
          ? `You've already logged Week ${week}.`
          : err instanceof Error
            ? err.message
            : 'Could not save your measurement. Please try again.',
      )
    } finally {
      setSubmitting(false)
      setInbodyUploadProgress(null)
    }
  }

  return (
    <>
      {availableWeeks.length === 0 ? (
        <EmptyState
          icon="🎉"
          title="All 8 weeks logged"
          description="You've recorded a measurement for every week of the challenge."
        />
      ) : !isOpen ? (
        <button
          type="button"
          onClick={openForm}
          className="w-full rounded-xl bg-emerald-600 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-700"
        >
          + Add Result
        </button>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="flex flex-col gap-4 rounded-xl border border-slate-200 p-4 dark:border-slate-800"
        >
          <div className="grid grid-cols-2 gap-3">
            <FormSelect
              id="measurement-week"
              label="Week"
              value={week}
              onChange={(e) => setWeek(Number(e.target.value) as MeasurementWeek)}
            >
              {availableWeeks.map((w) => (
                <option key={w} value={w}>
                  Week {w}
                </option>
              ))}
            </FormSelect>
            <FormField
              id="measurement-date"
              label="Date"
              type="date"
              required
              max={toDateKey()}
              value={measuredAt}
              onChange={(e) => setMeasuredAt(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <FormField
              id="measurement-weight"
              label="Weight (kg)"
              type="number"
              step="0.1"
              min={0}
              required
              value={weight}
              onChange={(e) => setWeight(e.target.value)}
            />
            <FormField
              id="measurement-bodyfat"
              label="Body fat (%)"
              type="number"
              step="0.1"
              min={0}
              max={100}
              required
              value={bodyFat}
              onChange={(e) => setBodyFat(e.target.value)}
            />
            <FormField
              id="measurement-musclemass"
              label="Muscle mass (kg)"
              type="number"
              step="0.1"
              min={0}
              required
              value={muscleMass}
              onChange={(e) => setMuscleMass(e.target.value)}
            />
            <FormField
              id="measurement-visceralfat"
              label="Visceral fat"
              type="number"
              step="0.1"
              min={0}
              required
              value={visceralFat}
              onChange={(e) => setVisceralFat(e.target.value)}
            />
          </div>

          <ImageUploadField
            id="measurement-inbody-photo"
            label="InBody report"
            required
            file={inbodyFile}
            onFileChange={setInbodyFile}
            uploadProgress={inbodyUploadProgress}
            disabled={submitting}
          />

          {error && (
            <p role="alert" className="text-sm text-red-600 dark:text-red-400">
              {error}
            </p>
          )}

          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="flex-1 rounded-xl border border-slate-200 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-800 dark:text-slate-200 dark:hover:bg-slate-900"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || !inbodyFile}
              className="flex-1 rounded-xl bg-emerald-600 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 disabled:opacity-60"
            >
              {submitting ? 'Saving…' : 'Save measurement'}
            </button>
          </div>
        </form>
      )}

      {celebratingGoals && (
        <CelebrationOverlay
          achievedLabels={celebratingGoals}
          onClose={() => setCelebratingGoals(null)}
        />
      )}
    </>
  )
}
