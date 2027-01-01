import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { join } from 'node:path'

// Closing stdin releases the slot even if the parent exits during a browser check.
async function acquire() {
  const child = spawn(join(import.meta.dirname,'heavy.sh'),['sh','-c','echo ready; cat >/dev/null'],{stdio:['pipe','pipe','inherit']})
  await once(child.stdout,'data')
  return child.stdin
}

export async function heavy() {
  let slot = await acquire(), start = performance.now()
  async function requeue() {
    slot.end()
    slot = await acquire()
    start = performance.now()
  }
  return {
    requeue,
    async next() { if (performance.now()-start >= 60_000) await requeue() },
    [Symbol.dispose]() { slot.end() },
  }
}
