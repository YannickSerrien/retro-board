import { findTemplate, type CommandOfType } from '@retro-board/shared'
import {
  acceptCreated,
  reject,
  type CommandContext,
  type CommandResult,
} from '../commandResult.ts'
import { hashSecret } from '../secretHash.ts'

export function createBoard(
  command: CommandOfType<'createBoard'>,
  { newId }: CommandContext,
): CommandResult {
  const template = findTemplate(command.templateId)
  if (!template) return reject('unknownTemplate')

  const facilitatorToken = newId()
  return acceptCreated(
    {
      id: newId(),
      version: 1,
      facilitatorTokenHash: hashSecret(facilitatorToken),
      title: command.title ?? template.title,
      anonymous: command.anonymous ?? template.anonymousByDefault,
      locked: false,
      timer: { durationMs: template.timerDurationSeconds * 1000 },
      columns: template.columns.map((column) => ({
        id: newId(),
        title: column.title,
        description: column.description,
      })),
      cards: [],
      actionPoints: [],
      participants: [],
    },
    facilitatorToken,
  )
}
