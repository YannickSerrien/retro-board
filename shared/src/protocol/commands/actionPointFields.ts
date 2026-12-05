import { z } from 'zod'
import { limits } from '../../limits.ts'

/**
 * The fields a client sends to add an action point, and to replace the fields of an existing one.
 * The owner is free text. The due date is a calendar date written as YYYY-MM-DD, without a time.
 * A field that is left out is empty.
 */
export const actionPointFields = {
  description: z.string().trim().min(1).max(limits.actionPointDescription),
  owner: z.string().trim().min(1).max(limits.actionPointOwner).optional(),
  dueDate: z.iso.date().optional(),
}
