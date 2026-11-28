import type { CSSProperties } from 'react'
import { ConnectButton } from '@rainbow-me/rainbowkit'

// Watcher's own accent pair for the glass glow: teal (guard) into recovery blue.
const WATCHER_GLOW = '#14b8a6'

// Disconnected dashboard state: same glass identity as the "Add token" card
// in TokenTab, with the Watcher mark in place of a token logo. The button
// opens RainbowKit's wallet modal via its custom-render API.
export function ConnectWalletCard() {
  return (
    <div className="flex min-h-[50vh] items-center justify-center">
      <div
        className="glass-stage w-full max-w-xl rounded-2xl border border-white/10 bg-slate/60 px-6 py-14 text-center"
        style={{ '--glow': WATCHER_GLOW } as CSSProperties}
      >
        <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-white/15 bg-white/5 shadow-[0_8px_24px_rgba(0,0,0,0.45)]">
          <img src="/logo-cloud.png" alt="" className="h-7 w-auto" />
        </span>
        <h1 className="mt-5 text-2xl font-semibold tracking-tight text-cloud">Connect a wallet to continue</h1>
        <p className="mx-auto mt-2 max-w-sm text-sm text-sand/70">
          Watcher reads your vault directly from the Sepolia contract. Nothing to sign until you act.
        </p>
        <ConnectButton.Custom>
          {({ openConnectModal, mounted }) => (
            <button
              type="button"
              onClick={openConnectModal}
              disabled={!mounted}
              className="glass-btn mt-8"
              style={{ padding: "0.85rem 2rem" }}
            >
              <span>Connect Wallet</span>
            </button>
          )}
        </ConnectButton.Custom>
      </div>
    </div>
  )
}

// Header slot, used on every page (dashboard, landing, How it works).
// Fully custom render instead of RainbowKit's default chip, so it matches
// the app's glass styling. No wallet balance: Watcher only protects what's
// deposited in the vault, so the wallet's own balance is beside the point.
export function HeaderConnectButton() {
  return (
    <ConnectButton.Custom>
      {({ account, chain, mounted, openConnectModal, openAccountModal, openChainModal }) => {
        if (!mounted || !account || !chain) {
          return (
            <button type="button" onClick={openConnectModal} disabled={!mounted} className="glass-btn glass-btn-sm">
              Connect Wallet
            </button>
          )
        }

        if (chain.unsupported) {
          return (
            <button
              type="button"
              onClick={openChainModal}
              className="inline-flex items-center gap-2 rounded-full border border-lock/50 bg-lock/15 px-4 py-2 text-sm font-semibold text-cloud transition-colors hover:bg-lock/25"
            >
              <span className="h-2 w-2 rounded-full bg-lock" aria-hidden="true" />
              Switch to Sepolia
            </button>
          )
        }

        return (
          <button
            type="button"
            onClick={openAccountModal}
            className="group inline-flex items-center gap-2.5 rounded-full border border-cloud/15 bg-cloud/[0.06] py-1.5 pl-1.5 pr-3.5 text-sm font-semibold text-cloud shadow-[inset_0_1px_0_rgb(255_255_255/0.08)] backdrop-blur transition-colors hover:border-cloud/30 hover:bg-cloud/10"
            aria-label={`Wallet ${account.displayName}, open account options`}
          >
            {account.ensAvatar ? (
              <img src={account.ensAvatar} alt="" className="h-7 w-7 rounded-full" />
            ) : (
              <span
                className="h-7 w-7 rounded-full"
                style={{ background: avatarGradient(account.address) }}
                aria-hidden="true"
              />
            )}
            <span className="font-mono text-[13px] tracking-tight">{account.displayName}</span>
            <span className="h-1.5 w-1.5 rounded-full bg-teal-light" aria-hidden="true" title="Connected" />
          </button>
        )
      }}
    </ConnectButton.Custom>
  )
}

// Deterministic two-tone avatar from the address, so each wallet gets its
// own recognisable colour without an extra identicon dependency.
function avatarGradient(address: string): string {
  const h1 = parseInt(address.slice(2, 8), 16) % 360
  const h2 = (h1 + 40 + (parseInt(address.slice(8, 12), 16) % 80)) % 360
  return `linear-gradient(135deg, hsl(${h1} 70% 60%), hsl(${h2} 70% 45%))`
}
