import { expect, test } from 'vitest'
import { useProtocolServer } from './harness.ts'

const { connect } = useProtocolServer()

test('a message that is not a known command is rejected', async () => {
  const client = await connect()

  client.sendRaw('{"type":"dance"}')

  expect(await client.nextMessage()).toEqual({
    type: 'rejected',
    reason: 'invalidCommand',
  })
})
