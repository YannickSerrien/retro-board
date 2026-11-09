/** Delivers encoded server messages to open connections. */
export interface Transport {
  send(connectionId: string, data: string): Promise<void>
}
