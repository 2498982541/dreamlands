import { once } from 'node:events'
import type { Server } from 'node:net'

// Bind directly in the builders' range. Probing and then reopening races another check.
export async function listen(server: Server) {
  const host = '127.0.0.1'
  for (let i=0; i<90; i++) {
    const port = 41800 + (process.pid+i)%90
    server.listen(port,host)
    try {
      await once(server,'listening')
      return `http://${host}:${port}/`
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code!=='EADDRINUSE') throw error
    }
  }
  throw Error('All check ports in use')
}
