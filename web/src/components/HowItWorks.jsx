import Icon from './Icon'

const STEPS = [
  ['upload', '1. Upload', 'An officer adds a file to a case. The file stays on this device.'],
  ['fingerprint', '2. Fingerprint', 'A SHA-256 fingerprint of the file is locked on the blockchain.'],
  ['transfer', '3. Transfer', 'Every handover is sent, accepted and recorded permanently.'],
  ['check', '4. Verify', 'Anyone can check a file. One changed byte is detected.'],
]

export default function HowItWorks() {
  return (
    <section className="relative overflow-hidden rounded-2xl border border-slate-800 bg-gradient-to-br from-slate-900 via-slate-950 to-lime-950/40 p-8">
      <Icon name="shield" className="pointer-events-none absolute -right-6 -top-6 h-52 w-52 text-lime-300/10" />
      <span className="inline-block rounded-full border border-lime-300/30 bg-lime-300/10 px-3 py-1 text-xs font-semibold text-lime-300">
        Blockchain-backed chain of custody
      </span>
      <h1 className="mt-3 text-3xl font-bold sm:text-4xl">
        Tamper-evident <span className="text-lime-300">digital evidence</span> vault
      </h1>
      <p className="mt-2 text-slate-400">Prove that evidence has not changed, and who held it at every step.</p>
      <ol className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {STEPS.map(([icon, title, text], i) => (
          <li key={title} className="node-in rounded-xl border border-slate-800 bg-slate-950/70 p-4 transition hover:-translate-y-1 hover:border-lime-300/50" style={{ animationDelay: `${i * 120}ms` }}>
            <div className="mb-2 flex h-9 w-9 items-center justify-center rounded-lg bg-lime-300/10 text-lime-300"><Icon name={icon} /></div>
            <div className="text-sm font-bold text-lime-300">{title}</div>
            <p className="mt-1 text-xs text-slate-400">{text}</p>
          </li>
        ))}
      </ol>
    </section>
  )
}
