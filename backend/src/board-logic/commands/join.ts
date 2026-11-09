import { accept, type BoardCommandHandler } from '../commandResult.ts'

export const join: BoardCommandHandler<'join'> = (board) => accept(board, [])
