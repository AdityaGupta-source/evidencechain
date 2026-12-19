import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { DEMO_ACCOUNTS, IS_LOCAL, ROLE_NAMES, demoSigner, getContract, metamaskSigner } from '../lib/chain'

const WalletContext = createContext(null)

// Demo mode (local chain): switch roles instantly with one click, no MetaMask juggling on stage.
// MetaMask mode: a real wallet, used for the testnet deployment.
export function WalletProvider({ children }) {
  const [mode, setMode] = useState(IS_LOCAL ? 'demo' : 'metamask')
  const [demoIndex, setDemoIndex] = useState(() => Number(localStorage.getItem('demoIndex') ?? 1))
  const [signer, setSigner] = useState(null)
  const [account, setAccount] = useState(null) // { address, role, roleName, name }
  const [error, setError] = useState(null)

  const refresh = useCallback(async (s) => {
    if (!s) { setAccount(null); return }
    const address = await s.getAddress()
    const c = getContract()
    const [role, name] = await Promise.all([c.roles(address), c.displayNames(address)])
    setAccount({ address, role: Number(role), roleName: ROLE_NAMES[Number(role)], name })
  }, [])

  useEffect(() => {
    if (mode !== 'demo') return
    localStorage.setItem('demoIndex', demoIndex)
    const s = demoSigner(demoIndex)
    setSigner(s)
    refresh(s).catch((e) => setError(`Cannot reach the chain: ${e.shortMessage || e.message}`))
  }, [mode, demoIndex, refresh])

  const connectMetaMask = async () => {
    try {
      const s = await metamaskSigner()
      setMode('metamask')
      setSigner(s)
      await refresh(s)
      setError(null)
    } catch (e) {
      setError(e.shortMessage || e.message)
    }
  }

  useEffect(() => {
    if (mode !== 'metamask' || !window.ethereum) return
    const onChange = () => connectMetaMask()
    window.ethereum.on?.('accountsChanged', onChange)
    return () => window.ethereum.removeListener?.('accountsChanged', onChange)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode])

  const value = {
    mode,
    setMode,
    demoIndex,
    setDemoIndex,
    demoAccounts: DEMO_ACCOUNTS,
    signer,
    account,
    error,
    connectMetaMask,
    contract: signer ? getContract(signer) : null,
  }
  return <WalletContext.Provider value={value}>{children}</WalletContext.Provider>
}

export const useWallet = () => useContext(WalletContext)
