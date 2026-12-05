/** Someone deleted an action point. */
export interface ActionPointDeletedEvent {
  type: 'actionPointDeleted'
  actionPointId: string
}
