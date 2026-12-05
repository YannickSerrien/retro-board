import { z } from 'zod'

/** Facilitator only. Deletes a column that has no cards. */
export const deleteColumnCommand = z.object({
  type: z.literal('deleteColumn'),
  columnId: z.string(),
})
