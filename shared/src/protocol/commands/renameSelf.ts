import { z } from 'zod'
import { limits } from '../../limits.ts'

export const renameSelfCommand = z.object({
  type: z.literal('renameSelf'),
  displayName: z.string().trim().min(1).max(limits.displayName),
})
