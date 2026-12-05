import { BoardConnection } from '../boardConnection.ts'
import { rejectionMessages } from '../rejectionMessages.ts'

/** The board a create request made, and the token that makes its holder a facilitator. */
export interface CreatedBoard {
  boardId: string
  facilitatorToken: string
}

/** Asks the server to create a board from a template, with the given title and anonymous mode. Resolves with the new board ID and its facilitator token. */
export function createBoard(
  templateId: string,
  title: string,
  anonymous: boolean,
): Promise<CreatedBoard> {
  return new Promise((resolve, reject) => {
    const connection = new BoardConnection({
      onMessage(message) {
        if (message.type === 'boardCreated') {
          resolve({
            boardId: message.boardId,
            facilitatorToken: message.facilitatorToken,
          })
        }
        if (message.type === 'rejected') {
          reject(new Error(rejectionMessages[message.reason]))
        }
        connection.close()
      },
      onClose() {
        reject(new Error('Could not reach the server.'))
      },
    })
    connection.send({ type: 'createBoard', templateId, title, anonymous })
  })
}
