import { z } from 'zod'

/** Facilitator only. Stops the countdown, also after it reached zero. */
export const resetTimerCommand = z.object({
  type: z.literal('resetTimer'),
})
