import { z } from 'zod'

/** Facilitator only. Sets the column order. The list must hold the ID of every column on the board exactly once. */
export const reorderColumnsCommand = z.object({
  type: z.literal('reorderColumns'),
  columnIds: z.array(z.string()),
})
