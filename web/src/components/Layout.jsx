import { NavLink, Outlet } from 'react-router-dom'
import { useWallet } from '../context/WalletContext'
import { IS_LOCAL } from '../lib/chain'

export default function Layout() {
  const { mode, demoIndex, setDemoIndex, demoAccounts, account, error, connectMetaMask } = useWallet()
  const link = ({ isActive }) => `text-sm ${isActive ? 'text-lime-300' : 'text-slate-400 hover:text-slate-200'}`

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <div className="bg-amber-400/10 py-1 text-center text-xs text-amber-300">
        SIMULATION: HACKDAY 2.0 prototype with synthetic evidence only
      </div>
      <header className="border-b border-slate-800">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-6 px-6 py-4">
          <NavLink to="/" className="text-lg font-bold">
            Evidence<span className="text-lime-300">Chain</span>
          </NavLink>
          <nav className="flex gap-5">
            <NavLink to="/" end className={link}>Cases</NavLink>
            <NavLink to="/verify" className={link}>Verify a file</NavLink>
            <NavLink to="/activity" className={link}>Activity log</NavLink>
            {account?.roleName === 'Admin' && <NavLink to="/admin" className={link}>Admin panel</NavLink>}
          </nav>
          <div className="ml-auto flex items-center gap-3">
            {mode === 'demo' && IS_LOCAL ? (
              <div className="flex rounded-lg border border-slate-700 p-0.5">
                {demoAccounts.map((a, i) => (
                  <button
                    key={a.label}
                    onClick={() => setDemoIndex(i)}
                    className={`rounded-md px-3 py-1 text-xs font-semibold ${i === demoIndex ? 'bg-lime-300 text-slate-950' : 'text-slate-400 hover:text-slate-200'}`}
                  >
                    {a.label}
                  </button>
                ))}
              </div>
            ) : (
              <button onClick={connectMetaMask} className="rounded-lg border border-slate-700 px-3 py-1 text-xs">
                {account ? 'MetaMask connected' : 'Connect MetaMask'}
              </button>
            )}
            {account && (
              <div className="text-right text-xs leading-tight">
                <div className="font-semibold">{account.name || 'Unregistered wallet'}</div>
                <div className="text-slate-500">{account.roleName} · {account.address.slice(0, 6)}…{account.address.slice(-4)}</div>
              </div>
            )}
          </div>
        </div>
      </header>
      {error && <div className="bg-red-500/10 px-6 py-2 text-center text-sm text-red-400">{error}</div>}
      <main className="mx-auto max-w-6xl px-6 py-8">
        <Outlet />
      </main>
    </div>
  )
}
