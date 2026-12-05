import { z } from 'zod'
import { limits } from '../../limits.ts'

/**
 * Publishes one or many cards to a column, in the order given. The server rejects the whole command when it breaks a limit.
 * The server checks the text length itself, so that it can answer with its own rejection reason.
 */
export const publishCardCommand = z.object({
  type: z.literal('publishCard'),
  columnId: z.string(),
  texts: z.array(z.string().trim().min(1)).min(1).max(limits.cardsPerBoard),
})
