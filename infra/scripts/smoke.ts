import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { parseEnv } from 'node:util'
import {
  encodeCommand,
  ServerMessageDecoder,
  teamTemplate,
  type Command,
  type ServerMessage,
} from '@retro-board/shared'

const terraformDirectory = fileURLToPath(
  new URL('../terraform', import.meta.url),
)
const deployConfigFile = fileURLToPath(
  new URL('../deploy.env', import.meta.url),
)
const timeoutMs = 10_000

interface Targets {
  siteUrl: string
  directWebSocketUrl: string
}

async function main(): Promise<void> {
  const targets = readTargets()
  await check('the site returns 200', () => siteReturns200(targets.siteUrl))
  await check('a board can be created and joined through CloudFront', () =>
    createAndJoinBoard(toWebSocketUrl(targets.siteUrl, '/ws')),
  )
  await check('a direct connection without the secret header is rejected', () =>
    directConnectionIsRejected(targets.directWebSocketUrl),
  )
  console.log('Smoke check passed.')
}

function readTargets(): Targets {
  const output = execFileSync('terraform', ['output', '-json'], {
    cwd: terraformDirectory,
    env: {
      ...process.env,
      AWS_PROFILE: readAwsProfile(),
    },
  })
  const outputs = JSON.parse(output.toString()) as Record<
    string,
    { value: string }
  >
  return {
    siteUrl: outputOf(outputs, 'site_url'),
    directWebSocketUrl: outputOf(outputs, 'direct_websocket_url'),
  }
}

/** Reads the AWS profile from infra/deploy.env, so the check uses the same account as the deploy. */
function readAwsProfile(): string {
  const profile = parseEnv(readFileSync(deployConfigFile, 'utf8')).AWS_PROFILE
  if (!profile) throw new Error(`AWS_PROFILE is not set in ${deployConfigFile}`)
  return profile
}

function outputOf(
  outputs: Record<string, { value: string }>,
  name: string,
): string {
  const value = outputs[name]?.value
  if (!value) throw new Error(`terraform output ${name} is missing`)
  return value
}

function toWebSocketUrl(httpsUrl: string, path: string): string {
  return httpsUrl.replace(/^https:/, 'wss:') + path
}

async function check(name: string, run: () => Promise<void>): Promise<void> {
  try {
    await run()
    console.log(`ok: ${name}`)
  } catch (error) {
    console.error(`FAILED: ${name}`)
    throw error
  }
}

async function siteReturns200(siteUrl: string): Promise<void> {
  const response = await fetch(siteUrl, {
    signal: AbortSignal.timeout(timeoutMs),
  })
  if (response.status !== 200) {
    throw new Error(`expected status 200, got ${response.status}`)
  }
}

async function createAndJoinBoard(url: string): Promise<void> {
  const socket = await openSocket(url)
  try {
    const messages = messageQueue(socket)
    send(socket, { type: 'createBoard', templateId: teamTemplate.id })
    const created = await messages.next('boardCreated')
    send(socket, { type: 'join', boardId: created.boardId })
    const joined = await messages.next('snapshot')
    if (joined.snapshot.columns.length === 0) {
      throw new Error('the joined board has no columns')
    }
  } finally {
    socket.close()
  }
}

async function directConnectionIsRejected(url: string): Promise<void> {
  const opened = await openSocket(url).then(
    (socket) => {
      socket.close()
      return true
    },
    () => false,
  )
  if (opened)
    throw new Error(
      'API Gateway accepted a connection without the secret header',
    )
}

function openSocket(url: string): Promise<WebSocket> {
  return new Promise((resolve, reject) => {
    const socket = new WebSocket(url)
    const timer = setTimeout(() => {
      socket.close()
      reject(new Error(`timed out connecting to ${url}`))
    }, timeoutMs)
    socket.addEventListener('open', () => {
      clearTimeout(timer)
      resolve(socket)
    })
    socket.addEventListener('error', () => {
      clearTimeout(timer)
      reject(new Error(`could not connect to ${url}`))
    })
  })
}

function send(socket: WebSocket, command: Command): void {
  socket.send(encodeCommand(command))
}

function messageQueue(socket: WebSocket): {
  next: <T extends ServerMessage['type']>(
    type: T,
  ) => Promise<Extract<ServerMessage, { type: T }>>
} {
  const received: ServerMessage[] = []
  const decoder = new ServerMessageDecoder()
  let notify: (() => void) | undefined
  socket.addEventListener('message', (event) => {
    const message = decoder.decode(String(event.data))
    if (!message) return
    received.push(message)
    notify?.()
  })

  return {
    async next(type) {
      if (received.length === 0) {
        await new Promise<void>((resolve, reject) => {
          const timer = setTimeout(
            () => reject(new Error(`timed out waiting for ${type}`)),
            timeoutMs,
          )
          notify = () => {
            clearTimeout(timer)
            resolve()
          }
        })
      }
      const message = received.shift()
      if (message?.type !== type) {
        throw new Error(`expected ${type}, got ${message?.type ?? 'nothing'}`)
      }
      return message as Extract<ServerMessage, { type: typeof type }>
    },
  }
}

await main()
