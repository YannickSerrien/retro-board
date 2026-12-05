import { z } from 'zod'

/** Facilitator only. Makes cards, columns, the board title and action points read-only for everyone, including the facilitator. */
export const lockBoardCommand = z.object({
  type: z.literal('lockBoard'),
})
