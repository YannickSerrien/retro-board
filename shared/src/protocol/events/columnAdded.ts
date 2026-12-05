import type { Column } from '../../snapshot.ts'

/** A column was added after the last one. */
export interface ColumnAddedEvent {
  type: 'columnAdded'
  column: Column
}
