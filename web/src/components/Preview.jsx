import { useEffect, useState } from 'react'
import { downloadFile, loadEvidenceFile } from '../lib/storage'
import { Button, Card } from './ui'

// Shows the evidence file kept in this browser. Nothing is fetched from a server.
export default function Preview({ hash }) {
  const [view, setView] = useState(null)

  useEffect(() => {
    let url
    let live = true
    setView(null)
    loadEvidenceFile(hash).then(async (file) => {
      if (!file) return live && setView({ kind: 'missing' })
      if (file.type.startsWith('image/')) {
        url = URL.createObjectURL(file)
        return live && setView({ kind: 'image', url, file })
      }
      const textual = file.type.startsWith('text/') || /\.(txt|csv|json|log|md)$/i.test(file.name)
      const text = textual ? (await file.text()).slice(0, 4000) : null
      if (live) setView({ kind: textual ? 'text' : 'other', text, file })
    })
    return () => { live = false; if (url) URL.revokeObjectURL(url) }
  }, [hash])

  if (!view) return null

  return (
    <Card title="Preview" right={view.file && <Button variant="ghost" onClick={() => downloadFile(view.file)}>Download original</Button>}>
      {view.kind === 'image' && <img src={view.url} alt={view.file.name} className="max-h-96 rounded-lg" />}
      {view.kind === 'text' && <pre className="max-h-72 overflow-auto whitespace-pre-wrap rounded-lg bg-slate-950 p-3 text-xs text-slate-300">{view.text}</pre>}
      {view.kind === 'other' && <p className="text-sm text-slate-500">No preview for this file type.</p>}
      {view.kind === 'missing' && <p className="text-sm text-slate-500">The file is not stored in this browser. Only its fingerprint is on the blockchain.</p>}
    </Card>
  )
}
