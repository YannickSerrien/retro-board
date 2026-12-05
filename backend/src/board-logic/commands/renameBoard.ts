import { accept, type BoardCommandHandler } from '../commandResult.ts'
import { facilitatorOnly } from '../facilitator.ts'

/** Replaces the board title. A title equal to the current one changes nothing. */
export const renameBoard: BoardCommandHandler<'renameBoard'> = facilitatorOnly(
  (board, { title }) =>
    board.title === title
      ? accept(board, [])
      : accept({ ...board, title }, [{ type: 'boardRenamed', title }]),
)
