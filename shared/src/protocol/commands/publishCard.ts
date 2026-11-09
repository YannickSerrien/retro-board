import { z } from 'zod'

export const publishCardCommand = z.object({
  type: z.literal('publishCard'),
  columnId: z.string(),
  text: z.string().min(1),
})
