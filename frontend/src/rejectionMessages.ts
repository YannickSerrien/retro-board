import { limits, type RejectionReason } from '@retro-board/shared'

/** The text shown to a participant when the server rejects their command. */
export const rejectionMessages: Record<RejectionReason, string> = {
  invalidCommand: 'The server did not understand the request.',
  unknownTemplate: 'This template does not exist.',
  unknownBoard: 'This board does not exist.',
  notJoined: 'You are not on this board yet.',
  unknownColumn: 'This column does not exist.',
  unknownCard: 'This card no longer exists.',
  unknownActionPoint: 'This action point no longer exists.',
  columnNotEmpty: 'This column still has cards, so it cannot be deleted.',
  notFacilitator: 'Only a facilitator can do this.',
  notAuthor: 'Only the author of a card can change it.',
  boardLocked: 'The board is locked. The facilitator can unlock it.',
  nameTaken: 'This name is already used on this board.',
  limitReached: 'This board has reached one of its size limits.',
  textTooLong: `A card can hold at most ${limits.cardText} characters.`,
  busy: 'The board is busy. Try again.',
}
