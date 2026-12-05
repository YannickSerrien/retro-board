import { z } from 'zod'
import { limits } from '../../limits.ts'

/** Facilitator only. Adds a column after the last one, up to the column limit of a board. */
export const addColumnCommand = z.object({
  type: z.literal('addColumn'),
  title: z.string().trim().min(1).max(limits.columnTitle),
  description: z.string().trim().max(limits.columnDescription),
})
