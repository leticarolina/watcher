import { useEffect, useId, type ReactNode } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { HeaderConnectButton } from './WalletConnect'
// Reuses the landing page's reveal-animation keyframes (.landing-fade-up) so
// the two pages feel like one continuous product, not two different UIs.
import './LandingPage.css'
import {
  AlertIcon,
  CheckIcon,
  ClockIcon,
  EyeIcon,
  LargeWithdrawalIcon,
  LockIcon,
  ShieldCheckIcon,
  ShieldIcon,
  SwapIcon,
  WalletIcon,
} from './ui'

// Same real credentials as the landing page hero — kept as a separate copy
// here (rather than importing LandingPage's, which has since been trimmed
// down for its own layout) so this page always shows the full, exact wording.
const CREDENTIALS = [
  { icon: '🏆', title: '1st Place Winner', subtitle: 'Monad Hackathon São Paulo 2026' },
  { icon: '🔵', title: 'ETHGlobal ETHOnline 2026', subtitle: 'Continuity Track' },
] as const

// Small right-pointing chevron used as the connector between pipeline
// stages — rotated to point down when the stages stack on mobile.
function StageConnector() {
  return (
    <div className="flex shrink-0 items-center justify-center py-2 lg:px-2 lg:py-0">
      <svg
        viewBox="0 0 24 24"
        className="h-6 w-6 rotate-90 text-cloud/30 lg:rotate-0"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        aria-hidden="true"
      >
        <path d="M9 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </div>
  )
}

// "How Watcher works" walkthrough: five steps left to right, with the
// Security Queue (amber) and the protected end state (teal) highlighted.
type StepTone = 'neutral' | 'warn' | 'recovery' | 'guard'

const STEPS: { title: string; body: string; icon: ReactNode; tone: StepTone }[] = [
  { title: 'Deposit into vault', body: 'Add funds to your Watcher vault.', icon: <LargeWithdrawalIcon />, tone: 'neutral' },
  { title: 'Watcher observes', body: 'Continuously monitors your wallet behavior on-chain.', icon: <EyeIcon />, tone: 'neutral' },
  {
    title: 'Security Queue',
    body: 'A suspicious withdrawal is flagged and enters a 12-hour review period.',
    icon: <ClockIcon />,
    tone: 'warn',
  },
  {
    title: 'You take action',
    body: 'Cancel the withdrawal or activate Containment Mode if needed.',
    icon: <ShieldIcon />,
    tone: 'recovery',
  },
  { title: 'Funds stay protected', body: 'Your assets remain in your vault, under your control.', icon: <ShieldCheckIcon />, tone: 'guard' },
]

const FEATURES: { title: string; body: string; icon: ReactNode; tile: string }[] = [
  {
    title: 'Behavioral monitoring',
    body: 'Detects risky patterns like large, probe, or rapid withdrawals.',
    icon: <ShieldIcon />,
    tile: 'bg-teal-400/10 text-teal-light',
  },
  {
    title: 'Reaction window',
    body: 'A 12-hour Security Queue gives you time to review and respond.',
    icon: <ClockIcon />,
    tile: 'bg-amber-400/10 text-amber-400',
  },
  {
    title: 'Recovery & containment',
    body: 'Cancel, contain, or route funds to a trusted recovery address.',
    icon: <SwapIcon />,
    tile: 'bg-violet-400/10 text-violet-400',
  },
]

const STEP_STYLES: Record<StepTone, { card: string; tile: string; badge: string }> = {
  neutral: {
    card: 'border-cloud/15 bg-cloud/[0.04]',
    tile: 'bg-cloud/10 text-cloud/90',
    badge: 'bg-cloud/10 text-cloud/80',
  },
  warn: {
    card: 'border-amber-500/70 bg-amber-500/[0.08] shadow-[0_0_40px_-12px_rgba(245,158,11,0.45)]',
    tile: 'bg-amber-500/20 text-amber-400',
    badge: 'bg-amber-500/20 text-amber-400',
  },
  recovery: {
    card: 'border-cloud/15 bg-cloud/[0.04]',
    tile: 'bg-blue-500/15 text-blue-400',
    badge: 'bg-cloud/10 text-cloud/80',
  },
  guard: {
    card: 'border-teal-400/50 bg-teal-400/[0.07] shadow-[0_0_40px_-12px_rgba(45,212,191,0.4)]',
    tile: 'bg-teal-400/15 text-teal-light',
    badge: 'bg-teal-400/15 text-teal-light',
  },
}

function HowItWorks() {
  return (
    <section className="landing-fade-up mx-auto max-w-6xl px-6 pb-16 pt-20 text-center">
      <p className="font-inter text-sm font-semibold uppercase tracking-[0.25em] text-teal-light">How Watcher works</p>
      <h1 className="mt-4 text-balance font-inter text-3xl font-bold tracking-tight text-cloud sm:text-5xl">
        One more chance for your assets.
      </h1>
      <p className="mx-auto mt-5 max-w-2xl text-balance font-inter text-base text-cloud/70 sm:text-lg">
        Watcher monitors your wallet behavior on-chain, detects suspicious withdrawals, and gives you time to stop
        them before funds leave your vault.
      </p>

      <ol className="mt-12 flex flex-col items-stretch text-left lg:flex-row">
        {STEPS.map((step, i) => {
          const style = STEP_STYLES[step.tone]
          return (
            <li key={step.title} className="flex flex-col lg:flex-1 lg:flex-row">
              <div className={`flex flex-1 flex-col rounded-2xl border p-4 ${style.card}`}>
                <span
                  className={`flex h-11 w-11 items-center justify-center rounded-xl [&>svg]:h-6 [&>svg]:w-6 ${style.tile}`}
                >
                  {step.icon}
                </span>
                <h3 className="mt-4 font-inter text-lg font-semibold leading-snug text-cloud">{step.title}</h3>
                <p className="mt-1.5 flex-1 font-inter text-sm leading-normal text-cloud/65">{step.body}</p>
                <span
                  className={`mt-4 w-fit rounded-full px-3 py-1 font-inter text-xs font-semibold tabular-nums ${style.badge}`}
                >
                  {String(i + 1).padStart(2, '0')}
                </span>
              </div>
              {i < STEPS.length - 1 && <StageConnector />}
            </li>
          )
        })}
      </ol>

      <div className="mt-8 grid grid-cols-1 gap-4 text-left md:grid-cols-3">
        {FEATURES.map((f) => (
          <div key={f.title} className="flex gap-4 rounded-2xl border border-cloud/15 bg-cloud/[0.04] p-5">
            <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl [&>svg]:h-6 [&>svg]:w-6 ${f.tile}`}>
              {f.icon}
            </span>
            <div>
              <h3 className="font-inter text-base font-semibold text-cloud">{f.title}</h3>
              <p className="mt-1 font-inter text-sm leading-relaxed text-cloud/65">{f.body}</p>
            </div>
          </div>
        ))}
      </div>

    </section>
  )
}

/* ---- Vault protection flow: built in HTML so it reflows ---- */

const ARROW_COLORS = { neutral: 'rgba(244,239,234,0.35)', guard: '#2dd4bf', warn: '#f59e0b' } as const
type ArrowColor = keyof typeof ARROW_COLORS

// Vertical connector ending in an arrowhead, positioned at `left` (percent).
function Drop({ left, color = 'neutral', className = 'h-6' }: { left: string; color?: ArrowColor; className?: string }) {
  const c = ARROW_COLORS[color]
  return (
    <div className={`relative ${className}`} aria-hidden="true">
      <span className="absolute bottom-1.5 top-0 w-0.5 -translate-x-1/2" style={{ left, background: c }} />
      <svg viewBox="0 0 10 6" className="absolute bottom-0 h-1.5 w-2.5 -translate-x-1/2" style={{ left }}>
        <path d="M0 0h10L5 6z" fill={c} />
      </svg>
    </div>
  )
}

// One stem from the centre (or `from`) splitting into two drops at 25% / 75%.
function Fork({ from = '50%', colors }: { from?: string; colors: [ArrowColor, ArrowColor] }) {
  const line = ARROW_COLORS.neutral
  return (
    <div className="relative h-10" aria-hidden="true">
      <span className="absolute top-0 h-4 w-0.5 -translate-x-1/2" style={{ left: from, background: line }} />
      <span className="absolute left-1/4 right-1/4 top-4 h-0.5" style={{ background: line }} />
      <div className="absolute inset-x-0 bottom-0 top-4">
        <Drop left="25%" color={colors[0]} className="h-full" />
      </div>
      <div className="absolute inset-x-0 bottom-0 top-4">
        <Drop left="75%" color={colors[1]} className="h-full" />
      </div>
    </div>
  )
}

// Each node's border brightens on hover/focus to show it's interactive.
const NODE =
  'rounded-xl border px-4 py-3 font-inter transition-[filter,box-shadow] duration-150 group-hover:brightness-125 group-focus-visible:ring-2 group-focus-visible:ring-cloud/40'

type StepInfo = { title: string; body: string; icon: ReactNode; tint: string }

const INFO = {
  request: {
    title: 'Withdrawal requested',
    body: 'You ask to take funds out of your vault. Every withdrawal is checked before anything moves.',
    icon: <WalletIcon />,
    tint: 'border-cloud/40 bg-cloud/10 text-cloud',
  },
  engine: {
    title: 'Checked against your rules',
    body: 'Watcher compares the withdrawal with your protection rules: large withdrawals, probes, and too much leaving within 72 hours.',
    icon: <EyeIcon />,
    tint: 'border-teal-400/60 bg-teal-400/15 text-teal-light',
  },
  normal: {
    title: 'Normal activity',
    body: 'If no rule is triggered, the withdrawal goes through right away, with no delay.',
    icon: <CheckIcon />,
    tint: 'border-emerald-500/60 bg-emerald-500/15 text-emerald-400',
  },
  suspicious: {
    title: 'Detected',
    body: 'The withdrawal matches a suspicious pattern: a large, probe, or rolling-window withdrawal.',
    icon: <AlertIcon />,
    tint: 'border-red-500/60 bg-red-500/15 text-red-400',
  },
  queue: {
    title: 'Queued',
    body: 'The withdrawal enters the 12-hour Security Queue. Your funds stay in the vault. You see it in your dashboard and can cancel it, or let it go through once the delay ends.',
    icon: <ClockIcon />,
    tint: 'border-amber-500/60 bg-amber-500/15 text-amber-400',
  },
  containment: {
    title: 'Containment Mode',
    body: 'If you think your wallet is compromised, freeze all withdrawals for 1 hour up to 30 days. Any pending withdrawal is cancelled and its funds go back to your vault.',
    icon: <LockIcon />,
    tint: 'border-red-500/60 bg-red-500/15 text-red-400',
  },
  recovery: {
    title: 'Trusted recovery',
    body: 'Send your funds to the backup address you registered in advance. Cancel the pending withdrawal first, then move your funds out of reach.',
    icon: <SwapIcon />,
    tint: 'border-blue-500/60 bg-blue-500/15 text-blue-400',
  },
} satisfies Record<string, StepInfo>

const POP_ALIGN = {
  center: 'left-1/2 -translate-x-1/2',
  start: 'left-0',
  end: 'right-0',
} as const

// A flow node that reveals its explanation in a popover on hover, tap, or
// keyboard focus. Pure CSS (group-hover / group-focus), so no state.
function FlowStep({
  info,
  place = 'below',
  align = 'center',
  className = '',
  children,
}: {
  info: StepInfo
  place?: 'below' | 'above'
  align?: keyof typeof POP_ALIGN
  className?: string
  children: ReactNode
}) {
  const id = useId()
  return (
    <div
      tabIndex={0}
      aria-describedby={id}
      className={`group relative cursor-default rounded-xl outline-none hover:z-30 focus:z-30 ${className}`}
    >
      {children}
      <div
        id={id}
        role="tooltip"
        className={`pointer-events-none invisible absolute z-30 w-72 max-w-[85vw] rounded-xl border border-cloud/15 bg-[#1a2234] p-4 text-left opacity-0 shadow-2xl shadow-black/50 transition duration-150 group-hover:visible group-hover:opacity-100 group-focus:visible group-focus:opacity-100 ${
          place === 'below' ? 'top-full mt-2 translate-y-1 group-hover:translate-y-0 group-focus:translate-y-0' : 'bottom-full mb-2 -translate-y-1 group-hover:translate-y-0 group-focus:translate-y-0'
        } ${POP_ALIGN[align]}`}
      >
        <div className="flex items-center gap-2.5">
          <span
            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 [&>svg]:h-4 [&>svg]:w-4 ${info.tint}`}
          >
            {info.icon}
          </span>
          <p className="font-inter text-sm font-semibold text-cloud">{info.title}</p>
        </div>
        <p className="mt-2 font-inter text-sm leading-relaxed text-cloud/70">{info.body}</p>
      </div>
    </div>
  )
}

function ProtectionFlow() {
  return (
    <div className="rounded-2xl border border-cloud/15 bg-cloud/[0.04] p-5 sm:p-8">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <img src="/logo-creme.png" alt="" className="h-6 w-auto" />
          <span className="font-inter text-xs font-semibold uppercase tracking-[0.18em] text-cloud/70">
            Vault protection flow
          </span>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-400/30 bg-teal-400/10 px-2.5 py-1 font-inter text-xs font-medium text-cloud/80">
          <span className="h-1.5 w-1.5 rounded-full bg-teal-light" aria-hidden="true" />
          Example
        </span>
      </div>
      <p className="mb-7 mt-2 font-inter text-sm text-cloud/50">Hover over or tap a step to see what happens.</p>

      {/* Withdrawal requested */}
      <FlowStep info={INFO.request} className="mx-auto max-w-xs">
        <div className={`${NODE} flex items-center gap-3 border-cloud/25 bg-cloud/[0.05]`}>
          <WalletIcon className="h-7 w-7 shrink-0 text-cloud/80" />
          <div>
            <p className="text-sm font-semibold text-cloud sm:text-base">Withdrawal requested</p>
            <p className="text-sm text-cloud/70">3.20 ETH</p>
          </div>
        </div>
      </FlowStep>
      <Drop left="50%" color="guard" />

      {/* Risk engine */}
      <FlowStep info={INFO.engine} className="mx-auto max-w-sm">
        <div className={`${NODE} border-teal-400/40 bg-teal-400/[0.08] text-center`}>
          <p className="flex items-center justify-center gap-2 text-sm font-semibold text-cloud sm:text-base">
            <img src="/logo-creme.png" alt="" className="h-5 w-auto" />
            Risk engine
          </p>
          <p className="text-xs text-cloud/65 sm:text-sm">Evaluates the withdrawal</p>
        </div>
      </FlowStep>
      <Fork colors={['guard', 'neutral']} />

      {/* Normal / Suspicious */}
      <div className="grid grid-cols-2 gap-4">
        <FlowStep info={INFO.normal} align="start">
          <div className={`${NODE} h-full border-teal-400/50 bg-teal-400/[0.08] text-center`}>
            <p className="flex items-center justify-center gap-2 text-sm font-semibold text-cloud">
              <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-emerald-400" aria-hidden="true" />
              Normal activity
            </p>
            <p className="text-xs text-cloud/65 sm:text-sm">Executes instantly</p>
          </div>
        </FlowStep>
        <FlowStep info={INFO.suspicious} align="end">
          <div className={`${NODE} h-full border-amber-500/60 bg-amber-500/[0.08] text-center`}>
            <p className="flex items-center justify-center gap-2 text-sm font-semibold text-cloud">
              <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-amber-400" aria-hidden="true" />
              Suspicious withdrawal
            </p>
            <p className="text-xs text-cloud/65 sm:text-sm">Enters Security Queue</p>
          </div>
        </FlowStep>
      </div>
      <Drop left="75%" color="warn" />

      {/* Security queue */}
      <FlowStep info={INFO.queue} align="end" className="sm:ml-[20%]">
        <div className={`${NODE} border-amber-500/60 bg-amber-500/[0.08]`}>
          <div className="flex items-center justify-between gap-3">
            <p className="flex items-center gap-2 text-sm font-semibold text-cloud sm:text-base">
              <ClockIcon className="h-5 w-5 text-amber-400" />
              Security Queue
            </p>
            <span className="font-mono text-sm font-semibold text-amber-400 sm:text-base">12:00:00</span>
          </div>
          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-amber-500/15">
            <div className="h-full w-3/5 rounded-full bg-amber-400" />
          </div>
          <p className="mt-2.5 text-xs text-cloud/70">Withdrawal delayed. You can still cancel, contain, or recover.</p>
        </div>
      </FlowStep>
      <Fork from="60%" colors={['neutral', 'neutral']} />

      {/* Containment / Recovery — popovers open upward, there's nothing below */}
      <div className="grid grid-cols-2 gap-4">
        <FlowStep info={INFO.containment} place="above" align="start">
          <div className={`${NODE} flex h-full gap-3 border-red-500/60 bg-red-500/[0.08]`}>
            <LockIcon className="h-6 w-6 shrink-0 text-red-400" />
            <div>
              <p className="text-sm font-semibold text-cloud">Containment Mode</p>
              <p className="text-xs text-cloud/65 sm:text-sm">Freeze all withdrawals for up to 30 days</p>
            </div>
          </div>
        </FlowStep>
        <FlowStep info={INFO.recovery} place="above" align="end">
          <div className={`${NODE} flex h-full gap-3 border-blue-500/60 bg-blue-500/[0.08]`}>
            <SwapIcon className="h-6 w-6 shrink-0 text-blue-400" />
            <div>
              <p className="text-sm font-semibold text-cloud">Trusted recovery</p>
              <p className="text-xs text-cloud/65 sm:text-sm">Route funds to your recovery address</p>
            </div>
          </div>
        </FlowStep>
      </div>
    </div>
  )
}

// Standalone deep-dive page for the "How it works" link on the landing
// hero. Same theme/typography as LandingPage, but a normal scrolling page
// rather than the hero's fixed h-screen layout.
function ArchitecturePage() {
  // React Router doesn't scroll to #hash targets on navigation — do it here
  // so the landing nav's "How it works" / "Architecture" links land correctly.
  const { hash } = useLocation()
  useEffect(() => {
    if (!hash) return
    document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [hash])

  return (
    <div className="min-h-screen w-full bg-midnight text-cloud">
      {/* Same nav bar as the landing page — logo + wordmark link home,
          Connect Wallet on the right. */}
      <header className="flex items-center justify-between border-b border-cloud/10 px-6 py-4">
        <Link to="/" className="flex items-center gap-2">
          <img src="/logo-creme.png" alt="" className="h-8 w-auto" />
          <span className="hidden font-inter text-base font-semibold tracking-tight sm:inline">WATCHER</span>
        </Link>
        <HeaderConnectButton />
      </header>

      <HowItWorks />

      {/* Protection flow — each step explains itself on hover/tap */}
      <section id="protection-flow" className="scroll-mt-6 mx-auto max-w-3xl px-6 py-16">
        <ProtectionFlow />
      </section>

      {/* Credentials strip — same badges as the landing hero */}
      <section className="px-6 py-12">
        <div className="mx-auto flex max-w-3xl flex-col items-center justify-center gap-3 sm:flex-row">
          {CREDENTIALS.map((credential) => (
            <div
              key={credential.title}
              className="flex items-center gap-3 rounded-xl border border-cloud/15 bg-cloud/5 px-4 py-2.5 shadow-lg shadow-black/30"
            >
              <span className="text-lg" aria-hidden="true">
                {credential.icon}
              </span>
              <div className="text-left">
                <p className="font-inter text-sm font-semibold text-cloud">{credential.title}</p>
                <p className="font-inter text-xs text-cloud/50">{credential.subtitle}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Closing CTA */}
      <section className="px-6 pb-24 pt-4 text-center">
        <Link
          to="/app"
          className="inline-block rounded-lg bg-guard px-8 py-3 font-inter text-sm font-semibold text-cloud transition-colors hover:bg-guard/90 sm:text-base"
        >
          Protect my assets <span aria-hidden="true">→</span>
        </Link>
      </section>
    </div>
  )
}

export default ArchitecturePage
