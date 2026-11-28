import type { TokenSlug } from './lib/tokens'

// Brand colors, used for the ambient glow behind the glass "Add token" card.
export const TOKEN_COLORS: Record<TokenSlug, string> = {
  weth: '#627EEA',
  usdc: '#2775CA',
  wbtc: '#F7931A',
}

// Inline brand marks for the allowlisted tokens — no network fetch, so they
// render instantly and can't break if a CDN/token-list goes away.
type Props = { slug: TokenSlug; className?: string }

export function TokenLogo({ slug, className = 'h-10 w-10' }: Props) {
  switch (slug) {
    case 'weth':
      return (
        <svg viewBox="0 0 32 32" className={className} role="img" aria-label="Ethereum">
          <circle cx="16" cy="16" r="16" fill="#627EEA" />
          <g fill="#fff">
            <path fillOpacity=".6" d="M16.5 4v8.87l7.5 3.35z" />
            <path d="M16.5 4 9 16.22l7.5-3.35z" />
            <path fillOpacity=".6" d="M16.5 21.97v6.03L24 17.62z" />
            <path d="M16.5 28v-6.03L9 17.62z" />
            <path fillOpacity=".2" d="m16.5 20.57 7.5-4.35-7.5-3.35z" />
            <path fillOpacity=".6" d="m9 16.22 7.5 4.35v-7.7z" />
          </g>
        </svg>
      )
    case 'usdc':
      return (
        <svg viewBox="0 0 32 32" className={className} role="img" aria-label="USD Coin">
          <circle cx="16" cy="16" r="16" fill="#2775CA" />
          <path
            fill="#fff"
            d="M20.02 18.12c0-2.13-1.28-2.86-3.84-3.17-1.83-.24-2.2-.73-2.2-1.58s.61-1.4 1.83-1.4c1.1 0 1.71.37 2.01 1.28.06.18.25.3.43.3h.98c.24 0 .43-.18.43-.42v-.06a3.05 3.05 0 0 0-2.75-2.5V9.11c0-.25-.18-.43-.49-.49h-.91c-.25 0-.43.18-.5.49v1.4c-1.83.25-2.99 1.47-2.99 3 0 2 1.22 2.79 3.78 3.1 1.71.3 2.26.67 2.26 1.64 0 .98-.85 1.65-2.01 1.65-1.6 0-2.14-.67-2.32-1.59-.06-.24-.25-.36-.43-.36h-1.04a.42.42 0 0 0-.43.42v.06c.25 1.53 1.22 2.62 3.23 2.93v1.46c0 .25.19.43.5.49h.91c.25 0 .43-.18.49-.49v-1.46c1.83-.3 3.05-1.59 3.05-3.24Z"
          />
          <path
            fill="#fff"
            d="M12.88 24.53a7.99 7.99 0 0 1-4.76-10.3 7.95 7.95 0 0 1 4.76-4.76c.24-.12.36-.3.36-.61v-.85c0-.25-.12-.43-.36-.49-.06 0-.19 0-.25.06a9.57 9.57 0 0 0 0 18.25c.25.12.49 0 .55-.24.06-.06.06-.12.06-.25v-.85c0-.18-.18-.42-.36-.54Zm6.46-19c-.25-.13-.5 0-.55.24-.06.06-.06.12-.06.24v.86c0 .24.18.48.36.6a7.99 7.99 0 0 1 4.76 10.3 7.95 7.95 0 0 1-4.76 4.76c-.24.12-.36.3-.36.61v.85c0 .25.12.43.36.49.06 0 .19 0 .25-.06a9.57 9.57 0 0 0 0-18.25Z"
          />
        </svg>
      )
    case 'wbtc':
      return (
        <svg viewBox="0 0 32 32" className={className} role="img" aria-label="Bitcoin">
          <circle cx="16" cy="16" r="16" fill="#F7931A" />
          <path
            fill="#fff"
            d="M23.19 14.02c.31-2.1-1.29-3.24-3.48-3.99l.71-2.85-1.73-.43-.69 2.77c-.46-.11-.93-.22-1.4-.33l.7-2.79-1.74-.43-.71 2.85c-.38-.09-.75-.17-1.11-.26v-.01l-2.4-.6-.46 1.85s1.29.3 1.26.31c.7.18.83.64.81 1.01l-.81 3.24c.05.01.11.03.18.06l-.18-.05-1.14 4.54c-.09.21-.3.53-.79.41.02.03-1.26-.31-1.26-.31l-.86 1.99 2.26.56c.42.11.83.22 1.24.32l-.72 2.88 1.73.43.71-2.85c.48.13.94.25 1.39.36l-.71 2.84 1.74.43.72-2.87c2.96.56 5.18.33 6.12-2.34.75-2.15-.04-3.39-1.59-4.2 1.13-.26 1.98-1 2.21-2.54Zm-3.96 5.56c-.53 2.15-4.15.99-5.33.7l.95-3.81c1.18.29 4.95.87 4.38 3.11Zm.54-5.59c-.49 1.95-3.5.96-4.48.72l.86-3.46c.98.24 4.12.7 3.62 2.74Z"
          />
        </svg>
      )
  }
}
