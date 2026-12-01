import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react'
import { useReadContract, useWaitForTransactionReceipt, useWriteContract } from 'wagmi'
import { watcherContract } from './lib/contract'
import { formatDuration, useCountdownSeconds } from './lib/format'
import { AlertIcon, ClockIcon, LockIcon, PageHeading, Panel, RangeSlider, ShieldCheckIcon, btnSecondary } from './ui'

/* ---------------------------------------------------------------------- */
/* Containment Mode tab — emergencyLock flow                              */
/* ---------------------------------------------------------------------- */

const HOUR = 3600
const DAY = 24 * HOUR
const LOCK_PRESETS = [HOUR, 6 * HOUR, DAY, 3 * DAY, 7 * DAY, 30 * DAY]

// Hourly up to a day, then 12-hour steps — fine control where it matters
// without hundreds of near-identical stops out to 30 days.
function buildLockSteps(min: number, max: number): number[] {
  const steps = new Set<number>([min])
  for (let s = HOUR; s <= DAY; s += HOUR) if (s >= min && s <= max) steps.add(s)
  for (let s = DAY + 12 * HOUR; s <= max; s += 12 * HOUR) if (s >= min) steps.add(s)
  steps.add(max)
  return [...steps].sort((a, b) => a - b)
}

// "1 hour", "6 hours", "1 day", "3 days", "1 day 12 hours" — spelled out for
// the duration buttons and summary; formatDuration stays for countdowns.
function durationLabel(seconds: number): string {
  const d = Math.floor(seconds / DAY)
  const h = Math.floor((seconds % DAY) / HOUR)
  const parts: string[] = []
  if (d) parts.push(`${d} day${d === 1 ? '' : 's'}`)
  if (h) parts.push(`${h} hour${h === 1 ? '' : 's'}`)
  return parts.length ? parts.join(' ') : formatDuration(seconds)
}

// Selection accent (light Recovery blue) for the chosen duration.
const selectedText = 'text-[color-mix(in_srgb,var(--color-recovery)_45%,var(--color-cloud))]'

const btnDanger =
  'rounded-lg bg-lock px-4 py-2.5 text-sm font-semibold text-cloud transition-colors hover:bg-lock/90 disabled:cursor-not-allowed disabled:opacity-40'

export default function ContainmentTab({
  isLocked,
  remainingLockTime,
  onConfirmed,
}: {
  isLocked: boolean | undefined
  remainingLockTime: bigint | undefined
  onConfirmed: () => void
}) {
  // Live-ticking countdown, independent of the next getUserState refetch.
  const lockCountdown = useCountdownSeconds(isLocked ? remainingLockTime : undefined)

  const { data: minLockDurationData } = useReadContract({ ...watcherContract, functionName: 'MIN_LOCK_DURATION' })
  const { data: maxLockDurationData } = useReadContract({ ...watcherContract, functionName: 'MAX_LOCK_DURATION' })
  const minLockDuration = minLockDurationData as bigint | undefined
  const maxLockDuration = maxLockDurationData as bigint | undefined

  // Durations move through LOCK_STEPS (hourly up to a day, then 12h steps),
  // clipped to the contract's live bounds. The selection is an index into it;
  // the presets are shortcuts to steps, the custom slider reaches all of them.
  const lockSteps = useMemo(
    () =>
      minLockDuration !== undefined && maxLockDuration !== undefined
        ? buildLockSteps(Number(minLockDuration), Number(maxLockDuration))
        : undefined,
    [minLockDuration, maxLockDuration],
  )
  const [stepIndex, setStepIndex] = useState(0)
  const [hasPicked, setHasPicked] = useState(false)
  const [showCustom, setShowCustom] = useState(false)
  const [reviewing, setReviewing] = useState(false)

  // Default to 1 day (the middle preset) until the user picks something.
  const defaultIndex = lockSteps ? Math.max(0, lockSteps.indexOf(DAY)) : 0
  const index = lockSteps ? Math.min(hasPicked ? stepIndex : defaultIndex, lockSteps.length - 1) : 0
  const durationSeconds = lockSteps?.[index]

  const pick = (i: number) => {
    setStepIndex(i)
    setHasPicked(true)
    setReviewing(false)
  }

  const { writeContract, data: hash, isPending: isWaitingForWallet, error: writeError } = useWriteContract()

  const {
    isLoading: isConfirming,
    isSuccess: isConfirmed,
    isError: isReceiptError,
  } = useWaitForTransactionReceipt({ hash })

  useEffect(() => {
    if (isConfirmed) {
      onConfirmed()
      setHasPicked(false)
      setReviewing(false)
    }
  }, [isConfirmed, onConfirmed])

  let status = ''
  if (isWaitingForWallet) status = 'Confirm in your wallet…'
  else if (isConfirming) status = 'Waiting for confirmation…'
  else if (isConfirmed) status = 'Confirmed.'
  else if (isReceiptError || writeError) status = 'Transaction failed.'

  // The contract rejects a lock that would end before the current one
  // (LockNotExtended), so while locked only durations past it are valid.
  const tooShort = (seconds: number) => Boolean(isLocked) && lockCountdown !== undefined && seconds < lockCountdown
  const isBusy = isWaitingForWallet || isConfirming
  const canSubmit = durationSeconds !== undefined && !tooShort(durationSeconds) && !isBusy

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (durationSeconds === undefined) return
    if (!reviewing) {
      setReviewing(true)
      return
    }
    writeContract({ ...watcherContract, functionName: 'emergencyLock', args: [BigInt(durationSeconds)] })
  }

  // Anchor "now" via an effect rather than calling Date.now() during render
  // (an impure call — render must stay a pure function of props/state).
  const [lockAnchorNow, setLockAnchorNow] = useState<number | null>(null)
  useEffect(() => {
    setLockAnchorNow(remainingLockTime !== undefined ? Date.now() : null)
  }, [remainingLockTime])

  const unlockDate =
    isLocked && remainingLockTime !== undefined && lockAnchorNow !== null
      ? new Date(lockAnchorNow + Number(remainingLockTime) * 1000).toLocaleString()
      : null

  const rangeText =
    minLockDuration !== undefined && maxLockDuration !== undefined
      ? `${durationLabel(Number(minLockDuration))} to ${durationLabel(Number(maxLockDuration))}`
      : '…'
  const selectedLabel = durationSeconds !== undefined ? durationLabel(durationSeconds) : '…'
  const presets = lockSteps ? LOCK_PRESETS.filter((p) => lockSteps.includes(p)) : []

  return (
    <div className="space-y-6">
      <PageHeading
        title="Containment"
        subtitle="Temporarily restrict withdrawals if you suspect your wallet is compromised."
      />

      <section className="grid gap-4 md:grid-cols-5">
        <Panel className="p-5 md:col-span-3">
          {/* ---- status header ---- */}
          <div className="flex items-start gap-3">
            <span
              className={`icon-tile ${isLocked ? 'tone-lock' : 'tone-recovery'} h-10 w-10 [&>svg]:h-5 [&>svg]:w-5`}
            >
              <LockIcon />
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="text-sm font-semibold text-cloud">Containment mode</h2>
              {isLocked ? (
                <p className="text-xs text-sand/70">
                  Withdrawals are frozen — unlocks in{' '}
                  <span className="font-mono text-cloud">
                    {lockCountdown !== undefined ? formatDuration(lockCountdown) : '…'}
                  </span>
                  {unlockDate && <span className="text-sand/50"> ({unlockDate})</span>}
                </p>
              ) : (
                <p className="text-xs text-sand/70">Normal withdrawal rules currently apply.</p>
              )}
            </div>
            <span
              className={`shrink-0 rounded-full border px-3 py-0.5 text-xs font-semibold ${
                isLocked ? 'border-lock/50 bg-lock/15 text-lock' : 'border-stone bg-midnight text-sand/80'
              }`}
            >
              {isLocked ? 'Active' : 'Inactive'}
            </span>
          </div>

          <div className="my-4 border-t border-stone" />

          {/* ---- duration picker ---- */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="text-sm font-semibold text-cloud">
                  {isLocked ? 'Extend lock duration' : 'Choose lock duration'}
                </h3>
                {lockSteps && (
                  <button
                    type="button"
                    onClick={() => setShowCustom((v) => !v)}
                    aria-expanded={showCustom}
                    className="text-xs text-sand/60 underline decoration-stone underline-offset-4 hover:text-cloud hover:decoration-sand"
                  >
                    {showCustom ? 'Hide custom' : 'Custom duration'}
                  </button>
                )}
              </div>
              <p className="text-xs text-sand/60">
                {isLocked
                  ? 'A new duration counts from now and must end after the current lock.'
                  : `Select a duration from ${rangeText}.`}
              </p>
            </div>

            {lockSteps ? (
              <>
                <div className="grid grid-cols-3 gap-2" role="group" aria-label="Lock duration">
                  {presets.map((p) => {
                    const active = durationSeconds === p
                    const disabled = tooShort(p)
                    return (
                      <button
                        key={p}
                        type="button"
                        onClick={() => pick(lockSteps.indexOf(p))}
                        aria-pressed={active}
                        disabled={disabled}
                        title={disabled ? 'Shorter than the current lock' : undefined}
                        className={`rounded-lg border px-3 py-2 text-sm transition-colors disabled:cursor-not-allowed disabled:opacity-35 ${
                          active
                            ? `border-recovery bg-recovery/15 font-semibold ${selectedText}`
                            : 'border-stone bg-midnight/80 text-cloud hover:border-sand/30'
                        }`}
                      >
                        {durationLabel(p)}
                      </button>
                    )
                  })}
                </div>
                {showCustom && (
                  <div className="space-y-1.5">
                    <RangeSlider
                      min={0}
                      max={lockSteps.length - 1}
                      step={1}
                      value={index}
                      onChange={pick}
                      tone="lock"
                      label="Custom lock duration"
                    />
                    <div className="flex justify-between text-[11px] text-sand/50">
                      <span>{durationLabel(lockSteps[0])}</span>
                      <span>{durationLabel(lockSteps[lockSteps.length - 1])}</span>
                    </div>
                  </div>
                )}
              </>
            ) : (
              <p className="text-sm text-sand/60">Loading duration limits…</p>
            )}

            {/* ---- selection summary / review ---- */}
            {reviewing ? (
              <div className="status-card tone-lock flex gap-3 px-4 py-3">
                <AlertIcon className="tone-text mt-0.5 h-5 w-5 shrink-0" />
                <div className="text-xs leading-relaxed">
                  <p className="text-sm font-semibold text-cloud">
                    {isLocked ? 'Extend' : 'Lock'} withdrawals for {selectedLabel}?
                  </p>
                  <p className="text-sand/80">
                    Pending withdrawals on every token are cancelled and refunded to your vault. The lock can't be
                    shortened or ended early once confirmed.
                  </p>
                </div>
              </div>
            ) : (
              <div className="flex gap-3 rounded-xl border border-recovery/70 bg-recovery/10 px-4 py-3">
                <LockIcon className={`mt-0.5 h-5 w-5 shrink-0 ${selectedText}`} />
                <div className="text-xs leading-relaxed">
                  <p className="text-sm font-semibold text-cloud">Selected duration: {selectedLabel}</p>
                  <p className="text-sand/70">
                    {durationSeconds !== undefined && tooShort(durationSeconds)
                      ? 'This ends before the current lock — pick a longer duration.'
                      : 'An active lock cannot be shortened.'}
                  </p>
                </div>
              </div>
            )}

            {reviewing ? (
              <div className="flex gap-2">
                <button type="button" onClick={() => setReviewing(false)} disabled={isBusy} className={btnSecondary}>
                  Back
                </button>
                <button type="submit" disabled={!canSubmit} className={`${btnDanger} flex-1`}>
                  {isLocked ? 'Extend' : 'Activate'} containment for {selectedLabel}
                </button>
              </div>
            ) : (
              <button type="submit" disabled={!canSubmit} className={`${btnDanger} w-full`}>
                Review containment {isLocked ? 'extension' : 'activation'}
              </button>
            )}

            {(status || hash || writeError) && (
              <div className="space-y-0.5">
                {status && (
                  <p
                    role="status"
                    className={`text-xs ${isReceiptError || writeError ? 'text-alert' : 'text-sand/80'}`}
                  >
                    {status}
                  </p>
                )}
                {hash && <p className="break-all font-mono text-[11px] text-sand/50">tx {hash}</p>}
                {writeError && <p className="break-words text-xs text-alert">{writeError.message.split('\n')[0]}</p>}
              </div>
            )}
          </form>
        </Panel>

        {/* ---- consequences ---- */}
        <Panel className="flex flex-col p-5 md:col-span-2">
          <h2 className="text-sm font-semibold text-cloud">What happens when you activate?</h2>
          <ul className="mt-4 space-y-4">
            <Consequence
              tone="recovery"
              icon={<LockIcon />}
              title="Withdrawals restricted"
              body="Normal withdrawals and pending execution are blocked."
            />
            <Consequence
              tone="warn"
              icon={<ClockIcon />}
              title="Pending requests cancelled"
              body="Queued funds return to your available vault balance."
            />
            <Consequence
              tone="guard"
              icon={<ShieldCheckIcon />}
              title="Lock cannot be shortened"
              body="You can extend the lock, but cannot end it early."
            />
          </ul>
          <p className="mt-auto border-t border-stone pt-4 text-xs text-sand/60">
            Review the consequences before confirming the on-chain transaction.
          </p>
        </Panel>
      </section>
    </div>
  )
}

function Consequence({
  tone,
  icon,
  title,
  body,
}: {
  tone: 'recovery' | 'warn' | 'guard'
  icon: ReactNode
  title: string
  body: string
}) {
  return (
    <li className="flex gap-3">
      <span
        className={`icon-tile tone-${tone} h-9 w-9 bg-[color-mix(in_srgb,var(--tone)_18%,var(--color-midnight))] [&>svg]:h-[18px] [&>svg]:w-[18px] ${
          tone === 'recovery' ? selectedText : ''
        }`}
      >
        {icon}
      </span>
      <div>
        <p className="text-sm font-semibold text-cloud">{title}</p>
        <p className="text-xs leading-relaxed text-sand/60">{body}</p>
      </div>
    </li>
  )
}
