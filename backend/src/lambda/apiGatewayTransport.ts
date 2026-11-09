import {
  ApiGatewayManagementApiClient,
  GoneException,
  PostToConnectionCommand,
} from '@aws-sdk/client-apigatewaymanagementapi'
import type { BoardStore } from '../board-store/boardStore.ts'
import type { Transport } from '../message-handler/transport.ts'

/** Sends messages through the connections endpoint of an API Gateway WebSocket API. A connection that is gone is removed from the store. */
export class ApiGatewayTransport implements Transport {
  private readonly client: ApiGatewayManagementApiClient
  private readonly store: BoardStore

  /** The endpoint looks like `https://<api-id>.execute-api.<region>.amazonaws.com/<stage>`. */
  constructor(endpoint: string, store: BoardStore) {
    this.client = new ApiGatewayManagementApiClient({ endpoint })
    this.store = store
  }

  async send(connectionId: string, data: string): Promise<void> {
    try {
      await this.client.send(
        new PostToConnectionCommand({ ConnectionId: connectionId, Data: data }),
      )
    } catch (error) {
      if (!(error instanceof GoneException)) throw error
      await this.store.deleteConnection(connectionId)
    }
  }
}
