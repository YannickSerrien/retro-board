import { DynamoDBClient } from '@aws-sdk/client-dynamodb'
import type {
  APIGatewayProxyResultV2,
  APIGatewayProxyWebsocketEventV2,
} from 'aws-lambda'
import { DynamoDbBoardStore } from '../board-store/dynamoDbBoardStore.ts'
import { MessageHandler } from '../message-handler/messageHandler.ts'
import { ApiGatewayTransport } from './apiGatewayTransport.ts'
import { logJson } from './jsonLog.ts'
import { hasOriginSecret } from './originSecret.ts'

type WebSocketEvent = APIGatewayProxyWebsocketEventV2 & {
  headers?: Record<string, string | undefined>
}

const store = new DynamoDbBoardStore({
  client: new DynamoDBClient({}),
  tableName: requireEnv('TABLE_NAME'),
})

/** Lambda entry point for the $connect, $disconnect and $default routes of the WebSocket API. */
export async function handler(
  event: WebSocketEvent,
): Promise<APIGatewayProxyResultV2> {
  const { routeKey, connectionId } = event.requestContext

  if (routeKey === '$connect') return connect(event)

  const messageHandler = messageHandlerFor(event)
  try {
    if (routeKey === '$disconnect')
      await messageHandler.handleDisconnect(connectionId)
    else await messageHandler.handleMessage(connectionId, event.body ?? '')
    return { statusCode: 200 }
  } catch (error) {
    logJson('error', 'route failed', {
      routeKey,
      errorName: error instanceof Error ? error.name : 'unknown',
    })
    return { statusCode: 500 }
  }
}

function connect(event: WebSocketEvent): APIGatewayProxyResultV2 {
  if (!hasOriginSecret(event.headers, requireEnv('ORIGIN_SECRET'))) {
    logJson('info', 'connect rejected', { reason: 'missingOriginSecret' })
    return { statusCode: 403 }
  }
  return { statusCode: 200 }
}

function messageHandlerFor(event: WebSocketEvent): MessageHandler {
  const { domainName, stage } = event.requestContext
  const transport = new ApiGatewayTransport(
    `https://${domainName}/${stage}`,
    store,
  )
  return new MessageHandler(store, transport, (handled) =>
    logJson('info', 'command handled', { ...handled }),
  )
}

function requireEnv(name: string): string {
  const value = process.env[name]
  if (!value) throw new Error(`environment variable ${name} is not set`)
  return value
}
