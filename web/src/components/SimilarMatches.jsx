import { Link } from 'react-router-dom'

export default function SimilarMatches({ matches }) {
  if (!matches?.length) return null
  return (
    <div className="rounded-lg border border-amber-400/40 bg-amber-400/10 p-4 text-sm">
      <div className="font-bold text-amber-300">Looks like an edited or re-saved copy of registered evidence</div>
      <ul className="mt-2 space-y-1">
        {matches.map(({ evidence, score }) => (
          <li key={evidence.id}>
            <Link to={`/evidence/${evidence.id}`} className="underline hover:text-amber-200">
              Evidence #{evidence.id}: {evidence.fileName}
            </Link>{' '}
            ({evidence.caseId}), {Math.floor(score * 100)}% visually similar
          </li>
        ))}
      </ul>
      <p className="mt-2 text-xs text-slate-400">A visual similarity hint, not proof. The SHA-256 fingerprints are different.</p>
    </div>
  )
}
