import { z } from 'zod'
import { limits } from '../../limits.ts'

/** Author only. Replaces the text of a card. A locked board rejects it. */
export const editCardCommand = z.object({
  type: z.literal('editCard'),
  cardId: z.string(),
  text: z.string().trim().min(1).max(limits.cardText),
})
