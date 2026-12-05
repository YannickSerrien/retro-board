import { z } from 'zod'

/** Author or facilitator. Removes a card. A locked board rejects it. */
export const deleteCardCommand = z.object({
  type: z.literal('deleteCard'),
  cardId: z.string(),
})
