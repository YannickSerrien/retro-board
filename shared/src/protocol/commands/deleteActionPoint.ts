import { z } from 'zod'

/** Any participant may delete an action point. A locked board rejects it. */
export const deleteActionPointCommand = z.object({
  type: z.literal('deleteActionPoint'),
  actionPointId: z.string(),
})
