import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Badge, Button, Card, Input } from '../components/ui'
import { DEPLOYMENT, ROLE_NAMES, displayName, getContract } from '../lib/chain'
import { fmtTime, loadEvidence } from '../lib/history'

const TYPES = {
  case: { label: 'Case', tone: 'slate' },
  evidence: { label: 'Evidence', tone: 'lime' },
  custody: { label: 'Custody', tone: 'amber' },
  check: { label: 'Check', tone: 'lime' },
  tamper: { label: 'Tamper', tone: 'red' },
  user: { label: 'User', tone: 'slate' },
}

// Every event the contract has ever emitted, newest first.
async function loadActivity() {
  const c = getContract()
  const logs = await c.queryFilter('*', DEPLOYMENT.deployBlock ?? 0)
  const names = new Map()
  const fileOf = async (id) => {
    if (!names.has(id)) names.set(id, await loadEvidence(id))
    const e = names.get(id)
    return `#${e.id} ${e.fileName} (${e.caseId})`
  }

  const rows = []
  for (const log of logs) {
    const a = log.args
    const base = { key: `${log.blockNumber}-${log.index}`, block: log.blockNumber, index: log.index, tx: log.transactionHash }
    const add = (type, text, link, ts) => rows.push({ ...base, type, text, link, ts: ts === undefined ? null : Number(ts) })
    const id = a?.evidenceId
    switch (log.eventName) {
      case 'CaseCreated':
        add('case', `${await displayName(a.createdBy)} opened case ${a.caseId}: ${a.title}`, `/case/${encodeURIComponent(a.caseId)}`, a.timestamp)
        break
      case 'EvidenceRegistered':
        add('evidence', `${await displayName(a.registeredBy)} registered ${await fileOf(id)}`, `/evidence/${id}`, a.timestamp)
        break
      case 'TransferInitiated':
        add('custody', `${await displayName(a.from)} sent ${await fileOf(id)} to ${await displayName(a.to)}`, `/evidence/${id}`, a.timestamp)
        break
      case 'TransferAccepted':
        add('custody', `${await displayName(a.to)} accepted ${await fileOf(id)}`, `/evidence/${id}`, a.timestamp)
        break
      case 'TransferCancelled':
        add('custody', `${await displayName(a.by)} cancelled or refused the handover of ${await fileOf(id)}`, `/evidence/${id}`, a.timestamp)
        break
      case 'VerificationLogged':
        add(a.matched ? 'check' : 'tamper', `${await displayName(a.verifier)} checked ${await fileOf(id)}: ${a.matched ? 'intact' : 'TAMPERED'}`, `/evidence/${id}`, a.timestamp)
        break
      case 'RoleAssigned':
        add('user', Number(a.role) === 0 ? `${a.displayName} was removed` : `${a.displayName} was given the ${ROLE_NAMES[Number(a.role)]} role`)
        break
    }
  }
  return rows.sort((x, y) => y.block - x.block || y.index - x.index)
}

export default function ActivityPage() {
  const [rows, setRows] = useState(null)
  const [query, setQuery] = useState('')
  const [type, setType] = useState('all')

  const load = () => loadActivity().then(setRows).catch(console.error)
  useEffect(() => { load() }, [])

  const shown = (rows ?? []).filter((r) => (type === 'all' || r.type === type) && r.text.toLowerCase().includes(query.toLowerCase()))

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Activity log</h1>
        <p className="text-sm text-slate-500">Every action recorded on the blockchain. Nothing here can be edited or deleted.</p>
      </div>
      <div className="flex flex-wrap gap-3">
        <div className="min-w-64 flex-1"><Input placeholder="Search by name, case or file" value={query} onChange={(e) => setQuery(e.target.value)} /></div>
        <select value={type} onChange={(e) => setType(e.target.value)} className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm">
          <option value="all">All types</option>
          {Object.entries(TYPES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
        </select>
        <Button variant="ghost" onClick={load}>Refresh</Button>
      </div>
      <Card>
        {!rows ? <p className="text-sm text-slate-500">Loading…</p> : shown.length === 0 ? <p className="text-sm text-slate-500">Nothing matches.</p> : (
          <ul className="divide-y divide-slate-800">
            {shown.map((r) => (
              <li key={r.key} className="flex items-start gap-3 py-3">
                <Badge tone={TYPES[r.type].tone}>{TYPES[r.type].label}</Badge>
                <div>
                  <div className="text-sm">{r.link ? <Link to={r.link} className="hover:text-lime-300">{r.text}</Link> : r.text}</div>
                  <div className="text-xs text-slate-500">
                    {r.ts ? `${fmtTime(r.ts)} · ` : ''}block {r.block} · <code>{r.tx.slice(0, 14)}…</code>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  )
}
