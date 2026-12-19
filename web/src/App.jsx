import { BrowserRouter, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import { WalletProvider } from './context/WalletContext'
import ActivityPage from './pages/ActivityPage'
import AdminPage from './pages/AdminPage'
import CasePage from './pages/CasePage'
import Dashboard from './pages/Dashboard'
import EvidencePage from './pages/EvidencePage'
import VerifyPage from './pages/VerifyPage'

export default function App() {
  return (
    <WalletProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route path="/" element={<Dashboard />} />
            <Route path="/case/:caseId" element={<CasePage />} />
            <Route path="/evidence/:id" element={<EvidencePage />} />
            <Route path="/activity" element={<ActivityPage />} />
            <Route path="/admin" element={<AdminPage />} />
            <Route path="/verify" element={<VerifyPage />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </WalletProvider>
  )
}
