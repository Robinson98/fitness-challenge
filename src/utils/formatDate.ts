/** Formats an epoch-millis timestamp as e.g. "12 Jan 2026". */
export function formatDate(epochMillis: number): string {
  return new Date(epochMillis).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

/** Short form for chart x-axis ticks, e.g. "Wk 3". */
export function formatWeekLabel(week: number): string {
  return week === 0 ? 'Start' : `Week ${week}`
}

/**
 * yyyy-mm-dd for a date input's value or a date-keyed Firestore doc id (see
 * measurementService.ts's `${userId}_w${week}` and missionService.ts's
 * `${userId}_${date}`), from an epoch-millis timestamp — defaults to right
 * now. Deliberately uses the browser's *local* calendar date (not
 * `toISOString`, which is UTC and would put a late-night or early-morning
 * check-in on the wrong day for anyone outside UTC) — "today" should mean
 * the participant's today, and a mission calendar built from this same
 * function stays in sync with it.
 */
export function toDateKey(epochMillis: number = Date.now()): string {
  const date = new Date(epochMillis)
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

/**
 * Epoch millis for local midnight on the given day (defaults to today) —
 * used wherever a comparison needs "today" to mean the whole calendar day,
 * not the exact instant right now (e.g. the Home page's Upcoming Events
 * still showing an event scheduled for later today, rather than it dropping
 * off the list the moment its stored eventDate timestamp passes). Same
 * local-calendar-date bias as toDateKey(), just returned as a comparable
 * epoch-millis number instead of a yyyy-mm-dd string.
 */
export function startOfDayMillis(epochMillis: number = Date.now()): number {
  const date = new Date(epochMillis)
  date.setHours(0, 0, 0, 0)
  return date.getTime()
}

/**
 * True for Saturday/Sunday in the *local* calendar (same local-date bias as
 * every other function here) — used by Missions.tsx to swap the weekday
 * exercise list for the weekend's single steps-based mission. `getDay()`
 * returns 0 for Sunday, 6 for Saturday.
 */
export function isWeekend(epochMillis: number = Date.now()): boolean {
  const day = new Date(epochMillis).getDay()
  return day === 0 || day === 6
}
