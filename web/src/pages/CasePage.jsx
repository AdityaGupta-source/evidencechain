import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import SimilarMatches from '../components/SimilarMatches'
import { Badge, Button, Card, Input, TxStatus, useTx } from '../components/ui'
import { findSimilar } from '../lib/similarity'
import { useWallet } from '../context/WalletContext'
import { Role, displayName, getContract } from '../lib/chain'
import { sha256File, shortHash } from '../lib/hash'
import { fmtTime, loadEvidence } from '../lib/history'
import { saveEvidenceFile } from '../lib/storage'

export default function CasePage() {
  const { caseId } = useParams()
  const { contract, account } = useWallet()
  const [info, setInfo] = useState(null)
  const [items, setItems] = useState([])
  const [file, setFile] = useState(null)
  const [hash, setHash] = useState(null)
  const [description, setDescription] = useState('')
  const [inputKey, setInputKey] = useState(0)
  const [similar, setSimilar] = useState([])

  const load = async () => {
    const c = getContract()
    setInfo(await c.getCase(caseId))
    const ids = await c.getCaseEvidenceIds(caseId)
    const list = await Promise.all(ids.map(async (id) => {
      const ev = await loadEvidence(id)
      return { ...ev, holderName: await displayName(ev.currentHolder) }
    }))
    setItems(list)
  }

  const [tx, run] = useTx(async () => {
    setFile(null); setHash(null); setDescription(''); setInputKey((k) => k + 1); setSimilar([])
    await load()
  })

  useEffect(() => { load().catch(console.error) }, [caseId])

  const pick = async (f) => {
    setFile(f)
    setSimilar([])
    const h = f ? await sha256File(f) : null
    setHash(h)
    if (f) findSimilar(f, h).then(setSimilar).catch(console.error)
  }

  const register = () =>
    run(async () => {
      await saveEvidenceFile(hash, file) // the file stays in this browser; only the hash goes on-chain
      return contract.registerEvidence(caseId, hash, file.name, description, 0)
    })

  if (!info) return <p className="text-slate-500">Loading case…</p>

  return (
    <div className="space-y-6">
      <div>
        <Link to="/" className="text-sm text-slate-500 hover:text-slate-300">← All cases</Link>
        <h1 className="mt-2 text-2xl font-bold">{caseId}: {info.title}</h1>
        <p className="text-sm text-slate-500">Opened {fmtTime(Number(info.createdAt))}</p>
      </div>

      {account?.role === Role.Officer && (
        <Card title="Register evidence">
          <div className="space-y-3">
            <input key={inputKey} type="file" onChange={(e) => pick(e.target.files?.[0] ?? null)}
              className="block w-full text-sm text-slate-400 file:mr-4 file:rounded-lg file:border-0 file:bg-slate-800 file:px-4 file:py-2 file:text-slate-200" />
            {hash && (
              <div className="rounded-lg bg-slate-950 p-3 font-mono text-xs break-all">
                <span className="text-slate-500">SHA-256 fingerprint, computed in your browser: </span>
                <span className="text-lime-300">{hash}</span>
              </div>
            )}
            <SimilarMatches matches={similar} />
            <Input placeholder="Description (e.g. Screenshot of fraudulent chat, seized from victim's phone)" value={description} onChange={(e) => setDescription(e.target.value)} />
            <Button disabled={!file || tx.busy} onClick={register}>Anchor fingerprint on blockchain</Button>
            <TxStatus state={tx} />
          </div>
        </Card>
      )}

      <Card title="Evidence">
        {items.length === 0 ? (
          <p className="text-sm text-slate-500">No evidence registered yet.</p>
        ) : (
          <ul className="divide-y divide-slate-800">
            {items.map((ev) => (
              <li key={ev.id}>
                <Link to={`/evidence/${ev.id}`} className="flex items-center justify-between gap-4 py-3 hover:text-lime-300">
                  <div>
                    <div className="font-semibold">#{ev.id} {ev.fileName} {ev.parentId > 0 && <Badge>derived from #{ev.parentId}</Badge>}</div>
                    <div className="font-mono text-xs text-slate-500">{shortHash(ev.hash)}</div>
                  </div>
                  <div className="text-right text-xs text-slate-400">
                    Held by {ev.holderName}
                    {!/^0x0+$/.test(ev.pendingHolder) && <div><Badge tone="amber">handover pending</Badge></div>}
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  )
}
