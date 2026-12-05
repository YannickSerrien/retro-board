import { z } from 'zod'

/** The proof of who a participant is. The secret is shown only to its owner, in the reply that creates it. */
export const participantIdentitySchema = z.object({
  participantId: z.string(),
  participantSecret: z.string(),
})

export type ParticipantIdentity = z.infer<typeof participantIdentitySchema>

/** What every participant on a board may know about another participant. */
export interface Participant {
  id: string
  displayName: string
}
