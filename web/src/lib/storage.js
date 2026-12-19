// Evidence files stay off-chain, in this browser's IndexedDB, keyed by their SHA-256 hash.
// Only the hash is ever written to the blockchain.
import { get, set } from 'idb-keyval'

export async function saveEvidenceFile(hash, file) {
  await set(`evidence:${hash}`, { blob: file, name: file.name, type: file.type, savedAt: Date.now() })
}

export async function loadEvidenceFile(hash) {
  const rec = await get(`evidence:${hash}`)
  if (!rec) return null
  return new File([rec.blob], rec.name, { type: rec.type })
}

export function downloadFile(file) {
  const url = URL.createObjectURL(file)
  const a = document.createElement('a')
  a.href = url
  a.download = file.name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
