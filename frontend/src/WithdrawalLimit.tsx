import { useEffect, useState, type ReactNode } from 'react'
import { useReadContract, useWaitForTransactionReceipt, useWriteContract } from 'wagmi'
import { watcherContract } from './lib/contract'
import { formatDuration, useCountdownSeconds } from './lib/format'
import { useWithdrawalLimit } from './lib/useWithdrawalLimit'
import { ClockIcon, InfoIcon, Panel, RangeSlider, ShieldCheckIcon, btnPrimary, btnSecondary } from './ui'

// One write's wallet → pending → confirmed/failed lifecycle. Calls
// onConfirmed once the receipt lands so the limit is re-read.
function useLimitTx(onConfirmed: () => void) {
  const { writeContract, data: hash, isPending, error, reset } = useWriteContract()
  const { isLoading: isConfirming, isSuccess, isError } = useWaitForTransactionReceipt({ hash })

  useEffect(() => {
    if (isSuccess) {
      onConfirmed()
      reset()
    }
  }, [isSuccess, onConfirmed, reset])

  let status: string | null = null
  if (isPending) status = 'Confirm in your wallet…'
  else if (isConfirming) status = 'Waiting for confirmation…'
  else if (isError || error) status = error?.message.split('\n')[0] ?? 'Transaction failed.'

  return { writeContract, busy: isPending || isConfirming, status, failed: Boolean(isError || error) }
}

const STEP = 5

// Security page: the user's large-withdrawal threshold — a hero card that
// makes the active threshold prominent, next to a panel to adjust it.
// Lowering is stricter and the contract applies it right away; raising is
// queued behind THRESHOLD_CHANGE_DELAY, and the card switches to "Threshold
// change pending" with Confirm / Cancel.
export default function WithdrawalLimit({
  isLocked,
  lockCountdown,
}: {
  isLocked: boolean | undefined
  lockCountdown: number | undefined
}) {
  const { current, pending, remaining, refetch } = useWithdrawalLimit()
  const { data: minData } = useReadContract({ ...watcherContract, functionName: 'MIN_LARGE_WITHDRAW_PERCENT' })
  const { data: maxData } = useReadContract({ ...watcherContract, functionName: 'MAX_LARGE_WITHDRAW_PERCENT' })
  const { data: delayData } = useReadContract({ ...watcherContract, functionName: 'THRESHOLD_CHANGE_DELAY' })
  const min = minData !== undefined ? Number(minData as bigint) : 10
  const max = maxData !== undefined ? Number(maxData as bigint) : 100
  const delayText = delayData !== undefined ? formatDuration(Number(delayData as bigint)) : '24h'

  const countdown = useCountdownSeconds(remaining)
  const isReady = countdown !== undefined && countdown <= 0

  // The slider's draft is tied to the limit it was moved from, so it falls
  // back to the live value whenever the limit itself changes (first load, or
  // after a change confirms) without an effect.
  const [draft, setDraft] = useState<{ from: number | undefined; value: number } | null>(null)
  const percent = draft && draft.from === current ? draft.value : current

  const request = useLimitTx(refetch)
  const cancel = useLimitTx(refetch)
  const confirm = useLimitTx(refetch)

  const lockText = `Your vault is in Containment Mode for another ${
    lockCountdown !== undefined ? formatDuration(lockCountdown) : '…'
  }.`

  const hasPending = pending !== undefined

  /* ---------------------------- status card --------------------------- */
  const statusCard = (
    <div className={`status-hero tone-${hasPending ? 'warn' : 'guard'} flex h-full flex-col p-6`}>
      <span className="icon-tile h-10 w-10 [&>svg]:h-5 [&>svg]:w-5">
        {hasPending ? <ClockIcon /> : <ShieldCheckIcon />}
      </span>
      <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-sand/70">
        {hasPending ? 'Threshold change pending' : 'Active large-withdrawal threshold'}
      </p>
      <p className="tone-ink mt-2 text-5xl leading-none font-bold tracking-tight tabular-nums">{current ?? '…'}%</p>
      <div className="mt-4 max-w-xs space-y-1 text-sm leading-relaxed text-sand/70">
        {hasPending ? (
          <p>
            {isReady ? (
              <>
                Ready to move to <span className="font-semibold text-cloud">{pending}%</span>. Until confirmed,
                withdrawals over {current ?? '…'}% of the balance stay queued.
              </>
            ) : (
              <>
                Moving to <span className="font-semibold text-cloud">{pending}%</span> in{' '}
                <span className="font-mono text-cloud">{countdown !== undefined ? formatDuration(countdown) : '…'}</span>.
                The current threshold applies until then.
              </>
            )}
          </p>
        ) : (
          <p>
            Withdrawals over {current ?? '…'}% of the balance are queued by this rule. Other rules can also trigger a
            delay.
          </p>
        )}
      </div>
    </div>
  )

  /* ---------------------------- action panel -------------------------- */
  let actionPanel: ReactNode
  if (hasPending) {
    actionPanel = (
      <Panel className="flex h-full flex-col gap-3 p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-sm font-semibold text-cloud">Confirm or cancel the change</h2>
          <span className="tone-warn tone-ink text-sm font-semibold tabular-nums">{pending}% pending</span>
        </div>
        <p className="-mt-2 text-xs text-sand/60">
          {isReady
            ? `Confirm to switch your threshold to ${pending}%, or cancel to keep it at ${current ?? '…'}%.`
            : `You can confirm once the ${delayText} wait is over. Cancel any time to keep it at ${current ?? '…'}%.`}
        </p>
        <Callout title={isReady ? 'The waiting period is over.' : `Raising the threshold requires a ${delayText} delay.`}>
          {isReady
            ? 'Nothing changes until you confirm.'
            : 'This gives you time to cancel if the change was not made by you.'}
        </Callout>
        {isLocked && isReady && <p className="text-xs text-lock">{lockText} You can confirm once it ends.</p>}
        <div className="mt-auto flex flex-wrap justify-end gap-2">
          <button
            type="button"
            onClick={() => cancel.writeContract({ ...watcherContract, functionName: 'cancelThresholdChange' })}
            disabled={cancel.busy}
            className={btnSecondary}
          >
            Cancel change
          </button>
          <button
            type="button"
            onClick={() => confirm.writeContract({ ...watcherContract, functionName: 'confirmThresholdChange' })}
            disabled={!isReady || confirm.busy || Boolean(isLocked)}
            className={btnPrimary}
          >
            Confirm {pending}% threshold
          </button>
        </div>
        <TxStatus tx={confirm} />
        <TxStatus tx={cancel} />
      </Panel>
    )
  } else {
    const value = percent
    const isLower = value !== undefined && current !== undefined && value < current
    const isHigher = value !== undefined && current !== undefined && value > current
    const isChanged = isLower || isHigher
    const saveDisabled = !isChanged || request.busy || (isHigher && Boolean(isLocked))

    actionPanel = (
      <Panel className="flex h-full flex-col gap-3 p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-sm font-semibold text-cloud">Adjust withdrawal threshold</h2>
          <span
            className={`text-sm font-semibold tabular-nums ${isChanged ? 'tone-guard tone-ink' : 'text-sand/60'}`}
            aria-live="polite"
          >
            {value ?? '…'}% {isChanged ? 'proposed' : 'current'}
          </span>
        </div>
        <p className="-mt-2 text-xs text-sand/60">Lower values flag smaller withdrawals.</p>
        {value !== undefined ? (
          <div className="space-y-2">
            <RangeSlider
              min={min}
              max={max}
              step={STEP}
              value={value}
              onChange={(v) => setDraft({ from: current, value: v })}
              label="Large-withdrawal threshold"
            />
            <div className="flex justify-between text-[11px] text-sand/50 tabular-nums">
              <span>{min}% · Stricter</span>
              <span>{max}% · Less restrictive</span>
            </div>
          </div>
        ) : (
          <p className="text-sm text-sand/60">Loading your threshold…</p>
        )}
        {isHigher ? (
          <Callout title={`Raising the threshold requires a ${delayText} delay.`}>
            No one can quietly loosen it — you can cancel during that time.
          </Callout>
        ) : (
          <Callout title="Lowering takes effect on confirmation.">
            Raising the threshold requires a {delayText} delay.
          </Callout>
        )}
        {isHigher && isLocked && (
          <p className="text-xs text-lock">{lockText} The threshold can't be raised until it ends.</p>
        )}
        <div className="mt-auto flex justify-end">
          <button
            type="button"
            onClick={() =>
              value !== undefined &&
              request.writeContract({ ...watcherContract, functionName: 'requestThresholdChange', args: [BigInt(value)] })
            }
            disabled={saveDisabled}
            className={`${btnPrimary} w-full sm:w-auto`}
          >
            {isHigher
              ? `Request ${value}% threshold`
              : isLower
                ? `Confirm ${value}% threshold`
                : 'Move the slider to adjust'}
          </button>
        </div>
        <TxStatus tx={request} />
      </Panel>
    )
  }

  return (
    <section className="grid gap-4 md:grid-cols-5" aria-label="Large-withdrawal threshold">
      <div className="md:col-span-2">{statusCard}</div>
      <div className="md:col-span-3">{actionPanel}</div>
    </section>
  )
}

// Inset note on Midnight — the "what happens next" for the current action.
function Callout({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex gap-2.5 rounded-lg border border-stone bg-midnight/80 px-3 py-2.5">
      <InfoIcon className="tone-guard tone-ink mt-px h-4 w-4 shrink-0" />
      <div className="text-xs leading-relaxed">
        <p className="font-medium text-cloud">{title}</p>
        <p className="text-sand/60">{children}</p>
      </div>
    </div>
  )
}

function TxStatus({ tx }: { tx: { status: string | null; failed: boolean } }) {
  if (!tx.status) return null
  return <p role="status" className={`break-words text-xs ${tx.failed ? 'text-alert' : 'text-sand/80'}`}>{tx.status}</p>
}
