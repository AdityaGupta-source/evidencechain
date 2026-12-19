import { isAddress } from 'ethers'
import { useEffect, useState } from 'react'
import { Badge, Button, Card, Input, TxStatus, useTx } from '../components/ui'
import { useWallet } from '../context/WalletContext'
import { ROLE_NAMES, Role, clearNameCache, loadUsers } from '../lib/chain'

const ASSIGNABLE = [Role.Officer, Role.Analyst, Role.Court]
const EMPTY = { address: '', name: '', role: Role.Officer }

export default function AdminPage() {
  const { contract, account } = useWallet()
  const [users, setUsers] = useState([])
  const [form, setForm] = useState(EMPTY)

  const load = () => loadUsers().then(setUsers)
  const [tx, run] = useTx(async () => {
    clearNameCache()
    setForm(EMPTY)
    await load()
  })

  useEffect(() => { load().catch(console.error) }, [])

  if (account?.role !== Role.Admin) {
    return <p className="text-slate-500">Only the Admin can manage users. Switch to the Admin role.</p>
  }

  const validAddress = isAddress(form.address.trim())
  const active = users.filter((u) => u.role !== Role.None)

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Admin panel</h1>

      <Card title="Add or update a user">
        <form
          className="flex flex-wrap gap-3"
          onSubmit={(e) => {
            e.preventDefault()
            run(() => contract.assignRole(form.address.trim(), form.role, form.name.trim()))
          }}
        >
          <div className="min-w-80 flex-1"><Input placeholder="Wallet address (0x…)" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} required /></div>
          <div className="w-56"><Input placeholder="Name, e.g. Officer K. Singh" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></div>
          <select value={form.role} onChange={(e) => setForm({ ...form, role: Number(e.target.value) })}
            className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm">
            {ASSIGNABLE.map((r) => <option key={r} value={r}>{ROLE_NAMES[r]}</option>)}
          </select>
          <Button disabled={!validAddress || tx.busy}>Save user</Button>
        </form>
        {form.address && !validAddress && <p className="mt-2 text-sm text-amber-300">That is not a valid wallet address.</p>}
        <TxStatus state={tx} />
      </Card>

      <Card title={`Authorised users (${active.length})`}>
        <ul className="divide-y divide-slate-800">
          {active.map((u) => (
            <li key={u.address} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div>
                <div className="font-semibold">{u.name} <Badge tone={u.role === Role.Admin ? 'lime' : 'slate'}>{ROLE_NAMES[u.role]}</Badge></div>
                <div className="font-mono text-xs break-all text-slate-500">{u.address}</div>
              </div>
              {u.role !== Role.Admin && (
                <div className="flex gap-2">
                  <Button variant="ghost" onClick={() => setForm({ address: u.address, name: u.name, role: u.role })}>Edit</Button>
                  <Button variant="ghost" disabled={tx.busy} onClick={() => {
                    if (window.confirm(`Remove access for ${u.name}?`)) run(() => contract.assignRole(u.address, Role.None, u.name))
                  }}>Remove</Button>
                </div>
              )}
            </li>
          ))}
        </ul>
      </Card>
    </div>
  )
}
