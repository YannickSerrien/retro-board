import { z } from 'zod'
import { limits } from '../../limits.ts'

/** Facilitator only. Sets the duration that the next start uses. A countdown that already runs keeps its end time. */
export const setTimerDurationCommand = z.object({
  type: z.literal('setTimerDuration'),
  durationMs: z
    .number()
    .int()
    .min(limits.timerDurationMinMs)
    .max(limits.timerDurationMaxMs),
})
