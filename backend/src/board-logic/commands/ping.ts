import { accept, type BoardCommandHandler } from '../commandResult.ts'

/** Accepts the ping and changes nothing. */
export const ping: BoardCommandHandler<'ping'> = (board) => accept(board, [])
