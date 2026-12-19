// Rebuilds an evidence item's full chain-of-custody from on-chain events.
import { DEPLOYMENT, displayName, getContract } from './chain'

const FROM_BLOCK = DEPLOYMENT.deployBlock ?? 0

export async function loadEvidence(id) {
  const c = getContract()
  const ev = await c.getEvidence(id)
  return {
    id: Number(ev.id),
    hash: ev.sha256Hash,
    caseId: ev.caseId,
    fileName: ev.fileName,
    description: ev.description,
    parentId: Number(ev.parentId),
    registeredBy: ev.registeredBy,
    currentHolder: ev.currentHolder,
    pendingHolder: ev.pendingHolder,
    registeredAt: Number(ev.registeredAt),
  }
}

export async function loadTimeline(id) {
  const c = getContract()
  const q = (filter) => c.queryFilter(filter, FROM_BLOCK)
  const [reg, init, acc, canc, ver] = await Promise.all([
    q(c.filters.EvidenceRegistered(id)),
    q(c.filters.TransferInitiated(id)),
    q(c.filters.TransferAccepted(id)),
    q(c.filters.TransferCancelled(id)),
    q(c.filters.VerificationLogged(id)),
  ])

  const items = [
    ...reg.map((e) => ({ type: 'registered', ts: e.args.timestamp, actor: e.args.registeredBy, tx: e.transactionHash })),
    ...init.map((e) => ({ type: 'sent', ts: e.args.timestamp, actor: e.args.from, to: e.args.to, note: e.args.note, tx: e.transactionHash })),
    ...acc.map((e) => ({ type: 'accepted', ts: e.args.timestamp, actor: e.args.to, from: e.args.from, tx: e.transactionHash })),
    ...canc.map((e) => ({ type: 'cancelled', ts: e.args.timestamp, actor: e.args.by, tx: e.transactionHash })),
    ...ver.map((e) => ({ type: e.args.matched ? 'verified' : 'tamper', ts: e.args.timestamp, actor: e.args.verifier, submitted: e.args.submittedHash, tx: e.transactionHash })),
  ]

  for (const it of items) {
    it.ts = Number(it.ts)
    it.actorName = await displayName(it.actor)
    if (it.to) it.toName = await displayName(it.to)
    if (it.from) it.fromName = await displayName(it.from)
  }
  return items.sort((a, b) => a.ts - b.ts)
}

export function describeEvent(it) {
  switch (it.type) {
    case 'registered': return `Registered by ${it.actorName}`
    case 'sent': return `Handover sent by ${it.actorName} to ${it.toName}${it.note ? ` — "${it.note}"` : ''}`
    case 'accepted': return `Received by ${it.actorName} from ${it.fromName}`
    case 'cancelled': return `Handover cancelled by ${it.actorName}`
    case 'verified': return `Integrity verified by ${it.actorName}: INTACT`
    case 'tamper': return `Integrity check by ${it.actorName}: TAMPERED file detected`
    default: return it.type
  }
}

export const fmtTime = (ts) => new Date(ts * 1000).toLocaleString()
