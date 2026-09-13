/**
 * One row in any of the Home page's leaderboards. Teams and participants
 * are both flattened to this same shape so a single reusable UI component
 * (LeaderboardSection) can render either without caring which.
 */
export interface LeaderboardEntry {
  /** teamId or userId, whichever this leaderboard is ranking by. */
  id: string
  name: string
  profileImageUrl: string | null
  /** The ranked metric itself — XP, fat-loss percentage, or muscle-gain kg,
   *  depending on which leaderboard this entry came from. Higher is always
   *  better, so every leaderboard sorts descending by this one field. */
  value: number
}
