import { z } from 'zod'

/** Facilitator only. Lets everyone change the board again. */
export const unlockBoardCommand = z.object({
  type: z.literal('unlockBoard'),
})
