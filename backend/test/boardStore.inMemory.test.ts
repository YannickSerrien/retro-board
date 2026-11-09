import { InMemoryBoardStore } from '../src/board-store/inMemoryBoardStore.ts'
import { describeBoardStoreContract } from './boardStore.contract.ts'

describeBoardStoreContract(
  'in-memory',
  (now) => new InMemoryBoardStore({ now }),
)
