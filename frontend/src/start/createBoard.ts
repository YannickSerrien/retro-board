import { BoardConnection } from '../boardConnection.ts'
import { rejectionMessages } from '../rejectionMessages.ts'

/** Asks the server to create a board from a template. Resolves with the new board ID. */
export function createBoard(templateId: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const connection = new BoardConnection({
      onMessage(message) {
        if (message.type === 'boardCreated') resolve(message.boardId)
        if (message.type === 'rejected') {
          reject(new Error(rejectionMessages[message.reason]))
        }
        connection.close()
      },
      onClose() {
        reject(new Error('Could not reach the server.'))
      },
    })
    connection.send({ type: 'createBoard', templateId })
  })
}
