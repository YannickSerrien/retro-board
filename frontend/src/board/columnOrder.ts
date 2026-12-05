/** Returns the IDs with one ID moved by the offset, for example -1 for one place earlier. A move past either end keeps the ID at that end. */
export function moveColumnId(
  columnIds: string[],
  columnId: string,
  offset: number,
): string[] {
  const from = columnIds.indexOf(columnId)
  if (from === -1) return columnIds
  const to = Math.min(Math.max(from + offset, 0), columnIds.length - 1)
  const moved = columnIds.filter((id) => id !== columnId)
  moved.splice(to, 0, columnId)
  return moved
}
