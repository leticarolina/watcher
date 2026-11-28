import { useEffect, useState } from 'react'
import { useReadContract, useWaitForTransactionReceipt, useWriteContract } from 'wagmi'
import { watcherContract } from './lib/contract'
import { formatDuration, useCountdownSeconds } from './lib/format'
import { useWithdrawalLimit } from './lib/useWithdrawalLimit'
import { ClockIcon, Panel, RangeSlider, ShieldCheckIcon, StatusCard, btnPrimary, btnSecondary } from './ui'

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

// Security page: the user's large-withdrawal limit, laid out like the
// Recovery and Containment pages — a status card that makes the current
// limit prominent, next to a panel to adjust it. Lowering the limit is
// stricter and the contract applies it right away; raising it is queued
// behind THRESHOLD_CHANGE_DELAY, and the card switches to "Change pending"
// with Confirm / Cancel.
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
  const statusCard = hasPending ? (
    <StatusCard tone="warn" icon={<ClockIcon />} label="Withdrawal limit" title="Change pending" className="h-full">
      <p>
        Current limit: <span className="font-semibold text-cloud">{current ?? '…'}%</span>
      </p>
      <p>
        {isReady ? (
          <>
            Ready to move to <span className="font-semibold text-cloud">{pending}%</span>
          </>
        ) : (
          <>
            Moving to <span className="font-semibold text-cloud">{pending}%</span> in{' '}
            <span className="font-mono">{countdown !== undefined ? formatDuration(countdown) : '…'}</span>
          </>
        )}
      </p>
    </StatusCard>
  ) : (
    <StatusCard
      tone="guard"
      icon={<ShieldCheckIcon />}
      label="Withdrawal limit"
      title={<span className="text-3xl font-semibold tracking-tight">{current ?? '…'}%</span>}
      className="h-full"
    >
      <p>Withdrawals over {current ?? '…'}% of your balance are flagged and delayed.</p>
    </StatusCard>
  )

  /* ---------------------------- action panel -------------------------- */
  let actionPanel
  if (hasPending) {
    actionPanel = (
      <Panel className="flex h-full flex-col justify-center space-y-3 p-5">
        <h3 className="text-sm font-semibold text-cloud">Confirm or cancel the change</h3>
        <p className="text-xs leading-relaxed text-sand/60">
          {isReady
            ? `Confirm to switch your limit to ${pending}%, or cancel to keep it at ${current ?? '…'}%.`
            : `You can confirm once the ${delayText} wait is over. Cancel any time to keep your limit at ${current ?? '…'}%.`}
        </p>
        {isLocked && isReady && <p className="text-xs text-lock">{lockText} You can confirm once it ends.</p>}
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => confirm.writeContract({ ...watcherContract, functionName: 'confirmThresholdChange' })}
            disabled={!isReady || confirm.busy || Boolean(isLocked)}
            className={btnPrimary}
          >
            Confirm change
          </button>
          <button
            type="button"
            onClick={() => cancel.writeContract({ ...watcherContract, functionName: 'cancelThresholdChange' })}
            disabled={cancel.busy}
            className={btnSecondary}
          >
            Cancel change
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
    const saveDisabled = !(isLower || isHigher) || request.busy || (isHigher && Boolean(isLocked))

    actionPanel = (
      <Panel className="space-y-3 p-5">
        <div className="flex items-baseline justify-between">
          <h3 className="text-sm font-semibold text-cloud">Adjust limit</h3>
          <span className="text-sm font-semibold text-cloud">{value ?? '…'}%</span>
        </div>
        {value !== undefined ? (
          <>
            <RangeSlider
              min={min}
              max={max}
              step={STEP}
              value={value}
              onChange={(v) => setDraft({ from: current, value: v })}
              label="Withdrawal limit"
            />
            <div className="flex justify-between text-[11px] text-sand/50">
              <span>{min}% · stricter</span>
              <span>looser · {max}%</span>
            </div>
          </>
        ) : (
          <p className="text-sm text-sand/60">Loading your limit…</p>
        )}
        <p className="text-xs leading-relaxed text-sand/60">
          {isHigher
            ? `Raising the limit takes ${delayText} to take effect, so no one can quietly loosen it. You can cancel during that time.`
            : `Lowering the limit is stricter and takes effect right away. Raising it takes ${delayText}.`}
        </p>
        {isHigher && isLocked && <p className="text-xs text-lock">{lockText} The limit can't be raised until it ends.</p>}
        <button
          type="button"
          onClick={() =>
            value !== undefined &&
            request.writeContract({ ...watcherContract, functionName: 'requestThresholdChange', args: [BigInt(value)] })
          }
          disabled={saveDisabled}
          className={btnPrimary}
        >
          {isHigher ? `Request change to ${value}%` : isLower ? `Lower to ${value}%` : 'Adjust limit'}
        </button>
        <TxStatus tx={request} />
      </Panel>
    )
  }

  return (
    <section className="grid gap-4 md:grid-cols-5">
      <div className="md:col-span-2">{statusCard}</div>
      <div className="md:col-span-3">{actionPanel}</div>
    </section>
  )
}

function TxStatus({ tx }: { tx: { status: string | null; failed: boolean } }) {
  if (!tx.status) return null
  return <p className={`break-words text-xs ${tx.failed ? 'text-alert' : 'text-sand'}`}>{tx.status}</p>
}
