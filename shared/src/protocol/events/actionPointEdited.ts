import type { ActionPoint } from '../../snapshot.ts'

/** Someone changed an action point. A client replaces the action point with the same ID, in the same position. */
export interface ActionPointEditedEvent {
  type: 'actionPointEdited'
  actionPoint: ActionPoint
}
