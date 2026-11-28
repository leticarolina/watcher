import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { RainbowKitProvider, darkTheme } from '@rainbow-me/rainbowkit'
import '@rainbow-me/rainbowkit/styles.css'
import { WagmiProvider } from 'wagmi'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import './index.css'
import { wagmiConfig } from './lib/wagmiConfig.ts'
import DashboardApp from './App.tsx'
import LandingPage from './LandingPage.tsx'
import ArchitecturePage from './ArchitecturePage.tsx'

const queryClient = new QueryClient()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <WagmiProvider config={wagmiConfig}>
      <QueryClientProvider client={queryClient}>
        <RainbowKitProvider
          locale="en-US"
          theme={darkTheme({ accentColor: '#0f766e', accentColorForeground: '#f4efea', borderRadius: 'large' })}
        >
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route path="/architecture" element={<ArchitecturePage />} />
              <Route path="/app/*" element={<DashboardApp />} />
            </Routes>
          </BrowserRouter>
        </RainbowKitProvider>
      </QueryClientProvider>
    </WagmiProvider>
  </StrictMode>,
)
