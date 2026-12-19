import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { DEPLOYMENT, displayName, getContract } from '../lib/chain'
import { fmtTime, loadEvidence } from '../lib/history'
import { Badge, Card } from './ui'

// Every failed integrity check recorded on-chain, across all cases, newest first.
async function loadAlerts() {
  const c = getContract()
  const logs = await c.queryFilter(c.filters.VerificationLogged(), DEPLOYMENT.deployBlock ?? 0)
  const failed = logs.filter((l) => !l.args.matched).reverse()
  return Promise.all(
    failed.map(async (l) => ({
      key: `${l.transactionHash}-${l.index}`,
      ts: Number(l.args.timestamp),
      by: await displayName(l.args.verifier),
      evidence: await loadEvidence(l.args.evidenceId),
    })),
  )
}

export default function TamperAlerts() {
  const [alerts, setAlerts] = useState([])

  useEffect(() => { loadAlerts().then(setAlerts).catch(console.error) }, [])

  if (alerts.length === 0) return null

  return (
    <Card title="Tamper alerts" className="border-red-500/40 bg-red-500/5" right={<Badge tone="red">{alerts.length} failed check{alerts.length > 1 ? 's' : ''}</Badge>}>
      <ul className="divide-y divide-red-500/20">
        {alerts.map((a) => (
          <li key={a.key}>
            <Link to={`/evidence/${a.evidence.id}`} className="block py-2 hover:text-red-300">
              <div className="text-sm font-semibold text-red-400">
                ⚠ {a.evidence.caseId}: evidence #{a.evidence.id} {a.evidence.fileName}
              </div>
              <div className="text-xs text-slate-400">Mismatch recorded by {a.by} · {fmtTime(a.ts)}</div>
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  )
}
