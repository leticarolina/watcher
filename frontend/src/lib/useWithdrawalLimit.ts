import { useAccount, useReadContract } from 'wagmi'
import { watcherContract } from './contract'

// The connected user's large-withdrawal limit (getThresholdState). Every
// component that calls this shares one wagmi query (same key), so a refetch
// after a limit change updates the Security page section and the rule cards
// together.
export function useWithdrawalLimit() {
  const { address } = useAccount()
  const { data, refetch } = useReadContract({
    ...watcherContract,
    functionName: 'getThresholdState',
    args: address ? [address] : undefined,
    query: { enabled: Boolean(address) },
  })
  const state = data as readonly [bigint, bigint, bigint] | undefined

  return {
    /** Current limit, in percent of balance. */
    current: state ? Number(state[0]) : undefined,
    /** Queued (higher) limit, or undefined when nothing is pending. */
    pending: state && state[1] > 0n ? Number(state[1]) : undefined,
    /** Seconds until the pending change can be confirmed (0 once ready). */
    remaining: state && state[1] > 0n ? state[2] : undefined,
    refetch,
  }
}
