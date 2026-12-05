import { z } from 'zod'

/** Facilitator only. Starts the countdown with the board's duration. Does nothing while a countdown exists, until it is reset. */
export const startTimerCommand = z.object({
  type: z.literal('startTimer'),
})
