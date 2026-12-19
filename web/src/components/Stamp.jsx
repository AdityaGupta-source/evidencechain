// Large rubber-stamp verdict shown after a verification.
export default function Stamp({ kind }) {
  const [label, tone] = {
    intact: ['INTACT', 'border-lime-300 text-lime-300'],
    tampered: ['TAMPERED', 'border-red-500 text-red-500'],
    unknown: ['NOT REGISTERED', 'border-slate-400 text-slate-300'],
  }[kind]
  return (
    <div className="flex justify-center py-3">
      <div key={kind} className={`stamp rounded-xl border-4 px-8 py-2 text-3xl font-black tracking-widest ${tone}`}>{label}</div>
    </div>
  )
}
