// Near-duplicate image detection, done in the browser.
// SHA-256 only says "different". This says "different, but it looks like evidence #N".
// Each image is shrunk to a 32x32 grayscale thumbnail and compared by correlation,
// which survives resizing, re-compression and brightness changes.
import { getContract } from './chain'
import { loadEvidence } from './history'
import { loadEvidenceFile } from './storage'

const SIZE = 32
const THRESHOLD = 0.95

export const isImage = (file) => /^image\//.test(file?.type ?? '')

async function thumbprint(file) {
  const bitmap = await createImageBitmap(file, { resizeWidth: SIZE, resizeHeight: SIZE, resizeQuality: 'high' })
  const canvas = new OffscreenCanvas(SIZE, SIZE)
  const ctx = canvas.getContext('2d')
  ctx.drawImage(bitmap, 0, 0)
  const { data } = ctx.getImageData(0, 0, SIZE, SIZE)
  const gray = Array.from({ length: SIZE * SIZE }, (_, i) => 0.299 * data[i * 4] + 0.587 * data[i * 4 + 1] + 0.114 * data[i * 4 + 2])
  const mean = gray.reduce((a, b) => a + b, 0) / gray.length
  const centered = gray.map((v) => v - mean)
  const norm = Math.hypot(...centered) || 1
  return centered.map((v) => v / norm)
}

/** Registered evidence images (stored in this browser) that look like `file`, best match first. */
export async function findSimilar(file, fileHash) {
  if (!isImage(file)) return []
  const target = await thumbprint(file)
  const count = Number(await getContract().evidenceCount())
  const matches = []
  for (let id = 1; id <= count; id++) {
    const ev = await loadEvidence(id)
    if (ev.hash === fileHash) continue
    const stored = await loadEvidenceFile(ev.hash)
    if (!stored || !isImage(stored)) continue
    const other = await thumbprint(stored)
    const score = target.reduce((sum, v, i) => sum + v * other[i], 0)
    if (score >= THRESHOLD) matches.push({ evidence: ev, score })
  }
  return matches.sort((a, b) => b.score - a.score)
}
