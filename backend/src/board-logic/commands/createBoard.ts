import { findTemplate, type CommandOfType } from '@retro-board/shared'
import {
  accept,
  reject,
  type CommandContext,
  type CommandResult,
} from '../commandResult.ts'

export function createBoard(
  command: CommandOfType<'createBoard'>,
  { newId }: CommandContext,
): CommandResult {
  const template = findTemplate(command.templateId)
  if (!template) return reject('unknownTemplate')

  return accept(
    {
      id: newId(),
      version: 1,
      title: template.title,
      columns: template.columns.map((column) => ({
        id: newId(),
        title: column.title,
      })),
      cards: [],
      participants: [],
    },
    [],
  )
}
