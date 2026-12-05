import { z } from 'zod'
import type { OfType } from './ofType.ts'
import { createBoardCommand } from './commands/createBoard.ts'
import { joinCommand } from './commands/join.ts'
import { lockBoardCommand } from './commands/lockBoard.ts'
import { pingCommand } from './commands/ping.ts'
import { publishCardCommand } from './commands/publishCard.ts'
import { renameSelfCommand } from './commands/renameSelf.ts'
import { unlockBoardCommand } from './commands/unlockBoard.ts'

/** Validates any message a client sends. Register every new command schema here. */
export const commandSchema = z.discriminatedUnion('type', [
  createBoardCommand,
  joinCommand,
  publishCardCommand,
  renameSelfCommand,
  lockBoardCommand,
  unlockBoardCommand,
  pingCommand,
])

export type Command = z.infer<typeof commandSchema>

export type CommandType = Command['type']

/** The command with the given type. */
export type CommandOfType<T extends CommandType> = OfType<Command, T>
