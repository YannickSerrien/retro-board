import { z } from 'zod'
import { actionPointFields } from './actionPointFields.ts'

/** Any participant may edit an action point. It replaces both fields, so an owner that is left out is cleared. A locked board rejects it. */
export const editActionPointCommand = z.object({
  type: z.literal('editActionPoint'),
  actionPointId: z.string(),
  ...actionPointFields,
})
