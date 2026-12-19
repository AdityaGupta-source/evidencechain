import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getContract } from '../lib/chain'
import { shortHash } from '../lib/hash'
import { loadEvidence } from '../lib/history'
import { Card, Input } from './ui'

// Search all evidence by file name, description, case ID or fingerprint.
export default function EvidenceSearch() {
  const [all, setAll] = useState([])
  const [query, setQuery] = useState('')

  useEffect(() => {
    getContract().evidenceCount()
      .then((n) => Promise.all(Array.from({ length: Number(n) }, (_, i) => loadEvidence(i + 1))))
      .then(setAll)
      .catch(console.error)
  }, [])

  const q = query.trim().toLowerCase()
  const hits = q ? all.filter((e) => [e.fileName, e.description, e.caseId, e.hash].some((v) => v.toLowerCase().includes(q))) : []

  return (
    <Card title="Find evidence">
      <Input placeholder="File name, description, case ID or fingerprint" value={query} onChange={(e) => setQuery(e.target.value)} />
      {q && (
        <ul className="mt-3 divide-y divide-slate-800">
          {hits.map((e) => (
            <li key={e.id}>
              <Link to={`/evidence/${e.id}`} className="block py-2 text-sm hover:text-lime-300">
                #{e.id} {e.fileName} <span className="text-slate-500">· {e.caseId} · {shortHash(e.hash)}</span>
              </Link>
            </li>
          ))}
          {hits.length === 0 && <li className="py-2 text-sm text-slate-500">No evidence matches.</li>}
        </ul>
      )}
    </Card>
  )
}
