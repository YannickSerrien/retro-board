import { z } from 'zod'
import { createBoardCommand } from './commands/createBoard.ts'
import { joinCommand } from './commands/join.ts'
import { publishCardCommand } from './commands/publishCard.ts'

/** Validates any message a client sends. Register every new command schema here. */
export const commandSchema = z.discriminatedUnion('type', [
  createBoardCommand,
  joinCommand,
  publishCardCommand,
])

export type Command = z.infer<typeof commandSchema>

export type CommandType = Command['type']

type CommandMap = { [C in Command as C['type']]: C }

/** The command with the given type. Written as a map lookup so that registries keyed by command type type-check. */
export type CommandOfType<T extends CommandType> = CommandMap[T]
