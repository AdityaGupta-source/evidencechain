// Shows two hashes one above the other, highlighting every character that differs.
export default function HashCompare({ expected, actual, expectedLabel = 'On-chain fingerprint', actualLabel = 'This file' }) {
  const diffCount = [...actual].filter((ch, i) => ch !== expected[i]).length
  return (
    <div className="space-y-2 rounded-lg bg-slate-950 p-4 font-mono text-xs">
      <Row label={expectedLabel} hash={expected} />
      <Row label={actualLabel} hash={actual} compare={expected} />
      {diffCount > 0 && (
        <p className="pt-1 font-sans text-xs text-slate-400">
          {diffCount} of 64 characters changed. A tiny edit changes the whole fingerprint (the avalanche effect).
        </p>
      )}
    </div>
  )
}

function Row({ label, hash, compare }) {
  return (
    <div>
      <div className="mb-0.5 font-sans text-[11px] uppercase tracking-wider text-slate-500">{label}</div>
      <div className="break-all">
        {[...hash].map((ch, i) => (
          <span key={i} className={compare && ch !== compare[i] ? 'bg-red-500/30 text-red-300' : 'text-lime-300'}>{ch}</span>
        ))}
      </div>
    </div>
  )
}
