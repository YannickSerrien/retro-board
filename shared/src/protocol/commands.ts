import { z } from 'zod'
import type { OfType } from './ofType.ts'
import { addActionPointCommand } from './commands/addActionPoint.ts'
import { addColumnCommand } from './commands/addColumn.ts'
import { createBoardCommand } from './commands/createBoard.ts'
import { deleteActionPointCommand } from './commands/deleteActionPoint.ts'
import { deleteCardCommand } from './commands/deleteCard.ts'
import { deleteColumnCommand } from './commands/deleteColumn.ts'
import { editActionPointCommand } from './commands/editActionPoint.ts'
import { editCardCommand } from './commands/editCard.ts'
import { editColumnCommand } from './commands/editColumn.ts'
import { joinCommand } from './commands/join.ts'
import { lockBoardCommand } from './commands/lockBoard.ts'
import { pingCommand } from './commands/ping.ts'
import { publishCardCommand } from './commands/publishCard.ts'
import { recolourCardCommand } from './commands/recolourCard.ts'
import { renameBoardCommand } from './commands/renameBoard.ts'
import { renameSelfCommand } from './commands/renameSelf.ts'
import { reorderColumnsCommand } from './commands/reorderColumns.ts'
import { resetTimerCommand } from './commands/resetTimer.ts'
import { setTimerDurationCommand } from './commands/setTimerDuration.ts'
import { startTimerCommand } from './commands/startTimer.ts'
import { unlockBoardCommand } from './commands/unlockBoard.ts'

/** Validates any message a client sends. Register every new command schema here. */
export const commandSchema = z.discriminatedUnion('type', [
  createBoardCommand,
  joinCommand,
  publishCardCommand,
  editCardCommand,
  recolourCardCommand,
  deleteCardCommand,
  renameSelfCommand,
  lockBoardCommand,
  unlockBoardCommand,
  addActionPointCommand,
  editActionPointCommand,
  deleteActionPointCommand,
  pingCommand,
  addColumnCommand,
  editColumnCommand,
  reorderColumnsCommand,
  deleteColumnCommand,
  renameBoardCommand,
  setTimerDurationCommand,
  startTimerCommand,
  resetTimerCommand,
])

export type Command = z.infer<typeof commandSchema>

export type CommandType = Command['type']

/** The command with the given type. */
export type CommandOfType<T extends CommandType> = OfType<Command, T>
