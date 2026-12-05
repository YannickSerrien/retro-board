/** The columns have a new order. The list holds every column ID, first column first. */
export interface ColumnsReorderedEvent {
  type: 'columnsReordered'
  columnIds: string[]
}
