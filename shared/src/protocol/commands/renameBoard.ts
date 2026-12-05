import { z } from 'zod'
import { limits } from '../../limits.ts'

/** Facilitator only. Replaces the board title. */
export const renameBoardCommand = z.object({
  type: z.literal('renameBoard'),
  title: z.string().trim().min(1).max(limits.boardTitle),
})
