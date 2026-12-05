/** Size limits that keep a stored board under the 400 KB DynamoDB item limit. Text limits count characters. */
export const limits = {
  cardText: 280,
  cardsPerBoard: 200,
  actionPointDescription: 280,
  actionPointsPerBoard: 50,
  columnsPerBoard: 10,
  columnTitle: 50,
  columnDescription: 200,
  boardTitle: 100,
  displayName: 40,
  actionPointOwner: 40,
  participantsPerBoard: 100,
  timerDurationMinMs: 1000,
  timerDurationMaxMs: 3_600_000,
} as const
