// SHA-256 fingerprinting, done entirely in the browser.
// The file never leaves the user's machine to prove its integrity.

export async function sha256Bytes(bytes) {
  const digest = await crypto.subtle.digest('SHA-256', bytes)
  return '0x' + [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

export async function sha256File(file) {
  return sha256Bytes(await file.arrayBuffer())
}

/** Returns a copy of the file with exactly one byte flipped: the tamper demo. */
export async function tamperOneByte(file) {
  const bytes = new Uint8Array(await file.arrayBuffer())
  const index = Math.floor(bytes.length / 2)
  const before = bytes[index]
  bytes[index] = before ^ 0x01
  const name = file.name.replace(/(\.[^.]*)?$/, '_edited$1')
  return {
    file: new File([bytes], name, { type: file.type }),
    index,
    before,
    after: bytes[index],
  }
}

export const shortHash = (h) => (h ? `${h.slice(0, 10)}…${h.slice(-8)}` : '')
