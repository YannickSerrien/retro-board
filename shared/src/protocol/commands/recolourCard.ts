import { z } from 'zod'
import { cardColours } from '../../cardColours.ts'

/** Author only. Gives a card one of the palette colours. A locked board rejects it. */
export const recolourCardCommand = z.object({
  type: z.literal('recolourCard'),
  cardId: z.string(),
  colour: z.enum(cardColours),
})
