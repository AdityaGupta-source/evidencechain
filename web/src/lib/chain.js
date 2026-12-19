import { BrowserProvider, Contract, JsonRpcProvider, Wallet } from 'ethers'
import deployment from '../contract/deployment.json'

export const DEPLOYMENT = deployment
export const IS_LOCAL = deployment.chainId === 31337

export const ROLE_NAMES = ['None', 'Admin', 'Officer', 'Analyst', 'Court']
export const Role = { None: 0, Admin: 1, Officer: 2, Analyst: 3, Court: 4 }

const RPC_URL = import.meta.env.VITE_RPC_URL || 'http://127.0.0.1:8545'

// Hardhat's well-known, publicly documented test accounts (#0-#3).
// They hold no real value and work only on the local Hardhat node.
export const DEMO_ACCOUNTS = [
  { label: 'Admin', key: '0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80' },
  { label: 'Officer', key: '0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d' },
  { label: 'Analyst', key: '0x5de4111afa1a4b94908f83103eb1f1706367c2e68ca870fc3fb9a804cdab365a' },
  { label: 'Court', key: '0x7c852118294e51e653712a81e05800f419141751be58f605c371e15141b007a6' },
]

let readProvider
export function getReadProvider() {
  readProvider ??= new JsonRpcProvider(RPC_URL, deployment.chainId, {
    staticNetwork: true,
    cacheTimeout: -1, // never reuse a stale nonce when two transactions are sent in quick succession
  })
  return readProvider
}

export function getContract(runner = getReadProvider()) {
  return new Contract(deployment.address, deployment.abi, runner)
}

export function demoSigner(index) {
  return new Wallet(DEMO_ACCOUNTS[index].key, getReadProvider())
}

export async function metamaskSigner() {
  if (!window.ethereum) throw new Error('MetaMask is not installed')
  const provider = new BrowserProvider(window.ethereum)
  await provider.send('eth_requestAccounts', [])
  const net = await provider.getNetwork()
  if (Number(net.chainId) !== deployment.chainId) {
    await provider.send('wallet_switchEthereumChain', [{ chainId: '0x' + deployment.chainId.toString(16) }])
  }
  return provider.getSigner()
}

/** Turns a contract revert into a readable message. */
export function explainError(err) {
  const name = err?.revert?.name
  const messages = {
    NotAuthorized: 'Your role is not allowed to do this.',
    CaseAlreadyExists: 'A case with this ID already exists.',
    CaseNotFound: 'Case not found.',
    EvidenceNotFound: 'Evidence not found.',
    DuplicateEvidence: 'This exact file is already registered as evidence.',
    InvalidRecipient: 'That recipient cannot receive evidence.',
    TransferPending: 'A handover is already pending for this evidence.',
    NoPendingTransfer: 'There is no pending handover.',
  }
  if (name) return messages[name] ?? name
  return err?.shortMessage || err?.reason || err?.message || String(err)
}

export function explorerTxUrl(hash) {
  if (IS_LOCAL) return null
  const base = { 11155111: 'https://sepolia.etherscan.io', 80002: 'https://amoy.polygonscan.com' }[deployment.chainId]
  return base ? `${base}/tx/${hash}` : null
}

/** Latest role of every wallet that was ever assigned one, rebuilt from events. */
export async function loadUsers() {
  const c = getContract()
  const logs = await c.queryFilter(c.filters.RoleAssigned(), deployment.deployBlock ?? 0)
  const latest = new Map(logs.map((l) => [l.args.account, l.args]))
  return [...latest.values()].map((a) => ({ address: a.account, name: a.displayName, role: Number(a.role) }))
}

const nameCache = new Map()
export const clearNameCache = () => nameCache.clear()
export async function displayName(address) {
  if (!address || /^0x0+$/.test(address)) return '—'
  if (!nameCache.has(address)) {
    const c = getContract()
    const [name, role] = await Promise.all([c.displayNames(address), c.roles(address)])
    nameCache.set(address, `${name || address.slice(0, 8)} (${ROLE_NAMES[Number(role)]})`)
  }
  return nameCache.get(address)
}
