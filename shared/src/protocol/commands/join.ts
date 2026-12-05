import { z } from 'zod'
import { participantIdentitySchema } from '../../participant.ts'

export const joinCommand = z.object({
  type: z.literal('join'),
  boardId: z.string(),
  /** The identity from an earlier join. A join without one, or with a wrong secret, creates a new participant. */
  identity: participantIdentitySchema.optional(),
  /** The token from the facilitator link. A join with the right token makes the participant a facilitator. A wrong token is ignored. */
  facilitatorToken: z.string().optional(),
})
