import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getContract } from '../lib/chain'
import { fmtTime, loadEvidence } from '../lib/history'
import Icon from './Icon'
import { Card } from './ui'

const ROLE_ICON = { Officer: 'shield', Analyst: 'search', Court: 'gavel' }
const roleOf = (name) => name?.match(/\((\w+)\)$/)?.[1]

// Turns the raw timeline into stations (who held the file) and the links between them.
function toStations(timeline) {
  const stations = []
  for (const it of timeline) {
    if (it.type === 'registered') stations.push({ name: it.actorName, ts: it.ts, tx: it.tx, label: 'Registered', checks: [] })
    else if (it.type === 'accepted') stations.push({ name: it.actorName, ts: it.ts, tx: it.tx, label: 'Received', checks: [] })
    else if (it.type === 'verified' || it.type === 'tamper') stations.at(-1)?.checks.push(it)
  }
  const last = timeline.filter((t) => ['sent', 'accepted', 'cancelled'].includes(t.type)).at(-1)
  const pending = last?.type === 'sent' ? last : null
  return { stations, pending }
}

export default function CustodyJourney({ evidence, timeline }) {
  const [children, setChildren] = useState([])
  const { stations, pending } = toStations(timeline)

  useEffect(() => {
    let live = true
    const load = async () => {
      const ids = await getContract().getCaseEvidenceIds(evidence.caseId)
      const all = await Promise.all(ids.map((i) => loadEvidence(i)))
      if (live) setChildren(all.filter((e) => e.parentId === evidence.id))
    }
    load().catch(console.error)
    return () => { live = false }
  }, [evidence.id, evidence.caseId, timeline.length])

  if (!stations.length) return null

  return (
    <Card title="Custody journey" right={<span className="text-xs text-slate-500">Read live from the blockchain</span>}>
      <div className="flex items-start overflow-x-auto pb-2">
        {stations.map((s, i) => {
          const tampered = s.checks.some((c) => c.type === 'tamper')
          const current = i === stations.length - 1
          const role = roleOf(s.name)
          return (
            <div key={s.tx} className="flex items-start">
              {i > 0 && <Connector />}
              <div className="node-in w-36 shrink-0 text-center" style={{ animationDelay: `${i * 150}ms` }}>
                <div className={`mx-auto flex h-14 w-14 items-center justify-center rounded-full border-2 ${tampered ? 'border-red-500 bg-red-500/15 text-red-400' : 'border-lime-300 bg-lime-300/10 text-lime-300'} ${current && !pending ? 'glow' : ''}`}>
                  <Icon name={tampered ? 'alert' : ROLE_ICON[role] ?? 'user'} className="h-6 w-6" />
                </div>
                <div className="mt-2 text-xs font-semibold">{s.name.replace(/ \(\w+\)$/, '')}</div>
                <div className="text-[11px] text-slate-500">{role} · {s.label}</div>
                <div className="text-[11px] text-slate-500">{fmtTime(s.ts)}</div>
                <code className="text-[10px] text-slate-600">{s.tx.slice(0, 10)}…</code>
                {tampered && <div className="mt-1 rounded bg-red-500/15 px-1 text-[11px] font-bold text-red-400">Tamper detected here</div>}
                {!tampered && s.checks.length > 0 && <div className="mt-1 text-[11px] font-semibold text-lime-300">Verified intact</div>}
              </div>
            </div>
          )
        })}
        {pending && (
          <div className="flex items-start">
            <Connector pending />
            <div className="w-36 shrink-0 text-center">
              <div className="mx-auto flex h-14 w-14 animate-pulse items-center justify-center rounded-full border-2 border-dashed border-amber-300 text-amber-300">
                <Icon name="transfer" className="h-6 w-6" />
              </div>
              <div className="mt-2 text-xs font-semibold">{pending.toName.replace(/ \(\w+\)$/, '')}</div>
              <div className="text-[11px] text-amber-300">Waiting to accept</div>
            </div>
          </div>
        )}
      </div>

      {children.length > 0 && (
        <div className="mt-3 border-t border-slate-800 pt-3">
          <div className="mb-2 text-xs uppercase tracking-wider text-slate-500">Derived from this evidence</div>
          <div className="flex flex-wrap gap-2">
            {children.map((c) => (
              <Link key={c.id} to={`/evidence/${c.id}`} className="flex items-center gap-2 rounded-lg border border-sky-400/40 bg-sky-400/10 px-3 py-2 text-xs text-sky-200 hover:bg-sky-400/20">
                ↳ <Icon name="file" className="h-4 w-4" /> #{c.id} {c.fileName}
              </Link>
            ))}
          </div>
        </div>
      )}
    </Card>
  )
}

function Connector({ pending }) {
  return <div className={`mt-7 h-0.5 w-10 shrink-0 ${pending ? 'border-t-2 border-dashed border-amber-300/60' : 'flow'}`} />
}
