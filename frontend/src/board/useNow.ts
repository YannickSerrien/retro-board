import { useEffect, useState } from 'react'

/** Returns the client time in epoch milliseconds, current at mount and refreshed every interval. */
export function useNow(intervalMs: number): number {
  const [now, setNow] = useState(Date.now)

  useEffect(() => {
    const interval = setInterval(() => setNow(Date.now()), intervalMs)
    return () => clearInterval(interval)
  }, [intervalMs])

  return now
}
