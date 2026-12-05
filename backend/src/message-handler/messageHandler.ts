import {
  decodeCommand,
  encodeServerMessage,
  type BoardEvent,
  type Command,
  type CommandOfType,
  type RejectionReason,
  type ServerMessage,
} from '@retro-board/shared'
import { applyCommand } from '../board-logic/applyCommand.ts'
import type { BoardState } from '../board-logic/boardState.ts'
import { reject, type CommandResult } from '../board-logic/commandResult.ts'
import { toSnapshot } from '../board-logic/snapshot.ts'
import type { BoardStore } from '../board-store/boardStore.ts'
import { newId } from '../ids.ts'
import type { Transport } from './transport.ts'

type JoinedBoardCommand = Exclude<Command, { type: 'createBoard' | 'join' }>

/** What happened to one command. It never holds card text, names or secrets. */
export interface HandledCommand {
  commandType: string
  boardId?: string
  outcome: 'accepted' | 'rejected'
  rejectionReason?: RejectionReason
  durationMs: number
}

interface Outcome {
  boardId?: string
  rejectionReason?: RejectionReason
}

/** Connects a transport to the board logic: one call per received message or closed connection. */
export class MessageHandler {
  private readonly store: BoardStore
  private readonly transport: Transport
  private readonly onHandled: (handled: HandledCommand) => void

  /** onHandled receives one entry per command, after the replies are sent. */
  constructor(
    store: BoardStore,
    transport: Transport,
    onHandled: (handled: HandledCommand) => void = () => {},
  ) {
    this.store = store
    this.transport = transport
    this.onHandled = onHandled
  }

  async handleMessage(connectionId: string, data: string): Promise<void> {
    const started = Date.now()
    const command = decodeCommand(data)
    const outcome = command
      ? await this.dispatch(connectionId, command)
      : await this.sendRejection(connectionId, 'invalidCommand')
    this.onHandled({
      commandType: command?.type ?? 'invalid',
      boardId: outcome.boardId,
      outcome: outcome.rejectionReason ? 'rejected' : 'accepted',
      rejectionReason: outcome.rejectionReason,
      durationMs: Date.now() - started,
    })
  }

  async handleDisconnect(connectionId: string): Promise<void> {
    await this.store.deleteConnection(connectionId)
  }

  private dispatch(connectionId: string, command: Command): Promise<Outcome> {
    switch (command.type) {
      case 'createBoard':
        return this.createBoard(connectionId, command)
      case 'join':
        return this.join(connectionId, command)
      default:
        return this.applyToJoinedBoard(connectionId, command)
    }
  }

  private async createBoard(
    connectionId: string,
    command: CommandOfType<'createBoard'>,
  ): Promise<Outcome> {
    const result = await this.applyAndSave(undefined, command, undefined)
    if (!result.accepted) return this.sendRejection(connectionId, result.reason)

    await this.send(connectionId, {
      type: 'boardCreated',
      boardId: result.board.id,
    })
    return { boardId: result.board.id }
  }

  private async join(
    connectionId: string,
    command: CommandOfType<'join'>,
  ): Promise<Outcome> {
    const participantId = newId()
    const board = await this.store.loadBoard(command.boardId)
    const result = await this.applyAndSave(board, command, participantId)
    if (!result.accepted) {
      return this.sendRejection(connectionId, result.reason, command.boardId)
    }

    await this.store.saveConnection({
      connectionId,
      boardId: result.board.id,
      participantId,
    })
    await this.send(connectionId, {
      type: 'snapshot',
      snapshot: toSnapshot(result.board),
    })
    await this.broadcast(result.board, result.events)
    return { boardId: result.board.id }
  }

  private async applyToJoinedBoard(
    connectionId: string,
    command: JoinedBoardCommand,
  ): Promise<Outcome> {
    const connection = await this.store.loadConnection(connectionId)
    if (!connection) return this.sendRejection(connectionId, 'notJoined')
    const { boardId } = connection

    const board = await this.store.loadBoard(connection.boardId)
    const result = await this.applyAndSave(
      board,
      command,
      connection.participantId,
    )
    if (!result.accepted) {
      return this.sendRejection(connectionId, result.reason, boardId)
    }

    await this.broadcast(result.board, result.events)
    return { boardId }
  }

  /** Applies the command and saves the board when it changed. A save that loses a version race is rejected as busy. */
  private async applyAndSave(
    board: BoardState | undefined,
    command: Command,
    participantId: string | undefined,
  ): Promise<CommandResult> {
    const result = applyCommand(board, command, {
      participantId,
      now: Date.now(),
      newId,
    })
    if (!result.accepted || result.board === board) return result

    const outcome = await this.store.saveBoard(result.board, board?.version)
    return outcome === 'saved' ? result : reject('busy')
  }

  private async broadcast(
    board: BoardState,
    events: BoardEvent[],
  ): Promise<void> {
    if (events.length === 0) return

    const connections = await this.store.listConnections(board.id)
    const messages = events.map((event): ServerMessage => ({
      type: 'event',
      version: board.version,
      event,
    }))
    await Promise.all(
      connections.flatMap((connection) =>
        messages.map((message) => this.send(connection.connectionId, message)),
      ),
    )
  }

  private async sendRejection(
    connectionId: string,
    reason: RejectionReason,
    boardId?: string,
  ): Promise<Outcome> {
    await this.send(connectionId, { type: 'rejected', reason })
    return { boardId, rejectionReason: reason }
  }

  private send(connectionId: string, message: ServerMessage): Promise<void> {
    return this.transport.send(connectionId, encodeServerMessage(message))
  }
}
