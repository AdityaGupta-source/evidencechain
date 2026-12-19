import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import HashCompare from '../components/HashCompare'
import SimilarMatches from '../components/SimilarMatches'
import Stamp from '../components/Stamp'
import { findSimilar } from '../lib/similarity'
import { Card } from '../components/ui'
import { displayName, getContract } from '../lib/chain'
import { sha256File } from '../lib/hash'
import { loadEvidence } from '../lib/history'

// Public page: no wallet, no login. Anyone (judge, lawyer, journalist) can check a file.
export default function VerifyPage() {
  const [params] = useSearchParams()
  const targetId = Number(params.get('id')) || null
  const [result, setResult] = useState(null)
  const [busy, setBusy] = useState(false)
  const [dragging, setDragging] = useState(false)

  const check = async (file) => {
    setBusy(true)
    try {
      const hash = await sha256File(file)
      const c = getContract()
      const foundId = Number(await c.evidenceIdByHash(hash))
      if (targetId) {
        const ev = await loadEvidence(targetId)
        setResult({ kind: hash === ev.hash ? 'intact' : 'tampered', hash, ev, holder: await displayName(ev.currentHolder), fileName: file.name })
      } else if (foundId) {
        const ev = await loadEvidence(foundId)
        setResult({ kind: 'intact', hash, ev, holder: await displayName(ev.currentHolder), fileName: file.name })
      } else {
        setResult({ kind: 'unknown', hash, fileName: file.name, similar: await findSimilar(file, hash) })
      }
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="text-center">
        <h1 className="text-3xl font-bold">Verify a file</h1>
        <p className="mt-2 text-slate-400">
          {targetId ? <>Checking against <b>Evidence #{targetId}</b>. </> : null}
          The file is fingerprinted in your browser and never uploaded.
        </p>
      </div>

      <label
        onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => { e.preventDefault(); setDragging(false); const f = e.dataTransfer.files?.[0]; if (f) check(f) }}
        className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed p-12 text-center transition ${dragging ? 'border-lime-300 bg-lime-300/5' : 'border-slate-700 hover:border-slate-500'}`}
      >
        <span className="text-4xl">⇪</span>
        <span className="mt-2 font-semibold">{busy ? 'Checking…' : 'Drop a file here or click to choose'}</span>
        <input type="file" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) check(f) }} />
      </label>

      {result && <Stamp kind={result.kind} />}
      {result && <SimilarMatches matches={result.similar} />}
      {result && <Result r={result} />}
    </div>
  )
}

function Result({ r }) {
  const styles = {
    intact: ['border-lime-300/40 bg-lime-300/10 text-lime-300', '✓ INTACT', 'This file is exactly the registered evidence. Not a single byte has changed.'],
    tampered: ['border-red-500/40 bg-red-500/10 text-red-400', '⚠ TAMPERED', 'This file does NOT match the registered evidence. It has been altered.'],
    unknown: ['border-slate-600 bg-slate-800/40 text-slate-200', '? NOT REGISTERED', 'No evidence on the blockchain has this fingerprint. It was never registered, or it is a modified copy.'],
  }[r.kind]
  return (
    <Card>
      <div className={`rounded-lg border p-4 ${styles[0]}`}>
        <div className="text-2xl font-bold">{styles[1]}</div>
        <p className="mt-1 text-sm text-slate-300">{styles[2]}</p>
      </div>
      <div className="mt-4 space-y-3 text-sm">
        {r.ev && (
          <p>
            <Link to={`/evidence/${r.ev.id}`} className="text-lime-300 underline">Evidence #{r.ev.id}: {r.ev.fileName}</Link>
            {' '}in case {r.ev.caseId}, currently held by {r.holder}.
          </p>
        )}
        {r.ev ? <HashCompare expected={r.ev.hash} actual={r.hash} actualLabel={`Your file (${r.fileName})`} />
          : <code className="block break-all rounded-lg bg-slate-950 p-3 text-xs">{r.hash}</code>}
      </div>
    </Card>
  )
}
