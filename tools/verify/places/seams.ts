import { stableId } from '../../../src/core/random.ts'
import type { Page } from 'playwright-core'

export async function checkSeams(page: Page) {
  const result = await page.evaluate(async () => {
    const path = '/tools/verify/places/probes.ts'
    const module: typeof import('./probes.ts') = await import(path)
    return module.seams()
  })
  console.log(result)
  const failures = []
  if (result.holes || result.corner !== stableId('world/clipmap/3')) failures.push('southeast crack')
  if (!(result.morph < .01 && result.height < .01)) failures.push('morph')
  if (!(result.normal < 1 && result.slope < 3 && result.flow < 1)) failures.push('normals')
  if (!result.crossed || result.gl !== 0) failures.push('readback')
  return failures
}
