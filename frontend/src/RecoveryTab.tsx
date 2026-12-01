import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { useReadContract, useWaitForTransactionReceipt, useWriteContract } from 'wagmi'
import { zeroAddress } from 'viem'
import ContainmentLockBanner from './ContainmentLockBanner'
import { watcherContract } from './lib/contract'
import { formatDuration, maskAddress, useCountdownSeconds } from './lib/format'
import {
  AlertIcon,
  CheckIcon,
  ClockIcon,
  ChevronRightIcon,
  CopyIcon,
  PageHeading,
  Panel,
  SwapIcon,
  WalletIcon,
  btnPrimary,
  btnSecondary,
  inputClass,
} from './ui'

// Recovery page: the trusted recovery address (primary safe slot). A hero
// card shows the address and its actions, next to a "recovery path" panel,
// above a 3-step explainer of the timelocked change flow. States:
//   not set → set it directly (first set is immediate)
//   set     → request a change (queued behind SAFE_ADDRESS_CHANGE_DELAY)
//   pending → confirm once the delay ends, or cancel
export default function RecoveryTab({
  address,
  isLocked,
  remainingLockTime,
  onViewContainment,
}: {
  address: `0x${string}`
  isLocked: boolean | undefined
  remainingLockTime: bigint | undefined
  onViewContainment: () => void
}) {
  // Independent from Overview's own lockCountdown instance — this tab has no
  // other countdown to share it with, so a fresh one here is fine (matches
  // the same pattern ContainmentModeTab itself already uses).
  const lockCountdown = useCountdownSeconds(isLocked ? remainingLockTime : undefined)

  // The single `safeAddress(user)` getter is gone — the contract now has two
  // slots (0 = primary, 1 = backup). This tab still only manages the primary
  // slot, preserving the previous single-address behavior.
  // TODO(safe-slots): show/manage the backup slot (getSafeAddresses()[1]).
  const { data: safeAddressesData, refetch: refetchSafeAddress } = useReadContract({
    ...watcherContract,
    functionName: 'getSafeAddresses',
    args: [address],
  })
  const { data: pendingChangeData, refetch: refetchPendingChange } = useReadContract({
    ...watcherContract,
    functionName: 'getPendingSafeChange',
    args: [address],
  })
  const { data: delayData } = useReadContract({ ...watcherContract, functionName: 'SAFE_ADDRESS_CHANGE_DELAY' })
  const delayText = delayData !== undefined ? formatDuration(Number(delayData as bigint)) : '24h'

  const currentSafe = (safeAddressesData as readonly [`0x${string}`, `0x${string}`] | undefined)?.[0]
  // getPendingSafeChange now returns (newSafe, slot, remainingTime).
  // TODO(safe-slots): surface which slot (pending?.[1]) the change targets.
  const pending = pendingChangeData as readonly [`0x${string}`, number, bigint] | undefined
  const pendingSafe = pending?.[0]
  const pendingRemaining = pending?.[2]

  const hasPendingChange = pendingSafe !== undefined && pendingSafe !== zeroAddress
  const hasSafeSet = currentSafe !== undefined && currentSafe !== zeroAddress

  const countdown = useCountdownSeconds(hasPendingChange ? pendingRemaining : undefined)
  const isReady = countdown !== undefined && countdown <= 0

  const [inputAddress, setInputAddress] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [showFull, setShowFull] = useState(false)

  const { writeContract, data: hash, isPending: isWaitingForWallet, error: writeError } = useWriteContract()

  const {
    isLoading: isConfirming,
    isSuccess: isConfirmed,
    isError: isReceiptError,
  } = useWaitForTransactionReceipt({ hash })

  useEffect(() => {
    if (isConfirmed) {
      refetchSafeAddress()
      refetchPendingChange()
      setInputAddress('')
      setShowForm(false)
    }
  }, [isConfirmed, refetchSafeAddress, refetchPendingChange])

  let status = ''
  if (isWaitingForWallet) status = 'Confirm in your wallet…'
  else if (isConfirming) status = 'Waiting for confirmation…'
  else if (isConfirmed) status = 'Confirmed.'
  else if (isReceiptError || writeError) status = 'Transaction failed.'

  const isValidAddress = /^0x[a-fA-F0-9]{40}$/.test(inputAddress)
  const isBusy = isWaitingForWallet || isConfirming

  const handleSet = (e: FormEvent) => {
    e.preventDefault()
    writeContract({ ...watcherContract, functionName: 'setSafeAddress', args: [inputAddress] })
  }

  const handleRequestChange = (e: FormEvent) => {
    e.preventDefault()
    // Signature is now requestSafeAddressChange(uint8 slot, address newSafe).
    // Slot 0 (primary) keeps the old "replace my recovery address" behavior.
    // TODO(safe-slots): let the user pick slot 0 or 1.
    writeContract({ ...watcherContract, functionName: 'requestSafeAddressChange', args: [0, inputAddress] })
  }

  const handleConfirm = () => {
    writeContract({ ...watcherContract, functionName: 'confirmSafeAddressChange', args: [] })
  }

  const handleCancel = () => {
    writeContract({ ...watcherContract, functionName: 'cancelSafeAddressChange', args: [] })
  }

  const statusBlock = (status || hash || writeError) && (
    <div className="space-y-0.5">
      {status && (
        <p role="status" className={`text-xs ${isReceiptError || writeError ? 'text-alert' : 'text-sand/80'}`}>
          {status}
        </p>
      )}
      {hash && <p className="break-all font-mono text-[11px] text-sand/50">tx {hash}</p>}
      {writeError && <p className="break-words text-xs text-alert">{writeError.message.split('\n')[0]}</p>}
    </div>
  )

  const addressForm = (onSubmit: (e: FormEvent) => void, submitLabel: string, onCancel?: () => void) => (
    <form onSubmit={onSubmit} className="flex flex-wrap gap-2">
      <input
        type="text"
        value={inputAddress}
        onChange={(e) => setInputAddress(e.target.value)}
        placeholder="0x…"
        aria-label="Recovery address"
        spellCheck={false}
        autoFocus={Boolean(onCancel)}
        className={`${inputClass} min-w-0 font-mono`}
      />
      <button type="submit" disabled={!isValidAddress || isBusy} className={btnPrimary}>
        {submitLabel}
      </button>
      {onCancel && (
        <button type="button" onClick={onCancel} className={btnSecondary}>
          Cancel
        </button>
      )}
    </form>
  )

  /* ------------------------------ hero card ----------------------------- */
  let hero: ReactNode
  if (hasPendingChange) {
    hero = (
      <HeroCard tone="warn" icon={<ClockIcon />} title="Change pending">
        <AddressBox address={pendingSafe} showFull={showFull} label="New address" />
        <p className="text-xs text-sand/70">
          {isReady ? (
            <>The waiting period is over. Confirm to make this your recovery address.</>
          ) : (
            <>
              Confirmable in{' '}
              <span className="font-mono text-cloud">{countdown !== undefined ? formatDuration(countdown) : '…'}</span>.
              Until then{' '}
              <span className="font-mono text-cloud" title={currentSafe}>
                {maskAddress(currentSafe)}
              </span>{' '}
              stays active.
            </>
          )}
        </p>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={handleConfirm} disabled={!isReady || isBusy} className={btnPrimary}>
            Confirm change
          </button>
          <button type="button" onClick={handleCancel} disabled={isBusy} className={btnSecondary}>
            Cancel change
          </button>
          <button type="button" onClick={() => setShowFull((v) => !v)} className={btnSecondary}>
            {showFull ? 'Hide full address' : 'View full address'}
          </button>
        </div>
        {statusBlock}
      </HeroCard>
    )
  } else if (hasSafeSet) {
    hero = (
      <HeroCard tone="recovery" icon={<SwapIcon />} title="Address configured">
        {showForm ? (
          <>
            {addressForm(handleRequestChange, 'Request change', () => {
              setShowForm(false)
              setInputAddress('')
            })}
            <p className="text-xs text-sand/70">
              The new address takes effect {delayText} after the request. The current one stays active until then.
            </p>
          </>
        ) : (
          <>
            <AddressBox address={currentSafe} showFull={showFull} />
            <p className="text-xs text-sand/70">Use a separate wallet you control and have backed up.</p>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => setShowFull((v) => !v)} className={btnSecondary}>
                {showFull ? 'Hide full address' : 'View full address'}
              </button>
              <button type="button" onClick={() => setShowForm(true)} className={btnSecondary}>
                Change address
              </button>
            </div>
          </>
        )}
        {statusBlock}
      </HeroCard>
    )
  } else {
    hero = (
      <HeroCard tone="warn" icon={<AlertIcon />} title="Not set">
        <p className="text-xs text-sand/70">
          Add a separate wallet you control and have backed up, so your funds have somewhere safe to go.
        </p>
        {addressForm(handleSet, 'Set recovery address')}
        {statusBlock}
      </HeroCard>
    )
  }

  // Which explainer step is "now": waiting → 2, ready to confirm → 3.
  const activeStep = hasPendingChange ? (isReady ? 3 : 2) : showForm ? 1 : 0

  return (
    <div className="space-y-6">
      <PageHeading title="Recovery" subtitle="Manage the trusted destination for assets held in Watcher." />

      {isLocked && <ContainmentLockBanner lockCountdown={lockCountdown} onViewContainment={onViewContainment} />}

      <section className="grid gap-4 md:grid-cols-5">
        <div className="md:col-span-3">{hero}</div>
        <Panel className="flex flex-col p-5 md:col-span-2">
          <h2 className="text-sm font-semibold text-cloud">Your recovery path</h2>
          <ol className="mt-4">
            <PathStep icon={<WalletIcon />} title="Watcher vault" subtitle="Assets held on-chain" connector />
            <PathStep
              icon={<SwapIcon />}
              title="Trusted wallet"
              subtitle={hasSafeSet ? 'Pre-registered destination' : 'Not set yet'}
              accent={hasSafeSet}
            />
          </ol>
          <p className="mt-auto pt-4 text-xs text-sand/60">Recovery availability depends on vault state.</p>
        </Panel>
      </section>

      <Panel className="p-5">
        <div className="flex items-start gap-3">
          <span className="icon-tile tone-warn h-9 w-9 [&>svg]:h-[18px] [&>svg]:w-[18px]">
            <ClockIcon />
          </span>
          <div>
            <h2 className="text-sm font-semibold text-cloud">Changing your recovery address</h2>
            <p className="text-xs text-sand/60">
              The current address remains active until a requested change is eligible and confirmed.
            </p>
          </div>
        </div>
        <ol className="mt-5 grid gap-4 sm:grid-cols-[1fr_auto_1fr_auto_1fr] sm:items-center">
          <ChangeStep n={1} title="Request change" body="Enter and verify the new address." state={stepState(1, activeStep)} />
          <StepArrow />
          <ChangeStep n={2} title="Waiting period" body="Cancel the request if it looks wrong." state={stepState(2, activeStep)} />
          <StepArrow />
          <ChangeStep n={3} title="Confirm change" body="Submit an on-chain confirmation." state={stepState(3, activeStep)} />
        </ol>
      </Panel>
    </div>
  )
}

type StepState = 'done' | 'active' | 'idle'
function stepState(n: number, active: number): StepState {
  if (active === 0) return 'idle'
  return n < active ? 'done' : n === active ? 'active' : 'idle'
}

function HeroCard({
  tone,
  icon,
  title,
  children,
}: {
  tone: 'recovery' | 'warn'
  icon: ReactNode
  title: string
  children: ReactNode
}) {
  return (
    <div className={`status-hero tone-${tone} flex h-full flex-col gap-4 p-6`}>
      <div className="flex items-center gap-3">
        <span className="icon-tile h-10 w-10 [&>svg]:h-5 [&>svg]:w-5">{icon}</span>
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-sand/70">Trusted recovery address</p>
          <h2 className="tone-ink text-lg font-semibold leading-tight">{title}</h2>
        </div>
      </div>
      {children}
    </div>
  )
}

// Address in an inset Midnight field with a copy button. Masked by default;
// showFull reveals the whole checksummed address.
function AddressBox({ address, showFull, label }: { address: `0x${string}` | undefined; showFull: boolean; label?: string }) {
  const [copied, setCopied] = useState(false)
  useEffect(() => {
    if (!copied) return
    const t = setTimeout(() => setCopied(false), 1500)
    return () => clearTimeout(t)
  }, [copied])

  const copy = async () => {
    if (!address) return
    try {
      await navigator.clipboard.writeText(address)
      setCopied(true)
    } catch {
      /* clipboard blocked — nothing to do */
    }
  }

  return (
    <div className="flex items-center gap-3 rounded-xl border border-stone bg-midnight/80 px-4 py-3">
      <div className="min-w-0 flex-1">
        {label && <p className="text-[11px] text-sand/50">{label}</p>}
        <p className={`font-mono text-cloud ${showFull ? 'break-all text-sm' : 'text-base'}`} title={address}>
          {address ? (showFull ? address : maskAddress(address)) : '…'}
        </p>
      </div>
      <button
        type="button"
        onClick={copy}
        disabled={!address}
        aria-label={copied ? 'Copied' : 'Copy address'}
        title={copied ? 'Copied' : 'Copy address'}
        className="shrink-0 rounded-md p-1.5 text-sand/60 transition-colors hover:bg-stone/50 hover:text-cloud disabled:opacity-40"
      >
        {copied ? <CheckIcon className="h-4 w-4 text-teal-light" /> : <CopyIcon className="h-4 w-4" />}
      </button>
    </div>
  )
}

function PathStep({
  icon,
  title,
  subtitle,
  connector,
  accent = true,
}: {
  icon: ReactNode
  title: string
  subtitle: string
  connector?: boolean
  accent?: boolean
}) {
  return (
    <li className={`relative flex gap-3 ${connector ? 'pb-5' : ''}`}>
      {connector && (
        <span aria-hidden="true" className="absolute top-10 bottom-0 left-[19px] w-0.5 rounded-full bg-recovery/70" />
      )}
      <span
        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl [&>svg]:h-[18px] [&>svg]:w-[18px] ${
          connector ? 'bg-midnight text-cloud' : accent ? 'icon-tile tone-recovery' : 'bg-stone/60 text-sand/60'
        }`}
      >
        {icon}
      </span>
      <div className="pt-0.5">
        <p className="text-sm font-semibold text-cloud">{title}</p>
        <p className="text-xs text-sand/60">{subtitle}</p>
      </div>
    </li>
  )
}

// Chevron between steps; desktop only (steps stack on mobile).
function StepArrow() {
  return (
    <li aria-hidden="true" className="hidden text-sand/40 sm:block">
      <ChevronRightIcon className="h-4 w-4" />
    </li>
  )
}

function ChangeStep({ n, title, body, state }: { n: number; title: string; body: string; state: StepState }) {
  return (
    <li className="flex gap-3" aria-current={state === 'active' ? 'step' : undefined}>
      <span
        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-[11px] font-semibold tabular-nums ${
          state === 'active'
            ? 'border-warn bg-warn/20 text-warn'
            : state === 'done'
              ? 'border-guard bg-guard/25 text-teal-light'
              : 'border-stone text-sand/70'
        }`}
      >
        {state === 'done' ? <CheckIcon className="h-3 w-3" /> : n}
      </span>
      <div>
        <p className="text-sm font-semibold text-cloud">{title}</p>
        <p className="text-xs text-sand/60">{body}</p>
      </div>
    </li>
  )
}
