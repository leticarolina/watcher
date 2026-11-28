import { Link } from 'react-router-dom'
import { HeaderConnectButton } from './WalletConnect'
import './LandingPage.css'
import SecurityScenario from './SecurityScenario'

// Real copy, mirrored from README.md — not placeholder marketing text.
const DESCRIPTION =
  'A self-custody security protocol that detects suspicious withdrawal behavior on-chain and creates a programmable reaction window before funds leave your wallet.'


const REPO_URL = 'https://github.com/leticarolina/watcher'

const NAV_LINKS = [
  { label: 'How it works', to: '/architecture' },
  { label: 'Security', href: `${REPO_URL}/blob/main/SECURITY.md` },
] as const

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------

// Marketing entry point at "/". Purely presentational — no wallet/contract
// logic here beyond the ConnectButton itself; the actual vault UI lives in
// DashboardApp under "/app".
function LandingPage() {
  return (
    <div className="min-h-screen w-full bg-midnight font-inter text-cloud">
      <div>
        <header className="landing-fade-up flex items-center justify-between gap-6 border-b border-cloud/10 px-6 py-4">
          <Link to="/" className="flex items-center gap-2">
            <img src="/logo-creme.png" alt="" className="h-8 w-auto" />
            <span className="text-base font-semibold tracking-tight">WATCHER</span>
          </Link>
          <div className="flex items-center gap-8">
            <nav className="hidden items-center gap-7 md:flex" aria-label="Primary">
              {NAV_LINKS.map((link) =>
                'href' in link ? (
                  <a
                    key={link.label}
                    href={link.href}
                    target="_blank"
                    rel="noreferrer"
                    className="text-sm font-medium text-cloud/70 transition-colors hover:text-cloud"
                  >
                    {link.label}
                  </a>
                ) : (
                  <Link
                    key={link.label}
                    to={link.to}
                    className="text-sm font-medium text-cloud/70 transition-colors hover:text-cloud"
                  >
                    {link.label}
                  </Link>
                ),
              )}
            </nav>
            <HeaderConnectButton />
          </div>
        </header>

        {/* Hero fills the first screen; the credibility strip sits below the fold. */}
        <main className="mx-auto flex min-h-[calc(100vh-4.25rem)] w-full max-w-6xl items-center px-6 py-16">
          <div className="grid w-full grid-cols-1 items-center gap-12 lg:gap-14 lg:grid-cols-[1fr_1.1fr]">
            {/* Left column */}
            <div className="text-center lg:text-left">
              <p className="landing-fade-up landing-delay-1 inline-flex items-center gap-2 rounded-full border border-guard/40 bg-guard/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.14em] text-teal-light">
                On-chain wallet security
              </p>

              <h1 className="landing-fade-up landing-delay-2 mt-6 text-balance text-4xl font-bold leading-[1.08] tracking-tight text-cloud sm:text-5xl lg:text-6xl">
                Your wallet gets{' '}
                <span className="whitespace-nowrap">
                  one <span className="text-teal-light">more chance.</span>
                </span>
              </h1>

              <p className="landing-fade-up landing-delay-3 mt-5 text-lg font-medium text-cloud/90 sm:text-xl">
                Stop suspicious withdrawals before they become irreversible.
              </p>

              <p className="landing-fade-up landing-delay-3 mx-auto mt-4 max-w-xl text-base leading-relaxed text-cloud/60 lg:mx-0">
                {DESCRIPTION}
              </p>

              <div className="landing-fade-up landing-delay-4 mt-9 flex flex-col items-center gap-3 sm:flex-row sm:justify-center lg:justify-start">
                <Link
                  to="/app"
                  className="rounded-lg bg-guard px-6 py-3 text-sm font-semibold text-cloud shadow-lg shadow-guard/20 transition-colors hover:bg-guard/90 sm:text-base"
                >
                  Protect my wallet <span aria-hidden="true">→</span>
                </Link>
                <Link
                  to="/architecture"
                  className="rounded-lg border border-cloud/25 px-6 py-3 text-sm font-semibold text-cloud/90 transition-colors hover:border-cloud/50 hover:text-cloud sm:text-base"
                >
                  How it works
                </Link>
              </div>
            </div>

            {/* Right column */}
            <div className="landing-fade-up landing-delay-3 flex justify-center lg:justify-end">
              <SecurityScenario />
            </div>
          </div>
        </main>

      </div>
    </div>
  )
}

export default LandingPage
