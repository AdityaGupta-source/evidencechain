import { useState } from 'react'
import { explainError, explorerTxUrl } from '../lib/chain'

export function Card({ title, children, className = '', right }) {
  return (
    <section className={`rounded-xl border border-slate-800 bg-slate-900/60 p-5 ${className}`}>
      {title && (
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-400">{title}</h2>
          {right}
        </div>
      )}
      {children}
    </section>
  )
}

export function Button({ children, variant = 'primary', className = '', ...props }) {
  const styles = {
    primary: 'bg-lime-300 text-slate-950 hover:bg-lime-200',
    ghost: 'border border-slate-700 text-slate-200 hover:bg-slate-800',
    danger: 'bg-red-500 text-white hover:bg-red-400',
  }
  return (
    <button
      className={`rounded-lg px-4 py-2 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-40 ${styles[variant]} ${className}`}
      {...props}
    >
      {children}
    </button>
  )
}

export function Input(props) {
  return (
    <input
      className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 outline-none focus:border-lime-300"
      {...props}
    />
  )
}

export function Badge({ children, tone = 'slate' }) {
  const tones = {
    slate: 'bg-slate-800 text-slate-300',
    lime: 'bg-lime-300/15 text-lime-300',
    red: 'bg-red-500/15 text-red-400',
    amber: 'bg-amber-400/15 text-amber-300',
  }
  return <span className={`rounded-md px-2 py-0.5 text-xs font-semibold ${tones[tone]}`}>{children}</span>
}

/** Runs a contract write, shows pending / success / error state. */
export function useTx(onDone) {
  const [state, setState] = useState({ busy: false, error: null, tx: null })
  const run = async (fn) => {
    setState({ busy: true, error: null, tx: null })
    try {
      const tx = await fn()
      const receipt = await tx.wait()
      setState({ busy: false, error: null, tx: receipt.hash })
      await onDone?.(receipt)
      return receipt
    } catch (e) {
      setState({ busy: false, error: explainError(e), tx: null })
      return null
    }
  }
  return [state, run]
}

export function TxStatus({ state }) {
  if (state.busy) return <p className="mt-2 text-sm text-amber-300">Waiting for the blockchain…</p>
  if (state.error) return <p className="mt-2 text-sm text-red-400">{state.error}</p>
  if (state.tx) {
    const url = explorerTxUrl(state.tx)
    return (
      <p className="mt-2 text-sm text-lime-300">
        Recorded on-chain{' '}
        {url ? <a className="underline" href={url} target="_blank" rel="noreferrer">view transaction</a> : <code className="text-xs">{state.tx.slice(0, 18)}…</code>}
      </p>
    )
  }
  return null
}
