import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Charts from '../components/Charts'
import EvidenceSearch from '../components/EvidenceSearch'
import HowItWorks from '../components/HowItWorks'
import TamperAlerts from '../components/TamperAlerts'
import { Badge, Button, Card, Input, TxStatus, useTx } from '../components/ui'
import { useWallet } from '../context/WalletContext'
import { Role, getContract } from '../lib/chain'
import { fmtTime } from '../lib/history'

export default function Dashboard() {
  const { contract, account } = useWallet()
  const [cases, setCases] = useState([])
  const [stats, setStats] = useState({ evidence: 0 })
  const [form, setForm] = useState({ id: '', title: '' })

  const load = async () => {
    const c = getContract()
    const ids = await c.getCaseIds()
    const list = await Promise.all(
      ids.map(async (id) => {
        const [info, ev] = await Promise.all([c.getCase(id), c.getCaseEvidenceIds(id)])
        return { id, title: info.title, createdAt: Number(info.createdAt), evidenceCount: ev.length }
      }),
    )
    setCases(list.reverse())
    setStats({ evidence: Number(await c.evidenceCount()) })
  }

  const [tx, run] = useTx(async () => {
    setForm({ id: '', title: '' })
    await load()
  })

  useEffect(() => { load().catch(console.error) }, [])

  const canCreate = account?.role === Role.Officer

  return (
    <div className="space-y-6">
      <HowItWorks />

      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Cases" value={cases.length} />
        <Stat label="Evidence items anchored" value={stats.evidence} />
        <Stat label="Your role" value={account?.roleName ?? '—'} />
      </div>

      <TamperAlerts />

      <Charts cases={cases} />

      {canCreate && (
        <Card title="Open a new case">
          <form
            className="flex flex-wrap gap-3"
            onSubmit={(e) => {
              e.preventDefault()
              run(() => contract.createCase(form.id.trim(), form.title.trim()))
            }}
          >
            <div className="w-48"><Input placeholder="CYB-2026-041" value={form.id} onChange={(e) => setForm({ ...form, id: e.target.value })} required /></div>
            <div className="min-w-64 flex-1"><Input placeholder="Case title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required /></div>
            <Button disabled={tx.busy}>Create case</Button>
          </form>
          <TxStatus state={tx} />
        </Card>
      )}

      <EvidenceSearch />

      <Card title="Cases">
        {cases.length === 0 ? (
          <p className="text-sm text-slate-500">No cases yet. Switch to the <b>Officer</b> role to open one.</p>
        ) : (
          <ul className="divide-y divide-slate-800">
            {cases.map((c) => (
              <li key={c.id}>
                <Link to={`/case/${encodeURIComponent(c.id)}`} className="flex items-center justify-between py-3 hover:text-lime-300">
                  <div>
                    <div className="font-semibold">{c.id}: {c.title}</div>
                    <div className="text-xs text-slate-500">Opened {fmtTime(c.createdAt)}</div>
                  </div>
                  <Badge>{c.evidenceCount} evidence</Badge>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  )
}

function Stat({ label, value }) {
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-5">
      <div className="text-xs uppercase tracking-wider text-slate-500">{label}</div>
      <div className="mt-1 text-2xl font-bold">{value}</div>
    </div>
  )
}
