import { z } from 'zod'
import { limits } from '../../limits.ts'

/** Facilitator only. Replaces the title and the description of a column. */
export const editColumnCommand = z.object({
  type: z.literal('editColumn'),
  columnId: z.string(),
  title: z.string().trim().min(1).max(limits.columnTitle),
  description: z.string().trim().max(limits.columnDescription),
})
