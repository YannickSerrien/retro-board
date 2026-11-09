import { InMemoryBoardStore } from '../board-store/inMemoryBoardStore.ts'
import { startLocalServer } from './localServer.ts'

const server = await startLocalServer({
  port: 8787,
  store: new InMemoryBoardStore(),
})
console.log(`Local board server listening on ${server.url}`)
