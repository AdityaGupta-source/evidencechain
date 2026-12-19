import { useEffect, useState } from 'react'
import { sha256File, tamperOneByte } from '../lib/hash'
import { downloadFile, loadEvidenceFile } from '../lib/storage'
import HashCompare from './HashCompare'
import { Button, Card, TxStatus, useTx } from './ui'

// Live demo: take the original evidence, flip ONE byte, and show the blockchain catching it.
export default function TamperDemo({ evidence, contract, canLog, onLogged }) {
  const [original, setOriginal] = useState(null)
  const [result, setResult] = useState(null)
  const [tx, run] = useTx(onLogged)

  useEffect(() => {
    loadEvidenceFile(evidence.hash).then(setOriginal)
  }, [evidence.hash])

  const tamper = async () => {
    const t = await tamperOneByte(original)
    setResult({ ...t, hash: await sha256File(t.file) })
  }

  return (
    <Card title="Tamper demo" right={<span className="text-xs text-slate-500">What if someone edits the file?</span>}>
      {!original ? (
        <div className="space-y-2 text-sm text-slate-400">
          <p>The original file isn't stored in this browser. Load it to run the demo:</p>
          <input type="file" onChange={async (e) => {
            const f = e.target.files?.[0]
            if (f && (await sha256File(f)) === evidence.hash) setOriginal(f)
            else alert('That file does not match this evidence.')
          }} className="text-sm" />
        </div>
      ) : !result ? (
        <div className="space-y-3">
          <p className="text-sm text-slate-400">
            Original file <b className="text-slate-200">{original.name}</b> ({original.size.toLocaleString()} bytes) matches the on-chain fingerprint.
          </p>
          <Button variant="danger" onClick={tamper}>Simulate tampering: change 1 byte</Button>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex items-center gap-3 rounded-lg border border-red-500/40 bg-red-500/10 p-4">
            <span className="text-3xl">⚠</span>
            <div>
              <div className="text-lg font-bold text-red-400">TAMPERED: fingerprint mismatch</div>
              <div className="text-sm text-slate-300">
                Byte #{result.index.toLocaleString()} changed from 0x{result.before.toString(16).padStart(2, '0')} to 0x{result.after.toString(16).padStart(2, '0')}. Just 1 of {original.size.toLocaleString()} bytes.
              </div>
            </div>
          </div>
          <HashCompare expected={evidence.hash} actual={result.hash} actualLabel={`Edited file (${result.file.name})`} />
          <div className="flex flex-wrap gap-3">
            {canLog && (
              <Button disabled={tx.busy} onClick={() => run(() => contract.logVerification(evidence.id, result.hash))}>
                Record this failed check on-chain
              </Button>
            )}
            <Button variant="ghost" onClick={() => downloadFile(result.file)}>Download edited copy</Button>
            <Button variant="ghost" onClick={() => setResult(null)}>Reset</Button>
          </div>
          <TxStatus state={tx} />
        </div>
      )}
    </Card>
  )
}
