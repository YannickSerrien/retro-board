import type { Column } from '../../snapshot.ts'

/** A column got a new title and description. */
export interface ColumnEditedEvent {
  type: 'columnEdited'
  column: Column
}
