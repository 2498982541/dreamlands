import assert from 'node:assert/strict'
import type { Page } from 'playwright-core'

// PLAN rule 42: speed is judged on the client's PC. This catches regressions.
export const cpuLimit=14
export function alarm(name:string,ms:number) {
  if (ms>9) console.log(name,'main thread',ms.toFixed(2),'ms, above the usual 9')
}

// The same span from the page's own marks, for a browser without tracing: the median draw
// without its marked waits for the card. Wall time, so never less than the thread's ticks.
export function marked(marks:readonly (readonly [string,number])[]) {
  const frames:number[]=[]
  let start=0, wait=0
  for(const [name,at] of marks) {
    if(name==='draw-start') start=at
    if(name==='wait-start') wait=at
    if(name==='wait-end') start+=at-wait
    if(name==='draw-end') frames.push(at-start)
  }
  return frames.sort((a,b)=>a-b)[frames.length>>1]
}

// Chromium's renderer-thread ticks include JS, traversal and GL submission,
// excluding time descheduled or blocked waiting for the software GPU.
export async function trace(page:Page) {
  const session=await page.context().newCDPSession(page)
  const frames:number[]=[]
  let start=0, wait=0
  session.on('Tracing.dataCollected',({value})=>{
    for (const event of value) {
      if (event.name==='draw-start') start=+event.tts
      if (event.name==='wait-start') wait=+event.tts
      if (event.name==='wait-end') start+=+event.tts-wait
      if (event.name==='draw-end') frames.push((+event.tts-start)/1000)
    }
  })
  await session.send('Tracing.start',{categories:'-*,blink.user_timing'})
  return async (results:{cpuMs:number}[])=>{
    const done=new Promise(resolve=>session.once('Tracing.tracingComplete',resolve))
    await session.send('Tracing.end')
    await done
    await session.detach()
    const n=frames.length/results.length
    assert.ok(Number.isInteger(n) && n>0)
    for(const [i,r] of results.entries()) r.cpuMs=frames.slice(i*n,(i+1)*n).sort((a,b)=>a-b)[n>>1]
  }
}
