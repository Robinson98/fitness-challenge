/**
 * Client-side JPEG compression, run before a mission proof photo is
 * uploaded (see missionService.ts) — no image-processing library is
 * installed, so this uses the Canvas API directly, which is more than
 * enough for a one-shot "shrink a phone screenshot" job.
 */

export interface CompressedImage {
  blob: Blob
  width: number
  height: number
}

/** Long-edge cap — a full-res phone photo is far larger than a proof photo needs to be. */
const MAX_DIMENSION = 1600
/** Best-effort target band from the spec; a genuinely small/simple source
 *  image (e.g. a plain screenshot) may still land under this even at max
 *  quality, which is fine — we never *inflate* an image to hit the floor. */
const TARGET_MAX_BYTES = 700 * 1024
const MAX_QUALITY = 0.92
const MIN_QUALITY = 0.5
const QUALITY_STEP = 0.12
const MAX_QUALITY_ATTEMPTS = 6

function fitWithinMaxDimension(
  width: number,
  height: number,
  max: number,
): { width: number; height: number } {
  if (width <= max && height <= max) return { width, height }
  const scale = max / Math.max(width, height)
  return { width: Math.round(width * scale), height: Math.round(height * scale) }
}

/** Decodes a File into something drawable on a canvas, preferring
 *  createImageBitmap (faster, off the main thread) with an <img> fallback
 *  for older browsers. */
async function decodeImage(
  file: File,
): Promise<{ source: CanvasImageSource; width: number; height: number; cleanup: () => void }> {
  if ('createImageBitmap' in window) {
    const bitmap = await createImageBitmap(file)
    return {
      source: bitmap,
      width: bitmap.width,
      height: bitmap.height,
      cleanup: () => bitmap.close(),
    }
  }

  const objectUrl = URL.createObjectURL(file)
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image()
    el.onload = () => resolve(el)
    el.onerror = () => reject(new Error('Could not read that image.'))
    el.src = objectUrl
  })
  return {
    source: img,
    width: img.naturalWidth,
    height: img.naturalHeight,
    cleanup: () => URL.revokeObjectURL(objectUrl),
  }
}

function canvasToJpegBlob(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('Could not compress that image.'))),
      'image/jpeg',
      quality,
    )
  })
}

/**
 * Resizes to at most MAX_DIMENSION on the long edge, then steps JPEG quality
 * down until the result is under TARGET_MAX_BYTES (or quality bottoms out).
 * Always re-encodes as JPEG regardless of the source format, since the
 * Storage path this feeds (missionProof/{userId}/{missionDate}.jpg) is a
 * fixed `.jpg`.
 */
export async function compressImageToJpeg(file: File): Promise<CompressedImage> {
  const { source, width: sourceWidth, height: sourceHeight, cleanup } = await decodeImage(file)
  try {
    const { width, height } = fitWithinMaxDimension(sourceWidth, sourceHeight, MAX_DIMENSION)

    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('Could not process that image on this device.')
    ctx.drawImage(source, 0, 0, width, height)

    let quality = MAX_QUALITY
    let blob = await canvasToJpegBlob(canvas, quality)

    for (
      let attempt = 0;
      attempt < MAX_QUALITY_ATTEMPTS && blob.size > TARGET_MAX_BYTES && quality > MIN_QUALITY;
      attempt++
    ) {
      quality = Math.max(MIN_QUALITY, quality - QUALITY_STEP)
      blob = await canvasToJpegBlob(canvas, quality)
    }

    return { blob, width, height }
  } finally {
    cleanup()
  }
}
