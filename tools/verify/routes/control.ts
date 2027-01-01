import type { Page } from 'playwright-core'

// Pause only the game loop. Startup, disposal and pending GPU work still use RAF.
export function manual(page:Page) {
  return page.addInitScript(()=>{
    const frame=requestAnimationFrame.bind(window)
    window.requestAnimationFrame=f=>{
      if (!window.__READY__) return frame(f)
      window.requestAnimationFrame=frame
      return 0
    }
  })
}
