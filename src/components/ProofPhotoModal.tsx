import { formatDate } from '../utils/formatDate'
import { withCacheBust } from '../utils/cacheBust'
import { ImageModal } from './ImageModal'
import type { MissionCompletion } from '../types'

interface ProofPhotoModalProps {
  completion: MissionCompletion
  onClose: () => void
}

/**
 * Full-size view of a completed day's mission proof photo — opened by
 * clicking a completed day on MissionCalendar. Thin wrapper around the
 * generic ImageModal, just supplying mission-specific copy.
 */
export function ProofPhotoModal({ completion, onClose }: ProofPhotoModalProps) {
  return (
    <ImageModal
      imageUrl={withCacheBust(completion.photoUrl, completion.updatedAt)}
      alt={`Mission proof for ${completion.missionDate}`}
      title={formatDate(completion.completedAt)}
      subtitle="Mission completed"
      onClose={onClose}
    />
  )
}
