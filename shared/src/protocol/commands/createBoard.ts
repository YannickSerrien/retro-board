import { z } from 'zod'
import { limits } from '../../limits.ts'

export const createBoardCommand = z.object({
  type: z.literal('createBoard'),
  templateId: z.string(),
  /** The board title. A board created without one gets the title of its template. */
  title: z.string().trim().min(1).max(limits.boardTitle).optional(),
  /** False shows the author's display name on every card. A board created without it gets the anonymous default of its template. It cannot change later. */
  anonymous: z.boolean().optional(),
})
