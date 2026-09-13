import type { MissionCompletion } from '../types'

const MS_PER_DAY = 24 * 60 * 60 * 1000

/** Whole-calendar-day-only conversion of a yyyy-mm-dd key to a fixed UTC
 *  instant — used purely to diff two date keys in whole days. Deliberately
 *  NOT epoch-millis subtraction against a Challenge's real `startDate`
 *  timestamp (that field can carry a time-of-day component from whenever
 *  the challenge doc was created), and deliberately UTC rather than the
 *  browser's local timezone, so the day-number result can't shift by one
 *  around a DST change or depending on what timezone the admin happens to
 *  be viewing from. */
function dateKeyToUtcMillis(dateKey: string): number {
  const [year, month, day] = dateKey.split('-').map(Number)
  return Date.UTC(year, month - 1, day)
}

/**
 * 1-indexed challenge day number for a given yyyy-mm-dd date key — the
 * challenge's own start date (reduced to a date key first via toDateKey(),
 * same as missionDate's own convention) is day 1. This is the Daily
 * Mission Shortlist's only source of "day N" — missionCompletions has no
 * `day` field, only `missionDate`, so every day-range check in this module
 * goes through here rather than trusting a stored day number.
 */
export function challengeDayNumber(challengeStartDateKey: string, missionDateKey: string): number {
  const days = Math.round(
    (dateKeyToUtcMillis(missionDateKey) - dateKeyToUtcMillis(challengeStartDateKey)) / MS_PER_DAY,
  )
  return days + 1
}

export interface MissionDayCompletion {
  userId: string
  teamId: string | null
  day: number
}

/** Reduces every *completed* mission in a challenge to just the fields the
 *  shortlist needs, with each one's challenge day number attached.
 *  Uncompleted records (there shouldn't be any in practice — see
 *  missionService.ts — but the field exists, so this checks it rather than
 *  assuming) are dropped here. */
export function toDayCompletions(
  completions: MissionCompletion[],
  challengeStartDateKey: string,
): MissionDayCompletion[] {
  return completions
    .filter((completion) => completion.completed)
    .map((completion) => ({
      userId: completion.userId,
      teamId: completion.teamId,
      day: challengeDayNumber(challengeStartDateKey, completion.missionDate),
    }))
}

export interface MissionShortlistQualifier {
  userId: string
  teamId: string | null
  completedDays: number
}

/**
 * Groups completions by participant and keeps only those who completed
 * EVERY day from 1 to `requiredDays` — not just `requiredDays` completions
 * total. A participant missing Day 5 but with 20 completions on other days
 * must NOT qualify; a raw count can't tell those two cases apart, so this
 * tracks the actual *set* of distinct days completed per participant
 * (deduping days along the way — a defensive step, since
 * missionCompletions' deterministic per-day doc id already makes a
 * duplicate day practically impossible) and only accepts a participant
 * whose set size equals `requiredDays`. That equality is sufficient, not
 * just necessary: every day in the set is already constrained to
 * [1, requiredDays] below, and a range of that many consecutive integers
 * has exactly `requiredDays` distinct values — so a same-size subset of it
 * can only be the whole range.
 */
export function findQualifyingParticipants(
  dayCompletions: MissionDayCompletion[],
  requiredDays: number,
): MissionShortlistQualifier[] {
  const daysByUser = new Map<string, Set<number>>()
  const teamByUser = new Map<string, string | null>()

  for (const { userId, teamId, day } of dayCompletions) {
    if (day < 1 || day > requiredDays) continue
    if (!daysByUser.has(userId)) daysByUser.set(userId, new Set())
    daysByUser.get(userId)!.add(day)
    teamByUser.set(userId, teamId)
  }

  const qualifiers: MissionShortlistQualifier[] = []
  for (const [userId, days] of daysByUser) {
    if (days.size === requiredDays) {
      qualifiers.push({ userId, teamId: teamByUser.get(userId) ?? null, completedDays: days.size })
    }
  }
  return qualifiers
}
