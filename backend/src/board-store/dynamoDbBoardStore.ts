import {
  ConditionalCheckFailedException,
  DeleteItemCommand,
  GetItemCommand,
  PutItemCommand,
  type PutItemCommandInput,
  QueryCommand,
  type AttributeValue,
  type DynamoDBClient,
} from '@aws-sdk/client-dynamodb'
import { teamTemplate } from '@retro-board/shared'
import type { BoardState } from '../board-logic/boardState.ts'
import { boardLifetimeMs, connectionLifetimeMs } from './boardLifetime.ts'
import type { BoardStore, Connection, SaveOutcome } from './boardStore.ts'

/** The global secondary index that lists the connections of one board. */
export const boardIdIndexName = 'board-id-index'

export interface DynamoDbBoardStoreOptions {
  client: DynamoDBClient
  tableName: string
  /** Returns the current time in epoch milliseconds. Defaults to the system clock. */
  now?: () => number
}

type Item = Record<string, AttributeValue>

/**
 * A board store on one DynamoDB table with the string key `pk`, the TTL attribute `expiresAt`
 * and the index `board-id-index` on `boardId`. Expired items count as missing before DynamoDB deletes them.
 */
export class DynamoDbBoardStore implements BoardStore {
  private readonly client: DynamoDBClient
  private readonly tableName: string
  private readonly now: () => number

  constructor({
    client,
    tableName,
    now = Date.now,
  }: DynamoDbBoardStoreOptions) {
    this.client = client
    this.tableName = tableName
    this.now = now
  }

  async loadBoard(boardId: string): Promise<BoardState | undefined> {
    const item = await this.getLiveItem(boardKey(boardId))
    return item ? parseBoard(item) : undefined
  }

  async saveBoard(
    board: BoardState,
    expectedVersion: number | undefined,
  ): Promise<SaveOutcome> {
    const item: Item = {
      pk: { S: boardKey(board.id) },
      version: { N: String(board.version) },
      board: { S: JSON.stringify(board) },
      expiresAt: this.expiryAfter(boardLifetimeMs),
    }
    return this.putConditionally(item, this.versionCondition(expectedVersion))
  }

  async saveConnection(connection: Connection): Promise<void> {
    await this.client.send(
      new PutItemCommand({
        TableName: this.tableName,
        Item: {
          pk: { S: connectionKey(connection.connectionId) },
          connectionId: { S: connection.connectionId },
          boardId: { S: connection.boardId },
          participantId: { S: connection.participantId },
          expiresAt: this.expiryAfter(connectionLifetimeMs),
        },
      }),
    )
  }

  async loadConnection(connectionId: string): Promise<Connection | undefined> {
    const item = await this.getLiveItem(connectionKey(connectionId))
    return item ? parseConnection(item) : undefined
  }

  async listConnections(boardId: string): Promise<Connection[]> {
    const connections: Connection[] = []
    let startKey: Item | undefined
    do {
      const page = await this.client.send(
        new QueryCommand({
          TableName: this.tableName,
          IndexName: boardIdIndexName,
          KeyConditionExpression: 'boardId = :boardId',
          FilterExpression: 'expiresAt > :now',
          ExpressionAttributeValues: {
            ':boardId': { S: boardId },
            ':now': this.epochSeconds(this.now()),
          },
          ExclusiveStartKey: startKey,
        }),
      )
      connections.push(...(page.Items ?? []).map(parseConnection))
      startKey = page.LastEvaluatedKey
    } while (startKey)
    return connections
  }

  async deleteConnection(connectionId: string): Promise<void> {
    await this.client.send(
      new DeleteItemCommand({
        TableName: this.tableName,
        Key: { pk: { S: connectionKey(connectionId) } },
      }),
    )
  }

  private async getLiveItem(pk: string): Promise<Item | undefined> {
    const { Item: item } = await this.client.send(
      new GetItemCommand({
        TableName: this.tableName,
        Key: { pk: { S: pk } },
        ConsistentRead: true,
      }),
    )
    return item && this.isLive(item) ? item : undefined
  }

  private async putConditionally(
    item: Item,
    condition: Partial<PutItemCommandInput>,
  ): Promise<SaveOutcome> {
    try {
      await this.client.send(
        new PutItemCommand({
          TableName: this.tableName,
          Item: item,
          ...condition,
        }),
      )
      return 'saved'
    } catch (error) {
      if (error instanceof ConditionalCheckFailedException) {
        return 'versionConflict'
      }
      throw error
    }
  }

  private versionCondition(
    expectedVersion: number | undefined,
  ): Partial<PutItemCommandInput> {
    const now = this.epochSeconds(this.now())
    if (expectedVersion === undefined) {
      return {
        ConditionExpression: 'attribute_not_exists(pk) OR expiresAt <= :now',
        ExpressionAttributeValues: { ':now': now },
      }
    }
    return {
      ConditionExpression: '#version = :expected AND expiresAt > :now',
      ExpressionAttributeNames: { '#version': 'version' },
      ExpressionAttributeValues: {
        ':expected': { N: String(expectedVersion) },
        ':now': now,
      },
    }
  }

  private isLive(item: Item): boolean {
    return Number(item['expiresAt']?.N) > this.now() / 1000
  }

  private expiryAfter(lifetimeMs: number): AttributeValue {
    return this.epochSeconds(this.now() + lifetimeMs)
  }

  private epochSeconds(milliseconds: number): AttributeValue {
    return { N: String(Math.floor(milliseconds / 1000)) }
  }
}

function boardKey(boardId: string): string {
  return `BOARD#${boardId}`
}

function connectionKey(connectionId: string): string {
  return `CONN#${connectionId}`
}

function parseBoard(item: Item): BoardState {
  // boards saved before a field existed lack it
  const stored = JSON.parse(item['board']?.S ?? '') as Partial<BoardState>
  return {
    participants: [],
    anonymous: true,
    actionPoints: [],
    locked: false,
    timer: { durationMs: teamTemplate.timerDurationSeconds * 1000 },
    facilitatorTokenHash: '',
    ...stored,
  } as BoardState
}

function parseConnection(item: Item): Connection {
  return {
    connectionId: item['connectionId']?.S ?? '',
    boardId: item['boardId']?.S ?? '',
    participantId: item['participantId']?.S ?? '',
  }
}
