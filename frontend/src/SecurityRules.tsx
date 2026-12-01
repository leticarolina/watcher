import { useState, type ReactNode } from 'react'
import { useReadContract } from 'wagmi'
import { watcherContract } from './lib/contract'
import { formatDuration } from './lib/format'
import { useWithdrawalLimit } from './lib/useWithdrawalLimit'
import { ActivityIcon, ChevronIcon, Panel, ProbeIcon, ShieldCheckIcon } from './ui'

// Probe threshold (Rule 2). The contract compares against 5% inline and
// exposes no getter for it, so it's mirrored here — keep in sync with
// Watcher.sol (_recordProbe / RULE 2).
const PROBE_PERCENT = 5

// Rule parameters, read live: rule 1's limit is per-user (getThresholdState),
// the rolling-window cap/duration are contract constants.
function useRuleParams() {
  const limit = useWithdrawalLimit().current
  const { data: cumPercent } = useReadContract({ ...watcherContract, functionName: 'MAX_CUMULATIVE_WITHDRAW_PERCENT' })
  const { data: cumWindow } = useReadContract({
    ...watcherContract,
    functionName: 'CUMULATIVE_WITHDRAW_WINDOW_DURATION',
  })
  const pct = (v: unknown) => (v !== undefined ? `${Number(v as bigint)}%` : '…')
  const dur = (v: unknown) => (v !== undefined ? formatDuration(Number(v as bigint)) : '…')
  return {
    limit: limit !== undefined ? `${limit}%` : '…',
    probe: `${PROBE_PERCENT}%`,
    cumPercent: pct(cumPercent),
    cumWindow: dur(cumWindow),
  }
}

type Rule = { title: string; threshold: string; description: string; icon: ReactNode }

function securityRules(p: ReturnType<typeof useRuleParams>): Rule[] {
  return [
    {
      title: 'Large withdrawal',
      threshold: p.limit,
      description: 'Flags a withdrawal exceeding the currently active threshold.',
      icon: <ShieldCheckIcon className="h-5 w-5" />,
    },
    {
      title: 'Probe detection',
      threshold: p.probe,
      description: `Flags the next withdrawal after a withdrawal below ${p.probe}.`,
      icon: <ProbeIcon className="h-5 w-5" />,
    },
    {
      title: 'Rolling window',
      threshold: `${p.cumPercent} / ${p.cumWindow}`,
      description: `Flags cumulative withdrawals above ${p.cumPercent} within the configured window.`,
      icon: <ActivityIcon className="h-5 w-5" />,
    },
  ]
}

// One-line summary for the main views ("3 protection rules active"), which
// expands in place to show each rule. Keeps the dashboard focused on the
// user's funds without hiding the security model.
export function RulesSummary() {
  const [open, setOpen] = useState(false)
  const rules = securityRules(useRuleParams())
  return (
    <Panel className="overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-stone/30"
      >
        <span className="status-pill tone-guard flex h-8 w-8 shrink-0 items-center justify-center rounded-lg">
          <ShieldCheckIcon className="h-4 w-4" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-medium text-cloud">{rules.length} protection rules active</span>
          <span className="block text-xs text-sand/60">Behavioral monitoring enabled</span>
        </span>
        <span className="hidden text-xs text-sand/50 sm:inline">{open ? 'Hide details' : 'View details'}</span>
        <ChevronIcon className={`h-4 w-4 text-sand/50 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <ul className="divide-y divide-stone border-t border-stone">
          {rules.map((rule) => (
            <li key={rule.title} className="px-4 py-3">
              <div className="min-w-0">
                <p className="text-sm font-medium text-cloud">
                  {rule.title} <span className="font-normal text-sand/60">· {rule.threshold}</span>
                </p>
                <p className="mt-0.5 text-xs leading-relaxed text-sand/60">{rule.description}</p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  )
}

// Detailed cards for the Security page.
function SecurityRules() {
  const rules = securityRules(useRuleParams())
  return (
    <section aria-labelledby="protection-rules-heading">
      <h2 id="protection-rules-heading" className="text-sm font-semibold text-cloud">
        Protection rules
      </h2>
      <p className="text-xs text-sand/60">Evaluated independently for each token.</p>
      <ul className="mt-3 grid gap-3 md:grid-cols-3">
        {rules.map((rule) => (
          <li key={rule.title}>
            <Panel className="tone-guard h-full px-4 pt-4 pb-7 transition-colors hover:border-sand/20">
              <div className="flex items-center gap-3">
                <span className="icon-tile h-9 w-9 bg-[color-mix(in_srgb,var(--color-guard)_18%,var(--color-midnight))] [&>svg]:h-[18px] [&>svg]:w-[18px]">
                  {rule.icon}
                </span>
                <div className="min-w-0">
                  <h3 className="text-base leading-tight font-semibold text-cloud">{rule.title}</h3>
                  <p className="tone-ink mt-1 text-xs font-medium tabular-nums">
                    {rule.threshold}
                  </p>
                </div>
              </div>
              <p className="mt-5 max-w-[14rem] text-[13px] leading-snug text-sand/70">{rule.description}</p>
            </Panel>
          </li>
        ))}
      </ul>
    </section>
  )
}

export default SecurityRules
