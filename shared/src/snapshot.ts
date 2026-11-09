export interface Column {
  id: string
  title: string
}

export interface Card {
  id: string
  columnId: string
  text: string
}

/** The full board state as one participant sees it. Cards are in publish order. */
export interface Snapshot {
  boardId: string
  version: number
  title: string
  columns: Column[]
  cards: Card[]
}
