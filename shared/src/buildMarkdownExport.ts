import type { ActionPoint, Card, Column, Snapshot } from './snapshot.ts'

/**
 * Writes the outcome of a retro as Markdown: the title, the export date, each column with its cards and the action points.
 * The export date is shown in the local time zone.
 */
export function buildMarkdownExport(
  snapshot: Snapshot,
  exportDate: Date,
): string {
  const columnSections = snapshot.columns.map((column) =>
    buildColumnSection(
      column,
      snapshot.cards.filter((card) => card.columnId === column.id),
      !snapshot.anonymous,
    ),
  )
  return [
    `# ${snapshot.title}`,
    `Exported on ${formatDate(exportDate)}`,
    ...columnSections,
    buildActionPointsSection(snapshot.actionPoints),
  ]
    .join('\n\n')
    .concat('\n')
}

/** Writes the heading of a column and one list line per card, or a no cards line when the column is empty. */
function buildColumnSection(
  column: Column,
  cards: Card[],
  showAuthors: boolean,
): string {
  const cardLines = cards.map((card) => buildCardLine(card, showAuthors))
  const body = cardLines.length > 0 ? cardLines.join('\n') : 'No cards.'
  return [`## ${column.title}`, body].join('\n\n')
}

/** Writes the action points heading and one list line per action point, or a no action points line when there are none. */
function buildActionPointsSection(actionPoints: ActionPoint[]): string {
  const body =
    actionPoints.length > 0
      ? actionPoints.map(buildActionPointLine).join('\n')
      : 'No action points.'
  return ['## Action points', body].join('\n\n')
}

/** Writes one action point as a list line, followed by its owner and due date in parentheses for the fields that are set. */
function buildActionPointLine(actionPoint: ActionPoint): string {
  const details = [
    actionPoint.owner && `owner: ${actionPoint.owner}`,
    actionPoint.dueDate && `due: ${actionPoint.dueDate}`,
  ].filter(Boolean)
  return details.length > 0
    ? `- ${actionPoint.description} (${details.join(', ')})`
    : `- ${actionPoint.description}`
}

/** Writes one card as a list line, followed by the author name in parentheses when the card has one and authors are shown. */
function buildCardLine(card: Card, showAuthors: boolean): string {
  return showAuthors && card.authorName
    ? `- ${card.text} (${card.authorName})`
    : `- ${card.text}`
}

/** Writes a date as YYYY-MM-DD in the local time zone. */
function formatDate(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}
