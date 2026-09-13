import { Link } from 'react-router-dom'
import type { MemberScore } from '../hooks/useTeamScore'
import type { TeamMember } from '../types'

interface TeamMemberCardProps {
  member: TeamMember
  /** Undefined only very briefly, while useTeamScore's first snapshot is
   *  still loading — rendered as zeroes rather than a spinner per member. */
  score: MemberScore | undefined
  isCurrentUser: boolean
}

/**
 * One row on the Team page: avatar, name (+ Captain badge), mission
 * count/XP, and today's completion status. The whole card links to that
 * member's progress — your own editable Progress page for "You", or a
 * read-only view of a teammate's (TeammateProgress) for anyone else.
 */
export function TeamMemberCard({ member, score, isCurrentUser }: TeamMemberCardProps) {
  return (
    <Link
      to={isCurrentUser ? '/progress' : `/team/members/${member.userId}`}
      className="flex items-center gap-3 rounded-xl border border-slate-200 p-3 transition-colors hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-900"
    >
      <div
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-sm font-semibold text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400"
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

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-50">
            {member.name}
            {isCurrentUser && ' (You)'}
          </p>
          {member.role === 'captain' && (
            <span className="shrink-0 rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700 dark:bg-amber-500/10 dark:text-amber-400">
              Captain
            </span>
          )}
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          {score?.completedCount ?? 0} missions · {score?.xp ?? 0} XP
        </p>
      </div>

      <span
        className={`shrink-0 rounded-full px-2 py-1 text-[11px] font-semibold ${
          score?.completedToday
            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400'
            : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
        }`}
      >
        {score?.completedToday ? 'Done today' : 'Not yet'}
      </span>
    </Link>
  )
}
