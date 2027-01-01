import { heavy } from '../heavy.ts'
import { chrome } from '../env.ts'
import { chromium, type Page } from 'playwright-core'
import { createServer } from 'vite'
import { listen } from './server.ts'
import assert from 'node:assert/strict'

export async function enterPlay(page:Page) {
  await page.keyboard.press('Enter')
  assert.ok(await page.evaluate(() => window.dreamlands.ui!.playing),'title still open')
}

export type Slot = Awaited<ReturnType<typeof heavy>>

// The pause menu still renders. Keep the live game and its saves between stages
// without running a software renderer while waiting in the queue.
export async function requeuePaused(page: Page, slot: Slot) {
  const resume = await page.evaluateHandle(() => {
    const frame = window.requestAnimationFrame
    const pending: FrameRequestCallback[] = []
    window.requestAnimationFrame = callback => pending.push(callback)
    return () => {
      window.requestAnimationFrame = frame
      for (const callback of pending) requestAnimationFrame(callback)
    }
  })
  await slot.requeue()
  await resume.evaluate(run => run())
  await resume.dispose()
}

export async function browserCheck(run: (page: Page, url: string, slot: Slot) => Promise<void>) {
  using slot = await heavy()
  const dev = await createServer({ server: { hmr: false } })
  try {
    const url = await listen(dev.httpServer!)
    await checkPage(page=>run(page,url,slot))
  } finally {
    await dev.close()
  }
}

export async function checkPage(run: (page: Page) => Promise<void>) {
  const browser = await chromium.launch({
    executablePath: chrome,
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  })
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
    const errors: string[] = []
    page.on('pageerror', err => { console.error(err); errors.push(err.message) })
    page.on('console', msg => {
      if (msg.type() === 'error' || msg.text().includes('GL_INVALID')) {
        console.error(msg.text())
        errors.push(msg.text())
      }
    })
    await run(page)
    assert.deepEqual(errors, [])
  } finally {
    await browser.close()
  }
}
