import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import TamperDemo from '../components/TamperDemo'
import { Badge, Button, Card, Input, TxStatus, useTx } from '../components/ui'
import { useWallet } from '../context/WalletContext'
import { DEPLOYMENT, ROLE_NAMES, Role, displayName, explorerTxUrl, getContract } from '../lib/chain'
import { sha256File } from '../lib/hash'
import { describeEvent, fmtTime, loadEvidence, loadTimeline } from '../lib/history'
import { saveEvidenceFile } from '../lib/storage'

const ZERO = /^0x0+$/
const DOT = { registered: 'bg-lime-300', sent: 'bg-sky-400', accepted: 'bg-lime-300', cancelled: 'bg-slate-500', verified: 'bg-lime-300', tamper: 'bg-red-500' }

/** Every wallet that currently holds a custodial role (Officer / Analyst / Court). */
async function loadRecipients() {
  const c = getContract()
  const logs = await c.queryFilter(c.filters.RoleAssigned(), DEPLOYMENT.deployBlock ?? 0)
  const latest = new Map(logs.map((l) => [l.args.account, l.args]))
  return [...latest.values()]
    .filter((a) => [Role.Officer, Role.Analyst, Role.Court].includes(Number(a.role)))
    .map((a) => ({ address: a.account, label: `${a.displayName} (${ROLE_NAMES[Number(a.role)]})` }))
}

export default function EvidencePage() {
  const id = Number(useParams().id)
  const { contract, account } = useWallet()
  const [ev, setEv] = useState(null)
  const [caseInfo, setCaseInfo] = useState(null)
  const [timeline, setTimeline] = useState([])
  const [names, setNames] = useState({})
  const [recipients, setRecipients] = useState([])
  const [to, setTo] = useState('')
  const [note, setNote] = useState('')
  const [pdfBusy, setPdfBusy] = useState(false)

  const load = async () => {
    const e = await loadEvidence(id)
    setEv(e)
    setCaseInfo(await getContract().getCase(e.caseId))
    setTimeline(await loadTimeline(id))
    setNames({ holder: await displayName(e.currentHolder), pending: await displayName(e.pendingHolder) })
  }

  const [tx, run] = useTx(load)
  useEffect(() => { load().catch(console.error); loadRecipients().then(setRecipients) }, [id])

  if (!ev) return <p className="text-slate-500">Loading evidence…</p>

  const me = account?.address
  const isHolder = me === ev.currentHolder
  const isPendingRecipient = me === ev.pendingHolder
  const hasPending = !ZERO.test(ev.pendingHolder)

  return (
    <div className="space-y-6">
      <div>
        <Link to={`/case/${encodeURIComponent(ev.caseId)}`} className="text-sm text-slate-500 hover:text-slate-300">← {ev.caseId}</Link>
        <h1 className="mt-2 text-2xl font-bold">Evidence #{ev.id}: {ev.fileName}</h1>
        {ev.description && <p className="text-slate-400">{ev.description}</p>}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card title="On-chain record">
            <dl className="grid gap-3 text-sm sm:grid-cols-2">
              <Field label="SHA-256 fingerprint" value={<code className="break-all text-xs text-lime-300">{ev.hash}</code>} wide />
              <Field label="Registered" value={fmtTime(ev.registeredAt)} />
              <Field label="Current custodian" value={names.holder} />
              {hasPending && <Field label="Handover pending to" value={<Badge tone="amber">{names.pending}</Badge>} />}
              {ev.parentId > 0 && <Field label="Derived from" value={<Link className="text-lime-300 underline" to={`/evidence/${ev.parentId}`}>Evidence #{ev.parentId}</Link>} />}
            </dl>
          </Card>

          <TamperDemo evidence={ev} contract={contract} canLog={account?.role > Role.None} onLogged={load} />

          <Card title="Chain of custody" right={
            <Button variant="ghost" disabled={pdfBusy} onClick={async () => {
              setPdfBusy(true)
              try { const { generateCustodyReport } = await import('../lib/report'); await generateCustodyReport({ evidence: ev, caseInfo, timeline }) } finally { setPdfBusy(false) }
            }}>
              {pdfBusy ? 'Generating…' : 'Download court report (PDF)'}
            </Button>
          }>
            <ol className="relative space-y-5 border-l border-slate-800 pl-6">
              {timeline.map((it, i) => {
                const url = explorerTxUrl(it.tx)
                return (
                  <li key={i} className="relative">
                    <span className={`absolute -left-[29px] top-1.5 h-2.5 w-2.5 rounded-full ${DOT[it.type]}`} />
                    <div className={`text-sm ${it.type === 'tamper' ? 'font-semibold text-red-400' : ''}`}>{describeEvent(it)}</div>
                    <div className="text-xs text-slate-500">
                      {fmtTime(it.ts)} · {url ? <a className="underline" href={url} target="_blank" rel="noreferrer">tx</a> : <code>{it.tx.slice(0, 14)}…</code>}
                    </div>
                  </li>
                )
              })}
            </ol>
          </Card>
        </div>

        <div className="space-y-6">
          <Card title="Custody actions">
            {isPendingRecipient && (
              <div className="space-y-2">
                <p className="text-sm">This evidence is being handed to you. Confirm you received it.</p>
                <div className="flex gap-2">
                  <Button disabled={tx.busy} onClick={() => run(() => contract.acceptTransfer(id))}>Accept custody</Button>
                  <Button variant="ghost" disabled={tx.busy} onClick={() => run(() => contract.cancelTransfer(id))}>Refuse</Button>
                </div>
              </div>
            )}
            {isHolder && !hasPending && (
              <form className="space-y-2" onSubmit={(e) => { e.preventDefault(); run(() => contract.initiateTransfer(id, to, note)) }}>
                <select value={to} onChange={(e) => setTo(e.target.value)} required
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm">
                  <option value="">Hand over to…</option>
                  {recipients.filter((r) => r.address !== me).map((r) => <option key={r.address} value={r.address}>{r.label}</option>)}
                </select>
                <Input placeholder="Reason (e.g. Frame-by-frame analysis)" value={note} onChange={(e) => setNote(e.target.value)} />
                <Button disabled={tx.busy} className="w-full">Send handover</Button>
              </form>
            )}
            {isHolder && hasPending && (
              <div className="space-y-2 text-sm">
                <p>Waiting for <b>{names.pending}</b> to accept.</p>
                <Button variant="ghost" disabled={tx.busy} onClick={() => run(() => contract.cancelTransfer(id))}>Cancel handover</Button>
              </div>
            )}
            {!isHolder && !isPendingRecipient && <p className="text-sm text-slate-500">Only the current custodian can hand this evidence over.</p>}
            <TxStatus state={tx} />
          </Card>

          <VerifyBox ev={ev} contract={contract} canLog={account?.role > Role.None} onLogged={load} />

          {isHolder && account?.role === Role.Analyst && <DerivedReport ev={ev} contract={contract} />}
        </div>
      </div>
    </div>
  )
}

function Field({ label, value, wide }) {
  return (
    <div className={wide ? 'sm:col-span-2' : ''}>
      <dt className="text-xs uppercase tracking-wider text-slate-500">{label}</dt>
      <dd className="mt-0.5">{value}</dd>
    </div>
  )
}

function VerifyBox({ ev, contract, canLog, onLogged }) {
  const [res, setRes] = useState(null)
  const [tx, run] = useTx(onLogged)
  return (
    <Card title="Verify a copy">
      <input type="file" className="text-sm" onChange={async (e) => {
        const f = e.target.files?.[0]
        if (!f) return
        const hash = await sha256File(f)
        setRes({ hash, matched: hash === ev.hash })
      }} />
      {res && (
        <div className="mt-3 space-y-2">
          <div className={`rounded-lg p-3 text-sm font-bold ${res.matched ? 'bg-lime-300/10 text-lime-300' : 'bg-red-500/10 text-red-400'}`}>
            {res.matched ? '✓ INTACT: matches the on-chain fingerprint' : '⚠ TAMPERED: does not match'}
          </div>
          {canLog && <Button variant="ghost" disabled={tx.busy} onClick={() => run(() => contract.logVerification(ev.id, res.hash))}>Record check on-chain</Button>}
          <TxStatus state={tx} />
        </div>
      )}
    </Card>
  )
}

function DerivedReport({ ev, contract }) {
  const [file, setFile] = useState(null)
  const [tx, run] = useTx()
  return (
    <Card title="Attach analysis report">
      <p className="mb-2 text-xs text-slate-500">Registers your report as new evidence linked to #{ev.id}.</p>
      <input type="file" className="text-sm" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
      <Button className="mt-3" disabled={!file || tx.busy} onClick={() => run(async () => {
        const hash = await sha256File(file)
        await saveEvidenceFile(hash, file)
        return contract.registerEvidence(ev.caseId, hash, file.name, `Analysis report for evidence #${ev.id}`, ev.id)
      })}>Anchor report</Button>
      <TxStatus state={tx} />
    </Card>
  )
}
