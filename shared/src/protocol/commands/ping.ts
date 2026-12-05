import { z } from 'zod'

/** Keeps an idle connection open. The server does not reply. */
export const pingCommand = z.object({
  type: z.literal('ping'),
})
