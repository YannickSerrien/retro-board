import type { ActionPoint, ActionPointFields } from '@retro-board/shared'

/** Builds an action point from the fields of an add or edit command. An owner or due date that the command leaves out stays absent. */
export function buildActionPoint(
  id: string,
  { description, owner, dueDate }: ActionPointFields,
): ActionPoint {
  return {
    id,
    description,
    ...(owner !== undefined && { owner }),
    ...(dueDate !== undefined && { dueDate }),
  }
}
