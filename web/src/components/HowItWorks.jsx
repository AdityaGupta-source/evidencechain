const STEPS = [
  ['1. Upload', 'An officer adds a file to a case. The file stays on this device.'],
  ['2. Fingerprint', 'A SHA-256 fingerprint of the file is locked on the blockchain.'],
  ['3. Transfer', 'Every handover is sent, accepted and recorded permanently.'],
  ['4. Verify', 'Anyone can check a file. One changed byte is detected.'],
]

export default function HowItWorks() {
  return (
    <section className="rounded-xl border border-slate-800 bg-gradient-to-br from-slate-900 to-slate-950 p-6">
      <h1 className="text-2xl font-bold">
        Tamper-evident <span className="text-lime-300">digital evidence</span> vault
      </h1>
      <p className="mt-1 text-sm text-slate-400">Prove that evidence has not changed, and who held it at every step.</p>
      <ol className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {STEPS.map(([title, text]) => (
          <li key={title} className="rounded-lg border border-slate-800 bg-slate-950/60 p-4">
            <div className="text-sm font-bold text-lime-300">{title}</div>
            <p className="mt-1 text-xs text-slate-400">{text}</p>
          </li>
        ))}
      </ol>
    </section>
  )
}
