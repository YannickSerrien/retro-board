import { z } from 'zod'

export const joinCommand = z.object({
  type: z.literal('join'),
  boardId: z.string(),
})
