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
import {
  toPublicParticipant,
  toRecipientEvent,
  toSnapshot,
} from '../board-logic/snapshot.ts'
import type { BoardStore, Connection } from '../board-store/boardStore.ts'
import { newId } from '../ids.ts'
import type { Transport } from './transport.ts'

type JoinedBoardCommand = Exclude<Command, { type: 'createBoard' | 'join' }>

const maxSaveRetries = 3

const loadNoBoard = (): Promise<undefined> => Promise.resolve(undefined)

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

/** Builds each event as the participant may see it. Pass the board as it is after the events. */
function toRecipientEvents(
  board: BoardState,
  events: BoardEvent[],
  participantId: string,
): BoardEvent[] {
  return events.map((event) => toRecipientEvent(board, event, participantId))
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
    const connection = await this.store.loadConnection(connectionId)
    await this.store.deleteConnection(connectionId)
    if (connection) await this.announceDeparture(connection)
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
    const result = await this.applyAndSave(loadNoBoard, command, undefined)
    if (!result.accepted) return this.sendRejection(connectionId, result.reason)
    const { facilitatorToken } = result
    if (!facilitatorToken) {
      throw new Error(
        'an accepted createBoard did not issue a facilitator token',
      )
    }

    await this.send(connectionId, {
      type: 'boardCreated',
      boardId: result.board.id,
      facilitatorToken,
    })
    return { boardId: result.board.id }
  }

  private async join(
    connectionId: string,
    command: CommandOfType<'join'>,
  ): Promise<Outcome> {
    const result = await this.applyAndSave(
      () => this.store.loadBoard(command.boardId),
      command,
      undefined,
    )
    if (!result.accepted) {
      return this.sendRejection(connectionId, result.reason, command.boardId)
    }
    const { joined } = result
    if (!joined) throw new Error('an accepted join did not name who joined')

    await this.store.saveConnection({
      connectionId,
      boardId: result.board.id,
      participantId: joined.participantId,
    })
    const present = await this.listOtherConnections(
      connectionId,
      result.board.id,
    )
    await this.send(connectionId, {
      type: 'snapshot',
      snapshot: toSnapshot(result.board, {
        viewerId: joined.participantId,
        now: Date.now(),
        presentParticipantIds: new Set([
          joined.participantId,
          ...present.map((connection) => connection.participantId),
        ]),
      }),
      newIdentity: joined.newIdentity,
    })
    await this.announceArrival(result.board, joined.participantId, present)
    return { boardId: result.board.id }
  }

  /** Tells the connections already on the board about a participant who had no open connection before. */
  private async announceArrival(
    board: BoardState,
    participantId: string,
    present: Connection[],
  ): Promise<void> {
    if (
      present.some((connection) => connection.participantId === participantId)
    )
      return
    const participant = board.participants.find(
      ({ id }) => id === participantId,
    )
    if (!participant)
      throw new Error('a joined participant is not on the board')

    await this.sendEvents(present, board.version, [
      {
        type: 'participantJoined',
        participant: toPublicParticipant(participant),
      },
    ])
  }

  /** Tells the remaining connections that a participant has no open connection left. */
  private async announceDeparture({
    boardId,
    participantId,
  }: Connection): Promise<void> {
    const remaining = await this.store.listConnections(boardId)
    if (
      remaining.some((connection) => connection.participantId === participantId)
    )
      return
    const board = await this.store.loadBoard(boardId)
    if (!board) return

    await this.sendEvents(remaining, board.version, [
      { type: 'participantLeft', participantId },
    ])
  }

  /** Lists the open connections on the board, except the given one. */
  private async listOtherConnections(
    connectionId: string,
    boardId: string,
  ): Promise<Connection[]> {
    const connections = await this.store.listConnections(boardId)
    return connections.filter(
      (connection) => connection.connectionId !== connectionId,
    )
  }

  private async applyToJoinedBoard(
    connectionId: string,
    command: JoinedBoardCommand,
  ): Promise<Outcome> {
    const connection = await this.store.loadConnection(connectionId)
    if (!connection) return this.sendRejection(connectionId, 'notJoined')
    const { boardId } = connection

    const result = await this.applyAndSave(
      () => this.store.loadBoard(boardId),
      command,
      connection.participantId,
    )
    if (!result.accepted) {
      return this.sendRejection(connectionId, result.reason, boardId)
    }

    await this.broadcast(result.board, result.events)
    return { boardId }
  }

  /**
   * Loads the board, applies the command and saves the board when it changed.
   * A save that loses a version race loads the board and applies the command again, up to maxSaveRetries times.
   * After that the command is rejected as busy.
   */
  private async applyAndSave(
    loadBoard: () => Promise<BoardState | undefined>,
    command: Command,
    participantId: string | undefined,
  ): Promise<CommandResult> {
    for (let retries = 0; retries <= maxSaveRetries; retries++) {
      const board = await loadBoard()
      const result = applyCommand(board, command, {
        participantId,
        now: Date.now(),
        newId,
        random: Math.random,
      })
      if (!result.accepted || result.board === board) return result

      const outcome = await this.store.saveBoard(result.board, board?.version)
      if (outcome === 'saved') return result
    }
    return reject('busy')
  }

  private async broadcast(
    board: BoardState,
    events: BoardEvent[],
  ): Promise<void> {
    if (events.length === 0) return

    const connections = await this.store.listConnections(board.id)
    await Promise.all(
      connections.map((connection) =>
        this.sendEvents(
          [connection],
          board.version,
          toRecipientEvents(board, events, connection.participantId),
        ),
      ),
    )
  }

  /** Sends the events to the given connections, each wrapped with the board version. */
  private async sendEvents(
    connections: Connection[],
    version: number,
    events: BoardEvent[],
  ): Promise<void> {
    const messages = events.map((event): ServerMessage => ({
      type: 'event',
      version,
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

  /** Sends the frames of one message in order, because the client reassembles chunks as they arrive. */
  private async send(
    connectionId: string,
    message: ServerMessage,
  ): Promise<void> {
    for (const frame of encodeServerMessage(message, newId())) {
      await this.transport.send(connectionId, frame)
    }
  }
}
