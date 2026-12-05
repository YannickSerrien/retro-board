import { CreateTableCommand, DynamoDBClient } from '@aws-sdk/client-dynamodb'
import { randomUUID } from 'node:crypto'
import {
  boardIdIndexName,
  DynamoDbBoardStore,
} from '../src/board-store/dynamoDbBoardStore.ts'
import { describeBoardStoreContract } from './boardStore.contract.ts'

const client = new DynamoDBClient({
  endpoint: process.env['DYNAMODB_ENDPOINT'] ?? 'http://localhost:8000',
  region: 'eu-west-1',
  credentials: { accessKeyId: 'local', secretAccessKey: 'local' },
})
/** Creates a fresh table, so that no test sees the data of another test. */
async function createStore(now: () => number): Promise<DynamoDbBoardStore> {
  const tableName = `retro-board-test-${randomUUID()}`
  await client.send(
    new CreateTableCommand({
      TableName: tableName,
      BillingMode: 'PAY_PER_REQUEST',
      AttributeDefinitions: [
        { AttributeName: 'pk', AttributeType: 'S' },
        { AttributeName: 'boardId', AttributeType: 'S' },
      ],
      KeySchema: [{ AttributeName: 'pk', KeyType: 'HASH' }],
      GlobalSecondaryIndexes: [
        {
          IndexName: boardIdIndexName,
          KeySchema: [{ AttributeName: 'boardId', KeyType: 'HASH' }],
          Projection: { ProjectionType: 'ALL' },
        },
      ],
    }),
  )
  return new DynamoDbBoardStore({ client, tableName, now })
}

describeBoardStoreContract('DynamoDB', createStore)
