import { z } from 'zod'
import { actionPointFields } from './actionPointFields.ts'

/** Any participant may add an action point. A locked board rejects it. */
export const addActionPointCommand = z.object({
  type: z.literal('addActionPoint'),
  ...actionPointFields,
})
