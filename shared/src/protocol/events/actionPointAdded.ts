import type { ActionPoint } from '../../snapshot.ts'

/** Someone added an action point. A client appends it to its list. */
export interface ActionPointAddedEvent {
  type: 'actionPointAdded'
  actionPoint: ActionPoint
}
