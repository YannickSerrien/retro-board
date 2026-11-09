import { z } from 'zod'

export const createBoardCommand = z.object({
  type: z.literal('createBoard'),
  templateId: z.string(),
})
