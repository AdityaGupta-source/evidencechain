import { useEffect, useState } from 'react'
import { DEPLOYMENT, getContract } from '../lib/chain'
import { Card } from './ui'

// Two small charts built from on-chain data: evidence per case, and integrity check results.
export default function Charts({ cases }) {
  const [checks, setChecks] = useState({ intact: 0, tampered: 0 })

  useEffect(() => {
    const c = getContract()
    c.queryFilter(c.filters.VerificationLogged(), DEPLOYMENT.deployBlock ?? 0)
      .then((logs) => {
        const intact = logs.filter((l) => l.args.matched).length
        setChecks({ intact, tampered: logs.length - intact })
      })
      .catch(console.error)
  }, [])

  if (!cases.length) return null

  const max = Math.max(1, ...cases.map((c) => c.evidenceCount))
  const total = checks.intact + checks.tampered
  const pct = total ? Math.round((checks.intact / total) * 100) : 0

  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Card title="Evidence per case">
        <ul className="space-y-2">
          {cases.slice(0, 5).map((c) => (
            <li key={c.id} className="flex items-center gap-3 text-xs">
              <span className="w-28 shrink-0 truncate text-slate-400">{c.id}</span>
              <div className="h-3 flex-1 rounded-full bg-slate-800">
                <div className="h-3 rounded-full bg-lime-300 transition-all duration-700" style={{ width: `${(c.evidenceCount / max) * 100}%` }} />
              </div>
              <span className="w-5 text-right font-semibold">{c.evidenceCount}</span>
            </li>
          ))}
        </ul>
      </Card>
      <Card title="Integrity checks on record">
        <div className="flex items-center gap-5">
          <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-full"
            style={{ background: total ? `conic-gradient(#bef264 ${pct}%, #ef4444 0)` : '#1e293b' }}>
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-slate-900 text-lg font-bold">{total}</div>
          </div>
          <ul className="space-y-1 text-sm">
            <li><span className="mr-2 inline-block h-2 w-2 rounded-full bg-lime-300" />{checks.intact} intact</li>
            <li><span className="mr-2 inline-block h-2 w-2 rounded-full bg-red-500" />{checks.tampered} tampered</li>
          </ul>
        </div>
      </Card>
    </div>
  )
}
